export type ProductCategory = "PRODUTO" | "BEBIDA";

export interface ProductCatalogItem {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  price: number;
  commissionRate: number; // 0.15, 0.20 ou 0 (bebidas sem comissão para barbeiros)
  imageUrl: string;
  volume?: string;
}

export const BARBER_PRODUCTS_CATALOG: ProductCatalogItem[] = [
  // PRODUTOS OFICIAIS (ORDEM SOLICITADA PELO CLIENTE)
  {
    id: "pomada-branca-blackwhite",
    name: "Pomada Branca BlackWhite Shaping Fibers",
    subtitle: "Série Premium · 90g",
    description: "Fixação natural com baixo brilho, Vitamina E e filtro solar para modelagem limpa.",
    category: "PRODUTO",
    price: 85,
    commissionRate: 0.15,
    imageUrl: "/products/pomada-branca-blackwhite.jpg",
    volume: "90g",
  },
  {
    id: "pomadas-diversas",
    name: "Pomadas Diversas (Deluxe / Matte / Teia)",
    subtitle: "White Deluxe · Matte Nuvem · Soft Efeito Teia",
    description: "Linha variada de pomadas modeladoras para acabamento matte, seco ou efeito teia.",
    category: "PRODUTO",
    price: 50,
    commissionRate: 0.20,
    imageUrl: "/products/pomadas-diversas.jpg",
    volume: "130g – 155g",
  },
  {
    id: "pomada-po-barba-macho",
    name: "Pomada em Pó Barba Macho",
    subtitle: "Modelador em Pó · Efeito Matte",
    description: "Ultrafixação e efeito matte instantâneo com volume, textura e controle de oleosidade.",
    category: "PRODUTO",
    price: 75,
    commissionRate: 0.15,
    imageUrl: "/products/pomada-po-barba-macho.jpg",
    volume: "Pó texturizador",
  },
  {
    id: "cera-matte-evolution",
    name: "Cera Modeladora Evolution Efeito Matte",
    subtitle: "Fixação & Efeito Seco · 60g",
    description: "Cera seca de alta fixação para definir penteados naturais sem brilho excessivo.",
    category: "PRODUTO",
    price: 40,
    commissionRate: 0.20,
    imageUrl: "/products/cera-matte-evolution.jpg",
    volume: "60g",
  },
  {
    id: "balm-barba-men",
    name: "Balm Multifuncional Barba Men",
    subtitle: "Pré e Pós Barba · 120ml",
    description: "Hidrata, alinha os fios e acalma a pele após o barbear com nanotecnologia.",
    category: "PRODUTO",
    price: 65,
    commissionRate: 0.15,
    imageUrl: "/products/balm-oleo-barba-men.jpg",
    volume: "120ml",
  },
  {
    id: "oleo-barba-men",
    name: "Óleo Barba Men 3 em 1",
    subtitle: "Nutrição & Brilho · 30ml",
    description: "Óleo 3 em 1 para hidratação profunda, maciez e controle dos fios da barba.",
    category: "PRODUTO",
    price: 65,
    commissionRate: 0.15,
    imageUrl: "/products/balm-oleo-barba-men.jpg",
    volume: "30ml",
  },
  {
    id: "minoxidil-kirkland",
    name: "Minoxidil Kirkland Signature 5%",
    subtitle: "Solução Tópica 5% · 60ml",
    description: "Tratamento clássico para fortalecimento e preenchimento de barba e cabelo.",
    category: "PRODUTO",
    price: 100,
    commissionRate: 0.20,
    imageUrl: "/products/minoxidil-kirkland.jpg",
    volume: "60ml",
  },
  {
    id: "creme-silicone-aneethun",
    name: "Creme Silicone Aneethun Brilho",
    subtitle: "Tutano + Queratina · 250ml",
    description: "Condiciona, desembaraça e devolve brilho com proteção intensa para os fios.",
    category: "PRODUTO",
    price: 90,
    commissionRate: 0.15,
    imageUrl: "/products/creme-silicone-aneethun.jpg",
    volume: "250ml",
  },
  {
    id: "finalizador-force-aneethun",
    name: "Finalizador Force System Aneethun",
    subtitle: "Fortalecedor · Proteção Térmica · 200g",
    description: "Finalizador fortalecedor com filtro solar e proteção térmica até 230°C.",
    category: "PRODUTO",
    price: 95,
    commissionRate: 0.15,
    imageUrl: "/products/finalizador-force-aneethun.jpg",
    volume: "200g",
  },
  {
    id: "shampoo-aneethun-balance",
    name: "Shampoo Aneethun Balance System",
    subtitle: "Derma Regulate · 300ml",
    description: "Argila branca e chá verde para controle equilibrado da oleosidade da raiz às pontas.",
    category: "PRODUTO",
    price: 85,
    commissionRate: 0.15,
    imageUrl: "/products/shampoo-aneethun-balance.jpg",
    volume: "300ml",
  },
  {
    id: "pente-escova-azul",
    name: "Escova / Pente Massageador Capilar",
    subtitle: "Limpeza & Modelagem",
    description: "Acessório anatômico para higienização, esfoliação suave e finalização.",
    category: "PRODUTO",
    price: 5,
    commissionRate: 0.15,
    imageUrl: "/products/pente-escova-azul.jpg",
    volume: "Unidade",
  },
  {
    id: "shampoo-barba-macho",
    name: "Shampoo Barba Macho 3 em 1",
    subtitle: "Hidra Fortificante Mentolado · 500ml",
    description: "Extratos de copaíba, linhaça, oliva, biotina e vitamina E com refrescância mentolada.",
    category: "PRODUTO",
    price: 60,
    commissionRate: 0.20,
    imageUrl: "/products/shampoo-barba-macho.jpg",
    volume: "500ml",
  },

  // BEBIDAS DA BARBEARIA (0% COMISSÃO BARBEIRO · 100% CASA)
  {
    id: "bebida-coca-cola",
    name: "Coca-Cola Lata",
    subtitle: "Sabor Original · 310ml",
    description: "Refrigerante bem gelado para acompanhar seu atendimento.",
    category: "BEBIDA",
    price: 7,
    commissionRate: 0,
    imageUrl: "/products/bebida-coca-cola.jpg",
    volume: "310ml",
  },
  {
    id: "bebida-gatorade",
    name: "Gatorade",
    subtitle: "Morango e Maracujá · 500ml",
    description: "Isotônico gelado para hidratação e reposição no seu momento na barbearia.",
    category: "BEBIDA",
    price: 10,
    commissionRate: 0,
    imageUrl: "/products/bebida-gatorade.jpg",
    volume: "500ml",
  },
  {
    id: "bebida-red-bull",
    name: "Red Bull Energy Drink",
    subtitle: "Lata 250ml",
    description: "Energético clássico gelado na medida certa.",
    category: "BEBIDA",
    price: 15,
    commissionRate: 0,
    imageUrl: "/products/bebida-red-bull.jpg",
    volume: "250ml",
  },
  {
    id: "bebida-monster",
    name: "Monster Energy",
    subtitle: "Lata 473ml",
    description: "Energético 473ml bem gelado.",
    category: "BEBIDA",
    price: 15,
    commissionRate: 0,
    imageUrl: "/products/bebida-monster.jpg",
    volume: "473ml",
  },
  {
    id: "bebida-agua-lebrinha",
    name: "Água Mineral Lebrinha",
    subtitle: "Sem Gás ou Com Gás · 500ml",
    description: "Água mineral natural gelada disponível nas versões sem gás ou com gás.",
    category: "BEBIDA",
    price: 5,
    commissionRate: 0,
    imageUrl: "/products/bebida-agua-lebrinha.jpg",
    volume: "500ml",
  },
  {
    id: "bebida-cervejas",
    name: "Cerveja Long Neck",
    subtitle: "Heineken · Corona Extra · Michelob Ultra",
    description: "Cervejas long neck 330ml trincando para relaxar durante o corte ou barba.",
    category: "BEBIDA",
    price: 12,
    commissionRate: 0,
    imageUrl: "/products/bebida-cervejas.jpg",
    volume: "330ml",
  },
];

export function getProductById(id?: string | null): ProductCatalogItem | undefined {
  if (!id) return undefined;
  return BARBER_PRODUCTS_CATALOG.find((item) => item.id === id);
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Calcula o repasse de venda de produto/bebida:
 * - Bebidas: 0% comissão de barbeiro (100% casa).
 * - Produtos vendidos pelo Gestor (Pedro Figueira): 100% casa / produção própria.
 * - Produtos vendidos por barbeiro da equipe: 15% ou 20% conforme tabela oficial do item.
 */
export function computeProductSaleSplit(
  product: Pick<ProductCatalogItem, "price" | "commissionRate" | "category">,
  quantity: number,
  isOwner: boolean
): {
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  commissionRate: number;
  barberCommission: number;
  houseShare: number;
} {
  const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
  const unitPrice = round2(Number(product.price || 0));
  const totalPrice = round2(unitPrice * safeQty);

  if (product.category === "BEBIDA") {
    return {
      quantity: safeQty,
      unitPrice,
      totalPrice,
      commissionRate: 0,
      barberCommission: 0,
      houseShare: totalPrice,
    };
  }

  if (isOwner) {
    return {
      quantity: safeQty,
      unitPrice,
      totalPrice,
      commissionRate: 1.0,
      barberCommission: totalPrice,
      houseShare: totalPrice,
    };
  }

  const rate = Number(product.commissionRate || 0);
  const barberCommission = round2(totalPrice * rate);
  const houseShare = round2(totalPrice - barberCommission);
  return {
    quantity: safeQty,
    unitPrice,
    totalPrice,
    commissionRate: rate,
    barberCommission,
    houseShare,
  };
}
