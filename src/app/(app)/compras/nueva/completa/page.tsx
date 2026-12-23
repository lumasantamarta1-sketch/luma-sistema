import type { Metadata } from "next";
import Link from "next/link";
import { exigirPermiso } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { datosFormularioCompra } from "@/lib/compras-datos";
import { Encabezado } from "@/components/ui/tarjeta";
import { FormularioCompra } from "../../formulario-compra";

export const metadata: Metadata = { title: "Compra detallada" };

// Para lo que «Comprar» no cubre: varias camisetas o materiales a la vez, IVA, descuentos, fletes,
// pedidos que llegan después y borradores
export default async function CompraDetallada() {
  const sesion = await exigirPermiso("compras.gestionar");
  const supabase = await crearClienteServidor();
  const datos = await datosFormularioCompra(supabase, sesion);
  return (
    <>
      <Encabezado titulo="Compra detallada" descripcion="Con proveedor, IVA, fletes y pedidos que llegan después."
                  acciones={<Link href="/compras/nueva" className="inline-flex min-h-11 items-center rounded-xl border border-borde bg-white px-4 font-semibold text-morado">Volver a la sencilla</Link>} />
      <FormularioCompra datos={datos} />
    </>
  );
}
