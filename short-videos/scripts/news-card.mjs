// بطاقة خبر: node scripts/news-card.mjs <spec.json> <out-dir> [feed|story|both]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs'; import path from 'node:path';
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const outDir = process.argv[3], mode = process.argv[4] ?? 'both';
const brand = JSON.parse(fs.readFileSync('studio/brand.json', 'utf8'));
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browserExecutable = process.env.REMOTION_BROWSER && fs.existsSync(process.env.REMOTION_BROWSER) ? process.env.REMOTION_BROWSER : null;
fs.mkdirSync(outDir, { recursive: true });
const name = path.basename(process.argv[2], '.json');
for (const [id, suffix] of [['news-card', 'feed'], ['news-card-story', 'story']]) {
  if (mode !== 'both' && mode !== suffix) continue;
  const inputProps = { spec, brand };
  const composition = await selectComposition({ serveUrl, id, inputProps, browserExecutable });
  const out = path.join(outDir, `${name}-${suffix}.jpg`);
  await renderStill({ composition, serveUrl, frame: 0, inputProps, browserExecutable, imageFormat: 'jpeg', jpegQuality: 92, output: out });
  console.log('✔', out);
}
