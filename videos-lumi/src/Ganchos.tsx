import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {C} from './theme';
import {Bg, Brand, Bubble, CTA, Kicker, LumiOrb, Rise, clamp, usePop} from './ui';
import {Sfx} from './sfx';

/**
 * Gancho de los primeros 2 segundos: el texto ya está en pantalla en el cuadro 0
 * (el autoplay del feed lo muestra de inmediato) y entra con un golpe de zoom
 * y sacudida para romper el patrón del scroll.
 */
const Gancho: React.FC<{top?: string; big: string; accent: string; light?: boolean}> = ({top, big, accent, light}) => {
  const frame = useCurrentFrame();
  const z = 1 + Math.max(0, Math.sin((frame - 4) / 3)) * 0.03 * interpolate(frame, [4, 30], [1, 0], clamp);
  const shake = frame > 3 && frame < 12 ? Math.sin(frame * 5) * (12 - frame) * 0.8 : 0;
  const bar = interpolate(frame, [6, 20], [0, 1], clamp);
  return (
    <Bg light={light} quiet>
      <Sfx name="impact" volume={0.9} />
      <AbsoluteFill style={{padding: '0 100px', justifyContent: 'center', transform: `scale(${z}) translateX(${shake}px)`}}>
        {top ? <div style={{fontSize: 44, fontWeight: 600, color: light ? C.blue : C.sky, marginBottom: 30}}>{top}</div> : null}
        <div style={{fontSize: 108, fontWeight: 800, lineHeight: 1.06, color: light ? '#1B2550' : 'white'}}>{big}</div>
        <div style={{fontSize: 108, fontWeight: 800, lineHeight: 1.06, color: light ? C.blue : C.orange}}>{accent}</div>
        <div style={{height: 10, width: 400 * bar, background: light ? C.blue : C.orange, marginTop: 36, borderRadius: 5}} />
      </AbsoluteFill>
    </Bg>
  );
};

const Frase: React.FC<{a: string; b: string; kicker?: string}> = ({a, b, kicker}) => (
  <Bg>
    <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
      {kicker ? <Kicker>{kicker}</Kicker> : null}
      <Rise delay={2} style={{fontSize: 96, fontWeight: 800, color: 'white', lineHeight: 1.1, marginTop: 30}}>{a}</Rise>
      <Rise delay={16} style={{fontSize: 96, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>{b}</Rise>
    </AbsoluteFill>
  </Bg>
);

const LumiResponde: React.FC<{a: string; b: string}> = ({a, b}) => {
  const p = usePop(0, 12);
  return (
    <Bg>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 90}}>
        <div style={{transform: `scale(${p})`}}>
          <LumiOrb size={480} />
        </div>
        <Rise delay={8} style={{fontSize: 92, fontWeight: 800, color: 'white', marginTop: 40, lineHeight: 1.1}}>{a}</Rise>
        <Rise delay={22} style={{fontSize: 92, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>{b}</Rise>
      </AbsoluteFill>
      <Brand />
    </Bg>
  );
};

/* ───────── 1. Aversión a la pérdida: "Ya conseguí en otro lado" ───────── */

const ChatPerdido: React.FC = () => {
  const frame = useCurrentFrame();
  const stamp = usePop(150, 9);
  return (
    <Bg light>
      <AbsoluteFill style={{padding: '0 80px', justifyContent: 'center'}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
          <Bubble light side="in" delay={0} time="9:47 p.m." text="Hola, ¿tienen cupo para mañana temprano?" />
          <div style={{textAlign: 'center', fontSize: 34, color: '#8C97BC', opacity: interpolate(frame, [20, 30], [0, 1], clamp)}}>
            🌙 … 10 horas después …
          </div>
          <Bubble light side="out" delay={45} time="8:12 a.m." text="¡Hola! Sí claro, ¿a qué hora te queda bien?" />
          <Bubble light side="in" delay={85} time="8:13 a.m." text="Ya conseguí en otro lado, gracias 👍" />
        </div>
        <div style={{alignSelf: 'center', marginTop: 70, transform: `scale(${stamp}) rotate(-6deg)`, border: `8px solid ${C.red}`, color: C.red, fontSize: 70, fontWeight: 800, padding: '14px 40px', borderRadius: 20}}>
          VENTA PERDIDA
        </div>
        <Sfx name="stamp" at={150} volume={0.9} />
      </AbsoluteFill>
    </Bg>
  );
};

const RespuestaLumi: React.FC = () => {
  const badge = usePop(60, 12);
  return (
    <Bg light>
      <AbsoluteFill style={{padding: '0 80px', justifyContent: 'center'}}>
        <Kicker color={C.blue}>CON LUMI</Kicker>
        <div style={{display: 'flex', flexDirection: 'column', gap: 26, marginTop: 50}}>
          <Bubble light side="in" delay={4} time="9:47 p.m." text="Hola, ¿tienen cupo para mañana temprano?" />
          <Bubble light side="out" delay={22} time="9:47 p.m." text="¡Hola! Sí 😊 Tengo 8 a.m. y 9:30 a.m. ¿Te aparto una?" />
          <Bubble light side="in" delay={42} time="9:48 p.m." text="¡La de las 8! Gracias" />
        </div>
        <div style={{alignSelf: 'center', marginTop: 60, transform: `scale(${badge})`, background: C.green, color: C.navy, fontSize: 56, fontWeight: 800, padding: '18px 44px', borderRadius: 999}}>
          ✓ VENTA CERRADA
        </div>
        <Sfx name="success" at={60} volume={0.6} />
      </AbsoluteFill>
    </Bg>
  );
};

export const GanchoPerdidaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Gancho" durationInFrames={60}>
      <Gancho big="Este mes perdiste plata" accent="y ni te diste cuenta." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Sequence name="ChatPerdido" durationInFrames={200}>
      <ChatPerdido />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Frase" durationInFrames={80}>
      <Frase a="No te ganaron por precio." b="Te ganaron por responder primero." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="ConLumi" durationInFrames={120}>
      <RespuestaLumi />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="El primero que responde" line2="se queda el cliente." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);

/* ───────── 2. Autoidentificación + pregunta: "Responde honesto" ───────── */

const Encuesta: React.FC = () => {
  const frame = useCurrentFrame();
  const opts = ['Ninguno', 'De 1 a 5', 'Más de 5', 'Ni idea 😅'];
  const pick = frame > 70 ? 3 : -1;
  return (
    <Bg>
      <AbsoluteFill style={{padding: '0 80px', justifyContent: 'center'}}>
        <Kicker>RESPONDE HONESTO</Kicker>
        <Rise delay={2} style={{fontSize: 84, fontWeight: 800, color: 'white', lineHeight: 1.12, margin: '30px 0 60px'}}>
          ¿Cuántos mensajes quedaron sin respuesta anoche?
        </Rise>
        <Sfx name="send" at={70} volume={0.8} />
        {opts.map((o, i) => {
          const p = usePop(20 + i * 8, 14);
          const on = pick === i;
          return (
            <div key={o} style={{opacity: p, transform: `translateX(${(1 - p) * -60}px) scale(${on ? 1.04 : 1})`, background: on ? C.blue : '#1A2B5E', border: `3px solid ${on ? C.sky : 'rgba(120,160,255,0.25)'}`, color: 'white', fontSize: 50, fontWeight: 600, padding: '28px 40px', borderRadius: 26, marginBottom: 22}}>
              {o}
            </div>
          );
        })}
      </AbsoluteFill>
    </Bg>
  );
};

export const GanchoPreguntaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Gancho" durationInFrames={60}>
      <Gancho top="Salón · Barbería · Consultorio · Tienda" big="Si tienes un negocio," accent="no pases este video." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Sequence name="Encuesta" durationInFrames={120}>
      <Encuesta />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Verdad" durationInFrames={90}>
      <Frase kicker="LA VERDAD INCÓMODA" a="Si no sabes, es porque" b="no estás viendo esa plata." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Competencia" durationInFrames={80}>
      <Frase a="Cada uno le escribió" b="a tu competencia después." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Lumi" durationInFrames={90}>
      <LumiResponde a="Lumi contesta todos." b="En segundos. A cualquier hora." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Deja de adivinar." line2="Pruébala gratis." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);

/* ───────── 3. Concreción + anclaje: "Haz esta cuenta conmigo" ───────── */

const peso = (n: number) => '$' + Math.round(n).toLocaleString('es-CO').replace(/,/g, '.');

const Calculo: React.FC = () => {
  const frame = useCurrentFrame();
  const total = interpolate(frame, [110, 150], [0, 600000], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const lines = [
    ['3', 'clientes sin respuesta a la semana'],
    ['× $50.000', 'lo que vale tu servicio'],
    ['× 4', 'semanas'],
  ];
  return (
    <Bg>
      <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
        <Kicker>HAZ LA CUENTA (EJEMPLO)</Kicker>
        <div style={{marginTop: 50}}>
          {lines.map(([n, l], i) => {
            const p = usePop(10 + i * 28, 14);
            return (
              <div key={l} style={{opacity: p, transform: `translateY(${(1 - p) * 30}px)`, marginBottom: 34}}>
                <div style={{fontSize: 110, fontWeight: 800, color: 'white', lineHeight: 1}}>{n}</div>
                <div style={{fontSize: 40, color: C.muted}}>{l}</div>
              </div>
            );
          })}
        </div>
        <div style={{height: 6, background: C.sky, width: interpolate(frame, [95, 110], [0, 900], clamp), margin: '10px 0 30px'}} />
        <Sfx name="conteo" at={110} volume={0.7} />
        <div style={{fontSize: 150, fontWeight: 800, color: C.red, letterSpacing: -3, opacity: frame > 108 ? 1 : 0}}>{peso(total)}</div>
        <div style={{fontSize: 48, color: 'white', fontWeight: 600, opacity: interpolate(frame, [150, 162], [0, 1], clamp)}}>que se te van cada mes.</div>
      </AbsoluteFill>
    </Bg>
  );
};

export const GanchoCuentaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Gancho" durationInFrames={60}>
      <Gancho big="Haz esta cuenta conmigo." accent="Toma 5 segundos." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Sequence name="Calculo" durationInFrames={210}>
      <Calculo />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Giro" durationInFrames={90}>
      <Frase a="Lumi cuesta una fracción" b="de lo que hoy estás perdiendo." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Haz la cuenta" line2="con tus números." sub="Escríbele a Lumi y pruébala gratis. Link en la bio." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);

/* ───────── 4. Brecha de curiosidad + enemigo común: "tu competencia" ───────── */

const Razones: React.FC = () => {
  const items = ['No es más barata.', 'No es mejor que tú.', 'No tiene más empleados.'];
  return (
    <Bg>
      <AbsoluteFill style={{padding: '0 90px', justifyContent: 'center'}}>
        {items.map((t, i) => {
          const p = usePop(i * 22, 14);
          return (
            <div key={t} style={{opacity: p, transform: `translateX(${(1 - p) * -60}px)`, fontSize: 80, fontWeight: 700, color: C.muted, marginBottom: 40, display: 'flex', gap: 30}}>
              <span style={{color: C.red}}>✕</span>
              {t}
              <Sfx name="pop" at={i * 22} volume={0.7} />
            </div>
          );
        })}
        <Rise delay={75} style={{fontSize: 100, fontWeight: 800, color: 'white', lineHeight: 1.1, marginTop: 40}}>Solo responde</Rise>
        <Rise delay={85} style={{fontSize: 100, fontWeight: 800, color: C.sky, lineHeight: 1.1}}>antes que tú.</Rise>
      </AbsoluteFill>
    </Bg>
  );
};

export const GanchoCompetenciaVideo: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence name="Gancho" durationInFrames={60}>
      <Gancho big="¿Por qué tu competencia" accent="tiene la agenda llena?" />
    </TransitionSeries.Sequence>
    <TransitionSeries.Sequence name="Razones" durationInFrames={150}>
      <Razones />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Secreto" durationInFrames={90}>
      <Frase kicker="EL SECRETO" a="Mientras tú duermes," b="alguien le contesta por ella." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="Lumi" durationInFrames={90}>
      <LumiResponde a="Ahora ese alguien" b="puede trabajar para ti." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={linearTiming({durationInFrames: 10})} />
    <TransitionSeries.Sequence name="CTA" durationInFrames={110}>
      <CTA line1="Que te escojan" line2="a ti primero." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
