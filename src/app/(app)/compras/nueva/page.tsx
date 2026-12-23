import type { Metadata } from "next";
import Link from "next/link";
import { exigirPermiso } from "@/lib/sesion";
import { crearClienteServidor } from "@/lib/supabase/server";
import { datosComprar } from "@/lib/comprar-datos";
import { Aviso } from "@/components/ui/aviso";
import { Comprar } from "../comprar";

export const metadata: Metadata = { title: "Comprar" };

// Registrar una compra en una sola pantalla. También sirve para cargar las camisetas que ya se tenían.
export default async function NuevaCompra({ searchParams }: { searchParams: Promise<{ camiseta?: string; tenia?: string; otra?: string }> }) {
  const sesion = await exigirPermiso("compras.gestionar");
  const { camiseta, tenia, otra } = await searchParams;
  const supabase = await crearClienteServidor();
  const datos = await datosComprar(supabase, sesion);
  return (
    <>
      <div className="mx-auto mb-4 max-w-3xl">
        <h1 className="font-titulo text-2xl font-semibold text-morado sm:text-3xl">Comprar</h1>
        <p className="text-suave">Anota lo que compraste. Las camisetas entran solas al inventario.</p>
      </div>
      {!datos.puntos.length
        ? <Aviso tipo="info">Primero crea tu punto de venta en <Link href="/configuracion" className="font-bold underline">Configuración</Link>.</Aviso>
        : <Comprar datos={datos} inicio={{ productoId: camiseta ?? null, tenia: tenia === "1", otra: otra === "1" }} />}
      <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-suave">
        <Link href="/compras" className="font-semibold text-morado underline">Ver lo que has comprado</Link>
        {" · "}
        <Link href="/compras/nueva/completa" className="font-semibold text-morado underline">Compra detallada (IVA, fletes, pedidos)</Link>
      </p>
    </>
  );
}
