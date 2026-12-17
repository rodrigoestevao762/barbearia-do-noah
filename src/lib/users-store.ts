import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { BARBERS } from "@/lib/barbers";
import { RECEPTION_ACCOUNT } from "@/lib/reception";

export interface StoredUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  role: "ADMIN" | "BARBER" | "RECEPTION" | "CLIENT";
  barberId?: string | null;
  createdAt: string;
  aliases?: string[];
}

const DISK_FILE =
  process.env.VERCEL || process.env.NODE_ENV === "production"
    ? path.join("/tmp", "pf_users.json")
    : path.join(process.cwd(), "src", "data", "users.json");

// Hash bcrypt padrão para primeiro acesso dos barbeiros pré-configurados
const DEFAULT_PASSWORD_HASH = "$2b$10$3nbfFPEGUEz5IOBYGT4GXOax0/yVHF25z9UJHNc8qTYD9aDCU5ulO";

const INITIAL_USERS: StoredUser[] = [
  ...BARBERS.map((barber) => ({
    id: barber.id,
    name: barber.name,
    email: barber.email,
    phone: barber.phone,
    passwordHash: DEFAULT_PASSWORD_HASH,
    role: barber.role,
    barberId: barber.id,
    createdAt: "2026-01-01T00:00:00.000Z",
    aliases: barber.aliases || [barber.name.toLowerCase()],
  })),
  {
    id: RECEPTION_ACCOUNT.id,
    name: RECEPTION_ACCOUNT.name,
    email: RECEPTION_ACCOUNT.email,
    phone: null,
    passwordHash: RECEPTION_ACCOUNT.passwordHash,
    role: "RECEPTION",
    barberId: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    aliases: RECEPTION_ACCOUNT.aliases,
  },
];

declare global {
  var __pf_users: StoredUser[] | undefined;
}

function loadUsersFromDisk(): StoredUser[] {
  try {
    if (fs.existsSync(DISK_FILE)) {
      const raw = fs.readFileSync(DISK_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (_) {}
  return [];
}

function saveUsersToDisk(users: StoredUser[]): void {
  try {
    const dir = path.dirname(DISK_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DISK_FILE, JSON.stringify(users, null, 2), "utf-8");
  } catch (_) {}
}

export function getAllStoredUsers(): StoredUser[] {
  if (!global.__pf_users || global.__pf_users.length === 0) {
    const fromDisk = loadUsersFromDisk();
    const mergedMap = new Map<string, StoredUser>();
    INITIAL_USERS.forEach((u) => mergedMap.set(u.id, { ...u }));
    fromDisk.forEach((u: any) => {
      const sanitized: StoredUser = {
        id: u.id,
        name: u.name,
        email: u.email ?? null,
        phone: u.phone ?? null,
        passwordHash: u.passwordHash,
        role: u.role,
        barberId: u.barberId ?? null,
        createdAt: u.createdAt || new Date().toISOString(),
        aliases: u.aliases,
      };
      // Se um barbeiro oficial já redefiniu senha no cache, preserva o novo passwordHash sem reter senha em texto puro
      if (mergedMap.has(u.id) && u.passwordHash && u.passwordHash !== DEFAULT_PASSWORD_HASH) {
        const official = mergedMap.get(u.id)!;
        mergedMap.set(u.id, { ...official, passwordHash: u.passwordHash });
      } else if (!mergedMap.has(u.id)) {
        mergedMap.set(u.id, sanitized);
      }
    });
    global.__pf_users = Array.from(mergedMap.values());
    saveUsersToDisk(global.__pf_users);
  }
  return (global.__pf_users || []).filter(
    (u) => !u.name?.toLowerCase().includes("almir") && !u.id?.includes("almir")
  );
}

export function findStoredUserById(id: string): StoredUser | undefined {
  const users = getAllStoredUsers();
  return users.find((u) => u.id === id);
}

export function findStoredUserByEmailOrPhone(identifier: string): StoredUser | undefined {
  if (!identifier) return undefined;
  const users = getAllStoredUsers();
  const trimmed = identifier.trim().toLowerCase();
  const cleanPhone = identifier.replace(/\D/g, "");

  return users.find((u) => {
    if (u.email && u.email.toLowerCase() === trimmed) {
      return true;
    }

    if (u.aliases && u.aliases.some((a) => a.toLowerCase() === trimmed)) {
      return true;
    }

    if (cleanPhone && u.phone) {
      const uPhoneDigits = u.phone.replace(/\D/g, "");
      if (
        uPhoneDigits === cleanPhone ||
        uPhoneDigits.endsWith(cleanPhone) ||
        cleanPhone.endsWith(uPhoneDigits) ||
        (cleanPhone.length >= 8 && uPhoneDigits.includes(cleanPhone))
      ) {
        return true;
      }
    }

    if (cleanPhone && u.aliases) {
      for (const alias of u.aliases) {
        const aliasDigits = alias.replace(/\D/g, "");
        if (
          aliasDigits &&
          (aliasDigits === cleanPhone ||
            aliasDigits.endsWith(cleanPhone) ||
            cleanPhone.endsWith(aliasDigits) ||
            (cleanPhone.length >= 8 && aliasDigits.includes(cleanPhone)))
        ) {
          return true;
        }
      }
    }

    return false;
  });
}

export function upsertStoredUser(data: {
  id?: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  password?: string;
  role?: "CLIENT";
  allowPasswordUpdate?: boolean;
}): StoredUser {
  const users = getAllStoredUsers();
  const formattedEmail = data.email ? data.email.trim().toLowerCase() : null;
  const cleanPhone = data.phone ? data.phone.replace(/\D/g, "") : null;
  const pwd = data.password ? data.password.trim() : crypto.randomUUID().slice(0, 14);

  let existingIndex = -1;
  if (formattedEmail || cleanPhone) {
    existingIndex = users.findIndex((u) => {
      if (formattedEmail && u.email && u.email.toLowerCase() === formattedEmail) return true;
      if (cleanPhone && u.phone) {
        const uPhoneDigits = u.phone.replace(/\D/g, "");
        if (uPhoneDigits === cleanPhone || uPhoneDigits.endsWith(cleanPhone) || cleanPhone.endsWith(uPhoneDigits)) {
          return true;
        }
      }
      return false;
    });
  }

  if (existingIndex >= 0) {
    const existing = users[existingIndex];
    // Segurança: nunca sobrescreve senha ou conta de usuário existente a menos que explicitamente autorizado
    const shouldUpdatePwd = Boolean(data.allowPasswordUpdate && data.password);
    const updated: StoredUser = {
      ...existing,
      name: data.allowPasswordUpdate && data.name?.trim() ? data.name.trim() : existing.name,
      email: existing.email || formattedEmail,
      phone: existing.phone || cleanPhone,
      passwordHash: shouldUpdatePwd ? bcrypt.hashSync(pwd, 10) : existing.passwordHash,
    };
    users[existingIndex] = updated;
    global.__pf_users = users;
    saveUsersToDisk(users);
    return updated;
  }

  const passwordHash = bcrypt.hashSync(pwd, 10);
  const newUser: StoredUser = {
    id: data.id || `u-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: data.name?.trim() || "Cliente VIP",
    email: formattedEmail,
    phone: cleanPhone,
    passwordHash,
    role: "CLIENT",
    createdAt: new Date().toISOString(),
    aliases: cleanPhone ? [cleanPhone, `(65) ${cleanPhone.slice(-9)}`] : [],
  };

  users.unshift(newUser);
  global.__pf_users = users;
  saveUsersToDisk(users);
  return newUser;
}

export function updateStoredUserPasswordHash(email: string, passwordHash: string): boolean {
  const users = getAllStoredUsers();
  const cleanEmail = email.trim().toLowerCase();
  const idx = users.findIndex((u) => u.email?.toLowerCase() === cleanEmail);
  if (idx < 0) return false;
  users[idx] = { ...users[idx], passwordHash };
  global.__pf_users = users;
  saveUsersToDisk(users);
  return true;
}

export function clearAllStoredUsersExceptAdmin(): void {
  global.__pf_users = [...INITIAL_USERS];
  saveUsersToDisk(global.__pf_users);
}
