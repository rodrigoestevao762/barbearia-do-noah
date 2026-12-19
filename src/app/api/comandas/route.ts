import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { BARBERS, OWNER_BARBER_ID, getBarberById } from "@/lib/barbers";
import { resolveSessionStaffAccess } from "@/lib/wallet";
import { parseBrazilDateTime } from "@/lib/timezone";
import {
  getAllStoredComandas,
  upsertStoredComanda,
  StoredComanda,
} from "@/lib/comandas-store";
import {
  normalizePaymentMethod,
  parseIncomingComandaItems,
  round2,
  sanitizeComandaForRole,
  settleComandaToLedger,
} from "@/lib/comandas";

export const dynamic = "force-dynamic";

function mapDbComandaToStored(db: any): StoredComanda {
  return {
    id: db.id,
    code: Number(db.code || 0),
    clientName: db.clientName || "Cliente Balcão",
    clientPhone: db.clientPhone || null,
    barberId: db.barberId,
    barberName: db.barberName,
    appointmentId: db.appointmentId || null,
    status: (db.status || "OPEN") as StoredComanda["status"],
    paymentMethod: db.paymentMethod || null,
    notes: db.notes || null,
    totalAmount: round2(Number(db.totalAmount || 0)),
    openedBy: db.openedBy || null,
    closedBy: db.closedBy || null,
    openedAt: db.openedAt instanceof Date ? db.openedAt.toISOString() : String(db.openedAt),
    closedAt:
      db.closedAt instanceof Date
        ? db.closedAt.toISOString()
        : db.closedAt
        ? String(db.closedAt)
        : null,
    createdAt: db.createdAt instanceof Date ? db.createdAt.toISOString() : String(db.createdAt),
    updatedAt: db.updatedAt instanceof Date ? db.updatedAt.toISOString() : String(db.updatedAt),
    items: Array.isArray(db.items)
      ? db.items.map((it: any) => ({
          id: it.id,
          comandaId: it.comandaId,
          kind: it.kind,
          refId: it.refId,
          name: it.name,
          category: it.category || null,
          quantity: Number(it.quantity || 1),
          unitPrice: round2(Number(it.unitPrice || 0)),
          totalPrice: round2(Number(it.totalPrice || 0)),
          barberId: it.barberId,
          barberName: it.barberName,
          commissionRate: Number(it.commissionRate || 0),
          createdAt: it.createdAt instanceof Date ? it.createdAt.toISOString() : String(it.createdAt),
        }))
      : [],
  };
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { isAdmin, isEmployee, isReception, resolvedBarberId } = resolveSessionStaffAccess(session);
    if (!isAdmin && !isEmployee && !isReception) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    // Recepção visualiza somente comandas ABERTAS (não lista histórico de faturamento fechado)
    const rawStatus = (searchParams.get("status") || "OPEN").toUpperCase();
    const statusFilter = isReception
      ? "OPEN"
      : rawStatus === "CLOSED" || rawStatus === "ALL" || rawStatus === "CANCELLED"
      ? rawStatus
      : "OPEN";
    const barberFilter = isEmployee ? resolvedBarberId : searchParams.get("barberId") || "all";

    let dbList: StoredComanda[] = [];
    try {
      const rows = await prisma.comanda.findMany({
        where: {
          ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        },
        include: {
          items: { orderBy: { createdAt: "asc" } },
        },
        orderBy: { openedAt: "desc" },
        take: 120,
      });
      dbList = (rows || []).map(mapDbComandaToStored);
    } catch {
      dbList = [];
    }

    const memList = getAllStoredComandas().filter((c) =>
      statusFilter === "ALL" ? true : c.status === statusFilter
    );

    const merged = new Map<string, StoredComanda>();
    memList.forEach((c) => merged.set(c.id, c));
    dbList.forEach((c) => merged.set(c.id, c));

    const filtered = Array.from(merged.values())
      .filter((c) => {
        if (!barberFilter || barberFilter === "all") return true;
        return (
          c.barberId === barberFilter ||
          (c.items || []).some((item) => item.barberId === barberFilter)
        );
      })
      .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime())
      .map((c) => sanitizeComandaForRole(c, isReception));

    return NextResponse.json(
      { comandas: filtered },
      { headers: { "Cache-Control": "no-store, no-cache, must-revalidate" } }
    );
  } catch (error) {
    console.error("Erro GET /api/comandas:", error);
    return NextResponse.json({ error: "Erro ao carregar comandas." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { isAdmin, isEmployee, isReception, resolvedBarberId } = resolveSessionStaffAccess(session);
    if (!isAdmin && !isEmployee && !isReception) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const body = await req.json();
    const {
      barberId: reqBarberId,
      clientName,
      clientPhone,
      appointmentId,
      date,
      items: rawItems,
      closeImmediately,
      paymentMethod: rawPaymentMethod,
      notes,
    } = body;

    const assignedBarberId = isEmployee
      ? resolvedBarberId || BARBERS[0].id
      : getBarberById(reqBarberId || OWNER_BARBER_ID).id;
    const assignedBarber = getBarberById(assignedBarberId);

    const safeClientName = String(clientName || "").trim().slice(0, 80) || "Cliente Balcão";
    const safeClientPhone = clientPhone ? String(clientPhone).trim().slice(0, 24) : null;
    const safeNotes = notes ? String(notes).trim().slice(0, 240) : null;

    const comandaId = `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const parsed = parseIncomingComandaItems(
      rawItems,
      assignedBarber.id,
      comandaId,
      isEmployee ? assignedBarber.id : null
    );
    if (parsed.error || parsed.items.length === 0) {
      return NextResponse.json(
        { error: parsed.error || "Adicione pelo menos 1 serviço ou produto na comanda." },
        { status: 400 }
      );
    }

    const shouldCloseNow = Boolean(closeImmediately);
    const paymentMethod = shouldCloseNow ? normalizePaymentMethod(rawPaymentMethod || "PIX") : null;
    if (shouldCloseNow && !paymentMethod) {
      return NextResponse.json({ error: "Forma de pagamento inválida." }, { status: 400 });
    }

    // Se veio de um agendamento que já possui comanda OPEN, adiciona os itens nela
    if (appointmentId && !shouldCloseNow) {
      let existingOpen: StoredComanda | undefined;
      try {
        const dbExisting = await prisma.comanda.findFirst({
          where: { appointmentId: String(appointmentId), status: "OPEN" },
          include: { items: true },
        });
        if (dbExisting) existingOpen = mapDbComandaToStored(dbExisting);
      } catch {}
      if (!existingOpen) {
        existingOpen = getAllStoredComandas().find(
          (c) => c.appointmentId === String(appointmentId) && c.status === "OPEN"
        );
      }

      if (existingOpen) {
        const appendedItems = parsed.items.map((it) => ({ ...it, comandaId: existingOpen!.id }));
        const nextTotal = round2(
          existingOpen.totalAmount + appendedItems.reduce((a, it) => a + it.totalPrice, 0)
        );
        const updatedComanda: StoredComanda = {
          ...existingOpen,
          totalAmount: nextTotal,
          updatedAt: new Date().toISOString(),
          items: [...existingOpen.items, ...appendedItems],
        };
        upsertStoredComanda(updatedComanda);

        try {
          await prisma.$transaction([
            prisma.comandaItem.createMany({
              data: appendedItems.map((it) => ({
                id: it.id,
                comandaId: it.comandaId,
                kind: it.kind,
                refId: it.refId,
                name: it.name,
                category: it.category,
                quantity: it.quantity,
                unitPrice: it.unitPrice,
                totalPrice: it.totalPrice,
                barberId: it.barberId,
                barberName: it.barberName,
                commissionRate: it.commissionRate,
              })),
            }),
            prisma.comanda.update({
              where: { id: existingOpen.id },
              data: { totalAmount: nextTotal },
            }),
          ]);
        } catch {}

        return NextResponse.json({
          success: true,
          reusedExisting: true,
          comanda: sanitizeComandaForRole(updatedComanda, isReception),
          message: `Itens adicionados na comanda aberta de ${updatedComanda.clientName}!`,
        });
      }
    }

    const openedAtDate = date ? parseBrazilDateTime(String(date)) : new Date();
    const nowDate = new Date();
    const totalAmount = round2(parsed.items.reduce((acc, it) => acc + it.totalPrice, 0));

    let createdRecord: StoredComanda = {
      id: comandaId,
      code: Math.floor((Date.now() % 9000) + 1000),
      clientName: safeClientName,
      clientPhone: safeClientPhone,
      barberId: assignedBarber.id,
      barberName: assignedBarber.name,
      appointmentId: appointmentId ? String(appointmentId) : null,
      status: shouldCloseNow ? "CLOSED" : "OPEN",
      paymentMethod,
      notes: safeNotes,
      totalAmount,
      openedBy: session.user?.name || assignedBarber.name,
      closedBy: shouldCloseNow ? session.user?.name || assignedBarber.name : null,
      openedAt: openedAtDate.toISOString(),
      closedAt: shouldCloseNow ? openedAtDate.toISOString() : null,
      createdAt: nowDate.toISOString(),
      updatedAt: nowDate.toISOString(),
      items: parsed.items,
    };

    try {
      const dbCreated = await prisma.comanda.create({
        data: {
          id: comandaId,
          clientName: safeClientName,
          clientPhone: safeClientPhone,
          barberId: assignedBarber.id,
          barberName: assignedBarber.name,
          appointmentId: appointmentId ? String(appointmentId) : null,
          status: shouldCloseNow ? "CLOSED" : "OPEN",
          paymentMethod,
          notes: safeNotes,
          totalAmount,
          openedBy: createdRecord.openedBy,
          closedBy: createdRecord.closedBy,
          openedAt: openedAtDate,
          closedAt: shouldCloseNow ? openedAtDate : null,
          items: {
            create: parsed.items.map((it) => ({
              id: it.id,
              kind: it.kind,
              refId: it.refId,
              name: it.name,
              category: it.category,
              quantity: it.quantity,
              unitPrice: it.unitPrice,
              totalPrice: it.totalPrice,
              barberId: it.barberId,
              barberName: it.barberName,
              commissionRate: it.commissionRate,
            })),
          },
        },
        include: { items: { orderBy: { createdAt: "asc" } } },
      });
      createdRecord = mapDbComandaToStored(dbCreated);
    } catch (dbErr) {
      console.warn("Aviso ao gravar Comanda no Postgres (mantida no store):", dbErr);
    }

    upsertStoredComanda(createdRecord);

    if (shouldCloseNow && paymentMethod) {
      await settleComandaToLedger(createdRecord, {
        paymentMethod,
        closedBy: session.user?.name || assignedBarber.name,
        settledAt: openedAtDate,
      });
    }

    return NextResponse.json({
      success: true,
      comanda: sanitizeComandaForRole(createdRecord, isReception),
      message: shouldCloseNow
        ? `Atendimento de ${safeClientName} fechado (${paymentMethod})!`
        : `Comanda #${createdRecord.code} aberta para ${safeClientName}! Adicione produtos, bebidas ou serviços quando quiser e feche só no final.`,
    });
  } catch (error) {
    console.error("Erro POST /api/comandas:", error);
    return NextResponse.json({ error: "Erro ao criar comanda." }, { status: 500 });
  }
}
