// غلاف يوتيوب "ثلاثي": وجه المذيع في الوسط + وجهان حقيقيان على الجانبين + نص ضخم أبيض/أصفر + سهم أحمر
import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { FONT } from '../theme';
import { Logo, type Brand } from './StudioVideo';

type Face = { image: string; pos?: string; label?: string; zoom?: number };
export type TrioSpec = { left: Face; center: Face; right: Face; line1: string; line2: string; accent?: string; bg?: string; frame?: string; duration?: string };

const Panel: React.FC<{ f: Face; x: number; w: number; z: number; border: string }> = ({ f, x, w, z, border }) => (
  <div style={{ position: 'absolute', top: 0, height: 560, left: x, width: w, zIndex: z, overflow: 'hidden',
    clipPath: 'polygon(8% 0, 100% 0, 92% 100%, 0 100%)', boxShadow: '0 0 30px #000' }}>
    <Img src={staticFile(f.image)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: f.pos ?? '50% 20%', transform: `scale(${f.zoom ?? 1})`, transformOrigin: f.pos ?? '50% 20%' }} />
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#0000 55%,#000c 100%)' }} />
    <div style={{ position: 'absolute', inset: 0, clipPath: 'polygon(8% 0, 100% 0, 92% 100%, 0 100%)', boxShadow: `inset 0 0 0 6px ${border}` }} />
    {f.label && <div style={{ position: 'absolute', bottom: 150, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 34, color: '#fff', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill' } as React.CSSProperties}>{f.label}</div>}
  </div>
);

export const YtThumbTrio: React.FC<{ spec: TrioSpec; brand: Brand }> = ({ spec, brand }) => {
  const acc = spec.accent ?? '#FFD600';
  const frame = spec.frame ?? '#E53935';
  const stroke = (w: number) => ({ WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' } as React.CSSProperties);
  const fs1 = Math.min(118, Math.floor(1900 / Math.max(8, [...spec.line1].length)));
  const fs2 = Math.min(128, Math.floor(1600 / Math.max(6, [...spec.line2].length)));
  return (
    <AbsoluteFill style={{ background: spec.bg ?? 'linear-gradient(135deg,#7a0010,#12121c 55%,#0a2a12)', fontFamily: FONT, overflow: 'hidden' }}>
      <Panel f={spec.left} x={-30} w={480} z={1} border="#ffffff" />
      <Panel f={spec.right} x={830} w={480} z={1} border="#ffffff" />
      <Panel f={spec.center} x={400} w={480} z={2} border={acc} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 250, zIndex: 3, background: 'linear-gradient(180deg,#0000,#000e 45%)' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 30, zIndex: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', direction: 'rtl', lineHeight: 1.02 }}>
        <div style={{ fontWeight: 900, fontSize: fs1, color: '#fff', whiteSpace: 'nowrap', ...stroke(14), textShadow: '0 6px 18px #000' }}>{spec.line1}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ fontWeight: 900, fontSize: fs2, color: acc, whiteSpace: 'nowrap', ...stroke(16), textShadow: `0 0 40px ${acc}66` }}>{spec.line2}</div>
          <svg width="150" height="90" viewBox="0 0 150 90" style={{ filter: "drop-shadow(0 4px 6px #000)", transform: "scaleX(-1)" }}>
            <path d="M145 30 C 100 10, 60 20, 40 50 L 55 58 L 8 82 L 18 30 L 30 40 C 55 5, 110 0, 145 30 Z" fill="#E53935" stroke="#fff" strokeWidth="4" />
          </svg>
        </div>
      </div>
      <div style={{ position: 'absolute', top: 18, left: 18, zIndex: 5 }}><Logo brand={brand} size={84} /></div>
      <div style={{ position: 'absolute', inset: 0, zIndex: 6, boxShadow: `inset 0 0 0 10px ${frame}` }} />
    </AbsoluteFill>
  );
};
