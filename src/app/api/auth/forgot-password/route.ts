import { NextResponse } from "next/server";
import { BARBERS } from "@/lib/barbers";
import { sendPasswordResetEmail } from "@/lib/resend";
import { createPasswordResetToken } from "@/lib/reset-token";
import { findStoredUserByEmailOrPhone } from "@/lib/users-store";
import { resolveSafeSiteOrigin } from "@/lib/security";
import prisma from "@/lib/prisma";

const NEUTRAL_RESPONSE = {
  success: true,
  emailSent: true,
  message:
    "Se o e-mail estiver cadastrado no sistema, enviaremos as instruções de redefinição em instantes.",
};

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "Por favor, informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Localiza usuário oficial ou cliente cadastrado (evita spam/enumeração para e-mails inexistentes)
    let userName: string | null = null;
    let currentHash: string | null = null;
    const matchedBarber = BARBERS.find((b) => b.email.toLowerCase() === cleanEmail);

    if (matchedBarber) {
      userName = matchedBarber.name;
      currentHash = findStoredUserByEmailOrPhone(cleanEmail)?.passwordHash || null;
    }

    try {
      const dbUser = await prisma.user.findUnique({
        where: { email: cleanEmail },
        select: { name: true, password: true },
      });
      if (dbUser) {
        if (!userName) userName = dbUser.name || "Cliente VIP";
        if (dbUser.password) currentHash = dbUser.password;
      }
    } catch {
      // Fallback silencioso para store local
    }

    if (!userName) {
      const stored = findStoredUserByEmailOrPhone(cleanEmail);
      if (stored) {
        userName = stored.name;
        currentHash = stored.passwordHash;
      }
    }

    if (!userName) {
      // Resposta neutra para prevenir enumeração de contas e envio de spam via Resend
      return NextResponse.json(NEUTRAL_RESPONSE);
    }

    const token = createPasswordResetToken(cleanEmail, currentHash);
    const origin = resolveSafeSiteOrigin(req.headers.get("origin"));
    const resetUrl = `${origin}/recuperar-senha?token=${encodeURIComponent(token)}`;

    const resendResult = await sendPasswordResetEmail({
      to: cleanEmail,
      name: userName,
      resetUrl,
    });

    if (process.env.RESEND_API_KEY && !resendResult.success) {
      console.error("Erro ao enviar e-mail de recuperação via Resend:", resendResult.error);
      return NextResponse.json(
        {
          error:
            "Não foi possível enviar o e-mail de recuperação no momento. Verifique se o domínio está ativo no Resend.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      emailSent: Boolean(resendResult.success && !("simulated" in resendResult && resendResult.simulated)),
      message: NEUTRAL_RESPONSE.message,
    });
  } catch (error: any) {
    console.error("Erro em forgot-password:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar recuperação de senha." },
      { status: 500 }
    );
  }
}
