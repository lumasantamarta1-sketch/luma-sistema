import React from 'react';
import {Composition, Folder} from 'remotion';
import './theme';
import {NocheVideo} from './NocheVideo';
import {MensajesVideo} from './MensajesVideo';
import {CuentaVideo} from './CuentaVideo';

// Duraciones = suma de escenas - transiciones.
export const RemotionRoot: React.FC = () => (
  <Folder name="Lumi-Reels">
    <Composition id="Lumi-MarcelaDormia" component={NocheVideo} durationInFrames={514} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-47Mensajes" component={MensajesVideo} durationInFrames={438} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-SacaLaCuenta" component={CuentaVideo} durationInFrames={511} fps={30} width={1080} height={1920} />
  </Folder>
);
