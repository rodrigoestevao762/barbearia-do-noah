import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getBrazilNow } from "@/lib/timezone";
import { resolveSessionStaffAccess, round2 } from "@/lib/wallet";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { isAdmin } = resolveSessionStaffAccess(session);
    if (!session || !isAdmin) {
      return NextResponse.json(
        { error: "Gorjetas são exclusivas do painel do gestor." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const monthParam = searchParams.get("month");

    let whereClause: any = {};
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      whereClause.receivedAt = {
        gte: new Date(`${dateParam}T00:00:00-03:00`),
        lte: new Date(`${dateParam}T23:59:59-03:00`),
      };
    } else if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      const [y, m] = monthParam.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      whereClause.receivedAt = {
        gte: new Date(`${monthParam}-01T00:00:00-03:00`),
        lte: new Date(`${monthParam}-${String(lastDay).padStart(2, "0")}T23:59:59-03:00`),
      };
    }

    const tips = await prisma.tipEntry.findMany({
      where: whereClause,
      orderBy: { receivedAt: "desc" },
    });

    return NextResponse.json(tips, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch (error) {
    console.error("Erro GET /api/tips:", error);
    return NextResponse.json({ error: "Erro ao buscar gorjetas." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { isAdmin } = resolveSessionStaffAccess(session);
    if (!session || !isAdmin) {
      return NextResponse.json(
        { error: "Apenas o gestor Pedro Figueira pode lançar gorjetas." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { amount, description, paymentMethod, clientName, date } = body;

    const parsedAmount = round2(Number(amount));
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > 5000) {
      return NextResponse.json(
        { error: "Informe um valor de gorjeta válido." },
        { status: 400 }
      );
    }

    const targetDateStr =
      date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : getBrazilNow().date;

    const tip = await prisma.tipEntry.create({
      data: {
        amount: parsedAmount,
        description:
          (description && String(description).trim().slice(0, 180)) ||
          "Gorjeta recebida na barbearia",
        paymentMethod: paymentMethod || "PIX",
        clientName: clientName ? String(clientName).trim().slice(0, 80) : null,
        receivedAt: new Date(`${targetDateStr}T12:00:00-03:00`),
      },
    });

    return NextResponse.json({
      success: true,
      tip,
      message: `Gorjeta de R$ ${parsedAmount.toFixed(2)} contabilizada nos ganhos da barbearia!`,
    });
  } catch (error) {
    console.error("Erro POST /api/tips:", error);
    return NextResponse.json({ error: "Erro ao registrar gorjeta." }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const { isAdmin } = resolveSessionStaffAccess(session);
    if (!session || !isAdmin) {
      return NextResponse.json({ error: "Permissão insuficiente." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID da gorjeta é obrigatório." }, { status: 400 });
    }

    await prisma.tipEntry.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Erro DELETE /api/tips:", error);
    return NextResponse.json({ error: "Erro ao remover gorjeta." }, { status: 500 });
  }
}
