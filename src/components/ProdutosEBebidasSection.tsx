"use client";

import { useState } from "react";
import { ShoppingBag, Coffee, Sparkles, MessageCircle } from "lucide-react";
import { BARBER_PRODUCTS_CATALOG, ProductCategory } from "@/lib/products";
import { UNITS } from "@/lib/pedro-figueira-config";
import { handleSpotlightMove, SpotlightOverlay } from "@/components/SpotlightCard";

type FilterOption = "ALL" | ProductCategory;

export default function ProdutosEBebidasSection() {
  const [activeCategory, setActiveCategory] = useState<FilterOption>("ALL");

  const productsCount = BARBER_PRODUCTS_CATALOG.filter((i) => i.category === "PRODUTO").length;
  const drinksCount = BARBER_PRODUCTS_CATALOG.filter((i) => i.category === "BEBIDA").length;

  const filteredItems =
    activeCategory === "ALL"
      ? BARBER_PRODUCTS_CATALOG
      : BARBER_PRODUCTS_CATALOG.filter((item) => item.category === activeCategory);

  return (
    <section
      id="produtos"
      className="relative py-24 md:py-32 px-5 sm:px-8 md:px-12 bg-[#04060B] border-t border-white/5 overflow-hidden"
    >
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-64 bg-[#DFBA73]/5 blur-[130px] pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        {/* Cabeçalho da Seção */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
          <div className="space-y-4 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-[#DFBA73] text-xs font-mono font-bold uppercase tracking-[0.28em]">
              <ShoppingBag className="w-4 h-4" /> Loja &amp; Copa Exclusiva
            </span>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-serif text-white tracking-tight leading-tight">
              Produtos &amp;{" "}
              <span className="italic font-light text-transparent bg-clip-text bg-gradient-to-r from-[#DFBA73] via-[#F5D799] to-[#B88B38]">
                Bebidas
              </span>
            </h2>
            <p className="text-gray-300 text-sm sm:text-base font-light leading-relaxed">
              Leve para casa os mesmos produtos profissionais que usamos na cadeira e aproveite
              nossa seleção de bebidas geladas durante o atendimento.
            </p>
          </div>

          {/* Filtros de Categoria acessíveis */}
          <div
            role="group"
            aria-label="Filtrar catálogo por categoria"
            className="inline-flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white/[0.03] border border-white/10 self-start"
          >
            <button
              type="button"
              aria-pressed={activeCategory === "ALL"}
              onClick={() => setActiveCategory("ALL")}
              className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer min-h-[44px] ${
                activeCategory === "ALL"
                  ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-lg shadow-[#DFBA73]/20"
                  : "text-gray-300 hover:text-white hover:bg-white/5"
              }`}
            >
              Todos ({BARBER_PRODUCTS_CATALOG.length})
            </button>
            <button
              type="button"
              aria-pressed={activeCategory === "PRODUTO"}
              onClick={() => setActiveCategory("PRODUTO")}
              className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 min-h-[44px] ${
                activeCategory === "PRODUTO"
                  ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-lg shadow-[#DFBA73]/20"
                  : "text-gray-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Produtos ({productsCount})
            </button>
            <button
              type="button"
              aria-pressed={activeCategory === "BEBIDA"}
              onClick={() => setActiveCategory("BEBIDA")}
              className={`px-4 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5 min-h-[44px] ${
                activeCategory === "BEBIDA"
                  ? "bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black shadow-lg shadow-[#DFBA73]/20"
                  : "text-gray-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <Coffee className="w-3.5 h-3.5" /> Bebidas ({drinksCount})
            </button>
          </div>
        </div>

        {/* Grade de Cards (Semântica Modern Web Guidance: <article> com <img>, título, descrição e <footer>) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredItems.map((item) => {
            const isDrink = item.category === "BEBIDA";
            const whatsappHref = `https://wa.me/${UNITS[0].phoneRaw}?text=${encodeURIComponent(
              `Olá! Gostaria de reservar/saber mais sobre ${item.name} (R$ ${item.price.toFixed(2).replace(".", ",")}) na Pedro Figueira Barbearia.`
            )}`;

            return (
              <article
                key={item.id}
                onPointerMove={handleSpotlightMove}
                className="group relative bg-[#080B10] border border-white/10 hover:-translate-y-1.5 hover:border-[#DFBA73]/70 hover:shadow-[0_20px_50px_rgba(223,186,115,0.2)] rounded-3xl overflow-hidden flex flex-col transition-all duration-300 shadow-xl shadow-black/40"
              >
                <SpotlightOverlay />
                <div className="overflow-hidden bg-black">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    loading="lazy"
                    className="w-full aspect-[4/3] object-cover object-center bg-black group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <header className="px-5 pt-5 pb-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border ${
                        isDrink
                          ? "bg-sky-500/10 text-sky-300 border-sky-500/30"
                          : "bg-[#DFBA73]/10 text-[#DFBA73] border-[#DFBA73]/30"
                      }`}
                    >
                      {isDrink ? "Bebida Gelada" : "Produto Oficial"}
                    </span>
                    {item.volume && (
                      <span className="text-[10px] font-mono text-gray-400">{item.volume}</span>
                    )}
                  </div>
                  <h3 className="text-lg font-serif text-white leading-snug group-hover:text-[#F5D799] transition-colors">
                    {item.name}
                  </h3>
                  <p className="text-[11px] font-mono text-[#DFBA73]/80">{item.subtitle}</p>
                </header>

                <p className="px-5 pb-4 text-xs text-gray-400 font-light leading-relaxed flex-1">
                  {item.description}
                </p>

                <footer className="px-5 py-4 border-t border-white/5 bg-white/[0.015] flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[9px] font-mono uppercase tracking-widest text-gray-400">
                      Valor
                    </span>
                    <span className="text-xl font-serif font-bold text-[#F5D799]">
                      R$ {item.price.toFixed(2).replace(".", ",")}
                    </span>
                  </div>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-[#DFBA73] text-gray-200 hover:text-black border border-white/10 hover:border-[#DFBA73] text-[11px] font-mono font-bold uppercase tracking-wider transition-all min-h-[40px]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Reservar
                  </a>
                </footer>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
