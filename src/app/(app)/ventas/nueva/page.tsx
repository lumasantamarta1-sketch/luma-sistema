import type { Metadata } from "next";
import Link from "next/link";
import { exigirPermiso } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { datosFormularioVenta } from "@/lib/ventas-datos";
import { VentaRapida } from "../venta-rapida";

export const metadata: Metadata = { title: "Vender" };

// Venta de mostrador en tres pasos, pensada para quien no ha recibido capacitación
export default async function NuevaVenta() {
  const sesion = await exigirPermiso("ventas.crear");
  const supabase = await crearClienteServidor();
  const datos = await datosFormularioVenta(supabase, sesion);
  return (
    <>
      <h1 className="mb-3 font-titulo text-2xl font-semibold text-morado sm:text-3xl">Vender</h1>
      <VentaRapida datos={datos} />
      <p className="mt-6 text-center text-sm text-suave">
        <Link href="/ventas" className="font-semibold text-morado underline">Ver las ventas</Link>
        {" · "}
        <Link href="/ventas/nueva/completa" className="font-semibold text-morado underline">Cotización o venta detallada</Link>
      </p>
    </>
  );
}
