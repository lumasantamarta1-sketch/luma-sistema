import React from 'react';
import {Audio} from '@remotion/media';
import {Sequence, staticFile, useVideoConfig} from 'remotion';

export type SfxName = 'whoosh' | 'pop' | 'send' | 'ding' | 'impact' | 'stamp' | 'success' | 'conteo';

/** Efecto de sonido que suena en el cuadro `at` de la escena donde se coloca. */
export const Sfx: React.FC<{name: SfxName; at?: number; volume?: number}> = ({name, at = 0, volume = 1}) => (
  <Sequence from={Math.round(at)} durationInFrames={60} layout="none" name={`sfx-${name}`}>
    <Audio src={staticFile(`audio/${name}.wav`)} volume={volume} />
  </Sequence>
);

/** Música de fondo con salida suave al final del video. */
export const Musica: React.FC = () => {
  const {durationInFrames} = useVideoConfig();
  return (
    <Audio
      src={staticFile('audio/musica.wav')}
      volume={(f) => 0.6 * Math.min(1, f / 6) * Math.min(1, (durationInFrames - f) / 25)}
    />
  );
};

export const conMusica = (Video: React.FC): React.FC => {
  const ConMusica: React.FC = () => (
    <>
      <Video />
      <Musica />
    </>
  );
  return ConMusica;
};
