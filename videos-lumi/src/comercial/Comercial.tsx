import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, staticFile} from 'remotion';
import {Acabado} from './comun';
import {Calle} from './Calle';
import {Universo} from './Universo';
import {WebSeConstruye, AppCobraVida, Conexiones, Automatizacion, InterfazIA} from './Secuencia';
import {Convergencia, Final} from './Logo';

// Cortes alineados con la banda sonora (30 fps).
export const ComercialAdvance: React.FC = () => (
  <AbsoluteFill style={{background: '#02030A'}}>
    <Sequence name="0–4,3 s · Calle y grieta" durationInFrames={132}>
      <Calle />
    </Sequence>
    <Sequence name="4,3–7 s · Portal y universo" from={130} durationInFrames={80}>
      <Universo />
    </Sequence>
    <Sequence name="Web" from={210} durationInFrames={34}>
      <WebSeConstruye />
    </Sequence>
    <Sequence name="App" from={244} durationInFrames={34}>
      <AppCobraVida />
    </Sequence>
    <Sequence name="Integraciones" from={278} durationInFrames={34}>
      <Conexiones />
    </Sequence>
    <Sequence name="Automatización" from={312} durationInFrames={34}>
      <Automatizacion />
    </Sequence>
    <Sequence name="IA" from={346} durationInFrames={44}>
      <InterfazIA />
    </Sequence>
    <Sequence name="13–17 s · Convergencia y logo" from={390} durationInFrames={120}>
      <Convergencia />
    </Sequence>
    <Sequence name="17–20 s · Final" from={510} durationInFrames={90}>
      <Final />
    </Sequence>
    <Acabado />
    <Audio src={staticFile('comercial/banda_sonora.wav')} />
  </AbsoluteFill>
);
