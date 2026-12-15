export interface UnitInfo {
  id: string;
  tag: string;
  name: string;
  street: string;
  neighborhood: string;
  phoneDisplay: string;
  phoneRaw: string;
  whatsappUrl: string;
  appBarberUrl?: string;
  mapsUrl: string;
  image: string;
  hours: { dia: string; hora: string }[];
  amenities: string[];
  payments: string[];
  badge?: string;
}

export const BRAND_CONFIG = {
  name: "Pedro Figueira Barbearia",
  shortName: "Pedro Figueira",
  tagline: "Tradição, Precisão & Estilo em Cuiabá",
  city: "Cuiabá - MT",
  logo: "/brand/pedro-figueira-logo.jpg",
  logoSquare: "/brand/pedro-figueira-square-512.png",
  ogImage: "/brand/pedro-figueira-og.png",
  instagramHandle: "@pedrofigueirabarbearia",
  instagramUrl: "https://www.instagram.com/pedrofigueirabarbearia/",
  googleSearchUrl: "https://www.google.com/search?q=Pedro+Figueira+Barbearia+Cuiaba",
  appBarberPrimaryUrl: "https://sites.appbarber.com.br/pedrofigueiraba-1zpn",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://pedrofigueirabarbearia.com.br",
};

export const UNITS: UnitInfo[] = [
  {
    id: "campos-eliseos",
    tag: "Unidade 01 · Matriz",
    name: "Pedro Figueira · Campos Elíseos",
    street: "Av. General Mello, 2602",
    neighborhood: "Campos Elíseos, Cuiabá - MT",
    phoneDisplay: "(65) 99237-8251",
    phoneRaw: "5565992378251",
    whatsappUrl:
      "https://wa.me/5565992378251?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20um%20hor%C3%A1rio%20na%20Pedro%20Figueira%20Barbearia%20(Unidade%20Campos%20El%C3%ADseos).",
    appBarberUrl: "https://sites.appbarber.com.br/pedrofigueiraba-1zpn",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Pedro+Figueira+Barbearia+Av+General+Mello+2602+Campos+Eliseos+Cuiaba+MT",
    image: "/studio/pf-campos-fachada.jpg",
    badge: "Agendamento Online · Unidade Matriz",
    hours: [
      { dia: "Segunda a Sexta", hora: "08:00 – 19:00" },
      { dia: "Sábado", hora: "08:00 – 18:30" },
      { dia: "Domingo", hora: "Fechado" },
    ],
    amenities: ["Wi-Fi", "Estacionamento", "Acessibilidade", "Atende Crianças"],
    payments: ["Cartão de Crédito", "Cartão de Débito", "PIX", "Dinheiro"],
  },
  {
    id: "pico-do-amor",
    tag: "Unidade 02",
    name: "Pedro Figueira · Pico do Amor",
    street: "Av. General Melo, 1527",
    neighborhood: "Pico do Amor, Cuiabá - MT",
    phoneDisplay: "(65) 99944-8021",
    phoneRaw: "5565999448021",
    whatsappUrl:
      "https://wa.me/5565999448021?text=Ol%C3%A1!%20Gostaria%20de%20agendar%20um%20hor%C3%A1rio%20na%20Pedro%20Figueira%20Barbearia%20(Unidade%20Pico%20do%20Amor).",
    appBarberUrl: "",
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=Pedro+Figueira+Barbearia+Av+General+Melo+1527+Pico+do+Amor+Cuiaba+MT",
    image: "/studio/pf-pico-fachada.jpg",
    badge: "Estacionamento Exclusivo · Agendamento WhatsApp",
    hours: [
      { dia: "Segunda a Sexta", hora: "08:00 – 19:00" },
      { dia: "Sábado", hora: "08:00 – 18:30" },
      { dia: "Domingo", hora: "Fechado" },
    ],
    amenities: ["Estacionamento Exclusivo", "Wi-Fi", "Ambiente Climatizado"],
    payments: ["Cartão de Crédito", "Cartão de Débito", "PIX", "Dinheiro"],
  },
];

export const HERO_IMAGES = [
  "/studio/pf-hero-1.jpg",
  "/studio/pf-hero-2.jpg",
  "/studio/pf-hero-3.jpg",
];

export const HERO_POSITIONS = [
  "center 35%",
  "center 50%",
  "center 55%",
];

export const SERVICES_HIGHLIGHT = [
  {
    id: "corte",
    title: "Corte",
    price: "R$ 45",
    duration: "40 min",
    desc: "Corte masculino na tesoura ou máquina com alinhamento preciso. Aos sábados nosso atendimento segue por ordem de chegada.",
    badge: "Clássico da Casa",
    img: "/studio/pf-hero-1.jpg",
  },
  {
    id: "corte-barba-sobrancelha",
    title: "Corte + Barba & Sobrancelha",
    price: "R$ 100",
    duration: "40 min",
    desc: "Pacote completo com corte, modelagem de barba e acabamento da sobrancelha na navalha.",
    badge: "Mais Pedido",
    img: "/studio/pf-hero-2.jpg",
  },
  {
    id: "plano-4-corte-4-barba",
    title: "Plano 4 Cortes + 4 Barbas",
    price: "R$ 240",
    duration: "Assinatura 30 dias",
    desc: "Pacote mensal válido para 30 dias com direito a 1 atendimento por semana, renovável mensalmente.",
    badge: "Assinatura VIP",
    img: "/studio/pf-hero-3.jpg",
  },
];

export const INDIVIDUAL_SERVICES = [
  { id: "corte", name: "Corte", price: "R$ 45", duration: "40 min", desc: "Corte completo; aos sábados atendimento por ordem de chegada" },
  { id: "barba", name: "Barba", price: "R$ 40", duration: "40 min", desc: "Modelagem, alinhamento e finalização na navalha" },
  { id: "corte-e-sobrancelha", name: "Corte e Sobrancelha", price: "R$ 60", duration: "45 min", desc: "Corte completo acompanhado de acabamento da sobrancelha na navalha" },
  { id: "corte-e-pigmento", name: "Corte e Pigmento", price: "R$ 75", duration: "50 min", desc: "Corte masculino completo com pigmentação de realce e contorno" },
  { id: "aparar-barba", name: "Aparar Barba", price: "R$ 15", duration: "40 min", desc: "Manutenção rápida do volume e alinhamento dos fios" },
  { id: "pezinho", name: "Pezinho do Cabelo", price: "R$ 20", duration: "40 min", desc: "Contorno da nuca e laterais com acabamento fino" },
  { id: "sobrancelha-navalha", name: "Sobrancelha na Navalha", price: "R$ 20", duration: "40 min", desc: "Limpeza e alinhamento masculino mantendo o desenho natural" },
  { id: "sobrancelha-cera", name: "Sobrancelha com Cera", price: "R$ 30", duration: "40 min", desc: "Design definido e remoção com cera para maior durabilidade" },
  { id: "pigmentacao-barba", name: "Pigmento de Barba", price: "A partir de R$ 35", duration: "40 min", desc: "Preenchimento de falhas e realce natural da densidade" },
  { id: "escovar-cabelo", name: "Escovar Cabelo", price: "R$ 25", duration: "15 min", desc: "Alinhamento, modelagem térmica e finalização" },
  { id: "depilacao-nariz", name: "Depilação de Nariz", price: "R$ 25", duration: "30 min", desc: "Remoção higiênica e prática com cera" },
  { id: "depilacao-orelha", name: "Depilação de Orelha", price: "R$ 25", duration: "30 min", desc: "Acabamento limpo e confortável com cera" },
  { id: "limpeza-pele", name: "Limpeza de Pele Básica", price: "R$ 40", duration: "30 min", desc: "Higienização facial para remover impurezas e oleosidade" },
  { id: "hidratacao-aneethun", name: "Hidratação Linha A (Aneethun)", price: "R$ 50", duration: "30 min", desc: "Brilho, maciez e nutrição capilar profissional" },
  { id: "tratamento-capilar", name: "Tratamento Capilar", price: "R$ 60", duration: "30 min", desc: "Cuidado intensivo para saúde e fortalecimento dos fios" },
];

export const COMBOS_AND_PLANS = [
  {
    id: "combo-corte-e-barba",
    name: "Combo Corte e Barba",
    price: "R$ 85",
    duration: "45 min",
    desc: "Corte completo + barba alinhada na navalha com espuma e finalização.",
    badge: "Combo Oficial",
  },
  {
    id: "corte-barba-sobrancelha",
    name: "Corte + Barba & Sobrancelha com Navalha",
    price: "R$ 100",
    duration: "40 min",
    desc: "Visual completo em um único atendimento. Sábado atendimento por ordem de chegada.",
    badge: "Combo Destaque",
  },
  {
    id: "plano-4-corte-4-barba",
    name: "Plano 4 Cortes e 4 Barbas / Mês",
    price: "R$ 240",
    duration: "60 min",
    desc: "1 atendimento por semana (válido por 30 dias · segunda a quinta-feira).",
    badge: "Mais Econômico",
  },
  {
    id: "plano-corte-mensal",
    name: "Plano de Corte Mensal (4 Cortes)",
    price: "R$ 120",
    duration: "30 min",
    desc: "4 cortes no mês podendo ser utilizado de segunda a quinta-feira.",
    badge: "Seg a Qui",
  },
  {
    id: "pacote-barba-mensal",
    name: "Pacote 4 Barbas Mensal",
    price: "R$ 120",
    duration: "40 min",
    desc: "4 sessões de barba no mês válido de segunda a quinta-feira.",
    badge: "Seg a Qui",
  },
  {
    id: "coloracao",
    name: "Coloração",
    price: "R$ 70",
    duration: "45 min",
    desc: "Aplicação profissional (mão de obra c/ tintura do cliente: R$ 50).",
    badge: "Química",
  },
  {
    id: "selagem",
    name: "Selagem (Curto / Médio / Longo)",
    price: "R$ 120 / R$ 150 / R$ 180",
    duration: "45 a 75 min",
    desc: "Cabelo Curto R$ 120 · Médio R$ 150 · Longo R$ 180 (Relaxamento a partir de R$ 50).",
    badge: "Alinhamento",
  },
  {
    id: "luzes-touca",
    name: "Luzes Touca",
    price: "A partir de R$ 140",
    duration: "160 min",
    desc: "Iluminação e contraste personalizado nos fios.",
    badge: "Visual Premium",
  },
  {
    id: "descoloracao-global",
    name: "Descoloração Global",
    price: "R$ 200",
    duration: "195 min",
    desc: "Platinado completo com proteção e finalização.",
    badge: "Transformação",
  },
];

export const TEAM_MEMBERS = [
  { id: "barbeiro-pedro", name: "Pedro Figueira", role: "Gestor & Master Barber", specialty: "Cortes Clássicos, Modernos & Gestão", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/pedro-figueira.jpg" },
  { id: "barbeiro-eric", name: "Eric Caio", role: "Barbeiro Profissional", specialty: "Cortes Modernos, Degradê & Navalha", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/eric-caio.jpg" },
  { id: "barbeiro-lucas", name: "Lucas", role: "Barbeiro Profissional", specialty: "Cortes Contemporâneos, Visagismo & Estilo", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/lucas.jpg" },
  { id: "barbeiro-tierry", name: "Tierry", role: "Barbeiro Profissional", specialty: "Degradê na Navalha, Barboterapia & Alinhamento", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/tierry.jpg" },
  { id: "barbeiro-matheus", name: "Matheus", role: "Barbeiro Profissional", specialty: "Degradê, Barba na Navalha & Acabamento Fino", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/matheus.jpg" },
  { id: "barbeiro-gustavo", name: "Gustavo", role: "Barbeiro Profissional", specialty: "Corte Masculino, Social, Freestyle & Barba", unit: "Unidade Matriz · Campos Elíseos", avatar: "/barbers/gustavo.jpg" },
];
