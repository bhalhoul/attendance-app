// بطاقة خبر (صورة منشور) بألوان بالمختصر — 1080×1350 (فيسبوك/إنستغرام) أو 1080×1920 (ستوري/ريلز)
import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import { FONT } from '../theme';
import { Emoji } from '../weeklypro/kit';
import { Logo, type Brand } from './StudioVideo';

export type NewsCardSpec = {
  tag: string; tagColor?: string;                 // شارة فوق: «🚨 عاجل · برشلونة»
  lines: string[]; highlight?: number;            // العنوان (سطور قصار) + السطر الملوّن
  e?: string; image?: string; imagePos?: string; credit?: string;                     // رمز كبير، أو صورة من public/
  rows?: { e: string; t: string; v?: string; c?: string }[]; // لائحة المعطيات
  note?: string;                                  // جملة تحت اللائحة
  source: string;                                 // «المصدر: …»
};
export type NewsCardProps = { spec: NewsCardSpec; brand: Brand };
const LRI = '⁦', PDI = '⁩';
const stroke = (w: number, c = '#000') => ({ WebkitTextStroke: `${w}px ${c}`, paintOrder: 'stroke fill' } as React.CSSProperties);

export const NewsCard: React.FC<NewsCardProps> = ({ spec, brand }) => {
  const { height } = useVideoConfig();
  const tall = height > 1500;
  const pri = brand.colors.primary, acc = brand.colors.accent, tagC = spec.tagColor ?? pri;
  const rows = spec.rows ?? [];
  const photo = !!spec.image;
  const rowH = photo ? (tall ? 120 : (spec.note ? 78 : 88)) : (tall ? 112 : (spec.note ? 84 : 96));
  const headTop = photo ? (tall ? 1010 : 594) : (tall ? 700 : 530);
  const rowsTop = photo ? (tall ? 1300 : 838) : (tall ? 1060 : 800);
  return (
    <AbsoluteFill style={{ background: 'linear-gradient(160deg, #0b1330 0%, #1b1033 55%, #3a0f1c 100%)', fontFamily: FONT, direction: 'rtl', overflow: 'hidden' }}>
      <svg width={1080} height={height} style={{ position: 'absolute', inset: 0, opacity: 0.08 }}>
        {Array.from({ length: 26 }).map((_, i) => { const a = (i / 26) * Math.PI * 2, cx = 540, cy = tall ? 560 : 430;
          return <polygon key={i} fill="#fff" points={`${cx},${cy} ${cx + Math.cos(a) * 1900},${cy + Math.sin(a) * 1900} ${cx + Math.cos(a + 0.08) * 1900},${cy + Math.sin(a + 0.08) * 1900}`} />; })}
      </svg>
      <div style={{ position: 'absolute', left: -120, top: tall ? 160 : 90, width: 620, height: 620, borderRadius: '50%', background: `radial-gradient(circle, ${pri}55 0%, transparent 68%)` }} />

      {/* الصورة كاملة ف إطار (contain فوق نسخة مضبّبة) — الكتابة ما كتغطيهاش */}
      {photo && <div style={{ position: 'absolute', left: 40, right: 40, top: tall ? 180 : 158, height: tall ? 760 : 384, borderRadius: 26, overflow: 'hidden', boxShadow: '0 20px 50px #000a', border: '4px solid #ffffff22' }}>
        <Img src={staticFile(spec.image!)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(26px) brightness(0.55)', transform: 'scale(1.15)' }} />
        <Img src={staticFile(spec.image!)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
      </div>}
      {/* الكريدي تحت الصورة، ماشي فوقها */}
      {photo && spec.credit && <div style={{ position: 'absolute', left: 50, top: (tall ? 180 + 760 : 158 + 384) + 6, fontWeight: 700, fontSize: 20, color: '#ffffffaa', direction: 'ltr' }}>📷 {spec.credit}</div>}

      {/* الشريط العلوي */}
      <div style={{ position: 'absolute', left: 50, right: 50, top: 46, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Logo brand={brand} size={84} />
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.1 }}>
            <div style={{ fontWeight: 900, fontSize: 46, color: '#fff' }}>{brand.name}</div>
            <div style={{ fontWeight: 700, fontSize: 28, color: '#ffffff99', direction: 'ltr', textAlign: 'right' }}>{brand.handle}</div>
          </div>
        </div>
        <div style={{ fontWeight: 900, fontSize: 40, color: tagC === acc ? '#111' : '#fff', background: tagC, padding: '8px 30px', borderRadius: 18, boxShadow: `0 10px 30px ${tagC}66`, whiteSpace: 'nowrap' }}>{spec.tag}</div>
      </div>

      {/* الرمز */}
      {!photo && <div style={{ position: 'absolute', left: 70, right: 70, top: 170, height: tall ? 470 : 330, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ filter: `drop-shadow(0 0 60px ${acc}88)` }}><Emoji e={spec.e ?? '📰'} size={tall ? 380 : 270} /></div>
      </div>}

      {/* العنوان */}
      <div style={{ position: 'absolute', left: 40, right: 40, top: headTop, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        {spec.lines.map((l, i) => (
          <div key={i} style={{ fontWeight: 900, fontSize: Math.min(tall ? 100 : (photo ? 80 : 88), Math.floor(1000 / (Math.max(1, [...l].length) * 0.56))), lineHeight: 1.12, color: i === (spec.highlight ?? 1) ? acc : '#fff', whiteSpace: 'nowrap', ...stroke(7) }}>{l}</div>
        ))}
        <div style={{ width: 760, height: 6, borderRadius: 3, background: acc, marginTop: 10 }} />
      </div>

      {/* لائحة المعطيات */}
      <div style={{ position: 'absolute', left: 60, right: 60, top: rowsTop, display: 'flex', flexDirection: 'column', gap: photo && !tall ? 10 : 14 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 18, padding: '0 26px', borderRadius: 24,
            background: '#ffffff14', boxShadow: `inset 0 0 0 2px #ffffff22, inset -8px 0 0 ${r.c ?? acc}` }}>
            <Emoji e={r.e} size={photo ? 70 : 56} />
            <div style={{ flex: 1, fontWeight: 800, fontSize: photo ? (tall ? 48 : 42) : 40, color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.t}</div>
            {r.v && (/[\u0600-\u06FF]/.test(r.v)
              ? <div style={{ fontWeight: 900, fontSize: photo ? 60 : 48, color: acc, direction: 'rtl', whiteSpace: 'nowrap' }}>{r.v}</div>
              : <div style={{ fontWeight: 900, fontSize: photo ? 60 : 48, color: acc, direction: 'ltr', whiteSpace: 'nowrap' }}>{LRI}{r.v}{PDI}</div>)}
          </div>
        ))}
        {spec.note && <div style={{ fontWeight: 800, fontSize: 36, color: '#ffffffcc', textAlign: 'center', marginTop: 6 }}>{spec.note}</div>}
      </div>

      {/* التذييل */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 78, background: '#000000b0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 46px' }}>
        <div style={{ fontWeight: 700, fontSize: 28, color: '#ffffffcc' }}>{spec.source}</div>
        <div style={{ fontWeight: 900, fontSize: 30, color: acc }}>تابعنا: {brand.name}</div>
      </div>
    </AbsoluteFill>
  );
};
