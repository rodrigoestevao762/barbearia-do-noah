"use client";

import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";
import { Calendar, ChevronRight, ChevronLeft, Menu, X, Scissors, Star, MapPin, Clock, Smartphone, User } from "lucide-react";
import { useState, useEffect, useRef, ReactNode } from "react";
import Link from "next/link";
import BookingModal from "@/components/BookingModal";
import ProdutosEBebidasSection from "@/components/ProdutosEBebidasSection";
import ExperienciaSection from "@/components/ExperienciaSection";
import NossaAreaSection from "@/components/NossaAreaSection";
import LogoPedroFigueira from "@/components/LogoPedroFigueira";
import FloatingSocialButtons from "@/components/FloatingSocialButtons";
import { handleSpotlightMove, SpotlightOverlay } from "@/components/SpotlightCard";
import {
  BRAND_CONFIG,
  UNITS,
  HERO_IMAGES,
  HERO_POSITIONS,
  SERVICES_HIGHLIGHT,
  INDIVIDUAL_SERVICES,
  COMBOS_AND_PLANS,
} from "@/lib/pedro-figueira-config";

const RevealText = ({ children, delay = 0 }: { children: ReactNode; delay?: number }) => (
  <div className="overflow-hidden">
    <motion.div
      initial={{ y: "100%" }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{ duration: 0.8, delay, ease: [0.33, 1, 0.68, 1] }}
    >
      {children}
    </motion.div>
  </div>
);

const MagneticButton = ({ children, className = "" }: { children: ReactNode; className?: string }) => {
  const ref = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  const handleMouse = (e: React.MouseEvent<HTMLButtonElement>) => {
    const { clientX, clientY } = e;
    if (!ref.current) return;
    const { height, width, left, top } = ref.current.getBoundingClientRect();
    const middleX = clientX - (left + width / 2);
    const middleY = clientY - (top + height / 2);
    setPosition({ x: middleX * 0.26, y: middleY * 0.26 });
  };

  const reset = () => setPosition({ x: 0, y: 0 });

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMouse}
      onMouseLeave={reset}
      animate={{ x: position.x, y: position.y }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 180, damping: 16, mass: 0.12 }}
      className={className}
    >
      {children}
    </motion.button>
  );
};

export default function Home() {
  const [currentImage, setCurrentImage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string | undefined>(undefined);
  const [selectedBarberId, setSelectedBarberId] = useState<string | undefined>(undefined);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const openBooking = (serviceId?: string, barberId?: string) => {
    setSelectedServiceId(serviceId);
    setSelectedBarberId(barberId);
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  const { scrollYProgress } = useScroll();
  const y = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  useEffect(() => {
    HERO_IMAGES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });

    const loaderTimer = setTimeout(() => setIsLoading(false), 450);
    const timer = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 6000);

    return () => {
      clearTimeout(loaderTimer);
      clearInterval(timer);
    };
  }, []);

  const nextSlide = () => setCurrentImage((prev) => (prev + 1) % HERO_IMAGES.length);
  const prevSlide = () => setCurrentImage((prev) => (prev - 1 + HERO_IMAGES.length) % HERO_IMAGES.length);

  return (
    <div className="min-h-screen bg-[#050608] text-white font-sans selection:bg-[#DFBA73] selection:text-black">
      {/* LOADER INICIAL PEDRO FIGUEIRA BARBEARIA */}
      <AnimatePresence>
        {isLoading && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="fixed inset-0 z-[100] bg-[#050608] flex items-center justify-center flex-col pointer-events-none"
          >
            <div className="p-2.5 rounded-3xl border border-[#DFBA73]/40 bg-black/60 shadow-2xl shadow-[#DFBA73]/20">
              <LogoPedroFigueira variant="emblem" size={88} />
            </div>
            <p className="mt-5 font-serif text-[#DFBA73] tracking-[0.25em] uppercase text-sm font-bold font-mono text-center px-4">
              PEDRO FIGUEIRA BARBEARIA
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NAVBAR COM SAFE AREA PARA CÂMERA MOBILE */}
      <nav
        className={`fixed top-0 left-0 w-full px-5 md:px-12 flex justify-between items-center z-50 bg-gradient-to-b from-black/85 via-black/40 to-transparent pointer-events-auto transition-opacity duration-500 ${
          isLoading ? "opacity-0" : "opacity-100"
        }`}
        style={{
          paddingTop: "max(calc(env(safe-area-inset-top, 0px) + 1.25rem), 3.5rem)",
          paddingBottom: "1.25rem",
          transform: "translate3d(0, 0, 0)",
          backfaceVisibility: "hidden",
        }}
      >
        <Link
          href="/"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="cursor-pointer group drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
          title="Voltar ao topo"
        >
          <LogoPedroFigueira variant="horizontal" size={38} />
        </Link>

        <div className="hidden md:flex items-center gap-10 text-xs uppercase tracking-[0.2em] text-gray-200 font-semibold drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] font-mono">
          <a href="#servicos" className="hover:text-[#DFBA73] transition-colors relative group py-1">
            Serviços
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a href="#produtos" className="hover:text-[#DFBA73] transition-colors relative group py-1">
            Produtos
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a href="#experiencia" className="hover:text-[#DFBA73] transition-colors relative group py-1">
            A Experiência
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a href="#nossa-area" className="hover:text-[#DFBA73] transition-colors relative group py-1">
            Unidades
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </a>
          <a href="#equipe" className="hover:text-[#DFBA73] transition-colors relative group py-1">
            Equipe
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </a>
          <Link href="/login" className="hover:text-[#DFBA73] transition-colors relative group py-1 flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#DFBA73]" /> Entrar
            <span className="absolute -bottom-2 left-0 w-0 h-[1px] bg-[#DFBA73] transition-all duration-300 group-hover:w-full"></span>
          </Link>
          <div onClick={() => openBooking()}>
            <MagneticButton className="bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black px-7 py-3.5 flex items-center gap-2.5 hover:brightness-110 transition-all duration-300 shadow-xl shadow-black/40 font-bold uppercase tracking-[0.15em] cursor-pointer">
              <Calendar className="w-4 h-4" /> AGENDAR
            </MagneticButton>
          </div>
        </div>

        {/* Botão do Menu Mobile */}
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          aria-label="Abrir Menu de Navegação"
          className="md:hidden text-white hover:text-[#DFBA73] transition-colors p-2 -mr-2 drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] cursor-pointer"
        >
          <Menu className="w-8 h-8" />
        </button>
      </nav>

      {/* MENU MOBILE */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -25 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -25 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed inset-0 z-[100] bg-[#02050A] flex flex-col justify-between px-6 pb-6 overflow-y-auto md:hidden"
            style={{
              paddingTop: "max(calc(env(safe-area-inset-top, 0px) + 1.25rem), 3.5rem)",
            }}
          >
            <div className="flex items-center justify-between pb-5 border-b border-white/10 shrink-0">
              <div
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="cursor-pointer group"
                title="Voltar ao topo"
              >
                <LogoPedroFigueira variant="horizontal" size={32} />
              </div>
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white transition-colors cursor-pointer"
                aria-label="Fechar Menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 py-4 flex flex-col justify-center gap-2.5">
              <p className="text-[10px] uppercase font-bold tracking-[0.3em] text-[#DFBA73] mb-0.5 font-mono">
                Navegação Oficial
              </p>

              <a
                href="#servicos"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-[#DFBA73]/40 active:bg-[#DFBA73]/10 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-mono font-bold text-[#DFBA73] w-6 h-6 rounded-lg bg-[#DFBA73]/10 flex items-center justify-center border border-[#DFBA73]/30">01</span>
                  <div>
                    <span className="text-base font-serif text-white block">Serviços & Planos</span>
                    <span className="text-[11px] text-gray-400 font-light">Cortes, barba, combos e pacotes mensais</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </a>

              <a
                href="#produtos"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-[#DFBA73]/40 active:bg-[#DFBA73]/10 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-mono font-bold text-[#DFBA73] w-6 h-6 rounded-lg bg-[#DFBA73]/10 flex items-center justify-center border border-[#DFBA73]/30">02</span>
                  <div>
                    <span className="text-base font-serif text-white block">Produtos &amp; Bebidas</span>
                    <span className="text-[11px] text-gray-400 font-light">Pomadas, shampoos, minoxidil e bebidas geladas</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </a>

              <a
                href="#experiencia"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-[#DFBA73]/40 active:bg-[#DFBA73]/10 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-mono font-bold text-[#DFBA73] w-6 h-6 rounded-lg bg-[#DFBA73]/10 flex items-center justify-center border border-[#DFBA73]/30">02</span>
                  <div>
                    <span className="text-base font-serif text-white block">A Experiência</span>
                    <span className="text-[11px] text-gray-400 font-light">Conforto, bebidas e atendimento VIP</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </a>

              <a
                href="#nossa-area"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-[#DFBA73]/40 active:bg-[#DFBA73]/10 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-mono font-bold text-[#DFBA73] w-6 h-6 rounded-lg bg-[#DFBA73]/10 flex items-center justify-center border border-[#DFBA73]/30">03</span>
                  <div>
                    <span className="text-base font-serif text-white block">Nossas 2 Unidades</span>
                    <span className="text-[11px] text-gray-400 font-light">Campos Elíseos & Pico do Amor · Cuiabá - MT</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </a>

              <a
                href="#equipe"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 hover:border-[#DFBA73]/40 active:bg-[#DFBA73]/10 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <span className="text-xs font-mono font-bold text-[#DFBA73] w-6 h-6 rounded-lg bg-[#DFBA73]/10 flex items-center justify-center border border-[#DFBA73]/30">04</span>
                  <div>
                    <span className="text-base font-serif text-white block">Profissionais</span>
                    <span className="text-[11px] text-gray-400 font-light">Conheça nosso time de barbeiros</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-gray-500" />
              </a>

              <a
                href={BRAND_CONFIG.googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-3.5 rounded-2xl bg-[#DFBA73]/[0.08] border border-[#DFBA73]/30 active:bg-[#DFBA73]/20 flex items-center justify-between transition-all"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-8 h-8 rounded-full bg-[#DFBA73]/20 text-[#DFBA73] flex items-center justify-center shrink-0 border border-[#DFBA73]/40">
                    <Star className="w-4 h-4 fill-[#DFBA73]" />
                  </div>
                  <div>
                    <span className="text-base font-serif text-white block">Ver no Google</span>
                    <span className="text-[11px] text-[#DFBA73]/90 font-light font-mono">Pedro Figueira Barbearia</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#DFBA73]" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  if (typeof window !== "undefined") {
                    window.dispatchEvent(new CustomEvent("trigger-pwa-install"));
                  }
                }}
                className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 active:bg-white/10 flex items-center justify-between transition-all text-left w-full cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-8 h-8 rounded-full bg-white/10 text-[#DFBA73] flex items-center justify-center shrink-0 border border-white/15">
                    <Smartphone className="w-4 h-4 text-[#DFBA73]" />
                  </div>
                  <div>
                    <span className="text-base font-serif text-white block">Baixar Aplicativo</span>
                    <span className="text-[11px] text-gray-400 font-light">Instale no iPhone, Android ou PC</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#DFBA73]" />
              </button>
            </div>

            <div className="space-y-3.5 pt-4 border-t border-white/10 shrink-0">
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="bg-white/5 border border-white/15 hover:border-[#DFBA73]/50 text-white py-3.5 px-4 rounded-xl font-bold tracking-widest uppercase text-xs flex items-center justify-center gap-2 transition-all font-mono"
                >
                  <User className="w-4 h-4 text-[#DFBA73]" /> ENTRAR / PAINEL
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openBooking();
                  }}
                  className="bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black py-3.5 px-4 rounded-xl font-bold tracking-widest uppercase text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#DFBA73]/20 hover:brightness-110 active:scale-[0.99] transition-all cursor-pointer font-mono"
                >
                  <Calendar className="w-4 h-4" /> AGENDAR (MATRIZ)
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-gray-400 px-1 pt-1 font-mono">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#DFBA73]" /> Seg–Sáb · Cuiabá
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#DFBA73]" /> 2 Unidades
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 font-mono">
                <a
                  href={BRAND_CONFIG.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-pink-500/10 border border-pink-500/20 text-pink-300 text-[11px] font-semibold flex items-center justify-center gap-2"
                >
                  Instagram
                </a>
                <a
                  href={UNITS[0].whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-2"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL OFICIAL DE AGENDAMENTO INTERNO — UNIDADE MATRIZ (CAMPOS ELÍSEOS) */}
      <BookingModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedServiceId(undefined);
          setSelectedBarberId(undefined);
        }}
        initialServiceId={selectedServiceId}
        initialBarberId={selectedBarberId}
      />

      {/* HERO SECTION */}
      <main className="relative h-screen min-h-[640px] flex items-center justify-center overflow-hidden">
        <motion.div style={{ y, opacity }} className="absolute inset-0 w-full h-[120%] -top-[10%] pointer-events-none">
          {HERO_IMAGES.map((img, idx) => {
            const isActive = idx === currentImage;

            return (
              <div
                key={img}
                aria-hidden={!isActive}
                className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ease-in-out will-change-[opacity] ${
                  isActive ? "opacity-100 z-10" : "opacity-0 z-0"
                }`}
                style={{
                  backgroundImage: `url(${img})`,
                  backgroundPosition: HERO_POSITIONS[idx] || "center 50%",
                  transform: "translate3d(0, 0, 0)",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
              />
            );
          })}
          <div className="absolute inset-0 bg-gradient-to-b from-[#060709]/60 via-transparent to-[#060709]/95 pointer-events-none z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(6,7,9,0.72)_100%)] pointer-events-none z-10" />
        </motion.div>

        <div className="relative z-20 text-center flex flex-col items-center mt-16 md:mt-20 px-4">
          <RevealText delay={0.5}>
            <p className="text-[#DFBA73] uppercase tracking-[0.35em] text-xs md:text-sm font-semibold mb-4 md:mb-6 flex items-center gap-3 md:gap-4 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] font-mono">
              <span className="w-8 md:w-12 h-[1px] bg-[#DFBA73]"></span>
              Cuiabá - MT • 2 Unidades
              <span className="w-8 md:w-12 h-[1px] bg-[#DFBA73]"></span>
            </p>
          </RevealText>

          <h1 className="text-5xl sm:text-6xl md:text-[7rem] font-serif leading-[0.92] tracking-tight uppercase flex flex-col items-center drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
            <RevealText delay={0.6}>
              VISUAL{" "}
              <span className="italic text-transparent [-webkit-text-stroke:1px_white] hover:text-white transition-colors duration-500 cursor-pointer">
                IMPECÁVEL,
              </span>
            </RevealText>
            <RevealText delay={0.7}>
              <span className="text-[#DFBA73]">ESTILO</span> ÚNICO.
            </RevealText>
          </h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: isLoading ? 0 : 1, y: isLoading ? 16 : 0 }}
            transition={{ delay: 0.75, duration: 0.6 }}
            className="mt-8 md:mt-12 flex flex-wrap justify-center gap-4"
          >
            <div onClick={() => openBooking()}>
              <MagneticButton className="border border-[#DFBA73]/60 px-8 md:px-10 py-4 md:py-5 uppercase tracking-[0.2em] text-xs hover:bg-[#DFBA73] hover:border-[#DFBA73] hover:text-[#050608] transition-all duration-500 flex items-center gap-4 group backdrop-blur-md bg-black/40 shadow-xl shadow-black/40 font-bold font-mono cursor-pointer">
                <span>Agendar Online · Matriz</span>
                <ChevronRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
              </MagneticButton>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: isLoading ? 0 : 1 }}
          transition={{ delay: 0.85, duration: 0.6 }}
          className="absolute bottom-12 left-6 md:left-12 flex items-center gap-6 z-20"
        >
          <button
            onClick={prevSlide}
            className="p-3 border border-white/20 rounded-full hover:bg-white hover:text-black transition-colors cursor-pointer"
            aria-label="Slide anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex gap-3">
            {HERO_IMAGES.map((_, idx) => (
              <div
                key={idx}
                onClick={() => setCurrentImage(idx)}
                className={`h-1 cursor-pointer transition-all duration-700 ease-out ${
                  idx === currentImage ? "w-16 bg-[#DFBA73]" : "w-6 bg-white/20 hover:bg-white/50"
                }`}
              />
            ))}
          </div>
          <button
            onClick={nextSlide}
            className="p-3 border border-white/20 rounded-full hover:bg-white hover:text-black transition-colors cursor-pointer"
            aria-label="Próximo slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </motion.div>
      </main>

      {/* MARQUEE */}
      <div className="bg-[#050608] border-y border-white/10 py-6 overflow-hidden flex whitespace-nowrap -rotate-1 scale-105 transform-gpu relative z-20">
        <motion.div
          animate={{ x: ["-50%", "0%"] }}
          transition={{ repeat: Infinity, ease: "linear", duration: 25 }}
          className="flex font-serif text-4xl sm:text-5xl uppercase tracking-widest text-[#DFBA73] opacity-85"
        >
          {[...Array(6)].map((_, i) => (
            <span key={i} className="mx-12 flex items-center gap-12">
              Corte Masculino <span className="text-white/20">✦</span> Barba{" "}
              <span className="text-white/20">✦</span> Planos Mensais{" "}
              <span className="text-white/20">✦</span> Pedro Figueira Barbearia{" "}
              <span className="text-white/20">✦</span> Cuiabá - MT{" "}
              <span className="text-white/20">✦</span>
            </span>
          ))}
        </motion.div>
      </div>

      {/* SERVIÇOS E PREÇOS OFICIAIS */}
      <section id="servicos" className="py-32 md:py-40 px-6 md:px-16 lg:px-24 bg-[#050608] relative border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-end mb-20">
            <div className="max-w-2xl">
              <RevealText>
                <p className="text-[#DFBA73] uppercase tracking-[0.45em] text-xs font-semibold flex items-center gap-3 mb-4 font-mono">
                  <span className="w-10 h-[1px] bg-[#DFBA73]"></span>
                  Tabela Oficial
                </p>
              </RevealText>
              <RevealText delay={0.1}>
                <h2 className="text-5xl md:text-7xl font-serif mb-6 leading-tight">
                  Nossos <span className="text-[#DFBA73] italic">Serviços</span> & Valores
                </h2>
              </RevealText>
              <RevealText delay={0.2}>
                <p className="text-gray-300 font-light text-base md:text-lg leading-relaxed">
                  Confira nossos cortes, barba, química profissional e planos mensais. Toque em qualquer item para agendar online na Unidade Matriz (Campos Elíseos).
                </p>
              </RevealText>
            </div>
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="hidden md:block mt-8 md:mt-0"
            >
              <button
                type="button"
                onClick={() => openBooking()}
                className="text-[#DFBA73] uppercase tracking-[0.2em] text-xs font-semibold border border-[#DFBA73]/40 px-8 py-4 hover:bg-[#DFBA73] hover:text-black transition-all duration-300 cursor-pointer font-mono"
              >
                Agendar Online (Matriz)
              </button>
            </motion.div>
          </div>

          {/* 3 CARDS DE DESTAQUE */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-24">
            {SERVICES_HIGHLIGHT.map((service, idx) => (
              <motion.article
                key={service.id}
                initial={{ opacity: 0, y: 80 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ delay: idx * 0.15, duration: 0.8, ease: [0.33, 1, 0.68, 1] }}
                onPointerMove={handleSpotlightMove}
                className={`group relative overflow-hidden bg-gray-900 rounded-2xl border border-white/10 hover:-translate-y-2 hover:border-[#DFBA73]/80 hover:shadow-[0_24px_65px_rgba(223,186,115,0.28)] transition-all duration-500 h-[380px] sm:h-[430px] ${
                  idx === 1
                    ? "md:h-[520px] md:-translate-y-6 md:hover:-translate-y-8 md:border-[#DFBA73]/50 shadow-[0_20px_50px_rgba(223,186,115,0.18)]"
                    : "md:h-[460px]"
                }`}
              >
                <img
                  src={service.img}
                  alt={service.title}
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover object-center transition-all duration-[1.2s] ease-out group-hover:scale-110 opacity-90 md:opacity-65 group-hover:opacity-100"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050608] via-[#050608]/50 md:via-[#050608]/65 to-transparent opacity-95 transition-opacity pointer-events-none" />
                <SpotlightOverlay />

                <div className="absolute top-4 sm:top-6 left-4 sm:left-6 z-10 pointer-events-none flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[10px] uppercase tracking-[0.2em] font-semibold bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-mono font-bold shadow-md">
                    {service.badge}
                  </span>
                </div>

                <div className="absolute bottom-0 left-0 w-full p-4 sm:p-6 md:p-10 translate-y-0 md:translate-y-8 group-hover:translate-y-0 transition-transform duration-700 ease-out pointer-events-none z-10">
                  <div className="flex justify-between items-center mb-1.5 sm:mb-3">
                    <h3 className="text-2xl sm:text-3xl font-serif text-white group-hover:text-[#F5D799] transition-colors">{service.title}</h3>
                  </div>
                  <p className="text-gray-300 md:text-gray-400 text-xs sm:text-sm font-light mb-3 sm:mb-6 opacity-100 md:opacity-0 group-hover:opacity-100 transition-opacity duration-700 delay-100 max-w-[95%] md:max-w-[85%] leading-relaxed line-clamp-2 md:line-clamp-none">
                    {service.desc}
                  </p>
                  <div className="flex justify-between items-center border-t border-white/10 pt-3 sm:pt-5">
                    <div>
                      <span className="text-[#DFBA73] font-mono tracking-widest text-xl sm:text-2xl font-bold block">
                        {service.price}
                      </span>
                      <span className="text-[11px] text-gray-400 font-mono">{service.duration}</span>
                    </div>
                    <div className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-[#DFBA73] md:border-white/20 bg-[#DFBA73] md:bg-transparent text-black md:text-white flex items-center gap-1.5 sm:gap-2 text-xs uppercase tracking-wider font-semibold group-hover:bg-[#DFBA73] group-hover:border-[#DFBA73] group-hover:text-black transition-all duration-300 font-mono">
                      <span>Agendar</span>
                      <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openBooking(service.id)}
                  aria-label={`Agendar ${service.title} por ${service.price}`}
                  className="absolute inset-0 z-20 cursor-pointer rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#DFBA73] focus-visible:outline-offset-[-2px]"
                />
              </motion.article>
            ))}
          </div>

          {/* TABELA COMPLETA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* SERVIÇOS INDIVIDUAIS */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="lg:col-span-7 bg-[#02050A]/70 border border-white/10 rounded-3xl p-6 md:p-10 backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-3 mb-8 pb-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <Scissors className="w-5 h-5 text-[#DFBA73]" />
                  <h3 className="font-serif text-2xl text-white tracking-wide">Serviços Individuais</h3>
                </div>
                <span className="text-[11px] text-gray-400 font-mono">Unidade Matriz</span>
              </div>

              <ul className="space-y-4">
                {INDIVIDUAL_SERVICES.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openBooking(item.id)}
                      className="w-full text-left group flex items-baseline justify-between py-3 border-b border-white/[0.04] hover:border-[#DFBA73]/50 hover:bg-[#DFBA73]/[0.06] hover:px-3 cursor-pointer transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#DFBA73] focus-visible:outline-offset-4 rounded-xl"
                    >
                      <span className="block flex-1 pr-4">
                        <span className="flex items-center gap-2.5 flex-wrap">
                          <span className="text-white text-base sm:text-lg font-serif group-hover:text-[#F5D799] transition-colors">
                            {item.name}
                          </span>
                          <span className="text-[10px] font-mono text-gray-500">{item.duration}</span>
                        </span>
                        <span className="block text-gray-400 text-xs font-light mt-0.5">{item.desc}</span>
                      </span>

                      <span className="flex items-center gap-3 sm:gap-4 shrink-0">
                        <span className="text-white font-mono text-sm sm:text-lg font-semibold tracking-wider group-hover:text-[#DFBA73] transition-colors">
                          {item.price}
                        </span>
                        <span className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-gray-400 group-hover:border-[#DFBA73] group-hover:bg-[#DFBA73] group-hover:text-black transition-all duration-300">
                          <ChevronRight className="w-4 h-4" />
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* COMBOS, PLANOS & QUÍMICA */}
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="lg:col-span-5 flex flex-col justify-between gap-6"
            >
              <div className="bg-gradient-to-b from-[#DFBA73]/10 via-[#02050A]/90 to-[#02050A] border border-[#DFBA73]/30 rounded-3xl p-6 md:p-10 relative overflow-hidden h-full flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-48 h-48 bg-[#DFBA73]/10 rounded-full blur-3xl pointer-events-none" />

                <div>
                  <div className="flex items-center justify-between mb-8 pb-5 border-b border-white/10">
                    <div className="flex items-center gap-3">
                      <Star className="w-5 h-5 text-[#DFBA73]" />
                      <h3 className="font-serif text-2xl text-white tracking-wide">Combos & Planos</h3>
                    </div>
                    <span className="text-[10px] uppercase tracking-[0.25em] text-[#DFBA73] font-semibold font-mono">
                      Química & VIP
                    </span>
                  </div>

                  <ul className="space-y-4">
                    {COMBOS_AND_PLANS.map((combo) => (
                      <li key={combo.id}>
                        <button
                          type="button"
                          onClick={() => openBooking(combo.id)}
                          onPointerMove={handleSpotlightMove}
                          className="relative overflow-hidden w-full text-left block p-4 sm:p-5 rounded-2xl bg-white/[0.02] border border-white/5 hover:-translate-y-1 hover:border-[#DFBA73]/70 hover:bg-[#DFBA73]/[0.08] hover:shadow-[0_14px_35px_rgba(223,186,115,0.16)] cursor-pointer transition-all duration-300 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#DFBA73] focus-visible:outline-offset-2"
                        >
                          <SpotlightOverlay />
                          <span className="flex items-start justify-between gap-3 mb-1.5">
                            <span className="text-white font-serif text-lg group-hover:text-[#F5D799] transition-colors">
                              {combo.name}
                            </span>
                            <span className="text-[#DFBA73] font-mono text-base sm:text-lg font-bold shrink-0">
                              {combo.price}
                            </span>
                          </span>
                          <span className="block text-gray-400 text-xs font-light mb-3">{combo.desc}</span>
                          <span className="flex items-center justify-between pt-2 border-t border-white/5">
                            <span className="text-[10px] uppercase tracking-wider text-gray-400 font-mono font-medium">
                              {combo.badge} · {combo.duration}
                            </span>
                            <span className="text-xs uppercase tracking-widest text-[#DFBA73] font-semibold flex items-center gap-1 group-hover:translate-x-1 transition-transform font-mono">
                              Agendar <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 text-center font-mono">
                  <p className="text-xs text-gray-400 font-light">
                    Aos sábados nosso atendimento segue por ordem de chegada.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <ProdutosEBebidasSection />

      <ExperienciaSection />

      <NossaAreaSection onOpenBooking={(serviceId, barberId) => openBooking(serviceId, barberId)} />

      {/* FINAL CTA & FOOTER */}
      <section className="relative bg-[#02050A] text-[#DFBA73] min-h-screen flex flex-col items-center justify-center overflow-hidden border-t border-white/5">
        <div
          style={{ backgroundImage: `url('/studio/pf-hero-2.jpg')` }}
          className="absolute inset-0 w-full h-full bg-cover bg-center object-cover opacity-45 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#02050A] via-[#02050A]/80 to-[#02050A]/50 pointer-events-none" />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-8 flex flex-col items-center justify-center flex-1 py-32">
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Voltar ao topo"
            className="w-24 h-24 rounded-full border border-[#DFBA73]/40 flex items-center justify-center mb-12 backdrop-blur-md bg-black/60 shadow-[0_0_30px_rgba(223,186,115,0.25)] cursor-pointer md:hover:scale-105 transition-transform"
          >
            <LogoPedroFigueira variant="emblem" size={76} />
          </div>

          <div className="text-center space-y-4 mb-16 relative">
            <motion.h2
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="text-[3.2rem] sm:text-[4.5rem] md:text-[7.5rem] font-serif leading-[0.88] tracking-tighter uppercase text-white"
            >
              O Seu Visual <br />
              <span className="text-transparent [-webkit-text-stroke:2px_#DFBA73] hover:text-[#DFBA73] transition-colors duration-1000">
                Em Alto Nível
              </span>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="text-lg md:text-2xl text-gray-300 font-light max-w-2xl mx-auto italic leading-relaxed"
            >
              Unidades Campos Elíseos (Matriz) e Pico do Amor. Agendamento online direto pela Unidade Matriz.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4, duration: 1, type: "spring" }}
            onClick={() => openBooking()}
            className="relative group cursor-pointer"
          >
            <div className="absolute -inset-4 rounded-full bg-[#DFBA73]/25 blur-2xl group-hover:bg-[#DFBA73]/50 transition-all duration-700" />
            <MagneticButton className="relative bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black px-12 sm:px-16 py-6 sm:py-8 rounded-full uppercase tracking-[0.35em] text-xs sm:text-sm font-black overflow-hidden transform hover:scale-105 transition-transform duration-500 font-mono shadow-2xl shadow-[#DFBA73]/30 cursor-pointer">
              <span className="relative z-10 flex items-center gap-4">
                <Calendar className="w-5 h-5 text-black" /> Agendar Horário Online (Matriz)
              </span>
            </MagneticButton>
          </motion.div>
        </div>

        <motion.footer
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 1 }}
          className="w-full border-t border-white/10 py-8 flex flex-col lg:flex-row items-center justify-between px-6 md:px-12 z-20 bg-[#02050A]/90 backdrop-blur-xl gap-4"
        >
          <div
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="flex items-center gap-2 cursor-pointer group"
            title="Voltar ao topo"
          >
            <LogoPedroFigueira variant="horizontal" size={32} />
          </div>
          <p className="text-gray-400 text-[10px] tracking-[0.25em] uppercase font-mono text-center">
            © {new Date().getFullYear()} PEDRO FIGUEIRA BARBEARIA • CUIABÁ - MT.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-5 font-mono">
            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("trigger-pwa-install"));
                }
              }}
              className="text-[#DFBA73] hover:text-white transition-colors text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" /> Baixar Aplicativo
            </button>
            <Link
              href="/politica-de-privacidade"
              className="text-gray-400 hover:text-[#DFBA73] transition-colors text-xs"
            >
              Privacidade & LGPD
            </Link>
            <a
              href={BRAND_CONFIG.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-[#DFBA73] transition-colors text-xs"
            >
              {BRAND_CONFIG.instagramHandle}
            </a>
            <a
              href={UNITS[0].whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-white transition-colors text-xs"
            >
              Campos Elíseos {UNITS[0].phoneDisplay}
            </a>
            <a
              href={UNITS[1].whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-white transition-colors text-xs"
            >
              Pico do Amor {UNITS[1].phoneDisplay}
            </a>
          </div>
        </motion.footer>
      </section>

      <FloatingSocialButtons />
    </div>
  );
}
