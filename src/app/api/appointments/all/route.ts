import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAllStoredAppointments } from '@/lib/appointments-store';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const userRole = (session?.user as any)?.role;
    const userBarberId = (session?.user as any)?.barberId;

    if (!session || (userRole !== 'ADMIN' && userRole !== 'BARBER' && userRole !== 'RECEPTION')) {
      return NextResponse.json({ error: 'Não autorizado' }, { status: 403 });
    }

    let dbApts: any[] = [];
    try {
      dbApts = await prisma.appointment.findMany({
        where: {
          ...(userRole === 'BARBER' && userBarberId ? { barberId: userBarberId } : {}),
        },
        include: {
          service: true,
          user: { select: { id: true, name: true, email: true, phone: true, role: true } },
          barber: true,
        },
        orderBy: { date: 'asc' }
      });
    } catch (dbErr) {
      console.warn("DB offline ao carregar appointments/all, usando storage blindado.");
    }

    const memApts = getAllStoredAppointments().filter(
      (a) => !userBarberId || userRole === 'ADMIN' || userRole === 'RECEPTION' || a.barberId === userBarberId
    );

    const map = new Map<string, any>();
    memApts.forEach((a) => map.set(a.id, a));
    dbApts.forEach((a) => map.set(a.id, a));

    const combined = Array.from(map.values())
      .map((a: any) =>
        a?.clientName && (!a.user?.name || a.user?.role === "WALKIN" || a.userId === "balcao-sistema")
          ? { ...a, user: { ...(a.user || {}), id: a.user?.id || "balcao-sistema", name: a.clientName } }
          : a
      )
      .filter((a) => !a.id?.includes("almir") && !a.user?.name?.toLowerCase().includes("almir"))
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const isReception = userRole === 'RECEPTION';
    const appointmentsWithDuration = combined.map(apt => {
       const sanitized = isReception ? { ...apt, walletUsed: undefined } : apt;
       if (sanitized.status === 'COMPLETED' && sanitized.updatedAt) {
          const dur = Math.floor((new Date(sanitized.updatedAt).getTime() - new Date(sanitized.date).getTime()) / 60000);
          return { ...sanitized, durationSpent: dur > 0 ? dur : 1 };
       }
       return sanitized;
    });

    return NextResponse.json(appointmentsWithDuration);
  } catch (error) {
    return NextResponse.json({ error: 'Erro ao buscar' }, { status: 500 });
  }
}
