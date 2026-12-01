/* HarleyBook: a closed leather book that turns to face the reader, swings its cover open, and grows until its
   first leaf (with a title written on it) fills the container. It never reads the scroll itself: you hand it a
   progress 0..1 with setProgress(), or use the small scrollDriver() helper.

   Two renderings of one book:
   - 3D (WebGL2): a Blender model (models/harley-book.glb) drawn by three.js in a hand-drawn manner: three flat
     shading under one lamp and a wandering pen outline.
     three.js is loaded only when WebGL2 is available.
   - page elements (CSS 3D transforms): the fallback when there is no WebGL2, or when { webgl: false }.
   Reduced motion: the book does not move; it fades between the closed book and the end state.

   Usage:
     import { HarleyBook } from './book/harley-book.js';
     const book = HarleyBook.mount(document.querySelector('#stage'), { title: 'HARLEY' });
     HarleyBook.scrollDriver(book, document.querySelector('#opening'));   // optional
*/

import { OWL } from './harley-owl.js';     // the owl's paths in the cover's units, for the page-element book

const BASE = new URL('./', import.meta.url).href;
const META = { W: 2, H: 3, D: 0.6, yaw: -27, pitch: 6, open: 168,
  // the front board's outer face, in the hinge's space (top-left, top-right, bottom-right, bottom-left)
  face: [[0, 3, 0.0306], [2, 3, 0.0306], [2, 0, 0.0306], [0, 0, 0.0306]],
  // the first leaf, in the book's space
  leaf: [[-0.97, 1.465, 0.244], [0.95, 1.465, 0.244], [0.95, -1.465, 0.244], [-0.97, -1.465, 0.244]] };
// the page-element book is drawn this much wider than the model, as on the original
const SLOT = 1.13;
const rad = d => d * Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const SVGNS = 'http://www.w3.org/2000/svg';
let uidN = 0;

function el(tag, cls, parent) { const n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; }
function svg(tag, attrs, parent) { const n = document.createElementNS(SVGNS, tag); for (const k in attrs || {}) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; }
// the cover's textures at the size this screen can show: the -1k copies (tools/book/tiers.py) hold 1000 rows,
// enough wherever the closed cover is at most 1000 device pixels tall, as on phones and on 1x desktops
const TIERED = ['cover.webp', 'cover-normal.webp', 'cover-mask.webp'];
const texName = (name, geo) => TIERED.includes(name) && geo.sh * Math.min(window.devicePixelRatio || 1, 2) <= 1000 ? name.replace('.webp', '-1k.webp') : name;
function warm(base, geo) {   // start the textures downloading now, while three.js loads, not after it
  for (const n of ['cover.webp', 'cover-normal.webp', 'cover-mask.webp', 'leaf.webp', 'pastedown.webp']) {
    const i = new Image(); i.crossOrigin = 'anonymous'; i.src = base + 'models/' + texName(n, geo);   // as three.js asks, so the browser reuses it
  }
}
function hasWebGL2() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } }
function injectCss(base) {
  if (document.querySelector('link[data-harley-book]')) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'harley-book.css'; l.setAttribute('data-harley-book', '');
  document.head.appendChild(l);
}
// any CSS colour (hex, rgb(), named, color-mix() once computed...) to [r, g, b] in 0..1, or null
const probe = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null;
function cssColor(str) {
  str = (str || '').trim(); if (!str || !probe) return null;
  probe.fillStyle = '#010203'; probe.fillStyle = str;
  const v = probe.fillStyle; if (v === '#010203' && str.replace(/\s/g, '') !== '#010203') return null;
  probe.clearRect(0, 0, 1, 1); probe.fillRect(0, 0, 1, 1);
  const d = probe.getImageData(0, 0, 1, 1).data; return [d[0] / 255, d[1] / 255, d[2] / 255];
}

/* the title page on the page-element leaf: the same lines as the 3D leaf, placed in leaf units (800 x 1200) */
function layTitlePage(lt, titleB, spec) {
  lt.querySelectorAll('.hb-tp-line').forEach(n => n.remove());
  lt.classList.toggle('hb-tp', !!spec); titleB.hidden = !!spec;   // the title element stays: the fade reads its parent
  if (!spec) return;
  for (const L of spec) {
    const n = document.createElement(L.rule ? 'hr' : 'span'); n.className = 'hb-tp-line'; if (!L.rule) n.textContent = L.t;
    n.style.top = ((L.rule || L.y) / 12) + '%';
    if (L.rule) n.style.width = (L.len / 8) + '%';
    else Object.assign(n.style, { fontSize: (L.s / 8) + 'cqw', fontWeight: L.w || 400, letterSpacing: ((L.ls || 0) / L.s).toFixed(3) + 'em',
      fontStyle: L.i ? 'italic' : 'normal', fontFamily: L.f === 'serif' ? 'var(--serif, Georgia, serif)' : 'var(--hb-title-font, serif)', opacity: L.ink || 1 });
    lt.appendChild(n);
  }
}

/* ---------------- the page-element book (and its cover art) ---------------- */
function buildDomBook(root, o, uid) {
  const dom = el('div', 'hb-dom', root);
  const book = el('div', 'hb-book', dom);
  el('div', 'hb-back', book); el('div', 'hb-fore', book); el('div', 'hb-head', book);
  const leaf = el('div', 'hb-leaf', book);
  const lt = el('div', 'hb-leaf-title', leaf);
  const titleB = el('b', '', lt); titleB.textContent = o.title; if (String(o.title).includes('\n')) lt.classList.add('hb-lines');
  layTitlePage(lt, titleB, o.titlePage);
  const knot = el('i', '', lt); knot.hidden = !o.knot;
  const front = el('div', 'hb-front', book);
  el('div', 'hb-inside', front);
  const face = el('div', 'hb-face', front);
  // A tall codex in tooled leather: gilt rules, a rope band, a triangle in each corner, sun and moon, a medallion
  const W = 400, H = 600, CX = 200, CY = 292;
  const art = svg('svg', { class: 'hb-cover-art', viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, face);
  const defs = svg('defs', null, art), f = svg('filter', { id: 'hb-grain-' + uid, x: 0, y: 0, width: '100%', height: '100%' }, defs);
  svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '.85', numOctaves: 3, seed: 7, result: 'n' }, f);
  svg('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .92' }, f);
  svg('rect', { x: 0, y: 0, width: W, height: H, filter: 'url(#hb-grain-' + uid + ')', class: 'grain' }, art);
  [86, 214, 386, 514].forEach(y => svg('rect', { x: 0, y: y - 5, width: 13, height: 10, rx: 2, class: 'band' }, art));   // raised bands on the spine
  const frame = (i, cls) => svg('rect', { x: 14 + i, y: i, width: W - 14 - 2 * i, height: H - 2 * i, rx: 1.5, class: cls }, art);
  frame(8, 'blind'); frame(15, 'gilt'); frame(19, 'gilt thin'); frame(34, 'gilt thin'); frame(38, 'gilt');
  function rope(x0, y0, x1, y1) {            // a two-strand rope in the band between the rules
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 12), ux = (x1 - x0) / len, uy = (y1 - y0) / len, d = ['', ''];
    for (let k = 0; k <= n * 6; k++) {
      const t = k / (n * 6) * len, w = Math.sin(k / 6 * Math.PI) * 4.4;
      [w, -w].forEach((off, j) => { d[j] += (k ? 'L' : 'M') + (x0 + ux * t - uy * off).toFixed(1) + ' ' + (y0 + uy * t + ux * off).toFixed(1); });
    }
    d.forEach(p => svg('path', { d: p, class: 'gilt thin' }, art));
  }
  const L = 14 + 26.5, R = W - 26.5, T = 26.5, B = H - 26.5;
  rope(L + 10, T, R - 10, T); rope(L + 10, B, R - 10, B); rope(L, T + 10, L, B - 10); rope(R, T + 10, R, B - 10);
  [[L, T], [R, T], [L, B], [R, B]].forEach(c => svg('circle', { cx: c[0], cy: c[1], r: 4.2, class: 'gilt fill' }, art));
  const px0 = 14 + 46, px1 = W - 46, py0 = 46, py1 = H - 46;
  [[px0, py0, 1, 1], [px1, py0, -1, 1], [px0, py1, 1, -1], [px1, py1, -1, -1]].forEach(c => {
    [[66, 'gilt'], [44, 'gilt thin']].forEach(t => {
      const off = t[0] === 66 ? 0 : 7;
      svg('path', { d: 'M' + (c[0] + c[2] * off) + ' ' + (c[1] + c[3] * off) + 'h' + (c[2] * t[0]) + 'L' + (c[0] + c[2] * off) + ' ' + (c[1] + c[3] * (off + t[0])) + 'Z', class: t[1] }, art);
    });
  });
  const sun = svg('g', null, art);             // sun above the medallion and moon below it
  svg('circle', { cx: CX, cy: 82, r: 9, class: 'gilt' }, sun);
  for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6; svg('line', { x1: CX + 12 * Math.cos(a), y1: 82 + 12 * Math.sin(a), x2: CX + (q % 2 ? 17 : 21) * Math.cos(a), y2: 82 + (q % 2 ? 17 : 21) * Math.sin(a), class: 'gilt thin' }, sun); }
  svg('path', { d: 'M' + (CX - 4) + ' 492a13 13 0 1 0 13 20a10.5 10.5 0 1 1-13-20z', class: 'gilt' }, art);
  let wave = '';                               // waves along the foot of the panel
  for (let wx = px0 + 66; wx < px1 - 66; wx += 20) wave += 'M' + wx + ' 548q10-16 20 0';
  svg('path', { d: wave, class: 'gilt thin' }, art);
  svg('circle', { cx: CX, cy: CY, r: 164, class: 'gilt' }, art);   // the medallion
  svg('circle', { cx: CX, cy: CY, r: 159.5, class: 'gilt thin' }, art);
  svg('circle', { cx: CX, cy: CY, r: 134, class: 'well' }, art);
  svg('path', { d: OWL.sil, class: 'owl-pad' }, art);              // the owl stamped in the well, as on the 3D book's cover
  svg('path', { d: OWL.ink, 'fill-rule': 'evenodd', class: 'owl-ink' }, art);
  svg('circle', { cx: CX, cy: CY, r: 134, class: 'gilt' }, art);
  svg('circle', { cx: CX, cy: CY, r: 138.5, class: 'gilt thin' }, art);
  let medal = null;
  if (o.medallionEl) { medal = el('div', 'hb-medal', face); medal.appendChild(o.medallionEl); }
  return { dom, book, front, face, leaf, titleB, knot, medal };
}

/* ---------------- the book drawn live ---------------- */
// what every surface shares: the lamp's light, shaded smoothly from the lit side into the shadow
const HAND = /* glsl */`
  uniform vec3 uShade; uniform float uSpec; uniform vec3 uHi; uniform float uPx; uniform vec3 uLampView;
  uniform sampler2D uMask; uniform float uGold; uniform float uStreak; uniform float uUnit; uniform sampler2D uTitle; uniform float uTitleAmt;
  uniform vec3 uTitleInk; uniform vec3 uKnotInk;
  varying vec3 vObj; varying vec3 vObjN;
  float hn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1., 0.), vec2(127.1, 311.7))) * 43758.5453),
          c = fract(sin(dot(i + vec2(0., 1.), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1., 1.), vec2(127.1, 311.7))) * 43758.5453);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }`;
const SHADE = /* glsl */`
  {
    float lit = dot(reflectedLight.directDiffuse, vec3(1.)) / max(dot(diffuseColor.rgb, vec3(1.)), 1e-4);
    // where we are on the surface itself, in the pixels it has at rest: what is drawn on the book stays on the book as it turns
    vec3 an = abs(vObjN);
    vec2 px = (an.z >= an.x && an.z >= an.y ? vObj.xy : (an.x >= an.y ? vObj.zy : vObj.xz)) * uUnit;
    float band = smoothstep(.04, .8, lit);                                           // a plain gradient from the shadow to the light
    vec3 col = diffuseColor.rgb * mix(uShade, vec3(1.), band);
    col *= 1. + uStreak * (hn(vec2(px.x * .012, px.y * .19)) - .5);                 // the streak of the marker
    vec3 V = normalize(vViewPosition), L = normalize(uLampView + vViewPosition), Hh = normalize(L + V);
    float sp = pow(max(dot(normal, Hh), 0.), 46.) * smoothstep(.1, .3, lit);
    #ifdef USE_MAP
      float gold = texture2D(uMask, vMapUv).r * uGold;
      col = mix(col, uHi, gold * smoothstep(.25, .7, pow(max(dot(normal, Hh), 0.), 14.)) * smoothstep(.1, .3, lit) * .85);
    #endif
    #ifdef USE_MAP
      vec4 ti = texture2D(uTitle, vMapUv) * uTitleAmt;                               // the title is written on the leaf itself
      col = mix(col, uTitleInk, ti.r); col = mix(col, uKnotInk, ti.g);
    #endif
    col = mix(col, uHi, smoothstep(.15, .8, sp) * uSpec);
    col *= .965 + .035 * hn(px * 1.3);
    gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)), 1.);
  }`;
// name of the part → how it is painted
const LOOK = {
  leather: { color: '#74502f', shade: [.50, .44, .40] },
  face: { map: 'cover.webp', normal: 'cover-normal.webp', shade: [.52, .46, .42], gold: 1 },
  turnin: { color: '#5f4127', shade: [.5, .44, .4] },
  gilt: { color: '#cfa85f', shade: [.55, .47, .38], spec: .9, hi: '#f6e7bd' },
  boss: { color: '#93452a', shade: [.5, .42, .38], spec: 1, hi: '#f0c9a8' },
  edge: { color: '#e2d3b0', shade: [.66, .6, .52], streak: .05 },
  leaf: { map: 'leaf.webp', shade: [.74, .68, .6], streak: .025 },
  vellum: { map: 'pastedown.webp', shade: [.7, .64, .56], streak: .03 },
  ribbon: { color: '#7c3423', shade: [.5, .42, .38] }
};
// the original inks: title and knot in linear light (the surface shader applies gamma), the pen in output colour
const INK = { title: [.016, .009, .005], knot: [.32, .16, 0], pen: [.135, .09, .055] };

function create3D(THREE, GLTFLoader, ctx) {
  const { o, root, geo, onReady, onFail } = ctx;
  const MODEL = o.base + 'models/';
  const canvas = document.createElement('canvas'); canvas.className = 'hb-canvas'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true }); } catch (e) { onFail(e); return null; }
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); onFail(new Error('WebGL2 unavailable')); return null; }
  renderer.setClearColor(0x000000, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 800, 2600);   // a tight range: depth is spent on the book
  const holder = new THREE.Group(); scene.add(holder);
  const lamp = new THREE.SpotLight(0xffffff, Math.PI, 0, rad(24), .85, 0); lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 1.2;
  scene.add(lamp); scene.add(lamp.target);
  const shared = { uPx: { value: 1 }, uLampView: { value: new THREE.Vector3() }, uUnit: { value: 200 },
    uTitleInk: { value: new THREE.Vector3(...INK.title) }, uKnotInk: { value: new THREE.Vector3(...INK.knot) } };
  const tex = new THREE.TextureLoader();
  let pending = 0, book = null, hinge = null, ready = false, queued = false, dead = false;
  const state = { x: 0, y: 0, s: 1, turn: 0, open: 0, title: 1 }, ptr = { x: 0, y: 0 }, want = { x: 0, y: 0 };

  function load(name, srgb) {
    pending++;
    const t = tex.load(MODEL + texName(name, geo), () => { pending--; ask(); reveal(); }, undefined, () => { pending--; reveal(); });
    t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
    return t;
  }
  const mask = load('cover-mask.webp', false);
  // the title on the first leaf, written into the leaf's own surface so the cover hides it and the lamp shades it
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const title = { amt: { value: 1 }, tex: null, cv: document.createElement('canvas') };
  title.cv.width = 800; title.cv.height = 1200; title.tex = new THREE.CanvasTexture(title.cv); title.tex.flipY = false; title.tex.colorSpace = THREE.NoColorSpace; title.tex.anisotropy = 8;
  function writeTitle() {
    if (dead) return;
    const c = title.cv.getContext('2d'), cx = 396, cy = 596;
    c.fillStyle = '#000'; c.fillRect(0, 0, 800, 1200);
    c.fillStyle = '#f00'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (o.titlePage) {                         // a title page: lines set at fixed heights on the 800 x 1200 leaf, in ink, with gilt rules
      const serif = getComputedStyle(root).getPropertyValue('--serif').trim() || 'Georgia, serif';
      const fit = {};                            // lines that share a group (g) share the size of the tightest one
      const fontOf = (L, size) => (L.i ? 'italic ' : '') + (L.w || 400) + ' ' + size + 'px ' + (L.f === 'serif' ? serif : ctx.titleFont());
      const widthOf = (L, size) => { c.font = fontOf(L, size); const gap = L.ls || 0; return [...L.t].reduce((a, ch) => a + c.measureText(ch).width + gap, -gap); };
      for (const L of o.titlePage) if (!L.rule) {
        let size = L.s; while (widthOf(L, size) > 620 && size > 10) size -= 1;   // a long line is set smaller so it stays on the leaf
        const k = L.g || L.t; fit[k] = Math.min(fit[k] || 1e9, size);
      }
      for (const L of o.titlePage) {
        if (L.rule) { c.fillStyle = '#0f0'; c.fillRect(cx - L.len / 2, L.rule - 1.5, L.len, 3); continue; }
        const size = fit[L.g || L.t], gap = L.ls || 0, chars = [...L.t];
        const width = () => widthOf(L, size), font = () => fontOf(L, size);
        c.fillStyle = `rgb(${Math.round(255 * (L.ink || 1))},0,0)`; c.font = font();   // ink below 1 is a softer ink, as the page's subtitle
        if (L.wd && !gap) {                    // a set width (the page's own, which may set the face narrower): fit the line to it
          c.save(); c.translate(cx, L.y); c.scale(L.wd / c.measureText(L.t).width, 1); c.fillText(L.t, 0, 0); c.restore(); continue;
        }
        let x = cx - width() / 2; for (const ch of chars) { const cw = c.measureText(ch).width; c.fillText(ch, x + cw / 2, L.y); x += cw + gap; }
      }
      title.tex.needsUpdate = true; ask(); return;
    }
    const lines = String(o.title || '').split('\n');
    if (lines.length > 1) {                    // a title in several lines (a paper's title): set as written, like the page's own heading
      let size = 64, wide = 0;
      for (;;) {
        c.font = '600 ' + size + 'px ' + ctx.titleFont();
        wide = Math.max(...lines.map(l => c.measureText(l).width));
        if (wide <= 600 || size <= 20) break; size -= 2;
      }
      const lh = size * 1.18, top = cy - lh * (lines.length - 1) / 2;
      lines.forEach((l, i) => c.fillText(l, cx, top + i * lh));
      title.tex.needsUpdate = true; ask(); return;
    }
    const word = lines[0].toUpperCase(), gap = 10;
    let size = 60, w = 0;
    for (;;) {                                 // a longer title is set smaller so it stays on the leaf
      c.font = '700 ' + size + 'px ' + ctx.titleFont();
      w = 0; for (const ch of word) w += c.measureText(ch).width + gap; w -= gap;
      if (w <= 640 || size <= 20) break; size -= 2;
    }
    let x = cx - w / 2; for (const ch of word) { const cw = c.measureText(ch).width; c.fillText(ch, x + cw / 2, cy); x += cw + gap; }
    if (o.knot) {                              // the knot under it: a chain of eight links
      c.strokeStyle = '#0f0'; c.lineWidth = 3;
      for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(cx - 84 + i * 24, cy + 62, 15, 8, 0, 0, Math.PI * 2); c.stroke(); }
    }
    title.tex.needsUpdate = true; ask();
  }
  function material(kind) {
    const L = LOOK[kind] || LOOK.leather;
    // leather both sides: the spine is a single sheet, and from inside (seen past the joint at an angle) it must not vanish
    const m = new THREE.MeshLambertMaterial({ color: L.map ? 0xffffff : L.color, side: kind === 'ribbon' || kind === 'leather' ? THREE.DoubleSide : THREE.FrontSide });
    if (L.map) m.map = load(L.map, true);
    if (kind === 'face' || kind === 'vellum' || kind === 'leaf' || kind === 'turnin') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; }   // a sheet laid on a board always wins over the board
    if (L.normal) { m.normalMap = load(L.normal, false); m.normalScale = new THREE.Vector2(1.6, 1.6); }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, shared, { uShade: { value: new THREE.Vector3(...L.shade) }, uSpec: { value: L.spec || 0 },
        uHi: { value: new THREE.Color(L.hi || '#f1e3c0') }, uMask: { value: mask }, uGold: { value: L.gold || 0 }, uStreak: { value: L.streak === undefined ? .12 : L.streak },
        uTitle: { value: kind === 'leaf' ? title.tex : blank }, uTitleAmt: kind === 'leaf' ? title.amt : { value: 0 } });
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vObj; varying vec3 vObjN;\nvoid main() {\n  vObj = position; vObjN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', HAND + '\nvoid main() {').replace('#include <opaque_fragment>', SHADE)
        .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '');
    };
    return m;
  }

  /* the pen: an outline found from the shapes themselves, then drawn with a line that wanders */
  const rtColor = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  const rtShape = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const shapeMat = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide });   // so the pen sees what the colour pass draws
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tColor: { value: rtColor.texture }, tShape: { value: rtShape.texture }, tDepth: { value: rtShape.depthTexture }, uTexel: { value: new THREE.Vector2() }, uPx: shared.uPx,
      uDebug: { value: +o.debug || 0 }, uPen: { value: new THREE.Vector3(...INK.pen) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tColor, tShape, tDepth; uniform vec2 uTexel; uniform float uPx; uniform float uDebug; uniform vec3 uPen; varying vec2 vUv;
      float hn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1., 0.), vec2(127.1, 311.7))) * 43758.5453),
              c = fract(sin(dot(i + vec2(0., 1.), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1., 1.), vec2(127.1, 311.7))) * 43758.5453);
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
      float lin(float z) { float n = 800., f = 2600.; return n * f / (f - z * (f - n)); }
      void main() {
        vec2 px = vUv / uTexel / uPx;
        vec2 uv = vUv + (vec2(hn(px * .018), hn(px * .018 + 9.)) - .5) * .7 * uTexel * uPx;        // the hand is not steady
        float press = .9 + .2 * hn(px * .012);                                                   // nor its pressure quite even
        vec2 o = uTexel * uPx * .8 * press;
        vec4 n0 = texture2D(tShape, uv + vec2(-o.x, -o.y)), n1 = texture2D(tShape, uv + vec2(o.x, o.y)),
             n2 = texture2D(tShape, uv + vec2(-o.x, o.y)), n3 = texture2D(tShape, uv + vec2(o.x, -o.y));
        float dn = length(n0.rgb - n1.rgb) + length(n2.rgb - n3.rgb);
        // depth is read at whole texels either side of one texel's centre: read off-centre, a steep board gives uneven pairs
        vec2 uc = (floor(uv / uTexel) + .5) * uTexel, od = uTexel * max(1., floor(uPx * .8 + .5));
        float d0 = lin(texture2D(tDepth, uc + vec2(-od.x, -od.y)).r), d1 = lin(texture2D(tDepth, uc + vec2(od.x, od.y)).r),
              d2 = lin(texture2D(tDepth, uc + vec2(-od.x, od.y)).r), d3 = lin(texture2D(tDepth, uc + vec2(od.x, -od.y)).r);
        // a step in depth, not a slope: a board seen nearly edge-on is steep all over, and must not fill with ink
        float dc = lin(texture2D(tDepth, uc).r);
        float dd = (abs(d0 + d1 - 2. * dc) + abs(d2 + d3 - 2. * dc)) / uPx;
        vec2 w = o * 2.1;                                                                         // the outside line is the heavy one
        float da = abs(texture2D(tShape, uv + vec2(-w.x, 0.)).a - texture2D(tShape, uv + vec2(w.x, 0.)).a) + abs(texture2D(tShape, uv + vec2(0., -w.y)).a - texture2D(tShape, uv + vec2(0., w.y)).a);
        float e = clamp(smoothstep(.34, .8, dn) + smoothstep(1.6, 4., dd) + smoothstep(.2, .7, da), 0., 1.);
        vec4 c = texture2D(tColor, vUv);
        float a = max(c.a, e);
        vec3 rgb = mix(c.rgb, uPen, e);
        gl_FragColor = vec4(rgb * a, a);
        if (uDebug == 1.) gl_FragColor = vec4(texture2D(tShape, vUv).rgb, 1.);                    // debug 1: the shapes the pen follows
        if (uDebug == 2.) gl_FragColor = vec4(smoothstep(.34, .8, dn), smoothstep(1.6, 4., dd), smoothstep(.2, .7, da), 1.);   // 2: which test drew each line
        if (uDebug == 3.) gl_FragColor = vec4(c.rgb, 1.);                                         // 3: the washes without the pen
      }`,
    depthTest: false, depthWrite: false, transparent: true }));
  const post = new THREE.Scene(); post.add(quad); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // inks from CSS variables, if the page sets them
  function colors() {
    const cs = getComputedStyle(root), lin = v => v.map(c => Math.pow(c, 2.2));
    const t = cssColor(cs.getPropertyValue('--hb-title-ink')), k = cssColor(cs.getPropertyValue('--hb-knot-ink')), p = cssColor(cs.getPropertyValue('--hb-pen'));
    shared.uTitleInk.value.set(...(t ? lin(t) : INK.title)); shared.uKnotInk.value.set(...(k ? lin(k) : INK.knot));
    quad.material.uniforms.uPen.value.set(...(p || INK.pen));
    ask();
  }

  /* the medallion slot, laid on the cover in perspective */
  const stage = el('div', 'hb-stage');
  const onCover = el('div', 'hb-on-cover'); onCover.hidden = true;
  function homography(node, w, h, q) {
    // the matrix that carries the rectangle (0,0)-(w,h) onto the four points q (top-left, top-right, bottom-right, bottom-left)
    const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
    node.style.transform = 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1].map(v => +v.toFixed(6)).join(',') + ')';
  }
  const v3 = new THREE.Vector3();
  function project(node, pts) {
    return pts.map(p => { v3.set(p[0], p[1], p[2]); node.localToWorld(v3); v3.project(camera); return [(v3.x * .5 + .5) * size.w, (-v3.y * .5 + .5) * size.h]; });
  }

  const size = { w: 1, h: 1, dpr: 1, k: 1 };
  function layout() {
    if (dead) return;
    size.w = Math.max(1, Math.round(geo.cw)); size.h = Math.max(1, Math.round(geo.ch));
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (size.w * size.h * dpr * dpr > 5.2e6 && dpr > 1) dpr -= .25;
    size.dpr = dpr; size.k = geo.k;
    renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false);
    canvas.style.width = size.w + 'px'; canvas.style.height = size.h + 'px';
    rtColor.setSize(size.w * dpr, size.h * dpr); rtShape.setSize(size.w * dpr, size.h * dpr);
    quad.material.uniforms.uTexel.value.set(1 / (size.w * dpr), 1 / (size.h * dpr)); shared.uPx.value = dpr; shared.uUnit.value = size.k;
    // one unit of the scene is one CSS pixel on the plane the book stands in, seen from 1700 px away
    const d = 1700; camera.fov = 2 * Math.atan(size.h / 2 / d) * 180 / Math.PI; camera.aspect = size.w / size.h; camera.position.set(0, 0, d); camera.updateProjectionMatrix();
    ask();
  }
  // put the model where the pose says (also used by leafQuad, so it is exact between frames)
  function place() {
    const tilt = 1 - state.turn, bh = size.k * META.H;
    title.amt.value = state.title;
    holder.position.set(geo.cx + state.x - size.w / 2, -(geo.cy + state.y - size.h / 2), 0);
    holder.scale.setScalar(size.k * state.s);
    book.rotation.set(rad(META.pitch) * tilt - ptr.y * .05 * tilt, rad(META.yaw) * tilt + ptr.x * .07 * tilt, 0);
    hinge.rotation.y = -rad(META.open) * state.open;
    // the lamp stands above and to the left of the book and leans a little toward the reader's hand
    lamp.position.set(holder.position.x - bh * .95 + ptr.x * bh * .12, holder.position.y + bh * .9 - ptr.y * bh * .08, bh * 1.75 * state.s);
    const wide = state.open * state.open;                                  // open, the lamp is drawn back to light the whole spread
    lamp.position.x -= bh * .25 * wide * state.s; lamp.position.z += bh * .6 * wide * state.s;
    lamp.target.position.set(holder.position.x - bh * (.08 + .34 * wide) * state.s, holder.position.y + bh * .12 * state.s * (1 - wide), 0);
    lamp.shadow.camera.near = bh * .5; lamp.shadow.camera.far = bh * 7 * state.s; lamp.angle = rad(25 + 13 * wide); lamp.shadow.camera.updateProjectionMatrix();
    scene.updateMatrixWorld(true);
  }
  function draw() {
    queued = false; if (!ready || dead) return;
    ptr.x += (want.x - ptr.x) * .09; ptr.y += (want.y - ptr.y) * .09;
    if (Math.abs(want.x - ptr.x) + Math.abs(want.y - ptr.y) > .003) ask();
    place();
    shared.uLampView.value.copy(lamp.position).applyMatrix4(camera.matrixWorldInverse);
    renderer.setRenderTarget(rtColor); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = shapeMat; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rtShape); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = true;
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(post, postCam);
    const shut = state.open * META.open < 84;
    if (ctx.medal) { onCover.hidden = !shut; if (shut) homography(onCover, 400, 600, project(hinge, META.face)); }
    ctx.drawn();
  }
  function ask() { if (!queued && !dead) { queued = true; requestAnimationFrame(draw); } }
  // the book is shown once it is whole (model and every texture), never a bare model first
  let shown = false;
  function reveal() {
    if (shown || !ready || pending > 0 || dead) return;
    shown = true; draw();
    requestAnimationFrame(() => { stage.classList.add('hb-in'); onReady(); });
  }
  function onPointer(e) {
    if (state.turn > .98) return;
    want.x = (e.clientX / window.innerWidth - .5) * 2; want.y = (e.clientY / window.innerHeight - .5) * 2; ask();
  }
  const tilting = o.pointerTilt && !ctx.reduce && window.matchMedia('(hover: hover)').matches;

  new GLTFLoader().load(MODEL + 'harley-book.glb', g => {
    if (dead) return;
    book = g.scene.getObjectByName('book'); hinge = g.scene.getObjectByName('hinge');
    if (!book || !hinge) { onFail(new Error('model is missing its book or hinge')); return; }
    book.rotation.order = 'YXZ';
    /* the model's spine ends at x = -0.03 and its front board's joint starts at 0, with nothing between: face-on, the page
       showed through that slot. A strip of leather lining behind the joint closes it (a crease face-on, the gutter open).
       In the model's own units, under the same offset as its other static parts; remove once scene.py builds it. */
    const lining = new THREE.Mesh(new THREE.BoxGeometry(.065, 3.09, .468), null);
    lining.name = 'S_turnin'; lining.position.set(-1 - .0025, -1.5 + 1.5, -.006);   // x -0.035..0.03, y -0.045..3.045, z -0.24..0.228
    book.add(lining);
    g.scene.traverse(n => { if (n.isMesh) { const kind = n.name.replace(/^[SF]_/, ''); n.material = material(kind); n.castShadow = n.name[0] === 'F'; n.receiveShadow = kind !== 'vellum' && kind !== 'turnin' && kind !== 'ribbon'; } });
    holder.add(g.scene);
    stage.appendChild(canvas); stage.appendChild(onCover); root.appendChild(stage);
    if (ctx.medal) { ctx.medal.parentNode && ctx.medal.parentNode.removeChild(ctx.medal); onCover.appendChild(ctx.medal); }
    writeTitle(); colors();
    if (document.fonts && document.fonts.load) document.fonts.load('700 60px ' + ctx.titleFont()).then(writeTitle, () => {});
    ready = true; layout();
    if (tilting) window.addEventListener('pointermove', onPointer, { passive: true });
    reveal();
  }, undefined, e => onFail(e || new Error('model failed to load')));

  return {
    state, layout, redraw: ask, writeTitle, colors,
    pose(p) { Object.assign(state, p); ask(); },
    get ready() { return ready; },
    leafQuad() {
      if (!ready) return null;
      place();
      return project(book, META.leaf);
    },
    destroy() {
      dead = true; window.removeEventListener('pointermove', onPointer);
      scene.traverse(n => { if (n.isMesh) { n.geometry.dispose(); const m = n.material; ['map', 'normalMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); } });
      [mask, title.tex, blank].forEach(t => t.dispose()); rtColor.dispose(); rtShape.dispose(); shapeMat.dispose(); quad.geometry.dispose(); quad.material.dispose();
      renderer.dispose(); stage.remove();
    }
  };
}

/* ---------------- mount ---------------- */
const DEFAULTS = {
  title: 'HARLEY',        // the word written on the first leaf; a title with line breaks (\n) is set in lines, as written
  knot: true,             // the knot rule under the title
  titlePage: null,        // or a title page: [{ t, y, s, w, ls, i, f: 'serif' } | { rule: y, len }], in px on an 800 x 1200 leaf
  fadeTitle: true,        // the title fades as the leaf grows, so the page can take over from the blank leaf
  titleFade: [.7, .88],   // the progress over which it fades
  medallionEl: null,      // an element to set into the cover's medallion (shown while the cover is shut)
  webgl: 'auto',          // 'auto' | false: false forces the page-element book
  reduceMotion: null,     // null: follow prefers-reduced-motion; true/false to force
  pointerTilt: true,      // the closed book leans a little toward the pointer
  height: .7,             // the closed book's height as a share of the container's height ...
  maxWidth: 500,          // ... but never wider than this (px, page-element book) ...
  maxShare: .78,          // ... nor than this share of the container's width
  rest: { x: 0, y: 0 },   // where the closed book rests, offset from the container's centre as a share of its size
  label: '',              // if set, the book is announced as an image with this label; otherwise it is hidden from assistive tech
  base: BASE,             // URL of the kit/book/ folder (models/, vendor/, harley-book.css)
  css: true,              // inject harley-book.css
  timeout: 8000,          // ms to wait for the 3D book before showing the page-element book
  debug: 0                // 1-3: the 3D pen's debug views
};

function mount(container, options) {
  if (!container) throw new Error('HarleyBook.mount: no container');
  const o = Object.assign({}, DEFAULTS, options || {});
  o.rest = Object.assign({ x: 0, y: 0 }, o.rest || {});
  if (!/\/$/.test(o.base)) o.base += '/';
  if (o.css) injectCss(o.base);
  const reduce = o.reduceMotion == null ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : !!o.reduceMotion;
  const uid = ++uidN;
  if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
  const want3d = o.webgl !== false && hasWebGL2();
  // hidden from its first style pass: added later, the class would fade the page-element book out in view
  const root = el('div', 'hb-root' + (reduce ? ' hb-fade' : '') + (want3d ? ' hb-wait' : ''), container);
  if (o.label) { root.setAttribute('role', 'img'); root.setAttribute('aria-label', o.label); }
  else if (!o.medallionEl) root.setAttribute('aria-hidden', 'true');
  const D = buildDomBook(root, o, uid);
  const titleFont = () => (getComputedStyle(root).getPropertyValue('--hb-title-font').trim() || '"Cinzel", "Trajan Pro", serif');

  const geo = { cw: 1, ch: 1, k: 1, sw: 1, sh: 1, cx: 0, cy: 0, tx: 0, ty: 0, S: 1 };
  function measure() {
    geo.cw = container.clientWidth; geo.ch = container.clientHeight;
    geo.k = Math.max(1, Math.min(geo.ch * o.height / META.H, o.maxWidth / (META.W * SLOT), geo.cw * o.maxShare / (META.W * SLOT)));
    geo.sw = geo.k * META.W * SLOT; geo.sh = geo.sw * 1.5;
    geo.cx = geo.cw / 2 + o.rest.x * geo.cw; geo.cy = geo.ch / 2 + o.rest.y * geo.ch;
    geo.tx = geo.cw / 2 - geo.cx; geo.ty = geo.ch / 2 - geo.cy;
    // the scale at which the leaf has filled the container
    geo.S = 1.12 * Math.max(geo.cw / (geo.sw * .96), geo.ch / (geo.sh * .96));
    const b = D.book.style;
    b.width = geo.sw + 'px'; b.left = (geo.cx - geo.sw / 2) + 'px'; b.top = (geo.cy - geo.sh / 2) + 'px';
    D.book.style.setProperty('--hb-u', (geo.sw / 100) + 'px');
    D.dom.style.perspectiveOrigin = geo.cx + 'px ' + geo.cy + 'px';
  }

  let mode = 'dom', three = null, progress = 0, norm = { turn: 0, open: 0, grow: 0, title: 1 }, shownStep = null, fadeT = 0, destroyed = false;
  const fromProgress = p => ({ turn: ease(p / .3), open: ease((p - .26) / .4), grow: ease((p - .66) / .34), title: o.fadeTitle ? 1 - clamp((p - o.titleFade[0]) / (o.titleFade[1] - o.titleFade[0])) : 1 });
  function px(n) {           // normalized pose → offsets and scale in this container
    const x = geo.tx * n.turn + geo.sw * .5 * n.open * (1 - n.grow), y = geo.ty * n.turn, s = 1 + (geo.S - 1) * n.grow * n.grow;
    return { x, y, s, turn: n.turn, open: n.open, title: n.title };
  }
  function emit() { container.dispatchEvent(new CustomEvent('harleybook:pose', { detail: { progress, pose: Object.assign({}, norm), mode, leaf: api.leafRect() } })); }
  function render() {
    const q = px(norm);
    if (mode === '3d') { three.pose(q); return; }            // emits once drawn
    D.book.style.transform = 'translate3d(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px,0) scale(' + q.s.toFixed(4) + ') rotateY(' + (-21 * (1 - q.turn)).toFixed(2) + 'deg) rotateX(' + (4 * (1 - q.turn)).toFixed(2) + 'deg)';
    D.front.style.transform = 'rotateY(' + (-166 * q.open).toFixed(2) + 'deg)';
    D.titleB.parentNode.style.opacity = q.title.toFixed(3);
    emit();
  }
  function setNorm(n) {
    norm = Object.assign({}, norm, n);
    ['turn', 'open', 'grow', 'title'].forEach(k => { norm[k] = clamp(+norm[k] || 0); });
    render();
  }

  const api = {
    get mode() { return mode; },
    get progress() { return progress; },
    get reducedMotion() { return reduce; },
    element: root,
    /* p in 0..1: 0 closed at rest, ~0.3 facing the reader, ~0.66 cover open, 1 the leaf fills the container */
    setProgress(p) {
      progress = clamp(+p || 0);
      if (!reduce) { setNorm(fromProgress(progress)); return; }
      // reduced motion: two still states, crossfaded
      const step = progress < .5 ? 0 : 1;
      if (step === shownStep) return;
      const first = shownStep === null; shownStep = step;
      if (first) { setNorm(fromProgress(step)); return; }
      clearTimeout(fadeT); root.classList.add('hb-out');
      fadeT = setTimeout(() => { setNorm(fromProgress(shownStep)); requestAnimationFrame(() => root.classList.remove('hb-out')); }, 350);
    },
    /* direct control: { turn, open, grow, title }, each 0..1 */
    pose(n) { setNorm(n || {}); },
    /* where the first leaf is on screen (viewport px): { left, top, right, bottom, width, height, quad } */
    leafRect() {
      const cr = container.getBoundingClientRect();
      let quad;
      if (mode === '3d' && three && three.ready) quad = three.leafQuad().map(p => [p[0] + cr.left, p[1] + cr.top]);
      else {
        const r = D.leaf.getBoundingClientRect();
        quad = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]];
      }
      const xs = quad.map(p => p[0]), ys = quad.map(p => p[1]);
      const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
      return { left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top, quad };
    },
    setTitle(t) { o.title = t; D.titleB.textContent = t; if (three) three.writeTitle(); },
    setTitlePage(spec) { o.titlePage = spec; layTitlePage(D.titleB.parentNode, D.titleB, spec); if (three) three.writeTitle(); },
    /* re-read the CSS variables (after a theme change, say) and re-lay out */
    refresh() { measure(); if (three) { three.layout(); three.colors(); three.writeTitle(); } render(); },
    destroy() {
      destroyed = true; clearTimeout(fadeT); ro && ro.disconnect(); window.removeEventListener('resize', onResize);
      if (three) three.destroy(); root.remove();
    },
    ready: null
  };

  measure();
  let resolveReady; api.ready = new Promise(r => { resolveReady = r; });
  const showDom = () => { root.classList.remove('hb-wait'); };
  if (want3d) {
    warm(o.base, geo);
    const giveUp = setTimeout(() => { if (mode !== '3d') { showDom(); resolveReady({ mode: 'dom', reason: 'timeout' }); } }, o.timeout);
    const fail = e => { clearTimeout(giveUp); if (destroyed) return; if (three) { try { three.destroy(); } catch (x) { /* already gone */ } three = null; } showDom(); resolveReady({ mode: 'dom', reason: String(e && e.message || e) }); };
    Promise.all([import(o.base + 'vendor/three.module.min.js'), import(o.base + 'vendor/GLTFLoader.js')]).then(([THREE, G]) => {
      if (destroyed) return;
      three = create3D(THREE, G.GLTFLoader, {
        o, root, geo, reduce, titleFont, medal: D.medal,
        drawn: () => { if (mode === '3d') emit(); },
        onFail: fail,
        onReady: () => {
          if (destroyed) return;
          clearTimeout(giveUp); mode = '3d'; D.dom.hidden = true; root.classList.remove('hb-wait');
          render(); resolveReady({ mode: '3d' });
        }
      });
      if (three) three.pose(px(norm));
    }, fail);
  } else resolveReady({ mode: 'dom', reason: o.webgl === false ? 'disabled' : 'no WebGL2' });

  function onResize() { measure(); if (three) three.layout(); render(); }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(onResize) : null;
  if (ro) ro.observe(container); else window.addEventListener('resize', onResize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!destroyed && three) three.writeTitle(); });
  api.setProgress(0);
  return api;
}

/* ---------------- an optional scroll driver ----------------
   Maps the scroll through rangeEl to progress: 0 when rangeEl's top reaches the top of the window, 1 when its
   bottom reaches the bottom. Typically rangeEl is a tall wrapper holding a sticky, window-high container. Scrubbed
   (eased over real time, never latched), so it runs backwards exactly as it runs forwards. It never trails the page:
   once the reader is past rangeEl it is at its end at once. */
function scrollDriver(book, rangeEl, opts) {
  opts = opts || {};
  const tau = book.reducedMotion ? 0 : (opts.smoothing == null ? .12 : opts.smoothing);   // seconds
  const map = opts.map || (p => p);
  let target = 0, cur = 0, raf = 0, last = 0, dead = false;
  function read() {
    const r = rangeEl.getBoundingClientRect(), span = Math.max(1, r.height - window.innerHeight);
    target = clamp(-r.top / span);
  }
  function frame(now) {
    raf = 0; if (dead) return;
    const dt = last ? Math.min(1, (now - last) / 1000) : 1 / 60; last = now;   // real time, however slow the frames
    const d = target - cur;
    const t = target >= 1 ? 0 : tau;   // past the range the book is at its end at once, never trailing the page
    cur = !t || Math.abs(d) < .0004 ? target : cur + d * (1 - Math.exp(-dt / t));
    book.setProgress(map(cur));
    if (cur !== target) raf = requestAnimationFrame(frame); else last = 0;
  }
  function update() {
    read();
    if (target >= 1 && cur < 1) { cur = target; book.setProgress(map(cur)); }   // in this same event, before the page paints a frame
    if (!raf) raf = requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  read(); cur = target; book.setProgress(map(cur));
  return {
    update,
    get progress() { return cur; },
    destroy() { dead = true; window.removeEventListener('scroll', update); window.removeEventListener('resize', update); if (raf) cancelAnimationFrame(raf); }
  };
}

export const HarleyBook = { mount, scrollDriver, DEFAULTS };
export default HarleyBook;
if (typeof window !== 'undefined') window.HarleyBook = HarleyBook;
