// node scripts/yt-thumb.mjs <specs.json> <out-dir>  — specs: [{id, image, top, big, badge, badgeColor, side, imagePos}]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs'; import path from 'node:path';
const [specsFile, outDir] = process.argv.slice(2);
const specs = JSON.parse(fs.readFileSync(specsFile, 'utf8'));
const brand = JSON.parse(fs.readFileSync('studio/brand.json', 'utf8'));
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
for (const spec of specs) {
  const inputProps = { spec, brand };
  const composition = await selectComposition({ serveUrl, id: spec.layout === 'trio' ? 'yt-thumb-trio' : 'yt-thumb', inputProps, browserExecutable });
  const out = path.resolve(outDir, `${spec.id}.jpg`);
  await renderStill({ composition, serveUrl, frame: 0, inputProps, browserExecutable, imageFormat: 'jpeg', jpegQuality: 90, output: out });
  console.log('✔', out);
}
