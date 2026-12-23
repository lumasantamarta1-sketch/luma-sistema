// Uso sencillo, de cero y en el celular, como lo haría el dueño sin que nadie le explique: crea su punto, compra
// camisetas y DTF, corrige el inventario, vende (con vueltas, con abono para recoger después, con otro precio) y
// deshace lo que registró mal. Al final, lo que pueden y no pueden hacer la vendedora y el encargado de inventario.
// Corre sobre la base limpia (reiniciar.sh); no necesita los otros recorridos.
import { iniciar } from "./ayudas.mjs";

const t = await iniciar("e2e-sencillo");
const { p, ok, foto, falla, ir, texto, incluye, noIncluye, llenar, elegir, clic, clicHacia, esperarTexto, ingresar } = t;
const celular = () => p.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
await celular();
const talla = (color, n) => `input[aria-label="${color}, talla ${n}"]`;
const campo = (etiqueta) => `input[aria-label="${etiqueta}"]`;
const guardar = async (esperado) => { await clic("Guardar"); await esperarTexto(esperado); };
const tocar = async (final) => {
  const hecho = await p.evaluate((x) => { const b = document.querySelector(`[data-sku$="${x}"]`); b?.click(); return Boolean(b); }, final);
  if (!hecho) await falla(`no está para vender ${final}`);
};
const abrirDeLaLista = (x) => p.evaluate((y) => [...document.querySelectorAll("main a")].find((a) => a.innerText.includes(y)).click(), x);

// 0. Primer ingreso y punto de venta
await ir("/ingresar");
await llenar("input[name=correo]", "admin@luma.local"); await llenar("input[name=clave]", "clave-prueba-123");
await clicHacia("Ingresar", "^/cambiar-clave$");
await llenar("input[name=clave]", "nueva-clave-456"); await llenar("input[name=confirmacion]", "nueva-clave-456");
await clicHacia("Guardar contraseña", "^/$");
await esperarTexto("Siguiente paso");
await ir("/compras/nueva"); await incluye("Primero crea tu punto de venta");
await ir("/configuracion");
await llenar("#nuevo-punto input[name=codigo]", "OCE"); await llenar("#nuevo-punto input[name=nombre]", "OCEAN MALL");
await clic("Crear punto"); await esperarTexto("«OCEAN MALL» creado");
await ir("/");
await incluye("Vender", "Comprar", "Inventario", "Todavía no hay ventas hoy");
await foto("inicio-vacio");
ok("de cero: crea su punto y el inicio muestra Vender, Comprar e Inventario");

// 1. Sin camisetas, cada pantalla dice por dónde empezar
await ir("/ventas/nueva"); await incluye("Todavía no hay camisetas para vender", "Agregar camisetas");
await ir("/inventario"); await incluye("Todavía no hay camisetas", "Anotar una compra", "Agregar las que ya tengo"); await foto("inventario-vacio");
ok("sin camisetas, cada pantalla dice por dónde empezar");

// 2. Camisetas negras de niño a $ 15.200 cada una, en efectivo y con la caja vacía
await ir("/compras/nueva"); await foto("comprar-inicio");
await llenar(campo("Nombre de la camiseta"), "Camiseta niño");
await clic("Color Negro");
await esperarTexto("¿Cuántas de cada talla?");
if (!(await p.$(talla("Negro", "10")))) await falla("«Camiseta niño» debía abrir con las tallas de niño");
await llenar(talla("Negro", "10"), 4); await llenar(talla("Negro", "12"), 3);
await llenar(campo("Costo de cada una"), "15.200");
await incluye("7 × $ 15.200 = $ 106.400");
await llenar(campo("Precio de venta"), 35000);
await incluye("Te quedan $ 19.800 por camiseta");
await clic("Efectivo"); await incluye("se anotan como plata que pusiste tú");
await foto("comprar-lleno");
await guardar("¡Ya están en el inventario!");
await incluye("7 camisetas de Camiseta niño", "$ 106.400", "Negro: 10 ×4 · 12 ×3", "pusiste $ 106.400 de tu plata", "Ahora tienes 7");
await foto("comprar-listo");
ok("compra de 7 camisetas nuevas en una sola pantalla; «15.200» son quince mil y la caja vacía no la frena");

// 3. Otra compra: la misma camiseta en dos colores, por un total y pagada con Nequi
await clic("Registrar otra compra");
await clic("Camiseta niño"); await clic("Color Negro"); await clic("Color Blanco");
await llenar(talla("Negro", "10"), 1); await llenar(talla("Blanco", "8"), 2);
await incluye("hay 4");
await clic("Todas juntas"); await llenar(campo("Costo de todas"), 50000);
await incluye("Cada una sale a $ 16.667");
await clic("Nequi");
await guardar("¡Ya están en el inventario!");
await incluye("$ 50.000", "Negro: 10 ×1", "Blanco: 8 ×2", "Ahora tienes 10");
ok("segunda compra: dos colores a la vez y el costo total repartido ($ 50.000 exactos)");

// 4. DTF y otras cosas
await clic("Registrar otra compra"); await clic("DTF y otras cosas"); await clic("DTF");
await llenar(campo("Detalle"), "2 metros"); await llenar(campo("Cuánto pagaste"), 16000); await clic("Transferencia");
await foto("comprar-dtf");
await guardar("¡Quedó guardado!"); await incluye("DTF: 2 metros", "$ 16.000");
ok("el DTF se anota en la misma pantalla");

// 5. Inventario: se toca una talla para corregirla y los tres puntos para cambiar el precio
await ir("/inventario");
await incluye("Tienes 10 camisetas", "Camiseta niño", "$ 35.000"); await foto("inventario");
await clic("Camiseta niño, Negro, talla 12: hay 3. Corregir"); await esperarTexto("¿Cuántas hay de verdad?");
await clic("Una menos"); await esperarTexto("¿Qué pasó con la que falta?"); await foto("inventario-corregir");
await clic("Se dañaron o se perdieron"); await clic("Guardar", "dialog"); await esperarTexto("Listo: ahora hay 2.");
await incluye("Tienes 9 camisetas");
await clic("Cambiar precio o nombre de Camiseta niño"); await esperarTexto("¿En cuánto la vendes?");
await llenar(`dialog ${campo("Precio de venta")}`, 38000); await foto("inventario-precio");
await clic("Guardar", "dialog"); await esperarTexto("el precio cambió"); await incluye("$ 38.000");
ok("inventario: una dañada baja la cantidad y el precio cambia en todas las tallas");

// 6. Venta de mostrador: tocar, cómo paga, vueltas
await ir("/ventas/nueva"); await incluye("Toca la talla que se lleva");
await tocar("-10-NEG"); await tocar("-8-BLA");
await incluye("2 camisetas", "$ 76.000"); await foto("vender-elegir");
await clic("Cobrar"); await incluye("¿Cómo paga?", "Elige cómo paga.");
await clic("Efectivo"); await clic("$ 100.000"); await incluye("Devuelve", "$ 24.000"); await foto("vender-cobrar");
await clic("Registrar venta"); await esperarTexto("¡Venta registrada!");
await incluye("Devuelve al cliente", "$ 24.000", "Ya se descontó del inventario"); await foto("vender-listo");
ok("venta de mostrador: tocar, efectivo, vueltas y listo");

// 7. Deshacer esa venta
await clic("Me equivoqué, deshacer"); await esperarTexto("¿Lo deshago?"); await foto("vender-deshacer");
await clic("Sí, deshacer"); await esperarTexto("Venta deshecha");
await ir("/inventario"); await incluye("Tienes 9 camisetas");
await ir("/"); await incluye("Todavía no hay ventas hoy");
ok("deshacer la venta devuelve las camisetas y borra lo vendido del día");

// 8. Encargo: otro precio, estampado, abono y la recoge después
await ir("/ventas/nueva"); await tocar("-10-NEG"); await clic("Cobrar");
await clic("Cambiar el precio de Camiseta niño 10 · Negro"); await llenar(campo("Precio de Camiseta niño 10 · Negro"), 40000);
await llenar(campo("Estampado de Camiseta niño 10 · Negro"), "Dinosaurio con el nombre Samuel");
await clic("Paga una parte"); await llenar(campo("Valor del abono"), 15000); await incluye("Queda debiendo $ 25.000");
await clic("Nequi"); await clic("La recoge después"); await incluye("Escribe a nombre de quién queda.");
await llenar(campo("Nombre del cliente"), "Ana Gómez"); await llenar(campo("Teléfono del cliente"), "3001234567");
await foto("vender-encargo");
await clic("Registrar venta"); await esperarTexto("¡Venta registrada!"); await incluye("a nombre de Ana Gómez", "debe $ 25.000");
await ir("/"); await incluye("1 pedido por entregar", "Los pedidos se suman cuando los entregas"); await foto("inicio-con-datos");
await ir("/inventario"); await incluye("1 por entregar");
await ir("/ventas/pedidos"); await incluye("Ana Gómez", "Dinosaurio con el nombre Samuel", "Falta pagar $ 25.000"); await foto("por-entregar");
await clic("Efectivo"); await clic("Cobrar y entregar"); await esperarTexto("Venta entregada"); await incluye("No hay pedidos pendientes");
ok("encargo con abono: queda por entregar y, al recogerlo, se cobra el resto y se entrega en un toque");

// 9. Listas: lo vendido y lo comprado, en palabras
await ir("/ventas"); await incluye("Hoy", "Camiseta niño, Negro 10", "Ana Gómez", "$ 40.000", "Anulada"); await foto("ventas");
await ir("/compras"); await incluye("7 × Camiseta niño (Negro)", "3 × Camiseta niño", "DTF: 2 metros", "$ 106.400"); await foto("compras");
ok("las listas de ventas y compras se leen sin códigos");

// 10. Deshacer una compra: avisa si ya se vendió parte y, si no, la revierte
await abrirDeLaLista("7 × Camiseta niño"); await esperarTexto("Pagado"); await foto("compra-detalle");
await clic("Me equivoqué, deshacer"); await clic("Sí, deshacer"); await esperarTexto("No se puede deshacer");
await ir("/compras"); await abrirDeLaLista("3 × Camiseta niño"); await esperarTexto("Pagado");
await clic("Me equivoqué, deshacer"); await clic("Sí, deshacer"); await esperarTexto("quedó deshecho");
await ir("/inventario"); await incluye("Tienes 5 camisetas");
ok("deshacer una compra: avisa si ya se vendió parte y, si no, salen las camisetas y vuelve la plata");

// 11. Las que ya tenía, sin mover plata
await ir("/compras/nueva?tenia=1"); await clic("Nueva"); await llenar(campo("Nombre de la camiseta"), "Camiseta adulto"); await clic("Color Blanco");
await llenar(talla("Blanco", "M"), 6); await llenar(campo("Costo de cada una"), 14000); await llenar(campo("Precio de venta"), 40000);
await incluye("no sale plata de ninguna cuenta");
await guardar("¡Ya están en el inventario!"); await noIncluye("$ 84.000");
ok("las que ya tenía entran sin registrar un pago");

// 12. Una talla que no existe y una compra fiada; después se paga
await ir("/inventario"); await clic("Camiseta adulto, Blanco, talla M: hay 6. Corregir");
await p.evaluate(() => [...document.querySelectorAll("dialog a")].find((a) => a.innerText.includes("Compré más")).click());
await esperarTexto("¿De qué color?"); await clic("Color Blanco"); await clic("Otra talla");
await llenar(campo("Otra talla"), "3xl"); await clic("Agregar");
await p.waitForSelector(talla("Blanco", "3XL"), { timeout: 10000 }).catch(() => falla("no apareció la talla 3XL"));
await llenar(talla("Blanco", "3XL"), 2); await llenar(campo("Costo de cada una"), 14000);
await clic("Quedé debiendo"); await incluye("Escribe a quién le quedaste debiendo."); await llenar(campo("Proveedor"), "Textiles Caribe");
await guardar("¡Ya están en el inventario!"); await incluye("Quedaste debiendo $ 28.000", "Ahora tienes 8");
await ir("/"); await incluye("Debes $ 28.000");
await ir("/compras?ver=por_pagar"); await incluye("Debes $ 28.000", "Textiles Caribe"); await abrirDeLaLista("2 × Camiseta adulto");
await esperarTexto("Pagar al proveedor"); await elegir("#cuenta-pago", "Cuenta bancaria"); await clic("Registrar pago"); await esperarTexto("Pago al proveedor registrado");
await ir("/compras?ver=por_pagar"); await incluye("No debes nada.");
ok("talla nueva sin salir de la pantalla; compra fiada que aparece en «Por pagar» y se paga después");

// 13. Quitar algo que se creó de prueba: se deja en 0 y sale de la lista, sin contar como pérdida
await ir("/compras/nueva?tenia=1"); await clic("Nueva"); await llenar(campo("Nombre de la camiseta"), "Camiseta de prueba"); await clic("Color Rojo");
await llenar(talla("Rojo", "S"), 5); await llenar(campo("Costo de cada una"), 9000); await llenar(campo("Precio de venta"), 20000); await guardar("¡Ya están en el inventario!");
await ir("/inventario"); await clic("Camiseta de prueba, Rojo, talla S: hay 5. Corregir"); await llenar(campo("Cuántas hay"), 0);
await clic("Nunca estuvieron: se anotó mal"); await clic("Guardar", "dialog"); await esperarTexto("Listo: ahora hay 0.");
await clic("Cambiar precio o nombre de Camiseta de prueba"); await incluye("Quitar de la lista"); await clic("Quitar de la lista");
await incluye("Sus ventas anteriores se conservan"); await clic("Sí, quitar"); await esperarTexto("la quitaste de la lista");
await noIncluye("Camiseta de prueba");
await ir("/"); await incluye("Camisetas dañadas o perdidas", "− $ 15.200"); await noIncluye("60.200"); await foto("inicio-final");
await ir("/ventas/nueva"); await noIncluye("Camiseta de prueba");
ok("lo de prueba se deja en 0 y se quita de la lista; corregir una anotación no cuenta como pérdida");

// 14. La vendedora vende, pero no compra, no corrige y no deshace
const crearUsuario = async (nombre, correo, rol) => {
  await ir("/usuarios");
  await llenar("#nuevo-usuario input[name=nombre]", nombre); await llenar("#nuevo-usuario input[name=correo]", correo); await llenar("#nuevo-usuario input[name=clave]", "temporal-789");
  await elegir("#nuevo-usuario select[name=rol_id]", rol);
  await p.evaluate(() => { const l = [...document.querySelectorAll("#nuevo-usuario label")].find((e) => e.innerText.trim() === "OCEAN MALL"); l?.querySelector("input")?.click(); });
  await clic("Crear usuario"); await esperarTexto("ya puede ingresar");
};
const primerIngreso = async (correo) => {
  await ingresar(correo, "temporal-789");
  await llenar("input[name=clave]", "propia-456789"); await llenar("input[name=confirmacion]", "propia-456789"); await clicHacia("Guardar contraseña", "^/$");
};
await crearUsuario("Vendedora Prueba", "vendedora@luma.local", "Vendedor");
await crearUsuario("Bodega Prueba", "bodega@luma.local", "Encargado de inventario");
await primerIngreso("vendedora@luma.local");
await incluye("Hoy has vendido"); await noIncluye("Este mes", "Vas perdiendo", "Te queda");
if (await p.$('a[href="/compras/nueva"]')) await falla("la vendedora no debía ver «Comprar»");
await foto("vendedora-inicio");
await ir("/compras/nueva"); if (!p.url().endsWith("/sin-permiso")) await falla("la vendedora no debía entrar a Comprar");
await ir("/inventario"); await incluye("Camiseta adulto"); await noIncluye("corrígela");
if (await p.$('button[aria-label$="Corregir"]')) await falla("la vendedora no debía poder corregir cantidades");
await ir("/ventas/nueva"); await tocar("-M-BLA"); await clic("Cobrar");
if (await p.$('button[aria-label^="Cambiar el precio"]')) await falla("la vendedora no debía cambiar precios");
await clic("Nequi"); await clic("Registrar venta"); await esperarTexto("¡Venta registrada!");
await incluye("El administrador la puede deshacer"); await noIncluye("Me equivoqué");
await ir("/"); await incluye("$ 40.000", "1 camiseta en 1 venta");
ok("la vendedora vende y ve lo suyo; no compra, no corrige, no cambia precios y no deshace");

// 15. El encargado de inventario corrige, pero lo aprueba el administrador
await primerIngreso("bodega@luma.local");
await ir("/inventario"); await clic("Camiseta adulto, Blanco, talla M: hay 5. Corregir"); await clic("Una más"); await clic("Guardar", "dialog");
await esperarTexto("Quedó pendiente: el administrador debe aprobar la corrección.");
await ir("/inventario"); if (!(await p.$('button[aria-label="Camiseta adulto, Blanco, talla M: hay 5. Corregir"]'))) await falla("la cantidad no debía cambiar hasta que se apruebe");
ok("la corrección del encargado queda pendiente y no cambia la cantidad hasta aprobarla");

// 16. En el computador
await ingresar("admin@luma.local", "nueva-clave-456");
await p.setViewport({ width: 1366, height: 860 });
for (const [ruta, nombre, x] of [["/", "inicio", "Hoy se ha vendido"], ["/compras/nueva", "comprar", "¿Cuál camiseta?"], ["/inventario", "inventario", "Tienes"], ["/ventas/nueva", "vender", "Toca la talla"]]) {
  await ir(ruta); await incluye(x); await foto(`computador-${nombre}`);
}
if (!(await texto()).includes("Más opciones")) await falla("el menú del computador debía tener «Más opciones»");
ok("las cuatro pantallas también en el computador");

// 17. La insignia que Netlify pone abajo a la derecha en los sitios gratuitos no tapa ningún botón
const insignia = () => p.evaluate(() => {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:201px;height:64px;border:0;background:#134;z-index:2147483647";
  document.body.append(f);
});
const tapados = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).filter((e) => {
  const r = e.getBoundingClientRect();
  return [[r.left + 6, r.top + 6], [r.right - 6, r.bottom - 6], [(r.left + r.right) / 2, (r.top + r.bottom) / 2]]
    .some(([x, y]) => !e.contains(document.elementFromPoint(x, y)));
}).map((e) => e.innerText.trim()), sel);
const revisar = async (donde, sel) => {
  await insignia();
  if (!(await tapados(sel)).length) await falla(`${donde}: la prueba debía empezar con botones tapados`);
  await p.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--tapado").trim() === "64px", { timeout: 5000 }).catch(() => falla(`${donde}: no se midió la insignia`));
  const mal = await tapados(sel); if (mal.length) await falla(`${donde}: la insignia tapa ${mal.join(", ")}`);
  await foto(`insignia-${donde}`);
  await p.evaluate(() => document.querySelector("body > iframe").remove());
  await p.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--tapado").trim() === "0px", { timeout: 5000 }).catch(() => falla(`${donde}: al quitarla debía volver a su sitio`));
};
await p.setViewport({ width: 1100, height: 460 }); // bajita, para que «Cobrar» quede pegado abajo
await tocar("-M-BLA"); await incluye("1 camiseta"); await revisar("computador", "main .sticky button");
await celular(); await ir("/ventas/nueva"); await tocar("-M-BLA"); await incluye("1 camiseta");
await revisar("celular", 'nav[aria-label="Accesos rápidos"] > *, main .sticky button');
ok("la insignia de Netlify no tapa la barra ni «Cobrar»: suben mientras está y bajan cuando se quita");
await t.terminar();
