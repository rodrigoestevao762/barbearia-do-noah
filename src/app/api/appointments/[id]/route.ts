import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { updateStoredAppointment, getStoredAppointmentById } from "@/lib/appointments-store";
import { refundAppointmentWalletIfNeeded, resolveSessionStaffAccess } from "@/lib/wallet";

const ALLOWED_STATUSES = new Set<"PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED">([
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
]);
type AllowedAppointmentStatus = "PENDING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const { isAdmin, isEmployee, isReception, resolvedBarberId } = resolveSessionStaffAccess(session);
    if (!isAdmin && !isEmployee && !isReception) {
      return NextResponse.json(
        { error: "Apenas barbeiros, recepção ou o gestor podem alterar status de agendamentos." },
        { status: 403 }
      );
    }

    const { status } = await req.json();
    const rawStatus = String(status || "") as AllowedAppointmentStatus;
    if (!status || !ALLOWED_STATUSES.has(rawStatus)) {
      return NextResponse.json({ error: "Status inválido." }, { status: 400 });
    }
    const safeStatus: AllowedAppointmentStatus = rawStatus;

    let apt: any = null;
    let fromDb = false;
    try {
      apt = await prisma.appointment.findUnique({ where: { id: resolvedParams.id } });
      if (apt) fromDb = true;
    } catch (_) {}

    if (!apt) {
      apt = getStoredAppointmentById(resolvedParams.id);
    }

    if (!apt) {
      return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
    }

    if (!isAdmin && !isReception && apt.barberId !== resolvedBarberId) {
      return NextResponse.json(
        { error: "Você só pode alterar agendamentos da sua própria agenda." },
        { status: 403 }
      );
    }

    updateStoredAppointment(resolvedParams.id, { status: safeStatus });

    if (fromDb) {
      const updated = await prisma.appointment.update({
        where: { id: resolvedParams.id },
        data: { status: safeStatus },
      });

      if (safeStatus === "CANCELLED") {
        await refundAppointmentWalletIfNeeded(
          resolvedParams.id,
          session.user?.name || "Equipe Pedro Figueira"
        );
      }

      return NextResponse.json(updated);
    }

    return NextResponse.json({ success: true, id: resolvedParams.id, status: safeStatus });
  } catch {
    return NextResponse.json({ error: "Erro ao atualizar agendamento." }, { status: 500 });
  }
}
