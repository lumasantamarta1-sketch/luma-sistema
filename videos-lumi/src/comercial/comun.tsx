import React from 'react';
import {AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame} from 'remotion';

export const W = 1080;
export const H = 1920;
export const CY = '#5BE3FF';
export const VIO = '#8A5CFF';
export const FONT = 'Poppins, Inter, sans-serif';
export const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Silueta humana caminando, vista de espaldas, con luz de borde. */
export const Caminante: React.FC<{x: number; y: number; h: number; t: number; rim?: number; walk?: boolean}> = ({
  x,
  y,
  h,
  t,
  rim = 1,
  walk = true,
}) => {
  const s = h / 175;
  // Vista de espaldas: las piernas se alternan levantando el pie, los brazos se mecen.
  const ph = walk ? t * 0.3 : 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 2.5 : 0;
  const sway = walk ? Math.sin(ph) * 2 : 0;
  const leg = (dir: number) => {
    const lift = walk ? Math.max(0, Math.sin(ph) * dir) : 0;
    const fy = 176 - lift * 22;
    return `M${dir * 9} 92 Q${dir * 13} ${134 - lift * 14} ${dir * 11} ${fy}`;
  };
  const arm = (dir: number) => {
    const sw = walk ? Math.sin(ph) * dir : 0;
    return `M${dir * 16} 30 Q${dir * (24 + sw * 3)} 62 ${dir * (22 + sw * 4)} ${92 - Math.abs(sw) * 8}`;
  };
  return (
    <g transform={`translate(${x + sway * s} ${y - h * 1.0 + 0 - bob * s}) scale(${s})`}>
      <g stroke="#05070F" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={leg(1)} strokeWidth={17} />
        <path d={leg(-1)} strokeWidth={17} />
        <path d={arm(1)} strokeWidth={12} />
        <path d={arm(-1)} strokeWidth={12} />
        <path d="M0 22 L0 94" strokeWidth={36} />
      </g>
      <ellipse cx={0} cy={0} rx={13} ry={15} fill="#05070F" />
      {/* luz de borde (viene de la grieta) */}
      <g stroke={CY} strokeLinecap="round" fill="none" opacity={0.75 * rim} style={{filter: 'drop-shadow(0 0 6px #5BE3FF)'}}>
        <path d="M-12 -8 Q0 -17 12 -8" strokeWidth={2.5} />
        <path d="M-18 24 Q0 16 18 24" strokeWidth={2.5} />
      </g>
    </g>
  );
};

/** Campo de estrellas que vuela hacia la cámara (warp). */
export const Warp: React.FC<{speed?: number; count?: number; opacity?: number; cx?: number; cy?: number}> = ({
  speed = 1,
  count = 160,
  opacity = 1,
  cx = W / 2,
  cy = H / 2,
}) => {
  const frame = useCurrentFrame();
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity}}>
      {new Array(count).fill(0).map((_, i) => {
        const ang = random(`wa${i}`) * Math.PI * 2;
        const z0 = random(`wz${i}`);
        const z = (z0 + frame * 0.012 * speed) % 1;
        const r = 30 + Math.pow(z, 2.4) * 1500;
        const r2 = 30 + Math.pow(Math.max(0, z - 0.02 * speed), 2.4) * 1500;
        const x1 = cx + Math.cos(ang) * r;
        const y1 = cy + Math.sin(ang) * r;
        const x2 = cx + Math.cos(ang) * r2;
        const y2 = cy + Math.sin(ang) * r2;
        const c = i % 5 === 0 ? VIO : i % 3 === 0 ? CY : '#DDEBFF';
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={0.6 + z * 2.6} strokeLinecap="round" opacity={Math.min(1, z * 2)} />;
      })}
    </svg>
  );
};

/** Nebulosa de fondo del universo digital. */
export const Nebula: React.FC<{shift?: number}> = ({shift = 0}) => {
  const frame = useCurrentFrame();
  const d = Math.sin((frame + shift) / 50) * 60;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${30 + d / 20}% 25%, rgba(138,92,255,0.35) 0%, transparent 45%),
          radial-gradient(circle at ${75 - d / 25}% 70%, rgba(40,120,255,0.38) 0%, transparent 50%),
          radial-gradient(circle at 50% 50%, #0A1030 0%, #03040C 80%)`,
      }}
    />
  );
};

/** Grano de película + viñeta, para el acabado cinematográfico. */
export const Acabado: React.FC = () => {
  const frame = useCurrentFrame();
  const ox = Math.floor(random(`gx${frame}`) * 512);
  const oy = Math.floor(random(`gy${frame}`) * 512);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile('comercial/grano.png')})`,
          backgroundPosition: `${ox}px ${oy}px`,
          opacity: 0.07,
          mixBlendMode: 'overlay',
        }}
      />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)'}} />
    </AbsoluteFill>
  );
};

/** Destello blanco (para cortes). */
export const Flash: React.FC<{at: number; dur?: number; max?: number; color?: string}> = ({at, dur = 10, max = 1, color = 'white'}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at - 2, at, at + dur], [0, max, 0], cl);
  return <AbsoluteFill style={{background: color, opacity: o, pointerEvents: 'none'}} />;
};

/** Texto cinematográfico: letras que aparecen con desenfoque. */
export const TextoCine: React.FC<{text: string; start: number; size: number; color?: string; spacing?: number; stagger?: number; glow?: string}> = ({
  text,
  start,
  size,
  color = 'white',
  spacing = 8,
  stagger = 1.4,
  glow = CY,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{fontFamily: FONT, fontSize: size, fontWeight: 700, letterSpacing: spacing, color, textAlign: 'center', textShadow: `0 0 30px ${glow}88`}}>
      {text.split('').map((ch, i) => {
        const p = interpolate(frame - start - i * stagger, [0, 10], [0, 1], cl);
        return (
          <span key={i} style={{opacity: p, filter: `blur(${(1 - p) * 10}px)`, display: 'inline-block', transform: `translateY(${(1 - p) * 14}px)`, whiteSpace: 'pre'}}>
            {ch}
          </span>
        );
      })}
    </div>
  );
};

/** Marca ADVANCE: "A" con flecha de impulso. `draw` 0→1 dibuja el trazo, `fill` 0→1 rellena. */
export const MarcaA: React.FC<{size: number; draw?: number; fill?: number}> = ({size, draw = 1, fill = 1}) => (
  <svg viewBox="0 0 200 200" width={size} height={size} style={{overflow: 'visible'}}>
    <defs>
      <linearGradient id="aGrad" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stopColor="#2F5BFF" />
        <stop offset="60%" stopColor="#3FA2FF" />
        <stop offset="100%" stopColor={CY} />
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#aGrad)" strokeWidth={18} strokeLinecap="round" strokeLinejoin="round" style={{filter: 'drop-shadow(0 0 14px rgba(91,227,255,0.8))'}}>
      <path d="M40 170 L100 30 L160 170" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
      <path d="M62 128 Q100 108 150 88 L130 82 M150 88 L142 106" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.max(0, draw * 1.4 - 0.4)} />
    </g>
    <path d="M40 170 L100 30 L160 170" fill="none" stroke="white" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" opacity={fill * 0.85} />
  </svg>
);
