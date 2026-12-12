import { BARBERS } from "@/lib/barbers";

export type ExpenseCategory = "FIXA" | "INSUMOS" | "VALE" | "OUTROS";

export interface ParsedExpense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  barberId: string;
  barberName?: string;
  date: string;
  createdAt: string;
}

const META_REGEX = /\s*\[\[CAT:(FIXA|INSUMOS|VALE|OUTROS)\|BARBER:([a-zA-Z0-9_-]+)\]\]\s*$/;

export function encodeExpenseDescription(
  description: string,
  category: ExpenseCategory = "OUTROS",
  barberId: string = "studio"
): string {
  const clean = description.replace(META_REGEX, "").trim().slice(0, 180);
  const safeBarber = /^[a-zA-Z0-9_-]+$/.test(barberId) ? barberId : "studio";
  return `${clean} [[CAT:${category}|BARBER:${safeBarber}]]`;
}

export function parseExpenseRecord(exp: {
  id: string;
  description: string;
  amount: number;
  date: Date | string;
  createdAt?: Date | string;
}): ParsedExpense {
  const raw = exp.description || "";
  const match = raw.match(META_REGEX);

  let category: ExpenseCategory = "OUTROS";
  let barberId: string = "studio";
  let cleanDescription = raw;

  if (match) {
    category = match[1] as ExpenseCategory;
    barberId = match[2];
    cleanDescription = raw.replace(META_REGEX, "").trim();
  }

  let barberName: string | undefined;
  if (barberId && barberId !== "studio") {
    const foundBarber = BARBERS.find((b) => b.id === barberId);
    barberName = foundBarber?.name || barberId;
  }

  return {
    id: exp.id,
    description: cleanDescription,
    amount: Number(exp.amount) || 0,
    category,
    barberId,
    barberName,
    date: typeof exp.date === "string" ? exp.date : exp.date.toISOString(),
    createdAt: exp.createdAt
      ? typeof exp.createdAt === "string"
        ? exp.createdAt
        : exp.createdAt.toISOString()
      : typeof exp.date === "string"
      ? exp.date
      : exp.date.toISOString(),
  };
}
