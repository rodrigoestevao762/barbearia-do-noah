import prisma from "@/lib/prisma";
import {
  BARBERS,
  getBarberById,
  getServiceCommissionRate,
  isOwnerBarberId,
} from "@/lib/barbers";
import {
  OFFICIAL_SERVICES,
  buildCombinedService,
  getServiceById,
} from "@/lib/services";
import { computeProductSaleSplit, getProductById } from "@/lib/products";
import {
  addStoredAppointment,
  getStoredAppointmentById,
  updateStoredAppointment,
} from "@/lib/appointments-store";
import {
  addStoredProductSales,
  StoredProductSale,
} from "@/lib/product-sales-store";
import { StoredComanda, StoredComandaItem } from "@/lib/comandas-store";
import { getBrazilDateAndTimeString } from "@/lib/timezone";

export const round2 = (n: number) => Math.round(n * 100) / 100;

export const ALLOWED_COMANDA_PAYMENT_METHODS = new Set([
  "PIX",
  "CARTAO_CREDITO",
  "CARTAO_DEBITO",
  "DINHEIRO",
  "Cartão de Crédito",
  "Cartão de Débito",
  "Dinheiro",
]);

export interface IncomingComandaItemInput {
  kind: "SERVICE" | "PRODUCT";
  refId: string;
  quantity?: number;
  barberId?: string;
}

export function normalizePaymentMethod(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  if (ALLOWED_COMANDA_PAYMENT_METHODS.has(trimmed)) return trimmed;
  return null;
}

export function parseIncomingComandaItems(
  rawItems: IncomingComandaItemInput[],
  defaultBarberId: string,
  comandaId: string,
  lockBarberId?: string | null
): { items: StoredComandaItem[]; error?: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { items: [], error: "Selecione pelo menos 1 serviço ou produto/bebida." };
  }
  if (rawItems.length > 60) {
    return { items: [], error: "Máximo de 60 lançamentos por operação." };
  }

  const nowIso = new Date().toISOString();
  const parsed: StoredComandaItem[] = [];

  for (const entry of rawItems) {
    const kind = entry?.kind === "PRODUCT" ? "PRODUCT" : entry?.kind === "SERVICE" ? "SERVICE" : null;
    if (!kind || !entry?.refId) {
      return { items: [], error: "Item inválido informado na comanda." };
    }

    const qty = Math.min(Math.max(Math.floor(Number(entry.quantity ?? 1)) || 1, 1), 30);
    const chosenBarberId = lockBarberId || entry.barberId || defaultBarberId;
    const barber = getBarberById(chosenBarberId) || BARBERS[0];
    const isOwner = Boolean(barber.isOwner || isOwnerBarberId(barber.id));

    if (kind === "SERVICE") {
      const svc = getServiceById(String(entry.refId));
      if (!svc) {
        return { items: [], error: `Serviço não encontrado: ${entry.refId}` };
      }
      const unitPrice = round2(Number(svc.price || 0));
      const rate = getServiceCommissionRate(svc, isOwner);
      parsed.push({
        id: `citem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        comandaId,
        kind: "SERVICE",
        refId: svc.id,
        name: svc.name,
        category: "SERVICO",
        quantity: qty,
        unitPrice,
        totalPrice: round2(unitPrice * qty),
        barberId: barber.id,
        barberName: barber.name,
        commissionRate: rate,
        createdAt: nowIso,
      });
    } else {
      const prod = getProductById(String(entry.refId));
      if (!prod) {
        return { items: [], error: `Produto ou bebida não encontrado: ${entry.refId}` };
      }
      const split = computeProductSaleSplit(prod, qty, isOwner);
      parsed.push({
        id: `citem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        comandaId,
        kind: "PRODUCT",
        refId: prod.id,
        name: prod.name,
        category: prod.category,
        quantity: split.quantity,
        unitPrice: split.unitPrice,
        totalPrice: split.totalPrice,
        barberId: barber.id,
        barberName: barber.name,
        commissionRate: split.commissionRate,
        createdAt: nowIso,
      });
    }
  }

  return { items: parsed };
}

export function sanitizeComandaForRole(comanda: StoredComanda, isReception: boolean): StoredComanda {
  if (!isReception) return comanda;
  return {
    ...comanda,
    closedBy: null,
    items: (comanda.items || []).map((item) => ({
      ...item,
      commissionRate: 0,
    })),
  };
}

/**
 * Converte serviços e produtos/bebidas de uma comanda fechada em registros oficiais
 * de Appointment (COMPLETED) e ProductSale para manter 100% do financeiro consistente.
 */
export async function settleComandaToLedger(
  comanda: StoredComanda,
  params: { paymentMethod: string; closedBy: string; settledAt: Date }
): Promise<{ createdAppointmentIds: string[]; createdProductSalesCount: number }> {
  const { paymentMethod, settledAt } = params;
  const serviceItems = (comanda.items || []).filter((i) => i.kind === "SERVICE");
  const productItems = (comanda.items || []).filter((i) => i.kind === "PRODUCT");

  const createdAppointmentIds: string[] = [];
  let linkedAppointmentConsumed = false;

  // 1. Garante usuário genérico de balcão no Postgres se necessário
  let walkinUserId = "balcao-sistema";
  try {
    const walkinUser = await prisma.user.upsert({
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
    walkinUserId = walkinUser.id;
  } catch {
    walkinUserId = "balcao-sistema";
  }

  // 2. Consolida e grava serviços agrupados por barbeiro responsável
  const servicesByBarber = new Map<string, StoredComandaItem[]>();
  for (const svcItem of serviceItems) {
    const list = servicesByBarber.get(svcItem.barberId) || [];
    list.push(svcItem);
    servicesByBarber.set(svcItem.barberId, list);
  }

  // Mantém a data original de abertura da comanda caso esteja no mesmo dia ou retroativa
  const openedBrazilDate = getBrazilDateAndTimeString(comanda.openedAt).date;
  const settledBrazilDate = getBrazilDateAndTimeString(settledAt).date;
  const effectiveServiceDate =
    openedBrazilDate === settledBrazilDate ? settledAt : new Date(comanda.openedAt);

  for (const [bId, itemsForBarber] of servicesByBarber.entries()) {
    const barber = getBarberById(bId);
    try {
      await prisma.barber.upsert({
        where: { id: barber.id },
        update: { name: barber.name, commissionRate: barber.commissionRate },
        create: { id: barber.id, name: barber.name, commissionRate: barber.commissionRate },
      });
    } catch {}

    // Expande quantidades em camadas únicas para combinar via buildCombinedService sem perder múltiplos
    const maxQty = Math.max(...itemsForBarber.map((i) => Math.max(1, i.quantity || 1)));
    for (let layer = 0; layer < maxQty; layer++) {
      const layerServiceIds = itemsForBarber
        .filter((i) => (i.quantity || 1) > layer)
        .map((i) => i.refId);

      if (layerServiceIds.length === 0) continue;
      const combinedService = buildCombinedService(layerServiceIds);

      try {
        await prisma.service.upsert({
          where: { id: combinedService.id },
          update: {
            name: combinedService.name,
            description: combinedService.description,
            price: combinedService.price,
            duration: combinedService.duration,
          },
          create: {
            id: combinedService.id,
            name: combinedService.name,
            description: combinedService.description,
            price: combinedService.price,
            duration: combinedService.duration,
          },
        });
      } catch {}

      // Se a comanda foi aberta a partir de um agendamento existente deste barbeiro, conclui esse agendamento
      if (comanda.appointmentId && !linkedAppointmentConsumed && bId === comanda.barberId) {
        linkedAppointmentConsumed = true;
        updateStoredAppointment(comanda.appointmentId, {
          status: "COMPLETED",
          paymentMethod,
          service: {
            id: combinedService.id,
            name: combinedService.name,
            price: combinedService.price,
            duration: combinedService.duration,
          },
        });
        try {
          await prisma.appointment.update({
            where: { id: comanda.appointmentId },
            data: {
              status: "COMPLETED",
              paymentMethod,
              serviceId: combinedService.id,
            },
          });
        } catch {}
        createdAppointmentIds.push(comanda.appointmentId);
        continue;
      }

      const storedApt = addStoredAppointment({
        date: effectiveServiceDate.toISOString(),
        barberId: barber.id,
        service: {
          id: combinedService.id,
          name: combinedService.name,
          price: combinedService.price,
          duration: combinedService.duration,
        },
        user: {
          id: walkinUserId,
          name: comanda.clientName || "Cliente Balcão",
          phone: comanda.clientPhone || "",
        },
        status: "COMPLETED",
        isWalkIn: true,
        paymentMethod,
        durationSpent: combinedService.duration,
      });

      try {
        await prisma.appointment.create({
          data: {
            id: storedApt.id,
            date: effectiveServiceDate,
            clientName: comanda.clientName || "Cliente Balcão",
            serviceId: combinedService.id,
            userId: walkinUserId,
            barberId: barber.id,
            status: "COMPLETED",
            paymentMethod,
          },
        });
      } catch {}

      createdAppointmentIds.push(storedApt.id);
    }
  }

  // Caso a comanda tenha vindo de um agendamento que acabou ficando só com produtos (raro), conclui o agendamento se ainda pendente
  if (comanda.appointmentId && !linkedAppointmentConsumed) {
    const existingStored = getStoredAppointmentById(comanda.appointmentId);
    if (existingStored && existingStored.status !== "CANCELLED") {
      updateStoredAppointment(comanda.appointmentId, { status: "COMPLETED", paymentMethod });
    }
    try {
      await prisma.appointment.updateMany({
        where: { id: comanda.appointmentId, status: { not: "CANCELLED" } },
        data: { status: "COMPLETED", paymentMethod },
      });
    } catch {}
  }

  // 3. Registra cada Produto/Bebida na tabela oficial ProductSale com split individual por vendedor
  const productSalesToCreate: StoredProductSale[] = [];
  const nowIso = settledAt.toISOString();
  const primaryAptId = comanda.appointmentId || createdAppointmentIds[0] || null;

  for (const prodItem of productItems) {
    const catalog = getProductById(prodItem.refId);
    if (!catalog) continue;

    const seller = getBarberById(prodItem.barberId);
    const isOwnerSeller = Boolean(seller.isOwner || isOwnerBarberId(seller.id));
    const split = computeProductSaleSplit(catalog, prodItem.quantity, isOwnerSeller);

    productSalesToCreate.push({
      id: `psale-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: catalog.id,
      productName: catalog.name,
      category: catalog.category,
      quantity: split.quantity,
      unitPrice: split.unitPrice,
      totalPrice: split.totalPrice,
      commissionRate: split.commissionRate,
      barberCommission: split.barberCommission,
      houseShare: split.houseShare,
      paymentMethod,
      barberId: seller.id,
      barberName: seller.name,
      appointmentId: primaryAptId,
      clientName: comanda.clientName || "Cliente Balcão",
      soldAt: effectiveServiceDate.toISOString(),
      createdAt: nowIso,
    });
  }

  if (productSalesToCreate.length > 0) {
    addStoredProductSales(productSalesToCreate);
    try {
      await prisma.productSale.createMany({
        data: productSalesToCreate.map((rec) => ({
          id: rec.id,
          productId: rec.productId,
          productName: rec.productName,
          category: rec.category,
          quantity: rec.quantity,
          unitPrice: rec.unitPrice,
          totalPrice: rec.totalPrice,
          commissionRate: rec.commissionRate,
          barberCommission: rec.barberCommission,
          houseShare: rec.houseShare,
          paymentMethod: rec.paymentMethod,
          barberId: rec.barberId,
          barberName: rec.barberName,
          appointmentId: rec.appointmentId,
          clientName: rec.clientName,
          soldAt: new Date(rec.soldAt),
        })),
      });
    } catch (dbErr) {
      console.warn("Aviso ao gravar ProductSale da comanda no Postgres (mantido no store):", dbErr);
    }
  }

  return {
    createdAppointmentIds,
    createdProductSalesCount: productSalesToCreate.length,
  };
}
