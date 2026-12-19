export interface ServiceItem {
  id: string;
  name: string;
  category: "combo" | "corte" | "barba" | "estetica" | "quimica";
  categoryLabel: string;
  description: string;
  price: number;
  duration: number; // minutos
  commissionRate: number; // Ex: 0.50, 0.48, 0.45, 0.40
  image: string;
  badge?: string;
  isCombo?: boolean;
  highlight?: boolean;
  index: string;
  tags?: string[];
  ritualSteps?: string[];
}

export const OFFICIAL_SERVICES: ServiceItem[] = [
  // ── COMBOS & PLANOS MENSAIS ──
  {
    id: "corte-barba-sobrancelha",
    index: "01",
    name: "Corte + Barba & Sobrancelha com Navalha",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Pacote completo na Unidade Matriz com corte personalizado, barba modelada na navalha e acabamento cirúrgico de sobrancelha. Aos sábados atendimento por ordem de chegada.",
    price: 100,
    duration: 40,
    commissionRate: 0.50,
    image: "/studio/pf-hero-2.jpg",
    badge: "MAIS COMPLETO",
    isCombo: true,
    highlight: true,
    tags: ["Visual Completo", "Barba na Navalha", "Sobrancelha"],
    ritualSteps: [
      "Consultoria de estilo e alinhamento facial",
      "Corte masculino na tesoura ou máquina",
      "Modelagem de barba e acabamento na navalha",
      "Limpeza precisa da sobrancelha e finalização",
    ],
  },
  {
    id: "combo-corte-e-barba",
    index: "02",
    name: "Combo Corte e Barba",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Corte masculino completo alinhado à barba modelada na navalha com espuma e finalização profissional. Aos sábados atendimento por ordem de chegada.",
    price: 85,
    duration: 45,
    commissionRate: 0.50,
    image: "/studio/pf-hero-1.jpg",
    badge: "COMBO CLÁSSICO",
    isCombo: true,
    highlight: true,
    tags: ["Corte Completo", "Barba na Navalha"],
  },
  {
    id: "plano-4-corte-4-barba",
    index: "03",
    name: "Plano 4 Cortes e 4 Barbas / Mês",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Assinatura mensal válida para 30 dias com 1 atendimento por semana (corte + barba), renovável mensalmente.",
    price: 240,
    duration: 60,
    commissionRate: 0.50,
    image: "/studio/pf-hero-3.jpg",
    badge: "ASSINATURA VIP",
    isCombo: true,
    highlight: true,
    tags: ["4 Cortes + 4 Barbas", "1x Por Semana", "Renovável Mensalmente"],
  },
  {
    id: "plano-corte-mensal",
    index: "04",
    name: "Plano de Corte Mensal (4 Cortes)",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "4 cortes no mês podendo ser utilizado de segunda a quinta-feira para manter o cabelo sempre alinhado.",
    price: 120,
    duration: 30,
    commissionRate: 0.50,
    image: "/studio/pf-hero-1.jpg",
    badge: "SEG A QUI",
    isCombo: true,
    tags: ["4 Cortes no Mês", "Segunda a Quinta"],
  },
  {
    id: "pacote-barba-mensal",
    index: "05",
    name: "Pacote 4 Barbas Mensal",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Pacote mensal com 4 sessões de barba na navalha, válido de segunda a quinta-feira.",
    price: 120,
    duration: 40,
    commissionRate: 0.50,
    image: "/studio/pf-interior-1.jpg",
    badge: "SEG A QUI",
    isCombo: true,
    tags: ["4 Barbas no Mês", "Segunda a Quinta"],
  },

  // ── CORTES ──
  {
    id: "corte",
    index: "06",
    name: "Corte",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Corte masculino na tesoura ou máquina com acabamento preciso. Aos sábados nosso atendimento segue por ordem de chegada.",
    price: 45,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-hero-1.jpg",
    badge: "CLÁSSICO",
    highlight: true,
    tags: ["Degradê", "Social", "Tesoura & Máquina"],
  },
  {
    id: "corte-e-sobrancelha",
    index: "07",
    name: "Corte e Sobrancelha",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Corte masculino completo combinado com limpeza e alinhamento natural da sobrancelha na navalha.",
    price: 60,
    duration: 45,
    commissionRate: 0.50,
    image: "/studio/pf-hero-2.jpg",
    badge: "COMBO RÁPIDO",
    tags: ["Corte", "Sobrancelha Navalha"],
  },
  {
    id: "corte-e-pigmento",
    index: "08",
    name: "Corte e Pigmento",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Corte personalizado acompanhado de pigmentação para realce de contornos e preenchimento uniforme.",
    price: 75,
    duration: 50,
    commissionRate: 0.48,
    image: "/studio/pf-hero-3.jpg",
    badge: "DESTAQUE",
    tags: ["Corte", "Pigmentação"],
  },
  {
    id: "pezinho",
    index: "09",
    name: "Pezinho do Cabelo",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Alinhamento das linhas da nuca e laterais com acabamento preciso na máquina e lâmina.",
    price: 20,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-equipe-1.jpg",
    badge: "MANUTENÇÃO",
    tags: ["Contorno Nítido", "Nuca & Laterais"],
  },
  {
    id: "escovar-cabelo",
    index: "10",
    name: "Escovar Cabelo",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Alinhamento, modelagem térmica com escova e finalização profissional para o dia a dia ou eventos.",
    price: 25,
    duration: 15,
    commissionRate: 0.50,
    image: "/studio/pf-hero-2.jpg",
    badge: "RÁPIDO",
    tags: ["Modelagem", "Finalização"],
  },

  // ── BARBA & PIGMENTAÇÃO ──
  {
    id: "barba",
    index: "11",
    name: "Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Alinhamento, simetria e desenho da barba na navalha com espuma e finalização profissional.",
    price: 40,
    duration: 40,
    commissionRate: 0.50,
    image: "/studio/pf-interior-1.jpg",
    badge: "PRECISÃO",
    highlight: true,
    tags: ["Navalha", "Simetria Facial"],
  },
  {
    id: "aparar-barba",
    index: "12",
    name: "Aparar Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Manutenção prática do volume e alinhamento dos fios da barba.",
    price: 15,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-equipe-1.jpg",
    badge: "MANUTENÇÃO",
    tags: ["Controle de Volume", "Rápido"],
  },
  {
    id: "pigmentacao-barba",
    index: "13",
    name: "Pigmento de Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Preenchimento de falhas e realce natural da densidade e contorno da barba.",
    price: 35,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-hero-3.jpg",
    badge: "DEFINIÇÃO",
    tags: ["Preenchimento", "Contorno Nítido"],
  },

  // ── ESTÉTICA & TRATAMENTOS ──
  {
    id: "sobrancelha-navalha",
    index: "14",
    name: "Sobrancelha Navalha",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Limpeza e alinhamento masculino na lâmina preservando a naturalidade do desenho.",
    price: 20,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-hero-1.jpg",
    badge: "NAVALHA",
    tags: ["Design Masculino", "Naturalidade"],
  },
  {
    id: "sobrancelha-cera",
    index: "15",
    name: "Sobrancelha com Cera",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Design definido e remoção limpa dos excessos com cera para maior durabilidade.",
    price: 30,
    duration: 40,
    commissionRate: 0.48,
    image: "/studio/pf-interior-1.jpg",
    badge: "DURABILIDADE",
    tags: ["Cera", "Contorno Limpo"],
  },
  {
    id: "depilacao-nariz",
    index: "16",
    name: "Depilação de Nariz",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Remoção higiênica e prática com cera apropriada.",
    price: 25,
    duration: 30,
    commissionRate: 0.48,
    image: "/studio/pf-campos-fachada.jpg",
    badge: "HIGIENE",
    tags: ["Cera", "Higiênico"],
  },
  {
    id: "depilacao-orelha",
    index: "17",
    name: "Depilação de Orelha",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Remoção limpa e confortável dos pelos da orelha com cera.",
    price: 25,
    duration: 30,
    commissionRate: 0.48,
    image: "/studio/pf-campos-fachada.jpg",
    badge: "HIGIENE",
    tags: ["Cera", "Acabamento Limpo"],
  },
  {
    id: "limpeza-pele",
    index: "18",
    name: "Limpeza de Pele Básica",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Higienização facial para remover impurezas, excesso de oleosidade e renovar a pele.",
    price: 40,
    duration: 30,
    commissionRate: 0.48,
    image: "/studio/pf-hero-3.jpg",
    badge: "CUIDADO FACIAL",
    tags: ["Limpeza Facial", "Oleosidade"],
  },
  {
    id: "hidratacao-aneethun",
    index: "19",
    name: "Hidratação Linha A (Aneethun)",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Hidratação profissional com Linha A Aneethun para brilho, maciez e nutrição dos fios.",
    price: 50,
    duration: 30,
    commissionRate: 0.40,
    image: "/studio/pf-interior-1.jpg",
    badge: "ANEETHUN",
    tags: ["Nutrição", "Brilho & Maciez"],
  },
  {
    id: "tratamento-capilar",
    index: "20",
    name: "Tratamento Capilar",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Tratamento intensivo para fortalecimento, recuperação e saúde do couro cabeludo e fios.",
    price: 60,
    duration: 30,
    commissionRate: 0.48,
    image: "/studio/pf-interior-1.jpg",
    badge: "RECONSTRUÇÃO",
    tags: ["Fortalecimento", "Saúde Capilar"],
  },

  // ── COLORAÇÃO & QUÍMICA (40% A 50% POR SERVIÇO) ──
  {
    id: "coloracao",
    index: "21",
    name: "Coloração",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Coloração capilar ou cobertura profissional com tonalização uniforme e acabamento natural.",
    price: 70,
    duration: 45,
    commissionRate: 0.40,
    image: "/studio/pf-equipe-1.jpg",
    badge: "QUÍMICA",
    tags: ["Coloração", "Tonalização"],
  },
  {
    id: "mao-de-obra-coloracao",
    index: "22",
    name: "Mão de Obra Aplicação de Coloração",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Tintura trazida pelo cliente; serviço cobre a aplicação profissional do barbeiro.",
    price: 50,
    duration: 30,
    commissionRate: 0.50,
    image: "/studio/pf-equipe-1.jpg",
    badge: "MÃO DE OBRA",
    tags: ["Aplicação", "Tintura do Cliente"],
  },
  {
    id: "selagem",
    index: "23",
    name: "Selagem Cabelo Curto",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Alinhamento térmico capilar para cabelos curtos: redução de volume, disciplina e controle de frizz.",
    price: 120,
    duration: 45,
    commissionRate: 0.45,
    image: "/studio/pf-hero-2.jpg",
    badge: "CURTO · 45%",
    tags: ["Selagem Térmica", "Cabelo Curto"],
  },
  {
    id: "selagem-medio",
    index: "24",
    name: "Selagem Cabelo Médio",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Alinhamento térmico capilar para cabelos médios: redução de volume, maciez e controle de frizz.",
    price: 150,
    duration: 60,
    commissionRate: 0.45,
    image: "/studio/pf-hero-2.jpg",
    badge: "MÉDIO · 45%",
    tags: ["Selagem Térmica", "Cabelo Médio"],
  },
  {
    id: "selagem-longo",
    index: "25",
    name: "Selagem Cabelo Longo",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Alinhamento térmico capilar para cabelos longos: disciplina profunda dos fios e redução de frizz.",
    price: 180,
    duration: 75,
    commissionRate: 0.45,
    image: "/studio/pf-hero-2.jpg",
    badge: "LONGO · 45%",
    tags: ["Selagem Térmica", "Cabelo Longo"],
  },
  {
    id: "relaxamento",
    index: "26",
    name: "Relaxamento",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Relaxamento capilar seguro para soltura dos fios e facilidade no penteado diário.",
    price: 50,
    duration: 40,
    commissionRate: 0.45,
    image: "/studio/pf-hero-1.jpg",
    badge: "QUÍMICA",
    tags: ["Relaxamento", "Controle dos Fios"],
  },
  {
    id: "luzes-touca",
    index: "27",
    name: "Luzes Touca",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Mechas e iluminação na touca para destaque e contraste personalizado no corte.",
    price: 140,
    duration: 160,
    commissionRate: 0.40,
    image: "/studio/pf-hero-3.jpg",
    badge: "LUZES",
    tags: ["Mechas", "Iluminação"],
  },
  {
    id: "descoloracao-global",
    index: "28",
    name: "Descoloração Global",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Descoloração global e platinado completo com proteção dos fios e finalização.",
    price: 200,
    duration: 195,
    commissionRate: 0.40,
    image: "/studio/pf-campos-fachada.jpg",
    badge: "PLATINADO",
    tags: ["Platinado Global", "Descoloração"],
  },
];

export function getServiceById(id?: string | null): ServiceItem | undefined {
  if (!id) return undefined;
  const lower = id.toLowerCase().trim();

  // Compatibilidade com IDs antigos/aliases
  if (lower === "corte" || lower === "corte-cabelo") return OFFICIAL_SERVICES.find((s) => s.id === "corte");
  if (lower === "combo-corte-barba" || lower === "corte-barba" || lower === "corte&barba" || lower === "combo-corte-e-barba") {
    return OFFICIAL_SERVICES.find((s) => s.id === "combo-corte-e-barba");
  }
  if (lower === "combo-completo" || lower === "combo-corte-barba-sobrancelha" || lower === "combo-black") {
    return OFFICIAL_SERVICES.find((s) => s.id === "corte-barba-sobrancelha");
  }
  if (lower === "corte-sobrancelha" || lower === "corte-e-sobrancelha") {
    return OFFICIAL_SERVICES.find((s) => s.id === "corte-e-sobrancelha");
  }
  if (lower === "corte-pigmento" || lower === "corte-pigmentacao" || lower === "corte-e-pigmento") {
    return OFFICIAL_SERVICES.find((s) => s.id === "corte-e-pigmento");
  }
  if (lower === "sobrancelha") return OFFICIAL_SERVICES.find((s) => s.id === "sobrancelha-navalha");
  if (lower === "pigmentacao") return OFFICIAL_SERVICES.find((s) => s.id === "pigmentacao-barba");
  if (lower === "selagem-corte-hidratacao" || lower === "selagem-curto" || lower === "selagem-cabelo-curto") {
    return OFFICIAL_SERVICES.find((s) => s.id === "selagem");
  }
  if (lower === "selagem-cabelo-medio") return OFFICIAL_SERVICES.find((s) => s.id === "selagem-medio");
  if (lower === "selagem-cabelo-longo") return OFFICIAL_SERVICES.find((s) => s.id === "selagem-longo");
  if (lower === "luzes-corte-hidratacao") return OFFICIAL_SERVICES.find((s) => s.id === "luzes-touca");
  if (lower === "platinado-corte-hidratacao") return OFFICIAL_SERVICES.find((s) => s.id === "descoloracao-global");
  if (lower === "plano-4-servicos" || lower === "plano-4-corte-barba") {
    return OFFICIAL_SERVICES.find((s) => s.id === "plano-4-corte-4-barba");
  }

  return OFFICIAL_SERVICES.find(
    (s) => s.id === id || s.name.toLowerCase() === lower || s.id === lower
  );
}

/**
 * Consolida 1 ou mais serviços selecionados em um objeto ServiceItem único
 * com preço e duração somados e ID determinístico para compatibilidade com Prisma/agenda.
 */
export function buildCombinedService(ids: Array<string | null | undefined>): ServiceItem {
  const uniqueServices: ServiceItem[] = [];
  const seen = new Set<string>();

  for (const rawId of ids) {
    const svc = getServiceById(rawId);
    if (svc && !seen.has(svc.id)) {
      seen.add(svc.id);
      uniqueServices.push(svc);
    }
  }

  if (uniqueServices.length === 0) {
    return OFFICIAL_SERVICES[0];
  }
  if (uniqueServices.length === 1) {
    return uniqueServices[0];
  }

  const joinedIds = uniqueServices.map((s) => s.id).join("+");
  const compactHash = Array.from(joinedIds)
    .reduce((acc, ch) => ((acc * 31 + ch.charCodeAt(0)) >>> 0), 7)
    .toString(36);
  const combinedId = joinedIds.length <= 72 ? `multi-${joinedIds}` : `multi-${uniqueServices.length}-${compactHash}`;

  const totalPrice = Math.round(uniqueServices.reduce((acc, s) => acc + s.price, 0) * 100) / 100;
  const totalBarberShare = uniqueServices.reduce((acc, s) => acc + s.price * s.commissionRate, 0);
  const combinedRate = totalPrice > 0 ? Math.round((totalBarberShare / totalPrice) * 10000) / 10000 : 0.48;
  const totalDuration = uniqueServices.reduce((acc, s) => acc + s.duration, 0);
  const hasChemical = uniqueServices.some((s) => s.category === "quimica");

  return {
    id: combinedId,
    index: uniqueServices[0].index,
    name: uniqueServices.map((s) => s.name).join(" + "),
    category: hasChemical ? "quimica" : uniqueServices[0].category,
    categoryLabel: uniqueServices.length > 1 ? "Múltiplos Serviços" : uniqueServices[0].categoryLabel,
    description: `Serviços selecionados: ${uniqueServices.map((s) => s.name).join(" + ")}.`,
    price: totalPrice,
    duration: totalDuration,
    commissionRate: combinedRate,
    image: uniqueServices[0].image,
    badge: `${uniqueServices.length} SERVIÇOS`,
  };
}

export function resolveServiceIdsFromAppointment(
  service?: { id?: string | null; name?: string | null } | null
): string[] {
  if (!service) return [];
  if (service.name && service.name.includes(" + ")) {
    const parts = service.name.split(" + ").map((p) => p.trim()).filter(Boolean);
    const ids = parts.map((p) => getServiceById(p)?.id).filter(Boolean) as string[];
    if (ids.length > 0) return ids;
  }
  const single = getServiceById(service.id) || getServiceById(service.name);
  return single ? [single.id] : [];
}
