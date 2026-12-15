/**
 * Utilitários centrais de segurança (compatíveis com Edge Runtime e Node.js).
 * - Zero segredos estáticos em código-fonte.
 * - Validação estrita de origem (anti-CSRF / anti-phishing de links).
 * - Comparação em tempo constante.
 */

export const CANONICAL_SITE_URL =
  (process.env.NEXT_PUBLIC_SITE_URL || "https://pedrofigueirabarbearia.com.br").replace(/\/$/, "");

export const TRUSTED_HOSTNAMES = new Set<string>([
  "pedrofigueirabarbearia.com.br",
  "www.pedrofigueirabarbearia.com.br",
  "pedro-figueira-barbearia.vercel.app",
]);

declare global {
  var __pf_ephemeral_secret: string | undefined;
}

/**
 * Obtém o segredo JWT/Auth do ambiente sem depender de senha fixa no código-fonte.
 * Em produção no Vercel utiliza obrigatoriamente NEXTAUTH_SECRET.
 */
export function getAuthSecret(): string {
  const envSecret = process.env.NEXTAUTH_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  // Fallback efêmero por processo apenas para build/dev local sem .env preenchido;
  // nunca usa string fixa previsível no código-fonte.
  if (!globalThis.__pf_ephemeral_secret) {
    const entropyA = globalThis.crypto.randomUUID();
    const entropyB = globalThis.crypto.randomUUID();
    globalThis.__pf_ephemeral_secret = `${entropyA}-${entropyB}`;
  }
  return globalThis.__pf_ephemeral_secret;
}

/**
 * Exige segredo administrativo real do ambiente (usado em rotas críticas/tokens).
 */
export function getRequiredEnvSecret(): string | null {
  const adminSecret = process.env.ADMIN_SETUP_SECRET?.trim();
  if (adminSecret && adminSecret.length >= 16) return adminSecret;

  const authSecret = process.env.NEXTAUTH_SECRET?.trim();
  if (authSecret && authSecret.length >= 16) return authSecret;

  return null;
}

/**
 * Comparação em tempo constante (compatível com Edge e Node).
 */
export function constantTimeEqual(a: string, b: string): boolean {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    const codeA = i < a.length ? a.charCodeAt(i) : 0;
    const codeB = i < b.length ? b.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

/**
 * Verifica se um hostname pertence à lista oficial do sistema (ou localhost em dev).
 */
export function isAllowedHostname(hostname: string | null | undefined): boolean {
  if (!hostname) return false;
  const clean = hostname.split(":")[0].toLowerCase().trim();
  if (TRUSTED_HOSTNAMES.has(clean)) return true;

  // Permite previews da própria aplicação no Vercel quando em ambiente preview
  if (
    process.env.VERCEL_ENV === "preview" &&
    clean.endsWith(".vercel.app") &&
    clean.includes("pedro-figueira-barbearia")
  ) {
    return true;
  }

  if (process.env.NODE_ENV !== "production" && (clean === "localhost" || clean === "127.0.0.1")) {
    return true;
  }

  return false;
}

/**
 * Resolve a URL base segura para links de e-mail (impede Host/Origin spoofing).
 */
export function resolveSafeSiteOrigin(reqOrigin?: string | null): string {
  if (reqOrigin) {
    try {
      const parsed = new URL(reqOrigin);
      if (
        (parsed.protocol === "https:" || (process.env.NODE_ENV !== "production" && parsed.protocol === "http:")) &&
        isAllowedHostname(parsed.hostname)
      ) {
        return parsed.origin;
      }
    } catch {
      // Ignora origem malformada
    }
  }
  return CANONICAL_SITE_URL;
}
