import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { verifyPasswordResetToken } from "@/lib/reset-token";
import { BARBERS } from "@/lib/barbers";
import { RECEPTION_ACCOUNT } from "@/lib/reception";
import { findStoredUserByEmailOrPhone, updateStoredUserPasswordHash } from "@/lib/users-store";

export async function POST(req: Request) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || typeof token !== "string" || !newPassword || typeof newPassword !== "string") {
      return NextResponse.json(
        { error: "Token ou senha inválidos." },
        { status: 400 }
      );
    }

    const cleanNewPassword = newPassword.trim();
    if (cleanNewPassword.length < 6 || cleanNewPassword.length > 128) {
      return NextResponse.json(
        { error: "A nova senha deve ter entre 6 e 128 caracteres." },
        { status: 400 }
      );
    }

    // 1. Verifica assinatura e expiração básica do token
    const preCheck = verifyPasswordResetToken(token);
    if (!preCheck.valid) {
      return NextResponse.json({ error: preCheck.error }, { status: 400 });
    }

    const userEmail = preCheck.email;
    const matchedBarber = BARBERS.find((b) => b.email.toLowerCase() === userEmail);
    const matchedReception =
      RECEPTION_ACCOUNT.email.toLowerCase() === userEmail ? RECEPTION_ACCOUNT : null;
    const storedUser = findStoredUserByEmailOrPhone(userEmail);

    let existingDbUser: { id: string; password: string | null; updatedAt: Date } | null = null;
    try {
      existingDbUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: userEmail, mode: "insensitive" } },
            ...(matchedBarber ? [{ id: matchedBarber.id }] : []),
            ...(matchedReception ? [{ id: matchedReception.id }] : []),
          ],
        },
        select: { id: true, password: true, updatedAt: true },
      });
    } catch {
      existingDbUser = null;
    }

    if (!existingDbUser && !matchedBarber && !matchedReception && !storedUser) {
      return NextResponse.json(
        { error: "Conta não encontrada para redefinição." },
        { status: 404 }
      );
    }

    // 2. Validação de uso único contra fingerprint da senha atual + updatedAt
    const currentHash = existingDbUser?.password || storedUser?.passwordHash || null;
    const verified = verifyPasswordResetToken(token, currentHash);
    if (!verified.valid) {
      return NextResponse.json({ error: verified.error }, { status: 400 });
    }

    if (existingDbUser && existingDbUser.updatedAt.getTime() > verified.iat + 2000) {
      return NextResponse.json(
        { error: "Este link já foi utilizado ou expirou. Solicite um novo link de recuperação." },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(cleanNewPassword, 12);

    try {
      if (existingDbUser) {
        await prisma.user.update({
          where: { id: existingDbUser.id },
          data: { password: hashedPassword },
        });
      } else if (matchedBarber) {
        await prisma.user.upsert({
          where: { id: matchedBarber.id },
          update: { password: hashedPassword, email: matchedBarber.email },
          create: {
            id: matchedBarber.id,
            name: matchedBarber.name,
            email: matchedBarber.email,
            phone: matchedBarber.phone,
            role: matchedBarber.role,
            password: hashedPassword,
          },
        });
      } else if (matchedReception) {
        await prisma.user.upsert({
          where: { id: matchedReception.id },
          update: { password: hashedPassword, email: matchedReception.email },
          create: {
            id: matchedReception.id,
            name: matchedReception.name,
            email: matchedReception.email,
            phone: null,
            role: "RECEPTION",
            password: hashedPassword,
          },
        });
      }
    } catch (dbErr) {
      console.warn("DB indisponível ao redefinir senha, mantendo store hash seguro:", dbErr);
    }

    updateStoredUserPasswordHash(userEmail, hashedPassword);

    return NextResponse.json({
      success: true,
      message: "Sua senha foi redefinida com sucesso! Você já pode entrar com sua nova senha.",
    });
  } catch (error: any) {
    console.error("Erro em reset-password:", error);
    return NextResponse.json(
      { error: "Erro ao redefinir senha." },
      { status: 500 }
    );
  }
}
