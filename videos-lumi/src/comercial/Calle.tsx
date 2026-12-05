import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {Caminante, CY, H, TextoCine, VIO, W, cl, ease, easeIO} from './comun';

// Cámara en primera persona siguiendo al caminante por una calle de noche.
const VPY = 860; // horizonte
const F = 1000;
const CAMH = 1.7;

type P = [number, number];
const proj = (X: number, Y: number, Z: number): P => [W / 2 + (X * F) / Z, VPY + ((CAMH - Y) * F) / Z];
const poly = (pts: P[]) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// Grieta: línea quebrada vertical en el aire, frente a la cámara.
const CRACK_X = W / 2;
const CRACK_TOP = 260;
const CRACK_BOT = 900;
const CRACK_PTS: P[] = new Array(17).fill(0).map((_, i) => {
  const y = CRACK_TOP + ((CRACK_BOT - CRACK_TOP) * i) / 16;
  const x = CRACK_X + (i === 0 || i === 16 ? 0 : (random(`ck${i}`) - 0.5) * 70);
  return [x, y];
});
const BRANCHES = [3, 6, 9, 12, 14].map((i, k) => {
  const [x, y] = CRACK_PTS[i];
  const dir = k % 2 ? 1 : -1;
  const l = 50 + random(`br${k}`) * 70;
  return `M${x} ${y} L${x + dir * l * 0.5} ${y - 18 + random(`bq${k}`) * 10} L${x + dir * l} ${y - 8 - random(`bw${k}`) * 30}`;
});

const crackPath = CRACK_PTS.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ');

/** Lente de luz alrededor de la grieta, de semiancho w. */
const lens = (w: number) => {
  const right = CRACK_PTS.map(([x, y], i) => {
    const k = Math.sin((Math.PI * i) / 16);
    return [x + w * k, y] as P;
  });
  const left = CRACK_PTS.map(([x, y], i) => {
    const k = Math.sin((Math.PI * i) / 16);
    return [x - w * k, y] as P;
  }).reverse();
  return poly([...right, ...left]);
};

type Bld = {side: number; z0: number; len: number; h: number; depth: number; seed: number};
const BUILDINGS: Bld[] = [];
for (const side of [-1, 1]) {
  let z = 3;
  for (let i = 0; i < 12; i++) {
    const len = 5 + random(`l${side}${i}`) * 4;
    BUILDINGS.push({side, z0: z, len, h: 9 + random(`h${side}${i}`) * 22, depth: 8, seed: i * 7 + (side > 0 ? 100 : 0)});
    z += len + 0.6 + random(`g${side}${i}`) * 1.2;
  }
}

export const Calle: React.FC = () => {
  const frame = useCurrentFrame();
  const camZ = frame * 0.05;

  // Momentos clave (cuadros): 18 grieta · 40 se abre · 50–100 digitalización · 95–130 portal
  const crackGrow = interpolate(frame, [18, 30], [0, 1], cl);
  const open = interpolate(frame, [40, 70], [0, 1], {...cl, easing: ease});
  const digit = interpolate(frame, [48, 100], [0, 1], cl);
  const portal = interpolate(frame, [96, 132], [0, 1], {...cl, easing: easeIO});
  const lensW = open * 34 + portal * 900;
  const shake =
    (frame >= 18 && frame < 30 ? Math.sin(frame * 3.1) * (30 - frame) * 1.6 : 0) +
    (frame >= 40 && frame < 52 ? Math.sin(frame * 2.7) * (52 - frame) * 1.2 : 0);
  const push = 1 + portal * 1.6 + frame * 0.0012;
  const intensity = crackGrow * (0.75 + 0.25 * Math.sin(frame * 0.9));

  // Caminante: a 5 m al frente; en el portal se adelanta y entra a la grieta.
  const walkerZ = camZ + 5 + interpolate(frame, [80, 128], [0, 40], {...cl, easing: (t) => t * t});
  const [wx, wy] = proj(0, 0, walkerZ - camZ);
  const wh = (1.78 * F) / (walkerZ - camZ);

  const rel = (z: number) => Math.max(0.4, z - camZ);
  const bFill = `rgba(10,14,32,${1 - digit * 0.85})`;
  const wire = `rgba(91,227,255,${digit * 0.9})`;

  return (
    <AbsoluteFill style={{background: '#02030A', overflow: 'hidden'}}>
      <svg
        width={W}
        height={H}
        style={{position: 'absolute', transform: `translate(${shake}px, ${shake * 0.4}px) scale(${push})`, transformOrigin: `${CRACK_X}px 640px`}}
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#060818" />
            <stop offset="60%" stopColor="#141A3C" />
            <stop offset="100%" stopColor="#2A2350" />
          </linearGradient>
          <radialGradient id="lensFill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#BFF4FF" />
            <stop offset="75%" stopColor={CY} />
            <stop offset="100%" stopColor={VIO} />
          </radialGradient>
          <radialGradient id="crackGlow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor="rgba(91,227,255,0.55)" />
            <stop offset="100%" stopColor="rgba(91,227,255,0)" />
          </radialGradient>
          <filter id="blur8">
            <feGaussianBlur stdDeviation="8" />
          </filter>
          <filter id="blur3">
            <feGaussianBlur stdDeviation="3" />
          </filter>
        </defs>
        <rect width={W} height={VPY + 2} fill="url(#sky)" />
        {/* luz de la ciudad en el horizonte */}
        <ellipse cx={W / 2} cy={VPY} rx={700} ry={120} fill="rgba(255,140,90,0.12)" filter="url(#blur8)" />
        {/* suelo */}
        <rect y={VPY} width={W} height={H - VPY} fill="#0C0E19" />
        <polygon points={poly([proj(-4, 0, 0.5), proj(4, 0, 0.5), proj(4, 0, 200), proj(-4, 0, 200)])} fill={`rgba(18,20,34,${1 - digit * 0.6})`} />
        {/* líneas de carril */}
        {new Array(30).fill(0).map((_, i) => {
          const z = Math.floor(camZ / 3) * 3 + i * 3 + 1;
          if (z - camZ < 2.2) return null;
          return <polygon key={i} points={poly([proj(-0.08, 0, rel(z)), proj(0.08, 0, rel(z)), proj(0.08, 0, rel(z + 1.4)), proj(-0.08, 0, rel(z + 1.4))])} fill={digit > 0.3 ? CY : '#C9B98A'} opacity={0.75} />;
        })}
        {/* grilla digital que reemplaza el asfalto */}
        <g stroke={CY} strokeWidth={1.4} opacity={digit * 0.7}>
          {new Array(21).fill(0).map((_, i) => {
            const X = -20 + i * 2;
            const a = proj(X, 0, 0.6);
            const b = proj(X, 0, 200);
            return <line key={`gx${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />;
          })}
          {new Array(40).fill(0).map((_, i) => {
            const z = Math.floor(camZ / 2) * 2 + i * 2 + 2;
            const r = z - camZ;
            if (r < 0.6) return null;
            const a = proj(-20, 0, r);
            const b = proj(20, 0, r);
            return <line key={`gz${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} opacity={Math.min(1, 6 / r)} />;
          })}
        </g>
        {/* edificios (de lejos a cerca) */}
        {[...BUILDINGS].sort((a, b) => b.z0 - a.z0).map((b, k) => {
          const X = b.side * 6.5;
          const X2 = b.side * (6.5 + b.depth);
          const z0 = rel(b.z0);
          const z1 = rel(b.z0 + b.len);
          if (z1 <= 0.45) return null;
          const facade = poly([proj(X, 0, z0), proj(X, b.h, z0), proj(X, b.h, z1), proj(X, 0, z1)]);
          const front = poly([proj(X, 0, z0), proj(X2, 0, z0), proj(X2, b.h, z0), proj(X, b.h, z0)]);
          const rows = Math.floor(b.h / 2.6);
          const cols = Math.floor(b.len / 1.7);
          const lift = digit * random(`lf${k}`) * 4 * Math.max(0, digit - 0.4);
          return (
            <g key={k} transform={`translate(0 ${-lift * 30})`}>
              <polygon points={front} fill={bFill} stroke={wire} strokeWidth={1.5} />
              <polygon points={facade} fill={bFill} stroke={wire} strokeWidth={1.5} />
              {new Array(rows * cols).fill(0).map((_, j) => {
                const r = Math.floor(j / cols);
                const c = j % cols;
                const lit = random(`w${b.seed}${j}`) > 0.45;
                if (!lit && digit < 0.2) return null;
                const y0 = 1.2 + r * 2.6;
                const za = b.z0 + 0.4 + c * 1.7;
                const zb = za + 0.9;
                if (zb - camZ < 0.5) return null;
                const pts = poly([proj(X, y0, rel(za)), proj(X, y0 + 1.3, rel(za)), proj(X, y0 + 1.3, rel(zb)), proj(X, y0, rel(zb))]);
                const color = digit > random(`wd${b.seed}${j}`) ? CY : '#FFC77A';
                return <polygon key={j} points={pts} fill={color} opacity={lit ? 0.85 : digit * 0.5} />;
              })}
            </g>
          );
        })}
        {/* postes de luz */}
        {new Array(10).fill(0).map((_, i) => {
          const z = i * 8 + 4;
          const r = z - camZ;
          if (r < 0.6) return null;
          return [-1, 1].map((sd) => {
            const base = proj(sd * 4.6, 0, r);
            const top = proj(sd * 4.6, 5.2, r);
            const lamp = proj(sd * 3.9, 5.1, r);
            return (
              <g key={`${i}${sd}`}>
                <line x1={base[0]} y1={base[1]} x2={top[0]} y2={top[1]} stroke={digit > 0.5 ? CY : '#1A1C28'} strokeWidth={Math.max(1, 180 / r / 10)} />
                <circle cx={lamp[0]} cy={lamp[1]} r={Math.max(2, 260 / r)} fill="rgba(255,190,110,0.25)" filter="url(#blur8)" opacity={1 - digit} />
                <circle cx={lamp[0]} cy={lamp[1]} r={Math.max(1, 60 / r)} fill={digit > 0.5 ? CY : '#FFD9A0'} />
              </g>
            );
          });
        })}
        {/* píxeles que se desprenden de la ciudad */}
        {new Array(70).fill(0).map((_, i) => {
          const t0 = 55 + random(`pt${i}`) * 50;
          const p = (frame - t0) / 60;
          if (p < 0 || p > 1) return null;
          const x = random(`px${i}`) < 0.5 ? random(`pa${i}`) * 330 : W - random(`pb${i}`) * 330;
          const y = 300 + random(`py${i}`) * 700 - p * 500;
          const s = 4 + random(`ps${i}`) * 12;
          return <rect key={i} x={x + (CRACK_X - x) * p * 0.5} y={y} width={s} height={s} fill={i % 3 ? CY : VIO} opacity={(1 - p) * 0.9} />;
        })}
        {/* resplandor y rayos de la grieta */}
        <ellipse cx={CRACK_X} cy={600} rx={260 + lensW * 1.5} ry={460 + lensW} fill="url(#crackGlow)" opacity={intensity} />
        <g opacity={open * 0.5 + portal * 0.5}>
          {new Array(18).fill(0).map((_, i) => {
            const a = (i / 18) * Math.PI * 2 + frame * 0.01;
            const len = 900;
            return (
              <polygon
                key={i}
                points={poly([
                  [CRACK_X, 590],
                  [CRACK_X + Math.cos(a - 0.03) * len, 590 + Math.sin(a - 0.03) * len],
                  [CRACK_X + Math.cos(a + 0.03) * len, 590 + Math.sin(a + 0.03) * len],
                ])}
                fill={i % 2 ? CY : '#FFFFFF'}
                opacity={0.08 + 0.06 * Math.sin(frame * 0.3 + i)}
              />
            );
          })}
        </g>
        {/* la grieta */}
        {lensW > 1 ? <polygon points={lens(lensW)} fill="url(#lensFill)" /> : null}
        {lensW > 1 ? <polygon points={lens(lensW + 14)} fill="none" stroke={CY} strokeWidth={6} filter="url(#blur3)" /> : null}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={crackGrow > 0 ? 1 : 0}>
          <path d={crackPath} stroke={CY} strokeWidth={22} filter="url(#blur8)" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crackGrow} opacity={intensity} />
          <path d={crackPath} stroke="#E8FCFF" strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crackGrow} />
          {BRANCHES.map((d, i) => (
            <path key={i} d={d} stroke="#CFF7FF" strokeWidth={2.5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - interpolate(frame, [24 + i * 2, 34 + i * 2], [0, 1], cl)} style={{filter: 'drop-shadow(0 0 6px #5BE3FF)'}} />
          ))}
        </g>
        {/* el caminante */}
        <Caminante x={wx} y={wy} h={wh} t={frame} rim={0.3 + crackGrow * 0.7} />
      </svg>
      {/* texto */}
      <AbsoluteFill style={{justifyContent: 'flex-end', paddingBottom: 300, opacity: interpolate(frame, [86, 98], [1, 0], cl)}}>
        <TextoCine text="EL FUTURO" start={6} size={88} spacing={14} />
        <TextoCine text="NO ESTÁ TAN LEJOS…" start={22} size={60} spacing={10} color="#BFF4FF" />
      </AbsoluteFill>
      {/* blanqueo al cruzar el portal */}
      <AbsoluteFill style={{background: 'white', opacity: interpolate(frame, [118, 130], [0, 1], cl)}} />
    </AbsoluteFill>
  );
};
