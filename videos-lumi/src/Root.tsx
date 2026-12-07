import React from 'react';
import {Composition, Folder} from 'remotion';
import './theme';
import {conMusica} from './sfx';
import {ComercialAdvance} from './comercial/Comercial';
import {GifHola} from './ejemplos/GifHola';
import {DemoVenta} from './ejemplos/DemoVenta';
import {Historia, HISTORIA_DUR} from './historia/Historia';
import {Documental, DOC_DUR} from './ejemplos/Documental';
import {Transiciones, TRANSICIONES_DUR} from './ejemplos/Transiciones';
import {NocheVideo} from './NocheVideo';
import {MensajesVideo} from './MensajesVideo';
import {CuentaVideo} from './CuentaVideo';
import {AgendaVideo} from './AgendaVideo';
import {CitasVideo} from './CitasVideo';
import {DisponibleVideo} from './DisponibleVideo';
import {HolaLumiVideo} from './HolaLumiVideo';
import {GanchoPerdidaVideo, GanchoPreguntaVideo, GanchoCuentaVideo, GanchoCompetenciaVideo} from './Ganchos';

const AgendaVideoM = conMusica(AgendaVideo);
const CitasVideoM = conMusica(CitasVideo);
const CuentaVideoM = conMusica(CuentaVideo);
const DisponibleVideoM = conMusica(DisponibleVideo);
const GanchoCompetenciaVideoM = conMusica(GanchoCompetenciaVideo);
const GanchoCuentaVideoM = conMusica(GanchoCuentaVideo);
const GanchoPerdidaVideoM = conMusica(GanchoPerdidaVideo);
const GanchoPreguntaVideoM = conMusica(GanchoPreguntaVideo);
const HolaLumiVideoM = conMusica(HolaLumiVideo);
const MensajesVideoM = conMusica(MensajesVideo);
const NocheVideoM = conMusica(NocheVideo);

// Duraciones = suma de escenas - transiciones.
export const RemotionRoot: React.FC = () => (
  <>
  <Folder name="Ejemplos-skills">
    <Composition id="Toolkit-Transiciones" component={Transiciones} durationInFrames={TRANSICIONES_DUR} fps={30} width={1080} height={1920} />
    <Composition id="Parodia-Documental" component={Documental} durationInFrames={DOC_DUR} fps={30} width={1080} height={1920} />
    <Composition id="Demo-VentaRapida" component={DemoVenta} durationInFrames={390} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-GifHola" component={GifHola} durationInFrames={60} fps={30} width={480} height={480} />
  </Folder>
  <Folder name="Historias">
    <Composition id="Historia-Marcela" component={Historia} durationInFrames={HISTORIA_DUR} fps={30} width={1080} height={1920} defaultProps={{voz: undefined as string | undefined}} />
  </Folder>
  <Folder name="Advance">
    <Composition id="Advance-Comercial" component={ComercialAdvance} durationInFrames={600} fps={30} width={1080} height={1920} />
  </Folder>
  <Folder name="Lumi-Ganchos">
    <Composition id="Gancho-VentaPerdida" component={GanchoPerdidaVideoM} durationInFrames={540} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-RespondeHonesto" component={GanchoPreguntaVideoM} durationInFrames={510} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-HazLaCuenta" component={GanchoCuentaVideoM} durationInFrames={450} fps={30} width={1080} height={1920} />
    <Composition id="Gancho-TuCompetencia" component={GanchoCompetenciaVideoM} durationInFrames={470} fps={30} width={1080} height={1920} />
  </Folder>
  <Folder name="Lumi-Reels">
    <Composition id="Lumi-MarcelaDormia" component={NocheVideoM} durationInFrames={514} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-47Mensajes" component={MensajesVideoM} durationInFrames={438} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-SacaLaCuenta" component={CuentaVideoM} durationInFrames={511} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-AgendaCitas" component={AgendaVideoM} durationInFrames={489} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-De12a31Citas" component={CitasVideoM} durationInFrames={444} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-24-7-0" component={DisponibleVideoM} durationInFrames={416} fps={30} width={1080} height={1920} />
    <Composition id="Lumi-HolaSoyLumi" component={HolaLumiVideoM} durationInFrames={423} fps={30} width={1080} height={1920} />
  </Folder>
  </>
);

