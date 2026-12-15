import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getAppointmentsForDate } from "@/lib/appointments-store";
import { getBrazilNow, formatAptTimeToHHMM } from "@/lib/timezone";
import { checkDayStatus } from "@/lib/holidays";
import { isBarberAvailable, getBarberLunchBreakTime, parseLunchBreakSlots } from "@/lib/barber-availability";
import { getDayScheduleDB, getBarberDayScheduleDB } from "@/lib/studio-schedule";
import { getServiceById, buildCombinedService } from "@/lib/services";
import { OWNER_BARBER_ID, getBarberById } from "@/lib/barbers";
import { getOperatingHoursForDate, toBusyInterval, hasIntervalConflict, BusyInterval } from "@/lib/scheduling";

export const dynamic = "force-dynamic";

function jsonNoStore(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
  });
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date");
    const barberId = searchParams.get("barberId") || OWNER_BARBER_ID;
    const serviceIdsParam = searchParams.get("serviceIds");
    const serviceId = searchParams.get("serviceId");
    const durationParam = Number(searchParams.get("duration") || 0);

    let candidateDuration = 30;
    if (serviceIdsParam) {
      const ids = serviceIdsParam.split(",").map((s) => s.trim()).filter(Boolean);
      if (ids.length > 0) {
        candidateDuration = buildCombinedService(ids).duration || 30;
      }
    } else if (serviceId) {
      const candidateService = getServiceById(serviceId);
      candidateDuration = candidateService?.duration || 30;
    } else if (durationParam > 0) {
      candidateDuration = durationParam;
    }

    if (!dateParam) {
      return NextResponse.json({ error: "Data não informada" }, { status: 400 });
    }

    const cleanDateStr = dateParam.substring(0, 10);

    // 1. Verificação de Domingo e data no passado
    const dayStatus = checkDayStatus(cleanDateStr);
    if (dayStatus.isSunday) {
      return jsonNoStore({
        availableTimes: [],
        isClosed: true,
        isSunday: true,
        isHoliday: false,
        isStudioClosed: false,
        reason: dayStatus.reason,
      });
    }

    const brazilNow = getBrazilNow();

    // 2. Se a data for no passado (antes de hoje no Brasil), não há horários livres
    if (cleanDateStr < brazilNow.date) {
      return jsonNoStore({ availableTimes: [] });
    }

    // 2.1 Busca configuração oficial da escala e pausa para almoço no PostgreSQL
    const schedule = await getDayScheduleDB(cleanDateStr);
    if (schedule.isClosed) {
      return jsonNoStore({
        availableTimes: [],
        isClosed: true,
        isSunday: false,
        isHoliday: false,
        isStudioClosed: true,
        reason: "A Unidade Matriz estará fechada nesta data pelo gestor Pedro Figueira.",
      });
    }

    // 2.2 Checa no PostgreSQL se o barbeiro específico selecionado está de folga nesta data
    const barberSchedule = await getBarberDayScheduleDB(barberId, cleanDateStr);
    const isBarberOffToday = !isBarberAvailable(barberId, cleanDateStr) || barberSchedule.isClosed;
    if (isBarberOffToday) {
      const barberName = getBarberById(barberId).name;
      return jsonNoStore({
        availableTimes: [],
        isClosed: true,
        isSunday: false,
        isHoliday: false,
        isStudioClosed: false,
        isBarberOff: true,
        reason: `${barberName} não estará atendendo nesta data selecionada.`,
      });
    }

    // 3. Determina os horários base de acordo com o dia da semana
    // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
    const dayOfWeek = new Date(`${cleanDateStr}T12:00:00`).getDay();
    let baseHours = getOperatingHoursForDate(cleanDateStr);

    // 4. Verificação de Encerramento Antecipado (Caso o barbeiro precise sair mais cedo neste dia)
    const earlyClosingTime = schedule.earlyClosingTime;
    if (earlyClosingTime) {
      baseHours = baseHours.filter((time) => time <= earlyClosingTime);
    }

    // 4.1 Verificação de Pausa para Almoço do Barbeiro Selecionado (PostgreSQL + fallback memória)
    const barberLunchTime = barberSchedule.lunchBreakTime || getBarberLunchBreakTime(barberId, cleanDateStr);
    const lunchBreakSlots = barberSchedule.lunchBreakSlots.length > 0
      ? barberSchedule.lunchBreakSlots
      : parseLunchBreakSlots(barberLunchTime);
    const lunchBusyIntervals: BusyInterval[] = lunchBreakSlots.map((slot) => toBusyInterval(slot, 60));

    // 5. Se for o dia de hoje, remove horários que já passaram
    if (cleanDateStr === brazilNow.date) {
      baseHours = baseHours.filter((time) => time > brazilNow.time);
    }

    // Intervalo do dia no fuso horário do Brasil (UTC-3)
    const startOfDay = new Date(`${cleanDateStr}T00:00:00-03:00`);
    const endOfDay = new Date(`${cleanDateStr}T23:59:59-03:00`);

    try {
      // 6. Busca agendamentos online ocupados no banco de dados para este profissional (atendimentos de balcão não travam a agenda)
      const bookedAppointments = await prisma.appointment.findMany({
        where: {
          date: { gte: startOfDay, lte: endOfDay },
          status: { notIn: ["CANCELLED"] },
          userId: { not: "balcao-sistema" },
          OR: [
            { barberId },
            ...(barberId === OWNER_BARBER_ID ? [{ barberId: null }] : []),
          ],
        },
        include: { service: true, user: { select: { role: true } } },
      });

      const busyIntervals: BusyInterval[] = [...lunchBusyIntervals];
      const seenAptIds = new Set<string>();

      (bookedAppointments || [])
        .filter((apt) => apt.user?.role !== "WALKIN")
        .forEach((apt) => {
          seenAptIds.add(apt.id);
          busyIntervals.push(toBusyInterval(formatAptTimeToHHMM(apt.date), apt.service?.duration));
        });

      // Também verifica no store em memória para contingência (ignorando atendimentos de balcão)
      const storedApts = getAppointmentsForDate(cleanDateStr, barberId);
      storedApts
        .filter(
          (apt) =>
            apt.status !== "CANCELLED" &&
            !apt.isWalkIn &&
            apt.user?.id !== "balcao-sistema" &&
            !seenAptIds.has(apt.id)
        )
        .forEach((apt) => {
          busyIntervals.push(toBusyInterval(formatAptTimeToHHMM(apt.date), apt.service?.duration));
        });

      const availableTimes = baseHours.filter(
        (time) => !hasIntervalConflict(time, candidateDuration, busyIntervals)
      );

      return jsonNoStore({
        availableTimes,
        bookedTimes: busyIntervals.map((b) => b.startTime),
        isSaturday: dayOfWeek === 6,
        earlyClosingTime: earlyClosingTime || null,
        lunchBreakTime: barberLunchTime || null,
        lunchBreakSlots,
      });
    } catch (dbErr) {
      // Fallback em memória
      const storedApts = getAppointmentsForDate(cleanDateStr, barberId);
      const busyIntervals: BusyInterval[] = [
        ...lunchBusyIntervals,
        ...storedApts
          .filter(
            (apt) =>
              apt.status !== "CANCELLED" &&
              !apt.isWalkIn &&
              apt.user?.id !== "balcao-sistema"
          )
          .map((apt) => toBusyInterval(formatAptTimeToHHMM(apt.date), apt.service?.duration)),
      ];

      const availableTimes = baseHours.filter(
        (time) => !hasIntervalConflict(time, candidateDuration, busyIntervals)
      );

      return jsonNoStore({
        availableTimes,
        bookedTimes: busyIntervals.map((b) => b.startTime),
        isSaturday: dayOfWeek === 6,
        earlyClosingTime: earlyClosingTime || null,
        lunchBreakTime: barberLunchTime || null,
        lunchBreakSlots,
      });
    }
  } catch (error) {
    console.error("Erro ao buscar horários disponíveis:", error);
    return NextResponse.json({ error: "Erro ao buscar horários" }, { status: 500 });
  }
}
