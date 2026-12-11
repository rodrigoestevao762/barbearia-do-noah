"use client";

import { useEffect } from "react";
import { X, Calendar, MapPin, Phone, ExternalLink, Clock, Sparkles } from "lucide-react";
import { UNITS } from "@/lib/pedro-figueira-config";
import { CenterModalPortal } from "./CenterModalPortal";

interface AppBarberRedirectModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedLabel?: string;
}

export default function AppBarberRedirectModal({
  isOpen,
  onClose,
  selectedLabel,
}: AppBarberRedirectModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <CenterModalPortal onBackdropClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-2xl mx-auto rounded-3xl bg-[#07090D] border border-[#DFBA73]/40 shadow-[0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-white/10 flex items-center justify-between gap-4 bg-gradient-to-r from-[#DFBA73]/10 via-transparent to-transparent">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#DFBA73] font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Pedro Figueira Barbearia
            </p>
            <h3 className="text-xl sm:text-2xl font-serif text-white mt-0.5">
              Escolha a Unidade para Agendar
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75dvh] overflow-y-auto">
          {selectedLabel && (
            <div className="px-4 py-2.5 rounded-xl bg-[#DFBA73]/10 border border-[#DFBA73]/30 flex items-center justify-between gap-3">
              <span className="text-xs text-gray-300 font-mono">Serviço escolhido:</span>
              <span className="text-xs sm:text-sm font-bold text-[#F5D799] font-serif">
                {selectedLabel}
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {UNITS.map((unit) => (
              <div
                key={unit.id}
                className="rounded-2xl bg-white/[0.03] border border-white/10 hover:border-[#DFBA73]/40 transition-colors overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-32 w-full overflow-hidden bg-black">
                    <img
                      src={unit.image}
                      alt={unit.name}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#07090D] via-black/30 to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-black/80 text-[#DFBA73] border border-[#DFBA73]/40">
                      {unit.tag}
                    </span>
                  </div>

                  <div className="p-4 space-y-2">
                    <h4 className="text-lg font-serif text-white leading-tight">
                      {unit.name}
                    </h4>
                    <p className="text-xs text-gray-300 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#DFBA73] shrink-0 mt-0.5" />
                      <span>
                        {unit.street}
                        <br />
                        <span className="text-gray-400">{unit.neighborhood}</span>
                      </span>
                    </p>
                    <p className="text-xs text-gray-300 flex items-center gap-1.5 font-mono">
                      <Clock className="w-3.5 h-3.5 text-[#DFBA73] shrink-0" />
                      <span>Seg–Sex 08h–19h · Sáb 08h–18h30</span>
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-0 space-y-2">
                  {unit.appBarberUrl && (
                    <a
                      href={unit.appBarberUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={onClose}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#F5D799] via-[#DFBA73] to-[#B88B38] text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:brightness-110 transition-all shadow-lg shadow-[#DFBA73]/20 font-mono"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Agendar no AppBarber</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}

                  <a
                    href={unit.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-2 transition-colors font-mono"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>WhatsApp {unit.phoneDisplay}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-center text-gray-400 font-mono pt-1">
            Atendimento via AppBarber Oficial · Aos sábados alguns cortes seguem por ordem de chegada.
          </p>
        </div>
      </div>
    </CenterModalPortal>
  );
}
