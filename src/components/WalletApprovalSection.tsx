"use client";

import { useState } from "react";
import { Wallet, CheckCircle2, XCircle, AlertTriangle, MessageCircle, Clock } from "lucide-react";

interface WalletRequestItem {
  id: string;
  userId: string;
  clientName: string;
  clientEmail?: string | null;
  clientPhone?: string | null;
  amount: number;
  paymentMethod: string;
  cardInterestNotice?: boolean;
  createdAt: string;
}

interface WalletApprovalSectionProps {
  pendingRequests: WalletRequestItem[];
  totalConfirmedBalances?: number;
  alwaysShow?: boolean;
  onProcessed: (message: string) => void;
}

export default function WalletApprovalSection({
  pendingRequests = [],
  totalConfirmedBalances = 0,
  alwaysShow = false,
  onProcessed,
}: WalletApprovalSectionProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);

  if (!alwaysShow && pendingRequests.length === 0) {
    return null;
  }

  const handleAction = async (id: string, action: "CONFIRM_TOPUP" | "REJECT_TOPUP", label: string) => {
    if (processingId) return;
    if (action === "REJECT_TOPUP" && !confirm(`Deseja realmente recusar a solicitação de saldo de ${label}?`)) {
      return;
    }

    setProcessingId(id);
    try {
      const res = await fetch("/api/wallet", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = await res.json();
      if (res.ok) {
        onProcessed(data.message || "Saldo atualizado!");
      } else {
        onProcessed(data.error || "Erro ao processar solicitação.");
      }
    } catch {
      onProcessed("Erro de conexão ao processar saldo.");
    } finally {
      setProcessingId(null);
    }
  };

  const pendingSum = pendingRequests.reduce((acc, r) => acc + Number(r.amount || 0), 0);

  return (
    <div className="bg-gradient-to-br from-emerald-500/10 via-[#080A0E] to-[#050608] border border-emerald-500/35 rounded-3xl p-6 md:p-7 shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg sm:text-xl font-serif text-white">
                Saldos &amp; Créditos de Clientes VIP
              </h3>
              {pendingRequests.length > 0 && (
                <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 animate-pulse">
                  {pendingRequests.length} {pendingRequests.length === 1 ? "pendente" : "pendentes"}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Confirme apenas após conferir o pagamento recebido. Créditos ativos em carteira: <strong className="text-emerald-300 font-mono">R$ {totalConfirmedBalances.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</strong>.
            </p>
          </div>
        </div>

        {pendingRequests.length > 0 && (
          <div className="px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/30 font-mono text-xs shrink-0">
            <span className="text-gray-300">A liberar: </span>
            <strong className="text-amber-300">
              R$ {pendingSum.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </strong>
          </div>
        )}
      </div>

      {pendingRequests.length === 0 ? (
        <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 text-center text-xs font-mono text-gray-400">
          Nenhuma solicitação de adição de saldo aguardando confirmação no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pendingRequests.map((req) => {
            const cleanPhone = (req.clientPhone || "").replace(/\D/g, "");
            const waNumber = cleanPhone.startsWith("55") ? cleanPhone : cleanPhone ? `55${cleanPhone}` : "";
            const waUrl = waNumber
              ? `https://wa.me/${waNumber}?text=${encodeURIComponent(
                  `Olá, ${req.clientName}! Aqui é da Pedro Figueira Barbearia. Recebemos sua solicitação de saldo de R$ ${Number(req.amount).toFixed(2).replace(".", ",")} (${req.paymentMethod}).`
                )}`
              : null;

            const isBusy = processingId === req.id;

            return (
              <div
                key={req.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#050608]/90 border border-amber-500/35 space-y-3 shadow-lg"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="text-base font-serif font-bold text-white">{req.clientName}</h4>
                    <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                      {req.clientPhone || req.clientEmail || "Cliente cadastrado"}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-serif font-bold text-emerald-300 block">
                      + R$ {Number(req.amount || 0).toFixed(2).replace(".", ",")}
                    </span>
                    <span className="text-[10px] font-mono text-[#F5D799] uppercase font-bold">
                      {req.paymentMethod}
                    </span>
                  </div>
                </div>

                {(req.cardInterestNotice || /cart[aã]o/i.test(req.paymentMethod)) && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-[11px] flex items-center gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Modalidade Cartão: conferir possíveis juros/taxa com o cliente.</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] font-mono text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Solicitado em {new Date(req.createdAt).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  </span>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#25D366] hover:underline flex items-center gap-1 font-bold"
                    >
                      <MessageCircle className="w-3 h-3" /> WhatsApp
                    </a>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(req.id, "CONFIRM_TOPUP", req.clientName)}
                    className="py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-[11px] uppercase tracking-wider font-mono flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isBusy ? "Liberando..." : "Confirmar Saldo"}
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAction(req.id, "REJECT_TOPUP", req.clientName)}
                    className="py-2.5 px-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/35 font-bold text-[11px] uppercase tracking-wider font-mono flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Recusar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
