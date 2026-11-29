"use strict";
// The first world: the left of the wall. A dark horned beast rears out of the fire with the sun in its claws, one
// arm thrown over the sky like a breaking wave; a giant stands against it with spear and shield; longships ride
// the flames at its feet.

const BEAST1 = { sun: [1800, 684, 94] };

function beast1Back() {
  // the arm thrown over the sky: shoulder to a hand of four hanging fingers, like the lip of a wave
  const arm = tubePen(1110, [[1560, 560], [1512, 340], [1596, 176], [1800, 104], [2016, 112]], [236, 196, 152, 128, 142], [0, 1]);
  halo(arm, 6, LITE); inkShape(arm, DARK, 8, { sw: 40 });
  [[1936, 150, 1906, 268, 54], [1996, 166, 1978, 306, 56], [2054, 160, 2050, 288, 52], [2104, 134, 2116, 240, 44]].forEach(([x0, y0, x1, y1, w], k) => {
    const f = tubePen(1120 + k, [[x0, y0 - 40], [(x0 + x1) / 2 + 8, (y0 + y1) / 2], [x1, y1]], [w, w * .92, w * .74]);
    inkShape(f, DARK, 8, { streak: false });
  });
}

function beast1Body() {
  // the body: one swelling column rising out of the fire and bending over toward the sun
  const body = tubePen(1130, [[1650, 1400], [1560, 1130], [1500, 920], [1484, 720], [1512, 540], [1590, 420], [1694, 362]], [250, 318, 340, 322, 290, 236, 184], [0, 1]);
  halo(body, 7, LITE);
  const bp = inkFill(body, DARK, { sw: 46, ang: -1.1 });
  // long pale slits down the back, as if the hide were scored
  ctx.save(); ctx.clip(bp);
  [[[1410, 1010], [1380, 800], [1404, 600], [1474, 452]], [[1470, 1050], [1440, 810], [1464, 612], [1536, 464]], [[1534, 1000], [1506, 800], [1526, 650], [1582, 536]]].forEach((K, k) => {
    inkTaper(pen(1140 + k, 4).S(K), 30, 30, WHITE, { belly: true, amp: 1.6 });
  });
  ctx.restore();
  inkLine(body, 8);
}

function sun1() {
  const [x, y, r] = BEAST1.sun;
  // a wreath of hooked flames, every other one long, all curling the same way round
  const n = 14;
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + .1, long = k % 2 === 0;
    ctx.save(); ctx.translate(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14)); ctx.rotate(a + Math.PI / 2);
    inkShape(hookPen(1200 + k, 0, 0, long ? 54 : 46, long ? 118 : 80, long ? 16 : 10), WHITE, 5.5, { streak: false });
    ctx.restore();
  }
  const disc = pen(1230, 3).O(x, y, r, r * .98, .025);
  inkShape(disc, OCHRE, 9, { sw: 26, alpha: [.07, .11, .16] });
  inkLine(pen(1231, 3).O(x, y, r * .7, r * .68, .04, 0, -2.7, -.7), 4, hex(PAL.ink, .5), { double: false });
}

function claw1() {
  // the arm that reaches under the sun, and four fingers laid up across the disc
  const arm = tubePen(1240, [[1612, 660], [1640, 790], [1740, 864], [1856, 850]], [104, 86, 70, 62], [1, 1]);
  inkShape(arm, DARK, 8, { streak: false });
  [[-2.02, 150], [-1.78, 164], [-1.54, 160], [-1.3, 138]].forEach(([a, L], k) => {
    const bx = 1826 + k * 22, by = 836 - k * 2;
    const f = tubePen(1244 + k, [[bx, by], [bx + Math.cos(a) * L * .55 - 5, by + Math.sin(a) * L * .55], [bx + Math.cos(a) * L, by + Math.sin(a) * L]], [36, 31, 23]);
    inkShape(f, DARK, 6.5, { streak: false });
  });
}

const SPEARMAN = { seed: 16, helm: 'horns', beard: 'long', hair: WHITE, body: MID, cape: 'fur', capeTone: WHITE, legs: LITE, legPat: 'stripe',
  bands: [['zig', -300, 36], ['dots', -236, 26]], bootFur: true, tattoo: 'spiral', shield: LITE };

function world1() {
  plaster(11);
  // sparks and rain in the sky
  star(1380, 300, 40, 31); star(2236, 196, 38, 33, { n: 10 }); star(2300, 470, 30, 34);
  [[2282, 300], [2326, 336], [2350, 270], [2246, 366], [2330, 404]].forEach(([x, y], k) => drop(x, y, 1.15, 40 + k));
  // the cast, set a little in from the top and the right edge so the page's bar and the pan never cut it
  insetOn();
  beast1Back();
  beast1Body();
  sun1();
  beastHead(1752, 366, .42, .94, 1160);
  claw1();
  insetOff();
  footBand(900);
  insetOn();
  // a longship caught against the belly
  ship(1622, 1128, .6, 1, 2100, { billow: .7 });
  // the giant: planted on the fire's edge, spear raised at the beast
  place(2184, 1204, .8, -1, () => giantStand(SPEARMAN, { spearAng: -1.28, hand: [182, -296], spearOut: 410, spearBack: 380, shieldKind: 'dots' }), 1.2);
  // the fleet on the flames
  ship(1990, 1262, .5, -1, 2180, { billow: .4 });
  ship(1296, 1280, .46, 1, 2260, { billow: .6 });
  ship(960, 1272, .4, 1, 2340, { billow: .5 });
  insetOff();
}
