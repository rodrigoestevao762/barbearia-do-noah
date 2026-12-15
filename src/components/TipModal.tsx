"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Sparkles, DollarSign } from "lucide-react";
import { CenterModalPortal } from "@/components/CenterModalPortal";

interface TipModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDate: string;
  onSuccess: (message: string) => void;
}

export default function TipModal({
  isOpen,
  onClose,
  selectedDate,
  onSuccess,
}: TipModalProps) {
  const [amount, setAmount] = useState("20");
  const [paymentMethod, setPaymentMethod] = useState("PIX");
  const [description, setDescription] = useState("Gorjeta recebida na barbearia");
  const [clientName, setClientName] = useState("");
  const [tipDate, setTipDate] = useState(selectedDate);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setTipDate(selectedDate);
    setAmount("20");
    setPaymentMethod("PIX");
    setDescription("Gorjeta recebida na barbearia");
    setClientName("");
  }, [isOpen, selectedDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const parsed = parseFloat(amount.replace(",", "."));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setErrorMsg("Informe um valor de gorjeta válido.");
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parsed,
          paymentMethod,
          description,
          clientName: clientName.trim() || undefined,
          date: tipDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Não foi possível registrar a gorjeta.");
        return;
      }
      onClose();
      onSuccess(data.message || "Gorjeta registrada nos ganhos da barbearia!");
    } catch {
      setErrorMsg("Erro de conexão ao registrar gorjeta.");
    } finally {
      setIsSaving(false);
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
            className="my-auto bg-[#080A0E] border border-emerald-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
          >
            <button
              type="button"
              onClick={onClose}
              className="absolute top-5 right-5 text-gray-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Fechar"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-serif text-white">Registrar Gorjeta</h3>
                <p className="text-[11px] text-emerald-300/80 font-mono">
                  Contabilizada 100% nos ganhos da barbearia
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-mono uppercase text-gray-300 mb-1.5">
                  Valor da Gorjeta (R$) *
                </label>
                <div className="grid grid-cols-4 gap-2 mb-2.5">
                  {["10", "20", "30", "50"].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setAmount(v)}
                      className={`py-2 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                        amount === v
                          ? "bg-emerald-500 text-black border-emerald-400"
                          : "bg-white/[0.03] text-gray-300 border-white/10 hover:border-emerald-500/40"
                      }`}
                    >
                      R$ {v}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <DollarSign className="w-4 h-4 text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    step="0.01"
                    min="0.5"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-[#050608] border border-white/15 focus:border-emerald-400 rounded-xl pl-9 pr-4 py-3 text-white text-base font-mono font-bold outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-gray-300 mb-1.5">
                  Forma de Pagamento
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: "PIX", label: "PIX" },
                    { id: "Dinheiro", label: "Dinheiro" },
                    { id: "Cartão de Crédito", label: "Crédito" },
                    { id: "Cartão de Débito", label: "Débito" },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPaymentMethod(m.id)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-mono font-bold transition-all cursor-pointer ${
                        paymentMethod === m.id
                          ? "border-[#DFBA73] bg-[#DFBA73]/20 text-[#F5D799]"
                          : "border-white/10 bg-white/[0.02] text-gray-400 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Data
                  </label>
                  <input
                    type="date"
                    required
                    value={tipDate}
                    onChange={(e) => setTipDate(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs font-mono outline-none focus:border-emerald-400 [&::-webkit-calendar-picker-indicator]:invert"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                    Cliente (Opcional)
                  </label>
                  <input
                    type="text"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: João"
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2.5 text-white text-xs outline-none focus:border-emerald-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                  Observação
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#050608] border border-white/10 rounded-xl px-3.5 py-2.5 text-white text-xs outline-none focus:border-emerald-400"
                />
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-200 text-xs font-mono">
                  {errorMsg}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-3 rounded-xl border border-white/10 text-gray-300 hover:text-white text-xs font-mono uppercase cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase tracking-wider font-mono transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSaving ? "Salvando..." : "Contabilizar Gorjeta"}
                </button>
              </div>
            </form>
          </motion.div>
        </CenterModalPortal>
      )}
    </AnimatePresence>
  );
}
