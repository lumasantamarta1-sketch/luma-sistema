import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {C} from './theme';
import {Bg, Bubble, Brand, CTA, Kicker, LumiOrb, Rise, Typing, clamp, usePop} from './ui';
import {Sfx} from './sfx';

const Reloj: React.FC = () => {
  const frame = useCurrentFrame();
  const p = usePop(0, 18);
  const min = Math.min(14, Math.floor(interpolate(frame, [0, 40], [0, 14], clamp)));
  return (
    <Bg quiet>
      <Sfx name="impact" volume={0.7} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90}}>
        <div style={{fontSize: 46, color: C.muted, marginBottom: 20}}>🌙 Martes</div>
        <div style={{fontSize: 230, fontWeight: 800, color: 'white', transform: `scale(${p})`, letterSpacing: -6}}>
          2:{String(min).padStart(2, '0')}
          <span style={{fontSize: 90, color: C.sky}}> a.m.</span>
        </div>
        <Rise delay={30} style={{fontSize: 84, fontWeight: 700, color: 'white', marginTop: 40, lineHeight: 1.15}}>
          Un cliente te escribe.
        </Rise>
        <Rise delay={50} style={{fontSize: 84, fontWeight: 700, color: C.orange, lineHeight: 1.15}}>
          Tú estás dormido.
        </Rise>
      </AbsoluteFill>
    </Bg>
  );
};

const Chat: React.FC = () => {
  const frame = useCurrentFrame();
  const badge = usePop(170, 12);
  return (
    <Bg light>
      <AbsoluteFill style={{padding: '120px 80px', justifyContent: 'center'}}>
        <Kicker color={C.blue}>DESPUÉS</Kicker>
        <div style={{display: 'flex', alignItems: 'center', gap: 28, marginTop: 40, marginBottom: 50}}>
          <LumiOrb size={130} />
          <div>
            <div style={{fontSize: 70, fontWeight: 700, color: '#1B2550'}}>Ahora responde ella.</div>
            <div style={{fontSize: 32, color: C.green, fontWeight: 600}}>● en línea</div>
          </div>
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 28}}>
          <Bubble light side="in" delay={5} time="2:14 a.m." text="Hola, ¿tienen cita para mañana?" />
          <Typing from={25} to={45} />
          {frame >= 45 ? <Bubble light side="out" delay={45} time="2:14 a.m." text="¡Hola! Sí 😊 Tengo 10 a.m. y 3 p.m. ¿Cuál te sirve?" /> : null}
          <Bubble light side="in" delay={85} time="2:15 a.m." text="La de las 10. ¿Cuánto vale el alisado?" />
          <Typing from={105} to={125} />
          {frame >= 125 ? <Bubble light side="out" delay={125} time="2:15 a.m." text="$180.000 con producto incluido. ✅ Te agendé mañana a las 10 a.m." /> : null}
        </div>
        <div style={{alignSelf: 'center', marginTop: 50, transform: `scale(${badge})`, background: C.blue, color: 'white', fontSize: 40, fontWeight: 600, padding: '20px 44px', borderRadius: 999}}>
          ⚡ respondió en 3 segundos
        </div>
        <Sfx name="ding" at={170} volume={0.6} />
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
          <LumiOrb size={520} />
        </div>
        <Rise delay={10} style={{fontSize: 110, fontWeight: 800, color: 'white', marginTop: 40}}>
          Marcela dormía.
        </Rise>
        <Rise delay={30} style={{fontSize: 110, fontWeight: 800, color: C.sky}}>
          Lumi, no.
        </Rise>
      </AbsoluteFill>
      <Brand />
    </Bg>
  );
};

export const NocheVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Reloj" durationInFrames={110}>
      <Reloj />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={slide({direction: 'from-bottom'})} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Chat" durationInFrames={240}>
      <Chat />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="Remate" durationInFrames={90}>
      <Remate />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 12})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Tu empleada que" line2="nunca duerme." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
