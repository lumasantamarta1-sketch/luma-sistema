/**
 * Ejemplo de la skill «parody-short»: un documental de naturaleza de broma sobre
 * el dueño de negocio que contesta WhatsApp a las 2 a.m. Elenco inventado (dibujado en SVG),
 * narración en subtítulos de documental, grano y viñeta. Sin fotos ni voces de personas reales.
 */
import React from 'react';
import {Audio} from '@remotion/media';
import {AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import '@fontsource/lora/400-italic.css';
import '@fontsource/lora/600.css';
import {C, FONT} from '../theme';
import {LumiOrb} from '../ui';

const SERIF = 'Lora, Georgia, serif';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const DOC_DUR = 456;

const Narra: React.FC<{texto: string; dur: number}> = ({texto, dur}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 8, dur - 8, dur], [0, 1, 1, 0], cl);
  return (
    <div style={{position: 'absolute', bottom: 250, left: 80, right: 80, textAlign: 'center', fontFamily: SERIF, fontStyle: 'italic', fontSize: 52, lineHeight: 1.3, color: '#f6efe0', opacity: o}}>
      <span style={{background: 'rgba(0,0,0,0.62)', padding: '6px 16px', borderRadius: 10, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', lineHeight: 1.55}}>{texto}</span>
    </div>
  );
};

const Especie: React.FC<{nombre: string; latin: string}> = ({nombre, latin}) => {
  const f = useCurrentFrame();
  const w = interpolate(f, [0, 14], [0, 1], cl);
  return (
    <div style={{position: 'absolute', top: 230, left: 70, opacity: interpolate(f, [0, 8, 100, 110], [0, 1, 1, 0], cl)}}>
      <div style={{height: 4, width: 420 * w, background: '#e8c66a'}} />
      <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 46, color: 'white', marginTop: 14}}>{nombre}</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 34, color: '#e8c66a'}}>{latin}</div>
    </div>
  );
};

/* El dueño dormido (elenco inventado) */
const Duenio: React.FC<{despierto: number; luz: number}> = ({despierto, luz}) => {
  const f = useCurrentFrame();
  const resp = Math.sin(f / 12) * 6 * (1 - despierto);
  const ojo = 4 + despierto * 22;
  return (
    <svg width={1080} height={900} viewBox="0 0 1080 900" style={{position: 'absolute', top: 640}}>
      {/* cama */}
      <rect x={60} y={430} width={960} height={260} rx={40} fill="#1b2347" />
      <rect x={90} y={300} width={300} height={170} rx={70} fill="#d9dcef" opacity={0.85} />
      {/* cobija */}
      <path d={`M 300 ${470 + resp} Q 650 ${330 + resp} 1010 ${440 + resp} L 1010 640 L 300 640 Z`} fill="#3b4c9a" />
      {/* cabeza */}
      <g transform={`translate(0 ${-despierto * 40})`}>
        <circle cx={250} cy={360} r={105} fill="#c98f62" />
        <path d="M 150 330 Q 200 230 330 260 Q 360 300 350 330 Q 260 290 150 330" fill="#2a1a12" />
        <ellipse cx={215} cy={375} rx={20} ry={ojo} fill={despierto > 0.5 ? 'white' : '#2a1a12'} />
        <ellipse cx={295} cy={375} rx={20} ry={ojo} fill={despierto > 0.5 ? 'white' : '#2a1a12'} />
        {despierto > 0.5 ? (<><circle cx={215} cy={378} r={9} fill="#111" /><circle cx={295} cy={378} r={9} fill="#111" /></>) : null}
      </g>
      {/* luz del celular sobre la cara */}
      <defs><radialGradient id="cara"><stop offset="0" stopColor="#9fd4ff" stopOpacity="0.45" /><stop offset="1" stopColor="#9fd4ff" stopOpacity="0" /></radialGradient></defs>
      <circle cx={250} cy={360} r={220} fill="url(#cara)" opacity={luz} />
    </svg>
  );
};

const Mesita: React.FC<{luz: number; texto?: string}> = ({luz, texto}) => (
  <div style={{position: 'absolute', left: 640, top: 760}}>
    <div style={{position: 'absolute', left: -180, top: 120, width: 500, height: 300, borderRadius: 999, background: 'radial-gradient(#9fd4ff, transparent 70%)', opacity: luz * 0.55}} />
    <div style={{position: 'relative', width: 150, height: 270, borderRadius: 24, background: '#0b0f22', border: '6px solid #2a3159', transform: 'rotate(-8deg)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, background: '#eaf3ff', opacity: luz}} />
      {texto ? <div style={{position: 'absolute', left: 10, right: 10, top: 40, fontFamily: FONT, fontSize: 18, color: C.navy, opacity: luz, fontWeight: 600}}>{texto}</div> : null}
    </div>
    <div style={{width: 360, height: 30, background: '#3a2a1e', marginLeft: -100, borderRadius: 8}} />
  </div>
);

const Cuarto: React.FC<{children: React.ReactNode; push?: number}> = ({children, push = 0.04}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#060918, #0d1430 70%, #0a0f24)', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${1 + f * push / 100})`}}>
        {/* ventana con luna */}
        <div style={{position: 'absolute', left: 620, top: 230, width: 320, height: 380, border: '14px solid #1f2850', background: 'linear-gradient(#0c1a44, #1a2a66)'}}>
          <div style={{position: 'absolute', left: 190, top: 60, width: 80, height: 80, borderRadius: 99, background: '#f4ecd0', boxShadow: '0 0 60px #f4ecd0'}} />
        </div>
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Titulo: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#050505', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontFamily: SERIF}}>
      <div style={{opacity: interpolate(f, [5, 25], [0, 1], cl), letterSpacing: 18, fontSize: 40, color: '#e8c66a'}}>PLANETA NEGOCIO</div>
      <div style={{opacity: interpolate(f, [20, 40], [0, 1], cl), fontSize: 90, fontWeight: 600, color: 'white', marginTop: 24, lineHeight: 1.1}}>El dueño<br />nocturno</div>
      <div style={{opacity: interpolate(f, [35, 50], [0, 0.7], cl), fontStyle: 'italic', fontSize: 36, color: 'white', marginTop: 30}}>Episodio 1</div>
    </AbsoluteFill>
  );
};

const EscDespierta: React.FC = () => {
  const f = useCurrentFrame();
  const luz = interpolate(f, [30, 34], [0, 1], cl);
  const desp = interpolate(f, [44, 50], [0, 1], cl);
  const shake = f > 30 && f < 60 ? Math.sin(f * 2.5) * 6 : 0;
  return (
    <Cuarto>
      <div style={{transform: `translateX(${shake}px)`}}><Mesita luz={luz} texto="Cliente: ¿tienen cita mañana?" /></div>
      <Duenio despierto={desp} luz={luz} />
      <Especie nombre="Dueño de negocio" latin="Homo emprendedor nocturnus" />
    </Cuarto>
  );
};

const EscLucha: React.FC = () => {
  const f = useCurrentFrame();
  const txt = 'ahorita le contesto…'.slice(0, Math.max(0, Math.floor((f - 20) / 2.5)));
  const cabeceo = Math.sin(f / 9) * 4;
  return (
    <AbsoluteFill style={{background: '#04060f', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${1.05 + f / 1500})`}}>
        {/* cara iluminada */}
        <svg width={1080} height={1920} style={{position: 'absolute'}}>
          <defs><radialGradient id="g"><stop offset="0" stopColor="#9fd4ff" stopOpacity="0.5" /><stop offset="1" stopColor="#9fd4ff" stopOpacity="0" /></radialGradient></defs>
          <circle cx={540} cy={700} r={600} fill="url(#g)" />
          <g transform={`rotate(${cabeceo} 540 600)`}>
            <circle cx={540} cy={600} r={300} fill="#a8774f" />
            <path d="M 250 520 Q 380 220 760 300 Q 840 380 830 470 Q 560 380 250 520" fill="#22150e" />
            <ellipse cx={440} cy={640} rx={50} ry={6} fill="#22150e" />
            <ellipse cx={640} cy={640} rx={45} ry={30} fill="white" /><circle cx={640} cy={650} r={16} fill="#111" />
            <path d="M 470 780 Q 540 760 610 790" stroke="#5a3520" strokeWidth={10} fill="none" />
          </g>
        </svg>
        {/* celular */}
        <div style={{position: 'absolute', left: 300, top: 1000, width: 480, height: 760, borderRadius: 60, background: '#0b0f22', padding: 18, boxSizing: 'border-box'}}>
          <div style={{width: '100%', height: '100%', borderRadius: 44, background: '#e9e2d6', padding: 30, boxSizing: 'border-box', fontFamily: FONT}}>
            <div style={{background: 'white', borderRadius: 20, padding: '16px 20px', fontSize: 30, width: '80%'}}>¿tienen cita mañana?</div>
            <div style={{background: '#d6f5c4', borderRadius: 20, padding: '16px 20px', fontSize: 30, marginTop: 24, marginLeft: 'auto', width: '85%', minHeight: 40}}>{txt}<span style={{opacity: f % 20 < 10 ? 1 : 0}}>|</span></div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const EscEvolucion: React.FC = () => {
  const f = useCurrentFrame();
  const llega = interpolate(f, [0, 30], [0, 1], cl);
  return (
    <Cuarto push={0.03}>
      <Mesita luz={1} texto="Lumi: ¡Hola! Sí, mañana 10:00 a.m. ¿Te la aparto?" />
      <div style={{position: 'absolute', left: 820, top: 560 + Math.sin(f / 10) * 14, opacity: llega, transform: `scale(${0.6 + llega * 0.4})`}}><LumiOrb size={170} /></div>
      <Duenio despierto={0} luz={0.2} />
      {[0, 1, 2].map((k) => {
        const t = ((f + k * 20) % 60) / 60;
        return <div key={k} style={{position: 'absolute', left: 330 + t * 120, top: 930 - t * 200, fontFamily: SERIF, fontSize: 60 + k * 10, color: 'white', opacity: Math.sin(t * Math.PI) * 0.8}}>z</div>;
      })}
    </Cuarto>
  );
};

const Cierre: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{background: '#050505', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
      <LumiOrb size={220} />
      <div style={{fontFamily: SERIF, fontWeight: 600, fontSize: 80, color: 'white', marginTop: 40, opacity: interpolate(f, [5, 18], [0, 1], cl)}}>Lumi responde.</div>
      <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: '#e8c66a', opacity: interpolate(f, [16, 28], [0, 1], cl)}}>Tú duermes.</div>
      <div style={{fontFamily: FONT, fontSize: 34, color: 'white', opacity: 0.6, marginTop: 60}}>advance</div>
    </AbsoluteFill>
  );
};

const N = [
  {from: 80, dur: 110, t: '2:07 de la madrugada. Un solo mensaje basta para despertar su instinto.'},
  {from: 200, dur: 105, t: 'Con un ojo cerrado, intenta responder. Es una lucha antigua… y casi siempre la pierde.'},
  {from: 318, dur: 80, t: 'Pero algunos ejemplares han evolucionado. Ahora alguien responde por ellos.'},
];

export const Documental: React.FC = () => (
  <AbsoluteFill style={{background: 'black'}}>
    <Sequence durationInFrames={75}><Titulo /></Sequence>
    <Sequence from={75} durationInFrames={120}><EscDespierta /></Sequence>
    <Sequence from={195} durationInFrames={115}><EscLucha /></Sequence>
    <Sequence from={310} durationInFrames={95}><EscEvolucion /></Sequence>
    <Sequence from={405}><Cierre /></Sequence>
    {N.map((n) => (
      <Sequence key={n.from} from={n.from} durationInFrames={n.dur}><Narra texto={n.t} dur={n.dur} /></Sequence>
    ))}
    {/* acabado de documental: grano y viñeta */}
    <AbsoluteFill style={{pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)'}} />
    <Img src={staticFile('comercial/grano.png')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.08, mixBlendMode: 'screen'}} />
    <Sequence from={105} durationInFrames={40} layout="none"><Audio src={staticFile('audio/ding.wav')} volume={0.9} /></Sequence>
    <Sequence from={330} durationInFrames={40} layout="none"><Audio src={staticFile('audio/pop.wav')} volume={0.6} /></Sequence>
    <Sequence from={405} durationInFrames={50} layout="none"><Audio src={staticFile('audio/success.wav')} volume={0.5} /></Sequence>
    <Audio src={staticFile('comercial/banda_sonora.wav')} volume={0.35} />
  </AbsoluteFill>
);
