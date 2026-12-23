"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirSesion } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { mensajeError } from "@/lib/utilidades";

// Deshacer algo que se registró por error. La base de datos verifica el permiso y lo hace todo en
// una sola transacción: vuelve el inventario, vuelve el dinero y el registro queda anulado.
const esquema = z.object({ tipo: z.enum(["venta", "compra", "ingreso", "gasto"]), id: z.string().uuid() });

export async function deshacer(entrada: unknown): Promise<{ error?: string; listo?: boolean }> {
  await exigirSesion();
  const r = esquema.safeParse(entrada);
  if (!r.success) return { error: "No se encontró lo que quieres deshacer." };
  const { tipo, id } = r.data;
  const supabase = await crearClienteServidor();
  const { error } =
    tipo === "venta" ? await supabase.rpc("deshacer_venta", { p_venta: id })
    : tipo === "compra" ? await supabase.rpc("deshacer_compra", { p_compra: id })
    : tipo === "ingreso" ? await supabase.rpc("deshacer_ingreso", { p_ajuste: id })
    : await supabase.rpc("deshacer_gasto", { p_gasto: id });
  if (error) return { error: mensajeError(error) };
  for (const ruta of ["/ventas", "/compras", "/inventario", "/gastos", "/caja", "/informes"]) revalidatePath(ruta, "layout");
  revalidatePath("/");
  return { listo: true };
}
