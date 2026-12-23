import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { estadoPago, estadoVenta, hoyBogota, numeroVenta, saldoVenta } from "@/lib/ventas";
import { restarDias } from "@/lib/periodos";
import { cn, fecha, pesos } from "@/lib/utilidades";
import { PestanasVentas } from "@/components/app/pestanas-ventas";
import { Encabezado, Insignia, Tarjeta } from "@/components/ui/tarjeta";

export const metadata: Metadata = { title: "Ventas" };

const FILTROS = [
  { valor: "", titulo: "Todas" },
  { valor: "pendientes", titulo: "Por entregar" },
  { valor: "deben", titulo: "Deben" },
  { valor: "cotizacion", titulo: "Cotizaciones" },
  { valor: "anuladas", titulo: "Anuladas" },
];

type Fila = {
  id: string; numero: string | null; numero_cotizacion: string | null; estado: string; estado_entrega: string; total: number;
  creado_en: string; confirmada_en: string | null; bodegas: { nombre: string } | null; clientes: { nombre: string } | null;
  perfiles: { nombre: string } | null; pagos_venta: { tipo: string; valor: number }[]; devoluciones_venta: { valor_total: number }[];
  venta_lineas: { cantidad: number; variantes: { productos: { nombre: string } | null; tallas: { nombre: string } | null; colores: { nombre: string } | null } | null }[];
};

const fechaValida = (t?: string) => (t && /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "");
const diaDe = (t: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date(t));
const hora = (t: string) => new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", hour: "numeric", minute: "2-digit" }).format(new Date(t));

// «2 × Camiseta niño, Negro 10 y 1 más»
function queLleva(lineas: Fila["venta_lineas"]) {
  const textos = lineas.map((l) => {
    const detalle = [l.variantes?.colores?.nombre, l.variantes?.tallas?.nombre].filter(Boolean).join(" ");
    return `${Number(l.cantidad) > 1 ? `${Number(l.cantidad)} × ` : ""}${l.variantes?.productos?.nombre ?? "Camiseta"}${detalle ? `, ${detalle}` : ""}`;
  });
  return textos.length > 2 ? `${textos.slice(0, 2).join(" · ")} y ${textos.length - 2} más` : textos.join(" · ");
}

export default async function PaginaVentas({ searchParams }: {
  searchParams: Promise<{ estado?: string; punto?: string; q?: string; desde?: string; hasta?: string }>;
}) {
  const filtros = await searchParams;
  const sesion = await exigirPermiso("ventas.ver", "ventas.ver_propias", "ventas.crear", "ventas.entregar");
  const supabase = await crearClienteServidor();
  const estado = FILTROS.some((f) => f.valor === filtros.estado) ? filtros.estado ?? "" : "";
  const puntos = sesion.bodegas.filter((b) => b.tipo === "punto_venta");
  const punto = puntos.some((p) => p.id === filtros.punto) ? filtros.punto : undefined;
  // Solo letras, números, espacios y guiones: el texto va dentro de un filtro de PostgREST
  const q = (filtros.q ?? "").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 60);
  const desde = fechaValida(filtros.desde);
  const hasta = fechaValida(filtros.hasta);
  const buscando = Boolean(q || desde || hasta || punto);
  const veTodas = tiene(sesion, "ventas.ver");
  const tope = estado === "deben" ? 1000 : 100;

  let consulta = supabase.from("ventas")
    .select("id, numero, numero_cotizacion, estado, estado_entrega, total, creado_en, confirmada_en, bodegas(nombre), clientes(nombre), perfiles(nombre), pagos_venta(tipo, valor), devoluciones_venta(valor_total), venta_lineas(cantidad, variantes(productos(nombre), tallas(nombre), colores(nombre)))")
    .order("creado_en", { ascending: false }).limit(tope);
  if (estado === "") consulta = consulta.neq("estado", "cotizacion");
  if (estado === "cotizacion") consulta = consulta.eq("estado", "cotizacion");
  if (estado === "pendientes") consulta = consulta.eq("estado", "confirmada").neq("estado_entrega", "entregada");
  if (estado === "deben") consulta = consulta.eq("estado", "confirmada");
  if (estado === "anuladas") consulta = consulta.eq("estado", "cancelada");
  if (punto) consulta = consulta.eq("bodega_id", punto);
  if (desde) consulta = consulta.gte("creado_en", `${desde}T00:00:00-05:00`);
  if (hasta) consulta = consulta.lte("creado_en", `${hasta}T23:59:59.999-05:00`);
  if (q) {
    const { data: clientes } = await supabase.from("clientes").select("id").or(`nombre.ilike.%${q}%,documento.ilike.%${q}%,telefono.ilike.%${q}%`).limit(50);
    const ids = (clientes ?? []).map((c) => c.id);
    consulta = consulta.or([`numero.ilike.%${q}%`, `numero_cotizacion.ilike.%${q}%`, ...(ids.length ? [`cliente_id.in.(${ids.join(",")})`] : [])].join(","));
  }
  const { data } = await consulta;
  let ventas = (data ?? []) as unknown as Fila[];
  if (estado === "deben") ventas = ventas.filter((v) => saldoVenta(v) > 0);
  const enlaceFiltro = (valor: string) => {
    const p = new URLSearchParams();
    if (valor) p.set("estado", valor);
    if (punto) p.set("punto", punto);
    if (q) p.set("q", q);
    if (desde) p.set("desde", desde);
    if (hasta) p.set("hasta", hasta);
    return `/ventas${p.size ? `?${p}` : ""}`;
  };

  // Agrupadas por día, con lo vendido cada día (sin anuladas ni devoluciones)
  const hoy = hoyBogota();
  const ayer = restarDias(hoy, 1);
  const dias = new Map<string, Fila[]>();
  for (const v of ventas) {
    const d = diaDe(v.confirmada_en ?? v.creado_en);
    dias.set(d, [...(dias.get(d) ?? []), v]);
  }
  const vendido = (lista: Fila[]) => lista.filter((v) => v.estado === "confirmada")
    .reduce((s, v) => s + Number(v.total) - v.devoluciones_venta.reduce((x, d) => x + Number(d.valor_total), 0), 0);

  return (
    <>
      <Encabezado titulo="Ventas hechas"
                  acciones={tiene(sesion, "ventas.crear") && puntos.length > 0 ? (
                    <Link href="/ventas/nueva" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-morado px-5 font-semibold text-white hover:bg-morado-700">
                      <ShoppingBag className="size-5" aria-hidden /> Vender
                    </Link>
                  ) : undefined} />
      <PestanasVentas actual="/ventas" permisos={sesion.permisos} />

      <div className="mb-3 flex gap-1 overflow-x-auto" role="group" aria-label="Mostrar">
        {FILTROS.map((f) => (
          <Link key={f.valor} href={enlaceFiltro(f.valor)} aria-current={estado === f.valor ? "true" : undefined}
                className={cn("inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold",
                              estado === f.valor ? "border-morado bg-morado text-white" : "border-borde bg-white text-suave hover:border-morado")}>
            {f.titulo}
          </Link>
        ))}
      </div>

      <details open={buscando || undefined} className="mb-4 rounded-2xl border border-borde bg-white">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold text-morado">Buscar por cliente o fecha</summary>
        <form className="grid gap-2 border-t border-borde p-3 sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-end">
          {estado && <input type="hidden" name="estado" value={estado} />}
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Cliente o número
            <input type="search" name="q" defaultValue={q} placeholder="Nombre, celular o V-00001"
                   className="min-h-11 rounded-xl border border-borde bg-white px-3 font-normal" />
          </label>
          {puntos.length > 1 && (
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Punto
              <select name="punto" defaultValue={punto ?? ""} className="min-h-11 rounded-xl border border-borde bg-white px-2 font-normal">
                <option value="">Todos</option>
                {puntos.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </label>
          )}
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Desde
            <input type="date" name="desde" defaultValue={desde} className="min-h-11 rounded-xl border border-borde bg-white px-2 font-normal" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Hasta
            <input type="date" name="hasta" defaultValue={hasta} className="min-h-11 rounded-xl border border-borde bg-white px-2 font-normal" />
          </label>
          <button type="submit" className="min-h-11 rounded-xl bg-morado px-5 font-semibold text-white">Buscar</button>
        </form>
      </details>

      {ventas.length === 0 ? (
        <Tarjeta className="text-center text-suave">{estado || buscando ? "No hay ventas así." : "Todavía no hay ventas."}</Tarjeta>
      ) : (
        <div className="flex flex-col gap-5">
          {[...dias.entries()].map(([dia, lista]) => (
            <section key={dia} aria-label={dia}>
              <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
                <h2 className="font-titulo text-lg font-semibold text-morado">{dia === hoy ? "Hoy" : dia === ayer ? "Ayer" : fecha(`${dia}T12:00:00-05:00`)}</h2>
                {vendido(lista) > 0 && <span className="cifra font-semibold text-suave">{pesos(vendido(lista))}</span>}
              </div>
              <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-white">
                {lista.map((v) => {
                  const entrega = estadoVenta(v);
                  const pago = estadoPago(v);
                  // Lo normal (entregada y pagada) no lleva etiquetas: solo se señala lo que falta
                  const avisos = [
                    ...(v.estado !== "confirmada" || v.estado_entrega !== "entregada" ? [v.estado === "confirmada" ? { texto: "Por entregar", tono: "marca" as const } : entrega] : []),
                    ...(pago && pago.texto !== "Pagada" ? [pago] : []),
                  ];
                  return (
                    <li key={v.id}>
                      <Link href={`/ventas/${v.id}`} className="flex items-start gap-3 px-4 py-3 hover:bg-morado-50">
                        <div className={cn("min-w-0 flex-1", v.estado === "cancelada" && "opacity-60")}>
                          <p className="font-semibold leading-snug">{queLleva(v.venta_lineas)}</p>
                          <p className="text-sm text-suave">
                            {[hora(v.confirmada_en ?? v.creado_en), v.clientes?.nombre, numeroVenta(v), puntos.length > 1 ? v.bodegas?.nombre : null, veTodas ? v.perfiles?.nombre : null].filter(Boolean).join(" · ")}
                          </p>
                          {avisos.length > 0 && <p className="mt-1 flex flex-wrap gap-1">{avisos.map((x) => <Insignia key={x.texto} tono={x.tono}>{x.texto}</Insignia>)}</p>}
                        </div>
                        <span className={cn("cifra shrink-0 text-lg font-semibold text-morado", v.estado === "cancelada" && "text-suave line-through")}>{pesos(v.total)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
      {(data ?? []).length === tope && <p className="mt-3 text-center text-sm text-suave">Se muestran las {tope} más recientes. Para ver otras, busca por fecha.</p>}
    </>
  );
}
