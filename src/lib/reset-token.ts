import crypto from "crypto";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hora

function getTokenSecret(): string {
  return process.env.NEXTAUTH_SECRET || "super-secret-pedro-figueira-key-2026";
}

interface ResetTokenPayload {
  email: string;
  iat: number;
  exp: number;
}

/**
 * Gera token HMAC-SHA256 stateless para redefinição de senha compatível com ambientes serverless.
 */
export function createPasswordResetToken(email: string): string {
  const now = Date.now();
  const payload: ResetTokenPayload = {
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + RESET_TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", getTokenSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

/**
 * Valida assinatura HMAC e expiração do token de redefinição de senha.
 */
export function verifyPasswordResetToken(
  token: string
): { valid: true; email: string; iat: number } | { valid: false; error: string } {
  const parts = String(token || "").split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return {
      valid: false,
      error: "Token inválido ou malformado. Solicite um novo link de recuperação.",
    };
  }

  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getTokenSecret())
    .update(encodedPayload)
    .digest("base64url");

  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return {
      valid: false,
      error: "Token inválido ou adulterado. Solicite um novo link de recuperação.",
    };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as Partial<ResetTokenPayload>;

    if (!parsed.email || !parsed.exp || !parsed.iat) {
      return {
        valid: false,
        error: "Token inválido. Solicite um novo link de recuperação.",
      };
    }

    if (Date.now() > parsed.exp) {
      return {
        valid: false,
        error: "Este link expirou. Por favor, solicite um novo link de recuperação.",
      };
    }

    return {
      valid: true,
      email: parsed.email.trim().toLowerCase(),
      iat: parsed.iat,
    };
  } catch {
    return {
      valid: false,
      error: "Token inválido ou expirado. Solicite um novo link de recuperação.",
    };
  }
}
