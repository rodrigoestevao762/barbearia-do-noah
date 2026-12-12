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
} from "@/lib/studio-schedule";
import { isBarberOff, setBarberOff } from "@/lib/barber-availability";
import { getBrazilNow } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const dateParam = searchParams.get("date") || getBrazilNow().date;

  const studioSchedule = await getDayScheduleDB(dateParam);

  const barbersWithStatus = await Promise.all(
    BARBERS.map(async (b) => {
      if (b.isOwner) {
        return {
          ...b,
          isAvailable: !studioSchedule.isClosed,
          isDateClosed: studioSchedule.isClosed,
          isDayOff: studioSchedule.isClosed,
          earlyClosingTime: studioSchedule.earlyClosingTime,
          lunchBreakTime: studioSchedule.lunchBreakTime,
          defaultLunchBreakTime: studioSchedule.defaultLunchBreakTime,
          isLunchBreakFixed: studioSchedule.isLunchBreakFixed,
          hasLunchDateOverride: studioSchedule.hasLunchDateOverride,
          lunchBreakSlots: studioSchedule.lunchBreakSlots,
          queryDate: dateParam,
        };
      }

      const bSchedule = await getBarberDayScheduleDB(b.id, dateParam);
      const isOff = studioSchedule.isClosed || bSchedule.isClosed || isBarberOff(b.id, dateParam);
      return {
        ...b,
        isAvailable: !isOff,
        isDateClosed: isOff,
        isDayOff: isOff,
        earlyClosingTime: studioSchedule.earlyClosingTime,
        lunchBreakTime: bSchedule.lunchBreakTime,
        defaultLunchBreakTime: bSchedule.defaultLunchBreakTime,
        isLunchBreakFixed: bSchedule.isLunchBreakFixed,
        hasLunchDateOverride: bSchedule.hasLunchDateOverride,
        lunchBreakSlots: bSchedule.lunchBreakSlots,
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
      earlyClosingTime,
      lunchBreakTime,
      lunchBreakScope,
    } = body;
    const targetDate = (date || getBrazilNow().date).substring(0, 10);

    // Barbeiros funcionários controlam apenas sua própria folga e pausa de almoço
    if (!isOwner) {
      const barberId = userBarberId || BARBERS.find((b) => b.email === session?.user?.email)?.id || "barbeiro-eric";
      const barberInfo = getBarberById(barberId);

      if (typeof isAvailable === "boolean") {
        const isOff = !isAvailable;
        setBarberOff(barberId, targetDate, isOff);
        await setBarberOffDB(barberId, targetDate, isOff);
      }

      if (lunchBreakTime !== undefined) {
        const scope = lunchBreakScope === "date" ? "date" : "default";
        await setBarberLunchBreakTimeDB(barberId, targetDate, lunchBreakTime || null, scope);
      }

      const schedule = await getBarberDayScheduleDB(barberId, targetDate);
      const isOff = isBarberOff(barberId, targetDate) || schedule.isClosed;

      return NextResponse.json({
        success: true,
        barberId,
        date: targetDate,
        isAvailable: !isOff,
        isDateClosed: isOff,
        isDayOff: isOff,
        lunchBreakTime: schedule.lunchBreakTime,
        message: isOff
          ? `Folga confirmada para ${barberInfo.name} no dia ${targetDate.split("-").reverse().join("/")}. A barbearia permanecerá aberta normalmente.`
          : `${barberInfo.name} disponível para atendimentos no dia ${targetDate.split("-").reverse().join("/")}.`,
      });
    }

    // Gestor Pedro Figueira:
    const barberId = requestedBarberId || OWNER_BARBER_ID;

    if (!isOwnerBarberId(barberId)) {
      if (typeof isAvailable === "boolean") {
        setBarberOff(barberId, targetDate, !isAvailable);
        await setBarberOffDB(barberId, targetDate, !isAvailable);
      }
      if (lunchBreakTime !== undefined) {
        const scope = lunchBreakScope === "date" ? "date" : "default";
        await setBarberLunchBreakTimeDB(barberId, targetDate, lunchBreakTime || null, scope);
      }
    } else {
      if (typeof isAvailable === "boolean") {
        await setDateClosedDB(targetDate, !isAvailable);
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

    return NextResponse.json({
      success: true,
      barberId,
      date: targetDate,
      isAvailable: !schedule.isClosed,
      isDateClosed: schedule.isClosed,
      earlyClosingTime: schedule.earlyClosingTime,
      lunchBreakTime: schedule.lunchBreakTime,
      defaultLunchBreakTime: schedule.defaultLunchBreakTime,
      isLunchBreakFixed: schedule.isLunchBreakFixed,
      hasLunchDateOverride: schedule.hasLunchDateOverride,
      lunchBreakSlots: schedule.lunchBreakSlots,
      message: schedule.isClosed
        ? `Unidade Matriz marcada como FECHADA para o dia ${targetDate.split("-").reverse().join("/")}. Os demais dias permanecem normais.`
        : `Escala da Unidade Matriz atualizada com sucesso em ${targetDate.split("-").reverse().join("/")}.`,
    });
  } catch (error) {
    console.error("Erro ao atualizar escala da barbearia:", error);
    return NextResponse.json({ error: "Erro ao atualizar status do barbeiro" }, { status: 500 });
  }
}
