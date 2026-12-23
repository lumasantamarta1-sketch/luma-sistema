// La cuadrícula «camiseta → color → tallas» que comparten Comprar, Inventario y Vender:
// comprar la llena, el inventario la muestra y vender la descuenta.

export type ItemCuadricula = {
  id: string; productoId: string; producto: string;
  tipo: string | null; diseno: string | null;
  color: string | null; colorHex: string | null;
  talla: string | null; tallaOrden: number;
};
export type FilaColor<T> = { clave: string; color: string; hex: string | null; extra: string; tallas: T[] };
export type GrupoCamiseta<T> = { id: string; nombre: string; filas: FilaColor<T>[] };

const comparar = (a: string, b: string) => a.localeCompare(b, "es", { numeric: true });

export function agruparCamisetas<T extends ItemCuadricula>(items: T[]): GrupoCamiseta<T>[] {
  const grupos = new Map<string, GrupoCamiseta<T>>();
  for (const i of items) {
    const g = grupos.get(i.productoId) ?? { id: i.productoId, nombre: i.producto, filas: [] };
    const extra = [i.diseno, i.tipo].filter(Boolean).join(" · ");
    const clave = `${i.color ?? ""}|${extra}`;
    let fila = g.filas.find((f) => f.clave === clave);
    if (!fila) { fila = { clave, color: i.color ?? "", hex: i.colorHex, extra, tallas: [] }; g.filas.push(fila); }
    fila.tallas.push(i);
    grupos.set(i.productoId, g);
  }
  for (const g of grupos.values()) {
    // El diseño y el tipo solo se escriben cuando la camiseta tiene más de uno
    if (new Set(g.filas.map((f) => f.extra)).size === 1) for (const f of g.filas) f.extra = "";
    for (const f of g.filas) f.tallas.sort((a, b) => a.tallaOrden - b.tallaOrden || comparar(a.talla ?? "", b.talla ?? ""));
    g.filas.sort((a, b) => comparar(a.extra, b.extra) || comparar(a.color, b.color));
  }
  return [...grupos.values()].sort((a, b) => comparar(a.nombre, b.nombre));
}

// Las tallas de niño se escriben con números (2, 4, 6…); las de adulto, con letras (S, M, L…)
export const esTallaNino = (nombre: string) => /^\d+$/.test(nombre.trim());

export const sinTildes = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Reparte un total en pesos enteros entre las líneas según sus unidades: la suma siempre da el total
export function repartirTotal(total: number, unidades: number[]): number[] {
  const suma = unidades.reduce((s, u) => s + u, 0);
  if (!suma) return unidades.map(() => 0);
  const exactos = unidades.map((u) => (total * u) / suma);
  const partes = exactos.map(Math.floor);
  let resto = Math.round(total - partes.reduce((s, p) => s + p, 0));
  const orden = exactos.map((e, i) => ({ i, f: e - Math.floor(e) })).sort((a, b) => b.f - a.f);
  for (let k = 0; resto > 0; k = (k + 1) % orden.length, resto--) partes[orden[k].i]++;
  return partes;
}
