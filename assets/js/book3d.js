/* HARLEY: the book, drawn live. The model and its textures are made in Blender (tools/book); this draws them the way the
   rest of the page is drawn: a few flat tones under one lamp, hatching where a surface turns from the light, a pen line
   that wanders, all in brown ink. The reader's own rings stay real page elements, laid on the medallion in perspective.

   story.js builds the book out of page elements first; that stays as the fallback when WebGL or the model is missing.
   When this is ready it takes the drawing over: story.js then calls pose() instead of turning the page elements. */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const U = window.HARLEY_UI;
const fig = document.querySelector('.rings-figure'), slot = fig && fig.querySelector('.book'), hero = document.querySelector('.hero');
const MODEL = 'assets/models/';
const META = { W: 2, H: 3, D: 0.6, yaw: -27, pitch: 6, open: 168,
  face: [[0, 3, 0.0306], [2, 3, 0.0306], [2, 0, 0.0306], [0, 0, 0.0306]],
  leaf: [[-0.97, 1.465, 0.244], [0.95, 1.465, 0.244], [0.95, -1.465, 0.244], [-0.97, -1.465, 0.244]] };
const rad = d => d * Math.PI / 180;

/* ---- what every surface shares: the lamp's light reduced to three tones, ruled hatching in the dark ones ---- */
const HAND = /* glsl */`
  uniform vec3 uShade; uniform float uHatch; uniform float uSpec; uniform vec3 uHi; uniform float uPx; uniform vec3 uLampView;
  uniform sampler2D uMask; uniform float uGold; uniform float uStreak; uniform float uUnit; uniform sampler2D uTitle; uniform float uTitleAmt;
  varying vec3 vObj; varying vec3 vObjN;
  float hn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453), b = fract(sin(dot(i + vec2(1., 0.), vec2(127.1, 311.7))) * 43758.5453),
          c = fract(sin(dot(i + vec2(0., 1.), vec2(127.1, 311.7))) * 43758.5453), d = fract(sin(dot(i + vec2(1., 1.), vec2(127.1, 311.7))) * 43758.5453);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
  // hand-ruled lines: they swell, thin and break, and no two are quite parallel
  float ruled(vec2 p, float ang, float pitch) {
    float c = cos(ang), s = sin(ang); vec2 r = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
    float row = floor(r.y / pitch), v = r.y + sin(r.x * .045 + row * 1.7) * 1.1 + (hn(vec2(row, 3.)) - .5) * 1.6;
    float f = abs(fract(v / pitch) - .5) * pitch;
    float press = .5 + .5 * sin(r.x * .07 + row * 2.3) * sin(r.x * .023 + row * .9);
    float w = (.45 + .75 * press) * step(.12, press);
    return 1. - smoothstep(w - .55, w + .55, f);
  }`;
const SHADE = /* glsl */`
  {
    float lit = dot(reflectedLight.directDiffuse, vec3(1.)) / max(dot(diffuseColor.rgb, vec3(1.)), 1e-4);
    // where we are on the surface itself, in the pixels it has at rest: what is drawn on the book stays on the book as it turns
    vec3 an = abs(vObjN);
    vec2 px = (an.z >= an.x && an.z >= an.y ? vObj.xy : (an.x >= an.y ? vObj.zy : vObj.xz)) * uUnit;
    float t = lit + (hn(px * .05) - .5) * .022;                                      // the edge of a tone wanders a little; it never makes patches
    float band = .5 * smoothstep(.20, .23, t) + .5 * smoothstep(.52, .55, t);
    vec3 col = diffuseColor.rgb * mix(uShade, vec3(1.), band);
    col *= 1. + uStreak * (hn(vec2(px.x * .012, px.y * .19)) - .5);                 // the streak of the marker
    vec3 V = normalize(vViewPosition), L = normalize(uLampView + vViewPosition), Hh = normalize(L + V);
    float sp = pow(max(dot(normal, Hh), 0.), 46.) * step(.2, lit);
    #ifdef USE_MAP
      float gold = texture2D(uMask, vMapUv).r * uGold;
      col = mix(col, uHi, gold * step(.42, pow(max(dot(normal, Hh), 0.), 14.) + (hn(px * .6) - .5) * .25) * step(.2, lit) * .85);
    #endif
    #ifdef USE_MAP
      vec4 ti = texture2D(uTitle, vMapUv) * uTitleAmt;                               // the title is written on the leaf itself
      col = mix(col, vec3(.016, .009, .005), ti.r); col = mix(col, vec3(.32, .16, .0), ti.g);
    #endif
    col = mix(col, uHi, step(.5, sp) * uSpec);
    vec3 ink = vec3(.016, .008, .004);
    float k = ruled(px, -.91, 6.4) * (1. - smoothstep(.48, .56, t)) * .78;
    k = max(k, ruled(px, .66, 7.) * (1. - smoothstep(.17, .24, t)) * .85);
    col = mix(col, ink, k * uHatch);
    col *= .965 + .035 * hn(px * 1.3);
    gl_FragColor = vec4(pow(max(col, 0.), vec3(1. / 2.2)), 1.);
  }`;
const umber = n => new THREE.Vector3(n[0], n[1], n[2]);
// name of the part → how it is painted
const LOOK = {
  leather: { color: '#74502f', shade: [.50, .44, .40], hatch: .8 },
  face: { map: 'cover.webp', normal: 'cover-normal.webp', shade: [.52, .46, .42], hatch: .8, gold: 1 },
  turnin: { color: '#5f4127', shade: [.5, .44, .4], hatch: .8 },
  gilt: { color: '#cfa85f', shade: [.55, .47, .38], hatch: .95, spec: .9, hi: '#f6e7bd' },
  boss: { color: '#93452a', shade: [.5, .42, .38], hatch: .7, spec: 1, hi: '#f0c9a8' },
  edge: { color: '#e2d3b0', shade: [.66, .6, .52], hatch: 1, streak: .05 },
  leaf: { map: 'leaf.webp', shade: [.74, .68, .6], hatch: .9, streak: .025 },
  vellum: { map: 'pastedown.webp', shade: [.7, .64, .56], hatch: .9, streak: .03 },
  ribbon: { color: '#7c3423', shade: [.5, .42, .38], hatch: .8 }
};

function start() {
  const wait = () => document.documentElement.classList.remove('book-wait');
  if (!U || !fig || !slot || !hero) return wait();
  const canvas = document.createElement('canvas'); canvas.className = 'book3d'; canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true }); } catch (e) { return wait(); }
  if (!renderer.capabilities.isWebGL2) return wait();
  renderer.setClearColor(0x000000, 0); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 800, 2600);      // a tight range: depth is spent on the book, not on empty air
  const holder = new THREE.Group(); scene.add(holder);
  const lamp = new THREE.SpotLight(0xffffff, Math.PI, 0, rad(24), .85, 0); lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 1.2;
  scene.add(lamp); scene.add(lamp.target);
  const shared = { uPx: { value: 1 }, uLampView: { value: new THREE.Vector3() }, uUnit: { value: 200 } };
  const tex = new THREE.TextureLoader();
  let pending = 0, book = null, hinge = null, ready = false, queued = false;
  const state = { x: 0, y: 0, s: 1, turn: 0, open: 0 }, ptr = { x: 0, y: 0 }, want = { x: 0, y: 0 };

  function load(name, srgb) {
    pending++;
    const t = tex.load(MODEL + name + '?v=1', () => { pending--; ask(); reveal(); }, undefined, () => { pending--; reveal(); });
    t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
    return t;
  }
  const mask = load('cover-mask.webp', false);
  // the wordmark on the first leaf, written into the leaf's own surface so the cover hides it and the lamp shades it
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
  const title = { amt: { value: 1 }, tex: null, cv: document.createElement('canvas') };
  title.cv.width = 800; title.cv.height = 1200; title.tex = new THREE.CanvasTexture(title.cv); title.tex.flipY = false; title.tex.colorSpace = THREE.NoColorSpace; title.tex.anisotropy = 8;
  function writeTitle() {
    const c = title.cv.getContext('2d'), cx = 396, cy = 596;
    c.fillStyle = '#000'; c.fillRect(0, 0, 800, 1200);
    c.fillStyle = '#f00'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 60px Cinzel, "Trajan Pro", serif';
    const word = 'HARLEY', gap = 10; let w = 0; for (const ch of word) w += c.measureText(ch).width + gap; w -= gap;
    let x = cx - w / 2; for (const ch of word) { const cw = c.measureText(ch).width; c.fillText(ch, x + cw / 2, cy); x += cw + gap; }
    c.strokeStyle = '#0f0'; c.lineWidth = 3;                                  // the knot under it: a chain of eight links
    for (let i = 0; i < 8; i++) { c.beginPath(); c.ellipse(cx - 84 + i * 24, cy + 62, 15, 8, 0, 0, Math.PI * 2); c.stroke(); }
    title.tex.needsUpdate = true; ask();
  }
  function material(kind) {
    const L = LOOK[kind] || LOOK.leather;
    const m = new THREE.MeshLambertMaterial({ color: L.map ? 0xffffff : L.color, side: kind === 'ribbon' ? THREE.DoubleSide : THREE.FrontSide });
    if (L.map) m.map = load(L.map, true);
    if (kind === 'face' || kind === 'vellum' || kind === 'leaf' || kind === 'turnin') { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -6; }   // a sheet laid on a board always wins over the board
    if (L.normal) { m.normalMap = load(L.normal, false); m.normalScale = new THREE.Vector2(1.6, 1.6); }
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, shared, { uShade: { value: umber(L.shade) }, uHatch: { value: L.hatch }, uSpec: { value: L.spec || 0 },
        uHi: { value: new THREE.Color(L.hi || '#f1e3c0') }, uMask: { value: mask }, uGold: { value: L.gold || 0 }, uStreak: { value: L.streak === undefined ? .12 : L.streak },
        uTitle: { value: kind === 'leaf' ? title.tex : blank }, uTitleAmt: kind === 'leaf' ? title.amt : { value: 0 } });
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vObj; varying vec3 vObjN;\nvoid main() {\n  vObj = position; vObjN = normal;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', HAND + '\nvoid main() {').replace('#include <opaque_fragment>', SHADE)
        .replace('#include <tonemapping_fragment>', '').replace('#include <colorspace_fragment>', '');
    };
    return m;
  }

  /* ---- the pen: an outline found from the shapes themselves, then drawn with a line that wanders ---- */
  const rtColor = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
  const rtShape = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) });
  const shapeMat = new THREE.MeshNormalMaterial();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { tColor: { value: rtColor.texture }, tShape: { value: rtShape.texture }, tDepth: { value: rtShape.depthTexture }, uTexel: { value: new THREE.Vector2() }, uPx: shared.uPx, uDebug: { value: +(new URLSearchParams(location.search).get('bookdebug') || 0) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */`
      uniform sampler2D tColor, tShape, tDepth; uniform vec2 uTexel; uniform float uPx; uniform float uDebug; varying vec2 vUv;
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
        // and the difference shows up as blots of ink where the hand's wander happens to fall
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
        vec3 ink = vec3(.135, .09, .055);
        float a = max(c.a, e);
        vec3 rgb = mix(c.rgb, ink, e);
        gl_FragColor = vec4(rgb * a, a);
        if (uDebug == 1.) gl_FragColor = vec4(texture2D(tShape, vUv).rgb, 1.);                    // ?bookdebug=1: the shapes the pen follows
        if (uDebug == 2.) gl_FragColor = vec4(smoothstep(.34, .8, dn), smoothstep(1.6, 4., dd), smoothstep(.2, .7, da), 1.);   // 2: which test drew each line
        if (uDebug == 3.) gl_FragColor = vec4(c.rgb, 1.);                                         // 3: the washes without the pen
      }`,
    depthTest: false, depthWrite: false, transparent: true }));
  const post = new THREE.Scene(); post.add(quad); const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  /* ---- the reader's rings and the eight links, laid on the cover; the title, laid on the first leaf ---- */
  const faceEl = slot.querySelector('.book-face'), titleEl = slot.querySelector('.book-leaf-title');
  const stage = document.createElement('div'); stage.className = 'book-stage';
  const onCover = document.createElement('div'); onCover.className = 'on-cover';
  const onLeaf = document.createElement('div'); onLeaf.className = 'on-leaf'; onLeaf.setAttribute('aria-hidden', 'true');
  function homography(el, w, h, q) {
    // the matrix that carries the rectangle (0,0)-(w,h) onto the four points q (top-left, top-right, bottom-right, bottom-left)
    const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
    const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
    const den = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, c = x0, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3, f = y0;
    el.style.transform = 'matrix3d(' + [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, c, f, 0, 1].map(v => +v.toFixed(6)).join(',') + ')';
  }
  const v3 = new THREE.Vector3();
  function project(node, pts) {
    return pts.map(p => { v3.set(p[0], p[1], p[2]); node.localToWorld(v3); v3.project(camera); return [(v3.x * .5 + .5) * size.w, (-v3.y * .5 + .5) * size.h]; });
  }

  const size = { w: 1, h: 1, dpr: 1, k: 1, cx: 0, cy: 0 };
  function layout() {
    // the stage spans the window's width (the hero is narrower on a wide screen, and the open book grows past it)
    const hr = hero.getBoundingClientRect(), sr = slot.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    stage.style.left = (-hr.left) + 'px'; stage.style.width = vw + 'px'; stage.style.height = hr.height + 'px';
    size.w = Math.max(1, vw); size.h = Math.max(1, Math.round(hr.height));
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    while (size.w * size.h * dpr * dpr > 5.2e6 && dpr > 1) dpr -= .25;
    size.dpr = dpr; size.k = sr.width / (META.W * 1.13); size.cx = sr.left + sr.width / 2; size.cy = sr.top - hr.top + sr.height / 2;
    renderer.setPixelRatio(dpr); renderer.setSize(size.w, size.h, false);
    canvas.style.width = size.w + 'px'; canvas.style.height = size.h + 'px';
    rtColor.setSize(size.w * dpr, size.h * dpr); rtShape.setSize(size.w * dpr, size.h * dpr);
    quad.material.uniforms.uTexel.value.set(1 / (size.w * dpr), 1 / (size.h * dpr)); shared.uPx.value = dpr; shared.uUnit.value = size.k;
    // one unit of the scene is one CSS pixel on the plane the book stands in, seen from 1700 px away (as the page's own perspective was)
    const d = 1700; camera.fov = 2 * Math.atan(size.h / 2 / d) * 180 / Math.PI; camera.aspect = size.w / size.h; camera.position.set(0, 0, d); camera.updateProjectionMatrix();
    ask();
  }
  function draw() {
    queued = false; if (!ready) return;
    ptr.x += (want.x - ptr.x) * .09; ptr.y += (want.y - ptr.y) * .09;
    if (Math.abs(want.x - ptr.x) + Math.abs(want.y - ptr.y) > .003) ask();
    const tilt = 1 - state.turn, bh = size.k * META.H;
    title.amt.value = state.title === undefined ? 1 : state.title;
    holder.position.set(size.cx + state.x - size.w / 2, -(size.cy + state.y - size.h / 2), 0);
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
    shared.uLampView.value.copy(lamp.position).applyMatrix4(camera.matrixWorldInverse);
    renderer.setRenderTarget(rtColor); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = shapeMat; renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(rtShape); renderer.clear(); renderer.render(scene, camera);
    scene.overrideMaterial = null; renderer.shadowMap.autoUpdate = true;
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(post, postCam);
    const shut = state.open * META.open < 84;
    onCover.hidden = !shut; if (shut) homography(onCover, 400, 600, project(hinge, META.face));
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  // The page holds the book back until this one is whole (model and every texture), then lets it in once: no old book first,
  // no bare model. If it cannot be drawn, the page-element book is shown instead.
  let shown = false;
  function reveal() {
    if (shown || !ready || pending > 0) return;
    shown = true; draw();
    requestAnimationFrame(() => { stage.classList.add('is-in'); document.documentElement.classList.remove('book-wait'); });
  }
  function giveUp() { if (!shown) document.documentElement.classList.remove('book-wait'); }
  setTimeout(() => { if (!ready) giveUp(); }, 8000);

  new GLTFLoader().load(MODEL + 'harley-book.glb?v=3', g => {
    book = g.scene.getObjectByName('book'); hinge = g.scene.getObjectByName('hinge');
    if (!book || !hinge) { giveUp(); return; }
    book.rotation.order = 'YXZ';
    g.scene.traverse(o => { if (o.isMesh) { o.material = material(o.name.replace(/^[SF]_/, '')); const kind = o.name.replace(/^[SF]_/, ''); o.castShadow = o.name[0] === 'F'; o.receiveShadow = kind !== 'vellum' && kind !== 'turnin' && kind !== 'ribbon'; } });
    holder.add(g.scene);
    // take the drawing over from the page elements
    stage.appendChild(canvas); stage.appendChild(onCover); stage.appendChild(onLeaf); hero.appendChild(stage);
    if (faceEl) onCover.appendChild(faceEl);
    onLeaf.hidden = true; writeTitle();
    if (document.fonts && document.fonts.load) document.fonts.load('700 60px Cinzel').then(writeTitle);
    fig.classList.add('is-3d'); document.documentElement.classList.add('book-3d');
    ready = true; layout();
    window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    if (!U.reduceMotion && window.matchMedia('(hover: hover)').matches) {
      window.addEventListener('pointermove', e => {
        if (state.turn > .98) return;
        want.x = (e.clientX / window.innerWidth - .5) * 2; want.y = (e.clientY / window.innerHeight - .5) * 2; ask();
      }, { passive: true });
    }
    U.book3d = { ready: true, pose(p) { Object.assign(state, p); ask(); }, relayout: layout, state, size, scene, redraw: ask };
    if (U.bookRelayout) U.bookRelayout();
    reveal();
  }, undefined, giveUp);
}
start();
