"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ChevronRight, MessageCircle, Minus, Pencil, Plus, Printer, Search, UserRound, X } from "lucide-react";
import { registrarVentaRapida, type VentaHecha } from "./acciones";
import type { ClienteOpcion, DatosFormularioVenta, ProductoVenta } from "@/lib/ventas-datos";
import { agruparCamisetas, sinTildes } from "@/lib/cuadricula";
import { describirDescuento, descuentoAplica, nuevaClave, type DescuentoOpcion } from "@/lib/ventas";
import { cn, pesos } from "@/lib/utilidades";
import { claseCasilla, FilaTallas, MuestraColor } from "@/components/app/cuadricula";
import { Deshacer } from "@/components/app/deshacer";
import { Aviso } from "@/components/ui/aviso";
import { Boton } from "@/components/ui/boton";
import { CampoPesos } from "@/components/ui/campo-pesos";
import { Opcion, Pastilla } from "@/components/ui/eleccion";

// Vender en el mostrador: 1) tocar las tallas, 2) elegir cómo paga, 3) listo.
// Los totales de aquí son una vista previa; la base de datos recalcula todo al registrar.

type Linea = { varianteId: string; cantidad: number; personalizacion: string; descuentoId: string | null; precio: string | null };
type Paso = "elegir" | "cobrar" | "listo";
type Hecho = VentaHecha & { cambio: number; cliente: string; telefono: string; resumen: string[] };

const r2 = (n: number) => Math.round(n * 100) / 100;
const digitos = (t: string) => t.replace(/\D/g, "");
const campo = "min-h-12 w-full rounded-xl border border-borde bg-white px-3 text-lg outline-none focus:border-morado";

// Billetes con los que suele pagar el cliente (para calcular las vueltas con un toque)
function billetes(valor: number) {
  const opciones = new Set<number>();
  for (const b of [10000, 20000, 50000, 100000]) {
    const v = Math.ceil(valor / b) * b;
    if (v > valor) opciones.add(v);
  }
  return [...opciones].sort((a, b) => a - b).slice(0, 3);
}

function enlaceWhatsApp(telefono: string, texto: string) {
  let d = digitos(telefono);
  if (d.length === 10 && d.startsWith("3")) d = `57${d}`;
  return `https://wa.me/${d.length >= 10 ? d : ""}?text=${encodeURIComponent(texto)}`;
}

// La promoción que más descuenta en esa línea (se aplica sola; quien vende la puede quitar)
function mejorPromocion(p: ProductoVenta, promociones: DescuentoOpcion[]) {
  const precio = p.precio ?? 0;
  let mejor: DescuentoOpcion | null = null;
  let mayor = 0;
  for (const d of promociones) {
    if (!descuentoAplica(d, p.id, p.productoId, null)) continue;
    const valor = d.porcentaje !== null ? (precio * d.porcentaje) / 100 : d.valor_por_unidad ?? d.valor_total ?? 0;
    if (valor > mayor) { mayor = valor; mejor = d; }
  }
  return mejor;
}

const nombreTalla = (p: ProductoVenta) => [p.color, p.talla ? `talla ${p.talla}` : null].filter(Boolean).join(", ");

export function VentaRapida({ datos }: { datos: DatosFormularioVenta }) {
  const { permisos, config } = datos;
  const metodos = useMemo(() => [...datos.metodos].sort((a, b) => Number(b.tipo === "efectivo") - Number(a.tipo === "efectivo")), [datos.metodos]);
  const porId = useMemo(() => new Map(datos.productos.map((p) => [p.id, p])), [datos.productos]);
  const promociones = useMemo(() => datos.descuentos.filter((d) => d.tipo === "promocion"), [datos.descuentos]);
  const grupos = useMemo(() => agruparCamisetas(datos.productos), [datos.productos]);

  const [paso, setPaso] = useState<Paso>("elegir");
  const [bodegaId, setBodegaId] = useState(datos.puntos[0]?.id ?? "");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [verAgotadas, setVerAgotadas] = useState(false);
  const [avisoTalla, setAvisoTalla] = useState("");
  const [metodoId, setMetodoId] = useState("");
  const [parte, setParte] = useState(false);
  const [abono, setAbono] = useState("");
  const [despues, setDespues] = useState(false);
  const [recibido, setRecibido] = useState("");
  const [referencia, setReferencia] = useState("");
  const [conCliente, setConCliente] = useState(false);
  const [clienteId, setClienteId] = useState<string | null>(null);
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [cambiandoPrecio, setCambiandoPrecio] = useState<string | null>(null);
  const [ventaId, setVentaId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [enviando, iniciar] = useTransition();
  const claves = useRef<{ venta: string; pago: string } | null>(null);

  const enCarrito = useMemo(() => new Map(lineas.map((l) => [l.varianteId, l.cantidad])), [lineas]);
  const hay = (p: ProductoVenta) => p.disponible[bodegaId] ?? 0;
  const seEncarga = (p: ProductoVenta) => p.porPedido || config.bajoPedido;
  const sePuede = (p: ProductoVenta) => (p.precio !== null || permisos.cambiaPrecio) && (seEncarga(p) || hay(p) - (enCarrito.get(p.id) ?? 0) > 0);

  const palabras = sinTildes(busqueda).split(/\s+/).filter(Boolean);
  const filtrados = grupos.map((g) => ({
    ...g,
    filas: g.filas.map((f) => ({ ...f, tallas: f.tallas.filter((p) => palabras.every((w) =>
      sinTildes([p.producto, p.diseno, p.tipo, p.talla, p.color, p.sku].filter(Boolean).join(" ")).includes(w))) })).filter((f) => f.tallas.length),
  }));
  // Los colores sin una sola talla para vender se guardan aparte: así solo se ve lo que se puede vender
  const conAlgo = (tallas: ProductoVenta[]) => tallas.some((p) => seEncarga(p) || hay(p) > 0 || enCarrito.has(p.id));
  const agotadas = filtrados.reduce((s, g) => s + g.filas.filter((f) => !conAlgo(f.tallas)).length, 0);
  const visibles = filtrados.map((g) => ({ ...g, filas: verAgotadas ? g.filas : g.filas.filter((f) => conAlgo(f.tallas)) })).filter((g) => g.filas.length);
  const totalFilas = grupos.reduce((s, g) => s + g.filas.length, 0);

  // Vista previa de los totales con las mismas reglas de la base de datos
  const calculo = useMemo(() => {
    const restante = new Map<string, number>();
    const filas = [];
    let subtotal = 0;
    let descuentos = 0;
    let unidades = 0;
    let pendiente = false;
    for (const l of lineas) {
      const p = porId.get(l.varianteId);
      if (!p) continue;
      const precio = l.precio !== null ? Number(l.precio || 0) : p.precio ?? 0;
      const bruto = r2(l.cantidad * precio);
      const opciones = promociones.filter((d) => descuentoAplica(d, p.id, p.productoId, null));
      const d = opciones.find((x) => x.id === l.descuentoId) ?? null;
      let desc = 0;
      if (d) {
        const max = d.porcentaje !== null ? r2((bruto * d.porcentaje) / 100)
          : d.valor_por_unidad !== null ? r2(l.cantidad * d.valor_por_unidad)
          : restante.get(d.id) ?? d.valor_total ?? 0;
        desc = Math.min(max, bruto);
        if (d.valor_total !== null) restante.set(d.id, r2(max - desc));
      }
      const falta = p.porPedido ? 0 : Math.max(0, l.cantidad - (p.disponible[bodegaId] ?? 0));
      if (p.porPedido || falta > 0) pendiente = true;
      subtotal += bruto;
      descuentos += desc;
      unidades += l.cantidad;
      filas.push({ l, p, precio, sinPrecio: l.precio === "" || (l.precio === null && p.precio === null), bruto, desc, total: r2(bruto - desc), opciones, promo: d, falta });
    }
    return { filas, subtotal: r2(subtotal), descuentos: r2(descuentos), total: r2(subtotal - descuentos), unidades, pendiente };
  }, [lineas, porId, promociones, bodegaId]);

  const metodo = metodos.find((m) => m.id === metodoId);
  const valorPago = !permisos.cobra ? 0 : parte ? Math.min(Number(abono || 0), calculo.total) : calculo.total;
  const saldo = r2(calculo.total - valorPago);
  const enEfectivo = metodo?.tipo === "efectivo" && valorPago > 0;
  const conReferencia = (metodo?.tipo === "nequi" || metodo?.tipo === "transferencia") && valorPago > 0;
  const recibidoNum = Number(recibido || 0);
  const vueltas = enEfectivo && recibido !== "" ? r2(recibidoNum - valorPago) : 0;
  const anticipoMinimo = config.anticipoPct > 0 && calculo.pendiente ? r2((calculo.total * config.anticipoPct) / 100) : 0;
  const seLaLleva = !despues && !calculo.pendiente && (saldo <= 0 || permisos.credito);
  const pideCliente = despues || saldo > 0 || calculo.pendiente;
  const cliente = clienteId ? datos.clientes.find((c) => c.id === clienteId) ?? null : null;

  const sugerencias = useMemo(() => {
    if (clienteId) return [];
    const n = sinTildes(nombre.trim());
    const t = digitos(telefono);
    if (n.length < 2 && t.length < 4) return [];
    return datos.clientes.filter((c) => (n.length >= 2 && sinTildes(c.nombre).includes(n)) || (t.length >= 4 && digitos(c.telefono ?? "").includes(t))).slice(0, 4);
  }, [datos.clientes, clienteId, nombre, telefono]);

  const problemas: string[] = [];
  if (!calculo.filas.length) problemas.push("Agrega al menos una camiseta.");
  if (calculo.filas.length !== lineas.length) problemas.push("Una camiseta ya no está a la venta: quítala.");
  if (calculo.filas.some((f) => f.sinPrecio)) problemas.push("Escribe en cuánto la vendes.");
  if (!config.bajoPedido && calculo.filas.some((f) => f.falta > 0)) problemas.push("No hay tantas en este punto: baja la cantidad.");
  if (permisos.cobra && parte && abono === "") problemas.push("Escribe cuánto paga ahora (puede ser 0).");
  if (parte && Number(abono || 0) > calculo.total) problemas.push("El abono no puede ser mayor que el total.");
  if (anticipoMinimo > 0 && valorPago < anticipoMinimo) problemas.push(`Este pedido necesita un abono de al menos ${pesos(anticipoMinimo)}.`);
  if (permisos.cobra && valorPago > 0 && !metodo) problemas.push("Elige cómo paga.");
  if (enEfectivo && recibido !== "" && recibidoNum < valorPago) problemas.push(`Con ${pesos(recibidoNum)} no alcanza: faltan ${pesos(valorPago - recibidoNum)}.`);
  if (pideCliente && !cliente && !nombre.trim()) problemas.push("Escribe a nombre de quién queda.");
  if (!cliente && !nombre.trim() && telefono.trim()) problemas.push("Escribe también el nombre del cliente.");

  function agregar(p: ProductoVenta) {
    setError("");
    if (!sePuede(p)) {
      setAvisoTalla(p.precio === null && !permisos.cambiaPrecio ? `${p.producto}: todavía no tiene precio.`
        : enCarrito.has(p.id) ? `Ya llevas todas las que hay de ${nombreTalla(p)}.` : `No queda ${nombreTalla(p)}.`);
      return;
    }
    setAvisoTalla("");
    setLineas((ls) => ls.some((l) => l.varianteId === p.id)
      ? ls.map((l) => (l.varianteId === p.id ? { ...l, cantidad: l.cantidad + 1 } : l))
      : [...ls, { varianteId: p.id, cantidad: 1, personalizacion: "", descuentoId: mejorPromocion(p, promociones)?.id ?? null, precio: null }]);
  }
  function cambiar(varianteId: string, cambios: Partial<Linea>) {
    setLineas((ls) => ls.map((l) => (l.varianteId === varianteId ? { ...l, ...cambios } : l)));
  }
  function quitarUna(varianteId: string) {
    setAvisoTalla("");
    setLineas((ls) => ls.flatMap((l) => (l.varianteId !== varianteId ? [l] : l.cantidad > 1 ? [{ ...l, cantidad: l.cantidad - 1 }] : [])));
  }
  function elegirCliente(c: ClienteOpcion | null) {
    setClienteId(c?.id ?? null);
    setNombre(c?.nombre ?? "");
    setTelefono(c?.telefono ?? "");
  }
  function irA(p: Paso) {
    setPaso(p);
    window.scrollTo({ top: 0 });
  }

  function registrar() {
    if (problemas.length || enviando) return;
    if (!claves.current) claves.current = { venta: nuevaClave(), pago: nuevaClave() };
    const c = claves.current;
    const entrada = {
      venta_id: ventaId,
      bodega_id: bodegaId,
      cliente_id: cliente?.id ?? null,
      cliente_nuevo: !cliente && nombre.trim() ? { nombre: nombre.trim(), telefono: telefono.trim() } : null,
      lineas: calculo.filas.map((f) => ({
        variante_id: f.l.varianteId, cantidad: f.l.cantidad, precio: f.l.precio !== null ? Number(f.l.precio) : null,
        descuento_autorizado_id: f.promo?.id ?? null, personalizacion: f.l.personalizacion.trim(),
      })),
      entregar: !despues,
      pago: permisos.cobra && valorPago > 0 && metodo ? {
        metodo_pago_id: metodo.id, completo: !parte, valor: parte ? valorPago : null, referencia: conReferencia ? referencia.trim() : "",
      } : null,
      clave: c.venta,
      clave_pago: c.pago,
    };
    const extra = {
      cambio: vueltas > 0 ? vueltas : 0,
      cliente: cliente?.nombre ?? nombre.trim(),
      telefono: cliente?.telefono ?? telefono.trim(),
      resumen: calculo.filas.map((f) => `${f.l.cantidad} × ${f.p.producto}${f.p.detalle ? ` (${f.p.detalle})` : ""}${f.l.personalizacion.trim() ? ` · ${f.l.personalizacion.trim()}` : ""}`),
    };
    setError("");
    iniciar(async () => {
      try {
        const r = await registrarVentaRapida(entrada);
        if (r.hecho) {
          setHecho({ ...r.hecho, ...extra });
          irA("listo");
        } else {
          setError(r.error ?? "No se pudo registrar la venta.");
          if (r.ventaId) setVentaId(r.ventaId);
        }
      } catch {
        setError("No hubo conexión. Revisa el internet y vuelve a tocar «Registrar venta»: no se registrará dos veces.");
      }
    });
  }

  function nuevaVenta() {
    claves.current = null;
    setVentaId(null); setLineas([]); setHecho(null); setError(""); setAvisoTalla(""); setMetodoId(""); setParte(false); setAbono("");
    setDespues(false); setRecibido(""); setReferencia(""); setConCliente(false); elegirCliente(null); setCambiandoPrecio(null); setBusqueda("");
    irA("elegir");
  }

  if (!datos.puntos.length) {
    return <Aviso>No tienes un punto de venta asignado. Pide al administrador que te asigne uno en Usuarios.</Aviso>;
  }
  if (paso === "listo" && hecho) return <Listo hecho={hecho} deshace={permisos.deshace} nuevaVenta={nuevaVenta} />;

  // -------------------------------------------------------------------
  // 2. Cobrar
  // -------------------------------------------------------------------
  if (paso === "cobrar") {
    return (
      <div className="flex flex-col gap-4">
        <button type="button" onClick={() => irA("elegir")}
                className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl px-2 font-semibold text-morado hover:bg-morado-50">
          <ArrowLeft className="size-5" aria-hidden /> Agregar más camisetas
        </button>

        <div className="grid items-start gap-4 lg:grid-cols-[1fr_24rem]">
          <section aria-label="Lo que se lleva" className="rounded-2xl border border-borde bg-white px-4 py-1">
            {!calculo.filas.length && <p className="py-4 text-suave">No hay camisetas. Toca «Agregar más camisetas».</p>}
            <ul className="divide-y divide-borde">
              {calculo.filas.map((f) => {
                const nombreLargo = `${f.p.producto} ${f.p.detalle}`;
                const editando = permisos.cambiaPrecio && (cambiandoPrecio === f.p.id || (f.l.precio === null && f.p.precio === null));
                return (
                  <li key={f.l.varianteId} className="flex flex-col gap-3 py-4">
                    <div className="flex items-start gap-3">
                      <MuestraColor hex={f.p.colorHex} className="mt-0.5 size-6" />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold leading-tight">{f.p.producto}</p>
                        <p className="text-suave">{nombreTalla(f.p) || f.p.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="cifra text-lg font-bold">{pesos(f.total)}</p>
                        {f.desc > 0 && <p className="cifra text-sm text-suave line-through">{pesos(f.bruto)}</p>}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center rounded-xl border border-borde">
                        <button type="button" onClick={() => quitarUna(f.l.varianteId)} aria-label={`Quitar una ${nombreLargo}`}
                                className="flex size-12 items-center justify-center text-morado hover:bg-morado-50"><Minus className="size-5" aria-hidden /></button>
                        <span className="cifra min-w-8 text-center text-xl font-bold" aria-label={`Cantidad: ${f.l.cantidad}`}>{f.l.cantidad}</span>
                        <button type="button" onClick={() => agregar(f.p)} aria-label={`Agregar una ${nombreLargo}`} disabled={!sePuede(f.p)}
                                className="flex size-12 items-center justify-center text-morado hover:bg-morado-50 disabled:opacity-30"><Plus className="size-5" aria-hidden /></button>
                      </div>
                      {editando ? (
                        <CampoPesos valor={f.l.precio ?? (f.p.precio === null ? "" : String(Math.round(f.p.precio)))} etiqueta={`Precio de ${nombreLargo}`} placeholder="Precio"
                                    alCambiar={(x) => { setCambiandoPrecio(f.p.id); cambiar(f.p.id, { precio: x }); }} className="w-40" autoFocus={cambiandoPrecio === f.p.id} />
                      ) : permisos.cambiaPrecio ? (
                        <button type="button" onClick={() => setCambiandoPrecio(f.p.id)} aria-label={`Cambiar el precio de ${nombreLargo}`}
                                className="cifra inline-flex min-h-12 items-center gap-2 rounded-xl px-2 text-suave hover:bg-morado-50">
                          {pesos(f.precio)} c/u <Pencil className="size-4 text-morado" aria-hidden />
                        </button>
                      ) : <span className="cifra text-suave">{pesos(f.precio)} c/u</span>}
                    </div>
                    {f.opciones.map((d) => {
                      const puesta = f.promo?.id === d.id;
                      return (
                        <Pastilla key={d.id} activa={puesta} onClick={() => cambiar(f.l.varianteId, { descuentoId: puesta ? null : d.id })} className="self-start text-sm">
                          {puesta ? "✓ " : "Aplicar "}{d.nombre}
                          {d.nombre.replace(/\s/g, "").includes(describirDescuento(d).replace(/\s/g, "")) ? "" : ` (${describirDescuento(d)})`}
                        </Pastilla>
                      );
                    })}
                    <input value={f.l.personalizacion} maxLength={500} aria-label={`Estampado de ${nombreLargo}`} placeholder={f.p.porPedido ? "¿Qué lleva estampado?" : "¿Qué estampado lleva? (opcional)"}
                           onChange={(e) => cambiar(f.l.varianteId, { personalizacion: e.target.value })} className={cn(campo, "text-base")} />
                    {f.falta > 0 && (
                      <p className="text-sm font-semibold text-error">
                        {config.bajoPedido ? `Faltan ${f.falta} en este punto: se entregan cuando lleguen.` : `Solo hay ${hay(f.p)} en este punto.`}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-label="Cobrar" className="flex flex-col gap-5 rounded-2xl border border-borde bg-white p-4 lg:sticky lg:top-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-titulo text-xl font-semibold text-morado">Total</h2>
              <p className="cifra font-titulo text-4xl font-semibold text-morado">{pesos(calculo.total)}</p>
            </div>
            {calculo.descuentos > 0 && <p className="cifra -mt-4 text-right text-sm text-suave">Ahorra {pesos(calculo.descuentos)} con la promoción</p>}

            {parte && permisos.cobra && (
              <div className="flex flex-col gap-2">
                <p className="font-bold">¿Cuánto paga ahora?</p>
                <CampoPesos valor={abono} alCambiar={setAbono} etiqueta="Valor del abono" placeholder="Lo que abona" />
                <div className="flex flex-wrap gap-2">
                  {[...new Set([anticipoMinimo, r2(Math.round(calculo.total / 2 / 1000) * 1000), 0])].filter((v) => v < calculo.total).map((v) => (
                    <Pastilla key={v} activa={abono !== "" && Number(abono) === v} onClick={() => setAbono(String(v))}>
                      {v === 0 ? "Nada por ahora" : v === anticipoMinimo ? `Mínimo ${pesos(v)}` : pesos(v)}
                    </Pastilla>
                  ))}
                </div>
                {abono !== "" && saldo > 0 && <p className="cifra text-suave">Queda debiendo <b className="text-tinta">{pesos(saldo)}</b>.</p>}
              </div>
            )}

            {!permisos.cobra && <Aviso tipo="info">Tu usuario no recibe pagos: la venta queda pendiente de cobro.</Aviso>}
            {valorPago > 0 && (
              <div className="flex flex-col gap-2">
                <p className="font-bold">¿Cómo paga?</p>
                <div className="grid grid-cols-2 gap-2">
                  {metodos.map((m) => <Opcion key={m.id} activa={m.id === metodoId} onClick={() => setMetodoId(m.id)} className="min-h-14">{m.nombre}</Opcion>)}
                </div>
              </div>
            )}

            {enEfectivo && (
              <div className="flex flex-col gap-2">
                <p className="font-bold">¿Con cuánto paga? <span className="font-normal text-suave">(para las vueltas)</span></p>
                <div className="flex flex-wrap gap-2">
                  {[valorPago, ...billetes(valorPago)].map((v, i) => (
                    <Pastilla key={v} activa={recibido !== "" && recibidoNum === v} onClick={() => setRecibido(String(Math.round(v)))}>{i === 0 ? "Exacto" : pesos(v)}</Pastilla>
                  ))}
                </div>
                <CampoPesos valor={recibido} alCambiar={setRecibido} etiqueta="Con cuánto paga" placeholder="Otro valor" />
                {vueltas > 0 && (
                  <p className="flex items-baseline justify-between rounded-2xl bg-amarillo/25 px-4 py-3">
                    <span className="font-semibold">Devuelve</span><b className="cifra font-titulo text-3xl text-morado">{pesos(vueltas)}</b>
                  </p>
                )}
              </div>
            )}
            {conReferencia && (
              <input value={referencia} maxLength={120} onChange={(e) => setReferencia(e.target.value)} className={cn(campo, "text-base")}
                     aria-label="Número del comprobante" placeholder="N.º del comprobante (opcional)" />
            )}

            <div className="flex flex-wrap gap-2 border-t border-borde pt-4">
              {permisos.cobra && <Pastilla activa={parte} onClick={() => { setParte((x) => !x); setAbono(""); }} className="text-sm">Paga una parte</Pastilla>}
              <Pastilla activa={despues} onClick={() => setDespues((x) => !x)} className="text-sm">La recoge después</Pastilla>
              {!pideCliente && <Pastilla activa={conCliente} onClick={() => { if (conCliente) elegirCliente(null); setConCliente((x) => !x); }} className="text-sm">Poner cliente</Pastilla>}
            </div>
            {saldo > 0 && !despues && !calculo.pendiente && (parte ? abono !== "" : true) && (
              <p className="-mt-2 text-sm text-suave">{seLaLleva ? "Se la lleva y queda debiendo. Si la va a recoger cuando pague, toca «La recoge después»." : "Queda separada hasta que termine de pagar."}</p>
            )}

            {(pideCliente || conCliente) && (
              <div className="flex flex-col gap-2">
                <p className="font-bold">{pideCliente ? "¿A nombre de quién queda?" : "Cliente"}</p>
                {cliente ? (
                  <div className="flex items-center gap-3 rounded-xl bg-morado-50 px-3 py-2">
                    <UserRound className="size-5 text-morado" aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold">{cliente.nombre}</p>
                      {cliente.telefono && <p className="text-sm text-suave">{cliente.telefono}</p>}
                    </div>
                    <button type="button" onClick={() => elegirCliente(null)} aria-label="Cambiar cliente"
                            className="flex size-11 items-center justify-center rounded-xl text-suave hover:bg-white"><X className="size-5" aria-hidden /></button>
                  </div>
                ) : (
                  <>
                    <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={160} placeholder="Nombre" aria-label="Nombre del cliente" autoComplete="off" className={campo} />
                    <input value={telefono} onChange={(e) => setTelefono(e.target.value)} maxLength={40} placeholder="Celular (para avisarle)" aria-label="Teléfono del cliente"
                           inputMode="tel" autoComplete="off" className={campo} />
                    {sugerencias.map((c) => (
                      <button key={c.id} type="button" onClick={() => elegirCliente(c)}
                              className="flex min-h-11 items-center gap-2 rounded-xl border border-borde px-3 text-left hover:bg-morado-50">
                        <UserRound className="size-4 shrink-0 text-morado" aria-hidden />
                        <span className="truncate font-semibold">{c.nombre}</span>
                        {c.telefono && <span className="ml-auto shrink-0 text-sm text-suave">{c.telefono}</span>}
                      </button>
                    ))}
                  </>
                )}
              </div>
            )}

            {error && <Aviso>{error}</Aviso>}
            <div className="flex flex-col gap-2">
              <Boton type="button" onClick={registrar} cargando={enviando} disabled={problemas.length > 0} className="min-h-16 text-xl">Registrar venta</Boton>
              {problemas.length > 0 && <p className="text-center font-semibold text-morado" role="status">{problemas[0]}</p>}
            </div>
          </section>
        </div>
      </div>
    );
  }

  // -------------------------------------------------------------------
  // 1. Elegir las camisetas
  // -------------------------------------------------------------------
  return (
    <div className="flex flex-col gap-4">
      {datos.puntos.length > 1 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Punto de venta">
          {datos.puntos.map((p) => <Pastilla key={p.id} activa={p.id === bodegaId} onClick={() => setBodegaId(p.id)} className="shrink-0 whitespace-nowrap">{p.nombre}</Pastilla>)}
        </div>
      )}
      {totalFilas > 6 && (
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-suave" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar: nombre, color o talla" aria-label="Buscar camiseta" className={cn(campo, "pl-10")} />
        </label>
      )}

      {!datos.productos.length && (
        <div className="rounded-2xl border border-dashed border-borde bg-white p-8 text-center">
          <p className="font-titulo text-xl font-semibold text-morado">Todavía no hay camisetas para vender</p>
          <p className="mt-1 text-suave">{permisos.compra ? "Primero anota las que tienes o las que compraste." : "El administrador las agrega en Comprar."}</p>
          {permisos.compra && <Link href="/compras/nueva" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-morado px-5 font-semibold text-white">Agregar camisetas</Link>}
        </div>
      )}
      {datos.productos.length > 0 && !visibles.length && (
        <p className="py-6 text-center text-suave">{busqueda ? `No hay camisetas con «${busqueda}».` : "En este punto no queda ninguna camiseta."}</p>
      )}

      {visibles.map((g) => {
        const precios = [...new Set(g.filas.flatMap((f) => f.tallas.map((p) => p.precio)))];
        const unPrecio = precios.length === 1 ? precios[0] : undefined;
        return (
          <section key={g.id} aria-label={g.nombre} className="rounded-2xl border border-borde bg-white px-4 pb-1 pt-4 sm:px-5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-titulo text-xl font-semibold leading-tight text-morado">{g.nombre}</h2>
              {unPrecio !== undefined && <p className="cifra shrink-0 text-lg font-bold">{unPrecio === null ? "Sin precio" : pesos(unPrecio)}</p>}
            </div>
            <div className="divide-y divide-borde">
              {g.filas.map((f) => (
                <FilaTallas key={f.clave} color={f.color} hex={f.hex} extra={f.extra} holgada>
                  {f.tallas.map((p) => {
                    const n = enCarrito.get(p.id) ?? 0;
                    const queda = hay(p);
                    const nada = !seEncarga(p) && queda <= 0;
                    const texto = p.porPedido ? "por pedido" : queda > 0 ? `hay ${queda}` : config.bajoPedido ? "se encarga" : "no hay";
                    return (
                      <div key={p.id} className="relative">
                        <button type="button" onClick={() => agregar(p)} data-sku={p.sku} aria-disabled={!sePuede(p)}
                                aria-label={`${p.producto}, ${nombreTalla(p)}, ${p.precio === null ? "sin precio" : pesos(p.precio)}, ${texto}${n ? `, llevas ${n}` : ""}`}
                                className={cn(claseCasilla(n > 0 ? "elegida" : nada ? "cero" : !seEncarga(p) && queda <= 2 ? "pocas" : "normal"), n === 0 && !nada && "hover:border-morado")}>
                          <span className="font-titulo text-xl font-semibold leading-tight">{p.talla ?? "Única"}</span>
                          <span className="cifra text-xs">{texto}</span>
                          {unPrecio === undefined && <span className="cifra text-xs font-semibold">{p.precio === null ? "sin precio" : pesos(p.precio)}</span>}
                        </button>
                        {n > 0 && (
                          <>
                            <span aria-hidden className="cifra pointer-events-none absolute -right-1.5 -top-1.5 flex size-7 items-center justify-center rounded-full bg-amarillo text-sm font-bold text-morado">{n}</span>
                            <button type="button" onClick={() => quitarUna(p.id)} aria-label={`Quitar una ${p.producto} ${nombreTalla(p)}`}
                                    className="absolute -left-2 -top-2 flex size-8 items-center justify-center rounded-full border border-borde bg-white text-morado shadow-sm"><Minus className="size-4" aria-hidden /></button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </FilaTallas>
              ))}
            </div>
          </section>
        );
      })}
      {agotadas > 0 && (
        <button type="button" onClick={() => setVerAgotadas((x) => !x)} className="min-h-11 self-center rounded-xl px-3 font-semibold text-morado underline">
          {verAgotadas ? "Ocultar las que no hay" : `Ver también las que no hay (${agotadas})`}
        </button>
      )}

      {datos.productos.length > 0 && (
        <div className="sticky bottom-[calc(4.75rem+var(--pie))] z-20 mt-2 flex flex-col gap-2 lg:bottom-[calc(1rem+var(--pie))]">
          <div aria-live="polite">{avisoTalla && (
            <p className="rounded-2xl border border-naranja/50 bg-white px-4 py-3 text-center font-semibold shadow-lg">{avisoTalla}
              {permisos.compra && avisoTalla.startsWith("No queda") && <> <Link href="/inventario" className="text-morado underline">Si sí hay, corrígela en Inventario</Link></>}</p>
          )}</div>
          {lineas.length > 0 ? (
            <button type="button" onClick={() => irA("cobrar")}
                    className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-morado px-5 text-left text-white shadow-xl hover:bg-morado-700">
              <span className="flex-1">
                <span className="block text-sm text-white/80">{calculo.unidades} {calculo.unidades === 1 ? "camiseta" : "camisetas"}</span>
                <span className="cifra block font-titulo text-2xl font-semibold leading-tight">{pesos(calculo.total)}</span>
              </span>
              <span className="flex items-center gap-1 rounded-xl bg-white px-4 py-2 text-lg font-bold text-morado">Cobrar <ChevronRight className="size-5" aria-hidden /></span>
            </button>
          ) : visibles.length > 0 && !avisoTalla ? (
            <p className="rounded-2xl border border-dashed border-borde bg-white/95 px-4 py-3 text-center text-suave backdrop-blur">Toca la talla que se lleva. Cada toque suma una.</p>
          ) : null}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------
// 3. Listo
// ---------------------------------------------------------------------
function Listo({ hecho, deshace, nuevaVenta }: { hecho: Hecho; deshace: boolean; nuevaVenta: () => void }) {
  const [deshecha, setDeshecha] = useState(false);
  const enlace = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-borde bg-white px-3 font-semibold text-morado hover:bg-morado-50";
  if (deshecha) {
    return (
      <div className="mx-auto flex max-w-lg flex-col gap-4 py-6 text-center">
        <h2 className="font-titulo text-2xl font-semibold text-morado">Venta deshecha</h2>
        <p className="text-suave">Las camisetas volvieron al inventario y el dinero salió de la caja.</p>
        <Boton type="button" onClick={nuevaVenta} className="min-h-14 text-lg">Hacer la venta de nuevo</Boton>
      </div>
    );
  }
  const textoWhatsApp = [
    `¡Hola${hecho.cliente ? ` ${hecho.cliente.split(" ")[0]}` : ""}! Gracias por tu compra en LUMA.`,
    `Venta ${hecho.numero}`,
    ...hecho.resumen.map((r) => `• ${r}`),
    `Total: ${pesos(hecho.total)}`,
    `Pagado: ${pesos(hecho.pagado)}`,
    ...(hecho.saldo > 0 ? [`Saldo pendiente: ${pesos(hecho.saldo)}`] : []),
    ...(!hecho.entregada ? ["Te avisamos cuando tu camiseta esté lista."] : []),
  ].join("\n");
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-2 text-center">
      <span className="flex size-20 items-center justify-center rounded-full bg-turquesa/15 text-morado"><Check className="size-11" strokeWidth={3} aria-hidden /></span>
      <div>
        <h2 className="font-titulo text-3xl font-semibold text-morado">¡Venta registrada!</h2>
        <p className="mt-1 text-lg text-suave"><b className="cifra text-tinta">{pesos(hecho.total)}</b> · Venta {hecho.numero}</p>
      </div>

      {hecho.cambio > 0 && (
        <div className="w-full rounded-2xl border-2 border-amarillo bg-amarillo/20 p-4">
          <p className="font-semibold">Devuelve al cliente</p>
          <p className="cifra font-titulo text-5xl font-semibold text-morado">{pesos(hecho.cambio)}</p>
        </div>
      )}

      <div className="w-full text-left">
        {hecho.entregada ? (
          hecho.saldo > 0
            ? <Aviso tipo="info">{hecho.cliente} se llevó las camisetas y debe <b className="cifra">{pesos(hecho.saldo)}</b>. Cuando pague, búscala en Ventas y registra el pago.</Aviso>
            : <Aviso tipo="exito">Ya se descontó del inventario.</Aviso>
        ) : (
          <Aviso tipo="info">
            Quedó separada{hecho.cliente ? <> a nombre de <b>{hecho.cliente}</b></> : null}
            {hecho.saldo > 0 ? <> y debe <b className="cifra">{pesos(hecho.saldo)}</b></> : null}
            {hecho.faltanUnidades ? ". Se entrega cuando lleguen las que faltan." : hecho.porEstampar ? ". Primero hay que estamparla." : "."}{" "}
            Cuando la recoja, entra a <Link href="/ventas/pedidos" className="font-bold underline">Por entregar</Link>.
          </Aviso>
        )}
      </div>

      <Boton type="button" onClick={nuevaVenta} className="min-h-16 w-full text-xl"><Plus className="size-6" aria-hidden /> Otra venta</Boton>
      <div className="grid w-full grid-cols-2 gap-2">
        <a href={enlaceWhatsApp(hecho.telefono, textoWhatsApp)} target="_blank" rel="noopener noreferrer" className={enlace}><MessageCircle className="size-5" aria-hidden /> WhatsApp</a>
        <a href={`/comprobante/venta/${hecho.ventaId}`} target="_blank" rel="noopener noreferrer" className={enlace}><Printer className="size-5" aria-hidden /> Recibo</a>
      </div>
      {deshace
        ? <Deshacer tipo="venta" id={hecho.ventaId} alTerminar={() => setDeshecha(true)} queda="Las camisetas vuelven al inventario y el dinero sale de la caja." />
        : <p className="text-suave">¿Quedó mal? El administrador la puede deshacer.</p>}
    </div>
  );
}
