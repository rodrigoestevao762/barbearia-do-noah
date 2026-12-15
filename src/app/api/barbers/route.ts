import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BARBERS, OWNER_BARBER_ID, isOwnerBarberId, getBarberById } from "@/lib/barbers";
import {
  getDayScheduleDB,
  setDateClosedDB,
  setEarlyClosingTimeDB,
  setLunchBreakTimeDB,
  getBarberDayScheduleDB,
  setBarberOffDB,
  setBarberLunchBreakTimeDB,
  getUpcomingDaysOffDB,
} from "@/lib/studio-schedule";
import { isBarberOff, setBarberOff } from "@/lib/barber-availability";
import { getBrazilNow } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const userRole = (session?.user as any)?.role;
  const canViewInternal = userRole === "ADMIN" || userRole === "BARBER";

  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date") || getBrazilNow().date;

  const studioSchedule = await getDayScheduleDB(dateParam);

  const todayBrazil = getBrazilNow().date;
  const barbersWithStatus = await Promise.all(
    BARBERS.map(async (b) => {
      const publicFields = {
        id: b.id,
        name: b.name,
        phone: b.phone,
        phoneDisplay: b.phoneDisplay,
        role: b.role,
        specialty: b.specialty,
        avatar: b.avatar,
        bio: b.bio,
        isOwner: b.isOwner,
      };
      const baseBarber = canViewInternal ? { ...b } : publicFields;

      const upcomingDaysOff = await getUpcomingDaysOffDB(b.id, todayBrazil);
      if (b.isOwner) {
        return {
          ...baseBarber,
          isAvailable: !studioSchedule.isClosed,
          isDateClosed: studioSchedule.isClosed,
          isDayOff: studioSchedule.isClosed,
          earlyClosingTime: studioSchedule.earlyClosingTime,
          lunchBreakTime: studioSchedule.lunchBreakTime,
          defaultLunchBreakTime: studioSchedule.defaultLunchBreakTime,
          isLunchBreakFixed: studioSchedule.isLunchBreakFixed,
          hasLunchDateOverride: studioSchedule.hasLunchDateOverride,
          lunchBreakSlots: studioSchedule.lunchBreakSlots,
          upcomingDaysOff,
          queryDate: dateParam,
        };
      }

      const bSchedule = await getBarberDayScheduleDB(b.id, dateParam);
      const isOff = studioSchedule.isClosed || bSchedule.isClosed || isBarberOff(b.id, dateParam);
      return {
        ...baseBarber,
        isAvailable: !isOff,
        isDateClosed: isOff,
        isDayOff: isOff,
        earlyClosingTime: studioSchedule.earlyClosingTime,
        lunchBreakTime: bSchedule.lunchBreakTime,
        defaultLunchBreakTime: bSchedule.defaultLunchBreakTime,
        isLunchBreakFixed: bSchedule.isLunchBreakFixed,
        hasLunchDateOverride: bSchedule.hasLunchDateOverride,
        lunchBreakSlots: bSchedule.lunchBreakSlots,
        upcomingDaysOff,
        queryDate: dateParam,
      };
    })
  );

  return NextResponse.json(barbersWithStatus, {
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
}

export async function PATCH(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role;
    const userBarberId = (session?.user as any)?.barberId;
    const isOwner = userRole === "ADMIN" && isOwnerBarberId(userBarberId);

    if (!session || (userRole !== "ADMIN" && userRole !== "BARBER")) {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
    }

    const body = await req.json();
    const {
      barberId: requestedBarberId,
      isAvailable,
      date,
      dates,
      earlyClosingTime,
      lunchBreakTime,
      lunchBreakScope,
    } = body;
    const todayBrazil = getBrazilNow().date;
    const targetDate = (date || todayBrazil).substring(0, 10);
    const targetDates: string[] = Array.isArray(dates) && dates.length > 0
      ? dates
          .map((d: any) => String(d).substring(0, 10))
          .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d))
          .slice(0, 62)
      : [targetDate];

    // Barbeiros funcionários controlam apenas sua própria folga (hoje ou futura) e pausa de almoço
    if (!isOwner) {
      const barberId = userBarberId || BARBERS.find((b) => b.email === session?.user?.email)?.id || "barbeiro-eric";
      const barberInfo = getBarberById(barberId);

      if (typeof isAvailable === "boolean") {
        const isOff = !isAvailable;
        for (const dStr of targetDates) {
          setBarberOff(barberId, dStr, isOff);
          await setBarberOffDB(barberId, dStr, isOff);
        }
      }

      if (lunchBreakTime !== undefined) {
        const scope = lunchBreakScope === "date" ? "date" : "default";
        await setBarberLunchBreakTimeDB(barberId, targetDate, lunchBreakTime || null, scope);
      }

      const schedule = await getBarberDayScheduleDB(barberId, targetDate);
      const isOff = isBarberOff(barberId, targetDate) || schedule.isClosed;
      const upcomingDaysOff = await getUpcomingDaysOffDB(barberId, todayBrazil);

      return NextResponse.json({
        success: true,
        barberId,
        date: targetDate,
        dates: targetDates,
        isAvailable: !isOff,
        isDateClosed: isOff,
        isDayOff: isOff,
        lunchBreakTime: schedule.lunchBreakTime,
        upcomingDaysOff,
        message: isOff
          ? targetDates.length > 1
            ? `Folga programada para ${barberInfo.name} em ${targetDates.length} datas.`
            : `Folga confirmada para ${barberInfo.name} no dia ${targetDate.split("-").reverse().join("/")}. A barbearia permanecerá aberta normalmente.`
          : `${barberInfo.name} disponível para atendimentos no dia ${targetDate.split("-").reverse().join("/")}.`,
      });
    }

    // Gestor Pedro Figueira:
    const barberId = requestedBarberId || OWNER_BARBER_ID;

    if (!isOwnerBarberId(barberId)) {
      if (typeof isAvailable === "boolean") {
        for (const dStr of targetDates) {
          setBarberOff(barberId, dStr, !isAvailable);
          await setBarberOffDB(barberId, dStr, !isAvailable);
        }
      }
      if (lunchBreakTime !== undefined) {
        const scope = lunchBreakScope === "date" ? "date" : "default";
        await setBarberLunchBreakTimeDB(barberId, targetDate, lunchBreakTime || null, scope);
      }
    } else {
      if (typeof isAvailable === "boolean") {
        for (const dStr of targetDates) {
          await setDateClosedDB(dStr, !isAvailable);
        }
      }
      if (earlyClosingTime !== undefined) {
        await setEarlyClosingTimeDB(targetDate, earlyClosingTime || null);
      }
      if (lunchBreakTime !== undefined) {
        const scope = lunchBreakScope === "date" ? "date" : "default";
        await setLunchBreakTimeDB(targetDate, lunchBreakTime || null, scope);
      }
    }

    const schedule = await getDayScheduleDB(targetDate);
    const upcomingDaysOff = await getUpcomingDaysOffDB(barberId, todayBrazil);

    return NextResponse.json({
      success: true,
      barberId,
      date: targetDate,
      dates: targetDates,
      isAvailable: !schedule.isClosed,
      isDateClosed: schedule.isClosed,
      earlyClosingTime: schedule.earlyClosingTime,
      lunchBreakTime: schedule.lunchBreakTime,
      defaultLunchBreakTime: schedule.defaultLunchBreakTime,
      isLunchBreakFixed: schedule.isLunchBreakFixed,
      hasLunchDateOverride: schedule.hasLunchDateOverride,
      lunchBreakSlots: schedule.lunchBreakSlots,
      upcomingDaysOff,
      message: schedule.isClosed
        ? `Unidade Matriz marcada como FECHADA para o dia ${targetDate.split("-").reverse().join("/")}. Os demais dias permanecem normais.`
        : `Escala da Unidade Matriz atualizada com sucesso em ${targetDate.split("-").reverse().join("/")}.`,
    });
  } catch (error) {
    console.error("Erro ao atualizar escala da barbearia:", error);
    return NextResponse.json({ error: "Erro ao atualizar status do barbeiro" }, { status: 500 });
  }
}
