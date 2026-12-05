import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C} from './theme';
import {Bg, Brand, Bubble, CTA, Kicker, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const Calendario: React.FC = () => {
  const frame = useCurrentFrame();
  const cells = 28;
  return (
    <Bg quiet>
      <Sfx name="impact" volume={0.6} />
      <Sfx name="conteo" at={30} volume={0.5} />
      <AbsoluteFill style={{padding: '200px 90px'}}>
        <Kicker>AGENDA AUTOMÁTICA</Kicker>
        <Rise delay={3} style={{fontSize: 104, fontWeight: 800, color: 'white', lineHeight: 1.08, marginTop: 40}}>
          Agenda citas
        </Rise>
        <Rise delay={12} style={{fontSize: 104, fontWeight: 800, color: 'white', lineHeight: 1.08}}>
          mientras tú
        </Rise>
        <Rise delay={20} style={{fontSize: 104, fontWeight: 800, color: C.sky, lineHeight: 1.08}}>
          trabajas.
        </Rise>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 16, marginTop: 80}}>
          {DIAS.map((d, i) => (
            <div key={i} style={{color: C.muted, fontSize: 30, textAlign: 'center', fontWeight: 600}}>{d}</div>
          ))}
          {new Array(cells).fill(0).map((_, i) => {
            const booked = random(`c${i}`) > 0.3;
            const at = 30 + random(`t${i}`) * 90;
            const on = booked && frame > at;
            const p = interpolate(frame - at, [0, 8], [0.4, 1], clamp);
            return (
              <div key={i} style={{aspectRatio: '1', borderRadius: 20, border: `3px solid ${on ? C.sky : 'rgba(120,160,255,0.25)'}`, background: on ? C.sky : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 50, color: C.navy, fontWeight: 800, transform: `scale(${on ? p : 1})`, boxShadow: on ? '0 0 24px rgba(90,200,255,0.6)' : 'none'}}>
                {on ? '✓' : ''}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const PASOS = ['Pregunta', 'Confirma', 'Agenda', 'Recuerda'];

const Flujo: React.FC = () => {
  const frame = useCurrentFrame();
  const step = Math.min(3, Math.floor(frame / 38));
  return (
    <Bg light>
      <AbsoluteFill style={{padding: '120px 80px', justifyContent: 'center'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 70}}>
          {PASOS.map((s, i) => (
            <div key={s} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
              <div style={{width: 92, height: 92, borderRadius: 46, background: i <= step ? C.blue : 'white', color: i <= step ? 'white' : '#8C97BC', fontSize: 42, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: i === step ? '0 0 0 12px rgba(47,91,255,0.18)' : 'none'}}>
                {i < step ? '✓' : i + 1}
              </div>
              <div style={{fontSize: 32, fontWeight: 600, color: i <= step ? '#1B2550' : '#8C97BC'}}>{s}</div>
            </div>
          ))}
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
          <Bubble light side="out" delay={4} text="¡Hola! ¿Qué servicio te gustaría y para qué día?" />
          <Bubble light side="in" delay={20} text="Corte y barba, el sábado" />
          <Bubble light side="out" delay={42} text="Perfecto. Sábado tengo 9 a.m. o 11 a.m. ¿Te confirmo alguna?" />
          <Bubble light side="in" delay={60} text="La de las 11" />
          <Bubble light side="out" delay={80} text="✅ Listo, quedaste agendado el sábado a las 11 a.m." />
          <Bubble light side="out" delay={118} text="🔔 Hola, te recuerdo tu cita de mañana a las 11 a.m. ¡Te esperamos!" />
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const Remate: React.FC = () => {
  const p = usePop(0, 12);
  return (
    <Bg>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90}}>
        <div style={{transform: `scale(${p})`}}>
          <LumiOrb size={480} />
        </div>
        <Rise delay={10} style={{fontSize: 96, fontWeight: 800, color: 'white', marginTop: 40, lineHeight: 1.1}}>
          Tú atiendes al cliente.
        </Rise>
        <Rise delay={25} style={{fontSize: 96, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>
          Ella llena la agenda.
        </Rise>
      </AbsoluteFill>
      <Brand />
    </Bg>
  );
};

export const AgendaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Calendario" durationInFrames={150}>
      <Calendario />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Flujo" durationInFrames={175}>
      <Flujo />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Remate" durationInFrames={90}>
      <Remate />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Tu agenda llena," line2="sin contestar tú." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
