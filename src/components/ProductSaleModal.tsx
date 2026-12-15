"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  Search,
  UserCheck,
  UserX,
  Coffee,
  Sparkles,
} from "lucide-react";
import {
  BARBER_PRODUCTS_CATALOG,
  ProductCategory,
  computeProductSaleSplit,
} from "@/lib/products";
import {
  BARBERS,
  OWNER_BARBER_ID,
  getBarberById,
  isOwnerBarberId,
} from "@/lib/barbers";
import { getDisplayTime } from "@/lib/timezone";
import { CenterModalPortal } from "@/components/CenterModalPortal";

export interface PreselectedAppointmentRef {
  id: string;
  date?: string;
  barberId?: string | null;
  clientName?: string | null;
  user?: { name?: string | null } | null;
  service?: { name?: string | null } | null;
}

interface ProductSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAdmin: boolean;
  currentBarberId?: string;
  defaultBarberId?: string;
  defaultDate: string;
  dayAppointments?: any[];
  preselectedAppointment?: PreselectedAppointmentRef | null;
  onSuccess: (message: string) => void;
}

export default function ProductSaleModal({
  isOpen,
  onClose,
  isAdmin,
  currentBarberId = OWNER_BARBER_ID,
  defaultBarberId,
  defaultDate,
  dayAppointments = [],
  preselectedAppointment = null,
  onSuccess,
}: ProductSaleModalProps) {
  const todayBrazilStr = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Sao_Paulo",
  });

  const [sellerBarberId, setSellerBarberId] = useState<string>(
    isAdmin ? defaultBarberId || OWNER_BARBER_ID : currentBarberId
  );
  const [soldDate, setSoldDate] = useState<string>(defaultDate || todayBrazilStr);
  const [bindMode, setBindMode] = useState<"LINKED" | "STANDALONE">("LINKED");
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string>("");
  const [standaloneClientName, setStandaloneClientName] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("PIX");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ProductCategory>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cartQty, setCartQty] = useState<Record<string, number>>({});
  const [fetchedAppointments, setFetchedAppointments] = useState<any[]>(dayAppointments);
  const [isLoadingApts, setIsLoadingApts] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setCartQty({});
    setSearchQuery("");
    setCategoryFilter("ALL");

    if (preselectedAppointment) {
      const aptDate = preselectedAppointment.date
        ? preselectedAppointment.date.slice(0, 10)
        : defaultDate || todayBrazilStr;
      setSoldDate(aptDate);
      setSellerBarberId(
        isAdmin
          ? preselectedAppointment.barberId || defaultBarberId || OWNER_BARBER_ID
          : currentBarberId
      );
      setBindMode("LINKED");
      setSelectedAppointmentId(preselectedAppointment.id);
      setStandaloneClientName("");
    } else {
      setSoldDate(defaultDate || todayBrazilStr);
      setSellerBarberId(
        isAdmin ? defaultBarberId || OWNER_BARBER_ID : currentBarberId
      );
      setBindMode(dayAppointments.length > 0 ? "LINKED" : "STANDALONE");
      setSelectedAppointmentId(dayAppointments[0]?.id || "");
      setStandaloneClientName("");
    }
  }, [
    isOpen,
    preselectedAppointment,
    isAdmin,
    currentBarberId,
    defaultBarberId,
    defaultDate,
    todayBrazilStr,
    dayAppointments,
  ]);

  useEffect(() => {
    if (!isOpen || !soldDate) return;
    setIsLoadingApts(true);
    fetch(`/api/dashboard?date=${soldDate}&barberId=${sellerBarberId}&t=${Date.now()}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        const apts: any[] = Array.isArray(data?.appointments) ? data.appointments : [];
        const validApts = apts.filter((a) => a.status !== "CANCELLED");
        setFetchedAppointments(validApts);

        if (preselectedAppointment && validApts.some((a) => a.id === preselectedAppointment.id)) {
          setSelectedAppointmentId(preselectedAppointment.id);
        } else if (validApts.length > 0) {
          setSelectedAppointmentId((prev) =>
            validApts.some((a) => a.id === prev) ? prev : validApts[0].id
          );
        } else {
          setSelectedAppointmentId("");
        }
      })
      .catch(() => {
        setFetchedAppointments([]);
      })
      .finally(() => setIsLoadingApts(false));
  }, [isOpen, soldDate, sellerBarberId, preselectedAppointment]);

  const sellerBarber = getBarberById(sellerBarberId);
  const isOwnerSeller = Boolean(sellerBarber.isOwner || isOwnerBarberId(sellerBarber.id));

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BARBER_PRODUCTS_CATALOG.filter((item) => {
      const matchCat = categoryFilter === "ALL" || item.category === categoryFilter;
      const matchQ =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [categoryFilter, searchQuery]);

  const cartSummary = useMemo(() => {
    const items: Array<{
      productId: string;
      name: string;
      category: ProductCategory;
      quantity: number;
      totalPrice: number;
      barberCommission: number;
      ratePct: number;
    }> = [];
    let totalGross = 0;
    let totalCommission = 0;
    let totalCount = 0;

    for (const item of BARBER_PRODUCTS_CATALOG) {
      const qty = cartQty[item.id] || 0;
      if (qty > 0) {
        const split = computeProductSaleSplit(item, qty, isOwnerSeller);
        const commForDisplay = isOwnerSeller ? 0 : split.barberCommission;
        items.push({
          productId: item.id,
          name: item.name,
          category: item.category,
          quantity: qty,
          totalPrice: split.totalPrice,
          barberCommission: commForDisplay,
          ratePct: item.category === "BEBIDA" ? 0 : Math.round(item.commissionRate * 100),
        });
        totalGross = Math.round((totalGross + split.totalPrice) * 100) / 100;
        totalCommission = Math.round((totalCommission + commForDisplay) * 100) / 100;
        totalCount += qty;
      }
    }

    return { items, totalGross, totalCommission, totalCount };
  }, [cartQty, isOwnerSeller]);

  const updateQty = (productId: string, delta: number) => {
    setCartQty((prev) => {
      const next = Math.max(0, (prev[productId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cartSummary.items.length === 0) {
      setErrorMsg("Adicione pelo menos 1 produto ou bebida antes de confirmar.");
      return;
    }

    if (bindMode === "LINKED" && !selectedAppointmentId && !preselectedAppointment?.id) {
      setErrorMsg(
        "Selecione um cliente atendido ou mude para 'Venda Avulsa (sem atrelar)'."
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const linkedApt =
        fetchedAppointments.find((a) => a.id === selectedAppointmentId) ||
        preselectedAppointment;

      const resolvedName =
        bindMode === "LINKED"
          ? linkedApt?.clientName || linkedApt?.user?.name || "Cliente Atendido"
          : standaloneClientName.trim() || "Venda Avulsa";

      const res = await fetch("/api/product-sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: sellerBarber.id,
          items: cartSummary.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
          })),
          appointmentId:
            bindMode === "LINKED"
              ? selectedAppointmentId || preselectedAppointment?.id || null
              : null,
          clientName: resolvedName,
          paymentMethod,
          soldDate,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível lançar a venda.");
        return;
      }

      onClose();
      const summaryText =
        isOwnerSeller || cartSummary.totalCommission === 0
          ? `Venda de R$ ${cartSummary.totalGross.toFixed(2)} lançada para ${sellerBarber.name} (${resolvedName})!`
          : `Venda de R$ ${cartSummary.totalGross.toFixed(2)} registrada para ${sellerBarber.name} (${resolvedName}) — Comissão: R$ ${cartSummary.totalCommission.toFixed(2)}!`;
      onSuccess(summaryText);
    } catch {
      setErrorMsg("Erro de conexão ao registrar venda.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <CenterModalPortal onBackdropClick={onClose}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-sale-title"
            className="my-auto bg-[#080A0E] border border-[#DFBA73]/35 rounded-3xl p-5 sm:p-7 max-w-2xl w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal de venda de produtos"
              className="absolute top-5 right-5 text-gray-400 hover:text-white p-1.5 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-1 pr-8">
              <div className="w-10 h-10 rounded-2xl bg-[#DFBA73]/15 border border-[#DFBA73]/30 flex items-center justify-center text-[#DFBA73] shrink-0">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <h3 id="product-sale-title" className="text-xl font-serif text-white">
                  Lançar Venda de Produto ou Bebida
                </h3>
                <p className="text-xs text-gray-400 font-light">
                  Adicione 1 ou mais itens vendidos e escolha se quer vincular a um cliente atendido.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mt-5">
              {/* Vendedor + Data */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="ps-barber"
                    className="block text-[11px] font-mono uppercase text-gray-400 mb-1"
                  >
                    Barbeiro Vendedor
                  </label>
                  {isAdmin ? (
                    <select
                      id="ps-barber"
                      value={sellerBarberId}
                      onChange={(e) => setSellerBarberId(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.isOwner ? "(Gestor · 100% Casa)" : "(Comissão 15%/20% Produtos)"}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-[#DFBA73] font-mono text-xs font-semibold">
                      ✂️ {sellerBarber.name} (Sua Comissão)
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ps-date"
                    className="block text-[11px] font-mono uppercase text-gray-400 mb-1"
                  >
                    Data da Venda
                  </label>
                  <input
                    id="ps-date"
                    type="date"
                    value={soldDate}
                    onChange={(e) => setSoldDate(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs font-mono outline-none focus:border-[#DFBA73] [&::-webkit-calendar-picker-indicator]:invert"
                  />
                </div>
              </div>

              {/* Vínculo com cliente atendido vs venda avulsa */}
              <fieldset className="bg-[#050608] border border-white/10 rounded-2xl p-3.5 space-y-3">
                <legend className="px-1.5 text-[10px] font-mono uppercase tracking-wider text-[#DFBA73] font-bold">
                  Cliente / Atendimento
                </legend>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all text-xs ${
                      bindMode === "LINKED"
                        ? "bg-[#DFBA73]/15 border-[#DFBA73]/60 text-white"
                        : "bg-white/[0.02] border-white/10 text-gray-400 hover:text-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="bindMode"
                      value="LINKED"
                      checked={bindMode === "LINKED"}
                      onChange={() => setBindMode("LINKED")}
                      className="accent-[#DFBA73]"
                    />
                    <UserCheck className="w-4 h-4 text-[#DFBA73] shrink-0" />
                    <span>Atrelar ao cliente atendido</span>
                  </label>

                  <label
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer transition-all text-xs ${
                      bindMode === "STANDALONE"
                        ? "bg-[#DFBA73]/15 border-[#DFBA73]/60 text-white"
                        : "bg-white/[0.02] border-white/10 text-gray-400 hover:text-white"
                    }`}
                  >
                    <input
                      type="radio"
                      name="bindMode"
                      value="STANDALONE"
                      checked={bindMode === "STANDALONE"}
                      onChange={() => setBindMode("STANDALONE")}
                      className="accent-[#DFBA73]"
                    />
                    <UserX className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Venda avulsa (sem atrelar)</span>
                  </label>
                </div>

                {bindMode === "LINKED" ? (
                  <div>
                    <label
                      htmlFor="ps-appointment"
                      className="block text-[11px] font-mono text-gray-400 mb-1"
                    >
                      Selecione o cliente atendido em {soldDate.split("-").reverse().join("/")}:
                    </label>
                    {isLoadingApts ? (
                      <div className="text-xs text-gray-400 font-mono py-2">
                        Carregando atendimentos...
                      </div>
                    ) : fetchedAppointments.length > 0 ? (
                      <select
                        id="ps-appointment"
                        value={selectedAppointmentId}
                        onChange={(e) => setSelectedAppointmentId(e.target.value)}
                        className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                      >
                        {fetchedAppointments.map((apt) => {
                          const cName = apt.clientName || apt.user?.name || "Cliente";
                          const bName = getBarberById(apt.barberId).name.split(" ")[0];
                          const h = apt.date ? getDisplayTime(apt.date) : "";
                          return (
                            <option key={apt.id} value={apt.id}>
                              {h ? `${h} · ` : ""}
                              {cName} — {apt.service?.name || "Atendimento"} ({bName})
                            </option>
                          );
                        })}
                      </select>
                    ) : preselectedAppointment ? (
                      <div className="bg-[#0B0E14] border border-[#DFBA73]/30 rounded-xl px-3.5 py-2.5 text-xs text-[#F5D799]">
                        Atendimento selecionado:{" "}
                        <strong>
                          {preselectedAppointment.clientName ||
                            preselectedAppointment.user?.name ||
                            "Cliente"}
                        </strong>{" "}
                        — {preselectedAppointment.service?.name || "Atendimento"}
                      </div>
                    ) : (
                      <p className="text-[11px] text-amber-300 font-mono bg-amber-500/10 border border-amber-500/20 rounded-xl p-2.5">
                        Nenhum atendimento nesta data para {sellerBarber.name}. Troque a data ou escolha{" "}
                        <strong>Venda avulsa</strong> ao lado.
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="ps-standalone-name"
                      className="block text-[11px] font-mono text-gray-400 mb-1"
                    >
                      Nome do comprador / observação (opcional):
                    </label>
                    <input
                      id="ps-standalone-name"
                      type="text"
                      value={standaloneClientName}
                      onChange={(e) => setStandaloneClientName(e.target.value)}
                      placeholder="Ex: Marcos (ou deixe vazio para Venda Avulsa)"
                      className="w-full bg-[#0B0E14] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                    />
                  </div>
                )}
              </fieldset>

              {/* Busca e filtro de Produtos & Bebidas */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("ALL")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold uppercase cursor-pointer border transition-all ${
                        categoryFilter === "ALL"
                          ? "bg-[#DFBA73] text-black border-[#DFBA73]"
                          : "bg-white/5 text-gray-300 border-white/10 hover:text-white"
                      }`}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("PRODUTO")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold uppercase cursor-pointer border inline-flex items-center gap-1 transition-all ${
                        categoryFilter === "PRODUTO"
                          ? "bg-[#DFBA73] text-black border-[#DFBA73]"
                          : "bg-white/5 text-gray-300 border-white/10 hover:text-white"
                      }`}
                    >
                      <Sparkles className="w-3 h-3" /> Produtos
                    </button>
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("BEBIDA")}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-bold uppercase cursor-pointer border inline-flex items-center gap-1 transition-all ${
                        categoryFilter === "BEBIDA"
                          ? "bg-sky-400 text-black border-sky-400"
                          : "bg-white/5 text-gray-300 border-white/10 hover:text-white"
                      }`}
                    >
                      <Coffee className="w-3 h-3" /> Bebidas (0% com.)
                    </button>
                  </div>

                  <div className="relative flex-1 sm:max-w-[210px]">
                    <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Buscar item..."
                      aria-label="Buscar produto ou bebida"
                      className="w-full bg-[#050608] border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-[#DFBA73]"
                    />
                  </div>
                </div>

                {/* Lista multi-seleção com quantidades */}
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-2xl p-2.5">
                  {visibleProducts.map((item) => {
                    const qty = cartQty[item.id] || 0;
                    const isDrink = item.category === "BEBIDA";
                    const pct = isDrink ? 0 : Math.round(item.commissionRate * 100);
                    const unitComm = isDrink || isOwnerSeller ? 0 : Math.round(item.price * item.commissionRate * 100) / 100;

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-3 p-2.5 rounded-2xl border transition-all ${
                          qty > 0
                            ? "bg-[#DFBA73]/10 border-[#DFBA73]/50"
                            : "bg-white/[0.02] border-white/5 hover:border-white/15"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10 bg-black"
                          />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium text-white truncate">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono mt-0.5">
                              <span className="text-[#F5D799] font-bold">
                                R$ {item.price.toFixed(2)}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md border ${
                                  isDrink
                                    ? "bg-sky-500/10 text-sky-300 border-sky-500/20"
                                    : isOwnerSeller
                                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                                    : "bg-amber-500/10 text-amber-300 border-amber-500/25"
                                }`}
                              >
                                {isDrink
                                  ? "Bebida · 0% com."
                                  : isOwnerSeller
                                  ? "100% Casa"
                                  : `Comissão ${pct}% (R$ ${unitComm.toFixed(2)})`}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, -1)}
                            disabled={qty === 0}
                            aria-label={`Diminuir quantidade de ${item.name}`}
                            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono text-xs font-bold text-white">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.id, 1)}
                            aria-label={`Adicionar quantidade de ${item.name}`}
                            className="w-8 h-8 rounded-lg bg-[#DFBA73]/20 hover:bg-[#DFBA73] border border-[#DFBA73]/40 flex items-center justify-center text-[#F5D799] hover:text-black transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Resumo do Carrinho + Pagamento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="ps-payment"
                    className="block text-[11px] font-mono uppercase text-gray-400 mb-1"
                  >
                    Forma de Pagamento
                  </label>
                  <select
                    id="ps-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-[#DFBA73]"
                  >
                    <option value="PIX">PIX</option>
                    <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                    <option value="CARTAO_DEBITO">Cartão de Débito</option>
                    <option value="DINHEIRO">Dinheiro</option>
                  </select>
                </div>

                <div className="bg-[#050608] border border-[#DFBA73]/30 rounded-xl px-4 py-2.5 flex items-center justify-between">
                  <div>
                    <span className="block text-[9px] font-mono uppercase text-gray-400">
                      Total ({cartSummary.totalCount} {cartSummary.totalCount === 1 ? "item" : "itens"})
                    </span>
                    <span className="text-base font-serif font-bold text-white">
                      R$ {cartSummary.totalGross.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[9px] font-mono uppercase text-gray-400">
                      {isOwnerSeller ? "Repasse Casa" : "Comissão Barbeiro"}
                    </span>
                    <span className="text-sm font-mono font-bold text-[#F5D799]">
                      R${" "}
                      {(isOwnerSeller
                        ? cartSummary.totalGross
                        : cartSummary.totalCommission
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-red-400 font-mono">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting || cartSummary.totalCount === 0}
                className="w-full bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase font-mono tracking-wider text-xs py-3.5 rounded-xl transition-all shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting
                  ? "Registrando Venda..."
                  : cartSummary.totalCount === 0
                  ? "Selecione 1 ou mais itens"
                  : `Confirmar Venda · R$ ${cartSummary.totalGross.toFixed(2)}`}
              </button>
            </form>
          </motion.div>
        </CenterModalPortal>
      )}
    </AnimatePresence>
  );
}
