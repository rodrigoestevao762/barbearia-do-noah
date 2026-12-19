import fs from "fs";
import path from "path";

export type ComandaStatus = "OPEN" | "CLOSED" | "CANCELLED";
export type ComandaItemKind = "SERVICE" | "PRODUCT";

export interface StoredComandaItem {
  id: string;
  comandaId: string;
  kind: ComandaItemKind;
  refId: string;
  name: string;
  category?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  barberId: string;
  barberName: string;
  commissionRate: number;
  createdAt: string;
}

export interface StoredComanda {
  id: string;
  code: number;
  clientName: string;
  clientPhone?: string | null;
  barberId: string;
  barberName: string;
  appointmentId?: string | null;
  status: ComandaStatus;
  paymentMethod?: string | null;
  notes?: string | null;
  totalAmount: number;
  openedBy?: string | null;
  closedBy?: string | null;
  openedAt: string;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  items: StoredComandaItem[];
}

const DISK_FILE =
  process.env.VERCEL || process.env.NODE_ENV === "production"
    ? path.join("/tmp", "pf_comandas.json")
    : path.join(process.cwd(), "src", "data", "comandas.json");

declare global {
  var __pf_comandas: StoredComanda[] | undefined;
}

function loadFromDisk(): StoredComanda[] {
  try {
    if (fs.existsSync(DISK_FILE)) {
      const raw = fs.readFileSync(DISK_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveToDisk(list: StoredComanda[]) {
  try {
    const dir = path.dirname(DISK_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DISK_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {}
}

export function getAllStoredComandas(): StoredComanda[] {
  if (!global.__pf_comandas) {
    global.__pf_comandas = loadFromDisk();
  }
  return global.__pf_comandas || [];
}

export function getStoredComandaById(id: string): StoredComanda | undefined {
  return getAllStoredComandas().find((c) => c.id === id);
}

export function upsertStoredComanda(comanda: StoredComanda): StoredComanda {
  const all = getAllStoredComandas();
  const idx = all.findIndex((c) => c.id === comanda.id);
  const next = idx >= 0 ? all.map((c, i) => (i === idx ? comanda : c)) : [comanda, ...all];
  global.__pf_comandas = next;
  saveToDisk(next);
  return comanda;
}
