import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C} from './theme';
import {Bg, Brand, CTA, Kicker, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const PREVIEWS = [
  '¿Tienen disponible?',
  'Hola, ¿precio?',
  '¿Hacen domicilio?',
  '¿A qué hora abren?',
  '¿Me puedes agendar?',
  'Buenas, info por fa',
  '¿Aceptan Nequi?',
  '¿Sigue la promo?',
];

const Contador: React.FC = () => {
  const frame = useCurrentFrame();
  const n = Math.round(interpolate(frame, [0, 70], [0, 47], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)}));
  const shake = frame > 70 && frame < 80 ? Math.sin(frame * 3) * 8 : 0;
  return (
    <Bg quiet>
      <Sfx name="conteo" volume={0.6} />
      {PREVIEWS.map((t, i) => <Sfx key={`s${i}`} name="ding" at={i * 8} volume={0.3} />)}
      {PREVIEWS.map((t, i) => {
        const d = i * 8;
        const p = interpolate(frame - d, [0, 10], [0, 1], clamp);
        const x = (i % 2 ? 470 : 90) + random(`x${i}`) * 60;
        const y = 1080 + Math.floor(i / 2) * 150 + (i % 2) * 60;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, opacity: p * 0.9, transform: `translateY(${(1 - p) * 60}px) rotate(${(random(`r${i}`) - 0.5) * 8}deg)`, background: '#1A2B5E', color: 'white', fontSize: 32, padding: '18px 28px', borderRadius: 26, display: 'flex', gap: 14, alignItems: 'center', border: '1px solid rgba(120,160,255,0.3)'}}>
            <div style={{width: 18, height: 18, borderRadius: 9, background: C.red}} />
            {t}
          </div>
        );
      })}
      <AbsoluteFill style={{padding: '200px 90px'}}>
        <Kicker>EL COSTO DE RESPONDER TARDE</Kicker>
        <div style={{fontSize: 420, fontWeight: 800, color: 'white', lineHeight: 1, marginTop: 40, transform: `translateX(${shake}px)`}}>{n}</div>
        <Rise delay={40} style={{fontSize: 80, fontWeight: 700, color: 'white', lineHeight: 1.15}}>
          mensajes sin responder.
        </Rise>
      </AbsoluteFill>
    </Bg>
  );
};

const Venta: React.FC = () => (
  <Bg>
    <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
      <Rise style={{fontSize: 104, fontWeight: 800, color: 'white', lineHeight: 1.1}}>Cada uno era una venta.</Rise>
      <div style={{width: 120, height: 6, background: C.sky, margin: '60px 0'}} />
      <Rise delay={25} style={{fontSize: 56, color: C.muted, lineHeight: 1.3}}>No la perdiste por precio.</Rise>
      <Rise delay={45} style={{fontSize: 56, color: 'white', fontWeight: 600, lineHeight: 1.3}}>La perdiste porque contestaste mañana.</Rise>
    </AbsoluteFill>
  </Bg>
);

const Cien: React.FC = () => {
  const frame = useCurrentFrame();
  const orb = usePop(0, 12);
  const count = 18;
  return (
    <Bg>
      <AbsoluteFill style={{padding: '170px 80px', alignItems: 'center', textAlign: 'center'}}>
        <Rise style={{fontSize: 96, fontWeight: 800, color: 'white', lineHeight: 1.1}}>100 conversaciones.</Rise>
        <Rise delay={12} style={{fontSize: 96, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>Al mismo tiempo.</Rise>
      </AbsoluteFill>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: 120}}>
        {new Array(count).fill(0).map((_, i) => {
          const ring = i % 2 ? 420 : 300;
          const a = (i / count) * Math.PI * 2 + frame / (i % 2 ? 90 : -70);
          const done = frame > 20 + i * 4;
          const p = interpolate(frame - i * 2, [0, 10], [0, 1], clamp);
          return (
            <div key={i} style={{position: 'absolute', transform: `translate(${Math.cos(a) * ring}px, ${Math.sin(a) * ring * 0.9}px) scale(${p})`, background: done ? C.blue : '#1A2B5E', borderRadius: 24, padding: '14px 22px', color: 'white', fontSize: 28, fontWeight: 700, boxShadow: done ? '0 0 30px rgba(47,91,255,0.7)' : 'none'}}>
              {done ? '✓✓' : '•••'}
            </div>
          );
        })}
        {[20, 36, 52, 68, 84].map((f) => <Sfx key={f} name="send" at={f} volume={0.5} />)}
        <div style={{transform: `scale(${orb})`}}>
          <LumiOrb size={420} />
        </div>
      </AbsoluteFill>
      <div style={{position: 'absolute', bottom: 250, width: '100%', textAlign: 'center', fontSize: 44, color: C.muted, opacity: interpolate(frame, [40, 55], [0, 1], clamp)}}>
        Tu equipo atiende de a uno. <span style={{color: 'white', fontWeight: 600}}>Ella, a todos.</span>
      </div>
      <Brand />
    </Bg>
  );
};

export const MensajesVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Contador" durationInFrames={120}>
      <Contador />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Venta" durationInFrames={110}>
      <Venta />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Cien" durationInFrames={130}>
      <Cien />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Escríbele." line2="Ella te explica el resto." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
