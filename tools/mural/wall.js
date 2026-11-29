"use strict";
// HARLEY mural studio: the wall the three worlds are painted on, the pen, and the things all three sections share.
//
// The wall glows honey-gold where the lamp falls and deepens through amber to umber at its edges. Everything on
// it stays in that one family: dark sepia line, a warm dark brown for solid figures (DARK), amber and honey
// washes (MID, LITE), and a pale gold a shade lighter than the lit wall for the inside of outline figures
// (WHITE). Slits, teeth and eyes are cut out of the dark shapes so the wall shows through.
//
// Each opener's picture holds ONE section of the wall and nothing of its neighbours: the section's study frame
// (1026 x 1328, the cast drawn in the coordinates it has on the mural) with a margin of bare wall to its left, so
// the page can bring the wall up out of the dark over a long ramp without a hard edge. The wall is laid out in a
// 2400 x 1350 space (the glow at the right, where the lamp falls); a section's picture is SECT of it, painted at k
// pixels per unit (render.mjs paints two sizes). The paint is laid on thin and worn back, so the picture sits in
// the wall rather than on it. Five sections are painted on this wall: the three worlds, the knotted serpent
// (serpent.js) and the great tree (tree.js).

PAL.ink = '#40230f';
const INK2 = '#6d3f17';                       // the lighter line of small things
const WALL = { W: 2400, H: 1350, gx: 1965, gy: 660 };
const GLOW = '#fff0b4';                        // the one thing a section is about
const LW = 4.6, LD = 3.2, LF = 2.3;            // outline, detail and fine line, in study-frame units
let MAIN = null;

// ---------- the ground ----------
function plaster(seed = 7) {
  const { W, H, gx, gy } = WALL, R = mulberry(seed);
  const g = ctx.createRadialGradient(gx, gy, 40, gx, gy, 2300);
  [[0, '#ffdc86'], [.14, '#f6c862'], [.3, '#e6a648'], [.48, '#cf8b3a'], [.68, '#ad6d2c'], [1, '#70441c']].forEach(([t, c]) => g.addColorStop(t, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // patches where the plaster took the colour unevenly: warm lights and brown stains
  for (let k = 0; k < 70; k++) {
    const x = R() * W, y = R() * H, r = 120 + R() * 380, lite = R() < .45, c = lite ? '#ffe9a6' : '#7a4517', gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hex(c, lite ? .16 + R() * .12 : .10 + R() * .12)); gr.addColorStop(1, hex(c, 0));
    ctx.save(); ctx.translate(x, y); ctx.rotate(R() * TAU); ctx.scale(1, .4 + R() * .55); ctx.translate(-x, -y);
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
  }
  // the trowel and the brush: long faint passes
  ctx.lineCap = 'round';
  for (let k = 0; k < 110; k++) {
    const x = R() * W, y = R() * H, L = 160 + R() * 620, a = (R() - .5) * .7;
    ctx.strokeStyle = hex(R() < .5 ? '#ffe7a0' : '#8a4f1c', .05 + R() * .07); ctx.lineWidth = 10 + R() * 34;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * .5 * Math.cos(a), y + L * .5 * Math.sin(a) + (R() - .5) * 40, x + L * Math.cos(a), y + L * Math.sin(a)); ctx.stroke();
  }
  // grit, and hairline cracks
  for (let k = 0; k < 3400; k++) { ctx.fillStyle = hex(R() < .6 ? '#5d3513' : '#fff3c4', .05 + R() * .09); const r = .5 + R() * 1.5; ctx.beginPath(); ctx.arc(R() * W, R() * H, r, 0, TAU); ctx.fill(); }
  for (let k = 0; k < 6; k++) {
    let x = R() * W, y = R() * H; const pn = pen(seed * 31 + k, 6).M(x, y); let a = R() * TAU;
    for (let i = 0; i < 9; i++) { a += (R() - .5) * 1.1; x += Math.cos(a) * (30 + R() * 50); y += Math.sin(a) * (30 + R() * 50); pn.L(x, y); }
    ctx.lineWidth = 1.1; ctx.strokeStyle = hex('#5d3513', .25); ctx.stroke(inkPath(pn, seed + k, 2.2, 3));
  }
}
// the bloom of the lamp over everything, paint included
function bloom() {
  const { W, H, gx, gy } = WALL;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, 760);
  g.addColorStop(0, 'rgba(255,226,150,.30)'); g.addColorStop(.5, 'rgba(255,200,110,.12)'); g.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'multiply';
  const v = ctx.createRadialGradient(gx, gy, 900, gx, gy, 2300);
  v.addColorStop(0, 'rgba(120,70,30,0)'); v.addColorStop(1, 'rgba(70,36,12,.4)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// ---------- the study frame: the cast is drawn in the coordinates its section has on the mural ----------
const REF = { x: 1380, y: 10, k: 1 };
function refOn(dx = 0) { ctx.save(); ctx.translate(REF.x + dx, REF.y); ctx.scale(REF.k, REF.k); }
function refOff() { ctx.restore(); }
// a layer of its own, so that shapes can be cut out of what is painted on it; o.alpha lays it on thin, o.blur softens it
function layer(fn, o = {}) {
  const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height;
  const keep = ctx, m = ctx.getTransform(); ctx = c.getContext('2d'); ctx.setTransform(m);
  fn(); ctx = keep; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.blur) ctx.filter = 'blur(' + o.blur + 'px)';
  ctx.drawImage(c, 0, 0); ctx.restore();
}
// the wall worn back: patches where the paint has gone thin, and grit over everything
function wear(seed) {
  const { W, H } = WALL, R = mulberry(seed);
  for (let k = 0; k < 90; k++) {
    const x = R() * W, y = R() * H, r = 60 + R() * 260, t = Math.hypot(x - WALL.gx, y - WALL.gy) / 2300, c = mix('#f6c862', '#8a5624', clamp(t * 1.3)), g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hex(c, .16 + R() * .2)); g.addColorStop(1, hex(c, 0));
    ctx.save(); ctx.translate(x, y); ctx.rotate(R() * TAU); ctx.scale(1, .35 + R() * .6); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
  }
  for (let k = 0; k < 2600; k++) { ctx.fillStyle = hex(R() < .5 ? '#6b3f18' : '#ffe9b0', .05 + R() * .08); const r = .5 + R() * 1.6; ctx.beginPath(); ctx.arc(R() * W, R() * H, r, 0, TAU); ctx.fill(); }
}
// what one section's picture holds, in wall units: its own study frame (from REF.x) and a margin of bare wall
const SECT = { x0: 1080, x1: 2400, y0: 0, y1: 1350 };
let BLUR = 1.1;                                // the softening of each painted layer, in canvas px (studio.html scales it)
// one section of the wall: 1 | 2 | 3 (the worlds), 'serpent', 'tree'
function paintSection(n) {
  const S = SECTIONS[n];
  plaster(S.seed);
  if (SOLO) { refOn(); S.solo(); refOff(); return; }
  layer(() => { refOn(); S.cast(); refOff(); }, { alpha: .8, blur: BLUR });
  if (S.foot !== false) layer(() => { refOn(); footBand(900, -1460, 1040); refOff(); }, { alpha: .66, blur: BLUR });
  if (S.late) layer(() => { refOn(); S.late(); refOff(); }, { alpha: .8, blur: BLUR });
  wear(S.seed + 30);
  bloom();
}
const SECTIONS = {};
function section(n, o) { SECTIONS[n] = o; }

// ---------- the pen ----------
// a line with pressure: its weight swells and thins along the stroke, and corners stay sharp
let PEN_K = 1;                                 // holds the pen's weight when a drawing is scaled (see tree.js)
function press(pn, w, col = PAL.ink, o = {}) {
  w *= PEN_K;
  const sc = inkScale(), base = pn.seed * 101;
  ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  pn.subs.forEach((sub, j) => {
    const q = inkPts(sub, base + j * 977, o.amp == null ? INK.amp : o.amp, o.drift == null ? INK.drift : o.drift, sc), n = q.length; if (n < 2) return;
    const R = mulberry(pn.seed * 7 + j), p1 = R() * TAU, p2 = R() * TAU; let S = 0;
    const tot = q.reduce((s, p, i) => i ? s + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0, 0) || 1, cyc = Math.max(1, Math.round(tot * sc / 260));
    const z = sub.z && !o.open, m = z ? n : n - 1;          // o.open: a closed shape whose closing side is left unlined
    for (let i = 0; i < m; i++) {
      const a = q[i], b = q[(i + 1) % n]; S += Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = S / tot, k = .72 + .34 * Math.sin(TAU * cyc * u + p1) + .12 * Math.sin(TAU * cyc * 2.7 * u + p2), ends = z || o.blunt ? 1 : Math.min(1, .35 + 5 * Math.min(u, 1 - u));
      ctx.lineWidth = Math.max(.6 / sc, w * k * ends); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  });
}
// the marker: a flat wash with lighter and darker streaks of the same colour
function wash(pn, col, o = {}) {
  const p = inkPath(pn, pn.seed * 101, INK.amp, INK.drift);
  ctx.fillStyle = col; ctx.fill(p);
  if (o.streak !== false) {
    inkStreaks(p, pn.bbox(), col, pn.seed * 17 + 1, { sw: o.sw || 30, ang: o.ang, dark: mix(col, '#2a1608', .5), alpha: [.03, .055, .085] });
    inkStreaks(p, pn.bbox(), col, pn.seed * 17 + 9, { sw: (o.sw || 30) * .8, ang: o.ang, dark: mix(col, '#ffd98a', .55), alpha: [.03, .05, .075] });
  }
  return p;
}
// one closed shape: washed, then outlined with the pressing pen (o.open: all but its closing side, as a flame's
// base, which runs on into what it rises out of)
function shape(seed, K, fill, lw = LW, o = {}) {
  const pn = Array.isArray(K) ? pen(seed, 3).S(K, true) : K;
  if (fill) wash(pn, fill, { streak: o.streak == null ? (fill === DARK || fill === MID) : o.streak, sw: o.sw, ang: o.ang });
  if (lw) press(pn, lw, o.col || PAL.ink, { open: o.open });
  return pn;
}
// several shapes as ONE silhouette: outlined together, so no line shows where they join
function mass(pens, fill, lw = LW, o = {}) {
  pens.forEach(pn => press(pn, lw * 2, o.col || PAL.ink));
  pens.forEach(pn => { ctx.fillStyle = fill; ctx.fill(inkPath(pn, pn.seed * 101, INK.amp, INK.drift)); });
  if (o.streak !== false) pens.forEach(pn => wash(pn, fill, { sw: o.sw, ang: o.ang }));
}
// cut shapes out of what is on this layer (use inside layer()): the wall shows through. Where the cut goes
// through the figure, its edge is lined with the figure's own pen, so the hole reads as drawn; where the cut shape
// runs on past the figure (the front of a mouth, past the snout), it leaves no line of its own on the bare wall.
// The line follows the hole's own wandering edge and is clipped to the hole, so it lies on the wall side of the
// edge the way a figure's contour lies outside its fill, a little lighter than that contour (CUT_W, against LW).
// Shapes cut together (crossed marks, a row of slits) are lined as one: no line runs into another cut.
const CUT_W = LW * .8;
function cut(pns, o = {}) {
  pns = Array.isArray(pns) ? pns : [pns];
  const w = o.w || CUT_W, col = o.col || PAL.ink, holes = pns.map(pn => inkPath(pn, pn.seed * 101, INK.amp, INK.drift));
  const keep = ctx, cv = keep.canvas, m = keep.getTransform(), canvas = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; return c; };
  // what the figure covers before the cut: the line is kept only there
  const fig = canvas(); fig.getContext('2d').drawImage(cv, 0, 0);
  keep.save(); keep.globalCompositeOperation = 'destination-out'; keep.fillStyle = '#000'; holes.forEach(h => keep.fill(h)); keep.restore();
  const ln = canvas(); ctx = ln.getContext('2d'); ctx.setTransform(m);
  const big = new Path2D(); big.rect(-1e5, -1e5, 2e5, 2e5);
  pns.forEach((pn, i) => {
    ctx.save(); ctx.clip(holes[i]);
    holes.forEach((h, j) => { if (j === i) return; const q = new Path2D(big); q.addPath(h); ctx.clip(q, 'evenodd'); });
    press(pn, w * 2, col, { blunt: true });
    ctx.restore();
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-in'; ctx.drawImage(fig, 0, 0);
  ctx = keep; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(ln, 0, 0); ctx.restore();
}
function line(seed, K, lw = LD, col = PAL.ink, o = {}) { press(pen(seed, 3).S(K), lw, col, o); }
function seg(seed, x0, y0, x1, y1, lw = LD, col = PAL.ink) { press(pen(seed, 3).M(x0, y0).L(x1, y1), lw, col); }
function disc(seed, x, y, r, fill, lw = LD, o = {}) { return shape(seed, pen(seed, 2).O(x, y, r, r * (o.ry || .96), .04, o.rot || 0), fill, lw, Object.assign({ streak: false }, o)); }
// a limb that tapers: widths along key points, a point at the end unless the last width is large
function taper(seed, K, ws) { return tubePen(seed, K, ws, [0, 0]); }
// a leaf-shaped slit: pointed at both ends, widest in the middle, following a curve
function leaf(seed, K, w) { return tubePen(seed, K, [1, w * .8, w, w * .7, 1].slice(0, Math.max(3, K.length + 1)), [0, 0]); }
// a row of pointed teeth along a line, as one pen (cut it out of a dark mouth): dir 1 hangs down, -1 stands up
function teeth(seed, x0, y0, x1, y1, n, len, dir = 1) {
  const pn = pen(seed, 2), dx = (x1 - x0) / n, dy = (y1 - y0) / n, L = Math.hypot(dx, dy), nx = -dy / L * dir, ny = dx / L * dir;
  for (let k = 0; k < n; k++) {
    const ax = x0 + dx * (k + .08), ay = y0 + dy * (k + .08), bx = x0 + dx * (k + .92), by = y0 + dy * (k + .92), l = len * (.8 + .4 * ((k * 7 + seed) % 5) / 4);
    pn.S([[ax, ay, 1], [bx, by, 1], [(ax + bx) / 2 + nx * l, (ay + by) / 2 + ny * l, 1]], true);
  }
  return pn;
}

// ---------- flame ----------
// one hooked tongue: a thick root, an S of a body and a tip that curls over. Root centred at (x, y), rising -y.
function hookPen(seed, x, y, w, h, lean = 30) {
  return pen(seed, 3).S([[x - w * .5, y, 1], [x - w * .56, y - h * .3], [x - w * .1 + lean * .2, y - h * .58], [x - w * .12 + lean * .7, y - h * .86],
    [x + w * .2 + lean * 1.1, y - h, 1], [x + w * .5 + lean * 1.25, y - h * .86], [x + w * .42 + lean * 1.05, y - h * .7, 1],
    [x + w * .22 + lean * .95, y - h * .8], [x + w * .2 + lean * .62, y - h * .56], [x + w * .5 + lean * .2, y - h * .28], [x + w * .5, y, 1]], true);
}
// the foot of the wall, in the study frame: a dark floor and tongues of every size
function footBand(seed = 900, x0 = -150, x1 = 1010) {
  const R = mulberry(seed), y = 1250;
  const K = [[x0 - 60, 1420, 1], [x0 - 20, y + 60]]; for (let x = x0 + 60; x <= x1; x += 90) K.push([x, y + 8 + Math.sin(x * .02 + seed) * 12 + (R() - .5) * 10]);
  K.push([x1 + 80, y + 10], [x1 + 90, 1420, 1]);
  shape(seed, K, DARK, 0, { sw: 26, ang: -.1 });
  for (let x = x0 + 30, k = 0; x < x1 + 40; x += 30 + R() * 74, k++) {
    const fade = 1, big = R() < .3, mid = !big && R() < .5;
    const h = (big ? 170 + R() * 90 : mid ? 96 + R() * 50 : 44 + R() * 36) * (.35 + .65 * fade), w = (big ? 58 : mid ? 40 : 26) * (.8 + R() * .5);
    const t = hookPen(seed + 20 + k, x, y + 64 + R() * 30, w, h, (12 + R() * 22) * (R() < .3 ? -1 : 1));
    shape(seed + 20 + k, t, big ? WHITE : (R() < .5 ? LITE : WHITE), big ? LD : LF, { streak: false, open: true });
  }
  for (let x = x0 + 70, k = 0; x < x1 + 40; x += 50 + R() * 90, k++) {
    const fade = 1, t = hookPen(seed + 700 + k, x, 1420, 30 + R() * 16, (60 + R() * 80) * (.4 + .6 * fade), (8 + R() * 14) * (R() < .4 ? -1 : 1));
    shape(seed + 700 + k, t, MID, LF, { streak: false, open: true });
  }
}

// ---------- small things of the sky ----------
function star(x, y, r, seed = 1, o = {}) { shape(seed, burstPen(seed, x, y, r * .56, r, o.n || 11, o.rot || seed * .7), o.fill || WHITE, o.lw || LD, { streak: false }); }
function drop(x, y, s, seed = 1) {
  shape(seed, [[x, y - 20 * s, 1], [x + 8 * s, y - 2 * s], [x + 7 * s, y + 8 * s], [x, y + 12 * s], [x - 7 * s, y + 8 * s], [x - 8 * s, y - 2 * s]], LITE, LF, { streak: false });
}

// ---------- a plain round shield (the film's shields carry a teller's number; the wall's do not) ----------
function shieldPlain(seed, x, y, r, kind = 'dots', tone = MID) {
  const sh = pen(seed, 3).O(x, y, r, r * .97, .035);
  inkShape(sh, tone, LWG, { streak: false });
  if (kind === 'cross') {
    ctx.save(); ctx.clip(inkPath(sh, seed));
    for (const k of [0, 2]) inkFill(pen(seed + 3 + k, 4).M(x, y).L(x + Math.cos(k * TAU / 4 + .2) * r * 1.3, y + Math.sin(k * TAU / 4 + .2) * r * 1.3).L(x + Math.cos((k + 1) * TAU / 4 + .2) * r * 1.3, y + Math.sin((k + 1) * TAU / 4 + .2) * r * 1.3).Z(), WHITE, { streak: false, mis: 0 });
    ctx.restore();
    inkLine(pen(seed + 8, 3).M(x + Math.cos(.2) * r, y + Math.sin(.2) * r).L(x - Math.cos(.2) * r, y - Math.sin(.2) * r).M(x - Math.sin(.2) * r, y + Math.cos(.2) * r).L(x + Math.sin(.2) * r, y - Math.cos(.2) * r), 5, PAL.ink, { double: false });
    inkLine(sh, LWG);
  } else {
    const ring = pen(seed + 2, 2); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .3; ring.O(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .15, r * .14, .1); }
    ctx.fillStyle = WHITE; ctx.fill(inkPath(ring, seed + 2, .5, .5)); inkLine(ring, 3.5, PAL.ink, { double: false });
  }
  inkShape(pen(seed + 1, 2).O(x, y, r * .24, r * .23, .06), DARK, 4, { streak: false });
}

// ---------- a giant on his feet (the film's storytellers sit): the same head, torso, arms and hands, with legs
// under him and a spear in his fist. Ground at y = 0, facing +x; about 720 units to the helm. ----------
function giantStand(sp, o = {}) {
  const sd = sp.seed, lift = 96;
  ctx.save(); ctx.translate(0, -lift);
  if (sp.cape === 'cloak') cloakSide(sp);
  const legTone = sp.legs || LITE;
  const stripes = l => sp.legPat === 'stripe' ? (bb => { for (let y = bb[1] + 16; y < bb[3]; y += 34) inkLine(pen(sd + y + l, 4).M(bb[0], y).L(bb[2], y + 6), 4); }) : null;
  inkShape(tubePen(sd + 500, [[20, -176], [70, -60], [96, 44]], [104, 88, 76], [1, 0]), mix(legTone, PAL.ink, .28), LWG, { pattern: stripes(1) });
  inkShape(pen(sd + 501).S([[52, 22], [140, 18], [186, 54], [192, lift - 2, 1], [50, lift - 2, 1]], true), mix(DARK, MID, .3), LWG, { streak: false });
  inkShape(tubePen(sd + 502, [[-50, -176], [-74, -60], [-80, 44]], [112, 92, 80], [1, 0]), legTone, LWG, { pattern: stripes(2) });
  inkShape(pen(sd + 503).S([[-124, 22], [-36, 18], [8, 52], [14, lift - 2, 1], [-126, lift - 2, 1]], true), DARK, LWG, { streak: false });
  inkLine(pen(sd + 504, 3).M(-118, 50).Q(-60, 40, 4, 58), 4, WHITE, { double: false });
  if (sp.bootFur) inkShape(fringePen(sd + 505, [[-128, 20], [-34, 16]], 8, 18, 14, -1), WHITE, 4, { streak: false });
  const sh = o.shield || [176, -206, 92];
  if (o.shield !== false) armSide(sp, -30, -320, 60, -236, sh[0] - 20, sh[1] - 6, true);
  torsoSide(sp);
  if (o.shield !== false) shieldPlain(sd + 520, sh[0], sh[1], sh[2], o.shieldKind || 'dots', sp.shield || MID);
  const hx = o.hand ? o.hand[0] : 150, hy = o.hand ? o.hand[1] : -330, sa = o.spearAng == null ? -.84 : o.spearAng, ca = Math.cos(sa), sn = Math.sin(sa);
  const L0 = o.spearBack || 360, L1 = o.spearOut || 520;
  if (o.spear !== false) {
    inkTaper(pen(sd + 530, 4).M(hx - ca * L0, hy - sn * L0).L(hx + ca * L1, hy + sn * L1), 13, 10, PAL.ink);
    inkTaper(pen(sd + 531, 4).M(hx - ca * (L0 - 6), hy - sn * (L0 - 6) - 1).L(hx + ca * (L1 - 6), hy + sn * (L1 - 6) - 1), 4, 3, LITE, { amp: .5 });
    ctx.save(); ctx.translate(hx + ca * L1, hy + sn * L1); ctx.rotate(sa);
    inkShape(pen(sd + 532, 3).S([[-14, 0, 1], [10, -18], [60, -15], [124, 0, 1], [60, 15], [10, 18]], true), WHITE, 6, { streak: false });
    inkLine(pen(sd + 533, 3).M(4, 0).L(100, 0), 3.5, PAL.ink, { double: false });
    ctx.restore();
  }
  ctx.save(); ctx.translate(sp.headX || 44, sp.headY || -384); ctx.rotate(sp.tilt || 0); giantHeadSide(sp, o.jaw == null ? 12 : o.jaw); ctx.restore();
  const a = armSide(sp, 6, -318, o.elbow ? o.elbow[0] : 96, o.elbow ? o.elbow[1] : -262, hx - Math.cos(-.5) * 12, hy - Math.sin(-.5) * 12 + 14, false);
  mittHand(sd + 40, hx, hy + 4, o.handAng == null ? a : o.handAng, sp.skin || SKINT, o.handKind || 'fist');
  ctx.restore();
}
// place a drawing: at (x, y), scaled, mirrored when dir is -1, turned by rot; the film's line weight is held up on small figures
function place(x, y, sc, dir, fn, lw, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc * dir, sc);
  const keep = INK.lwMul; INK.lwMul = lw || clamp(.5 / sc, .8, 1.5);
  fn(); INK.lwMul = keep; ctx.restore();
}
// a longship from the film
function ship(x, y, sc, dir, seed, o = {}) {
  place(x, y, sc, dir, () => muralBoat({ seed, billow: o.billow == null ? .5 : o.billow, ph: o.ph || seed * .37, band: o.band || MID }), o.lw, o.rot || 0);
}

// ---------- little people of the wall ----------
// a head, a robe, two legs; arms as the scene needs. Feet at (x, y); about 122 units tall at s = 1.
function folk(x, y, s, seed, o = {}) {
  const tone = o.tone || MID, lw = LD / s, c = o.col || PAL.ink;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s);
  press(pen(seed + 1, 2).M(-7, -30).L(-9, 0).M(7, -30).L(9, 0), lw, c);
  shape(seed, [[-10, -92, 1], [10, -92, 1], [24, -28, 1], [-24, -28, 1]], tone, lw, { streak: false, col: c });
  disc(seed + 2, 0, -108, 13, o.head || WHITE, lw, { col: c });
  if (o.arms === 'up') press(pen(seed + 3, 2).M(-9, -84).Q(-22, -110, -16, -140).M(9, -84).Q(22, -110, 16, -140), lw, c);
  else if (o.arms === 'fwd') press(pen(seed + 3, 2).M(8, -82).Q(26, -84, 40, -96), lw, c);
  else if (o.arms === 'spear') { press(pen(seed + 3, 2).M(8, -82).L(22, -72), lw, c); press(pen(seed + 4, 2).M(22, -20).L(22, -168), lw, c); }
  if (o.wings) for (const d of [-1, 1]) shape(seed + 6 + d, fringePen(seed + 6 + d, [[d * 10, -88], [d * 34, -112], [d * 44, -60]], 4, 22, 14, d), WHITE, lw * .8, { streak: false, col: c });
  ctx.restore();
}
// an armed one. Feet at (x, y), h tall, facing o.dir. o: tone, helm (horns | plume | crown | ears), weapon
// (sword | spear | trident), shield (dots | cross), run
function warrior(x, y, h, seed, o = {}) {
  const u = h / 100, lw = LD / u, lf = LF / u, c = PAL.ink;
  ctx.save(); ctx.translate(x, y); ctx.scale(u * (o.dir || 1), u);
  const legs = o.run ? [[[-6, -40], [-24, -24, 1], [-36, -2], [-46, -4]], [[6, -40], [26, -30, 1], [30, -4], [42, -3]]] : [[[-7, -40], [-8, -20], [-9, -1], [-1, -1]], [[7, -40], [8, -20], [9, -1], [17, -1]]];
  legs.forEach((K, k) => press(pen(seed + k, 2).S(K), lw * 1.5, c));
  // sword arm, raised behind the head
  if (o.weapon === 'sword') { press(pen(seed + 3, 2).S([[-10, -74], [-22, -86], [-22, -102]]), lw * 1.2, c); shape(seed + 4, taper(seed + 4, [[-22, -100], [-36, -128], [-50, -156]], [7, 6, 1]), WHITE, lf, { streak: false }); seg(seed + 5, -30, -100, -14, -106, lw); }
  shape(seed + 6, [[-13, -80, 1], [13, -80, 1], [19, -38, 1], [-19, -38, 1]], o.tone || MID, lw, { sw: 10 });
  press(pen(seed + 7, 2).M(-17, -54).L(17, -54), lf, WHITE);
  disc(seed + 8, 0, -91, 10.5, SKINT, lw);
  const hm = o.helm || 'horns';
  if (hm !== 'ears') shape(seed + 9, [[-11.5, -91, 1], [-10, -102], [0, -106], [10, -102], [11.5, -91, 1]], DARK, lf, { streak: false });
  if (hm === 'horns') { shape(seed + 10, taper(seed + 10, [[-8, -102], [-16, -108], [-17, -120]], [6, 5, 1]), WHITE, lf, { streak: false }); shape(seed + 11, taper(seed + 11, [[8, -102], [16, -108], [17, -120]], [6, 5, 1]), WHITE, lf, { streak: false }); }
  if (hm === 'plume') shape(seed + 10, fringePen(seed + 10, [[-10, -104], [2, -116], [18, -112], [26, -98]], 4, 12, 9, -1), WHITE, lf, { streak: false });
  if (hm === 'crown') shape(seed + 10, [[-9, -101, 1], [-10, -116, 1], [-4, -108, 1], [0, -119, 1], [4, -108, 1], [10, -116, 1], [9, -101, 1]], WHITE, lf, { streak: false });
  if (hm === 'ears') { shape(seed + 10, taper(seed + 10, [[-5, -99], [-9, -114], [-7, -128]], [7, 6, 1]), SKINT, lf, { streak: false }); shape(seed + 11, taper(seed + 11, [[5, -99], [9, -114], [8, -128]], [7, 6, 1]), SKINT, lf, { streak: false }); }
  seg(seed + 12, 3, -92, 5, -92, lf * 1.6);
  if (o.weapon === 'spear') { seg(seed + 13, 20, -6, 20, -150, lw); shape(seed + 14, [[20, -168, 1], [25, -152, 1], [15, -152, 1]], WHITE, lf, { streak: false }); press(pen(seed + 15, 2).M(10, -74).L(20, -66), lw * 1.2, c); }
  if (o.weapon === 'trident') { seg(seed + 13, 20, -10, 20, -140, lw); press(pen(seed + 14, 2).M(11, -160).L(11, -142).L(29, -142).L(29, -160).M(20, -142).L(20, -162), lw, c); press(pen(seed + 15, 2).M(10, -74).L(20, -66), lw * 1.2, c); }
  if (o.shield) {
    press(pen(seed + 16, 2).M(10, -74).L(24, -62), lw * 1.2, c);
    disc(seed + 17, 27, -58, 16, o.shield === 'cross' ? WHITE : LITE, lw);
    if (o.shield === 'cross') press(pen(seed + 18, 2).M(15, -58).L(39, -58).M(27, -70).L(27, -46), lw, c);
    else { const r = pen(seed + 18, 1); for (let k = 0; k < 6; k++) r.O(27 + Math.cos(k / 6 * TAU) * 9.5, -58 + Math.sin(k / 6 * TAU) * 9.5, 2.6, 2.6, .1); ctx.fillStyle = PAL.ink; ctx.fill(inkPath(r, seed, .3, .3)); disc(seed + 19, 27, -58, 3.4, DARK, 0); }
  }
  ctx.restore();
}
// a four-legged beast of burden, feet at (x, y), about 80 long at s = 1, facing o.dir
function quad(x, y, s, seed, o = {}) {
  const lw = LD / s;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s);
  press(pen(seed, 2).M(-28, -30).L(-30, 0).M(-16, -30).L(-15, 0).M(16, -30).L(15, 0).M(28, -30).L(30, 0), lw);
  shape(seed + 1, [[-36, -40], [-10, -50], [24, -48], [38, -40], [30, -28], [-8, -26], [-34, -30]], o.tone || WHITE, lw, { streak: false });
  shape(seed + 2, [[28, -44], [34, -66], [48, -76], [60, -70], [52, -60], [42, -40]], o.tone || WHITE, lw, { streak: false });
  press(pen(seed + 3, 2).M(40, -74).L(38, -86).M(48, -76).L(50, -88).M(-36, -38).Q(-48, -34, -46, -20), lw);
  ctx.restore();
}

// ---------- a cog: flat teeth round a rim, a ring and a hub ----------
function cog(x, y, r, n, seed, o = {}) {
  const K = [], t = o.tooth || r * .28, rot = o.rot || 0;
  for (let k = 0; k < n; k++) {
    const a0 = rot + (k - .24) / n * TAU, a1 = rot + (k + .24) / n * TAU, a2 = rot + (k + .5 - .2) / n * TAU, a3 = rot + (k + .5 + .2) / n * TAU;
    K.push([x + Math.cos(a0) * (r + t), y + Math.sin(a0) * (r + t), 1], [x + Math.cos(a1) * (r + t), y + Math.sin(a1) * (r + t), 1]);
    K.push([x + Math.cos(a2) * r, y + Math.sin(a2) * r, 1], [x + Math.cos(a3) * r, y + Math.sin(a3) * r, 1]);
  }
  shape(seed, K, o.fill || WHITE, o.lw || LD, { streak: false });
  disc(seed + 1, x, y, r * .62, o.ring || LITE, (o.lw || LD) * .8);
  disc(seed + 2, x, y, r * .22, o.hub || DARK, LF);
}
// ---------- a puff of smoke: a heap of round lobes under one outline ----------
function puff(x, y, w, h, seed, tone = WHITE) {
  const R = mulberry(seed), pens = [], n = 6;
  const lobe = (cx, cy, r, k) => pens.push(pen(seed + k, 3).O(cx, cy, r, r * .92, .05));
  for (let k = 0; k < n; k++) { const u = k / (n - 1), a = Math.PI * (1 - u); lobe(x + Math.cos(a) * w * .36, y - Math.sin(a) * h * .44 - h * .08 + (R() - .5) * h * .08, w * .2 * (.85 + R() * .4), k); }
  lobe(x - w * .13, y - h * .2, w * .26, 7); lobe(x + w * .15, y - h * .24, w * .27, 8); lobe(x, y - h * .04, w * .3, 9);
  mass(pens, tone, LD, { streak: false });
  line(seed + 20, [[x - w * .22, y - h * .2], [x - w * .1, y - h * .36], [x + w * .04, y - h * .22]], LF, INK2);
  line(seed + 21, [[x + w * .08, y - h * .34], [x + w * .2, y - h * .46], [x + w * .3, y - h * .32]], LF, INK2);
}

// ---------- the beast's head, the same creature in all three sections: a skull that narrows to a pointed upper
// jaw, a hooked lower jaw, a crest of short separate bars, two crescent horns; the mouth is cut out with its
// teeth left standing, and the eye is a small cut diamond. Measured on the study of the first world's beast,
// about 160 wide; T maps those measures (origin at the middle of the head, facing +x) onto the wall and k is
// the scale of T, for widths. Returns { pens, cuts }: add the pens to the beast's mass, then cut the cuts. ----------
function beastHead(seed, T, k = 1, o = {}) {
  const P = K => K.map(p => { const q = T((p[0] - 585) / 1.5, (p[1] - 505) / 1.5); return p[2] ? [q[0], q[1], 1] : q; }), W = ws => ws.map(w => w / 1.5 * k);
  const pens = [], cuts = [];
  pens.push(pen(seed, 3).S(P([[462, 398], [500, 396], [560, 402], [620, 410], [668, 420], [698, 438], [708, 466], [702, 500, 1], [702, 566, 1],
    [660, 600], [600, 618], [540, 612], [504, 584], [484, 540], [470, 470]]), true));
  if (o.crest !== false) [492, 523, 555, 589, 623].forEach((x, i) => pens.push(taper(seed + 2 + i, P([[x, 412], [x + 5, 378], [x + 17, 344]]), W([19, 16, 6]))));
  if (o.horns !== false) {
    pens.push(taper(seed + 8, P([[664, 422], [704, 386], [732, 348], [746, 316]]), W([34, 28, 16, 2])));
    pens.push(taper(seed + 9, P([[706, 440], [750, 414], [776, 378], [788, 338]]), W([32, 26, 15, 2])));
  }
  cuts.push(pen(seed + 10, 2).S(P([[720, 498, 1], [690, 502, 1], [680, 526, 1], [668, 503, 1], [650, 503, 1], [639, 530, 1], [628, 504, 1], [610, 505, 1], [599, 530, 1], [588, 506, 1], [566, 508, 1],
    [548, 524], [546, 562], [562, 590, 1], [582, 588, 1], [594, 562, 1], [606, 587, 1], [624, 586, 1], [636, 560, 1], [648, 584, 1], [664, 581, 1], [676, 558, 1], [688, 574, 1], [720, 562, 1]]), true));
  cuts.push(pen(seed + 11, 2).S(P([[640, 462, 1], [656, 450, 1], [670, 463, 1], [655, 470, 1]]), true));
  return { pens, cuts };
}
// a turn-and-scale map for beastHead: the head's middle at (cx, cy), scaled k (kx, ky may differ), turned by rot, flipped if flip
function headAt(cx, cy, kx, ky, rot = 0, flip = false) {
  const c = Math.cos(rot), s = Math.sin(rot);
  return (x, y) => { const X = x * kx * (flip ? -1 : 1), Y = y * ky; return [cx + X * c - Y * s, cy + X * s + Y * c]; };
}
