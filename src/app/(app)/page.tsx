import type { Metadata } from "next";
import Link from "next/link";
import { Boxes, ChevronRight, ClipboardList, Receipt, ShoppingBag, ShoppingCart, Truck, Wallet, type LucideIcon } from "lucide-react";
import { exigirSesion, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { MuestraColor } from "@/components/app/cuadricula";
import { Tarjeta } from "@/components/ui/tarjeta";
import type { CuentasPendientes, ResumenFinanciero } from "@/lib/informes";
import { cn, pesos } from "@/lib/utilidades";
import { hoyBogota } from "@/lib/ventas";

export const metadata: Metadata = { title: "Inicio" };

const nada = Promise.resolve({ data: null, count: null });
type VentaHoy = { total: number; devoluciones_venta: { valor_total: number }[]; venta_lineas: { cantidad: number }[] };
type Escasa = {
  cantidad: number;
  variantes: { tallas: { nombre: string; orden: number } | null; colores: { nombre: string; hex: string | null } | null; productos: { nombre: string } | null } | null;
};

// Inicio: lo que se hace todos los días, cómo va el día y el mes, y qué se está acabando.
// Las cifras completas están en Informes › Panel completo.
export default async function Inicio() {
  const sesion = await exigirSesion();
  const supabase = await crearClienteServidor();
  const puede = (...p: string[]) => tiene(sesion, ...p);
  const hoy = hoyBogota();
  const vende = puede("ventas.crear");
  const compra = puede("compras.gestionar");
  const veVentas = puede("ventas.ver", "ventas.ver_propias");
  const { data: config } = await supabase.from("configuracion_negocio").select("umbral_pocas_unidades").eq("id", 1).maybeSingle();
  const pocas = Number(config?.umbral_pocas_unidades ?? 3);

  const [deHoy, porEntregar, financiero, escasas, cuentas] = await Promise.all([
    veVentas ? supabase.from("ventas").select("total, devoluciones_venta(valor_total), venta_lineas(cantidad)")
      .eq("estado", "confirmada").gte("confirmada_en", `${hoy}T00:00:00-05:00`).limit(1000) : nada,
    veVentas ? supabase.from("ventas").select("id", { count: "exact", head: true }).eq("estado", "confirmada").neq("estado_entrega", "entregada") : nada,
    puede("informes.financieros") ? supabase.rpc("resumen_financiero", { p_desde: `${hoy.slice(0, 8)}01`, p_hasta: hoy }) : nada,
    puede("inventario.ver") ? supabase.from("existencias")
      .select("cantidad, variantes!inner(activo, clase, tallas(nombre, orden), colores(nombre, hex), productos!inner(nombre, activo, por_pedido))")
      .eq("variantes.activo", true).eq("variantes.clase", "terminado").eq("variantes.productos.activo", true).eq("variantes.productos.por_pedido", false)
      .lte("cantidad", pocas).order("cantidad").limit(200) : nada,
    puede("informes.financieros") ? supabase.rpc("cuentas_pendientes") : nada,
  ]);

  const ventas = ((deHoy.data ?? []) as unknown as VentaHoy[])
    .map((v) => ({ valor: Number(v.total) - v.devoluciones_venta.reduce((s, d) => s + Number(d.valor_total), 0), unidades: v.venta_lineas.reduce((s, l) => s + Number(l.cantidad), 0) }))
    .filter((v) => v.valor > 0);
  const vendido = ventas.reduce((s, v) => s + v.valor, 0);
  const unidades = ventas.reduce((s, v) => s + v.unidades, 0);
  const pendientes = porEntregar.count ?? 0;
  const mes = (financiero.data as ResumenFinanciero | null)?.calculado ?? null;
  const c = cuentas.data as CuentasPendientes | null;
  const meDeben = (c?.por_cobrar ?? []).reduce((s, x) => s + Number(x.saldo), 0);
  const debo = (c?.por_pagar ?? []).reduce((s, x) => s + Number(x.saldo), 0) + (c?.gastos_por_pagar ?? []).reduce((s, x) => s + Number(x.valor), 0);

  // «Camiseta niño, Negro: 10 (0) · 12 (1)»
  const acabandose = new Map<string, { producto: string; color: string; hex: string | null; tallas: { nombre: string; orden: number; hay: number }[] }>();
  for (const e of (escasas.data ?? []) as unknown as Escasa[]) {
    const producto = e.variantes?.productos?.nombre ?? "";
    const color = e.variantes?.colores?.nombre ?? "";
    const k = `${producto}|${color}`;
    const f = acabandose.get(k) ?? { producto, color, hex: e.variantes?.colores?.hex ?? null, tallas: [] };
    f.tallas.push({ nombre: e.variantes?.tallas?.nombre ?? "única", orden: e.variantes?.tallas?.orden ?? 0, hay: Number(e.cantidad) });
    acabandose.set(k, f);
  }
  const otros = [
    { ver: puede("compras.recibir") && !compra, href: "/compras", texto: "Compras por recibir", Icono: Truck },
    { ver: puede("gastos.registrar") && !compra, href: "/gastos/nuevo", texto: "Registrar gasto", Icono: Receipt },
    { ver: puede("caja.ver") && !vende, href: "/caja", texto: "Caja", Icono: Wallet },
  ].filter((o) => o.ver);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="font-titulo text-2xl font-semibold text-morado sm:text-3xl">Hola, {sesion.nombre.split(" ")[0] || "bienvenido"}</h1>

      {sesion.bodegas.length === 0 && (
        <Tarjeta className="border-amarillo bg-amarillo/10">
          <h2 className="font-titulo text-lg font-semibold text-morado">Siguiente paso</h2>
          {puede("configuracion.gestionar")
            ? <p className="mt-1">Crea tu primer punto de venta en <Link href="/configuracion" className="font-bold text-morado underline">Configuración</Link>.</p>
            : <p className="mt-1">El administrador aún no te asigna un punto de venta.</p>}
        </Tarjeta>
      )}

      <nav aria-label="Lo de todos los días" className="grid grid-cols-2 gap-3">
        {vende && <Grande href="/ventas/nueva" texto="Vender" Icono={ShoppingBag} principal />}
        {compra && <Grande href="/compras/nueva" texto="Comprar" Icono={ShoppingCart} />}
        {puede("inventario.ver") && <Grande href="/inventario" texto="Inventario" Icono={Boxes} ancho={!compra} />}
        {otros.map((o) => <Grande key={o.href} href={o.href} texto={o.texto} Icono={o.Icono} />)}
      </nav>

      {veVentas && (
        <Tarjeta className="flex flex-col gap-3">
          <Link href="/ventas" className="flex items-center gap-3 rounded-xl">
            <span className="flex-1">
              <span className="block text-suave">{puede("ventas.ver") ? "Hoy se ha vendido" : "Hoy has vendido"}</span>
              <span className="cifra block font-titulo text-4xl font-semibold text-morado">{pesos(vendido)}</span>
              <span className="block text-suave">{unidades === 0 ? "Todavía no hay ventas hoy." : `${unidades} ${unidades === 1 ? "camiseta" : "camisetas"} en ${ventas.length} ${ventas.length === 1 ? "venta" : "ventas"}`}</span>
            </span>
            <ChevronRight className="size-6 text-suave" aria-hidden />
          </Link>
          {pendientes > 0 && (
            <Link href="/ventas/pedidos" className="flex min-h-12 items-center gap-3 rounded-xl bg-amarillo/25 px-3 font-semibold">
              <ClipboardList className="size-5 text-morado" aria-hidden />
              <span className="flex-1">{pendientes === 1 ? "1 pedido por entregar" : `${pendientes} pedidos por entregar`}</span>
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          )}
        </Tarjeta>
      )}

      {mes && (
        <Tarjeta>
          <h2 className="font-titulo text-xl font-semibold text-morado">Este mes</h2>
          {pendientes > 0 && <p className="text-suave">Los pedidos se suman cuando los entregas.</p>}
          <dl className="mt-2 flex flex-col gap-2 text-lg">
            <Renglon texto="Vendiste" valor={pesos(mes.ventas_netas)} />
            <Renglon texto="Lo que te costaron esas camisetas" valor={`− ${pesos(mes.costo_mercancia_vendida)}`} />
            <Renglon texto="DTF, transporte y otros gastos" valor={`− ${pesos(mes.gastos_registrados)}`} />
            {Math.round(mes.perdidas_inventario) !== 0 && <Renglon texto="Camisetas dañadas o perdidas" valor={`${mes.perdidas_inventario > 0 ? "−" : "+"} ${pesos(Math.abs(mes.perdidas_inventario))}`} />}
            <div className={cn("flex items-baseline justify-between gap-3 border-t border-borde pt-2 font-titulo text-xl font-semibold", mes.resultado_operativo < 0 ? "text-error" : "text-morado")}>
              <dt>{mes.resultado_operativo < 0 ? "Vas perdiendo" : "Te queda"}</dt><dd className="cifra">{pesos(Math.abs(mes.resultado_operativo))}</dd>
            </div>
          </dl>
          {(meDeben > 0 || debo > 0) && (
            <p className="cifra mt-3 text-suave">
              {meDeben > 0 && <>Te deben <b className="text-tinta">{pesos(meDeben)}</b>. </>}{debo > 0 && <>Debes <b className="text-tinta">{pesos(debo)}</b>. </>}
              <Link href="/informes/cuentas" className="font-semibold text-morado underline">Ver quién</Link>
            </p>
          )}
        </Tarjeta>
      )}

      {acabandose.size > 0 && (
        <Tarjeta>
          <h2 className="mb-1 font-titulo text-xl font-semibold text-morado">Se están acabando</h2>
          <ul className="divide-y divide-borde">
            {[...acabandose.values()].slice(0, 6).map((f) => (
              <li key={`${f.producto}|${f.color}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                <span className="flex min-w-0 flex-1 basis-48 items-center gap-2"><MuestraColor hex={f.hex} /><span><b>{f.producto}</b>{f.color ? ` · ${f.color}` : ""}</span></span>
                <span className="cifra text-suave">{f.tallas.sort((a, b) => a.orden - b.orden).map((t) => `${t.nombre}: ${t.hay === 0 ? "no hay" : t.hay === 1 ? "queda 1" : `quedan ${t.hay}`}`).join(" · ")}</span>
              </li>
            ))}
          </ul>
          {acabandose.size > 6 && <Link href="/inventario" className="mt-2 inline-block font-semibold text-morado underline">Ver todas en Inventario</Link>}
        </Tarjeta>
      )}

      {puede("informes.ver", "informes.financieros", "informes.inventario") && (
        <Link href="/informes/panel" className="self-center py-2 font-semibold text-morado underline">Ver el panel completo con gráficas</Link>
      )}
    </div>
  );
}

function Grande({ href, texto, Icono, principal, ancho }: { href: string; texto: string; Icono: LucideIcon; principal?: boolean; ancho?: boolean }) {
  return (
    <Link href={href} className={cn("flex min-h-20 items-center justify-center gap-3 rounded-2xl px-4 font-titulo text-xl font-semibold transition-colors",
                                    principal ? "col-span-2 bg-morado text-2xl text-white hover:bg-morado-700" : "border-2 border-borde bg-white text-morado hover:border-morado",
                                    ancho && "col-span-2")}>
      <Icono className={principal ? "size-8" : "size-7"} aria-hidden /> {texto}
    </Link>
  );
}

function Renglon({ texto, valor }: { texto: string; valor: string }) {
  return <div className="flex items-baseline justify-between gap-3"><dt className="text-suave">{texto}</dt><dd className="cifra shrink-0 font-semibold">{valor}</dd></div>;
}
