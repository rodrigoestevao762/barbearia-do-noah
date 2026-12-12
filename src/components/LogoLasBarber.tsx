import React from "react";
import Image from "next/image";

interface LogoPedroProps {
  size?: number;
  className?: string;
  color?: string;
  variant?: "horizontal" | "emblem" | "monogram";
}

export const LogoNoahBarber: React.FC<LogoPedroProps> = ({
  size = 48,
  className = "",
  variant = "horizontal",
}) => {
  if (variant === "monogram" || variant === "emblem") {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 rounded-2xl overflow-hidden select-none bg-[#050608] ${className}`}
        style={{ width: size, height: size }}
      >
        <Image
          src="/brand/pedro-figueira-logo.jpg"
          alt="Pedro Figueira Barbearia"
          width={size}
          height={size}
          priority
          loading="eager"
          decoding="sync"
          className="object-contain w-full h-full p-0.5 drop-shadow-[0_4px_16px_rgba(223,186,115,0.25)]"
        />
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 sm:gap-3 select-none shrink-0 ${className}`}>
      <div
        className="relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden shadow-md shadow-black/50 border border-[#DFBA73]/40 bg-[#050608]"
        style={{ width: size, height: size }}
      >
        <Image
          src="/brand/pedro-figueira-logo.jpg"
          alt="Pedro Figueira Barbearia"
          width={size}
          height={size}
          priority
          loading="eager"
          decoding="sync"
          className="object-contain w-full h-full p-0.5"
        />
      </div>
      <div className="flex flex-col text-left justify-center">
        <span className="text-sm sm:text-base md:text-xl font-serif tracking-[0.14em] sm:tracking-[0.18em] text-white uppercase font-bold leading-tight group-hover:text-[#F5D799] transition-colors">
          PEDRO FIGUEIRA
        </span>
        <span className="text-[8px] sm:text-[9px] md:text-[10px] font-mono tracking-[0.24em] sm:tracking-[0.28em] text-[#DFBA73] uppercase font-bold leading-tight mt-0.5">
          UNIDADE MATRIZ · CUIABÁ
        </span>
      </div>
    </div>
  );
};

export const LogoLasBarber = LogoNoahBarber;
export default LogoNoahBarber;
