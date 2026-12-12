/**
 * Utilitários matemáticos de disponibilidade e conflito de intervalos para agendamentos.
 * Mantém o mesmo cálculo entre a vitrine pública (/api/appointments/available),
 * criação de agendamentos (/api/appointments), reagendamento e agenda interna.
 * Horários base da Unidade Matriz (Campos Elíseos):
 * - Seg, Qua, Qui, Sex: 08:00 às 19:00
 * - Terça: 08:00 às 19:00 e 20:00 às 21:00
 * - Sábado: 08:00 às 18:30
 */

export const WEEKDAY_HOURS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
  "18:30",
];

export const TUESDAY_HOURS = [...WEEKDAY_HOURS, "20:00", "20:30"];

export const SATURDAY_HOURS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
];

export const OPERATING_HOURS = [...TUESDAY_HOURS];

export function getOperatingHoursForDate(dateStr: string): string[] {
  if (!dateStr || dateStr.length < 10) return [...WEEKDAY_HOURS];
  const [yStr, mStr, dStr] = dateStr.substring(0, 10).split("-");
  const dateObj = new Date(
    Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10), 12, 0, 0)
  );
  const dayOfWeek = dateObj.getUTCDay();
  if (dayOfWeek === 0) return []; // Domingo fechado
  if (dayOfWeek === 2) return [...TUESDAY_HOURS]; // Terça-feira estendida 20h-21h
  if (dayOfWeek === 6) return [...SATURDAY_HOURS]; // Sábado até 18:30
  return [...WEEKDAY_HOURS];
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = (hhmm || "00:00").split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export interface BusyInterval {
  startMin: number;
  endMin: number;
  startTime: string;
}

export function toBusyInterval(startTime: string, durationMinutes?: number | null): BusyInterval {
  const startMin = timeToMinutes(startTime);
  const safeDuration = Math.max(Number(durationMinutes || 30), 30);
  return {
    startMin,
    endMin: startMin + safeDuration,
    startTime,
  };
}

export function hasIntervalConflict(
  candidateStart: string,
  candidateDuration: number | undefined | null,
  busyIntervals: BusyInterval[]
): boolean {
  const cStart = timeToMinutes(candidateStart);
  const cEnd = cStart + Math.max(Number(candidateDuration || 30), 30);
  return busyIntervals.some((b) => cStart < b.endMin && cEnd > b.startMin);
}
