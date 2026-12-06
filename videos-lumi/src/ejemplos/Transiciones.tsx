/**
 * Ejemplo de la skill «remotion» del Video Toolkit: las transiciones propias de
 * lib/transitions (copiadas en src/toolkit/transitions) dentro de un TransitionSeries.
 * Un Reel de 5 escenas «Lo que Lumi hace por ti», cada corte con una transición distinta.
 */
import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame, interpolate, spring, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {C, FONT} from '../theme';
import {LumiOrb} from '../ui';
import {glitch} from '../toolkit/transitions/glitch';
import {rgbSplit} from '../toolkit/transitions/rgb-split';
import {zoomBlur} from '../toolkit/transitions/zoom-blur';
import {lightLeak} from '../toolkit/transitions/light-leak';
import {pixelate} from '../toolkit/transitions/pixelate';

const ESCENAS = [
  {num: '', titulo: 'Lo que Lumi\nhace por ti', sub: 'mientras tú atiendes', fondo: [C.navy, C.navy2], acento: C.sky},
  {num: '01', titulo: 'Responde\nen 3 segundos', sub: 'a cualquier hora', fondo: ['#0B1D52', '#2F5BFF'], acento: C.white},
  {num: '02', titulo: 'Agenda\ntus citas', sub: 'sin cruces ni olvidos', fondo: ['#1a0b3d', '#5b2bd9'], acento: C.orange},
  {num: '03', titulo: 'Da precios\ny horarios', sub: 'sin que tú escribas', fondo: ['#052e2b', '#0f9b8e'], acento: C.green},
  {num: '04', titulo: 'Te avisa\nsi te necesita', sub: 'tú decides el resto', fondo: ['#2b0710', '#d6334a'], acento: C.white},
];
const TRANS = [
  {p: glitch(), nombre: 'glitch()'},
  {p: zoomBlur(), nombre: 'zoomBlur()'},
  {p: rgbSplit(), nombre: 'rgbSplit()'},
  {p: pixelate(), nombre: 'pixelate()'},
];
const DUR = 78;
const TR = 18;
export const TRANSICIONES_DUR = DUR * 5 + 60 - TR * 5; // + cierre

const Escena: React.FC<{i: number}> = ({i}) => {
  const e = ESCENAS[i];
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - 4, fps, config: {damping: 13}});
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${e.fondo[0]}, ${e.fondo[1]})`, fontFamily: FONT, color: C.white, justifyContent: 'center', padding: 90}}>
      {e.num ? <div style={{fontSize: 220, fontWeight: 800, color: e.acento, opacity: 0.25, lineHeight: 1}}>{e.num}</div> : <LumiOrb size={240} style={{marginBottom: 50}} />}
      <div style={{fontSize: 128, fontWeight: 800, lineHeight: 1.02, whiteSpace: 'pre-line', transform: `translateY(${(1 - s) * 60}px)`, opacity: s}}>{e.titulo}</div>
      <div style={{fontSize: 52, fontWeight: 500, marginTop: 30, color: e.acento, opacity: interpolate(f, [12, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{e.sub}</div>
      {i > 0 ? (
        <div style={{position: 'absolute', top: 90, left: 90, fontFamily: 'monospace', fontSize: 40, background: 'rgba(0,0,0,0.35)', padding: '10px 18px', borderRadius: 10, opacity: 0.85}}>
          transición: {TRANS[i - 1].nombre}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: C.navy, fontFamily: FONT, color: C.white, alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
      <LumiOrb size={260} />
      <div style={{fontSize: 96, fontWeight: 800, marginTop: 40}}>Escríbele a Lumi</div>
      <div style={{fontSize: 44, color: C.sky, marginTop: 12, opacity: interpolate(f, [10, 20], [0, 1], {extrapolateRight: 'clamp'})}}>la demo es hablar con ella</div>
      <div style={{position: 'absolute', top: 90, fontFamily: 'monospace', fontSize: 40, opacity: 0.6}}>transición: lightLeak()</div>
    </AbsoluteFill>
  );
};

export const Transiciones: React.FC = () => (
  <AbsoluteFill>
    <TransitionSeries>
      {ESCENAS.map((_, i) => (
        <React.Fragment key={i}>
          <TransitionSeries.Sequence durationInFrames={DUR}>
            <Escena i={i} />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition presentation={i < 4 ? TRANS[i].p : lightLeak()} timing={linearTiming({durationInFrames: TR})} />
        </React.Fragment>
      ))}
      <TransitionSeries.Sequence durationInFrames={60 + TR}>
        <Cierre />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    {[1, 2, 3, 4, 5].map((k) => (
      <Sequence key={k} from={k * (DUR - TR) - 4} durationInFrames={30} layout="none">
        <Audio src={staticFile('audio/whoosh.wav')} volume={0.7} />
      </Sequence>
    ))}
    <Audio src={staticFile('audio/musica.wav')} volume={0.5} />
  </AbsoluteFill>
);
