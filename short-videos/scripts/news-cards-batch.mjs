// بطاقات بالجملة (bundle واحد): node scripts/news-cards-batch.mjs <out-dir> <spec1.json> <spec2.json> ...
// ستوري 1080×1920: STORY=1 node scripts/news-cards-batch.mjs ...
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs'; import path from 'node:path';
const [outDir, ...specs] = process.argv.slice(2);
const brand = JSON.parse(fs.readFileSync('studio/brand.json', 'utf8'));
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browserExecutable = process.env.REMOTION_BROWSER && fs.existsSync(process.env.REMOTION_BROWSER) ? process.env.REMOTION_BROWSER : null;
fs.mkdirSync(outDir, { recursive: true });
for (const f of specs) {
  const spec = JSON.parse(fs.readFileSync(f, 'utf8'));
  const inputProps = { spec, brand };
  const story = process.env.STORY === '1';
  const composition = await selectComposition({ serveUrl, id: story ? 'news-card-story' : 'news-card', inputProps, browserExecutable });
  const out = path.join(outDir, `${path.basename(f, '.json')}-${story ? 'story' : 'feed'}.jpg`);
  await renderStill({ composition, serveUrl, frame: 0, inputProps, browserExecutable, imageFormat: 'jpeg', jpegQuality: 92, output: out });
  console.log('✔', out);
}
