import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { BARBERS, OWNER_BARBER_ID, getBarberById, isOwnerBarberId } from "@/lib/barbers";
import { getProductById, computeProductSaleSplit } from "@/lib/products";
import {
  addStoredProductSales,
  getAllStoredProductSales,
  removeStoredProductSale,
  StoredProductSale,
} from "@/lib/product-sales-store";
import { getStoredAppointmentById } from "@/lib/appointments-store";
import { getBrazilNow, parseBrazilDateTime, getBrazilDateAndTimeString } from "@/lib/timezone";

export const dynamic = "force-dynamic";

function resolveAccess(session: any) {
  const userRole = (session?.user as any)?.role || "CLIENT";
  const userBarberId = (session?.user as any)?.barberId as string | undefined;
  const userEmail = session?.user?.email?.toLowerCase();
  const resolvedBarberId =
    userBarberId ||
    BARBERS.find((b) => b.email.toLowerCase() === userEmail)?.id ||
    OWNER_BARBER_ID;
  const isEmployee =
    userRole === "BARBER" ||
    (userRole === "ADMIN" && !isOwnerBarberId(resolvedBarberId));
  const isAdmin = !isEmployee && userRole === "ADMIN";
  return { userRole, resolvedBarberId, isEmployee, isAdmin };
}

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const { userRole, resolvedBarberId, isEmployee, isAdmin } = resolveAccess(session);
    if (userRole !== "ADMIN" && userRole !== "BARBER") {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date"); // YYYY-MM-DD
    const monthParam = searchParams.get("month"); // YYYY-MM
    const reqBarberId = searchParams.get("barberId") || "all";
    const effectiveBarberId = isEmployee ? resolvedBarberId : reqBarberId;

    let start: Date;
    let end: Date;

    if (dateParam) {
      start = new Date(`${dateParam}T00:00:00-03:00`);
      end = new Date(`${dateParam}T23:59:59.999-03:00`);
    } else if (monthParam) {
      const [y, m] = monthParam.split("-").map(Number);
      const lastDay = new Date(y, m, 0).getDate();
      start = new Date(`${monthParam}-01T00:00:00-03:00`);
      end = new Date(`${monthParam}-${String(lastDay).padStart(2, "0")}T23:59:59.999-03:00`);
    } else {
      const today = getBrazilNow().date;
      start = new Date(`${today}T00:00:00-03:00`);
      end = new Date(`${today}T23:59:59.999-03:00`);
    }

    let dbRows: any[] = [];
    try {
      dbRows = await prisma.productSale.findMany({
        where: {
          soldAt: { gte: start, lte: end },
          ...(effectiveBarberId !== "all" ? { barberId: effectiveBarberId } : {}),
        },
        orderBy: { soldAt: "desc" },
      });
    } catch {}

    const memRows = getAllStoredProductSales().filter((s) => {
      const t = new Date(s.soldAt);
      const inRange = t >= start && t <= end;
      const matchBarber = effectiveBarberId === "all" || s.barberId === effectiveBarberId;
      return inRange && matchBarber;
    });

    const map = new Map<string, any>();
    dbRows.forEach((r) => map.set(r.id, r));
    memRows.forEach((r) => {
      if (!map.has(r.id)) map.set(r.id, r);
    });

    const sales = Array.from(map.values()).sort(
      (a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime()
    );

    return NextResponse.json({
      isAdmin,
      sales,
    });
  } catch (err) {
    console.error("Erro ao buscar vendas de produtos:", err);
    return NextResponse.json({ error: "Erro ao buscar vendas de produtos." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const { userRole, resolvedBarberId, isEmployee } = resolveAccess(session);
    if (userRole !== "ADMIN" && userRole !== "BARBER") {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const body = await req.json();
    const targetBarberId = isEmployee
      ? resolvedBarberId
      : body.barberId || OWNER_BARBER_ID;
    const sellerBarber = getBarberById(targetBarberId);
    const isOwnerSeller = Boolean(sellerBarber.isOwner || isOwnerBarberId(sellerBarber.id));

    const rawItems: Array<{ productId: string; quantity?: number }> = Array.isArray(body.items)
      ? body.items
      : body.productId
      ? [{ productId: body.productId, quantity: body.quantity || 1 }]
      : [];

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Selecione pelo menos um produto ou bebida." },
        { status: 400 }
      );
    }

    const appointmentId =
      typeof body.appointmentId === "string" && body.appointmentId.trim()
        ? body.appointmentId.trim()
        : null;

    let resolvedClientName: string | null =
      typeof body.clientName === "string" && body.clientName.trim()
        ? body.clientName.trim()
        : null;

    if (appointmentId && !resolvedClientName) {
      try {
        const dbApt = await prisma.appointment.findUnique({
          where: { id: appointmentId },
          include: { user: { select: { name: true } } },
        });
        resolvedClientName = dbApt?.clientName || dbApt?.user?.name || null;
      } catch {
        const memApt = getStoredAppointmentById(appointmentId);
        resolvedClientName = memApt?.user?.name || null;
      }
    }

    const paymentMethod = String(body.paymentMethod || "PIX").trim() || "PIX";

    let soldAtDate: Date;
    if (body.soldDate && typeof body.soldDate === "string") {
      const nowTime = getBrazilNow().time;
      const dateOnly = body.soldDate.slice(0, 10);
      soldAtDate = parseBrazilDateTime(dateOnly, body.soldTime || nowTime);
    } else {
      soldAtDate = new Date();
    }

    const nowIso = new Date().toISOString();
    const recordsToCreate: StoredProductSale[] = [];

    for (const item of rawItems) {
      const catalogItem = getProductById(item.productId);
      if (!catalogItem) {
        return NextResponse.json(
          { error: `Produto não encontrado: ${item.productId}` },
          { status: 400 }
        );
      }

      const split = computeProductSaleSplit(
        catalogItem,
        item.quantity ?? 1,
        isOwnerSeller
      );

      recordsToCreate.push({
        id: `psale-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId: catalogItem.id,
        productName: catalogItem.name,
        category: catalogItem.category,
        quantity: split.quantity,
        unitPrice: split.unitPrice,
        totalPrice: split.totalPrice,
        commissionRate: split.commissionRate,
        barberCommission: split.barberCommission,
        houseShare: split.houseShare,
        paymentMethod,
        barberId: sellerBarber.id,
        barberName: sellerBarber.name,
        appointmentId,
        clientName: resolvedClientName,
        soldAt: soldAtDate.toISOString(),
        createdAt: nowIso,
      });
    }

    addStoredProductSales(recordsToCreate);

    try {
      await prisma.productSale.createMany({
        data: recordsToCreate.map((rec) => ({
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
      console.warn("Aviso ao salvar ProductSale no banco (mantido no store):", dbErr);
    }

    const round2 = (n: number) => Math.round(n * 100) / 100;
    const totalGross = round2(recordsToCreate.reduce((a, r) => a + r.totalPrice, 0));
    const totalCommission = round2(
      isOwnerSeller ? 0 : recordsToCreate.reduce((a, r) => a + r.barberCommission, 0)
    );

    return NextResponse.json(
      {
        success: true,
        sales: recordsToCreate,
        totalGross,
        totalCommission,
        soldDate: getBrazilDateAndTimeString(soldAtDate).date,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Erro ao registrar venda de produto:", err);
    return NextResponse.json(
      { error: "Erro ao registrar venda de produto." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Não autorizado." }, { status: 401 });
    }

    const { userRole, resolvedBarberId, isEmployee } = resolveAccess(session);
    if (userRole !== "ADMIN" && userRole !== "BARBER") {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID não informado." }, { status: 400 });
    }

    if (isEmployee) {
      const dbRow = await prisma.productSale.findUnique({ where: { id } }).catch(() => null);
      const memRow = getAllStoredProductSales().find((s) => s.id === id);
      const ownerBarber = dbRow?.barberId || memRow?.barberId;
      if (ownerBarber && ownerBarber !== resolvedBarberId) {
        return NextResponse.json(
          { error: "Você só pode excluir vendas lançadas por você." },
          { status: 403 }
        );
      }
    }

    removeStoredProductSale(id);
    await prisma.productSale.deleteMany({ where: { id } }).catch(() => {});

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Erro ao excluir venda de produto:", err);
    return NextResponse.json({ error: "Erro ao excluir venda." }, { status: 500 });
  }
}
