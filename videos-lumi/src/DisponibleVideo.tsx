import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {C} from './theme';
import {Bg, Brand, CTA, Kicker, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const Numero: React.FC<{n: number; label: string; sub: string; light?: boolean}> = ({n, label, sub, light}) => {
  const frame = useCurrentFrame();
  const v = Math.round(interpolate(frame, [0, 25], [n === 0 ? 9 : 0, n], clamp));
  const p = usePop(0, 12);
  return (
    <Bg light={light}>
      <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
        <Sfx name="conteo" volume={0.45} />
        <Kicker color={light ? C.blue : C.sky}>DISPONIBILIDAD</Kicker>
        <div style={{fontSize: 560, fontWeight: 800, color: light ? C.blue : C.sky, lineHeight: 1, transform: `scale(${p})`, transformOrigin: 'left', letterSpacing: -20}}>{v}</div>
        <Rise delay={14} style={{fontSize: 100, fontWeight: 800, color: light ? '#1B2550' : 'white', lineHeight: 1.1}}>{label}</Rise>
        <Rise delay={26} style={{fontSize: 46, color: light ? '#55618A' : C.muted, marginTop: 20}}>{sub}</Rise>
      </AbsoluteFill>
    </Bg>
  );
};

const Resumen: React.FC = () => {
  const p = usePop(0, 12);
  return (
    <Bg>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90}}>
        <div style={{fontSize: 170, fontWeight: 800, color: 'white', letterSpacing: -4}}>
          24<span style={{color: C.sky}}>/</span>7<span style={{color: C.sky}}>/</span>0
        </div>
        <div style={{transform: `scale(${p})`, margin: '20px 0'}}>
          <LumiOrb size={420} />
        </div>
        <Rise delay={10} style={{fontSize: 92, fontWeight: 800, color: 'white', lineHeight: 1.1}}>Mientras tú duermes,</Rise>
        <Rise delay={22} style={{fontSize: 92, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>ella vende.</Rise>
      </AbsoluteFill>
      <Brand />
    </Bg>
  );
};

export const DisponibleVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="24" durationInFrames={80}>
      <Numero n={24} label="horas al día" sub="incluido el domingo a medianoche" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={slide({direction: 'from-bottom'})} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="7" durationInFrames={80}>
      <Numero light n={7} label="días a la semana" sub="festivos colombianos también" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={slide({direction: 'from-bottom'})} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="0" durationInFrames={90}>
      <Numero n={0} label="excusas" sub="ni incapacidades, ni rotación" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Resumen" durationInFrames={100}>
      <Resumen />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Escríbele a" line2="cualquier hora." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
