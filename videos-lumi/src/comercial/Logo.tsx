import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {CY, FONT, H, MarcaA, Nebula, VIO, W, Warp, cl, ease} from './comun';

const CX = W / 2;
const CYP = 820;

/** 13–17 s: todas las conexiones convergen y forman ADVANCE. */
export const Convergencia: React.FC = () => {
  const frame = useCurrentFrame();
  const hit = 45; // = 14,5 s en la banda sonora
  const ring = interpolate(frame, [hit, hit + 30], [0, 1], cl);
  const draw = interpolate(frame, [hit - 4, hit + 22], [0, 1], {...cl, easing: ease});
  const fill = interpolate(frame, [hit + 14, hit + 30], [0, 1], cl);
  const word = interpolate(frame, [hit + 8, hit + 34], [0, 1], {...cl, easing: ease});
  const vo = 'Creamos tecnología que convierte tus ideas en soluciones reales.';
  const words = vo.split(' ');
  return (
    <AbsoluteFill style={{overflow: 'hidden', fontFamily: FONT}}>
      <Nebula />
      <Warp speed={interpolate(frame, [0, hit, hit + 20], [3, 4, 0.6], cl)} count={140} opacity={0.7} cx={CX} cy={CYP} />
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {new Array(44).fill(0).map((_, i) => {
          const a = (i / 44) * Math.PI * 2 + random(`ca${i}`) * 0.2;
          const r0 = 900 + random(`cr${i}`) * 450;
          const sx = CX + Math.cos(a) * r0;
          const sy = CYP + Math.sin(a) * r0 * 1.2;
          const bend = (random(`cb${i}`) - 0.5) * 900;
          const qx = (sx + CX) / 2 + Math.cos(a + Math.PI / 2) * bend;
          const qy = (sy + CYP) / 2 + Math.sin(a + Math.PI / 2) * bend;
          const t0 = random(`ct${i}`) * 18;
          const p = interpolate(frame, [t0, hit], [0, 1], {...cl, easing: (t) => Math.pow(t, 1.5)});
          const after = interpolate(frame, [hit, hit + 12], [1, 0], cl);
          // Trozo luminoso que recorre la curva hacia el centro.
          const q = (t: number) => {
            const u = 1 - t;
            return [u * u * sx + 2 * u * t * qx + t * t * CX, u * u * sy + 2 * u * t * qy + t * t * CYP];
          };
          const t1 = p;
          const t0b = Math.max(0, p - 0.28);
          const pts = new Array(13).fill(0).map((_, k) => q(t0b + ((t1 - t0b) * k) / 12));
          const head = q(t1);
          const col = i % 3 ? CY : VIO;
          if (p <= 0 || after <= 0) return null;
          return (
            <g key={i} opacity={after}>
              <polyline points={pts.map((pt) => pt.join(',')).join(' ')} fill="none" stroke={col} strokeWidth={5} strokeLinecap="round" style={{filter: `drop-shadow(0 0 10px ${col})`}} />
              <circle cx={head[0]} cy={head[1]} r={7} fill="white" style={{filter: `drop-shadow(0 0 12px ${col})`}} />
            </g>
          );
        })}
        {/* onda expansiva */}
        <circle cx={CX} cy={CYP} r={ring * 900} fill="none" stroke="white" strokeWidth={14 * (1 - ring)} opacity={1 - ring} />
        <circle cx={CX} cy={CYP} r={ring * 600} fill="none" stroke={CY} strokeWidth={8 * (1 - ring)} opacity={1 - ring} />
        <circle cx={CX} cy={CYP} r={170 + Math.sin(frame / 8) * 4} fill="none" stroke={CY} strokeWidth={2} opacity={fill * 0.5} strokeDasharray="6 14" transform={`rotate(${frame * 1.5} ${CX} ${CYP})`} />
      </svg>
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% ${(CYP / H) * 100}%, rgba(255,255,255,${interpolate(frame, [hit - 2, hit, hit + 10], [0, 0.9, 0], cl)}) 0%, transparent 60%)`}} />
      <div style={{position: 'absolute', left: CX - 150, top: CYP - 160, transform: `scale(${1 + (1 - draw) * 0.3})`}}>
        <MarcaA size={300} draw={draw} fill={fill} />
      </div>
      <div style={{position: 'absolute', top: CYP + 190, width: '100%', textAlign: 'center', color: 'white', fontSize: 120, fontWeight: 800, letterSpacing: 60 - word * 38, opacity: word, filter: `blur(${(1 - word) * 12}px)`, textShadow: `0 0 40px ${CY}AA`}}>
        ADVANCE
      </div>
      {/* subtítulo de la voz en off */}
      <div style={{position: 'absolute', bottom: 300, left: 90, right: 90, textAlign: 'center', fontSize: 52, fontWeight: 600, lineHeight: 1.3, color: 'white'}}>
        {words.map((w, i) => {
          const p = interpolate(frame, [8 + i * 7, 14 + i * 7], [0, 1], cl);
          return (
            <span key={i} style={{opacity: 0.15 + p * 0.85, color: w.startsWith('soluciones') || w.startsWith('reales') ? CY : 'white', marginRight: '0.28em', display: 'inline-block'}}>
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** 17–20 s: pantalla final premium. */
export const Final: React.FC = () => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, 14], [0, 1], {...cl, easing: ease});
  const flare = interpolate(frame, [0, 28], [-0.3, 1.3], cl);
  const tag = interpolate(frame, [12, 24], [0, 1], cl);
  const cta = interpolate(frame, [22, 32], [0, 1], {...cl, easing: ease});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #0B1640 0%, #02030A 70%)', fontFamily: FONT, overflow: 'hidden'}}>
      {new Array(40).fill(0).map((_, i) => (
        <div key={i} style={{position: 'absolute', left: random(`fx${i}`) * W, top: ((random(`fy${i}`) * H - frame * (0.6 + random(`fs${i}`))) % H + H) % H, width: 4, height: 4, borderRadius: 4, background: i % 3 ? CY : 'white', opacity: 0.25 + random(`fo${i}`) * 0.4}} />
      ))}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', paddingBottom: 120}}>
        <div style={{transform: `scale(${0.85 + p * 0.15})`, opacity: p}}>
          <MarcaA size={220} />
        </div>
        <div style={{marginTop: 30, fontSize: 148, fontWeight: 800, letterSpacing: 10, background: 'linear-gradient(180deg, #FFFFFF 0%, #CFE3FF 45%, #6FA8FF 70%, #FFFFFF 100%)', WebkitBackgroundClip: 'text', color: 'transparent', opacity: p, transform: `translateY(${(1 - p) * 30}px)`, filter: `drop-shadow(0 0 30px rgba(91,227,255,0.45))`}}>
          ADVANCE
        </div>
        <div style={{marginTop: 18, fontSize: 38, fontWeight: 600, letterSpacing: 9, color: CY, opacity: tag, textAlign: 'center', lineHeight: 1.5}}>
          TECNOLOGÍA QUE
          <br />
          IMPULSA EL FUTURO.
        </div>
        <div style={{marginTop: 80, transform: `scale(${0.8 + 0.2 * cta})`, opacity: cta, border: `3px solid ${CY}`, borderRadius: 99, padding: '30px 64px', color: 'white', fontSize: 50, fontWeight: 700, boxShadow: `0 0 50px rgba(91,227,255,${0.3 + 0.2 * Math.sin(frame / 5)})`, background: 'rgba(47,91,255,0.25)'}}>
          Haz que suceda. Escríbenos.
        </div>
        <div style={{marginTop: 40, fontSize: 34, color: '#9DB0E0', opacity: cta, letterSpacing: 2}}>@advancetechnology_</div>
      </AbsoluteFill>
      {/* destello anamórfico */}
      <div style={{position: 'absolute', top: 820, left: `${flare * 100 - 50}%`, width: '100%', height: 6, background: `linear-gradient(90deg, transparent, ${CY}, white, ${CY}, transparent)`, boxShadow: `0 0 40px 12px rgba(91,227,255,0.55)`, opacity: 0.9}} />
      <AbsoluteFill style={{background: 'white', opacity: interpolate(frame, [0, 8], [0.8, 0], cl)}} />
    </AbsoluteFill>
  );
};
