"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Scissors,
  ShoppingBag,
  Sparkles,
  TrendingDown,
  Wallet,
  Calendar,
  Trash2,
} from "lucide-react";

interface WeeklyRepasseSectionProps {
  weekly: any;
  isAdmin: boolean;
  isEmployee: boolean;
  activeBarberFilter: string;
  selectedWeekDate: string;
  onShiftWeek: (delta: number) => void;
  onSelectTodayWeek: () => void;
  onPickWeekDate: (dateStr: string) => void;
  onSelectDayDetail?: (dateStr: string) => void;
  onDeleteTip?: (id: string) => void;
}

const fmtBRL = (val: number) =>
  `R$ ${Number(val || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function WeeklyRepasseSection({
  weekly,
  isAdmin,
  isEmployee,
  activeBarberFilter,
  selectedWeekDate,
  onShiftWeek,
  onSelectTodayWeek,
  onPickWeekDate,
  onSelectDayDetail,
  onDeleteTip,
}: WeeklyRepasseSectionProps) {
  const [expandedBarberIds, setExpandedBarberIds] = useState<Record<string, boolean>>({});

  if (!weekly) {
    return (
      <div className="p-8 rounded-3xl bg-[#080A0E] border border-white/10 text-center text-gray-400 font-mono text-xs">
        Carregando dados completos dos repasses semanais...
      </div>
    );
  }

  const toggleBarberDetails = (id: string) => {
    setExpandedBarberIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Visão exclusiva de funcionário
  if (isEmployee) {
    const services: any[] = weekly.servicesDetails || [];
    const sales: any[] = weekly.productSalesDetails || [];
    const exps: any[] = weekly.expensesList || [];
    const days: any[] = weekly.days || [];

    return (
      <div className="space-y-8">
        {/* Header da Semana */}
        <div className="bg-gradient-to-br from-[#0B0E14] via-[#080A0E] to-[#050608] border border-[#DFBA73]/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#DFBA73] font-bold">
                REPASSE SEMANAL INDIVIDUAL · SEG A DOM
              </span>
              <h3 className="text-2xl md:text-3xl font-serif text-white mt-0.5">
                Semana <span className="text-[#F5D799] italic">{weekly.fullLabel}</span>
              </h3>
              <p className="text-xs text-gray-400 font-light mt-0.5">
                Confira todos os serviços, vendas, vales descontados e seu repasse líquido da semana.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onShiftWeek(-1)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
                title="Semana Anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onSelectTodayWeek}
                className="px-3.5 py-2 rounded-xl bg-[#DFBA73]/15 hover:bg-[#DFBA73]/25 border border-[#DFBA73]/35 text-[#F5D799] text-xs font-mono font-bold uppercase cursor-pointer"
              >
                Semana Atual
              </button>
              <input
                type="date"
                value={selectedWeekDate}
                onChange={(e) => onPickWeekDate(e.target.value)}
                className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:invert"
              />
              <button
                type="button"
                onClick={() => onShiftWeek(1)}
                className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
                title="Próxima Semana"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold">
                (+) MINHA PRODUÇÃO BRUTA
              </span>
              <p className="text-3xl font-serif font-bold text-white mt-2">{fmtBRL(weekly.grossRevenue)}</p>
              <p className="text-xs text-[#DFBA73] mt-2 pt-2 border-t border-white/5 font-mono">
                Comissão bruta: {fmtBRL(weekly.netProduction)} ({weekly.completedCount} atend.)
              </p>
            </div>

            <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-rose-300 font-bold">
                (-) VALES / DESCONTOS NA SEMANA
              </span>
              <p className="text-3xl font-serif font-bold text-rose-400 mt-2">{fmtBRL(weekly.expenses)}</p>
              <p className="text-xs text-rose-300/80 mt-2 pt-2 border-t border-rose-500/20 font-light">
                {exps.length} {exps.length === 1 ? "lançamento" : "lançamentos"} descontados nesta semana
              </p>
            </div>

            <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-2xl p-5">
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold">
                (=) REPASSE LÍQUIDO A RECEBER
              </span>
              <p className="text-3xl font-serif font-bold text-emerald-400 mt-2">{fmtBRL(weekly.netProfit)}</p>
              <p className="text-xs text-emerald-300/80 mt-2 pt-2 border-t border-emerald-500/20 font-light">
                Valor exato para pagamento semanal
              </p>
            </div>
          </div>

          {/* Dias da semana */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 pt-2">
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDayDetail?.(d.date)}
                className="p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-[#DFBA73]/40 text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                  <span className="font-bold text-[#F5D799] uppercase">{d.weekday}</span>
                  <span>{d.dayStr}</span>
                </div>
                <p className="text-sm font-serif font-bold text-white mt-1.5">{fmtBRL(d.netProduction)}</p>
                <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                  {d.completedCount} atend. {d.expenses > 0 ? `· -${fmtBRL(d.expenses)}` : ""}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Serviços e Vales detalhados */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 space-y-4">
            <h4 className="text-lg font-serif text-white flex items-center gap-2">
              <Scissors className="w-4 h-4 text-[#DFBA73]" /> Serviços Realizados na Semana ({services.length})
            </h4>
            {services.length === 0 ? (
              <p className="text-xs text-gray-500 font-mono py-6 text-center">Nenhum serviço concluído nesta semana.</p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {services.map((s) => (
                  <div key={s.id} className="p-3 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-white font-semibold truncate">{s.serviceName}</p>
                      <p className="text-[11px] text-gray-400 font-mono">
                        {s.weekday} {s.dayStr || s.dateLabel} às {s.time} · {s.clientName}
                      </p>
                    </div>
                    <div className="text-right shrink-0 font-mono">
                      <span className="text-[#F5D799] font-bold block">+{fmtBRL(s.commission)} ({s.ratePct}%)</span>
                      <span className="text-[10px] text-gray-400">Bruto {fmtBRL(s.price)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 space-y-4">
            <h4 className="text-lg font-serif text-white flex items-center gap-2">
              <TrendingDown className="w-4 h-4 text-rose-400" /> Vales &amp; Produtos na Semana
            </h4>
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {exps.map((e: any) => (
                <div key={e.id} className="p-3 rounded-2xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-white font-medium">{e.description}</p>
                    <p className="text-[10px] text-gray-400 font-mono">
                      {new Date(e.date).toLocaleDateString("pt-BR")} · {e.category}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-rose-400">- {fmtBRL(e.amount)}</span>
                </div>
              ))}
              {sales.map((p: any) => (
                <div key={p.id} className="p-3 rounded-2xl bg-[#DFBA73]/5 border border-[#DFBA73]/20 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-white font-medium">{p.productName} ({p.quantity}x)</p>
                    <p className="text-[10px] text-gray-400 font-mono">{p.dateLabel}</p>
                  </div>
                  <span className="font-mono font-bold text-[#F5D799]">+ {fmtBRL(p.barberCommission)}</span>
                </div>
              ))}
              {exps.length === 0 && sales.length === 0 && (
                <p className="text-xs text-gray-500 font-mono py-6 text-center">Sem vales ou vendas de produtos nesta semana.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Visão do GESTOR (Pedro Figueira)
  const barbersList: any[] = weekly.barbersWeekly || [];
  const filteredBarbers =
    activeBarberFilter !== "all"
      ? barbersList.filter((b) => b.id === activeBarberFilter)
      : barbersList;

  const tipsList: any[] = weekly.tipsList || [];
  const studioExpensesList: any[] = weekly.studioExpensesList || [];
  const days: any[] = weekly.days || [];

  return (
    <div className="space-y-8">
      {/* CARD PRINCIPAL DA SEMANA */}
      <div className="bg-gradient-to-br from-[#0B0E14] via-[#080A0E] to-[#050608] border border-[#DFBA73]/30 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-52 h-52 bg-[#DFBA73]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5 relative z-10">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#DFBA73] font-bold">
              REPASSES SEMANAIS COMPLETOS · UNIDADE MATRIZ
            </span>
            <h3 className="text-2xl md:text-3xl font-serif text-white mt-0.5">
              Fechamento Semanal · <span className="text-[#F5D799] italic">{weekly.fullLabel}</span>
            </h3>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              Produção bruta, gorjetas, comissões, vales descontados, despesas, serviços realizados e valor líquido de pagamento semanal por barbeiro.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onShiftWeek(-1)}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
              title="Semana Anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onSelectTodayWeek}
              className="px-3.5 py-2 rounded-xl bg-[#DFBA73]/15 hover:bg-[#DFBA73]/25 border border-[#DFBA73]/35 text-[#F5D799] text-xs font-mono font-bold uppercase cursor-pointer"
            >
              Semana Atual
            </button>
            <input
              type="date"
              value={selectedWeekDate}
              onChange={(e) => onPickWeekDate(e.target.value)}
              className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:invert"
            />
            <button
              type="button"
              onClick={() => onShiftWeek(1)}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white cursor-pointer"
              title="Próxima Semana"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 Indicadores Macro da Semana */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold">
              (+) FATURAMENTO SEMANAL
            </span>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-white mt-2">
              {fmtBRL(weekly.studioGross)}
            </p>
            <p className="text-[11px] text-gray-400 mt-2 pt-2 border-t border-white/5 font-mono">
              Serv. {fmtBRL(weekly.studioServicesGross)} · Prod. {fmtBRL(weekly.studioProductsGross)}
              {weekly.studioTipsTotal > 0 ? ` · Gorj. ${fmtBRL(weekly.studioTipsTotal)}` : ""}
            </p>
          </div>

          <div className="bg-[#DFBA73]/10 border border-[#DFBA73]/30 rounded-2xl p-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#F5D799] font-bold">
              ✂️ A PAGAR À EQUIPE (LÍQ.)
            </span>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-[#F5D799] mt-2">
              {fmtBRL(weekly.employeeNetPayoutTotal)}
            </p>
            <p className="text-[11px] text-[#DFBA73]/80 mt-2 pt-2 border-t border-[#DFBA73]/20 font-mono">
              Comis. {fmtBRL(weekly.employeeCommissionsTotal)} · Vales -{fmtBRL(weekly.employeeValesTotal)}
            </p>
          </div>

          <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-rose-300 font-bold">
              (-) DESPESAS DA BARBEARIA
            </span>
            <p className="text-2xl sm:text-3xl font-serif font-bold text-rose-400 mt-2">
              {fmtBRL(weekly.studioExpenses)}
            </p>
            <p className="text-[11px] text-rose-300/80 mt-2 pt-2 border-t border-rose-500/20 font-mono">
              {studioExpensesList.length} lançamento(s) da casa na semana
            </p>
          </div>

          <div className="bg-emerald-500/10 border border-emerald-500/35 rounded-2xl p-5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold">
              (=) LUCRO LÍQUIDO BARBEARIA
            </span>
            <p className={`text-2xl sm:text-3xl font-serif font-bold mt-2 ${weekly.studioNetProfit >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
              {fmtBRL(weekly.studioNetProfit)}
            </p>
            <p className="text-[11px] text-emerald-300/80 mt-2 pt-2 border-t border-emerald-500/20 font-mono">
              Retenção Matriz: {fmtBRL(weekly.ownerNetProduction)}
            </p>
          </div>
        </div>

        {/* Saldo utilizado na semana + Gorjetas resumo */}
        {(weekly.studioTipsTotal > 0 || weekly.studioWalletUsedTotal > 0) && (
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono relative z-10">
            {weekly.studioTipsTotal > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Gorjetas contabilizadas para a Barbearia: <strong>+ {fmtBRL(weekly.studioTipsTotal)}</strong>
              </span>
            )}
            {weekly.studioWalletUsedTotal > 0 && (
              <span className="px-3 py-1.5 rounded-xl bg-[#DFBA73]/10 border border-[#DFBA73]/30 text-[#F5D799] inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" /> Descontado de Saldos VIP na semana: <strong>{fmtBRL(weekly.studioWalletUsedTotal)}</strong>
              </span>
            )}
          </div>
        )}

        {/* Grade Seg a Dom da Semana */}
        <div className="space-y-2 relative z-10">
          <p className="text-[11px] font-mono uppercase tracking-widest text-gray-400 font-bold flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#DFBA73]" /> Movimento Dia a Dia da Semana (Seg – Dom)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {days.map((d) => (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDayDetail?.(d.date)}
                className="p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/10 hover:border-[#DFBA73]/50 text-left transition-all cursor-pointer"
                title="Toque para abrir este dia no modo Diário"
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-gray-400">
                  <span className="font-bold text-[#F5D799] uppercase">{d.weekday}</span>
                  <span>{d.dayStr}</span>
                </div>
                <p className="text-sm font-serif font-bold text-white mt-1.5">{fmtBRL(d.gross)}</p>
                <p className="text-[10px] font-mono text-emerald-400 mt-0.5">Líq: {fmtBRL(d.net)}</p>
                <p className="text-[10px] font-mono text-gray-500 mt-0.5">{d.completedCount} atend.</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* FOLHA DE REPASSE SEMANAL INDIVIDUAL POR BARBEIRO */}
      <div className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-xl font-serif text-white">
            Folha de Pagamento Semanal por Profissional
          </h3>
          <span className="text-xs font-mono text-gray-400">
            Expanda cada profissional para ver todos os serviços, produtos e vales da semana
          </span>
        </div>

        <div className="space-y-4">
          {filteredBarbers.map((barber: any) => {
            const isExpanded = Boolean(expandedBarberIds[barber.id]);
            const services: any[] = barber.servicesDetails || [];
            const sales: any[] = barber.productSalesDetails || [];
            const exps: any[] = barber.expensesList || [];

            return (
              <div
                key={barber.id}
                className="bg-[#080A0E] border border-white/10 hover:border-[#DFBA73]/35 rounded-3xl overflow-hidden shadow-xl transition-all"
              >
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-[#DFBA73]/40 shrink-0">
                      <Image
                        src={barber.avatar}
                        alt={barber.name}
                        fill
                        className="object-cover object-top"
                        sizes="56px"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-lg font-serif font-bold text-white">
                          {barber.name} {barber.isOwner ? "(Gestor)" : ""}
                        </h4>
                        <span
                          className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full ${
                            barber.isOwner
                              ? "bg-[#DFBA73]/20 text-[#F5D799] border border-[#DFBA73]/40"
                              : "bg-amber-500/15 text-amber-300 border border-amber-500/35"
                          }`}
                        >
                          {barber.isOwner ? "GESTOR · 100%" : "REPASSE SEMANAL"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 font-mono mt-1">
                        {barber.completedCount} serviço(s) · {barber.productSalesCount || 0} produto(s) · {exps.length} {barber.isOwner ? "despesa(s)" : "vale(s)"}
                      </p>
                    </div>
                  </div>

                  {/* Métricas Financeiras da Semana do Barbeiro */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 text-left lg:text-right border-t lg:border-t-0 border-white/10 pt-4 lg:pt-0">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-gray-400 block">Bruto Semana</span>
                      <strong className="text-sm sm:text-base font-mono text-white">{fmtBRL(barber.gross)}</strong>
                    </div>

                    {!barber.isOwner ? (
                      <>
                        <div>
                          <span className="text-[10px] font-mono uppercase text-[#DFBA73] block">Comissões</span>
                          <strong className="text-sm sm:text-base font-mono text-[#F5D799]">
                            {fmtBRL(barber.commission)}
                          </strong>
                          <span className="text-[10px] text-emerald-400 block font-mono">
                            Casa: +{fmtBRL(barber.houseShare)}
                          </span>
                        </div>

                        <div>
                          <span className="text-[10px] font-mono uppercase text-rose-300 block">Vales / Desc.</span>
                          <strong className="text-sm sm:text-base font-mono text-rose-400">
                            - {fmtBRL(barber.vales)}
                          </strong>
                        </div>

                        <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-3.5 py-2">
                          <span className="text-[10px] font-mono uppercase text-emerald-300 block font-bold">
                            Pagar na Semana
                          </span>
                          <strong className={`text-base sm:text-lg font-serif font-bold ${barber.netPayout >= 0 ? "text-emerald-300" : "text-rose-400"}`}>
                            {fmtBRL(barber.netPayout)}
                          </strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-[10px] font-mono uppercase text-emerald-300 block">Produção Própria</span>
                          <strong className="text-sm sm:text-base font-mono text-emerald-300">
                            {fmtBRL(barber.gross)}
                          </strong>
                        </div>
                        <div>
                          <span className="text-[10px] font-mono uppercase text-rose-300 block">Desp. Barbearia</span>
                          <strong className="text-sm sm:text-base font-mono text-rose-400">
                            - {fmtBRL(barber.vales)}
                          </strong>
                        </div>
                        <div className="bg-[#DFBA73]/10 border border-[#DFBA73]/30 rounded-2xl px-3.5 py-2">
                          <span className="text-[10px] font-mono uppercase text-[#F5D799] block font-bold">
                            Líquido Próprio
                          </span>
                          <strong className="text-base sm:text-lg font-serif font-bold text-[#F5D799]">
                            {fmtBRL(barber.netPayout)}
                          </strong>
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleBarberDetails(barber.id)}
                    className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold text-gray-200 flex items-center justify-center gap-2 cursor-pointer shrink-0"
                  >
                    <span>{isExpanded ? "Ocultar Extrato" : "Ver Extrato Completo"}</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>

                {/* DETALHAMENTO COMPLETO DE SERVIÇOS, PRODUTOS E VALES/DESPESAS */}
                {isExpanded && (
                  <div className="border-t border-white/10 bg-[#050608]/80 p-5 sm:p-6 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Serviços da Semana */}
                      <div className="space-y-3">
                        <h5 className="text-xs font-mono uppercase tracking-wider text-[#DFBA73] font-bold flex items-center gap-2">
                          <Scissors className="w-3.5 h-3.5" /> Serviços Realizados na Semana ({services.length})
                        </h5>
                        {services.length === 0 ? (
                          <p className="text-xs text-gray-500 font-mono py-4 border border-dashed border-white/10 rounded-2xl text-center">
                            Nenhum serviço concluído nesta semana.
                          </p>
                        ) : (
                          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {services.map((s) => (
                              <div
                                key={s.id}
                                className="p-3 rounded-xl bg-white/[0.02] border border-white/5 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="text-white font-semibold truncate">{s.serviceName}</p>
                                  <p className="text-[11px] text-gray-400 font-mono">
                                    {s.weekday} {s.dateLabel} · {s.time} · <strong className="text-gray-300">{s.clientName}</strong>
                                  </p>
                                  <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono">
                                    <span className="text-gray-500">{s.paymentMethod}</span>
                                    {s.walletUsed > 0 && (
                                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
                                        Saldo -{fmtBRL(s.walletUsed)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right font-mono shrink-0">
                                  <span className="text-white font-bold block">{fmtBRL(s.price)}</span>
                                  {!barber.isOwner && (
                                    <span className="text-[10px] text-[#F5D799] block">
                                      Barb. ({s.ratePct}%): {fmtBRL(s.commission)} · Casa: {fmtBRL(s.houseShare)}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Vales, Despesas e Produtos da Semana */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <h5 className="text-xs font-mono uppercase tracking-wider text-rose-300 font-bold flex items-center gap-2">
                            <TrendingDown className="w-3.5 h-3.5" />{" "}
                            {barber.isOwner ? "Despesas da Barbearia" : "Vales & Adiantamentos Descontados"} ({exps.length})
                          </h5>
                          {exps.length === 0 ? (
                            <p className="text-xs text-gray-500 font-mono py-3 border border-dashed border-white/10 rounded-2xl text-center">
                              Nenhum vale ou despesa lançada nesta semana.
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {exps.map((e: any) => (
                                <div key={e.id} className="p-2.5 rounded-xl bg-rose-500/5 border border-rose-500/20 flex items-center justify-between text-xs">
                                  <div>
                                    <p className="text-white">{e.description}</p>
                                    <span className="text-[10px] font-mono text-gray-400">
                                      {new Date(e.date).toLocaleDateString("pt-BR")} · {e.category}
                                    </span>
                                  </div>
                                  <span className="font-mono font-bold text-rose-400">- {fmtBRL(e.amount)}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="space-y-2">
                          <h5 className="text-xs font-mono uppercase tracking-wider text-[#F5D799] font-bold flex items-center gap-2">
                            <ShoppingBag className="w-3.5 h-3.5" /> Produtos &amp; Bebidas na Semana ({sales.length})
                          </h5>
                          {sales.length === 0 ? (
                            <p className="text-xs text-gray-500 font-mono py-3 border border-dashed border-white/10 rounded-2xl text-center">
                              Nenhuma venda de produto nesta semana.
                            </p>
                          ) : (
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                              {sales.map((p: any) => (
                                <div key={p.id} className="p-2.5 rounded-xl bg-[#DFBA73]/5 border border-[#DFBA73]/20 flex items-center justify-between text-xs">
                                  <div>
                                    <p className="text-white">
                                      {p.productName} ({p.quantity}x)
                                      {p.clientName ? ` · ${p.clientName}` : ""}
                                    </p>
                                    <span className="text-[10px] font-mono text-gray-400">
                                      {p.dateLabel} · {p.paymentMethod}
                                    </span>
                                  </div>
                                  <div className="text-right font-mono">
                                    <span className="text-white font-bold block">{fmtBRL(p.totalPrice)}</span>
                                    {!barber.isOwner && (
                                      <span className="text-[10px] text-[#F5D799]">
                                        Comis. {fmtBRL(p.barberCommission)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* GORJETAS DA BARBEARIA NA SEMANA (EXCLUSIVO GESTOR) */}
      {isAdmin && (
        <div className="bg-[#080A0E] border border-emerald-500/25 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h4 className="text-lg font-serif text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" /> Gorjetas da Barbearia na Semana
              </h4>
              <p className="text-xs text-gray-400 font-light">
                Valores contabilizados integralmente nos ganhos da barbearia no período.
              </p>
            </div>
            <span className="text-sm font-mono font-bold text-emerald-300 px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              Total: + {fmtBRL(weekly.studioTipsTotal)}
            </span>
          </div>

          {tipsList.length === 0 ? (
            <p className="text-xs text-gray-500 font-mono text-center py-4">
              Nenhuma gorjeta registrada nesta semana.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {tipsList.map((tip: any) => (
                <div
                  key={tip.id}
                  className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="text-white font-semibold">
                      {tip.description} {tip.clientName ? `· ${tip.clientName}` : ""}
                    </p>
                    <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                      {new Date(tip.receivedAt).toLocaleDateString("pt-BR")} · {tip.paymentMethod}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono font-bold text-emerald-300">+ {fmtBRL(tip.amount)}</span>
                    {onDeleteTip && (
                      <button
                        type="button"
                        onClick={() => onDeleteTip(tip.id)}
                        className="text-gray-500 hover:text-rose-400 p-1 cursor-pointer"
                        title="Remover gorjeta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
