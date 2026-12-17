export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { getAllStoredUsers } from '@/lib/users-store';
import { getAllStoredAppointments } from '@/lib/appointments-store';
import ClientesClientView, { ClientData } from './ClientesClientView';

export default async function ClientesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect('/login?callbackUrl=/dashboard/clientes');
  }
  const userRole = (session.user as any)?.role || 'CLIENT';
  if (userRole === 'CLIENT') {
    redirect('/painel-cliente');
  }
  const canViewWallet = userRole === 'ADMIN';

  const clientsMap = new Map<string, ClientData>();

  // 1. Carrega todos os agendamentos para mapear histórico
  const allAppointments = getAllStoredAppointments();

  // 2. Carrega apenas usuários cadastrados (role: CLIENT), excluindo lançamentos avulsos de balcão
  const storedUsers = getAllStoredUsers().filter(
    (u) =>
      u.role === 'CLIENT' &&
      u.id !== 'balcao-sistema' &&
      Boolean(u.email || u.phone)
  );

  storedUsers.forEach((u) => {
    const key = u.email?.toLowerCase().trim() || u.phone?.replace(/\D/g, "") || u.id;
    if (key) {
      clientsMap.set(key, {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        createdAt: u.createdAt,
        totalAppointments: 0,
      });
    }
  });

  // 3. Carrega clientes e agendamentos do banco de dados relacional (Postgres / Neon)
  let dbAppointments: any[] = [];
  try {
    const dbClients = await prisma.user.findMany({
      where: {
        role: 'CLIENT',
        id: { not: 'balcao-sistema' },
      },
      orderBy: { createdAt: 'desc' },
    });

    dbClients
      .filter((dbU) => Boolean(dbU.email || dbU.phone))
      .forEach((dbU) => {
      const key = dbU.email?.toLowerCase().trim() || dbU.phone?.replace(/\D/g, "") || dbU.id;
      if (key) {
        const existing = clientsMap.get(key);
        if (!existing) {
          clientsMap.set(key, {
            id: dbU.id,
            name: dbU.name || 'Cliente VIP',
            email: dbU.email,
            phone: dbU.phone,
            walletBalance: canViewWallet ? Number(dbU.walletBalance || 0) : 0,
            createdAt: dbU.createdAt ? dbU.createdAt.toISOString() : new Date().toISOString(),
            totalAppointments: 0,
          });
        } else if (canViewWallet && typeof dbU.walletBalance === 'number') {
          existing.walletBalance = Number(dbU.walletBalance || 0);
        }
      }
    });

    dbAppointments = await prisma.appointment.findMany({
      include: {
        service: true,
        user: { select: { id: true, name: true, email: true, phone: true, role: true } },
      },
      orderBy: { date: 'desc' },
    });
  } catch (_) {}

  // 4. Integra agendamentos SOMENTE para clientes cadastrados (nunca adiciona clientes avulsos de balcão)
  const aptsMap = new Map<string, any>();
  allAppointments.forEach((a) => aptsMap.set(a.id, a));
  dbAppointments.forEach((a) => aptsMap.set(a.id, a));

  Array.from(aptsMap.values()).forEach((apt) => {
    if (!apt.user || apt.user.id === "balcao-sistema" || apt.user.role === "WALKIN") return;
    const cleanPhone = apt.user.phone ? apt.user.phone.replace(/\D/g, "") : "";
    const email = apt.user.email ? apt.user.email.toLowerCase().trim() : "";
    const key = email || cleanPhone || apt.user.id;

    if (!key) return;

    let client = clientsMap.get(key);
    if (!client && cleanPhone) {
      for (const [, c] of clientsMap.entries()) {
        if (c.phone && c.phone.replace(/\D/g, "") === cleanPhone) {
          client = c;
          break;
        }
      }
    }

    if (!client) {
      // Não cria registro na aba Clientes para agendamentos de balcão sem cadastro oficial
      return;
    }

    client.totalAppointments += 1;

    // Atualiza para a data do último serviço mais recente
    const rawAptDate = apt.date ? (apt.date instanceof Date ? apt.date.toISOString() : String(apt.date)) : null;
    if (rawAptDate) {
      const currentLatestTime = client.lastAppointmentDate ? new Date(client.lastAppointmentDate).getTime() : 0;
      const aptTime = new Date(rawAptDate).getTime();
      if (!client.lastAppointmentDate || aptTime >= currentLatestTime) {
        client.lastAppointmentDate = rawAptDate;
        if (apt.service?.name) {
          client.lastServiceName = apt.service.name;
        }
      }
    } else if (!client.lastServiceName && apt.service?.name) {
      client.lastServiceName = apt.service.name;
    }
  });

  const finalClients: ClientData[] = Array.from(clientsMap.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="max-w-7xl mx-auto py-2">
      <ClientesClientView initialClients={finalClients} />
    </div>
  );
}
