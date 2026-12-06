/**
 * Ejemplo de synthetic-ui-demo: la pantalla «Vender» de luma-sistema reconstruida
 * como React estático (textos y colores tomados de src/app/(app)/ventas/venta-rapida.tsx
 * y globals.css) y recorrida con el cursor del toolkit (src/toolkit/Cursor.tsx).
 * Los productos, precios y el número de venta son de ejemplo.
 */
import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, interpolate, staticFile, useCurrentFrame, Sequence} from 'remotion';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import {Cursor, cursorAt} from '../toolkit/Cursor';

// Tema de globals.css (marca LUMA)
const T = {
  morado: '#2d0a72', morado50: '#f5f1fc', morado100: '#ece6f8', amarillo: '#febd5b', turquesa: '#11cfdb',
  rosa: '#ff4d81', naranja: '#fe701e', fondo: '#fbf8ff', tinta: '#1f1534', suave: '#6b6380', borde: '#e4def0',
};
const SANS = 'Nunito, sans-serif';
const TIT = 'Fredoka, Nunito, sans-serif';
const SW = 430; // ancho del lienzo del celular (px CSS)
const SH = 932;
const pesos = (n: number) => '$' + n.toLocaleString('es-CO').replace(/,/g, '.');

// Frames (30 fps)
const C = {tapA1: 40, tapA2: 62, tapB: 88, cobrar: 125, pasoB: 135, efectivo: 178, billete: 210, registrar: 246, pasoC: 256};
const CLICKS = [C.tapA1, C.tapA2, C.tapB, C.cobrar, C.efectivo, C.billete, C.registrar];

// Rectángulos (lienzo del celular)
const TILE_W = 191;
const TILE_H = 150;
const tile = (i: number) => ({x: 16 + (i % 2) * (TILE_W + 16), y: 312 + Math.floor(i / 2) * (TILE_H + 12), w: TILE_W, h: TILE_H});
const mid = (r: {x: number; y: number; w: number; h: number}) => ({x: r.x + r.w / 2, y: r.y + r.h / 2});
const COBRAR = {x: 16, y: 836, w: 398, h: 66};
const EFECTIVO = {x: 32, y: 548, w: 175, h: 50};
const B150 = {x: 280, y: 704, w: 118, h: 44};
const REGISTRAR = {x: 16, y: 852, w: 398, h: 60};

const PATH = [
  {f: 0, x: 330, y: 760},
  {f: 20, x: 330, y: 760},
  {f: C.tapA1 - 4, ...mid(tile(0))},
  {f: C.tapA2 + 6, ...mid(tile(0))},
  {f: C.tapB - 4, ...mid(tile(1))},
  {f: C.tapB + 10, ...mid(tile(1))},
  {f: C.cobrar - 4, x: 360, y: 869},
  {f: C.pasoB + 10, x: 360, y: 869},
  {f: C.efectivo - 4, ...mid(EFECTIVO)},
  {f: C.efectivo + 8, ...mid(EFECTIVO)},
  {f: C.billete - 4, ...mid(B150)},
  {f: C.billete + 8, ...mid(B150)},
  {f: C.registrar - 4, ...mid(REGISTRAR)},
  {f: C.pasoC + 6, ...mid(REGISTRAR)},
  {f: C.pasoC + 40, x: 380, y: 980},
];

const PRODUCTOS = [
  {talla: 'M', color: 'Negro', hex: '#1f1534', estado: 'Quedan 8', tono: 'ok'},
  {talla: 'L', color: 'Blanco', hex: '#ffffff', estado: 'Quedan 5', tono: 'ok'},
  {talla: 'S', color: 'Rosa', hex: '#ff4d81', estado: 'Queda 1', tono: 'alerta'},
  {talla: 'XL', color: 'Negro', hex: '#1f1534', estado: 'Quedan 3', tono: 'ok'},
  {talla: 'M', color: 'Morado', hex: '#2d0a72', estado: 'Se hace por pedido', tono: 'marca'},
  {talla: 'L', color: 'Turquesa', hex: '#11cfdb', estado: 'Agotada', tono: 'gris'},
];
const TONOS: Record<string, React.CSSProperties> = {
  ok: {background: 'rgba(17,207,219,0.15)', color: T.morado},
  alerta: {background: 'rgba(254,112,30,0.15)', color: T.naranja},
  marca: {background: 'rgba(255,77,129,0.1)', color: T.rosa},
  gris: {background: T.borde, color: T.suave},
};

const Muestra: React.FC<{hex: string}> = ({hex}) => (
  <span style={{width: 14, height: 14, borderRadius: 99, background: hex, border: `1px solid ${T.borde}`, display: 'inline-block'}} />
);

const Abs: React.FC<{r: {x: number; y: number; w: number; h?: number}; style?: React.CSSProperties; children?: React.ReactNode}> = ({r, style, children}) => (
  <div style={{position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, boxSizing: 'border-box', ...style}}>{children}</div>
);

/* Paso 1: elegir camisetas */
const PasoElegir: React.FC<{f: number}> = ({f}) => {
  const n0 = (f >= C.tapA1 ? 1 : 0) + (f >= C.tapA2 ? 1 : 0);
  const n1 = f >= C.tapB ? 1 : 0;
  const unidades = n0 + n1;
  const cuenta = [n0, n1, 0, 0, 0, 0];
  return (
    <>
      <Abs r={{x: 16, y: 58, w: 398}}>
        <h1 style={{fontFamily: TIT, fontSize: 26, fontWeight: 600, color: T.morado, margin: 0}}>Vender</h1>
        <p style={{color: T.suave, margin: '4px 0 0', fontSize: 16}}>Toca las camisetas que se lleva el cliente y luego «Cobrar».</p>
      </Abs>
      <Abs r={{x: 16, y: 150, w: 398, h: 48}} style={{border: `1px solid ${T.borde}`, borderRadius: 12, background: 'white', padding: '12px 14px 12px 40px', color: T.suave, fontSize: 16}}>
        <span style={{position: 'absolute', left: 14, top: 12}}>🔍︎</span>Buscar: nombre, talla o color
      </Abs>
      <Abs r={{x: 16, y: 212, w: 420, h: 40}} style={{display: 'flex', gap: 8}}>
        {['Todas', 'Camiseta básica', 'Oversize', 'Polo'].map((c, i) => (
          <span key={c} style={{whiteSpace: 'nowrap', borderRadius: 99, padding: '8px 14px', fontWeight: 700, fontSize: 14, border: `1px solid ${i === 0 ? T.morado : T.borde}`, background: i === 0 ? T.morado : 'white', color: i === 0 ? 'white' : T.tinta}}>{c}</span>
        ))}
      </Abs>
      <Abs r={{x: 16, y: 272, w: 398}}>
        <h2 style={{fontFamily: TIT, fontSize: 19, fontWeight: 600, color: T.morado, margin: 0}}>Camiseta básica</h2>
      </Abs>
      {PRODUCTOS.map((p, i) => {
        const r = tile(i);
        const n = cuenta[i];
        const off = p.tono === 'gris';
        const pressed = CLICKS.some((c) => f >= c && f < c + 5 && i < 2 && ((i === 0 && (c === C.tapA1 || c === C.tapA2)) || (i === 1 && c === C.tapB)));
        return (
          <Abs key={i} r={r} style={{transform: pressed ? 'scale(0.97)' : undefined}}>
            <div style={{width: '100%', height: '100%', borderRadius: 16, border: `2px solid ${n > 0 ? T.morado : T.borde}`, background: n > 0 ? T.morado50 : 'white', padding: 12, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 4, opacity: off ? 0.5 : 1}}>
              <span style={{fontFamily: TIT, fontSize: 24, fontWeight: 700, color: T.tinta, lineHeight: 1}}>{p.talla}</span>
              <span style={{display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, color: T.tinta}}><Muestra hex={p.hex} /> {p.color}</span>
              <span style={{fontSize: 12, color: T.suave}}>Manga corta · Algodón</span>
              <span style={{marginTop: 'auto', fontWeight: 700, color: T.morado, fontSize: 16}}>{pesos(45000)}</span>
              <span style={{borderRadius: 99, padding: '2px 8px', fontSize: 12, fontWeight: 700, ...TONOS[p.tono]}}>{p.estado}</span>
            </div>
            {n > 0 ? (
              <span style={{position: 'absolute', right: 8, top: 8, width: 32, height: 32, borderRadius: 99, background: T.morado, color: 'white', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{n}</span>
            ) : null}
          </Abs>
        );
      })}
      <Abs r={COBRAR}>
        {unidades > 0 ? (
          <div style={{width: '100%', height: '100%', borderRadius: 16, background: T.morado, color: 'white', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px', boxSizing: 'border-box', boxShadow: '0 12px 30px rgba(45,10,114,0.35)', transform: f >= C.cobrar && f < C.cobrar + 5 ? 'scale(0.98)' : undefined}}>
            <span style={{fontSize: 22}}>🛍︎</span>
            <span style={{flex: 1}}>
              <span style={{display: 'block', fontSize: 14, opacity: 0.8}}>{unidades} {unidades === 1 ? 'camiseta' : 'camisetas'}</span>
              <span style={{display: 'block', fontFamily: TIT, fontSize: 24, fontWeight: 700}}>{pesos(45000 * unidades)}</span>
            </span>
            <span style={{background: 'white', color: T.morado, borderRadius: 12, padding: '8px 16px', fontWeight: 700, fontSize: 18}}>Cobrar ›</span>
          </div>
        ) : (
          <p style={{margin: 0, borderRadius: 16, border: `1px dashed ${T.borde}`, background: 'rgba(255,255,255,0.9)', padding: '12px 16px', textAlign: 'center', color: T.suave, fontSize: 15}}>
            Toca una camiseta para agregarla. Cada toque suma una.
          </p>
        )}
      </Abs>
    </>
  );
};

const Opcion: React.FC<{r: {x: number; y: number; w: number; h: number}; activa: boolean; children: React.ReactNode}> = ({r, activa, children}) => (
  <Abs r={r} style={{borderRadius: 12, border: `2px solid ${activa ? T.morado : T.borde}`, background: activa ? T.morado : 'white', color: activa ? 'white' : T.tinta, fontWeight: 700, fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    {children}
  </Abs>
);

/* Paso 2: cobrar */
const PasoCobrar: React.FC<{f: number}> = ({f}) => {
  const efectivo = f >= C.efectivo;
  const billete = f >= C.billete;
  const card: React.CSSProperties = {borderRadius: 16, border: `1px solid ${T.borde}`, background: 'white'};
  const fila = (y: number, det: string, cant: number, total: number) => (
    <Abs r={{x: 32, y, w: 366, h: 70}} style={{display: 'flex', alignItems: 'center', gap: 10, borderTop: y > 120 ? `1px solid ${T.borde}` : undefined}}>
      <div style={{flex: 1}}>
        <div style={{fontWeight: 700, fontSize: 16, color: T.tinta}}>Camiseta básica</div>
        <div style={{fontSize: 14, color: T.suave}}>{det} · {cant} × {pesos(45000)}</div>
      </div>
      <div style={{fontWeight: 700, fontSize: 16, color: T.tinta}}>{pesos(total)}</div>
    </Abs>
  );
  return (
    <>
      <Abs r={{x: 16, y: 54, w: 300}} style={{fontWeight: 700, color: T.morado, fontSize: 16}}>‹ Agregar más camisetas</Abs>
      <Abs r={{x: 16, y: 88, w: 398, h: 200}} style={card} />
      <Abs r={{x: 32, y: 100, w: 300}} style={{fontFamily: TIT, fontSize: 20, fontWeight: 600, color: T.morado}}>Lo que se lleva</Abs>
      {fila(132, 'M · Negro', 2, 90000)}
      {fila(204, 'L · Blanco', 1, 45000)}
      <Abs r={{x: 16, y: 300, w: 398, h: 540}} style={card} />
      <Abs r={{x: 32, y: 312, w: 200}} style={{fontFamily: TIT, fontSize: 20, fontWeight: 600, color: T.morado}}>Total</Abs>
      <Abs r={{x: 32, y: 340, w: 360}} style={{fontFamily: TIT, fontSize: 38, fontWeight: 700, color: T.morado}}>{pesos(135000)}</Abs>
      <Abs r={{x: 32, y: 400, w: 360}} style={{fontWeight: 700, fontSize: 16}}>¿Cuánto paga ahora?</Abs>
      <Opcion r={{x: 32, y: 428, w: 175, h: 50}} activa>Todo</Opcion>
      <Opcion r={{x: 223, y: 428, w: 175, h: 50}} activa={false}>Una parte (abono)</Opcion>
      <Abs r={{x: 32, y: 516, w: 360}} style={{fontWeight: 700, fontSize: 16}}>¿Cómo paga?</Abs>
      <Opcion r={{...EFECTIVO}} activa={efectivo}>Efectivo</Opcion>
      <Opcion r={{x: 223, y: 548, w: 175, h: 50}} activa={false}>Nequi</Opcion>
      <Opcion r={{x: 32, y: 606, w: 175, h: 50}} activa={false}>Transferencia</Opcion>
      <Opcion r={{x: 223, y: 606, w: 175, h: 50}} activa={false}>Tarjeta</Opcion>
      {efectivo ? (
        <>
          <Abs r={{x: 32, y: 672, w: 380}} style={{fontWeight: 700, fontSize: 16, opacity: interpolate(f, [C.efectivo, C.efectivo + 6], [0, 1], {extrapolateRight: 'clamp'})}}>
            ¿Con cuánto paga? <span style={{fontWeight: 400, color: T.suave}}>(para saber el cambio)</span>
          </Abs>
          {[{t: 'Exacto', x: 32, w: 110}, {t: pesos(140000), x: 154, w: 118}, {t: pesos(150000), x: 280, w: 118}].map((b, i) => (
            <Abs key={i} r={{x: b.x, y: 704, w: b.w, h: 44}} style={{borderRadius: 99, border: `2px solid ${i === 2 && billete ? T.morado : T.borde}`, background: i === 2 && billete ? T.morado : 'white', color: i === 2 && billete ? 'white' : T.tinta, fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{b.t}</Abs>
          ))}
        </>
      ) : null}
      {billete ? (
        <Abs r={{x: 32, y: 760, w: 366, h: 64}} style={{borderRadius: 12, background: 'rgba(254,189,91,0.25)', border: `2px solid ${T.amarillo}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 16px', transform: `scale(${interpolate(f, [C.billete, C.billete + 5, C.billete + 9], [0.9, 1.04, 1], {extrapolateRight: 'clamp'})})`}}>
          <span style={{fontWeight: 600, fontSize: 15}}>Devuelve</span>
          <span style={{fontFamily: TIT, fontSize: 30, fontWeight: 700, color: T.morado}}>{pesos(15000)}</span>
        </Abs>
      ) : null}
      <Abs r={REGISTRAR} style={{borderRadius: 16, background: billete ? T.morado : T.morado100, color: billete ? 'white' : T.suave, fontWeight: 800, fontSize: 19, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: f >= C.registrar && f < C.registrar + 5 ? 'scale(0.98)' : undefined}}>
        Registrar venta
      </Abs>
    </>
  );
};

/* Paso 3: venta registrada */
const PasoListo: React.FC<{f: number}> = ({f}) => {
  const t = f - C.pasoC;
  const pop = interpolate(t, [0, 6, 10], [0.5, 1.1, 1], {extrapolateRight: 'clamp'});
  return (
    <>
      <Abs r={{x: 175, y: 110, w: 80, h: 80}} style={{borderRadius: 99, background: 'rgba(17,207,219,0.15)', color: T.turquesa, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 44, fontWeight: 800, transform: `scale(${pop})`}}>✓</Abs>
      <Abs r={{x: 16, y: 210, w: 398}} style={{textAlign: 'center'}}>
        <h2 style={{fontFamily: TIT, fontSize: 30, fontWeight: 600, color: T.morado, margin: 0}}>¡Venta registrada!</h2>
        <p style={{margin: '6px 0 0', fontSize: 18, color: T.suave}}>Venta <strong style={{color: T.tinta}}>V-0148</strong> · {pesos(135000)}</p>
      </Abs>
      <Abs r={{x: 16, y: 300, w: 398, h: 112}} style={{borderRadius: 16, border: `2px solid ${T.amarillo}`, background: 'rgba(254,189,91,0.2)', padding: 16, textAlign: 'center'}}>
        <div style={{fontWeight: 600, color: T.tinta}}>Devuelve al cliente</div>
        <div style={{fontFamily: TIT, fontSize: 44, fontWeight: 700, color: T.morado}}>{pesos(15000)}</div>
      </Abs>
      <Abs r={{x: 16, y: 428, w: 398, h: 76}} style={{borderRadius: 12, background: 'rgba(17,207,219,0.12)', border: '1px solid rgba(17,207,219,0.4)', padding: '12px 14px', fontSize: 15, color: T.tinta, opacity: interpolate(t, [8, 16], [0, 1], {extrapolateRight: 'clamp'})}}>
        Entregada: el cliente se lleva sus camisetas. El inventario ya se descontó.
      </Abs>
      <Abs r={{x: 16, y: 524, w: 398, h: 56}} style={{borderRadius: 14, background: T.morado, color: 'white', fontWeight: 800, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>+ Nueva venta</Abs>
      {['WhatsApp', 'Comprobante'].map((b, i) => (
        <Abs key={b} r={{x: 16 + i * 207, y: 592, w: 191, h: 46}} style={{borderRadius: 12, border: `1px solid ${T.borde}`, background: 'white', color: T.morado, fontWeight: 600, fontSize: 15, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{b}</Abs>
      ))}
    </>
  );
};

const PASOS = [
  {desde: 0, n: '1', t: 'Toca lo que se lleva'},
  {desde: C.pasoB, n: '2', t: 'Cobra y calcula el cambio'},
  {desde: C.pasoC, n: '3', t: 'El inventario se descuenta solo'},
];

export const DemoVenta: React.FC = () => {
  const f = useCurrentFrame();
  const S = 1.64; // escala del lienzo del celular
  const paso = f >= C.pasoC ? 2 : f >= C.pasoB ? 1 : 0;
  const swap = (at: number) => interpolate(f, [at, at + 8], [40, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cur = cursorAt(f, PATH);
  const p = PASOS[paso];
  const capIn = interpolate(f - p.desde, [0, 8], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 35%, #3d1590 0%, #1a0645 60%, #0d0326 100%)', fontFamily: SANS}}>
      <div style={{position: 'absolute', top: 70, width: '100%', textAlign: 'center', color: 'white'}}>
        <div style={{fontSize: 30, letterSpacing: 6, fontWeight: 700, color: T.turquesa}}>VENTA RÁPIDA</div>
        <div style={{fontSize: 26, opacity: 0.75, marginTop: 4}}>App de ventas e inventario · hecha por advance</div>
      </div>
      {/* celular */}
      <div style={{position: 'absolute', left: (1080 - SW * S) / 2 - 14, top: 160, width: SW * S + 28, height: SH * S + 28, borderRadius: 80, background: '#0b0716', boxShadow: '0 40px 100px rgba(0,0,0,0.5)', padding: 14, boxSizing: 'border-box'}}>
        <div style={{width: SW * S, height: SH * S, borderRadius: 66, overflow: 'hidden', position: 'relative', background: T.fondo}}>
          <div data-qc="product" style={{width: SW, height: SH, transform: `scale(${S})`, transformOrigin: '0 0', position: 'relative', fontFamily: SANS, color: T.tinta}}>
            <Abs r={{x: 24, y: 14, w: 382, h: 24}} style={{display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 15}}>
              <span>9:41</span><span>●●● 5G</span>
            </Abs>
            <div style={{position: 'absolute', inset: 0, transform: `translateX(${paso === 0 ? 0 : 0}px)`}}>
              {paso === 0 ? <PasoElegir f={f} /> : null}
              {paso === 1 ? <div style={{position: 'absolute', inset: 0, transform: `translateX(${swap(C.pasoB)}px)`, opacity: 1 - swap(C.pasoB) / 40}}><PasoCobrar f={f} /></div> : null}
              {paso === 2 ? <div style={{position: 'absolute', inset: 0, transform: `translateY(${swap(C.pasoC)}px)`, opacity: 1 - swap(C.pasoC) / 40}}><PasoListo f={f} /></div> : null}
            </div>
            <Cursor x={cur.x} y={cur.y} clicks={CLICKS} frame={f} size={26} rippleColor="rgba(17,207,219,0.8)" opacity={f > C.pasoC + 30 ? 0 : 1} />
          </div>
        </div>
      </div>
      {/* paso actual */}
      <div style={{position: 'absolute', bottom: 70, width: '100%', display: 'flex', justifyContent: 'center', opacity: capIn, transform: `translateY(${(1 - capIn) * 20}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18, background: 'rgba(255,255,255,0.12)', borderRadius: 99, padding: '16px 34px 16px 16px', color: 'white', fontSize: 40, fontWeight: 800}}>
          <span style={{width: 60, height: 60, borderRadius: 99, background: T.turquesa, color: T.morado, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: TIT}}>{p.n}</span>
          {p.t}
        </div>
      </div>
      {CLICKS.map((c) => (
        <Sequence key={c} from={c} durationInFrames={20} layout="none">
          <Audio src={staticFile('audio/pop.wav')} volume={0.6} />
        </Sequence>
      ))}
      <Sequence from={C.pasoC} durationInFrames={45} layout="none">
        <Audio src={staticFile('audio/success.wav')} volume={0.6} />
      </Sequence>
      <Audio src={staticFile('audio/musica.wav')} volume={(fr) => 0.45 * Math.min(1, (390 - fr) / 25)} />
    </AbsoluteFill>
  );
};
