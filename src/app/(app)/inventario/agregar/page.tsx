import { redirect } from "next/navigation";

// «Agregar inventario» ahora es parte de «Comprar»: se mantiene la dirección por los enlaces guardados
export default async function AgregarInventario({ searchParams }: { searchParams: Promise<{ producto?: string }> }) {
  const { producto } = await searchParams;
  redirect(`/compras/nueva?tenia=1${producto ? `&camiseta=${encodeURIComponent(producto)}` : ""}`);
}
