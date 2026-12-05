import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {C} from './theme';
import {Bg, CTA, Kicker, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const peso = (n: number) => '$' + Math.round(n).toLocaleString('es-CO').replace(/,/g, '.');

const Row: React.FC<{text: string; delay: number; good?: boolean}> = ({text, delay, good}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - delay, [0, 10], [0, 1], clamp);
  const strike = good ? 0 : interpolate(frame - delay - 12, [0, 10], [0, 100], clamp);
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 26, opacity: p, transform: `translateX(${(1 - p) * -40}px)`, fontSize: 50, padding: '22px 0', borderBottom: `2px solid ${good ? 'rgba(47,91,255,0.15)' : 'rgba(255,255,255,0.1)'}`}}>
      <span style={{color: good ? C.blue : C.red, fontWeight: 800, width: 50}}>{good ? '✓' : '✕'}</span>
      <span style={{position: 'relative', color: good ? '#1B2550' : 'white', fontWeight: good ? 600 : 400}}>
        {text}
        <Sfx name={good ? 'pop' : 'send'} at={delay} volume={0.5} />
        {!good ? <span style={{position: 'absolute', left: 0, top: '52%', height: 5, width: `${strike}%`, background: C.red}} /> : null}
      </span>
    </div>
  );
};

const Pregunta: React.FC = () => (
  <Bg quiet>
    <Sfx name="impact" volume={0.7} />
    <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
      <Kicker>PREGUNTA INCÓMODA</Kicker>
      <Rise delay={5} style={{fontSize: 110, fontWeight: 800, color: 'white', lineHeight: 1.08, marginTop: 40}}>
        ¿Cuánto te cuesta contestar
      </Rise>
      <Rise delay={20} style={{fontSize: 110, fontWeight: 800, color: C.orange, lineHeight: 1.08}}>
        el WhatsApp?
      </Rise>
    </AbsoluteFill>
  </Bg>
);

const Empleado: React.FC = () => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [5, 50], [0, 1623500], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  return (
    <Bg>
      <AbsoluteFill style={{padding: '220px 90px'}}>
        <Sfx name="conteo" at={5} volume={0.6} />
        <Kicker color={C.muted}>UN EMPLEADO</Kicker>
        <div style={{fontSize: 150, fontWeight: 800, color: 'white', marginTop: 40, letterSpacing: -3}}>{peso(v)}</div>
        <div style={{fontSize: 40, color: C.muted, marginBottom: 60}}>al mes, con prestaciones</div>
        <Row text="8 horas al día" delay={40} />
        <Row text="1 chat a la vez" delay={55} />
        <Row text="vacaciones y licencias" delay={70} />
        <Row text="rota cada año" delay={85} />
      </AbsoluteFill>
    </Bg>
  );
};

const Lumi: React.FC = () => {
  const orb = usePop(0, 12);
  return (
    <Bg light>
      <AbsoluteFill style={{padding: '200px 90px'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
          <div style={{transform: `scale(${orb})`}}>
            <LumiOrb size={200} />
          </div>
          <div>
            <Kicker color={C.blue}>LUMI</Kicker>
            <Rise delay={8} style={{fontSize: 100, fontWeight: 800, color: '#1B2550', lineHeight: 1.05, marginTop: 10}}>
              Una fracción.
            </Rise>
          </div>
        </div>
        <div style={{fontSize: 40, color: '#55618A', margin: '30px 0 50px'}}>al mes, sin nada más</div>
        <Row good text="24 horas al día" delay={25} />
        <Row good text="100 chats a la vez" delay={37} />
        <Row good text="no falta nunca" delay={49} />
        <Row good text="no renuncia" delay={61} />
      </AbsoluteFill>
    </Bg>
  );
};

const Pasos: React.FC = () => {
  const steps = [
    ['Nos cuentas del negocio', 'precios, horarios, servicios'],
    ['Entrenamos a Lumi', 'responde como respondes tú'],
    ['Ella empieza a vender', 'tú solo atiendes al cliente'],
  ];
  const badge = usePop(70, 12);
  return (
    <Bg>
      <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
        <Kicker>CÓMO EMPIEZA</Kicker>
        <Rise delay={3} style={{fontSize: 110, fontWeight: 800, color: 'white', margin: '30px 0 50px'}}>Tres pasos.</Rise>
        {steps.map(([t, s], i) => {
          const p = usePop(15 + i * 14, 14);
          return (
            <div key={t} style={{display: 'flex', gap: 34, alignItems: 'center', marginBottom: 46, opacity: p, transform: `translateY(${(1 - p) * 30}px)`}}>
              <div style={{fontSize: 90, fontWeight: 800, color: C.sky, width: 70}}>{i + 1}</div>
              <div>
                <div style={{fontSize: 56, fontWeight: 700, color: 'white'}}>{t}</div>
                <div style={{fontSize: 36, color: C.muted}}>{s}</div>
              </div>
            </div>
          );
        })}
        <div style={{marginTop: 30, transform: `scale(${badge})`, transformOrigin: 'left', background: C.blue, color: 'white', borderRadius: 30, padding: '28px 40px', alignSelf: 'flex-start'}}>
          <Sfx name="ding" at={70} volume={0.5} />
          <div style={{fontSize: 50, fontWeight: 700}}>✓ Lista en 24 horas.</div>
          <div style={{fontSize: 34, opacity: 0.85}}>Mismo WhatsApp, mismo número.</div>
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

export const CuentaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Pregunta" durationInFrames={75}>
      <Pregunta />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Empleado" durationInFrames={130}>
      <Empleado />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={slide({direction: 'from-right'})} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Lumi" durationInFrames={110}>
      <Lumi />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Pasos" durationInFrames={130}>
      <Pasos />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Saca la cuenta." line2="Prueba Lumi gratis." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
