import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { findStoredUserByEmailOrPhone, StoredUser } from "@/lib/users-store";
import { BARBERS, OWNER_BARBER_ID } from "@/lib/barbers";
import { RECEPTION_ACCOUNT, isReceptionIdentity } from "@/lib/reception";
import { getAuthSecret } from "@/lib/security";

export const AUTH_SECRET = getAuthSecret();
const DEFAULT_BARBER_HASH = "$2b$10$3nbfFPEGUEz5IOBYGT4GXOax0/yVHF25z9UJHNc8qTYD9aDCU5ulO"; // "123"

// Contas Oficiais da Unidade Matriz (Pedro Figueira = Gestor + 5 Barbeiros)
const OFFICIAL_BARBERS_ACCOUNTS = BARBERS.map((barber) => {
  const digits = barber.phone.replace(/\D/g, "");
  const local = digits.startsWith("55") ? digits.slice(2) : digits;
  const last9 = local.slice(-9);
  return {
    id: barber.id,
    email: barber.email,
    phone: barber.phone,
    phoneAliases: [digits, local, last9, barber.phoneDisplay].filter(Boolean),
    usernameAliases: barber.aliases || [barber.name.toLowerCase()],
    name: barber.name,
    role: barber.role,
    barberId: barber.id,
    passwordHash: DEFAULT_BARBER_HASH,
  };
});

export const authOptions: NextAuthOptions = {
  secret: AUTH_SECRET,
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        identifier: { label: "E-mail ou Usuário", type: "text" },
        phone: { label: "Telefone", type: "text" },
        password: { label: "Senha", type: "password" },
      },
      async authorize(credentials) {
        const input = (
          credentials?.identifier ||
          credentials?.phone ||
          (credentials as any)?.email ||
          (credentials as any)?.username ||
          ""
        ).trim();
        const pwd = (credentials?.password || "").trim();

        if (!input || !pwd) return null;

        const cleanPhone = input.replace(/\D/g, "");
        const lowerInput = input.toLowerCase();

        // 1. Validação dos 6 Barbeiros Oficiais da Unidade Matriz
        const matchedBarber = OFFICIAL_BARBERS_ACCOUNTS.find((barber) => {
          const isEmail = barber.email.toLowerCase() === lowerInput;
          const isUsername = barber.usernameAliases.some((u) => u.toLowerCase() === lowerInput);
          const isPhone = Boolean(
            cleanPhone &&
              barber.phoneAliases.length > 0 &&
              (barber.phone === cleanPhone ||
                barber.phone.endsWith(cleanPhone) ||
                cleanPhone.endsWith(barber.phone) ||
                barber.phoneAliases.some((p) => {
                  const cp = p.replace(/\D/g, "");
                  return cleanPhone === cp || cleanPhone.endsWith(cp) || cp.endsWith(cleanPhone);
                }))
          );
          return isEmail || isUsername || isPhone;
        });

        if (matchedBarber) {
          let dbPasswordHash: string | null = null;
          try {
            const dbBarber = await prisma.user.findFirst({
              where: {
                OR: [
                  { id: matchedBarber.id },
                  { email: { equals: matchedBarber.email, mode: "insensitive" } },
                ],
              },
              select: { password: true },
            });
            dbPasswordHash = dbBarber?.password || null;
          } catch {
            dbPasswordHash = null;
          }

          let isMatch = false;
          if (dbPasswordHash) {
            isMatch = await bcrypt.compare(pwd, dbPasswordHash);
          } else {
            const storedBarber = findStoredUserByEmailOrPhone(matchedBarber.email);
            const fallbackHash = storedBarber?.passwordHash || matchedBarber.passwordHash;
            try {
              isMatch = bcrypt.compareSync(pwd, fallbackHash);
            } catch {
              isMatch = false;
            }
          }

          if (isMatch) {
            return {
              id: matchedBarber.id,
              name: matchedBarber.name,
              email: matchedBarber.email,
              phone: matchedBarber.phone,
              role: matchedBarber.role,
              barberId: matchedBarber.barberId,
            } as any;
          }
          return null;
        }

        // 1.5 Validação da Conta Restrita da Recepção (Computador da Barbearia)
        const isReceptionMatch =
          RECEPTION_ACCOUNT.email.toLowerCase() === lowerInput ||
          RECEPTION_ACCOUNT.aliases.some((a) => a.toLowerCase() === lowerInput);

        if (isReceptionMatch) {
          let dbPasswordHash: string | null = null;
          try {
            const dbRec = await prisma.user.findFirst({
              where: {
                OR: [
                  { id: RECEPTION_ACCOUNT.id },
                  { email: { equals: RECEPTION_ACCOUNT.email, mode: "insensitive" } },
                ],
              },
              select: { password: true },
            });
            dbPasswordHash = dbRec?.password || null;
          } catch {
            dbPasswordHash = null;
          }

          const storedRec = findStoredUserByEmailOrPhone(RECEPTION_ACCOUNT.email);
          const hashToCheck = dbPasswordHash || storedRec?.passwordHash || RECEPTION_ACCOUNT.passwordHash;
          let isMatch = false;
          try {
            isMatch = bcrypt.compareSync(pwd, hashToCheck);
          } catch {
            isMatch = false;
          }

          if (isMatch) {
            return {
              id: RECEPTION_ACCOUNT.id,
              name: RECEPTION_ACCOUNT.name,
              email: RECEPTION_ACCOUNT.email,
              phone: null,
              role: "RECEPTION",
              barberId: null,
            } as any;
          }
          return null;
        }

        // 2. Validação no Store Resiliente (Clientes e Usuários — exclusivamente via bcrypt)
        try {
          const storedUser: StoredUser | undefined = findStoredUserByEmailOrPhone(input);
          if (storedUser && storedUser.passwordHash) {
            let passwordMatches = false;
            try {
              passwordMatches = bcrypt.compareSync(pwd, storedUser.passwordHash);
            } catch (_) {
              passwordMatches = false;
            }

            if (passwordMatches) {
              const barberId =
                storedUser.barberId ||
                (storedUser.role === "ADMIN" ? OWNER_BARBER_ID : null);

              return {
                id: storedUser.id,
                name: storedUser.name,
                email: storedUser.email || "",
                phone: storedUser.phone || "",
                role: storedUser.role || "CLIENT",
                barberId,
              } as any;
            }
          }
        } catch (storeErr) {
          console.warn("Erro ao buscar usuário no store resiliente:", storeErr);
        }

        // 3. Busca e Validação no Banco de Dados (PostgreSQL)
        try {
          const phoneVariants = cleanPhone
            ? [
                cleanPhone,
                `55${cleanPhone}`,
                cleanPhone.replace(/^55/, ""),
                cleanPhone.slice(-8),
                cleanPhone.slice(-9),
              ]
            : [];

          const user = await prisma.user.findFirst({
            where: {
              OR: [
                { email: lowerInput },
                ...(cleanPhone ? [{ phone: { in: phoneVariants } }] : []),
              ],
            },
          });

          if (user && user.password) {
            const isMatch = await bcrypt.compare(pwd, user.password);
            if (isMatch) {
              const matchedByEmail = BARBERS.find(
                (b) => b.id === user.id || b.email.toLowerCase() === (user.email || "").toLowerCase()
              );
              // Impede login administrativo/barbeiro de contas legadas fora da equipe oficial da Matriz
              if (user.role !== "CLIENT" && !matchedByEmail) {
                return null;
              }
              const barberId = matchedByEmail?.id || null;

              return {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: matchedByEmail?.role || user.role,
                barberId,
              } as any;
            }
          }
        } catch (_) {}

        return null;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role || "CLIENT";
        token.barberId = (user as any).barberId || null;
        token.name = user.name;
        token.email = user.email;
        token.phone = (user as any).phone || null;
      }

      const role = String(token.role || "CLIENT");
      if (role !== "CLIENT") {
        const tId = String(token.barberId || token.id || "");
        const tEmail = String(token.email || "").toLowerCase();
        const isOfficial =
          role === "RECEPTION"
            ? isReceptionIdentity(tId, tEmail)
            : BARBERS.some((b) => b.id === tId || b.email.toLowerCase() === tEmail);
        if (!isOfficial) {
          (token as any).invalidated = true;
          token.id = "";
          token.role = "INVALID";
          token.barberId = null;
          token.name = "";
          token.email = "";
        }
      }

      return token;
    },
    async session({ session, token }) {
      if ((token as any)?.invalidated || token?.role === "INVALID") {
        return { expires: session.expires } as any;
      }
      if (token && session.user) {
        (session.user as any).id = token.id;
        (session.user as any).role = token.role;
        (session.user as any).barberId = token.barberId;
        session.user.name = token.name;
        session.user.email = token.email;
        (session.user as any).phone = token.phone;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 dias
  },
};
