// Paint the sections of the wall painting, and the owl's bookcase and desk, and save them for the page.
//
//   node render.mjs                      everything, to ../../assets/img/mural/
//   node render.mjs 1 serpent desk       only these (1 2 3 serpent tree bookcase desk)
//   node render.mjs 1 --png /some/dir    also a PNG proof of each (for looking at, not for shipping)
//   node render.mjs 1 --solo --png /some/dir   the beast alone, as a PNG proof only
//
// Each section is saved at two sizes, NAME.webp (1.8 px per wall unit: 2376 x 2430, sharp on a 2x screen) and
// NAME-s.webp (1 px per unit: 1320 x 1350); the page picks one with srcset. The bookcase and the desk are
// painted on clear ground, the desk at 2 px per CSS px and the faded case at 1.
//
// Needs playwright-core and Chrome. Point NODE_PATH at a node_modules that has playwright-core, or run it from a
// folder that does: NODE_PATH=/path/to/node_modules node render.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { writeFileSync, mkdirSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
let chromium;
for (const base of [process.env.NODE_PATH, here, process.cwd()].filter(Boolean)) {
  try { chromium = createRequire(join(base, 'x.js'))('playwright-core').chromium; break; } catch (e) { /* next */ }
}
if (!chromium) { console.error('playwright-core not found: set NODE_PATH to a node_modules that has it'); process.exit(1); }

const SECTIONS = { 1: 'world-1', 2: 'world-2', 3: 'world-3', serpent: 'serpent', tree: 'tree' }, PIECES = ['bookcase', 'desk'];
const SIZES = [['', 1.8, .82], ['-s', 1, .82]];         // suffix, px per wall unit, webp quality
const args = process.argv.slice(2), pngAt = args.indexOf('--png');
const pngDir = pngAt >= 0 ? args[pngAt + 1] : null, solo = args.includes('--solo');
const asked = args.filter((a, i) => (SECTIONS[a] || PIECES.includes(a)) && (pngAt < 0 || i !== pngAt + 1));
const jobs = asked.length ? asked : Object.keys(SECTIONS).concat(PIECES);
const out = join(here, '..', '..', 'assets', 'img', 'mural');
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
async function paint(query) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 700 } }), errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.goto(pathToFileURL(join(here, 'studio.html')).href + '?' + query);
  await page.waitForFunction('window.READY === true || window.FAILED', null, { timeout: 180000 });
  const failed = await page.evaluate('window.FAILED || null');
  if (failed || errs.length) { await page.close(); throw new Error(query + ': ' + (failed || errs.join('\n'))); }
  return page;
}
const save = async (page, file, q) => {
  const b64 = await page.evaluate(q => document.getElementById('c').toDataURL('image/webp', q).split(',')[1], q), buf = Buffer.from(b64, 'base64');
  writeFileSync(join(out, file), buf);
  const [w, h] = await page.evaluate(() => [document.getElementById('c').width, document.getElementById('c').height]);
  console.log(file, w + 'x' + h, Math.round(buf.length / 1024) + ' KB');
};
const proof = async (page, name) => {
  if (!pngDir) return;
  mkdirSync(pngDir, { recursive: true });
  const png = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').split(',')[1]);
  writeFileSync(join(pngDir, name + '.png'), Buffer.from(png, 'base64'));
};
for (const j of jobs) {
  try {
    if (PIECES.includes(j)) {
      const page = await paint('piece=' + j + '&k=' + (j === 'bookcase' ? 1 : 2));
      await save(page, j + '.webp', j === 'bookcase' ? .66 : .8); await proof(page, j); await page.close();
      continue;
    }
    const name = SECTIONS[j];
    if (solo) { const page = await paint('world=' + j + '&k=1&solo=1'); await proof(page, name + '-solo'); await page.close(); continue; }
    for (const [suf, k, q] of SIZES) {
      const page = await paint('world=' + j + '&k=' + k);
      await save(page, name + suf + '.webp', q);
      if (!suf) await proof(page, name);
      await page.close();
    }
  } catch (e) { console.error(String(e)); process.exitCode = 1; }
}
await browser.close();
