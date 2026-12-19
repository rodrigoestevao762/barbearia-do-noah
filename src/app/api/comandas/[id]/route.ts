import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { resolveSessionStaffAccess } from "@/lib/wallet";
import {
  getStoredComandaById,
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

function mapDbComanda(db: any): StoredComanda {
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

async function loadComanda(id: string): Promise<{ comanda: StoredComanda | null; inDb: boolean }> {
  try {
    const db = await prisma.comanda.findUnique({
      where: { id },
      include: { items: { orderBy: { createdAt: "asc" } } },
    });
    if (db) {
      return { comanda: mapDbComanda(db), inDb: true };
    }
  } catch {}

  const mem = getStoredComandaById(id);
  return { comanda: mem || null, inDb: false };
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
    }

    const { isAdmin, isEmployee, isReception, resolvedBarberId } = resolveSessionStaffAccess(session);
    if (!isAdmin && !isEmployee && !isReception) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const { comanda, inDb } = await loadComanda(resolvedParams.id);
    if (!comanda) {
      return NextResponse.json({ error: "Comanda não encontrada." }, { status: 404 });
    }

    if (isEmployee && comanda.barberId !== resolvedBarberId) {
      return NextResponse.json(
        { error: "Você só pode gerenciar comandas abertas no seu nome." },
        { status: 403 }
      );
    }

    if (comanda.status !== "OPEN") {
      return NextResponse.json(
        { error: "Esta comanda já foi fechada ou cancelada." },
        { status: 409 }
      );
    }

    const body = await req.json();
    const { action } = body;

    // 1. ADICIONAR SERVIÇOS / PRODUTOS / BEBIDAS NA COMANDA ABERTA
    if (action === "ADD_ITEMS") {
      const parsed = parseIncomingComandaItems(
        body.items,
        comanda.barberId,
        comanda.id,
        isEmployee ? resolvedBarberId : null
      );
      if (parsed.error || parsed.items.length === 0) {
        return NextResponse.json(
          { error: parsed.error || "Selecione ao menos 1 item para adicionar." },
          { status: 400 }
        );
      }

      // Se o item já existir na comanda com mesmo refId + kind + barberId, apenas soma quantidade
      const nextItems = [...comanda.items];
      const dbCreates: typeof parsed.items = [];
      const dbUpdates: { id: string; quantity: number; totalPrice: number }[] = [];

      for (const incoming of parsed.items) {
        const existingIdx = nextItems.findIndex(
          (ex) =>
            ex.kind === incoming.kind &&
            ex.refId === incoming.refId &&
            ex.barberId === incoming.barberId
        );
        if (existingIdx >= 0) {
          const cur = nextItems[existingIdx];
          const newQty = Math.min(cur.quantity + incoming.quantity, 50);
          const newTotal = round2(cur.unitPrice * newQty);
          nextItems[existingIdx] = { ...cur, quantity: newQty, totalPrice: newTotal };
          dbUpdates.push({ id: cur.id, quantity: newQty, totalPrice: newTotal });
        } else {
          nextItems.push(incoming);
          dbCreates.push(incoming);
        }
      }

      const nextTotal = round2(nextItems.reduce((acc, it) => acc + it.totalPrice, 0));
      const updatedComanda: StoredComanda = {
        ...comanda,
        totalAmount: nextTotal,
        updatedAt: new Date().toISOString(),
        items: nextItems,
      };
      upsertStoredComanda(updatedComanda);

      if (inDb) {
        try {
          await prisma.$transaction([
            ...dbUpdates.map((u) =>
              prisma.comandaItem.update({
                where: { id: u.id },
                data: { quantity: u.quantity, totalPrice: u.totalPrice },
              })
            ),
            ...(dbCreates.length > 0
              ? [
                  prisma.comandaItem.createMany({
                    data: dbCreates.map((it) => ({
                      id: it.id,
                      comandaId: comanda.id,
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
                ]
              : []),
            prisma.comanda.update({
              where: { id: comanda.id },
              data: { totalAmount: nextTotal },
            }),
          ]);
        } catch (dbErr) {
          console.warn("Aviso ao atualizar itens da comanda no Postgres:", dbErr);
        }
      }

      return NextResponse.json({
        success: true,
        comanda: sanitizeComandaForRole(updatedComanda, isReception),
        message: `Item(ns) adicionado(s) à comanda de ${comanda.clientName}!`,
      });
    }

    // 2. ALTERAR QUANTIDADE OU REMOVER UM ITEM
    if (action === "UPDATE_ITEM_QTY" || action === "REMOVE_ITEM") {
      const itemId = String(body.itemId || "");
      const target = comanda.items.find((it) => it.id === itemId);
      if (!target) {
        return NextResponse.json({ error: "Item não encontrado na comanda." }, { status: 404 });
      }

      const desiredQty =
        action === "REMOVE_ITEM" ? 0 : Math.floor(Number(body.quantity ?? 0));

      let nextItems: typeof comanda.items;
      if (desiredQty <= 0) {
        nextItems = comanda.items.filter((it) => it.id !== itemId);
      } else {
        const clamped = Math.min(desiredQty, 50);
        nextItems = comanda.items.map((it) =>
          it.id === itemId
            ? { ...it, quantity: clamped, totalPrice: round2(it.unitPrice * clamped) }
            : it
        );
      }

      const nextTotal = round2(nextItems.reduce((acc, it) => acc + it.totalPrice, 0));
      const updatedComanda: StoredComanda = {
        ...comanda,
        totalAmount: nextTotal,
        updatedAt: new Date().toISOString(),
        items: nextItems,
      };
      upsertStoredComanda(updatedComanda);

      if (inDb) {
        try {
          if (desiredQty <= 0) {
            await prisma.$transaction([
              prisma.comandaItem.delete({ where: { id: itemId } }),
              prisma.comanda.update({
                where: { id: comanda.id },
                data: { totalAmount: nextTotal },
              }),
            ]);
          } else {
            const clamped = Math.min(desiredQty, 50);
            await prisma.$transaction([
              prisma.comandaItem.update({
                where: { id: itemId },
                data: { quantity: clamped, totalPrice: round2(target.unitPrice * clamped) },
              }),
              prisma.comanda.update({
                where: { id: comanda.id },
                data: { totalAmount: nextTotal },
              }),
            ]);
          }
        } catch {}
      }

      return NextResponse.json({
        success: true,
        comanda: sanitizeComandaForRole(updatedComanda, isReception),
      });
    }

    // 3. CANCELAR COMANDA ABERTA (NÃO LANÇA NO CAIXA)
    if (action === "CANCEL") {
      const updatedComanda: StoredComanda = {
        ...comanda,
        status: "CANCELLED",
        updatedAt: new Date().toISOString(),
      };
      upsertStoredComanda(updatedComanda);

      if (inDb) {
        try {
          await prisma.comanda.updateMany({
            where: { id: comanda.id, status: "OPEN" },
            data: { status: "CANCELLED" },
          });
        } catch {}
      }

      return NextResponse.json({
        success: true,
        message: `Comanda de ${comanda.clientName} cancelada.`,
      });
    }

    // 4. FECHAR COMANDA & PAGAR TUDO JUNTO NO FINAL
    if (action === "CLOSE") {
      if (comanda.items.length === 0) {
        return NextResponse.json(
          { error: "Adicione ao menos 1 serviço ou produto antes de fechar a comanda." },
          { status: 400 }
        );
      }

      const paymentMethod = normalizePaymentMethod(body.paymentMethod);
      if (!paymentMethod) {
        return NextResponse.json(
          { error: "Escolha uma forma de pagamento válida (PIX, Cartão de Crédito, Cartão de Débito ou Dinheiro)." },
          { status: 400 }
        );
      }

      const closedByName = session.user?.name || comanda.barberName;
      const nowDate = new Date();

      if (inDb) {
        // Trava otimista: evita fechamento duplicado por clique duplo
        const claimed = await prisma.comanda.updateMany({
          where: { id: comanda.id, status: "OPEN" },
          data: {
            status: "CLOSED",
            paymentMethod,
            closedBy: closedByName,
            closedAt: nowDate,
          },
        });
        if (claimed.count === 0) {
          return NextResponse.json(
            { error: "Esta comanda já foi fechada anteriormente." },
            { status: 409 }
          );
        }
      }

      const closedComanda: StoredComanda = {
        ...comanda,
        status: "CLOSED",
        paymentMethod,
        closedBy: closedByName,
        closedAt: nowDate.toISOString(),
        updatedAt: nowDate.toISOString(),
      };
      upsertStoredComanda(closedComanda);

      await settleComandaToLedger(closedComanda, {
        paymentMethod,
        closedBy: closedByName,
        settledAt: nowDate,
      });

      return NextResponse.json({
        success: true,
        comanda: sanitizeComandaForRole(closedComanda, isReception),
        message: `Comanda #${closedComanda.code} de ${closedComanda.clientName} fechada (${paymentMethod})! Tudo contabilizado no sistema.`,
      });
    }

    return NextResponse.json({ error: "Ação inválida na comanda." }, { status: 400 });
  } catch (error) {
    console.error("Erro PATCH /api/comandas/[id]:", error);
    return NextResponse.json({ error: "Erro ao atualizar comanda." }, { status: 500 });
  }
}
