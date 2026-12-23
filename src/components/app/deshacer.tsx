"use client";

import { useState, useTransition } from "react";
import { Undo2 } from "lucide-react";
import { deshacer } from "@/app/acciones-deshacer";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";

// «Me equivoqué»: pide confirmar y deshace. «queda» explica qué va a pasar, en una frase.
export function Deshacer({ tipo, id, queda, alTerminar, texto = "Me equivoqué, deshacer" }: {
  tipo: "venta" | "compra" | "ingreso" | "gasto"; id: string; queda: string; alTerminar?: () => void; texto?: string;
}) {
  const [preguntando, setPreguntando] = useState(false);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState("");
  const [enviando, iniciar] = useTransition();

  if (listo) return <Aviso tipo="exito">Listo, quedó deshecho.</Aviso>;
  if (!preguntando) {
    return (
      <button type="button" onClick={() => setPreguntando(true)}
              className="inline-flex min-h-11 items-center gap-2 self-center rounded-xl px-3 font-semibold text-suave underline underline-offset-4 hover:text-error">
        <Undo2 className="size-4" aria-hidden /> {texto}
      </button>
    );
  }
  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border border-error/30 bg-error/5 p-4 text-left">
      <p className="font-semibold">¿Lo deshago? <span className="font-normal">{queda}</span></p>
      {error && <Aviso>{error}</Aviso>}
      <div className="flex flex-wrap gap-2">
        <Boton type="button" variante="peligro" cargando={enviando} onClick={() => {
          setError("");
          iniciar(async () => {
            try {
              const r = await deshacer({ tipo, id });
              if (r.error) setError(r.error);
              else if (alTerminar) alTerminar();
              else setListo(true);
            } catch {
              setError("No hubo conexión. Revisa el internet e inténtalo de nuevo.");
            }
          });
        }}>Sí, deshacer</Boton>
        <Boton type="button" variante="secundario" disabled={enviando} onClick={() => { setPreguntando(false); setError(""); }}>No, dejarlo así</Boton>
      </div>
    </div>
  );
}
