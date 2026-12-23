import type { Metadata } from "next";
import Link from "next/link";
import { Printer, Shirt, ShoppingCart } from "lucide-react";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { ESTADO_COMPRA, saldoCompra } from "@/lib/compras";
import { PROVEEDOR_SIN_NOMBRE } from "@/lib/comprar-datos";
import type { Tono } from "@/lib/ventas";
import { cn, fecha, mensajeError, pesos } from "@/lib/utilidades";
import { Encabezado, Insignia, Tarjeta } from "@/components/ui/tarjeta";

export const metadata: Metadata = { title: "Compras" };

const FILTROS = [
  { valor: "", titulo: "Todo" },
  { valor: "camisetas", titulo: "Camisetas" },
  { valor: "otras", titulo: "DTF y otras cosas" },
  { valor: "por_pagar", titulo: "Por pagar" },
];
const TOPE = 200;

type FilaCompra = {
  id: string; numero: string; fecha: string; creado_en: string; estado: string; total: number; proveedores: { nombre: string } | null;
  pagos_compra: { tipo: string; valor: number; cuentas_dinero: { nombre: string } | null }[]; devoluciones_proveedor: { valor_total: number }[];
  compra_lineas: { cantidad: number; variantes: { clase: string; productos: { nombre: string } | null; colores: { nombre: string } | null } | null }[];
};
type FilaGasto = {
  id: string; numero: string; fecha: string; registrado_en: string; estado: string; valor: number; descripcion: string; beneficiario: string | null;
  proveedores: { nombre: string } | null; metodos_pago: { nombre: string } | null; categorias_gasto: { nombre: string } | null;
};
type PorRecibir = { compra_id: string; numero: string; fecha: string; estado: string; proveedor: string; bodega: string; unidades_pendientes: number; productos_pendientes: number };
type Renglon = {
  clave: string; href: string; camisetas: boolean; titulo: string; detalle: string; valor: number; debe: number; anulada: boolean;
  aviso: { texto: string; tono: Tono } | null; fecha: string; orden: string;
};

function queSeCompro(c: FilaCompra) {
  const unidades = c.compra_lineas.reduce((s, l) => s + Number(l.cantidad), 0);
  const nombres = [...new Set(c.compra_lineas.map((l) => l.variantes?.productos?.nombre).filter(Boolean))];
  const colores = [...new Set(c.compra_lineas.map((l) => l.variantes?.colores?.nombre).filter(Boolean))];
  const soloCamisetas = c.compra_lineas.every((l) => l.variantes?.clase !== "material");
  return `${soloCamisetas ? `${unidades} × ` : ""}${nombres.slice(0, 2).join(", ")}${nombres.length > 2 ? ` y ${nombres.length - 2} más` : ""}${colores.length && colores.length <= 3 ? ` (${colores.join(", ")})` : ""}`;
}

export default async function PaginaCompras({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const f = await searchParams;
  const sesion = await exigirPermiso("compras.ver", "compras.gestionar", "compras.recibir");
  const supabase = await crearClienteServidor();

  // Quien solo recibe mercancía ve las compras pendientes, sin costos
  if (!tiene(sesion, "compras.ver")) {
    const { data, error } = await supabase.rpc("compras_por_recibir", {});
    const pendientes = (data ?? []) as PorRecibir[];
    return (
      <>
        <Encabezado titulo="Compras por recibir" descripcion="Mercancía que el proveedor debe entregar. Cuenta lo que llega y regístralo." />
        {error && <Tarjeta className="text-error">{mensajeError(error)}</Tarjeta>}
        {!error && pendientes.length === 0 && <Tarjeta className="text-center text-suave">No hay mercancía pendiente por recibir.</Tarjeta>}
        <ul className="flex flex-col gap-2">
          {pendientes.map((c) => (
            <li key={c.compra_id}>
              <Link href={`/compras/${c.compra_id}/recibir`} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-borde bg-white p-4 hover:border-morado">
                <span className="font-semibold">{c.numero}</span>
                <span className="text-sm text-suave">{fecha(`${c.fecha}T12:00:00`)} · {c.proveedor} · llega a {c.bodega}</span>
                <span className="ml-auto"><Insignia tono={ESTADO_COMPRA[c.estado]?.tono}>{ESTADO_COMPRA[c.estado]?.texto}</Insignia></span>
                <span className="basis-full text-sm">{Number(c.unidades_pendientes)} unidad(es) pendientes de {c.productos_pendientes} producto(s)</span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const ver = FILTROS.some((x) => x.valor === f.ver) ? f.ver ?? "" : "";
  const veGastos = tiene(sesion, "gastos.ver");
  const [{ data: compras }, { data: gastos }] = await Promise.all([
    ver === "otras" ? Promise.resolve({ data: [] }) : supabase.from("compras")
      .select("id, numero, fecha, creado_en, estado, total, proveedores(nombre), pagos_compra(tipo, valor, cuentas_dinero(nombre)), devoluciones_proveedor(valor_total), compra_lineas(cantidad, variantes(clase, productos(nombre), colores(nombre)))")
      .order("fecha", { ascending: false }).order("creado_en", { ascending: false }).limit(TOPE),
    ver === "camisetas" || !veGastos ? Promise.resolve({ data: [] }) : supabase.from("gastos")
      .select("id, numero, fecha, registrado_en, estado, valor, descripcion, beneficiario, proveedores(nombre), metodos_pago(nombre), categorias_gasto(nombre)")
      .order("fecha", { ascending: false }).order("registrado_en", { ascending: false }).limit(TOPE),
  ]);

  const deCompras: Renglon[] = ((compras ?? []) as unknown as FilaCompra[]).map((c) => {
    const debe = ["confirmada", "recibida_parcial", "recibida"].includes(c.estado) ? Math.max(saldoCompra(c), 0) : 0;
    const cuentas = [...new Set(c.pagos_compra.filter((p) => p.tipo === "pago").map((p) => p.cuentas_dinero?.nombre).filter(Boolean))];
    const proveedor = c.proveedores?.nombre === PROVEEDOR_SIN_NOMBRE ? null : c.proveedores?.nombre;
    return {
      clave: `c${c.id}`, href: `/compras/${c.id}`, camisetas: true, titulo: queSeCompro(c), detalle: [proveedor, cuentas.join(" y "), c.numero].filter(Boolean).join(" · "),
      valor: Number(c.total), debe, anulada: c.estado === "anulada", aviso: c.estado === "recibida" ? null : ESTADO_COMPRA[c.estado] ?? null, fecha: c.fecha, orden: `${c.fecha}|${c.creado_en}`,
    };
  });
  const deGastos: Renglon[] = ((gastos ?? []) as unknown as FilaGasto[]).map((g) => ({
    clave: `g${g.id}`, href: `/gastos/${g.id}?de=compras`, camisetas: false, titulo: g.descripcion,
    detalle: [g.proveedores?.nombre ?? g.beneficiario, g.metodos_pago?.nombre, g.categorias_gasto?.nombre, g.numero].filter(Boolean).join(" · "),
    valor: Number(g.valor), debe: g.estado === "pendiente" ? Number(g.valor) : 0, anulada: g.estado === "anulado",
    aviso: g.estado === "anulado" ? { texto: "Anulado", tono: "error" } : null, fecha: g.fecha, orden: `${g.fecha}|${g.registrado_en}`,
  }));
  const todos = [...deCompras, ...deGastos].sort((a, b) => b.orden.localeCompare(a.orden)).filter((r) => ver !== "por_pagar" || r.debe > 0);
  const debes = todos.reduce((s, r) => s + r.debe, 0);
  const meses = new Map<string, Renglon[]>();
  for (const r of todos) meses.set(r.fecha.slice(0, 7), [...(meses.get(r.fecha.slice(0, 7)) ?? []), r]);
  const nombreMes = (m: string) => new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-15T00:00:00Z`));

  return (
    <>
      <Encabezado titulo="Compras hechas"
                  acciones={tiene(sesion, "compras.gestionar") ? (
                    <Link href="/compras/nueva" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-morado px-5 font-semibold text-white hover:bg-morado-700">
                      <ShoppingCart className="size-5" aria-hidden /> Comprar
                    </Link>
                  ) : undefined} />
      <div className="mb-4 flex gap-1 overflow-x-auto" role="group" aria-label="Mostrar">
        {FILTROS.filter((x) => veGastos || x.valor !== "otras").map((x) => (
          <Link key={x.valor} href={x.valor ? `/compras?ver=${x.valor}` : "/compras"} aria-current={ver === x.valor ? "true" : undefined}
                className={cn("inline-flex min-h-10 items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold",
                              ver === x.valor ? "border-morado bg-morado text-white" : "border-borde bg-white text-suave hover:border-morado")}>{x.titulo}</Link>
        ))}
      </div>
      {debes > 0 && (
        <p className="cifra mb-4 rounded-2xl bg-amarillo/25 px-4 py-3">Debes <b>{pesos(debes)}</b>{ver !== "por_pagar" && <> · <Link href="/compras?ver=por_pagar" className="font-semibold text-morado underline">ver a quién</Link></>}</p>
      )}
      {todos.length === 0 ? (
        <Tarjeta className="text-center text-suave">{ver === "por_pagar" ? "No debes nada." : ver ? "No hay compras de estas." : "Todavía no hay compras."}</Tarjeta>
      ) : (
        <div className="flex flex-col gap-5">
          {[...meses.entries()].map(([m, lista]) => (
            <section key={m} aria-label={nombreMes(m)}>
              <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
                <h2 className="font-titulo text-lg font-semibold text-morado first-letter:uppercase">{nombreMes(m)}</h2>
                <span className="cifra font-semibold text-suave">{pesos(lista.filter((r) => !r.anulada).reduce((s, r) => s + r.valor, 0))}</span>
              </div>
              <ul className="divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-white">
                {lista.map((r) => (
                  <li key={r.clave}>
                    <Link href={r.href} className="flex items-start gap-3 px-4 py-3 hover:bg-morado-50">
                      {r.camisetas ? <Shirt className="mt-0.5 size-5 shrink-0 text-morado" aria-label="Camisetas" /> : <Printer className="mt-0.5 size-5 shrink-0 text-morado" aria-label="Otra compra" />}
                      <div className={cn("min-w-0 flex-1", r.anulada && "opacity-60")}>
                        <p className="font-semibold leading-snug">{r.titulo}</p>
                        <p className="text-sm text-suave">{fecha(`${r.fecha}T12:00:00-05:00`).slice(0, 5)} · {r.detalle}</p>
                        {(r.debe > 0 || r.aviso) && (
                          <p className="mt-1 flex flex-wrap gap-1">
                            {r.aviso && <Insignia tono={r.aviso.tono}>{r.aviso.texto}</Insignia>}
                            {r.debe > 0 && <Insignia tono="alerta">Debes {pesos(r.debe)}</Insignia>}
                          </p>
                        )}
                      </div>
                      <span className={cn("cifra shrink-0 text-lg font-semibold text-morado", r.anulada && "text-suave line-through")}>{pesos(r.valor)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <p className="mt-6 text-center text-sm"><Link href="/compras/lista" className="font-semibold text-morado underline">Buscar por proveedor, número o estado</Link></p>
    </>
  );
}
