"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { mensajeError } from "@/lib/utilidades";
import { hoyBogota } from "@/lib/ventas";
import { saldoCompra } from "@/lib/compras";
import { repartirTotal } from "@/lib/cuadricula";
import { PROVEEDOR_SIN_NOMBRE } from "@/lib/comprar-datos";
import { claveCombinacion, codigoLibre, crearVariantesFaltantes } from "@/lib/variantes";

// «Comprar» en un paso: crea la camiseta, los colores o las tallas que falten, entra al inventario y
// registra el pago. La clave evita registrar dos veces lo mismo si se toca el botón de nuevo.

const uuid = z.string().uuid();
const fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha no es válida.");
// Para buscar un nombre igual (sin distinguir mayúsculas) sin que % o _ actúen como comodines
const exacto = (t: string) => t.replace(/[\\%_]/g, (c) => `\\${c}`);
type Supabase = Awaited<ReturnType<typeof crearClienteServidor>>;

export type CompraHecha = {
  tipo: "compra" | "ingreso" | "gasto"; id: string; titulo: string; detalle: string[]; unidades: number; total: number;
  saldo: number; aporte: number; pendiente: boolean; camiseta: { id: string; nombre: string; hay: number } | null;
};
export type ResultadoCompra = { error?: string; productoId?: string; hecho?: CompraHecha };

function refrescar() {
  for (const ruta of ["/compras", "/inventario", "/productos", "/gastos", "/caja"]) revalidatePath(ruta, "layout");
  revalidatePath("/ventas/nueva");
  revalidatePath("/");
}

const esquemaCamisetas = z.object({
  producto_id: uuid.nullable(),
  nombre: z.string().trim().max(80, "El nombre de la camiseta es muy largo."),
  tipo_id: uuid.nullable(),
  diseno_id: uuid.nullable(),
  bodega_id: z.string().uuid("Elige a dónde llegan."),
  celdas: z.array(z.object({
    talla_id: uuid, color_id: uuid,
    cantidad: z.number().int("Las camisetas se cuentan enteras.").positive().max(100000),
  })).min(1, "Escribe cuántas camisetas son."),
  costo: z.number().nonnegative("El costo no puede ser negativo.").max(1_000_000_000),
  costo_total: z.boolean(),
  precio: z.number().nonnegative("El precio no puede ser negativo.").max(100_000_000).nullable(),
  cambiar_precio: z.boolean(),
  forma: z.enum(["pague", "debo", "tenia"]),
  metodo_pago_id: uuid.nullable(),
  proveedor: z.string().trim().max(120, "El nombre del proveedor es muy largo."),
  fecha,
  nota: z.string().trim().max(300),
  clave: uuid,
});

type LineaHecha = { cantidad: number; variantes: { tallas: { nombre: string; orden: number } | null; colores: { nombre: string } | null } | null };

// «Negro: S 4 · M 6», tomado de lo que quedó registrado
function resumirLineas(lineas: LineaHecha[]) {
  const porColor = new Map<string, LineaHecha[]>();
  for (const l of lineas) {
    const c = l.variantes?.colores?.nombre ?? "Sin color";
    porColor.set(c, [...(porColor.get(c) ?? []), l]);
  }
  return [...porColor.entries()].map(([color, ls]) => `${color}: ${ls
    .sort((a, b) => (a.variantes?.tallas?.orden ?? 0) - (b.variantes?.tallas?.orden ?? 0))
    .map((l) => `${l.variantes?.tallas?.nombre ?? "única"} ×${Number(l.cantidad)}`).join(" · ")}`);
}

async function plataPropia(supabase: Supabase, tipo: "compra" | "gasto", id: string) {
  const { data } = await supabase.from("movimientos_caja").select("valor").eq("origen", "aporte").eq("documento_tipo", tipo).eq("documento_id", id);
  return (data ?? []).reduce((s, m) => s + Number(m.valor), 0);
}

export async function comprarCamisetas(entrada: unknown): Promise<ResultadoCompra> {
  const sesion = await exigirPermiso("compras.gestionar");
  const r = esquemaCamisetas.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa los datos." };
  const v = r.data;
  if (v.forma === "tenia" && !(tiene(sesion, "inventario.ajustar") && tiene(sesion, "costos.ver"))) return { error: "Tu usuario no puede agregar camisetas sin una compra." };
  if (v.forma === "pague" && !tiene(sesion, "compras.pagar")) return { error: "Tu usuario no registra pagos: marca que quedaste debiendo." };
  if (v.forma === "pague" && !v.metodo_pago_id) return { error: "Elige cómo pagaste." };
  if (v.forma === "debo" && !v.proveedor) return { error: "Escribe a quién le quedaste debiendo." };
  if (v.fecha > hoyBogota()) return { error: "La fecha de la compra no puede ser futura." };
  const punto = sesion.bodegas.find((b) => b.id === v.bodega_id);
  if (!punto) return { error: "No tienes acceso a ese punto." };
  if (new Set(v.celdas.map((c) => `${c.talla_id}|${c.color_id}`)).size !== v.celdas.length) return { error: "Hay una talla y color repetidos." };
  const supabase = await crearClienteServidor();

  // 1. La camiseta: una que ya existe o una nueva (si se alcanzó a crear en un intento anterior, se reutiliza)
  type Producto = { id: string; codigo: string; nombre: string; clase: string; se_vende: boolean; por_pedido: boolean; activo: boolean };
  const campos = "id, codigo, nombre, clase, se_vende, por_pedido, activo";
  let producto: Producto | null = null;
  if (v.producto_id) {
    const { data } = await supabase.from("productos").select(campos).eq("id", v.producto_id).maybeSingle();
    producto = data as Producto | null;
    if (!producto) return { error: "Esa camiseta ya no existe. Recarga la página." };
  } else {
    if (v.nombre.length < 2) return { error: "Escribe el nombre de la camiseta." };
    const { data: igual } = await supabase.from("productos").select(campos).ilike("nombre", exacto(v.nombre)).eq("clase", "terminado")
      .eq("por_pedido", false).order("activo", { ascending: false }).limit(1).maybeSingle();
    if (igual) {
      producto = igual as Producto;
      // Se había quitado de la lista y se vuelve a comprar
      if (!producto.activo && tiene(sesion, "catalogo.gestionar")) await supabase.from("productos").update({ activo: true }).eq("id", producto.id);
    } else {
      if (!tiene(sesion, "catalogo.gestionar")) return { error: "Tu usuario no crea camisetas nuevas." };
      const codigo = await codigoLibre(supabase, "productos", v.nombre, 20);
      const { data, error } = await supabase.from("productos").insert({
        codigo, nombre: v.nombre, clase: "terminado", unidad_medida: "unidad", se_vende: true, por_pedido: false,
      }).select(campos).single();
      if (error) return { error: mensajeError(error) };
      producto = data as Producto;
    }
  }
  if (producto.clase === "material" || producto.por_pedido) return { error: "Esa camiseta no lleva inventario." };
  // Si algo falla después de crear la camiseta, se avisa su id para no crearla otra vez al reintentar
  const conProducto = (error: string): ResultadoCompra => ({ error, productoId: producto.id });

  // 2. Las tallas y los colores que esa camiseta aún no tiene
  const tallasIds = [...new Set(v.celdas.map((c) => c.talla_id))];
  const coloresIds = [...new Set(v.celdas.map((c) => c.color_id))];
  const [{ data: tipo }, { data: diseno }, { data: tallas }, { data: colores }, { data: existentes }] = await Promise.all([
    v.tipo_id ? supabase.from("tipos_camiseta").select("id, nombre").eq("id", v.tipo_id).maybeSingle() : Promise.resolve({ data: null }),
    v.diseno_id ? supabase.from("disenos").select("id, codigo").eq("id", v.diseno_id).maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("tallas").select("id, nombre").in("id", tallasIds),
    supabase.from("colores").select("id, nombre").in("id", coloresIds),
    supabase.from("variantes").select("id, tipo_id, talla_id, color_id, diseno_id, activo").eq("producto_id", producto.id),
  ]);
  if ((tallas ?? []).length !== tallasIds.length || (colores ?? []).length !== coloresIds.length || (v.tipo_id && !tipo) || (v.diseno_id && !diseno)) {
    return conProducto("Una talla o un color ya no existe. Recarga la página.");
  }
  const ya = new Map((existentes ?? []).map((x) => [claveCombinacion(x.tipo_id, x.talla_id, x.color_id, x.diseno_id), x]));
  const claveDe = (c: { talla_id: string; color_id: string }) => claveCombinacion(v.tipo_id, c.talla_id, c.color_id, v.diseno_id);
  const faltan = v.celdas.filter((c) => !ya.has(claveDe(c)));
  if (faltan.length) {
    if (!tiene(sesion, "catalogo.gestionar")) return conProducto("Hay tallas o colores nuevos para esta camiseta y tu usuario no puede crearlos.");
    if (producto.se_vende && v.precio === null) return conProducto("Escribe en cuánto la vendes.");
    const porTalla = new Map((tallas ?? []).map((t) => [t.id, t]));
    const porColor = new Map((colores ?? []).map((c) => [c.id, c]));
    const creadas = await crearVariantesFaltantes(supabase, {
      producto, disenoId: v.diseno_id, codigoDiseno: diseno?.codigo ?? null, precio: v.precio, minimo: 0,
      combinaciones: faltan.map((c) => ({ tipo: tipo ?? null, talla: porTalla.get(c.talla_id)!, color: porColor.get(c.color_id)! })),
    });
    if (creadas.error) return conProducto(creadas.error);
  }
  const apagadas = v.celdas.map((c) => ya.get(claveDe(c))).filter((x) => x && !x.activo).map((x) => x!.id as string);
  if (apagadas.length && tiene(sesion, "catalogo.gestionar")) await supabase.from("variantes").update({ activo: true }).in("id", apagadas);
  if (v.cambiar_precio && v.precio !== null && producto.se_vende && tiene(sesion, "precios.gestionar")) {
    const { error } = await supabase.from("variantes").update({ precio_venta: v.precio })
      .eq("producto_id", producto.id).or(`precio_venta.is.null,precio_venta.neq.${v.precio}`);
    if (error) return conProducto(mensajeError(error));
  }

  // 3. Las líneas con su costo. Si se escribió el total, se reparte sin perder pesos por redondeo.
  const { data: variantes } = await supabase.from("variantes").select("id, tipo_id, talla_id, color_id, diseno_id").eq("producto_id", producto.id);
  const idPor = new Map((variantes ?? []).map((x) => [claveCombinacion(x.tipo_id, x.talla_id, x.color_id, x.diseno_id), x.id as string]));
  const partes = repartirTotal(v.costo, v.celdas.map((c) => c.cantidad));
  const lineas: { variante_id: string; cantidad: number; costo_unitario: number }[] = [];
  for (const [i, c] of v.celdas.entries()) {
    const id = idPor.get(claveDe(c));
    if (!id) return conProducto("No se pudo preparar una de las tallas. Inténtalo de nuevo.");
    lineas.push({ variante_id: id, cantidad: c.cantidad, costo_unitario: v.costo_total ? Math.round((partes[i] / c.cantidad) * 10000) / 10000 : v.costo });
  }

  // 4. Entra al inventario: como compra recibida, o como algo que ya se tenía
  let hecho: CompraHecha;
  const sinPago = { titulo: producto.nombre, aporte: 0, pendiente: false };
  if (v.forma === "tenia") {
    const { data: id, error } = await supabase.rpc("entrada_inventario", {
      p_datos: { bodega_id: v.bodega_id, tipo: "saldo_inicial", motivo: v.nota || `Ya las tenía: ${producto.nombre}`, lineas }, p_clave: v.clave,
    });
    if (error) return conProducto(mensajeError(error));
    const { data } = await supabase.from("ajustes_inventario")
      .select("estado, ajuste_lineas(cantidad, variantes(tallas(nombre, orden), colores(nombre)))").eq("id", id).maybeSingle();
    const ls = (data?.ajuste_lineas ?? []) as unknown as LineaHecha[];
    hecho = { ...sinPago, tipo: "ingreso", id: String(id), detalle: resumirLineas(ls), unidades: ls.reduce((s, l) => s + Number(l.cantidad), 0),
              total: 0, saldo: 0, pendiente: data?.estado === "pendiente", camiseta: null };
  } else {
    const nombreProveedor = v.proveedor || PROVEEDOR_SIN_NOMBRE;
    const { data: igual } = await supabase.from("proveedores").select("id").ilike("nombre", exacto(nombreProveedor)).eq("activo", true).limit(1).maybeSingle();
    let proveedorId = igual?.id as string | undefined;
    if (!proveedorId) {
      if (!tiene(sesion, "proveedores.gestionar")) return conProducto("Tu usuario no crea proveedores: escribe uno que ya exista.");
      const { data, error } = await supabase.from("proveedores").insert({ nombre: nombreProveedor }).select("id").single();
      if (error) return conProducto(mensajeError(error));
      proveedorId = data.id as string;
    }
    const { data: id, error } = await supabase.rpc("compra_recibida", {
      p_datos: {
        proveedor_id: proveedorId, bodega_id: v.bodega_id, fecha: v.fecha, forma_pago: v.forma === "pague" ? "Contado" : "Crédito",
        observaciones: v.nota || null, lineas: lineas.map((l) => ({ ...l, descuento: 0, impuesto_pct: 0 })), costos_adicionales: [],
      },
      p_clave: v.clave,
      p_pago: v.forma === "pague" ? { metodo_pago_id: v.metodo_pago_id, completar: true } : null,
    });
    if (error) return conProducto(mensajeError(error));
    const { data } = await supabase.from("compras")
      .select("estado, total, pagos_compra(tipo, valor), devoluciones_proveedor(valor_total), compra_lineas(cantidad, variantes(tallas(nombre, orden), colores(nombre)))")
      .eq("id", id).maybeSingle();
    const ls = (data?.compra_lineas ?? []) as unknown as LineaHecha[];
    hecho = { ...sinPago, tipo: "compra", id: String(id), detalle: resumirLineas(ls), unidades: ls.reduce((s, l) => s + Number(l.cantidad), 0),
              total: Number(data?.total ?? 0), saldo: data ? saldoCompra(data as Parameters<typeof saldoCompra>[0]) : 0,
              aporte: await plataPropia(supabase, "compra", String(id)), camiseta: null };
  }
  const { data: ahora } = await supabase.from("existencias_detalle").select("cantidad").eq("producto_id", producto.id).eq("bodega_id", v.bodega_id);
  hecho.camiseta = { id: producto.id, nombre: producto.nombre, hay: (ahora ?? []).reduce((s, e) => s + Number(e.cantidad), 0) };
  refrescar();
  return { hecho };
}

// ---------------------------------------------------------------------
// DTF, insumos, bolsas, transporte…: no son camisetas, así que se registran como gasto
// ---------------------------------------------------------------------
const OTRAS: Record<string, { categoria: string; nombre: string }> = {
  dtf: { categoria: "DTF, tintas e insumos", nombre: "DTF" },
  insumos: { categoria: "DTF, tintas e insumos", nombre: "Tinta e insumos" },
  empaques: { categoria: "Empaques", nombre: "Bolsas y empaques" },
  transporte: { categoria: "Transporte", nombre: "Transporte o envío" },
  otra: { categoria: "Otros gastos", nombre: "" },
};
const esquemaOtra = z.object({
  que: z.enum(["dtf", "insumos", "empaques", "transporte", "otra"], "Elige qué compraste."),
  detalle: z.string().trim().max(200, "El detalle es muy largo."),
  valor: z.number().positive("Escribe cuánto pagaste.").max(1_000_000_000),
  bodega_id: z.string().uuid("Elige el punto."),
  forma: z.enum(["pague", "debo"]),
  metodo_pago_id: uuid.nullable(),
  proveedor: z.string().trim().max(120),
  fecha,
  clave: uuid,
});

export async function comprarOtraCosa(entrada: unknown): Promise<ResultadoCompra> {
  const sesion = await exigirPermiso("gastos.registrar");
  const r = esquemaOtra.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa los datos." };
  const v = r.data;
  const { categoria, nombre } = OTRAS[v.que];
  const descripcion = [nombre, v.detalle].filter(Boolean).join(": ");
  if (!descripcion) return { error: "Escribe qué compraste." };
  if (v.forma === "pague" && !v.metodo_pago_id) return { error: "Elige cómo pagaste." };
  if (v.forma === "debo" && !v.proveedor) return { error: "Escribe a quién le quedaste debiendo." };
  if (v.fecha > hoyBogota()) return { error: "La fecha no puede ser futura." };
  if (!sesion.bodegas.some((b) => b.id === v.bodega_id)) return { error: "No tienes acceso a ese punto." };
  const supabase = await crearClienteServidor();
  const { data: categorias } = await supabase.from("categorias_gasto").select("id, nombre").eq("tipo", "operativo").eq("activo", true).order("nombre");
  const cual = (categorias ?? []).find((c) => c.nombre === categoria) ?? (categorias ?? []).find((c) => c.nombre === "Otros gastos") ?? categorias?.[0];
  if (!cual) return { error: "No hay categorías de gasto activas: activa una en Gastos." };
  const { data: id, error } = await supabase.rpc("gasto_facil", {
    p_datos: {
      fecha: v.fecha, categoria_id: cual.id, descripcion, valor: v.valor, bodega_id: v.bodega_id, beneficiario: v.proveedor || null,
      pagado: v.forma === "pague", metodo_pago_id: v.forma === "pague" ? v.metodo_pago_id : null, clave: v.clave,
    },
  });
  if (error) return { error: mensajeError(error) };
  const { data: g } = await supabase.from("gastos").select("descripcion, valor, estado").eq("id", id).maybeSingle();
  refrescar();
  return { hecho: {
    tipo: "gasto", id: String(id), titulo: g?.descripcion ?? descripcion, detalle: [], unidades: 0, total: Number(g?.valor ?? v.valor),
    saldo: g?.estado === "pendiente" ? Number(g.valor) : 0, aporte: await plataPropia(supabase, "gasto", String(id)), pendiente: false, camiseta: null,
  } };
}

// Agregar una talla o un color sin salir de la pantalla
const esquemaOpcion = z.object({
  tabla: z.enum(["tallas", "colores"]),
  nombre: z.string().trim().min(1, "Escribe el nombre.").max(40, "El nombre es muy largo."),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable(),
});
export type OpcionNueva = { id: string; nombre: string; hex: string | null; orden: number };

export async function crearOpcion(entrada: unknown): Promise<{ error?: string; opcion?: OpcionNueva }> {
  await exigirPermiso("catalogo.gestionar");
  const r = esquemaOpcion.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa el nombre." };
  const supabase = await crearClienteServidor();
  const { tabla } = r.data;
  const nombre = tabla === "tallas" ? r.data.nombre.toUpperCase() : r.data.nombre.charAt(0).toUpperCase() + r.data.nombre.slice(1);
  const { data: igual } = await supabase.from(tabla).select("*").ilike("nombre", exacto(nombre)).limit(1).maybeSingle();
  if (igual) {
    if (!igual.activo) await supabase.from(tabla).update({ activo: true }).eq("id", igual.id);
    return { opcion: { id: igual.id, nombre: igual.nombre, hex: igual.hex ?? null, orden: Number(igual.orden ?? 0) } };
  }
  const fila: Record<string, unknown> = { nombre };
  if (tabla === "tallas") {
    const { data: ultima } = await supabase.from("tallas").select("orden").order("orden", { ascending: false }).limit(1).maybeSingle();
    // Las de número (de niño) van en su orden, antes que las de letras
    fila.orden = /^\d+$/.test(nombre) ? Math.min(Number(nombre) * 5 - 90, -1) : Number(ultima?.orden ?? 0) + 10;
  } else fila.hex = r.data.hex;
  const { data, error } = await supabase.from(tabla).insert(fila).select("*").single();
  if (error) return { error: mensajeError(error) };
  revalidatePath("/productos", "layout");
  return { opcion: { id: data.id, nombre: data.nombre, hex: data.hex ?? null, orden: Number(data.orden ?? 0) } };
}
