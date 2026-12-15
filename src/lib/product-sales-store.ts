import fs from "fs";
import path from "path";
import { getBrazilDateAndTimeString } from "@/lib/timezone";

export interface StoredProductSale {
  id: string;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  commissionRate: number;
  barberCommission: number;
  houseShare: number;
  paymentMethod: string;
  barberId: string;
  barberName: string;
  appointmentId?: string | null;
  clientName?: string | null;
  soldAt: string;
  createdAt: string;
}

const DISK_FILE =
  process.env.VERCEL || process.env.NODE_ENV === "production"
    ? path.join("/tmp", "pf_product_sales.json")
    : path.join(process.cwd(), "src", "data", "product_sales.json");

declare global {
  var __pf_product_sales: StoredProductSale[] | undefined;
}

function loadFromDisk(): StoredProductSale[] {
  try {
    if (fs.existsSync(DISK_FILE)) {
      const raw = fs.readFileSync(DISK_FILE, "utf-8");
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveToDisk(list: StoredProductSale[]) {
  try {
    const dir = path.dirname(DISK_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DISK_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch {}
}

export function getAllStoredProductSales(): StoredProductSale[] {
  if (!global.__pf_product_sales) {
    global.__pf_product_sales = loadFromDisk();
  }
  return global.__pf_product_sales || [];
}

export function addStoredProductSales(items: StoredProductSale[]): void {
  const all = getAllStoredProductSales();
  const next = [...items, ...all];
  global.__pf_product_sales = next;
  saveToDisk(next);
}

export function removeStoredProductSale(id: string): void {
  const all = getAllStoredProductSales().filter((s) => s.id !== id);
  global.__pf_product_sales = all;
  saveToDisk(all);
}

export function getStoredProductSalesForDate(dateStr: string, barberId?: string | null): StoredProductSale[] {
  return getAllStoredProductSales().filter((s) => {
    const dStr = getBrazilDateAndTimeString(s.soldAt).date;
    const matchBarber = !barberId || barberId === "all" || s.barberId === barberId;
    return dStr === dateStr && matchBarber;
  });
}
