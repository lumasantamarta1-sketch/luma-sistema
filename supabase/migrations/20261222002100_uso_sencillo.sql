-- =====================================================================
-- LUMA · 21 · Uso sencillo de compras, inventario y ventas
--   · Tallas de niño, colores comunes y una categoría para DTF, tintas e insumos.
--   · Comprar o gastar en efectivo aunque la caja no alcance: lo que falta queda
--     anotado como plata propia (aporte), en la misma transacción.
--   · Corregir cuántas hay de una talla sin que una mala anotación parezca una pérdida.
--   · Deshacer una venta, una compra, un ingreso o un gasto registrados por error.
--   · latido(): consulta mínima para que el plan gratuito no pause el proyecto.
-- Nada se borra: lo deshecho queda anulado, con sus movimientos a la vista.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Catálogos listos para usar (lo que ya exista se respeta)
-- ---------------------------------------------------------------------
insert into public.tallas (nombre, orden) values
  ('2', -80), ('4', -70), ('6', -60), ('8', -50), ('10', -40), ('12', -30), ('14', -20), ('16', -10)
on conflict (nombre) do nothing;

insert into public.colores (nombre, hex) values
  ('Negro', '#1A1A1A'), ('Blanco', '#FFFFFF'), ('Gris', '#9CA3AF'), ('Azul oscuro', '#1E3A8A'),
  ('Azul claro', '#7DD3FC'), ('Rojo', '#DC2626'), ('Vinotinto', '#7F1D1D'), ('Verde', '#15803D'),
  ('Amarillo', '#FACC15'), ('Naranja', '#F97316'), ('Rosado', '#F9A8D4'), ('Morado', '#7C3AED'),
  ('Beige', '#E7D8B9'), ('Café', '#78350F')
on conflict (nombre) do nothing;

insert into public.categorias_gasto (nombre, tipo) values ('DTF, tintas e insumos', 'operativo')
on conflict (nombre) do nothing;

-- ---------------------------------------------------------------------
-- 2. Plata propia: completa el efectivo que falta en la caja para un pago
-- ---------------------------------------------------------------------
create function app.completar_efectivo(
  p_cuenta uuid, p_valor numeric, p_documento_tipo text, p_documento_id uuid, p_descripcion text
) returns numeric
language plpgsql security definer set search_path = '' as $$
declare
  v_tipo text;
  v_falta numeric;
begin
  select tipo into v_tipo from public.cuentas_dinero where id = p_cuenta and activo for update;
  if v_tipo is distinct from 'efectivo' then
    return 0;
  end if;
  v_falta := round(p_valor, 2) - app.saldo_cuenta(p_cuenta);
  if v_falta <= 0 then
    return 0;
  end if;
  if not app.tiene_permiso('caja.gestionar') then
    raise exception 'El efectivo de la caja no alcanza para esta salida.' using errcode = 'P0001';
  end if;
  perform app.mover_caja(p_cuenta, 'entrada', 'aporte', v_falta, p_documento_tipo, p_documento_id, p_descripcion);
  return v_falta;
end $$;

-- Al deshacer el documento, la plata propia que se había anotado también sale de la caja
create function app.devolver_aporte(p_documento_tipo text, p_documento_id uuid, p_descripcion text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_r record;
begin
  for v_r in
    select cuenta_id, sum(case when origen = 'aporte' then valor else -valor end) as neto
      from public.movimientos_caja
     where documento_tipo = p_documento_tipo and documento_id = p_documento_id and origen in ('aporte', 'retiro')
     group by cuenta_id
  loop
    if v_r.neto > 0 then
      perform app.mover_caja(v_r.cuenta_id, 'salida', 'retiro', v_r.neto, p_documento_tipo, p_documento_id, p_descripcion);
    end if;
  end loop;
end $$;

-- Costo con el que sale lo que se deshace: el mismo con el que entró, para que el promedio vuelva
-- a ser el de antes. Si ya se vendió parte y ese costo dejaría un promedio negativo, el del momento.
create function app.costo_de_salida(p_variante uuid, p_cantidad numeric, p_costo numeric) returns numeric
language sql stable security definer set search_path = '' as $$
  select case when x.total > p_cantidad and x.total * x.promedio < p_cantidad * p_costo then null else p_costo end
    from (select coalesce((select sum(cantidad) from public.existencias where variante_id = p_variante), 0)
                   + app.unidades_en_transito(p_variante) as total,
                 coalesce((select costo_promedio from public.variante_costos where variante_id = p_variante), 0) as promedio) x
$$;

-- Compra recibida (y pagada, si ya se pagó).
-- p_pago: {cuenta_id | metodo_pago_id, referencia, completar}. Con completar, lo que falte
-- de efectivo en la caja se anota como plata propia.
create or replace function public.compra_recibida(p_datos jsonb, p_clave uuid, p_pago jsonb default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  c public.compras%rowtype;
  v_cuenta uuid;
begin
  if p_clave is null then
    raise exception 'Falta la clave de la operación.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_clave::text, 0));
  select documento_id into v_id from app.operaciones_unicas where clave = p_clave and tipo = 'compra';
  if v_id is not null then
    return v_id;
  end if;
  v_id := public.guardar_compra(null, p_datos);
  perform public.confirmar_compra(v_id, true, p_clave);
  if p_pago is not null then
    select * into c from public.compras where id = v_id;
    if c.total > 0 then
      v_cuenta := nullif(p_pago ->> 'cuenta_id', '')::uuid;
      if v_cuenta is null then
        v_cuenta := app.cuenta_para_metodo(nullif(p_pago ->> 'metodo_pago_id', '')::uuid, c.bodega_id);
      end if;
      if coalesce((p_pago ->> 'completar')::boolean, false) then
        perform app.completar_efectivo(v_cuenta, c.total, 'compra', c.id, 'Plata propia para la compra ' || c.numero);
      end if;
      perform public.registrar_pago_compra(v_id, v_cuenta, c.total,
                                           nullif(btrim(coalesce(p_pago ->> 'referencia', '')), ''),
                                           md5(p_clave::text || ':pago')::uuid, 'pago');
    end if;
  end if;
  insert into app.operaciones_unicas (clave, tipo, documento_id) values (p_clave, 'compra', v_id);
  return v_id;
end $$;

-- Gasto en un paso. Mismo formato de registrar_gasto; si se paga en efectivo y la caja no
-- alcanza, lo que falta se anota como plata propia.
create function public.gasto_facil(p_datos jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  g public.gastos%rowtype;
  v_metodo uuid := nullif(p_datos ->> 'metodo_pago_id', '')::uuid;
begin
  if nullif(p_datos ->> 'clave', '') is null then
    raise exception 'Falta la clave de la operación.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_datos ->> 'clave', 0));
  v_id := public.registrar_gasto(p_datos || jsonb_build_object('pagado', false));
  if coalesce((p_datos ->> 'pagado')::boolean, false) then
    select * into g from public.gastos where id = v_id for update;
    if g.estado = 'pendiente' then
      if v_metodo is null then
        raise exception 'Indica con qué se pagó.';
      end if;
      perform app.completar_efectivo(app.cuenta_para_metodo(v_metodo, g.bodega_id), g.valor, 'gasto', g.id,
                                     'Plata propia para el gasto ' || g.numero);
      perform app.pagar_gasto_int(g.id, v_metodo, p_datos ->> 'referencia');
    end if;
  end if;
  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 3. Corregir cuántas hay. p_motivo:
--      'anotacion' → estaba mal anotado: cambia el inventario, no el resultado del negocio
--      'perdida'   → se dañaron o se perdieron: cuenta como pérdida
--    p_esperado es lo que veía quien corrige; si cambió entre tanto, no se pisa.
--    Quien no es administrador deja la corrección pendiente de aprobación.
-- ---------------------------------------------------------------------
create function public.corregir_existencia(
  p_variante uuid, p_bodega uuid, p_hay numeric, p_motivo text default 'anotacion', p_esperado numeric default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_ex public.existencias%rowtype;
  v_cambio numeric;
  v_perdida boolean;
  v_costo numeric;
  v_texto text;
  v_linea uuid;
  a public.ajustes_inventario%rowtype;
begin
  perform app.exigir_permiso('inventario.ajustar');
  perform app.exigir_bodega(p_bodega);
  if p_motivo is null or p_motivo not in ('anotacion', 'perdida') then
    raise exception 'Indica qué pasó.';
  end if;
  if p_hay is null or p_hay < 0 then
    raise exception 'Escribe cuántas hay (0 o más).';
  end if;
  if not exists (select 1 from public.variantes where id = p_variante) then
    raise exception 'Esa talla no existe.';
  end if;

  perform app.bloquear_variantes(array[p_variante]);
  insert into public.existencias (variante_id, bodega_id) values (p_variante, p_bodega) on conflict do nothing;
  select * into v_ex from public.existencias where variante_id = p_variante and bodega_id = p_bodega for update;
  if p_esperado is not null and v_ex.cantidad <> p_esperado then
    raise exception 'La cantidad cambió mientras la corregías: ahora hay %. Revisa y vuelve a guardar.', trim_scale(v_ex.cantidad)
      using errcode = 'P0001';
  end if;
  v_cambio := p_hay - v_ex.cantidad;
  if v_cambio = 0 then
    return jsonb_build_object('cambio', 0, 'hay', v_ex.cantidad, 'pendiente', false);
  end if;
  if p_hay < v_ex.apartada then
    raise exception 'Ya hay % separada(s) para pedidos por entregar. Entrega o anula esos pedidos antes de bajar la cantidad.', trim_scale(v_ex.apartada)
      using errcode = 'P0001';
  end if;
  v_perdida := v_cambio < 0 and p_motivo = 'perdida';
  v_texto := case when v_cambio > 0 then 'Corrección: había más de las anotadas'
                  when v_perdida then 'Se dañaron o se perdieron'
                  else 'Corrección: había menos de las anotadas' end;

  if not app.es_administrador() then
    a.id := public.solicitar_ajuste(jsonb_build_object(
      'bodega_id', p_bodega, 'tipo', case when v_perdida then 'perdida' else 'ajuste' end, 'motivo', v_texto,
      'lineas', jsonb_build_array(jsonb_build_object('variante_id', p_variante,
                                                     'cantidad', case when v_perdida then -v_cambio else v_cambio end))));
    select * into a from public.ajustes_inventario where id = a.id;
    return jsonb_build_object('cambio', v_cambio, 'hay', case when a.estado = 'aprobado' then p_hay else v_ex.cantidad end,
                              'pendiente', a.estado = 'pendiente', 'numero', a.numero);
  end if;

  select costo_promedio into v_costo from public.variante_costos where variante_id = p_variante;
  insert into public.ajustes_inventario (numero, bodega_id, tipo, motivo, estado, valor_estimado, resuelto_por, resuelto_en)
  values (app.siguiente_numero('ajuste'), p_bodega, case when v_perdida then 'perdida' else 'ajuste' end, v_texto, 'aprobado',
          round(abs(v_cambio) * coalesce(v_costo, 0), 2), auth.uid(), now())
  returning * into a;
  insert into public.ajuste_lineas (ajuste_id, variante_id, cantidad) values (a.id, p_variante, v_cambio)
  returning id into v_linea;
  perform app.mover_inventario(
    p_variante, p_bodega,
    case when v_cambio > 0 then 'saldo_inicial' when v_perdida then 'perdida' else 'reverso_entrada' end,
    v_cambio, 'ajuste', a.id, v_linea, case when v_cambio > 0 then v_costo end, v_texto);
  return jsonb_build_object('cambio', v_cambio, 'hay', p_hay, 'pendiente', false, 'numero', a.numero);
end $$;

-- ---------------------------------------------------------------------
-- 4. Deshacer lo que se registró por error
-- ---------------------------------------------------------------------

-- Venta: las camisetas vuelven al inventario a su costo, el dinero sale por donde entró y la
-- venta queda anulada. Solo del mes en curso: lo anterior se corrige con una devolución.
create function public.deshacer_venta(p_venta uuid, p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v public.ventas%rowtype;
  v_l record;
  v_p record;
  v_valor numeric;
  v_motivo text := coalesce(nullif(btrim(p_motivo), ''), 'Se registró por error');
begin
  v := app.venta_para_operar(p_venta);
  if v.estado = 'cancelada' then
    return v.id;
  end if;
  if v.estado = 'confirmada' and v.estado_entrega = 'entregada' then
    perform app.exigir_permiso('ventas.devolver');
    perform app.exigir_permiso('ventas.anular');
    if exists (select 1 from public.devoluciones_venta where venta_id = v.id) then
      raise exception 'Esta venta ya tiene una devolución: termina de devolverla desde su detalle.';
    end if;
    if date_trunc('month', v.entregada_en at time zone 'America/Bogota') <> date_trunc('month', app.hoy()::timestamp) then
      raise exception 'Esta venta es de otro mes: regístrala como devolución del cliente.';
    end if;
    perform app.bloquear_variantes(array(select variante_id from public.venta_lineas where venta_id = v.id));
    for v_l in
      select l.id, l.variante_id, l.cantidad, lc.costo_unitario
        from public.venta_lineas l join public.venta_linea_costos lc on lc.venta_linea_id = l.id
       where l.venta_id = v.id order by l.variante_id, l.id
    loop
      perform app.mover_inventario(v_l.variante_id, v.bodega_id, 'devolucion_cliente', v_l.cantidad,
                                   'venta', v.id, v_l.id, v_l.costo_unitario, 'Se deshizo la venta ' || v.numero);
    end loop;
    update public.ventas
       set estado = 'cancelada', cancelada_en = now(), cancelada_por = auth.uid(), motivo_cancelacion = v_motivo
     where id = v.id;
  else
    perform public.anular_venta(v.id, v_motivo);
  end if;

  for v_p in
    select metodo_pago_id, sum(case when tipo = 'pago' then valor else -valor end) as neto
      from public.pagos_venta where venta_id = v.id group by metodo_pago_id order by metodo_pago_id
  loop
    v_valor := least(v_p.neto, -app.saldo_venta(v.id));
    if v_valor > 0 then
      perform app.exigir_permiso('ventas.anular');
      if app.tiene_permiso('caja.gestionar') then
        perform app.completar_efectivo(app.cuenta_para_metodo(v_p.metodo_pago_id, v.bodega_id), v_valor, 'venta', v.id,
                                       'Efectivo que faltaba para deshacer la venta ' || coalesce(v.numero, v.numero_cotizacion));
      end if;
      perform app.cobrar_venta(v.id, v_p.metodo_pago_id, v_valor, null, null, 'reembolso');
    end if;
  end loop;
  return v.id;
end $$;

-- Compra: salen del inventario las unidades que entraron, vuelve el dinero y queda anulada
create function public.deshacer_compra(p_compra uuid, p_motivo text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.compras%rowtype;
  v_l record;
  v_p record;
  v_valor numeric;
  v_motivo text := coalesce(nullif(btrim(p_motivo), ''), 'Se registró por error');
begin
  perform app.exigir_permiso('compras.gestionar');
  select * into c from public.compras where id = p_compra for update;
  if not found then
    raise exception 'La compra no existe.';
  end if;
  perform app.exigir_bodega(c.bodega_id);
  if c.estado = 'anulada' then
    return c.id;
  end if;
  if exists (select 1 from public.devoluciones_proveedor where compra_id = c.id) then
    raise exception 'Esta compra ya tiene una devolución al proveedor: termina de devolverla desde su detalle.';
  end if;

  perform app.bloquear_variantes(array(select variante_id from public.compra_lineas where compra_id = c.id));
  for v_l in
    select l.id, l.variante_id, l.cantidad_recibida, l.costo_neto_unitario, p.nombre as producto,
           concat_ws(' ', co.nombre, t.nombre) as detalle, coalesce(e.cantidad - e.apartada, 0) as libres
      from public.compra_lineas l
      join public.variantes va on va.id = l.variante_id
      join public.productos p on p.id = va.producto_id
      left join public.colores co on co.id = va.color_id
      left join public.tallas t on t.id = va.talla_id
      left join public.existencias e on e.variante_id = l.variante_id and e.bodega_id = c.bodega_id
     where l.compra_id = c.id and l.cantidad_recibida > 0
     order by l.variante_id
  loop
    if v_l.libres < v_l.cantidad_recibida then
      raise exception 'No se puede deshacer: de % % entraron % y ya solo quedan % libres. Corrige las cantidades en Inventario.',
        v_l.producto, v_l.detalle, trim_scale(v_l.cantidad_recibida), trim_scale(v_l.libres) using errcode = 'P0001';
    end if;
    perform app.mover_inventario(v_l.variante_id, c.bodega_id, 'devolucion_proveedor', -v_l.cantidad_recibida,
                                 'compra', c.id, v_l.id,
                                 app.costo_de_salida(v_l.variante_id, v_l.cantidad_recibida, v_l.costo_neto_unitario),
                                 'Se deshizo la compra ' || c.numero);
    update public.compra_lineas set cantidad_devuelta = cantidad_recibida where id = v_l.id;
  end loop;

  update public.compras
     set estado = 'anulada', observaciones = concat_ws(' · ', observaciones, 'Anulada: ' || v_motivo)
   where id = c.id;
  for v_p in
    select cuenta_id, sum(case when tipo = 'pago' then valor else -valor end) as neto
      from public.pagos_compra where compra_id = c.id group by cuenta_id order by cuenta_id
  loop
    v_valor := least(v_p.neto, -app.saldo_compra(c.id));
    if v_valor > 0 then
      perform public.registrar_pago_compra(c.id, v_p.cuenta_id, v_valor, null, null, 'reembolso');
    end if;
  end loop;
  perform app.devolver_aporte('compra', c.id, 'Se deshizo la compra ' || c.numero);
  return c.id;
end $$;

-- Ingreso de lo que ya se tenía: salen las unidades que entraron, al mismo costo
create function public.deshacer_ingreso(p_ajuste uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  a public.ajustes_inventario%rowtype;
  v_l record;
begin
  perform app.exigir_permiso('inventario.ajustar');
  select * into a from public.ajustes_inventario where id = p_ajuste for update;
  if not found or a.tipo <> 'saldo_inicial' then
    raise exception 'Ese ingreso no existe.';
  end if;
  perform app.exigir_bodega(a.bodega_id);
  if a.estado = 'rechazado' then
    return a.id;
  end if;
  if a.estado = 'aprobado' then
    if not app.es_administrador() then
      perform app.exigir_permiso('inventario.aprobar_ajuste');
    end if;
    perform app.bloquear_variantes(array(select variante_id from public.ajuste_lineas where ajuste_id = a.id));
    for v_l in
      select l.id, l.variante_id, l.cantidad, l.costo_unitario, p.nombre as producto,
             concat_ws(' ', co.nombre, t.nombre) as detalle, coalesce(e.cantidad - e.apartada, 0) as libres
        from public.ajuste_lineas l
        join public.variantes va on va.id = l.variante_id
        join public.productos p on p.id = va.producto_id
        left join public.colores co on co.id = va.color_id
        left join public.tallas t on t.id = va.talla_id
        left join public.existencias e on e.variante_id = l.variante_id and e.bodega_id = a.bodega_id
       where l.ajuste_id = a.id order by l.variante_id
    loop
      if v_l.libres < v_l.cantidad then
        raise exception 'No se puede deshacer: de % % entraron % y ya solo quedan % libres. Corrige las cantidades en Inventario.',
          v_l.producto, v_l.detalle, trim_scale(v_l.cantidad), trim_scale(v_l.libres) using errcode = 'P0001';
      end if;
      perform app.mover_inventario(v_l.variante_id, a.bodega_id, 'reverso_entrada', -v_l.cantidad,
                                   'ajuste', a.id, v_l.id,
                                   app.costo_de_salida(v_l.variante_id, v_l.cantidad, v_l.costo_unitario),
                                   'Se deshizo el ingreso ' || a.numero);
    end loop;
  end if;
  update public.ajustes_inventario
     set estado = 'rechazado', resuelto_por = auth.uid(), resuelto_en = now(),
         observacion = concat_ws(' · ', observacion, 'Deshecho: se registró por error')
   where id = a.id;
  return a.id;
end $$;

-- Anular un gasto pagado devuelve el dinero a su cuenta con un movimiento a la vista y, si se
-- había completado con plata propia, esa también vuelve a su dueño
create or replace function public.anular_gasto(p_gasto uuid, p_motivo text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  g public.gastos%rowtype;
begin
  perform app.exigir_permiso('gastos.anular');
  if length(btrim(coalesce(p_motivo, ''))) = 0 then
    raise exception 'Escribe el motivo de la anulación.';
  end if;
  select * into g from public.gastos where id = p_gasto for update;
  if not found then
    raise exception 'El gasto no existe.';
  end if;
  if g.bodega_id is not null then
    perform app.exigir_bodega(g.bodega_id);
  end if;
  if g.estado = 'anulado' then
    return g.id;
  end if;
  if g.estado = 'pagado' then
    perform app.mover_caja(g.cuenta_id, 'entrada', 'anulacion', g.valor, 'gasto', g.id,
                           'Anulación de ' || g.numero || ': ' || btrim(p_motivo));
    perform app.devolver_aporte('gasto', g.id, 'Anulación de ' || g.numero);
  end if;
  update public.gastos
     set estado = 'anulado', anulado_por = auth.uid(), anulado_en = now(), motivo_anulacion = btrim(p_motivo)
   where id = g.id;
  return g.id;
end $$;

create function public.deshacer_gasto(p_gasto uuid) returns uuid
language sql security definer set search_path = '' as $$
  select public.anular_gasto(p_gasto, 'Se registró por error')
$$;

-- ---------------------------------------------------------------------
-- 5. Compras recibidas del periodo, sin lo devuelto ni lo deshecho
-- ---------------------------------------------------------------------
do $$
declare
  v_def text := pg_get_functiondef('public.resumen_financiero(date, date, uuid)'::regprocedure);
  v_nueva text := replace(v_def, 'where tipo = ''entrada_compra''', 'where tipo in (''entrada_compra'', ''devolucion_proveedor'')');
begin
  if v_nueva = v_def then
    raise exception 'resumen_financiero cambió: revisa esta migración.';
  end if;
  execute v_nueva;
end $$;

-- ---------------------------------------------------------------------
-- 6. Latido: lo consulta una tarea programada del sitio. No lee ningún dato.
-- ---------------------------------------------------------------------
create function public.latido() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;

-- ---------------------------------------------------------------------
-- 7. Privilegios
-- ---------------------------------------------------------------------
revoke execute on function app.completar_efectivo(uuid, numeric, text, uuid, text) from public, anon, authenticated;
revoke execute on function app.devolver_aporte(text, uuid, text) from public, anon, authenticated;
revoke execute on function app.costo_de_salida(uuid, numeric, numeric) from public, anon, authenticated;
revoke execute on function public.gasto_facil(jsonb) from public, anon;
grant execute on function public.gasto_facil(jsonb) to authenticated;
revoke execute on function public.corregir_existencia(uuid, uuid, numeric, text, numeric) from public, anon;
grant execute on function public.corregir_existencia(uuid, uuid, numeric, text, numeric) to authenticated;
revoke execute on function public.deshacer_venta(uuid, text) from public, anon;
grant execute on function public.deshacer_venta(uuid, text) to authenticated;
revoke execute on function public.deshacer_compra(uuid, text) from public, anon;
grant execute on function public.deshacer_compra(uuid, text) to authenticated;
revoke execute on function public.deshacer_ingreso(uuid) from public, anon;
grant execute on function public.deshacer_ingreso(uuid) to authenticated;
revoke execute on function public.deshacer_gasto(uuid) from public, anon;
grant execute on function public.deshacer_gasto(uuid) to authenticated;
revoke execute on function public.latido() from public;
grant execute on function public.latido() to anon, authenticated;
