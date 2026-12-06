import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {LumiOrb} from '../ui';
import {FONT} from '../theme';

/** GIF en bucle (60 cuadros): Lumi rebota y saluda. Para slack-gif-creator. */
export const GifHola: React.FC = () => {
  const f = useCurrentFrame();
  const t = (f / 60) * Math.PI * 2;
  const bounce = Math.abs(Math.sin(t * 2)) * -26;
  const squash = 1 + Math.max(0, Math.cos(t * 2)) * 0.06;
  const tilt = Math.sin(t * 2) * 8;
  const pop = interpolate(Math.sin(t * 2), [-1, 1], [0.92, 1.08]);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 40%, #FFFFFF 0%, #DCE8FA 100%)', alignItems: 'center', fontFamily: FONT}}>
      <div style={{marginTop: 40, transform: `translateY(${bounce}px) rotate(${tilt}deg) scale(${squash}, ${2 - squash})`}}>
        <LumiOrb size={300} />
      </div>
      <div style={{position: 'absolute', bottom: 38, fontSize: 64, fontWeight: 800, color: '#1B2550', transform: `scale(${pop})`}}>
        ¡Hola! <span style={{display: 'inline-block', transform: `rotate(${Math.sin(t * 4) * 20}deg)`, transformOrigin: '70% 80%'}}>👋</span>
      </div>
    </AbsoluteFill>
  );
};
