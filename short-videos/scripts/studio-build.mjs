// استوديو الأخبار — المرحلة 1: الصوت (ElevenLabs مع ذاكرة) + الخط الزمني
// node scripts/studio-build.mjs studio/episodes/2026-11-22-top.json
// → public/voice/studio/<hash>.mp3 (ذاكرة: نفس النص = بلا استهلاك جديد) + studio/build/<id>.timeline.json
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ep = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const brand = { ...JSON.parse(fs.readFileSync('studio/brand.json', 'utf8')), ...(ep.brand ?? {}) }; // تعديلات خاصة بالحلقة (مثلاً tagline بالإسبانية)
if (ep.edition) brand.formats = { ...brand.formats, [ep.format]: { label: ep.edition, icon: ep.editionIcon ?? '📺', color: ep.editionColor ?? '#E53935' } }; // اسم النشرة (نشرة المساء…)
const V = { ...brand.voice, ...(ep.voice ?? {}), tempo: ep.tempo ?? ep.voice?.tempo ?? brand.voice.tempo }; // صوت/سرعة خاصة بالحلقة (اختياري)
const OUTDIR = ep.outDir ?? path.join('studio', 'build');
const cacheDir = path.join('public', 'voice', 'studio');
fs.mkdirSync(cacheDir, { recursive: true });
const LEAD = ep.lead ?? 0.35, GAP = ep.gap ?? (ep.format === 'quick' ? 0.35 : 0.5), TAIL = ep.tail ?? 1.3;

function tts(text, prev, next, VV = V) {
  const h = crypto.createHash('sha1').update(JSON.stringify([VV.id, VV.model, VV.settings, text])).digest('hex').slice(0, 16);
  const mp3 = path.join(cacheDir, `${h}.mp3`), al = path.join(cacheDir, `${h}.align.json`);
  if (!fs.existsSync(mp3)) {
    const body = { text, model_id: VV.model, voice_settings: VV.settings, ...(VV.model === 'eleven_v3' ? {} : { previous_text: prev, next_text: next }) };
    const req = path.join(cacheDir, `.${h}.req.json`); fs.writeFileSync(req, JSON.stringify(body));
    const raw = execFileSync('curl', ['-sS', '--max-time', '180', '-w', '\n%{http_code}', '-X', 'POST',
      `https://api.elevenlabs.io/v1/text-to-speech/${VV.id}/with-timestamps?output_format=mp3_44100_128`,
      '-H', 'Content-Type: application/json', '-H', `xi-api-key: ${process.env.ELEVENLABS_API_KEY ?? 'proxy-injected'}`, '--data-binary', `@${req}`], { maxBuffer: 1 << 28 }).toString();
    fs.rmSync(req);
    const code = raw.slice(raw.lastIndexOf('\n') + 1), json = raw.slice(0, raw.lastIndexOf('\n'));
    if (code !== '200') throw new Error(`ElevenLabs HTTP ${code}: ${json.slice(0, 300)}`);
    const d = JSON.parse(json);
    fs.writeFileSync(mp3, Buffer.from(d.audio_base64, 'base64'));
    fs.writeFileSync(al, JSON.stringify({ text, chars: d.alignment.characters, start: d.alignment.character_start_times_seconds, end: d.alignment.character_end_times_seconds }));
    console.log(`🎙 جديد: ${text.slice(0, 40)}… (${text.length} حرف)`);
  } else console.log(`♻ من الذاكرة: ${text.slice(0, 40)}…`);
  // تسريع خفيف بلا تغيير الطبقة
  const fast = path.join(cacheDir, `${h}.t${VV.tempo}.mp3`);
  if (!fs.existsSync(fast)) execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', mp3, ...(VV.tempo === 1 ? [] : ['-filter:a', `atempo=${VV.tempo}`]), '-b:a', '192k', fast]);
  const a = JSON.parse(fs.readFileSync(al, 'utf8'));
  return { audio: path.relative('public', fast), al: { ...a, start: a.start.map((x) => x / VV.tempo), end: a.end.map((x) => x / VV.tempo) } };
}


// مقطع جاهز (مذيع/فاصل/خاتمة): الصوت كيتستخرج من الفيديو، والتوقيت من مدتو، والكلمات موزعة بالتناسب
function clipInfo(p) {
  const src = path.join('public', p.clip);
  const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src]).toString().trim();
  const h = crypto.createHash('sha1').update(p.clip + fs.statSync(src).size).digest('hex').slice(0, 10);
  const mp3 = path.join(cacheDir, `clip-${h}.mp3`);
  if (!fs.existsSync(mp3)) execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-vn', '-ac', '1', '-ar', '44100', '-b:a', '192k', mp3]);
  const chars = p.text.split(''), n = chars.length;
  return { audio: path.relative('public', mp3), al: { text: p.text, chars, start: chars.map((_, i) => dur * i / n), end: chars.map((_, i) => dur * (i + 1) / n) } };
}

function words(al, off) {
  const out = []; let cur = null;
  al.chars.forEach((c, i) => {
    if (/\s/.test(c)) { if (cur) { out.push(cur); cur = null; } return; }
    if (!cur) cur = { w: '', start: al.start[i] + off, end: al.end[i] + off };
    cur.w += c; cur.end = al.end[i] + off;
  });
  if (cur) out.push(cur);
  return out.filter((w) => !/^\[[^\]]*\]$/.test(w.w)).map((w) => ({ ...w, w: w.w.replace(/\[[^\]]*\]/g, '') })).filter((w) => w.w);
}
function phrases(ws) {
  const out = []; let cur = [];
  for (const w of ws) {
    cur.push(w);
    if (cur.length >= 4 || (/[،,:]$/.test(w.w) && cur.length >= 2) || /[.!؟?]$/.test(w.w)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out.map((p) => ({ words: p, start: p[0].start, end: p.at(-1).end }));
}


if (ep.single) {
  // نسخة واحدة متصلة لكل الإعلان (إيقاع طبيعي) ثم نقسمو الأجزاء بمواقع الحروف
  const full = ep.parts.map((p) => p.text).join(' ');
  let { audio, al } = tts(full);
  if (ep.maxPause) {
    // نقصّو الصمت الطويل بين الكلمات (أسلوب إعلان) ونعاودو نحسبو التوقيتات
    const ws0 = words(al, 0), cuts = [];
    for (let k = 0; k + 1 < ws0.length; k++) { const g = ws0[k + 1].start - ws0[k].end; if (g > ep.maxPause) cuts.push([ws0[k].end + ep.maxPause / 2, ws0[k + 1].start - ep.maxPause / 2]); }
    if (cuts.length) {
      const keep = []; let a = 0; for (const [x, y] of cuts) { keep.push([a, x]); a = y; } keep.push([a, al.end.at(-1) + 0.6]);
      const src = path.join('public', audio), dst = src.replace('.mp3', `.p${ep.maxPause}.mp3`);
      const f = keep.map(([x, y], i) => `[0:a]atrim=${x.toFixed(3)}:${y.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${Math.max(0, y - x - 0.012).toFixed(3)}:d=0.012[s${i}]`).join(';');
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-i', src, '-filter_complex', `${f};${keep.map((_, i) => `[s${i}]`).join('')}concat=n=${keep.length}:v=0:a=1[o]`, '-map', '[o]', '-b:a', '192k', dst]);
      const map = (t) => { let r = 0; for (const [x, y] of cuts) { if (t >= y) r += y - x; else if (t > x) return x - r; } return t - r; };
      al = { ...al, start: al.start.map(map), end: al.end.map(map) };
      audio = path.relative('public', dst);
      console.log(`✂ ${cuts.length} وقفات طويلة تنقصو`);
    }
  }
  const t0 = LEAD; let pos = 0;
  const bounds = ep.parts.map((p) => { const i = al.text.indexOf(p.text, pos); pos = i + p.text.length; return [i, pos - 1]; });
  const allW = words(al, t0);
  const parts = ep.parts.map((p, k) => {
    const [a, b] = bounds[k];
    const sub = { text: p.text, chars: al.chars.slice(a, b + 1), start: al.start.slice(a, b + 1), end: al.end.slice(a, b + 1) };
    const st = sub.start.find((x, j) => !/\s|\[|\]/.test(sub.chars[j])) ?? sub.start[0];
    const resolve = (o) => {
      if (Array.isArray(o)) return o.map(resolve);
      if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([key, v]) => {
        if ((key === 'at' || key.endsWith('At')) && typeof v === 'string') {
          if (v === 'start') return [key, +(st + t0).toFixed(3)];
          const idx = sub.text.indexOf(v);
          if (idx < 0) throw new Error(`✘ "${v}" ما كايناش ف نص الجزء "${p.key}"`);
          return [key, +(sub.start[idx] + t0).toFixed(3)];
        }
        return [key, resolve(v)];
      }));
      return o;
    };
    const ws = words(sub, t0);
    return { ...resolve(p), audio: k === 0 ? audio : null, start: +(st + t0).toFixed(3), end: +(sub.end.at(-1) + t0).toFixed(3), words: ws, phrases: phrases(ws) };
  });
  parts.forEach((p, k) => { p.sceneStart = k ? +((parts[k - 1].end + p.start) / 2).toFixed(3) : 0; });
  const total = al.end.at(-1) + t0 + TAIL;
  parts.forEach((p, k) => { p.sceneEnd = k + 1 < parts.length ? parts[k + 1].sceneStart : +total.toFixed(3); });
  const durationSec = Math.ceil(total * 30) / 30;
  const out = { id: ep.id, format: ep.format, dateLabel: ep.dateLabel, lang: ep.lang, brand, durationSec, parts, voiceFull: audio };
  fs.mkdirSync(OUTDIR, { recursive: true });
  fs.writeFileSync(path.join(OUTDIR, `${ep.id}.timeline.json`), JSON.stringify(out));
  console.log(`✔ ${OUTDIR}/${ep.id}.timeline.json — ${durationSec.toFixed(1)}s (single take)`);
  process.exit(0);
}

let t = LEAD;
const parts = [];
ep.parts.forEach((p, i) => {
  const { audio, al } = p.clip ? clipInfo(p) : tts(p.text, ep.parts[i - 1]?.text, ep.parts[i + 1]?.text, { ...V, ...(p.voice ?? {}) });
  const dur = al.end.at(-1);
  // "at": نص كلمة → وقت أول ظهور ديالها ف الصوت ("start" = بداية الجزء)
  const resolve = (o) => {
    if (Array.isArray(o)) return o.map(resolve);
    if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => {
      if ((k === 'at' || k.endsWith('At')) && typeof v === 'string') {
        if (v === 'start') return [k, +(t).toFixed(3)];
        const idx = al.text.indexOf(v);
        if (idx < 0) throw new Error(`✘ "${v}" ما كايناش ف نص الجزء "${p.key}"`);
        return [k, +(al.start[idx] + t).toFixed(3)];
      }
      return [k, resolve(v)];
    }));
    return o;
  };
  const ws = words(al, t);
  parts.push({ ...resolve(p), audio, start: +t.toFixed(3), end: +(t + dur).toFixed(3),
    sceneStart: +(i ? t - GAP / 2 : 0).toFixed(3), words: ws, phrases: phrases(ws) });
  t += dur + GAP;
});
parts.forEach((p, i) => { p.sceneEnd = i + 1 < parts.length ? parts[i + 1].sceneStart : +(t - GAP + TAIL).toFixed(3); });
const durationSec = Math.ceil((t - GAP + TAIL) * 30) / 30;
const out = { id: ep.id, format: ep.format, dateLabel: ep.dateLabel, lang: ep.lang, landscape: !!ep.landscape, style: ep.style, brand, durationSec, parts };
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, `${ep.id}.timeline.json`), JSON.stringify(out));
console.log(`✔ ${OUTDIR}/${ep.id}.timeline.json — ${durationSec.toFixed(1)}s`);
