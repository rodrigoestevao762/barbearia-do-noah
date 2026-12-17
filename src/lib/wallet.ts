import prisma from "@/lib/prisma";
import { BARBERS, OWNER_BARBER_ID, isOwnerBarberId } from "@/lib/barbers";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const CARD_INTEREST_WARNING =
  "Atenção: pagamentos na modalidade Cartão (Crédito ou Débito) estão sujeitos a possíveis acréscimos de juros/taxa da maquininha, confirmados com o gestor antes da liberação.";

export const VALID_TOPUP_PAYMENT_METHODS = [
  "PIX",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Dinheiro",
] as const;

export function isCardPaymentMethod(method?: string | null): boolean {
  if (!method) return false;
  return /cart[aã]o/i.test(method);
}

export function resolveSessionStaffAccess(session: any) {
  const userRole = (session?.user as any)?.role || "CLIENT";
  const userBarberId = (session?.user as any)?.barberId as string | undefined;
  const userEmail = session?.user?.email?.toLowerCase();
  const resolvedBarberId =
    userBarberId ||
    BARBERS.find((b) => b.email.toLowerCase() === userEmail)?.id ||
    null;

  const isReception = userRole === "RECEPTION";
  const isEmployee =
    !isReception &&
    (userRole === "BARBER" ||
      (userRole === "ADMIN" && Boolean(resolvedBarberId) && !isOwnerBarberId(resolvedBarberId)));
  const isAdmin = !isReception && !isEmployee && userRole === "ADMIN";
  const isClient = userRole === "CLIENT";

  return { userRole, resolvedBarberId, isEmployee, isAdmin, isReception, isClient };
}

export async function findClientUserFromSession(session: any) {
  const userId = (session?.user as any)?.id as string | undefined;
  const userEmail = session?.user?.email?.trim().toLowerCase();
  const userPhone = (session?.user as any)?.phone?.replace(/\D/g, "");

  if (!userId && !userEmail && !userPhone) return null;

  const phoneCandidates = userPhone
    ? [userPhone, userPhone.startsWith("55") ? userPhone.slice(2) : `55${userPhone}`]
    : [];

  return prisma.user.findFirst({
    where: {
      role: "CLIENT",
      OR: [
        ...(userId ? [{ id: userId }] : []),
        ...(userEmail ? [{ email: { equals: userEmail, mode: "insensitive" as const } }] : []),
        ...phoneCandidates.map((p) => ({ phone: p })),
      ],
    },
  });
}

export function buildWalletTopupWhatsappUrl(params: {
  clientName: string;
  clientPhone?: string | null;
  clientEmail?: string | null;
  amount: number;
  paymentMethod: string;
  transactionId: string;
}): string {
  const managerPhone = BARBERS.find((b) => b.id === OWNER_BARBER_ID)?.phone || "5565992378251";
  const formattedAmount = params.amount.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const cardNote = isCardPaymentMethod(params.paymentMethod)
    ? "\nObs: Estou ciente de que na modalidade cartão podem incidir possíveis juros/taxa da maquininha."
    : "";

  const msg =
    `Olá, Pedro! Sou *${params.clientName}* (${params.clientPhone || params.clientEmail || "Cliente VIP"}).\n\n` +
    `Solicitei a adição de *R$ ${formattedAmount}* em saldo na minha conta da *Pedro Figueira Barbearia*.\n` +
    `• Forma de pagamento: *${params.paymentMethod}*\n` +
    `• Código da solicitação: ${params.transactionId.slice(-8).toUpperCase()}${cardNote}\n\n` +
    `Poderia confirmar o pagamento no painel do gestor para liberar meu saldo?`;

  return `https://wa.me/${managerPhone}?text=${encodeURIComponent(msg)}`;
}

/**
 * Estorna atomicamente eventual saldo descontado caso um agendamento seja cancelado.
 * A verificação `walletUsed > 0` na mesma transação impede estornos duplicados.
 */
export async function refundAppointmentWalletIfNeeded(appointmentId: string, actorName = "Sistema") {
  try {
    return await prisma.$transaction(async (tx) => {
      const apt = await tx.appointment.findUnique({
        where: { id: appointmentId },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          service: true,
        },
      });
      if (!apt || !apt.walletUsed || apt.walletUsed <= 0) return 0;

      const claimed = await tx.appointment.updateMany({
        where: { id: appointmentId, walletUsed: { gt: 0 } },
        data: { walletUsed: 0 },
      });
      if (claimed.count === 0) return 0;

      const refundAmount = round2(apt.walletUsed);
      await tx.user.update({
        where: { id: apt.userId },
        data: { walletBalance: { increment: refundAmount } },
      });

      await tx.walletTransaction.create({
        data: {
          userId: apt.userId,
          clientName: apt.clientName || apt.user?.name || "Cliente VIP",
          clientEmail: apt.user?.email || null,
          clientPhone: apt.user?.phone || null,
          type: "REFUND",
          amount: refundAmount,
          status: "CONFIRMED",
          paymentMethod: "Saldo do Cliente",
          appointmentId: apt.id,
          notes: `Estorno automático por cancelamento (${apt.service?.name || "Serviço"})`,
          confirmedBy: actorName,
          confirmedAt: new Date(),
        },
      });

      return refundAmount;
    });
  } catch (err) {
    console.warn("Aviso ao estornar saldo do agendamento:", err);
    return 0;
  }
}
