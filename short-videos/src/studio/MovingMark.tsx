// علامة مائية متحركة ضد السرقة (بحال كود القنوات الرياضية): اسم الصفحة كيتنقل بين وسط الفيديو والجوانب
// كل 6 ثواني كتنقز لبلاصة جديدة (وسط / فوق / تحت / يمين / يسار) وكتزحف بشوية، باش ما يمكنش تتقص ولا تتغطى
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { FONT } from '../theme';

// avoid: فترات (بالثواني) فيها صورة ف الوسط — العلامة كتمشي لبلاصة فوق/تحت الصورة باش ما تركبش عليها
type Props = { name: string; handle: string; seed?: number; opacity?: number; avoid?: [number, number][] };

const HOP = 6; // ثواني ف كل بلاصة

export const MovingMark: React.FC<Props> = ({ name, handle, seed = 0, opacity = 0.6, avoid = [] }) => {
  const frame = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const land = W > H;
  // نقط الارتكاز (نسبة من العرض/الطول): وسط الفيديو + الجوانب الأربعة + الزوايا
  const anchors: [number, number, boolean][] = [
    [0.5, 0.5, true], [0.5, 0.36, true], [0.5, 0.64, true],      // وسط
    [0.5, land ? 0.07 : 0.085], [0.5, land ? 0.93 : 0.9],         // فوق / تحت
    [land ? 0.14 : 0.22, 0.5], [land ? 0.86 : 0.78, 0.5],         // يسار / يمين
    [land ? 0.16 : 0.24, 0.22], [land ? 0.84 : 0.76, 0.78],       // زوايا
    [land ? 0.84 : 0.76, 0.24], [land ? 0.16 : 0.24, 0.76],
  ].map((a) => [a[0], a[1], !!a[2]]) as [number, number, boolean][];
  const t = frame / fps;
  const hop = Math.floor(t / HOP);
  const rnd = (n: number) => { const s = Math.sin((n + 1) * 12.9898 + seed * 78.233) * 43758.5453; return s - Math.floor(s); };
  // كنبدلو بين الوسط والجوانب بالتناوب باش يبان ف الجوج
  const h0 = hop * HOP, h1 = h0 + HOP;
  const busy = avoid.some(([a, b]) => a < h1 && b > h0);
  const pool = busy
    ? anchors.filter((a) => !a[2] && (a[1] * H < 230 || a[1] * H > 1420))
    : anchors.filter((a) => a[2] === (hop % 2 === 0));
  const [ax, ay, center] = pool[Math.floor(rnd(hop) * pool.length) % pool.length];
  const ang = rnd(hop + 99) * Math.PI * 2;
  const k = t - hop * HOP;
  const x = ax * W + Math.cos(ang) * k * 9;
  const y = ay * H + Math.sin(ang) * k * 9;
  const fade = Math.max(0, Math.min(1, k / 0.35, (HOP - k) / 0.35));
  // ف الوسط شفافة كثر باش ما تغطيش الصورة، وف الجوانب واضحة كثر
  const op = (center ? opacity * 0.6 : opacity) * fade;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%)', opacity: op, pointerEvents: 'none',
      display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap', direction: 'rtl', zIndex: 50 }}>
      <span style={{ fontFamily: FONT, fontWeight: 900, fontSize: land ? 32 : 36, color: '#fff', WebkitTextStroke: '1.5px #0008', textShadow: '0 2px 8px #000a' }}>{name}</span>
      <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: land ? 26 : 28, color: '#fff', direction: 'ltr', WebkitTextStroke: '1px #0008', textShadow: '0 2px 8px #000a' }}>{handle}</span>
    </div>
  );
};
