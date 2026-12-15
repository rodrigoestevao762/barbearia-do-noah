import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  CARD_INTEREST_WARNING,
  VALID_TOPUP_PAYMENT_METHODS,
  buildWalletTopupWhatsappUrl,
  findClientUserFromSession,
  isCardPaymentMethod,
  resolveSessionStaffAccess,
  round2,
} from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { isAdmin, isClient } = resolveSessionStaffAccess(session);

    // 1. CLIENTE: retorna seu próprio saldo, pendências e extrato
    if (isClient) {
      const clientUser = await findClientUserFromSession(session);
      if (!clientUser) {
        return NextResponse.json({
          balance: 0,
          pendingBalance: 0,
          totalConfirmedTopups: 0,
          totalSpent: 0,
          transactions: [],
        });
      }

      const transactions = await prisma.walletTransaction.findMany({
        where: { userId: clientUser.id },
        orderBy: { createdAt: "desc" },
        take: 40,
      });

      const pendingBalance = round2(
        transactions
          .filter((t) => t.type === "TOPUP" && t.status === "PENDING")
          .reduce((acc, t) => acc + t.amount, 0)
      );
      const totalConfirmedTopups = round2(
        transactions
          .filter((t) => t.type === "TOPUP" && t.status === "CONFIRMED")
          .reduce((acc, t) => acc + t.amount, 0)
      );
      const totalSpent = round2(
        transactions
          .filter((t) => t.type === "DEBIT" && t.status === "CONFIRMED")
          .reduce((acc, t) => acc + t.amount, 0)
      );

      const enriched = transactions.map((t) => ({
        ...t,
        whatsappUrl:
          t.type === "TOPUP" && t.status === "PENDING"
            ? buildWalletTopupWhatsappUrl({
                clientName: t.clientName,
                clientPhone: t.clientPhone,
                clientEmail: t.clientEmail,
                amount: t.amount,
                paymentMethod: t.paymentMethod,
                transactionId: t.id,
              })
            : null,
      }));

      return NextResponse.json({
        balance: round2(Number(clientUser.walletBalance || 0)),
        pendingBalance,
        totalConfirmedTopups,
        totalSpent,
        transactions: enriched,
      });
    }

    // 2. GESTOR (Pedro Figueira): retorna solicitações pendentes, histórico e saldos dos clientes
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Gestão de saldo de clientes é exclusiva do gestor." },
        { status: 403 }
      );
    }

    const [pendingRequests, recentTransactions, clientsWithBalance] = await Promise.all([
      prisma.walletTransaction.findMany({
        where: { type: "TOPUP", status: "PENDING" },
        orderBy: { createdAt: "desc" },
      }),
      prisma.walletTransaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      }),
      prisma.user.findMany({
        where: {
          role: "CLIENT",
          id: { not: "balcao-sistema" },
          walletBalance: { gt: 0 },
        },
        select: { id: true, name: true, email: true, phone: true, walletBalance: true },
        orderBy: { walletBalance: "desc" },
      }),
    ]);

    const totalPendingAmount = round2(pendingRequests.reduce((acc, t) => acc + t.amount, 0));
    const totalConfirmedBalances = round2(
      clientsWithBalance.reduce((acc, u) => acc + Number(u.walletBalance || 0), 0)
    );

    return NextResponse.json({
      pendingRequests,
      recentTransactions,
      clientsWithBalance,
      totalPendingAmount,
      totalConfirmedBalances,
    });
  } catch (error) {
    console.error("Erro GET /api/wallet:", error);
    return NextResponse.json({ error: "Erro ao consultar carteira." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Faça login para continuar." }, { status: 401 });
    }

    const { isAdmin, isClient } = resolveSessionStaffAccess(session);
    const body = await req.json();
    const { amount, paymentMethod, notes, targetUserId, action } = body;

    const parsedAmount = round2(Number(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 10000) {
      return NextResponse.json(
        { error: "Informe um valor válido entre R$ 1,00 e R$ 10.000,00." },
        { status: 400 }
      );
    }

    // Caso 1: Gestor adicionando ou descontando saldo manualmente de um cliente
    if (isAdmin && targetUserId && (action === "MANUAL_CREDIT" || action === "MANUAL_DEBIT")) {
      const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser || targetUser.role !== "CLIENT") {
        return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });
      }

      if (action === "MANUAL_DEBIT" && targetUser.walletBalance < parsedAmount) {
        return NextResponse.json(
          { error: `Saldo insuficiente. Cliente possui R$ ${targetUser.walletBalance.toFixed(2)}.` },
          { status: 400 }
        );
      }

      const result = await prisma.$transaction(async (tx) => {
        const updatedUser = await tx.user.update({
          where: { id: targetUser.id },
          data: {
            walletBalance:
              action === "MANUAL_CREDIT"
                ? { increment: parsedAmount }
                : { decrement: parsedAmount },
          },
        });
        const entry = await tx.walletTransaction.create({
          data: {
            userId: targetUser.id,
            clientName: targetUser.name || "Cliente VIP",
            clientEmail: targetUser.email,
            clientPhone: targetUser.phone,
            type: action === "MANUAL_CREDIT" ? "TOPUP" : "DEBIT",
            amount: parsedAmount,
            status: "CONFIRMED",
            paymentMethod: paymentMethod || (action === "MANUAL_CREDIT" ? "PIX" : "Saldo do Cliente"),
            cardInterestNotice: isCardPaymentMethod(paymentMethod),
            notes:
              notes?.trim() ||
              (action === "MANUAL_CREDIT"
                ? "Crédito confirmado pelo gestor"
                : "Desconto aplicado pelo gestor"),
            confirmedBy: session.user?.name || "Pedro Figueira (Gestor)",
            confirmedAt: new Date(),
          },
        });
        return { updatedUser, entry };
      });

      return NextResponse.json({
        success: true,
        balance: round2(result.updatedUser.walletBalance),
        transaction: result.entry,
      });
    }

    // Caso 2: Cliente solicita adição de saldo (aguarda confirmação do gestor)
    if (!isClient) {
      return NextResponse.json(
        { error: "Somente clientes podem solicitar adição de saldo por aqui." },
        { status: 403 }
      );
    }

    const safePaymentMethod = VALID_TOPUP_PAYMENT_METHODS.includes(paymentMethod)
      ? paymentMethod
      : null;

    if (!safePaymentMethod) {
      return NextResponse.json(
        { error: "Escolha uma forma de pagamento válida (PIX, Cartão de Crédito, Cartão de Débito ou Dinheiro)." },
        { status: 400 }
      );
    }

    const clientUser = await findClientUserFromSession(session);
    if (!clientUser) {
      return NextResponse.json(
        { error: "Conta de cliente não encontrada no banco. Tente entrar novamente." },
        { status: 404 }
      );
    }

    const cardNotice = isCardPaymentMethod(safePaymentMethod);

    const txRecord = await prisma.walletTransaction.create({
      data: {
        userId: clientUser.id,
        clientName: clientUser.name || session.user.name || "Cliente VIP",
        clientEmail: clientUser.email || session.user.email || null,
        clientPhone: clientUser.phone || (session.user as any)?.phone || null,
        type: "TOPUP",
        amount: parsedAmount,
        status: "PENDING",
        paymentMethod: safePaymentMethod,
        cardInterestNotice: cardNotice,
        notes: notes?.trim() || "Solicitação de saldo pelo Painel do Cliente",
      },
    });

    const whatsappUrl = buildWalletTopupWhatsappUrl({
      clientName: txRecord.clientName,
      clientPhone: txRecord.clientPhone,
      clientEmail: txRecord.clientEmail,
      amount: parsedAmount,
      paymentMethod: safePaymentMethod,
      transactionId: txRecord.id,
    });

    return NextResponse.json({
      success: true,
      transaction: txRecord,
      whatsappUrl,
      cardInterestNotice: cardNotice,
      cardInterestWarning: cardNotice ? CARD_INTEREST_WARNING : null,
      message:
        "Solicitação registrada! Avise o gestor Pedro Figueira no WhatsApp para confirmar e liberar o saldo na sua conta.",
    });
  } catch (error) {
    console.error("Erro POST /api/wallet:", error);
    return NextResponse.json({ error: "Erro ao solicitar adição de saldo." }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { isAdmin } = resolveSessionStaffAccess(session);
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Apenas o gestor Pedro Figueira pode confirmar ou recusar saldos." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, action, notes } = body;

    if (!id || (action !== "CONFIRM_TOPUP" && action !== "REJECT_TOPUP")) {
      return NextResponse.json({ error: "Solicitação e ação válidas são obrigatórias." }, { status: 400 });
    }

    const managerName = session.user?.name || "Pedro Figueira (Gestor)";

    if (action === "REJECT_TOPUP") {
      const updated = await prisma.walletTransaction.updateMany({
        where: { id, type: "TOPUP", status: "PENDING" },
        data: {
          status: "REJECTED",
          confirmedBy: managerName,
          confirmedAt: new Date(),
          ...(notes ? { notes: String(notes).slice(0, 180) } : {}),
        },
      });
      if (updated.count === 0) {
        return NextResponse.json(
          { error: "Solicitação não encontrada ou já processada anteriormente." },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: true, message: "Solicitação de saldo recusada." });
    }

    // CONFIRM_TOPUP: transação atômica com trava optimista (status === PENDING)
    const confirmed = await prisma.$transaction(async (tx) => {
      const claim = await tx.walletTransaction.updateMany({
        where: { id, type: "TOPUP", status: "PENDING" },
        data: {
          status: "CONFIRMED",
          confirmedBy: managerName,
          confirmedAt: new Date(),
        },
      });
      if (claim.count === 0) return null;

      const fullTx = await tx.walletTransaction.findUnique({ where: { id } });
      if (!fullTx) return null;

      const updatedUser = await tx.user.update({
        where: { id: fullTx.userId },
        data: { walletBalance: { increment: fullTx.amount } },
      });

      return { transaction: fullTx, balance: round2(updatedUser.walletBalance) };
    });

    if (!confirmed) {
      return NextResponse.json(
        { error: "Solicitação não encontrada ou já confirmada anteriormente." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      success: true,
      ...confirmed,
      message: `Saldo de R$ ${confirmed.transaction.amount.toFixed(2)} liberado na conta de ${confirmed.transaction.clientName}!`,
    });
  } catch (error) {
    console.error("Erro PATCH /api/wallet:", error);
    return NextResponse.json({ error: "Erro ao processar confirmação de saldo." }, { status: 500 });
  }
}
