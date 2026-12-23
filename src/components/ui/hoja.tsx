"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

// Hoja que sube desde abajo en el celular y se centra en el computador
export function Hoja({ titulo, detalle, alCerrar, children }: {
  titulo: React.ReactNode; detalle?: React.ReactNode; alCerrar: () => void; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d || d.open) return;
    d.showModal();
    d.focus(); // que no abra señalando el botón de cerrar ni levante el teclado
  }, []);
  return (
    <dialog ref={ref} tabIndex={-1} onClose={alCerrar} aria-labelledby="titulo-hoja"
            onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
            className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 text-tinta shadow-2xl outline-none backdrop:bg-tinta/45 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-3xl">
      <div className="flex flex-col gap-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id="titulo-hoja" className="font-titulo text-xl font-semibold text-morado">{titulo}</h2>
            {detalle && <p className="text-suave">{detalle}</p>}
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Cerrar"
                  className="-mr-2 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-xl text-suave hover:bg-morado-50">
            <X className="size-6" aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
