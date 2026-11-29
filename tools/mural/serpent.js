"use strict";
// The serpent: the opener of "How models fail". One great beast on the move: it comes in at the top right of the
// wall, its tail a thin whip in small quick bends, throws one loose coil over itself, and pours down the wall in two
// long S-bends that grow as they go, the head leading, low and toward the page's words. The body swells and
// tapers as a snake's does: thin at the neck behind the skull, thickest a third of the way along, narrowing
// steadily to the whip. The head is the same skull as the beasts of the three worlds (horned and crested, the
// mouth cut out with its teeth left standing), the neck arriving at the back of it along the way it looks. Leaf
// slits follow the back, long on the thick of the body and short dashes toward the tail. Round it, a few stars,
// and two small ones with spears on the foot of the wall.
//
// Where the body crosses itself it is drawn as the Urnes carvers draw it: the strand underneath stops short of the
// one on top, a narrow gap of wall either side, and its cut ends carry the pen like any cut through the figure.
// The body is one band along a centre line; its edges are wobbled ONCE and its wash is laid ONCE over the whole of
// it, so where a length is laid again over a crossing its edges and its streaks land exactly on the old ones.

// the centre line, from the tip of the tail to the neck (key points in the section's study frame)
const SERP_K = [[1125, 315], [1075, 356], [1020, 345], [968, 382], [905, 400], [830, 400], [752, 370], [728, 301],
  [776, 247], [862, 244], [920, 293], [930, 376], [900, 455], [830, 517], [745, 565], [700, 640], [712, 724],
  [820, 777], [935, 843], [920, 944], [800, 992], [664, 984]];
const SERP = { w: 116, neck: .58, fat: .3, gap: 24 };

function serpentLine() { return pen(2600, 3).S(SERP_K.slice().reverse()).subs[0].p; }
// the band: centre points P, arc length S, half-width at each point, and the two wobbled edges
function serpentBand() {
  const P = serpentLine(), S = cumLen(P), N = normals(P), T = S[S.length - 1];
  const half = S.map(s => {
    const u = s / T, f = u < SERP.fat ? lerp(SERP.neck, 1, Math.sin(Math.PI / 2 * u / SERP.fat)) : Math.pow((1 - u) / (1 - SERP.fat), .65);
    return Math.max(2.5, SERP.w * f) / 2;
  });
  const L = [], R = [];
  P.forEach((p, i) => { L.push([p[0] + N[i][0] * half[i], p[1] + N[i][1] * half[i]]); R.push([p[0] - N[i][0] * half[i], p[1] - N[i][1] * half[i]]); });
  const sc = inkScale(), wob = Q => inkPts({ p: Q, z: false }, 2611 + Q.length, INK.amp * 1.3, INK.drift * 1.3, sc);
  return { P, S, N, T, half, L: wob(L), R: wob(R) };
}
// where the band crosses itself: for each crossing the two indices; along the line the passages go over, under,
// over ... in turn, so the length nearer the head (the one thrown over) lies on top
function serpentCrossings(P) {
  const hit = (a, b, c, d) => {
    const d1 = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), d2 = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
    const d3 = (d[0] - c[0]) * (a[1] - c[1]) - (d[1] - c[1]) * (a[0] - c[0]), d4 = (d[0] - c[0]) * (b[1] - c[1]) - (d[1] - c[1]) * (b[0] - c[0]);
    return d1 * d2 < 0 && d3 * d4 < 0;
  };
  const X = [];
  for (let i = 0; i < P.length - 1; i++) for (let j = i + 40; j < P.length - 1; j++) if (hit(P[i], P[i + 1], P[j], P[j + 1])) X.push({ a: i, b: j });
  const pass = []; X.forEach((x, k) => { pass.push({ i: x.a, k }); pass.push({ i: x.b, k }); });
  pass.sort((p, q) => p.i - q.i);
  pass.forEach((p, n) => { const x = X[p.k]; if (n % 2 === 0) x.over = p.i; else x.under = p.i; });
  X.forEach(x => { if (x.over == null || x.under == null) { x.over = x.a; x.under = x.b; } });
  return X;
}
// a length of the band, i0..i1, as a path; off > 0 widens it by that much either side (the gap round a crossing)
function bandPath(B, i0, i1, off = 0) {
  const side = (i, d) => off ? [B.P[i][0] + B.N[i][0] * d * (B.half[i] + off), B.P[i][1] + B.N[i][1] * d * (B.half[i] + off)] : (d > 0 ? B.L[i] : B.R[i]);
  const K = [];
  for (let i = i0; i <= i1; i++) K.push(side(i, 1));
  for (let i = i1; i >= i0; i--) K.push(side(i, -1));
  return K;
}
// the wash, laid once over the body's whole extent on a sheet of its own: every length of the band takes its
// colour and streaks from this one sheet
function washSheet(B) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  B.P.forEach(([x, y]) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
  const pad = SERP.w, bb = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
  const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height;
  const keep = ctx, m = ctx.getTransform(); ctx = c.getContext('2d'); ctx.setTransform(m);
  const r = new Path2D(); r.rect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]);
  ctx.fillStyle = DARK; ctx.fill(r);
  inkStreaks(r, bb, DARK, 2630, { sw: 40, ang: -1, dark: mix(DARK, '#2a1608', .5), alpha: [.03, .055, .085] });
  inkStreaks(r, bb, DARK, 2638, { sw: 32, ang: -1, dark: mix(DARK, '#ffd98a', .55), alpha: [.03, .05, .075] });
  ctx = keep;
  return c;
}
function bandFill(B, sheet, i0, i1) {
  const p = new Path2D(), K = bandPath(B, i0, i1);
  p.moveTo(K[0][0], K[0][1]); K.forEach(q => p.lineTo(q[0], q[1])); p.closePath();
  ctx.save(); ctx.clip(p); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet, 0, 0); ctx.restore();
}
// the pen along one edge, i0..i1: its weight swells and thins with the distance along the whole band, so a
// length laid again matches the line under it
function bandEdge(B, Q, i0, i1, lw, ph) {
  ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = Math.max(0, i0); i < Math.min(Q.length - 1, i1); i++) {
    const s = B.S[i], k = .74 + .3 * Math.sin(TAU * s / 240 + ph) + .12 * Math.sin(TAU * s / 88 + ph * 2.3), end = Math.min(1, .3 + (B.T - s) / 60);
    ctx.lineWidth = lw * k * end; ctx.beginPath(); ctx.moveTo(Q[i][0], Q[i][1]); ctx.lineTo(Q[i + 1][0], Q[i + 1][1]); ctx.stroke();
  }
}

function serpentBody() {
  const B = serpentBand(), X = serpentCrossings(B.P), n = B.P.length;
  // the head leads: the neck arrives at the back of the skull along the way it looks, and the head is laid over the
  // end of the neck, so its own contour closes it off
  const P0 = B.P[0], P1 = B.P[14], ang = Math.atan2(P0[1] - P1[1], P0[0] - P1[0]), left = Math.cos(ang) < 0;
  const hk = 1.25, hx = P0[0] + Math.cos(ang) * 70 * hk, hy = P0[1] + Math.sin(ang) * 70 * hk;
  const head = beastHead(2620, headAt(hx, hy, hk, hk * .96, left ? ang - Math.PI : ang, left), hk);
  layer(() => {
    const sheet = washSheet(B);
    for (let i = 0; i < n - 1; i += 40) bandFill(B, sheet, i, Math.min(n - 1, i + 44));
    bandEdge(B, B.L, 0, n - 1, LW * 2, .3); bandEdge(B, B.R, 0, n - 1, LW * 2, 1.9);
    // each crossing: a gap of wall cut round the strand on top (the strand underneath stops short of it, its cut
    // ends lined), then that length of the top strand laid again from the same wash, with the same edges
    X.forEach(x => {
      const a = B.N[x.over], b = B.N[x.under], sin = Math.abs(a[2] * b[3] - a[3] * b[2]);
      const m = Math.ceil((B.half[x.under] + SERP.gap + 14) / 3 / Math.max(.4, sin));
      const i0 = Math.max(0, x.over - m), i1 = Math.min(n - 1, x.over + m);
      cut(pen(2690 + x.over, 3).P(bandPath(B, i0, i1, SERP.gap), true));
      bandFill(B, sheet, Math.max(0, i0 - 2), Math.min(n - 1, i1 + 2));
      bandEdge(B, B.L, i0 - 4, i1 + 4, LW * 2, .3); bandEdge(B, B.R, i0 - 4, i1 + 4, LW * 2, 1.9);
    });
    mass(head.pens, DARK, LW, { sw: 40, ang: -1 });
    // leaf slits that follow the back: their length and width go with the body's, long on the thick of it and
    // short dashes toward the tail; none at a crossing
    const near = i => X.some(x => [x.over, x.under].some(c => Math.abs(B.S[i] - B.S[c]) < B.half[x.over] + B.half[x.under] + SERP.gap + 20));
    const at = s => { let i = 1; while (i < n - 1 && B.S[i] < s) i++; return i; };
    const slits = [];
    for (let s = 70, k = 0; s < B.T - 40; k++) {
      const i = at(s), h = B.half[i];
      if (h < 7) break;
      const len = h * 1.7, j0 = at(s - len / 2), j1 = at(s + len / 2), jm = at(s);
      if (!near(j0) && !near(j1) && !near(jm)) slits.push(leaf(2750 + k, [B.P[j0], B.P[at(s - len / 6)], B.P[at(s + len / 6)], B.P[j1]], h * .34));
      s += len + h * 1.5;
    }
    cut(slits);
    head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
  });
}

function serpentSky() {
  star(178, 228, 26, 2801); star(312, 118, 20, 2802, { n: 9 }); star(600, 96, 22, 2803); star(1000, 470, 18, 2804, { n: 9 });
  star(244, 900, 16, 2805, { n: 9 }); star(985, 1075, 22, 2806);
  [[150, 360], [190, 410], [128, 450]].forEach(([x, y], k) => drop(x, y, .9, 2810 + k));
}
function serpentFolk() {
  // two small ones on the foot of the wall, spears up at the head
  warrior(560, 1232, 118, 2840, { dir: 1, helm: 'horns', weapon: 'spear', shield: 'dots', tone: MID });
  warrior(470, 1236, 104, 2860, { dir: 1, helm: 'plume', weapon: 'trident', tone: LITE });
}
function castSerpent() { serpentSky(); serpentBody(); serpentFolk(); }
section('serpent', { seed: 14, cast: castSerpent, solo: serpentBody });
