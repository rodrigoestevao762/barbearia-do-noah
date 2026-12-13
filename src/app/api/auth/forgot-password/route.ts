import { NextResponse } from "next/server";
import { BARBERS } from "@/lib/barbers";
import { sendPasswordResetEmail } from "@/lib/resend";
import { createPasswordResetToken } from "@/lib/reset-token";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Por favor, informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // Localiza o usuário correspondente (equipe oficial da Matriz ou cliente cadastrado)
    let userName = "Cliente VIP";
    const matchedBarber = BARBERS.find((b) => b.email.toLowerCase() === cleanEmail);

    if (matchedBarber) {
      userName = matchedBarber.name;
    } else {
      try {
        const dbUser = await prisma.user.findUnique({
          where: { email: cleanEmail },
          select: { name: true },
        });
        if (dbUser?.name) {
          userName = dbUser.name;
        }
      } catch {
        // Fallback silencioso para manter o fluxo resiliente
      }
    }

    const token = createPasswordResetToken(cleanEmail);
    const reqOrigin = req.headers.get("origin");
    const origin = (
      (reqOrigin && reqOrigin.startsWith("http") ? reqOrigin : null) ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXTAUTH_URL ||
      "https://pedrofigueirabarbearia.com.br"
    ).replace(/\/$/, "");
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
      message: "Instruções de redefinição de senha enviadas com sucesso.",
    });
  } catch (error: any) {
    console.error("Erro em forgot-password:", error);
    return NextResponse.json(
      { error: "Erro interno ao processar recuperação de senha." },
      { status: 500 }
    );
  }
}
