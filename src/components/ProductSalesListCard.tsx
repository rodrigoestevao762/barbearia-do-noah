"use client";

import { ShoppingBag, Plus, Trash2, UserCheck, Tag } from "lucide-react";
import { getProductById } from "@/lib/products";
import { isOwnerBarberId } from "@/lib/barbers";

interface ProductSalesListCardProps {
  sales: any[];
  title: string;
  subtitle?: string;
  isAdmin: boolean;
  currentBarberId: string;
  onOpenNewSale: () => void;
  onDeleteSale: (id: string) => void;
}

export default function ProductSalesListCard({
  sales,
  title,
  subtitle,
  isAdmin,
  currentBarberId,
  onOpenNewSale,
  onDeleteSale,
}: ProductSalesListCardProps) {
  const totalGross = Math.round(sales.reduce((acc, s) => acc + Number(s.totalPrice || 0), 0) * 100) / 100;
  const totalCommission = Math.round(
    sales.reduce(
      (acc, s) =>
        acc + (isOwnerBarberId(s.barberId) || s.category === "BEBIDA" ? 0 : Number(s.barberCommission || 0)),
      0
    ) * 100
  ) / 100;

  return (
    <div className="bg-[#080A0E] border border-[#DFBA73]/25 rounded-3xl p-6 md:p-7 space-y-5 shadow-2xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#DFBA73]/15 border border-[#DFBA73]/30 flex items-center justify-center text-[#DFBA73] shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg md:text-xl font-serif text-white">{title}</h3>
            <p className="text-xs text-gray-400 font-light">
              {subtitle ||
                `${sales.length} ${sales.length === 1 ? "item vendido" : "itens vendidos"} · Total R$ ${totalGross.toFixed(2)}${
                  totalCommission > 0 ? ` · Comissão equipe: R$ ${totalCommission.toFixed(2)}` : ""
                }`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenNewSale}
          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-[#DFBA73]/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Vender Produto / Bebida</span>
        </button>
      </div>

      {sales.length === 0 ? (
        <div className="py-6 text-center text-gray-500 text-xs italic bg-white/[0.01] border border-white/5 rounded-2xl">
          Nenhuma venda de produto ou bebida registrada neste período.
        </div>
      ) : (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {sales.map((sale: any) => {
            const productMeta = getProductById(sale.productId);
            const isDrink = sale.category === "BEBIDA";
            const isOwnerSale = isOwnerBarberId(sale.barberId);
            const ratePct = isDrink ? 0 : Math.round(Number(sale.commissionRate || 0) * 100);
            const commVal = isDrink || isOwnerSale ? 0 : Number(sale.barberCommission || 0);
            const isLinked = Boolean(sale.appointmentId);

            return (
              <div
                key={sale.id}
                className="bg-white/[0.02] border border-white/5 hover:border-[#DFBA73]/35 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {productMeta?.imageUrl && (
                    <img
                      src={productMeta.imageUrl}
                      alt={sale.productName}
                      className="w-11 h-11 rounded-xl object-cover shrink-0 border border-white/10 bg-black"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white text-xs sm:text-sm font-medium">
                        {sale.quantity}× {sale.productName}
                      </span>
                      <span
                        className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full border ${
                          isDrink
                            ? "bg-sky-500/15 text-sky-300 border-sky-500/25"
                            : "bg-[#DFBA73]/15 text-[#DFBA73] border-[#DFBA73]/30"
                        }`}
                      >
                        {isDrink ? "Bebida (0% com.)" : isOwnerSale ? "Gestor · 100% Casa" : `Comissão ${ratePct}%`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap text-[11px] font-mono text-gray-400 mt-1">
                      <span className="text-[#F5D799]">✂️ {sale.barberName}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 text-gray-300">
                        {isLinked ? (
                          <>
                            <UserCheck className="w-3 h-3 text-emerald-400" />
                            Atendido: {sale.clientName || "Cliente"}
                          </>
                        ) : (
                          <>
                            <Tag className="w-3 h-3 text-sky-400" />
                            {sale.clientName && sale.clientName !== "Venda Avulsa"
                              ? `Avulsa (${sale.clientName})`
                              : "Venda Avulsa"}
                          </>
                        )}
                      </span>
                      <span>·</span>
                      <span>{new Date(sale.soldAt).toLocaleDateString("pt-BR")}</span>
                      <span>·</span>
                      <span>{sale.paymentMethod || "PIX"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 border-white/5 pt-2 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <span className="text-emerald-400 font-serif font-bold text-sm sm:text-base block">
                      + R$ {Number(sale.totalPrice || 0).toFixed(2)}
                    </span>
                    <span className="text-[10px] font-mono text-[#DFBA73]">
                      {isDrink
                        ? "100% Barbearia"
                        : isOwnerSale
                        ? "100% Gestor"
                        : `Comissão: R$ ${commVal.toFixed(2)}`}
                    </span>
                  </div>

                  {(isAdmin || sale.barberId === currentBarberId) && (
                    <button
                      type="button"
                      onClick={() => onDeleteSale(sale.id)}
                      className="p-2 rounded-xl text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Excluir venda"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
