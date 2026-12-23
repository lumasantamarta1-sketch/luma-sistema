import { cn } from "@/lib/utilidades";

type Props = { activa: boolean; onClick: () => void; children: React.ReactNode; etiqueta?: string; deshabilitada?: boolean; className?: string };

// Botón grande para elegir una respuesta entre pocas
export function Opcion({ activa, onClick, children, etiqueta, deshabilitada, className }: Props) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa} aria-label={etiqueta} disabled={deshabilitada}
            className={cn("inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 px-3 py-1.5 text-center font-bold leading-tight transition-colors disabled:opacity-40",
                          activa ? "border-morado bg-morado text-white" : "border-borde bg-white text-morado hover:border-morado", className)}>
      {children}
    </button>
  );
}

// Pastilla para elegir una o varias entre muchas (camisetas, colores)
export function Pastilla({ activa, onClick, children, etiqueta, deshabilitada, className }: Props) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa} aria-label={etiqueta} disabled={deshabilitada}
            className={cn("inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 px-4 font-semibold transition-colors disabled:opacity-40",
                          activa ? "border-morado bg-morado text-white" : "border-borde bg-white text-tinta hover:border-morado", className)}>
      {children}
    </button>
  );
}
