# Prueba de punta a punta en navegador (uso local)

Recorre la aplicación en Chrome contra la base de datos local, sin tocar Supabase:
ingreso y cambio de contraseña, puntos de venta, usuarios, catálogos, productos y variantes,
recetas, saldo inicial, estampado (costo real $ 15.500), kardex, traslados y los límites del vendedor.

Piezas:
- `supabase-local.mjs`: imita la API de Supabase en `http://localhost:54321`. `/rest/v1` va a PostgREST real
  sobre la base local; `/auth/v1` es un Auth simulado con JWT HS256 (solo para pruebas).
- `postgrest.conf`: PostgREST 12 apuntando a la base `luma` local.
- `reiniciar.sh`: recrea la base con las migraciones y crea el administrador de prueba.
- `e2e-sencillo.mjs`: el uso sencillo de cero y en el celular, sobre la base limpia: crear el punto, comprar camisetas
  (con la caja vacía, en dos colores, por un total, fiadas, las que ya se tenían, con una talla nueva) y DTF, corregir el
  inventario y el precio, vender (vueltas, abono, otro precio, para recoger después), «Me equivoqué, deshacer», quitar lo
  de prueba, y lo que pueden y no pueden hacer la vendedora y el encargado de inventario.
- `e2e.mjs`: el recorrido base con puppeteer-core y el Chrome del equipo; los siguientes continúan sobre lo que deja.
- `e2e-ventas.mjs`: el módulo de ventas, sobre lo que deja `e2e.mjs`: venta de mostrador con cambio y entrega
  inmediata, bloqueo por falta de existencias, cotización con cliente nuevo editada y confirmada con abono,
  entrega a crédito solo con permiso, promoción autorizada, pedido personalizado por estampar, devolución con
  reembolso, comprobante interno y lo que la vendedora no puede ver.
- `ayudas.mjs`: funciones compartidas por los recorridos (ingresar, llenar, elegir, esperar texto…).
- `e2e-dinero.mjs`: gastos (pagado, por pagar, anulado, fijos y categorías) y caja (traslado, retiro sin fondos,
  cierre con diferencia justificada, cuentas y métodos de pago).
- `e2e-compras.mjs`: proveedores y compras (confirmar, recepción parcial con flete repartido en el costo, pago,
  devolución al proveedor, anulación) y la recepción sin costos del encargado de inventario.
- `e2e-informes.mjs`: inicio, panel completo con filtro de fechas, informes de ventas, clientes y cuentas, resultado mes a
  mes, compras y gastos, inventario con su evolución, exportaciones en CSV y Excel, copia de seguridad, auditoría,
  ficha del cliente y permisos.
- `e2e-venta-rapida.mjs`: vender en el mostrador con promoción aplicada sola y vueltas, el tope de lo que hay, pedido por
  estampar con abono por Nequi y cliente elegido de la lista, y separada sin pago con un cliente nuevo.
- `correr-todo.sh`: levanta la base, el simulador y la app (si no están), corre `e2e-sencillo.mjs`, deja la base limpia
  otra vez y corre los demás en orden. Con nombres de recorridos como argumentos, corre solo esos.

Requisitos: PostgreSQL 16+, PostgREST 12, Node 22, Chrome, y `npm i pg puppeteer-core` en esta carpeta.
La aplicación se compila con `NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321` y se sirve en el puerto 3100.
Las rutas de la base local están fijadas para el equipo de trabajo; ajústalas si cambian.
