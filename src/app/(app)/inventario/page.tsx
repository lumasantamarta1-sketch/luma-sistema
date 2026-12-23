import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { todasLasFilas } from "@/lib/exportar";
import { numero } from "@/lib/inventario";
import { Tarjeta } from "@/components/ui/tarjeta";
import { InventarioFacil, type TallaInventario } from "./inventario-facil";

export const metadata: Metadata = { title: "Inventario" };

type Pagina<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
type FilaVariante = {
  id: string; clase: string; activo: boolean; precio_venta: number | null; producto_id: string;
  productos: { nombre: string; unidad_medida: string; se_vende: boolean; por_pedido: boolean; activo: boolean } | null;
  tallas: { nombre: string; orden: number } | null; colores: { nombre: string; hex: string | null } | null;
  tipos_camiseta: { nombre: string } | null; disenos: { nombre: string } | null;
};

// Cuántas camisetas hay de cada color y talla. Para corregir, se toca la talla.
export default async function PaginaInventario() {
  const sesion = await exigirPermiso("inventario.ver");
  const supabase = await crearClienteServidor();
  const [variantes, existencias, { data: productos }, { data: config }] = await Promise.all([
    todasLasFilas<FilaVariante>((a, b) => supabase.from("variantes")
      .select("id, clase, activo, precio_venta, producto_id, productos(nombre, unidad_medida, se_vende, por_pedido, activo), tallas(nombre, orden), colores(nombre, hex), tipos_camiseta(nombre), disenos(nombre)")
      .order("id").range(a, b) as unknown as Pagina<FilaVariante>),
    todasLasFilas<{ variante_id: string; bodega_id: string; cantidad: number; apartada: number }>((a, b) => supabase.from("existencias")
      .select("variante_id, bodega_id, cantidad, apartada").order("variante_id").order("bodega_id").range(a, b)),
    supabase.from("productos").select("id, nombre").eq("activo", true).eq("por_pedido", false).neq("clase", "material").order("nombre"),
    supabase.from("configuracion_negocio").select("umbral_pocas_unidades").eq("id", 1).maybeSingle(),
  ]);
  const hay = new Map<string, Record<string, number>>();
  const separadas = new Map<string, Record<string, number>>();
  for (const e of existencias) {
    hay.set(e.variante_id, { ...hay.get(e.variante_id), [e.bodega_id]: Number(e.cantidad) });
    separadas.set(e.variante_id, { ...separadas.get(e.variante_id), [e.bodega_id]: Number(e.apartada) });
  }
  const total = (id: string) => Object.values(hay.get(id) ?? {}).reduce((s, n) => s + n, 0);
  // Lo que se quitó de la lista solo aparece si todavía quedan unidades
  const visibles = variantes.filter((v) => (v.activo && v.productos?.activo && !v.productos.por_pedido) || total(v.id) > 0);
  const camisetas: TallaInventario[] = visibles.filter((v) => v.clase !== "material").map((v) => ({
    id: v.id, productoId: v.producto_id, producto: v.productos?.nombre ?? "", paraEstampar: v.clase === "base",
    tipo: v.tipos_camiseta?.nombre ?? null, diseno: v.disenos?.nombre ?? null, color: v.colores?.nombre ?? null, colorHex: v.colores?.hex ?? null,
    talla: v.tallas?.nombre ?? null, tallaOrden: v.tallas?.orden ?? 0, precio: v.precio_venta === null ? null : Number(v.precio_venta),
    hay: hay.get(v.id) ?? {}, separadas: separadas.get(v.id) ?? {},
  }));
  const materiales = visibles.filter((v) => v.clase === "material")
    .map((v) => ({ id: v.id, nombre: v.productos?.nombre ?? "", unidad: v.productos?.unidad_medida ?? "", hay: total(v.id) }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const conTallas = new Set(camisetas.map((c) => c.productoId));
  const compra = tiene(sesion, "compras.gestionar");
  const mas = [
    { ruta: "/inventario/kardex", titulo: "Movimientos", ver: tiene(sesion, "inventario.kardex") },
    { ruta: "/inventario/detalle", titulo: "Existencias por punto", ver: true },
    { ruta: "/inventario/ajustes", titulo: "Ajustes", ver: tiene(sesion, "inventario.ajustar", "inventario.aprobar_ajuste", "inventario.kardex") },
    { ruta: "/inventario/traslados", titulo: "Traslados", ver: tiene(sesion, "traslados.ver", "traslados.gestionar") },
    { ruta: "/productos", titulo: "Productos", ver: tiene(sesion, "catalogo.gestionar") },
  ].filter((m) => m.ver);

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h1 className="font-titulo text-2xl font-semibold text-morado sm:text-3xl">Inventario</h1>
        {compra && (
          <Link href="/compras/nueva" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-morado px-4 font-semibold text-white hover:bg-morado-700">
            <Plus className="size-5" aria-hidden /> Agregar
          </Link>
        )}
      </div>
      <InventarioFacil
        camisetas={camisetas}
        vacias={(productos ?? []).filter((p) => !conTallas.has(p.id)).map((p) => ({ id: p.id as string, nombre: p.nombre as string }))}
        puntos={sesion.bodegas.map((b) => ({ id: b.id, nombre: b.nombre }))}
        pocas={Number(config?.umbral_pocas_unidades ?? 3)}
        permisos={{
          corrige: tiene(sesion, "inventario.ajustar"), precio: tiene(sesion, "precios.gestionar"), nombre: tiene(sesion, "catalogo.gestionar"),
          compra, movimientos: tiene(sesion, "inventario.kardex"),
        }}
      />
      {materiales.length > 0 && (
        <Tarjeta className="mt-4">
          <h2 className="mb-1 font-titulo text-lg font-semibold text-morado">Materiales</h2>
          <ul className="divide-y divide-borde">
            {materiales.map((m) => (
              <li key={m.id} className="flex justify-between gap-3 py-2"><span>{m.nombre}</span><b className="cifra">{numero(m.hay)} {m.unidad}</b></li>
            ))}
          </ul>
        </Tarjeta>
      )}
      <nav aria-label="Más de inventario" className="mt-6 flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm">
        {mas.map((m) => <Link key={m.ruta} href={m.ruta} className="inline-flex min-h-8 items-center font-semibold text-morado underline">{m.titulo}</Link>)}
      </nav>
    </>
  );
}
