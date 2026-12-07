// فيديو طويل أفقي (16:9 · 1920×1080) لليوتيوب — نفس الخط الزمني ديال الاستوديو (studio-build)
// الهوك: مذيع متحرك بملء الشاشة. الأخبار: صورة حقيقية (Ken Burns) + عنوان الفصل + شارات/أرقام + ترجمة تحت.
import { MovingMark } from './MovingMark';
import React from 'react';
import { AbsoluteFill, Audio, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile } from 'remotion';
import { FONT } from '../theme';
import { clampX, Emoji, FPS, useTime } from '../weeklypro/kit';
import { Cinematic, LightSweep } from '../weeklypro/WeeklyPro';
import { Logo, type SPart, type StudioTimeline } from './StudioVideo';

export const LW = 1920, LH = 1080;
type LPart = SPart & { chapter?: string; hero?: { e: string; label: string } };
type Props = { tl: StudioTimeline & { title?: string }; withAudio: boolean };

const HOOK_SECS = 4.2;
const ENDCARD = 2.4;
const fit = (s: string, base: number, maxChars: number, min = 30) => Math.max(min, Math.round(base * Math.min(1, maxChars / Math.max(1, [...s].length))));

const Wrap: React.FC<{ p: LPart; children: React.ReactNode }> = ({ p, children }) => {
  const { t } = useTime();
  if (t < p.sceneStart - 0.05 || t > p.sceneEnd + 0.4) return null;
  const inK = p.sceneStart <= 0.01 ? 1 : interpolate(t, [p.sceneStart, p.sceneStart + 0.4], [0, 1], clampX);
  const outK = interpolate(t, [p.sceneEnd - 0.3, p.sceneEnd + 0.1], [0, 1], clampX);
  return <AbsoluteFill style={{ opacity: Math.min(inK * 1.4, 1 - outK), transform: `scale(${1.04 - 0.04 * inK})` }}>{children}</AbsoluteFill>;
};

// شريط فوقاني: اللوغو والاسم (يمين) + الفصل الحالي ورقمو (يسار)
const TopBar: React.FC<{ tl: StudioTimeline; p: LPart }> = ({ tl, p }) => {
  const { sp } = useTime();
  const chapters = tl.parts.filter((x: any) => x.chapter) as LPart[];
  let idx = -1;
  chapters.forEach((x, j) => { if (x.start <= p.start) idx = j; });
  const ch = idx >= 0 ? chapters[idx] : null;
  const s = ch ? sp(ch.sceneStart + 0.2, 13, 170) : 0;
  return (
    <div style={{ position: 'absolute', left: 60, right: 60, top: 40, height: 80, display: 'flex', justifyContent: 'space-between', alignItems: 'center', direction: 'rtl' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <Logo brand={tl.brand} size={70} />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.05 }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 38, color: '#fff' }}>{tl.brand.name}</div>
          <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 22, color: '#ffffffaa', direction: 'ltr', textAlign: 'right' }}>{tl.brand.handle}</div>
        </div>
      </div>
      {ch && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, opacity: s, transform: `translateX(${(1 - s) * -160}px)` }}>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, color: '#fff', background: ch.color, padding: '6px 24px', borderRadius: 14, whiteSpace: 'nowrap', boxShadow: `0 8px 30px ${ch.color}88` }}>{ch.chapter}</div>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 38, color: '#fff', direction: 'ltr' }}>{idx + 1}<span style={{ color: '#ffffff66', fontSize: 26 }}>/{chapters.length}</span></div>
        </div>
      )}
    </div>
  );
};

// ترجمة تحت: جملة قصيرة، الكلمة الحالية ملونة
const Subs: React.FC<{ parts: LPart[] }> = ({ parts }) => {
  const { t } = useTime();
  for (const p of parts) if (p.hookTitle && t >= p.sceneStart && t <= p.start + HOOK_SECS + 0.3) return null;
  let cur: { ph: SPart['phrases'][number]; color: string } | null = null;
  for (const p of parts) for (const ph of p.phrases) if (t >= ph.start - 0.08 && t <= ph.end + 0.25) cur = { ph, color: p.color };
  if (!cur) return null;
  const { ph, color } = cur;
  const k = interpolate(t, [ph.start - 0.08, ph.start + 0.1], [0, 1], clampX);
  const o = interpolate(t, [ph.end + 0.1, ph.end + 0.25], [1, 0], clampX);
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, bottom: 46, height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', direction: 'rtl', columnGap: 10, background: '#000000b8', padding: '10px 28px', borderRadius: 18,
        opacity: k * o, transform: `translateY(${(1 - k) * 20}px)` }}>
        {ph.words.map((w, i) => {
          const active = t >= w.start - 0.02 && t < w.end + 0.05;
          return <span key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: 52, lineHeight: 1.35, padding: '0 8px', borderRadius: 10, whiteSpace: 'nowrap',
            color: active || t >= w.end ? '#fff' : '#ffffff88', background: active ? color : 'transparent' }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};

// الشارات/الأرقام: كيتجمعو ف العمود اليمين (آخر 3)
const Heads: React.FC<{ p: LPart; skipUntil?: number }> = ({ p, skipUntil = -1 }) => {
  const { t, sp } = useTime();
  const shown = p.heads.filter((h) => h.at > skipUntil && t >= h.at - 0.02).slice(-3);
  return (
    <div style={{ position: 'absolute', right: 70, top: 200, width: 760, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 22, direction: 'rtl' }}>
      {shown.map((h, i) => {
        const s = sp(h.at, 12, 190), c = h.color ?? p.color;
        return (
          <div key={h.at + (h.chip ?? h.stat ?? '')} style={{ transform: `translateX(${(1 - s) * 200}px) scale(${0.85 + 0.15 * s})`, opacity: Math.min(1, s * 1.5) * (i === shown.length - 1 ? 1 : 0.8), transformOrigin: 'right center' }}>
            {h.stat ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', background: '#0b0b18e0', borderRight: `10px solid ${c}`, padding: '14px 30px', borderRadius: 18, boxShadow: '0 16px 50px #000a' }}>
                <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(h.stat, 104, 9, 56), color: '#ffd23f', direction: /^[+~×]|%$/.test(h.stat) ? 'ltr' : 'rtl', lineHeight: 1.05, whiteSpace: 'nowrap' }}>{h.stat}</div>
                <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: fit(h.label ?? '', 38, 26, 26), color: '#fff', whiteSpace: 'nowrap' }}>{h.label}</div>
              </div>
            ) : (
              <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(h.chip ?? '', 50, 24, 32), color: h.textColor ?? '#fff', background: `linear-gradient(135deg, ${c}, ${c}cc)`, padding: '10px 30px', borderRadius: 16,
                whiteSpace: 'nowrap', boxShadow: `0 14px 40px ${c}66, inset 0 0 0 2px #ffffff22` }}>{h.chip}</div>
            )}
          </div>
        );
      })}
    </div>
  );
};

const Photo: React.FC<{ p: LPart; idx: number }> = ({ p, idx }) => {
  const { t } = useTime();
  const k = interpolate(t, [p.sceneStart, p.sceneEnd], [0, 1], clampX);
  const dir = idx % 2 ? 1 : -1;
  return (
    <>
      <Img src={staticFile(p.photo!)} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(38px) brightness(0.4)', transform: 'scale(1.15)' }} />
      {/* إطار الصورة الحقيقية على اليسار، بحركة بطيئة */}
      <div style={{ position: 'absolute', left: 70, top: 150, width: 1000, height: 740, borderRadius: 26, overflow: 'hidden', boxShadow: `0 30px 90px #000c, 0 0 0 4px ${p.color}` }}>
        <Img src={staticFile(p.photo!)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 22%',
          transform: `scale(${1.06 + 0.08 * k}) translateX(${dir * (k - 0.5) * 30}px)` }} />
      </div>
    </>
  );
};

const HookTitle: React.FC<{ p: LPart }> = ({ p }) => {
  const { t, sp } = useTime();
  const h = p.hookTitle!;
  const end = p.start + HOOK_SECS;
  if (t > end + 0.3) return null;
  const first = p.sceneStart <= 0.01;
  const o = interpolate(t, [end, end + 0.3], [1, 0], clampX);
  const c = h.color ?? '#E53935';
  return (
    <div style={{ position: 'absolute', left: 80, right: 80, top: 600, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, opacity: o, direction: 'rtl' }}>
      <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 46, color: '#fff', background: c, padding: '6px 28px', borderRadius: 14, whiteSpace: 'nowrap', boxShadow: `0 0 ${18 + 12 * Math.abs(Math.sin(t * 6))}px ${c}` }}>{h.kicker}</div>
      {h.lines.map((l, i) => {
        const ki = first ? 1 : sp(p.sceneStart + 0.12 * (i + 1), 11, 230);
        return <div key={i} style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(l, 118, 18, 64), lineHeight: 1.1, whiteSpace: 'nowrap', color: i === h.lines.length - 1 ? '#ffd23f' : '#fff',
          WebkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 8px 30px #000', transform: `scale(${1.2 - 0.2 * ki})` }}>{l}</div>;
      })}
    </div>
  );
};

// بطاقة الفصل: عنوان كبير لحظة دخول الفصل
const ChapterCard: React.FC<{ p: LPart; n: number }> = ({ p, n }) => {
  const { t, sp } = useTime();
  const a = p.sceneStart, b = p.start + 1.6;
  if (t < a || t > b + 0.4) return null;
  const s = sp(a + 0.05, 12, 180);
  const o = interpolate(t, [b, b + 0.4], [1, 0], clampX);
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 410, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 24, direction: 'rtl', background: '#0b0b18ee', padding: '18px 46px', borderRadius: 24, transform: `scale(${0.7 + 0.3 * s})`, boxShadow: `0 0 0 5px ${p.color}, 0 30px 90px #000` }}>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 84, color: p.color === '#FFD23F' ? '#111' : '#fff', background: p.color, width: 120, height: 120, borderRadius: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: 'ltr' }}>{n}</div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(p.chapter!, 92, 16, 54), color: '#fff', whiteSpace: 'nowrap' }}>{p.chapter}</div>
      </div>
    </div>
  );
};

const Scene: React.FC<{ p: LPart; i: number; last: boolean; tl: StudioTimeline; chapterNo: number }> = ({ p, i, last, tl, chapterNo }) => {
  const { t } = useTime();
  if (p.clip) {
    const vs: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' };
    return (
      <>
        <Sequence from={Math.round(p.sceneStart * FPS)} durationInFrames={Math.max(1, Math.round((p.start - p.sceneStart) * FPS))}>
          <Freeze frame={0}><OffthreadVideo src={staticFile(p.clip)} muted style={vs} /></Freeze>
        </Sequence>
        <Sequence from={Math.round(p.start * FPS)}><OffthreadVideo src={staticFile(p.clip)} muted style={vs} /></Sequence>
        <AbsoluteFill style={{ background: 'linear-gradient(270deg, #000000cc 0%, #00000055 45%, #00000000 70%), linear-gradient(180deg, #000000aa 0%, #00000000 20%, #00000000 75%, #000000bb 100%)' }} />
        {p.hookTitle && <HookTitle p={p} />}
        <Heads p={p} skipUntil={p.hookTitle ? p.start + HOOK_SECS : -1} />
      </>
    );
  }
  const endAt = last ? p.sceneEnd - ENDCARD : 1e9;
  if (last && t >= endAt) {
    const s = interpolate(t, [endAt, endAt + 0.4], [0, 1], clampX);
    return (
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 20, opacity: s }}>
        <Logo brand={tl.brand} size={220} />
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 90, color: '#fff' }}>{tl.brand.name}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: tl.brand.colors.accent, direction: 'ltr' }}>{tl.brand.handle}</div>
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 40, color: '#fff', background: tl.brand.colors.primary, padding: '6px 30px', borderRadius: 14, direction: 'rtl' }}>🔔 اشترك وفعّل الجرس</div>
      </AbsoluteFill>
    );
  }
  return (
    <>
      {p.photo ? <Photo p={p} idx={i} /> : p.hero && (
        <div style={{ position: 'absolute', left: 70, top: 150, width: 1000, height: 740, borderRadius: 26, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 30,
          background: `radial-gradient(circle at 50% 40%, ${p.color}55, #0b0b18 70%)`, boxShadow: `0 30px 90px #000c, 0 0 0 4px ${p.color}` }}>
          <Emoji e={p.hero.e} size={220} style={{ transform: `translateY(${Math.sin(t * 2) * 8}px)` }} />
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: fit(p.hero.label, 76, 20, 40), color: '#fff', direction: 'rtl', textAlign: 'center', padding: '0 40px', lineHeight: 1.25 }}>{p.hero.label}</div>
        </div>
      )}
      {p.hookTitle && <AbsoluteFill style={{ background: 'linear-gradient(270deg, #000000cc 0%, #00000055 45%, #00000000 70%)' }} />}
      {p.hookTitle && <HookTitle p={p} />}
      <Heads p={p} skipUntil={p.hookTitle ? p.start + HOOK_SECS : -1} />
      {p.chapter && <ChapterCard p={p} n={chapterNo} />}
    </>
  );
};

export const LongVideo: React.FC<Props> = ({ tl, withAudio }) => {
  const { t } = useTime();
  const parts = tl.parts as LPart[];
  const cur = parts.find((p) => t >= p.sceneStart && t < p.sceneEnd) ?? parts[parts.length - 1];
  let n = 0;
  const chapterNos = parts.map((p) => (p.chapter ? ++n : n));
  const inHook = !!cur.clip;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, background: '#050509', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: LW, height: LH }}><Cinematic color={cur.color} seed={3} /></div>
      {withAudio && parts.map((p) => p.audio && <Sequence key={p.key} from={Math.round(p.start * FPS)}><Audio src={staticFile(p.audio)} /></Sequence>)}
      {parts.map((p, i) => <Wrap key={p.key} p={p}><Scene p={p} i={i} last={i === parts.length - 1} tl={tl} chapterNo={chapterNos[i]} /></Wrap>)}
      {parts.slice(1).filter((p) => p.chapter).map((p) => <LightSweep key={p.key} at={p.sceneStart} />)}
      {!(cur === parts[parts.length - 1] && t >= cur.sceneEnd - ENDCARD) && <TopBar tl={tl} p={cur} />}
      {!inHook || t > cur.start + HOOK_SECS ? <Subs parts={parts} /> : null}
      <MovingMark name={tl.brand.name} handle={tl.brand.handle} seed={tl.id.length} />
    </AbsoluteFill>
  );
};
