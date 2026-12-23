// Vender en el mostrador con promociones y camisetas por pedido. Corre al final, sobre la base que dejan las otras pruebas.
import { iniciar } from "./ayudas.mjs";

const t = await iniciar("e2e-venta-rapida");
const { p, ok, foto, texto, falla, ir, incluye, esperarTexto, llenar, clic, ingresar } = t;
const casillaDe = (sku) => `button[data-sku="${sku}"]`;
const campo = (inicio) => `input[aria-label^="${inicio}"]`;
const hay = (sku) => p.$eval(casillaDe(sku), (b) => Number(b.innerText.match(/hay (\d+)/)?.[1] ?? 0)).catch(() => null);
const tocar = async (sku) => {
  const hecho = await p.evaluate((s) => { const b = document.querySelector(s); b?.click(); return Boolean(b); }, casillaDe(sku));
  if (!hecho) await falla(`no está la camiseta ${sku}`);
};

await ingresar("vendedora@luma.local", "vendedora-456");
await ir("/ventas/nueva");
await esperarTexto("Toca la talla que se lleva");
const antes = await hay("NAV-CR-M-BLA");
if (!antes) await falla("NAV-CR-M-BLA debía tener unidades disponibles en el punto de la vendedora");
await foto("elegir");

// 1. Un toque, promoción aplicada sola, efectivo con vueltas y entrega inmediata
await tocar("NAV-CR-M-BLA");
await incluye("1 camiseta", "$ 40.500");
await clic("Cobrar");
await incluye("¿Cómo paga?", "Navidad 10 %", "Ahorra $ 4.500");
await clic("Efectivo");
await clic("$ 50.000");
await incluye("Devuelve", "$ 9.500");
await foto("cobrar-efectivo");
await clic("Registrar venta");
await esperarTexto("¡Venta registrada!", 30000);
await incluye("Devuelve al cliente", "$ 9.500", "Ya se descontó del inventario");
const numero = (await texto()).match(/V-\d{5}/)?.[0];
if (!numero) await falla("debía mostrar el número de la venta");
await foto("lista");
await clic("Otra venta");
await esperarTexto("Toca la talla que se lleva");
const despues = await hay("NAV-CR-M-BLA");
if (despues !== antes - 1) await falla(`debían quedar ${antes - 1} y se ven ${despues}`);
ok(`venta ${numero}: un toque, promoción sola, efectivo con vueltas de $ 9.500 y entregada; quedan ${despues}`);

// 2. No deja llevar más de las que hay; se quita con el menos
for (let i = 0; i < despues; i++) await tocar("NAV-CR-M-BLA");
await tocar("NAV-CR-M-BLA");
await esperarTexto("Ya llevas todas las que hay");
for (let i = 0; i < despues; i++) await clic("Quitar una Camiseta Navidad Blanco, talla M");
await esperarTexto("Toca la talla que se lleva");
ok("no deja llevar más de las que hay, y el menos las quita");

// 3. Camiseta por pedido con abono por Nequi, a nombre de un cliente que ya existe
const skuPer = await p.evaluate(() => document.querySelector("button[data-sku^='PER-']")?.dataset.sku);
if (!skuPer) await falla("no apareció la camiseta personalizada");
await tocar(skuPer);
await clic("Cobrar");
await llenar(campo("Estampado de"), "ANA 7");
await clic("Paga una parte");
await llenar(campo("Valor del abono"), 30000);
await incluye("Queda debiendo $ 30.000");
await clic("Nequi");
await llenar(campo("Número del comprobante"), "NQ-123");
await incluye("Escribe a nombre de quién queda.");
await llenar(campo("Nombre del cliente"), "Ana");
await clic("Ana Gómez");
if (!(await p.$('button[aria-label="Cambiar cliente"]'))) await falla("debía quedar elegido el cliente Ana Gómez");
await foto("cobrar-abono");
await clic("Registrar venta");
await esperarTexto("¡Venta registrada!", 30000);
await incluye("Primero hay que estamparla", "a nombre de Ana Gómez", "$ 30.000");
const pedido = (await texto()).match(/V-\d{5}/)?.[0];
ok(`pedido ${pedido}: «ANA 7» por estampar, abono de $ 30.000 por Nequi, cliente elegido de la lista`);

// 4. Separada sin pagar nada, con un cliente nuevo (se crea solo)
await clic("Otra venta");
await tocar(skuPer);
await clic("Cobrar");
await clic("Paga una parte");
await clic("Nada por ahora");
await llenar(campo("Nombre del cliente"), "Rosa Prueba Mostrador");
await llenar(campo("Teléfono del cliente"), "300 999 8877");
await clic("Registrar venta");
await esperarTexto("¡Venta registrada!", 30000);
await incluye("a nombre de Rosa Prueba Mostrador", "$ 60.000");
await ir("/clientes?q=Rosa");
await esperarTexto("Rosa Prueba Mostrador");
ok("separada sin pago: el cliente nuevo quedó creado con su celular");

// 5. Sus ventas aparecen en la lista; el formulario detallado sigue disponible
await ir("/ventas");
await esperarTexto(numero);
await ir("/ventas/nueva");
if (!(await p.$('a[href="/ventas/nueva/completa"]'))) await falla("debía ofrecer la venta detallada");
await ir("/ventas/nueva/completa");
await esperarTexto("Con existencias en este punto");
ok("la venta está en la lista y la venta detallada sigue disponible");
await t.terminar();
