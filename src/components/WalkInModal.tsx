"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Check, Plus, Minus, ShoppingBag, Receipt, Search, CheckCircle2 } from "lucide-react";
import {
  BARBERS,
  OWNER_BARBER_ID,
  getBarberById,
  isOwnerBarberId,
  getServiceCommissionRate,
} from "@/lib/barbers";
import { OFFICIAL_SERVICES } from "@/lib/services";
import { BARBER_PRODUCTS_CATALOG, ProductCategory } from "@/lib/products";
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
  const [productCart, setProductCart] = useState<Record<string, number>>({});
  const [productFilter, setProductFilter] = useState<"ALL" | ProductCategory>("ALL");
  const [productSearch, setProductSearch] = useState("");

  const toggleWalkInService = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const adjustProductQty = (prodId: string, delta: number) => {
    setProductCart((prev) => {
      const next = Math.max(0, Math.min(30, (prev[prodId] || 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[prodId];
        return copy;
      }
      return { ...prev, [prodId]: next };
    });
  };

  const [walkInBarberId, setWalkInBarberId] = useState<string>(() =>
    allowBarberSelection ? OWNER_BARBER_ID : currentBarberId
  );
  const [walkInClientName, setWalkInClientName] = useState<string>("Cliente Balcão");
  const [walkInClientPhone, setWalkInClientPhone] = useState<string>("");
  const [walkInDate, setWalkInDate] = useState<string>(() => defaultDate || todayBrazilStr);
  const [walkInTime, setWalkInTime] = useState<string>("");

  // Fluxo Comanda Aberta (pagar no final) vs Fechar & Pagar Agora
  const [settlementMode, setSettlementMode] = useState<"OPEN_COMANDA" | "PAY_NOW">("OPEN_COMANDA");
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
    setProductCart({});
    setProductSearch("");
    setProductFilter("ALL");
    setSettlementMode("OPEN_COMANDA");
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

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return BARBER_PRODUCTS_CATALOG.filter((item) => {
      const okCat = productFilter === "ALL" || item.category === productFilter;
      const okQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return okCat && okQ;
    });
  }, [productFilter, productSearch]);

  const totalProductsCount = useMemo(
    () => Object.values(productCart).reduce((acc, q) => acc + q, 0),
    [productCart]
  );

  const selectedSummary = useMemo(() => {
    const serviceObjs = OFFICIAL_SERVICES.filter((s) => selectedServiceIds.includes(s.id));
    const serviceTotal = serviceObjs.reduce((a, s) => a + s.price, 0);
    let productsTotal = 0;
    for (const [prodId, qty] of Object.entries(productCart)) {
      const p = BARBER_PRODUCTS_CATALOG.find((item) => item.id === prodId);
      if (p && qty > 0) productsTotal += p.price * qty;
    }
    const grandTotal = Math.round((serviceTotal + productsTotal) * 100) / 100;
    return { serviceTotal, productsTotal, grandTotal };
  }, [selectedServiceIds, productCart]);

  const submitComanda = async () => {
    if (!walkInTime) {
      setWalkInError("Selecione o horário do atendimento.");
      return;
    }

    const itemsPayload = [
      ...selectedServiceIds.map((svcId) => ({
        kind: "SERVICE" as const,
        refId: svcId,
        quantity: 1,
        barberId: walkInBarberId,
      })),
      ...Object.entries(productCart)
        .filter(([, qty]) => qty > 0)
        .map(([prodId, qty]) => ({
          kind: "PRODUCT" as const,
          refId: prodId,
          quantity: qty,
          barberId: walkInBarberId,
        })),
    ];

    if (itemsPayload.length === 0) {
      setWalkInError("Selecione pelo menos 1 serviço ou produto/bebida.");
      return;
    }

    setIsSubmitting(true);
    setWalkInError(null);
    try {
      const targetDate = walkInDate || defaultDate;
      const targetTime = walkInTime;
      const closeNow = settlementMode === "PAY_NOW";

      const res = await fetch("/api/comandas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: walkInBarberId,
          clientName: walkInClientName.trim() || "Cliente Balcão",
          clientPhone: walkInClientPhone.trim(),
          date: `${targetDate}T${targetTime}:00-03:00`,
          items: itemsPayload,
          closeImmediately: closeNow,
          paymentMethod: closeNow ? paymentMethod : undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        onClose();
        setWalkInClientName("Cliente Balcão");
        setWalkInClientPhone("");
        setProductCart({});
        onSuccess(
          data.message ||
            (closeNow
              ? `Atendimento fechado e lançado (${paymentMethod})!`
              : "Comanda aberta! Adicione novos consumos e feche só no final.")
        );
      } else {
        setWalkInError(data.error || "Não foi possível registrar a comanda.");
      }
    } catch {
      setWalkInError("Erro de conexão ao registrar comanda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const currentAttendant = getBarberById(walkInBarberId);
  const isEmployeeSelected = !isOwnerBarberId(walkInBarberId);
  const totalItemsSelected = selectedServiceIds.length + totalProductsCount;

  return (
    <AnimatePresence>
      {isOpen && (
        <CenterModalPortal onBackdropClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            className="my-auto bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 sm:p-8 max-w-2xl w-full max-h-[calc(100dvh-6rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
          >
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-serif text-white mb-1">
              Cliente Balcão • Comanda de Atendimento
            </h3>
            <p className="text-xs text-gray-400 mb-5">
              Escolha serviços, bebidas ou produtos e decida se deseja <strong className="text-[#F5D799]">deixar a comanda aberta</strong> para pagar tudo junto só no final (sem travar a agenda online).
            </p>

            <div className="space-y-4">
              {/* Barbeiro + Cliente */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Barbeiro Responsável
                  </label>
                  {allowBarberSelection ? (
                    <select
                      value={walkInBarberId}
                      onChange={(e) => setWalkInBarberId(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.isOwner ? "(Gestor)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-[#DFBA73] font-mono text-xs font-semibold">
                      ✂️ {currentAttendant.name}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Nome do Cliente
                  </label>
                  <input
                    type="text"
                    placeholder="Cliente Balcão"
                    value={walkInClientName}
                    onChange={(e) => setWalkInClientName(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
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
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                  />
                </div>
              </div>

              {/* Data e Horário */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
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

                <div className="sm:col-span-2">
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-mono uppercase text-gray-400">
                      Horário (Sem Trava)
                    </label>
                    <span className="text-[10px] font-mono text-[#DFBA73]">
                      {isLoadingWalkInSlots
                        ? "Carregando..."
                        : walkInTime
                        ? `Selecionado: ${walkInTime}`
                        : "Selecione"}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-24 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-2xl p-2">
                    {daySlots.map((slot) => {
                      const hasRecord = walkInBookedSlots.includes(slot);
                      const isSelected = walkInTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setWalkInTime(slot)}
                          className={`py-1.5 px-1 rounded-lg text-[10px] font-mono font-bold transition-all border cursor-pointer ${
                            isSelected
                              ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black border-[#DFBA73]"
                              : hasRecord
                              ? "bg-amber-500/10 border-amber-500/30 text-amber-200"
                              : "bg-white/[0.03] border-white/10 text-gray-200 hover:border-[#DFBA73]/60"
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Serviços Realizados */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-mono uppercase text-gray-400">
                    Serviços Realizados (Opcional se for só produto/bebida)
                  </label>
                  <span className="text-[10px] font-mono text-[#DFBA73] font-bold">
                    {selectedServiceIds.length}× selecionado(s)
                    {!hideFinancials && selectedServiceIds.length > 0
                      ? ` · R$ ${selectedSummary.serviceTotal.toFixed(2)}`
                      : ""}
                  </span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-2xl p-2">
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
                            {s.duration} min · R$ {s.price.toFixed(2)}
                            {!hideFinancials && isEmployeeSelected
                              ? ` · Com. ${Math.round(rate * 100)}% (R$ ${comm.toFixed(2)})`
                              : ""}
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

              {/* Produtos & Bebidas na Mesma Comanda */}
              <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-[#DFBA73]" />
                    <label className="text-[11px] font-mono uppercase text-white font-bold">
                      Produtos & Bebidas na Comanda
                    </label>
                  </div>
                  <span className="text-[10px] font-mono text-[#F5D799] font-bold">
                    {totalProductsCount} item(ns)
                    {totalProductsCount > 0 ? ` · R$ ${selectedSummary.productsTotal.toFixed(2)}` : ""}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(["ALL", "PRODUTO", "BEBIDA"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setProductFilter(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer border ${
                        productFilter === cat
                          ? "bg-[#DFBA73]/20 border-[#DFBA73] text-[#F5D799]"
                          : "bg-white/[0.03] border-white/10 text-gray-400"
                      }`}
                    >
                      {cat === "ALL" ? "Todos" : cat === "PRODUTO" ? "Pomadas / Produtos" : "Cervejas & Bebidas"}
                    </button>
                  ))}
                  <div className="relative flex-1 min-w-[140px]">
                    <Search className="w-3 h-3 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      placeholder="Filtrar pomada, cerveja..."
                      className="w-full bg-[#050608] border border-white/10 rounded-lg pl-7 pr-2.5 py-1 text-[11px] text-white outline-none focus:border-[#DFBA73]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-xl p-2">
                  {filteredProducts.map((p) => {
                    const qty = productCart[p.id] || 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-xs ${
                          qty > 0
                            ? "bg-[#DFBA73]/10 border-[#DFBA73]/50"
                            : "bg-white/[0.02] border-white/5"
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-white font-medium block truncate">{p.name}</span>
                          <span className="text-[10px] font-mono text-gray-400">
                            {p.category === "BEBIDA" ? "Bebida" : "Produto"} · R$ {p.price.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustProductQty(p.id, -1)}
                            className="w-6 h-6 rounded-md bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center font-mono font-bold text-[#F5D799]">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustProductQty(p.id, 1)}
                            className="w-6 h-6 rounded-md bg-[#DFBA73]/20 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {walkInError && <p className="text-[11px] text-red-400 font-mono">{walkInError}</p>}

              {/* Escolha do Momento do Pagamento */}
              <div className="bg-[#050608] border border-[#DFBA73]/30 rounded-2xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono uppercase text-gray-400 font-bold">
                    Quando o cliente vai pagar?
                  </span>
                  <span className="text-sm font-serif font-bold text-[#F5D799]">
                    Total atual: R$ {selectedSummary.grandTotal.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSettlementMode("OPEN_COMANDA")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      settlementMode === "OPEN_COMANDA"
                        ? "bg-[#DFBA73]/15 border-[#DFBA73] text-white"
                        : "bg-white/[0.02] border-white/10 text-gray-400 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#F5D799]">
                      <Receipt className="w-4 h-4" /> Deixar Comanda Aberta
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Paga só no final. Permite ir adicionando cerveja, refri ou pomada depois.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettlementMode("PAY_NOW")}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      settlementMode === "PAY_NOW"
                        ? "bg-emerald-500/15 border-emerald-400 text-white"
                        : "bg-white/[0.02] border-white/10 text-gray-400 hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" /> Fechar & Pagar Agora
                    </div>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Já recebeu tudo agora e deseja encerrar na hora.
                    </p>
                  </button>
                </div>

                {settlementMode === "PAY_NOW" && (
                  <div>
                    <label className="block text-[10px] font-mono uppercase text-gray-400 mb-1">
                      Forma de Pagamento
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full bg-[#080A0E] border border-emerald-500/35 rounded-xl px-4 py-2.5 text-white text-xs outline-none"
                    >
                      <option value="PIX">PIX</option>
                      <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                      <option value="CARTAO_DEBITO">Cartão de Débito</option>
                      <option value="DINHEIRO">Dinheiro</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="pt-1">
                <button
                  onClick={submitComanda}
                  disabled={isSubmitting || !walkInTime || totalItemsSelected === 0}
                  className={`w-full font-bold uppercase font-mono tracking-wider text-xs py-3.5 rounded-xl transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                    settlementMode === "OPEN_COMANDA"
                      ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-[#DFBA73]/25 hover:brightness-110"
                      : "bg-gradient-to-r from-emerald-500 to-emerald-400 text-black shadow-emerald-500/25 hover:brightness-110"
                  }`}
                >
                  {isSubmitting
                    ? "Registrando Comanda..."
                    : totalItemsSelected === 0
                    ? "Selecione ao menos 1 serviço ou produto"
                    : settlementMode === "OPEN_COMANDA"
                    ? `Abrir Comanda (${walkInTime}) — R$ ${selectedSummary.grandTotal.toFixed(2)} (Pagar no Final)`
                    : `Fechar & Pagar Agora (${paymentMethod}) — R$ ${selectedSummary.grandTotal.toFixed(2)}`}
                </button>
              </div>
            </div>
          </motion.div>
        </CenterModalPortal>
      )}
    </AnimatePresence>
  );
}
