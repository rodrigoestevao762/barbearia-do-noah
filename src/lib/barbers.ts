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
  commissionRate: number; // Padrão 0.48 (serviços gerais) ou 0.40 (coloração & química)
  chemicalCommissionRate: number; // 0.40 para coloração e química (luzes, selagem, descoloração, relaxamento)
  isOwner?: boolean;
  aliases?: string[];
}

export const OWNER_BARBER_ID = "barbeiro-pedro";

// Regra oficial Pedro Figueira Barbearia (Unidade Matriz):
// - 48% barbeiro / 52% barbearia nos serviços gerais
// - 40% barbeiro / 60% barbearia em coloração e química (luzes, selagem, relaxamento, descoloração)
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

export function getServiceCommissionRate(
  service?: { id?: string | null; name?: string | null; category?: string | null } | null,
  isOwner = false
): number {
  if (isOwner) return 1.0;
  return isChemicalService(service) ? CHEMICAL_BARBER_RATE : GENERAL_BARBER_RATE;
}

const KNOWN_CHEMICAL_NAMES: { pattern: RegExp; price: number }[] = [
  { pattern: /descolora[cç][aã]o global/i, price: 200 },
  { pattern: /luzes touca|luzes/i, price: 140 },
  { pattern: /selagem/i, price: 120 },
  { pattern: /m[aã]o de obra.*colora[cç][aã]o/i, price: 50 },
  { pattern: /colora[cç][aã]o/i, price: 70 },
  { pattern: /relaxamento/i, price: 50 },
  { pattern: /platinado/i, price: 220 },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Calcula o repasse exato de um atendimento:
 * - Gestor (Pedro Figueira): 100% casa / produção própria
 * - Barbeiro (Eric, Lucas, Tierry, Matheus, Gustavo):
 *   * 48% barbeiro / 52% casa nos serviços gerais
 *   * 40% barbeiro / 60% casa em coloração e química (luzes, selagem, relaxamento, descoloração)
 *   * Suporta serviços combinados com '+' (ex: "Corte + Coloração") calculando parte por parte!
 */
export function computeAppointmentSplit(
  apt: {
    barberId?: string | null;
    service?: {
      id?: string | null;
      name?: string | null;
      category?: string | null;
      price?: number | null;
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
  const hasChemical = isChemicalService(apt.service);

  // Se for um serviço combinado via "Serviço Extra" ou multi-serviço na agenda (ex: "Corte + Coloração")
  if (
    hasChemical &&
    (apt.service?.id?.startsWith("extra-") ||
      apt.service?.id?.startsWith("multi-") ||
      svcName.includes(" + "))
  ) {
    let chemicalAmount = 0;
    const parts = svcName.split(" + ");
    for (const part of parts) {
      if (CHEMICAL_KEYWORDS_REGEX.test(part)) {
        const known = KNOWN_CHEMICAL_NAMES.find((k) => k.pattern.test(part));
        if (known) chemicalAmount += known.price;
      }
    }

    if (chemicalAmount > 0 && chemicalAmount < gross) {
      const chemGross = Math.min(gross, chemicalAmount);
      const genGross = round2(gross - chemGross);
      const barberShare = round2(
        chemGross * CHEMICAL_BARBER_RATE + genGross * GENERAL_BARBER_RATE
      );
      const houseShare = round2(gross - barberShare);
      return {
        gross,
        barberShare,
        houseShare,
        rate: round2(barberShare / gross),
        hasChemical: true,
      };
    }
  }

  const rate = hasChemical ? CHEMICAL_BARBER_RATE : GENERAL_BARBER_RATE;
  const barberShare = round2(gross * rate);
  const houseShare = round2(gross - barberShare);
  return {
    gross,
    barberShare,
    houseShare,
    rate,
    hasChemical,
  };
}
