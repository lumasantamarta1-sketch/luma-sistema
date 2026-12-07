/**
 * «La historia de Marcela»: video testimonial 9:16 narrado por el dueño de ADVANCE.
 * Funciona sin sonido (subtítulos palabra por palabra) y acepta la grabación de voz
 * real en public/voz/ con la prop `voz`. Los chats son recreaciones.
 */
import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C, FONT} from '../theme';
import {LumiOrb} from '../ui';
import {ESC, GUION} from './guion';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const CALIDO = '#ffb36b';

export type HistoriaProps = {voz?: string};

/* Subtítulos palabra por palabra */
const Subtitulos: React.FC = () => {
  const f = useCurrentFrame();
  const l = GUION.find((x) => f >= x.desde && f < x.hasta);
  if (!l) return null;
  const palabras = l.texto.split(' ');
  const dur = (l.hasta - l.desde) * 0.8;
  const o = interpolate(f, [l.desde, l.desde + 5, l.hasta - 5, l.hasta], [0, 1, 1, 0], cl);
  return (
    <div style={{position: 'absolute', bottom: 190, left: 70, right: 70, textAlign: 'center', fontFamily: FONT, fontWeight: 700, fontSize: 56, lineHeight: 1.3, opacity: o}}>
      {palabras.map((p, i) => {
        const on = f - l.desde >= (i / palabras.length) * dur;
        return (
          <span key={i} style={{color: on ? C.white : 'rgba(255,255,255,0.35)', textShadow: '0 3px 16px rgba(0,0,0,0.8)'}}>{p} </span>
        );
      })}
    </div>
  );
};

const Fondo: React.FC<{a: string; b: string; children: React.ReactNode}> = ({a, b, children}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 30%, ${a}, ${b} 75%)`, fontFamily: FONT, color: C.white, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${1 + f / 3000})`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

const Burbuja: React.FC<{de: 'cliente' | 'negocio' | 'lumi'; hora: string; aparece: number; children: React.ReactNode; alerta?: boolean}> = ({de, hora, aparece, children, alerta}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - aparece, fps, config: {damping: 14}});
  const der = de !== 'cliente';
  return (
    <div style={{alignSelf: der ? 'flex-end' : 'flex-start', maxWidth: '82%', transform: `scale(${s})`, transformOrigin: der ? 'right bottom' : 'left bottom', opacity: s}}>
      <div style={{background: alerta ? '#ffe1e4' : der ? (de === 'lumi' ? '#d9f0ff' : '#d6f5c4') : C.white, color: alerta ? '#b3122a' : C.navy, borderRadius: 26, padding: '20px 26px', fontSize: 38, lineHeight: 1.3, fontWeight: 500, boxShadow: '0 6px 20px rgba(0,0,0,0.25)'}}>
        {de === 'lumi' ? <div style={{fontSize: 26, fontWeight: 700, color: C.blue, marginBottom: 4}}>Lumi</div> : null}
        {children}
        <div style={{fontSize: 24, color: 'rgba(7,18,51,0.5)', textAlign: 'right', marginTop: 6}}>{hora}</div>
      </div>
    </div>
  );
};

/* 1. Presentación */
const Intro: React.FC = () => {
  const f = useCurrentFrame();
  const a = (d: number) => interpolate(f, [d, d + 18], [0, 1], cl);
  return (
    <Fondo a="#3a1f1a" b="#0c0708">
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', paddingBottom: 260}}>
        <div style={{opacity: a(4), letterSpacing: 10, fontSize: 32, fontWeight: 600, color: CALIDO}}>HISTORIAS DE CLIENTES</div>
        <div style={{opacity: a(14), transform: `translateY(${(1 - a(14)) * 40}px)`, fontSize: 120, fontWeight: 800, lineHeight: 1.02, marginTop: 30}}>La historia<br />de Marcela</div>
        <div style={{opacity: a(34), fontSize: 42, marginTop: 34, color: 'rgba(255,255,255,0.8)'}}>Salón de belleza · Barranquilla</div>
      </AbsoluteFill>
      <div style={{position: 'absolute', top: 90, width: '100%', textAlign: 'center', fontSize: 30, fontWeight: 700, letterSpacing: 6, opacity: 0.7}}>ADVANCE</div>
    </Fondo>
  );
};

/* 2. Las noches contestando */
const Noche: React.FC = () => {
  const f = useCurrentFrame();
  const min = Math.min(59, 21 + Math.floor(f / 5));
  const notis = ['Hola, ¿cuánto vale el alisado?', '¿Tienen cita el sábado?', '¿Hasta qué hora atienden?', 'Buenas, ¿hacen uñas?', '¿Me pasas precios?'];
  return (
    <Fondo a="#14204d" b="#03050f">
      <div style={{position: 'absolute', right: 120, top: 150, width: 110, height: 110, borderRadius: 99, background: '#f4ecd0', boxShadow: '0 0 90px #f4ecd0'}} />
      <div style={{position: 'absolute', left: 190, top: 260, width: 700, height: 1180, borderRadius: 80, background: '#05070f', border: '10px solid #1c2448', boxShadow: '0 0 160px rgba(120,170,255,0.25)', overflow: 'hidden'}}>
        <div style={{textAlign: 'center', marginTop: 90, fontSize: 150, fontWeight: 300, letterSpacing: -4}}>11:{min}</div>
        <div style={{textAlign: 'center', fontSize: 34, opacity: 0.6}}>p.m. · martes</div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 18, padding: '60px 34px'}}>
          {notis.map((n, i) => {
            const s = interpolate(f, [20 + i * 26, 30 + i * 26], [0, 1], cl);
            return (
              <div key={i} style={{opacity: s, transform: `translateY(${(1 - s) * -30}px)`, background: 'rgba(255,255,255,0.12)', borderRadius: 26, padding: '18px 24px'}}>
                <div style={{fontSize: 24, fontWeight: 700, color: '#7ee0a0'}}>WhatsApp · ahora</div>
                <div style={{fontSize: 32, marginTop: 4}}>{n}</div>
              </div>
            );
          })}
        </div>
      </div>
    </Fondo>
  );
};

/* 3. La venta perdida */
const Perdida: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const n = spring({frame: f - 105, fps, config: {damping: 12}});
  return (
    <Fondo a="#3d1018" b="#0a0306">
      <div style={{position: 'absolute', top: 170, left: 80, right: 80, display: 'flex', flexDirection: 'column', gap: 26, opacity: interpolate(f, [100, 112], [1, 0.25], cl)}}>
        <Burbuja de="cliente" hora="7:15 p.m." aparece={4}>Hola, ¿tienen cita para mañana?</Burbuja>
        <Burbuja de="negocio" hora="11:52 p.m." aparece={30}>¡Hola! Sí, claro, ¿a qué hora te sirve?</Burbuja>
        <Burbuja de="cliente" hora="11:58 p.m." aparece={62} alerta>Ya conseguí en otro lado, gracias.</Burbuja>
      </div>
      <div style={{position: 'absolute', top: 640, width: '100%', textAlign: 'center', transform: `scale(${n})`, opacity: n}}>
        <div style={{fontSize: 320, fontWeight: 800, lineHeight: 1, color: '#ff6b7d'}}>12</div>
        <div style={{fontSize: 56, fontWeight: 600}}>citas al mes</div>
      </div>
    </Fondo>
  );
};

/* 4. Llega Lumi */
const ConLumi: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const orb = spring({frame: f - 2, fps, config: {damping: 11}});
  const badge = spring({frame: f - 150, fps, config: {damping: 12}});
  return (
    <Fondo a="#163a8f" b="#040b26">
      <div style={{position: 'absolute', top: 120, width: '100%', display: 'flex', justifyContent: 'center', transform: `scale(${orb})`}}><LumiOrb size={210} /></div>
      <div style={{position: 'absolute', top: 400, left: 80, right: 80, display: 'flex', flexDirection: 'column', gap: 24}}>
        <Burbuja de="cliente" hora="9:41 p.m." aparece={66}>Hola, ¿tienen cita para mañana?</Burbuja>
        <Burbuja de="lumi" hora="9:41 p.m." aparece={92}>¡Hola! Sí 😊 Tengo 10 a.m. y 3 p.m. El alisado vale $180.000. ¿Cuál te sirve?</Burbuja>
        <Burbuja de="cliente" hora="9:42 p.m." aparece={122}>La de las 10.</Burbuja>
        <Burbuja de="lumi" hora="9:42 p.m." aparece={140}>✅ Listo, te agendé mañana a las 10 a.m.</Burbuja>
      </div>
      <div style={{position: 'absolute', top: 1340, width: '100%', display: 'flex', justifyContent: 'center', transform: `scale(${badge})`}}>
        <div style={{background: C.green, color: C.navy, fontSize: 44, fontWeight: 800, padding: '16px 34px', borderRadius: 99}}>Respondió en 3 segundos</div>
      </div>
    </Fondo>
  );
};

/* 5. El resultado */
const Resultado: React.FC = () => {
  const f = useCurrentFrame();
  const n = Math.round(interpolate(f, [10, 70], [12, 31], {...cl, easing: (t) => 1 - Math.pow(1 - t, 3)}));
  const dormir = interpolate(f, [112, 130], [0, 1], cl);
  return (
    <Fondo a="#0e4a4a" b="#03100f">
      <div style={{position: 'absolute', top: 200, width: '100%', textAlign: 'center', opacity: 1 - dormir * 0.75, transform: `translateY(${-dormir * 60}px)`}}>
        <div style={{fontSize: 40, fontWeight: 600, color: C.green, letterSpacing: 4}}>PRIMER MES CON LUMI</div>
        <div style={{fontSize: 120, fontWeight: 700, marginTop: 30, color: 'rgba(255,255,255,0.5)', textDecoration: 'line-through'}}>12</div>
        <div style={{fontSize: 340, fontWeight: 800, lineHeight: 0.95, color: C.green}}>{n}</div>
        <div style={{fontSize: 56, fontWeight: 600}}>citas al mes</div>
      </div>
      <div style={{position: 'absolute', top: 1010, width: '100%', textAlign: 'center', opacity: dormir}}>
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 26, background: 'rgba(255,255,255,0.1)', borderRadius: 40, padding: '26px 40px'}}>
          <span style={{fontSize: 80}}>🌙</span>
          <span style={{textAlign: 'left'}}>
            <span style={{display: 'block', fontSize: 46, fontWeight: 700}}>Marcela duerme</span>
            <span style={{display: 'block', fontSize: 34, color: C.green}}>● Lumi en línea</span>
          </span>
        </div>
      </div>
    </Fondo>
  );
};

/* 6. Cierre */
const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  const a = (d: number) => interpolate(f, [d, d + 15], [0, 1], cl);
  return (
    <Fondo a="#14204d" b="#030511">
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', paddingBottom: 280}}>
        <div style={{opacity: a(2), fontSize: 140, fontWeight: 800, letterSpacing: 8}}>ADVANCE</div>
        <div style={{opacity: a(14), fontSize: 48, color: C.sky, marginTop: 10}}>Tecnología que te devuelve tu tiempo</div>
        <div style={{opacity: a(110), transform: `scale(${0.9 + a(110) * 0.1})`, marginTop: 70, background: C.white, color: C.navy, fontSize: 50, fontWeight: 800, padding: '22px 50px', borderRadius: 99}}>Escríbenos</div>
        <div style={{opacity: a(118) * 0.7, fontSize: 34, marginTop: 24}}>@advancetechnology_</div>
      </AbsoluteFill>
    </Fondo>
  );
};

const T = 12; // fundido entre escenas
const ESCENAS: [React.FC, number][] = [
  [Intro, ESC.noche - ESC.intro],
  [Noche, ESC.perdida - ESC.noche],
  [Perdida, ESC.lumi - ESC.perdida],
  [ConLumi, ESC.resultado - ESC.lumi],
  [Resultado, ESC.cierre - ESC.resultado],
  [Cierre, ESC.fin - ESC.cierre],
];
export const HISTORIA_DUR = ESC.fin;

export const Historia: React.FC<HistoriaProps> = ({voz}) => (
  <AbsoluteFill style={{background: 'black'}}>
    <TransitionSeries>
      {ESCENAS.map(([Comp, d], i) => (
        <React.Fragment key={i}>
          {i > 0 ? <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: T})} /> : null}
          <TransitionSeries.Sequence durationInFrames={d + (i > 0 && i < ESCENAS.length ? T : 0)}>
            <Comp />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
    </TransitionSeries>
    <Subtitulos />
    <div style={{position: 'absolute', bottom: 70, width: '100%', textAlign: 'center', fontFamily: FONT, fontSize: 24, color: 'rgba(255,255,255,0.45)'}}>Chats recreados con fines ilustrativos</div>
    {/* sonido */}
    <Sequence from={ESC.noche + 20} durationInFrames={140} layout="none">
      {[0, 26, 52, 78, 104].map((d) => (
        <Sequence key={d} from={d} durationInFrames={20} layout="none"><Audio src={staticFile('audio/pop.wav')} volume={0.35} /></Sequence>
      ))}
    </Sequence>
    <Sequence from={ESC.perdida + 105} durationInFrames={40} layout="none"><Audio src={staticFile('audio/impact.wav')} volume={0.6} /></Sequence>
    <Sequence from={ESC.lumi} durationInFrames={60} layout="none"><Audio src={staticFile('audio/whoosh.wav')} volume={0.6} /></Sequence>
    <Sequence from={ESC.lumi + 150} durationInFrames={40} layout="none"><Audio src={staticFile('audio/ding.wav')} volume={0.6} /></Sequence>
    <Sequence from={ESC.resultado + 70} durationInFrames={45} layout="none"><Audio src={staticFile('audio/success.wav')} volume={0.55} /></Sequence>
    <Audio src={staticFile('audio/musica.wav')} loop volume={(fr) => (voz ? 0.18 : 0.5) * Math.min(1, fr / 20, (ESC.fin - fr) / 30)} />
    {voz ? <Audio src={staticFile(voz)} volume={1} /> : null}
  </AbsoluteFill>
);
