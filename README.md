# LUMA · Sistema administrativo

Inventario, ventas, compras, estampado, gastos, caja y resultados de **LUMA — Ideas que cobran vida**.
Next.js (App Router) + TypeScript + Tailwind CSS, sobre Supabase (Postgres, Auth y Storage), publicado en Netlify.

> El comprobante de venta es un **comprobante interno**: no es una factura electrónica válida ante la DIAN.

## Cómo está armado

- **La base de datos decide.** Cada operación que mueve inventario o dinero (confirmar y entregar ventas, recibir
  compras, registrar estampados, pagos, traslados, devoluciones, anulaciones y ajustes) es una función de Postgres que
  corre en una sola transacción, verifica el permiso del usuario y su punto de venta, y deja rastro en la auditoría.
- **RLS en todas las tablas.** La aplicación usa la llave publicable; quien consulte la base de datos directamente solo
  obtiene lo que su rol permite. Los costos viven en tablas y columnas que solo lee quien tiene `costos.ver`.
- **Libros inmutables.** El kardex (`movimientos_inventario`) y la caja (`movimientos_caja`) no se modifican ni se
  borran; los errores se corrigen con anulaciones y reversos visibles.
- **Llave secreta solo en el servidor.** Se usa únicamente para crear usuarios y restablecer contraseñas, después de
  verificar el permiso `usuarios.gestionar`.

## Módulos

| Sección | Qué hace |
| --- | --- |
| **Inicio** (`/`) | Tres botones grandes (Vender, Comprar, Inventario), lo vendido hoy, los pedidos por entregar, cómo va el mes en palabras (vendiste, te costaron, gastaste, te queda) y las tallas que se están acabando. |
| **Vender** (`/ventas/nueva`) | Tres pasos: tocar las tallas que se lleva, elegir cómo paga (con las vueltas) y listo. En la misma pantalla se cambia el precio, se escribe el estampado, se recibe un abono o se deja para recoger después. Las promociones vigentes se aplican solas y no se registra dos veces aunque se toque el botón de nuevo. |
| **Comprar** (`/compras/nueva`) | Una pregunta a la vez: cuál camiseta, de qué color, cuántas de cada talla, cuánto costaron (cada una o todas juntas), en cuánto se venden y cómo se pagó. Crea la camiseta, los colores y las tallas que falten, entran al inventario y se registra el pago. También sirve para las que ya se tenían y para anotar DTF, tintas, bolsas o transporte (quedan como gasto). |
| **Inventario** (`/inventario`) | La misma cuadrícula de camiseta, color y talla con lo que hay. Se toca una talla para corregir la cantidad y los tres puntos para cambiar el precio o el nombre, o quitarla de la lista. |
| **Me equivoqué, deshacer** | En lo recién registrado y en su detalle: deshace una venta, una compra, un ingreso o un gasto en un paso. Vuelven el inventario y el dinero, y el registro queda anulado, a la vista. |
| Ventas y Compras hechas | Listas por día y por mes, en palabras. Las compras incluyen las de camisetas y las de DTF y otras cosas, y muestran lo que se debe. «Por entregar» cobra lo que falta y entrega en un toque. |
| Formularios detallados | Para casos especiales: venta con cotización, varios pagos o descuentos autorizados (`/ventas/nueva/completa`); compra con IVA, descuentos, fletes o que llega después (`/compras/nueva/completa`); búsqueda de compras (`/compras/lista`); existencias por punto (`/inventario/detalle`), ajustes con aprobación, traslados y movimientos. |
| Clientes | Ficha con datos de contacto, fecha de registro, historial de compras y pedidos, total comprado y saldo pendiente. |
| Productos, Estampado, Proveedores | Catálogo con tipos, tallas, colores y diseños; órdenes de estampado con su costo; proveedores. |
| Gastos y Caja | Gastos con soportes, gastos fijos, filtros por categoría, proveedor y usuario con comparación contra el periodo anterior; libro de caja, cuentas y cierres. |
| Panel completo (`/informes/panel`) | Indicadores de hoy y del periodo elegido (ventas, gastos, utilidad bruta, resultado, pedidos, agotados y stock bajo), ventas por día y por mes, utilidad por mes, gastos por categoría, evolución del inventario y alertas. |
| Informes | Ventas (por producto, día, vendedor, punto, cliente y medio de pago), clientes y cuentas por cobrar y pagar, resultado y flujo de caja mes a mes, compras y gastos por proveedor, categoría y usuario, e inventario. Cada informe se descarga en Excel (.xlsx) o CSV y se imprime o guarda en PDF. |
| Auditoría | Quién hizo qué, cuándo, en qué registro, con el valor anterior y el nuevo; también los ingresos y salidas de los usuarios. Se filtra y se descarga. |
| Configuración | Datos del negocio, puntos de venta y **copia de seguridad** en Excel (una hoja por tabla). |

```
src/app/(auth)/        ingreso y recuperación de contraseña
src/app/(app)/         secciones del menú (una carpeta por sección)
src/lib/supabase/      clientes de navegador, servidor, proxy y administración
src/lib/sesion.ts      sesión y permisos del usuario (capa de acceso a datos)
src/lib/exportar.ts    descargas en CSV y Excel (.xlsx), por páginas de 1.000 filas
src/lib/cuadricula.ts  la cuadrícula camiseta, color y talla que comparten Vender, Comprar e Inventario
netlify/functions/     tarea programada que mantiene despierta la base de datos
supabase/migrations/   tablas, funciones, RLS, auditoría y datos iniciales, en orden
supabase/tests/        pruebas de la base de datos (flujo completo, permisos, concurrencia)
```

## Variables de entorno

Copia `.env.example` como `.env.local` y completa:

| Variable | Dónde se obtiene | ¿Pública? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase › Project Settings › API | Sí |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase › Project Settings › API Keys (`sb_publishable_…`) | Sí |
| `SUPABASE_SECRET_KEY` | Supabase › Project Settings › API Keys (`sb_secret_…`) | **No. Solo servidor** |
| `NEXT_PUBLIC_SITE_URL` | La dirección de la aplicación (en local, `http://localhost:3000`) | Sí |

`.env.local` está en `.gitignore`. La llave secreta nunca va al navegador, a GitHub ni a un chat.

## Instalación local

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # verificación de producción
```

## Base de datos

Las migraciones de `supabase/migrations/` se aplican en orden de nombre. Crean 53 tablas, las funciones de operación,
las políticas RLS, la auditoría, los roles y permisos de partida, la numeración, las tallas (de adulto y de niño), los
colores comunes, las categorías de gasto, los métodos de pago y el depósito privado `adjuntos`. **No crean productos, existencias, clientes, proveedores, ventas
ni gastos**: la base de producción nace vacía.

### Pruebas de la base de datos

Requieren PostgreSQL 16 o superior local. El script recrea la base `luma`, aplica las migraciones y corre las pruebas:

```bash
npm run db:probar
```

Incluyen el ejemplo de la sección 9 de la propuesta (ventas netas $ 260.000, utilidad bruta $ 167.000, resultado
$ 101.500, flujo −$ 260.000, inventario $ 356.500), permisos por rol, devoluciones, anulaciones, venta bajo pedido,
pedidos personalizados, traslados, cierres de caja, dos vendedores confirmando a la vez la última unidad, y que los
informes (mes a mes, cuentas por cobrar y pagar, gastos por categoría) cuadren con el resumen financiero. También que
deshacer una venta, una compra, un ingreso o un gasto deje el inventario, los costos y las cuentas como estaban.

### Pruebas de punta a punta

`pruebas/e2e/` recorre la aplicación en un navegador como cada rol: el uso sencillo de cero y en el celular (comprar,
vender, corregir y deshacer), productos, ventas y compras detalladas, gastos, caja, informes, exportaciones, auditoría y
permisos. Ver `pruebas/e2e/README.md`.

### Primer administrador

No hay registro público. El primer usuario se crea una sola vez:

1. En Supabase › Authentication › Users › **Add user**, crea tu usuario con tu correo y una contraseña
   (marca *Auto Confirm User*).
2. En Supabase › SQL Editor ejecuta, con tu correo:
   ```sql
   select app.promover_administrador('tu-correo@ejemplo.com');
   ```
3. Ingresa a la aplicación. Desde **Usuarios** creas a los demás con contraseña temporal, rol y puntos de venta.

### Recuperación de contraseña por correo (opcional)

En Supabase › Authentication › URL Configuration pon la dirección de la aplicación como *Site URL* y agrega
`https://TU-SITIO/auth/confirmar` a *Redirect URLs*. El correo gratuito de Supabase tiene un límite bajo de envíos por
hora; el administrador también puede asignar una contraseña temporal desde **Usuarios**.

## Publicación en Netlify (plan gratuito)

1. En Netlify: **Add new site › Import an existing project** y elige el repositorio de GitHub.
2. Netlify detecta Next.js (`netlify.toml` ya trae el comando `npm run build`).
3. En **Site configuration › Environment variables** agrega las cuatro variables de arriba, con
   `NEXT_PUBLIC_SITE_URL` igual a la dirección que te asigne Netlify.
4. Publica. Cada cambio aprobado en la rama principal se publica solo (15 créditos por publicación; el plan gratuito
   trae 300 al mes).
5. En **Project configuration › General › Powered by Netlify badge** apaga la insignia que Netlify pone abajo a la
   derecha en los sitios gratuitos. Mientras esté encendida, la barra del celular y los botones fijos suben para que no
   los tape (`--pie` en `globals.css`, medido en `marco.tsx`).

## Datos de demostración

Viven en un proyecto de Supabase aparte (`luma-demo`) y nunca se cargan en producción.

## Costos

Supabase Free, Netlify Free y GitHub Free: USD 0 al mes. Supabase gratuito no hace copias de seguridad: descarga la
copia desde **Configuración › Copia de seguridad** cada semana y guárdala fuera del sistema.

### Para que no se apague solo

Supabase gratuito pausa los proyectos que pasan una semana casi sin uso, y con la base pausada nadie puede ingresar. Para
evitarlo, `netlify/functions/latido.mts` la consulta cuatro veces al día (función `latido()`, que no lee ningún dato).
Corre sola en la versión publicada y se revisa en Netlify › Logs › Functions › `latido`.

Si aun así aparece pausada: Supabase › el proyecto › **Restore project**. Los datos siguen ahí, pero Supabase solo permite
restaurarla durante los 90 días siguientes a la pausa.
