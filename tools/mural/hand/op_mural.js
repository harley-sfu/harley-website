// Copied from the release video (docs/harley_explainer_video/op_version/op_mural.js); only the four washes and the skin tone differ.
// op_mural.js: mural-hand figures built on op_ink.js (limbs, fringes, hand-drawn digits,
// storyteller giants in profile and front view, the mural fire). All shapes are authored paths.

// ---- lib ----
// ---- bench lib: shapes to be promoted into op_ink.js ----
// the wall's washes: warm dark brown, amber, honey and a pale gold a shade lighter than the lit wall (brownscale;
// the film's were greys). Skin is the pale gold too.
const DARK = '#633818', MID = '#a5652a', LITE = '#d69a49', WHITE = '#f8df9a';
function cumLen(P) { const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return S; }
function normals(P) { return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; return [-ty / l, tx / l, tx / l, ty / l]; }); }
// a limb: a tube along key points with widths ws (one per key, interpolated), round ends
function tubePen(seed, K, ws, caps = [1, 1]) {
  const P = pen(seed, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1];
  const wAt = s => { const u = s / T * (ws.length - 1), i = Math.min(ws.length - 2, Math.floor(u)); return lerp(ws[i], ws[i + 1], u - i) / 2; };
  const L = [], R = [];
  P.forEach((p, i) => { const w = wAt(S[i]); L.push([p[0] + N[i][0] * w, p[1] + N[i][1] * w]); R.push([p[0] - N[i][0] * w, p[1] - N[i][1] * w]); });
  const cap = (c, n, w, back) => { const out = [], a0 = Math.atan2(n[1], n[0]); for (let k = 1; k < 12; k++) { const a = a0 + (back ? 1 : -1) * Math.PI * k / 12; out.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w]); } return out; };
  const n = P.length, end = caps[1] ? cap(P[n - 1], N[n - 1], wAt(T), false) : [], start = caps[0] ? cap(P[0], [-N[0][0], -N[0][1]], wAt(0), false) : [];
  return pen(seed, 3).P(L.concat(end, R.reverse(), start), true);
}
// a fringe of spikes along one side of key points K (the mural's manes, hems and grass): base edge plus jagged edge
function fringePen(seed, K, w, len, pitch = 26, side = 1, o = {}) {
  const P = pen(seed, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1], Rn = mulberry(seed * 3 + 7);
  const at = s => { let i = 1; while (i < P.length - 1 && S[i] < s) i++; const u = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1); return [lerp(P[i - 1][0], P[i][0], u), lerp(P[i - 1][1], P[i][1], u), N[i][0] * side, N[i][1] * side, N[i][2], N[i][3]]; };
  const m = Math.max(2, Math.round(T / pitch)), out = [];
  for (let k = 0; k <= m; k++) {
    const s = T * k / m, u = k / m, taper = o.taper ? Math.sin(Math.PI * clamp(u * .85 + .08)) : 1, [x, y, nx, ny, tx, ty] = at(s), ww = w * taper;
    out.push([x + nx * ww, y + ny * ww, 1]);
    if (k < m) {
      const [x2, y2, nx2, ny2, tx2, ty2] = at(s + T / m * (.45 + Rn() * .2)), L = len * taper * (.55 + Rn() * .75), lean = (o.lean || 0) * len + (Rn() - .5) * len * .35;
      out.push([x2 + nx2 * (ww + L) + tx2 * lean, y2 + ny2 * (ww + L) + ty2 * lean, 1]);
    }
  }
  const base = P.map(p => [p[0], p[1]]).reverse();
  return pen(seed, 3).S(out.concat(base.filter((_, i) => i % 3 === 0).map(p => [...p, 0])), true);
}
// a mural flame tongue: wavy sides, a tip that curls over; ph animates the wave
function flamePen(seed, x, y, w, h, lean = 0, ph = 0, curl = 1) {
  const s1 = Math.sin(ph) * w * .12, s2 = Math.sin(ph + 1.7) * w * .12;
  const K = [[x - w / 2, y], [x - w * .62 + lean * .12 + s1, y - h * .28], [x - w * .32 + lean * .4 - s2, y - h * .55], [x - w * .22 + lean * .72 + s1, y - h * .8],
    [x + lean + curl * w * .05, y - h, 1], [x + lean * .9 + curl * w * .28, y - h * .9], [x + w * .12 + lean * .68 + s2, y - h * .72],
    [x + w * .36 + lean * .4 - s1, y - h * .45], [x + w * .5 + lean * .12, y - h * .2], [x + w / 2, y]];
  return pen(seed, 3).S(K, true);
}
// grey halo: a wide marker stroke around a shape, drawn before its fill
function halo(pn, wpx, col = LITE) {
  const sc = inkScale(); ctx.lineJoin = 'round'; ctx.lineWidth = wpx * 2 / sc; ctx.strokeStyle = col; ctx.stroke(inkPath(pn, pn.seed * 101 + 9, INK.amp * 1.5, INK.drift * 1.5));
}

// ---- lib2_giant ----
// ---- hand-drawn digits (single strokes in a 0..1 box, h tall, .62h wide) ----
const DIGITS = {
  0: [[.5, 0], [.88, .3], [.82, .78], [.45, 1], [.12, .7], [.15, .22]],
  1: [[.22, .22, 1], [.55, 0, 1], [.55, 1, 1]],
  2: [[.1, .25], [.4, .01], [.82, .12], [.8, .4], [.12, 1, 1], [.92, .98, 1]],
  3: [[.1, .12], [.48, 0], [.82, .16], [.72, .38], [.4, .47, 1], [.82, .6], [.85, .86], [.48, 1], [.08, .88]],
  4: [[.7, 1, 1], [.68, 0, 1], [.06, .68, 1], [.96, .68, 1]],
  5: [[.86, 0, 1], [.22, .02, 1], [.16, .46, 1], [.5, .36], [.85, .58], [.8, .9], [.45, 1], [.08, .86]],
  6: [[.8, .06], [.42, 0], [.14, .38], [.14, .78], [.45, 1], [.84, .8], [.8, .55], [.48, .45], [.15, .62]],
  7: [[.08, .02, 1], [.92, 0, 1], [.38, 1, 1]],
  8: [[.5, .46], [.82, .24], [.5, 0], [.18, .22], [.5, .46], [.86, .72], [.5, 1], [.14, .72], [.5, .46]],
  9: [[.85, .38], [.48, .55], [.15, .32], [.3, .04], [.66, 0], [.86, .3], [.8, .7], [.48, 1], [.16, .9]],
};
function inkNumber(n, cx, cy, h, lw, col = PAL.ink, seed = 5) {
  const s = String(n), w = h * .62, gap = h * .14, tot = s.length * w + (s.length - 1) * gap;
  [...s].forEach((ch, i) => {
    const x0 = cx - tot / 2 + i * (w + gap), y0 = cy - h / 2, closed = ch === '0';
    inkLine(pen(seed + i * 11 + n, 2).S(DIGITS[ch].map(p => [x0 + p[0] * w, y0 + p[1] * h, p[2] || 0]), closed), lw, col, { amp: .5, drift: .6 });
  });
}


// ---- lib3_giant ----
// ---- the storyteller giant v3 ----
// profile faces +x; ground y = 0; about 560 units tall seated. sp holds the look, pose holds talk/gest.
function jitterRow(seed, n, x0, x1, y0, y1, fn) { const R = mulberry(seed); for (let k = 0; k < n; k++) { const u = (k + .5 + (R() - .5) * .35) / n; fn(lerp(x0, x1, u), lerp(y0, y1, u) + (R() - .5) * 3, R); } }
const LWG = 7, SKINT = '#f1cf86';
function dotsAlong(seed, pts, r, col) { const pn = pen(seed, 2); pts.forEach(([x, y], k) => pn.O(x, y, r, r * .95, .12)); ctx.fillStyle = col; ctx.fill(inkPath(pn, seed, .3, .3)); }
// ---------- seats ----------
function seatShape(sp, x0 = -190, x1 = 60, top = -150) {
  const sd = sp.seed, k = sp.seat || 'stone';
  if (k === 'barrel') {
    const b = pen(sd + 80).S([[x0 + 10, -4, 1], [x0, top * .5], [x0 + 10, top, 1], [x1 - 10, top, 1], [x1, top * .5], [x1 - 10, -4, 1]], true);
    inkShape(b, LITE, LWG, { pattern: bb => { for (let x = x0 + 50; x < x1 - 20; x += 62) inkLine(pen(sd + x, 4).M(x, top).Q(x + 6, top * .5, x, -4), 4); } });
    for (const y of [top + 26, -30]) inkShape(pen(sd + 81 + y, 3).S([[x0 - 4, y - 9], [(x0 + x1) / 2, y - 13], [x1 + 4, y - 9], [x1 + 4, y + 9], [(x0 + x1) / 2, y + 13], [x0 - 4, y + 9]], true), DARK, 4, { streak: false });
  } else if (k === 'stump') {
    const b = pen(sd + 80).S([[x0, -4, 1], [x0 + 14, top * .55], [x0 + 6, top + 6, 1], [x1 - 6, top, 1], [x1 - 12, top * .5], [x1 + 8, -4, 1]], true);
    inkShape(b, MID, LWG, { pattern: bb => { for (let x = x0 + 34; x < x1 - 10; x += 40) inkLine(pen(sd + x, 4).S([[x, top + 14], [x + 8, top * .5], [x - 4, -10]]), 4); } });
    inkShape(pen(sd + 81).O((x0 + x1) / 2, top + 2, (x1 - x0) / 2 - 4, 16, .05), LITE, 5, { streak: false });
    inkLine(pen(sd + 82, 2).O((x0 + x1) / 2, top + 2, (x1 - x0) / 4, 7, .1), 3.5, PAL.ink, { double: false });
  } else {
    const st = pen(sd + 80).S([[x0 + 10, -4, 1], [x0 - 4, top * .45], [x0 + 30, top - 6], [(x0 + x1) / 2, top - 22], [x1 - 10, top + 4], [x1 + 12, top * .4], [x1 + 4, -4, 1]], true);
    inkShape(st, sp.seatTone || MID, LWG);
    inkLine(pen(sd + 83, 3).S([[x0 + 60, top + 20], [x0 + 80, top + 50], [x0 + 66, top + 80]]), 4);
    const R = mulberry(sd); dotsAlong(sd + 85, [0, 1, 2].map(i => [lerp(x0 + 40, x1 - 30, i / 2) + R() * 10, -36 + R() * 8]), 4.5, PAL.ink);
  }
}
// ---------- legs ----------
function legSide(sp, far) {
  const sd = sp.seed + (far ? 200 : 0), dx = far ? -46 : 0, dy = far ? -8 : 0;
  const tone = far ? mix(sp.legs || LITE, PAL.ink, .3) : (sp.legs || LITE);
  const leg = tubePen(sd + 90, [[-30 + dx, -178 + dy], [150 + dx, -190 + dy], [170 + dx, -110 + dy], [176 + dx, -50]], [104, 92, 76, 70], [1, 0]);
  inkShape(leg, tone, LWG, { pattern: sp.legPat === 'stripe' ? (bb => { for (let x = bb[0] + 14; x < bb[2]; x += 32) inkLine(pen(sd + x, 4).M(x, bb[1]).L(x + 8, bb[3]), 4); }) : null });
  if (sp.wraps) for (let k = 0; k < 3; k++) { const y = -146 + k * 32 + dy; inkLine(pen(sd + 91 + k, 3).M(136 + dx, y + 10).Q(172 + dx, y - 6, 214 + dx, y + 6), 4.5); }
  const boot = pen(sd + 92).S([[132 + dx, -76 + dy], [214 + dx, -80 + dy], [252 + dx, -46 + dy], [258 + dx, -4, 1], [128 + dx, -4, 1]], true);
  inkShape(boot, far ? mix(DARK, MID, .3) : DARK, LWG, { streak: false });
  if (!far) { inkLine(pen(sd + 93, 3).M(136, -50).Q(196, -60, 248, -42), 4, WHITE, { double: false }); if (sp.bootFur) inkShape(fringePen(sd + 94, [[124, -78], [214, -84]], 8, 18, 14, -1), WHITE, 4, { streak: false }); }
}
// ---------- torso ----------
const TORSO_K = [[-46, -396], [-122, -378], [-162, -330], [-170, -250], [-164, -178], [-140, -150, 1], [60, -146, 1], [122, -176], [142, -236], [124, -300], [92, -352], [34, -394]];
function bandsIn(sp, clipP, bands, xs = [-190, -30, 150]) {
  const sd = sp.seed;
  ctx.save(); ctx.clip(clipP);
  for (const [kind, y, h] of bands) {
    const bandK = yy => [[xs[0], yy - 12], [xs[1], yy + 8], [xs[2], yy - 6]];
    const strip = pen(sd + 4 + y, 4).S(bandK(y).concat(bandK(y + h).reverse()), true);
    const fillT = sp.body === LITE || sp.body === WHITE ? MID : WHITE;
    inkFill(strip, fillT, { streak: fillT !== WHITE, mis: 1 });
    ctx.save(); ctx.clip(inkPath(strip, sd)); const bb = [xs[0] - 10, y - 14, xs[2] + 10, y + h + 14], lc = PAL.ink;
    if (kind === 'chev') patChevrons(bb, { pitch: 30, h: h * .5, gap: h * 2, lw: 4.5, line: lc, seed: sd });
    if (kind === 'dots') { const pn = pen(sd + 9, 2); jitterRow(sd + y, 10, xs[0] + 10, xs[2] - 10, y + h / 2, y + h / 2, (x, yy, R) => pn.O(x, yy - x * .02, h * .2 + R() * 2, h * .2, .12)); ctx.fillStyle = lc; ctx.fill(inkPath(pn, sd, .5, .5)); }
    if (kind === 'zig') { const pn = pen(sd + 10, 3).M(xs[0], y + h * .8); for (let x = xs[0]; x < xs[2] + 20; x += 26) { pn.L(x + 13, y + h * .2 - x * .03); pn.L(x + 26, y + h * .8 - x * .03); } inkLine(pn, 4.5, lc, { double: false }); }
    if (kind === 'checks') patChecks(bb, { s: h / 2, col: DARK, seed: sd });
    if (kind === 'ring') { const pn = pen(sd + 11, 2); jitterRow(sd + y, 6, xs[0] + 20, xs[2] - 20, y + h / 2, y + h / 2, (x, yy) => pn.O(x, yy, h * .3, h * .3, .05)); ctx.lineWidth = 4; ctx.strokeStyle = lc; ctx.stroke(inkPath(pn, sd, .4, .4)); }
    ctx.restore();
    inkLine(pen(sd + 5 + y, 4).S(bandK(y)), 5); inkLine(pen(sd + 6 + y, 4).S(bandK(y + h)), 5);
  }
  ctx.restore();
}
function beltIn(sp, by, xs = [-190, -30, 150], buckleX = 84) {
  const sd = sp.seed;
  const belt = pen(sd + 12, 4).S([[xs[0], by - 14], [xs[1], by + 2], [xs[2], by - 12], [xs[2], by + 16], [xs[1], by + 30], [xs[0], by + 16]], true);
  inkShape(belt, DARK, 5, { streak: false });
  if (buckleX != null) inkShape(pen(sd + 13, 3).S([[buckleX - 20, by - 16, 1], [buckleX + 20, by - 19, 1], [buckleX + 21, by + 22, 1], [buckleX - 19, by + 24, 1]], true), sp.buckle || LITE, 5, { streak: false, pattern: bb => inkLine(pen(sd + 14, 2).S([[buckleX - 8, by - 6, 1], [buckleX + 8, by - 7, 1], [buckleX + 8, by + 10, 1], [buckleX - 8, by + 11, 1]], true), 3.5) });
}
function torsoSide(sp) {
  const sd = sp.seed;
  const body = pen(sd + 2).S(TORSO_K, true);
  const bp = inkFill(body, sp.body);
  bandsIn(sp, bp, sp.bands || [['chev', -270, 36]]);
  ctx.save(); ctx.clip(bp); if (sp.belt !== false) beltIn(sp, -190); ctx.restore();
  inkLine(body, LWG);
  const hem = fringePen(sd + 15, [[-146, -152], [-40, -146], [64, -150]], 0, 22, 18, 1);
  inkShape(hem, sp.body, 5, { streak: false });
  if (sp.cape === 'fur') { const fm = fringePen(sd + 16, [[-160, -326], [-90, -384], [10, -404], [96, -352]], 34, 30, 22, 1); halo(fm, 4); inkShape(fm, sp.capeTone || WHITE, LWG, { streak: false }); }
}
// cloak behind the back: smooth, falls to the ground, fringe hem
function cloakSide(sp) {
  const sd = sp.seed;
  const cl = pen(sd + 17).S([[-30, -400], [-140, -370], [-206, -250], [-236, -110], [-250, -4, 1], [-120, -4, 1], [-150, -200], [-70, -340]], true);
  halo(cl, 4); inkShape(cl, sp.capeTone || DARK, LWG, { streak: sp.capeTone && sp.capeTone !== DARK });
  inkShape(fringePen(sd + 18, [[-250, -10], [-185, -8], [-122, -12]], 0, 20, 16, 1), sp.capeTone || DARK, 4, { streak: false });
  inkLine(pen(sd + 19, 3).S([[-170, -300], [-200, -170], [-212, -40]]), 4, sp.capeTone === DARK || !sp.capeTone ? MID : PAL.ink, { double: false });
}
// ---------- shield, leaning on the seat ----------
function shieldShape(sp, num, x, y, r, tilt = 0) {
  const sd = sp.seed;
  const sh = pen(sd + 20).O(x, y, r, r * .97, .035, tilt);
  halo(sh, 4, MID); inkShape(sh, sp.shield || MID, LWG);
  if (sp.shieldPat === 'wedge') { ctx.save(); ctx.clip(inkPath(sh, sd)); for (let k = 0; k < 8; k += 2) { const a0 = k / 8 * TAU + .3, a1 = (k + 1) / 8 * TAU + .3; inkFill(pen(sd + 21 + k, 4).M(x, y).L(x + Math.cos(a0) * r * 1.2, y + Math.sin(a0) * r * 1.2).L(x + Math.cos(a1) * r * 1.2, y + Math.sin(a1) * r * 1.2).Z(), DARK, { streak: false, mis: 0 }); } ctx.restore(); inkLine(sh, LWG); }
  if (sp.shieldPat === 'spiral') { ctx.save(); ctx.clip(inkPath(sh, sd)); inkLine(spiralPen(sd + 22, x, y, r * .7, r * .98, .9, 0), 4); ctx.restore(); }
  const boss = pen(sd + 23).O(x, y, r * .66, r * .64, .04); inkShape(boss, WHITE, 5, { streak: false });
  if (!sp.shieldPat) { const R = mulberry(sd + 24), pts = []; for (let k = 0; k < 11; k++) { const a = (k + (R() - .5) * .3) / 11 * TAU + .2; pts.push([x + Math.cos(a) * r * .83, y + Math.sin(a) * r * .83]); } dotsAlong(sd + 25, pts, 5.5, sp.shield === DARK ? WHITE : PAL.ink); }
  ctx.save(); const m = ctx.getTransform(); if (m.a < 0) { ctx.translate(x, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
  inkNumber(num, x, y + 2, r * .76, 10, PAL.ink, sd);
  ctx.restore();
}
// ---------- arms and hands ----------
function armSide(sp, sx, sy, ex, ey, hx, hy, far) {
  const sd = sp.seed + (far ? 300 : 0), skin = far ? mix(sp.skin || SKINT, PAL.ink, .2) : (sp.skin || SKINT);
  // a bare arm: shoulder cap of tunic, then skin; an arm ring above the elbow and a dark bracer on the forearm
  const arm = tubePen(sd + 30, [[sx, sy], [ex, ey], [hx, hy]], [86, 70, 60]);
  inkShape(arm, skin, LWG, { streak: false });
  const P = pen(sd, 3).S([[sx, sy], [ex, ey], [hx, hy]]).subs[0].p, S = cumLen(P), T = S[S.length - 1], N = normals(P);
  const at = u => { let i = 1; while (i < P.length - 1 && S[i] < u * T) i++; return i; };
  const band = (u0, u1, tone, pat, seed) => {
    const i0 = at(u0), i1 = at(u1), w0 = lerp(86, 60, u0) / 2 + 3, w1 = lerp(86, 60, u1) / 2 + 3;
    const Q = [];
    for (let i = i0; i <= i1; i++) Q.push([P[i][0] + N[i][0] * lerp(w0, w1, (i - i0) / Math.max(1, i1 - i0)), P[i][1] + N[i][1] * lerp(w0, w1, (i - i0) / Math.max(1, i1 - i0))]);
    for (let i = i1; i >= i0; i--) Q.push([P[i][0] - N[i][0] * lerp(w0, w1, (i - i0) / Math.max(1, i1 - i0)), P[i][1] - N[i][1] * lerp(w0, w1, (i - i0) / Math.max(1, i1 - i0))]);
    const bp = pen(seed, 3).P(Q, true); inkShape(bp, tone, 5, { streak: false });
    if (pat) { const pts = []; for (let i = i0 + 2; i < i1 - 1; i += 4) pts.push([P[i][0], P[i][1]]); dotsAlong(seed + 1, pts, 4.5, WHITE); }
  };
  // shoulder cap in the tunic colour
  if (sp.tattoo) { ctx.save(); ctx.clip(inkPath(arm, sd * 101)); const i = at(.2), j = at(.32), mx = (P[i][0] + P[j][0]) / 2, my = (P[i][1] + P[j][1]) / 2, ang = Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]);
    ctx.translate(mx, my); ctx.rotate(ang);
    if (sp.tattoo === 'spiral') inkLine(spiralPen(sd + 37, 0, 0, 3, 22, 2.2, 0), 3.5, PAL.ink, { double: false });
    else { const pn = pen(sd + 38, 2).M(-34, -10); for (let x = -34; x < 34; x += 12) { pn.L(x + 6, 10); pn.L(x + 12, -10); } inkLine(pn, 3.5, PAL.ink, { double: false }); }
    ctx.restore(); }
  if (!sp.noRing) band(.36, .44, LITE, false, sd + 34);
  band(.72, .94, sp.bracer || DARK, true, sd + 36);
  return Math.atan2(hy - ey, hx - ex);
}
// ---- hands as the mural draws them: the arm ends in a mitten, fingers are scallops cut by short notch strokes, the thumb a small lobe ----
// wrist at (0, 0); the hand points along +x after rotate(a); side = 1 puts the thumb on -y, -1 mirrors it
function handOutline(kind) {
  if (kind === 'open') return {
    K: [[-14, 28, 1], [24, 32], [52, 31], [66, 26], [73, 21], [65, 14, 1], [79, 10], [83, 3], [73, -2, 1], [83, -6], [85, -12], [75, -16, 1], [81, -20], [79, -26], [66, -28],
      [52, -28, 1], [56, -40], [58, -52], [50, -55], [40, -46], [26, -32, 1], [-14, -28, 1]],
    N: [[[65, 14], [48, 15]], [[73, -2], [54, -2]], [[75, -16], [56, -15]]], T: [[[46, -30], [34, -24]]] };
  if (kind === 'point') return {   // index straight out along the thumb side, the other three curled under it, the thumb tucked across them
    K: [[-14, 28, 1], [18, 32], [42, 32], [54, 28], [59, 21], [52, 15, 1], [60, 10], [60, 3], [52, -1, 1], [57, -5], [56, -8, 1], [84, -9], [97, -12], [98, -19], [88, -24],
      [54, -26], [24, -30], [-14, -28, 1]],
    N: [[[52, 15], [38, 16]], [[52, -1], [40, 0]], [[56, -8], [44, -9]]], T: [[[20, -27], [36, -16], [52, -12]]] };
  return {   // fist / grip
    K: [[-14, 28, 1], [18, 32], [42, 32], [55, 26], [59, 19], [52, 12, 1], [60, 6], [61, -1], [53, -5, 1], [60, -11], [58, -19], [50, -24],
      [44, -26, 1], [50, -38], [44, -45], [30, -41], [18, -30, 1], [-14, -28, 1]],
    N: [[[52, 12], [37, 13]], [[53, -5], [38, -5]]], T: [[[44, -26], [28, -22]]] };
}
function mittHand(seed, x, y, a, skin, kind = 'fist', side = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, side);
  const o = handOutline(kind === 'grip' ? 'fist' : kind);
  inkShape(pen(seed, 3).S(o.K, true), skin, 6, { streak: false });
  o.N.forEach((P, k) => inkLine(pen(seed + 10 + k, 2).S(P), 4, PAL.ink, { double: false }));
  o.T.forEach((P, k) => inkLine(pen(seed + 20 + k, 2).S(P), 3.5, PAL.ink, { double: false }));
  ctx.restore();
}
// a drinking horn held upright in a fist
function drinkHorn(seed, x, y, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const h = tubePen(seed, [[20, -60], [24, -10], [4, 40], [-26, 58]], [52, 40, 24, 4], [1, 0]);
  inkShape(h, WHITE, 6, { streak: false });
  for (const u of [-46, -24]) inkLine(pen(seed + u, 2).M(-4, u).Q(22, u + 6, 46, u), 4);
  inkShape(pen(seed + 3).O(20, -62, 26, 8, .06), DARK, 4, { streak: false });
  ctx.restore();
}
// ---------- heads ----------
function hornPen(seed, x, y, dir = 1, len = 1, curl = 1) {
  return tubePen(seed, [[x, y], [x + dir * 52 * len, y - 22 * len], [x + dir * 74 * len, y - 80 * len], [x + dir * (74 - 30 * curl) * len, y - 132 * len]], [48, 36, 18, 3], [1, 0]);
}
function giantHeadSide(sp, jaw) {
  const sd = sp.seed, skin = sp.skin || SKINT, hair = sp.hair || DARK, nose = sp.nose || 'bulb';
  // far horn (forward) behind the head
  if (sp.helm === 'horns') inkShape(hornPen(sd + 60, 56, -138, 1, .9, .7), mix(WHITE, MID, .45), LWG, { streak: false });
  if (sp.helm === 'wings') inkShape(fringePen(sd + 61, [[40, -150], [90, -200], [140, -216]], 12, 40, 18, 1, { taper: true }), LITE, 5, { streak: false });
  if (sp.helm === 'braids' || sp.helm === 'bare') { const br = tubePen(sd + 62, [[-30, -40], [-52, 40], [-44, 130]], [34, 28, 18]); inkShape(br, mix(hair, PAL.ink, .25), 6, { streak: false }); }
  const N = { bulb: [[94, -92], [116, -84], [138, -68], [136, -48], [118, -42, 1]], hook: [[96, -92], [124, -80], [142, -56, 1], [126, -52], [118, -42, 1]], wedge: [[96, -92], [146, -56, 1], [118, -44, 1]] }[nose];
  const F = [[-40, -14], [-54, -76], [-30, -128], [30, -148], [80, -130], [100, -104, 1]].concat(N, [[116, -34, 1], [124, -24 + jaw * .4, 1], [134, 8 + jaw, 1], [102, 28 + jaw], [36, 24 + jaw * .7], [-14, 10]]);
  const face = pen(sd + 40).S(F, true);
  halo(face, 4); inkShape(face, skin, LWG, { streak: false });
  // beard: a mass from ear to chin hanging in tufts, in the hair colour
  if (sp.beard && sp.beard !== 'none') {
    const L = sp.beard === 'long' ? 150 : sp.beard === 'short' ? 64 : 100, R = mulberry(sd + 42), n = sp.beard === 'short' ? 3 : 4, tuft = [];
    for (let k = 0; k <= n; k++) { const u = k / n; tuft.push([lerp(134, -6, u) + (R() - .5) * 10, lerp(16, 36, u) + jaw * (1 - u * .5) + L * (1 - Math.abs(u - .4) * .95) * (.8 + R() * .3), 1]); if (k < n) tuft.push([lerp(134, -6, u + .5 / n), lerp(16, 36, u + .5 / n) + jaw + L * .5 * (1 - Math.abs(u - .4)), 1]); }
    const bp = pen(sd + 41, 3).S([[-36, -56, 1], [-6, -24], [40, -10 + jaw * .4], [72, -4 + jaw * .7], [138, 6 + jaw, 1]].concat(tuft, [[-44, -4, 1]]), true);
    halo(bp, 4); inkShape(bp, hair, LWG, { streak: hair !== DARK });
    const lc = hair === DARK ? MID : PAL.ink;
    if (sp.beard === 'braid') for (const bx of [40, 104]) { inkShape(tubePen(sd + 59 + bx, [[bx, 40 + jaw], [bx + 4, 110 + jaw], [bx - 2, 170 + jaw]], [30, 24, 16]), hair, 5, { streak: false }); for (let k = 0; k < 3; k++) inkLine(pen(sd + bx + k, 2).M(bx - 12, 70 + k * 30 + jaw).Q(bx + 2, 80 + k * 30 + jaw, bx + 14, 68 + k * 30 + jaw), 3.5, lc, { double: false }); inkShape(pen(sd + bx + 9, 2).O(bx - 1, 176 + jaw, 12, 9, .1), WHITE, 3.5, { streak: false }); }
    inkLine(pen(sd + 43, 3).S([[56, 14 + jaw], [64, 54 + jaw], [56, 84 + jaw]]), 4, lc, { double: false }); inkLine(pen(sd + 44, 3).S([[98, 24 + jaw], [102, 60 + jaw]]), 4, lc, { double: false }); inkLine(pen(sd + 47, 3).S([[16, 4 + jaw], [14, 40 + jaw]]), 4, lc, { double: false });
    // moustache over the lip
    inkShape(pen(sd + 48, 2).S([[120, -44, 1], [96, -48], [70, -40], [62, -26, 1], [84, -32], [110, -32]], true), hair, 5, { streak: false });
  }
  // mouth: open and laughing, teeth top and bottom
  const mo = pen(sd + 45, 2).S([[118, -32, 1], [76, -34], [62, -20 + jaw * .4], [72, -2 + jaw], [126, -4 + jaw, 1]], true);
  inkShape(mo, DARK, 5, { streak: false });
  ctx.save(); ctx.clip(inkPath(mo, sd));
  jitterRow(sd + 46, 4, 76, 120, -34, -34, (x, y, R) => inkShape(pen(sd + x | 0, 2).S([[x - 6, y, 1], [x + 6, y, 1], [x + 5, y + 11 + R() * 3, 1], [x - 5, y + 11, 1]], true), WHITE, 3, { streak: false, double: false }));
  if (jaw > 4) jitterRow(sd + 47, 3, 82, 120, -4 + jaw, -4 + jaw, (x, y, R) => inkShape(pen(sd + x | 0, 2).S([[x - 6, y, 1], [x + 6, y, 1], [x + 5, y - 10 - R() * 2, 1], [x - 5, y - 10, 1]], true), WHITE, 3, { streak: false, double: false }));
  ctx.restore();
  if (sp.squint) inkTaper(pen(sd + 49, 2).S([[60, -96], [74, -104], [88, -96]]), 7, 5);
  else inkShape(pen(sd + 49, 2).O(77, -95, 7.5, 8.5, .1), PAL.ink, 0);
  inkTaper(pen(sd + 50, 2).S([[48, -114], [76, -124], [104, -106]]), 14, 6);
  inkLine(pen(sd + 51, 2).S([[64, -46], [58, -64], [68, -80]]), 4.5);
  if (sp.patch) { inkLine(pen(sd + 54, 2).M(-40, -118).Q(30, -112, 104, -84), 4.5); inkShape(pen(sd + 55, 2).S([[62, -110], [92, -106], [94, -84], [66, -78]], true), DARK, 4, { streak: false }); }
  if (sp.scar) { inkLine(pen(sd + 56, 2).M(30, -70).L(50, -36), 4); for (let k = 0; k < 3; k++) inkLine(pen(sd + 57 + k, 2).M(32 + k * 7, -60 + k * 10).L(46 + k * 7, -64 + k * 10), 3, PAL.ink, { double: false }); }
  // ear: a C at the side of the head
  inkShape(pen(sd + 52, 2).S([[-6, -86], [8, -100], [26, -88], [24, -62], [6, -50], [0, -64]], true), skin, 5, { streak: false });
  inkLine(pen(sd + 53, 2).S([[8, -86], [15, -75], [8, -64]]), 3.5, PAL.ink, { double: false });
  if (sp.earring) inkLine(pen(sd + 58, 2).O(10, -40, 9, 11, .1), 4.5, PAL.gold ? '#b58a3a' : PAL.ink, { double: false });
  helmFront(sp);
}
function helmFront(sp) {
  const sd = sp.seed, h = sp.helm, hair = sp.hair || DARK;
  if (h === 'braids' || h === 'bare') {
    const hairP = pen(sd + 70).S([[-48, -18], [-60, -96], [-24, -148], [40, -158], [92, -128], [102, -108, 1], [50, -122], [10, -108], [-16, -60], [-22, -14]], true);
    inkShape(hairP, hair, LWG, { streak: hair !== DARK });
    if (h === 'braids') { inkShape(tubePen(sd + 71, [[-36, -44], [-62, 40], [-54, 140]], [36, 30, 20]), hair, 6, { streak: false }); for (let k = 0; k < 4; k++) inkLine(pen(sd + 72 + k, 3).M(-78 + k * 2, -6 + k * 36).Q(-60, 4 + k * 36, -42 - k * 2, -8 + k * 36), 4, hair === DARK ? MID : PAL.ink, { double: false }); inkShape(pen(sd + 76, 2).O(-54, 146, 16, 11, .1), WHITE, 4, { streak: false }); }
    if (sp.circlet) { inkShape(pen(sd + 77, 3).S([[-58, -84, 1], [20, -112], [100, -112, 1], [100, -98, 1], [20, -98], [-58, -70, 1]], true), LITE, 4, { streak: false }); }
    return;
  }
  if (h === 'hood') {
    const hood = fringePen(sd + 77, [[-56, 4], [-66, -100], [-20, -160], [56, -160], [106, -112]], 26, 18, 20, 1);
    inkShape(hood, sp.helmTone || MID, LWG);
    inkShape(pen(sd + 78).S([[-6, -150], [14, -204, 1], [44, -158]], true), sp.helmTone || MID, LWG, { streak: false });
    inkShape(pen(sd + 79).S([[48, -156], [74, -198, 1], [94, -136]], true), sp.helmTone || MID, LWG, { streak: false });
    dotsAlong(sd + 79, [[14, -184], [72, -178]], 0, PAL.ink);
    return;
  }
  const dome = pen(sd + 80).S([[-58, -76, 1], [-58, -122], [-14, -166], [52, -170], [100, -134], [108, -104, 1], [30, -110], [-24, -96]], true);
  inkShape(dome, sp.helmTone || DARK, LWG, { streak: !!sp.helmTone && sp.helmTone !== DARK });
  if (h === 'nasal') inkShape(pen(sd + 81, 2).S([[88, -114, 1], [102, -114, 1], [108, -72, 1], [96, -70, 1]], true), MID, 5, { streak: false });
  const rim = pen(sd + 82, 3).S([[-62, -70, 1], [-24, -86], [30, -98], [114, -94, 1], [112, -118, 1], [28, -122], [-24, -110], [-62, -96, 1]], true);
  inkShape(rim, MID, 5);
  const R = mulberry(sd + 84), pts = []; for (let k = 0; k < 6; k++) pts.push([-46 + k * 27 + (R() - .5) * 5, -96 - k * 2.2 + (R() - .5) * 3]); dotsAlong(sd + 83, pts, 4.4, WHITE);
  if (h === 'horns') inkShape(hornPen(sd + 85, 10, -142, -1, 1.05, 1), WHITE, LWG, { streak: false });
  if (h === 'bull') { inkShape(hornPen(sd + 86, 60, -150, 1, .9, -.4), WHITE, LWG, { streak: false }); }
  if (h === 'spike') inkShape(pen(sd + 87).S([[6, -162, 1], [38, -254, 1], [64, -164, 1]], true), MID, LWG, { streak: false });
  if (h === 'wings') inkShape(fringePen(sd + 88, [[10, -150], [-40, -208], [-104, -236]], 14, 52, 20, -1, { taper: true }), WHITE, 6, { streak: false });
  if (h === 'crown') inkShape(pen(sd + 89).S([[-38, -150, 1], [-36, -208, 1], [-12, -174, 1], [14, -222, 1], [36, -178, 1], [62, -214, 1], [78, -152, 1]], true), WHITE, 6, { streak: false });
}
// ---------- the whole giant, side view ----------
function giantSide(sp, num, talk = 0, gest = 0) {
  const sd = sp.seed, jaw = talk * 20;
  if (sp.cape === 'cloak') cloakSide(sp);
  legSide(sp, true);
  seatShape(sp);
  legSide(sp, false);
  // far arm, rests on the far knee
  armSide(sp, -36, -320, 46, -232, 104, -214, true);
  torsoSide(sp);
  shieldShape(sp, num, sp.shieldX || -196, sp.shieldY || -94, sp.shieldR || 90, -.1);
  ctx.save(); ctx.translate(sp.headX || 44, sp.headY || -384); ctx.rotate((sp.tilt || 0) - talk * .05); giantHeadSide(sp, jaw); ctx.restore();
  const hand = sp.hand || 'fist';
  const sx = 6, sy = -318, ex = lerp(80, 128, gest), ey = lerp(-214, -244, gest), hx = lerp(158, 206, gest), hy = lerp(-200, -346, gest);
  const a = armSide(sp, sx, sy, ex, ey, hx, hy, false);
  const ha = hand === 'open' ? lerp(a, -1.0, gest * .6) : a;
  if (hand === 'horn') { mittHand(sd + 40, hx + Math.cos(a) * 16, hy + Math.sin(a) * 16, a, sp.skin || SKINT, 'fist'); drinkHorn(sd + 41, hx + Math.cos(a) * 30, hy + Math.sin(a) * 30 - 20, 0); }
  else mittHand(sd + 40, hx + Math.cos(a) * 16, hy + Math.sin(a) * 16, ha, sp.skin || SKINT, hand);
}

// ---- lib4_front ----
// ---- the storyteller giant, front view (back of the ring): ground y = 0, centred on x = 0 ----
function giantHeadFront(sp, jaw) {
  const sd = sp.seed, skin = sp.skin || SKINT, hair = sp.hair || DARK, h = sp.helm;
  // horns / braids behind the head
  if (h === 'horns') for (const d of [-1, 1]) inkShape(hornPen(sd + 60 + d, d * 66, -128, d, .95, 1), WHITE, LWG, { streak: false });
  if (h === 'bull') for (const d of [-1, 1]) inkShape(tubePen(sd + 62 + d, [[d * 60, -120], [d * 126, -136], [d * 160, -184], [d * 150, -226]], [44, 34, 16, 3], [1, 0]), WHITE, LWG, { streak: false });
  if (h === 'wings') for (const d of [-1, 1]) inkShape(fringePen(sd + 64 + d, [[d * 70, -110], [d * 120, -170], [d * 150, -220]], 12, 44, 18, -d, { taper: true }), WHITE, 5, { streak: false });
  if (h === 'braids' || h === 'bare') for (const d of [-1, 1]) { inkShape(tubePen(sd + 66 + d, [[d * 74, -60], [d * 92, 30], [d * 86, 130]], [34, 28, 18]), hair, 6, { streak: false }); for (let k = 0; k < 3; k++) inkLine(pen(sd + 67 + k + d, 3).M(d * 72, 0 + k * 38).Q(d * 90, 10 + k * 38, d * 108, -2 + k * 38), 4, hair === DARK ? MID : PAL.ink, { double: false }); }
  // ears
  for (const d of [-1, 1]) inkShape(pen(sd + 70 + d, 2).S([[d * 66, -90], [d * 92, -96], [d * 98, -64], [d * 86, -40], [d * 66, -40]], true), skin, 5, { streak: false });
  // the face: broad, a jaw that drops when it talks
  const F = [[-70, -110], [-30, -142], [30, -142], [70, -110], [78, -60], [72, -10 + jaw * .5], [52, 22 + jaw], [0, 34 + jaw], [-52, 22 + jaw], [-72, -10 + jaw * .5], [-78, -60]];
  const face = pen(sd + 72).S(F, true);
  halo(face, 4); inkShape(face, skin, LWG, { streak: false });
  // beard: round the jaw from ear to ear, tufts below
  if (sp.beard && sp.beard !== 'none') {
    const L = sp.beard === 'long' ? 150 : sp.beard === 'short' ? 60 : 96, R = mulberry(sd + 73), n = 5, tuft = [];
    for (let k = 0; k <= n; k++) { const u = k / n, x = lerp(76, -76, u), dy = L * (1 - Math.pow(Math.abs(u - .5) * 2, 2) * .65) * (.82 + R() * .3); tuft.push([x * .9, 26 + jaw + dy, 1]); if (k < n) { const u2 = (k + .5) / n; tuft.push([lerp(76, -76, u2) * .9, 26 + jaw + L * .45 * (1 - Math.abs(u2 - .5)), 1]); } }
    const bp = pen(sd + 74, 3).S([[-78, -58, 1], [-62, -20], [-30, -6], [0, -2 + jaw * .3], [30, -6], [62, -20], [78, -58, 1]].concat(tuft), true);
    halo(bp, 4); inkShape(bp, hair, LWG, { streak: hair !== DARK });
    const lc = hair === DARK ? MID : PAL.ink;
    for (const x of [-40, 0, 40]) inkLine(pen(sd + 75 + x, 3).S([[x, 40 + jaw], [x * 1.08, 80 + jaw], [x * .9, 110 + jaw]]), 4, lc, { double: false });
    if (sp.beard === 'braid') for (const bx of [-30, 30]) { inkShape(tubePen(sd + 76 + bx, [[bx, 60 + jaw], [bx, 140 + jaw], [bx * .8, 190 + jaw]], [30, 24, 16]), hair, 5, { streak: false }); inkShape(pen(sd + 77 + bx, 2).O(bx * .8, 196 + jaw, 12, 9, .1), WHITE, 3.5, { streak: false }); }
  }
  // mouth: a stern shut line (sp.mouth 'shut', until the jaw drops), else a wide open laugh, top and bottom teeth
  if (sp.mouth === 'shut' && jaw < 6) inkTaper(pen(sd + 78, 2).S([[-28, -6], [-10, -13], [10, -13], [28, -6]]), 8, 5);
  else {
  const mo = pen(sd + 78, 2).S([[-44, -26], [0, -32], [44, -26], [34, -4 + jaw * .8], [0, 6 + jaw], [-34, -4 + jaw * .8]], true);
  inkShape(mo, DARK, 5, { streak: false });
  ctx.save(); ctx.clip(inkPath(mo, sd));
  jitterRow(sd + 79, 6, -36, 36, -30, -30, (x, y, R) => inkShape(pen(sd + x + 99 | 0, 2).S([[x - 6, y, 1], [x + 6, y, 1], [x + 5, y + 11 + R() * 3, 1], [x - 5, y + 11, 1]], true), WHITE, 3, { streak: false, double: false }));
  if (jaw > 4) jitterRow(sd + 80, 4, -24, 24, 6 + jaw, 6 + jaw, (x, y, R) => inkShape(pen(sd + x + 199 | 0, 2).S([[x - 6, y, 1], [x + 6, y, 1], [x + 5, y - 10 - R() * 2, 1], [x - 5, y - 10, 1]], true), WHITE, 3, { streak: false, double: false }));
  ctx.restore();
  }
  // moustache, nose, eyes, brows
  if (sp.beard && sp.beard !== 'none') for (const d of [-1, 1]) inkShape(pen(sd + 81 + d, 2).S([[0, -40, 1], [d * 30, -46], [d * 56, -30], [d * 62, -8, 1], [d * 40, -24], [d * 12, -28]], true), hair, 5, { streak: false });
  inkShape(pen(sd + 83, 2).S([[-12, -92], [-24, -56], [-14, -40], [0, -36], [14, -40], [24, -56], [12, -92]], true), mix(skin, '#a07850', .25), 5, { streak: false });
  if (sp.eyes === 'pop') for (const d of [-1, 1]) {   // the double take: eyes wide, pupils pinned small
    inkShape(pen(sd + 84 + d, 2).O(d * 34, -84, 17, 19, .08), WHITE, 4.5, { streak: false, double: false });
    inkShape(pen(sd + 85 + d, 2).O(d * 31, -82, 5, 5.5, .1), PAL.ink, 0);
  }
  else if (sp.squint) for (const d of [-1, 1]) inkTaper(pen(sd + 84 + d, 2).S([[d * 20, -84], [d * 32, -92], [d * 46, -84]]), 7, 5);
  else for (const d of [-1, 1]) inkShape(pen(sd + 84 + d, 2).O(d * 33, -86, 7, 8, .1), PAL.ink, 0);
  if (sp.patch) { inkLine(pen(sd + 86, 2).M(-76, -112).L(76, -70), 4.5); inkShape(pen(sd + 87, 2).S([[18, -100], [50, -96], [48, -74], [20, -76]], true), DARK, 4, { streak: false }); }
  for (const d of [-1, 1]) inkTaper(pen(sd + 88 + d, 2).S([[d * 10, -100], [d * 34, -112], [d * 58, -100]]), 13, 6);
  // helmet
  if (h === 'braids' || h === 'bare') { inkShape(pen(sd + 90).S([[-80, -60], [-76, -130], [-30, -162], [30, -162], [76, -130], [80, -60], [56, -112], [0, -124], [-56, -112]], true), hair, LWG, { streak: hair !== DARK }); return; }
  if (h === 'hood') { inkShape(fringePen(sd + 91, [[-92, 0], [-90, -120], [-40, -168], [40, -168], [90, -120], [92, 0]], 26, 18, 20, 1), sp.helmTone || MID, LWG); for (const d of [-1, 1]) inkShape(pen(sd + 92 + d).S([[d * 30, -160], [d * 56, -206, 1], [d * 76, -140]], true), sp.helmTone || MID, LWG, { streak: false }); return; }
  const dome = pen(sd + 93).S([[-84, -88, 1], [-82, -136], [-40, -176], [40, -176], [82, -136], [84, -88, 1], [0, -110]], true);
  inkShape(dome, sp.helmTone || DARK, LWG, { streak: !!sp.helmTone && sp.helmTone !== DARK });
  if (h === 'nasal') inkShape(pen(sd + 94, 2).S([[-8, -112, 1], [8, -112, 1], [8, -70, 1], [-8, -70, 1]], true), MID, 5, { streak: false });
  inkShape(pen(sd + 95, 3).S([[-90, -84, 1], [0, -104], [90, -84, 1], [90, -108, 1], [0, -128], [-90, -108, 1]], true), MID, 5);
  const pts = []; for (let k = 0; k < 7; k++) { const x = -72 + k * 24; pts.push([x, -96 - (1 - Math.pow(x / 90, 2)) * 18]); } dotsAlong(sd + 96, pts, 4.4, WHITE);
  if (h === 'spike') inkShape(pen(sd + 97).S([[-24, -170, 1], [0, -262, 1], [24, -170, 1]], true), MID, LWG, { streak: false });
  if (h === 'crown') inkShape(pen(sd + 98).S([[-60, -150, 1], [-62, -210, 1], [-30, -176, 1], [0, -226, 1], [30, -176, 1], [62, -210, 1], [60, -150, 1]], true), WHITE, 6, { streak: false });
}
function giantFront(sp, num, talk = 0, gest = 0, shieldSide = 1) {
  const sd = sp.seed, jaw = talk * 18, skin = sp.skin || SKINT;
  if (sp.cape === 'cloak') { const cl = pen(sd + 1).S([[-120, -380], [-210, -250], [-240, -4, 1], [240, -4, 1], [210, -250], [120, -380]], true); halo(cl, 4); inkShape(cl, sp.capeTone || DARK, LWG, { streak: sp.capeTone && sp.capeTone !== DARK }); }
  seatShape(sp, -170, 170, -150);
  // knees apart, shins down, boots turned out
  for (const d of [-1, 1]) {
    inkShape(tubePen(sd + 2 + d, [[d * 40, -176], [d * 120, -170], [d * 132, -100], [d * 136, -50]], [96, 90, 74, 70], [1, 0]), sp.legs || LITE, LWG, { pattern: sp.legPat === 'stripe' ? (bb => { for (let y = bb[1] + 10; y < bb[3]; y += 30) inkLine(pen(sd + y + d, 4).M(bb[0], y).L(bb[2], y + 4), 4); }) : null });
    inkShape(pen(sd + 4 + d).S([[d * 92, -70], [d * 176, -66], [d * 196, -30], [d * 196, -4, 1], [d * 92, -4, 1]], true), DARK, LWG, { streak: false });
    if (sp.bootFur) inkShape(fringePen(sd + 6 + d, [[d * 88, -72], [d * 180, -70]], 8, 18, 14, d === 1 ? -1 : 1), WHITE, 4, { streak: false });
  }
  // torso: a bell with shoulders
  const T = [[-60, -404], [-150, -380], [-178, -300], [-176, -210], [-150, -150, 1], [150, -150, 1], [176, -210], [178, -300], [150, -380], [60, -404]];
  const body = pen(sd + 8).S(T, true);
  if (sp.cape === 'fur') { const fm = fringePen(sd + 9, [[-170, -320], [-100, -404], [0, -420], [100, -404], [170, -320]], 34, 30, 22, 1); halo(fm, 4); }
  const bp = inkFill(body, sp.body);
  bandsIn(sp, bp, (sp.bands || [['chev', -300, 34]]).map(([k, y, h]) => [k, y, h]), [-200, 0, 200]);
  ctx.save(); ctx.clip(bp); if (sp.belt !== false) beltIn(sp, -196, [-200, 0, 200], 0); ctx.restore();
  inkLine(body, LWG);
  inkShape(fringePen(sd + 10, [[-150, -152], [0, -146], [150, -152]], 0, 22, 18, 1), sp.body, 5, { streak: false });
  if (sp.cape === 'fur') { const fm = fringePen(sd + 9, [[-170, -320], [-100, -404], [0, -420], [100, -404], [170, -320]], 34, 30, 22, 1); inkShape(fm, sp.capeTone || WHITE, LWG, { streak: false }); }
  // shield leaning on the seat at one side
  if (shieldSide === 0) shieldShape(sp, num, 0, -70, 84, .05); else shieldShape(sp, num, shieldSide * 238, -96, 86, shieldSide * .08);
  // arms: one on the knee, one up mid-tale (mirror via gestSide)
  const gs = sp.gestSide || 1;
  for (const d of [-1, 1]) {
    const up = d === gs ? gest : 0, sx = d * 150, sy = -340;
    const ex = d * lerp(196, 214, up), ey = lerp(-250, -300, up), hx = d * lerp(150, 220, up), hy = lerp(-178, -420, up);
    const a = armSide(sp, sx, sy, ex, ey, hx, hy, false);
    const kind = up > .3 ? (sp.hand === 'horn' ? 'fist' : sp.hand || 'open') : 'fist';
    const side = up > .3 ? d : -d;   // a raised palm shows its thumb toward the midline; a fist on the knee shows it toward the body too
    if (sp.hand === 'horn' && d === gs) { mittHand(sd + 11 + d, hx + Math.cos(a) * 14, hy + Math.sin(a) * 14, a, skin, 'fist', side); drinkHorn(sd + 12 + d, hx + Math.cos(a) * 26, hy + Math.sin(a) * 26 - 22, 0); }
    else mittHand(sd + 11 + d, hx + Math.cos(a) * 14, hy + Math.sin(a) * 14, a, skin, kind, side);
  }
  ctx.save(); ctx.translate(0, -400); ctx.rotate((sp.tilt || 0) + talk * .04 * (sp.gestSide || 1)); giantHeadFront(sp, jaw); ctx.restore();
}
// ---- the fire: one inked silhouette of hooked tongues, a paler heart, a marker glow, light dashes, sparks ----
function tonguePen2(seed, x, y, w, h, lean = 0, ph = 0, curl = 1) {
  const a = Math.sin(ph) * w * .1, b = Math.sin(ph * 1.3 + 1.1) * w * .12;
  return pen(seed, 3).S([[x - w / 2, y], [x - w * .62 + a, y - h * .26], [x - w * .2 + lean * .45 - b, y - h * .52], [x - w * .26 + lean * .78 + a, y - h * .78],
    [x + lean + curl * w * .32, y - h, 1], [x + lean + curl * w * .1, y - h * .87], [x + w * .2 + lean * .62 + b, y - h * .66], [x + w * .44 + lean * .3 - a, y - h * .36], [x + w / 2, y]], true);
}
function muralFire(x, y, sc, t, a = 1, o = {}) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha *= a;
  const GOLD = '#eeb94a', PALE = '#f8e3a2', CORE = '#fff7de';
  // a flat marker glow and light dashes
  { const r = 330 + 10 * Math.sin(t * 2.3), g = ctx.createRadialGradient(0, -120, 20, 0, -120, r);
    g.addColorStop(0, 'rgba(246,206,110,.5)'); g.addColorStop(.45, 'rgba(244,204,112,.22)'); g.addColorStop(1, 'rgba(244,204,112,0)');
    ctx.save(); ctx.scale(1, .8); ctx.fillStyle = g; ctx.fillRect(-r, -120 - r, 2 * r, 2 * r); ctx.restore(); }
  for (let k = 0; k < 9; k++) { const an = -Math.PI * (k + .5) / 9, r0 = 270 + 10 * Math.sin(t * 3 + k), r1 = r0 + 40 + 14 * Math.sin(t * 2 + k * 2);
    inkLine(pen(601 + k, 3).M(Math.cos(an) * r0, -110 + Math.sin(an) * r0 * .78).L(Math.cos(an) * r1, -110 + Math.sin(an) * r1 * .78), 5); }
  // back logs, leaned together
  for (const [dx, an, L, tone] of [[-150, -.5, 210, MID], [150, -Math.PI + .5, 210, LITE]]) {
    ctx.save(); ctx.translate(dx, 4); ctx.rotate(an);
    inkShape(tubePen(610 + (dx > 0 ? 1 : 0), [[0, 0], [L / 2, -3], [L, 0]], [42, 44, 40]), tone, 6, { streak: false });
    ctx.restore();
  }
  // the flame: tongues stroked double-width first, then filled, so one outline wraps them all
  const T = [[-96, 150, -40, 1], [-46, 236, -14, -1], [6, 300, 10, 1], [58, 226, 26, 1], [104, 140, 44, -1]];
  const tongues = T.map(([dx, h, lean, c], k) => tonguePen2(640 + k, dx, -6, 108, h * (.9 + .1 * Math.sin(t * 6.1 + k * 2.3)), lean + 16 * Math.sin(t * 3.7 + k * 1.9), t * 5 + k * 1.7, c));
  tongues.forEach(p => inkLine(p, 13, PAL.ink, { double: false }));
  tongues.forEach(p => inkFill(p, GOLD, { streak: false, mis: 0 }));
  const I = [[-44, 130, -6, 1], [6, 190, 8, -1], [50, 124, 18, 1]];
  I.forEach(([dx, h, lean, c], k) => { const p = tonguePen2(650 + k, dx, -4, 74, h * (.86 + .14 * Math.sin(t * 7.3 + k * 1.4)), lean + 10 * Math.sin(t * 4.9 + k), t * 6 + k, c); inkShape(p, PALE, 4, { streak: false, double: false }); });
  inkShape(tonguePen2(660, 6, -2, 64, 92 * (.9 + .1 * Math.sin(t * 8.2)), 4 * Math.sin(t * 5), t * 7, 1), CORE, 3.5, { streak: false, double: false });
  // front logs across
  inkShape(tubePen(662, [[-150, 14], [-10, 24], [120, 10]], [42, 46, 40]), DARK, 6, { streak: false });
  inkShape(pen(663, 2).O(120, 10, 20, 22, .1), MID, 5, { streak: false }); inkLine(spiralPen(664, 120, 10, 2, 13, 1.7, 0), 3);
  inkShape(tubePen(665, [[-40, 34], [90, 28], [190, 40]], [38, 40, 36]), MID, 6, { streak: false });
  inkShape(pen(666, 2).O(190, 40, 18, 19, .1), LITE, 5, { streak: false }); inkLine(spiralPen(667, 190, 40, 2, 12, 1.6, 0), 3);
  // sparks
  for (let j = 0; j < 8; j++) {
    const ph = (t * .42 + j * .125) % 1, sx = 130 * Math.sin(j * 2.3 + t * .6) * (1 - ph * .3), sy = -300 - ph * 320, r = 13 * (1 - ph * .5);
    ctx.save(); ctx.globalAlpha *= clamp((1 - ph) * 1.5); inkShape(burstPen(670 + j, sx, sy, r * .45, r, 6, t * 2 + j), PALE, 3, { streak: false, double: false }); ctx.restore();
  }
  ctx.restore();
}

// ---- the folio sea scene in the mural hand ----
// ---- the folio's sea scene in the mural hand: a longboat, the sea, a sea stack ----
// boat: waterline centre at (0, 0), faces +x, about 420 units bow to stern and 290 tall to the masthead.
// o: {billow 0..1 (wind fills the sail), slack 0..1 (the sail hangs), calm 0..1 (blue), ph (time), seed}
function muralBoat(o = {}) {
  const sd = o.seed || 2100, b = o.billow || 0, sl = o.slack || 0, ph = o.ph || 0, calm = o.calm || 0;
  const hullTone = mix(MID, '#7f95b8', calm * .6), sailBand = o.band || mix(MID, mix(COND.A, LITE, .25), calm), shieldA = mix(WHITE, '#dbe6f5', calm), shieldB = mix(LITE, '#a9bddb', calm);
  // the oars go in first, behind the hull: a stroke every few seconds, blades dipping
  const row = Math.sin(ph * 2.2);
  for (let k = 0; k < 4; k++) {
    const x = -96 + k * 62, a = .95 + .16 * row + k * .02, L = 66;
    const ex = x - Math.cos(a) * L * .55, ey = -18 + Math.sin(a) * L;
    inkLine(pen(sd + 40 + k, 3).M(x + 14, -30).L(ex, ey), 5);
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(Math.PI / 2 - a + .1);
    inkShape(pen(sd + 44 + k, 2).S([[-8, -2, 1], [8, -2, 1], [9, 22, 1], [-9, 22, 1]], true), WHITE, 4, { streak: false, double: false });
    ctx.restore();
  }
  // mast and yard
  const yardY = -258, bot = -88;
  inkTaper(pen(sd + 1, 3).M(0, -24).L(1, yardY - 26), 13, 9, PAL.ink);
  // the sail: hangs from the yard; billow pushes the leading edge and the foot forward, slack lets it sag
  const bow = 18 + 44 * b - 20 * sl, sag = 24 * sl;
  const lead = [96 + bow * .2, (yardY + bot) / 2], trail = [-92 + bow * .15 + 8 * sl, (yardY + bot) / 2];
  const sailK = [[-96, yardY + 4, 1], [96, yardY + 4, 1], [lead[0] + bow * .55, lead[1] - 20], [84 + bow * .6 - 6 * sl, bot + sag, 1], [6 + bow * .3, bot + 14 + sag * .6], [-82 + bow * .25, bot + sag * .6, 1], [trail[0] - 4 - bow * .1, trail[1] + 10]];
  const sail = pen(sd + 2, 3).S(sailK, true);
  halo(sail, 4, LITE);
  const sp = inkFill(sail, WHITE, { streak: false });
  ctx.save(); ctx.clip(sp);
  // vertical bands that follow the belly of the sail
  for (let k = 0; k < 6; k += 2) {
    const u0 = -1 + k / 3, u1 = -1 + (k + 1) / 3, X = (u, y) => u * 92 + bow * .32 * (1 - Math.pow((y - (yardY + bot) / 2) / ((bot - yardY) / 2), 2)) * (1 + u * .6);
    const K = []; for (let i = 0; i <= 8; i++) { const y = lerp(yardY - 10, bot + 40, i / 8); K.push([X(u0, y), y]); }
    for (let i = 8; i >= 0; i--) { const y = lerp(yardY - 10, bot + 40, i / 8); K.push([X(u1, y), y]); }
    inkShape(pen(sd + 10 + k, 4).P(pen(sd, 4).S(K.slice(0, 9)).subs[0].p.concat(pen(sd, 4).S(K.slice(9)).subs[0].p), true), sailBand, 4, { double: false, mis: 1 });
  }
  ctx.restore();
  inkLine(sail, LWG);
  inkTaper(pen(sd + 3, 3).M(-110, yardY + 2).Q(0, yardY - 8, 112, yardY + 4), 12, 10, PAL.ink);
  inkShape(pen(sd + 4, 2).O(1, yardY - 30, 9, 9, .1), DARK, 4, { streak: false, double: false });
  // the hull: a dark crescent, prow and stern rising into scrolls
  const hullK = [[-212, -104, 1], [-186, -60], [-140, -34], [-40, -26], [60, -26], [150, -36], [196, -66], [222, -120, 1], [214, -70], [178, -14], [100, 22], [0, 32], [-104, 22], [-170, -12], [-202, -58]];
  const hull = pen(sd + 5, 3).S(hullK, true);
  halo(hull, 4, LITE);
  const hp = inkFill(hull, hullTone);
  ctx.save(); ctx.clip(hp);
  // a pale strake under the gunwale and two plank lines
  inkShape(tubePen(sd + 6, [[-196, -62], [-130, -18], [0, -10], [130, -20], [200, -70]], [16, 18, 18, 18, 16], [0, 0]), WHITE, 4, { streak: false, double: false });
  inkLine(pen(sd + 7, 4).M(-170, 4).Q(0, 38, 176, 2), 4, hex(PAL.ink, .8), { double: false });
  ctx.restore();
  inkLine(hull, LWG);
  // prow and stern scrolls
  inkShape(pen(sd + 8, 2).O(226, -128, 17, 16, .08), hullTone, 6, { streak: false });
  inkLine(spiralPen(sd + 9, 226, -128, 2, 12, 1.4, 0), 4);
  inkShape(pen(sd + 30, 2).O(-214, -110, 13, 12, .08), hullTone, 6, { streak: false });
  inkLine(spiralPen(sd + 31, -214, -110, 2, 9, 1.3, Math.PI, -1), 4);
  // crew: helmeted heads peeking over the gunwale between the shields
  for (let k = 0; k < 4; k++) {
    const x = -120 + k * 70 + 18, y = -46 + 2 * Math.sin(ph * 2.2 + k);
    inkShape(pen(sd + 50 + k, 2).O(x, y, 15, 14, .06), SKINT, 4.5, { streak: false, double: false });
    inkShape(pen(sd + 54 + k, 2).S([[x - 17, y - 2, 1], [x - 14, y - 14], [x, y - 19], [x + 14, y - 14], [x + 17, y - 2, 1]], true), k % 2 ? DARK : MID, 4, { streak: false, double: false });
  }
  // round shields along the gunwale, each with the mural's cross
  for (let k = 0; k < 5; k++) {
    const x = -140 + k * 70, y = -24 + 4 * Math.pow((k - 2) / 2, 2), r = 18;
    const sh = pen(sd + 60 + k, 2).O(x, y, r, r * .96, .04);
    inkShape(sh, k % 2 ? shieldB : shieldA, 5, { streak: false, double: false });
    inkLine(pen(sd + 66 + k, 2).M(x - r * .8, y).L(x + r * .8, y).M(x, y - r * .8).L(x, y + r * .8), 3.5, PAL.ink, { double: false });
    inkShape(pen(sd + 72 + k, 2).O(x, y, 5, 5, .1), DARK, 2, { streak: false, double: false });
  }
}
// the sea: a pale band of water under rows of curling crests that lean with the wind
// y = the top row's base line; ph moves the crests slowly
function muralWater(x0, x1, y, o = {}) {   // the water under the crests (drawn before the boat, so the oars dip into it)
  const body = pen(o.seed || 2200, 6).M(x0 - 20, y - 6).L(x1 + 20, y - 6).L(x1 + 20, y + (o.depth || 220)).L(x0 - 20, y + (o.depth || 220)).Z();
  inkFill(body, hex(LITE, .5), { mis: 0, alpha: [.05, .09, .13] });
}
function muralSea(x0, x1, y, ph = 0, o = {}) {
  const sd = o.seed || 2200, wl = o.wl || 92, rows = o.rows || 3;
  if (o.body !== false) muralWater(x0, x1, y, o);
  if (o.crests === false) return;
  for (let r = rows - 1; r >= 0; r--) {
    const yy = y + r * 46, w = wl * (1 - r * .12), h = 34 * (1 - r * .2), off = ((ph * 18 + r * 37) % w) - w;
    for (let x = x0 + off, k = 0; x < x1 + w; x += w, k++) {
      const lean = 18 - r * 4, p = pen(sd + r * 50 + k, 3).S([[x - w * .55, yy, 1], [x - w * .3, yy - h * .45], [x - w * .02 + lean * .5, yy - h * .92], [x + w * .18 + lean, yy - h * .78],
        [x + w * .2 + lean * .6, yy - h * .46, 1], [x + w * .06 + lean * .4, yy - h * .56], [x + w * .1 + lean * .5, yy - h * .3], [x + w * .45, yy, 1]], true);
      if (r === 0) inkShape(p, WHITE, 5, { streak: false, double: false });
      else inkShape(p, mix(WHITE, LITE, r * .4), 4, { streak: false, double: false, col: hex(PAL.ink, 1 - r * .25) });
    }
  }
}
// a sea stack: a lumpy, leaning crag with a shadow face, cracks, and foam tongues at its foot
function muralRock(x, y, s, o = {}) {
  const sd = o.seed || 2300;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const K = [[-120, 30, 1], [-112, -24], [-86, -58], [-70, -50, 1], [-50, -104], [-20, -150], [6, -176, 1], [22, -150], [34, -128, 1], [58, -132], [74, -98], [96, -52], [118, 30, 1]];
  const rk = pen(sd, 3).S(K, true);
  halo(rk, 4, LITE);
  const rp = inkFill(rk, LITE);
  ctx.save(); ctx.clip(rp);
  inkFill(pen(sd + 1, 4).S([[8, -190, 1], [20, -130], [6, -60], [24, 40, 1], [160, 40, 1], [160, -190, 1]], true), MID, { mis: 0 });
  ctx.restore();
  inkLine(rk, LWG);
  for (const [k, P] of [[0, [[-70, -12], [-40, -24], [-12, -10]]], [1, [[-30, -96], [-12, -74], [-18, -48]]], [2, [[40, -88], [56, -60], [52, -30]]], [3, [[-92, 6], [-60, 10]]]]) inkLine(pen(sd + 3 + k, 3).S(P), 4, PAL.ink, { double: false });
  ctx.restore();
}
// the harm, as the mural paints it: the hearth's hooked tongues in red, licking up out of the boat
// base at (x, y); sc scales the hearth's flame (about 300 tall at 1); f = 0..1 grows them
function muralFlames(x, y, sc, f, t, o = {}) {
  if (f <= 0) return;
  const RED = '#d24a32', ORA = '#ee9a45', PALE = '#f8e3a2';
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc * f);
  const T = [[-96, 150, -40, 1], [-46, 236, -14, -1], [6, 300, 10, 1], [58, 226, 26, 1], [104, 140, 44, -1]];
  const tongues = T.map(([dx, h, lean, c], k) => tonguePen2(2400 + k, dx, -6, 108, h * (.9 + .1 * Math.sin(t * 6.1 + k * 2.3)), lean + 16 * Math.sin(t * 3.7 + k * 1.9), t * 5 + k * 1.7, c));
  tongues.forEach(p => inkLine(p, 13, PAL.ink, { double: false }));
  tongues.forEach(p => inkFill(p, RED, { streak: false, mis: 0 }));
  const I = [[-44, 130, -6, 1], [6, 190, 8, -1], [50, 124, 18, 1]];
  I.forEach(([dx, h, lean, c], k) => inkShape(tonguePen2(2410 + k, dx, -4, 74, h * (.86 + .14 * Math.sin(t * 7.3 + k * 1.4)), lean + 10 * Math.sin(t * 4.9 + k), t * 6 + k, c), ORA, 4, { streak: false, double: false }));
  inkShape(tonguePen2(2420, 6, -2, 64, 92 * (.9 + .1 * Math.sin(t * 8.2)), 4 * Math.sin(t * 5), t * 7, 1), PALE, 3.5, { streak: false, double: false });
  ctx.restore();
}
