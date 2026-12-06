import React from 'react';
import { Composition } from 'remotion';
import { QrveAd, QrveCover } from './ads/QrveAd';
import { DURATION_FRAMES, FPS, HEIGHT, VARIANTS, VARIANT_INFO, WIDTH } from '../shared/timing.js';
import { ChallengeVideo } from './ChallengeVideo';
import './theme';
import type { Variant, VideoProps } from './types';
// القائمة كتتولد تلقائياً (npm run new-challenge / npm run render)
import { CHALLENGES } from './challenges.generated';
import { NEWS } from './news.generated';
import { NewsVideo } from './news/NewsVideo';
import type { NewsProps } from './news/types';
import { NEWS_DURATION_FRAMES } from '../shared/news-timing.js';
import { WEEKLY } from './weekly.generated';
import { WeeklyVideo, type WeeklyProps } from './weekly/WeeklyVideo';
import { WeeklyPro, type WeeklyProProps } from './weeklypro/WeeklyPro';
import w47Timeline from '../weekly/2026-W47.timeline.json';
import { STUDIO } from './studio.generated';
import { ExplainerVideo } from './studio/ExplainerVideo';
import { StudioVideo, type StudioProps, Logo } from './studio/StudioVideo';
import { Cover, type CoverProps } from './studio/Cover';
import { FbCover } from './studio/FbCover';
import { YtBanner } from './studio/YtBanner';
import { YtThumb } from './studio/YtThumb';
import { YtThumbTrio } from './studio/YtThumbTrio';
import { LongVideo, LW, LH } from './studio/LongVideo';
import { ArticleCover } from './studio/ArticleCover';
import { NewsCard } from './studio/NewsCard';
import brandJson from '../studio/brand.json';
import { AbsoluteFill } from 'remotion';

export const RemotionRoot: React.FC = () => (
  <>
    {CHALLENGES.flatMap((c) =>
      (VARIANTS as Variant[]).map((v) => (
        <Composition<any, VideoProps>
          key={`${c.id}-${v}`}
          id={`${c.id}-${v}-${VARIANT_INFO[v].slug}`}
          component={ChallengeVideo}
          durationInFrames={DURATION_FRAMES}
          fps={FPS}
          width={WIDTH}
          height={HEIGHT}
          defaultProps={{ challenge: c, variant: v, showSafeZones: false }}
        />
      )),
    )}
    {NEWS.map((n) => (
      <Composition<any, NewsProps>
        key={n.id}
        id={n.id}
        component={NewsVideo}
        durationInFrames={NEWS_DURATION_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ news: n, showSafeZones: false }}
      />
    ))}
    {WEEKLY.map((w) => (
      <Composition<any, WeeklyProps>
        key={w.id}
        id={w.id}
        component={WeeklyVideo}
        durationInFrames={w.durationSec * FPS}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={{ weekly: w, showSafeZones: false }}
      />
    ))}
    <Composition<any, WeeklyProProps>
      id="weekly-pro-2026-w47"
      component={WeeklyPro}
      durationInFrames={Math.round((w47Timeline as any).durationSec * FPS)}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ timeline: w47Timeline as any, rangeLabel: '16 – 22 نونبر 2026', brand: 'أخبار الأسبوع', withAudio: true, showSafeZones: false }}
    />
    <Composition<any, CoverProps> id="studio-cover" component={Cover} width={1080} height={1920} fps={30} durationInFrames={1}
      defaultProps={{ brand: brandJson as any, spec: { style: 'hero', kicker: '🔥 ترند', lines: ['عنوان'], cta: 'الجواب في الفيديو 👀' } }} />
    <Composition id="news-card" component={NewsCard as any} width={1080} height={1350} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any, spec: { tag: 'عاجل', lines: ['عنوان'], source: '' } }} />
    <Composition id="news-card-story" component={NewsCard as any} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any, spec: { tag: 'عاجل', lines: ['عنوان'], source: '' } }} />
    <Composition id="article-cover" component={ArticleCover as any} width={1200} height={630} fps={30} durationInFrames={1}
      defaultProps={{ kicker: 'الهجرة · إسبانيا', lines: ['عنوان'], e: '✈️', chips: [], site: '', domain: '' }} />
    <Composition id="yt-thumb" component={YtThumb as any} width={1280} height={720} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any, spec: { image: "photos/feijoo.jpg", top: "عنوان", big: "كبير" } }} />
    <Composition id="yt-thumb-trio" component={YtThumbTrio as any} width={1280} height={720} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any, spec: { left: { image: "photos/abascal.jpg" }, center: { image: "studio-assets/anchor/anchor-vertical-a.png" }, right: { image: "photos/feijoo.jpg" }, line1: "سطر", line2: "سطر" } }} />
    <Composition id="yt-banner" component={YtBanner as any} width={2560} height={1440} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any }} />
    <Composition id="fb-cover" component={FbCover as any} width={1640} height={624} fps={30} durationInFrames={1} defaultProps={{ brand: brandJson as any }} />
    <Composition id="brand-avatar" width={1080} height={1080} fps={30} durationInFrames={1}
      component={() => (
        <AbsoluteFill style={{ background: 'radial-gradient(circle at 50% 40%, #2a1530, #0a0a18 70%)', alignItems: 'center', justifyContent: 'center' }}>
          <Logo brand={brandJson as any} size={720} />
        </AbsoluteFill>
      )} />
    <Composition<any, any> id="qrve-cover" component={QrveCover} width={1080} height={1920} fps={30} durationInFrames={1} defaultProps={{ lang: 'ar', qr: { size: 1, data: [0] } }} />
    <Composition<any, any> id="qrve-ad" component={QrveAd} width={1080} height={1920} fps={30} durationInFrames={300}
      calculateMetadata={({ props }: any) => ({ durationInFrames: Math.round((props.tl?.durationSec ?? 10) * 30) })}
      defaultProps={{ tl: null as any, withAudio: true }} />
    {STUDIO.map((tl) => (
      <Composition<any, StudioProps>
        key={tl.id}
        id={`studio-${tl.id}`}
        component={((tl as any).landscape ? LongVideo : (tl as any).style === 'explainer' ? ExplainerVideo : StudioVideo) as any}
        durationInFrames={Math.round(tl.durationSec * FPS)}
        fps={FPS}
        width={(tl as any).landscape ? LW : WIDTH}
        height={(tl as any).landscape ? LH : HEIGHT}
        defaultProps={{ tl, withAudio: true, showSafeZones: false }}
      />
    ))}
  </>
);
