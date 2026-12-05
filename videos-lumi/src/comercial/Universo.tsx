import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {Caminante, CY, H, Nebula, VIO, W, Warp, cl, ease} from './comun';

/* Mini interfaces que flotan en el espacio */
export const Telefono: React.FC<{w: number; hue?: number; on?: number}> = ({w, hue = 0, on = 1}) => (
  <div style={{width: w, height: w * 2.05, borderRadius: w * 0.16, background: '#0B0F1E', border: `${w * 0.035}px solid #2A3355`, boxShadow: `0 0 ${w * 0.4}px rgba(91,227,255,0.35)`, padding: w * 0.06, boxSizing: 'border-box'}}>
    <div style={{width: '100%', height: '100%', borderRadius: w * 0.11, overflow: 'hidden', opacity: on, background: `linear-gradient(160deg, hsl(${220 + hue},90%,55%), hsl(${265 + hue},80%,35%))`, padding: w * 0.07, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: w * 0.06}}>
      <div style={{height: w * 0.07, width: '45%', background: 'rgba(255,255,255,0.8)', borderRadius: 99}} />
      <div style={{height: w * 0.45, background: 'rgba(255,255,255,0.18)', borderRadius: w * 0.06}} />
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: w * 0.05}}>
        {new Array(6).fill(0).map((_, i) => (
          <div key={i} style={{aspectRatio: '1', borderRadius: w * 0.05, background: i % 2 ? 'rgba(91,227,255,0.8)' : 'rgba(255,255,255,0.35)'}} />
        ))}
      </div>
      <div style={{height: w * 0.06, width: '80%', background: 'rgba(255,255,255,0.4)', borderRadius: 99}} />
      <div style={{height: w * 0.06, width: '60%', background: 'rgba(255,255,255,0.3)', borderRadius: 99}} />
    </div>
  </div>
);

export const Navegador: React.FC<{w: number; hue?: number}> = ({w, hue = 0}) => (
  <div style={{width: w, height: w * 0.68, borderRadius: w * 0.03, background: 'rgba(12,18,40,0.92)', border: '2px solid rgba(91,227,255,0.55)', boxShadow: `0 0 ${w * 0.15}px rgba(91,227,255,0.35)`, overflow: 'hidden'}}>
    <div style={{height: w * 0.06, background: 'rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: w * 0.015, paddingLeft: w * 0.03}}>
      {['#FF5F57', '#FFBD2E', '#28C840'].map((c) => (
        <div key={c} style={{width: w * 0.02, height: w * 0.02, borderRadius: 99, background: c}} />
      ))}
      <div style={{marginLeft: w * 0.04, height: w * 0.025, width: '45%', borderRadius: 99, background: 'rgba(255,255,255,0.12)'}} />
    </div>
    <div style={{padding: w * 0.05, display: 'flex', gap: w * 0.04}}>
      <div style={{flex: 1, display: 'flex', flexDirection: 'column', gap: w * 0.025}}>
        <div style={{height: w * 0.05, width: '85%', borderRadius: 6, background: 'white'}} />
        <div style={{height: w * 0.05, width: '60%', borderRadius: 6, background: CY}} />
        <div style={{height: w * 0.022, width: '90%', borderRadius: 6, background: 'rgba(255,255,255,0.3)'}} />
        <div style={{height: w * 0.022, width: '70%', borderRadius: 6, background: 'rgba(255,255,255,0.3)'}} />
        <div style={{marginTop: w * 0.02, height: w * 0.06, width: '40%', borderRadius: 99, background: `hsl(${225 + hue},95%,60%)`}} />
      </div>
      <div style={{width: '42%', aspectRatio: '1', borderRadius: w * 0.03, background: `linear-gradient(140deg, hsl(${200 + hue},90%,60%), ${VIO})`}} />
    </div>
  </div>
);

export const Tarjeta: React.FC<{w: number; kind: number}> = ({w, kind}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{width: w, height: w * 0.62, borderRadius: w * 0.06, background: 'rgba(14,20,46,0.9)', border: '2px solid rgba(138,92,255,0.6)', boxShadow: `0 0 ${w * 0.15}px rgba(138,92,255,0.4)`, padding: w * 0.07, boxSizing: 'border-box', display: 'flex', alignItems: 'flex-end', gap: w * 0.04}}>
      {kind === 0
        ? new Array(6).fill(0).map((_, i) => (
            <div key={i} style={{flex: 1, height: `${30 + 60 * Math.abs(Math.sin(frame / 12 + i))}%`, borderRadius: 4, background: i % 2 ? CY : VIO}} />
          ))
        : kind === 1
          ? (
            <svg viewBox="0 0 100 60" width="100%" height="100%">
              <polyline points="0,50 18,38 34,42 52,22 70,28 100,6" fill="none" stroke={CY} strokeWidth={3} />
              <circle cx={100} cy={6} r={4} fill="white" />
            </svg>
          )
          : (
            <div style={{display: 'flex', flexDirection: 'column', gap: w * 0.05, width: '100%'}}>
              <div style={{alignSelf: 'flex-start', background: 'rgba(255,255,255,0.15)', height: w * 0.1, width: '60%', borderRadius: 99}} />
              <div style={{alignSelf: 'flex-end', background: CY, height: w * 0.1, width: '70%', borderRadius: 99}} />
            </div>
          )}
    </div>
  );
};

type Obj = {x: number; y: number; z: number; type: number; size: number; ry: number; seed: number};
const OBJS: Obj[] = new Array(26).fill(0).map((_, i) => {
  const ang = random(`oa${i}`) * Math.PI * 2;
  const rad = 260 + random(`or${i}`) * 650;
  return {
    x: Math.cos(ang) * rad,
    y: Math.sin(ang) * rad * 1.5,
    z: -300 - i * 260 - random(`oz${i}`) * 120,
    type: i % 4,
    size: 260 + random(`os${i}`) * 140,
    ry: (random(`ory${i}`) - 0.5) * 60,
    seed: i,
  };
});

const P = 1100;

/** Vuelo de cámara a través del espacio con objetos digitales y conexiones luminosas. */
export const Espacio: React.FC<{speed?: number; startZ?: number}> = ({speed = 38, startZ = 0}) => {
  const frame = useCurrentFrame();
  const camZ = startZ + frame * speed;
  const placed = OBJS.map((o) => {
    let z = o.z + camZ;
    const span = 26 * 260 + 400;
    while (z > 600) z -= span;
    const s = P / (P - z);
    return {o, z, s, sx: W / 2 + o.x * s, sy: H / 2 + o.y * s};
  }).filter((p) => p.z > -7000 && p.z < 900);
  const sorted = [...placed].sort((a, b) => a.z - b.z);
  const near = placed.filter((p) => p.z > -2600);
  return (
    <AbsoluteFill>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {near.map((a, i) => {
          const b = near[(i + 1) % near.length];
          if (!b || a === b) return null;
          const k = (frame * 0.03 + i * 0.37) % 1;
          return (
            <g key={i} opacity={Math.min(1, (a.z + 2600) / 1500)}>
              <line x1={a.sx} y1={a.sy} x2={b.sx} y2={b.sy} stroke={i % 2 ? CY : VIO} strokeWidth={1.6} opacity={0.5} />
              <circle cx={a.sx + (b.sx - a.sx) * k} cy={a.sy + (b.sy - a.sy) * k} r={5} fill="white" style={{filter: 'drop-shadow(0 0 6px #5BE3FF)'}} />
            </g>
          );
        })}
      </svg>
      {sorted.map(({o, z, s, sx, sy}) => {
        const fadeIn = interpolate(z, [-6500, -4500], [0, 1], cl);
        const fadeOut = interpolate(z, [300, 650], [1, 0], cl);
        const w = o.size;
        const el = o.type === 0 ? <Telefono w={w * 0.55} hue={o.seed * 9} /> : o.type === 1 ? <Navegador w={w * 1.2} hue={o.seed * 7} /> : <Tarjeta w={w} kind={o.seed % 3} />;
        return (
          <div
            key={o.seed}
            style={{
              position: 'absolute',
              left: sx,
              top: sy,
              transform: `translate(-50%, -50%) scale(${s}) perspective(900px) rotateY(${o.ry + Math.sin((frame + o.seed * 10) / 30) * 8}deg) rotateX(${Math.cos((frame + o.seed * 7) / 35) * 6}deg)`,
              opacity: fadeIn * fadeOut,
              filter: z < -3500 ? `blur(${Math.min(4, (-3500 - z) / 600)}px)` : undefined,
            }}
          >
            {el}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/** 4.3–7 s: la persona entra al universo digital. */
export const Universo: React.FC = () => {
  const frame = useCurrentFrame();
  const flash = interpolate(frame, [0, 14], [1, 0], cl);
  const walkerY = interpolate(frame, [0, 70], [1850, 2700], {...cl, easing: (t) => t * t});
  const walkerH = interpolate(frame, [0, 70], [760, 1500], {...cl, easing: (t) => t * t});
  const reveal = interpolate(frame, [0, 20], [1.25, 1], {...cl, easing: ease});
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${reveal})`}}>
        <Nebula />
        <Warp speed={1.6} />
        <Espacio speed={42} />
      </AbsoluteFill>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        <Caminante x={W / 2} y={walkerY} h={walkerH} t={frame + 130} rim={1} walk={false} />
      </svg>
      <AbsoluteFill style={{background: 'white', opacity: flash}} />
    </AbsoluteFill>
  );
};
