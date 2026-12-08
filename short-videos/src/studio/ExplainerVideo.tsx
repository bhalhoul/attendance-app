// قالب «الشرح بالبطاقات»: خلفية ملونة بأشعة كتدور، عناوين قصيرة ف مربعات، صورة حقيقية ف إطار أبيض مايل
// كل جزء = لون جديد + عنوان + (صورة أو رقم كبير). الصوت كيتركب من studio.mjs
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile } from 'remotion';
import { FONT } from '../theme';
import { clampX, FPS, useTime } from '../weeklypro/kit';
import { fitSize } from '../weeklypro/layout';
import { Logo, type SPart, type StudioTimeline } from './StudioVideo';
import { MovingMark } from './MovingMark';

export type XPart = SPart & {
  bg?: string; title?: string; hi?: string; sub?: string; credit?: string;
  stat?: string; statLabel?: string; icon?: string; tag2?: string; tag2At?: number; photoAt?: number;
};

const PALETTE = ['#D32F2F', '#6A1B9A', '#1565C0', '#EF6C00', '#2E7D32', '#AD1457', '#00838F', '#F9A825'];
const W = 1080, H = 1920;
// اتجاه الكتابة: rtl للعربية، ltr للإنجليزية (tl.lang === 'en')
let DIR: 'rtl' | 'ltr' = 'rtl';

const Rays: React.FC<{ color: string }> = ({ color }) => {
  const { t } = useTime();
  return (
    <AbsoluteFill style={{ background: color, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: W / 2 - 1400, top: 820 - 1400, width: 2800, height: 2800, transform: `rotate(${t * 6}deg)`,
        background: 'repeating-conic-gradient(from 0deg, #ffffff22 0deg 7deg, #ffffff00 7deg 15deg)' }} />
      <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 43%, #ffffff30 0%, #00000000 38%, #00000070 100%)' }} />
    </AbsoluteFill>
  );
};

const Label: React.FC<{ text: string; at: number; bg: string; fg: string; size: number; rot?: number }> = ({ text, at, bg, fg, size, rot = 0 }) => {
  const { t, sp } = useTime();
  if (t < at - 0.02) return null;
  const k = at <= 0.01 ? 1 : sp(at, 11, 210);
  return (
    <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: size, color: fg, background: bg, padding: `${size * 0.16}px ${size * 0.45}px`, borderRadius: size * 0.22,
      boxShadow: '0 10px 0 #00000055, 0 18px 40px #00000066', whiteSpace: 'nowrap', direction: DIR, lineHeight: 1.25,
      transform: `scale(${0.4 + 0.6 * k}) rotate(${rot}deg)`, opacity: Math.min(1, k * 1.8) }}>{text}</div>
  );
};

const Framed: React.FC<{ src: string; at: number; tilt: number; credit?: string; end: number }> = ({ src, at, tilt, credit, end }) => {
  const { t, sp } = useTime();
  if (t < at - 0.02) return null;
  const k = at <= 0.01 ? 1 : sp(at, 12, 170);
  const zoom = interpolate(t, [at, end], [1.0, 1.08], clampX);
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: 600, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      transform: `translateY(${(1 - k) * 260}px) rotate(${tilt * (0.4 + 0.6 * k)}deg)`, opacity: Math.min(1, k * 1.6) }}>
      <div style={{ width: 860, height: 500, background: '#fff', padding: 16, borderRadius: 10, boxShadow: '0 30px 70px #000000aa' }}>
        <div style={{ width: '100%', height: '100%', overflow: 'hidden', borderRadius: 4, background: '#111' }}>
          <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(22px) brightness(0.55)', transform: 'scale(1.2)' }} />
            <Img src={staticFile(src)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', transform: `scale(${zoom})` }} />
          </div>
        </div>
      </div>
      {credit && <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 22, color: '#ffffffcc', direction: DIR, textShadow: '0 2px 6px #000' }}>{credit}</div>}
    </div>
  );
};

const Stat: React.FC<{ value?: string; label?: string; icon?: string; at: number }> = ({ value, label, icon, at }) => {
  const { t, sp } = useTime();
  if (t < at - 0.02) return null;
  const k = at <= 0.01 ? 1 : sp(at, 9, 200);
  const pulse = 1 + 0.03 * Math.sin((t - at) * 5);
  const ltr = !!value && /^[\d+~×.,\s%€$-]+$/.test(value);
  return (
    // المنطقة ديال الرقم محصورة بين 540 و1180 — الترجمة كتبدا من 1215 وما كتلقاش شي حاجة تحتها
    <div style={{ position: 'absolute', left: 0, right: 0, top: 540, height: 640, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
      {icon && <div style={{ fontSize: value ? 120 : 220, lineHeight: 1, transform: `scale(${k})` }}>{icon}</div>}
      {value && <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fitSize(value, 150, 7, 90), lineHeight: 1.2, color: '#111', background: '#FFD23F', padding: '4px 54px', borderRadius: 26,
        boxShadow: '0 14px 0 #00000055, 0 0 60px #ffd23f88', direction: ltr ? 'ltr' : DIR, whiteSpace: 'nowrap', transform: `scale(${(0.3 + 0.7 * k) * pulse})` }}>{value}</div>}
      {label && <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 46, lineHeight: 1.2, color: '#fff', direction: DIR, textShadow: '0 3px 10px #000', opacity: k }}>{label}</div>}
    </div>
  );
};

// ترجمة صغيرة (للي كيتفرج بلا صوت) — فوق منطقة الوصف ديال FB/IG/TikTok (ما تنزلش تحت ~1300px)
const Subs: React.FC<{ p: SPart }> = ({ p }) => {
  const { t } = useTime();
  const ph = p.phrases.find((x) => t >= x.start - 0.05 && t <= x.end + 0.15);
  if (!ph) return null;
  return (
    <div style={{ position: 'absolute', left: 70, right: 70, top: 1235, display: 'flex', justifyContent: 'center', direction: DIR }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 42, color: '#fff', background: '#000000b8', padding: '8px 24px', borderRadius: 14, textAlign: 'center', lineHeight: 1.35 }}>
        {ph.words.map((w, i) => <span key={i} style={{ color: t >= w.start ? '#FFD23F' : '#fff' }}>{w.w} </span>)}
      </div>
    </div>
  );
};

const Scene: React.FC<{ p: XPart; i: number; last: boolean; tl: StudioTimeline }> = ({ p, i, last, tl }) => {
  const { t } = useTime();
  if (t < p.sceneStart || t >= p.sceneEnd) return null;
  const bg = p.bg ?? PALETTE[i % PALETTE.length];
  const s0 = p.sceneStart;
  const endcard = last && t >= p.sceneEnd - 2.4;
  return (
    <AbsoluteFill>
      <Rays color={bg} />
      {endcard ? (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26 }}>
          <Label text={(tl.brand as any).followText ?? "🔔 تابع الصفحة باش يوصلك الجديد"} at={p.sceneEnd - 2.4} bg="#fff" fg="#111" size={54} />
          <div style={{ background: '#fff', borderRadius: 40, padding: 40, boxShadow: '0 20px 60px #0008', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <Logo brand={tl.brand} size={200} />
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#111' }}>{tl.brand.name}</div>
            <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#E53935', direction: 'ltr' }}>{tl.brand.handle}</div>
          </div>
          <Label text={(tl.brand as any).shareText ?? "📤 شارك الفيديو مع صحابك"} at={p.sceneEnd - 2.0} bg="#FFD23F" fg="#111" size={60} />
        </div>
      ) : (
        <>
          <div style={{ position: 'absolute', left: 60, right: 60, top: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
            {p.title && <Label text={p.title} at={s0} bg="#fff" fg="#111" size={fitSize(p.title, 78, 16, 48)} />}
            {p.hi && <Label text={p.hi} at={s0 ? s0 + 0.15 : 0} bg="#FFD23F" fg="#111" size={fitSize(p.hi, 84, 12, 56)} rot={-1.5} />}
            {p.sub && <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: '#fff', textShadow: '0 3px 10px #000', direction: DIR }}>{p.sub}</div>}
          </div>
          {p.photo && <Framed src={p.photo} at={s0 ? (p.photoAt ?? s0 + 0.25) : 0} tilt={i % 2 ? 2.5 : -2.5} credit={p.credit} end={p.sceneEnd} />}
          {!p.photo && (p.stat || p.icon) && <Stat value={p.stat} label={p.statLabel} icon={p.icon} at={s0 ? s0 + 0.3 : 0} />}
          {p.tag2 && <div style={{ position: 'absolute', left: 0, right: 0, top: 1020, display: 'flex', justifyContent: 'center' }}>
            <Label text={p.tag2} at={p.tag2At ?? s0 + 0.8} bg="#E53935" fg="#fff" size={54} rot={1.5} /></div>}
          <Subs p={p} />
        </>
      )}
    </AbsoluteFill>
  );
};

export const ExplainerVideo: React.FC<{ tl: StudioTimeline; withAudio: boolean }> = ({ tl, withAudio }) => { DIR = tl.lang === 'en' ? 'ltr' : 'rtl'; return (
  <AbsoluteFill style={{ fontFamily: FONT, background: '#111' }}>
    {withAudio && tl.parts.map((p) => <Sequence key={p.key} from={Math.round(p.start * FPS)}><Audio src={staticFile(p.audio)} /></Sequence>)}
    {tl.parts.map((p, i) => <Scene key={p.key} p={p as XPart} i={i} last={i === tl.parts.length - 1} tl={tl} />)}
    {/* لوغو ثابت صغير فوق */}
    <div style={{ position: 'absolute', top: 150, right: 60, display: 'flex', alignItems: 'center', gap: 12, direction: DIR, background: '#ffffffee', padding: '8px 18px 8px 22px', borderRadius: 60, boxShadow: '0 8px 24px #0006' }}>
      <Logo brand={tl.brand} size={62} />
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, color: '#111' }}>{tl.brand.name}</div>
    </div>
    <MovingMark name={tl.brand.name} handle={tl.brand.handle} seed={tl.id.length}
      avoid={tl.parts.filter((p) => (p as XPart).photo).map((p) => [p.sceneStart, p.sceneEnd] as [number, number])} />
  </AbsoluteFill>
); };
