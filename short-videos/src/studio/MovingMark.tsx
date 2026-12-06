// علامة مائية متحركة ضد السرقة (بحال كود القنوات الرياضية): اسم الصفحة كيدور ببطء على جوانب الفيديو
// ما كتبقاش ف بلاصة وحدة باش ما يتقصّش ولا يتغطّاش، وكتنقز لبلاصة جديدة كل شوية
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT } from '../theme';

type Props = { name: string; handle: string; seed?: number; opacity?: number };

export const MovingMark: React.FC<Props> = ({ name, handle, seed = 0, opacity = 0.62 }) => {
  const frame = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const land = W > H;
  // مستطيل المسار (داخل الإطار، بعيد شوية على حواشي الشاشة)
  const x0 = land ? 230 : 210, x1 = W - x0;
  const y0 = land ? 64 : 150, y1 = H - (land ? 64 : 150);
  const w = x1 - x0, h = y1 - y0, L = 2 * (w + h);
  const t = frame / fps;
  // كل 9 ثواني كنقزو لنقطة جديدة ف المسار، وبينهم كنزحفو بشوية
  const hop = Math.floor(t / 9);
  const rnd = (n: number) => { const s = Math.sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); };
  let s = (rnd(hop) * L + (t - hop * 9) * 55) % L;
  let x: number, y: number;
  if (s < w) { x = x1 - s; y = y0; }
  else if ((s -= w) < h) { x = x0; y = y0 + s; }
  else if ((s -= h) < w) { x = x0 + s; y = y1; }
  else { s -= w; x = x1; y = y1 - s; }
  // تلاشي خفيف عند كل قفزة
  const k = t - hop * 9;
  const fade = Math.min(1, k / 0.4, (9 - k) / 0.4);
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', opacity: opacity * Math.max(0, fade), pointerEvents: 'none',
      display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap', direction: 'rtl', zIndex: 50 }}>
      <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: land ? 30 : 34, color: '#fff', WebkitTextStroke: '1.5px #0008', textShadow: '0 2px 8px #000a' }}>{name}</span>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: land ? 24 : 27, color: '#fff', direction: 'ltr', WebkitTextStroke: '1px #0008', textShadow: '0 2px 8px #000a' }}>{handle}</span>
    </div>
  );
};
