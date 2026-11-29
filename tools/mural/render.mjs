// Paint the three sections of the wall painting and save them for the page.
//
//   node render.mjs            all three, to ../../assets/img/mural/world-N.webp
//   node render.mjs 1          one section
//   node render.mjs 1 --png /some/dir    also a PNG proof (for looking at, not for shipping)
//   node render.mjs 1 --solo --png /some/dir   the beast alone, as a PNG proof only
//
// Needs playwright-core and Chrome. Point NODE_PATH at a node_modules that has playwright-core, or run it from a
// folder that does: NODE_PATH=/path/to/node_modules node render.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
let chromium;
for (const base of [process.env.NODE_PATH, here, process.cwd()].filter(Boolean)) {
  try { chromium = createRequire(join(base, 'x.js'))('playwright-core').chromium; break; } catch (e) { /* next */ }
}
if (!chromium) { console.error('playwright-core not found: set NODE_PATH to a node_modules that has it'); process.exit(1); }

const args = process.argv.slice(2), pngAt = args.indexOf('--png');
const pngDir = pngAt >= 0 ? args[pngAt + 1] : null;
const worlds = args.filter((a, i) => /^[123]$/.test(a) && (pngAt < 0 || i !== pngAt + 1)), solo = args.includes('--solo');
const out = join(here, '..', '..', 'assets', 'img', 'mural');
const QUALITY = 0.8;
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
for (const w of worlds.length ? worlds : ['1', '2', '3']) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(pathToFileURL(join(here, 'studio.html')).href + '?world=' + w + (solo ? '&solo=1' : ''));
  await page.waitForFunction('window.READY === true || window.FAILED', null, { timeout: 60000 });
  const failed = await page.evaluate('window.FAILED || null');
  if (failed || errs.length) { console.error('world', w, 'failed:', failed || errs.join('\n')); process.exitCode = 1; await page.close(); continue; }
  if (!solo) {
    const b64 = await page.evaluate(q => document.getElementById('c').toDataURL('image/webp', q).split(',')[1], QUALITY);
    const buf = Buffer.from(b64, 'base64');
    writeFileSync(join(out, `world-${w}.webp`), buf);
    console.log(`world-${w}.webp`, Math.round(buf.length / 1024) + ' KB');
  }
  if (pngDir) {
    mkdirSync(pngDir, { recursive: true });
    const png = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
    writeFileSync(join(pngDir, `world-${w}${solo ? '-solo' : ''}.png`), Buffer.from(png, 'base64'));
  }
  await page.close();
}
await browser.close();
