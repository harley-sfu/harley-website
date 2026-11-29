"use strict";
// The second world: the middle of the wall. The great tree, its boughs fanned out and hung with leaves; a dark
// beast hanging down out of the top of the wall into its crown; a giant pointing up at it; longships under striped
// sails; and the moon.

const TREE2 = [
  [[1930, 770], [1810, 652], [1650, 610], [1500, 646]],
  [[1934, 760], [1830, 582], [1690, 454], [1560, 416]],
  [[1944, 750], [1905, 562], [1810, 404], [1716, 322]],
  [[1956, 748], [1986, 620], [1970, 520], [1926, 452]],
  [[1966, 752], [2050, 640], [2130, 590], [2206, 596]],
  [[1972, 764], [2096, 712], [2230, 716], [2336, 772]],
];

function tree2() {
  // leaves: outlined ovals set in pairs along every bough, a few of them washed
  TREE2.forEach((K, b) => {
    const P = pen(1300 + b, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1], R = mulberry(1310 + b);
    let k = 0;
    for (let s = T * .2; s < T - 24; s += 58, k++) {
      let i = 1; while (i < P.length - 1 && S[i] < s) i++;
      const [nx, ny, tx, ty] = N[i], u = clamp(s / T), wb = lerp(46, 10, u) / 2;
      for (const side of [-1, 1]) {
        if (side && (k + (side > 0 ? 1 : 0)) % 4 === 3) continue;
        const off = side ? wb + 26 + R() * 8 : 0, lx = P[i][0] + nx * side * off + tx * (side ? R() * 16 : 22), ly = P[i][1] + ny * side * off + ty * (side ? R() * 16 : 22);
        const ang = Math.atan2(ty, tx) + side * (.75 + R() * .3);
        const leaf = pen(1320 + b * 40 + k * 2 + (side > 0 ? 1 : 0), 2).O(lx, ly, 25 + R() * 6, 13 + R() * 3, .07, ang);
        inkShape(leaf, (k + b + (side > 0 ? 1 : 0)) % 3 === 0 ? LITE : WHITE, 4.5, { streak: false, double: false });
      }
    }
  });
  // one leaf at the tip of every bough
  TREE2.forEach((K, b) => {
    const [x1, y1] = K[3], [x0, y0] = K[2], a = Math.atan2(y1 - y0, x1 - x0);
    inkShape(pen(1540 + b, 2).O(x1 + Math.cos(a) * 24, y1 + Math.sin(a) * 24, 27, 14, .07, a), b % 2 ? LITE : WHITE, 4.5, { streak: false, double: false });
  });
  // boughs: bare tapering limbs
  TREE2.forEach((K, b) => inkShape(tubePen(1560 + b, K, [46, 34, 22, 9], [0, 1]), WHITE, 6.5, { streak: false }));
  // the trunk, flaring into roots under the fire
  const trunk = pen(1570, 3).S([[1770, 1360, 1], [1848, 1210], [1890, 1010], [1910, 830], [1912, 740, 1], [1990, 738, 1], [1996, 830], [2022, 1010], [2068, 1210], [2150, 1360, 1]], true);
  halo(trunk, 6, LITE);
  const tp = inkFill(trunk, WHITE, { streak: false });
  ctx.save(); ctx.clip(tp);
  [[[1880, 1300], [1916, 1080], [1930, 900], [1928, 760]], [[1946, 1320], [1954, 1100], [1952, 920], [1950, 780]], [[2040, 1300], [2000, 1090], [1978, 910], [1974, 770]],
   [[1830, 1330], [1874, 1180], [1896, 1060]], [[2096, 1330], [2046, 1180], [2024, 1070]]].forEach((G, k) => inkLine(pen(1575 + k, 4).S(G), 4, hex(PAL.ink, .78), { double: false }));
  ctx.restore();
  inkLine(trunk, 8);
}

function beast2() {
  // it hangs down out of the top of the wall like a curtain, scored with pale slits, and swings its head out
  // over the crown of the tree
  const mass = pen(1610, 3).S([[1540, -300, 1], [1550, 60], [1576, 204], [1650, 268], [1722, 214], [1766, 104], [1812, 196], [1884, 292], [2000, 324], [2076, 392, 1], [2150, 330], [2136, 236], [2096, 150], [2090, 20], [2110, -300, 1]], true);
  halo(mass, 7, LITE);
  const bp = inkFill(mass, DARK, { sw: 46, ang: 1.2 });
  ctx.save(); ctx.clip(bp);
  [[1606, 176, 2], [1672, 200, -4], [1862, 226, 8], [1936, 250, 6], [2012, 226, 6]].forEach(([x, y1, lean], k) => {
    inkTaper(pen(1620 + k, 4).S([[x - lean, 30], [x, (30 + y1) / 2], [x + lean, y1]]), 26, 26, WHITE, { belly: true, amp: 1.4 });
  });
  ctx.restore();
  inkLine(mass, 8);
  beastHead(2120, 392, .56, .9, 1640);
}

function moon2() {
  const x = 2318, y = 186, r = 92;
  const disc = pen(1700, 3).O(x, y, r, r * .98, .02);
  halo(disc, 8, LITE);
  inkShape(disc, OCHRE_HI, 10, { sw: 26, alpha: [.06, .1, .15] });
  [[-34, -30, 24], [30, 22, 17], [-18, 44, 11], [44, -40, 9]].forEach(([dx, dy, cr], k) => inkLine(pen(1701 + k, 2).O(x + dx, y + dy, cr, cr * .94, .08), 4.5, hex(PAL.ink, .85), { double: false }));
  inkShape(pen(1706, 2).O(x - 34, y - 30, 8, 8, .1), PAL.ink, 0, { streak: false });
}

const POINTER = { seed: 12, helm: 'bull', beard: 'braid', hair: MID, body: DARK, legs: MID, legPat: 'stripe', bands: [['zig', -300, 38]], nose: 'hook', cape: 'cloak', capeTone: LITE, shield: LITE };

function world2() {
  plaster(12);
  star(1404, 380, 40, 51); star(1560, 250, 30, 52);
  insetOn();
  tree2();
  beast2();
  moon2();
  insetOff();
  footBand(900);
  insetOn();
  // the giant, a hand flung up at the thing in the tree
  place(1630, 1204, .78, 1, () => giantStand(POINTER, { spear: false, hand: [246, -418], elbow: [150, -306], handKind: 'point', handAng: -.86, shieldKind: 'cross', shield: [166, -190, 92], jaw: 16 }), 1.25);
  // longships: one out on its own patch of sea beside the trunk, two in the fire
  ship(2212, 1010, .5, -1, 2400, { billow: .6 });
  muralSea(2096, 2330, 1040, 3, { rows: 1, body: false, wl: 64, seed: 2440 });
  ship(1420, 1272, .46, 1, 2480, { billow: .5 });
  ship(2276, 1280, .44, -1, 2560, { billow: .4 });
  ship(1010, 1270, .4, 1, 2640, { billow: .5 });
  insetOff();
}
