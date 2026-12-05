import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C} from './theme';
import {Bg, Brand, CTA, Kicker, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const Antes: React.FC = () => {
  const frame = useCurrentFrame();
  const pend = frame > 30;
  return (
    <Bg>
      <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
        <Kicker color={C.muted}>ANTES DE LUMI</Kicker>
        <Rise delay={4} style={{fontSize: 100, fontWeight: 800, color: 'white', lineHeight: 1.1, marginTop: 40}}>
          Un salón de belleza en Barranquilla.
        </Rise>
        <div style={{marginTop: 70, display: 'flex', gap: 30}}>
          <div style={{flex: 1, background: '#1A2B5E', borderRadius: 30, padding: 36}}>
            <div style={{fontSize: 120, fontWeight: 800, color: 'white'}}>12</div>
            <div style={{fontSize: 36, color: C.muted}}>citas al mes</div>
          </div>
          <div style={{flex: 1, background: '#1A2B5E', borderRadius: 30, padding: 36, border: `3px solid ${C.red}`}}>
            <div style={{fontSize: 120, fontWeight: 800, color: C.red}}>{pend ? '⏳' : ''}</div>
            <div style={{fontSize: 36, color: C.muted}}>respondía cuando podía</div>
          </div>
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const Barras: React.FC = () => {
  const frame = useCurrentFrame();
  const n = Math.round(interpolate(frame, [20, 80], [12, 31], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)}));
  const h1 = 12 * 22;
  const h2 = n * 22;
  const tag = usePop(85, 11);
  return (
    <Bg>
      <AbsoluteFill style={{padding: '220px 90px'}}>
        <Sfx name="conteo" at={20} volume={0.6} />
        <Sfx name="success" at={85} volume={0.6} />
        <Kicker>RESULTADOS REALES</Kicker>
        <Rise delay={3} style={{fontSize: 80, fontWeight: 700, color: 'white', marginTop: 30}}>Primer mes con Lumi:</Rise>
        <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 120, height: 800, marginTop: 40}}>
          {[
            {h: h1, v: 12, l: 'Antes', c: '#2A3B70'},
            {h: h2, v: n, l: 'Con Lumi', c: C.sky},
          ].map((b) => (
            <div key={b.l} style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20}}>
              <div style={{fontSize: 90, fontWeight: 800, color: 'white'}}>{b.v}</div>
              <div style={{width: 230, height: b.h, background: b.c, borderRadius: '24px 24px 0 0', boxShadow: b.c === C.sky ? '0 0 50px rgba(90,200,255,0.5)' : 'none'}} />
              <div style={{fontSize: 40, color: C.muted, fontWeight: 600}}>{b.l}</div>
            </div>
          ))}
        </div>
        <div style={{alignSelf: 'center', marginTop: 40, transform: `scale(${tag})`, background: C.green, color: C.navy, fontSize: 52, fontWeight: 800, padding: '18px 44px', borderRadius: 999}}>
          +158% en citas
        </div>
      </AbsoluteFill>
    </Bg>
  );
};

const Cita: React.FC = () => (
  <Bg>
    <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
      <div style={{fontSize: 260, fontWeight: 800, color: C.sky, lineHeight: 0.6}}>“</div>
      <Rise delay={5} style={{fontSize: 96, fontWeight: 700, color: 'white', lineHeight: 1.15}}>
        Pasé de 12 a 31 citas al mes.
      </Rise>
      <Rise delay={22} style={{fontSize: 96, fontWeight: 700, color: C.sky, lineHeight: 1.15}}>
        Sin contratar a nadie.
      </Rise>
      <div style={{width: 120, height: 6, background: C.sky, margin: '60px 0 30px'}} />
      <Rise delay={40} style={{fontSize: 40, color: C.muted}}>Salón de belleza · Barranquilla · primer mes con Lumi</Rise>
    </AbsoluteFill>
    <Brand />
  </Bg>
);

export const CitasVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Antes" durationInFrames={110}>
      <Antes />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Barras" durationInFrames={140}>
      <Barras />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Cita" durationInFrames={120}>
      <Cita />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Tu negocio puede" line2="ser el siguiente." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
