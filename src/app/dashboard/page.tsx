"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  UserPlus,
  Clock,
  ChevronRight,
  X,
  Shield,
  DollarSign,
  Sparkles,
  Power,
  CheckCircle2,
  MessageCircle,
  Scissors,
  Building,
  Plus,
  Receipt,
  Trash2,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  BARBERS,
  OWNER_BARBER_ID,
  getBarberById,
  isOwnerBarberId,
  computeAppointmentSplit,
} from "@/lib/barbers";
import { getDisplayTime, formatMonthLong, formatMonthSlash, getBrazilNow } from "@/lib/timezone";
import { LunchBreakControl } from "@/components/LunchBreakControl";
import { ExtraServiceModal } from "@/components/ExtraServiceModal";
import WalkInModal from "@/components/WalkInModal";
import ExpenseModal from "@/components/ExpenseModal";
import ProductSaleModal, { PreselectedAppointmentRef } from "@/components/ProductSaleModal";
import ProductSalesListCard from "@/components/ProductSalesListCard";
import TipModal from "@/components/TipModal";
import WalletApprovalSection from "@/components/WalletApprovalSection";
import WeeklyRepasseSection from "@/components/WeeklyRepasseSection";
import OpenComandasSection from "@/components/OpenComandasSection";
import { resolveServiceIdsFromAppointment } from "@/lib/services";
import { getShiftedWeekDateStr } from "@/lib/weekly-summary";
import { CenterModalPortal } from "@/components/CenterModalPortal";

export default function DashboardPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || "ADMIN";
  const userEmail = session?.user?.email?.toLowerCase();
  const userBarberId = (session?.user as any)?.barberId as string | undefined;
  const isReception = userRole === "RECEPTION";
  const resolvedBarberId =
    userBarberId ||
    BARBERS.find((b) => b.email.toLowerCase() === userEmail)?.id ||
    OWNER_BARBER_ID;
  const isEmployee =
    !isReception &&
    (userRole === "BARBER" || (userRole === "ADMIN" && !isOwnerBarberId(resolvedBarberId)));
  const isAdmin = !isReception && !isEmployee && userRole === "ADMIN";
  const currentUserBarber = getBarberById(resolvedBarberId);

  const [activeBarberFilter, setActiveBarberFilter] = useState<string>(() =>
    isEmployee ? resolvedBarberId : "all"
  );

  const [dashboardData, setDashboardData] = useState<any>({
    revenue: 0,
    totalGrossShop: 0,
    houseNetProfit: 0,
    totalCommissionsToPay: 0,
    todayCount: 0,
    completedCount: 0,
    ticketMedio: 0,
    appointments: [] as any[],
    upcomingAppointments: [] as any[],
    barberBreakdown: [] as any[],
  });
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [isProductSaleOpen, setIsProductSaleOpen] = useState(false);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [comandasRefreshSignal, setComandasRefreshSignal] = useState(0);
  const [homePeriodView, setHomePeriodView] = useState<"monthly" | "weekly">("monthly");
  const [selectedWeekDate, setSelectedWeekDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [productSaleApt, setProductSaleApt] = useState<PreselectedAppointmentRef | null>(null);
  const [dailyFilter, setDailyFilter] = useState<"all" | "active">("all");
  const [extraServiceApt, setExtraServiceApt] = useState<any | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [controlledBarberId, setControlledBarberId] = useState<string>(() =>
    isEmployee ? resolvedBarberId : OWNER_BARBER_ID
  );

  useEffect(() => {
    if (isEmployee) {
      setActiveBarberFilter(resolvedBarberId);
      setControlledBarberId(resolvedBarberId);
    }
  }, [isEmployee, resolvedBarberId]);

  useEffect(() => {
    if (toastMessage) {
      const t = setTimeout(() => setToastMessage(null), 5000);
      return () => clearTimeout(t);
    }
  }, [toastMessage]);

  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });

  const [isOwnerAvailable, setIsOwnerAvailable] = useState(true);
  const [earlyClosing, setEarlyClosing] = useState<string | null>(null);
  const [lunchBreak, setLunchBreak] = useState<string | null>(null);
  const [defaultLunchBreak, setDefaultLunchBreak] = useState<string | null>(null);
  const [isLunchBreakFixed, setIsLunchBreakFixed] = useState(false);
  const [hasLunchDateOverride, setHasLunchDateOverride] = useState(false);
  const [isSavingLunch, setIsSavingLunch] = useState(false);
  const [lunchBreakScope, setLunchBreakScope] = useState<"default" | "date">("default");
  const [isTogglingOwner, setIsTogglingOwner] = useState(false);

  const [cancellingApt, setCancellingApt] = useState<any | null>(null);
  const [customCancelMsg, setCustomCancelMsg] = useState("");
  const [isProcessingCancel, setIsProcessingCancel] = useState(false);

  useEffect(() => {
    fetch(`/api/barbers?date=${selectedDate}&t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.barbers || [];
        const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
        const target = list.find((b: any) => b.id === targetBarberId);
        if (target) {
          setIsOwnerAvailable(target.isAvailable !== false);
          setEarlyClosing(target.earlyClosingTime || null);
          setLunchBreak(target.lunchBreakTime || null);
          setDefaultLunchBreak(target.defaultLunchBreakTime || null);
          setIsLunchBreakFixed(Boolean(target.isLunchBreakFixed));
          setHasLunchDateOverride(Boolean(target.hasLunchDateOverride));
        }
      })
      .catch(() => {});
  }, [selectedDate, isEmployee, resolvedBarberId, controlledBarberId]);

  const toggleOwnerAvailability = async () => {
    setIsTogglingOwner(true);
    const newStatus = !isOwnerAvailable;
    const formattedDate = selectedDate.split("-").reverse().join("/");
    const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
    const targetBarber = getBarberById(targetBarberId);
    try {
      const res = await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: targetBarberId,
          isAvailable: newStatus,
          date: selectedDate,
        }),
      });
      if (res.ok) {
        setIsOwnerAvailable(newStatus);
        if (!isOwnerBarberId(targetBarberId)) {
          setToastMessage(
            newStatus
              ? `${targetBarber.name} agora está DISPONÍVEL para atendimentos em ${formattedDate}.`
              : `${targetBarber.name} definido como EM FOLGA em ${formattedDate}.`
          );
        } else {
          setToastMessage(
            newStatus
              ? `Unidade Matriz ABERTA para agendamentos no dia ${formattedDate}.`
              : `Unidade Matriz FECHADA apenas para o dia ${formattedDate}. Os demais dias permanecem normais.`
          );
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsTogglingOwner(false);
    }
  };

  const handleSetLunchBreak = async (
    time: string | null,
    scope: "default" | "date" = lunchBreakScope
  ) => {
    setIsSavingLunch(true);
    const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
    try {
      const res = await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: targetBarberId,
          date: selectedDate,
          lunchBreakTime: time,
          lunchBreakScope: scope,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setLunchBreak(data.lunchBreakTime || time);
        setDefaultLunchBreak(data.defaultLunchBreakTime || null);
        setIsLunchBreakFixed(Boolean(data.isLunchBreakFixed));
        setHasLunchDateOverride(Boolean(data.hasLunchDateOverride));
        setLunchBreakScope(scope);
        const barberName = getBarberById(targetBarberId).name;
        setToastMessage(
          time
            ? `Pausa para almoço (${time}) configurada para ${barberName}.`
            : `Pausa para almoço removida para ${barberName}.`
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsSavingLunch(false);
    }
  };

  const handleSetEarlyClosing = async (time: string | null) => {
    const formattedDate = selectedDate.split("-").reverse().join("/");
    try {
      const res = await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: OWNER_BARBER_ID,
          date: selectedDate,
          earlyClosingTime: time,
        }),
      });
      if (res.ok) {
        setEarlyClosing(time);
        setToastMessage(
          time
            ? `Expediente de ${formattedDate} encerrará mais cedo às ${time}. Horários posteriores bloqueados.`
            : `Horário normal restabelecido para o dia ${formattedDate}.`
        );
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDashboard = async () => {
    try {
      const barberQuery = activeBarberFilter !== "all" ? `&barberId=${activeBarberFilter}` : "";
      const res = await fetch(`/api/dashboard?date=${selectedDate}&weekDate=${selectedWeekDate}${barberQuery}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setDashboardData(json);
      }
    } catch (e) {
      console.error("Erro ao carregar dashboard:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [selectedDate, selectedWeekDate, activeBarberFilter]);

  const handleDeleteTip = async (tipId: string) => {
    if (!confirm("Remover esta gorjeta dos ganhos da barbearia?")) return;
    try {
      const res = await fetch(`/api/tips?id=${encodeURIComponent(tipId)}`, { method: "DELETE" });
      if (res.ok) {
        setToastMessage("Gorjeta removida.");
        fetchDashboard();
      }
    } catch {
      setToastMessage("Erro ao remover gorjeta.");
    }
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      fetchDashboard();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenComandaFromAppointment = async (apt: any) => {
    const svcIds = resolveServiceIdsFromAppointment(apt?.service);
    if (svcIds.length === 0) {
      setToastMessage("Serviço do agendamento não identificado para abrir comanda.");
      return;
    }
    try {
      const res = await fetch("/api/comandas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: apt.barberId || resolvedBarberId,
          clientName: apt.clientName || apt.user?.name || "Cliente",
          clientPhone: apt.user?.phone || "",
          appointmentId: apt.id,
          date: apt.date,
          items: svcIds.map((refId) => ({
            kind: "SERVICE",
            refId,
            quantity: 1,
            barberId: apt.barberId || resolvedBarberId,
          })),
          closeImmediately: false,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setToastMessage(data.message || "Comanda aberta! Agora você pode incluir bebidas e produtos.");
        setComandasRefreshSignal((n) => n + 1);
      } else {
        setToastMessage(data.error || "Não foi possível abrir comanda para este atendimento.");
      }
    } catch {
      setToastMessage("Erro de conexão ao abrir comanda.");
    }
  };

  const handleDeleteProductSale = async (id: string) => {
    if (!confirm("Remover esta venda de produto/bebida?")) return;
    try {
      const res = await fetch(`/api/product-sales?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setToastMessage("Venda removida com sucesso.");
        fetchDashboard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm("Deseja remover este lançamento?")) return;
    try {
      const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        setToastMessage("Lançamento removido com sucesso.");
        fetchDashboard();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getCancelMessage = (apt: any, preset: "imprevisto" | "ajuste" | "cliente") => {
    const barberName = getBarberById(apt.barberId).name.split(" ")[0];
    const aptTime = getDisplayTime(apt.date);
    const aptDate = apt.date ? apt.date.substring(0, 10).split("-").reverse().join("/") : "";
    const clientName = apt.user?.name || "Cliente";

    if (preset === "imprevisto") {
      return `Olá, ${clientName}! Sou o ${barberName} da Pedro Figueira Barbearia (Unidade Matriz). Tive um imprevisto hoje e precisei cancelar o seu horário das ${aptTime} (${aptDate}). Podemos reagendar para outro horário?`;
    } else if (preset === "ajuste") {
      return `Olá, ${clientName}! Informamos que seu horário das ${aptTime} (${aptDate}) na Pedro Figueira Barbearia (Unidade Matriz) foi cancelado para ajuste da agenda. Você já pode reagendar pelo site ou por aqui!`;
    }
    return `Olá, ${clientName}! Confirmamos o cancelamento do seu agendamento na Pedro Figueira Barbearia para o dia ${aptDate} às ${aptTime}.`;
  };

  const openCancelModal = (apt: any) => {
    setCancellingApt(apt);
    setCustomCancelMsg(getCancelMessage(apt, "imprevisto"));
  };

  const handleConfirmCancelWithWhatsApp = async (openWhatsApp: boolean = true) => {
    if (!cancellingApt) return;
    setIsProcessingCancel(true);
    try {
      await updateStatus(cancellingApt.id, "CANCELLED");
      setToastMessage(`Agendamento de ${cancellingApt.user?.name || "Cliente"} cancelado.`);

      const phoneDigits = (cancellingApt.user?.phone || "").replace(/\D/g, "");
      if (phoneDigits && openWhatsApp) {
        const cleanPhone = phoneDigits.startsWith("55") ? phoneDigits : `55${phoneDigits}`;
        window.open(
          `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customCancelMsg)}`,
          "_blank"
        );
      }
      setCancellingApt(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessingCancel(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-24">
        <div className="animate-pulse text-[#DFBA73] font-mono text-sm tracking-widest uppercase">
          Carregando Painel Administrativo...
        </div>
      </div>
    );
  }

  const barberBreakdown: any[] = dashboardData.barberBreakdown || [];
  const totalShopRevenue = dashboardData.totalGrossShop || 0;
  const totalEmployeeCommissions = dashboardData.totalCommissionsToPay || 0;
  const totalHouseShare = dashboardData.houseNetProfit || 0;

  const selectedBarberRow =
    activeBarberFilter !== "all"
      ? barberBreakdown.find((b) => b.id === activeBarberFilter)
      : null;

  const currentGross =
    isEmployee
      ? totalShopRevenue
      : selectedBarberRow
      ? selectedBarberRow.revenue || 0
      : totalShopRevenue;

  const currentCommissions =
    isEmployee
      ? dashboardData.myCommission || 0
      : selectedBarberRow
      ? selectedBarberRow.isOwner
        ? 0
        : selectedBarberRow.commission || 0
      : totalEmployeeCommissions;

  const currentHouseShare =
    selectedBarberRow
      ? selectedBarberRow.houseShare || 0
      : totalHouseShare;

  const currentCompleted =
    isEmployee
      ? dashboardData.completedCount || 0
      : selectedBarberRow
      ? selectedBarberRow.completedApts || 0
      : dashboardData.completedCount || 0;

  const currentTicketMedio = currentCompleted > 0 ? currentGross / currentCompleted : 0;

  const upcomingList = (dashboardData.upcomingAppointments || []).filter(
    (a: any) =>
      (a.status === "CONFIRMED" || a.status === "PENDING") &&
      !a.id?.includes("almir") &&
      !a.user?.name?.toLowerCase().includes("almir")
  );
  const nextApt = upcomingList[0] || null;

  const activeControlledBarber = getBarberById(isEmployee ? resolvedBarberId : controlledBarberId);
  const isControlledEmployee = !activeControlledBarber.isOwner;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 pb-16 relative font-sans">
      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className="fixed top-24 right-6 z-[160] bg-[#080A0E] border-2 border-[#DFBA73] text-white px-6 py-4 rounded-3xl shadow-2xl shadow-[#DFBA73]/25 flex items-center gap-4 max-w-md backdrop-blur-md"
          >
            <div className="w-10 h-10 rounded-full bg-[#DFBA73]/20 text-[#F5D799] border border-[#DFBA73]/40 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="font-serif font-bold text-sm text-[#DFBA73]">Caixa da Matriz Atualizado</h4>
              <p className="text-gray-200 text-xs mt-0.5 leading-snug font-mono">{toastMessage}</p>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-gray-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            <span className="text-[10px] bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1.5 font-mono shadow-lg shadow-[#DFBA73]/20">
              <Shield className="w-3.5 h-3.5" />{" "}
              {isAdmin
                ? "GESTOR (UNIDADE MATRIZ) · COMISSÃO 40% A 50% POR SERVIÇO"
                : isReception
                ? "RECEPÇÃO (COMPUTADOR DA BARBEARIA) · OPERACIONAL"
                : "BARBEIRO DA EQUIPE · COMISSÃO 40% A 50% POR SERVIÇO"}
            </span>
          </div>

          <h2 className="text-3xl md:text-4xl font-serif text-white tracking-tight">
            {isAdmin ? "Painel Unidade Matriz" : isReception ? "Balcão & Agenda" : "Meus Atendimentos"} •{" "}
            <span className="text-[#F5D799] italic">
              {isReception ? "Recepção Pedro Figueira" : currentUserBarber.name}
            </span>
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-light">
            {isAdmin
              ? "Pedro Figueira Barbearia · Controle de caixa, agenda e comissões dos 6 barbeiros da Matriz."
              : isReception
              ? "Confirme agendamentos, acompanhe a fila de atendimento e lance clientes do balcão."
              : "Acompanhe seus horários, clientes atendidos e suas comissões (40% a 50% por serviço)."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#080A0E] border border-white/10 rounded-2xl px-4 py-2.5 shadow-inner">
            <label className="text-xs text-gray-400 uppercase font-mono tracking-widest font-semibold">DATA:</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white text-xs font-mono outline-none cursor-pointer [&::-webkit-calendar-picker-indicator]:invert"
            />
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold px-5 py-2.5 rounded-2xl text-xs uppercase font-mono tracking-wider transition-all shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 flex items-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" /> + Cliente Balcão
          </button>

          {!isReception && (
            <button
              type="button"
              onClick={() => {
                setProductSaleApt(null);
                setIsProductSaleOpen(true);
              }}
              className="bg-white/5 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/40 font-bold px-4 py-2.5 rounded-2xl text-xs uppercase font-mono tracking-wider transition-all flex items-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" /> + Produto / Bebida
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsTipModalOpen(true)}
              className="bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-black border border-emerald-500/40 font-bold px-4 py-2.5 rounded-2xl text-xs uppercase font-mono tracking-wider transition-all flex items-center gap-2 cursor-pointer"
              title="Lançar gorjeta para os ganhos da barbearia"
            >
              <Sparkles className="w-4 h-4" /> + Gorjeta
            </button>
          )}
        </div>
      </div>

      {/* ━━━ PENDÊNCIAS DE SALDO VIP DOS CLIENTES (EXCLUSIVO GESTOR) ━━━ */}
      {isAdmin && (dashboardData?.walletSummary?.pendingRequests?.length || 0) > 0 && (
        <WalletApprovalSection
          pendingRequests={dashboardData.walletSummary.pendingRequests}
          totalConfirmedBalances={dashboardData.walletSummary.totalConfirmedBalances || 0}
          onProcessed={(msg) => {
            setToastMessage(msg);
            fetchDashboard();
          }}
        />
      )}

      {/* ━━━ CARD 1: DISPONIBILIDADE & ALMOÇO POR BARBEIRO (OCULTO PARA RECEPÇÃO) ━━━ */}
      {!isReception && (
      <div className="bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl relative">
        <div className="flex items-center gap-5">
          <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#DFBA73] shrink-0 shadow-lg shadow-black/50 bg-black">
            <Image
              src={activeControlledBarber.avatar}
              alt={activeControlledBarber.name}
              fill
              className="object-cover object-center"
              priority
            />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              {isAdmin && (
                <div className="flex items-center gap-1 flex-wrap bg-[#050608] border border-white/10 rounded-xl p-1 mr-1">
                  {BARBERS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setControlledBarberId(b.id)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        controlledBarberId === b.id
                          ? "bg-[#DFBA73] text-black shadow"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          controlledBarberId === b.id
                            ? "bg-black"
                            : b.isOwner
                            ? "bg-[#DFBA73]"
                            : "bg-emerald-400"
                        }`}
                      />
                      <span>{b.name.split(" ")[0]}</span>
                    </button>
                  ))}
                </div>
              )}

              <span className="text-[10px] uppercase font-bold tracking-widest text-[#F5D799] bg-[#DFBA73]/20 border border-[#DFBA73]/30 px-2.5 py-0.5 rounded-full font-mono">
                {isControlledEmployee ? "Barbeiro · 40% a 50% por serviço" : "Gestor Matriz · Pedro Figueira"}
              </span>

              <span
                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono ${
                  isOwnerAvailable
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    : "bg-red-500/20 text-red-300 border border-red-500/30"
                }`}
              >
                {isControlledEmployee
                  ? isOwnerAvailable
                    ? `Disponível em ${selectedDate.split("-").reverse().join("/")}`
                    : `Em Folga em ${selectedDate.split("-").reverse().join("/")}`
                  : isOwnerAvailable
                  ? `Matriz Aberta em ${selectedDate.split("-").reverse().join("/")}`
                  : `Matriz Fechada em ${selectedDate.split("-").reverse().join("/")}`}
              </span>

              {earlyClosing && !isControlledEmployee && (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono bg-[#DFBA73]/20 text-[#F5D799] border border-[#DFBA73]/40">
                  Saída antecipada às {earlyClosing}
                </span>
              )}

              {lunchBreak && (
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  🍽️ Almoço {isLunchBreakFixed ? "Fixo" : "neste dia"}: {lunchBreak}
                </span>
              )}
            </div>

            <h3 className="text-xl font-serif text-white mt-1.5">
              {activeControlledBarber.name} — Pedro Figueira Barbearia (Matriz)
            </h3>

            <p className="text-xs text-gray-300 mt-0.5 max-w-xl leading-relaxed font-light">
              {isControlledEmployee
                ? isOwnerAvailable
                  ? `Disponível para agendamentos online na Unidade Matriz em ${selectedDate.split("-").reverse().join("/")}.`
                  : `Folga confirmada para ${selectedDate.split("-").reverse().join("/")}. Os demais barbeiros atendem normalmente.`
                : isOwnerAvailable
                ? `Unidade Matriz aberta para agendamentos online em ${selectedDate.split("-").reverse().join("/")}.`
                : `Unidade Matriz fechada nesta data (${selectedDate.split("-").reverse().join("/")}).`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <LunchBreakControl
            selectedDate={selectedDate}
            lunchBreak={lunchBreak}
            defaultLunchBreak={defaultLunchBreak}
            hasDateOverride={hasLunchDateOverride}
            scope={lunchBreakScope}
            saving={isSavingLunch}
            onScopeChange={setLunchBreakScope}
            onSelectTime={handleSetLunchBreak}
          />

          {!isEmployee && !isControlledEmployee && (
            <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl px-3 py-2">
              <Clock className="w-3.5 h-3.5 text-[#DFBA73]" />
              <span className="text-[10px] text-gray-400 font-mono uppercase tracking-wider whitespace-nowrap">
                Sair antes:
              </span>
              <select
                value={earlyClosing || ""}
                onChange={(e) => handleSetEarlyClosing(e.target.value || null)}
                className="bg-transparent text-white text-xs font-mono outline-none cursor-pointer"
              >
                <option value="" className="bg-[#080A0E] text-white">Horário normal (19:00)</option>
                <option value="18:00" className="bg-[#080A0E] text-white">Encerrar às 18:00</option>
                <option value="17:00" className="bg-[#080A0E] text-white">Encerrar às 17:00</option>
                <option value="16:00" className="bg-[#080A0E] text-white">Encerrar às 16:00</option>
                <option value="15:00" className="bg-[#080A0E] text-white">Encerrar às 15:00</option>
              </select>
            </div>
          )}

          <button
            onClick={toggleOwnerAvailability}
            disabled={isTogglingOwner}
            className={`px-5 py-3 rounded-2xl font-bold uppercase tracking-wider text-xs font-mono transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer shadow-md shrink-0 ${
              isOwnerAvailable
                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500 hover:text-black"
                : "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500 hover:text-white"
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {isTogglingOwner
                ? "Atualizando..."
                : isControlledEmployee
                ? isOwnerAvailable
                  ? "🟢 Trabalhar Hoje"
                  : "🔴 Folga na Data"
                : isOwnerAvailable
                ? "Matriz Aberta"
                : "Matriz Fechada"}
            </span>
          </button>
        </div>
      </div>
      )}

      {/* ━━━ CARD 2: PRÓXIMOS AGENDAMENTOS CONFIRMADOS ━━━ */}
      {nextApt ? (
        <div className="bg-gradient-to-r from-[#DFBA73]/15 via-[#080A0E] to-[#050608] border-2 border-[#DFBA73]/40 rounded-3xl p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-40 h-40 bg-[#DFBA73]/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

          <div className="flex items-start gap-5 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-[#DFBA73]/20 border border-[#DFBA73]/40 text-[#F5D799] flex items-center justify-center shrink-0 mt-1 shadow-inner">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] uppercase font-bold tracking-widest text-[#F5D799] bg-[#DFBA73]/20 border border-[#DFBA73]/30 px-2.5 py-0.5 rounded-full flex items-center gap-1.5 font-mono">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Próximos Agendamentos Confirmados
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-gray-300 font-mono">
                  {upcomingList.length} {upcomingList.length === 1 ? "cliente na fila" : "clientes na fila"}
                </span>
              </div>
              <h3 className="text-xl md:text-2xl font-serif text-white mt-1">
                Próximo cliente: <span className="text-[#F5D799]">{nextApt.user?.name || "Cliente"}</span> em{" "}
                {new Date(nextApt.date).toLocaleDateString("pt-BR")} às {getDisplayTime(nextApt.date)}
              </h3>
              {(() => {
                const attendant = getBarberById(nextApt.barberId);
                const split = computeAppointmentSplit(nextApt, Boolean(attendant.isOwner));
                const pct = Math.round(split.rate * 100);
                return (
                  <p className="text-xs text-gray-300 mt-1 flex items-center flex-wrap gap-2">
                    <span>
                      Serviço: <strong>{nextApt.service?.name}</strong>
                      {!isReception ? ` (R$ ${split.gross.toFixed(2)})` : ""}
                    </span>
                    <span>•</span>
                    <span className="text-[#DFBA73]">✂️ {attendant.name}</span>
                    {!isReception && (
                      <>
                        <span>•</span>
                        <span className="text-[#F5D799] font-mono">
                          {attendant.isOwner
                            ? `Gestor: R$ ${split.gross.toFixed(2)}`
                            : `Comissão ${pct}%${split.hasChemical ? " (Química)" : ""}: R$ ${split.barberShare.toFixed(2)}`}
                        </span>
                      </>
                    )}
                    {nextApt.user?.phone && (
                      <>
                        <span>•</span>
                        <span className="font-mono">whatsapp: {nextApt.user.phone}</span>
                      </>
                    )}
                  </p>
                );
              })()}
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap relative z-10">
            {nextApt.user?.phone && (
              <a
                href={`https://wa.me/55${String(nextApt.user.phone).replace(/\D/g, "")}?text=${encodeURIComponent(
                  `Olá, ${nextApt.user.name || "Cliente"}! Aqui é da Pedro Figueira Barbearia (Unidade Matriz). Confirmando seu atendimento às ${getDisplayTime(nextApt.date)}!`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-3 rounded-2xl bg-[#25D366]/15 hover:bg-[#25D366] text-[#25D366] hover:text-white border border-[#25D366]/40 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </a>
            )}
            {!isReception && (
              <button
                onClick={() => setExtraServiceApt(nextApt)}
                className="px-4 py-3 rounded-2xl bg-[#DFBA73]/15 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/40 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Serviço Extra
              </button>
            )}
            {nextApt.status === "PENDING" && (
              <button
                onClick={() => updateStatus(nextApt.id, "CONFIRMED")}
                className="px-4 py-3 rounded-2xl bg-sky-500/20 hover:bg-sky-400 text-sky-200 hover:text-black border border-sky-500/40 font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" /> Confirmar
              </button>
            )}
            <button
              onClick={() => updateStatus(nextApt.id, "COMPLETED")}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase font-mono tracking-wider shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Concluir Atendimento
            </button>
            <Link
              href="/dashboard/agenda"
              className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider font-mono transition-all flex items-center gap-1"
            >
              <span>Ver na Agenda</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 text-gray-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-serif text-white">Próximos Agendamentos Confirmados</h4>
              <p className="text-xs text-gray-400">Não há nenhum atendimento futuro pendente no momento.</p>
            </div>
          </div>
          <span className="text-xs font-mono text-gray-500">0 agendados</span>
        </div>
      )}

      {/* TABS DE FILTRO POR PROFISSIONAL */}
      {isAdmin || isReception ? (
        <div className="flex items-center gap-2 border-b border-white/10 pb-4 overflow-x-auto scrollbar-hide overscroll-x-contain touch-pan-y">
          <button
            onClick={() => setActiveBarberFilter("all")}
            className={`px-4 py-2.5 rounded-2xl font-mono text-xs uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeBarberFilter === "all"
                ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-lg shadow-[#DFBA73]/25 border border-[#DFBA73]"
                : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/5"
            }`}
          >
            VISÃO GERAL MATRIZ
          </button>

          {BARBERS.map((barber) => (
            <button
              key={barber.id}
              onClick={() => setActiveBarberFilter(barber.id)}
              className={`px-4 py-2.5 rounded-2xl font-mono text-xs uppercase tracking-wider font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
                activeBarberFilter === barber.id
                  ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-lg shadow-[#DFBA73]/25 border border-[#DFBA73]"
                  : "bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 border border-white/5"
              }`}
            >
              <span>✂️</span>
              <span>
                {barber.name.toUpperCase()} {barber.isOwner ? "(GESTOR)" : ""}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 border-b border-white/10 pb-4">
          <div className="px-5 py-2.5 rounded-2xl font-mono text-xs uppercase tracking-wider font-bold bg-[#DFBA73]/20 border border-[#DFBA73]/40 text-[#F5D799] flex items-center gap-2">
            <span>✂️</span>
            <span>{currentUserBarber.name.toUpperCase()} (MINHA PRODUÇÃO · 40% A 50% POR SERVIÇO)</span>
          </div>
        </div>
      )}

      {/* BENTO METRICS GRID */}
      {isReception ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-gradient-to-br from-[#DFBA73]/15 via-[#080A0E] to-[#050608] border border-[#DFBA73]/40 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#F5D799] font-mono">
              Agendamentos do Dia
            </p>
            <h3 className="text-3xl font-serif font-bold text-white mt-2">
              {dashboardData.todayCount || 0} clientes
            </h3>
            <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-white/10 font-light">
              Total de horários registrados para a data selecionada.
            </p>
          </div>
          <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#DFBA73] font-mono">
              Aguardando / Confirmados
            </p>
            <h3 className="text-3xl font-serif font-bold text-[#F5D799] mt-2">
              {(dashboardData.appointments || []).filter(
                (a: any) => a.status === "PENDING" || a.status === "CONFIRMED"
              ).length}{" "}
              na fila
            </h3>
            <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-white/10 font-light">
              Horários ativos aguardando confirmação ou atendimento.
            </p>
          </div>
          <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
            <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 font-mono">
              Concluídos Hoje
            </p>
            <h3 className="text-3xl font-serif font-bold text-emerald-400 mt-2">
              {dashboardData.completedCount || 0} atendidos
            </h3>
            <p className="text-xs text-gray-400 mt-3 pt-3 border-t border-white/10 font-light">
              Atendimentos já finalizados pela equipe na barbearia.
            </p>
          </div>
        </div>
      ) : (
      <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"} gap-5`}>
        <div className="bg-gradient-to-br from-[#DFBA73]/15 via-[#080A0E] to-[#050608] border border-[#DFBA73]/40 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between shadow-2xl">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#DFBA73]/10 rounded-full blur-2xl -mr-10 -mt-10 pointer-events-none" />
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#F5D799] font-mono">
                {isAdmin ? "Faturamento Bruto" : "Minha Produção Bruta"}
              </p>
              <h3 className="text-3xl font-serif font-bold text-white mt-2">
                R$ {currentGross.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </h3>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#F5D799] to-[#DFBA73] text-black flex items-center justify-center shadow-lg shadow-[#DFBA73]/20 shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>
          <p className="text-xs text-gray-300 mt-4 pt-3 border-t border-white/10 font-light relative z-10">
            {isAdmin
              ? activeBarberFilter === "all"
                ? "Soma do faturamento concluído pelos 6 barbeiros na data."
                : `Produção bruta concluída por ${selectedBarberRow?.name || "profissional"}.`
              : "Total bruto gerado pelos seus atendimentos concluídos."}
          </p>
        </div>

        <div className="bg-[#080A0E] border border-white/10 hover:border-[#DFBA73]/40 transition-all rounded-3xl p-6 flex flex-col justify-between shadow-xl">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#DFBA73] font-mono">
                {isAdmin
                  ? selectedBarberRow
                    ? selectedBarberRow.isOwner
                      ? "Comissão (Gestor)"
                      : `Comissão ${selectedBarberRow.name}`
                    : "Comissões Equipe"
                  : "Minha Comissão"}
              </p>
              <h3 className="text-3xl font-serif font-bold text-[#F5D799] mt-2">
                R$ {currentCommissions.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#DFBA73] shrink-0">
              <Scissors className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-white/10 font-light">
            {isAdmin
              ? selectedBarberRow?.isOwner
                ? "Gestor Pedro Figueira (produção própria integral)."
                : "40% a 50% conforme tabela oficial de cada serviço."
              : "Sua comissão a receber (40% a 50% por serviço)."}
          </p>
        </div>

        {isAdmin && (
          <div className="bg-[#080A0E] border border-white/10 hover:border-emerald-500/40 transition-all rounded-3xl p-6 flex flex-col justify-between shadow-xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400 font-mono">
                  Barbearia · Pedro Figueira
                </p>
                <h3 className="text-3xl font-serif font-bold text-emerald-400 mt-2">
                  R$ {currentHouseShare.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                </h3>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-emerald-400 shrink-0">
                <Building className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-white/10 font-light">
              Produção do Gestor + parte da casa (50% a 60% conforme serviço).
            </p>
          </div>
        )}

        <div className="bg-[#080A0E] border border-white/10 hover:border-white/20 transition-all rounded-3xl p-6 flex flex-col justify-between shadow-xl">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400 font-mono">
                {isAdmin ? "Atendimentos Concluídos" : "Meus Atendimentos"}
              </p>
              <h3 className="text-3xl font-serif font-bold text-white mt-2">
                {currentCompleted} cortes
              </h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[#DFBA73] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-white/10 font-light">
            Ticket médio:{" "}
            <span className="text-white font-mono">
              R$ {currentTicketMedio.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>
      </div>
      )}

      {/* ━━━ CONTROLE MENSAL / REPASSE SEMANAL + FATURAMENTO DIA A DIA (BLOQUEADO PARA RECEPÇÃO) ━━━ */}
      {!isReception && (
      <>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1 bg-[#080A0E] border border-white/10 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => setHomePeriodView("monthly")}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              homePeriodView === "monthly"
                ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Controle Mensal
          </button>
          <button
            type="button"
            onClick={() => setHomePeriodView("weekly")}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
              homePeriodView === "weekly"
                ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow"
                : "text-gray-400 hover:text-white"
            }`}
          >
            Repasses Semanais
          </button>
        </div>
        {isAdmin && (dashboardData?.tipsTotal || 0) > 0 && (
          <span className="text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-3 py-1.5 rounded-xl">
            Gorjetas Hoje (Barbearia): + R$ {Number(dashboardData.tipsTotal).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
          </span>
        )}
      </div>

      {homePeriodView === "weekly" ? (
        <WeeklyRepasseSection
          weekly={dashboardData?.weeklySummary}
          isAdmin={isAdmin}
          isEmployee={isEmployee}
          activeBarberFilter={activeBarberFilter}
          selectedWeekDate={selectedWeekDate}
          onShiftWeek={(delta) => setSelectedWeekDate((prev) => getShiftedWeekDateStr(prev, delta))}
          onSelectTodayWeek={() => setSelectedWeekDate(getBrazilNow().date)}
          onPickWeekDate={(dStr) => {
            if (dStr) setSelectedWeekDate(dStr);
          }}
          onSelectDayDetail={(dStr) => setSelectedDate(dStr)}
          onDeleteTip={handleDeleteTip}
        />
      ) : (
        dashboardData?.monthlySummary &&
        (() => {
          const ms = dashboardData.monthlySummary;
          const activeMonth = ms.month || selectedDate.slice(0, 7);
          const monthLong = formatMonthLong(activeMonth);
          const currentBrazilMonth = getBrazilNow().date.slice(0, 7);
          const isCurrentMonth = activeMonth === currentBrazilMonth;
          const barbersMonthly: any[] = ms.barbersMonthly || [];
          const activeMonthlyBarber =
            activeBarberFilter !== "all"
              ? barbersMonthly.find((b) => b.id === activeBarberFilter)
              : null;

          let mGross = 0;
          let mNetProd = 0;
          let mExpenses = 0;
          let mNetProfit = 0;
          let mExpected = 0;
          let mCompletedCount = 0;
          let mModelSubtitle = "";

          if (isEmployee) {
            mGross = ms.grossRevenue ?? 0;
            mNetProd = ms.netProduction ?? 0;
            mExpenses = ms.expenses ?? 0;
            mNetProfit = ms.netProfit ?? 0;
            mExpected = ms.expectedNetRevenue ?? ms.expectedRevenue ?? 0;
            mCompletedCount = ms.completedCount ?? 0;
            mModelSubtitle = `${currentUserBarber.name} · Comissão oficial de 40% a 50% por serviço`;
          } else if (activeMonthlyBarber) {
            if (activeMonthlyBarber.isOwner) {
              mGross = activeMonthlyBarber.gross ?? 0;
              mNetProd = ms.ownerNetProduction ?? activeMonthlyBarber.gross ?? 0;
              mExpenses = ms.studioExpenses ?? 0;
              mNetProfit = ms.studioNetProfit ?? 0;
              mExpected = activeMonthlyBarber.expected ?? 0;
              mCompletedCount = activeMonthlyBarber.completedCount ?? 0;
              mModelSubtitle = "Pedro Figueira (Gestor) · Produção própria + repasse da equipe";
            } else {
              mGross = activeMonthlyBarber.gross ?? 0;
              mNetProd = activeMonthlyBarber.commission ?? 0;
              mExpenses = activeMonthlyBarber.vales ?? 0;
              mNetProfit = activeMonthlyBarber.netProfit ?? 0;
              mExpected = activeMonthlyBarber.expectedCommission ?? 0;
              mCompletedCount = activeMonthlyBarber.completedCount ?? 0;
              mModelSubtitle = `${activeMonthlyBarber.name} · Comissão (40% a 50% / serviço) e Vales`;
            }
          } else {
            mGross = ms.studioGross ?? 0;
            mNetProd = ms.ownerNetProduction ?? 0;
            mExpenses = ms.studioExpenses ?? 0;
            mNetProfit = ms.studioNetProfit ?? 0;
            mExpected = ms.studioExpected ?? 0;
            mCompletedCount = ms.totalCompletedCount ?? 0;
            mModelSubtitle = "Unidade Matriz · Comissões de 40% a 50% por serviço · 6 Barbeiros";
          }

          const isSelectedEmployee =
            isEmployee || (activeMonthlyBarber && !activeMonthlyBarber.isOwner);

          return (
            <div className="bg-gradient-to-br from-[#0B0E14] via-[#080A0E] to-[#050608] border border-[#DFBA73]/30 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6 relative overflow-hidden">
              <div className="absolute -right-8 -top-8 w-48 h-48 bg-[#DFBA73]/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-5 relative z-10">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-black bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] px-3 py-1 rounded-full font-bold shadow-md shadow-[#DFBA73]/20">
                      CONTROLE MENSAL • {monthLong.toUpperCase()}
                    </span>
                    <span className="text-[10px] font-mono text-gray-400 px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                      {mCompletedCount} {mCompletedCount === 1 ? "atendimento" : "atendimentos"} concluídos
                    </span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-serif text-white">
                    {isCurrentMonth ? "Fechamento Parcial" : "Fechamento Mensal"} •{" "}
                    <span className="text-[#F5D799] italic">{monthLong}</span>
                  </h3>
                  <p className="text-xs text-gray-400 font-light mt-0.5">{mModelSubtitle}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="px-4 py-2 rounded-2xl bg-[#DFBA73]/10 border border-[#DFBA73]/30 text-xs font-mono">
                    <span className="text-gray-400">Previsto: </span>
                    <strong className="text-[#F5D799]">
                      R$ {mExpected.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </strong>
                  </div>
                  <Link
                    href="/dashboard/financeiro"
                    className="px-4 py-2.5 rounded-2xl bg-[#DFBA73]/15 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/40 text-[11px] font-mono font-bold uppercase tracking-wider transition-all text-center shrink-0"
                  >
                    {isAdmin ? "Gestão Financeira Completa →" : "Ver Meu Caixa & Vales →"}
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
                <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-5 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-gray-400 font-bold">
                    (+) PRODUÇÃO BRUTA
                  </span>
                  <p className="text-2xl md:text-3xl font-serif font-bold text-white mt-2">
                    R$ {mGross.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-2 pt-2 border-t border-white/5 font-light">
                    {isSelectedEmployee
                      ? `Sua comissão líquida: R$ ${mNetProd.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                      : `Parte Barbearia (Pedro + repasses): R$ ${mNetProd.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                  </p>
                </div>

                <div className="bg-rose-500/10 border border-rose-500/30 rounded-2xl p-5 flex flex-col justify-between">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-rose-300 font-bold">
                    (-) {isSelectedEmployee ? "VALES / GASTOS NO MÊS" : "GASTOS NO MÊS"}
                  </span>
                  <p className="text-2xl md:text-3xl font-serif font-bold text-rose-400 mt-2">
                    R$ {mExpenses.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                  <p className="text-[11px] text-rose-300/75 mt-2 pt-2 border-t border-rose-500/20 font-light">
                    {isSelectedEmployee
                      ? "Total de vales e adiantamentos retirados no mês."
                      : "Insumos, custos fixos e outros gastos lançados no mês."}
                  </p>
                </div>

                <div
                  className={`${
                    mNetProfit >= 0
                      ? "bg-emerald-500/10 border-emerald-500/35"
                      : "bg-rose-500/15 border-rose-500/40"
                  } border rounded-2xl p-5 flex flex-col justify-between`}
                >
                  <span
                    className={`text-[10px] font-mono uppercase tracking-widest font-bold ${
                      mNetProfit >= 0 ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    (=) {isSelectedEmployee ? "LÍQUIDO A RECEBER" : "LUCRO LÍQUIDO"}
                  </span>
                  <p
                    className={`text-2xl md:text-3xl font-serif font-bold mt-2 ${
                      mNetProfit >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    R$ {mNetProfit.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                  </p>
                  <p
                    className={`text-[11px] mt-2 pt-2 border-t font-light ${
                      mNetProfit >= 0
                        ? "text-emerald-300/80 border-emerald-500/20"
                        : "text-rose-300/80 border-rose-500/20"
                    }`}
                  >
                    {isSelectedEmployee
                      ? "Comissões menos os vales retirados no mês."
                      : "Receita retida pela barbearia após despesas do mês."}
                  </p>
                </div>
              </div>

              {isAdmin && activeBarberFilter === "all" && (
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-gray-400 relative z-10">
                  <span>
                    ✂️ Pedro Figueira (Gestor · Matriz):{" "}
                    <strong className="text-emerald-400">
                      R$ {(ms.ownerNetProduction ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </strong>
                  </span>
                  <span>
                    ✂️ Comissões Equipe (5 Barbeiros):{" "}
                    <strong className="text-[#F5D799]">
                      R$ {(ms.employeeCommissionsTotal ?? 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </strong>
                  </span>
                </div>
              )}

              {/* FATURAMENTO DIA A DIA */}
              {(() => {
                const monthSlash = formatMonthSlash(activeMonth);
                const todayBr = getBrazilNow().date;
                const rawDays: any[] = ms.dailyBreakdown || [];
                const mappedDays = rawDays.map((item: any) => {
                  if (isEmployee) {
                    return {
                      date: item.date,
                      dayStr: item.dayStr,
                      weekday: item.weekday,
                      gross: item.gross ?? 0,
                      expected: item.expectedCommission ?? item.expected ?? 0,
                      expenses: item.expenses ?? 0,
                      net: item.net ?? 0,
                      netAccumulated: item.netAccumulated ?? 0,
                      completedCount: item.completedCount ?? 0,
                      scheduledCount: item.scheduledCount ?? 0,
                    };
                  }
                  if (activeBarberFilter !== "all" && item.byBarber?.[activeBarberFilter]) {
                    const bSlice = item.byBarber[activeBarberFilter];
                    const isSelOwner = isOwnerBarberId(activeBarberFilter);
                    return {
                      date: item.date,
                      dayStr: item.dayStr,
                      weekday: item.weekday,
                      gross: bSlice.gross ?? 0,
                      expected: isSelOwner ? bSlice.expected ?? 0 : bSlice.expectedCommission ?? 0,
                      expenses: bSlice.vales ?? 0,
                      net: isSelOwner ? item.studio?.net ?? 0 : bSlice.net ?? 0,
                      netAccumulated: isSelOwner ? item.studio?.netAccumulated ?? 0 : bSlice.netAccumulated ?? 0,
                      completedCount: bSlice.completedCount ?? 0,
                      scheduledCount: bSlice.scheduledCount ?? 0,
                    };
                  }
                  const slice = item.studio;
                  return {
                    date: item.date,
                    dayStr: item.dayStr,
                    weekday: item.weekday,
                    gross: slice?.gross ?? 0,
                    expected: slice?.expected ?? 0,
                    expenses: slice?.expenses ?? 0,
                    net: slice?.net ?? 0,
                    netAccumulated: slice?.netAccumulated ?? 0,
                    completedCount: slice?.completedCount ?? 0,
                    scheduledCount: slice?.scheduledCount ?? 0,
                  };
                });

                const lastDayPadded = String(ms.daysInMonth || mappedDays.length || 30).padStart(2, "0");
                const visibleDays =
                  dailyFilter === "active"
                    ? mappedDays.filter(
                        (d) =>
                          d.gross > 0 ||
                          d.expenses > 0 ||
                          d.expected > 0 ||
                          d.completedCount > 0 ||
                          d.scheduledCount > 0
                      )
                    : mappedDays;

                const rawExpenses: any[] = ms.expensesList || [];
                const visibleExpenses = isEmployee
                  ? rawExpenses.filter((e) => e.barberId === resolvedBarberId)
                  : activeBarberFilter !== "all"
                  ? isOwnerBarberId(activeBarberFilter)
                    ? rawExpenses.filter((e) => e.barberId === "studio" || isOwnerBarberId(e.barberId))
                    : rawExpenses.filter((e) => e.barberId === activeBarberFilter)
                  : rawExpenses;

                return (
                  <div className="space-y-6 pt-4 border-t border-white/10 relative z-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div>
                        <h4 className="text-lg md:text-xl font-serif text-white">
                          Faturamento Dia a Dia — <span className="text-[#F5D799] italic">{monthSlash}</span>
                        </h4>
                        <p className="text-xs text-gray-400 font-light mt-0.5">
                          Acompanhamento de cada dia até somar o total do mês. Toque em um dia para abrir os atendimentos daquela data.
                        </p>
                      </div>

                      <div className="flex items-center bg-[#050608] border border-white/10 rounded-2xl p-1 self-start lg:self-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setDailyFilter("all")}
                          className={`px-3.5 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer ${
                            dailyFilter === "all"
                              ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          Todos os dias (01–{lastDayPadded})
                        </button>
                        <button
                          type="button"
                          onClick={() => setDailyFilter("active")}
                          className={`px-3.5 py-1.5 rounded-xl text-[11px] font-mono font-bold transition-all cursor-pointer ${
                            dailyFilter === "active"
                              ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow"
                              : "text-gray-400 hover:text-white"
                          }`}
                        >
                          Com movimento
                        </button>
                      </div>
                    </div>

                    {visibleDays.length === 0 ? (
                      <div className="py-8 text-center text-gray-500 text-xs italic bg-white/[0.01] border border-white/5 rounded-2xl">
                        Nenhum dia com movimentação registrada neste mês.
                      </div>
                    ) : (
                      <div className="max-h-[420px] overflow-y-auto pr-1 space-y-2">
                        {visibleDays.map((day) => {
                          const isSelected = day.date === selectedDate;
                          const isToday = day.date === todayBr;
                          const hasActivity =
                            day.gross > 0 || day.expenses > 0 || day.expected > 0 || day.completedCount > 0;

                          return (
                            <button
                              key={day.date}
                              type="button"
                              onClick={() => {
                                setSelectedDate(day.date);
                                const target = document.getElementById("atendimentos-do-dia");
                                if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
                              }}
                              className={`w-full text-left p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer ${
                                isSelected
                                  ? "bg-[#DFBA73]/15 border-[#DFBA73] shadow-lg shadow-[#DFBA73]/10"
                                  : isToday
                                  ? "bg-[#DFBA73]/10 border-[#DFBA73]/40 hover:border-[#DFBA73]"
                                  : hasActivity
                                  ? "bg-white/[0.03] border-white/10 hover:border-[#DFBA73]/40"
                                  : "bg-white/[0.01] border-white/5 opacity-60 hover:opacity-100 hover:border-white/20"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-11 h-11 rounded-xl flex flex-col items-center justify-center font-mono shrink-0 border ${
                                    isSelected || isToday
                                      ? "bg-[#DFBA73] text-black border-[#DFBA73] font-bold"
                                      : "bg-[#050608] text-[#F5D799] border-[#DFBA73]/25"
                                  }`}
                                >
                                  <span className="text-xs font-bold leading-none">{day.dayStr.split("/")[0]}</span>
                                  <span
                                    className={`text-[9px] uppercase mt-0.5 ${
                                      isSelected || isToday ? "text-black/80" : "text-gray-400"
                                    }`}
                                  >
                                    {day.weekday}
                                  </span>
                                </div>

                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs sm:text-sm font-serif text-white font-semibold">
                                      Dia {day.dayStr}
                                    </span>
                                    {isToday && (
                                      <span className="text-[9px] font-mono uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                        HOJE
                                      </span>
                                    )}
                                    {day.completedCount > 0 && (
                                      <span className="text-[10px] font-mono text-gray-300 bg-white/5 px-2 py-0.5 rounded-full">
                                        {day.completedCount} {day.completedCount === 1 ? "corte" : "cortes"}
                                      </span>
                                    )}
                                    {day.expected > 0 && (
                                      <span className="text-[10px] font-mono text-[#F5D799] bg-[#DFBA73]/15 border border-[#DFBA73]/30 px-2 py-0.5 rounded-full">
                                        Previsto: R$ {day.expected.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-3 sm:gap-5 text-left sm:text-right font-mono shrink-0">
                                <div>
                                  <span className="text-[9px] uppercase text-gray-500 block">Dia</span>
                                  <span className="text-xs font-bold text-white">
                                    R$ {day.gross.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[9px] uppercase text-gray-500 block">Gastos</span>
                                  <span className={`text-xs font-bold ${day.expenses > 0 ? "text-rose-400" : "text-gray-500"}`}>
                                    {day.expenses > 0
                                      ? `- R$ ${day.expenses.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                                      : "R$ 0,00"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[9px] uppercase text-[#DFBA73] block">Acumulado</span>
                                  <span
                                    className={`text-xs font-bold ${
                                      day.netAccumulated >= 0 ? "text-[#F5D799]" : "text-rose-400"
                                    }`}
                                  >
                                    R$ {day.netAccumulated.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* LANÇAMENTOS DE DESPESAS & VALES */}
                    <div className="pt-5 border-t border-white/10 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                            <Receipt className="w-4 h-4" />
                          </div>
                          <div>
                            <h4 className="text-base md:text-lg font-serif text-white">
                              {isEmployee
                                ? `Meus Vales & Gastos em ${monthSlash}`
                                : `Lançamentos de Despesas & Vales em ${monthSlash}`}
                            </h4>
                            <p className="text-[11px] text-gray-400 font-light">
                              {visibleExpenses.length}{" "}
                              {visibleExpenses.length === 1 ? "lançamento registrado" : "lançamentos registrados"} no mês
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setIsExpenseModalOpen(true)}
                          className="px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-[#DFBA73]/20 shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Novo lançamento</span>
                        </button>
                      </div>

                      {visibleExpenses.length === 0 ? (
                        <div className="py-6 text-center text-gray-500 text-xs italic bg-white/[0.01] border border-white/5 rounded-2xl">
                          {isEmployee
                            ? "Nenhum vale ou gasto lançado para você neste mês."
                            : "Nenhuma despesa ou vale lançado neste mês."}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                          {visibleExpenses.map((exp: any) => (
                            <div
                              key={exp.id}
                              className="bg-white/[0.02] border border-white/5 hover:border-white/15 rounded-2xl p-3.5 flex items-center justify-between gap-4 transition-all"
                            >
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-white text-xs sm:text-sm font-medium">{exp.description}</span>
                                  <span className="text-[9px] font-mono uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25">
                                    {exp.category} {exp.barberName ? `• ${exp.barberName}` : ""}
                                  </span>
                                </div>
                                <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                                  {new Date(exp.date).toLocaleDateString("pt-BR")}
                                </p>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-rose-400 font-serif font-bold text-sm">
                                  - R$ {Number(exp.amount || 0).toFixed(2)}
                                </span>
                                {(isAdmin || exp.barberId === resolvedBarberId) && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpense(exp.id)}
                                    className="p-1.5 text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                                    title="Remover lançamento"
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
                  </div>
                );
              })()}
            </div>
          );
        })()
      )}

      {/* VENDAS DE PRODUTOS & BEBIDAS NO MÊS */}
      <ProductSalesListCard
        sales={dashboardData?.monthProductSales || []}
        title={
          isEmployee
            ? `Minhas Vendas de Produtos & Bebidas em ${formatMonthSlash(selectedDate.slice(0, 7))}`
            : `Vendas de Produtos & Bebidas em ${formatMonthSlash(selectedDate.slice(0, 7))}`
        }
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        onOpenNewSale={() => {
          setProductSaleApt(null);
          setIsProductSaleOpen(true);
        }}
        onDeleteSale={handleDeleteProductSale}
      />
      </>
      )}

      {/* RENDIMENTO E COMISSÕES DOS 6 BARBEIROS (EXCLUSIVO GESTOR) */}
      {isAdmin && (
        <div className="space-y-4">
          <h3 className="text-xl font-serif text-white flex items-center gap-2">
            <span>👥</span> Rendimento e Comissões por Barbeiro (40% a 50% por Serviço)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {barberBreakdown.map((barber) => {
              const isOwner = barber.isOwner;
              return (
                <div
                  key={barber.id}
                  className="bg-[#080A0E] border border-white/10 hover:border-white/20 rounded-3xl p-6 flex flex-col justify-between gap-5 transition-all shadow-lg"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative w-14 h-14 rounded-2xl overflow-hidden border border-white/10 shrink-0 bg-black flex items-center justify-center">
                      {barber.avatar ? (
                        <Image
                          src={barber.avatar}
                          alt={barber.name}
                          fill
                          className="object-cover object-center"
                          sizes="56px"
                        />
                      ) : (
                        <Shield className="w-6 h-6 text-[#DFBA73]" />
                      )}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-white font-serif font-bold text-lg">
                          {barber.name} {isOwner ? "(Gestor)" : ""}
                        </h4>
                        <span
                          className={`text-[10px] uppercase font-bold font-mono tracking-wider px-2.5 py-0.5 rounded-full ${
                            isOwner
                              ? "bg-[#DFBA73]/20 border border-[#DFBA73]/40 text-[#F5D799]"
                              : "bg-amber-500/20 border border-amber-500/40 text-amber-300"
                          }`}
                        >
                          {isOwner ? "GESTOR · 100%" : "40% - 50%"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5 font-light">
                        {isOwner ? "Gestor Unidade Matriz" : "Barbeiro da Equipe"} • {barber.completedApts || 0} hoje
                      </p>
                    </div>
                  </div>

                  <div className="p-4 bg-white/[0.02] border border-white/5 rounded-2xl space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-gray-400">Produção Bruta:</span>
                      <span className="text-white font-bold">R$ {Number(barber.revenue || 0).toFixed(2)}</span>
                    </div>
                    {isOwner ? (
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-emerald-400 font-semibold">Produção do Gestor:</span>
                        <span className="text-emerald-400 font-bold">R$ {Number(barber.revenue || 0).toFixed(2)}</span>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-[#DFBA73] font-semibold">Comissão Barbeiro:</span>
                          <span className="text-[#DFBA73] font-bold">R$ {Number(barber.commission || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex items-center justify-between text-xs font-mono pt-1 border-t border-white/5">
                          <span className="text-emerald-400 font-semibold">Parte Barbearia:</span>
                          <span className="text-emerald-400 font-bold">+ R$ {Number(barber.houseShare || 0).toFixed(2)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ━━━ COMANDAS ABERTAS NO ESTÚDIO (CONSUMO + FECHAMENTO NO FINAL) ━━━ */}
      <OpenComandasSection
        isAdmin={isAdmin}
        isReception={isReception}
        currentBarberId={resolvedBarberId}
        activeBarberFilter={activeBarberFilter}
        refreshSignal={comandasRefreshSignal}
        onOpenNewComanda={() => setIsModalOpen(true)}
        onChanged={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      {/* LISTA DE ATENDIMENTOS DO DIA */}
      <div id="atendimentos-do-dia" className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl space-y-5">
        <div className="flex justify-between items-center pb-4 border-b border-white/5">
          <div>
            <h3 className="text-xl font-serif text-white">
              Atendimentos do Dia • {selectedDate.split("-").reverse().join("/")}
            </h3>
            <p className="text-xs text-gray-400 font-light mt-0.5">
              {activeBarberFilter === "all"
                ? "Todos os barbeiros da Unidade Matriz"
                : getBarberById(activeBarberFilter).name}
            </p>
          </div>
          <span className="text-xs text-[#DFBA73] font-mono">
            {dashboardData.appointments?.length || 0} registros
          </span>
        </div>

        {dashboardData.appointments?.length === 0 ? (
          <div className="py-16 text-center text-gray-500 italic font-light">
            Nenhum atendimento registrado para esta data.
          </div>
        ) : (
          <div className="grid gap-3.5">
            {dashboardData.appointments.map((apt: any) => {
              const aptTime = getDisplayTime(apt.date);
              const barberAttendant = getBarberById(apt.barberId);
              const split = computeAppointmentSplit(apt, Boolean(barberAttendant.isOwner));
              const pct = Math.round(split.rate * 100);

              return (
                <div
                  key={apt.id}
                  className={`flex flex-col md:flex-row md:items-center justify-between p-4 sm:p-5 bg-white/[0.02] border rounded-2xl transition-all gap-4 overflow-hidden ${
                    apt.status === "CANCELLED"
                      ? "border-red-500/20 opacity-50"
                      : "border-white/5 hover:border-[#DFBA73]/40"
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-16 rounded-2xl bg-[#050608] border border-[#DFBA73]/30 flex flex-col items-center justify-center font-mono shrink-0 shadow-md">
                      <span className="text-[9px] text-gray-500 font-light">HORA</span>
                      <span className="text-sm font-bold text-[#F5D799]">{aptTime}</span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-white font-medium text-base sm:text-lg truncate">
                          {apt.user?.name || "Cliente"}
                        </h4>
                        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-medium bg-[#DFBA73]/15 border border-[#DFBA73]/30 text-[#DFBA73] shrink-0 font-mono">
                          ✂️ {barberAttendant.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-1 flex-wrap">
                        <span className="text-gray-200 font-medium">{apt.service?.name}</span>
                        {!isReception && (
                          <>
                            <span>•</span>
                            <span className="text-white font-mono font-bold">R$ {split.gross.toFixed(2)}</span>
                            <span>•</span>
                            <span className="text-[#DFBA73] font-mono font-semibold">
                              {barberAttendant.isOwner
                                ? `Atendimento Gestor: R$ ${split.gross.toFixed(2)}`
                                : `Comissão ${pct}%${split.hasChemical ? " (Química)" : ""}: R$ ${split.barberShare.toFixed(2)}`}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                        whatsapp: {apt.user?.phone || "Não informado"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <span
                      className={`text-[10px] font-mono uppercase font-bold tracking-wider px-3 py-1 rounded-xl border ${
                        apt.status === "COMPLETED"
                          ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                          : apt.status === "CANCELLED"
                          ? "border-red-500/30 text-red-400 bg-red-500/10"
                          : "border-[#DFBA73]/30 text-[#F5D799] bg-[#DFBA73]/10"
                      }`}
                    >
                      {apt.status === "COMPLETED"
                        ? "CONCLUÍDO"
                        : apt.status === "CANCELLED"
                        ? "CANCELADO"
                        : apt.status === "PENDING"
                        ? "PENDENTE"
                        : "CONFIRMADO"}
                    </span>

                    {!isReception && apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => setExtraServiceApt(apt)}
                        className="px-3 py-1.5 rounded-xl bg-[#DFBA73]/15 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/30 text-xs font-mono font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Adicionar serviço extra neste atendimento"
                      >
                        <Plus className="w-3.5 h-3.5" /> Serviço Extra
                      </button>
                    )}

                    {!isReception && apt.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductSaleApt(apt);
                          setIsProductSaleOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-400 text-sky-300 hover:text-black border border-sky-500/30 text-xs font-mono font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Vender produto/bebida para este cliente atendido"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" /> Produto
                      </button>
                    )}

                    {apt.status === "PENDING" && (
                      <button
                        onClick={() => updateStatus(apt.id, "CONFIRMED")}
                        className="px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 hover:bg-sky-400 hover:text-black text-xs font-semibold transition-all cursor-pointer"
                      >
                        Confirmar
                      </button>
                    )}

                    {apt.status !== "COMPLETED" && apt.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => handleOpenComandaFromAppointment(apt)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/35 text-xs font-mono font-bold transition-all flex items-center gap-1 cursor-pointer"
                        title="Abrir comanda para lançar bebidas/produtos e fechar tudo no final"
                      >
                        <Receipt className="w-3.5 h-3.5" /> Comanda
                      </button>
                    )}

                    {apt.status !== "COMPLETED" && apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => updateStatus(apt.id, "COMPLETED")}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black text-xs font-semibold transition-all cursor-pointer"
                      >
                        Concluir
                      </button>
                    )}

                    {apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => openCancelModal(apt)}
                        className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500 hover:text-white border border-red-500/30 text-red-300 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        CANCELAR
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAIS */}
      <WalkInModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isAdmin={isAdmin}
        canSelectAnyBarber={isAdmin || isReception}
        hideFinancials={isReception}
        currentBarberId={resolvedBarberId}
        defaultDate={selectedDate}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      <ProductSaleModal
        isOpen={isProductSaleOpen}
        onClose={() => {
          setIsProductSaleOpen(false);
          setProductSaleApt(null);
        }}
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        defaultBarberId={
          isAdmin && activeBarberFilter !== "all" ? activeBarberFilter : resolvedBarberId
        }
        defaultDate={selectedDate}
        dayAppointments={dashboardData?.appointments || []}
        preselectedAppointment={productSaleApt}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
        }}
      />

      <ExtraServiceModal
        appointment={extraServiceApt}
        onClose={() => setExtraServiceApt(null)}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      <ProductSaleModal
        isOpen={isProductSaleOpen}
        onClose={() => {
          setIsProductSaleOpen(false);
          setProductSaleApt(null);
        }}
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        defaultBarberId={
          isAdmin && activeBarberFilter !== "all" ? activeBarberFilter : resolvedBarberId
        }
        defaultDate={selectedDate}
        dayAppointments={dashboardData?.appointments || []}
        preselectedAppointment={productSaleApt}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
        }}
      />

      <ExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        selectedDate={selectedDate}
        selectedMonth={selectedDate.slice(0, 7)}
        defaultCategory={
          isAdmin && (activeBarberFilter === "all" || isOwnerBarberId(activeBarberFilter))
            ? "FIXA"
            : "VALE"
        }
        defaultBarberId={
          isAdmin
            ? activeBarberFilter !== "all"
              ? activeBarberFilter
              : "barbeiro-eric"
            : resolvedBarberId
        }
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      <ProductSaleModal
        isOpen={isProductSaleOpen}
        onClose={() => {
          setIsProductSaleOpen(false);
          setProductSaleApt(null);
        }}
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        defaultBarberId={
          isAdmin && activeBarberFilter !== "all" ? activeBarberFilter : resolvedBarberId
        }
        defaultDate={selectedDate}
        dayAppointments={dashboardData?.appointments || []}
        preselectedAppointment={productSaleApt}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchDashboard();
        }}
      />

      {isAdmin && (
        <TipModal
          isOpen={isTipModalOpen}
          onClose={() => setIsTipModalOpen(false)}
          selectedDate={selectedDate}
          onSuccess={(msg) => {
            setToastMessage(msg);
            fetchDashboard();
          }}
        />
      )}

      <AnimatePresence>
        {cancellingApt && (
          <CenterModalPortal onBackdropClick={() => setCancellingApt(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto bg-[#080A0E] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
            >
              <button
                onClick={() => setCancellingApt(null)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-xl font-serif text-white mb-2">Cancelar Atendimento</h3>
              <p className="text-xs text-gray-400 mb-4">
                Cliente: <strong className="text-white">{cancellingApt.user?.name || "Cliente"}</strong>
              </p>

              <div className="space-y-4">
                <textarea
                  rows={4}
                  value={customCancelMsg}
                  onChange={(e) => setCustomCancelMsg(e.target.value)}
                  className="w-full bg-[#050608] border border-white/10 rounded-xl p-3 text-white text-xs outline-none focus:border-red-500 resize-none font-sans"
                />

                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleConfirmCancelWithWhatsApp(true)}
                    disabled={isProcessingCancel}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase font-mono tracking-wider text-xs py-3 rounded-xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Confirmar & Notificar no WhatsApp</span>
                  </button>

                  <button
                    onClick={() => handleConfirmCancelWithWhatsApp(false)}
                    disabled={isProcessingCancel}
                    className="w-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white font-mono text-xs uppercase py-2 rounded-xl transition-all"
                  >
                    Cancelar Apenas no Sistema
                  </button>
                </div>
              </div>
            </motion.div>
          </CenterModalPortal>
        )}
      </AnimatePresence>
    </div>
  );
}
