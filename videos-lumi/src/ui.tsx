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

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const usePop = (delay: number, damping = 14) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: {damping}});
};

/** Fondo azul noche con puntos y brillo, como el feed de Advance. */
export const Bg: React.FC<{light?: boolean; children?: React.ReactNode}> = ({
  light,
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
    </AbsoluteFill>
  );
};

/** La esfera de Lumi: bola de energía azul con carita sonriente. */
export const LumiOrb: React.FC<{size: number; style?: React.CSSProperties}> = ({
  size,
  style,
}) => {
  const frame = useCurrentFrame();
  const breathe = 1 + Math.sin(frame / 12) * 0.025;
  const blink = frame % 90 > 84 ? 0.15 : 1;
  const bolts = new Array(7).fill(0).map((_, i) => {
    const seed = Math.floor(frame / 4) + i * 13;
    const a0 = random(`a${seed}`) * Math.PI * 2;
    let d = '';
    let r = 20 + random(`r${seed}`) * 10;
    let a = a0;
    for (let k = 0; k < 6; k++) {
      const x = 100 + Math.cos(a) * r;
      const y = 100 + Math.sin(a) * r;
      d += `${k === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
      r += 9 + random(`s${seed}${k}`) * 6;
      a += (random(`t${seed}${k}`) - 0.5) * 0.9;
    }
    return <path key={i} d={d} stroke={i % 2 ? C.orange : '#BFE6FF'} strokeWidth={1.4} fill="none" opacity={0.85} />;
  });
  return (
    <div style={{width: size, height: size, transform: `scale(${breathe})`, ...style}}>
      <svg viewBox="0 0 200 200" width={size} height={size} style={{overflow: 'visible'}}>
        <defs>
          <radialGradient id="core" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#E9F7FF" />
            <stop offset="35%" stopColor="#7FD3FF" />
            <stop offset="75%" stopColor="#2A63E8" />
            <stop offset="100%" stopColor="#0B2A85" />
          </radialGradient>
          <radialGradient id="halo" cx="50%" cy="50%" r="50%">
            <stop offset="55%" stopColor="rgba(90,200,255,0.55)" />
            <stop offset="100%" stopColor="rgba(90,200,255,0)" />
          </radialGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <clipPath id="ball">
            <circle cx="100" cy="100" r="72" />
          </clipPath>
        </defs>
        <circle cx="100" cy="100" r="100" fill="url(#halo)" />
        <circle cx="100" cy="100" r="72" fill="url(#core)" />
        <g clipPath="url(#ball)" filter="url(#glow)">{bolts}</g>
        <circle cx="100" cy="100" r="72" fill="none" stroke="rgba(200,235,255,0.8)" strokeWidth="2" />
        <ellipse cx="78" cy="68" rx="20" ry="10" fill="rgba(255,255,255,0.35)" transform="rotate(-25 78 68)" />
        <g filter="url(#glow)" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none">
          <path d={`M72 ${92 - 6 * blink} Q80 ${92 - 14 * blink} 88 ${92 - 6 * blink}`} />
          <path d={`M112 ${92 - 6 * blink} Q120 ${92 - 14 * blink} 128 ${92 - 6 * blink}`} />
          <path d="M82 114 Q100 130 118 114" />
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
        <div style={{marginTop: 36, fontSize: 36, color: '#55618A', opacity: interpolate(frame, [30, 45], [0, 1], clamp)}}>
          {sub ?? 'La demo es hablar con ella. Link en la bio.'}
        </div>
      </AbsoluteFill>
      <Brand dark />
    </Bg>
  );
};
