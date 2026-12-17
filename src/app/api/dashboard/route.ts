import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  BARBERS,
  OWNER_BARBER_ID,
  getBarberById,
  isOwnerBarberId,
  computeAppointmentSplit,
} from '@/lib/barbers';
import { OFFICIAL_SERVICES } from '@/lib/services';
import {
  getAppointmentsForDate,
  getAllStoredAppointments,
  updateStoredAppointmentStatus,
  updateStoredAppointment,
  getStoredAppointmentById,
  getLocalDateString,
} from '@/lib/appointments-store';
import { parseBrazilDateTime, getBrazilDateAndTimeString } from '@/lib/timezone';
import { parseExpenseRecord } from '@/lib/expenses';
import { getAllStoredProductSales, getStoredProductSalesForDate } from '@/lib/product-sales-store';
import { buildWeeklySummary, getWeekBoundsBrazil } from '@/lib/weekly-summary';
import { refundAppointmentWalletIfNeeded } from '@/lib/wallet';

export const dynamic = 'force-dynamic';

const round2 = (n: number) => Math.round(n * 100) / 100;

function resolveDashboardAccess(session: any) {
  const userRole = (session?.user as any)?.role || "CLIENT";
  const userBarberId = (session?.user as any)?.barberId as string | undefined;
  const userEmail = session?.user?.email?.toLowerCase();
  const isReception = userRole === "RECEPTION";
  const resolvedBarberId =
    userBarberId ||
    BARBERS.find((b) => b.email.toLowerCase() === userEmail)?.id ||
    OWNER_BARBER_ID;

  const isEmployee =
    !isReception &&
    (userRole === "BARBER" ||
      (userRole === "ADMIN" && !isOwnerBarberId(resolvedBarberId)));
  const isOwner = !isReception && !isEmployee && userRole === "ADMIN";
  return { userRole, userEmail, resolvedBarberId, isEmployee, isOwner, isReception };
}

function sumCategories(list: ReturnType<typeof parseExpenseRecord>[]) {
  return {
    INSUMOS: round2(list.filter((e) => e.category === "INSUMOS").reduce((a, e) => a + e.amount, 0)),
    FIXA: round2(list.filter((e) => e.category === "FIXA").reduce((a, e) => a + e.amount, 0)),
    VALE: round2(list.filter((e) => e.category === "VALE").reduce((a, e) => a + e.amount, 0)),
    OUTROS: round2(list.filter((e) => e.category === "OUTROS").reduce((a, e) => a + e.amount, 0)),
  };
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json(
        { error: "Acesso não autorizado. Faça login para continuar." },
        { status: 401 }
      );
    }

    const { userRole, resolvedBarberId, isEmployee, isReception } = resolveDashboardAccess(session);
    const userId = (session.user as any)?.id;

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date") || getLocalDateString();
    const weekDateParam = searchParams.get("weekDate") || dateParam;
    const barberFilterParam = searchParams.get("barberId") || "all";

    // 1. FLUXO DO CLIENTE
    if (userRole === "CLIENT") {
      const userEmail = session?.user?.email?.trim().toLowerCase();
      const userPhone = (session?.user as any)?.phone?.replace(/\D/g, "");

      try {
        const clientUser: any = await prisma.user.findFirst({
          where: {
            OR: [
              ...(userId ? [{ id: userId }] : []),
              ...(userEmail ? [{ email: { equals: userEmail, mode: "insensitive" as const } }] : []),
              ...(userPhone
                ? [
                    { phone: userPhone },
                    { phone: userPhone.startsWith("55") ? userPhone.slice(2) : `55${userPhone}` },
                  ]
                : []),
            ],
          },
          include: {
            appointments: {
              include: { service: true, barber: true },
              orderBy: { date: "desc" },
            },
          },
        });

        const dbApts: any[] = clientUser?.appointments || [];
        const memApts: any[] = getAllStoredAppointments().filter(
          (a: any) =>
            (clientUser && a.user?.id === clientUser.id) ||
            (userId && a.user?.id === userId) ||
            (userEmail && a.user?.email?.toLowerCase() === userEmail) ||
            (userPhone && a.user?.phone?.replace(/\D/g, "").includes(userPhone)) ||
            (userPhone && a.user?.phone && userPhone.includes(a.user.phone.replace(/\D/g, "")))
        );

        const map = new Map<string, any>();
        dbApts.forEach((a: any) => map.set(a.id, a));
        memApts.forEach((a: any) => {
          if (!map.has(a.id)) map.set(a.id, a);
        });

        const appointments = Array.from(map.values())
          .filter((a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir"))
          .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime());

        const effectiveClient = {
          id: clientUser?.id || userId || "client-id",
          name: clientUser?.name || session?.user?.name || "Cliente VIP",
          email: clientUser?.email || session?.user?.email || "",
          phone: clientUser?.phone || (session?.user as any)?.phone || "",
          walletBalance: round2(Number(clientUser?.walletBalance || 0)),
        };

        return NextResponse.json({
          isClient: true,
          client: effectiveClient,
          appointments,
        });
      } catch (_) {
        const allApts = getAllStoredAppointments();
        const clientApts = allApts
          .filter(
            (a) =>
              (userId && a.user?.id === userId) ||
              (userEmail && a.user?.email?.toLowerCase() === userEmail) ||
              (userPhone && a.user?.phone?.replace(/\D/g, "").includes(userPhone)) ||
              (userPhone && a.user?.phone && userPhone.includes(a.user.phone.replace(/\D/g, "")))
          )
          .filter((a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir"));

        return NextResponse.json({
          isClient: true,
          client: {
            id: userId || "client-fallback",
            name: session?.user?.name || "Cliente VIP",
            email: session?.user?.email || "",
            phone: (session?.user as any)?.phone || "",
          },
          appointments: clientApts,
        });
      }
    }

    // 2. BUSCA AGENDAMENTOS DO DIA SELECIONADO (UNIDADE MATRIZ)
    const startOfDay = new Date(`${dateParam}T00:00:00-03:00`);
    const endOfDay = new Date(`${dateParam}T23:59:59-03:00`);

    let allDayAppointments: any[] = [];
    let upcomingAppointments: any[] = [];

    try {
      const dbAppointments = await prisma.appointment.findMany({
        where: { date: { gte: startOfDay, lte: endOfDay } },
        include: {
          service: true,
          user: { select: { id: true, name: true, email: true, phone: true, role: true } },
          barber: true,
        },
        orderBy: { date: "asc" },
      });

      const memAppointments = getAppointmentsForDate(dateParam, null);
      const map = new Map<string, any>();
      (dbAppointments || []).forEach((a) => map.set(a.id, a));
      (memAppointments || []).forEach((a) => {
        const existing = map.get(a.id);
        if (!existing) {
          map.set(a.id, a);
        } else if (a.requestedDate && !existing.requestedDate) {
          map.set(a.id, { ...existing, requestedDate: a.requestedDate });
        }
      });

      const normalizeAptUser = (a: any) =>
        a?.clientName && (!a.user?.name || a.user?.role === "WALKIN" || a.userId === "balcao-sistema")
          ? { ...a, user: { ...(a.user || {}), id: a.user?.id || "balcao-sistema", name: a.clientName } }
          : a;

      allDayAppointments = Array.from(map.values())
        .map(normalizeAptUser)
        .filter((a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir"));

      upcomingAppointments = await prisma.appointment.findMany({
        where: {
          date: { gte: new Date() },
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        include: {
          service: true,
          user: { select: { id: true, name: true, email: true, phone: true, role: true } },
          barber: true,
        },
        orderBy: { date: "asc" },
        take: 25,
      });
    } catch (_) {
      allDayAppointments = getAppointmentsForDate(dateParam, null).filter(
        (a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir")
      );
    }

    // 2.1 Carrega vendas de produtos & bebidas do dia
    let allDayProductSales: any[] = [];
    try {
      const dbDaySales = await prisma.productSale.findMany({
        where: { soldAt: { gte: startOfDay, lte: endOfDay } },
        orderBy: { soldAt: "desc" },
      });
      const memDaySales = getStoredProductSalesForDate(dateParam, null);
      const sMap = new Map<string, any>();
      (dbDaySales || []).forEach((s) => sMap.set(s.id, s));
      (memDaySales || []).forEach((s) => {
        if (!sMap.has(s.id)) sMap.set(s.id, s);
      });
      allDayProductSales = Array.from(sMap.values()).sort(
        (a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime()
      );
    } catch {
      allDayProductSales = getStoredProductSalesForDate(dateParam, null);
    }

    // 2.2 Carrega gorjetas do dia e solicitações pendentes de saldo (apenas gestor usa no painel)
    let allDayTips: any[] = [];
    let walletSummary: {
      pendingRequests: any[];
      pendingCount: number;
      totalPendingAmount: number;
      totalConfirmedBalances: number;
    } = {
      pendingRequests: [],
      pendingCount: 0,
      totalPendingAmount: 0,
      totalConfirmedBalances: 0,
    };

    try {
      allDayTips = await prisma.tipEntry.findMany({
        where: { receivedAt: { gte: startOfDay, lte: endOfDay } },
        orderBy: { receivedAt: "desc" },
      });
    } catch {}

    if (!isEmployee && !isReception) {
      try {
        const [pendingWallet, walletUsers] = await Promise.all([
          prisma.walletTransaction.findMany({
            where: { type: "TOPUP", status: "PENDING" },
            orderBy: { createdAt: "desc" },
          }),
          prisma.user.aggregate({
            where: { role: "CLIENT", id: { not: "balcao-sistema" }, walletBalance: { gt: 0 } },
            _sum: { walletBalance: true },
          }),
        ]);
        walletSummary = {
          pendingRequests: pendingWallet,
          pendingCount: pendingWallet.length,
          totalPendingAmount: round2(pendingWallet.reduce((a, t) => a + Number(t.amount || 0), 0)),
          totalConfirmedBalances: round2(Number(walletUsers._sum.walletBalance || 0)),
        };
      } catch {}
    }

    const memAll = getAllStoredAppointments();
    const minTimestamp = Date.now() - 30 * 60 * 1000;
    const memUpcoming = memAll
      .filter(
        (a) =>
          (a.status === 'PENDING' || a.status === 'CONFIRMED') &&
          new Date(a.date).getTime() >= minTimestamp &&
          !a.id?.includes('almir') &&
          !a.user?.name?.toLowerCase().includes('almir')
      )
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const upcomingMap = new Map<string, any>();
    (upcomingAppointments || []).forEach((a: any) => upcomingMap.set(a.id, a));
    memUpcoming.forEach((a: any) => {
      if (!upcomingMap.has(a.id)) upcomingMap.set(a.id, a);
    });
    upcomingAppointments = Array.from(upcomingMap.values())
      .map((a: any) =>
        a?.clientName && (!a.user?.name || a.user?.role === "WALKIN" || a.userId === "balcao-sistema")
          ? { ...a, user: { ...(a.user || {}), id: a.user?.id || "balcao-sistema", name: a.clientName } }
          : a
      )
      .filter((a: any) => !a.id?.includes('almir') && !a.user?.name?.toLowerCase().includes('almir'))
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 30);

    // 2.5 FLUXO DA CONTA RECEPÇÃO (Somente operacional: agenda, confirmações e balcão — zero faturamento)
    if (isReception) {
      let displayAppointments = allDayAppointments;
      let displayUpcoming = upcomingAppointments;

      if (barberFilterParam !== "all") {
        const targetBarber = BARBERS.find((b) => b.id === barberFilterParam);
        if (targetBarber) {
          displayAppointments = allDayAppointments.filter((apt) =>
            targetBarber.isOwner
              ? isOwnerBarberId(apt.barberId)
              : apt.barberId === targetBarber.id
          );
          displayUpcoming = upcomingAppointments.filter((apt) =>
            targetBarber.isOwner
              ? isOwnerBarberId(apt.barberId)
              : apt.barberId === targetBarber.id
          );
        }
      }

      const sanitizeForReception = (a: any) => ({
        id: a.id,
        date: a.date,
        status: a.status,
        barberId: a.barberId,
        clientName: a.clientName,
        requestedDate: a.requestedDate,
        isWalkIn: a.isWalkIn,
        paymentMethod: a.paymentMethod,
        user: a.user
          ? { id: a.user.id, name: a.user.name, phone: a.user.phone }
          : undefined,
        service: a.service
          ? { id: a.service.id, name: a.service.name, duration: a.service.duration }
          : undefined,
        barber: a.barber
          ? { id: a.barber.id, name: a.barber.name }
          : undefined,
      });

      return NextResponse.json({
        isClient: false,
        isOwner: false,
        isReception: true,
        userRole: "RECEPTION",
        activeFilter: barberFilterParam,
        selectedDate: dateParam,
        todayCount: displayAppointments.length,
        completedCount: displayAppointments.filter((a) => a.status === "COMPLETED").length,
        pendingCount: displayAppointments.filter(
          (a) => a.status === "PENDING" || a.status === "CONFIRMED"
        ).length,
        clientsCount: displayAppointments.length,
        appointments: displayAppointments.map(sanitizeForReception),
        upcomingAppointments: displayUpcoming.map(sanitizeForReception),
        barbersList: BARBERS.map((b) => ({
          id: b.id,
          name: b.name,
          avatar: b.avatar,
          specialty: b.specialty,
          isOwner: b.isOwner,
        })),
      });
    }

    // 3. DETALHAMENTO POR BARBEIRO (48% GERAL / 40% QUÍMICA + PRODUTOS 15%/20% · BEBIDAS 0% · PEDRO FIGUEIRA = GESTOR)
    const breakdown = BARBERS.map((barber) => {
      const barberApts = allDayAppointments.filter((apt) =>
        barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
      );
      const barberSales = allDayProductSales.filter((sale) =>
        barber.isOwner ? isOwnerBarberId(sale.barberId) : sale.barberId === barber.id
      );

      const completed = barberApts.filter((apt) => apt.status === "COMPLETED");
      let serviceRevenue = 0;
      let serviceCommission = 0;
      let serviceHouseShare = 0;
      let generalRevenue = 0;
      let chemicalRevenue = 0;

      for (const apt of completed) {
        const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
        serviceRevenue = round2(serviceRevenue + split.gross);
        serviceCommission = round2(serviceCommission + split.barberShare);
        serviceHouseShare = round2(serviceHouseShare + split.houseShare);
        if (split.hasChemical) {
          chemicalRevenue = round2(chemicalRevenue + split.gross);
        } else {
          generalRevenue = round2(generalRevenue + split.gross);
        }
      }

      let productRevenue = 0;
      let productCommission = 0;
      let productHouseShare = 0;
      for (const sale of barberSales) {
        const grossSale = round2(Number(sale.totalPrice || 0));
        const commSale = barber.isOwner
          ? sale.category === "BEBIDA"
            ? 0
            : grossSale
          : round2(Number(sale.barberCommission || 0));
        const houseSale = barber.isOwner ? grossSale : round2(Number(sale.houseShare || 0));
        productRevenue = round2(productRevenue + grossSale);
        productCommission = round2(productCommission + commSale);
        productHouseShare = round2(productHouseShare + houseSale);
      }

      const revenue = round2(serviceRevenue + productRevenue);
      const commission = round2(serviceCommission + productCommission);
      const houseShare = round2(serviceHouseShare + productHouseShare);

      return {
        id: barber.id,
        name: barber.name,
        role: barber.isOwner ? "Gestor da Barbearia" : "Barbeiro da Equipe",
        avatar: barber.avatar,
        phone: barber.phone,
        phoneDisplay: barber.phoneDisplay,
        commissionRate: barber.commissionRate,
        chemicalCommissionRate: barber.chemicalCommissionRate,
        isOwner: Boolean(barber.isOwner),
        totalApts: barberApts.length,
        completedApts: completed.length,
        serviceRevenue,
        productRevenue,
        productSalesCount: barberSales.length,
        serviceCommission,
        productCommission,
        revenue,
        generalRevenue,
        chemicalRevenue,
        commission,
        houseShare,
      };
    });

    const allCompleted = allDayAppointments.filter((apt) => apt.status === "COMPLETED");
    const totalServicesGross = round2(allCompleted.reduce((acc, apt) => acc + (apt.service?.price || 0), 0));
    const totalProductsGross = round2(allDayProductSales.reduce((acc, s) => acc + Number(s.totalPrice || 0), 0));
    const dayTipsTotal = round2(allDayTips.reduce((acc, t) => acc + Number(t.amount || 0), 0));
    const totalGrossShop = round2(totalServicesGross + totalProductsGross + dayTipsTotal);
    const ownerDayBreakdown = breakdown.find((b) => b.isOwner) || breakdown[0];
    const employeeDayBreakdowns = breakdown.filter((b) => !b.isOwner);
    const totalCommissionsToPay = round2(
      employeeDayBreakdowns.reduce((acc, b) => acc + b.commission, 0)
    );
    const houseNetProfit = round2(
      (ownerDayBreakdown?.revenue || 0) +
        dayTipsTotal +
        employeeDayBreakdowns.reduce((acc, b) => acc + b.houseShare, 0)
    );
    const ticketMedio = allCompleted.length > 0 ? totalServicesGross / allCompleted.length : 0;

    // 4. CÁLCULO MENSAL + SEMANAL COMPLETO + DIA A DIA
    const monthParam = searchParams.get("month") || dateParam.slice(0, 7);
    const [mYear, mMonth] = monthParam.split("-").map(Number);
    const lastDayOfMonth = new Date(mYear, mMonth, 0).getDate();
    const startOfMonth = new Date(`${monthParam}-01T00:00:00-03:00`);
    const endOfMonth = new Date(`${monthParam}-${String(lastDayOfMonth).padStart(2, "0")}T23:59:59-03:00`);
    const weekBounds = getWeekBoundsBrazil(weekDateParam);
    const rangeStart = startOfMonth < weekBounds.startAt ? startOfMonth : weekBounds.startAt;
    const rangeEnd = endOfMonth > weekBounds.endAt ? endOfMonth : weekBounds.endAt;

    let rangeAllApts: any[] = [];
    let rangeExpensesList: ReturnType<typeof parseExpenseRecord>[] = [];
    let rangeProductSales: any[] = [];
    let rangeTipsList: any[] = [];

    try {
      const dbRangeApts = await prisma.appointment.findMany({
        where: {
          date: { gte: rangeStart, lte: rangeEnd },
          status: { in: ["COMPLETED", "CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"] },
        },
        include: { service: true, user: { select: { id: true, name: true, phone: true } } },
      });

      const memRangeApts = getAllStoredAppointments().filter((a: any) => {
        if (!["COMPLETED", "CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"].includes(a.status)) {
          return false;
        }
        const d = new Date(a.date);
        return d >= rangeStart && d <= rangeEnd;
      });

      const rangeMap = new Map<string, any>();
      (dbRangeApts || []).forEach((a: any) => rangeMap.set(a.id, a));
      (memRangeApts || []).forEach((a: any) => {
        if (!rangeMap.has(a.id)) rangeMap.set(a.id, a);
      });
      rangeAllApts = Array.from(rangeMap.values()).filter(
        (a: any) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir")
      );

      const [dbRangeExpenses, dbRangeSales, dbRangeTips] = await Promise.all([
        prisma.expense.findMany({
          where: { date: { gte: rangeStart, lte: rangeEnd } },
          orderBy: { date: "desc" },
        }),
        prisma.productSale.findMany({
          where: { soldAt: { gte: rangeStart, lte: rangeEnd } },
          orderBy: { soldAt: "desc" },
        }),
        prisma.tipEntry.findMany({
          where: { receivedAt: { gte: rangeStart, lte: rangeEnd } },
          orderBy: { receivedAt: "desc" },
        }),
      ]);

      rangeExpensesList = (dbRangeExpenses || []).map(parseExpenseRecord);
      rangeTipsList = dbRangeTips || [];

      const memRangeSales = getAllStoredProductSales().filter((s) => {
        const d = new Date(s.soldAt);
        return d >= rangeStart && d <= rangeEnd;
      });
      const msMap = new Map<string, any>();
      (dbRangeSales || []).forEach((s) => msMap.set(s.id, s));
      memRangeSales.forEach((s) => {
        if (!msMap.has(s.id)) msMap.set(s.id, s);
      });
      rangeProductSales = Array.from(msMap.values()).sort(
        (a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime()
      );
    } catch (_) {
      rangeAllApts = getAllStoredAppointments().filter((a: any) => {
        if (!["COMPLETED", "CONFIRMED", "PENDING", "RESCHEDULE_REQUESTED"].includes(a.status)) {
          return false;
        }
        const d = new Date(a.date);
        return (
          d >= rangeStart &&
          d <= rangeEnd &&
          !a.id?.includes("almir") &&
          !a.user?.name?.toLowerCase().includes("almir")
        );
      });
      rangeProductSales = getAllStoredProductSales().filter((s) => {
        const d = new Date(s.soldAt);
        return d >= rangeStart && d <= rangeEnd;
      });
    }

    const monthAllApts = rangeAllApts.filter((a: any) => {
      const d = new Date(a.date);
      return d >= startOfMonth && d <= endOfMonth;
    });
    const monthExpensesList = rangeExpensesList.filter((e) => {
      const d = new Date(e.date);
      return d >= startOfMonth && d <= endOfMonth;
    });
    const monthProductSales = rangeProductSales.filter((s) => {
      const d = new Date(s.soldAt);
      return d >= startOfMonth && d <= endOfMonth;
    });
    const monthTipsList = rangeTipsList.filter((t) => {
      const d = new Date(t.receivedAt);
      return d >= startOfMonth && d <= endOfMonth;
    });
    const studioMonthTipsTotal = round2(
      monthTipsList.reduce((acc, t) => acc + Number(t.amount || 0), 0)
    );

    const weeklySummary = buildWeeklySummary({
      anchorDateStr: weekDateParam,
      appointments: rangeAllApts,
      expenses: rangeExpensesList,
      productSales: rangeProductSales,
      tips: rangeTipsList,
    });

    const monthCompletedApts = monthAllApts.filter((a: any) => a.status === "COMPLETED");
    const monthScheduledApts = monthAllApts.filter((a: any) => a.status !== "COMPLETED");

    const studioMonthExpensesList = monthExpensesList.filter(
      (e) => e.barberId === "studio" || isOwnerBarberId(e.barberId)
    );
    const studioExpensesByCategory = sumCategories(studioMonthExpensesList);
    const studioMonthExpenses = round2(
      studioMonthExpensesList.reduce((acc, e) => acc + e.amount, 0)
    );

    const barbersMonthly = BARBERS.map((barber) => {
      const comp = monthCompletedApts.filter((apt) =>
        barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
      );
      const sched = monthScheduledApts.filter((apt) =>
        barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
      );

      const bMonthSales = monthProductSales.filter((sale) =>
        barber.isOwner ? isOwnerBarberId(sale.barberId) : sale.barberId === barber.id
      );

      let gross = 0;
      let generalGross = 0;
      let chemicalGross = 0;
      let productGross = 0;
      let commission = 0;
      let productCommission = 0;
      let houseShare = 0;

      for (const apt of comp) {
        const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
        gross = round2(gross + split.gross);
        commission = round2(commission + split.barberShare);
        houseShare = round2(houseShare + split.houseShare);
        if (split.hasChemical) {
          chemicalGross = round2(chemicalGross + split.gross);
        } else {
          generalGross = round2(generalGross + split.gross);
        }
      }

      for (const sale of bMonthSales) {
        const sGross = round2(Number(sale.totalPrice || 0));
        const sComm = barber.isOwner ? 0 : round2(Number(sale.barberCommission || 0));
        const sHouse = barber.isOwner ? sGross : round2(Number(sale.houseShare || 0));
        gross = round2(gross + sGross);
        productGross = round2(productGross + sGross);
        commission = round2(commission + sComm);
        productCommission = round2(productCommission + sComm);
        houseShare = round2(houseShare + sHouse);
      }

      let expected = 0;
      let expectedCommission = 0;
      let expectedHouseShare = 0;
      for (const apt of sched) {
        const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
        expected = round2(expected + split.gross);
        expectedCommission = round2(expectedCommission + split.barberShare);
        expectedHouseShare = round2(expectedHouseShare + split.houseShare);
      }

      const personalExps = barber.isOwner
        ? studioMonthExpensesList
        : monthExpensesList.filter((e) => e.barberId === barber.id);
      const vales = round2(personalExps.reduce((acc, e) => acc + e.amount, 0));
      const expensesByCategory = sumCategories(personalExps);
      const netProfit = barber.isOwner
        ? round2(gross - studioMonthExpenses)
        : round2(commission - vales);

      return {
        id: barber.id,
        name: barber.name,
        avatar: barber.avatar,
        isOwner: Boolean(barber.isOwner),
        gross,
        generalGross,
        chemicalGross,
        productGross,
        productCommission,
        productSalesCount: bMonthSales.length,
        expected,
        expectedCommission,
        expectedHouseShare,
        commission,
        houseShare,
        vales,
        netProfit,
        completedCount: comp.length,
        scheduledCount: sched.length,
        ticketMedio: comp.length > 0 ? gross / comp.length : 0,
        expensesByCategory,
        expensesList: personalExps,
      };
    });

    const ownerMonthly = barbersMonthly.find((b) => b.isOwner) || barbersMonthly[0];
    const employeesMonthly = barbersMonthly.filter((b) => !b.isOwner);

    const studioMonthGross = round2(barbersMonthly.reduce((a, b) => a + b.gross, 0) + studioMonthTipsTotal);
    const studioMonthExpected = round2(barbersMonthly.reduce((a, b) => a + b.expected, 0));
    const employeesMonthCommissionTotal = round2(
      employeesMonthly.reduce((a, b) => a + b.commission, 0)
    );
    const employeesMonthHouseShareTotal = round2(
      employeesMonthly.reduce((a, b) => a + b.houseShare, 0)
    );
    const employeesMonthExpectedHouseShareTotal = round2(
      employeesMonthly.reduce((a, b) => a + b.expectedHouseShare, 0)
    );
    const employeesMonthValesTotal = round2(
      employeesMonthly.reduce((a, b) => a + b.vales, 0)
    );

    const ownerMonthNetProduction = round2(
      ownerMonthly.gross + employeesMonthHouseShareTotal + studioMonthTipsTotal
    );
    const ownerMonthExpectedNet = round2(
      ownerMonthly.expected + employeesMonthExpectedHouseShareTotal
    );
    const studioMonthNetProfit = round2(ownerMonthNetProduction - studioMonthExpenses);

    // Construção do Faturamento Dia a Dia (01 até o último dia do mês com acumulado)
    const WEEKDAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const aptsByDay = new Map<string, any[]>();
    monthAllApts.forEach((apt: any) => {
      const dStr = getBrazilDateAndTimeString(apt.date).date;
      if (!aptsByDay.has(dStr)) aptsByDay.set(dStr, []);
      aptsByDay.get(dStr)!.push(apt);
    });

    const expensesByDay = new Map<string, ReturnType<typeof parseExpenseRecord>[]>();
    monthExpensesList.forEach((exp) => {
      const dStr = getBrazilDateAndTimeString(exp.date).date;
      if (!expensesByDay.has(dStr)) expensesByDay.set(dStr, []);
      expensesByDay.get(dStr)!.push(exp);
    });

    const salesByDay = new Map<string, any[]>();
    monthProductSales.forEach((sale) => {
      const dStr = getBrazilDateAndTimeString(sale.soldAt).date;
      if (!salesByDay.has(dStr)) salesByDay.set(dStr, []);
      salesByDay.get(dStr)!.push(sale);
    });

    const tipsByDay = new Map<string, any[]>();
    monthTipsList.forEach((tip) => {
      const dStr = getBrazilDateAndTimeString(tip.receivedAt).date;
      if (!tipsByDay.has(dStr)) tipsByDay.set(dStr, []);
      tipsByDay.get(dStr)!.push(tip);
    });

    let accStudioGross = 0;
    let accStudioNet = 0;
    const accBarberGross: Record<string, number> = {};
    const accBarberNet: Record<string, number> = {};
    BARBERS.forEach((b) => {
      accBarberGross[b.id] = 0;
      accBarberNet[b.id] = 0;
    });

    const fullDailyBreakdown = Array.from({ length: lastDayOfMonth }, (_, idx) => {
      const dayNum = idx + 1;
      const dayPadded = String(dayNum).padStart(2, "0");
      const dateStr = `${monthParam}-${dayPadded}`;
      const weekday = WEEKDAYS_PT[new Date(`${dateStr}T12:00:00-03:00`).getDay()];

      const dayApts = aptsByDay.get(dateStr) || [];
      const dayExps = expensesByDay.get(dateStr) || [];
      const daySales = salesByDay.get(dateStr) || [];
      const dayTips = tipsByDay.get(dateStr) || [];
      const dayTipsAmount = round2(dayTips.reduce((acc, t) => acc + Number(t.amount || 0), 0));

      const comp = dayApts.filter((a: any) => a.status === "COMPLETED");
      const sched = dayApts.filter((a: any) => a.status !== "COMPLETED");

      const studioOutflows = round2(
        dayExps
          .filter((e) => e.barberId === "studio" || isOwnerBarberId(e.barberId))
          .reduce((acc, e) => acc + e.amount, 0)
      );

      let dayStudioGross = 0;
      let dayStudioExpected = 0;
      let dayEmployeeCommissions = 0;
      let dayOwnerProduction = 0;

      const byBarber: Record<string, any> = {};

      for (const barber of BARBERS) {
        const bComp = comp.filter((apt) =>
          barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
        );
        const bSched = sched.filter((apt) =>
          barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
        );

        const bSales = daySales.filter((sale) =>
          barber.isOwner ? isOwnerBarberId(sale.barberId) : sale.barberId === barber.id
        );

        let bGross = 0;
        let bComm = 0;
        let bHouse = 0;
        for (const apt of bComp) {
          const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
          bGross = round2(bGross + split.gross);
          bComm = round2(bComm + split.barberShare);
          bHouse = round2(bHouse + split.houseShare);
        }
        for (const sale of bSales) {
          const sGross = round2(Number(sale.totalPrice || 0));
          const sComm = barber.isOwner ? 0 : round2(Number(sale.barberCommission || 0));
          const sHouse = barber.isOwner ? sGross : round2(Number(sale.houseShare || 0));
          bGross = round2(bGross + sGross);
          bComm = round2(bComm + sComm);
          bHouse = round2(bHouse + sHouse);
        }

        let bExp = 0;
        let bExpComm = 0;
        for (const apt of bSched) {
          const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
          bExp = round2(bExp + split.gross);
          bExpComm = round2(bExpComm + split.barberShare);
        }

        const bVales = barber.isOwner
          ? studioOutflows
          : round2(
              dayExps
                .filter((e) => e.barberId === barber.id)
                .reduce((acc, e) => acc + e.amount, 0)
            );

        dayStudioGross = round2(dayStudioGross + bGross);
        dayStudioExpected = round2(dayStudioExpected + bExp);
        if (!barber.isOwner) {
          dayEmployeeCommissions = round2(dayEmployeeCommissions + bComm);
        }
        dayOwnerProduction = round2(dayOwnerProduction + (barber.isOwner ? bGross : bHouse));

        const bNet = barber.isOwner ? round2(bGross - bVales) : round2(bComm - bVales);
        accBarberGross[barber.id] = round2(accBarberGross[barber.id] + bGross);
        accBarberNet[barber.id] = round2(accBarberNet[barber.id] + bNet);

        byBarber[barber.id] = {
          gross: bGross,
          expected: bExp,
          expectedCommission: bExpComm,
          commission: bComm,
          houseShare: bHouse,
          vales: bVales,
          net: bNet,
          grossAccumulated: accBarberGross[barber.id],
          netAccumulated: accBarberNet[barber.id],
          completedCount: bComp.length,
          scheduledCount: bSched.length,
        };
      }

      const dayStudioGrossFinal = round2(dayStudioGross + dayTipsAmount);
      const dayOwnerProdFinal = round2(dayOwnerProduction + dayTipsAmount);
      const dayStudioNet = round2(dayOwnerProdFinal - studioOutflows);
      accStudioGross = round2(accStudioGross + dayStudioGrossFinal);
      accStudioNet = round2(accStudioNet + dayStudioNet);

      const ownerDay = byBarber[OWNER_BARBER_ID];

      return {
        date: dateStr,
        day: dayNum,
        dayStr: `${dayPadded}/${String(mMonth).padStart(2, "0")}`,
        weekday,
        studio: {
          gross: dayStudioGrossFinal,
          expected: dayStudioExpected,
          tips: dayTipsAmount,
          employeeCommissions: dayEmployeeCommissions,
          ownerProduction: dayOwnerProdFinal,
          expenses: studioOutflows,
          net: dayStudioNet,
          grossAccumulated: accStudioGross,
          netAccumulated: accStudioNet,
          completedCount: comp.length,
          scheduledCount: sched.length,
        },
        owner: {
          ...ownerDay,
          netProduction: dayOwnerProduction,
          expenses: studioOutflows,
          net: dayStudioNet,
          netAccumulated: accStudioNet,
        },
        byBarber,
      };
    });

    // 5. ISOLAMENTO ESTRITO PARA BARBEIROS DA EQUIPE (Eric, Lucas, Tierry, Matheus, Gustavo)
    if (isEmployee) {
      const myBarber = getBarberById(resolvedBarberId);
      const myDayApts = allDayAppointments.filter((apt) => apt.barberId === myBarber.id);
      const myDaySales = allDayProductSales.filter((s) => s.barberId === myBarber.id);
      const myMonthSales = monthProductSales.filter((s) => s.barberId === myBarber.id);
      const myUpcoming = upcomingAppointments.filter((apt) => apt.barberId === myBarber.id);
      const myCompleted = myDayApts.filter((apt) => apt.status === "COMPLETED");

      let myRev = 0;
      let myComm = 0;
      for (const apt of myCompleted) {
        const split = computeAppointmentSplit(apt, false);
        myRev = round2(myRev + split.gross);
        myComm = round2(myComm + split.barberShare);
      }
      let myProductRev = 0;
      let myProductComm = 0;
      for (const s of myDaySales) {
        myProductRev = round2(myProductRev + Number(s.totalPrice || 0));
        myProductComm = round2(myProductComm + Number(s.barberCommission || 0));
      }
      myRev = round2(myRev + myProductRev);
      myComm = round2(myComm + myProductComm);
      const myTicket = myCompleted.length > 0 ? (myRev - myProductRev) / myCompleted.length : 0;

      const myDayRow = breakdown.find((b) => b.id === myBarber.id) || {
        id: myBarber.id,
        name: myBarber.name,
        role: "Barbeiro da Equipe",
        avatar: myBarber.avatar,
        commissionRate: myBarber.commissionRate,
        chemicalCommissionRate: myBarber.chemicalCommissionRate,
        isOwner: false,
        totalApts: myDayApts.length,
        completedApts: myCompleted.length,
        revenue: myRev,
        generalRevenue: myRev,
        chemicalRevenue: 0,
        commission: myComm,
        houseShare: 0,
      };

      const myMonthly =
        barbersMonthly.find((b) => b.id === myBarber.id) || barbersMonthly[1];
      const myWeeklyRaw =
        weeklySummary.barbersWeekly.find((b) => b.id === myBarber.id) || weeklySummary.barbersWeekly[1];

      return NextResponse.json({
        isClient: false,
        isOwner: false,
        userRole: "BARBER",
        currentBarber: myBarber,
        activeFilter: myBarber.id,
        selectedDate: dateParam,

        revenue: myRev,
        totalGrossShop: myRev,
        houseNetProfit: 0,
        totalCommissionsToPay: myComm,
        totalEmployeeCommissions: myComm,
        myCommission: myComm,
        houseShare: 0,
        ticketMedio: myTicket,

        todayCount: myDayApts.length,
        completedCount: myCompleted.length,
        clientsCount: myDayApts.length,
        appointments: myDayApts,
        productSales: myDaySales,
        monthProductSales: myMonthSales,
        productRevenue: myProductRev,
        productCommission: myProductComm,
        upcomingAppointments: myUpcoming,
        barberBreakdown: [{ ...myDayRow, houseShare: 0 }],
        barbersList: [myBarber],

        weeklySummary: {
          weekStart: weeklySummary.weekStart,
          weekEnd: weeklySummary.weekEnd,
          shortLabel: weeklySummary.shortLabel,
          fullLabel: weeklySummary.fullLabel,
          grossRevenue: myWeeklyRaw.gross,
          serviceGross: myWeeklyRaw.serviceGross,
          productGross: myWeeklyRaw.productGross,
          netProduction: myWeeklyRaw.commission,
          expenses: myWeeklyRaw.vales,
          netProfit: myWeeklyRaw.netPayout,
          completedCount: myWeeklyRaw.completedCount,
          scheduledCount: myWeeklyRaw.scheduledCount,
          productSalesCount: myWeeklyRaw.productSalesCount,
          expensesByCategory: myWeeklyRaw.expensesByCategory,
          expensesList: myWeeklyRaw.expensesList,
          servicesDetails: myWeeklyRaw.servicesDetails,
          productSalesDetails: myWeeklyRaw.productSalesDetails,
          days: weeklySummary.days.map((d) => {
            const bDay = d.byBarber[myBarber.id] || {
              gross: 0,
              commission: 0,
              vales: 0,
              net: 0,
              completedCount: 0,
            };
            return {
              date: d.date,
              dayStr: d.dayStr,
              weekday: d.weekday,
              gross: bDay.gross,
              netProduction: bDay.commission,
              expenses: bDay.vales,
              net: bDay.net,
              completedCount: bDay.completedCount,
            };
          }),
        },

        monthlySummary: {
          month: monthParam,
          daysInMonth: lastDayOfMonth,
          grossRevenue: myMonthly.gross,
          generalGross: myMonthly.generalGross,
          chemicalGross: myMonthly.chemicalGross,
          expectedRevenue: myMonthly.expected,
          expectedNetRevenue: myMonthly.expectedCommission,
          netProduction: myMonthly.commission,
          expenses: myMonthly.vales,
          netProfit: myMonthly.netProfit,
          completedCount: myMonthly.completedCount,
          scheduledCount: myMonthly.scheduledCount,
          ticketMedio: myMonthly.ticketMedio,
          expensesByCategory: myMonthly.expensesByCategory,
          expensesList: myMonthly.expensesList,
          dailyBreakdown: fullDailyBreakdown.map((d) => {
            const bDay = d.byBarber[myBarber.id] || {
              gross: 0,
              expected: 0,
              expectedCommission: 0,
              commission: 0,
              vales: 0,
              net: 0,
              grossAccumulated: 0,
              netAccumulated: 0,
              completedCount: 0,
              scheduledCount: 0,
            };
            return {
              date: d.date,
              day: d.day,
              dayStr: d.dayStr,
              weekday: d.weekday,
              gross: bDay.gross,
              expected: bDay.expected,
              expectedCommission: bDay.expectedCommission,
              netProduction: bDay.commission,
              expenses: bDay.vales,
              net: bDay.net,
              grossAccumulated: bDay.grossAccumulated,
              netAccumulated: bDay.netAccumulated,
              completedCount: bDay.completedCount,
              scheduledCount: bDay.scheduledCount,
            };
          }),
        },
      });
    }

    // 6. FLUXO DO GESTOR (PEDRO FIGUEIRA - ADMIN)
    let displayAppointments = allDayAppointments;
    let displayUpcoming = upcomingAppointments;

    if (barberFilterParam !== "all") {
      const targetBarber = BARBERS.find((b) => b.id === barberFilterParam);
      if (targetBarber) {
        displayAppointments = allDayAppointments.filter((apt) =>
          targetBarber.isOwner
            ? isOwnerBarberId(apt.barberId)
            : apt.barberId === targetBarber.id
        );
        displayUpcoming = upcomingAppointments.filter((apt) =>
          targetBarber.isOwner
            ? isOwnerBarberId(apt.barberId)
            : apt.barberId === targetBarber.id
        );
      }
    }

    const currentBarber = BARBERS.find((b) => b.id === barberFilterParam) || BARBERS[0];

    return NextResponse.json({
      isClient: false,
      isOwner: true,
      userRole,
      currentBarber,
      activeFilter: barberFilterParam,
      selectedDate: dateParam,

      revenue: totalGrossShop,
      totalGrossShop,
      houseNetProfit,
      totalCommissionsToPay,
      totalEmployeeCommissions: totalCommissionsToPay,
      myCommission: currentBarber.isOwner
        ? totalCommissionsToPay
        : breakdown.find((b) => b.id === currentBarber.id)?.commission || 0,
      houseShare: houseNetProfit,
      ticketMedio,

      todayCount: displayAppointments.length,
      completedCount: displayAppointments.filter((a) => a.status === "COMPLETED").length,
        clientsCount: displayAppointments.length,
      appointments: displayAppointments,
      productSales: barberFilterParam === "all"
        ? allDayProductSales
        : allDayProductSales.filter((s) =>
            isOwnerBarberId(barberFilterParam)
              ? isOwnerBarberId(s.barberId)
              : s.barberId === barberFilterParam
          ),
      monthProductSales: barberFilterParam === "all"
        ? monthProductSales
        : monthProductSales.filter((s) =>
            isOwnerBarberId(barberFilterParam)
              ? isOwnerBarberId(s.barberId)
              : s.barberId === barberFilterParam
          ),
      productRevenue: totalProductsGross,
      tipsTotal: dayTipsTotal,
      dayTipsList: allDayTips,
      walletSummary,
      upcomingAppointments: displayUpcoming,
      barberBreakdown: breakdown,
      barbersList: BARBERS,
      weeklySummary,

      monthlySummary: {
        month: monthParam,
        daysInMonth: lastDayOfMonth,
        studioGross: studioMonthGross,
        studioExpected: studioMonthExpected,
        studioTipsTotal: studioMonthTipsTotal,
        tipsList: monthTipsList,
        ownerExpectedNet: ownerMonthExpectedNet,
        ownerNetProduction: ownerMonthNetProduction,
        studioExpenses: studioMonthExpenses,
        studioNetProfit: studioMonthNetProfit,
        employeeCommissionsTotal: employeesMonthCommissionTotal,
        employeeHouseShareTotal: employeesMonthHouseShareTotal,
        employeeValesTotal: employeesMonthValesTotal,
        totalCompletedCount: monthCompletedApts.length,
        totalScheduledCount: monthScheduledApts.length,
        expensesByCategory: studioExpensesByCategory,
        expensesList: monthExpensesList,
        owner: {
          gross: ownerMonthly.gross,
          expected: ownerMonthly.expected,
          netProduction: ownerMonthly.gross,
          ownPlusHouseShare: ownerMonthNetProduction,
          expenses: studioMonthExpenses,
          netProfit: ownerMonthly.netProfit,
          completedCount: ownerMonthly.completedCount,
          scheduledCount: ownerMonthly.scheduledCount,
          ticketMedio: ownerMonthly.ticketMedio,
        },
        barbersMonthly,
        dailyBreakdown: fullDailyBreakdown,
      },
    });
  } catch (error) {
    console.error("Erro no dashboard GET:", error);
    return NextResponse.json({ error: "Erro ao buscar dados do dashboard" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
    }

    const { userRole, resolvedBarberId, isEmployee, isReception } = resolveDashboardAccess(session);

    if (userRole !== "ADMIN" && userRole !== "BARBER" && userRole !== "RECEPTION") {
      return NextResponse.json({ error: "Permissão insuficiente." }, { status: 403 });
    }

    const body = await req.json();
    const { id, status, date, time, serviceId, action, extraServiceId } = body;

    if (!id) {
      return NextResponse.json({ error: "ID do agendamento é obrigatório" }, { status: 400 });
    }

    if (action === "ADD_EXTRA_SERVICE") {
      if (isReception) {
        return NextResponse.json(
          { error: "A conta de recepção não pode alterar serviços/comissões adicionais." },
          { status: 403 }
        );
      }
      if (!extraServiceId) {
        return NextResponse.json(
          { error: "Selecione o serviço extra para adicionar." },
          { status: 400 }
        );
      }

      const extraService = OFFICIAL_SERVICES.find((s) => s.id === extraServiceId);
      if (!extraService) {
        return NextResponse.json({ error: "Serviço extra não encontrado." }, { status: 404 });
      }

      let dbApt: any = null;
      try {
        dbApt = await prisma.appointment.findUnique({
          where: { id },
          include: { service: true },
        });
      } catch (_) {}

      const storedApt = getStoredAppointmentById(id);
      const currentApt = dbApt || storedApt;

      if (!currentApt) {
        return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
      }

      if (isEmployee && currentApt.barberId !== resolvedBarberId) {
        return NextResponse.json(
          { error: "Você só pode alterar serviços dos seus próprios agendamentos." },
          { status: 403 }
        );
      }

      const baseName = currentApt.service?.name || storedApt?.service?.name || "Serviço";
      const basePrice = Number(currentApt.service?.price ?? storedApt?.service?.price ?? 0);
      const baseDuration = Number(currentApt.service?.duration ?? storedApt?.service?.duration ?? 30);

      const newName = `${baseName} + ${extraService.name}`;
      const newPrice = Math.round((basePrice + extraService.price) * 100) / 100;
      const newDuration = baseDuration + extraService.duration;
      const customServiceId = `extra-${id}`;

      const updatedServiceObj = {
        id: customServiceId,
        name: newName,
        price: newPrice,
        duration: newDuration,
      };

      updateStoredAppointment(id, { service: updatedServiceObj });

      try {
        if (dbApt) {
          await prisma.service.upsert({
            where: { id: customServiceId },
            create: {
              id: customServiceId,
              name: newName,
              description: `Atendimento com serviço extra (${extraService.name})`,
              price: newPrice,
              duration: newDuration,
            },
            update: {
              name: newName,
              description: `Atendimento com serviço extra (${extraService.name})`,
              price: newPrice,
              duration: newDuration,
            },
          });

          await prisma.appointment.update({
            where: { id },
            data: { serviceId: customServiceId },
          });
        }
      } catch (dbErr) {
        console.warn("Aviso ao salvar serviço extra no banco:", dbErr);
      }

      return NextResponse.json({
        success: true,
        service: updatedServiceObj,
        message: `Serviço extra "${extraService.name}" adicionado! Novo total: R$ ${newPrice.toFixed(2)}.`,
      });
    }

    if (action === "APPROVE_RESCHEDULE") {
      let currentApt: any = null;
      try {
        currentApt = await prisma.appointment.findUnique({ where: { id } });
      } catch (_) {}

      const storedApt = getStoredAppointmentById(id);
      const effectiveApt = currentApt || storedApt;
      if (isEmployee && effectiveApt && effectiveApt.barberId !== resolvedBarberId) {
        return NextResponse.json(
          { error: "Você só pode aprovar agendamentos da sua própria agenda." },
          { status: 403 }
        );
      }
      const effectiveRequestedDate =
        storedApt?.requestedDate || currentApt?.requestedDate || body.requestedDate;

      if (!currentApt && !storedApt) {
        return NextResponse.json({ error: "Agendamento não encontrado." }, { status: 404 });
      }
      if (!effectiveRequestedDate) {
        return NextResponse.json(
          { error: "Nenhuma solicitação de reagendamento encontrada." },
          { status: 400 }
        );
      }

      const newDate = new Date(effectiveRequestedDate);

      try {
        const updated = await prisma.appointment.update({
          where: { id },
          data: {
            date: newDate,
            status: "CONFIRMED",
          } as any,
        });
        updateStoredAppointment(id, {
          status: "CONFIRMED",
          date: newDate.toISOString(),
          requestedDate: undefined,
        });
        return NextResponse.json({ success: true, appointment: updated });
      } catch (_) {
        updateStoredAppointment(id, {
          status: "CONFIRMED",
          date: newDate.toISOString(),
          requestedDate: undefined,
        });
        return NextResponse.json({
          success: true,
          message: "Reagendamento aprovado em contingência.",
        });
      }
    }

    if (action === "REJECT_RESCHEDULE") {
      if (isEmployee) {
        let existingApt: any = getStoredAppointmentById(id);
        if (!existingApt) {
          try {
            existingApt = await prisma.appointment.findUnique({ where: { id } });
          } catch (_) {}
        }
        if (existingApt && existingApt.barberId !== resolvedBarberId) {
          return NextResponse.json(
            { error: "Você só pode alterar agendamentos da sua própria agenda." },
            { status: 403 }
          );
        }
      }
      try {
        const updated = await prisma.appointment.update({
          where: { id },
          data: { status: "CONFIRMED" } as any,
        });
        updateStoredAppointment(id, { status: "CONFIRMED", requestedDate: undefined });
        return NextResponse.json({ success: true, appointment: updated });
      } catch (_) {
        updateStoredAppointment(id, { status: "CONFIRMED", requestedDate: undefined });
        return NextResponse.json({ success: true, message: "Reagendamento recusado." });
      }
    }

    if (date && time) {
      const parsedNewDate = parseBrazilDateTime(date, time);
      const targetBarberId = isEmployee ? resolvedBarberId : body.barberId;
      try {
        const updated = await prisma.appointment.update({
          where: { id },
          data: {
            date: parsedNewDate,
            ...(serviceId ? { serviceId } : {}),
            ...(targetBarberId ? { barberId: targetBarberId } : {}),
            status: status || "CONFIRMED",
          } as any,
        });
        updateStoredAppointment(id, {
          date: parsedNewDate.toISOString(),
          ...(targetBarberId ? { barberId: targetBarberId } : {}),
          status: status || "CONFIRMED",
        });
        return NextResponse.json({ success: true, appointment: updated });
      } catch (_) {
        updateStoredAppointment(id, {
          date: parsedNewDate.toISOString(),
          ...(targetBarberId ? { barberId: targetBarberId } : {}),
          status: status || "CONFIRMED",
        });
        return NextResponse.json({
          success: true,
          message: "Agendamento alterado com sucesso.",
        });
      }
    }

    if (status) {
      if (isEmployee) {
        let existingApt: any = getStoredAppointmentById(id);
        if (!existingApt) {
          try {
            existingApt = await prisma.appointment.findUnique({ where: { id } });
          } catch (_) {}
        }
        if (existingApt && existingApt.barberId !== resolvedBarberId) {
          return NextResponse.json(
            { error: "Você só pode alterar agendamentos da sua própria agenda." },
            { status: 403 }
          );
        }
      }
      try {
        const updated = await prisma.appointment.update({
          where: { id },
          data: { status },
        });
        if (status === "CANCELLED") {
          await refundAppointmentWalletIfNeeded(id, session?.user?.name || "Cancelamento Painel");
        }
        updateStoredAppointmentStatus(id, status);
        return NextResponse.json({ success: true, appointment: updated });
      } catch (_) {
        updateStoredAppointmentStatus(id, status);
        return NextResponse.json({ success: true, message: "Status atualizado." });
      }
    }

    return NextResponse.json({ error: "Ação não informada" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: "Erro ao atualizar agendamento" }, { status: 500 });
  }
}
