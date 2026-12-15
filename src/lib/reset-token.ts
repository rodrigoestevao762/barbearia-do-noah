import crypto from "crypto";
import { getAuthSecret } from "@/lib/security";

const RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutos

function getTokenSecret(): string {
  return process.env.NEXTAUTH_SECRET?.trim() || getAuthSecret();
}

export function computePasswordStateFingerprint(passwordHash?: string | null): string {
  return crypto
    .createHmac("sha256", getTokenSecret())
    .update(passwordHash || "no-password-hash")
    .digest("base64url")
    .slice(0, 12);
}

interface ResetTokenPayload {
  email: string;
  iat: number;
  exp: number;
  fp?: string;
}

/**
 * Gera token HMAC-SHA256 stateless de uso único (vinculado ao fingerprint da senha atual).
 */
export function createPasswordResetToken(email: string, passwordStateHash?: string | null): string {
  const now = Date.now();
  const payload: ResetTokenPayload = {
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + RESET_TOKEN_TTL_MS,
    fp: computePasswordStateFingerprint(passwordStateHash),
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
  token: string,
  currentPasswordStateHash?: string | null
): { valid: true; email: string; iat: number; fp?: string } | { valid: false; error: string } {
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

    if (
      parsed.fp &&
      currentPasswordStateHash !== undefined &&
      parsed.fp !== computePasswordStateFingerprint(currentPasswordStateHash)
    ) {
      return {
        valid: false,
        error: "Este link de redefinição já foi utilizado ou invalidado. Solicite um novo link.",
      };
    }

    return {
      valid: true,
      email: parsed.email.trim().toLowerCase(),
      iat: parsed.iat,
      fp: parsed.fp,
    };
  } catch {
    return {
      valid: false,
      error: "Token inválido ou expirado. Solicite um novo link de recuperação.",
    };
  }
}
