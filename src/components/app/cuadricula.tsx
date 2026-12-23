import { cn } from "@/lib/utilidades";

export function MuestraColor({ hex, className }: { hex: string | null; className?: string }) {
  return (
    <span aria-hidden className={cn("inline-block size-5 shrink-0 rounded-full border border-tinta/20", className)}
          style={{ background: hex ?? "repeating-linear-gradient(45deg,#e4def0,#e4def0 3px,#fff 3px,#fff 6px)" }} />
  );
}

// Un color de la camiseta con sus tallas al lado (debajo, en el celular)
export function FilaTallas({ color, hex, extra, derecha, holgada, children }: {
  color: string; hex: string | null; extra?: string; derecha?: React.ReactNode; holgada?: boolean; children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 py-3 md:flex-row md:items-center md:gap-4">
      <div className="flex items-center gap-2 md:w-48 md:shrink-0">
        {color ? <MuestraColor hex={hex} /> : null}
        <p className="min-w-0 flex-1 font-bold leading-tight">
          {color || "Sin color"}{extra ? <span className="block text-sm font-normal text-suave">{extra}</span> : null}
        </p>
        {derecha}
      </div>
      <div className={cn("flex flex-wrap", holgada ? "gap-x-3 gap-y-4 pt-1.5 md:pt-0" : "gap-2")}>{children}</div>
    </div>
  );
}

export type TonoCasilla = "normal" | "pocas" | "cero" | "elegida";

export const claseCasilla = (tono: TonoCasilla) => cn(
  "relative flex min-h-16 min-w-[4.25rem] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1 text-center transition-colors",
  tono === "normal" && "border-borde bg-white text-tinta",
  tono === "pocas" && "border-naranja/50 bg-naranja/10 text-tinta",
  tono === "cero" && "border-dashed border-borde bg-fondo text-suave",
  tono === "elegida" && "border-morado bg-morado text-white",
);
