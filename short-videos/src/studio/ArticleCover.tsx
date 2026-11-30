// غلاف مقال (1200×630) — للمواقع ومشاركات فيسبوك/واتساب. النص كبير وواضح حتى في المعاينة الصغيرة.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT } from '../theme';
import { Emoji } from '../weeklypro/kit';

export type ArticleCoverProps = { kicker: string; lines: string[]; highlight?: number; e: string; chips: { e: string; t: string; c: string }[]; site: string; domain: string };

export const ArticleCover: React.FC<ArticleCoverProps> = ({ kicker, lines, highlight = 1, e, chips, site, domain }) => (
  <AbsoluteFill style={{ background: 'linear-gradient(120deg, #0b1330 0%, #1b1033 55%, #3a0f1c 100%)', fontFamily: FONT, overflow: 'hidden', direction: 'rtl' }}>
    <svg width={1200} height={630} style={{ position: 'absolute', inset: 0, opacity: 0.1 }}>
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <polygon key={i} fill="#fff" points={`280,330 ${280 + Math.cos(a) * 1200},${330 + Math.sin(a) * 1200} ${280 + Math.cos(a + 0.09) * 1200},${330 + Math.sin(a + 0.09) * 1200}`} />;
      })}
    </svg>
    <div style={{ position: 'absolute', left: 20, top: 110, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, #ff3d4a66 0%, transparent 68%)' }} />
    {/* الرمز يسار */}
    <div style={{ position: 'absolute', left: 90, top: 150, width: 380, height: 380, display: 'flex', alignItems: 'center', justifyContent: 'center', filter: 'drop-shadow(0 20px 40px #000a)' }}>
      <Emoji e={e} size={300} />
      <div style={{ position: 'absolute', right: -10, top: -20, fontWeight: 900, fontSize: 190, color: '#ffd23f', WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', transform: 'rotate(12deg)' } as React.CSSProperties}>؟</div>
    </div>
    {/* النص يمين */}
    <div style={{ position: 'absolute', right: 60, top: 54, width: 640, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 14 }}>
      <div style={{ fontWeight: 900, fontSize: 34, color: '#fff', background: '#e53935', padding: '4px 26px', borderRadius: 14, boxShadow: '0 8px 24px #e5393566' }}>{kicker}</div>
      {lines.map((l, i) => (
        <div key={i} style={{ fontWeight: 900, fontSize: 84, lineHeight: 1.12, color: i === highlight ? '#ffd23f' : '#fff', textShadow: '0 6px 0 #000a',
          WebkitTextStroke: '5px #000', paintOrder: 'stroke fill', whiteSpace: 'nowrap' } as React.CSSProperties}>{l}</div>
      ))}
      <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
        {chips.map((c, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, background: `${c.c}`, padding: '6px 18px', borderRadius: 14, boxShadow: 'inset 0 0 0 2px #ffffff35' }}>
            <Emoji e={c.e} size={28} /><div style={{ fontWeight: 900, fontSize: 30, color: '#fff', whiteSpace: 'nowrap' }}>{c.t}</div>
          </div>
        ))}
      </div>
    </div>
    {/* شريط الموقع */}
    <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 66, background: '#000000aa', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 44px' }}>
      <div style={{ fontWeight: 900, fontSize: 34, color: '#fff' }}>{site}</div>
      <div style={{ fontWeight: 800, fontSize: 28, color: '#ffd23f', direction: 'ltr' }}>{domain}</div>
    </div>
  </AbsoluteFill>
);
