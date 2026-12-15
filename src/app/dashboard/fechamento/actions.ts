"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveSessionStaffAccess } from "@/lib/wallet";
import {
  BARBERS,
  GENERAL_BARBER_RATE,
  GENERAL_HOUSE_RATE,
  isOwnerBarberId,
  computeAppointmentSplit,
} from "@/lib/barbers";
import {
  getAppointmentsForDate,
  getStoredClosingsForDate,
  addStoredClosing,
  getLocalDateString,
} from "@/lib/appointments-store";
import { getStoredProductSalesForDate } from "@/lib/product-sales-store";

const round2 = (n: number) => Math.round(n * 100) / 100;

function computeFechamentoSummary(
  appointments: any[],
  rawClosings: any[],
  productSales: any[] = [],
  tips: any[] = []
) {
  let totalRevenue = 0;

  const barberRevenues = BARBERS.map((barber) => {
    const bApts = appointments.filter((app) =>
      barber.isOwner ? isOwnerBarberId(app.barberId) : app.barberId === barber.id
    );
    const bSales = productSales.filter((sale) =>
      barber.isOwner ? isOwnerBarberId(sale.barberId) : sale.barberId === barber.id
    );

    let total = 0;
    let commission = 0;
    let ownerShare = 0;

    for (const app of bApts) {
      const split = computeAppointmentSplit(app, Boolean(barber.isOwner));
      total = round2(total + split.gross);
      commission = round2(commission + split.barberShare);
      ownerShare = round2(ownerShare + split.houseShare);
    }

    for (const sale of bSales) {
      const sGross = round2(Number(sale.totalPrice || 0));
      const sComm = barber.isOwner ? 0 : round2(Number(sale.barberCommission || 0));
      const sHouse = barber.isOwner ? sGross : round2(Number(sale.houseShare || 0));
      total = round2(total + sGross);
      commission = round2(commission + sComm);
      ownerShare = round2(ownerShare + sHouse);
    }

    totalRevenue = round2(totalRevenue + total);

    return {
      id: barber.id,
      name: barber.name,
      role: barber.isOwner ? "Gestor da Barbearia" : "Barbeiro da Equipe",
      avatar: barber.avatar,
      total,
      commission,
      houseShare: ownerShare,
      rate: barber.isOwner ? 1 : GENERAL_BARBER_RATE,
      isOwner: Boolean(barber.isOwner),
      aptsCount: bApts.length,
      productSalesCount: bSales.length,
    };
  });

  const tipsTotal = round2(tips.reduce((acc, t) => acc + Number(t.amount || 0), 0));
  totalRevenue = round2(totalRevenue + tipsTotal);

  const ownerRow = barberRevenues.find((b) => b.isOwner);
  const employeeRows = barberRevenues.filter((b) => !b.isOwner);

  const totalCommissions = round2(
    employeeRows.reduce((acc, b) => acc + b.commission, 0)
  );
  const houseShare = round2(
    (ownerRow ? ownerRow.total : 0) +
      tipsTotal +
      employeeRows.reduce((acc, b) => acc + b.houseShare, 0)
  );

  const sanitizedClosings = rawClosings.map((c: any) => ({
    ...c,
    closedBy: !c.closedBy ? "Pedro Figueira (Gestor)" : c.closedBy,
  }));

  return {
    totalRevenue,
    totalCommissions,
    houseShare,
    tipsTotal,
    tipsList: tips,
    commissionRate: GENERAL_BARBER_RATE,
    houseRate: GENERAL_HOUSE_RATE,
    barberRevenues,
    closings: sanitizedClosings,
  };
}

export async function getFechamentoData(dateStr?: string) {
  try {
    const session = await getServerSession(authOptions);
    const { isAdmin, isEmployee } = resolveSessionStaffAccess(session);
    if (!session?.user || (!isAdmin && !isEmployee)) {
      throw new Error("Acesso não autorizado ao fechamento.");
    }

    const targetDateStr = dateStr || getLocalDateString();
    const start = new Date(`${targetDateStr}T00:00:00-03:00`);
    const end = new Date(`${targetDateStr}T23:59:59.999-03:00`);

    let appointments: any[] = [];
    let closings: any[] = [];
    let productSales: any[] = [];
    let tips: any[] = [];

    try {
      appointments = await prisma.appointment.findMany({
        where: {
          date: { gte: start, lte: end },
          status: "COMPLETED",
        },
        include: { service: true, barber: true },
      });

      closings = await prisma.cashClosing.findMany({
        where: { date: { gte: start, lte: end } },
        orderBy: { createdAt: "desc" },
      });

      productSales = await prisma.productSale.findMany({
        where: { soldAt: { gte: start, lte: end } },
      });

      tips = await prisma.tipEntry.findMany({
        where: { receivedAt: { gte: start, lte: end } },
        orderBy: { receivedAt: "desc" },
      });
    } catch {
      const storedApts = getAppointmentsForDate(targetDateStr, null);
      appointments = storedApts.filter(
        (a) => a.status === "COMPLETED" || a.status === "CONFIRMED"
      );
      closings = getStoredClosingsForDate(targetDateStr);
      productSales = getStoredProductSalesForDate(targetDateStr, null);
    }

    return {
      success: true as const,
      data: computeFechamentoSummary(appointments, closings, productSales, tips),
    };
  } catch (error: unknown) {
    console.error("Action error:", error);
    const targetDateStr = dateStr || getLocalDateString();
    const storedApts = getAppointmentsForDate(targetDateStr, null);
    const completedApts = storedApts.filter(
      (a) => a.status === "COMPLETED" || a.status === "CONFIRMED"
    );
    const rawClosings = getStoredClosingsForDate(targetDateStr);
    const storedSales = getStoredProductSalesForDate(targetDateStr, null);

    return {
      success: true as const,
      data: computeFechamentoSummary(completedApts, rawClosings, storedSales),
    };
  }
}

export async function closeCashRegister(data: {
  totalRevenue: number;
  barberRevenues: string;
  closedBy: string;
  dateStr: string;
}) {
  try {
    const session = await getServerSession(authOptions);
    const { isAdmin } = resolveSessionStaffAccess(session);
    if (!session?.user || !isAdmin) {
      return { success: false, error: "Apenas o gestor Pedro Figueira pode fechar o caixa." };
    }

    const closingDate = new Date(`${data.dateStr}T23:59:59-03:00`);

    try {
      const closing = await prisma.cashClosing.create({
        data: {
          date: closingDate,
          totalRevenue: data.totalRevenue,
          totalExpenses: 0,
          barberRevenues: data.barberRevenues,
          closedBy: data.closedBy,
        },
      });
      return { success: true, data: closing };
    } catch {
      const storedClosing = addStoredClosing({
        id: `closing-${Date.now()}`,
        date: closingDate.toISOString(),
        totalRevenue: data.totalRevenue,
        totalExpenses: 0,
        barberRevenues: data.barberRevenues,
        closedBy: data.closedBy,
        createdAt: new Date().toISOString(),
      });
      return { success: true, data: storedClosing };
    }
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
