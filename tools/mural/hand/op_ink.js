"use strict";
// Copied unchanged from the release video (docs/harley_explainer_video/op_version/op_ink.js).
// HARLEY explainer, library version: the Harley's hand.
// The book's pages are drawn the way the Elbaph mural is drawn: a felt-tip line that wanders a little, flat grey
// marker fills with visible streaks that do not quite meet the line, lumpy hand-made shapes and pattern bands.
// Shapes are authored as pen paths (spline key points, lines, beziers), sampled to points, nudged along their
// normals by smooth noise (periodic on closed shapes, so there is no seam), then filled and stroked.
// Amplitudes are in screen pixels, so a shape looks hand-drawn at any zoom.

const INK = { amp: 1.4, drift: 2.4, wl: 70, mis: 2.6, boil: 0, step: 3, lwMul: 1 };   // lwMul thickens lines on small figures

function inkScale() { const m = ctx.getTransform(); return Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1; }
const inkFrame = () => INK.boil > 0 ? Math.floor(FRAME_T * INK.boil) : 0;

// ---------- pen paths ----------
class Pen {
  constructor(seed = 1, step = INK.step) { this.subs = []; this.c = null; this.seed = seed; this.step = step; }
  M(x, y) { this.c = { p: [[x, y]], z: false }; this.subs.push(this.c); return this; }
  last() { const p = this.c.p; return p[p.length - 1]; }
  L(x, y) {
    const [x0, y0] = this.last(), n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / this.step));
    for (let k = 1; k <= n; k++) this.c.p.push([lerp(x0, x, k / n), lerp(y0, y, k / n)]);
    return this;
  }
  Q(cx, cy, x, y) {
    const [x0, y0] = this.last(), n = Math.max(2, Math.ceil((Math.hypot(cx - x0, cy - y0) + Math.hypot(x - cx, y - cy)) / this.step));
    for (let k = 1; k <= n; k++) { const u = k / n, v = 1 - u; this.c.p.push([v * v * x0 + 2 * v * u * cx + u * u * x, v * v * y0 + 2 * v * u * cy + u * u * y]); }
    return this;
  }
  C(ax, ay, bx, by, x, y) {
    const [x0, y0] = this.last(), n = Math.max(2, Math.ceil((Math.hypot(ax - x0, ay - y0) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by)) / this.step));
    for (let k = 1; k <= n; k++) {
      const u = k / n, v = 1 - u;
      this.c.p.push([v * v * v * x0 + 3 * v * v * u * ax + 3 * v * u * u * bx + u * u * u * x, v * v * v * y0 + 3 * v * v * u * ay + 3 * v * u * u * by + u * u * u * y]);
    }
    return this;
  }
  Z() { this.c.z = true; return this; }
  // a smooth curve through key points (Catmull-Rom); a key [x, y, 1] is a corner. Starts a new sub-path.
  S(K, closed = false, tension = .5) {
    const n = K.length; if (n < 2) return this;
    const at = i => K[closed ? (i + n) % n : clamp(i, 0, n - 1)];
    const tan = i => {
      const k = at(i); if (k[2] || (!closed && (i === 0 || i === n - 1))) return null;
      const a = at(i - 1), b = at(i + 1); return [(b[0] - a[0]) * tension, (b[1] - a[1]) * tension];
    };
    this.M(K[0][0], K[0][1]);
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const p0 = at(i), p1 = at(i + 1), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      // a corner's tangent is a third of the way along its chord, so the curve leaves the corner straight
      const m0 = tan(i) || [(p1[0] - p0[0]) * .33, (p1[1] - p0[1]) * .33], m1 = tan(i + 1) || [(p1[0] - p0[0]) * .33, (p1[1] - p0[1]) * .33];
      const m = Math.max(2, Math.ceil(L * 1.15 / this.step));
      for (let k = 1; k <= m; k++) {
        const t = k / m, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
        this.c.p.push([h00 * p0[0] + h10 * m0[0] + h01 * p1[0] + h11 * m1[0], h00 * p0[1] + h10 * m0[1] + h01 * p1[1] + h11 * m1[1]]);
      }
    }
    if (closed) { this.c.p.pop(); this.c.z = true; }
    return this;
  }
  // a hand-drawn oval: the radius swells and dips with a few low harmonics (k = how lumpy)
  O(cx, cy, rx, ry, k = .06, rot = 0, a0 = 0, a1 = TAU) {
    const R = mulberry(this.seed * 7 + this.subs.length * 131 + 3), h = [1, 2, 3].map(j => [R() * TAU, (R() * .6 + .4) / j]);
    const full = Math.abs(a1 - a0) >= TAU - 1e-6, len = Math.abs(a1 - a0) * (rx + ry) / 2, n = Math.max(10, Math.ceil(len / this.step));
    const cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= (full ? n - 1 : n); i++) {
      const a = lerp(a0, a1, i / n); let f = 1; for (let j = 0; j < 3; j++) f += k * h[j][1] * Math.sin((j + 1) * a + h[j][0]);
      const x = Math.cos(a) * rx * f, y = Math.sin(a) * ry * f, px = cx + x * cr - y * sr, py = cy + x * sr + y * cr;
      if (i === 0) this.M(px, py); else this.c.p.push([px, py]);
    }
    if (full) this.c.z = true;
    return this;
  }
  // raw points (already dense)
  P(pts, closed = false) { this.M(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) this.c.p.push([pts[i][0], pts[i][1]]); if (closed) this.c.z = true; return this; }
  bbox() {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const s of this.subs) for (const [x, y] of s.p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  }
}
const pen = (seed, step) => new Pen(seed, step);

// ---------- the wandering line ----------
// displaced points for one sub-path: smooth noise along the normal, in screen pixels
function inkPts(sub, seed, amp, drift, sc) {
  const P = sub.p, n = P.length; if (n < 2) return P;
  const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  let L = S[n - 1]; if (sub.z) L += Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]);
  const Lp = Math.max(1, L * sc), R = mulberry(seed), p1 = R() * TAU, p2 = R() * TAU, p0 = R() * TAU;
  // small shapes wander less, so an eye stays an eye
  const a = Math.min(amp, Lp * .012) / sc, d = Math.min(drift, Lp * .01) / sc;
  let f1, f2, f0;
  if (sub.z) { f1 = Math.max(1, Math.round(Lp / INK.wl)) / L; f2 = Math.max(2, Math.round(Lp / (INK.wl * .41))) / L; f0 = (Lp > 260 ? 2 : 1) / L; }
  else { f1 = sc / INK.wl; f2 = sc / (INK.wl * .41); f0 = sc / (INK.wl * 3.5); }
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const pa = P[i > 0 ? i - 1 : sub.z ? n - 1 : 0], pb = P[i < n - 1 ? i + 1 : sub.z ? 0 : n - 1];
    let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const s = S[i], w = a * (.62 * Math.sin(TAU * f1 * s + p1) + .38 * Math.sin(TAU * f2 * s + p2)) + d * Math.sin(TAU * f0 * s + p0);
    out[i] = [P[i][0] - ty * w, P[i][1] + tx * w];
  }
  return out;
}
function inkPath(pn, seed, amp = INK.amp, drift = INK.drift, dx = 0, dy = 0) {
  const sc = inkScale(), p = new Path2D();
  pn.subs.forEach((sub, j) => {
    const q = inkPts(sub, seed + j * 977, amp, drift, sc); if (!q.length) return;
    p.moveTo(q[0][0] + dx, q[0][1] + dy); for (let i = 1; i < q.length; i++) p.lineTo(q[i][0] + dx, q[i][1] + dy);
    if (sub.z) p.closePath();
  });
  return p;
}
// the felt-tip outline: one wandering line, and a thinner second pass that strays a hair from it, so the
// weight swells and thins the way a marker's does
function inkLine(pn, lw = 6, col = PAL.ink, o = {}) {
  lw *= INK.lwMul;
  const sc = inkScale(), base = pn.seed * 101 + inkFrame() * 7919, amp = o.amp == null ? INK.amp : o.amp, drift = o.drift == null ? INK.drift : o.drift;
  ctx.lineCap = o.cap || 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col;
  ctx.lineWidth = lw; ctx.stroke(inkPath(pn, base, amp, drift));
  if (o.double !== false && lw * sc > 2.6) {
    const p2 = new Path2D();
    pn.subs.forEach((sub, j) => {
      const q = inkPts(sub, base + j * 977, amp, drift, sc), q2 = inkPts({ p: q, z: sub.z }, base + j * 977 + 55, .9, .6, sc);
      p2.moveTo(q2[0][0], q2[0][1]); for (let i = 1; i < q2.length; i++) p2.lineTo(q2[i][0], q2[i][1]); if (sub.z) p2.closePath();
    });
    ctx.lineWidth = lw * .7; ctx.stroke(p2);
  }
}
// marker streaks inside a path: overlapping parallel passes of the same grey, a shade darker where they overlap
function inkStreaks(p, bb, col, seed, o = {}) {
  const sc = inkScale(), R = mulberry(seed), ang = (o.ang == null ? -.5 : o.ang) + (R() - .5) * .5;
  const sw = (o.sw || 22) / sc, gap = sw * .62, dark = o.dark || mix(col, PAL.ink, .32);
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, rad = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + sw;
  ctx.save(); ctx.clip(p); ctx.translate(cx, cy); ctx.rotate(ang);
  ctx.lineCap = 'butt'; ctx.lineWidth = sw;
  const groups = [new Path2D(), new Path2D(), new Path2D()];
  for (let y = -rad; y < rad; y += gap * (.8 + R() * .5)) {
    const g = groups[Math.floor(R() * 3)], x0 = -rad + R() * rad * .25, x1 = rad - R() * rad * .25, bend = (R() - .5) * sw * .8;
    g.moveTo(x0, y); g.quadraticCurveTo(0, y + bend, x1, y + (R() - .5) * sw * .3);
  }
  const al = o.alpha || [.10, .17, .25];
  groups.forEach((g, k) => { ctx.strokeStyle = hex(dark, al[k]); ctx.stroke(g); });
  ctx.restore();
}
// a marker fill: the grey sits a touch off the line (misregistered), with streaks
function inkFill(pn, col, o = {}) {
  const sc = inkScale(), R = mulberry(pn.seed * 13 + 5), mis = (o.mis == null ? INK.mis : o.mis) / sc, a = R() * TAU;
  const p = inkPath(pn, pn.seed * 101 + 50 + inkFrame() * 7919, INK.amp * 1.2, INK.drift * 1.2, Math.cos(a) * mis, Math.sin(a) * mis);
  ctx.fillStyle = col; ctx.fill(p);
  if (o.streak !== false) inkStreaks(p, pn.bbox(), col, pn.seed * 17 + 1, o);
  return p;
}
// fill and outline in one go; returns the fill path (for clipping patterns into it)
function inkShape(pn, fill, lw = 6, o = {}) {
  let p = null;
  if (fill) p = inkFill(pn, fill, o);
  if (o.pattern) { ctx.save(); ctx.clip(p || inkPath(pn, pn.seed * 101)); o.pattern(pn.bbox()); ctx.restore(); }
  if (lw > 0) inkLine(pn, lw, o.col || PAL.ink, o);
  return p;
}
// a tapered stroke along a pen path (a brush hair, a crease): width w0 at the start, w1 at the end
function inkTaper(pn, w0, w1, col = PAL.ink, o = {}) {
  w0 *= INK.lwMul; w1 *= INK.lwMul;
  const sc = inkScale(), seed = pn.seed * 101 + 7 + inkFrame() * 7919;
  ctx.fillStyle = col;
  pn.subs.forEach((sub, j) => {
    const q = inkPts(sub, seed + j * 977, o.amp == null ? INK.amp * .7 : o.amp, o.drift == null ? INK.drift * .5 : o.drift, sc), n = q.length; if (n < 2) return;
    const L = [], R2 = []; let S = 0; const tot = q.reduce((s, p, i) => i ? s + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0, 0) || 1;
    for (let i = 0; i < n; i++) {
      if (i) S += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
      const pa = q[Math.max(0, i - 1)], pb = q[Math.min(n - 1, i + 1)]; let tx = pb[0] - pa[0], ty = pb[1] - pa[1]; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const u = S / tot, w = lerp(w0, w1, o.ease ? inOutSine(u) : u) / 2 * (o.belly ? Math.sin(Math.PI * clamp(u * .9 + .05)) : 1);
      L.push([q[i][0] - ty * w, q[i][1] + tx * w]); R2.push([q[i][0] + ty * w, q[i][1] - tx * w]);
    }
    ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]); for (const p of L) ctx.lineTo(p[0], p[1]);
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(R2[i][0], R2[i][1]); ctx.closePath(); ctx.fill();
  });
}

// ---------- mural patterns (call inside a clip; bb = [x0, y0, x1, y1] of the shape) ----------
// bands across the shape at angle ang: every other one filled, ink lines between
function patBands(bb, o = {}) {
  const ang = o.ang || 0, w = o.w || 30, cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, rad = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + w;
  const ph = o.ph || 0, ca = Math.cos(ang), sa = Math.sin(ang), seed = o.seed || 41;
  const P = (x, y) => [cx + x * ca - y * sa, cy + x * sa + y * ca];
  let k = 0;
  for (let y = -rad + ph % (2 * w) - 2 * w; y < rad + w; y += w, k++) {
    const a = P(-rad, y), b = P(rad, y);
    if (o.col && k % 2 === 0) {
      const c = P(rad, y + w), d = P(-rad, y + w), pb = pen(seed + k * 3, 8).M(...a).L(...b).L(...c).L(...d).Z();
      inkFill(pb, o.col, { streak: o.streak !== false, mis: 0, sw: o.sw });
    }
    if (o.lw) inkLine(pen(seed + k * 3 + 1, 6).M(...a).L(...b), o.lw, o.line || PAL.ink, { double: false });
  }
}
// rows of chevrons (herringbone), pointing along ang
function patChevrons(bb, o = {}) {
  const pitch = o.pitch || 34, h = o.h || 18, gap = o.gap || 30, ang = o.ang || 0, lw = o.lw || 4;
  const cx = (bb[0] + bb[2]) / 2, cy = (bb[1] + bb[3]) / 2, rad = Math.hypot(bb[2] - bb[0], bb[3] - bb[1]) / 2 + pitch, ca = Math.cos(ang), sa = Math.sin(ang);
  const P = (x, y) => [cx + x * ca - y * sa, cy + x * sa + y * ca];
  let r = 0;
  for (let y = -rad; y < rad; y += gap, r++) {
    const pn = pen((o.seed || 51) + r, 5); pn.M(...P(-rad, y));
    for (let x = -rad; x < rad; x += pitch) { pn.L(...P(x + pitch / 2, y - h / 2)); pn.L(...P(x + pitch, y + h / 2)); }
    inkLine(pn, lw, o.line || PAL.ink, { double: false });
  }
}
// a check of filled squares
function patChecks(bb, o = {}) {
  const s = o.s || 34, R = mulberry(o.seed || 61);
  for (let y = bb[1] - s, j = 0; y < bb[3] + s; y += s, j++) for (let x = bb[0] - s, i = 0; x < bb[2] + s; x += s, i++) {
    if ((i + j) % 2) continue;
    inkFill(pen((o.seed || 61) + i * 37 + j, 6).S([[x + R() * 2, y + R() * 2, 1], [x + s, y + R() * 2, 1], [x + s - R() * 2, y + s, 1], [x, y + s - R() * 2, 1]], true), o.col || WASH3, { mis: 0, streak: false });
  }
}
// scattered dots (a lumpy disc each)
function patDots(bb, o = {}) {
  const s = o.s || 40, r = o.r || 6, R = mulberry(o.seed || 71), pn = pen(o.seed || 71, 2);
  for (let y = bb[1], j = 0; y < bb[3] + s; y += s * .87, j++) for (let x = bb[0] + (j % 2) * s / 2; x < bb[2] + s; x += s) pn.O(x + (R() - .5) * 4, y + (R() - .5) * 4, r, r * .9, .12);
  ctx.fillStyle = o.col || PAL.ink; ctx.fill(inkPath(pn, (o.seed || 71) * 3, .6, .6));
}

// ---------- mural motifs ----------
// a tuft band: spiky fur along key points K (both edges spiky), w = band width, len = tuft length
function furPen(seed, K, w, len, pitch = 26, closedLoop = false) {
  const base = pen(seed, 4).S(K, closedLoop).subs[0].p, R = mulberry(seed * 5 + 1), n = base.length;
  const S = [0]; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(base[i][0] - base[i - 1][0], base[i][1] - base[i - 1][1]));
  const tot = S[n - 1], at = s => { let i = 1; while (i < n - 1 && S[i] < s) i++; const u = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1), a = base[i - 1], b = base[i]; const tx = b[0] - a[0], ty = b[1] - a[1], tl = Math.hypot(tx, ty) || 1; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), -ty / tl, tx / tl, tx / tl, ty / tl]; };
  const side = sd => {
    const pts = [], m = Math.max(2, Math.round(tot / pitch));
    for (let k = 0; k <= m; k++) {
      const s = tot * k / m, [x, y, nx, ny, tx, ty] = at(s), dip = w / 2 * sd, tip = (w / 2 + len * (.55 + R() * .6)) * sd, lean = (R() - .3) * len * .5;
      if (k < m) {
        const [x2, y2, nx2, ny2] = at(s + tot / m * .5);
        pts.push([x + nx * dip, y + ny * dip, 1]);
        pts.push([x2 + nx2 * tip + tx * lean, y2 + ny2 * tip + ty * lean, 1]);
      } else pts.push([x + nx * dip, y + ny * dip, 1]);
    }
    return pts;
  };
  const outer = side(1), inner = side(-1).reverse();
  return pen(seed, 3).S(outer.concat(inner), true);
}
// a starburst (the mural's sparks and suns)
function burstPen(seed, cx, cy, r0, r1, n = 12, rot = 0) {
  const R = mulberry(seed), K = [];
  for (let k = 0; k < n; k++) {
    const a = rot + k / n * TAU, b = rot + (k + .5) / n * TAU, rr1 = r1 * (.85 + R() * .3);
    K.push([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, 1]); K.push([cx + Math.cos(b) * rr1, cy + Math.sin(b) * rr1, 1]);
  }
  return pen(seed, 3).S(K, true);
}
// a spiral (open), turns from r0 to r1
function spiralPen(seed, cx, cy, r0, r1, turns = 2.5, a0 = 0, dir = 1) {
  const K = [], n = Math.ceil(turns * 10);
  for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + dir * u * turns * TAU, r = lerp(r0, r1, u); K.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return pen(seed, 3).S(K, false);
}
// the mural's flame tongue: a wavy body with a curled tip, base centred at (x, y), height h, lean in px
function tonguePen(seed, x, y, w, h, lean = 0, curl = 1) {
  return pen(seed, 3).S([[x - w / 2, y, 1], [x - w * .55 + lean * .2, y - h * .35], [x - w * .1 + lean * .6, y - h * .7], [x + lean + curl * w * .25, y - h, 1],
    [x + lean * .7 + w * .22, y - h * .72], [x + w * .5 + lean * .25, y - h * .38], [x + w / 2, y, 1]], true);
}
