// Mapa de navegación. Primero lo de todos los días (vender, comprar, inventario), luego lo que se
// revisa y, plegado, lo que casi nunca se toca. Cada usuario ve solo lo que su rol permite.
export type ItemMenu = {
  ruta: string;
  titulo: string;
  icono: string;
  permisos: string[]; // basta uno; vacío = todos
  fase?: number; // fase en la que se construye, para las pantallas aún pendientes
};

export type GrupoMenu = { titulo: string | null; plegado?: boolean; items: ItemMenu[] };

export const MENU: GrupoMenu[] = [
  {
    titulo: null,
    items: [
      { ruta: "/", titulo: "Inicio", icono: "House", permisos: [] },
      { ruta: "/ventas/nueva", titulo: "Vender", icono: "ShoppingBag", permisos: ["ventas.crear"] },
      { ruta: "/compras/nueva", titulo: "Comprar", icono: "ShoppingCart", permisos: ["compras.gestionar"] },
      { ruta: "/inventario", titulo: "Inventario", icono: "Boxes", permisos: ["inventario.ver"] },
    ],
  },
  {
    titulo: "Revisar",
    items: [
      { ruta: "/ventas", titulo: "Ventas hechas", icono: "Receipt", permisos: ["ventas.ver", "ventas.ver_propias", "ventas.crear", "ventas.entregar"] },
      { ruta: "/ventas/pedidos", titulo: "Por entregar", icono: "ClipboardList", permisos: ["ventas.entregar", "ventas.crear"] },
      { ruta: "/compras", titulo: "Compras hechas", icono: "Truck", permisos: ["compras.ver", "compras.gestionar", "compras.recibir"] },
      { ruta: "/caja", titulo: "Caja", icono: "Wallet", permisos: ["caja.ver", "caja.gestionar", "caja.cerrar"] },
      { ruta: "/informes", titulo: "Informes", icono: "ChartColumn", permisos: ["informes.ver", "informes.inventario", "informes.financieros"] },
    ],
  },
  {
    titulo: "Más opciones",
    plegado: true,
    items: [
      { ruta: "/gastos", titulo: "Gastos", icono: "Coins", permisos: ["gastos.ver", "gastos.registrar", "gastos.configurar"] },
      { ruta: "/clientes", titulo: "Clientes", icono: "Users", permisos: ["clientes.ver", "clientes.crear", "clientes.gestionar"] },
      { ruta: "/proveedores", titulo: "Proveedores", icono: "Factory", permisos: ["proveedores.ver", "proveedores.gestionar", "compras.ver"] },
      { ruta: "/productos", titulo: "Productos", icono: "Shirt", permisos: ["catalogo.ver"] },
      { ruta: "/estampado", titulo: "Estampado", icono: "Paintbrush", permisos: ["estampado.ver", "estampado.gestionar"] },
      { ruta: "/usuarios", titulo: "Usuarios", icono: "UserCog", permisos: ["usuarios.gestionar"] },
      { ruta: "/auditoria", titulo: "Auditoría", icono: "History", permisos: ["auditoria.ver"] },
      { ruta: "/configuracion", titulo: "Configuración", icono: "Settings", permisos: ["configuracion.gestionar"] },
    ],
  },
];

export function menuPara(permisos: string[]): GrupoMenu[] {
  return MENU.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.permisos.length === 0 || i.permisos.some((p) => permisos.includes(p))),
  })).filter((g) => g.items.length > 0);
}

export function itemPorRuta(ruta: string): ItemMenu | undefined {
  return MENU.flatMap((g) => g.items).find((i) => i.ruta === ruta);
}

// La sección del menú donde se está: la ruta más específica que coincide
// (en /ventas/nueva es «Vender», no «Ventas hechas»)
export function rutaActiva(grupos: GrupoMenu[], actual: string): string | null {
  const coincide = grupos.flatMap((g) => g.items.map((i) => i.ruta))
    .filter((r) => (r === "/" ? actual === "/" : actual === r || actual.startsWith(`${r}/`)));
  return coincide.sort((a, b) => b.length - a.length)[0] ?? null;
}
