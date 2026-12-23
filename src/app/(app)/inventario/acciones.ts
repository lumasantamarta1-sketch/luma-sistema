"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirPermiso, tiene } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { mensajeError } from "@/lib/utilidades";

export type Estado = { error?: string; exito?: string };

function leerLineas(datos: FormData) {
  try {
    const l = JSON.parse(String(datos.get("lineas") ?? "[]"));
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}

export async function solicitarAjuste(_: Estado, datos: FormData): Promise<Estado> {
  await exigirPermiso("inventario.ajustar");
  const lineas = leerLineas(datos);
  if (!lineas.length) return { error: "Agrega al menos un producto con su cantidad." };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("solicitar_ajuste", {
    p_datos: { bodega_id: datos.get("bodega_id"), tipo: datos.get("tipo"), motivo: datos.get("motivo"), lineas },
  });
  if (error) return { error: mensajeError(error) };
  const { data: ajuste } = await supabase.from("ajustes_inventario").select("numero, estado").eq("id", data).maybeSingle();
  revalidatePath("/inventario", "layout");
  return {
    exito: ajuste?.estado === "aprobado"
      ? `Ajuste ${ajuste.numero} aplicado al inventario.`
      : `Ajuste ${ajuste?.numero ?? ""} registrado. Queda pendiente de aprobación.`,
  };
}

export async function resolverAjuste(_: Estado, datos: FormData): Promise<Estado> {
  await exigirPermiso("inventario.aprobar_ajuste");
  const id = z.string().uuid().safeParse(datos.get("id"));
  if (!id.success) return { error: "Ajuste no válido." };
  const aprobar = datos.get("decision") === "aprobar";
  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("resolver_ajuste", {
    p_ajuste: id.data, p_aprobar: aprobar, p_observacion: String(datos.get("observacion") ?? "") || null,
  });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/inventario", "layout");
  return { exito: aprobar ? "Ajuste aprobado y aplicado." : "Ajuste rechazado." };
}

export async function guardarTraslado(_: Estado, datos: FormData): Promise<Estado> {
  await exigirPermiso("traslados.gestionar");
  const lineas = leerLineas(datos);
  if (!lineas.length) return { error: "Agrega al menos un producto con su cantidad." };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("guardar_traslado", {
    p_traslado: null,
    p_datos: { origen_id: datos.get("origen_id"), destino_id: datos.get("destino_id"), observaciones: datos.get("observaciones"), lineas },
  });
  if (error) return { error: mensajeError(error) };
  if (datos.get("enviar") === "on") {
    const { error: e } = await supabase.rpc("enviar_traslado", { p_traslado: data });
    if (e) return { error: `El traslado quedó en borrador: ${mensajeError(e)}` };
  }
  revalidatePath("/inventario", "layout");
  return { exito: datos.get("enviar") === "on" ? "Traslado enviado: las unidades salieron del origen." : "Traslado guardado en borrador." };
}

export async function accionTraslado(_: Estado, datos: FormData): Promise<Estado> {
  await exigirPermiso("traslados.gestionar");
  const id = z.string().uuid().safeParse(datos.get("id"));
  const accion = z.enum(["enviar", "recibir", "anular"]).safeParse(datos.get("accion"));
  if (!id.success || !accion.success) return { error: "Acción no válida." };
  const supabase = await crearClienteServidor();
  const { error } =
    accion.data === "enviar" ? await supabase.rpc("enviar_traslado", { p_traslado: id.data })
    : accion.data === "recibir" ? await supabase.rpc("recibir_traslado", { p_traslado: id.data })
    : await supabase.rpc("anular_traslado", { p_traslado: id.data, p_motivo: String(datos.get("motivo") || "") });
  if (error) return { error: mensajeError(error) };
  revalidatePath("/inventario", "layout");
  return { exito: accion.data === "enviar" ? "Enviado." : accion.data === "recibir" ? "Recibido en el destino." : "Traslado anulado." };
}

// ---------------------------------------------------------------------
// Inventario sencillo: tocar una talla para corregirla y tocar la camiseta para cambiarle
// el precio o el nombre, o quitarla de la lista
// ---------------------------------------------------------------------
export type Respuesta = { error?: string; listo?: string };
const uuid = z.string().uuid();

function refrescarCamisetas() {
  revalidatePath("/inventario", "layout");
  revalidatePath("/productos", "layout");
  revalidatePath("/ventas/nueva");
  revalidatePath("/compras/nueva");
  revalidatePath("/");
}

const esquemaCorregir = z.object({
  variante_id: uuid, bodega_id: uuid,
  hay: z.number({ error: "Escribe cuántas hay." }).int("Las camisetas se cuentan enteras.").nonnegative("Escribe cuántas hay (0 o más).").max(1_000_000),
  habia: z.number().nonnegative(),
  motivo: z.enum(["anotacion", "perdida"]),
});

export async function corregirCantidad(entrada: unknown): Promise<Respuesta> {
  await exigirPermiso("inventario.ajustar");
  const r = esquemaCorregir.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa la cantidad." };
  const v = r.data;
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.rpc("corregir_existencia", {
    p_variante: v.variante_id, p_bodega: v.bodega_id, p_hay: v.hay, p_motivo: v.motivo, p_esperado: v.habia,
  });
  refrescarCamisetas();
  if (error) return { error: mensajeError(error) };
  return { listo: (data as { pendiente?: boolean } | null)?.pendiente
    ? "Quedó pendiente: el administrador debe aprobar la corrección." : `Listo: ahora hay ${v.hay}.` };
}

const esquemaPrecio = z.object({ producto_id: uuid, precio: z.number().nonnegative().max(100_000_000) });
export async function cambiarPrecio(entrada: unknown): Promise<Respuesta> {
  await exigirPermiso("precios.gestionar");
  const r = esquemaPrecio.safeParse(entrada);
  if (!r.success) return { error: "El precio no es válido." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("variantes").update({ precio_venta: r.data.precio })
    .eq("producto_id", r.data.producto_id).or(`precio_venta.is.null,precio_venta.neq.${r.data.precio}`);
  if (error) return { error: mensajeError(error) };
  refrescarCamisetas();
  return { listo: "Listo: el precio cambió en todas las tallas." };
}

const esquemaNombre = z.object({ producto_id: uuid, nombre: z.string().trim().min(2, "Escribe el nombre.").max(80, "El nombre es muy largo.") });
export async function cambiarNombre(entrada: unknown): Promise<Respuesta> {
  await exigirPermiso("catalogo.gestionar");
  const r = esquemaNombre.safeParse(entrada);
  if (!r.success) return { error: r.error.issues[0]?.message ?? "Revisa el nombre." };
  const supabase = await crearClienteServidor();
  const { error } = await supabase.from("productos").update({ nombre: r.data.nombre }).eq("id", r.data.producto_id);
  if (error) return { error: mensajeError(error) };
  refrescarCamisetas();
  return { listo: "Listo: el nombre cambió." };
}

// No se borra: queda inactiva y conserva sus ventas. Si se vuelve a comprar, reaparece.
export async function quitarCamiseta(entrada: unknown): Promise<Respuesta> {
  const sesion = await exigirPermiso("catalogo.gestionar");
  const id = uuid.safeParse(entrada);
  if (!id.success) return { error: "Esa camiseta no existe." };
  if (!tiene(sesion, "inventario.ver")) return { error: "No tienes permiso para esta acción." };
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from("existencias_detalle").select("cantidad").eq("producto_id", id.data);
  const quedan = (data ?? []).reduce((s, e) => s + Number(e.cantidad), 0);
  if (quedan > 0) return { error: `Todavía hay ${quedan}: deja en 0 todas sus tallas antes de quitarla.` };
  const { error } = await supabase.from("productos").update({ activo: false }).eq("id", id.data);
  if (error) return { error: mensajeError(error) };
  refrescarCamisetas();
  return { listo: "Listo: la quitaste de la lista." };
}
