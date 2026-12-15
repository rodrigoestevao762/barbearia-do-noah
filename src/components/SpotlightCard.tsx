"use client";

import type React from "react";

/**
 * Atualiza as variáveis CSS `--mouse-x` e `--mouse-y` diretamente no elemento
 * para movimentar o holofote dourado em 60/120fps sem re-renderizações do React.
 */
export function handleSpotlightMove(e: React.PointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
  el.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
}

/**
 * Camada visual passiva (`pointer-events-none`) que acompanha o ponteiro
 * dentro de qualquer container com classe `group` e `onPointerMove={handleSpotlightMove}`.
 */
export function SpotlightOverlay({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`spotlight-overlay pointer-events-none absolute inset-0 rounded-[inherit] z-10 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-300 ${className}`}
    />
  );
}
