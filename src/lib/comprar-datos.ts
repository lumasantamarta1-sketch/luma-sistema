import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { tiene, type Sesion } from "@/lib/sesion";
import { todasLasFilas } from "@/lib/exportar";
import { hoyBogota } from "@/lib/ventas";

export type VersionCamiseta = { tipoId: string | null; disenoId: string | null; nombre: string };
export type CamisetaCompra = {
  id: string; nombre: string; seVende: boolean; precio: number | null;
  versiones: VersionCamiseta[]; // tipo y diseño, si la camiseta tiene más de una
  variantes: { id: string; tipoId: string | null; disenoId: string | null; tallaId: string | null; colorId: string | null }[];
};
export type DatosComprar = {
  camisetas: CamisetaCompra[];
  colores: { id: string; nombre: string; hex: string | null; usos: number }[];
  tallas: { id: string; nombre: string; orden: number }[];
  hay: Record<string, number>; // «variante|punto» → unidades
  puntos: { id: string; nombre: string }[];
  metodos: { id: string; nombre: string; tipo: string }[];
  proveedores: string[];
  efectivo: Record<string, number> | null; // lo que hay en la caja de cada punto, si se puede ver
  hoy: string;
  permisos: { crear: boolean; pagar: boolean; gastos: boolean; tenia: boolean; proveedores: boolean; precios: boolean; aporte: boolean; deshacer: boolean };
};

type Pagina<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;
type FilaVariante = {
  id: string; producto_id: string; tipo_id: string | null; talla_id: string | null; color_id: string | null; diseno_id: string | null;
  precio_venta: number | null; tipos_camiseta: { nombre: string } | null; disenos: { nombre: string } | null;
};

function masComun<T>(lista: T[]): T | null {
  const conteo = new Map<T, number>();
  for (const x of lista) conteo.set(x, (conteo.get(x) ?? 0) + 1);
  return [...conteo.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

// Todo lo que necesita la pantalla «Comprar», con los permisos de quien compra (RLS)
export async function datosComprar(supabase: SupabaseClient, sesion: Sesion): Promise<DatosComprar> {
  const [productos, variantes, existencias, colores, tallas, metodos, proveedores, saldos] = await Promise.all([
    supabase.from("productos").select("id, nombre, se_vende").in("clase", ["terminado", "base"])
      .eq("por_pedido", false).eq("activo", true).order("nombre").limit(1000),
    todasLasFilas<FilaVariante>((a, b) => supabase.from("variantes")
      .select("id, producto_id, tipo_id, talla_id, color_id, diseno_id, precio_venta, tipos_camiseta(nombre), disenos(nombre)")
      .in("clase", ["terminado", "base"]).eq("activo", true).order("id").range(a, b) as unknown as Pagina<FilaVariante>),
    todasLasFilas<{ variante_id: string; bodega_id: string; cantidad: number }>((a, b) => supabase.from("existencias")
      .select("variante_id, bodega_id, cantidad").order("variante_id").order("bodega_id").range(a, b)),
    supabase.from("colores").select("id, nombre, hex").eq("activo", true).order("nombre"),
    supabase.from("tallas").select("id, nombre, orden").eq("activo", true).order("orden"),
    supabase.from("metodos_pago").select("id, nombre, tipo").eq("activo", true).order("nombre"),
    supabase.from("proveedores").select("nombre").eq("activo", true).order("nombre").limit(500),
    tiene(sesion, "caja.ver") ? supabase.rpc("saldos_cuentas") : Promise.resolve({ data: null }),
  ]);
  const usos = new Map<string, number>();
  for (const v of variantes) if (v.color_id) usos.set(v.color_id, (usos.get(v.color_id) ?? 0) + 1);
  const cajas = saldos.data as { tipo: string; bodega_id: string | null; saldo: number }[] | null;

  return {
    camisetas: (productos.data ?? []).map((p) => {
      const suyas = variantes.filter((v) => v.producto_id === p.id);
      const versiones = new Map<string, VersionCamiseta>();
      for (const v of suyas) versiones.set(`${v.tipo_id}|${v.diseno_id}`, {
        tipoId: v.tipo_id, disenoId: v.diseno_id, nombre: [v.disenos?.nombre, v.tipos_camiseta?.nombre].filter(Boolean).join(" · ") || "Sin diseño",
      });
      const precio = masComun(suyas.map((v) => v.precio_venta).filter((x) => x !== null));
      return {
        id: p.id as string, nombre: p.nombre as string, seVende: Boolean(p.se_vende), precio: precio === null ? null : Number(precio),
        versiones: [...versiones.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
        variantes: suyas.map((v) => ({ id: v.id, tipoId: v.tipo_id, disenoId: v.diseno_id, tallaId: v.talla_id, colorId: v.color_id })),
      };
    }),
    colores: (colores.data ?? []).map((c) => ({ id: c.id as string, nombre: c.nombre as string, hex: c.hex as string | null, usos: usos.get(c.id) ?? 0 })),
    tallas: (tallas.data ?? []) as DatosComprar["tallas"],
    hay: Object.fromEntries(existencias.map((e) => [`${e.variante_id}|${e.bodega_id}`, Number(e.cantidad)])),
    puntos: sesion.bodegas.map((b) => ({ id: b.id, nombre: b.nombre })),
    metodos: ((metodos.data ?? []) as DatosComprar["metodos"]).sort((a, b) => Number(b.tipo === "efectivo") - Number(a.tipo === "efectivo")),
    proveedores: [...new Set((proveedores.data ?? []).map((p) => p.nombre as string))].filter((n) => n !== PROVEEDOR_SIN_NOMBRE),
    efectivo: cajas ? Object.fromEntries(cajas.filter((c) => c.tipo === "efectivo" && c.bodega_id).map((c) => [c.bodega_id as string, Number(c.saldo)])) : null,
    hoy: hoyBogota(),
    permisos: {
      crear: tiene(sesion, "catalogo.gestionar"), pagar: tiene(sesion, "compras.pagar"), gastos: tiene(sesion, "gastos.registrar"),
      tenia: tiene(sesion, "inventario.ajustar") && tiene(sesion, "costos.ver"), proveedores: tiene(sesion, "proveedores.gestionar"),
      precios: tiene(sesion, "precios.gestionar"), aporte: tiene(sesion, "caja.gestionar"), deshacer: sesion.esAdministrador,
    },
  };
}

// Las compras necesitan un proveedor; cuando no se escribe a quién se le compró, van a este nombre
export const PROVEEDOR_SIN_NOMBRE = "Sin nombre";
