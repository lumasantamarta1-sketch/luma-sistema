import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {CY, FONT, H, Nebula, VIO, W, Warp, cl, ease} from './comun';

/** Envoltura de cada golpe: entra con zoom + desenfoque, sale acelerando. */
const Golpe: React.FC<{label: string; hue?: number; children: React.ReactNode}> = ({label, hue = 0, children}) => {
  const frame = useCurrentFrame();
  const {durationInFrames: d} = useVideoConfig();
  const inP = interpolate(frame, [0, 7], [0, 1], {...cl, easing: ease});
  const out = interpolate(frame, [d - 5, d], [0, 1], cl);
  const scale = 1.35 - 0.35 * inP + out * 0.25 + frame * 0.002;
  const blur = (1 - inP) * 14 + out * 10;
  return (
    <AbsoluteFill style={{overflow: 'hidden', fontFamily: FONT}}>
      <AbsoluteFill style={{filter: `hue-rotate(${hue}deg)`}}>
        <Nebula shift={hue} />
      </AbsoluteFill>
      <Warp speed={2.6} count={110} opacity={0.8} />
      <AbsoluteFill style={{transform: `scale(${scale})`, filter: `blur(${blur}px)`, opacity: 1 - out * 0.4}}>{children}</AbsoluteFill>
      <div style={{position: 'absolute', top: 210, width: '100%', display: 'flex', justifyContent: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 18, color: CY, fontSize: 34, fontWeight: 700, letterSpacing: 10, opacity: inP, transform: `translateY(${(1 - inP) * -20}px)`}}>
          <div style={{width: 50, height: 3, background: CY}} />
          {label}
          <div style={{width: 50, height: 3, background: CY}} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const fly = (frame: number, at: number, seed: string) => {
  const p = interpolate(frame, [at, at + 6], [0, 1], {...cl, easing: ease});
  const a = random(seed) * Math.PI * 2;
  return {
    opacity: p,
    transform: `translate(${Math.cos(a) * 380 * (1 - p)}px, ${Math.sin(a) * 380 * (1 - p)}px) scale(${1 + (1 - p) * 0.6})`,
    boxShadow: p > 0.95 && p <= 1 ? undefined : undefined,
  } as React.CSSProperties;
};

/* a) Una página web se construye en el aire */
export const WebSeConstruye: React.FC = () => {
  const frame = useCurrentFrame();
  const piece = (at: number, k: string, style: React.CSSProperties, children?: React.ReactNode) => (
    <div style={{...style, ...fly(frame, at, k), borderRadius: 18}}>{children}</div>
  );
  return (
    <Golpe label="PÁGINAS WEB">
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1400}}>
        <div style={{width: 800, height: 1160, transform: 'rotateY(-14deg) rotateX(9deg)', position: 'relative'}}>
          {/* plano azul (blueprint) */}
          <div style={{position: 'absolute', inset: 0, border: `3px solid ${CY}`, borderRadius: 30, backgroundImage: 'linear-gradient(rgba(91,227,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(91,227,255,0.15) 1px, transparent 1px)', backgroundSize: '40px 40px', boxShadow: '0 0 80px rgba(91,227,255,0.35)', backgroundColor: 'rgba(8,14,36,0.85)'} as React.CSSProperties} />
          <div style={{position: 'absolute', inset: 36, display: 'flex', flexDirection: 'column', gap: 26}}>
            {piece(1, 'n', {height: 64, background: 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 18}, (
              <>
                <div style={{width: 120, height: 22, borderRadius: 99, background: 'white'}} />
                <div style={{flex: 1}} />
                {[0, 1, 2].map((i) => <div key={i} style={{width: 70, height: 14, borderRadius: 99, background: 'rgba(255,255,255,0.45)'}} />)}
              </>
            ))}
            {piece(4, 't1', {height: 70, width: '88%', background: 'white'})}
            {piece(6, 't2', {height: 70, width: '62%', background: CY})}
            {piece(8, 'img', {height: 330, background: `linear-gradient(135deg, #2F5BFF, ${VIO})`, position: 'relative', overflow: 'hidden'}, (
              <div style={{position: 'absolute', right: 40, bottom: 40, width: 160, height: 160, borderRadius: 99, background: 'rgba(255,255,255,0.25)'}} />
            ))}
            <div style={{display: 'flex', gap: 22}}>
              {[11, 13, 15].map((a, i) => piece(a, `c${i}`, {flex: 1, height: 210, background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(91,227,255,0.5)', padding: 20, boxSizing: 'border-box'}, (
                <div style={{width: 60, height: 60, borderRadius: 16, background: i === 1 ? VIO : CY}} />
              )))}
            </div>
            {piece(18, 'btn', {height: 90, width: 360, alignSelf: 'center', borderRadius: 99, background: '#2F5BFF', boxShadow: '0 0 40px rgba(47,91,255,0.8)'})}
          </div>
          {/* escáner de luz */}
          <div style={{position: 'absolute', left: -20, right: -20, top: `${interpolate(frame, [0, 26], [0, 100], cl)}%`, height: 6, background: 'white', boxShadow: `0 0 40px 10px ${CY}`, opacity: interpolate(frame, [20, 28], [1, 0], cl)}} />
        </div>
      </AbsoluteFill>
    </Golpe>
  );
};

/* b) Una aplicación móvil cobra vida */
export const AppCobraVida: React.FC = () => {
  const frame = useCurrentFrame();
  const rot = interpolate(frame, [0, 22], [-55, 10], {...cl, easing: ease});
  const on = interpolate(frame, [6, 9], [0, 1], cl);
  const banner = interpolate(frame, [18, 24], [0, 1], {...cl, easing: ease});
  return (
    <Golpe label="APLICACIONES" hue={25}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1300}}>
        {/* anillos */}
        {[0, 1, 2].map((i) => (
          <div key={i} style={{position: 'absolute', width: 700 + i * 180, height: 700 + i * 180, borderRadius: '50%', border: `2px solid ${i % 2 ? VIO : CY}`, opacity: 0.35 * on, transform: `rotateX(70deg) rotateZ(${frame * (i % 2 ? -3 : 3)}deg)`}} />
        ))}
        <div style={{width: 470, height: 960, borderRadius: 76, background: '#0A0E1C', border: '14px solid #2B3458', transform: `rotateY(${rot}deg) rotateX(6deg)`, boxShadow: `0 0 ${120 * on}px rgba(91,227,255,0.5)`, padding: 22, boxSizing: 'border-box'}}>
          <div style={{width: '100%', height: '100%', borderRadius: 54, overflow: 'hidden', position: 'relative', background: on ? 'linear-gradient(165deg, #2F5BFF, #6C3CF0 60%, #1A0F45)' : '#05060C'}}>
            <AbsoluteFill style={{background: 'white', opacity: interpolate(frame, [6, 8, 12], [0, 0.9, 0], cl)}} />
            <div style={{padding: 34, display: 'flex', flexDirection: 'column', gap: 26}}>
              <div style={{color: 'white', fontSize: 40, fontWeight: 700, opacity: on}}>Hola 👋</div>
              <div style={{height: 200, borderRadius: 30, background: 'rgba(255,255,255,0.18)', ...fly(frame, 9, 'h')}} />
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20}}>
                {new Array(9).fill(0).map((_, i) => {
                  const p = interpolate(frame, [10 + i * 1.2, 14 + i * 1.2], [0, 1], {...cl, easing: ease});
                  return <div key={i} style={{aspectRatio: '1', borderRadius: 26, background: i % 3 === 1 ? CY : i % 3 === 2 ? 'rgba(255,255,255,0.85)' : '#8A5CFF', transform: `scale(${p})`, boxShadow: '0 8px 20px rgba(0,0,0,0.25)'}} />;
                })}
              </div>
            </div>
            <div style={{position: 'absolute', left: 24, right: 24, top: 24, transform: `translateY(${(banner - 1) * 160}px)`, background: 'rgba(255,255,255,0.95)', borderRadius: 26, padding: '20px 26px', display: 'flex', gap: 16, alignItems: 'center'}}>
              <div style={{width: 46, height: 46, borderRadius: 14, background: '#2F5BFF'}} />
              <div style={{fontSize: 28, fontWeight: 700, color: '#101530'}}>Nuevo pedido ✓</div>
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </Golpe>
  );
};

/* c) Plataformas conectadas con líneas luminosas */
const NODOS = ['WordPress', 'Tienda', 'CRM', 'WhatsApp', 'Pagos', 'App'];
export const Conexiones: React.FC = () => {
  const frame = useCurrentFrame();
  const cx = W / 2;
  const cy = 1000;
  const R = 360;
  const pos = NODOS.map((_, i) => {
    const a = -Math.PI / 2 + (i / NODOS.length) * Math.PI * 2 + frame * 0.004;
    return [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 1.12] as [number, number];
  });
  return (
    <Golpe label="INTEGRACIONES" hue={-20}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {pos.map(([x, y], i) => {
          const draw = interpolate(frame, [4 + i, 12 + i], [0, 1], cl);
          const [nx, ny] = pos[(i + 1) % pos.length];
          const d2 = interpolate(frame, [12 + i, 20 + i], [0, 1], cl);
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={cx + (x - cx) * draw} y2={cy + (y - cy) * draw} stroke={CY} strokeWidth={4} style={{filter: 'drop-shadow(0 0 10px #5BE3FF)'}} />
              <line x1={x} y1={y} x2={x + (nx - x) * d2} y2={y + (ny - y) * d2} stroke={VIO} strokeWidth={3} opacity={0.8} style={{filter: 'drop-shadow(0 0 8px #8A5CFF)'}} />
              {[0, 0.5].map((o) => {
                const k = ((frame * 0.06 + o + i * 0.13) % 1) * draw;
                return <circle key={o} cx={cx + (x - cx) * k} cy={cy + (y - cy) * k} r={8} fill="white" opacity={draw} style={{filter: 'drop-shadow(0 0 8px white)'}} />;
              })}
            </g>
          );
        })}
      </svg>
      {pos.map(([x, y], i) => {
        const p = interpolate(frame, [2 + i * 1.5, 8 + i * 1.5], [0, 1], {...cl, easing: ease});
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, -50%) scale(${p})`, width: 200, height: 200, borderRadius: '50%', background: 'rgba(10,16,40,0.92)', border: `3px solid ${CY}`, boxShadow: '0 0 40px rgba(91,227,255,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: NODOS[i].length > 7 ? 30 : 36, fontWeight: 700}}>
            {NODOS[i]}
          </div>
        );
      })}
      <div style={{position: 'absolute', left: cx, top: cy, transform: `translate(-50%, -50%) scale(${1 + Math.sin(frame / 3) * 0.04})`, width: 230, height: 230, borderRadius: '50%', background: `radial-gradient(circle, #FFFFFF 0%, ${CY} 45%, #2F5BFF 100%)`, boxShadow: `0 0 120px ${CY}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#06102E', fontSize: 46, fontWeight: 800, letterSpacing: 4}}>
        API
      </div>
    </Golpe>
  );
};

/* d) Una automatización ejecuta múltiples procesos */
const PASOS = ['Nuevo pedido', 'Factura generada', 'Inventario actualizado', 'Envío programado', 'Cliente notificado'];
export const Automatizacion: React.FC = () => {
  const frame = useCurrentFrame();
  const n = Math.round(interpolate(frame, [0, 30], [0, 1248], {...cl, easing: ease}));
  return (
    <Golpe label="AUTOMATIZACIÓN" hue={40}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: 34, width: 760}}>
          <div style={{position: 'absolute', left: 58, top: 40, bottom: 40, width: 6, background: 'rgba(91,227,255,0.25)'}} />
          <div style={{position: 'absolute', left: 58, top: 40, width: 6, height: `${interpolate(frame, [2, 24], [0, 88], cl)}%`, background: CY, boxShadow: `0 0 20px ${CY}`}} />
          {PASOS.map((p, i) => {
            const at = 3 + i * 4.5;
            const on = interpolate(frame, [at, at + 3], [0, 1], cl);
            return (
              <div key={p} style={{display: 'flex', alignItems: 'center', gap: 30, transform: `translateX(${(1 - on) * 60}px)`, opacity: 0.35 + on * 0.65}}>
                <div style={{width: 122, height: 122, borderRadius: 32, background: on > 0.5 ? CY : 'rgba(14,20,46,0.95)', border: `3px solid ${CY}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, color: '#04102A', fontWeight: 800, boxShadow: on > 0.5 ? `0 0 40px ${CY}` : 'none', zIndex: 1}}>
                  {on > 0.5 ? '✓' : ''}
                </div>
                <div style={{fontSize: 46, fontWeight: 700, color: 'white'}}>{p}</div>
              </div>
            );
          })}
        </div>
        <div style={{position: 'absolute', bottom: 260, textAlign: 'center', color: 'white'}}>
          <div style={{fontSize: 96, fontWeight: 800, color: CY, textShadow: `0 0 30px ${CY}`}}>{n.toLocaleString('es-CO').replace(/,/g, '.')}</div>
          <div style={{fontSize: 30, letterSpacing: 8, color: '#BFD3FF'}}>PROCESOS EN SEGUNDOS</div>
        </div>
      </AbsoluteFill>
    </Golpe>
  );
};

/* e) Una interfaz inteligente responde al instante */
export const InterfazIA: React.FC = () => {
  const frame = useCurrentFrame();
  const q = 'Necesito una tienda online';
  const typed = q.slice(0, Math.floor(interpolate(frame, [3, 15], [0, q.length], cl)));
  const reply = interpolate(frame, [18, 22], [0, 1], {...cl, easing: ease});
  const chips = ['Diseño', 'Pagos', 'Inventario'];
  return (
    <Golpe label="INTELIGENCIA ARTIFICIAL" hue={-35}>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1400}}>
        <div style={{width: 860, borderRadius: 44, background: 'rgba(10,14,34,0.92)', border: '2px solid rgba(91,227,255,0.5)', boxShadow: '0 0 100px rgba(91,227,255,0.3)', padding: 46, transform: 'rotateX(8deg)', display: 'flex', flexDirection: 'column', gap: 34}}>
          <div style={{alignSelf: 'flex-end', background: '#2F5BFF', color: 'white', fontSize: 44, padding: '26px 34px', borderRadius: '34px 34px 8px 34px', minHeight: 56, minWidth: 80}}>
            {typed}
            {frame < 16 ? <span style={{opacity: frame % 6 < 3 ? 1 : 0}}>|</span> : null}
          </div>
          <div style={{alignSelf: 'flex-start', opacity: reply, transform: `scale(${0.7 + 0.3 * reply})`, transformOrigin: 'left bottom', display: 'flex', gap: 22, alignItems: 'flex-end'}}>
            <div style={{width: 84, height: 84, borderRadius: '50%', background: `radial-gradient(circle at 35% 35%, white, ${CY} 40%, ${VIO})`, boxShadow: `0 0 40px ${CY}`, flexShrink: 0}} />
            <div style={{background: 'rgba(255,255,255,0.1)', border: `2px solid ${CY}`, color: 'white', fontSize: 42, padding: '26px 34px', borderRadius: '34px 34px 34px 8px', lineHeight: 1.3}}>
              Lista. Diseño, pagos e inventario conectados.
            </div>
          </div>
          <div style={{display: 'flex', gap: 18, justifyContent: 'center'}}>
            {chips.map((c, i) => {
              const p = interpolate(frame, [24 + i * 3, 28 + i * 3], [0, 1], {...cl, easing: ease});
              return (
                <div key={c} style={{transform: `scale(${p})`, background: CY, color: '#04102A', fontWeight: 800, fontSize: 36, padding: '16px 28px', borderRadius: 99}}>
                  ✓ {c}
                </div>
              );
            })}
          </div>
        </div>
        <div style={{position: 'absolute', bottom: 300, color: CY, fontSize: 40, fontWeight: 700, letterSpacing: 6, opacity: reply}}>⚡ RESPUESTA AL INSTANTE</div>
      </AbsoluteFill>
    </Golpe>
  );
};
