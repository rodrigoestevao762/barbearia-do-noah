import { OFFICIAL_SERVICES, getServiceById, type ServiceItem } from "@/lib/services";

export interface BarberData {
  id: string;
  name: string;
  email: string;
  phone: string; // WhatsApp com DDI e DDD
  phoneDisplay: string;
  role: "ADMIN" | "BARBER";
  specialty: string;
  avatar: string;
  bio: string;
  commissionRate: number; // Padrão base (0.48) — taxa exata varia por serviço (40% a 50%)
  chemicalCommissionRate: number; // 0.40 para coloração, luzes, descoloração e hidratação
  isOwner?: boolean;
  aliases?: string[];
}

export const OWNER_BARBER_ID = "barbeiro-pedro";

// Regra oficial Pedro Figueira Barbearia (Unidade Matriz):
// - 50%: Combos/Planos selecionados, Barba (R$ 40), Escovar Cabelo, Corte e Sobrancelha, Mão de Obra Coloração
// - 48%: Corte (R$ 45), Corte e Pigmento, Pezinho, Aparar Barba, Pigmento de Barba, Sobrancelha, Depilação, Limpeza, Tratamento Capilar
// - 45%: Selagem (Curto/Médio/Longo) e Relaxamento
// - 40%: Hidratação Linha A (Aneethun), Coloração, Luzes Touca e Descoloração Global
export const GENERAL_BARBER_RATE = 0.48;
export const GENERAL_HOUSE_RATE = 0.52;
export const CHEMICAL_BARBER_RATE = 0.40;
export const CHEMICAL_HOUSE_RATE = 0.60;

// Aliases de compatibilidade de taxa
export const OWNER_COMMISSION_RATE = 1.0;
export const HOUSE_COMMISSION_RATE = GENERAL_HOUSE_RATE;
export const BARBER_COMMISSION_RATE = GENERAL_BARBER_RATE;

export const BARBERS: BarberData[] = [
  {
    id: "barbeiro-pedro",
    name: "Pedro Figueira",
    email: "pedrofigueirabarbearia@gmail.com",
    phone: "5565992378251",
    phoneDisplay: "(65) 99237-8251",
    role: "ADMIN",
    specialty: "Gestor, Corte Social, Barba, Selagem & Acabamentos",
    avatar: "/barbers/pedro-figueira.jpg",
    bio: "Fundador e Gestor da Pedro Figueira Barbearia (Unidade Matriz — Campos Elíseos).",
    commissionRate: 1.0,
    chemicalCommissionRate: 1.0,
    isOwner: true,
    aliases: [
      "pedro",
      "pedro figueira",
      "figueira",
      "pedro campos",
      "admin",
      "65992378251",
      "992378251",
    ],
  },
  {
    id: "barbeiro-eric",
    name: "Eric Caio",
    email: "ericdbx13@gmail.com",
    phone: "5565993368553",
    phoneDisplay: "(65) 99336-8553",
    role: "BARBER",
    specialty: "Cortes Modernos, Degradê & Navalha",
    avatar: "/barbers/eric-caio.jpg",
    bio: "Barbeiro profissional da Unidade Matriz especialista em degradê e acabamentos precisos.",
    commissionRate: GENERAL_BARBER_RATE,
    chemicalCommissionRate: CHEMICAL_BARBER_RATE,
    isOwner: false,
    aliases: ["eric", "eric caio", "65993368553", "993368553"],
  },
  {
    id: "barbeiro-lucas",
    name: "Lucas",
    email: "lucasmimosiano@gmail.com",
    phone: "5565999534732",
    phoneDisplay: "(65) 99953-4732",
    role: "BARBER",
    specialty: "Cortes Contemporâneos, Visagismo & Estilo",
    avatar: "/barbers/lucas.jpg",
    bio: "Barbeiro profissional da Unidade Matriz focado em estilo contemporâneo e atendimento completo.",
    commissionRate: GENERAL_BARBER_RATE,
    chemicalCommissionRate: CHEMICAL_BARBER_RATE,
    isOwner: false,
    aliases: ["lucas", "65999534732", "999534732"],
  },
  {
    id: "barbeiro-tierry",
    name: "Tierry",
    email: "lucastierry088@gmail.com",
    phone: "5565999207887",
    phoneDisplay: "(65) 99920-7887",
    role: "BARBER",
    specialty: "Degradê na Navalha, Barboterapia & Alinhamento",
    avatar: "/barbers/tierry.jpg",
    bio: "Barbeiro profissional da Unidade Matriz especialista em barboterapia e alinhamento fino.",
    commissionRate: GENERAL_BARBER_RATE,
    chemicalCommissionRate: CHEMICAL_BARBER_RATE,
    isOwner: false,
    aliases: ["tierry", "tierri", "tierry barbeiro", "tierri barbeiro", "65999207887", "999207887"],
  },
  {
    id: "barbeiro-matheus",
    name: "Matheus",
    email: "matheussilvasiqueira2@gmail.com",
    phone: "5565996791812",
    phoneDisplay: "(65) 99679-1812",
    role: "BARBER",
    specialty: "Cortes Masculinos, Social & Acabamentos",
    avatar: "/barbers/matheus.jpg",
    bio: "Barbeiro profissional da Unidade Matriz com precisão técnica em tesoura, máquina e barba.",
    commissionRate: GENERAL_BARBER_RATE,
    chemicalCommissionRate: CHEMICAL_BARBER_RATE,
    isOwner: false,
    aliases: ["matheus", "matheus barbeiro", "65996791812", "996791812"],
  },
  {
    id: "barbeiro-gustavo",
    name: "Gustavo",
    email: "gusstavomelo17@gmail.com",
    phone: "5565981045047",
    phoneDisplay: "(65) 98104-5047",
    role: "BARBER",
    specialty: "Corte Masculino, Social, Barba & Sobrancelha",
    avatar: "/barbers/gustavo.jpg",
    bio: "Barbeiro profissional da Unidade Matriz dedicado a cortes clássicos, modernos e cuidados faciais.",
    commissionRate: GENERAL_BARBER_RATE,
    chemicalCommissionRate: CHEMICAL_BARBER_RATE,
    isOwner: false,
    aliases: ["gustavo", "gustavo barbeiro", "65981045047", "981045047"],
  },
];

export const EMPLOYEE_BARBERS = BARBERS.filter((b) => !b.isOwner);

export function isOwnerBarberId(barberId?: string | null): boolean {
  if (!barberId) return true; // Sem barberId pertence à cadeira do gestor/matriz
  return barberId === OWNER_BARBER_ID;
}

export function getBarberById(id?: string | null): BarberData {
  if (!id) return BARBERS[0];
  const found = BARBERS.find((b) => b.id === id);
  return found || BARBERS[0];
}

export function getBarberByEmail(email?: string | null): BarberData {
  if (!email) return BARBERS[0];
  const lower = email.toLowerCase().trim();
  const found = BARBERS.find((b) => b.email.toLowerCase() === lower);
  return found || BARBERS[0];
}

const CHEMICAL_KEYWORDS_REGEX =
  /colora|luzes|selagem|relaxamento|descolora|platinado|qu[ií]mica/i;

export function isChemicalService(service?: {
  id?: string | null;
  name?: string | null;
  category?: string | null;
} | null): boolean {
  if (!service) return false;
  if (service.category === "quimica") return true;
  const target = `${service.id || ""} ${service.name || ""}`;
  return CHEMICAL_KEYWORDS_REGEX.test(target);
}

function findCatalogService(service?: {
  id?: string | null;
  name?: string | null;
} | null): ServiceItem | undefined {
  if (!service) return undefined;
  const id = (service.id || "").trim();
  const name = (service.name || "").trim();
  const lowerName = name.toLowerCase();

  // Serviços combinados dinâmicos ("multi-..." ou "extra-...") não devem bater em alias único pelo ID genérico
  if (id && !id.startsWith("extra-") && !id.startsWith("multi-")) {
    const byId = getServiceById(id);
    if (byId) return byId;
  }

  if (lowerName) {
    const exactByName = OFFICIAL_SERVICES.find(
      (s) => s.name.toLowerCase() === lowerName
    );
    if (exactByName) return exactByName;

    // Compatibilidade com nome histórico "Selagem" (antes da divisão Curto/Médio/Longo)
    if (lowerName === "selagem") {
      return OFFICIAL_SERVICES.find((s) => s.id === "selagem");
    }
  }

  return undefined;
}

function fallbackRateByText(target: string): number {
  const lower = target.toLowerCase().trim();
  if (/m[aã]o de obra.*colora[cç][aã]o/i.test(lower)) return 0.50;
  if (/escovar/i.test(lower)) return 0.50;
  if (/combo corte e barba|corte e sobrancelha|corte \+ barba & sobrancelha/i.test(lower)) return 0.50;
  if (/plano 4 cortes|plano de corte mensal|pacote 4 barbas/i.test(lower)) return 0.50;
  if (/^barba$/i.test(lower)) return 0.50;
  if (/selagem|relaxamento/i.test(lower)) return 0.45;
  if (/hidrata[cç][aã]o|colora[cç][aã]o|luzes|descolora[cç][aã]o|platinado/i.test(lower)) {
    return CHEMICAL_BARBER_RATE;
  }
  return GENERAL_BARBER_RATE;
}

export function getServiceCommissionRate(
  service?: {
    id?: string | null;
    name?: string | null;
    category?: string | null;
    commissionRate?: number | null;
  } | null,
  isOwner = false
): number {
  if (isOwner) return 1.0;
  if (!service) return GENERAL_BARBER_RATE;
  if (typeof service.commissionRate === "number" && service.commissionRate > 0) {
    return service.commissionRate;
  }

  const catalogMatch = findCatalogService(service);
  if (catalogMatch) return catalogMatch.commissionRate;

  return fallbackRateByText(`${service.name || ""} ${service.id || ""}`);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

function splitCombinedServiceNames(svcName: string): string[] {
  const plusCatalogNames = OFFICIAL_SERVICES.filter((s) => s.name.includes(" + ")).sort(
    (a, b) => b.name.length - a.name.length
  );
  let normalized = svcName;
  const placeholders: Array<{ token: string; original: string }> = [];

  plusCatalogNames.forEach((svc, idx) => {
    const escaped = svc.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "gi");
    if (regex.test(normalized)) {
      const token = `__SVC_PLUS_${idx}__`;
      normalized = normalized.replace(regex, token);
      placeholders.push({ token, original: svc.name });
    }
  });

  return normalized
    .split(" + ")
    .map((part) => {
      let restored = part.trim();
      for (const p of placeholders) {
        restored = restored.replace(p.token, p.original);
      }
      return restored;
    })
    .filter(Boolean);
}

/**
 * Calcula o repasse exato de um atendimento:
 * - Gestor (Pedro Figueira): 100% casa / produção própria
 * - Barbeiros (Eric, Lucas, Tierry, Matheus, Gustavo):
 *   * 50% / 48% / 45% / 40% conforme a tabela oficial por serviço
 *   * Suporta múltiplos serviços combinados com '+' (ex: "Corte + Barba + Luzes Touca") calculando parte por parte!
 */
export function computeAppointmentSplit(
  apt: {
    barberId?: string | null;
    service?: {
      id?: string | null;
      name?: string | null;
      category?: string | null;
      price?: number | null;
      commissionRate?: number | null;
    } | null;
  },
  forceOwner?: boolean
): {
  gross: number;
  barberShare: number;
  houseShare: number;
  rate: number;
  hasChemical: boolean;
} {
  const gross = round2(Number(apt.service?.price || 0));
  if (gross <= 0) {
    return { gross: 0, barberShare: 0, houseShare: 0, rate: 0, hasChemical: false };
  }

  const owner =
    typeof forceOwner === "boolean" ? forceOwner : isOwnerBarberId(apt.barberId);
  if (owner) {
    return {
      gross,
      barberShare: gross,
      houseShare: gross,
      rate: 1.0,
      hasChemical: false,
    };
  }

  const svcName = (apt.service?.name || "").trim();
  const singleCatalog = findCatalogService(apt.service);

  // 1) Serviço único do catálogo (ou com comissão explicitada e sem composição '+')
  if (
    singleCatalog &&
    !apt.service?.id?.startsWith("extra-") &&
    !apt.service?.id?.startsWith("multi-")
  ) {
    const rate = singleCatalog.commissionRate;
    const barberShare = round2(gross * rate);
    return {
      gross,
      barberShare,
      houseShare: round2(gross - barberShare),
      rate,
      hasChemical: singleCatalog.category === "quimica" || rate < GENERAL_BARBER_RATE,
    };
  }

  // 2) Múltiplos serviços combinados ("multi-...", "extra-..." ou nomes ligados por " + ")
  if (
    apt.service?.id?.startsWith("extra-") ||
    apt.service?.id?.startsWith("multi-") ||
    svcName.includes(" + ")
  ) {
    const parts = splitCombinedServiceNames(svcName);
    if (parts.length > 1) {
      const matchedItems: Array<{ price: number; rate: number; hasChem: boolean }> = [];
      const unmatchedParts: Array<{ name: string; rate: number; hasChem: boolean }> = [];

      for (const part of parts) {
        const cat = findCatalogService({ name: part });
        if (cat) {
          matchedItems.push({
            price: cat.price,
            rate: cat.commissionRate,
            hasChem: cat.category === "quimica" || cat.commissionRate < GENERAL_BARBER_RATE,
          });
        } else {
          const r = fallbackRateByText(part);
          unmatchedParts.push({
            name: part,
            rate: r,
            hasChem: isChemicalService({ name: part }) || r < GENERAL_BARBER_RATE,
          });
        }
      }

      if (matchedItems.length > 0) {
        const matchedGross = round2(matchedItems.reduce((s, x) => s + x.price, 0));
        const matchedShare = matchedItems.reduce((s, x) => s + x.price * x.rate, 0);
        let barberShare = 0;

        if (unmatchedParts.length === 0 && matchedGross > 0) {
          barberShare =
            Math.abs(gross - matchedGross) < 0.01
              ? round2(matchedShare)
              : round2((matchedShare / matchedGross) * gross);
        } else {
          const remainingGross = round2(gross - matchedGross);
          if (remainingGross >= 0) {
            const avgUnmatchedRate =
              unmatchedParts.reduce((s, x) => s + x.rate, 0) / unmatchedParts.length;
            barberShare = round2(matchedShare + remainingGross * avgUnmatchedRate);
          } else {
            barberShare = round2((matchedShare / matchedGross) * gross);
          }
        }

        const houseShare = round2(gross - barberShare);
        const anyChem =
          isChemicalService(apt.service) ||
          matchedItems.some((x) => x.hasChem) ||
          unmatchedParts.some((x) => x.hasChem);
        return {
          gross,
          barberShare,
          houseShare,
          rate: round2((barberShare / gross) * 100) / 100,
          hasChemical: anyChem,
        };
      }
    }
  }

  // 3) Fallback simples
  const rate = getServiceCommissionRate(apt.service, false);
  const barberShare = round2(gross * rate);
  return {
    gross,
    barberShare,
    houseShare: round2(gross - barberShare),
    rate,
    hasChemical: isChemicalService(apt.service) || rate < GENERAL_BARBER_RATE,
  };
}
