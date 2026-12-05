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
import {GanchoPerdidaVideo, GanchoPreguntaVideo, GanchoCuentaVideo, GanchoCompetenciaVideo} from './Ganchos';

// Duraciones = suma de escenas - transiciones.
export const RemotionRoot: React.FC = () => (
  <>
  <Folder name="Lumi-Ganchos">
    <Composition id="Gancho-VentaPerdida" component={GanchoPerdidaVideo} durationInFrames={540} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-RespondeHonesto" component={GanchoPreguntaVideo} durationInFrames={510} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-HazLaCuenta" component={GanchoCuentaVideo} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-TuCompetencia" component={GanchoCompetenciaVideo} durationInFrames={470} fps={30} width={1080} height={1920} />
  </Folder>
  <Folder name="Lumi-Reels">
    <Composition id="Lumi-MarcelaDormia" component={NocheVideo} durationInFrames={514} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-47Mensajes" component={MensajesVideo} durationInFrames={438} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-SacaLaCuenta" component={CuentaVideo} durationInFrames={511} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-AgendaCitas" component={AgendaVideo} durationInFrames={489} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-De12a31Citas" component={CitasVideo} durationInFrames={444} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-24-7-0" component={DisponibleVideo} durationInFrames={416} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-HolaSoyLumi" component={HolaLumiVideo} durationInFrames={423} fps={30} width={1080} height={1920} />
  </Folder>
  </>
);

