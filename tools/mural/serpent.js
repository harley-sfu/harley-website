"use strict";
// The serpent: the opener of "How models fail". The world-serpent, the one said to go round the whole earth: we
// never see all of it, and never its tail. Its body passes through the picture again and again, near and far:
// a far coil, thin, crosses the top of the wall and runs off into the dark behind the words; a nearer one humps
// out of the fire at the left, dives back under it and rises again as an arch behind the two small spear-carriers,
// who come up to its belly; the length that bears the head comes down from the top of the wall in a loose S and
// runs on, hardly narrowing, into the back of the skull (skull and neck one silhouette), the head low at the left
// of the lit wall and looking at the words; and nearest of all, a stretch so thick that only part of it fits, rolls in at the right edge and down
// out of the bottom. Each pass is a different width, as near or far; a nearer pass lies over a farther one the way
// the Urnes carvers lay one strand over another, with a gap of wall either side and the strand underneath
// stopping short, its cut ends lined. The skull is the beasts' of the three worlds (horned and crested, the mouth
// cut out with its teeth left standing). Leaf slits follow each pass and go with its width: large and wide apart
// on the near coil, fine dashes on the far one. Round it, a few stars.
//
// A pass is one band along a centre line, its edges wobbled once. All of them take their wash from one sheet
// laid once over the whole wall, so no length shows a patch where it is laid again; the far ones are washed a
// little paler, toward the wall.

// the passes, far to near. K: the centre line (every end off the picture, but the head pass, which starts at the
// neck); w: its width along the line, as [at the start, at the end] or a function of the distance along it (0..1);
// pale: how far its wash goes toward the wall; pen: the weight of its line
const SERP_PASSES = [
  { name: 'far', K: [[1180, 60], [1000, 120], [850, 190], [640, 250], [420, 330], [180, 420], [-420, 560]], w: [72, 64], pale: .4, pen: .8 },
  { name: 'dive', K: [[-440, 980], [-200, 820], [-40, 760], [120, 760], [262, 860], [322, 1010], [306, 1440]], w: [96, 102], pale: .28, pen: .9 },
  { name: 'arch', K: [[500, 1460], [514, 1232], [612, 1138], [748, 1128], [846, 1204], [872, 1460]], w: [124, 124], pale: .14, pen: .95 },
  { name: 'head', K: [[650, 952], [740, 945], [802, 885], [812, 780], [752, 676], [694, 566], [702, 446], [772, 346], [850, 246], [890, 110], [880, -120]],
    w: u => 156 * (u < .5 ? lerp(.8, 1, Math.sin(Math.PI / 2 * u / .5)) : 1), pale: 0, pen: 1, head: true },
  { name: 'near', K: [[1320, 420], [1140, 600], [1075, 800], [1060, 990], [1000, 1170], [950, 1480]], w: [300, 300], pale: 0, pen: 1.25, deep: .16 }
];
const SERP = { gap: 16 };

// a pass as a band: centre points P, arc length S, normals N, half-width at each point, and the two wobbled edges
function serpentBand(p, seed) {
  const P = pen(seed, 3).S(p.K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1];
  const wf = typeof p.w === 'function' ? p.w : u => lerp(p.w[0], p.w[1], u);
  const half = S.map(s => wf(s / T) / 2);
  const L = [], R = [];
  P.forEach((q, i) => { L.push([q[0] + N[i][0] * half[i], q[1] + N[i][1] * half[i]]); R.push([q[0] - N[i][0] * half[i], q[1] - N[i][1] * half[i]]); });
  const sc = inkScale(), wob = Q => inkPts({ p: Q, z: false }, seed + Q.length, INK.amp * 1.3, INK.drift * 1.3, sc);
  return { P, S, N, T, half, L: wob(L), R: wob(R) };
}
// a length of the band, i0..i1, as key points; off > 0 widens it by that much either side (the gap round it)
function bandPath(B, i0, i1, off = 0) {
  const side = (i, d) => off ? [B.P[i][0] + B.N[i][0] * d * (B.half[i] + off), B.P[i][1] + B.N[i][1] * d * (B.half[i] + off)] : (d > 0 ? B.L[i] : B.R[i]);
  const K = [];
  for (let i = i0; i <= i1; i++) K.push(side(i, 1));
  for (let i = i1; i >= i0; i--) K.push(side(i, -1));
  return K;
}
// the wash, laid once over the whole wall on a sheet of its own
function washSheet() {
  const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height;
  const keep = ctx, m = ctx.getTransform(); ctx = c.getContext('2d'); ctx.setTransform(m);
  const bb = [SECT.x0 - REF.x - 60, -80, SECT.x1 - REF.x + 60, 1440], r = new Path2D(); r.rect(bb[0], bb[1], bb[2] - bb[0], bb[3] - bb[1]);
  ctx.fillStyle = DARK; ctx.fill(r);
  inkStreaks(r, bb, DARK, 2630, { sw: 40, ang: -1, dark: mix(DARK, '#2a1608', .5), alpha: [.03, .055, .085] });
  inkStreaks(r, bb, DARK, 2638, { sw: 32, ang: -1, dark: mix(DARK, '#ffd98a', .55), alpha: [.03, .05, .075] });
  ctx = keep;
  return c;
}
function bandFill(B, sheet, p) {   // (the pass's edges are drawn first and the fill laid over their inner half, as mass() does)
  const path = new Path2D(), K = bandPath(B, 0, B.P.length - 1);
  path.moveTo(K[0][0], K[0][1]); K.forEach(q => path.lineTo(q[0], q[1])); path.closePath();
  ctx.save(); ctx.clip(path);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet, 0, 0); ctx.restore();
  if (p.pale) { ctx.fillStyle = hex(LITE, p.pale); ctx.fill(path); }
  if (p.deep) { ctx.fillStyle = hex('#2a1608', p.deep); ctx.fill(path); }
  ctx.restore();
}
// the pen along one edge: its weight swells and thins with the distance along the band
function bandEdge(B, Q, lw, ph) {
  ctx.strokeStyle = PAL.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < Q.length - 1; i++) {
    const s = B.S[i], k = .74 + .3 * Math.sin(TAU * s / 240 + ph) + .12 * Math.sin(TAU * s / 88 + ph * 2.3);
    ctx.lineWidth = lw * k; ctx.beginPath(); ctx.moveTo(Q[i][0], Q[i][1]); ctx.lineTo(Q[i + 1][0], Q[i + 1][1]); ctx.stroke();
  }
}
// leaf slits along a pass: length and width go with the band's, and so does the spacing
function bandSlits(B, seed, from = 0) {
  const n = B.P.length, at = s => { let i = 1; while (i < n - 1 && B.S[i] < s) i++; return i; }, slits = [];
  for (let s = Math.max(from, B.half[0] * 1.6), k = 0; s < B.T; k++) {
    const h = B.half[at(s)], len = h * 1.7, j0 = at(s - len / 2), j1 = at(s + len / 2);
    if (j1 >= n - 1) break;
    slits.push(leaf(seed + k, [B.P[j0], B.P[at(s - len / 6)], B.P[at(s + len / 6)], B.P[j1]], h * .34));
    s += len + h * 1.6;
  }
  return slits;
}

function serpentBody() {
  layer(() => {
    const sheet = washSheet(), fromSheet = path => { ctx.save(); ctx.clip(path); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(sheet, 0, 0); ctx.restore(); };
    SERP_PASSES.forEach((p, k) => {
      const seed = 2600 + k * 97, B = serpentBand(p, seed), n = B.P.length;
      // a nearer pass first cuts a gap of wall round itself in what lies behind it: the farther strand stops short
      // of it either side, its cut ends lined
      if (k) cut(pen(seed + 5, 3).P(bandPath(B, 0, n - 1, SERP.gap * p.pen), true));
      // the head leads: the neck runs into the back of the skull along the way it looks. Skull and neck are one
      // silhouette, as the mural draws a beast: both outlined first, then both filled from the same wash, so no line
      // falls where they meet
      let head = null;
      if (p.head) {
        const P0 = B.P[0], P1 = B.P[14], ang = Math.atan2(P0[1] - P1[1], P0[0] - P1[0]), left = Math.cos(ang) < 0;
        const hk = 1.25, hx = P0[0] + Math.cos(ang) * 70 * hk, hy = P0[1] + Math.sin(ang) * 70 * hk;
        const T = headAt(hx, hy, hk, hk * .96, left ? ang - Math.PI : ang, left);
        head = beastHead(2620, T, hk);
        // the throat: the back of the skull is shorter than the neck is wide, so a taper from the skull's full
        // height down to the neck's width joins them, with no notch of wall under the jaw
        head.pens.push(tubePen(2690, [T(-10, 6), B.P[0], B.P[12]], [158, B.half[0] * 2 + 16, B.half[12] * 2], [1, 1]));
        head.pens.forEach(pn => press(pn, LW * 2));
      }
      bandEdge(B, B.L, LW * 2 * p.pen, .3 + k); bandEdge(B, B.R, LW * 2 * p.pen, 1.9 + k);
      bandFill(B, sheet, p);
      if (head) { const u = new Path2D(); head.pens.forEach(pn => u.addPath(inkPath(pn, pn.seed * 101, INK.amp, INK.drift))); fromSheet(u); }
      cut(bandSlits(B, seed + 20, p.head ? 300 : 0), { w: CUT_W * p.pen });   // none on the neck behind the skull
      if (head) head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
    });
  });
}

function serpentSky() {
  star(178, 228, 26, 2801); star(312, 118, 20, 2802, { n: 9 }); star(600, 96, 22, 2803); star(560, 520, 18, 2804, { n: 9 });
  star(470, 760, 16, 2805, { n: 9 }); star(70, 620, 22, 2806);
  [[420, 560], [452, 612], [396, 650]].forEach(([x, y], k) => drop(x, y, .9, 2810 + k));
}
function serpentFolk() {
  // two small ones on the foot of the wall, under the arch of it, spears up at the head
  warrior(726, 1232, 118, 2840, { dir: -1, helm: 'horns', weapon: 'spear', shield: 'dots', tone: MID });
  warrior(640, 1236, 104, 2860, { dir: -1, helm: 'plume', weapon: 'trident', tone: LITE });
}
function castSerpent() { serpentSky(); serpentBody(); serpentFolk(); }
section('serpent', { seed: 14, cast: castSerpent, solo: serpentBody });
