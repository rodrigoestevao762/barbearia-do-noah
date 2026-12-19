"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Receipt,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  X,
  ShoppingBag,
  Scissors,
  Coffee,
  Search,
  Clock,
  User,
} from "lucide-react";
import { BARBERS, getBarberById } from "@/lib/barbers";
import { OFFICIAL_SERVICES } from "@/lib/services";
import { BARBER_PRODUCTS_CATALOG, ProductCategory } from "@/lib/products";
import { getDisplayTime } from "@/lib/timezone";
import { CenterModalPortal } from "@/components/CenterModalPortal";

export interface ComandaItemDTO {
  id: string;
  comandaId: string;
  kind: "SERVICE" | "PRODUCT";
  refId: string;
  name: string;
  category?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  barberId: string;
  barberName: string;
  commissionRate?: number;
}

export interface ComandaDTO {
  id: string;
  code: number;
  clientName: string;
  clientPhone?: string | null;
  barberId: string;
  barberName: string;
  appointmentId?: string | null;
  status: "OPEN" | "CLOSED" | "CANCELLED";
  paymentMethod?: string | null;
  totalAmount: number;
  openedAt: string;
  items: ComandaItemDTO[];
}

interface OpenComandasSectionProps {
  isAdmin: boolean;
  isReception?: boolean;
  currentBarberId?: string;
  activeBarberFilter?: string;
  refreshSignal?: number;
  onOpenNewComanda: () => void;
  onChanged: (message: string) => void;
}

export default function OpenComandasSection({
  isAdmin,
  isReception = false,
  currentBarberId,
  activeBarberFilter = "all",
  refreshSignal = 0,
  onOpenNewComanda,
  onChanged,
}: OpenComandasSectionProps) {
  const allowBarberSwitch = isAdmin || isReception;
  const [comandas, setComandas] = useState<ComandaDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Adicionar Itens (Produtos, Bebidas ou Serviços)
  const [addingTarget, setAddingTarget] = useState<{
    comanda: ComandaDTO;
    tab: "PRODUCT" | "SERVICE";
  } | null>(null);
  const [addSearch, setAddSearch] = useState("");
  const [addProdCategory, setAddProdCategory] = useState<"ALL" | ProductCategory>("ALL");
  const [addBarberId, setAddBarberId] = useState<string>(currentBarberId || BARBERS[0].id);
  const [addCart, setAddCart] = useState<Record<string, number>>({});
  const [isSavingAdd, setIsSavingAdd] = useState(false);

  // Modal Fechar Comanda & Pagar Tudo Junto
  const [closingComanda, setClosingComanda] = useState<ComandaDTO | null>(null);
  const [closePaymentMethod, setClosePaymentMethod] = useState<string>("PIX");
  const [isClosing, setIsClosing] = useState(false);

  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  const fetchOpenComandas = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ status: "OPEN", t: String(Date.now()) });
      if (allowBarberSwitch && activeBarberFilter && activeBarberFilter !== "all") {
        qs.set("barberId", activeBarberFilter);
      }
      const res = await fetch(`/api/comandas?${qs.toString()}`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setComandas(Array.isArray(data?.comandas) ? data.comandas : []);
    } catch (err) {
      console.error("Erro ao carregar comandas abertas:", err);
    } finally {
      setLoading(false);
    }
  }, [allowBarberSwitch, activeBarberFilter]);

  useEffect(() => {
    void fetchOpenComandas();
  }, [fetchOpenComandas, refreshSignal]);

  const openAddModal = (comanda: ComandaDTO, tab: "PRODUCT" | "SERVICE") => {
    setAddingTarget({ comanda, tab });
    setAddSearch("");
    setAddProdCategory("ALL");
    setAddBarberId(allowBarberSwitch ? comanda.barberId : currentBarberId || comanda.barberId);
    setAddCart({});
  };

  const adjustCartKey = (key: string, delta: number) => {
    setAddCart((prev) => {
      const next = Math.max(0, Math.min(30, (prev[key] || 0) + delta));
      if (next === 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: next };
    });
  };

  const handleConfirmAddItems = async () => {
    if (!addingTarget) return;
    const itemsPayload = Object.entries(addCart)
      .filter(([, qty]) => qty > 0)
      .map(([compositeKey, qty]) => {
        const [kind, ...rest] = compositeKey.split(":");
        return {
          kind: kind === "SERVICE" ? ("SERVICE" as const) : ("PRODUCT" as const),
          refId: rest.join(":"),
          quantity: qty,
          barberId: addBarberId,
        };
      });

    if (itemsPayload.length === 0) return;

    setIsSavingAdd(true);
    try {
      const res = await fetch(`/api/comandas/${addingTarget.comanda.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_ITEMS",
          items: itemsPayload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || "Erro ao adicionar itens na comanda.");
        return;
      }
      setAddingTarget(null);
      await fetchOpenComandas();
      onChanged(data.message || "Itens adicionados na comanda!");
    } catch {
      alert("Erro de conexão ao atualizar a comanda.");
    } finally {
      setIsSavingAdd(false);
    }
  };

  const handleUpdateQty = async (comandaId: string, itemId: string, nextQty: number) => {
    setBusyItemId(itemId);
    try {
      const res = await fetch(`/api/comandas/${comandaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: nextQty <= 0 ? "REMOVE_ITEM" : "UPDATE_ITEM_QTY",
          itemId,
          quantity: nextQty,
        }),
      });
      if (res.ok) {
        await fetchOpenComandas();
      }
    } finally {
      setBusyItemId(null);
    }
  };

  const handleCancelComanda = async (comanda: ComandaDTO) => {
    if (!confirm(`Cancelar a comanda aberta de ${comanda.clientName}? Nenhum valor será lançado no caixa.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/comandas/${comanda.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CANCEL" }),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchOpenComandas();
        onChanged(data.message || "Comanda cancelada.");
      }
    } catch {
      alert("Erro ao cancelar comanda.");
    }
  };

  const handleConfirmCloseComanda = async () => {
    if (!closingComanda) return;
    setIsClosing(true);
    try {
      const res = await fetch(`/api/comandas/${closingComanda.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CLOSE",
          paymentMethod: closePaymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data?.error || "Não foi possível fechar a comanda.");
        return;
      }
      setClosingComanda(null);
      await fetchOpenComandas();
      onChanged(data.message || "Comanda fechada e paga com sucesso!");
    } catch {
      alert("Erro de conexão ao fechar comanda.");
    } finally {
      setIsClosing(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return BARBER_PRODUCTS_CATALOG.filter((p) => {
      const okCat = addProdCategory === "ALL" || p.category === addProdCategory;
      const okQ = !q || p.name.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q);
      return okCat && okQ;
    });
  }, [addSearch, addProdCategory]);

  const filteredServices = useMemo(() => {
    const q = addSearch.trim().toLowerCase();
    return OFFICIAL_SERVICES.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.categoryLabel.toLowerCase().includes(q)
    );
  }, [addSearch]);

  const addCartStats = useMemo(() => {
    let count = 0;
    let total = 0;
    for (const [k, qty] of Object.entries(addCart)) {
      if (qty <= 0) continue;
      count += qty;
      const [kind, ...rest] = k.split(":");
      const refId = rest.join(":");
      if (kind === "SERVICE") {
        const svc = OFFICIAL_SERVICES.find((s) => s.id === refId);
        if (svc) total += svc.price * qty;
      } else {
        const prod = BARBER_PRODUCTS_CATALOG.find((p) => p.id === refId);
        if (prod) total += prod.price * qty;
      }
    }
    return { count, total: Math.round(total * 100) / 100 };
  }, [addCart]);

  return (
    <div className="bg-[#080A0E] border border-[#DFBA73]/35 rounded-3xl p-5 sm:p-7 shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold px-2.5 py-0.5 rounded-full bg-[#DFBA73]/15 border border-[#DFBA73]/40 text-[#F5D799] flex items-center gap-1.5">
              <Receipt className="w-3 h-3 text-[#DFBA73]" /> CONSUMO EM ABERTO
            </span>
            <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-gray-200">
              {comandas.length} {comandas.length === 1 ? "comanda aberta" : "comandas abertas"}
            </span>
          </div>
          <h3 className="text-xl font-serif text-white mt-1.5">
            Comandas Abertas no Estúdio
          </h3>
          <p className="text-xs text-gray-400 font-light mt-0.5">
            Lance cortes, bebidas e produtos conforme o cliente consome e feche tudo junto só no final.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewComanda}
          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs font-mono uppercase tracking-wider shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" /> Abrir Nova Comanda
        </button>
      </div>

      {loading ? (
        <div className="py-10 text-center text-xs text-gray-400 font-mono">
          Carregando comandas abertas...
        </div>
      ) : comandas.length === 0 ? (
        <div className="py-10 px-4 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl space-y-2">
          <Receipt className="w-8 h-8 text-[#DFBA73]/60 mx-auto" />
          <p className="text-sm text-gray-300 font-medium">Nenhuma comanda aberta no momento.</p>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Clique em <strong>+ Cliente Balcão / Abrir Nova Comanda</strong> para iniciar uma conta sem exigir pagamento imediato.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {comandas.map((comanda) => {
            const barberObj = getBarberById(comanda.barberId);
            const openedTime = getDisplayTime(comanda.openedAt);
            return (
              <div
                key={comanda.id}
                className="bg-white/[0.02] border border-[#DFBA73]/25 hover:border-[#DFBA73]/50 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="space-y-3">
                  {/* Topo da Comanda */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg bg-[#DFBA73]/20 border border-[#DFBA73]/40 text-[#F5D799]">
                          #{comanda.code}
                        </span>
                        <span className="text-[10px] font-mono uppercase font-bold px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-300">
                          ABERTA
                        </span>
                        <span className="text-[11px] font-mono text-gray-400 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#DFBA73]" /> {openedTime}
                        </span>
                      </div>

                      <h4 className="text-lg font-serif text-white font-bold mt-1.5 flex items-center gap-2 truncate">
                        <User className="w-4 h-4 text-[#DFBA73] shrink-0" />
                        <span className="truncate">{comanda.clientName}</span>
                      </h4>
                      <p className="text-xs text-gray-400 font-mono mt-0.5">
                        ✂️ {barberObj.name}
                        {comanda.clientPhone ? ` · ${comanda.clientPhone}` : ""}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-mono uppercase text-gray-400 block">
                        Subtotal
                      </span>
                      <span className="text-xl font-serif font-bold text-[#F5D799]">
                        R$ {Number(comanda.totalAmount || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Itens da Comanda */}
                  <div className="space-y-1.5 bg-[#050608] border border-white/10 rounded-xl p-3 max-h-56 overflow-y-auto">
                    {comanda.items.length === 0 ? (
                      <p className="text-xs text-gray-500 italic text-center py-2">
                        Comanda vazia. Adicione serviços ou produtos abaixo.
                      </p>
                    ) : (
                      comanda.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-white/5 last:border-b-0"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {item.kind === "SERVICE" ? (
                              <Scissors className="w-3.5 h-3.5 text-[#DFBA73] shrink-0" />
                            ) : item.category === "BEBIDA" ? (
                              <Coffee className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            ) : (
                              <ShoppingBag className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="text-gray-100 font-medium truncate">{item.name}</p>
                              <p className="text-[10px] font-mono text-gray-500">
                                {item.barberName.split(" ")[0]} · R$ {item.unitPrice.toFixed(2)} un.
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
                              onClick={() => handleUpdateQty(comanda.id, item.id, item.quantity - 1)}
                              className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 flex items-center justify-center cursor-pointer disabled:opacity-40"
                              title="Diminuir quantidade"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center font-mono font-bold text-white">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
                              onClick={() => handleUpdateQty(comanda.id, item.id, item.quantity + 1)}
                              className="w-6 h-6 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300 flex items-center justify-center cursor-pointer disabled:opacity-40"
                              title="Aumentar quantidade"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <span className="w-16 text-right font-mono font-bold text-[#F5D799]">
                              R$ {item.totalPrice.toFixed(2)}
                            </span>
                            <button
                              type="button"
                              disabled={busyItemId === item.id}
                              onClick={() => handleUpdateQty(comanda.id, item.id, 0)}
                              className="p-1 text-gray-500 hover:text-red-400 cursor-pointer disabled:opacity-40"
                              title="Remover item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Ações Rápidas na Comanda */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openAddModal(comanda, "PRODUCT")}
                    className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-400 text-sky-300 hover:text-black border border-sky-500/35 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" /> + Produto / Bebida
                  </button>

                  <button
                    type="button"
                    onClick={() => openAddModal(comanda, "SERVICE")}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/35 text-xs font-mono font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" /> + Serviço
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCancelComanda(comanda)}
                    className="px-2.5 py-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-300 text-xs font-mono cursor-pointer"
                    title="Cancelar comanda sem lançar pagamento"
                  >
                    Cancelar
                  </button>

                  <button
                    type="button"
                    disabled={comanda.items.length === 0}
                    onClick={() => {
                      setClosePaymentMethod("PIX");
                      setClosingComanda(comanda);
                    }}
                    className="ml-auto px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-black font-bold text-xs font-mono uppercase tracking-wider shadow-lg shadow-emerald-500/20 hover:brightness-110 disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Fechar & Pagar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL ADICIONAR PRODUTOS / BEBIDAS / SERVIÇOS NA COMANDA */}
      <AnimatePresence>
        {addingTarget && (
          <CenterModalPortal onBackdropClick={() => setAddingTarget(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto bg-[#080A0E] border border-[#DFBA73]/40 rounded-3xl p-6 max-w-xl w-full max-h-[calc(100dvh-6rem)] flex flex-col shadow-2xl text-white font-sans relative"
            >
              <button
                type="button"
                onClick={() => setAddingTarget(null)}
                className="absolute top-5 right-5 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="mb-4">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#DFBA73] font-bold">
                  COMANDA #{addingTarget.comanda.code} · {addingTarget.comanda.clientName}
                </span>
                <h3 className="text-xl font-serif text-white mt-0.5">
                  Adicionar Consumo na Comanda
                </h3>
              </div>

              {/* Abas Produto/Bebida vs Serviço */}
              <div className="flex items-center gap-2 mb-3">
                <button
                  type="button"
                  onClick={() =>
                    setAddingTarget((prev) => (prev ? { ...prev, tab: "PRODUCT" } : prev))
                  }
                  className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold uppercase border transition-all cursor-pointer ${
                    addingTarget.tab === "PRODUCT"
                      ? "bg-[#DFBA73] text-black border-[#DFBA73]"
                      : "bg-white/5 text-gray-300 border-white/10"
                  }`}
                >
                  🛍️ Produtos & Bebidas
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAddingTarget((prev) => (prev ? { ...prev, tab: "SERVICE" } : prev))
                  }
                  className={`flex-1 py-2 rounded-xl text-xs font-mono font-bold uppercase border transition-all cursor-pointer ${
                    addingTarget.tab === "SERVICE"
                      ? "bg-[#DFBA73] text-black border-[#DFBA73]"
                      : "bg-white/5 text-gray-300 border-white/10"
                  }`}
                >
                  ✂️ Serviços
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={addSearch}
                    onChange={(e) => setAddSearch(e.target.value)}
                    placeholder="Buscar item..."
                    className="w-full bg-[#050608] border border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs text-white outline-none focus:border-[#DFBA73]"
                  />
                </div>

                {allowBarberSwitch ? (
                  <select
                    value={addBarberId}
                    onChange={(e) => setAddBarberId(e.target.value)}
                    className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                    title="Profissional responsável por este lançamento"
                  >
                    {BARBERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        Resp.: {b.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-xs text-[#DFBA73] font-mono">
                    ✂️ {getBarberById(addBarberId).name}
                  </div>
                )}
              </div>

              {addingTarget.tab === "PRODUCT" && (
                <div className="flex items-center gap-1.5 mb-2.5">
                  {(["ALL", "PRODUTO", "BEBIDA"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setAddProdCategory(cat)}
                      className={`px-3 py-1 rounded-lg text-[10px] font-mono font-bold uppercase cursor-pointer border ${
                        addProdCategory === cat
                          ? "bg-[#DFBA73]/20 border-[#DFBA73] text-[#F5D799]"
                          : "bg-white/[0.03] border-white/10 text-gray-400"
                      }`}
                    >
                      {cat === "ALL" ? "Todos" : cat === "PRODUTO" ? "Produtos" : "Bebidas"}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 min-h-0 max-h-64 bg-[#050608] border border-white/10 rounded-2xl p-2.5">
                {addingTarget.tab === "PRODUCT"
                  ? filteredProducts.map((p) => {
                      const key = `PRODUCT:${p.id}`;
                      const qty = addCart[key] || 0;
                      return (
                        <div
                          key={p.id}
                          className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border text-xs ${
                            qty > 0
                              ? "bg-[#DFBA73]/10 border-[#DFBA73]/50"
                              : "bg-white/[0.02] border-white/5"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-white font-medium truncate">{p.name}</p>
                            <p className="text-[10px] font-mono text-gray-400">
                              {p.category === "BEBIDA" ? "Bebida" : "Produto"} · R$ {p.price.toFixed(2)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustCartKey(key, -1)}
                              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-5 text-center font-mono font-bold text-[#F5D799]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustCartKey(key, 1)}
                              className="w-7 h-7 rounded-lg bg-[#DFBA73]/20 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  : filteredServices.map((s) => {
                      const key = `SERVICE:${s.id}`;
                      const qty = addCart[key] || 0;
                      return (
                        <div
                          key={s.id}
                          className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border text-xs ${
                            qty > 0
                              ? "bg-[#DFBA73]/10 border-[#DFBA73]/50"
                              : "bg-white/[0.02] border-white/5"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-white font-medium truncate">{s.name}</p>
                            <p className="text-[10px] font-mono text-gray-400">
                              {s.duration} min · R$ {s.price.toFixed(2)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustCartKey(key, -1)}
                              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-5 text-center font-mono font-bold text-[#F5D799]">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => adjustCartKey(key, 1)}
                              className="w-7 h-7 rounded-lg bg-[#DFBA73]/20 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="text-xs font-mono">
                  <span className="text-gray-400">{addCartStats.count} item(ns) · </span>
                  <span className="text-[#F5D799] font-bold">
                    + R$ {addCartStats.total.toFixed(2)}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={addCartStats.count === 0 || isSavingAdd}
                  onClick={handleConfirmAddItems}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs font-mono uppercase tracking-wider disabled:opacity-40 cursor-pointer"
                >
                  {isSavingAdd ? "Adicionando..." : "Dar Entrada na Comanda"}
                </button>
              </div>
            </motion.div>
          </CenterModalPortal>
        )}
      </AnimatePresence>

      {/* MODAL FECHAR COMANDA & PAGAR TUDO JUNTO */}
      <AnimatePresence>
        {closingComanda && (
          <CenterModalPortal onBackdropClick={() => setClosingComanda(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto bg-[#080A0E] border border-emerald-500/40 rounded-3xl p-6 max-w-md w-full shadow-2xl text-white font-sans relative"
            >
              <button
                type="button"
                onClick={() => setClosingComanda(null)}
                className="absolute top-5 right-5 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                FECHAMENTO DA COMANDA #{closingComanda.code}
              </span>
              <h3 className="text-2xl font-serif text-white mt-1">
                {closingComanda.clientName}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5 mb-4">
                Confira os serviços, produtos e bebidas consumidos e selecione o pagamento único.
              </p>

              <div className="bg-[#050608] border border-white/10 rounded-2xl p-3.5 space-y-2 max-h-52 overflow-y-auto mb-4">
                {closingComanda.items.map((it) => (
                  <div key={it.id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-200 truncate pr-2">
                      {it.quantity}× {it.name}
                    </span>
                    <span className="font-mono font-bold text-[#F5D799] shrink-0">
                      R$ {it.totalPrice.toFixed(2)}
                    </span>
                  </div>
                ))}
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <span className="text-xs font-mono uppercase text-gray-400 font-bold">
                    Total Geral da Comanda
                  </span>
                  <span className="text-xl font-serif font-bold text-emerald-400">
                    R$ {Number(closingComanda.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="mb-5">
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                  Forma de Pagamento Final
                </label>
                <select
                  value={closePaymentMethod}
                  onChange={(e) => setClosePaymentMethod(e.target.value)}
                  className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-3 text-white text-xs font-mono outline-none focus:border-emerald-400"
                >
                  <option value="PIX">PIX</option>
                  <option value="CARTAO_CREDITO">Cartão de Crédito</option>
                  <option value="CARTAO_DEBITO">Cartão de Débito</option>
                  <option value="DINHEIRO">Dinheiro</option>
                </select>
              </div>

              <button
                type="button"
                disabled={isClosing}
                onClick={handleConfirmCloseComanda}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-400 text-black font-bold text-xs font-mono uppercase tracking-wider shadow-lg shadow-emerald-500/25 hover:brightness-110 disabled:opacity-40 cursor-pointer"
              >
                {isClosing
                  ? "Fechando Comanda..."
                  : `Confirmar R$ ${Number(closingComanda.totalAmount || 0).toFixed(2)} (${closePaymentMethod})`}
              </button>
            </motion.div>
          </CenterModalPortal>
        )}
      </AnimatePresence>
    </div>
  );
}
