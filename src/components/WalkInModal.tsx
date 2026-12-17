"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check } from "lucide-react";
import {
  BARBERS,
  OWNER_BARBER_ID,
  getBarberById,
  isOwnerBarberId,
  getServiceCommissionRate,
} from "@/lib/barbers";
import { OFFICIAL_SERVICES, buildCombinedService } from "@/lib/services";
import { getDisplayTime } from "@/lib/timezone";
import { getOperatingHoursForDate, WEEKDAY_HOURS } from "@/lib/scheduling";
import { CenterModalPortal } from "@/components/CenterModalPortal";

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  canSelectAnyBarber?: boolean;
  hideFinancials?: boolean;
  currentBarberId?: string;
  defaultDate: string;
  onSuccess: (message: string) => void;
}

export default function WalkInModal({
  isOpen,
  onClose,
  isAdmin,
  canSelectAnyBarber,
  hideFinancials = false,
  currentBarberId = OWNER_BARBER_ID,
  defaultDate,
  onSuccess,
}: WalkInModalProps) {
  const allowBarberSelection = canSelectAnyBarber ?? isAdmin;
  const todayBrazilStr = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const nowBrazilTimeStr = new Date().toLocaleTimeString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(["corte"]);
  const toggleWalkInService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  const [walkInBarberId, setWalkInBarberId] = useState<string>(() =>
    allowBarberSelection ? OWNER_BARBER_ID : currentBarberId
  );
  const [walkInClientName, setWalkInClientName] = useState<string>("Cliente Balcão");
  const [walkInClientPhone, setWalkInClientPhone] = useState<string>("");
  const [walkInDate, setWalkInDate] = useState<string>(() => defaultDate || todayBrazilStr);
  const [walkInTime, setWalkInTime] = useState<string>("");
  const [walkInStatus, setWalkInStatus] = useState<"COMPLETED" | "CONFIRMED">("COMPLETED");
  const [paymentMethod, setPaymentMethod] = useState<string>("PIX");
  const [walkInBookedSlots, setWalkInBookedSlots] = useState<string[]>([]);
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [isLoadingWalkInSlots, setIsLoadingWalkInSlots] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const operatingSlots = getOperatingHoursForDate(walkInDate);
  const daySlots = operatingSlots.length > 0 ? operatingSlots : WEEKDAY_HOURS;

  useEffect(() => {
    if (!allowBarberSelection && currentBarberId) {
      setWalkInBarberId(currentBarberId);
    }
  }, [allowBarberSelection, currentBarberId]);

  useEffect(() => {
    if (!isOpen) return;
    setWalkInError(null);
    setWalkInDate(defaultDate || todayBrazilStr);
  }, [isOpen, defaultDate, todayBrazilStr]);

  useEffect(() => {
    if (!isOpen || !walkInDate) return;
    setIsLoadingWalkInSlots(true);
    setWalkInError(null);

    const slotsForDay = getOperatingHoursForDate(walkInDate);
    const selectableSlots = slotsForDay.length > 0 ? slotsForDay : WEEKDAY_HOURS;
    const defaultSlot =
      walkInDate === todayBrazilStr
        ? selectableSlots.find((s) => s > nowBrazilTimeStr) || selectableSlots[selectableSlots.length - 1] || "09:00"
        : selectableSlots[0] || "09:00";

    setWalkInTime((prev) => (prev && selectableSlots.includes(prev) ? prev : defaultSlot));

    fetch(`/api/dashboard?date=${walkInDate}&barberId=${walkInBarberId}&t=${Date.now()}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((dashData) => {
        const apts: any[] = dashData?.appointments || [];
        const occupied = apts
          .filter((a) => a.status !== "CANCELLED")
          .map((a) => getDisplayTime(a.date));
        setWalkInBookedSlots(occupied);
      })
      .catch(() => {
        setWalkInBookedSlots([]);
      })
      .finally(() => setIsLoadingWalkInSlots(false));
  }, [isOpen, walkInDate, walkInBarberId, todayBrazilStr, nowBrazilTimeStr]);

  const submitWalkIn = async () => {
    if (!walkInTime) {
      setWalkInError("Selecione o horário do atendimento.");
      return;
    }
    if (selectedServiceIds.length === 0) {
      setWalkInError("Selecione pelo menos 1 serviço realizado.");
      return;
    }
    setIsSubmitting(true);
    setWalkInError(null);
    try {
      const chosenService = buildCombinedService(selectedServiceIds);
      const targetDate = walkInDate || defaultDate;
      const targetTime = walkInTime;
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: chosenService.id,
          serviceIds: selectedServiceIds,
          barberId: walkInBarberId,
          date: `${targetDate}T${targetTime}:00-03:00`,
          isWalkIn: true,
          status: walkInStatus,
          clientName: walkInClientName.trim() || "Cliente Balcão",
          clientPhone: walkInClientPhone.trim(),
          paymentMethod,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        onClose();
        setWalkInClientName("Cliente Balcão");
        setWalkInClientPhone("");
        const attendantName = getBarberById(walkInBarberId).name;
        const dateBr = targetDate.split("-").reverse().join("/");
        onSuccess(
          `Cliente Balcão (${chosenService.name}) registrado para ${attendantName} em ${dateBr} às ${targetTime} (sem travar a agenda!).`
        );
      } else {
        setWalkInError(data.error || "Não foi possível registrar neste horário.");
      }
    } catch {
      setWalkInError("Erro de conexão ao registrar Cliente Balcão.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentAttendant = getBarberById(walkInBarberId);
  const isEmployeeSelected = !isOwnerBarberId(walkInBarberId);

  return (
    <AnimatePresence>
      {isOpen && (
        <CenterModalPortal onBackdropClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="my-auto bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-serif text-white mb-1">Registrar Cliente Balcão</h3>
            <p className="text-xs text-gray-400 mb-5">
              Selecione o horário do atendimento — este lançamento entra no caixa e <strong className="text-emerald-300 font-medium">não trava a sua agenda online</strong>.
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                  Barbeiro que Atendeu
                </label>
                {allowBarberSelection ? (
                  <select
                    value={walkInBarberId}
                    onChange={(e) => setWalkInBarberId(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs outline-none"
                  >
                    {BARBERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.isOwner ? "(Gestor)" : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2.5 text-[#DFBA73] font-mono text-xs font-semibold">
                    ✂️ {currentAttendant.name} (Você)
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Data na Agenda
                  </label>
                  <input
                    type="date"
                    value={walkInDate}
                    onChange={(e) => setWalkInDate(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs font-mono outline-none focus:border-[#DFBA73] [&::-webkit-calendar-picker-indicator]:invert"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Situação
                  </label>
                  <select
                    value={walkInStatus}
                    onChange={(e) => setWalkInStatus(e.target.value as "COMPLETED" | "CONFIRMED")}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none"
                  >
                    <option value="COMPLETED">
                      {hideFinancials ? "Concluído (Atendimento Balcão)" : "Concluído (Lançar no Caixa)"}
                    </option>
                    <option value="CONFIRMED">Na Cadeira / Confirmado</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-mono uppercase text-gray-400">
                    Horário do Atendimento (Sem Trava)
                  </label>
                  <span className="text-[10px] font-mono text-[#DFBA73]">
                    {isLoadingWalkInSlots
                      ? "Carregando..."
                      : walkInTime
                      ? `Selecionado: ${walkInTime}`
                      : "Selecione um horário"}
                  </span>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 max-h-44 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-2xl p-2.5">
                  {daySlots.map((slot) => {
                    const hasRecord = walkInBookedSlots.includes(slot);
                    const isSelected = walkInTime === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setWalkInTime(slot)}
                        title={hasRecord ? "Já existe atendimento neste horário (liberado para lançar)" : "Selecionar horário"}
                        className={`py-2 px-1 rounded-xl text-[11px] font-mono font-bold transition-all border relative cursor-pointer ${
                          isSelected
                            ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black border-[#DFBA73] shadow-md"
                            : hasRecord
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-200 hover:border-[#DFBA73]"
                            : "bg-white/[0.03] border-white/10 text-gray-200 hover:border-[#DFBA73]/60"
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                {walkInError && <p className="text-[11px] text-red-400 font-mono mt-1.5">{walkInError}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-mono uppercase text-gray-400">
                    Serviços Realizados (1 ou mais)
                  </label>
                  <span className="text-[10px] font-mono text-[#DFBA73] font-bold">
                    {selectedServiceIds.length > 0
                      ? (() => {
                          const selectedObjs = OFFICIAL_SERVICES.filter((s) =>
                            selectedServiceIds.includes(s.id)
                          );
                          const totalP = selectedObjs.reduce((a, s) => a + s.price, 0);
                          const totalComm = selectedObjs.reduce(
                            (a, s) => a + s.price * getServiceCommissionRate(s, !isEmployeeSelected),
                            0
                          );
                          return !hideFinancials && isEmployeeSelected
                            ? `${selectedServiceIds.length}× · R$ ${totalP.toFixed(2)} (Comissão: R$ ${totalComm.toFixed(2)})`
                            : hideFinancials
                            ? `${selectedServiceIds.length}× selecionado(s)`
                            : `${selectedServiceIds.length}× · Total R$ ${totalP.toFixed(2)}`;
                        })()
                      : "Nenhum selecionado"}
                  </span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-2xl p-2">
                  {OFFICIAL_SERVICES.map((s) => {
                    const checked = selectedServiceIds.includes(s.id);
                    const rate = getServiceCommissionRate(s, false);
                    const comm = Math.round(s.price * rate * 100) / 100;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => toggleWalkInService(s.id)}
                        aria-pressed={checked}
                        className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                          checked
                            ? "bg-[#DFBA73]/15 border-[#DFBA73]/60 text-white"
                            : "bg-white/[0.02] border-white/5 text-gray-300 hover:border-white/15"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-medium block truncate">{s.name}</span>
                          <span className="text-[10px] font-mono text-gray-400">
                            {s.duration} min{!hideFinancials ? ` · R$ ${s.price.toFixed(2)}` : ""}
                            {!hideFinancials && isEmployeeSelected ? ` · Com. ${Math.round(rate * 100)}% (R$ ${comm.toFixed(2)})` : ""}
                          </span>
                        </div>
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? "bg-[#DFBA73] border-[#DFBA73] text-black"
                              : "border-white/20 text-transparent"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Nome do Cliente (Opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Cliente Balcão"
                    value={walkInClientName}
                    onChange={(e) => setWalkInClientName(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    WhatsApp (Opcional)
                  </label>
                  <input
                    type="tel"
                    placeholder="(65) 99999-9999"
                    value={walkInClientPhone}
                    onChange={(e) => setWalkInClientPhone(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2.5 text-white text-xs outline-none"
                >
                  <option value="PIX">PIX</option>
                  <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                  <option value="CARTAO_DEBITO">Cartão de Débito</option>
                  <option value="DINHEIRO">Dinheiro</option>
                </select>
              </div>

              <div className="pt-2">
                <button
                  onClick={submitWalkIn}
                  disabled={isSubmitting || !walkInTime || selectedServiceIds.length === 0}
                  className="w-full bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase font-mono tracking-wider text-xs py-3.5 rounded-xl transition-all shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isSubmitting
                    ? "Registrando atendimento..."
                    : selectedServiceIds.length === 0
                    ? "Selecione 1 ou mais serviços"
                    : !walkInTime
                    ? "Selecione um horário"
                    : walkInStatus === "COMPLETED"
                    ? hideFinancials
                      ? `Confirmar (${walkInTime}) & Registrar Balcão`
                      : `Confirmar (${walkInTime}) & Lançar no Caixa`
                    : `Confirmar (${walkInTime}) sem Travar Agenda`}
                </button>
              </div>
            </div>
          </motion.div>
        </CenterModalPortal>
      )}
    </AnimatePresence>
  );
}
