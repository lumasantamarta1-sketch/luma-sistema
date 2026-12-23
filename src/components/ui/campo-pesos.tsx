"use client";

import { cn } from "@/lib/utilidades";

const miles = (digitos: string) => digitos.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// Dinero en pesos. Acepta «15200» o «15.200» y lo muestra siempre como 15.200: en un campo numérico
// común, 15.200 se leería como quince pesos.
export function CampoPesos({ valor, alCambiar, etiqueta, placeholder, className, autoFocus }: {
  valor: string; alCambiar: (digitos: string) => void; etiqueta: string; placeholder?: string; className?: string; autoFocus?: boolean;
}) {
  return (
    <span className={cn("relative block", className)}>
      <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-suave">$</span>
      <input type="text" inputMode="numeric" autoComplete="off" aria-label={etiqueta} placeholder={placeholder} autoFocus={autoFocus}
             value={miles(valor)} onChange={(e) => alCambiar(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 9))}
             className="cifra min-h-12 w-full rounded-xl border border-borde bg-white pl-8 pr-3 text-lg outline-none focus:border-morado" />
    </span>
  );
}
