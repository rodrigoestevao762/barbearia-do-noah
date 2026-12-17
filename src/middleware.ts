import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { getAuthSecret, isAllowedHostname } from "@/lib/security";

// Rotas protegidas
const rotasProtegidasBarbeiro = ["/dashboard"];
const rotasProtegidasCliente = ["/painel-cliente"];
const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// --- RATE LIMITING POR CAMADA NO EDGE ---
const rateLimitMap = new Map<string, { count: number; lastReset: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
const AUTH_LIMIT_MAX = 15; // máx 15 tentativas/min em login/recuperação
const WRITE_LIMIT_MAX = 35; // máx 35 mutações/min em APIs sensíveis
const GENERAL_LIMIT_MAX = 120; // máx 120 req/min geral

// --- FIREWALL WAF AVANÇADO ---
const BLOCKED_USER_AGENTS = [
  "wget",
  "python-requests",
  "nikto",
  "sqlmap",
  "nmap",
  "masscan",
  "gobuster",
  "dirbuster",
  "ffuf",
  "nuclei",
  "wpscan",
  "hydra",
  "acunetix",
  "havij",
  "zgrab",
];

const BLOCKED_URL_PATTERNS = [
  /(\%27)|(\-\-)|(\%23)|<script|javascript:/i, // SQLi/XSS na URL/query
  /\.env|\.git|\.aws|\.docker|\.vscode|\/etc\/passwd/i, // Arquivos e configs sensíveis
  /wp-admin|wp-login|xmlrpc\.php|phpmyadmin/i, // Scanners externos
  /(\.\.\/|\.\.\\|%2e%2e)/i, // Path traversal
  /\.php$/i, // Tentativas de execução PHP
];

function checkRateLimit(bucketKey: string, maxRequests: number): boolean {
  const now = Date.now();
  if (rateLimitMap.size > 4000) {
    for (const [key, entry] of rateLimitMap.entries()) {
      if (now - entry.lastReset > RATE_LIMIT_WINDOW) {
        rateLimitMap.delete(key);
      }
    }
  }

  const windowData = rateLimitMap.get(bucketKey) || { count: 0, lastReset: now };
  if (now - windowData.lastReset > RATE_LIMIT_WINDOW) {
    windowData.count = 1;
    windowData.lastReset = now;
  } else {
    windowData.count++;
  }
  rateLimitMap.set(bucketKey, windowData);
  return windowData.count <= maxRequests;
}

function isOriginPermitted(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }

  const reqHost = request.headers.get("host")?.split(":")[0].toLowerCase();
  const originHeader = request.headers.get("origin");
  if (originHeader) {
    try {
      const originHost = new URL(originHeader).hostname.toLowerCase();
      return originHost === reqHost || isAllowedHostname(originHost);
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    try {
      const refererHost = new URL(refererHeader).hostname.toLowerCase();
      return refererHost === reqHost || isAllowedHostname(refererHost);
    } catch {
      return false;
    }
  }

  return true;
}

export async function middleware(request: NextRequest) {
  const ip =
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";
  const url = request.nextUrl.pathname;
  const fullTarget = `${url}${request.nextUrl.search || ""}`;
  const userAgent = request.headers.get("user-agent")?.toLowerCase() || "";
  const method = request.method.toUpperCase();
  const authSecret = getAuthSecret();

  // 1. FIREWALL WAF: Bloqueio de Scanners e Ferramentas Maliciosas
  if (BLOCKED_USER_AGENTS.some((bot) => userAgent.includes(bot))) {
    return new NextResponse("Forbidden - Malicious Scanner Blocked", { status: 403 });
  }

  // 2. FIREWALL WAF: Prevenção de Path Traversal, arquivos ocultos e payloads na URL/Query
  if (BLOCKED_URL_PATTERNS.some((pattern) => pattern.test(fullTarget))) {
    return new NextResponse("Forbidden - Suspicious Payload Detected", { status: 403 });
  }

  // 3. PROTEÇÃO ANTI-CSRF EM MUTAÇÕES DE API (POST/PUT/PATCH/DELETE)
  if (url.startsWith("/api/") && MUTATION_METHODS.has(method)) {
    if (!isOriginPermitted(request)) {
      return NextResponse.json(
        { error: "Requisição cross-site bloqueada pela política de segurança." },
        { status: 403 }
      );
    }
  }

  // 4. RATE LIMITING EM CAMADAS NO EDGE (Força bruta Auth + Escrita + Geral)
  const isAuthSensitivePath =
    url.startsWith("/api/auth/callback") ||
    url.startsWith("/api/auth/forgot-password") ||
    url.startsWith("/api/auth/reset-password");
  const isSensitiveWrite = url.startsWith("/api/") && MUTATION_METHODS.has(method);

  if (isAuthSensitivePath && !checkRateLimit(`auth:${ip}`, AUTH_LIMIT_MAX)) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde 1 minuto antes de tentar novamente." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  if (isSensitiveWrite && !checkRateLimit(`write:${ip}`, WRITE_LIMIT_MAX)) {
    return NextResponse.json(
      { error: "Limite de operações atingido. Aguarde alguns instantes." },
      { status: 429, headers: { "Retry-After": "60" } }
    );
  }

  if (!checkRateLimit(`gen:${ip}`, GENERAL_LIMIT_MAX)) {
    return new NextResponse("Too Many Requests - Rate Limit Exceeded", {
      status: 429,
      headers: { "Retry-After": "60" },
    });
  }

  const isDashboardRoute = rotasProtegidasBarbeiro.some((r) => url.startsWith(r));
  const isClientRoute = rotasProtegidasCliente.some((r) => url.startsWith(r));
  const isLoginRoute = url === "/login";
  const isPrivateIndexRoute =
    isDashboardRoute || isClientRoute || url.startsWith("/api/") || url.startsWith("/recuperar-senha");

  if (!isDashboardRoute && !isClientRoute && !isLoginRoute) {
    const res = NextResponse.next();
    if (isPrivateIndexRoute) {
      res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    }
    return res;
  }

  // 5. AUTENTICAÇÃO E CONTROLE DE ACESSO RBAC (NextAuth JWT)
  const hasSessionCookie = Boolean(
    request.cookies.get("__Secure-next-auth.session-token")?.value ||
    request.cookies.get("next-auth.session-token")?.value ||
    request.headers.get("cookie")?.includes("next-auth.session-token")
  );

  // Tenta com token padrão seguro
  let token = await getToken({
    req: request,
    secret: authSecret,
  });

  // Fallback 1: Cookie insecure com authSecret
  if (!token) {
    token = await getToken({
      req: request,
      secret: authSecret,
      cookieName: "next-auth.session-token",
    });
  }

  // Fallback 2: Cookie secure explícito com authSecret
  if (!token) {
    token = await getToken({
      req: request,
      secret: authSecret,
      cookieName: "__Secure-next-auth.session-token",
    });
  }

  // Valida que sessões não-CLIENT pertencem exclusivamente aos 6 barbeiros oficiais da Pedro Figueira Barbearia
  const VALID_BARBER_IDS = new Set([
    "barbeiro-pedro",
    "barbeiro-eric",
    "barbeiro-lucas",
    "barbeiro-tierry",
    "barbeiro-matheus",
    "barbeiro-gustavo",
  ]);
  const VALID_BARBER_EMAILS = new Set([
    "pedrofigueirabarbearia@gmail.com",
    "ericdbx13@gmail.com",
    "lucasmimosiano@gmail.com",
    "lucastierry088@gmail.com",
    "matheussilvasiqueira2@gmail.com",
    "gusstavomelo17@gmail.com",
  ]);

  let isRevokedSession = Boolean((token as any)?.invalidated || (token as any)?.role === "INVALID");
  if (token && (token as any).role !== "CLIENT") {
    const tRole = String((token as any).role || "");
    const tId = String((token as any).barberId || (token as any).id || "");
    const tEmail = String((token as any).email || "").toLowerCase();
    if (tRole === "RECEPTION") {
      if (tId !== "recepcao-matriz" && tEmail !== "pedro_apcf@hotmail.com") {
        isRevokedSession = true;
      }
    } else if (!VALID_BARBER_IDS.has(tId) && !VALID_BARBER_EMAILS.has(tEmail)) {
      isRevokedSession = true;
    }
  }

  // Se sessão legada/revogada ou cookie inválido em rota protegida -> limpa cookie e manda para /login
  if (isRevokedSession || (!token && hasSessionCookie && (isDashboardRoute || isClientRoute))) {
    const res = isLoginRoute
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/login", request.url));
    res.cookies.delete("next-auth.session-token");
    res.cookies.delete("__Secure-next-auth.session-token");
    res.cookies.delete("next-auth.callback-url");
    res.cookies.delete("next-auth.csrf-token");
    return res;
  }

  // Se tentar acessar rota protegida sem sessão ativa
  if (!token && (isDashboardRoute || isClientRoute)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", url);
    return NextResponse.redirect(loginUrl);
  }

  // Se cliente tentar acessar painel interno do barbeiro/gestor (/dashboard)
  if (token && isDashboardRoute && (token as any).role === "CLIENT") {
    return NextResponse.redirect(new URL("/painel-cliente", request.url));
  }

  // Se barbeiro/gestor/recepção tentar acessar painel de cliente (/painel-cliente)
  if (token && isClientRoute && (token as any).role !== "CLIENT") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Conta da Recepção não pode acessar telas financeiras, fechamento de caixa nem ajustes privados
  if (
    token &&
    (token as any).role === "RECEPTION" &&
    (url.startsWith("/dashboard/financeiro") ||
      url.startsWith("/dashboard/fechamento") ||
      url.startsWith("/dashboard/settings"))
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Se já estiver logado e tentar abrir /login (exceto se vier de logout explícito)
  if (token && isLoginRoute && !request.nextUrl.searchParams.has("logout")) {
    const target = (token as any).role === "CLIENT" ? "/painel-cliente" : "/dashboard";
    return NextResponse.redirect(new URL(target, request.url));
  }

  const response = NextResponse.next();
  if (isDashboardRoute || isClientRoute) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "no-store, private, max-age=0");
  }
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
