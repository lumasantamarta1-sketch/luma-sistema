import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {C, FONT} from './theme';
import {Sfx} from './sfx';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const usePop = (delay: number, damping = 14) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}});
};

/** Fondo azul noche con puntos y brillo, como el feed de Advance. */
export const Bg: React.FC<{light?: boolean; quiet?: boolean; children?: React.ReactNode}> = ({
  light,
  quiet,
  children,
}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 40) * 40;
  return (
    <AbsoluteFill
      style={{
        fontFamily: FONT,
        background: light
          ? `radial-gradient(circle at 50% ${35 + drift / 20}%, #FFFFFF 0%, ${C.ice} 55%, #D4E3FA 100%)`
          : `radial-gradient(circle at 50% ${30 + drift / 20}%, ${C.navy2} 0%, ${C.navy} 60%, #040A1F 100%)`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${light ? 'rgba(47,91,255,0.12)' : 'rgba(120,160,255,0.18)'} 2px, transparent 2px)`,
          backgroundSize: '44px 44px',
          backgroundPosition: `0 ${frame * 0.4}px`,
          opacity: 0.7,
        }}
      />
      {children}
      {quiet ? null : <Sfx name="whoosh" volume={0.45} />}
    </AbsoluteFill>
  );
};

/** La esfera de Lumi: esfera de plasma oscura con rayos azules y dorados, borde brillante y carita. */
const bolt = (seed: string, a0: number, span: number, r0: number, jitter: number) => {
  // Rayo principal que corre cerca del borde, con ramas hacia adentro.
  const steps = 14;
  const pts: [number, number][] = [];
  for (let k = 0; k <= steps; k++) {
    const a = a0 + (span * k) / steps;
    const r = r0 - Math.sin(k / 2 + random(`${seed}w`) * 6) * 4 - random(`${seed}r${k}`) * 3 + (random(`${seed}j${k}${jitter}`) - 0.5) * 1.6;
    pts.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]);
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let k = 1; k < pts.length - 1; k++) {
    const mx = (pts[k][0] + pts[k + 1][0]) / 2;
    const my = (pts[k][1] + pts[k + 1][1]) / 2;
    d += ` Q${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  pts.forEach((p, k) => {
    if (k % 3 === 1 && random(`${seed}b${k}`) > 0.4) {
      const ang = Math.atan2(p[1] - 100, p[0] - 100) + Math.PI + (random(`${seed}ba${k}`) - 0.5) * 1.6;
      const len = 6 + random(`${seed}bl${k}`) * 12;
      const mx = p[0] + Math.cos(ang) * len * 0.5 + (random(`${seed}bm${k}${jitter}`) - 0.5) * 3;
      const my = p[1] + Math.sin(ang) * len * 0.5 + (random(`${seed}bn${k}${jitter}`) - 0.5) * 3;
      d += ` M${p[0].toFixed(1)} ${p[1].toFixed(1)} L${mx.toFixed(1)} ${my.toFixed(1)} L${(p[0] + Math.cos(ang) * len).toFixed(1)} ${(p[1] + Math.sin(ang) * len).toFixed(1)}`;
    }
  });
  return d;
};

const BLUE_BOLTS = [
  [-1.9, 1.1, 69], [-0.6, 1.0, 68], [0.5, 0.9, 69], [1.3, 1.2, 68], [2.4, 1.0, 69], [3.2, 0.9, 67],
  [-1.2, 0.8, 60], [1.9, 0.9, 59], [0.1, 0.7, 61], [2.8, 0.8, 58], [-2.6, 0.7, 62],
];
const GOLD_BOLTS = [
  [3.4, 0.85, 63], [3.1, 0.5, 57], [0.1, 0.7, 62], [0.5, 0.4, 56],
];

export const LumiOrb: React.FC<{size: number; style?: React.CSSProperties}> = ({size, style}) => {
  const frame = useCurrentFrame();
  const breathe = 1 + Math.sin(frame / 14) * 0.02;
  const blink = frame % 96 > 90 ? 0.12 : 1;
  const j = Math.floor(frame / 3);
  const rot = frame * 0.004;
  const flicker = (i: number) => 0.55 + 0.45 * Math.abs(Math.sin(frame / 5 + i * 1.7));
  const eye = (cx: number, cy: number) =>
    `M${cx - 11} ${cy + 6} C${cx - 12} ${cy - 13} ${cx + 12} ${cy - 13} ${cx + 11} ${cy + 6} Q${cx} ${cy + 1} ${cx - 11} ${cy + 6} Z`;
  return (
    <div style={{width: size, height: size, transform: `scale(${breathe})`, ...style}}>
      <svg viewBox="0 0 200 200" width={size} height={size} style={{overflow: 'visible'}}>
        <defs>
          <radialGradient id="lumiCore" cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor="#0A1532" />
            <stop offset="45%" stopColor="#10285C" />
            <stop offset="75%" stopColor="#2A5DB0" />
            <stop offset="92%" stopColor="#7DB8F0" />
            <stop offset="100%" stopColor="#D8EEFF" />
          </radialGradient>
          <radialGradient id="lumiHalo" cx="50%" cy="50%" r="50%">
            <stop offset="62%" stopColor="rgba(190,225,255,0.9)" />
            <stop offset="75%" stopColor="rgba(150,205,255,0.35)" />
            <stop offset="100%" stopColor="rgba(150,205,255,0)" />
          </radialGradient>
          <linearGradient id="lumiEye" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2FBFF" />
            <stop offset="100%" stopColor="#A8DDFF" />
          </linearGradient>
          <filter id="lumiGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="1.6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="lumiSoft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" />
          </filter>
          <clipPath id="lumiBall">
            <circle cx="100" cy="100" r="72" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="96" fill="url(#lumiHalo)" />
        <circle cx="100" cy="100" r="72" fill="url(#lumiCore)" />
        <g clipPath="url(#lumiBall)">
          <g transform={`rotate(${rot * 57} 100 100)`} filter="url(#lumiGlow)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {BLUE_BOLTS.map(([a, sp, r], i) => (
              <path key={`b${i}`} d={bolt(`B${i}`, a, sp, r, j)} stroke="#BFE4FF" strokeWidth={0.6} opacity={flicker(i)} />
            ))}
            {GOLD_BOLTS.map(([a, sp, r], i) => (
              <path key={`g${i}`} d={bolt(`G${i}`, a, sp, r, j)} stroke="#FFD27A" strokeWidth={0.75} opacity={flicker(i + 5)} />
            ))}
          </g>
          {new Array(14).fill(0).map((_, i) => (
            <circle key={i} cx={60 + random(`p${i}`) * 80} cy={60 + random(`q${i}`) * 80} r={0.5} fill="#CFEAFF" opacity={flicker(i) * 0.7} />
          ))}
        </g>
        <circle cx="100" cy="100" r="71" fill="none" stroke="#EAF6FF" strokeWidth="5" filter="url(#lumiSoft)" opacity="0.9" />
        <circle cx="100" cy="100" r="72" fill="none" stroke="#F4FAFF" strokeWidth="1.6" />
        <g filter="url(#lumiGlow)" fill="url(#lumiEye)">
          <g transform={`translate(0 ${88 * (1 - blink)}) scale(1 ${blink})`}>
            <path d={eye(74, 88)} />
            <path d={eye(124, 88)} />
          </g>
          <path d="M89 108 Q99 114 109 108 Q108 116 99 116.5 Q90 116 89 108 Z" />
        </g>
      </svg>
    </div>
  );
};

export const Kicker: React.FC<{children: React.ReactNode; color?: string}> = ({children, color}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 18, color: color ?? C.sky, fontSize: 30, fontWeight: 600, letterSpacing: 6}}>
    <div style={{width: 56, height: 4, background: color ?? C.sky}} />
    {children}
  </div>
);

/** Texto que entra subiendo, palabra por palabra. */
export const Rise: React.FC<{
  children: string;
  delay?: number;
  style?: React.CSSProperties;
  stagger?: number;
}> = ({children, delay = 0, style, stagger = 3}) => {
  const frame = useCurrentFrame();
  const words = children.split(' ');
  return (
    <div style={style}>
      {words.map((w, i) => {
        const p = interpolate(frame - delay - i * stagger, [0, 12], [0, 1], clamp);
        return (
          <span key={i} style={{display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * 40}px)`, marginRight: '0.25em'}}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const Bubble: React.FC<{
  side: 'in' | 'out';
  text: string;
  time?: string;
  delay: number;
  light?: boolean;
}> = ({side, text, time, delay, light}) => {
  const p = usePop(delay, 13);
  const out = side === 'out';
  return (
    <div style={{display: 'flex', justifyContent: out ? 'flex-end' : 'flex-start', opacity: p, transform: `scale(${0.6 + 0.4 * p})`, transformOrigin: out ? 'right bottom' : 'left bottom'}}>
      <div
        style={{
          maxWidth: '78%',
          padding: '22px 30px',
          borderRadius: 34,
          borderBottomRightRadius: out ? 8 : 34,
          borderBottomLeftRadius: out ? 34 : 8,
          background: out ? C.blue : light ? '#FFFFFF' : '#1A2B5E',
          color: out || !light ? C.white : '#1B2550',
          fontSize: 44,
          lineHeight: 1.3,
          boxShadow: '0 10px 30px rgba(0,0,0,0.18)',
        }}
      >
        {text}
        <Sfx name={out ? 'send' : 'pop'} at={delay} volume={0.7} />
        {time ? (
          <div style={{fontSize: 22, opacity: 0.7, textAlign: 'right', marginTop: 6}}>
            {time} {out ? '✓✓' : ''}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export const Typing: React.FC<{from: number; to: number}> = ({from, to}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  return (
    <div style={{display: 'flex', justifyContent: 'flex-end'}}>
      <div style={{background: C.blue, borderRadius: 34, padding: '26px 34px', display: 'flex', gap: 12}}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{width: 16, height: 16, borderRadius: 8, background: 'white', opacity: 0.4 + 0.6 * Math.abs(Math.sin((frame + i * 5) / 6))}} />
        ))}
      </div>
    </div>
  );
};

export const Brand: React.FC<{dark?: boolean}> = ({dark}) => (
  <div style={{position: 'absolute', bottom: 110, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 16}}>
    <LumiOrb size={64} />
    <div style={{color: dark ? '#1B2550' : C.white, lineHeight: 1}}>
      <div style={{fontSize: 36, fontWeight: 800, letterSpacing: 3}}>LUMI</div>
      <div style={{fontSize: 20, opacity: 0.7}}>by advance</div>
    </div>
  </div>
);

/** Cierre común: orbe, frase, botón "Probar Lumi gratis". */
export const CTA: React.FC<{line1: string; line2: string; sub?: string}> = ({line1, line2, sub}) => {
  const frame = useCurrentFrame();
  const orb = usePop(0, 12);
  const btn = usePop(22, 10);
  const pulse = 1 + Math.max(0, Math.sin((frame - 30) / 6)) * 0.04;
  return (
    <Bg light>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', padding: 90, textAlign: 'center'}}>
        <div style={{transform: `scale(${orb})`}}>
          <LumiOrb size={460} />
        </div>
        <Rise delay={8} style={{fontSize: 92, fontWeight: 700, color: '#1B2550', marginTop: 30, lineHeight: 1.1}}>
          {line1}
        </Rise>
        <Rise delay={16} style={{fontSize: 92, fontWeight: 700, color: C.blue, lineHeight: 1.1}}>
          {line2}
        </Rise>
        <div
          style={{
            marginTop: 70,
            transform: `scale(${btn * pulse})`,
            background: C.blue,
            color: 'white',
            fontSize: 50,
            fontWeight: 600,
            padding: '30px 70px',
            borderRadius: 999,
            boxShadow: '0 20px 50px rgba(47,91,255,0.45)',
          }}
        >
          ✓ Probar Lumi gratis
        </div>
        <Sfx name="success" at={22} volume={0.55} />
        <div style={{marginTop: 36, fontSize: 36, color: '#55618A', opacity: interpolate(frame, [30, 45], [0, 1], clamp)}}>
          {sub ?? 'La demo es hablar con ella. Link en la bio.'}
        </div>
      </AbsoluteFill>
      <Brand dark />
    </Bg>
  );
};
