"use strict";
// The serpent: the opener of "How models fail". One great beast, knotted: its body is a trefoil, three loops
// that cross three times, over and under in turn; the head (the same skull as the beasts of the three worlds,
// horned and crested, the mouth cut out with its teeth left standing) lies low at the right of the knot and
// looks left, at the page's words; the tail climbs out of the knot and off the top of the wall. Leaf slits are cut down its
// back. Round it, a few stars, and two small ones with spears on the foot of the wall.
//
// The body is one band drawn along a centre line. Its edges are wobbled ONCE and every pass uses those same
// points, so that where a length of it is laid again over a crossing, the new edge lands exactly on the old one.

const SERP = { cx: 570, cy: 530, ax: 112, ay: 106, w0: 96, w1: 56, t0: .62, t1: 6.75 };

// the centre line from the head to the tip of the tail: the head lies low at the right, facing left (at the page's
// words), and the neck rises out of it into the knot, three loops; out of the knot the tail climbs off the top
function serpentLine() {
  const { cx, cy, ax, ay, t0, t1 } = SERP, at = t => [cx + ax * (Math.sin(t) + 2 * Math.sin(2 * t)), cy - ay * (Math.cos(t) - 2 * Math.cos(2 * t))];
  const K = [[884, 1040], [948, 1026], [988, 948], [978, 840], [930, 730]];
  for (let t = t0; t < t1; t += .3) K.push(at(t));
  const e = at(t1);
  K.push([e[0] + 150, e[1] - 200], [e[0] + 260, e[1] - 420], [e[0] + 300, e[1] - 700]);
  return pen(2600, 3).S(K).subs[0].p;
}
// the band: centre points P, arc length S, half-width at each point, and the two wobbled edges
function serpentBand() {
  const P = serpentLine(), S = cumLen(P), N = normals(P), T = S[S.length - 1], tail = S[S.length - 1] - 600;
  const half = S.map(s => s < tail ? lerp(SERP.w0, SERP.w1, Math.pow(s / tail, 1.2)) / 2 : lerp(SERP.w1, 5, Math.pow((s - tail) / (T - tail), .9)) / 2);
  const L = [], R = [];
  P.forEach((p, i) => { L.push([p[0] + N[i][0] * half[i], p[1] + N[i][1] * half[i]]); R.push([p[0] - N[i][0] * half[i], p[1] - N[i][1] * half[i]]); });
  const sc = inkScale(), wob = Q => inkPts({ p: Q, z: false }, 2611 + Q.length, INK.amp * 1.3, INK.drift * 1.3, sc);
  return { P, S, N, T, half, L: wob(L), R: wob(R) };
}
// where the band crosses itself: for each crossing the two indices, the first passage over and the second under,
// then turn about along the line (over, under, over ...), as a knot is drawn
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
  X.forEach(x => { if (x.over == null || x.under == null) { x.over = x.b; x.under = x.a; } });
  return X;
}
// fill a length of the band, i0..i1, with the wash
function bandFill(B, i0, i1, seed) {
  const p = new Path2D(); p.moveTo(B.L[i0][0], B.L[i0][1]);
  for (let i = i0 + 1; i <= i1; i++) p.lineTo(B.L[i][0], B.L[i][1]);
  for (let i = i1; i >= i0; i--) p.lineTo(B.R[i][0], B.R[i][1]);
  p.closePath();
  ctx.fillStyle = DARK; ctx.fill(p);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = i0; i <= i1; i++) for (const q of [B.L[i], B.R[i]]) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); }
  const bb = [x0, y0, x1, y1];
  inkStreaks(p, bb, DARK, seed, { sw: 40, ang: -1, dark: mix(DARK, '#2a1608', .5), alpha: [.03, .055, .085] });
  inkStreaks(p, bb, DARK, seed + 8, { sw: 32, ang: -1, dark: mix(DARK, '#ffd98a', .55), alpha: [.03, .05, .075] });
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
  // the head is laid over the start of the neck, after the band, so its own contour closes it off
  const P0 = B.P[0], P1 = B.P[12], ang = Math.atan2(P0[1] - P1[1], P0[0] - P1[0]), left = Math.cos(ang) < 0;
  const hk = 1.2, hx = P0[0] + Math.cos(ang) * 66 * hk, hy = P0[1] + Math.sin(ang) * 66 * hk;
  const head = beastHead(2620, headAt(hx, hy, hk, hk * .96, left ? ang - Math.PI : ang, left), hk);
  layer(() => {
    // the whole band, then each length that passes over another laid again on top
    for (let i = 0; i < n - 1; i += 40) bandFill(B, i, Math.min(n - 1, i + 44), 2630 + i);
    bandEdge(B, B.L, 0, n - 1, LW * 2, .3); bandEdge(B, B.R, 0, n - 1, LW * 2, 1.9);
    X.forEach((x, k) => {
      const c = Math.cos(Math.atan2(B.P[x.over + 1][1] - B.P[x.over][1], B.P[x.over + 1][0] - B.P[x.over][0]) - Math.atan2(B.P[x.under + 1][1] - B.P[x.under][1], B.P[x.under + 1][0] - B.P[x.under][0]));
      const m = Math.ceil((B.half[x.under] + 26) / 3 / Math.max(.35, Math.sqrt(1 - c * c)));
      const i0 = Math.max(0, x.over - m), i1 = Math.min(n - 1, x.over + m);
      bandFill(B, i0, i1, 2700 + k * 10);
      bandEdge(B, B.L, i0, i1, LW * 2, .3); bandEdge(B, B.R, i0, i1, LW * 2, 1.9);
    });
    mass(head.pens, DARK, LW, { sw: 40, ang: -1 });
    // leaf slits down the back, clear of the crossings and of the head
    const near = i => X.some(x => Math.abs(i - x.over) * 3 < B.half[x.over] + B.half[x.under] + 44 || Math.abs(i - x.under) * 3 < B.half[x.over] + B.half[x.under] + 44);
    let k = 0; const slits = [];
    for (let s = 150; s < B.T - 520; s += B.half[Math.min(n - 1, Math.round(s / 3))] * 2.9, k++) {
      let i = 1; while (i < n - 1 && B.S[i] < s) i++;
      const h = B.half[i], j = Math.min(n - 1, i + Math.round(h * .9 / 3)), j0 = Math.max(0, i - Math.round(h * .9 / 3));
      if (near(i) || near(j) || near(j0)) continue;
      slits.push(leaf(2750 + k, [B.P[j0], B.P[i], B.P[j]], h * .5));
    }
    cut(slits);
    head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
  });
}

function serpentSky() {
  star(178, 228, 26, 2801); star(312, 118, 20, 2802, { n: 9 }); star(930, 96, 22, 2803); star(980, 930, 18, 2804, { n: 9 });
  star(244, 900, 16, 2805, { n: 9 }); star(860, 1060, 22, 2806);
  [[150, 360], [190, 410], [128, 450]].forEach(([x, y], k) => drop(x, y, .9, 2810 + k));
}
function serpentFolk() {
  // two small ones on the foot of the wall, spears up at the head
  warrior(560, 1232, 118, 2840, { dir: 1, helm: 'horns', weapon: 'spear', shield: 'dots', tone: MID });
  warrior(470, 1236, 104, 2860, { dir: 1, helm: 'plume', weapon: 'trident', tone: LITE });
}
function castSerpent() { serpentSky(); serpentBody(); serpentFolk(); }
section('serpent', { seed: 14, cast: castSerpent, solo: serpentBody });
