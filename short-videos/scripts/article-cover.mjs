// غلاف مقال أفقي 1200×630: node scripts/article-cover.mjs <spec.json> <out.jpg>
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs'; import path from 'node:path';
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const browserExecutable = process.env.REMOTION_BROWSER && fs.existsSync(process.env.REMOTION_BROWSER) ? process.env.REMOTION_BROWSER : null;
const composition = await selectComposition({ serveUrl, id: 'article-cover', inputProps: spec, browserExecutable });
await renderStill({ composition, serveUrl, frame: 0, inputProps: spec, browserExecutable, imageFormat: 'jpeg', jpegQuality: 92, output: path.resolve(process.argv[3]) });
console.log('✔', process.argv[3]);
