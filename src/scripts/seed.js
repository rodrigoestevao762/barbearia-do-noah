const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

const MATRIZ_SERVICES = [
  { id: "corte", name: "Corte Masculino", description: "Corte social, degradê ou navalhado com acabamento preciso e lavagem.", price: 45, duration: 40 },
  { id: "barba", name: "Barba", description: "Alinhamento, navalha e toalha quente com hidratação.", price: 35, duration: 40 },
  { id: "corte-barba", name: "Corte & Barba", description: "Combo completo de corte masculino + barba alinhada na navalha.", price: 75, duration: 60 },
  { id: "corte-sobrancelha", name: "Corte & Sobrancelha", description: "Corte masculino acompanhado de alinhamento da sobrancelha na navalha.", price: 55, duration: 45 },
  { id: "barba-pigmentacao", name: "Barba e Pigmentação", description: "Modelagem da barba com pigmentação para cobertura de falhas.", price: 65, duration: 50 },
  { id: "corte-pigmentacao", name: "Corte e Pigmentação", description: "Corte masculino estilizado com acabamento em pigmentação.", price: 70, duration: 50 },
  { id: "pezinho", name: "Pezinho do Cabelo", description: "Acabamento limpo nos contornos da nuca e laterais.", price: 20, duration: 40 },
  { id: "sobrancelha-navalha", name: "Sobrancelha Navalha", description: "Alinhamento rápido e preciso das sobrancelhas com lâmina.", price: 20, duration: 40 },
  { id: "sobrancelha-cera", name: "Sobrancelha com Cera", description: "Design e remoção precisa dos pelos com cera morna.", price: 30, duration: 40 },
  { id: "pigmentacao-barba", name: "Pigmento de Barba", description: "Aplicação de pigmentação exclusiva na região da barba.", price: 35, duration: 40 },
  { id: "tratamento-capilar", name: "Tratamento Capilar", description: "Limpeza profunda e nutrição para saúde dos fios e couro cabeludo.", price: 60, duration: 30 },
  { id: "hidratacao-aneethun", name: "Hidratação Linha A (Aneethun)", description: "Hidratação capilar intensiva com produtos profissionais.", price: 50, duration: 30 },
  { id: "coloracao", name: "Coloração", description: "Aplicação completa de coloração capilar profissional.", price: 70, duration: 45 },
  { id: "mao-de-obra-coloracao", name: "Mão de Obra Aplicação de Coloracão", description: "Tintura do cliente e aplicação profissional (apenas mão de obra).", price: 50, duration: 30 },
  { id: "selagem", name: "Selagem", description: "Redução de volume, alinhamento dos fios e brilho duradouro.", price: 120, duration: 45 },
  { id: "relaxamento", name: "Relaxamento", description: "Suavização da curvatura e controle de volume natural dos fios.", price: 50, duration: 40 },
  { id: "luzes-touca", name: "Luzes Touca", description: "Mechas e iluminação na touca com proteção e matização dos fios.", price: 140, duration: 160 },
  { id: "descoloracao-global", name: "Descoloração Global", description: "Descoloração completa até o tom desejado com tratamento.", price: 200, duration: 195 },
  { id: "pacote-barba-mensal", name: "Pacote 4 Barbas Mensal", description: "Válido de segunda a quinta-feira.", price: 120, duration: 40 },
  { id: "plano-corte-mensal", name: "Plano de Corte Mensal (4 Cortes)", description: "Podendo ser usado de segunda a quinta-feira.", price: 120, duration: 30 },
  { id: "plano-4-corte-4-barba", name: "Plano 4 Cortes e 4 Barbas / Mês", description: "Podendo ser utilizado de segunda a quinta-feira.", price: 240, duration: 60 },
  { id: "corte-barba-sobrancelha", name: "Corte + Barba & Sobrancelha com Navalha", description: "Visual completo em um único atendimento.", price: 100, duration: 40 },
  { id: "limpeza-pele", name: "Limpeza de Pele Básica", description: "Higienização facial para remover impurezas e oleosidade.", price: 40, duration: 30 },
];

const MATRIZ_BARBERS = [
  { id: "barbeiro-pedro", name: "Pedro Figueira", email: "pedrofigueirabarbearia@gmail.com", phone: null, role: "ADMIN", commissionRate: 1.0 },
  { id: "barbeiro-eric", name: "Eric Caio", email: "ericdbx13@gmail.com", phone: null, role: "BARBER", commissionRate: 0.48 },
  { id: "barbeiro-lucas", name: "Lucas", email: "lucasmimosiano@gmail.com", phone: null, role: "BARBER", commissionRate: 0.48 },
  { id: "barbeiro-tierry", name: "Tierry", email: "lucastierry088@gmail.com", phone: null, role: "BARBER", commissionRate: 0.48 },
  { id: "barbeiro-matheus", name: "Matheus", email: "matheussilvasiqueira2@gmail.com", phone: null, role: "BARBER", commissionRate: 0.48 },
  { id: "barbeiro-gustavo", name: "Gustavo", email: "gusstavomelo17@gmail.com", phone: null, role: "BARBER", commissionRate: 0.48 },
];

async function seed() {
  console.log("Seeding Barbers for Pedro Figueira Barbearia (Unidade Matriz)...");
  const pwd = await bcrypt.hash("123", 10);

  for (const b of MATRIZ_BARBERS) {
    await prisma.barber.upsert({
      where: { id: b.id },
      update: { name: b.name, commissionRate: b.commissionRate },
      create: { id: b.id, name: b.name, commissionRate: b.commissionRate },
    });

    await prisma.user.upsert({
      where: { id: b.id },
      update: {
        name: b.name,
        email: b.email,
        phone: b.phone,
        role: b.role,
        password: pwd,
      },
      create: {
        id: b.id,
        name: b.name,
        email: b.email,
        phone: b.phone,
        role: b.role,
        password: pwd,
      },
    });
  }

  // Garante usuário único do sistema para atendimentos avulsos de balcão (sem poluir clientes cadastrados)
  await prisma.user.upsert({
    where: { id: "balcao-sistema" },
    update: { name: "Cliente Balcão", role: "WALKIN", email: null, phone: null },
    create: { id: "balcao-sistema", name: "Cliente Balcão", role: "WALKIN", email: null, phone: null },
  });

  console.log("Seeding services...");
  for (const s of MATRIZ_SERVICES) {
    await prisma.service.upsert({
      where: { id: s.id },
      update: { name: s.name, description: s.description, price: s.price, duration: s.duration },
      create: { id: s.id, name: s.name, description: s.description, price: s.price, duration: s.duration },
    });
  }

  const uCount = await prisma.user.count();
  const sCount = await prisma.service.count();
  console.log(`Done! Total Users: ${uCount}, Total Services: ${sCount}`);
}

seed()
  .catch((e) => {
    console.error("Error seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
