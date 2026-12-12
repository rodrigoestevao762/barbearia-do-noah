export interface ServiceItem {
  id: string;
  name: string;
  category: "combo" | "corte" | "barba" | "estetica" | "quimica";
  categoryLabel: string;
  description: string;
  price: number;
  duration: number; // minutos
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
    id: "plano-4-corte-4-barba",
    index: "02",
    name: "Plano 4 Cortes e 4 Barbas / Mês",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Assinatura mensal válida para 30 dias com 1 atendimento por semana (corte + barba), renovável mensalmente.",
    price: 240,
    duration: 60,
    image: "/studio/pf-hero-3.jpg",
    badge: "ASSINATURA VIP",
    isCombo: true,
    highlight: true,
    tags: ["4 Cortes + 4 Barbas", "1x Por Semana", "Renovável Mensalmente"],
  },
  {
    id: "plano-corte-mensal",
    index: "03",
    name: "Plano de Corte Mensal (4 Cortes)",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "4 cortes no mês podendo ser utilizado de segunda a quinta-feira para manter o cabelo sempre alinhado.",
    price: 120,
    duration: 30,
    image: "/studio/pf-hero-1.jpg",
    badge: "SEG A QUI",
    isCombo: true,
    tags: ["4 Cortes no Mês", "Segunda a Quinta"],
  },
  {
    id: "pacote-barba-mensal",
    index: "04",
    name: "Pacote 4 Barbas Mensal",
    category: "combo",
    categoryLabel: "Combos & Planos",
    description:
      "Pacote mensal com 4 sessões de barba na navalha, válido de segunda a quinta-feira.",
    price: 120,
    duration: 40,
    image: "/services/barba-clipper-gold.jpg",
    badge: "SEG A QUI",
    isCombo: true,
    tags: ["4 Barbas no Mês", "Segunda a Quinta"],
  },

  // ── CORTES ──
  {
    id: "corte",
    index: "05",
    name: "Corte",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Corte masculino na tesoura ou máquina com acabamento preciso. Aos sábados nosso atendimento segue por ordem de chegada.",
    price: 45,
    duration: 40,
    image: "/studio/pf-hero-1.jpg",
    badge: "CLÁSSICO",
    highlight: true,
    tags: ["Degradê", "Social", "Tesoura & Máquina"],
  },
  {
    id: "pezinho",
    index: "06",
    name: "Pezinho do Cabelo",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Alinhamento das linhas da nuca e laterais com acabamento preciso na máquina e lâmina.",
    price: 20,
    duration: 40,
    image: "/services/navalha-gel.jpg",
    badge: "MANUTENÇÃO",
    tags: ["Contorno Nítido", "Nuca & Laterais"],
  },
  {
    id: "escovar-cabelo",
    index: "07",
    name: "Escovar Cabelo",
    category: "corte",
    categoryLabel: "Cortes",
    description:
      "Alinhamento, modelagem térmica com escova e finalização profissional para o dia a dia ou eventos.",
    price: 25,
    duration: 15,
    image: "/services/corte-cabelo.jpg",
    badge: "RÁPIDO",
    tags: ["Modelagem", "Finalização"],
  },

  // ── BARBA & PIGMENTAÇÃO ──
  {
    id: "barba",
    index: "08",
    name: "Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Alinhamento, simetria e desenho da barba na navalha com espuma e finalização profissional.",
    price: 40,
    duration: 40,
    image: "/services/barba-clipper-gold.jpg",
    badge: "PRECISÃO",
    highlight: true,
    tags: ["Navalha", "Simetria Facial"],
  },
  {
    id: "aparar-barba",
    index: "09",
    name: "Aparar Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Manutenção prática do volume e alinhamento dos fios da barba.",
    price: 15,
    duration: 40,
    image: "/services/barba-clipper.jpg",
    badge: "MANUTENÇÃO",
    tags: ["Controle de Volume", "Rápido"],
  },
  {
    id: "pigmentacao-barba",
    index: "10",
    name: "Pigmento de Barba",
    category: "barba",
    categoryLabel: "Barba & Cuidados",
    description:
      "Preenchimento de falhas e realce natural da densidade e contorno da barba.",
    price: 35,
    duration: 40,
    image: "/services/pigmentacao.jpg",
    badge: "DEFINIÇÃO",
    tags: ["Preenchimento", "Contorno Nítido"],
  },

  // ── ESTÉTICA & TRATAMENTOS ──
  {
    id: "sobrancelha-navalha",
    index: "11",
    name: "Sobrancelha Navalha",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Limpeza e alinhamento masculino na lâmina preservando a naturalidade do desenho.",
    price: 20,
    duration: 40,
    image: "/services/sobrancelha.jpg",
    badge: "NAVALHA",
    tags: ["Design Masculino", "Naturalidade"],
  },
  {
    id: "sobrancelha-cera",
    index: "12",
    name: "Sobrancelha com Cera",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Design definido e remoção limpa dos excessos com cera para maior durabilidade.",
    price: 30,
    duration: 40,
    image: "/services/sobrancelha.jpg",
    badge: "DURABILIDADE",
    tags: ["Cera", "Contorno Limpo"],
  },
  {
    id: "depilacao-nariz",
    index: "13",
    name: "Depilação de Nariz",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Remoção higiênica e prática com cera apropriada.",
    price: 25,
    duration: 30,
    image: "/services/depilacao.jpg",
    badge: "HIGIENE",
    tags: ["Cera", "Higiênico"],
  },
  {
    id: "depilacao-orelha",
    index: "14",
    name: "Depilação de Orelha",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Remoção limpa e confortável dos pelos da orelha com cera.",
    price: 25,
    duration: 30,
    image: "/services/depilacao.jpg",
    badge: "HIGIENE",
    tags: ["Cera", "Acabamento Limpo"],
  },
  {
    id: "limpeza-pele",
    index: "15",
    name: "Limpeza de Pele Básica",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Higienização facial para remover impurezas, excesso de oleosidade e renovar a pele.",
    price: 40,
    duration: 30,
    image: "/services/barbaterapia.jpg",
    badge: "CUIDADO FACIAL",
    tags: ["Limpeza Facial", "Oleosidade"],
  },
  {
    id: "hidratacao-aneethun",
    index: "16",
    name: "Hidratação Linha A (Aneethun)",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Hidratação profissional com Linha A Aneethun para brilho, maciez e nutrição dos fios.",
    price: 50,
    duration: 30,
    image: "/services/hidratacao.jpg",
    badge: "ANEETHUN",
    tags: ["Nutrição", "Brilho & Maciez"],
  },
  {
    id: "tratamento-capilar",
    index: "17",
    name: "Tratamento Capilar",
    category: "estetica",
    categoryLabel: "Estética & Tratamentos",
    description:
      "Tratamento intensivo para fortalecimento, recuperação e saúde do couro cabeludo e fios.",
    price: 60,
    duration: 30,
    image: "/services/hidratacao.jpg",
    badge: "RECONSTRUÇÃO",
    tags: ["Fortalecimento", "Saúde Capilar"],
  },

  // ── COLORAÇÃO & QUÍMICA (40% BARBEIRO / 60% BARBEARIA) ──
  {
    id: "coloracao",
    index: "18",
    name: "Coloração",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Coloração capilar ou cobertura profissional com tonalização uniforme e acabamento natural.",
    price: 70,
    duration: 45,
    image: "/services/corte-tesoura.jpg",
    badge: "QUÍMICA",
    tags: ["Coloração", "Tonalização"],
  },
  {
    id: "mao-de-obra-coloracao",
    index: "19",
    name: "Mão de Obra Aplicação de Coloração",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Tintura trazida pelo cliente; serviço cobre a aplicação profissional do barbeiro.",
    price: 50,
    duration: 30,
    image: "/services/corte-tesoura.jpg",
    badge: "MÃO DE OBRA",
    tags: ["Aplicação", "Tintura do Cliente"],
  },
  {
    id: "selagem",
    index: "20",
    name: "Selagem",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Alinhamento térmico capilar para redução de volume, disciplina dos fios e controle de frizz.",
    price: 120,
    duration: 45,
    image: "/services/hidratacao.jpg",
    badge: "ALINHAMENTO",
    tags: ["Selagem Térmica", "Redução de Volume"],
  },
  {
    id: "relaxamento",
    index: "21",
    name: "Relaxamento",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Relaxamento capilar seguro para soltura dos fios e facilidade no penteado diário.",
    price: 50,
    duration: 40,
    image: "/services/hidratacao.jpg",
    badge: "QUÍMICA",
    tags: ["Relaxamento", "Controle dos Fios"],
  },
  {
    id: "luzes-touca",
    index: "22",
    name: "Luzes Touca",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Mechas e iluminação na touca para destaque e contraste personalizado no corte.",
    price: 140,
    duration: 160,
    image: "/services/corte-tesoura.jpg",
    badge: "LUZES",
    tags: ["Mechas", "Iluminação"],
  },
  {
    id: "descoloracao-global",
    index: "23",
    name: "Descoloração Global",
    category: "quimica",
    categoryLabel: "Coloração & Química",
    description:
      "Descoloração global e platinado completo com proteção dos fios e finalização.",
    price: 200,
    duration: 195,
    image: "/services/studio-privativo.jpg",
    badge: "PLATINADO",
    tags: ["Platinado Global", "Descoloração"],
  },
];

export function getServiceById(id?: string | null): ServiceItem | undefined {
  if (!id) return undefined;
  const lower = id.toLowerCase().trim();

  // Compatibilidade com IDs antigos/aliases
  if (lower === "corte" || lower === "corte-cabelo") return OFFICIAL_SERVICES.find((s) => s.id === "corte");
  if (lower === "combo-corte-barba" || lower === "corte-barba" || lower === "corte&barba") {
    return OFFICIAL_SERVICES.find((s) => s.id === "corte-barba-sobrancelha");
  }
  if (lower === "combo-completo" || lower === "combo-corte-barba-sobrancelha" || lower === "combo-black") {
    return OFFICIAL_SERVICES.find((s) => s.id === "corte-barba-sobrancelha");
  }
  if (lower === "sobrancelha") return OFFICIAL_SERVICES.find((s) => s.id === "sobrancelha-navalha");
  if (lower === "pigmentacao") return OFFICIAL_SERVICES.find((s) => s.id === "pigmentacao-barba");
  if (lower === "selagem-corte-hidratacao") return OFFICIAL_SERVICES.find((s) => s.id === "selagem");
  if (lower === "luzes-corte-hidratacao") return OFFICIAL_SERVICES.find((s) => s.id === "luzes-touca");
  if (lower === "platinado-corte-hidratacao") return OFFICIAL_SERVICES.find((s) => s.id === "descoloracao-global");
  if (lower === "plano-4-servicos" || lower === "plano-4-corte-barba") {
    return OFFICIAL_SERVICES.find((s) => s.id === "plano-4-corte-4-barba");
  }

  return OFFICIAL_SERVICES.find(
    (s) => s.id === id || s.name.toLowerCase() === lower || s.id === lower
  );
}
