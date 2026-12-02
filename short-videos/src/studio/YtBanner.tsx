// غلاف يوتيوب 2560×1440 — المنطقة الآمنة (كل الأجهزة) 1546×423 فالوسط
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../theme';
import { Logo, type Brand } from './StudioVideo';

export const YtBanner: React.FC<{ brand: Brand }> = ({ brand }) => {
  const pri = brand.colors.primary, acc = brand.colors.accent;
  return (
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 50%, #5a1218 0%, #1a0a1e 40%, #07070f 80%)', overflow: 'hidden', fontFamily: FONT }}>
      <svg width={2560} height={1440} style={{ position: 'absolute', inset: 0, opacity: 0.14 }}>
        {Array.from({ length: 36 }).map((_, i) => { const a = (i / 36) * Math.PI * 2;
          return <polygon key={i} fill="#fff" points={`1280,720 ${1280 + Math.cos(a) * 2600},${720 + Math.sin(a) * 2600} ${1280 + Math.cos(a + 0.06) * 2600},${720 + Math.sin(a + 0.06) * 2600}`} />; })}
      </svg>
      <div style={{ position: 'absolute', left: 507, top: 508, width: 1546, height: 423, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56, direction: 'rtl' }}>
        <Logo brand={brand} size={300} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 900, fontSize: 112, color: '#fff', lineHeight: 1.05, whiteSpace: 'nowrap', WebkitTextStroke: '8px #000', paintOrder: 'stroke fill', textShadow: '0 10px 40px #000' } as React.CSSProperties}>
            <span style={{ color: acc }}>بالمختصر</span> · أهم الأخبار</div>
          <div style={{ fontWeight: 800, fontSize: 48, color: '#ffffffd0' }}>المغرب 🇲🇦 إسبانيا 🇪🇸 الجالية · كل يوم</div>
          <div style={{ display: 'flex', gap: 16 }}>
            {['🔴 عاجل', '🔎 حقيقة أم إشاعة؟', '📊 تحليل'].map((t, i) => (
              <div key={i} style={{ fontWeight: 900, fontSize: 36, color: '#fff', background: [pri, '#6A1B9A', '#1E5AA8'][i], padding: '6px 22px', borderRadius: 16 }}>{t}</div>))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
