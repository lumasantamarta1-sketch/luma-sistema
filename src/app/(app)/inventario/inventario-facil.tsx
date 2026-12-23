"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Ellipsis, Minus, Plus, Search } from "lucide-react";
import { cambiarNombre, cambiarPrecio, corregirCantidad, quitarCamiseta, type Respuesta } from "./acciones";
import { agruparCamisetas, sinTildes, type GrupoCamiseta, type ItemCuadricula } from "@/lib/cuadricula";
import { cn, pesos } from "@/lib/utilidades";
import { claseCasilla, FilaTallas } from "@/components/app/cuadricula";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { CampoPesos } from "@/components/ui/campo-pesos";
import { Opcion, Pastilla } from "@/components/ui/eleccion";
import { Hoja } from "@/components/ui/hoja";

export type TallaInventario = ItemCuadricula & {
  paraEstampar: boolean; precio: number | null; hay: Record<string, number>; separadas: Record<string, number>;
};
type Permisos = { corrige: boolean; precio: boolean; nombre: boolean; compra: boolean; movimientos: boolean };
type Props = {
  camisetas: TallaInventario[]; vacias: { id: string; nombre: string }[]; puntos: { id: string; nombre: string }[]; pocas: number; permisos: Permisos;
};

const campo = "min-h-12 w-full rounded-xl border border-borde bg-white px-3 text-lg outline-none focus:border-morado";
const camisetasTexto = (n: number) => `${n.toLocaleString("es-CO")} ${n === 1 ? "camiseta" : "camisetas"}`;

function textoPrecio(tallas: TallaInventario[]) {
  const precios = [...new Set(tallas.map((t) => t.precio).filter((p) => p !== null))].sort((a, b) => a - b);
  if (!precios.length) return "Sin precio";
  return precios.length === 1 ? pesos(precios[0]) : `${pesos(precios[0])} a ${pesos(precios[precios.length - 1])}`;
}

export function InventarioFacil({ camisetas, vacias, puntos, pocas, permisos }: Props) {
  const [punto, setPunto] = useState(puntos[0]?.id ?? "");
  const [busqueda, setBusqueda] = useState("");
  const [acabandose, setAcabandose] = useState(false);
  const [tallaId, setTallaId] = useState<string | null>(null);
  const [grupoId, setGrupoId] = useState<string | null>(null);
  const [listo, setListo] = useState("");

  const hayDe = (t: TallaInventario) => t.hay[punto] ?? 0;
  const enPunto = (id: string) => camisetas.reduce((s, t) => s + (t.hay[id] ?? 0), 0);
  const total = enPunto(punto);
  const escasas = camisetas.filter((t) => !t.paraEstampar && hayDe(t) <= pocas);
  const palabras = sinTildes(busqueda).split(/\s+/).filter(Boolean);
  const grupos = useMemo(() => agruparCamisetas(camisetas), [camisetas]);
  const visibles = agruparCamisetas(camisetas.filter((t) => {
    if (acabandose && (t.paraEstampar || (t.hay[punto] ?? 0) > pocas)) return false;
    const texto = sinTildes([t.producto, t.diseno, t.tipo, t.color, t.talla].filter(Boolean).join(" "));
    return palabras.every((p) => texto.includes(p));
  }));
  const talla = camisetas.find((t) => t.id === tallaId) ?? null;
  const grupo = grupos.find((g) => g.id === grupoId) ?? null;

  function cerrar(mensaje = "") {
    setTallaId(null); setGrupoId(null); setListo(mensaje);
  }

  if (!puntos.length) return <Aviso tipo="info">No tienes un punto asignado. El administrador lo asigna en Usuarios.</Aviso>;
  if (!camisetas.length && !vacias.length) {
    return (
      <div className="rounded-2xl border border-dashed border-borde bg-white p-8 text-center">
        <p className="font-titulo text-xl font-semibold text-morado">Todavía no hay camisetas</p>
        <p className="mt-1 text-suave">{permisos.compra ? "Anota lo que compraste o lo que ya tienes, y aparece aquí." : "Cuando el administrador registre una compra, aparecen aquí."}</p>
        {permisos.compra && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link href="/compras/nueva" className="inline-flex min-h-12 items-center rounded-xl bg-morado px-5 font-semibold text-white">Anotar una compra</Link>
            <Link href="/compras/nueva?tenia=1" className="inline-flex min-h-12 items-center rounded-xl border border-borde px-5 font-semibold text-morado">Agregar las que ya tengo</Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {puntos.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Punto">
          {puntos.map((p) => <Pastilla key={p.id} activa={p.id === punto} onClick={() => setPunto(p.id)} className="shrink-0 whitespace-nowrap">{p.nombre} · {enPunto(p.id)}</Pastilla>)}
        </div>
      )}
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
        <p className="cifra flex-1 text-lg">Tienes <b className="text-morado">{camisetasTexto(total)}</b>.</p>
        {escasas.length > 0 && (
          <Pastilla activa={acabandose} onClick={() => setAcabandose((x) => !x)}>Se están acabando · {escasas.length}</Pastilla>
        )}
      </div>
      {camisetas.length > 24 && (
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-suave" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar: nombre, color o talla" aria-label="Buscar camiseta"
                 className={cn(campo, "pl-10")} />
        </label>
      )}
      <div aria-live="polite">{listo && <Aviso tipo="exito">{listo}</Aviso>}</div>
      {permisos.corrige && !acabandose && camisetas.length > 0 && <p className="-mt-2 text-sm text-suave">¿Una cantidad no es la real? Toca la talla y corrígela.</p>}

      {visibles.map((g) => {
        const suyas = g.filas.flatMap((f) => f.tallas);
        const paraEstampar = suyas.every((t) => t.paraEstampar);
        return (
          <section key={g.id} aria-label={g.nombre} className="rounded-2xl border border-borde bg-white px-4 pb-1 pt-4 sm:px-5">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <h2 className="font-titulo text-xl font-semibold leading-tight text-morado">{g.nombre}</h2>
                <p className="cifra text-suave">{paraEstampar ? "Para estampar" : textoPrecio(suyas)} · {camisetasTexto(suyas.reduce((s, t) => s + hayDe(t), 0))}</p>
              </div>
              {(permisos.precio || permisos.nombre) && (
                <button type="button" onClick={() => { setListo(""); setGrupoId(g.id); }} aria-label={`Cambiar precio o nombre de ${g.nombre}`}
                        className="-mr-2 flex size-11 items-center justify-center rounded-xl text-morado hover:bg-morado-50">
                  <Ellipsis className="size-6" aria-hidden />
                </button>
              )}
            </div>
            <div className="divide-y divide-borde">
              {g.filas.map((f) => (
                <FilaTallas key={f.clave} color={f.color} hex={f.hex} extra={f.extra}
                            derecha={<span className="cifra text-sm text-suave">{f.tallas.reduce((s, t) => s + hayDe(t), 0)}</span>}>
                  {f.tallas.map((t) => {
                    const n = hayDe(t);
                    const separadas = t.separadas[punto] ?? 0;
                    const contenido = (
                      <>
                        <span className="text-sm font-semibold leading-none">{t.talla ?? "Única"}</span>
                        <span className="cifra font-titulo text-2xl font-semibold leading-tight">{n.toLocaleString("es-CO")}</span>
                        {separadas > 0 && <span className="text-[11px] leading-none">{separadas} por entregar</span>}
                      </>
                    );
                    const clase = claseCasilla(n === 0 ? "cero" : n <= pocas && !t.paraEstampar ? "pocas" : "normal");
                    return permisos.corrige
                      ? <button key={t.id} type="button" onClick={() => { setListo(""); setTallaId(t.id); }} className={cn(clase, "hover:border-morado")}
                                aria-label={`${g.nombre}, ${f.color || "sin color"}, talla ${t.talla ?? "única"}: hay ${n}. Corregir`}>{contenido}</button>
                      : <div key={t.id} className={clase}>{contenido}</div>;
                  })}
                </FilaTallas>
              ))}
            </div>
          </section>
        );
      })}
      {!visibles.length && camisetas.length > 0 && <p className="py-6 text-center text-suave">{busqueda ? `No hay camisetas con «${busqueda}».` : "Ninguna se está acabando."}</p>}

      {!acabandose && !busqueda && vacias.map((v) => (
        <section key={v.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-borde bg-white p-4">
          <div className="min-w-0 flex-1">
            <h2 className="font-titulo text-lg font-semibold text-morado">{v.nombre}</h2>
            <p className="text-sm text-suave">Todavía no tiene tallas ni cantidades.</p>
          </div>
          {permisos.compra && <Link href={`/compras/nueva?camiseta=${v.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-borde px-4 font-semibold text-morado hover:bg-morado-50">Agregar cantidades</Link>}
          {permisos.nombre && <Quitar id={v.id} nombre={v.nombre} quedan={0} alTerminar={cerrar} />}
        </section>
      ))}

      {talla && <HojaTalla key={talla.id} talla={talla} hay={hayDe(talla)} separadas={talla.separadas[punto] ?? 0} punto={punto} permisos={permisos} alCerrar={cerrar} />}
      {grupo && <HojaCamiseta key={grupo.id} grupo={grupo} permisos={permisos} alCerrar={cerrar} />}
    </div>
  );
}

function usePeticion(alTerminar: (mensaje: string) => void) {
  const [error, setError] = useState("");
  const [enviando, iniciar] = useTransition();
  function pedir(accion: () => Promise<Respuesta>) {
    setError("");
    iniciar(async () => {
      try {
        const r = await accion();
        if (r.error) setError(r.error); else alTerminar(r.listo ?? "Listo.");
      } catch { setError("No hubo conexión. Revisa el internet e inténtalo de nuevo."); }
    });
  }
  return { error, enviando, pedir };
}

// Corregir cuántas hay de una talla
function HojaTalla({ talla, hay, separadas, punto, permisos, alCerrar }: {
  talla: TallaInventario; hay: number; separadas: number; punto: string; permisos: Permisos; alCerrar: (mensaje?: string) => void;
}) {
  const [texto, setTexto] = useState(String(hay));
  const [motivo, setMotivo] = useState<"" | "anotacion" | "perdida">("");
  const { error, enviando, pedir } = usePeticion(alCerrar);
  const nuevo = texto === "" ? null : Number(texto);
  const faltan = nuevo === null ? 0 : hay - nuevo;
  const puede = nuevo !== null && nuevo !== hay && (faltan <= 0 || motivo !== "");
  const mover = (n: number) => setTexto(String(Math.max(0, (nuevo ?? 0) + n)));
  return (
    <Hoja titulo={[talla.color, talla.talla ? `talla ${talla.talla}` : null].filter(Boolean).join(", ") || talla.producto} detalle={talla.producto} alCerrar={() => alCerrar()}>
      <form onSubmit={(e) => { e.preventDefault(); if (puede) pedir(() => corregirCantidad({ variante_id: talla.id, bodega_id: punto, hay: nuevo, habia: hay, motivo: faltan > 0 ? motivo : "anotacion" })); }}
            className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <p className="font-semibold">¿Cuántas hay de verdad?</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => mover(-1)} aria-label="Una menos" className="flex size-14 items-center justify-center rounded-2xl border-2 border-borde text-morado hover:border-morado"><Minus className="size-6" aria-hidden /></button>
            <input value={texto} onChange={(e) => setTexto(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 6))} inputMode="numeric" autoComplete="off" aria-label="Cuántas hay"
                   onFocus={(e) => e.target.select()} className="cifra h-14 min-w-0 flex-1 rounded-2xl border-2 border-borde text-center font-titulo text-3xl font-semibold outline-none focus:border-morado" />
            <button type="button" onClick={() => mover(1)} aria-label="Una más" className="flex size-14 items-center justify-center rounded-2xl border-2 border-borde text-morado hover:border-morado"><Plus className="size-6" aria-hidden /></button>
          </div>
          <p className="text-sm text-suave">El sistema dice {hay}.{separadas > 0 ? ` De esas, ${separadas} ya están separadas para entregar.` : ""}</p>
        </div>
        {faltan > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-semibold">¿Qué pasó con {faltan === 1 ? "la que falta" : `las ${faltan} que faltan`}?</p>
            <div className="grid gap-2">
              <Opcion activa={motivo === "anotacion"} onClick={() => setMotivo("anotacion")}>Nunca estuvieron: se anotó mal</Opcion>
              <Opcion activa={motivo === "perdida"} onClick={() => setMotivo("perdida")}>Se dañaron o se perdieron</Opcion>
            </div>
          </div>
        )}
        {error && <Aviso>{error}</Aviso>}
        <Boton type="submit" cargando={enviando} disabled={!puede} className="min-h-14 text-lg">Guardar</Boton>
      </form>
      <div className="flex flex-wrap justify-center gap-x-5 gap-y-1">
        {permisos.compra && <Link href={`/compras/nueva?camiseta=${talla.productoId}`} className="inline-flex min-h-11 items-center font-semibold text-morado underline">Compré más</Link>}
        {permisos.movimientos && <Link href={`/inventario/kardex?variante=${talla.id}`} className="inline-flex min-h-11 items-center font-semibold text-morado underline">Ver entradas y salidas</Link>}
      </div>
    </Hoja>
  );
}

// Precio, nombre y quitar de la lista
function HojaCamiseta({ grupo, permisos, alCerrar }: { grupo: GrupoCamiseta<TallaInventario>; permisos: Permisos; alCerrar: (mensaje?: string) => void }) {
  const tallas = grupo.filas.flatMap((f) => f.tallas);
  const precios = [...new Set(tallas.map((t) => t.precio))];
  const deAntes = precios.length === 1 && precios[0] !== null ? String(Math.round(precios[0])) : "";
  const quedan = tallas.reduce((s, t) => s + Object.values(t.hay).reduce((x, n) => x + n, 0), 0);
  const [precio, setPrecio] = useState(deAntes);
  const [nombre, setNombre] = useState(grupo.nombre);
  const p = usePeticion(alCerrar);
  const n = usePeticion(alCerrar);
  return (
    <Hoja titulo={grupo.nombre} detalle={textoPrecio(tallas)} alCerrar={() => alCerrar()}>
      {permisos.precio && !tallas.every((t) => t.paraEstampar) && (
        <form onSubmit={(e) => { e.preventDefault(); if (precio !== "" && precio !== deAntes) p.pedir(() => cambiarPrecio({ producto_id: grupo.id, precio: Number(precio) })); }} className="flex flex-col gap-2">
          <p className="font-semibold">¿En cuánto la vendes?</p>
          <div className="flex gap-2">
            <CampoPesos valor={precio} alCambiar={setPrecio} etiqueta="Precio de venta" placeholder="Precio" className="flex-1" />
            <Boton type="submit" cargando={p.enviando} disabled={precio === "" || precio === deAntes}>Guardar</Boton>
          </div>
          {precios.length > 1 && <p className="text-sm text-suave">Hoy tiene precios distintos según la talla: quedará el mismo en todas.</p>}
          {p.error && <Aviso>{p.error}</Aviso>}
        </form>
      )}
      {permisos.nombre && (
        <form onSubmit={(e) => { e.preventDefault(); if (nombre.trim() && nombre.trim() !== grupo.nombre) n.pedir(() => cambiarNombre({ producto_id: grupo.id, nombre: nombre.trim() })); }} className="flex flex-col gap-2">
          <p className="font-semibold">Nombre</p>
          <div className="flex gap-2">
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} aria-label="Nombre de la camiseta" className={cn(campo, "min-w-0 flex-1")} />
            <Boton type="submit" cargando={n.enviando} disabled={nombre.trim().length < 2 || nombre.trim() === grupo.nombre}>Guardar</Boton>
          </div>
          {n.error && <Aviso>{n.error}</Aviso>}
        </form>
      )}
      <div className="flex flex-col items-center gap-1 border-t border-borde pt-3">
        {permisos.compra && <Link href={`/compras/nueva?camiseta=${grupo.id}`} className="inline-flex min-h-11 items-center font-semibold text-morado underline">Compré más de esta</Link>}
        {permisos.nombre && <Quitar id={grupo.id} nombre={grupo.nombre} quedan={quedan} alTerminar={alCerrar} />}
      </div>
    </Hoja>
  );
}

function Quitar({ id, nombre, quedan, alTerminar }: { id: string; nombre: string; quedan: number; alTerminar: (mensaje: string) => void }) {
  const [preguntando, setPreguntando] = useState(false);
  const { error, enviando, pedir } = usePeticion(alTerminar);
  if (quedan > 0) return <p className="text-center text-sm text-suave">Para quitarla de la lista, primero deja en 0 todas sus tallas.</p>;
  if (!preguntando) {
    return <button type="button" onClick={() => setPreguntando(true)} className="min-h-11 rounded-xl px-3 font-semibold text-suave underline hover:text-error">Quitar de la lista</button>;
  }
  return (
    <div className="flex w-full flex-col gap-2 rounded-xl border border-error/30 bg-error/5 p-3">
      <p className="text-sm">¿Quitar «{nombre}»? Sus ventas anteriores se conservan.</p>
      {error && <Aviso>{error}</Aviso>}
      <div className="flex gap-2">
        <Boton type="button" variante="peligro" cargando={enviando} onClick={() => pedir(() => quitarCamiseta(id))}>Sí, quitar</Boton>
        <Boton type="button" variante="secundario" onClick={() => setPreguntando(false)}>No</Boton>
      </div>
    </div>
  );
}
