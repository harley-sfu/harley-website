"use strict";
// HARLEY mural studio: the wall the three worlds are painted on, and the things all three sections share.
// Brown-black ink, plaster, and three marker washes (DARK, MID, LITE from hand/op_mural.js) plus the bare WHITE of
// a shape left unpainted. One warmer wash, OCHRE, for the single thing a section is about. Nothing brighter.
//
// Each section is 2400 x 1350. The cast stands in the right-hand part (x > SCENE_X); the left is bare wall, where
// the page sets its title, with only the foot band running through.

PAL.ink = '#211810';
const WALL = { W: 2400, H: 1350, plaster: '#e8ddc4', hi: '#f1e8d2', lo: '#d3c4a2' };
const OCHRE = '#dcbf88', OCHRE_HI = '#ecd9ac';
const SCENE_X = 1330, FOOT_Y = 1196;

// ---------- the ground ----------
function plaster(seed = 7) {
  const { W, H } = WALL, R = mulberry(seed);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = WALL.plaster; ctx.fillRect(0, 0, W, H);
  // broad patches where the plaster took the lime unevenly
  for (let k = 0; k < 46; k++) {
    const x = R() * W, y = R() * H, r = 160 + R() * 420, lite = R() < .5, g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hex(lite ? WALL.hi : WALL.lo, .30 + R() * .18)); g.addColorStop(1, hex(lite ? WALL.hi : WALL.lo, 0));
    ctx.save(); ctx.translate(x, y); ctx.rotate(R() * TAU); ctx.scale(1, .45 + R() * .5); ctx.translate(-x, -y);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
  }
  // the trowel: long faint passes
  ctx.lineCap = 'round';
  for (let k = 0; k < 70; k++) {
    const x = R() * W, y = R() * H, L = 200 + R() * 700, a = (R() - .5) * .5;
    ctx.strokeStyle = hex(R() < .5 ? WALL.hi : WALL.lo, .10 + R() * .08); ctx.lineWidth = 14 + R() * 40;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + L * .5 * Math.cos(a), y + L * .5 * Math.sin(a) + (R() - .5) * 40, x + L * Math.cos(a), y + L * Math.sin(a)); ctx.stroke();
  }
  // grit, and a few hairline cracks
  for (let k = 0; k < 2600; k++) { ctx.fillStyle = hex(R() < .6 ? '#7d6a4c' : '#fff8e6', .05 + R() * .07); const r = .6 + R() * 1.5; ctx.beginPath(); ctx.arc(R() * W, R() * H, r, 0, TAU); ctx.fill(); }
  for (let k = 0; k < 5; k++) {
    let x = R() * W, y = R() * H; const pn = pen(seed * 31 + k, 6).M(x, y); let a = R() * TAU;
    for (let i = 0; i < 9; i++) { a += (R() - .5) * 1.1; x += Math.cos(a) * (30 + R() * 50); y += Math.sin(a) * (30 + R() * 50); pn.L(x, y); }
    ctx.lineWidth = 1.2; ctx.strokeStyle = hex('#6b5a40', .22); ctx.stroke(inkPath(pn, seed + k, 2.2, 3));
  }
}

// ---------- the foot of the wall: hooked tongues of flame on a washed band, the same through all three ----------
function footBand(seed = 900, o = {}) {
  const { W, H } = WALL, y = o.y || FOOT_Y, R = mulberry(seed);
  // the wash: a lumpy upper edge, darker toward the floor
  const K = [[-40, y + 30, 1]]; for (let x = 0; x <= W + 120; x += 120) K.push([x, y + 26 + Math.sin(x * .013 + seed) * 16 + (R() - .5) * 14]);
  K.push([W + 40, H + 40, 1], [-40, H + 40, 1]);
  const band = pen(seed, 6).S(K, true);
  inkFill(band, MID, { mis: 0, sw: 34, ang: -.12 });
  ctx.save(); ctx.clip(inkPath(band, seed));
  const g = ctx.createLinearGradient(0, y, 0, H); g.addColorStop(0, hex(DARK, 0)); g.addColorStop(1, hex(DARK, .42)); ctx.fillStyle = g; ctx.fillRect(0, y - 40, W, H);
  ctx.restore();
  // tongues: a back row of tall pale ones, a front row in the light wash, their roots below the floor
  const pitch = 132;
  for (let x = -60, k = 0; x < W + pitch; x += pitch * (.8 + R() * .4), k++) {
    const tall = k % 3 !== 1, h = (tall ? 250 : 190) * (.9 + R() * .25), w = (tall ? 96 : 84) * (.9 + R() * .2);
    const t = hookPen(seed + 20 + k, x, H + 30, w, h, 30 + R() * 26);
    inkShape(t, WHITE, 6, { streak: false });
    inkLine(pen(seed + 400 + k, 3).S([[x - w * .16, H - 10], [x - w * .1 + 10, H - h * .42], [x + w * .12 + 26, H + 30 - h * .78]]), 3.5, hex(PAL.ink, .6), { double: false });
  }
  for (let x = 10, k = 0; x < W + pitch; x += pitch * 1.25 * (.8 + R() * .45), k++) {
    const h = 150 * (.85 + R() * .3), t = hookPen(seed + 700 + k, x, H + 30, 84, h, 24 + R() * 18);
    inkShape(t, LITE, 5.5, { streak: false });
  }
}
// one hooked tongue of flame: a wide root, a rising body, and a tip that curls over the way the fire runs
function hookPen(seed, x, y, w, h, lean = 30) {
  return pen(seed, 3).S([[x - w * .62, y, 1], [x - w * .5, y - h * .34], [x - w * .2 + lean * .3, y - h * .66], [x + w * .02 + lean * .8, y - h * .93],
    [x + w * .34 + lean * 1.15, y - h, 1], [x + w * .52 + lean * 1.2, y - h * .86], [x + w * .44 + lean, y - h * .7, 1],
    [x + w * .26 + lean * .85, y - h * .78], [x + w * .2 + lean * .5, y - h * .56], [x + w * .44 + lean * .2, y - h * .3], [x + w * .6, y, 1]], true);
}

// ---------- small things of the sky ----------
function star(x, y, r, seed = 1, o = {}) {
  const b = burstPen(seed, x, y, r * .56, r, o.n || 11, o.rot || seed * .7);
  halo(b, 5, LITE); inkShape(b, o.fill || WHITE, o.lw || 5, { streak: false });
}
function drop(x, y, s, seed = 1) {
  const d = pen(seed, 2).S([[x, y - 22 * s, 1], [x + 9 * s, y - 2 * s], [x + 8 * s, y + 9 * s], [x, y + 14 * s], [x - 8 * s, y + 9 * s], [x - 9 * s, y - 2 * s]], true);
  inkShape(d, LITE, 4, { streak: false, double: false });
}

// ---------- a plain round shield (the film's shields carry a teller's number; the wall's do not) ----------
function shieldPlain(seed, x, y, r, kind = 'dots', tone = MID) {
  const sh = pen(seed, 3).O(x, y, r, r * .97, .035);
  halo(sh, 4, MID); inkShape(sh, tone, LWG);
  if (kind === 'cross') {
    ctx.save(); ctx.clip(inkPath(sh, seed));
    for (const k of [0, 2]) inkFill(pen(seed + 3 + k, 4).M(x, y).L(x + Math.cos(k * TAU / 4 + .2) * r * 1.3, y + Math.sin(k * TAU / 4 + .2) * r * 1.3).L(x + Math.cos((k + 1) * TAU / 4 + .2) * r * 1.3, y + Math.sin((k + 1) * TAU / 4 + .2) * r * 1.3).Z(), WHITE, { streak: false, mis: 0 });
    ctx.restore();
    inkLine(pen(seed + 8, 3).M(x + Math.cos(.2) * r, y + Math.sin(.2) * r).L(x - Math.cos(.2) * r, y - Math.sin(.2) * r).M(x - Math.sin(.2) * r, y + Math.cos(.2) * r).L(x + Math.sin(.2) * r, y - Math.cos(.2) * r), 5, PAL.ink, { double: false });
    inkLine(sh, LWG);
  } else {
    const pts = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .3; pts.push([x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62]); }
    const ring = pen(seed + 2, 2); pts.forEach(p => ring.O(p[0], p[1], r * .15, r * .14, .1));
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
  // far leg and boot, a step ahead
  const legTone = sp.legs || LITE;
  const stripes = l => sp.legPat === 'stripe' ? (bb => { for (let y = bb[1] + 16; y < bb[3]; y += 34) inkLine(pen(sd + y + l, 4).M(bb[0], y).L(bb[2], y + 6), 4); }) : null;
  inkShape(tubePen(sd + 500, [[20, -176], [70, -60], [96, 44]], [104, 88, 76], [1, 0]), mix(legTone, PAL.ink, .28), LWG, { pattern: stripes(1) });
  inkShape(pen(sd + 501).S([[52, 22], [140, 18], [186, 54], [192, lift - 2, 1], [50, lift - 2, 1]], true), mix(DARK, MID, .3), LWG, { streak: false });
  // near leg, planted
  inkShape(tubePen(sd + 502, [[-50, -176], [-74, -60], [-80, 44]], [112, 92, 80], [1, 0]), legTone, LWG, { pattern: stripes(2) });
  inkShape(pen(sd + 503).S([[-124, 22], [-36, 18], [8, 52], [14, lift - 2, 1], [-126, lift - 2, 1]], true), DARK, LWG, { streak: false });
  inkLine(pen(sd + 504, 3).M(-118, 50).Q(-60, 40, 4, 58), 4, WHITE, { double: false });
  if (sp.bootFur) inkShape(fringePen(sd + 505, [[-128, 20], [-34, 16]], 8, 18, 14, -1), WHITE, 4, { streak: false });
  // far arm forward, behind the body, holding the shield out
  const sh = o.shield || [176, -206, 92];
  armSide(sp, -30, -320, 60, -236, sh[0] - 20, sh[1] - 6, true);
  torsoSide(sp);
  shieldPlain(sd + 520, sh[0], sh[1], sh[2], o.shieldKind || 'dots', sp.shield || MID);
  // the spear: butt behind the heel, blade far out ahead and up
  const hx = o.hand ? o.hand[0] : 150, hy = o.hand ? o.hand[1] : -330, sa = o.spearAng == null ? -.84 : o.spearAng, ca = Math.cos(sa), sn = Math.sin(sa);
  const L0 = o.spearBack || 360, L1 = o.spearOut || 520;
  if (o.spear !== false) {
    inkTaper(pen(sd + 530, 4).M(hx - ca * L0, hy - sn * L0).L(hx + ca * L1, hy + sn * L1), 15, 12, PAL.ink);
    inkTaper(pen(sd + 531, 4).M(hx - ca * (L0 - 6), hy - sn * (L0 - 6) - 1).L(hx + ca * (L1 - 6), hy + sn * (L1 - 6) - 1), 5, 4, LITE, { amp: .5 });
    ctx.save(); ctx.translate(hx + ca * L1, hy + sn * L1); ctx.rotate(sa);
    inkShape(pen(sd + 532, 3).S([[-14, 0, 1], [10, -20], [60, -17], [118, 0, 1], [60, 17], [10, 20]], true), WHITE, 6, { streak: false });
    inkLine(pen(sd + 533, 3).M(4, 0).L(96, 0), 3.5, PAL.ink, { double: false });
    ctx.restore();
  }
  ctx.save(); ctx.translate(sp.headX || 44, sp.headY || -384); ctx.rotate(sp.tilt || 0); giantHeadSide(sp, o.jaw == null ? 12 : o.jaw); ctx.restore();
  // near arm up, fist round the shaft
  const a = armSide(sp, 6, -318, o.elbow ? o.elbow[0] : 96, o.elbow ? o.elbow[1] : -262, hx - Math.cos(-.5) * 12, hy - Math.sin(-.5) * 12 + 14, false);
  mittHand(sd + 40, hx, hy + 4, o.handAng == null ? a : o.handAng, sp.skin || SKINT, o.handKind || 'fist');
  ctx.restore();
}
// place a drawing: at (x, y), scaled, mirrored when dir is -1; line weight is held up on small figures
function place(x, y, sc, dir, fn, lw) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc * dir, sc);
  const keep = INK.lwMul; INK.lwMul = lw || clamp(.62 / sc, 1, 1.7);
  fn(); INK.lwMul = keep; ctx.restore();
}
// a longship from the film, with its own patch of crests under it
function ship(x, y, sc, dir, seed, o = {}) {
  place(x, y, sc, dir, () => {
    muralBoat({ seed, billow: o.billow == null ? .5 : o.billow, ph: o.ph || seed * .37, band: o.band || MID });
  });
}

// ---------- little people of the wall: a head, a robe, two legs; arms as the scene needs ----------
function folk(x, y, s, seed, o = {}) {
  const tone = o.tone || MID, lw = 4.5;
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.dir || 1), s);
  inkLine(pen(seed + 1, 2).M(-7, -30).L(-9, 0).M(7, -30).L(9, 0), lw, PAL.ink, { double: false });
  const robe = pen(seed, 2).S([[-10, -92, 1], [10, -92, 1], [24, -28, 1], [-24, -28, 1]], true);
  inkShape(robe, tone, lw, { streak: false, double: false });
  inkShape(pen(seed + 2, 2).O(0, -108, 13, 14, .06), o.head || WHITE, lw, { streak: false, double: false });
  if (o.arms === 'up') inkLine(pen(seed + 3, 2).M(-9, -84).Q(-22, -110, -16, -140).M(9, -84).Q(22, -110, 16, -140), lw, PAL.ink, { double: false });
  else if (o.arms === 'fwd') inkLine(pen(seed + 3, 2).M(8, -82).Q(26, -84, 40, -96), lw, PAL.ink, { double: false });
  else if (o.arms === 'oar') inkLine(pen(seed + 3, 2).M(6, -80).L(30, -62), lw, PAL.ink, { double: false });
  ctx.restore();
}

// ---------- the beast's head, the same on every beast of the wall: comb, two horns, a ring for an eye and a
// band of teeth. Drawn facing +x at (x, y), turned by rot; o.flip mirrors it. ----------
function beastHead(x, y, rot, sc, sd, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc * (o.flip ? -1 : 1), sc);
  // comb down the back of the skull, then two horns raking forward
  inkShape(fringePen(sd + 0, [[-104, 30], [-96, -40], [-40, -84], [30, -86]], 4, 52, 34, -1), DARK, 7, { streak: false });
  inkShape(tubePen(sd + 1, [[44, -72], [70, -132], [122, -168], [184, -166]], [44, 36, 22, 4], [1, 0]), DARK, 7, { streak: false });
  inkShape(tubePen(sd + 2, [[86, -60], [126, -108], [182, -124], [234, -104]], [40, 32, 20, 4], [1, 0]), WHITE, 7, { streak: false });
  const skull = pen(sd + 3, 3).S([[-110, -30], [-66, -76], [20, -84], [104, -56], [170, -6, 1], [176, 30], [150, 62, 1], [70, 84], [-30, 82], [-104, 44]], true);
  inkShape(skull, DARK, 8, { sw: 30 });
  // the grin: a pale band of teeth from the jaw hinge to the snout
  const grin = pen(sd + 4, 2).S([[14, 16, 1], [70, 2], [128, 2], [166, 14, 1], [150, 44, 1], [104, 52], [56, 52], [18, 40, 1]], true);
  inkShape(grin, WHITE, 5, { streak: false });
  ctx.save(); ctx.clip(inkPath(grin, sd + 4));
  inkLine(pen(sd + 5, 2).M(10, 28).Q(90, 22, 170, 30), 5, PAL.ink, { double: false });
  for (let k = 0; k < 6; k++) inkLine(pen(sd + 6 + k, 2).M(36 + k * 23, -4).L(40 + k * 23, 60), 5, PAL.ink, { double: false });
  ctx.restore();
  inkLine(grin, 5);
  // the eye: a bare ring
  inkShape(pen(sd + 12, 2).O(52, -34, 15, 14, .06), WHITE, 5, { streak: false });
  ctx.restore();
}

// the cast stands a little in from the top and the right edge, so the page's bar and the pan never cut it
function insetOn() { ctx.save(); ctx.translate(2360, 1300); ctx.scale(.92, .92); ctx.translate(-2400, -1300); }
function insetOff() { ctx.restore(); }

// ---------- a cog: flat teeth round a rim, a ring and a hub ----------
function cog(x, y, r, n, seed, o = {}) {
  const K = [], t = o.tooth || r * .26, rot = o.rot || 0;
  for (let k = 0; k < n; k++) {
    const a0 = rot + (k - .26) / n * TAU, a1 = rot + (k + .26) / n * TAU, a2 = rot + (k + .5 - .2) / n * TAU, a3 = rot + (k + .5 + .2) / n * TAU;
    K.push([x + Math.cos(a0) * (r + t), y + Math.sin(a0) * (r + t), 1], [x + Math.cos(a1) * (r + t), y + Math.sin(a1) * (r + t), 1]);
    K.push([x + Math.cos(a2) * r, y + Math.sin(a2) * r, 1], [x + Math.cos(a3) * r, y + Math.sin(a3) * r, 1]);
  }
  const rim = pen(seed, 3).S(K, true);
  halo(rim, 4, LITE); inkShape(rim, o.fill || WHITE, o.lw || 6, { streak: !!o.streak });
  inkShape(pen(seed + 1, 3).O(x, y, r * .62, r * .6, .04), o.ring || LITE, (o.lw || 6) * .8, { streak: false });
  inkShape(pen(seed + 2, 2).O(x, y, r * .24, r * .23, .06), o.hub || DARK, 4, { streak: false });
}
// ---------- a puff of smoke: a heap of round lobes under one outline ----------
function puff(x, y, w, h, seed, tone = WHITE) {
  const R = mulberry(seed), lobes = [], n = 6;
  for (let k = 0; k < n; k++) { const u = k / (n - 1), a = Math.PI * (1 - u); lobes.push([x + Math.cos(a) * w * .36, y - Math.sin(a) * h * .44 - h * .08 + (R() - .5) * h * .08, w * .2 * (.85 + R() * .4)]); }
  lobes.push([x - w * .13, y - h * .2, w * .26], [x + w * .15, y - h * .24, w * .27], [x, y - h * .04, w * .3]);
  const pn = pen(seed, 3); lobes.forEach(([cx, cy, r]) => pn.O(cx, cy, r, r * .92, .05));
  halo(pn, 9, LITE);
  inkLine(pn, 13, PAL.ink, { double: false });
  ctx.fillStyle = tone; ctx.fill(inkPath(pn, pn.seed * 101, INK.amp, INK.drift));
  inkLine(pen(seed + 1, 3).S([[x - w * .22, y - h * .2], [x - w * .1, y - h * .36], [x + w * .04, y - h * .22]]), 4, hex(PAL.ink, .7), { double: false });
  inkLine(pen(seed + 2, 3).S([[x + w * .08, y - h * .34], [x + w * .2, y - h * .46], [x + w * .3, y - h * .32]]), 4, hex(PAL.ink, .7), { double: false });
}
