"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Boxes, Check, Plus, Printer, Shirt, ShoppingBag } from "lucide-react";
import { comprarCamisetas, comprarOtraCosa, crearOpcion, type CompraHecha, type OpcionNueva, type ResultadoCompra } from "./comprar-acciones";
import type { CamisetaCompra, DatosComprar } from "@/lib/comprar-datos";
import { esTallaNino, sinTildes } from "@/lib/cuadricula";
import { nuevaClave } from "@/lib/ventas";
import { cn, pesos } from "@/lib/utilidades";
import { claseCasilla, MuestraColor } from "@/components/app/cuadricula";
import { Deshacer } from "@/components/app/deshacer";
import { SubirAdjunto } from "@/components/app/adjuntos";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { CampoPesos } from "@/components/ui/campo-pesos";
import { Opcion, Pastilla } from "@/components/ui/eleccion";

// Comprar: una pregunta a la vez. Cada respuesta abre la siguiente.

const campo = "min-h-12 w-full rounded-xl border border-borde bg-white px-3 text-lg outline-none focus:border-morado";
const COLORES_A_LA_VISTA = 8;
const ORDEN_COLORES = ["Negro", "Blanco", "Gris", "Azul oscuro", "Rojo", "Azul claro", "Verde", "Rosado", "Amarillo", "Beige", "Morado", "Naranja", "Vinotinto", "Café"];
const SIN_RED = "No hubo conexión. Revisa el internet y vuelve a tocar «Guardar»: no se guardará dos veces.";

export type InicioComprar = { productoId: string | null; tenia: boolean; otra: boolean };

export function Comprar({ datos, inicio }: { datos: DatosComprar; inicio: InicioComprar }) {
  const [que, setQue] = useState<"camisetas" | "otra">(inicio.otra && datos.permisos.gastos ? "otra" : "camisetas");
  const [hecho, setHecho] = useState<CompraHecha | null>(null);
  const [empezar, setEmpezar] = useState<InicioComprar & { vuelta: number }>({ ...inicio, vuelta: 0 });

  function terminar(h: CompraHecha) {
    setHecho(h);
    window.scrollTo({ top: 0 });
  }
  function otraVez() {
    setHecho(null);
    setEmpezar((e) => ({ productoId: null, tenia: false, otra: false, vuelta: e.vuelta + 1 }));
    window.scrollTo({ top: 0 });
  }

  if (hecho) return <Listo hecho={hecho} deshace={datos.permisos.deshacer} otraVez={otraVez} />;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      {datos.permisos.gastos && (
        <div role="group" aria-label="¿Qué compraste?" className="grid grid-cols-2 gap-2">
          <Opcion activa={que === "camisetas"} onClick={() => setQue("camisetas")} className="min-h-14"><Shirt className="size-5 shrink-0" aria-hidden /> Camisetas</Opcion>
          <Opcion activa={que === "otra"} onClick={() => setQue("otra")} className="min-h-14"><Printer className="size-5 shrink-0" aria-hidden /> DTF y otras cosas</Opcion>
        </div>
      )}
      {que === "camisetas"
        ? <CompraCamisetas key={`c${empezar.vuelta}`} datos={datos} inicio={empezar} alTerminar={terminar} />
        : <CompraOtra key={`o${empezar.vuelta}`} datos={datos} alTerminar={terminar} />}
    </div>
  );
}

// ---------------------------------------------------------------------
// Camisetas
// ---------------------------------------------------------------------
const enTexto = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(Math.round(n)));

// Con qué tallas se abre: las de niño si la camiseta solo tiene de esas (o si su nombre lo dice)
const suenaANino = (nombre: string) => /\b(nin[oa]s?|kids?|bebes?|infantil)\b/.test(sinTildes(nombre));
function grupoDe(datos: DatosComprar, c?: CamisetaCompra): "adulto" | "nino" {
  if (!c) return "adulto";
  const suyas = datos.tallas.filter((t) => c.variantes.some((v) => v.tallaId === t.id));
  return (suyas.length ? suyas.every((t) => esTallaNino(t.nombre)) : suenaANino(c.nombre)) ? "nino" : "adulto";
}

function CompraCamisetas({ datos, inicio, alTerminar }: { datos: DatosComprar; inicio: InicioComprar; alTerminar: (h: CompraHecha) => void }) {
  const { permisos } = datos;
  const hayCamisetas = datos.camisetas.length > 0;
  // Se puede llegar desde el inventario con la camiseta ya elegida
  const deEntrada = datos.camisetas.find((c) => c.id === inicio.productoId);
  const [tallasNuevas, setTallasNuevas] = useState<OpcionNueva[]>([]);
  const [coloresNuevos, setColoresNuevos] = useState<OpcionNueva[]>([]);
  const [camisetaId, setCamisetaId] = useState(deEntrada?.id ?? "");
  const [nueva, setNueva] = useState(!hayCamisetas && permisos.crear);
  const [nombre, setNombre] = useState("");
  const [version, setVersion] = useState(0);
  const [elegidos, setElegidos] = useState<string[]>([]);
  const [masColores, setMasColores] = useState(false);
  const [grupo, setGrupo] = useState<"adulto" | "nino">(grupoDe(datos, deEntrada));
  const [cantidades, setCantidades] = useState<Record<string, string>>({});
  const [costoTotal, setCostoTotal] = useState(false);
  const [costo, setCosto] = useState("");
  const [precio, setPrecio] = useState(enTexto(deEntrada?.precio));
  const [bodegaId, setBodegaId] = useState(datos.puntos[0]?.id ?? "");
  const [forma, setForma] = useState(inicio.tenia && permisos.tenia ? "tenia" : "");
  const [proveedor, setProveedor] = useState("");
  const [fecha, setFecha] = useState(datos.hoy);
  const [nota, setNota] = useState("");
  const { error, setError, enviando, enviar } = useEnvio(alTerminar);

  const camiseta = nueva ? null : datos.camisetas.find((c) => c.id === camisetaId) ?? null;
  const laVersion = camiseta?.versiones[version] ?? null;
  const seVende = camiseta ? camiseta.seVende : true;
  const precioDeAntes = enTexto(camiseta?.precio);
  const lista = Boolean(camiseta) || (nueva && nombre.trim().length >= 2);
  const parecida = nueva && nombre.trim().length >= 2 ? datos.camisetas.find((c) => sinTildes(c.nombre.trim()) === sinTildes(nombre.trim())) : undefined;

  const colores = useMemo(() => {
    const lugar = (n: string) => { const i = ORDEN_COLORES.indexOf(n); return i < 0 ? 99 : i; };
    return [...datos.colores, ...coloresNuevos.filter((n) => !datos.colores.some((c) => c.id === n.id)).map((c) => ({ ...c, usos: 1 }))]
      .sort((a, b) => Number(b.usos > 0) - Number(a.usos > 0) || lugar(a.nombre) - lugar(b.nombre) || a.nombre.localeCompare(b.nombre, "es"));
  }, [datos.colores, coloresNuevos]);
  const coloresVisibles = masColores ? colores : colores.filter((c, i) => i < COLORES_A_LA_VISTA || elegidos.includes(c.id));

  const tallas = useMemo(() => [...datos.tallas, ...tallasNuevas.filter((n) => !datos.tallas.some((t) => t.id === n.id))]
    .sort((a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre, "es", { numeric: true })), [datos.tallas, tallasNuevas]);
  const conGrupos = tallas.some((t) => esTallaNino(t.nombre)) && tallas.some((t) => !esTallaNino(t.nombre));
  const tallasVisibles = conGrupos ? tallas.filter((t) => esTallaNino(t.nombre) === (grupo === "nino")) : tallas;
  const variante = (tallaId: string, colorId: string) => camiseta?.variantes.find((v) =>
    v.tallaId === tallaId && v.colorId === colorId && v.tipoId === (laVersion?.tipoId ?? null) && v.disenoId === (laVersion?.disenoId ?? null));

  const celdas = elegidos.flatMap((color_id) => tallas.map((t) => ({ talla_id: t.id, color_id, cantidad: Number(cantidades[`${t.id}|${color_id}`] || 0) })))
    .filter((c) => c.cantidad > 0);
  const unidades = celdas.reduce((s, c) => s + c.cantidad, 0);
  const faltaCrear = celdas.some((c) => !variante(c.talla_id, c.color_id));
  const escrito = Number(costo || 0);
  const total = costoTotal ? escrito : escrito * unidades;
  const cadaUna = unidades ? total / unidades : 0;
  const ganancia = Number(precio || 0) - cadaUna;
  const metodo = datos.metodos.find((m) => m.id === forma);

  const problemas: string[] = [];
  if (!lista) problemas.push(nueva ? "Escribe el nombre de la camiseta." : "Elige la camiseta.");
  else if (!elegidos.length) problemas.push("Elige el color.");
  else if (!unidades) problemas.push("Escribe cuántas compraste de cada talla.");
  else if (costo === "") problemas.push(costoTotal ? "Escribe cuánto costaron todas." : "Escribe cuánto te costó cada una.");
  else if (seVende && precio === "" && faltaCrear) problemas.push("Escribe en cuánto la vendes.");
  else if (!forma) problemas.push("Elige cómo pagaste.");
  else if (forma === "debo" && !proveedor.trim()) problemas.push("Escribe a quién le quedaste debiendo.");

  function elegirCamiseta(id: string) {
    const c = datos.camisetas.find((x) => x.id === id);
    setNueva(false); setCamisetaId(id); setVersion(0); setCantidades({}); setElegidos([]); setError("");
    setPrecio(enTexto(c?.precio));
    setGrupo(grupoDe(datos, c));
  }
  function escribirNombre(t: string) {
    setNombre(t);
    if (!unidades) setGrupo(suenaANino(t) ? "nino" : "adulto");
  }

  function guardar() {
    if (problemas.length) return;
    enviar((clave) => comprarCamisetas({
      producto_id: camiseta?.id ?? null, nombre: nueva ? nombre.trim() : "",
      tipo_id: laVersion?.tipoId ?? null, diseno_id: laVersion?.disenoId ?? null, bodega_id: bodegaId, celdas,
      costo: escrito, costo_total: costoTotal, precio: seVende && precio !== "" ? Number(precio) : null,
      cambiar_precio: Boolean(camiseta) && precio !== "" && precio !== precioDeAntes,
      forma: metodo ? "pague" : forma, metodo_pago_id: metodo?.id ?? null, proveedor: proveedor.trim(), fecha, nota: nota.trim(), clave,
    }));
  }

  return (
    <>
      <Pregunta titulo="¿Cuál camiseta?">
        {hayCamisetas && (
          <div className="flex flex-wrap gap-2">
            {datos.camisetas.map((c) => <Pastilla key={c.id} activa={!nueva && c.id === camisetaId} onClick={() => elegirCamiseta(c.id)}>{c.nombre}</Pastilla>)}
            {permisos.crear && (
              <Pastilla activa={nueva} onClick={() => { setNueva(true); setCamisetaId(""); setCantidades({}); setElegidos([]); setPrecio(""); setGrupo("adulto"); }}
                        className={nueva ? undefined : "border-dashed text-morado"}>
                <Plus className="size-4" aria-hidden /> Nueva
              </Pastilla>
            )}
          </div>
        )}
        {nueva && (
          <label className="flex flex-col gap-1.5 font-semibold">
            <span>¿Cómo se llama? <span className="font-normal text-suave">Así la vas a ver al vender.</span></span>
            <input value={nombre} onChange={(e) => escribirNombre(e.target.value)} maxLength={80} aria-label="Nombre de la camiseta"
                   placeholder="Por ejemplo: Camiseta niño" autoComplete="off" className={cn(campo, "font-normal")} />
          </label>
        )}
        {parecida && (
          <Aviso tipo="info">Ya tienes «{parecida.nombre}».{" "}
            <button type="button" onClick={() => elegirCamiseta(parecida.id)} className="font-bold underline">Usar esa</button>
          </Aviso>
        )}
        {camiseta && camiseta.versiones.length > 1 && (
          <div className="flex flex-col gap-2">
            <p className="font-semibold">¿Cuál de estas?</p>
            <div className="flex flex-wrap gap-2">
              {camiseta.versiones.map((x, i) => <Pastilla key={x.nombre + i} activa={version === i} onClick={() => { setVersion(i); setCantidades({}); }}>{x.nombre}</Pastilla>)}
            </div>
          </div>
        )}
      </Pregunta>

      {lista && (
        <Pregunta titulo="¿De qué color?" ayuda="Si compraste varios colores, tócalos todos.">
          <div className="flex flex-wrap gap-2">
            {coloresVisibles.map((c) => (
              <Pastilla key={c.id} activa={elegidos.includes(c.id)} etiqueta={`Color ${c.nombre}`}
                        onClick={() => setElegidos((l) => (l.includes(c.id) ? l.filter((x) => x !== c.id) : [...l, c.id]))}>
                <MuestraColor hex={c.hex} /> {c.nombre}
              </Pastilla>
            ))}
            {!masColores && colores.length > coloresVisibles.length && (
              <Pastilla activa={false} onClick={() => setMasColores(true)} className="border-dashed text-morado">Más colores</Pastilla>
            )}
            {(masColores || colores.length <= COLORES_A_LA_VISTA) && permisos.crear && (
              <NuevaOpcion tabla="colores" alCrear={(o) => { setColoresNuevos((l) => [...l, o]); setElegidos((l) => (l.includes(o.id) ? l : [...l, o.id])); }} />
            )}
          </div>
        </Pregunta>
      )}

      {lista && elegidos.length > 0 && (
        <Pregunta titulo="¿Cuántas de cada talla?" ayuda="Escribe el número debajo de la talla. Las que no compraste, déjalas vacías.">
          {conGrupos && (
            <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
              <Opcion activa={grupo === "adulto"} onClick={() => setGrupo("adulto")}>Adulto</Opcion>
              <Opcion activa={grupo === "nino"} onClick={() => setGrupo("nino")}>Niño</Opcion>
            </div>
          )}
          {elegidos.map((id) => {
            const c = colores.find((x) => x.id === id);
            if (!c) return null;
            const suma = celdas.filter((x) => x.color_id === id).reduce((s, x) => s + x.cantidad, 0);
            return (
              <div key={id} className="flex flex-col gap-2 rounded-2xl bg-fondo p-3">
                <p className="flex items-center gap-2 font-bold"><MuestraColor hex={c.hex} /> <span className="flex-1">{c.nombre}</span>
                  {suma > 0 && <span className="cifra text-morado">{suma}</span>}</p>
                <div className="grid grid-cols-4 gap-2 sm:flex sm:flex-wrap">
                  {tallasVisibles.map((t) => {
                    const k = `${t.id}|${id}`;
                    const v = variante(t.id, id);
                    const hay = v ? datos.hay[`${v.id}|${bodegaId}`] ?? 0 : 0;
                    return (
                      <label key={t.id} className={cn(claseCasilla(Number(cantidades[k] || 0) > 0 ? "elegida" : "normal"), "min-w-0 cursor-text gap-1 px-1.5 py-2 sm:w-20")}>
                        <span className="font-titulo text-lg font-semibold leading-none">{t.nombre}</span>
                        <input type="text" inputMode="numeric" autoComplete="off" value={cantidades[k] ?? ""} placeholder="0" aria-label={`${c.nombre}, talla ${t.nombre}`}
                               onChange={(e) => { const n = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 5); setCantidades((x) => ({ ...x, [k]: n })); }}
                               className="cifra h-11 w-full rounded-lg border border-borde bg-white text-center text-xl font-semibold text-tinta outline-none placeholder:font-normal placeholder:text-suave/50" />
                        {hay > 0 && <span className="text-xs leading-none">hay {hay}</span>}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
          {permisos.crear && <div className="flex"><NuevaOpcion tabla="tallas" alCrear={(o) => { setTallasNuevas((l) => [...l, o]); setGrupo(esTallaNino(o.nombre) ? "nino" : "adulto"); }} /></div>}
        </Pregunta>
      )}

      {unidades > 0 && (
        <Pregunta titulo={forma === "tenia" ? "¿Cuánto te habían costado?" : "¿Cuánto te costaron?"}
                  ayuda={forma === "tenia" ? "Si no te acuerdas, pon más o menos cuánto." : undefined}>
          <div className="grid grid-cols-2 gap-2 sm:max-w-sm">
            <Opcion activa={!costoTotal} onClick={() => setCostoTotal(false)}>Cada una</Opcion>
            <Opcion activa={costoTotal} onClick={() => setCostoTotal(true)}>Todas juntas</Opcion>
          </div>
          <CampoPesos valor={costo} alCambiar={setCosto} etiqueta={costoTotal ? "Costo de todas" : "Costo de cada una"}
                      placeholder={costoTotal ? "Lo que costaron todas" : "Lo que costó cada una"} className="sm:max-w-sm" />
          {costo !== "" && (
            <p className="cifra text-suave">
              {costoTotal ? <>Cada una sale a <b className="text-tinta">{pesos(cadaUna)}</b>.</>
                : <>{unidades} × {pesos(escrito)} = <b className="text-tinta">{pesos(total)}</b></>}
            </p>
          )}
          {seVende && costo !== "" && (
            <div className="flex flex-col gap-1.5 border-t border-borde pt-3">
              <p className="font-titulo text-lg font-semibold text-morado">¿En cuánto vendes cada una?</p>
              <CampoPesos valor={precio} alCambiar={setPrecio} etiqueta="Precio de venta" placeholder="Precio para el cliente" className="sm:max-w-sm" />
              {precio !== "" && (ganancia >= 0
                ? <p className="cifra text-suave">Te quedan <b className="text-tinta">{pesos(ganancia)}</b> por camiseta, sin contar el estampado.</p>
                : <p className="cifra font-semibold text-error">Ojo: la venderías {pesos(-ganancia)} por debajo de lo que te costó.</p>)}
              {camiseta && precioDeAntes !== "" && precio !== "" && precio !== precioDeAntes && (
                <p className="text-sm text-suave">Antes la vendías a {pesos(precioDeAntes)}. Cambia para todas las tallas de «{camiseta.nombre}».</p>
              )}
            </div>
          )}
        </Pregunta>
      )}

      {unidades > 0 && costo !== "" && (
        <Pago datos={datos} forma={forma} setForma={setForma} total={total} bodegaId={bodegaId} setBodegaId={setBodegaId} proveedor={proveedor} setProveedor={setProveedor}
              fecha={fecha} setFecha={setFecha} nota={nota} setNota={setNota} conTenia={permisos.tenia} puedePagar={permisos.pagar} />
      )}

      <BarraGuardar titulo={unidades ? `${unidades} ${unidades === 1 ? "camiseta" : "camisetas"}` : ""} valor={costo !== "" && unidades > 0 && forma !== "tenia" ? pesos(total) : ""}
                    problema={problemas[0]} error={error} enviando={enviando} alGuardar={guardar} />
    </>
  );
}

// ---------------------------------------------------------------------
// DTF, tintas, bolsas, transporte…
// ---------------------------------------------------------------------
const OTRAS = [
  { valor: "dtf", texto: "DTF" }, { valor: "insumos", texto: "Tinta e insumos" }, { valor: "empaques", texto: "Bolsas y empaques" },
  { valor: "transporte", texto: "Transporte o envío" }, { valor: "otra", texto: "Otra cosa" },
];

function CompraOtra({ datos, alTerminar }: { datos: DatosComprar; alTerminar: (h: CompraHecha) => void }) {
  const [que, setQue] = useState("");
  const [detalle, setDetalle] = useState("");
  const [valor, setValor] = useState("");
  const [bodegaId, setBodegaId] = useState(datos.puntos[0]?.id ?? "");
  const [forma, setForma] = useState("");
  const [proveedor, setProveedor] = useState("");
  const [fecha, setFecha] = useState(datos.hoy);
  const { error, enviando, enviar } = useEnvio(alTerminar);
  const metodo = datos.metodos.find((m) => m.id === forma);

  const problemas: string[] = [];
  if (!que) problemas.push("Elige qué compraste.");
  else if (que === "otra" && !detalle.trim()) problemas.push("Escribe qué compraste.");
  else if (!(Number(valor) > 0)) problemas.push("Escribe cuánto pagaste.");
  else if (!forma) problemas.push("Elige cómo pagaste.");
  else if (forma === "debo" && !proveedor.trim()) problemas.push("Escribe a quién le quedaste debiendo.");

  function guardar() {
    if (problemas.length) return;
    enviar((clave) => comprarOtraCosa({
      que, detalle: detalle.trim(), valor: Number(valor), bodega_id: bodegaId, forma: metodo ? "pague" : forma, metodo_pago_id: metodo?.id ?? null,
      proveedor: proveedor.trim(), fecha, clave,
    }));
  }

  return (
    <>
      <Pregunta titulo="¿Qué compraste?">
        <div className="flex flex-wrap gap-2">
          {OTRAS.map((o) => <Pastilla key={o.valor} activa={que === o.valor} onClick={() => setQue(o.valor)}>{o.texto}</Pastilla>)}
        </div>
        {que && (
          <input value={detalle} onChange={(e) => setDetalle(e.target.value)} maxLength={200} aria-label="Detalle"
                 placeholder={que === "otra" ? "¿Qué fue?" : que === "dtf" ? "Detalle, por ejemplo: 2 metros (opcional)" : "Detalle (opcional)"} className={campo} />
        )}
      </Pregunta>
      {que && (
        <Pregunta titulo="¿Cuánto pagaste?">
          <CampoPesos valor={valor} alCambiar={setValor} etiqueta="Cuánto pagaste" placeholder="Valor total" className="sm:max-w-sm" />
        </Pregunta>
      )}
      {que && Number(valor) > 0 && (
        <Pago datos={datos} forma={forma} setForma={setForma} total={Number(valor)} bodegaId={bodegaId} setBodegaId={setBodegaId} proveedor={proveedor}
              setProveedor={setProveedor} fecha={fecha} setFecha={setFecha} puedePagar />
      )}
      <BarraGuardar titulo={OTRAS.find((o) => o.valor === que)?.texto ?? ""} valor={Number(valor) > 0 ? pesos(Number(valor)) : ""}
                    problema={problemas[0]} error={error} enviando={enviando} alGuardar={guardar} />
    </>
  );
}

// ---------------------------------------------------------------------
// Piezas compartidas por los dos formularios
// ---------------------------------------------------------------------
function Pago({ datos, forma, setForma, total, bodegaId, setBodegaId, proveedor, setProveedor, fecha, setFecha, nota, setNota, conTenia, puedePagar }: {
  datos: DatosComprar; forma: string; setForma: (f: string) => void; total: number; bodegaId: string; setBodegaId: (b: string) => void;
  proveedor: string; setProveedor: (p: string) => void; fecha: string; setFecha: (f: string) => void; nota?: string; setNota?: (n: string) => void;
  conTenia?: boolean; puedePagar: boolean;
}) {
  const metodo = datos.metodos.find((m) => m.id === forma);
  const enCaja = datos.efectivo?.[bodegaId] ?? null;
  const falta = metodo?.tipo === "efectivo" && enCaja !== null ? total - Math.max(enCaja, 0) : 0;
  return (
    <Pregunta titulo="¿Cómo pagaste?">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {puedePagar && datos.metodos.map((m) => <Opcion key={m.id} activa={forma === m.id} onClick={() => setForma(m.id)}>{m.nombre}</Opcion>)}
        <Opcion activa={forma === "debo"} onClick={() => setForma("debo")}>Quedé debiendo</Opcion>
        {conTenia && <Opcion activa={forma === "tenia"} onClick={() => setForma("tenia")}>Ya las tenía</Opcion>}
      </div>
      {falta > 0 && (datos.permisos.aporte
        ? <p className="cifra text-sm text-suave">En la caja hay {pesos(Math.max(enCaja ?? 0, 0))}. Los {pesos(falta)} que faltan se anotan como plata que pusiste tú.</p>
        : <p className="cifra text-sm font-semibold text-error">En la caja solo hay {pesos(Math.max(enCaja ?? 0, 0))}: no alcanza.</p>)}
      {forma === "tenia" && <p className="text-sm text-suave">Solo entran al inventario: no sale plata de ninguna cuenta.</p>}
      {forma === "debo" && (
        <label className="flex flex-col gap-1.5 font-semibold">¿A quién le debes?
          <Proveedor datos={datos} valor={proveedor} alCambiar={setProveedor} />
        </label>
      )}
      {forma && (
        <details className="group rounded-xl border border-borde px-3">
          <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-morado">Más datos <span className="ml-1 font-normal text-suave">(opcional)</span></summary>
          <div className="grid gap-3 pb-3 sm:grid-cols-2">
            {forma !== "debo" && forma !== "tenia" && (
              <label className="flex flex-col gap-1 text-sm font-semibold">¿A quién le compraste?
                <Proveedor datos={datos} valor={proveedor} alCambiar={setProveedor} />
              </label>
            )}
            {forma !== "tenia" && (
              <label className="flex flex-col gap-1 text-sm font-semibold">¿Qué día fue?
                <input type="date" value={fecha} max={datos.hoy} onChange={(e) => setFecha(e.target.value || datos.hoy)} className={cn(campo, "text-base font-normal")} />
              </label>
            )}
            {setNota && (
              <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">Nota
                <input value={nota} onChange={(e) => setNota(e.target.value)} maxLength={300} placeholder="Número de factura, algo para recordar…" className={cn(campo, "text-base font-normal")} />
              </label>
            )}
          </div>
        </details>
      )}
      {datos.puntos.length > 1 && (
        <label className="flex flex-col gap-1.5 font-semibold">¿En qué punto?
          <select value={bodegaId} onChange={(e) => setBodegaId(e.target.value)} aria-label="Punto" className={cn(campo, "font-normal")}>
            {datos.puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
      )}
    </Pregunta>
  );
}

function Proveedor({ datos, valor, alCambiar }: { datos: DatosComprar; valor: string; alCambiar: (v: string) => void }) {
  return (
    <>
      <input value={valor} onChange={(e) => alCambiar(e.target.value)} maxLength={120} list="proveedores-conocidos" autoComplete="off" aria-label="Proveedor"
             placeholder="Nombre del almacén o la persona" className={cn(campo, "text-base font-normal")} />
      <datalist id="proveedores-conocidos">{datos.proveedores.map((p) => <option key={p} value={p} />)}</datalist>
    </>
  );
}

function Pregunta({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="flex flex-col gap-3 rounded-2xl border border-borde bg-white p-4 sm:p-5">
      <div>
        <h2 className="font-titulo text-xl font-semibold text-morado">{titulo}</h2>
        {ayuda && <p className="text-sm text-suave">{ayuda}</p>}
      </div>
      {children}
    </section>
  );
}

// Lo que falta por responder y el botón de guardar, siempre a la vista
function BarraGuardar({ titulo, valor, problema, error, enviando, alGuardar }: {
  titulo: string; valor: string; problema?: string; error: string; enviando: boolean; alGuardar: () => void;
}) {
  return (
    <div className="sticky bottom-[calc(4.75rem+var(--pie))] z-20 flex flex-col gap-2 rounded-2xl border border-borde bg-white/95 p-3 shadow-xl backdrop-blur lg:bottom-[calc(1rem+var(--pie))]">
      {error && <Aviso>{error}</Aviso>}
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1" role="status">
          {titulo && <p className="truncate text-sm text-suave">{titulo}</p>}
          {valor ? <p className="cifra font-titulo text-2xl font-semibold leading-tight text-morado">{valor}</p> : null}
          {problema && <p className="text-sm font-semibold text-morado">{problema}</p>}
        </div>
        <Boton type="button" onClick={alGuardar} cargando={enviando} disabled={Boolean(problema)} className="min-h-14 px-7 text-lg">Guardar</Boton>
      </div>
    </div>
  );
}

// Envía una sola vez aunque se toque de nuevo: la clave se conserva hasta que quede guardado
function useEnvio(alTerminar: (h: CompraHecha) => void) {
  const clave = useRef<string | null>(null);
  const [error, setError] = useState("");
  const [enviando, iniciar] = useTransition();
  function enviar(accion: (clave: string) => Promise<ResultadoCompra>) {
    if (enviando) return;
    if (!clave.current) clave.current = nuevaClave();
    const k = clave.current;
    setError("");
    iniciar(async () => {
      try {
        const r = await accion(k);
        if (r.hecho) alTerminar(r.hecho);
        else setError(r.error ?? "No se pudo guardar. Inténtalo de nuevo.");
      } catch {
        setError(SIN_RED);
      }
    });
  }
  return { error, setError, enviando, enviar };
}

function NuevaOpcion({ tabla, alCrear }: { tabla: "tallas" | "colores"; alCrear: (o: OpcionNueva) => void }) {
  const [abierta, setAbierta] = useState(false);
  const [nombre, setNombre] = useState("");
  const [hex, setHex] = useState("#8b5cf6");
  const [error, setError] = useState("");
  const [enviando, iniciar] = useTransition();
  const texto = tabla === "tallas" ? "Otra talla" : "Otro color";
  if (!abierta) {
    return <Pastilla activa={false} onClick={() => setAbierta(true)} className="border-dashed text-morado"><Plus className="size-4" aria-hidden /> {texto}</Pastilla>;
  }
  function guardar() {
    if (!nombre.trim() || enviando) return;
    setError("");
    iniciar(async () => {
      try {
        const r = await crearOpcion({ tabla, nombre: nombre.trim(), hex: tabla === "colores" ? hex : null });
        if (r.opcion) { alCrear(r.opcion); setNombre(""); setAbierta(false); }
        else setError(r.error ?? "No se pudo agregar.");
      } catch { setError("No hubo conexión. Inténtalo de nuevo."); }
    });
  }
  return (
    <span className="flex flex-wrap items-center gap-2 rounded-2xl border border-borde bg-white p-2">
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={40} autoFocus aria-label={texto}
             onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); guardar(); } }}
             placeholder={tabla === "tallas" ? "Ej.: 3XL o 18" : "Ej.: Verde menta"} className="min-h-11 w-36 rounded-xl border border-borde px-3" />
      {tabla === "colores" && <input type="color" value={hex} onChange={(e) => setHex(e.target.value)} aria-label="Tono" className="size-11 rounded-lg border border-borde" />}
      <Boton type="button" onClick={guardar} cargando={enviando}>Agregar</Boton>
      <button type="button" onClick={() => setAbierta(false)} className="min-h-11 rounded-xl px-2 font-semibold text-suave">Cancelar</button>
      {error && <span className="basis-full text-sm text-error">{error}</span>}
    </span>
  );
}

function Listo({ hecho, deshace, otraVez }: { hecho: CompraHecha; deshace: boolean; otraVez: () => void }) {
  const enlace = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-borde bg-white px-3 font-semibold text-morado hover:bg-morado-50";
  const [deshecho, setDeshecho] = useState(false);
  const { camiseta } = hecho;
  if (deshecho) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4 py-4 text-center">
        <h2 className="font-titulo text-2xl font-semibold text-morado">Listo, quedó deshecho</h2>
        <p className="text-suave">{hecho.tipo === "gasto" ? "Es como si no lo hubieras registrado." : "Las camisetas salieron del inventario y la plata volvió a su cuenta."}</p>
        <Boton type="button" onClick={otraVez} className="min-h-14 text-lg">Registrar otra vez</Boton>
      </div>
    );
  }
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-2 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-turquesa/15 text-morado">
        <Check className="size-11" strokeWidth={3} aria-hidden />
      </span>
      <div>
        <h2 className="font-titulo text-3xl font-semibold text-morado">{hecho.tipo === "gasto" ? "¡Quedó guardado!" : hecho.pendiente ? "Falta aprobarlo" : "¡Ya están en el inventario!"}</h2>
        <p className="mt-1 text-lg">
          {camiseta ? <><b className="cifra">{hecho.unidades}</b> {hecho.unidades === 1 ? "camiseta" : "camisetas"} de <b>{camiseta.nombre}</b></> : <b>{hecho.titulo}</b>}
          {hecho.total > 0 && <> · <span className="cifra">{pesos(hecho.total)}</span></>}
        </p>
      </div>
      {hecho.detalle.length > 0 && (
        <ul className="w-full rounded-2xl border border-borde bg-white p-4 text-left">
          {hecho.detalle.map((d) => <li key={d} className="cifra">{d}</li>)}
          {camiseta && !hecho.pendiente && <li className="cifra mt-2 border-t border-borde pt-2 text-suave">Ahora tienes <b className="text-tinta">{camiseta.hay}</b> en total de esta camiseta.</li>}
        </ul>
      )}
      <div className="flex w-full flex-col gap-2 text-left">
        {hecho.pendiente && <Aviso tipo="info">El administrador debe aprobar este ingreso para que aparezcan en el inventario.</Aviso>}
        {hecho.saldo > 0 && <Aviso tipo="info">Quedaste debiendo <b className="cifra">{pesos(hecho.saldo)}</b>. Cuando pagues, entra a Compras, toca esta compra y registra el pago.</Aviso>}
        {hecho.aporte > 0 && <Aviso tipo="info">En la caja no alcanzaba: quedó anotado que pusiste <b className="cifra">{pesos(hecho.aporte)}</b> de tu plata.</Aviso>}
      </div>
      <Boton type="button" onClick={otraVez} className="min-h-14 w-full text-lg"><Plus className="size-5" aria-hidden /> Registrar otra compra</Boton>
      <div className="grid w-full grid-cols-2 gap-2">
        <Link href="/inventario" className={enlace}><Boxes className="size-5" aria-hidden /> Inventario</Link>
        <Link href="/ventas/nueva" className={enlace}><ShoppingBag className="size-5" aria-hidden /> Vender</Link>
      </div>
      {hecho.tipo !== "ingreso" && <SubirAdjunto tipo={hecho.tipo} documentoId={hecho.id} texto="Guardar foto de la factura" />}
      {deshace && !hecho.pendiente && (
        <Deshacer tipo={hecho.tipo} id={hecho.id} alTerminar={() => setDeshecho(true)}
                  queda={hecho.tipo === "gasto" ? "El gasto queda anulado y la plata vuelve a su cuenta."
                    : hecho.tipo === "compra" ? "Las camisetas salen del inventario y la plata vuelve a su cuenta." : "Las camisetas salen del inventario."} />
      )}
    </div>
  );
}
