"use client";

import { motion } from "framer-motion";
import { Award, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { handleSpotlightMove, SpotlightOverlay } from "@/components/SpotlightCard";

const EXPERIENCIA_IMAGES = [
  "/studio/pf-hero-1.jpg",
  "/studio/pf-hero-2.jpg",
  "/studio/pf-interior-1.jpg",
];

export default function ExperienciaSection() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    EXPERIENCIA_IMAGES.forEach((src) => {
      const img = new Image();
      img.src = src;
    });

    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % EXPERIENCIA_IMAGES.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  return (
    <section
      id="experiencia"
      className="relative min-h-screen flex items-center justify-center bg-[#050608] overflow-hidden py-24 md:py-36 px-4 md:px-8 border-t border-white/5"
    >
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
        {EXPERIENCIA_IMAGES.map((src, idx) => {
          const isActive = idx === currentSlide;
          return (
            <div
              key={src}
              aria-hidden={!isActive}
              className={`absolute inset-0 bg-cover transition-opacity duration-1000 ease-in-out will-change-[opacity] ${
                isActive ? "opacity-100 z-10" : "opacity-0 z-0"
              }`}
              style={{
                backgroundImage: `url(${src})`,
                backgroundPosition: "center 38%",
                transform: "translate3d(0, 0, 0)",
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
              }}
            />
          );
        })}

        <div className="absolute inset-0 bg-gradient-to-b from-[#050608]/85 via-[#050608]/45 to-[#050608]/90 pointer-events-none z-10" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(5,6,8,0.65)_100%)] pointer-events-none z-10" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 35 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        onPointerMove={handleSpotlightMove}
        className="group relative z-30 w-full max-w-5xl mx-auto p-7 sm:p-12 md:p-16 lg:p-20 rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-[0_30px_100px_rgba(0,0,0,0.85)] border border-[#DFBA73]/30 hover:border-[#DFBA73]/60 transition-colors duration-500 bg-[#050608]/75 md:bg-[#050608]/85 backdrop-blur-md"
      >
        <SpotlightOverlay />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[1px] bg-gradient-to-r from-transparent via-[#DFBA73]/70 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2/4 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />

        <div className="relative z-20 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-3 mb-6">
            <span className="w-6 md:w-12 h-[1px] bg-gradient-to-r from-transparent to-[#DFBA73]" />
            <p className="text-[#DFBA73] uppercase tracking-[0.45em] text-xs md:text-sm font-semibold flex items-center gap-2 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-[#DFBA73]" />
              A Experiência
            </p>
            <span className="w-6 md:w-12 h-[1px] bg-gradient-to-l from-transparent to-[#DFBA73]" />
          </div>

          <h2 className="text-4xl sm:text-5xl md:text-7xl lg:text-[5.2rem] font-serif font-black leading-[1.08] tracking-tight mb-8 text-transparent bg-clip-text bg-gradient-to-b from-white via-neutral-100 to-[#DFBA73] drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] uppercase">
            Tradição em Cuiabá, <br className="hidden md:block" /> Estilo Sem Limites.
          </h2>

          <div className="w-20 h-[2px] bg-gradient-to-r from-transparent via-[#DFBA73]/80 to-transparent mb-8" />

          <p className="max-w-3xl text-gray-100 font-light text-base sm:text-lg md:text-2xl leading-relaxed mb-12 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            Nas unidades Campos Elíseos e Pico do Amor, unimos estrutura climatizada, cervejeira, estacionamento exclusivo e uma equipe de barbeiros especialistas para elevar a sua presença todos os dias.
          </p>

          <div className="flex flex-col sm:flex-row gap-5 md:gap-8 w-full max-w-2xl justify-center mb-8">
            <div className="group/card flex-1 bg-black/60 backdrop-blur-sm border border-[#DFBA73]/30 hover:-translate-y-1 hover:border-[#DFBA73] p-5 sm:p-6 rounded-2xl flex items-center gap-5 transition-all duration-300 hover:bg-[#DFBA73]/15 hover:shadow-[0_16px_40px_rgba(223,186,115,0.22)] shadow-lg">
              <div className="p-3.5 bg-[#080A0E] rounded-full border border-[#DFBA73]/40 shadow-inner group-hover/card:scale-110 transition-transform duration-300">
                <ShieldCheck className="w-7 h-7 text-[#DFBA73]" />
              </div>
              <div className="text-left">
                <h4 className="text-white font-serif text-xl sm:text-2xl font-bold mb-0.5">2 Unidades</h4>
                <p className="text-[11px] text-gray-300 uppercase tracking-widest font-mono font-medium">
                  Campos Elíseos & Pico do Amor
                </p>
              </div>
            </div>

            <div className="group/card flex-1 bg-black/60 backdrop-blur-sm border border-[#DFBA73]/30 hover:-translate-y-1 hover:border-[#DFBA73] p-5 sm:p-6 rounded-2xl flex items-center gap-5 transition-all duration-300 hover:bg-[#DFBA73]/15 hover:shadow-[0_16px_40px_rgba(223,186,115,0.22)] shadow-lg">
              <div className="p-3.5 bg-[#080A0E] rounded-full border border-[#DFBA73]/40 shadow-inner group-hover/card:scale-110 transition-transform duration-300">
                <Award className="w-7 h-7 text-[#DFBA73]" />
              </div>
              <div className="text-left">
                <h4 className="text-white font-serif text-xl sm:text-2xl font-bold mb-0.5">Conforto Total</h4>
                <p className="text-[11px] text-gray-300 uppercase tracking-widest font-mono font-medium">
                  Estacionamento, Wi-Fi & Lounge
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            {EXPERIENCIA_IMAGES.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentSlide(i)}
                aria-label={`Ver foto ${i + 1}`}
                className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
                  i === currentSlide ? "w-8 bg-[#DFBA73]" : "w-2 bg-white/20 hover:bg-white/40"
                }`}
              />
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
