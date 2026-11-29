"use strict";
// The great tree: the conclusion's opener. The tree of Elbaph stands on its island: a trunk that flares into
// roots, four tiers of crown, each a dome of leaves washed pale with a shadowed rim, little houses with lit
// windows on the lower tiers, and water falling from the rims. A longship comes in on the sea at its foot, from
// the left. To the right of the roots the ground runs on, bare, for Biblo (drawn live by the page) to sleep on.
//
// The tree is drawn about (TREE.cx, TREE.base) and then set at TREE_AT.cx, TREE_AT.k times that size, the pen's
// weight held, so the tree, its ship and the owl's place all fit the part of the section the page shows in full.
// TREE_OWL is where he sits, in the section's study frame: mural.js keeps a copy of it, to put his slot on the
// ground line of the picture.
const TREE = { cx: 452, base: 1118, s: 1 }, TREE_AT = { cx: 556, k: .8 };
const TREE_OWL = { x0: 802, x1: 972, ground: 1118 };
function grown(fn) {
  const { cx, base } = TREE, { cx: X, k } = TREE_AT, pk = PEN_K, lm = INK.lwMul;
  ctx.save(); ctx.translate(X, base); ctx.scale(k, k); ctx.translate(-cx, -base);
  PEN_K = pk / k; INK.lwMul = lm / k;
  fn();
  PEN_K = pk; INK.lwMul = lm; ctx.restore();
}

function treeTier(seed, cx, cy, w, h) {
  const K = [[cx - w, cy, 1], [cx - w * .98, cy - h * .7], [cx - w * .72, cy - h * 1.12], [cx - w * .3, cy - h * 1.3], [cx + w * .3, cy - h * 1.3], [cx + w * .72, cy - h * 1.12], [cx + w * .98, cy - h * .7],
    [cx + w, cy, 1], [cx + w * .6, cy + h * .3], [cx, cy + h * .38], [cx - w * .6, cy + h * .3]];
  const pn = pen(seed, 3).S(K, true);
  wash(pn, LITE, { sw: 22, ang: -.2 });
  ctx.save(); ctx.clip(inkPath(pn, seed * 101, INK.amp, INK.drift));
  // the crown of the dome catches the light; the rim's underside is in shadow
  wash(pen(seed + 2, 3).O(cx - w * .12, cy - h * .95, w * .62, h * .42, .05), WHITE, { streak: false });
  wash(pen(seed + 1, 3).S([[cx - w * 1.1, cy - h * .05], [cx - w * .5, cy + h * .02], [cx, cy + h * .04], [cx + w * .5, cy + h * .02], [cx + w * 1.1, cy - h * .05], [cx + w * 1.1, cy + h, 1], [cx - w * 1.1, cy + h, 1]], true), MID, { sw: 14, ang: 0 });
  // leaves: rows of scallops, smaller toward the crown
  const R = mulberry(seed + 7);
  for (let r = 0, y = cy - h * 1.18; y < cy - h * .02; r++, y += h * .3) {
    const a = 15 + h * .05, x0 = cx - w * 1.1 + (r % 2) * a;
    const sc = pen(seed + 20 + r, 2);
    for (let x = x0; x < cx + w * 1.1; x += a * 2) sc.M(x - a, y).Q(x, y + a * 1.15 + R() * 3, x + a, y);
    press(sc, LF, INK2);
  }
  ctx.restore();
  press(pn, LW);
}
function treeHouse(seed, x, y, u, lit) {
  shape(seed, [[x - u, y, 1], [x - u, y - u * 1.3, 1], [x + u, y - u * 1.3, 1], [x + u, y, 1]], WHITE, LD, { streak: false });
  shape(seed + 1, [[x - u * 1.35, y - u * 1.2, 1], [x, y - u * 2.5, 1], [x + u * 1.35, y - u * 1.2, 1]], DARK, LD, { streak: false });
  if (lit) { const win = pen(seed + 2, 1).S([[x - u * .34, y - u * .28, 1], [x + u * .34, y - u * .28, 1], [x + u * .34, y - u * .88, 1], [x - u * .34, y - u * .88, 1]], true); ctx.fillStyle = GLOW; ctx.fill(inkPath(win, win.seed * 101, INK.amp, INK.drift)); press(win, LF * .8); }
  else press(pen(seed + 2, 2).M(x - u * .25, y).L(x - u * .25, y - u * .7).L(x + u * .25, y - u * .7).L(x + u * .25, y), LF);
}
function treeFalls(seed, x, y0, y1) {
  // falling water: a broken pair of thin lines, the drops getting longer as they fall
  const R = mulberry(seed);
  for (const dx of [0, 9]) {
    for (let y = y0 + R() * 6, k = 0; y < y1 - 6; k++) {
      const len = Math.min(y1 - y, 14 + (y - y0) * .05 + R() * 8);
      seg(seed + k * 2 + dx, x + dx + (R() - .5) * 2, y, x + dx + (R() - .5) * 3, y + len, LF, INK2);
      y += len + 9 + R() * 6;
    }
  }
}

function treeGround() {
  const { base } = TREE;
  // the sea on the left, for the longship coming in to the roots; the island: earth under the roots, its shore
  // over the end of the sea, running on to the right under the owl
  muralSea(-320, 500, base + 26, 0, { seed: 3020, rows: 3, wl: 84, depth: 260 });
  shape(3000, [[330, 1360, 1], [380, base + 70], [430, base + 16], [480, base + 2], [540, base - 6], [660, base - 2], [800, base + 2], [960, base - 2], [1080, base, 1], [1080, 1360, 1]], MID, LW, { sw: 26, ang: -.1 });
  // a few stones on it
  [[720, base + 40], [890, base + 74], [600, base + 120], [960, base + 140], [790, base + 170]].forEach(([x, y], k) => disc(3010 + k, x, y, 7 + (k % 3) * 3, k % 2 ? LITE : DARK, LF, { ry: .7 }));
}
function treeTrunk() {
  const { cx, base } = TREE, top = base - 720;
  const pn = pen(3100, 3).S([[cx - 230, base + 6, 1], [cx - 150, base - 14], [cx - 96, base - 70], [cx - 70, base - 220], [cx - 52, top + 120], [cx - 42, top, 1],
    [cx + 42, top, 1], [cx + 52, top + 120], [cx + 70, base - 220], [cx + 96, base - 70], [cx + 150, base - 14], [cx + 230, base + 6, 1]], true);
  wash(pn, DARK, { sw: 30, ang: 1.5 });
  ctx.save(); ctx.clip(inkPath(pn, 3100 * 101, INK.amp, INK.drift));
  // bark: long lines running up out of the roots
  for (let k = -4; k <= 4; k++) {
    const xb = cx + k * 44, xt = cx + k * 9;
    line(3110 + k + 4, [[xb, base + 4], [lerp(xb, xt, .45), base - 150], [lerp(xb, xt, .8), base - 400], [xt, top - 4]], k % 2 ? LF : LD, k % 2 ? MID : LITE);
  }
  ctx.restore();
  press(pn, LW);
  // the door in the trunk, at the foot
  shape(3130, [[cx - 24, base, 1], [cx - 24, base - 50], [cx, base - 72], [cx + 24, base - 50], [cx + 24, base, 1]], GLOW, LD, { streak: false });
  // roots over the ground
  [[-1, 1], [1, 1], [-1, .6], [1, .55]].forEach(([d, f], k) => shape(3140 + k, taper(3140 + k, [[cx + d * 120 * f, base - 20], [cx + d * 200 * f, base + 10], [cx + d * 270 * f, base + 26]], [28 * f, 18 * f, 3]), DARK, LD, { streak: false }));
}
function treeCrown() {
  const { cx, base, s } = TREE;
  const tiers = [[base - 262 * s, 322, 78], [base - 440 * s, 246, 68], [base - 600 * s, 172, 60], [base - 730 * s, 98, 48]];
  // water first, so the tiers lie over its tops
  tiers.forEach(([y, w, h], k) => {
    const y1 = k === 0 ? base - 4 : tiers[k - 1][0] - tiers[k - 1][2] * 1.1;
    [-1, 1].forEach((d, j) => treeFalls(3200 + k * 40 + j * 20, cx + d * w * .86 - 4, y + h * .2, y1));
  });
  tiers.forEach(([y, w, h], k) => {
    treeTier(3300 + k * 50, cx, y, w * s, h * s);
    if (k > 2) return;
    // houses along the top of the tier, the middle one bigger, windows lit on the lower two
    const xs = k < 2 ? [-.5, 0, .5] : [0];
    xs.forEach((q, j) => {
      const hx = cx + q * w * .9, hy = y - h * (1.28 - Math.abs(q) * .45) + 4, u = (q === 0 ? 17 : 13) * s;
      treeHouse(3450 + k * 10 + j * 3, hx, hy, u, k < 2);
    });
  });
}
function treeSky() {
  star(150, 260, 24, 3501); star(258, 150, 18, 3502, { n: 9 }); star(820, 160, 22, 3503); star(930, 330, 16, 3504, { n: 9 }); star(160, 700, 16, 3505, { n: 9 });
  // birds round the crown
  [[700, 300], [742, 270], [210, 470]].forEach(([x, y], k) => line(3510 + k, [[x - 16, y - 6], [x - 6, y], [x, y - 2], [x + 6, y], [x + 16, y - 6]], LF));
}
function castTree() {
  treeSky();
  treeGround();
  grown(() => { treeTrunk(); treeCrown(); });
  ship(330, TREE.base + 22, .44, 1, 3600, { billow: .6, lw: 1 });
}
section('tree', { seed: 15, cast: castTree, foot: false, solo: () => grown(() => { treeTrunk(); treeCrown(); }) });
