import type { Metadata } from "next";
import Link from "next/link";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { HECHOS, saldoVenta } from "@/lib/ventas";
import { fecha, mensajeError } from "@/lib/utilidades";
import { PestanasVentas } from "@/components/app/pestanas-ventas";
import { Aviso } from "@/components/ui/aviso";
import { Encabezado, Tarjeta } from "@/components/ui/tarjeta";
import { ApartarVenta, CobrarYEntregar, type Metodo } from "../formularios";

export const metadata: Metadata = { title: "Pedidos por entregar" };

type Pedido = {
  venta_id: string; numero: string; confirmada_en: string; bodega: string; cliente: string; estado_entrega: string; observaciones: string | null;
  lineas: { venta_linea_id: string; sku: string; producto: string; talla: string | null; color: string | null; cantidad: number;
    apartada: number; estado: string; personalizacion: string | null; se_puede_apartar: boolean }[];
};

export default async function PaginaPedidos({ searchParams }: { searchParams: Promise<{ punto?: string; hecho?: string }> }) {
  const filtros = await searchParams;
  const sesion = await exigirPermiso("ventas.entregar", "ventas.crear");
  const supabase = await crearClienteServidor();
  const puntos = sesion.bodegas.filter((b) => b.tipo === "punto_venta");
  const punto = puntos.some((p) => p.id === filtros.punto) ? filtros.punto : null;
  const [{ data, error }, { data: metodos }] = await Promise.all([
    supabase.rpc("pedidos_por_preparar", { p_bodega: punto }),
    supabase.from("metodos_pago").select("id, nombre, tipo").eq("activo", true).order("nombre"),
  ]);
  const pedidos = (data ?? []) as Pedido[];
  const { data: saldos } = pedidos.length
    ? await supabase.from("ventas").select("id, estado, total, pagos_venta(tipo, valor), devoluciones_venta(valor_total)").in("id", pedidos.map((p) => p.venta_id))
    : { data: [] };
  const saldoDe = new Map((saldos ?? []).map((v) => [v.id as string, saldoVenta(v as Parameters<typeof saldoVenta>[0])]));
  const entrega = tiene(sesion, "ventas.entregar");

  return (
    <>
      <Encabezado titulo="Pedidos por entregar" descripcion="Camisetas vendidas que el cliente todavía no recoge." />
      <PestanasVentas actual="/ventas/pedidos" permisos={sesion.permisos} />
      {filtros.hecho && HECHOS[filtros.hecho] && <div className="mb-4"><Aviso tipo="exito">{HECHOS[filtros.hecho]}</Aviso></div>}
      {puntos.length > 1 && (
        <div className="mb-4 flex gap-1 overflow-x-auto">
          {[{ id: "", nombre: "Todos los puntos" }, ...puntos].map((p) => (
            <Link key={p.id} href={p.id ? `/ventas/pedidos?punto=${p.id}` : "/ventas/pedidos"} aria-current={(punto ?? "") === p.id ? "true" : undefined}
                  className={`whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-semibold ${(punto ?? "") === p.id ? "border-morado bg-morado text-white" : "border-borde bg-white text-suave"}`}>
              {p.nombre}
            </Link>
          ))}
        </div>
      )}
      {error && <Tarjeta className="text-error">{mensajeError(error)}</Tarjeta>}
      {!error && pedidos.length === 0 && <Tarjeta className="text-center text-suave">No hay pedidos pendientes de entrega.</Tarjeta>}
      <div className="grid gap-3 lg:grid-cols-2">
        {pedidos.map((p) => {
          const saldo = saldoDe.get(p.venta_id) ?? 0;
          return (
            <Tarjeta key={p.venta_id} className="flex flex-col gap-3">
              <div>
                <h2 className="font-titulo text-xl font-semibold leading-tight text-morado">{p.cliente}</h2>
                <p className="text-sm text-suave">{fecha(p.confirmada_en)}{puntos.length > 1 ? ` · ${p.bodega}` : ""} · <Link href={`/ventas/${p.venta_id}`} className="font-semibold text-morado underline">{p.numero}</Link></p>
              </div>
              <ul className="flex flex-col gap-1.5">
                {p.lineas.map((l) => (
                  <li key={l.venta_linea_id}>
                    <b className="cifra">{Number(l.cantidad)} ×</b> {l.producto}{[l.color, l.talla].filter(Boolean).length ? `, ${[l.color, l.talla].filter(Boolean).join(" ")}` : ""}
                    {l.personalizacion && <span className="block text-suave">Estampado: <b className="text-tinta">{l.personalizacion}</b></span>}
                    {l.estado === "por_estampar" && <span className="block text-sm text-suave">Falta estamparla.</span>}
                    {l.estado === "pendiente" && <span className="block text-sm text-suave">Faltan {Number(l.cantidad) - Number(l.apartada)} por llegar.</span>}
                  </li>
                ))}
              </ul>
              {p.observaciones && <p className="rounded-xl bg-morado-50 p-2 text-sm">{p.observaciones}</p>}
              {p.lineas.some((l) => l.se_puede_apartar) && <ApartarVenta ventaId={p.venta_id} volver="/ventas/pedidos" />}
              {p.estado_entrega === "en_preparacion" && entrega && (
                <div className="mt-auto border-t border-borde pt-3">
                  <CobrarYEntregar key={saldo} ventaId={p.venta_id} saldo={saldo} metodos={(metodos ?? []) as Metodo[]} cobra={tiene(sesion, "ventas.cobrar")} volver="/ventas/pedidos" />
                </div>
              )}
            </Tarjeta>
          );
        })}
      </div>
    </>
  );
}
