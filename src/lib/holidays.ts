import { isDateClosed } from "./barber-availability";

/**
 * Calendário de Funcionamento Oficial da Pedro Figueira Barbearia (Unidade Matriz — Campos Elíseos).
 * Regras:
 * - Aberto de segunda a sábado.
 * - Fechado aos Domingos.
 * - Fechamento manual quando o gestor Pedro Figueira ativa "Barbearia Fechada" para uma data específica.
 */

export interface DayStatus {
  isClosed: boolean;
  isSunday: boolean;
  isHoliday: boolean;
  isStudioClosed?: boolean;
  reason: string;
}

export function checkDayStatus(dateStr: string): DayStatus {
  if (!dateStr || dateStr.length < 10) {
    return { isClosed: false, isSunday: false, isHoliday: false, reason: "" };
  }

  const cleanDateStr = dateStr.substring(0, 10);
  const [yStr, mStr, dStr] = cleanDateStr.split("-");
  const year = parseInt(yStr, 10);
  const month = parseInt(mStr, 10);
  const day = parseInt(dStr, 10);

  const dateObj = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  const isSunday = dateObj.getUTCDay() === 0;

  if (isSunday) {
    return {
      isClosed: true,
      isSunday: true,
      isHoliday: false,
      reason: "A barbearia fecha aos domingos. Agendamentos disponíveis de segunda a sábado.",
    };
  }

  if (isDateClosed(cleanDateStr)) {
    return {
      isClosed: true,
      isSunday: false,
      isHoliday: false,
      isStudioClosed: true,
      reason: "A Unidade Matriz estará fechada nesta data pelo gestor Pedro Figueira.",
    };
  }

  return {
    isClosed: false,
    isSunday: false,
    isHoliday: false,
    reason: "",
  };
}
