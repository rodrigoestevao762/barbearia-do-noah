import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { resolveSessionStaffAccess } from '@/lib/wallet';
import { constantTimeEqual, getRequiredEnvSecret } from '@/lib/security';
import prisma from '@/lib/prisma';
import { OFFICIAL_SERVICES } from '@/lib/services';

async function isAuthorizedAdmin(req: Request): Promise<boolean> {
  const expectedSecret = getRequiredEnvSecret();
  const authHeader = req.headers.get("authorization") || "";
  const headerSecret = req.headers.get("x-admin-secret") || "";
  const bearer = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (expectedSecret && ((bearer && constantTimeEqual(bearer, expectedSecret)) || (headerSecret && constantTimeEqual(headerSecret, expectedSecret)))) {
    return true;
  }

  const session = await getServerSession(authOptions);
  const { isAdmin } = resolveSessionStaffAccess(session);
  return Boolean(session?.user && isAdmin);
}

export async function POST(req: Request) {
  if (!(await isAuthorizedAdmin(req))) {
    return NextResponse.json({ error: "Acesso não autorizado." }, { status: 401 });
  }

  try {
    for (const s of OFFICIAL_SERVICES) {
      try {
        await prisma.service.upsert({
          where: { id: s.id },
          update: {
            name: s.name,
            description: s.description,
            price: s.price,
            duration: s.duration,
          },
          create: {
            id: s.id,
            name: s.name,
            description: s.description,
            price: s.price,
            duration: s.duration,
          },
        });
      } catch (_) {}
    }

    return NextResponse.json({ success: true, message: "Banco Sincronizado e Serviços Oficiais Configurados!" });
  } catch (error) {
    console.error("SEED ERROR:", error);
    return NextResponse.json({ error: "Erro ao semear o banco" }, { status: 500 });
  }
}
