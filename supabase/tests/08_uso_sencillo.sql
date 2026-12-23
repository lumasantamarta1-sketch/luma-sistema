-- =====================================================================
-- Pruebas · 08 · Uso sencillo: comprar con plata propia, corregir cantidades y deshacer
-- =====================================================================
select pruebas.como('admin@luma.test');
set role authenticated;
select pruebas.afirmar((select count(*) from public.tallas where nombre in ('2', '4', '6', '8', '10', '12', '14', '16')) = 8,
                       'hay tallas de niño');
select pruebas.afirmar((select count(*) from public.colores where nombre in ('Negro', 'Blanco', 'Gris', 'Rojo')) = 4, 'hay colores comunes');
insert into public.productos (codigo, nombre, clase, se_vende) values ('SEN', 'Camiseta sencilla', 'terminado', true);
insert into public.variantes (producto_id, talla_id, color_id, sku, precio_venta)
select p.id, t.id, c.id, 'SEN-' || t.nombre || '-NEG', 35000
  from public.productos p, public.tallas t, public.colores c
 where p.codigo = 'SEN' and t.nombre in ('S', 'M') and c.nombre = 'Negro';
insert into public.bodegas (codigo, nombre, tipo) values ('SEN', 'Local sencillo', 'punto_venta');
insert into public.proveedores (nombre) values ('Proveedor sencillo');

create temporary table f (nombre text primary key, clave uuid default gen_random_uuid(), id uuid);
grant all on f to authenticated;
insert into f (nombre) values ('compra'), ('gasto'), ('ingreso'), ('compra2'), ('venta');

create function pg_temp.saldo(p_cuenta text) returns numeric language sql as $$
  select saldo from public.saldos_cuentas() where nombre = p_cuenta $$;
create function pg_temp.resultado() returns numeric language sql as $$
  select (public.resumen_financiero(pruebas.hoy(), pruebas.hoy(), pruebas.bod('Local sencillo')) #>> '{calculado,resultado_operativo}')::numeric $$;

-- 1. Compra pagada en efectivo con la caja vacía: lo que falta queda como plata propia
select pruebas.falla($$select public.compra_recibida(jsonb_build_object(
  'proveedor_id', (select id from public.proveedores where nombre = 'Proveedor sencillo'), 'bodega_id', pruebas.bod('Local sencillo'),
  'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-S-NEG'), 'cantidad', 1, 'costo_unitario', 15000))),
  gen_random_uuid(), jsonb_build_object('metodo_pago_id', pruebas.metodo('Efectivo')))$$, 'no alcanza', 'sin «completar», la caja vacía no paga');
update f set id = public.compra_recibida(jsonb_build_object(
  'proveedor_id', (select id from public.proveedores where nombre = 'Proveedor sencillo'), 'bodega_id', pruebas.bod('Local sencillo'),
  'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-S-NEG'), 'cantidad', 4, 'costo_unitario', 15000),
                              jsonb_build_object('variante_id', pruebas.var('SEN-M-NEG'), 'cantidad', 6, 'costo_unitario', 15000))),
  clave, jsonb_build_object('metodo_pago_id', pruebas.metodo('Efectivo'), 'completar', true)) where nombre = 'compra';
select pruebas.igual(pruebas.existencia('SEN-M-NEG', 'Local sencillo'), 6, 'la compra entró al inventario');
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'la caja queda en cero: entró la plata propia y salió el pago');
select pruebas.igual((select sum(valor) from public.movimientos_caja where origen = 'aporte' and documento_tipo = 'compra'
                         and documento_id = (select id from f where nombre = 'compra')), 150000, 'la plata propia quedó anotada');
select pruebas.igual(pg_temp.resultado(), 0, 'comprar no cambia el resultado');

-- 2. Gasto en efectivo con plata propia, sin duplicar
update f set id = public.gasto_facil(jsonb_build_object(
  'categoria_id', (select id from public.categorias_gasto where nombre = 'DTF, tintas e insumos'), 'descripcion', 'DTF', 'valor', 16000,
  'bodega_id', pruebas.bod('Local sencillo'), 'pagado', true, 'metodo_pago_id', pruebas.metodo('Efectivo'), 'clave', clave)) where nombre = 'gasto';
select pruebas.afirmar(public.gasto_facil(jsonb_build_object(
  'categoria_id', (select id from public.categorias_gasto where nombre = 'DTF, tintas e insumos'), 'descripcion', 'DTF', 'valor', 16000,
  'bodega_id', pruebas.bod('Local sencillo'), 'pagado', true, 'metodo_pago_id', pruebas.metodo('Efectivo'),
  'clave', (select clave from f where nombre = 'gasto'))) = (select id from f where nombre = 'gasto'), 'el mismo gasto repetido no se duplica');
select pruebas.afirmar((select estado = 'pagado' from public.gastos where id = (select id from f where nombre = 'gasto')), 'el gasto queda pagado');
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'la caja sigue en cero');
select pruebas.igual(pg_temp.resultado(), -16000, 'el DTF cuenta como gasto');

-- 3. Corregir cuántas hay
select pruebas.afirmar((public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), 8, 'anotacion', 6) ->> 'cambio')::numeric = 2,
                       'había más de las anotadas');
select pruebas.igual(pruebas.existencia('SEN-M-NEG', 'Local sencillo'), 8, 'quedan 8');
select pruebas.igual(pruebas.promedio('SEN-M-NEG'), 15000, 'el costo no cambia');
select public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), 5, 'anotacion', 8);
select pruebas.igual(pruebas.existencia('SEN-M-NEG', 'Local sencillo'), 5, 'había menos de las anotadas: quedan 5');
select pruebas.igual(pg_temp.resultado(), -16000, 'corregir una mala anotación no aparece como pérdida ni ganancia');
select public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), 4, 'perdida', 5);
select pruebas.igual(pg_temp.resultado(), -31000, 'una camiseta dañada sí cuenta como pérdida a su costo');
select pruebas.falla($$select public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), 9, 'anotacion', 5)$$,
                     'ahora hay 4', 'si la cantidad cambió entre tanto, no se pisa');
select pruebas.igual((public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), 4) ->> 'cambio')::numeric, 0,
                     'guardar lo mismo no hace nada');
select pruebas.falla($$select public.corregir_existencia(pruebas.var('SEN-M-NEG'), pruebas.bod('Local sencillo'), -1)$$, 'cuántas hay', 'no hay cantidades negativas');

-- 4. Deshacer una venta: vuelve el inventario, sale el dinero y desaparece del resultado
update f set id = public.guardar_cotizacion(null, jsonb_build_object('bodega_id', pruebas.bod('Local sencillo'),
  'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-M-NEG'), 'cantidad', 2)))) where nombre = 'venta';
select public.confirmar_venta(id, clave, jsonb_build_array(jsonb_build_object('metodo_pago_id', pruebas.metodo('Efectivo'), 'valor', 50000),
                                                           jsonb_build_object('metodo_pago_id', pruebas.metodo('Nequi'), 'valor', 20000)))
  from f where nombre = 'venta';
select public.entregar_venta(id) from f where nombre = 'venta';
select pruebas.igual(pg_temp.resultado(), -31000 + 70000 - 30000, 'la venta suma su utilidad');
create temporary table antes as select pg_temp.saldo('Nequi') as nequi;
grant select on antes to authenticated;
select public.deshacer_venta(id) from f where nombre = 'venta';
select pruebas.igual(pruebas.existencia('SEN-M-NEG', 'Local sencillo'), 4, 'las camisetas vuelven');
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'sale el efectivo');
select pruebas.igual((select nequi from antes) - pg_temp.saldo('Nequi'), 20000, 'y sale lo de Nequi');
select pruebas.igual(pg_temp.resultado(), -31000, 'el resultado queda como antes de la venta');
select pruebas.afirmar((select estado = 'cancelada' from public.ventas where id = (select id from f where nombre = 'venta')), 'la venta queda anulada');
select pruebas.afirmar(public.deshacer_venta((select id from f where nombre = 'venta')) is not null, 'deshacerla otra vez no hace nada');
select pruebas.igual(pruebas.existencia('SEN-M-NEG', 'Local sencillo'), 4, 'ni duplica las unidades');

-- 5. Deshacer un pedido con abono que aún no se entrega
update f set id = public.guardar_cotizacion(null, jsonb_build_object('bodega_id', pruebas.bod('Local sencillo'),
  'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-S-NEG'), 'cantidad', 1)))), clave = gen_random_uuid() where nombre = 'venta';
select public.confirmar_venta(id, clave, jsonb_build_array(jsonb_build_object('metodo_pago_id', pruebas.metodo('Efectivo'), 'valor', 10000)))
  from f where nombre = 'venta';
select pruebas.falla($$select public.corregir_existencia(pruebas.var('SEN-S-NEG'), pruebas.bod('Local sencillo'), 0)$$, 'separada(s)',
                     'no se baja por debajo de lo separado para pedidos');
select public.deshacer_venta(id) from f where nombre = 'venta';
select pruebas.igual(pruebas.apartada('SEN-S-NEG', 'Local sencillo'), 0, 'lo separado queda libre');
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'y el abono sale de la caja');

-- 6. Deshacer una compra: no se puede si ya se usó; si no, vuelve todo atrás, también la plata propia
select pruebas.falla($$select public.deshacer_compra((select id from f where nombre = 'compra'))$$, 'ya solo quedan 4',
                     'una compra de la que ya salieron unidades no se deshace');
update f set id = public.compra_recibida(jsonb_build_object(
  'proveedor_id', (select id from public.proveedores where nombre = 'Proveedor sencillo'), 'bodega_id', pruebas.bod('Local sencillo'),
  'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-S-NEG'), 'cantidad', 3, 'costo_unitario', 33333.3333))),
  clave, jsonb_build_object('metodo_pago_id', pruebas.metodo('Efectivo'), 'completar', true)) where nombre = 'compra2';
select pruebas.igual((select total from public.compras where id = (select id from f where nombre = 'compra2')), 100000, 'el total escrito se respeta');
select public.deshacer_compra(id) from f where nombre = 'compra2';
select pruebas.igual(pruebas.existencia('SEN-S-NEG', 'Local sencillo'), 4, 'salen las 3 que entraron');
select pruebas.afirmar(abs(pruebas.promedio('SEN-S-NEG') - 15000) < 0.01, 'el costo promedio vuelve al de antes');
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'la caja queda como estaba');
select pruebas.afirmar((select estado = 'anulada' from public.compras where id = (select id from f where nombre = 'compra2')), 'la compra queda anulada');
reset role;
select pruebas.igual((select app.saldo_compra(id) from f where nombre = 'compra2'), 0, 'sin deudas ni saldos a favor');
set role authenticated;
select pruebas.igual((public.resumen_financiero(pruebas.hoy(), pruebas.hoy(), pruebas.bod('Local sencillo')) #>> '{calculado,compras_recibidas}')::numeric,
                     150000, 'las compras del periodo no cuentan la deshecha');

-- 7. Deshacer un ingreso de lo que ya se tenía y un gasto
update f set id = public.entrada_inventario(jsonb_build_object('bodega_id', pruebas.bod('Local sencillo'), 'tipo', 'saldo_inicial',
  'motivo', 'Ya las tenía', 'lineas', jsonb_build_array(jsonb_build_object('variante_id', pruebas.var('SEN-S-NEG'), 'cantidad', 100, 'costo_unitario', 1000))),
  clave) where nombre = 'ingreso';
select pruebas.igual(pruebas.existencia('SEN-S-NEG', 'Local sencillo'), 104, 'entran 100 por error');
select public.deshacer_ingreso(id) from f where nombre = 'ingreso';
select public.deshacer_ingreso(id) from f where nombre = 'ingreso';
select pruebas.igual(pruebas.existencia('SEN-S-NEG', 'Local sencillo'), 4, 'se deshace una sola vez');
select pruebas.afirmar(abs(pruebas.promedio('SEN-S-NEG') - 15000) < 0.01, 'con su costo de antes');
select public.deshacer_gasto(id) from f where nombre = 'gasto';
select pruebas.igual(pg_temp.saldo('Caja Local sencillo'), 0, 'el gasto deshecho devuelve la plata propia');
select pruebas.igual(pg_temp.resultado(), -15000, 'y deja de contar: solo queda la camiseta dañada');
select pruebas.igual(jsonb_array_length(public.salud_datos() -> 'existencias_vs_kardex'), 0, 'existencias y kardex cuadran');
select pruebas.igual(jsonb_array_length(public.salud_datos() -> 'apartado_vs_ventas'), 0, 'lo apartado cuadra con los pedidos');
reset role;

-- 8. Permisos
select pruebas.como('vendedor@luma.test');
set role authenticated;
select pruebas.falla($$select public.corregir_existencia(pruebas.var('SEN-S-NEG'), pruebas.bod('Tienda Centro'), 5)$$, 'inventario.ajustar', 'el vendedor no corrige el inventario');
select pruebas.falla($$select public.deshacer_compra((select id from f where nombre = 'compra'))$$, 'compras.gestionar', 'ni deshace compras');
select pruebas.falla($$select public.gasto_facil(jsonb_build_object('clave', gen_random_uuid(), 'valor', 1))$$, 'gastos.registrar', 'ni registra gastos');
select pruebas.falla($$select public.deshacer_ingreso((select id from f where nombre = 'ingreso'))$$, 'inventario.ajustar', 'ni deshace ingresos');
reset role;
select pruebas.como('inventario@luma.test');
set role authenticated;
select pruebas.afirmar((public.corregir_existencia(pruebas.var('SEN-S-NEG'), pruebas.bod('Tienda Norte'), 1) ->> 'pendiente')::boolean,
                       'lo que corrige el encargado queda pendiente de aprobación');
select pruebas.igual(pruebas.existencia('SEN-S-NEG', 'Tienda Norte'), 0, 'y no mueve el inventario hasta aprobarse');
reset role;

-- 9. El latido es lo único que responde sin iniciar sesión
set role anon;
select pruebas.afirmar(public.latido() is not null, 'el latido responde sin sesión');
select pruebas.falla($$select public.deshacer_venta(gen_random_uuid())$$, 'permission denied', 'sin sesión no se deshace nada');
reset role;
