import React from 'react';
import {Composition, Folder} from 'remotion';
import './theme';
import {NocheVideo} from './NocheVideo';
import {MensajesVideo} from './MensajesVideo';
import {CuentaVideo} from './CuentaVideo';
import {AgendaVideo} from './AgendaVideo';
import {CitasVideo} from './CitasVideo';
import {DisponibleVideo} from './DisponibleVideo';
import {HolaLumiVideo} from './HolaLumiVideo';

// Duraciones = suma de escenas - transiciones.
export const RemotionRoot: React.FC = () => (
  <Folder name="Lumi-Reels">
    <Composition id="Lumi-MarcelaDormia" component={NocheVideo} durationInFrames={514} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-47Mensajes" component={MensajesVideo} durationInFrames={438} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-SacaLaCuenta" component={CuentaVideo} durationInFrames={511} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-AgendaCitas" component={AgendaVideo} durationInFrames={489} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-De12a31Citas" component={CitasVideo} durationInFrames={444} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-24-7-0" component={DisponibleVideo} durationInFrames={416} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-HolaSoyLumi" component={HolaLumiVideo} durationInFrames={423} fps={30} width={1080} height={1920} />
  </Folder>
);
