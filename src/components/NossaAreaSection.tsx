"use client";

import { motion } from "framer-motion";
import { useRef, useEffect } from "react";
import { MapPin, Clock, Star, ExternalLink, Scissors, Calendar, Phone, Check } from "lucide-react";
import { BRAND_CONFIG, UNITS, TEAM_MEMBERS } from "@/lib/pedro-figueira-config";
import { handleSpotlightMove, SpotlightOverlay } from "@/components/SpotlightCard";

type MediaItem = {
  type: "video" | "image";
  src: string;
  poster?: string;
  tag: string;
  title: string;
  desc: string;
  col: string;
};

const GALLERY_MEDIA: MediaItem[] = [
  {
    type: "video",
    src: "/studio/pf-video-1.mp4",
    poster: "/studio/pf-hero-1.jpg",
    tag: "Ambiente & Cortes",
    title: "Pedro Figueira Barbearia em Ação",
    desc: "Estrutura completa e atendimento de alto nível em Cuiabá",
    col: "col-span-1 md:col-span-2 row-span-1",
  },
  {
    type: "video",
    src: "/studio/pf-video-2.mp4",
    poster: "/studio/pf-hero-2.jpg",
    tag: "Precisão & Estilo",
    title: "Degradê, Navalha & Visagismo",
    desc: "Cada detalhe alinhado conforme o seu estilo",
    col: "col-span-1 row-span-1",
  },
  {
    type: "video",
    src: "/studio/pf-video-3.mp4",
    poster: "/studio/pf-hero-3.jpg",
    tag: "Experiência VIP",
    title: "Ritual Completo & Barboterapia",
    desc: "Conforto, resenha e acabamento impecável",
    col: "col-span-1 row-span-1",
  },
  {
    type: "image",
    src: "/studio/pf-hero-3.jpg",
    tag: "Lounge & Bebidas",
    title: "Cervejeira, Poltronas & Lavatórios",
    desc: "Recepção aconchegante com bebidas geladas e atendimento para toda família",
    col: "col-span-1 row-span-1",
  },
  {
    type: "image",
    src: "/studio/pf-interior-1.jpg",
    tag: "Bancadas & Iluminação",
    title: "Iluminação LED & Cadeiras Reclináveis",
    desc: "Ambiente amplo e preparado para cortes e química profissional",
    col: "col-span-1 row-span-1",
  },
  {
    type: "image",
    src: "/studio/pf-equipe-1.jpg",
    tag: "Time Completo",
    title: "Barbeiros Especialistas em Ação",
    desc: "Atendimento com hora marcada ou por ordem de chegada aos sábados",
    col: "col-span-1 row-span-1",
  },
];

function GoogleReviewCard() {
  return (
    <div
      onPointerMove={handleSpotlightMove}
      className="relative overflow-hidden rounded-2xl col-span-1 row-span-1 border border-[#DFBA73]/30 bg-gradient-to-br from-white/[0.04] via-[#DFBA73]/[0.06] to-transparent p-6 flex flex-col justify-between shadow-2xl group hover:-translate-y-1 hover:border-[#DFBA73]/75 hover:shadow-[0_20px_50px_rgba(223,186,115,0.2)] transition-all duration-300"
      style={{ minHeight: 260 }}
    >
      <SpotlightOverlay />
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#DFBA73]/10 rounded-full blur-2xl pointer-events-none" />

      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1 text-[#DFBA73]">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-4 h-4 fill-[#DFBA73] text-[#DFBA73]" />
            ))}
          </div>
          <span className="text-[11px] font-mono font-bold text-white bg-white/10 px-2.5 py-0.5 rounded-full border border-white/10">
            Cuiabá · MT
          </span>
        </div>

        <h3 className="text-white font-serif text-xl leading-tight">Avaliações & Presença</h3>
        <p className="text-gray-300 text-xs mt-2 font-light leading-relaxed">
          Referência em corte masculino, barba, planos mensais e atendimento familiar com duas unidades em Cuiabá — Campos Elíseos e Pico do Amor.
        </p>
      </div>

      <a
        href={BRAND_CONFIG.googleSearchUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 w-full bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-[#DFBA73]/20 hover:brightness-110 active:scale-[0.99] transition-all font-mono"
      >
        <Star className="w-3.5 h-3.5 fill-black" />
        <span>Ver no Google</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

function GalleryCard({ item }: { item: MediaItem }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (item.type !== "video") return;
    const video = videoRef.current;
    if (!video) return;

    let playTimeout: ReturnType<typeof setTimeout> | null = null;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (playTimeout) {
            clearTimeout(playTimeout);
            playTimeout = null;
          }
          if (entry.isIntersecting) {
            playTimeout = setTimeout(() => {
              if (video.paused) {
                video.play().catch(() => {});
              }
            }, 60);
          } else {
            if (!video.paused) {
              video.pause();
            }
          }
        });
      },
      { rootMargin: "120px 0px", threshold: 0.05 }
    );

    observer.observe(video);
    return () => {
      if (playTimeout) clearTimeout(playTimeout);
      observer.disconnect();
    };
  }, [item.type]);

  const isWide = item.col.includes("col-span-2");

  return (
    <div
      onPointerMove={handleSpotlightMove}
      className={`group relative overflow-hidden rounded-2xl cursor-pointer ${item.col} ${
        isWide ? "h-[260px] md:h-[320px]" : "h-[260px]"
      } border border-white/10 hover:-translate-y-1 hover:border-[#DFBA73]/70 hover:shadow-[0_20px_50px_rgba(223,186,115,0.22)] transition-all duration-300 shadow-2xl bg-[#080A0E]`}
    >
      <div className="absolute inset-0 w-full h-full transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none">
        {item.type === "video" ? (
          <video
            ref={videoRef}
            src={item.src}
            poster={item.poster || "/studio/pf-hero-1.jpg"}
            loop
            muted
            playsInline
            preload="metadata"
            disablePictureInPicture
            disableRemotePlayback
            className="w-full h-full object-cover pointer-events-none"
            style={{
              transform: "translate3d(0, 0, 0)",
              backfaceVisibility: "hidden",
            }}
          />
        ) : (
          <img
            src={item.src}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover object-center pointer-events-none"
          />
        )}
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-[#050608]/85 via-transparent to-transparent pointer-events-none" />
      <SpotlightOverlay />
      <div className="absolute bottom-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#DFBA73] to-transparent origin-left transition-opacity duration-300 pointer-events-none opacity-0 group-hover:opacity-100 z-20" />

      <div className="absolute bottom-0 inset-x-0 p-4 sm:p-5 bg-gradient-to-t from-black/95 via-black/60 to-transparent pointer-events-none z-10 flex flex-col justify-end">
        <span className="text-[10px] font-mono tracking-widest uppercase text-[#DFBA73] bg-black/85 w-fit px-2.5 py-0.5 rounded-full border border-white/10 flex items-center gap-1.5 shadow-md mb-1.5 font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#DFBA73]"></span>
          <span>{item.tag}</span>
        </span>
        <h4 className="text-white font-serif text-base sm:text-lg font-semibold leading-tight drop-shadow-md group-hover:text-[#F5D799] transition-colors">
          {item.title}
        </h4>
        <p className="text-gray-300 text-xs font-light line-clamp-1 mt-0.5 drop-shadow">
          {item.desc}
        </p>
      </div>
    </div>
  );
}

export default function NossaAreaSection({
  onOpenBooking,
}: {
  onOpenBooking?: (serviceId?: string, barberId?: string) => void;
}) {
  return (
    <section
      id="nossa-area"
      className="relative bg-[#02050A] py-28 md:py-40 px-5 md:px-12 lg:px-24 overflow-x-clip border-t border-white/5"
    >
      <div className="absolute -top-60 -left-40 w-[600px] h-[600px] bg-[#DFBA73]/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-[500px] h-[500px] bg-[#DFBA73]/7 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute left-5 md:left-12 top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-white/5 to-transparent" />

      {/* ── HEADER + DUAS UNIDADES ── */}
      <div className="max-w-7xl mx-auto mb-16 md:mb-20">
        <div className="mb-12">
          <p className="text-[#DFBA73] uppercase tracking-[0.45em] text-xs font-semibold flex items-center gap-3 mb-5 font-mono">
            <span className="w-8 h-[1px] bg-[#DFBA73]" />
            Nossas Unidades & Localização
          </p>
          <h2 className="text-4xl sm:text-5xl md:text-7xl font-serif text-white tracking-tight leading-[1.05]">
            Duas Unidades em <span className="italic text-[#DFBA73]">Cuiabá</span>
          </h2>
        </div>

        {/* Cards das 2 Unidades */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {UNITS.map((unit) => (
            <div
              key={unit.id}
              onPointerMove={handleSpotlightMove}
              className="group relative rounded-3xl bg-white/[0.03] border border-white/10 hover:-translate-y-1.5 hover:border-[#DFBA73]/65 hover:shadow-[0_24px_60px_rgba(223,186,115,0.2)] transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-2xl"
            >
              <SpotlightOverlay />
              <div>
                <div className="relative h-56 sm:h-64 w-full overflow-hidden bg-black">
                  <img
                    src={unit.image}
                    alt={unit.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#02050A] via-[#02050A]/25 to-transparent" />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest bg-gradient-to-r from-[#F5D799] to-[#DFBA73] text-black shadow-lg">
                      {unit.tag}
                    </span>
                  </div>
                </div>

                <div className="p-6 sm:p-8 space-y-5">
                  <div>
                    <h3 className="text-2xl sm:text-3xl font-serif text-white group-hover:text-[#F5D799] transition-colors">{unit.name}</h3>
                    <p className="text-sm text-gray-300 mt-1.5 flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#DFBA73] shrink-0 mt-0.5" />
                      <span>
                        {unit.street} — <span className="text-gray-400">{unit.neighborhood}</span>
                      </span>
                    </p>
                  </div>

                  {/* Horários */}
                  <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-1.5">
                    <div className="flex items-center gap-2 text-[#DFBA73] text-[11px] font-mono uppercase tracking-widest font-semibold mb-2">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Horário de Atendimento</span>
                    </div>
                    {unit.hours.map((h) => (
                      <div
                        key={h.dia}
                        className="flex justify-between items-center text-xs sm:text-sm py-1 border-b border-white/5 last:border-0"
                      >
                        <span className="text-gray-400">{h.dia}</span>
                        <span className="text-white font-mono font-semibold">{h.hora}</span>
                      </div>
                    ))}
                  </div>

                  {/* Comodidades */}
                  <div className="flex flex-wrap gap-2">
                    {unit.amenities.map((amenity) => (
                      <span
                        key={amenity}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-gray-300 font-mono"
                      >
                        <Check className="w-3 h-3 text-[#DFBA73]" />
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 pt-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {unit.id === "campos-eliseos" ? (
                  <button
                    type="button"
                    onClick={() => onOpenBooking?.()}
                    className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-lg shadow-[#DFBA73]/20 font-mono cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>Agendar Online (Matriz)</span>
                  </button>
                ) : (
                  <a
                    href={unit.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-4 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-lg shadow-[#DFBA73]/20 font-mono"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Agendar WhatsApp</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={unit.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-3 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors font-mono"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{unit.phoneDisplay}</span>
                  </a>
                  <a
                    href={unit.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-3 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors font-mono"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#DFBA73]" />
                    <span>Mapa</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── GRID DE VÍDEOS & FOTOS REAIS ── */}
      <div className="max-w-7xl mx-auto mb-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          <GalleryCard item={GALLERY_MEDIA[0]} />
          <GalleryCard item={GALLERY_MEDIA[1]} />
          <GalleryCard item={GALLERY_MEDIA[2]} />
          <GoogleReviewCard />
          <GalleryCard item={GALLERY_MEDIA[3]} />
          <GalleryCard item={GALLERY_MEDIA[4]} />
          <GalleryCard item={GALLERY_MEDIA[5]} />
        </div>

        {/* Faixa editorial */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-14 flex flex-col md:flex-row md:items-center md:justify-between gap-6 border-t border-b border-white/[0.06] py-7"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-12">
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500 mb-1 font-mono">Pagamentos</p>
              <p className="text-white font-serif text-xl sm:text-2xl">Crédito, Débito, PIX & Dinheiro</p>
            </div>
            <div className="hidden sm:block w-[1px] h-8 bg-white/10" />
            <div>
              <p className="text-[10px] uppercase tracking-[0.35em] text-gray-500 mb-1 font-mono">Atendimento</p>
              <p className="text-white font-serif text-xl sm:text-2xl">Seg – Sáb</p>
            </div>
          </div>
          <div className="flex items-center gap-4 max-w-xs">
            <div className="w-10 h-[1px] bg-[#DFBA73]/50 shrink-0" />
            <p className="text-gray-300 text-sm font-light italic leading-snug">
              &quot;Agendamento online exclusivo para a Unidade Matriz (Campos Elíseos). Sábados por ordem de chegada.&quot;
            </p>
          </div>
        </motion.div>
      </div>

      {/* ── NOSSA EQUIPE OFICIAL ── */}
      <div id="equipe" className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[#DFBA73] uppercase tracking-[0.45em] text-xs font-semibold flex items-center gap-3 mb-3 font-mono">
              <span className="w-8 h-[1px] bg-[#DFBA73]" />
              Equipe Profissional · Matriz
            </p>
            <h3 className="text-3xl md:text-4xl font-serif text-white leading-tight">
              Barbeiros da <span className="text-[#DFBA73]">Unidade Matriz</span>
            </h3>
          </div>
          <p className="text-gray-400 text-sm font-light max-w-md">
            Escolha qualquer um dos nossos 6 profissionais da Unidade Matriz (Campos Elíseos) para agendar seu horário online agora.
          </p>
        </div>

        {/* Destaque visual da equipe trabalhando */}
        <div className="relative rounded-3xl overflow-hidden border border-white/10 mb-8 h-64 sm:h-80 bg-[#050608]">
          <img
            src="/studio/pf-hero-1.jpg"
            alt="Equipe Pedro Figueira Barbearia atendendo em Cuiabá"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#02050A] via-[#02050A]/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-[#DFBA73] text-black font-mono mb-2">
                <Scissors className="w-3 h-3" /> Time Pedro Figueira · Matriz
              </span>
              <h4 className="text-2xl sm:text-3xl font-serif text-white">
                Especialistas em Degradê, Barba, Selagem & Química
              </h4>
            </div>
            <button
              type="button"
              onClick={() => onOpenBooking?.()}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase tracking-wider font-mono cursor-pointer hover:brightness-110 transition-all shrink-0"
            >
              Agendar na Unidade Matriz
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.id}
              onPointerMove={handleSpotlightMove}
              className="relative rounded-3xl border border-white/10 bg-[#050608] hover:-translate-y-1.5 hover:border-[#DFBA73]/65 hover:shadow-[0_24px_60px_rgba(223,186,115,0.22)] transition-all duration-300 overflow-hidden flex flex-col justify-between shadow-xl group"
            >
              <SpotlightOverlay />
              <div>
                <div className="relative h-80 w-full overflow-hidden bg-black">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#050608] via-[#050608]/20 to-transparent pointer-events-none" />
                  <div className="absolute top-3.5 left-3.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-black bg-gradient-to-r from-[#F5D799] to-[#DFBA73] px-3 py-1 rounded-full shadow-lg">
                      {member.role}
                    </span>
                  </div>
                </div>

                <div className="p-5 pt-3">
                  <h4 className="text-2xl font-serif text-white group-hover:text-[#F5D799] transition-colors">{member.name}</h4>
                  <p className="text-xs text-gray-300 font-light mt-1 leading-relaxed">{member.specialty}</p>
                  <p className="text-[11px] text-[#DFBA73]/80 font-mono mt-2">{member.unit}</p>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  onClick={() => onOpenBooking?.(undefined, member.id)}
                  className="w-full py-3 px-4 rounded-xl bg-white/[0.04] hover:bg-[#DFBA73] text-gray-200 hover:text-black border border-white/10 hover:border-[#DFBA73] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer font-mono"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Agendar com {member.name.split(" ")[0]}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
