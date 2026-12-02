// صورة مصغرة يوتيوب 1280×720 — صورة حقيقية كبيرة + 2-3 كلمات ضخمة + شارة + لوغو
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { FONT } from '../theme';
import { Logo, type Brand } from './StudioVideo';

export type ThumbSpec = { image: string; imagePos?: string; side?: 'left' | 'right'; top: string; big: string; badge?: string; badgeColor?: string; accent?: string };

export const YtThumb: React.FC<{ spec: ThumbSpec; brand: Brand }> = ({ spec, brand }) => {
  const acc = spec.accent ?? '#FFD23F';
  const side = spec.side ?? 'left'; // جهة النص
  const stroke = (w: number): React.CSSProperties => ({ WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' } as React.CSSProperties);
  return (
    <AbsoluteFill style={{ background: '#0b0b14', fontFamily: FONT, overflow: 'hidden' }}>
      <Img src={staticFile(spec.image)} style={{ position: 'absolute', top: 0, bottom: 0, [side === 'left' ? 'right' : 'left']: 0, width: '62%', height: '100%', objectFit: 'cover', objectPosition: spec.imagePos ?? '50% 25%' } as React.CSSProperties} />
      <div style={{ position: 'absolute', inset: 0, background: side === 'left'
        ? 'linear-gradient(90deg, #0b0b14 0%, #0b0b14 36%, #0b0b1400 58%)'
        : 'linear-gradient(270deg, #0b0b14 0%, #0b0b14 36%, #0b0b1400 58%)' }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, [side]: 0, width: '58%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 6, padding: '0 30px', direction: 'rtl' } as React.CSSProperties}>
        {spec.badge && <div style={{ fontWeight: 900, fontSize: 44, color: '#fff', background: spec.badgeColor ?? '#E53935', padding: '4px 26px', borderRadius: 14, boxShadow: '0 8px 24px #000a', transform: 'rotate(-2deg)' }}>{spec.badge}</div>}
        <div style={{ fontWeight: 900, fontSize: Math.min(110, Math.floor(700 / ([...spec.top].length * 0.55))), color: '#fff', lineHeight: 1.05, whiteSpace: 'nowrap', ...stroke(12) }}>{spec.top}</div>
        <div style={{ fontWeight: 900, fontSize: Math.min(170, Math.floor(700 / ([...spec.big].length * 0.55))), color: acc, lineHeight: 1.0, whiteSpace: 'nowrap', ...stroke(16), textShadow: `0 0 40px ${acc}66` }}>{spec.big}</div>
      </div>
      <div style={{ position: 'absolute', top: 22, [side === 'left' ? 'right' : 'left']: 22 } as React.CSSProperties}><Logo brand={brand} size={92} /></div>
      <div style={{ position: 'absolute', inset: 0, boxShadow: `inset 0 0 0 10px ${spec.badgeColor ?? '#E53935'}` }} />
    </AbsoluteFill>
  );
};
