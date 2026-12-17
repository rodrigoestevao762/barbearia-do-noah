import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { BARBERS, OWNER_BARBER_ID, isOwnerBarberId, getBarberById } from '@/lib/barbers';
import { OFFICIAL_SERVICES, getServiceById, buildCombinedService } from '@/lib/services';
import { addStoredAppointment, getAllStoredAppointments, getAppointmentsForDate } from '@/lib/appointments-store';
import { upsertStoredUser, findStoredUserByEmailOrPhone } from '@/lib/users-store';
import { getBrazilNow, getBrazilDateAndTimeString, parseBrazilDateTime, formatAptTimeToHHMM } from '@/lib/timezone';
import { checkDayStatusDB, getDayScheduleDB, getBarberDayScheduleDB } from '@/lib/studio-schedule';
import { isBarberAvailable } from '@/lib/barber-availability';
import { sendAppointmentConfirmationEmail, sendNewBookingNotificationToBarber } from '@/lib/resend';
import { toBusyInterval, hasIntervalConflict, BusyInterval } from '@/lib/scheduling';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { round2 } from '@/lib/wallet';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as any;
    const sessionRole = sessionUser?.role;
    const isStaff =
      sessionRole === "ADMIN" || sessionRole === "BARBER" || sessionRole === "RECEPTION";

    const body = await req.json();
    let { 
      serviceId, 
      serviceIds,
      barberId, 
      date, 
      isWalkIn, 
      clientName, 
      clientEmail, 
      clientPhone, 
      clientPassword, 
      status: reqStatus, 
      paymentMethod,
      useWalletBalance,
      walletAmountToUse,
    } = body;

    if ((Boolean(isWalkIn) || Boolean(reqStatus)) && !isStaff) {
      return NextResponse.json(
        { error: "Apenas barbeiros autenticados ou o gestor podem lançar atendimentos de balcão ou alterar o status." },
        { status: 403 }
      );
    }

    type AllowedBookingStatus = "PENDING" | "CONFIRMED" | "COMPLETED";
    const ALLOWED_STATUSES = new Set<AllowedBookingStatus>(["PENDING", "CONFIRMED", "COMPLETED"]);
    const rawReqStatus = reqStatus ? (String(reqStatus) as AllowedBookingStatus) : null;
    const safeReqStatus: AllowedBookingStatus | null =
      rawReqStatus && ALLOWED_STATUSES.has(rawReqStatus) ? rawReqStatus : null;
    const appointmentStatus: AllowedBookingStatus = safeReqStatus || (isWalkIn ? "COMPLETED" : "PENDING");

    // 1. Identifica e valida o Barbeiro Oficial
    let assignedBarber = getBarberById(barberId);
    if (!assignedBarber) {
      assignedBarber = BARBERS[0];
      barberId = assignedBarber.id;
    }

    // 2. Identifica 1 ou mais serviços selecionados (compatível com seleção simples ou múltipla)
    const requestedServiceIds: string[] = Array.isArray(serviceIds) && serviceIds.length > 0
      ? serviceIds.map((id: any) => String(id))
      : serviceId
      ? [String(serviceId)]
      : [OFFICIAL_SERVICES[0].id];
    const matchedService = buildCombinedService(requestedServiceIds);

    // Validação estrita de disponibilidade e conflito aplica apenas ao agendamento online (balcão é livre e não trava a agenda)
    const appointmentDate = parseBrazilDateTime(date);
    const requestedBrazil = getBrazilDateAndTimeString(appointmentDate);

    if (!isWalkIn) {
      // 2.1 Validação de Domingo e Studio Fechado no Banco PostgreSQL
      const dayCheck = await checkDayStatusDB(requestedBrazil.date);
      if (dayCheck.isClosed) {
        return NextResponse.json({ error: dayCheck.reason }, { status: 400 });
      }

      // 2.2 Validação de Folga, Saída Antecipada e Pausa para Almoço individual no Banco PostgreSQL (com duração)
      const barberDaySchedule = await getBarberDayScheduleDB(assignedBarber.id, requestedBrazil.date);
      if (!isBarberAvailable(assignedBarber.id, requestedBrazil.date) || barberDaySchedule.isClosed) {
        return NextResponse.json(
          { error: `${assignedBarber.name} não estará atendendo nesta data selecionada.` },
          { status: 400 }
        );
      }

      const daySchedule = await getDayScheduleDB(requestedBrazil.date);
      if (daySchedule.earlyClosingTime && requestedBrazil.time > daySchedule.earlyClosingTime) {
        return NextResponse.json(
          { error: `O estúdio encerrará o expediente às ${daySchedule.earlyClosingTime} nesta data.` },
          { status: 400 }
        );
      }

      const lunchIntervals: BusyInterval[] = barberDaySchedule.lunchBreakSlots.map((slot) =>
        toBusyInterval(slot, 60)
      );
      if (hasIntervalConflict(requestedBrazil.time, matchedService.duration, lunchIntervals)) {
        return NextResponse.json(
          { error: `O horário das ${requestedBrazil.time} conflita com a pausa de almoço.` },
          { status: 400 }
        );
      }

      const brazilNow = getBrazilNow();

      const isPast =
        requestedBrazil.date < brazilNow.date ||
        (requestedBrazil.date === brazilNow.date && requestedBrazil.time <= brazilNow.time);

      if (isPast) {
        return NextResponse.json(
          { error: "Não é possível selecionar um horário que já passou. Por favor, escolha um horário futuro." },
          { status: 400 }
        );
      }

      // 2.3 Proteção matemática contra duplo agendamento apenas com reservas online (balcão não trava a agenda)
      const dayStart = new Date(`${requestedBrazil.date}T00:00:00-03:00`);
      const dayEnd = new Date(`${requestedBrazil.date}T23:59:59-03:00`);
      const memAptsDay = getAppointmentsForDate(requestedBrazil.date, assignedBarber.id).filter(
        (apt) => apt.status !== "CANCELLED" && !apt.isWalkIn && apt.user?.id !== "balcao-sistema"
      );
      const busyIntervals: BusyInterval[] = memAptsDay.map((apt) =>
        toBusyInterval(formatAptTimeToHHMM(apt.date), apt.service?.duration)
      );
      const seenIds = new Set(memAptsDay.map((a) => a.id));

      try {
        const dbDayApts = await prisma.appointment.findMany({
          where: {
            date: { gte: dayStart, lte: dayEnd },
            status: { notIn: ["CANCELLED"] },
            userId: { not: "balcao-sistema" },
            OR: [
              { barberId: assignedBarber.id },
              ...(assignedBarber.id === OWNER_BARBER_ID ? [{ barberId: null }] : []),
            ],
          },
          include: { service: true, user: { select: { role: true } } },
        });
        (dbDayApts || [])
          .filter((apt) => apt.user?.role !== "WALKIN")
          .forEach((apt) => {
            if (!seenIds.has(apt.id)) {
              busyIntervals.push(toBusyInterval(formatAptTimeToHHMM(apt.date), apt.service?.duration));
            }
          });
      } catch (_) {}

      if (hasIntervalConflict(requestedBrazil.time, matchedService.duration, busyIntervals)) {
        return NextResponse.json(
          { error: `O horário das ${requestedBrazil.time} conflita com outro agendamento na agenda de ${assignedBarber.name}. Por favor, escolha outro horário.` },
          { status: 409 }
        );
      }
    }

    const rawPhone = (clientPhone || "").trim();
    const cleanPhone = rawPhone.replace(/\D/g, "");
    const formattedEmail = clientEmail ? clientEmail.trim().toLowerCase() : null;
    const finalPassword = clientPassword?.trim() || Math.random().toString(36).slice(-8);
    const displayWalkInName = clientName?.trim() || "Cliente Balcão";

    // 3. PERSISTÊNCIA GARANTIDA NO STORE RESILIENTE
    // Segurança: nunca sobrescreve senha/dados de cliente já existente sem autenticação.
    const existingStoredClient =
      !isWalkIn && (formattedEmail || cleanPhone)
        ? findStoredUserByEmailOrPhone(formattedEmail || cleanPhone)
        : undefined;

    const persistentClient = isWalkIn
      ? {
          id: "balcao-sistema",
          name: displayWalkInName,
          email: formattedEmail,
          phone: cleanPhone || rawPhone || "",
        }
      : existingStoredClient ||
        upsertStoredUser({
          name: clientName?.trim() || "Cliente VIP",
          email: formattedEmail,
          phone: cleanPhone || rawPhone,
          password: finalPassword,
          role: "CLIENT",
          allowPasswordUpdate: false,
        });

    const storedAppointment = addStoredAppointment({
      date: appointmentDate.toISOString(),
      barberId: assignedBarber.id,
      service: {
        id: matchedService.id,
        name: matchedService.name,
        price: matchedService.price,
        duration: matchedService.duration,
      },
      user: {
        id: persistentClient.id,
        name: persistentClient.name,
        phone: persistentClient.phone || rawPhone || (isWalkIn ? "" : "(65) 99237-8251"),
        email: persistentClient.email || formattedEmail || undefined,
      },
      status: appointmentStatus,
      isWalkIn: Boolean(isWalkIn),
      paymentMethod: paymentMethod || "PIX",
      durationSpent: appointmentStatus === "COMPLETED" ? matchedService.duration : undefined,
    });

    // 4. PERSISTÊNCIA ADICIONAL NO BANCO DE DADOS (Quando Postgres estiver acessível)
    let dbSuccess = false;
    let dbClient: any = null;
    let dbAppointment: any = null;
    let walletUsed = 0;
    let effectivePaymentMethod = paymentMethod || "PIX";
    let isNewClientAccount = !isWalkIn && !existingStoredClient;

    try {
      // 4.1 Sincroniza Barbeiro
      try {
        await prisma.barber.upsert({
          where: { id: assignedBarber.id },
          update: { 
            name: assignedBarber.name,
            commissionRate: assignedBarber.commissionRate,
          },
          create: {
            id: assignedBarber.id,
            name: assignedBarber.name,
            commissionRate: assignedBarber.commissionRate,
          },
        });
      } catch (_) {}

      // 4.2 Sincroniza Serviço (sempre garante nome/preço/duração oficiais)
      let finalServiceId: string = matchedService.id;
      try {
        const newService = await prisma.service.upsert({
          where: { id: matchedService.id },
          update: {
            name: matchedService.name,
            description: matchedService.description,
            price: matchedService.price,
            duration: matchedService.duration,
          },
          create: {
            id: matchedService.id,
            name: matchedService.name,
            description: matchedService.description,
            price: matchedService.price,
            duration: matchedService.duration,
          },
        });
        finalServiceId = newService.id;
      } catch (_) {}

      // 4.3 Cria/Atualiza Usuário no Banco (apenas clientes cadastrados; balcão reutiliza registro único sem pesar o banco)
      const existingDbClient = (formattedEmail || cleanPhone)
        ? await prisma.user.findFirst({
            where: {
              role: "CLIENT",
              OR: [
                ...(formattedEmail ? [{ email: formattedEmail }] : []),
                ...(cleanPhone ? [{ phone: cleanPhone }] : []),
              ],
            },
          })
        : null;

      if (isWalkIn) {
        dbClient = await prisma.user.upsert({
          where: { id: "balcao-sistema" },
          update: {},
          create: {
            id: "balcao-sistema",
            name: "Cliente Balcão",
            role: "WALKIN",
            email: null,
            phone: null,
          },
        });
      } else if (existingDbClient) {
        // Segurança: nunca sobrescreve senha, e-mail ou telefone de conta existente em agendamento público
        isNewClientAccount = false;
        dbClient = existingDbClient;
      } else {
        const hashedPassword = await bcrypt.hash(finalPassword, 10);
        dbClient = await prisma.user.create({
          data: {
            id: persistentClient.id,
            name: persistentClient.name,
            phone: cleanPhone || null,
            email: formattedEmail || null,
            password: hashedPassword,
            role: "CLIENT",
          },
        });
      }

      // 4.4 Verifica se cliente autenticado (ou equipe) optou por descontar saldo confirmado
      const sessionUser = session?.user as any;
      const sessionPhone = sessionUser?.phone?.replace(/\D/g, "");
      const canSpendClientWallet =
        !isWalkIn &&
        Boolean(useWalletBalance || Number(walletAmountToUse) > 0) &&
        Boolean(dbClient) &&
        Number(dbClient.walletBalance || 0) > 0 &&
        Boolean(sessionUser) &&
        (sessionUser.role === "ADMIN" ||
          sessionUser.role === "BARBER" ||
          sessionUser.id === dbClient.id ||
          (sessionUser.email && dbClient.email && sessionUser.email.toLowerCase() === dbClient.email.toLowerCase()) ||
          (sessionPhone && dbClient.phone && dbClient.phone.replace(/\D/g, "") === sessionPhone));

      const desiredDeduction = canSpendClientWallet
        ? round2(
            Math.min(
              Number(dbClient.walletBalance || 0),
              matchedService.price,
              Number(walletAmountToUse) > 0 ? Number(walletAmountToUse) : matchedService.price
            )
          )
        : 0;

      // 4.5 Cria Agendamento e desconta saldo atomicamente no Banco
      const created = await prisma.$transaction(async (tx) => {
        let appliedWallet = 0;
        if (desiredDeduction > 0) {
          const debited = await tx.user.updateMany({
            where: { id: dbClient.id, walletBalance: { gte: desiredDeduction } },
            data: { walletBalance: { decrement: desiredDeduction } },
          });
          if (debited.count > 0) {
            appliedWallet = desiredDeduction;
          }
        }

        const payLabel =
          appliedWallet >= matchedService.price
            ? "Saldo do Cliente"
            : appliedWallet > 0
            ? `Saldo R$ ${appliedWallet.toFixed(2)} + ${paymentMethod || "PIX"}`
            : paymentMethod || "PIX";

        const apt = await tx.appointment.create({
          data: {
            id: storedAppointment.id,
            date: appointmentDate,
            clientName: persistentClient.name,
            serviceId: finalServiceId,
            userId: dbClient.id,
            barberId: assignedBarber.id,
            status: appointmentStatus,
            walletUsed: appliedWallet,
            paymentMethod: payLabel,
          },
        });

        if (appliedWallet > 0) {
          await tx.walletTransaction.create({
            data: {
              userId: dbClient.id,
              clientName: persistentClient.name,
              clientEmail: formattedEmail,
              clientPhone: cleanPhone || null,
              type: "DEBIT",
              amount: appliedWallet,
              status: "CONFIRMED",
              paymentMethod: "Saldo do Cliente",
              appointmentId: apt.id,
              notes: `Desconto no serviço: ${matchedService.name}`,
              confirmedBy: "Uso automático no agendamento",
              confirmedAt: new Date(),
            },
          });
        }

        return { apt, appliedWallet, payLabel };
      });

      dbAppointment = created.apt;
      walletUsed = created.appliedWallet;
      effectivePaymentMethod = created.payLabel;
      dbSuccess = true;
    } catch (dbErr) {
      // Postgres indisponível — o fluxo segue protegido pelo store resiliente
      console.warn("Aviso: Banco relacional em contingência, dados persistidos no storage blindado.");
    }

    // 5. DISPARO DE NOTIFICAÇÕES POR E-MAIL RESEND (CLIENTE VIP + BARBEIRO)
    try {
      const requestedBrazil = getBrazilDateAndTimeString(appointmentDate);
      const [year, month, day] = requestedBrazil.date.split("-");
      const displayDate = `${day}/${month}/${year}`;
      const displayTime = requestedBrazil.time;

      // 5.1 Envia confirmação com credenciais apenas para nova conta criada (nunca reenvia para terceiros)
      if (!isWalkIn && formattedEmail) {
        sendAppointmentConfirmationEmail({
          to: formattedEmail,
          clientName: persistentClient.name,
          barberName: assignedBarber.name,
          serviceName: matchedService.name,
          servicePrice: matchedService.price,
          serviceDuration: matchedService.duration,
          appointmentDate: displayDate,
          appointmentTime: displayTime,
          paymentMethod: effectivePaymentMethod,
          clientEmail: formattedEmail,
          clientPassword: isNewClientAccount ? clientPassword || undefined : undefined,
        }).catch((err) => console.error("Erro assíncrono envio e-mail cliente:", err));
      }

      // 5.2 Envia alerta imediato de novo agendamento para o Barbeiro escolhido / Gestor
      const barberEmail = assignedBarber.email || "pedrofigueirabarbearia@gmail.com";
      sendNewBookingNotificationToBarber({
        barberEmail,
        barberName: assignedBarber.name,
        clientName: persistentClient.name,
        clientPhone: persistentClient.phone || rawPhone,
        clientEmail: formattedEmail || undefined,
        serviceName: matchedService.name,
        servicePrice: matchedService.price,
        appointmentDate: displayDate,
        appointmentTime: displayTime,
        paymentMethod: effectivePaymentMethod,
      }).catch((err) => console.error("Erro assíncrono envio e-mail barbeiro:", err));
    } catch (emailErr) {
      console.error("Aviso: Falha não-bloqueante no envio de notificações:", emailErr);
    }

    const publicBarber = {
      id: assignedBarber.id,
      name: assignedBarber.name,
      avatar: assignedBarber.avatar,
      specialty: assignedBarber.specialty,
      phone: assignedBarber.phone,
      phoneDisplay: assignedBarber.phoneDisplay,
    };

    return NextResponse.json({
      success: true,
      message: "Agendamento realizado com sucesso!",
      walletUsed,
      paymentMethod: effectivePaymentMethod,
      appointment: {
        id: dbAppointment?.id || storedAppointment.id,
        date: dbAppointment?.date || storedAppointment.date,
        status: dbAppointment?.status || storedAppointment.status,
        walletUsed,
        paymentMethod: effectivePaymentMethod,
        barber: publicBarber,
        service: matchedService,
      },
      barber: publicBarber,
      client: {
        id: persistentClient.id,
        name: persistentClient.name,
      },
      dbPersisted: dbSuccess,
    });

  } catch (error: any) {
    console.error("ERRO GERAL AO AGENDAR:", error);
    return NextResponse.json({ error: error.message || "Erro ao processar agendamento" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const sessionUser = session.user as any;
    const userRole = sessionUser.role;
    const userId = sessionUser.id as string | undefined;
    const userBarberId = sessionUser.barberId as string | undefined;
    const userEmail = session.user.email?.toLowerCase();
    const userPhone = sessionUser.phone?.replace(/\D/g, "") || "";
    const resolvedBarberId = userBarberId || BARBERS.find((b) => b.email.toLowerCase() === userEmail)?.id || null;
    const isReception = userRole === "RECEPTION";
    const isEmployee =
      !isReception &&
      (userRole === "BARBER" || (userRole === "ADMIN" && Boolean(resolvedBarberId) && !isOwnerBarberId(resolvedBarberId)));
    const isOwnerAdmin = (userRole === "ADMIN" && !isEmployee) || isReception;

    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get("limit");
    const rawLimit = limitParam ? parseInt(limitParam, 10) : 50;
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 200) : 50;

    const whereClause: any = {};
    if (isEmployee && resolvedBarberId) {
      whereClause.barberId = resolvedBarberId;
    } else if (!isOwnerAdmin) {
      // Cliente autenticado vê somente os próprios agendamentos
      whereClause.OR = [
        ...(userId ? [{ userId }] : []),
        ...(userEmail ? [{ user: { email: userEmail } }] : []),
        ...(userPhone ? [{ user: { phone: userPhone } }] : []),
      ];
    }

    let dbApts: any[] = [];
    try {
      dbApts = await prisma.appointment.findMany({
        where: whereClause,
        take: limit,
        orderBy: { date: "desc" },
        include: {
          service: true,
          user: { select: { id: true, name: true, email: true, phone: true, role: true } },
          barber: true,
        },
      });
    } catch (_) {}

    const memApts = getAllStoredAppointments().filter((a: any) => {
      if (isOwnerAdmin) return true;
      if (isEmployee && resolvedBarberId) return a.barberId === resolvedBarberId;
      const aptPhone = a.user?.phone?.replace(/\D/g, "") || "";
      return (
        a.userId === userId ||
        a.user?.id === userId ||
        (userEmail && a.user?.email?.toLowerCase() === userEmail) ||
        (userPhone && aptPhone && (aptPhone.includes(userPhone) || userPhone.includes(aptPhone)))
      );
    });

    const map = new Map<string, any>();
    memApts.forEach((a) => map.set(a.id, a));
    (dbApts || []).forEach((a) => map.set(a.id, a));

    const finalApts = Array.from(map.values())
      .filter((a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir"))
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, limit)
      .map((a: any) => (isReception ? { ...a, walletUsed: undefined } : a));

    return NextResponse.json(finalApts);
  } catch (error) {
    console.error("Erro ao listar agendamentos:", error);
    return NextResponse.json({ error: "Erro ao buscar agendamentos" }, { status: 500 });
  }
}
