"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  CheckCircle,
  User,
  Plus,
  X,
  Phone,
  MessageCircle,
  Shield,
  Edit3,
  AlertCircle,
  Check,
  Power,
  CheckCircle2,
  Coffee,
  Scissors,
  ShoppingBag,
  Receipt,
} from "lucide-react";
import { useState, useEffect } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { BARBERS, BarberData, OWNER_BARBER_ID, getBarberById, isOwnerBarberId, computeAppointmentSplit } from "@/lib/barbers";
import { OFFICIAL_SERVICES, ServiceItem, buildCombinedService, resolveServiceIdsFromAppointment } from "@/lib/services";
import { getDisplayTime } from "@/lib/timezone";
import { checkDayStatus } from "@/lib/holidays";
import { getOperatingHoursForDate, WEEKDAY_HOURS } from "@/lib/scheduling";
import { ExtraServiceModal } from "@/components/ExtraServiceModal";
import ProductSaleModal, { PreselectedAppointmentRef } from "@/components/ProductSaleModal";
import OpenComandasSection from "@/components/OpenComandasSection";
import WalkInModal from "@/components/WalkInModal";
import { CenterModalPortal } from "@/components/CenterModalPortal";

export default function AgendaPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || "ADMIN";
  const userEmail = session?.user?.email?.toLowerCase();
  const userBarberId = (session?.user as any)?.barberId as string | undefined;
  const isReception = userRole === "RECEPTION";
  const isEmployee =
    !isReception &&
    (userRole === "BARBER" || (Boolean(userBarberId) && !isOwnerBarberId(userBarberId)));
  const isAdmin = !isReception && !isEmployee && userRole === "ADMIN";
  const resolvedBarberId = isEmployee
    ? (userBarberId && BARBERS.some((b) => b.id === userBarberId) ? userBarberId : BARBERS[1].id)
    : OWNER_BARBER_ID;
  const currentUserBarber = getBarberById(resolvedBarberId);

  const [appointments, setAppointments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  });
  const [selectedBarberFilter, setSelectedBarberFilter] = useState<string>(() => (isEmployee ? resolvedBarberId : "all"));

  // Barbeiro selecionado para controle de almoço & expediente
  const [controlledBarberId, setControlledBarberId] = useState<string>(() => resolvedBarberId);

  useEffect(() => {
    if (isEmployee) {
      setSelectedBarberFilter(resolvedBarberId);
      setControlledBarberId(resolvedBarberId);
      setNewBarberId(resolvedBarberId);
    }
  }, [isEmployee, resolvedBarberId]);

  // Disponibilidade do Gestor (Pedro Figueira) ou individual do barbeiro no site
  const [isOwnerAvailable, setIsOwnerAvailable] = useState(true);
  const [lunchBreak, setLunchBreak] = useState<string | null>(null);
  const [defaultLunchBreak, setDefaultLunchBreak] = useState<string | null>(null);
  const [isLunchBreakFixed, setIsLunchBreakFixed] = useState<boolean>(false);
  const [hasLunchDateOverride, setHasLunchDateOverride] = useState<boolean>(false);
  const [lunchBreakScope, setLunchBreakScope] = useState<"default" | "date">("default");
  const [earlyClosing, setEarlyClosing] = useState<string>("19:00");
  const [upcomingDaysOff, setUpcomingDaysOff] = useState<string[]>([]);
  const [futureOffStartDate, setFutureOffStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [futureOffEndDate, setFutureOffEndDate] = useState<string>("");
  const [isSavingFutureOff, setIsSavingFutureOff] = useState(false);

  const [isSavingLunch, setIsSavingLunch] = useState(false);
  const [isTogglingOwner, setIsTogglingOwner] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 5000);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Modal Novo Agendamento (Balcão / Manual)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newServiceIds, setNewServiceIds] = useState<string[]>([OFFICIAL_SERVICES[0].id]);
  const toggleNewService = (id: string) => {
    setNewServiceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };
  const [newBarberId, setNewBarberId] = useState<string>(OWNER_BARBER_ID);
  const [newTime, setNewTime] = useState("10:00");
  const [modalAvailableTimes, setModalAvailableTimes] = useState<string[]>([]);
  const [isLoadingModalTimes, setIsLoadingModalTimes] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createErrorMsg, setCreateErrorMsg] = useState("");

  // Modal Serviço Extra e Venda de Produto / Comanda
  const [extraServiceApt, setExtraServiceApt] = useState<any | null>(null);
  const [isProductSaleOpen, setIsProductSaleOpen] = useState(false);
  const [productSaleApt, setProductSaleApt] = useState<PreselectedAppointmentRef | null>(null);
  const [isComandaModalOpen, setIsComandaModalOpen] = useState(false);
  const [comandasRefreshSignal, setComandasRefreshSignal] = useState(0);

  // Carrega todos os horários da data para o modal de Balcão/Manual (sem travar nem ocultar horários)
  useEffect(() => {
    if (!isModalOpen || !selectedDate) return;
    setIsLoadingModalTimes(false);
    const operating = getOperatingHoursForDate(selectedDate);
    const allSlots = operating.length > 0 ? operating : WEEKDAY_HOURS;
    setModalAvailableTimes(allSlots);
    const nowTime = new Date().toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
    const defaultSlot =
      selectedDate === todayStr
        ? allSlots.find((s) => s > nowTime) || allSlots[allSlots.length - 1] || "10:00"
        : allSlots[0] || "10:00";
    setNewTime((prev) => (prev && allSlots.includes(prev) ? prev : defaultSlot));
  }, [isModalOpen, selectedDate]);

  // Modal Alterar / Editar Agendamento
  const [editingApt, setEditingApt] = useState<any | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editBarberId, setEditBarberId] = useState<string>(OWNER_BARBER_ID);
  const [editServiceId, setEditServiceId] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editSuccessMsg, setEditSuccessMsg] = useState("");
  const [editErrorMsg, setEditErrorMsg] = useState("");

  // Modal de Cancelamento por Imprevisto com Notificação WhatsApp
  const [cancellingApt, setCancellingApt] = useState<any | null>(null);
  const [cancelReasonPreset, setCancelReasonPreset] = useState<"imprevisto" | "ajuste" | "cliente">("imprevisto");
  const [customCancelMsg, setCustomCancelMsg] = useState("");
  const [isProcessingCancel, setIsProcessingCancel] = useState(false);

  const getCancelMessage = (apt: any, preset: "imprevisto" | "ajuste" | "cliente") => {
    const barberName = getBarberById(apt.barberId).name.split(" ")[0];
    const aptTime = getDisplayTime(apt.date);
    const aptDate = apt.date ? apt.date.substring(0, 10).split("-").reverse().join("/") : selectedDate.split("-").reverse().join("/");
    const clientName = apt.user?.name || "Cliente";

    if (preset === "imprevisto") {
      return `Olá, ${clientName}! Sou o ${barberName} da Pedro Figueira Barbearia (Unidade Matriz). Tive um imprevisto urgente hoje e precisei cancelar o seu horário das ${aptTime} (${aptDate}). Peço sinceras desculpas pelo ocorrido! Poderíamos reagendar para um outro horário ou dia que fique bom para você?`;
    } else if (preset === "ajuste") {
      return `Olá, ${clientName}! Informamos que seu horário das ${aptTime} (${aptDate}) na Pedro Figueira Barbearia (Unidade Matriz) precisou ser cancelado para ajuste da nossa escala de atendimento. O horário já está liberado caso queira remarcar pelo site ou por aqui!`;
    } else {
      return `Olá, ${clientName}! Confirmamos o cancelamento do seu agendamento na Pedro Figueira Barbearia (Unidade Matriz) para o dia ${aptDate} às ${aptTime}. Estamos à disposição para quando desejar agendar um novo atendimento!`;
    }
  };

  const openCancelModal = (apt: any) => {
    setCancellingApt(apt);
    setCancelReasonPreset("imprevisto");
    setCustomCancelMsg(getCancelMessage(apt, "imprevisto"));
  };

  const handleChangeCancelPreset = (preset: "imprevisto" | "ajuste" | "cliente") => {
    setCancelReasonPreset(preset);
    if (cancellingApt) {
      setCustomCancelMsg(getCancelMessage(cancellingApt, preset));
    }
  };

  const handleConfirmCancelWithWhatsApp = async (openWhatsApp: boolean = true) => {
    if (!cancellingApt) return;
    setIsProcessingCancel(true);
    try {
      await updateStatus(cancellingApt.id, "CANCELLED");

      const phoneDigits = (cancellingApt.user?.phone || "").replace(/\D/g, "");
      if (phoneDigits && openWhatsApp) {
        const cleanPhone = phoneDigits.startsWith("55") ? phoneDigits : `55${phoneDigits}`;
        const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(customCancelMsg)}`;
        window.open(whatsappUrl, "_blank");
      }
      setCancellingApt(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessingCancel(false);
    }
  };

  // Carrega status de disponibilidade do barbeiro para a data selecionada
  useEffect(() => {
    fetch(`/api/barbers?date=${selectedDate}&t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.barbers || [];
        const studioOwner = list.find((b: any) =>
          isEmployee ? b.id === resolvedBarberId : isOwnerBarberId(b.id)
        );
        if (studioOwner) {
          setIsOwnerAvailable(studioOwner.isAvailable !== false);
        }

        const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
        const target = list.find((b: any) => b.id === targetBarberId || (!isEmployee && isOwnerBarberId(targetBarberId) && isOwnerBarberId(b.id)));
        if (target) {
          setEarlyClosing(target.earlyClosingTime || "19:00");
          setLunchBreak(target.lunchBreakTime || null);
          setDefaultLunchBreak(target.defaultLunchBreakTime || null);
          setIsLunchBreakFixed(Boolean(target.isLunchBreakFixed));
          setHasLunchDateOverride(Boolean(target.hasLunchDateOverride));
          setLunchBreakScope(target.hasLunchDateOverride ? "date" : "default");
          setUpcomingDaysOff(Array.isArray(target.upcomingDaysOff) ? target.upcomingDaysOff : []);
        }
      })
      .catch(() => {});
  }, [selectedDate, controlledBarberId, isEmployee, resolvedBarberId]);

  const toggleOwnerAvailability = async (overrideBarberId?: string) => {
    setIsTogglingOwner(true);
    const targetBarberId = overrideBarberId || resolvedBarberId;
    const targetBarber = getBarberById(targetBarberId);
    const newStatus = !isOwnerAvailable;
    const formattedDate = selectedDate.split("-").reverse().join("/");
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
        const data = await res.json();
        if (targetBarberId === resolvedBarberId) {
          setIsOwnerAvailable(newStatus);
        }
        if (Array.isArray(data?.upcomingDaysOff) && targetBarberId === (isEmployee ? resolvedBarberId : controlledBarberId)) {
          setUpcomingDaysOff(data.upcomingDaysOff);
        }
        if (isEmployee) {
          setToastMessage(
            newStatus
              ? `${currentUserBarber.name} agora está DISPONÍVEL NO SITE em ${formattedDate}.`
              : `${currentUserBarber.name} agora está EM FOLGA (NÃO ATENDERÁ) em ${formattedDate}. Os demais barbeiros da Matriz permanecem disponíveis.`
          );
        } else {
          setToastMessage(
            newStatus
              ? `${targetBarber.name}${targetBarber.isOwner ? " (Gestor)" : ""} agora está DISPONÍVEL NO SITE em ${formattedDate}.`
              : `${targetBarber.name}${targetBarber.isOwner ? " (Gestor)" : ""} agora está EM FOLGA (OCULTO NO SITE) em ${formattedDate}.`
          );
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsTogglingOwner(false);
    }
  };

  const handleScheduleFutureOff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!futureOffStartDate) return;
    setIsSavingFutureOff(true);

    const start = new Date(`${futureOffStartDate}T12:00:00`);
    const end = futureOffEndDate && futureOffEndDate >= futureOffStartDate
      ? new Date(`${futureOffEndDate}T12:00:00`)
      : start;

    const datesList: string[] = [];
    const cursor = new Date(start);
    while (cursor <= end && datesList.length < 31) {
      datesList.push(cursor.toISOString().slice(0, 10));
      cursor.setDate(cursor.getDate() + 1);
    }

    const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
    const targetBarber = getBarberById(targetBarberId);

    try {
      const res = await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: targetBarberId,
          isAvailable: false,
          date: datesList[0],
          dates: datesList,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.upcomingDaysOff)) {
          setUpcomingDaysOff(data.upcomingDaysOff);
        }
        if (targetBarberId === resolvedBarberId && datesList.includes(selectedDate)) {
          setIsOwnerAvailable(false);
        }
        setFutureOffEndDate("");
        setToastMessage(
          datesList.length > 1
            ? `Folga futura agendada para ${targetBarber.name} (${datesList.length} dias)!`
            : `Folga futura agendada para ${targetBarber.name} em ${datesList[0].split("-").reverse().join("/")}.`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingFutureOff(false);
    }
  };

  const handleCancelFutureOff = async (dateToCancel: string) => {
    setIsSavingFutureOff(true);
    const targetBarberId = isEmployee ? resolvedBarberId : controlledBarberId;
    const targetBarber = getBarberById(targetBarberId);
    try {
      const res = await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: targetBarberId,
          isAvailable: true,
          date: dateToCancel,
          dates: [dateToCancel],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.upcomingDaysOff)) {
          setUpcomingDaysOff(data.upcomingDaysOff);
        } else {
          setUpcomingDaysOff((prev) => prev.filter((d) => d !== dateToCancel));
        }
        if (targetBarberId === resolvedBarberId && dateToCancel === selectedDate) {
          setIsOwnerAvailable(true);
        }
        setToastMessage(
          `Folga de ${dateToCancel.split("-").reverse().join("/")} cancelada para ${targetBarber.name}.`
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSavingFutureOff(false);
    }
  };

  const handleSetLunchBreak = async (time: string | null, scope: "default" | "date" = lunchBreakScope) => {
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
        setLunchBreak(data.lunchBreakTime || null);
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

  const handleSetEarlyClosing = async (time: string) => {
    setEarlyClosing(time);
    try {
      await fetch("/api/barbers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          barberId: controlledBarberId,
          date: selectedDate,
          earlyClosingTime: time === "19:00" ? null : time,
        }),
      });
      setToastMessage(`Horário de encerramento ajustado para ${time} no dia selecionado (${getBarberById(controlledBarberId).name}).`);
    } catch (e) {
      console.error(e);
    }
  };

  // Carrega agendamentos
  const fetchAgenda = async () => {
    setLoading(true);
    try {
      const barberParam = isAdmin && selectedBarberFilter !== "all" ? `&barberId=${selectedBarberFilter}` : "";
      const res = await fetch(`/api/dashboard?date=${selectedDate}${barberParam}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setAppointments(data.appointments || []);
      }
    } catch (error) {
      console.error("Erro ao carregar agenda:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgenda();
  }, [selectedDate, selectedBarberFilter]);

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) fetchAgenda();
    } catch (e) {}
  };

  // Aprovação / Recusa de Reagendamento solicitado pelo cliente
  const handleApproveReschedule = async (apt: any) => {
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: apt.id,
          action: "APPROVE_RESCHEDULE",
          requestedDate: apt.requestedDate,
        }),
      });
      if (res.ok) {
        setToastMessage("Reagendamento aprovado com sucesso!");
        fetchAgenda();
        if (apt.user?.phone) {
          const barberName = getBarberById(apt.barberId).name;
          const newDateFormatted = apt.requestedDate ? apt.requestedDate.substring(0, 10).split("-").reverse().join("/") : "";
          const newTimeFormatted = apt.requestedDate ? getDisplayTime(apt.requestedDate) : "";
          const msg = `Olá, ${apt.user.name}! Aqui é o ${barberName} da Pedro Figueira Barbearia (Unidade Matriz). Sua solicitação de reagendamento para o dia ${newDateFormatted} às ${newTimeFormatted} foi APROVADA com sucesso! Seu horário já está garantido. Te aguardo na barbearia!`;
          const digits = apt.user.phone.replace(/\D/g, "");
          const clean = digits.startsWith("55") ? digits : `55${digits}`;
          window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, "_blank");
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleRejectReschedule = async (apt: any) => {
    if (!confirm("Deseja recusar esta solicitação de reagendamento? O horário original será mantido.")) return;
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: apt.id, action: "REJECT_RESCHEDULE" }),
      });
      if (res.ok) {
        setToastMessage("Solicitação de reagendamento recusada. Horário original mantido.");
        fetchAgenda();
        if (apt.user?.phone) {
          const barberName = getBarberById(apt.barberId).name;
          const originalDate = apt.date ? apt.date.substring(0, 10).split("-").reverse().join("/") : "";
          const originalTime = getDisplayTime(apt.date);
          const msg = `Olá, ${apt.user.name}! Aqui é o ${barberName} da Pedro Figueira Barbearia (Unidade Matriz). Infelizmente não consegui liberar o novo horário solicitado para reagendamento. Seu horário original para o dia ${originalDate} às ${originalTime} continua ATIVO e confirmado! Se precisar de outro dia, me avise por aqui!`;
          const digits = apt.user.phone.replace(/\D/g, "");
          const clean = digits.startsWith("55") ? digits : `55${digits}`;
          window.open(`https://wa.me/${clean}?text=${encodeURIComponent(msg)}`, "_blank");
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  const openEditModal = (apt: any) => {
    setEditingApt(apt);
    const dayStr = apt.date ? apt.date.substring(0, 10) : selectedDate;
    setEditDate(dayStr);
    setEditTime(getDisplayTime(apt.date));
    setEditBarberId(apt.barberId || OWNER_BARBER_ID);
    setEditServiceId(apt.service?.id || OFFICIAL_SERVICES[0].id);
    setEditSuccessMsg("");
    setEditErrorMsg("");
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApt) return;

    setIsSavingEdit(true);
    setEditErrorMsg("");

    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingApt.id,
          date: editDate,
          time: editTime,
          barberId: editBarberId,
          serviceId: editServiceId,
          status: "CONFIRMED",
        }),
      });

      if (res.ok) {
        setEditSuccessMsg("Horário alterado com sucesso!");
        fetchAgenda();
        setTimeout(() => {
          setEditingApt(null);
        }, 1200);
      } else {
        const data = await res.json();
        setEditErrorMsg(data.error || "Erro ao salvar alterações.");
      }
    } catch (err: any) {
      setEditErrorMsg("Erro de comunicação ao salvar.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTime) {
      setCreateErrorMsg("Selecione o horário do atendimento.");
      return;
    }
    if (newServiceIds.length === 0) {
      setCreateErrorMsg("Selecione pelo menos 1 serviço.");
      return;
    }
    setIsSubmitting(true);
    setCreateErrorMsg("");

    const fullDate = `${selectedDate}T${newTime}:00-03:00`;
    const combinedNewService = buildCombinedService(newServiceIds);

    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: combinedNewService.id,
          serviceIds: newServiceIds,
          barberId: newBarberId || OWNER_BARBER_ID,
          date: fullDate,
          clientName: newClientName.trim() || "Cliente Balcão",
          clientEmail: newClientEmail.trim().toLowerCase() || null,
          clientPhone: newClientPhone.trim(),
          isWalkIn: true,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setNewClientName("");
        setNewClientEmail("");
        setNewClientPhone("");
        fetchAgenda();
        setToastMessage(`Atendimento das ${newTime} lançado no balcão (sem travar a agenda)!`);
      } else {
        const data = await res.json();
        setCreateErrorMsg(data.error || "Erro ao agendar.");
      }
    } catch (e) {
      setCreateErrorMsg("Erro de conexão ao criar agendamento.");
    } finally {
      setIsSubmitting(false);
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
        setToastMessage(data.message || "Comanda aberta para este atendimento!");
        setComandasRefreshSignal((n) => n + 1);
      } else {
        setToastMessage(data.error || "Não foi possível abrir comanda.");
      }
    } catch {
      setToastMessage("Erro de conexão ao abrir comanda.");
    }
  };

  const currentControlledBarber = BARBERS.find((b) => b.id === controlledBarberId) || BARBERS[0];
  const pendingRequests = appointments.filter(
    (a) => a.status === "RESCHEDULE_REQUESTED" || a.status === "CANCEL_REQUESTED"
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-16">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-20 right-4 z-50 md:bottom-6 md:right-6 bg-[#0B0E14]/95 border border-[#DFBA73]/50 text-[#F5D799] px-4 py-3 rounded-2xl shadow-2xl backdrop-blur-xl text-xs font-mono flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER — PEDRO FIGUEIRA BARBEARIA UNIDADE MATRIZ */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase tracking-widest px-3 py-1 rounded-full flex items-center gap-1.5 font-mono shadow-lg shadow-[#DFBA73]/20">
              <Shield className="w-3 h-3" /> {isAdmin ? "AGENDA ADMINISTRATIVA DO GESTOR" : "MINHA AGENDA DE ATENDIMENTOS"}
            </span>
          </div>
          <h2 className="text-3xl md:text-4xl font-serif text-white tracking-tight">
            {isAdmin || isReception ? (
              <>
                Agenda Geral da <span className="text-[#F5D799] italic">Barbearia</span>
              </>
            ) : (
              <>
                Minha Agenda de <span className="text-[#F5D799] italic">Atendimentos</span>
              </>
            )}
          </h2>
          <p className="text-xs text-gray-400 mt-1 font-light">
            {isAdmin
              ? "Visualize e gerencie a distribuição de horários entre todos os barbeiros."
              : isReception
              ? "Visualize a agenda completa da barbearia, confirme horários e lance atendimentos de balcão."
              : "Visualize seus horários, organize seu almoço e defina seus dias de folga no calendário."}
          </p>
        </div>

        {/* CONTROLES: FILTRO DE BARBEIRO + DATA + NOVO AGENDAMENTO */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Pills */}
          {isAdmin || isReception ? (
            <div className="flex items-center flex-wrap gap-1 bg-[#080A0E] border border-white/10 rounded-2xl p-1">
              <button
                onClick={() => setSelectedBarberFilter("all")}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  selectedBarberFilter === "all"
                    ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-md shadow-[#DFBA73]/25"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Todos
              </button>
              {BARBERS.map((barber) => (
                <button
                  key={barber.id}
                  onClick={() => setSelectedBarberFilter(barber.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                    selectedBarberFilter === barber.id
                      ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-md shadow-[#DFBA73]/25"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {barber.name.split(" ")[0]}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center bg-[#080A0E] border border-white/10 rounded-2xl px-3.5 py-1.5">
              <span className="text-xs font-mono font-bold text-[#DFBA73]">✂️ {currentUserBarber.name}</span>
            </div>
          )}

          {/* Date Picker */}
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-[#080A0E] border border-white/10 rounded-2xl px-4 py-2 text-white text-xs font-mono focus:outline-none focus:border-[#DFBA73] transition-colors [&::-webkit-calendar-picker-indicator]:invert cursor-pointer"
          />

          {/* Novo Agendamento Button */}
          <button
            onClick={() => {
              setCreateErrorMsg("");
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold rounded-2xl text-xs uppercase font-mono tracking-wider transition-all flex items-center gap-1.5 shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> NOVO AGENDAMENTO
          </button>

          {!isReception && (
            <button
              type="button"
              onClick={() => {
                setProductSaleApt(null);
                setIsProductSaleOpen(true);
              }}
              className="px-4 py-2 bg-white/5 hover:bg-[#DFBA73] text-[#F5D799] hover:text-black border border-[#DFBA73]/40 font-bold rounded-2xl text-xs uppercase font-mono tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" /> VENDER PRODUTO
            </button>
          )}
        </div>
      </div>

      {/* CARD 1 & CARD 2: STATUS DA MATRIZ & CONTROLE DE ALMOÇO/FOLGA (OCULTO PARA RECEPÇÃO) */}
      {!isReception && (
      <>
      <div className="bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 space-y-5 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden border-2 border-[#DFBA73] shrink-0 shadow-md">
              <Image
                src={currentUserBarber.avatar}
                alt={currentUserBarber.name}
                fill
                className="object-cover object-top"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#DFBA73]">
                  {isAdmin ? "STATUS DA UNIDADE MATRIZ (ABERTA OU FECHADA)" : "CONTROLE DE FOLGA INDIVIDUAL"}
                </span>
              </div>
              <h4 className="text-lg font-serif font-bold text-white mt-0.5">
                {isAdmin
                  ? `Agenda Aberta ou Fechada (${currentUserBarber.name})`
                  : `Minha Folga / Disponibilidade no Site (${currentUserBarber.name})`}
              </h4>
              <p className="text-xs text-gray-400 font-light mt-0.5">
                {isAdmin
                  ? (isOwnerAvailable
                      ? "Matriz Aberta: Sua agenda está disponível para receber agendamentos online normalmente."
                      : "Agenda Fechada: Sua agenda pessoal está bloqueada para a data selecionada acima.")
                  : (isOwnerAvailable
                      ? "Você está DISPONÍVEL no site para receber agendamentos na data selecionada acima."
                      : "Você marcou FOLGA para a data selecionada acima. Seu horário estará bloqueado no site, sem afetar os outros barbeiros da Matriz.")}
              </p>
            </div>
          </div>

          <button
            onClick={() => toggleOwnerAvailability()}
            disabled={isTogglingOwner}
            className={`px-5 py-3 rounded-2xl font-mono font-bold text-xs uppercase tracking-wider transition-all shrink-0 cursor-pointer border flex items-center gap-2 ${
              isOwnerAvailable
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                : "bg-red-500/20 border-red-500/30 text-red-300 hover:bg-red-500/30"
            }`}
          >
            <Power className="w-4 h-4" />
            <span>
              {isAdmin
                ? (isOwnerAvailable ? "Minha Agenda Aberta" : "Minha Agenda Fechada")
                : (isOwnerAvailable ? "🟢 DISPONÍVEL NO SITE" : "⏻ EM FOLGA NESTA DATA")}
            </span>
          </button>
        </div>

        {/* PROGRAMAR FOLGA FUTURA (Sem precisar esperar chegar o dia) */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#DFBA73] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Programar Folga Futura ({isEmployee ? currentUserBarber.name.split(" ")[0] : currentControlledBarber.name})
              </span>
              <p className="text-[11px] text-gray-400 font-light mt-0.5">
                Bloqueie dias futuros antecipadamente (sem precisar esperar chegar a data). {isAdmin ? "Selecione o barbeiro abaixo na aba de equipe ou aqui." : ""}
              </p>
            </div>

            <form onSubmit={handleScheduleFutureOff} className="flex flex-wrap items-end gap-2">
              {isAdmin && (
                <div>
                  <label className="block text-[9px] font-mono uppercase text-gray-400 mb-1">Profissional</label>
                  <select
                    value={controlledBarberId}
                    onChange={(e) => setControlledBarberId(e.target.value)}
                    className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono outline-none focus:border-[#DFBA73] cursor-pointer"
                  >
                    {BARBERS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[9px] font-mono uppercase text-gray-400 mb-1">Data da Folga</label>
                <input
                  type="date"
                  required
                  value={futureOffStartDate}
                  onChange={(e) => setFutureOffStartDate(e.target.value)}
                  className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono outline-none focus:border-[#DFBA73] [&::-webkit-calendar-picker-indicator]:invert cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-[9px] font-mono uppercase text-gray-400 mb-1">Até (opcional)</label>
                <input
                  type="date"
                  min={futureOffStartDate}
                  value={futureOffEndDate}
                  onChange={(e) => setFutureOffEndDate(e.target.value)}
                  className="bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono outline-none focus:border-[#DFBA73] [&::-webkit-calendar-picker-indicator]:invert cursor-pointer"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingFutureOff || !futureOffStartDate}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold font-mono text-xs uppercase tracking-wider hover:brightness-110 transition-all disabled:opacity-50 cursor-pointer"
              >
                {isSavingFutureOff ? "Salvando..." : "+ Agendar Folga"}
              </button>
            </form>
          </div>

          {upcomingDaysOff.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[10px] font-mono uppercase text-gray-400 mr-1">
                Folgas programadas:
              </span>
              {upcomingDaysOff.map((dStr) => (
                <span
                  key={dStr}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-red-500/15 border border-red-500/30 text-red-200 text-[11px] font-mono"
                >
                  <span>{dStr.split("-").reverse().join("/")}</span>
                  <button
                    type="button"
                    onClick={() => handleCancelFutureOff(dStr)}
                    disabled={isSavingFutureOff}
                    title="Cancelar folga desta data"
                    className="text-red-300 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CARD 2: CONTROLE INDIVIDUAL DE ALMOÇO & EXPEDIENTE */}
      <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 space-y-6 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold text-[#DFBA73] flex items-center gap-1.5">
                <Coffee className="w-3.5 h-3.5" /> {isAdmin ? "CONTROLE DE ALMOÇO & EXPEDIENTE DA EQUIPE" : "MEU INTERVALO DE ALMOÇO"}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-light mt-1">
              {isAdmin
                ? "Controle individual de intervalo de almoço e expediente para cada barbeiro da Unidade Matriz."
                : "Defina o horário da sua pausa para almoço para bloquear novos agendamentos neste intervalo."}
            </p>
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-3">
              {/* Profissional Selection Chips */}
              <div className="flex items-center flex-wrap gap-1 bg-[#050608] border border-white/10 rounded-2xl p-1">
                {BARBERS.map((barber) => (
                  <button
                    key={barber.id}
                    onClick={() => setControlledBarberId(barber.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      controlledBarberId === barber.id
                        ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-md shadow-[#DFBA73]/25"
                        : "text-gray-400 hover:text-white"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${controlledBarberId === barber.id ? "bg-black" : barber.isOwner ? "bg-[#DFBA73]" : "bg-emerald-400"}`} />
                    <span>{barber.name.split(" ")[0]}</span>
                  </button>
                ))}
              </div>

              {/* Fechar Só Hoje */}
              <button
                onClick={() => toggleOwnerAvailability(controlledBarberId)}
                className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-mono text-xs font-semibold cursor-pointer"
              >
                Folga Hoje ({currentControlledBarber.name.split(" ")[0]})
              </button>

              {/* Sair antes */}
              <div className="flex items-center gap-1.5 bg-[#050608] border border-white/10 rounded-xl px-3 py-1.5">
                <span className="text-[11px] text-gray-400 font-mono">Sair antes:</span>
                <select
                  value={earlyClosing}
                  onChange={(e) => handleSetEarlyClosing(e.target.value)}
                  className="bg-transparent text-white text-xs font-mono outline-none cursor-pointer"
                >
                  <option value="19:00" className="bg-[#080A0E] text-white">Normal (19h)</option>
                  <option value="18:00" className="bg-[#080A0E] text-white">18:00</option>
                  <option value="17:00" className="bg-[#080A0E] text-white">17:00</option>
                  <option value="16:00" className="bg-[#080A0E] text-white">16:00</option>
                  <option value="15:00" className="bg-[#080A0E] text-white">15:00</option>
                  <option value="14:00" className="bg-[#080A0E] text-white">14:00</option>
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Sub-card: Pausa para Almoço */}
        <div className="bg-[#050608] border border-white/5 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#DFBA73] shrink-0 shadow-md">
                <Image
                  src={currentControlledBarber.avatar}
                  alt={currentControlledBarber.name}
                  fill
                  className="object-cover object-top"
                />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h5 className="text-sm font-serif font-bold text-white">Pausa para Almoço</h5>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#DFBA73]/20 text-[#F5D799] border border-[#DFBA73]/30">
                    {currentControlledBarber.name.toUpperCase()} {currentControlledBarber.isOwner ? "(GESTOR · 100%)" : "(40% A 50% / SERVIÇO)"}
                  </span>
                  <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${lunchBreak ? "bg-amber-500/20 text-amber-300 border border-amber-500/30" : "bg-white/5 text-gray-400"}`}>
                    {lunchBreak ? `PAUSA: ${lunchBreak}` : "SEM PAUSA CONFIGURADA"}
                  </span>
                </div>
                <p className="text-xs text-gray-400 font-light mt-0.5">
                  {lunchBreak
                    ? `Horário das ${lunchBreak} bloqueado para almoço na agenda de ${currentControlledBarber.name}.`
                    : `Nenhum horário bloqueado para almoço na agenda de ${currentControlledBarber.name}.`}
                </p>
              </div>
            </div>

            {/* Botões de Escopo */}
            <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-xl p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setLunchBreakScope("default")}
                className={`px-3 py-1 rounded-lg text-[10px] font-mono uppercase font-bold transition-all cursor-pointer ${
                  lunchBreakScope === "default"
                    ? "bg-[#DFBA73] text-black font-bold shadow"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Direto (Fixo)
              </button>
              <button
                type="button"
                onClick={() => setLunchBreakScope("date")}
                className={`px-3 py-1 rounded-lg text-[10px] font-mono uppercase font-bold transition-all cursor-pointer ${
                  lunchBreakScope === "date"
                    ? "bg-[#DFBA73] text-black font-bold shadow"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Só {selectedDate.split("-").reverse().slice(0, 2).join("/")}
              </button>
            </div>
          </div>

          {/* Botões de Seleção de Horário */}
          <div className="space-y-2 pt-2 border-t border-white/5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-gray-400 uppercase w-8">1h:</span>
              {["11:00", "12:00", "13:00", "14:00"].map((time) => (
                <button
                  key={time}
                  onClick={() => handleSetLunchBreak(lunchBreak === time ? null : time, lunchBreakScope)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer ${
                    lunchBreak === time
                      ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold shadow-md shadow-[#DFBA73]/25 border border-[#DFBA73]"
                      : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5"
                  }`}
                >
                  {time}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono text-gray-400 uppercase w-8">2h:</span>
              {["11h-13h", "12h-14h", "13h-15h"].map((time) => {
                const mappedTime = time === "11h-13h" ? "11:00-13:00" : time === "12h-14h" ? "12:00-14:00" : "13:00-15:00";
                return (
                  <button
                    key={time}
                    onClick={() => handleSetLunchBreak(lunchBreak === mappedTime ? null : mappedTime, lunchBreakScope)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all cursor-pointer ${
                      lunchBreak === mappedTime
                        ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold shadow-md shadow-[#DFBA73]/25 border border-[#DFBA73]"
                        : "bg-white/5 hover:bg-white/10 text-gray-300 border border-white/5"
                    }`}
                  >
                    {time}
                  </button>
                );
              })}

              {lunchBreak && (
                <button
                  onClick={() => handleSetLunchBreak(null, lunchBreakScope)}
                  className="px-3 py-1.5 rounded-xl text-xs font-mono text-red-400 hover:bg-red-500/10 border border-red-500/20 cursor-pointer ml-auto"
                >
                  Remover Pausa
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      {/* COMANDAS ABERTAS (CONSUMO + FECHAMENTO NO FINAL) */}
      <OpenComandasSection
        isAdmin={isAdmin}
        isReception={isReception}
        currentBarberId={resolvedBarberId}
        activeBarberFilter={isAdmin || isReception ? selectedBarberFilter : resolvedBarberId}
        refreshSignal={comandasRefreshSignal}
        onOpenNewComanda={() => setIsComandaModalOpen(true)}
        onChanged={(msg) => {
          setToastMessage(msg);
          fetchAgenda();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      {/* SEÇÃO DE SOLICITAÇÕES PENDENTES DE CLIENTES (REAGENDAMENTO / CANCELAMENTO) */}
      {pendingRequests.length > 0 && (
        <div className="bg-[#DFBA73]/10 border border-[#DFBA73]/30 rounded-3xl p-5 md:p-6 space-y-4 shadow-xl">
          <div className="flex items-center gap-2 text-[#DFBA73]">
            <AlertCircle className="w-5 h-5" />
            <h3 className="font-serif text-lg font-bold">
              Solicitações de Clientes Pendentes ({pendingRequests.length})
            </h3>
          </div>

          <div className="grid gap-3">
            {pendingRequests.map((apt) => {
              const isReschedule = apt.status === "RESCHEDULE_REQUESTED";
              const currentTime = getDisplayTime(apt.date);
              const requestedTime = apt.requestedDate ? getDisplayTime(apt.requestedDate) : "";
              const requestedDate = apt.requestedDate ? apt.requestedDate.substring(0, 10).split("-").reverse().join("/") : "";

              return (
                <div
                  key={apt.id}
                  className="p-4 bg-[#080A0E] border border-[#DFBA73]/30 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                          isReschedule
                            ? "bg-[#DFBA73]/20 text-[#F5D799] border border-[#DFBA73]/30"
                            : "bg-red-500/20 text-red-400 border border-red-500/30"
                        }`}
                      >
                        {isReschedule ? "📅 Solicitação de Reagendamento" : "❌ Solicitação de Cancelamento"}
                      </span>
                    </div>

                    <h4 className="text-white font-medium text-base">
                      {apt.user?.name || "Cliente"} — <span className="text-gray-400 text-sm">{apt.service?.name}</span>
                    </h4>

                    {isReschedule ? (
                      <p className="text-xs text-gray-300 mt-1">
                        Horário atual: <strong className="text-gray-400">{currentTime}</strong> → Novo horário solicitado:{" "}
                        <strong className="text-[#F5D799]">
                          {requestedDate || "Novo horário"} {requestedTime ? `às ${requestedTime}` : ""}
                        </strong>
                      </p>
                    ) : (
                      <p className="text-xs text-gray-300 mt-1">
                        Cliente solicitou cancelamento do horário das <strong className="text-red-300">{currentTime}</strong>.
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {isReschedule ? (
                      <>
                        <button
                          onClick={() => handleApproveReschedule(apt)}
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#F5D799] to-[#DFBA73] text-black font-bold text-xs uppercase tracking-wider hover:brightness-110 transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                        >
                          <Check className="w-3.5 h-3.5" /> Aprovar Reagendamento
                        </button>
                        <button
                          onClick={() => handleRejectReschedule(apt)}
                          className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 text-xs font-semibold cursor-pointer"
                        >
                          Recusar
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => updateStatus(apt.id, "CANCELLED")}
                        className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-xs uppercase tracking-wider hover:bg-red-500 hover:text-white transition-all cursor-pointer"
                      >
                        Confirmar Cancelamento
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CARD 3: LISTA DE HORÁRIOS DA AGENDA */}
      <div className="bg-[#080A0E] border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-md shadow-2xl space-y-5">
        <div className="flex justify-between items-center pb-4 border-b border-white/5">
          <span className="text-sm font-serif text-gray-300">
            {selectedDate.split("-").reverse().join("/")} • {appointments.length} horários marcados
          </span>
          <span className="text-xs text-gray-400 font-mono">
            {appointments.filter((a) => a.status === "COMPLETED").length} concluídos
          </span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-[#DFBA73] animate-pulse font-mono text-sm">
            Carregando agenda do estúdio...
          </div>
        ) : appointments.length === 0 ? (
          <div className="py-20 text-center text-gray-500 italic font-light">
            Nenhum atendimento agendado para esta data.
          </div>
        ) : (
          <div className="grid gap-3.5">
            {appointments.map((apt) => {
              const aptTime = getDisplayTime(apt.date);
              const split = computeAppointmentSplit(apt);
              const cutPrice = split.gross;
              const commissionValue = split.barberShare;
              const ratePct = Math.round(split.rate * 100);
              const barberAttendant = getBarberById(apt.barberId);
              const isEmp = !barberAttendant.isOwner;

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
                    {/* Time Pill (Padrão LAS) */}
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
                          ✂️ {barberAttendant.name.split(" ")[0]}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-gray-400 mt-1 flex-wrap">
                        <span className="text-gray-200 font-medium">{apt.service?.name}</span>
                        {!isReception && (
                          <>
                            <span>•</span>
                            <span className="text-white font-mono font-bold">R$ {cutPrice.toFixed(2)}</span>
                            <span>•</span>
                            <span className="text-[#DFBA73] font-mono font-semibold">
                              {isEmp
                                ? `Comissão ${barberAttendant.name.split(" ")[0]}: R$ ${commissionValue.toFixed(2)} (${ratePct}%${split.hasChemical ? " · Química" : ""})`
                                : `Atendimento Gestor (100%): R$ ${cutPrice.toFixed(2)}`}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-[11px] text-gray-500 font-mono mt-0.5">
                        whatsapp: {apt.user?.phone || "Não informado"}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3 shrink-0">
                    {/* Status Pill */}
                    <span
                      className={`text-[10px] font-mono uppercase font-bold tracking-wider px-3 py-1 rounded-xl border ${
                        apt.status === "COMPLETED"
                          ? "border-emerald-500/30 text-emerald-400 bg-emerald-500/10"
                          : apt.status === "CANCELLED"
                          ? "border-red-500/30 text-red-400 bg-red-500/10"
                          : apt.status === "RESCHEDULE_REQUESTED"
                          ? "border-[#DFBA73]/40 text-[#F5D799] bg-[#DFBA73]/15"
                          : apt.status === "CANCEL_REQUESTED"
                          ? "border-amber-500/40 text-amber-300 bg-amber-500/15"
                          : "border-[#DFBA73]/30 text-[#F5D799] bg-[#DFBA73]/10"
                      }`}
                    >
                      {apt.status === "COMPLETED"
                        ? "CONCLUÍDO"
                        : apt.status === "CANCELLED"
                        ? "CANCELADO"
                        : apt.status === "RESCHEDULE_REQUESTED"
                        ? "REAGENDAMENTO"
                        : apt.status === "CANCEL_REQUESTED"
                        ? "CANCELAMENTO"
                        : apt.status === "PENDING"
                        ? "PENDENTE"
                        : "CONFIRMADO"}
                    </span>

                    {/* WhatsApp Action */}
                    {apt.user?.phone && (
                      <a
                        href={`https://wa.me/55${apt.user.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                          `Olá, ${apt.user.name}! Sou o ${barberAttendant.name.split(" ")[0]} da Pedro Figueira Barbearia (Unidade Matriz). Confirmando seu horário para hoje às ${aptTime}!`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black transition-all shrink-0 cursor-pointer"
                        title="Enviar WhatsApp ao cliente"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    )}

                    {/* Actions */}
                    {!isReception && apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => setExtraServiceApt(apt)}
                        className="px-3 py-1.5 rounded-xl bg-[#DFBA73]/15 hover:bg-[#DFBA73] border border-[#DFBA73]/30 text-[#F5D799] hover:text-black text-xs font-mono font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Adicionar serviço extra neste atendimento"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Extra</span>
                      </button>
                    )}

                    {!isReception && apt.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => {
                          setProductSaleApt(apt);
                          setIsProductSaleOpen(true);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-400 border border-sky-500/30 text-sky-300 hover:text-black text-xs font-mono font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Vender produto/bebida para este cliente"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Produto</span>
                      </button>
                    )}

                    {apt.status === "PENDING" && (
                      <button
                        onClick={() => updateStatus(apt.id, "CONFIRMED")}
                        className="px-3 py-1.5 rounded-xl bg-sky-500/20 text-sky-300 hover:bg-sky-400 hover:text-black text-xs font-semibold transition-all shrink-0 cursor-pointer"
                      >
                        Confirmar
                      </button>
                    )}

                    {apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => openEditModal(apt)}
                        className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 text-xs font-medium transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Alterar</span>
                      </button>
                    )}

                    {apt.status !== "COMPLETED" && apt.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => handleOpenComandaFromAppointment(apt)}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-[#DFBA73] border border-[#DFBA73]/35 text-[#F5D799] hover:text-black text-xs font-mono font-bold transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                        title="Abrir comanda para lançar produtos/bebidas e pagar tudo no final"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        <span>Comanda</span>
                      </button>
                    )}

                    {apt.status !== "COMPLETED" && apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => updateStatus(apt.id, "COMPLETED")}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500 hover:text-black text-xs font-semibold transition-all shrink-0 cursor-pointer"
                      >
                        Concluir
                      </button>
                    )}

                    {apt.status !== "CANCELLED" && (
                      <button
                        onClick={() => openCancelModal(apt)}
                        className="px-3 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500 hover:text-white border border-red-500/30 text-red-300 text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>CANCELAR</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL NOVO AGENDAMENTO */}
      <AnimatePresence>
        {isModalOpen && (
          <CenterModalPortal onBackdropClick={() => setIsModalOpen(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
            >
              <button
                onClick={() => setIsModalOpen(false)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-xl font-serif text-white mb-1">Novo Agendamento</h3>
              <p className="text-xs text-gray-400 mb-6">
                Lançamento de balcão / manual — escolha qualquer horário sem travar sua agenda online.
              </p>

              {createErrorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs mb-4">
                  {createErrorMsg}
                </div>
              )}

              <form onSubmit={handleCreateAppointment} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Nome do Cliente</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Carlos Silva"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2 text-white text-xs outline-none focus:border-[#DFBA73]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="27999999999"
                      value={newClientPhone}
                      onChange={(e) => setNewClientPhone(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2 text-white text-xs outline-none focus:border-[#DFBA73]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">
                      Horário ({selectedDate.split("-").reverse().slice(0, 2).join("/")})
                    </label>
                    <select
                      required
                      value={newTime}
                      disabled={isLoadingModalTimes || modalAvailableTimes.length === 0}
                      onChange={(e) => setNewTime(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs font-mono outline-none focus:border-[#DFBA73] disabled:opacity-50"
                    >
                      {modalAvailableTimes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Barbeiro Responsável</label>
                  {isAdmin || isReception ? (
                    <select
                      value={newBarberId}
                      onChange={(e) => setNewBarberId(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2 text-white text-xs outline-none"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.isOwner ? "(Gestor)" : !isReception ? "(40% a 50% / serviço)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full bg-[#050608] border border-white/10 rounded-xl px-4 py-2 text-[#DFBA73] font-mono text-xs font-semibold">
                      ✂️ {currentUserBarber.name} (Você)
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-mono uppercase text-gray-400">
                      Serviços (1 ou mais)
                    </label>
                    <span className="text-[10px] font-mono text-[#DFBA73]">
                      {newServiceIds.length > 0
                        ? (() => {
                            const c = buildCombinedService(newServiceIds);
                            return `${newServiceIds.length}× · R$ ${c.price.toFixed(2)} (${c.duration}m)`;
                          })()
                        : "Selecione ao menos 1"}
                    </span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 bg-[#050608] border border-white/10 rounded-xl p-2">
                    {OFFICIAL_SERVICES.map((s) => {
                      const checked = newServiceIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleNewService(s.id)}
                          aria-pressed={checked}
                          className={`w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                            checked
                              ? "bg-[#DFBA73]/15 border-[#DFBA73]/60 text-white"
                              : "bg-white/[0.02] border-white/5 text-gray-300 hover:border-white/15"
                          }`}
                        >
                          <span className="truncate">{s.name} — R$ {s.price.toFixed(2)}</span>
                          <span
                            className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                              checked
                                ? "bg-[#DFBA73] border-[#DFBA73] text-black"
                                : "border-white/25 text-transparent"
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting || !newTime || newServiceIds.length === 0}
                    className="w-full bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase font-mono tracking-wider text-xs py-3 rounded-xl transition-all shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isSubmitting
                      ? "Registrando..."
                      : newServiceIds.length === 0
                      ? "Selecione 1 ou mais serviços"
                      : !newTime
                      ? "Selecione um horário"
                      : "Confirmar Lançamento"}
                  </button>
                </div>
              </form>
            </motion.div>
          </CenterModalPortal>
        )}
      </AnimatePresence>

      {/* MODAL EDITAR AGENDAMENTO */}
      <AnimatePresence>
        {editingApt && (
          <CenterModalPortal onBackdropClick={() => setEditingApt(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="my-auto bg-[#080A0E] border border-[#DFBA73]/30 rounded-3xl p-6 sm:p-8 max-w-md w-full max-h-[calc(100dvh-7.5rem)] overflow-y-auto shadow-2xl relative font-sans text-white"
            >
              <button
                onClick={() => setEditingApt(null)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <h3 className="text-xl font-serif text-white mb-1">Alterar Agendamento</h3>
              <p className="text-xs text-gray-400 mb-6">
                Cliente: <strong className="text-white">{editingApt.user?.name || "Cliente"}</strong>
              </p>

              {editSuccessMsg && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs mb-4">
                  {editSuccessMsg}
                </div>
              )}

              {editErrorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-xs mb-4">
                  {editErrorMsg}
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Nova Data</label>
                    <input
                      type="date"
                      required
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none focus:border-[#DFBA73] [&::-webkit-calendar-picker-indicator]:invert"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Novo Horário</label>
                    <input
                      type="time"
                      required
                      value={editTime}
                      onChange={(e) => setEditTime(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none focus:border-[#DFBA73]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Barbeiro</label>
                  {isAdmin || isReception ? (
                    <select
                      value={editBarberId}
                      onChange={(e) => setEditBarberId(e.target.value)}
                      className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none"
                    >
                      {BARBERS.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} {b.isOwner ? "(Gestor)" : !isReception ? "(40% a 50% por serviço)" : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-[#DFBA73] font-mono text-xs font-semibold">
                      ✂️ {currentUserBarber.name} (Você)
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1">Serviço</label>
                  <select
                    value={editServiceId}
                    onChange={(e) => setEditServiceId(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl px-3 py-2 text-white text-xs outline-none"
                  >
                    {OFFICIAL_SERVICES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — R$ {s.price.toFixed(2)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSavingEdit}
                    className="w-full bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold uppercase font-mono tracking-wider text-xs py-3 rounded-xl transition-all shadow-lg shadow-[#DFBA73]/25 hover:brightness-110 cursor-pointer"
                  >
                    {isSavingEdit ? "Salvando..." : "Salvar Alterações"}
                  </button>
                </div>
              </form>
            </motion.div>
          </CenterModalPortal>
        )}
      </AnimatePresence>

      {/* MODAL ADICIONAR SERVIÇO EXTRA */}
      <ExtraServiceModal
        appointment={extraServiceApt}
        onClose={() => setExtraServiceApt(null)}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchAgenda();
        }}
      />

      {/* MODAL COMANDA / BALCÃO COMPLETA */}
      <WalkInModal
        isOpen={isComandaModalOpen}
        onClose={() => setIsComandaModalOpen(false)}
        isAdmin={isAdmin}
        canSelectAnyBarber={isAdmin || isReception}
        hideFinancials={isReception}
        currentBarberId={resolvedBarberId}
        defaultDate={selectedDate}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchAgenda();
          setComandasRefreshSignal((n) => n + 1);
        }}
      />

      {/* MODAL LANÇAR VENDA DE PRODUTO / BEBIDA */}
      <ProductSaleModal
        isOpen={isProductSaleOpen}
        onClose={() => {
          setIsProductSaleOpen(false);
          setProductSaleApt(null);
        }}
        isAdmin={isAdmin}
        currentBarberId={resolvedBarberId}
        defaultBarberId={
          isAdmin && selectedBarberFilter !== "all" ? selectedBarberFilter : resolvedBarberId
        }
        defaultDate={selectedDate}
        dayAppointments={appointments}
        preselectedAppointment={productSaleApt}
        onSuccess={(msg) => {
          setToastMessage(msg);
          fetchAgenda();
        }}
      />

      {/* MODAL CANCELAMENTO COM WHATSAPP */}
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

              <div className="flex items-center gap-3 mb-2">
                <AlertCircle className="w-6 h-6 text-red-400" />
                <h3 className="text-xl font-serif text-white">Cancelar Atendimento</h3>
              </div>
              <p className="text-xs text-gray-400 mb-5">
                Cliente: <strong className="text-white">{cancellingApt.user?.name || "Cliente"}</strong> (
                {getDisplayTime(cancellingApt.date)})
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                    Motivo do Cancelamento
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["imprevisto", "ajuste", "cliente"] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleChangeCancelPreset(preset)}
                        className={`py-2 text-[11px] font-mono font-semibold uppercase rounded-xl border transition-all ${
                          cancelReasonPreset === preset
                            ? "bg-red-500/20 border-red-500/40 text-red-300"
                            : "bg-white/5 border-white/10 text-gray-400 hover:text-white"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono uppercase text-gray-400 mb-1.5">
                    Mensagem que será enviada no WhatsApp:
                  </label>
                  <textarea
                    rows={4}
                    value={customCancelMsg}
                    onChange={(e) => setCustomCancelMsg(e.target.value)}
                    className="w-full bg-[#050608] border border-white/10 rounded-xl p-3 text-white text-xs outline-none focus:border-red-500 resize-none font-sans"
                  />
                </div>

                <div className="flex flex-col gap-2 pt-2">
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
                    className="w-full bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white font-mono text-xs uppercase py-2.5 rounded-xl transition-all"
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
