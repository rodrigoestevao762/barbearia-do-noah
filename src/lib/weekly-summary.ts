import { BARBERS, OWNER_BARBER_ID, isOwnerBarberId, computeAppointmentSplit } from "@/lib/barbers";
import { getBrazilDateAndTimeString } from "@/lib/timezone";
import { ParsedExpense } from "@/lib/expenses";

const round2 = (n: number) => Math.round(n * 100) / 100;
const WEEKDAYS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function sumCategories(list: ParsedExpense[]) {
  return {
    INSUMOS: round2(list.filter((e) => e.category === "INSUMOS").reduce((a, e) => a + e.amount, 0)),
    FIXA: round2(list.filter((e) => e.category === "FIXA").reduce((a, e) => a + e.amount, 0)),
    VALE: round2(list.filter((e) => e.category === "VALE").reduce((a, e) => a + e.amount, 0)),
    OUTROS: round2(list.filter((e) => e.category === "OUTROS").reduce((a, e) => a + e.amount, 0)),
  };
}

export function getWeekBoundsBrazil(anchorDateStr: string) {
  const anchor = new Date(`${anchorDateStr}T12:00:00-03:00`);
  const dow = anchor.getUTCDay(); // Com offset -03:00 ao meio-dia, UTC = dia local
  const diffToMon = dow === 0 ? 6 : dow - 1;

  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(anchor.getTime() + (i - diffToMon) * 86400000);
    dates.push(getBrazilDateAndTimeString(d).date);
  }

  const weekStart = dates[0];
  const weekEnd = dates[6];
  const fmt = (iso: string) => {
    const [y, m, day] = iso.split("-");
    return `${day}/${m}/${y}`;
  };

  return {
    weekStart,
    weekEnd,
    dates,
    shortLabel: `${weekStart.slice(8, 10)}/${weekStart.slice(5, 7)} a ${weekEnd.slice(8, 10)}/${weekEnd.slice(5, 7)}`,
    fullLabel: `${fmt(weekStart)} a ${fmt(weekEnd)}`,
    startAt: new Date(`${weekStart}T00:00:00-03:00`),
    endAt: new Date(`${weekEnd}T23:59:59-03:00`),
  };
}

export interface TipRecord {
  id: string;
  amount: number;
  description: string;
  paymentMethod: string;
  clientName?: string | null;
  receivedAt: string | Date;
}

export function buildWeeklySummary(params: {
  anchorDateStr: string;
  appointments: any[];
  expenses: ParsedExpense[];
  productSales: any[];
  tips: TipRecord[];
}) {
  const bounds = getWeekBoundsBrazil(params.anchorDateStr);

  const weekApts = params.appointments.filter((a) => {
    const d = getBrazilDateAndTimeString(a.date).date;
    return d >= bounds.weekStart && d <= bounds.weekEnd;
  });
  const weekCompleted = weekApts.filter((a) => a.status === "COMPLETED");
  const weekScheduled = weekApts.filter((a) => a.status !== "COMPLETED");

  const weekExps = params.expenses.filter((e) => {
    const d = getBrazilDateAndTimeString(e.date).date;
    return d >= bounds.weekStart && d <= bounds.weekEnd;
  });

  const weekSales = params.productSales.filter((s) => {
    const d = getBrazilDateAndTimeString(s.soldAt).date;
    return d >= bounds.weekStart && d <= bounds.weekEnd;
  });

  const weekTips = params.tips
    .filter((t) => {
      const d = getBrazilDateAndTimeString(t.receivedAt).date;
      return d >= bounds.weekStart && d <= bounds.weekEnd;
    })
    .map((t) => ({
      id: t.id,
      amount: round2(Number(t.amount || 0)),
      description: t.description,
      paymentMethod: t.paymentMethod,
      clientName: t.clientName || null,
      receivedAt: typeof t.receivedAt === "string" ? t.receivedAt : t.receivedAt.toISOString(),
      date: getBrazilDateAndTimeString(t.receivedAt).date,
    }));

  const studioTipsTotal = round2(weekTips.reduce((acc, t) => acc + t.amount, 0));

  const studioExpensesList = weekExps.filter(
    (e) => e.barberId === "studio" || isOwnerBarberId(e.barberId)
  );
  const studioExpenses = round2(studioExpensesList.reduce((acc, e) => acc + e.amount, 0));
  const studioExpensesByCategory = sumCategories(studioExpensesList);

  const barbersWeekly = BARBERS.map((barber) => {
    const comp = weekCompleted
      .filter((apt) => (barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const sched = weekScheduled.filter((apt) =>
      barber.isOwner ? isOwnerBarberId(apt.barberId) : apt.barberId === barber.id
    );

    const bSales = weekSales.filter((sale) =>
      barber.isOwner ? isOwnerBarberId(sale.barberId) : sale.barberId === barber.id
    );

    let serviceGross = 0;
    let generalGross = 0;
    let chemicalGross = 0;
    let serviceCommission = 0;
    let serviceHouseShare = 0;

    const servicesDetails = comp.map((apt) => {
      const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
      const dt = getBrazilDateAndTimeString(apt.date);
      const [y, m, d] = dt.date.split("-");

      serviceGross = round2(serviceGross + split.gross);
      serviceCommission = round2(serviceCommission + split.barberShare);
      serviceHouseShare = round2(serviceHouseShare + split.houseShare);
      if (split.hasChemical) {
        chemicalGross = round2(chemicalGross + split.gross);
      } else {
        generalGross = round2(generalGross + split.gross);
      }

      return {
        id: apt.id,
        date: dt.date,
        dateLabel: `${d}/${m}/${y}`,
        weekday: WEEKDAYS_PT[new Date(`${dt.date}T12:00:00-03:00`).getDay()],
        time: dt.time,
        clientName: apt.clientName || apt.user?.name || "Cliente",
        serviceName: apt.service?.name || "Serviço",
        price: split.gross,
        commission: split.barberShare,
        houseShare: split.houseShare,
        ratePct: Math.round(split.rate * 100),
        hasChemical: split.hasChemical,
        paymentMethod: apt.paymentMethod || "PIX",
        walletUsed: round2(Number(apt.walletUsed || 0)),
      };
    });

    let productGross = 0;
    let productCommission = 0;
    let productHouseShare = 0;

    const productSalesDetails = bSales.map((sale) => {
      const sGross = round2(Number(sale.totalPrice || 0));
      const sComm = barber.isOwner
        ? sale.category === "BEBIDA"
          ? 0
          : sGross
        : round2(Number(sale.barberCommission || 0));
      const sHouse = barber.isOwner ? sGross : round2(Number(sale.houseShare || 0));
      productGross = round2(productGross + sGross);
      productCommission = round2(productCommission + sComm);
      productHouseShare = round2(productHouseShare + sHouse);

      const dt = getBrazilDateAndTimeString(sale.soldAt);
      const [y, m, d] = dt.date.split("-");
      return {
        id: sale.id,
        date: dt.date,
        dateLabel: `${d}/${m}/${y}`,
        productName: sale.productName,
        category: sale.category,
        quantity: Number(sale.quantity || 1),
        totalPrice: sGross,
        barberCommission: sComm,
        houseShare: sHouse,
        paymentMethod: sale.paymentMethod || "PIX",
        clientName: sale.clientName || null,
      };
    });

    let expected = 0;
    let expectedCommission = 0;
    for (const apt of sched) {
      const split = computeAppointmentSplit(apt, Boolean(barber.isOwner));
      expected = round2(expected + split.gross);
      expectedCommission = round2(expectedCommission + split.barberShare);
    }

    const personalExps = barber.isOwner
      ? studioExpensesList
      : weekExps.filter((e) => e.barberId === barber.id);
    const vales = round2(personalExps.reduce((acc, e) => acc + e.amount, 0));

    const gross = round2(serviceGross + productGross);
    const commission = round2(serviceCommission + productCommission);
    const houseShare = round2(serviceHouseShare + productHouseShare);
    const netPayout = barber.isOwner
      ? round2(gross - studioExpenses)
      : round2(commission - vales);

    return {
      id: barber.id,
      name: barber.name,
      avatar: barber.avatar,
      isOwner: Boolean(barber.isOwner),
      gross,
      serviceGross,
      generalGross,
      chemicalGross,
      productGross,
      serviceCommission,
      productCommission,
      commission,
      houseShare,
      vales,
      netPayout,
      expected,
      expectedCommission,
      completedCount: comp.length,
      scheduledCount: sched.length,
      productSalesCount: bSales.length,
      expensesByCategory: sumCategories(personalExps),
      expensesList: personalExps,
      servicesDetails,
      productSalesDetails,
    };
  });

  const ownerWeekly = barbersWeekly.find((b) => b.isOwner) || barbersWeekly[0];
  const employeesWeekly = barbersWeekly.filter((b) => !b.isOwner);

  const studioServicesGross = round2(barbersWeekly.reduce((a, b) => a + b.serviceGross, 0));
  const studioProductsGross = round2(barbersWeekly.reduce((a, b) => a + b.productGross, 0));
  const studioGross = round2(studioServicesGross + studioProductsGross + studioTipsTotal);
  const employeeCommissionsTotal = round2(employeesWeekly.reduce((a, b) => a + b.commission, 0));
  const employeeValesTotal = round2(employeesWeekly.reduce((a, b) => a + b.vales, 0));
  const employeeNetPayoutTotal = round2(employeesWeekly.reduce((a, b) => a + b.netPayout, 0));
  const employeesHouseShareTotal = round2(employeesWeekly.reduce((a, b) => a + b.houseShare, 0));
  const ownerNetProduction = round2(
    ownerWeekly.gross + employeesHouseShareTotal + studioTipsTotal
  );
  const studioNetProfit = round2(ownerNetProduction - studioExpenses);
  const studioWalletUsedTotal = round2(
    weekCompleted.reduce((acc, a) => acc + Number(a.walletUsed || 0), 0)
  );

  // 7 dias da semana (Seg a Dom)
  const days = bounds.dates.map((dateStr) => {
    const weekday = WEEKDAYS_PT[new Date(`${dateStr}T12:00:00-03:00`).getDay()];
    const dayComp = weekCompleted.filter((a) => getBrazilDateAndTimeString(a.date).date === dateStr);
    const daySales = weekSales.filter((s) => getBrazilDateAndTimeString(s.soldAt).date === dateStr);
    const dayExps = weekExps.filter((e) => getBrazilDateAndTimeString(e.date).date === dateStr);
    const dayTips = weekTips.filter((t) => t.date === dateStr);
    const dayTipsTotal = round2(dayTips.reduce((a, t) => a + t.amount, 0));
    const dayStudioExps = round2(
      dayExps
        .filter((e) => e.barberId === "studio" || isOwnerBarberId(e.barberId))
        .reduce((a, e) => a + e.amount, 0)
    );

    const byBarber: Record<string, any> = {};
    let dayGross = 0;
    let dayEmpComms = 0;
    let dayOwnerProd = 0;

    for (const barber of BARBERS) {
      const bComp = dayComp.filter((a) =>
        barber.isOwner ? isOwnerBarberId(a.barberId) : a.barberId === barber.id
      );
      const bSales = daySales.filter((s) =>
        barber.isOwner ? isOwnerBarberId(s.barberId) : s.barberId === barber.id
      );

      let bGross = 0;
      let bComm = 0;
      let bHouse = 0;
      for (const a of bComp) {
        const split = computeAppointmentSplit(a, Boolean(barber.isOwner));
        bGross = round2(bGross + split.gross);
        bComm = round2(bComm + split.barberShare);
        bHouse = round2(bHouse + split.houseShare);
      }
      for (const s of bSales) {
        const sGross = round2(Number(s.totalPrice || 0));
        const sComm = barber.isOwner
          ? s.category === "BEBIDA"
            ? 0
            : sGross
          : round2(Number(s.barberCommission || 0));
        const sHouse = barber.isOwner ? sGross : round2(Number(s.houseShare || 0));
        bGross = round2(bGross + sGross);
        bComm = round2(bComm + sComm);
        bHouse = round2(bHouse + sHouse);
      }
      const bVales = barber.isOwner
        ? dayStudioExps
        : round2(dayExps.filter((e) => e.barberId === barber.id).reduce((acc, e) => acc + e.amount, 0));

      dayGross = round2(dayGross + bGross);
      if (!barber.isOwner) dayEmpComms = round2(dayEmpComms + bComm);
      dayOwnerProd = round2(dayOwnerProd + (barber.isOwner ? bGross : bHouse));

      byBarber[barber.id] = {
        gross: bGross,
        commission: bComm,
        houseShare: bHouse,
        vales: bVales,
        net: barber.isOwner ? round2(bGross + dayTipsTotal - bVales) : round2(bComm - bVales),
        completedCount: bComp.length,
      };
    }

    dayGross = round2(dayGross + dayTipsTotal);
    dayOwnerProd = round2(dayOwnerProd + dayTipsTotal);

    return {
      date: dateStr,
      dayStr: `${dateStr.slice(8, 10)}/${dateStr.slice(5, 7)}`,
      weekday,
      gross: dayGross,
      tips: dayTipsTotal,
      employeeCommissions: dayEmpComms,
      ownerProduction: dayOwnerProd,
      expenses: dayStudioExps,
      net: round2(dayOwnerProd - dayStudioExps),
      completedCount: dayComp.length,
      byBarber,
    };
  });

  return {
    weekStart: bounds.weekStart,
    weekEnd: bounds.weekEnd,
    shortLabel: bounds.shortLabel,
    fullLabel: bounds.fullLabel,
    studioGross,
    studioServicesGross,
    studioProductsGross,
    studioTipsTotal,
    studioWalletUsedTotal,
    tipsList: weekTips,
    ownerNetProduction,
    studioExpenses,
    studioExpensesByCategory,
    studioExpensesList: studioExpensesList,
    allExpensesList: weekExps,
    studioNetProfit,
    employeeCommissionsTotal,
    employeeHouseShareTotal: employeesHouseShareTotal,
    employeeValesTotal,
    employeeNetPayoutTotal,
    totalCompletedCount: weekCompleted.length,
    totalScheduledCount: weekScheduled.length,
    owner: ownerWeekly,
    barbersWeekly,
    days,
  };
}

export function getShiftedWeekDateStr(anchorDateStr: string, deltaWeeks: number): string {
  const anchor = new Date(`${anchorDateStr}T12:00:00-03:00`);
  const shifted = new Date(anchor.getTime() + deltaWeeks * 7 * 86400000);
  return getBrazilDateAndTimeString(shifted).date;
}
