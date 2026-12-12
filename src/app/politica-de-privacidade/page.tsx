import { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ShieldCheck, Lock, Eye, CheckCircle2, Phone, MapPin, ExternalLink } from "lucide-react";
import { LogoPedroFigueira } from "@/components/LogoPedroFigueira";
import { BRAND_CONFIG, UNITS } from "@/lib/pedro-figueira-config";

export const metadata: Metadata = {
  title: "Política de Privacidade e Proteção de Dados (LGPD) | Pedro Figueira Barbearia",
  description:
    "Entenda como a Pedro Figueira Barbearia protege e respeita a privacidade de seus clientes em conformidade com a LGPD (Lei 13.709/2018).",
};

export default function PoliticaPrivacidadePage() {
  return (
    <div className="min-h-screen bg-[#050608] text-white selection:bg-[#DFBA73] selection:text-black font-sans">
      <header
        className="border-b border-[#DFBA73]/20 bg-[#050608]/90 backdrop-blur-md sticky top-0 z-50"
        style={{ paddingTop: "max(calc(env(safe-area-inset-top, 0px) + 0.85rem), 2.5rem)" }}
      >
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xs uppercase tracking-widest text-gray-400 hover:text-[#DFBA73] transition-colors font-semibold"
          >
            <ChevronLeft className="w-4 h-4" /> Voltar ao Início
          </Link>

          <Link href="/" className="flex items-center gap-2.5">
            <LogoPedroFigueira variant="horizontal" size={32} />
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 md:py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#DFBA73]/10 border border-[#DFBA73]/30 text-[#DFBA73] text-xs font-semibold uppercase tracking-widest mb-4">
            <ShieldCheck className="w-4 h-4" /> Lei Geral de Proteção de Dados (LGPD)
          </div>
          <h1 className="text-3xl md:text-5xl font-serif text-white tracking-tight leading-tight mb-4">
            Política de Privacidade & Proteção de Dados
          </h1>
          <p className="text-gray-400 text-sm md:text-base font-light max-w-2xl mx-auto leading-relaxed">
            Na <strong>Pedro Figueira Barbearia</strong>, a sua privacidade e segurança são tratadas com rigor e transparência em conformidade com a <strong>Lei Federal nº 13.709/2018 (LGPD)</strong>.
          </p>
          <p className="text-gray-500 text-xs mt-3">Última atualização: Dezembro de 2026</p>
        </div>

        <div className="space-y-10 text-gray-300 text-sm md:text-base leading-relaxed">
          <section className="p-6 md:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl md:text-2xl font-serif text-white flex items-center gap-3">
              <span className="text-[#DFBA73] font-mono text-lg font-bold">01.</span>
              Quem Somos e Compromisso com a Privacidade
            </h2>
            <p className="text-gray-400 font-light leading-relaxed">
              A <strong>Pedro Figueira Barbearia</strong>, com duas unidades em Cuiabá - MT (<strong>Campos Elíseos · Matriz</strong> e <strong>Pico do Amor</strong>), garante sigilo e respeito às informações fornecidas pelos nossos clientes durante o agendamento online no sistema da Matriz ou no atendimento via WhatsApp.
            </p>
          </section>

          <section className="p-6 md:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl md:text-2xl font-serif text-white flex items-center gap-3">
              <span className="text-[#DFBA73] font-mono text-lg font-bold">02.</span>
              Navegação, Cookies e Direcionamento
            </h2>
            <p className="text-gray-400 font-light">
              Nosso site oficial funciona como vitrine de serviços, horários, unidades e profissionais:
            </p>
            <ul className="space-y-2.5 pt-2">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#DFBA73] shrink-0 mt-0.5" />
                <span><strong>Cookies Essenciais:</strong> Utilizados apenas para memorizar sua preferência de privacidade e manter a estabilidade do aplicativo PWA.</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#DFBA73] shrink-0 mt-0.5" />
                <span><strong>Agendamento Online (Matriz) & WhatsApp:</strong> Os agendamentos online realizados pelo site pertencem à Unidade Matriz (Campos Elíseos) e ficam protegidos em seu Painel do Cliente; atendimentos da unidade Pico do Amor seguem via WhatsApp oficial.</span>
              </li>
            </ul>
          </section>

          <section className="p-6 md:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl md:text-2xl font-serif text-white flex items-center gap-3">
              <Lock className="w-6 h-6 text-[#DFBA73]" />
              03. Segurança da Informação
            </h2>
            <p className="text-gray-400 font-light leading-relaxed">
              Todo o tráfego deste site utiliza criptografia HTTPS / SSL ponta a ponta para proteger sua navegação em celulares, tablets e computadores.
            </p>
          </section>

          <section className="p-6 md:p-8 rounded-3xl bg-white/[0.02] border border-white/10 space-y-4">
            <h2 className="text-xl md:text-2xl font-serif text-white flex items-center gap-3">
              <Eye className="w-6 h-6 text-[#DFBA73]" />
              04. Não Compartilhamento de Dados
            </h2>
            <p className="text-gray-400 font-light leading-relaxed">
              <strong>NUNCA vendemos, alugamos ou comercializamos seus dados para terceiros.</strong> As informações tratadas via canais de atendimento são usadas exclusivamente para a realização do seu atendimento em nossas unidades.
            </p>
          </section>

          <section className="p-6 md:p-8 rounded-3xl bg-gradient-to-br from-[#DFBA73]/10 via-[#07090D] to-[#050608] border border-[#DFBA73]/30 space-y-4">
            <h2 className="text-xl md:text-2xl font-serif text-white flex items-center gap-3">
              <span className="text-[#DFBA73] font-mono text-lg font-bold">05.</span>
              Canais Oficiais das Unidades (Cuiabá - MT)
            </h2>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-2">
              {UNITS.map((unit) => (
                <a
                  key={unit.id}
                  href={unit.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:border-emerald-500/40 text-emerald-400 transition-all text-xs font-semibold"
                >
                  <Phone className="w-4 h-4" /> {unit.name}: {unit.phoneDisplay}
                </a>
              ))}
              {UNITS.map((unit) => (
                <a
                  key={`${unit.id}-map`}
                  href={unit.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:border-[#DFBA73]/40 text-[#DFBA73] transition-all text-xs font-semibold"
                >
                  <MapPin className="w-4 h-4" /> {unit.street} - {unit.neighborhood}
                </a>
              ))}
              <a
                href={BRAND_CONFIG.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 hover:border-pink-400/40 text-pink-300 transition-all text-xs font-semibold"
              >
                <ExternalLink className="w-4 h-4" /> {BRAND_CONFIG.instagramHandle}
              </a>
            </div>
          </section>
        </div>

        <div className="mt-16 pt-8 border-t border-white/10 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase tracking-widest shadow-xl shadow-[#DFBA73]/20 hover:brightness-110 transition-all font-mono"
          >
            Voltar à Página Principal
          </Link>
        </div>
      </main>
    </div>
  );
}
