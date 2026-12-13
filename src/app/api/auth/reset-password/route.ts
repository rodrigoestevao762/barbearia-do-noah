import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { verifyPasswordResetToken } from "@/lib/reset-token";
import { BARBERS } from "@/lib/barbers";

declare global {
  var __pf_custom_passwords: Record<string, string> | undefined;
}

if (!global.__pf_custom_passwords) {
  global.__pf_custom_passwords = {};
}

export async function POST(req: Request) {
  try {
    const { token, newPassword } = await req.json();

    if (!token || !newPassword || newPassword.length < 3) {
      return NextResponse.json(
        { error: "Dados inválidos ou senha muito curta (mínimo 3 caracteres)." },
        { status: 400 }
      );
    }

    const verified = verifyPasswordResetToken(token);
    if (!verified.valid) {
      return NextResponse.json({ error: verified.error }, { status: 400 });
    }

    const userEmail = verified.email;
    const matchedBarber = BARBERS.find((b) => b.email.toLowerCase() === userEmail);

    // Verifica uso único comparando iat do token com última atualização do usuário no banco
    try {
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: userEmail, mode: "insensitive" } },
            ...(matchedBarber ? [{ id: matchedBarber.id }] : []),
          ],
        },
        select: { id: true, updatedAt: true },
      });

      if (existingUser && existingUser.updatedAt.getTime() > verified.iat + 2000) {
        return NextResponse.json(
          { error: "Este link já foi utilizado ou expirou. Solicite um novo link de recuperação." },
          { status: 400 }
        );
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await prisma.user.updateMany({
        where: {
          OR: [
            { email: { equals: userEmail, mode: "insensitive" } },
            ...(matchedBarber ? [{ id: matchedBarber.id }] : []),
          ],
        },
        data: { password: hashedPassword },
      });
    } catch (dbErr) {
      console.warn("DB indisponível ao redefinir senha, mantendo fallback em memória:", dbErr);
    }

    if (global.__pf_custom_passwords) {
      global.__pf_custom_passwords[userEmail] = newPassword;
    }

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
