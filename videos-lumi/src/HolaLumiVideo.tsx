import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C} from './theme';
import {Bg, Brand, CTA, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const PREGUNTAS = ['¿CITAS?', '¿Hay turno hoy?', '¿Cuánto el corte?', '¿Atienden ya?', '¿CITAS?', '¿Mañana a las 4?', '¿Precio barba?', '¿Están abiertos?', '¿CITAS?', '¿Me guardas cupo?'];

const Caos: React.FC = () => {
  const frame = useCurrentFrame();
  const buzz = Math.sin(frame * 2.2) * (frame % 20 < 10 ? 10 : 0);
  return (
    <Bg quiet>
      {PREGUNTAS.map((q, i) => <Sfx key={`s${i}`} name={q === '¿CITAS?' ? 'impact' : 'ding'} at={i * 7} volume={q === '¿CITAS?' ? 0.35 : 0.3} />)}
      {PREGUNTAS.map((q, i) => {
        const at = i * 7;
        const p = interpolate(frame - at, [0, 8], [0, 1], clamp);
        const x = (i % 2 ? 520 : 80) + random(`qx${i}`) * 80;
        const y = 900 + Math.floor(i / 2) * 170 + (i % 2) * 70;
        const big = q === '¿CITAS?';
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, opacity: p, transform: `scale(${p}) rotate(${(random(`qr${i}`) - 0.5) * 16}deg)`, color: big ? C.red : 'white', fontSize: big ? 80 : 40, fontWeight: big ? 800 : 500, background: big ? 'transparent' : 'rgba(26,43,94,0.9)', padding: big ? 0 : '14px 26px', borderRadius: 24, textShadow: big ? '0 0 30px rgba(255,77,94,0.7)' : 'none'}}>
            {q}
          </div>
        );
      })}
      <AbsoluteFill style={{padding: '200px 90px'}}>
        <div style={{fontSize: 150, transform: `translateX(${buzz}px) rotate(${buzz / 2}deg)`}}>📱</div>
        <Rise delay={5} style={{fontSize: 92, fontWeight: 800, color: 'white', lineHeight: 1.1, marginTop: 20}}>
          Cortando pelo
        </Rise>
        <Rise delay={15} style={{fontSize: 92, fontWeight: 800, color: C.orange, lineHeight: 1.1}}>
          y contestando WhatsApp.
        </Rise>
      </AbsoluteFill>
    </Bg>
  );
};

const Presentacion: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePop(0, 10);
  const wave = Math.sin(frame / 4) * 15 * interpolate(frame, [0, 40], [1, 0], clamp);
  return (
    <Bg light>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90}}>
        <Sfx name="success" at={4} volume={0.5} />
        <div style={{transform: `scale(${p}) rotate(${wave}deg)`}}>
          <LumiOrb size={560} />
        </div>
        <div style={{fontSize: 30, letterSpacing: 6, color: C.blue, fontWeight: 600, marginTop: 30, opacity: interpolate(frame, [10, 20], [0, 1], clamp)}}>
          ASISTENTE DE IA · WHATSAPP
        </div>
        <Rise delay={14} style={{fontSize: 116, fontWeight: 800, color: '#1B2550', marginTop: 10, whiteSpace: 'nowrap', letterSpacing: -2}}>Hola, soy Lumi.</Rise>
        <Rise delay={34} stagger={2} style={{fontSize: 48, color: '#55618A', lineHeight: 1.35, marginTop: 20}}>
          Tu empleada que nunca duerme, nunca se enferma y nunca renuncia.
        </Rise>
      </AbsoluteFill>
      <Brand dark />
    </Bg>
  );
};

const Calma: React.FC = () => (
  <Bg>
    <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
      <div style={{fontSize: 150}}>✂️</div>
      <Rise delay={4} style={{fontSize: 96, fontWeight: 800, color: 'white', lineHeight: 1.1, marginTop: 20}}>
        Tú sigue cortando.
      </Rise>
      <Rise delay={18} style={{fontSize: 96, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>
        Yo respondo, agendo y confirmo.
      </Rise>
    </AbsoluteFill>
    <Brand />
  </Bg>
);

export const HolaLumiVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Caos" durationInFrames={110}>
      <Caos />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Presentacion" durationInFrames={140}>
      <Presentacion />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Calma" durationInFrames={95}>
      <Calma />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Escríbele." line2="Ella te explica el resto." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
