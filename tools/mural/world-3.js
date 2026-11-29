"use strict";
// The third world: the right of the wall. A great sea beast lies along the top and breathes a band of flame; under
// it a city of dark towers with lit windows smokes among its wheels; a hill of rings and a ladder; and on a ledge,
// in a row, small figures lifting suns over their heads.

function seaBeast3() {
  // the body runs off the right of the wall; a banded strap along it, crossed marks on the hide
  const body = tubePen(1800, [[2010, 320], [2190, 286], [2360, 330], [2520, 470]], [250, 280, 300, 320], [1, 0]);
  halo(body, 6, LITE);
  const bp = inkFill(body, DARK, { sw: 46, ang: .2 });
  ctx.save(); ctx.clip(bp);
  const strap = tubePen(1801, [[2060, 262], [2210, 226], [2370, 268], [2500, 380]], [54, 58, 58, 58], [0, 0]);
  inkShape(strap, LITE, 5, { streak: false, pattern: bb => patChevrons(bb, { pitch: 30, h: 22, gap: 26, lw: 4, seed: 1803 }) });
  ctx.restore();
  inkLine(body, 8);
  [[2150, 372], [2290, 408], [2236, 330]].forEach(([x, y], k) => inkLine(pen(1810 + k, 2).M(x - 16, y - 16).L(x + 16, y + 16).M(x + 16, y - 16).L(x - 16, y + 16), 6, WHITE, { double: false }));
  breath3();
  beastHead(1936, 330, -.06, 1.34, 1830, { flip: true });
}

// the breath: a band of flame blown left into the dark, hooked tongues along both its edges
function breath3() {
  const K = [[1800, 398], [1716, 386], [1632, 398], [1552, 388], [1476, 402]], ws = [86, 100, 104, 92, 54];
  const P = pen(1820, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1];
  let k = 0;
  for (let s = 26; s < T - 10; s += 46, k++) {
    let i = 1; while (i < P.length - 1 && S[i] < s) i++;
    const u = s / T, w = lerp(ws[0], ws[4], u) / 2 + 12 * Math.sin(Math.PI * u), tall = k % 2 === 0;
    for (const side of [1, -1]) {
      ctx.save(); ctx.translate(P[i][0] + N[i][0] * side * (w - 12), P[i][1] + N[i][1] * side * (w - 12));
      if (side > 0) ctx.scale(-1, 1); else ctx.rotate(Math.PI);
      inkShape(hookPen(1822 + k * 2 + (side > 0 ? 1 : 0), 0, 6, 46, (tall ? 86 : 62) * (1 - u * .25), 16), WHITE, 5.5, { streak: false });
      ctx.restore();
    }
  }
  const band = tubePen(1821, K, ws, [0, 1]);
  inkShape(band, LITE, 6.5, { sw: 24, ang: 0 });
  inkLine(pen(1819, 4).S([[1776, 398], [1700, 390], [1620, 400], [1548, 392], [1500, 402]]), 4, hex(PAL.ink, .6), { double: false });
}

function tower(x, yb, w, h, lean, seed, cols = 2) {
  const top = w * .84, dx = lean * h;
  const t = pen(seed, 3).S([[x - w / 2, yb, 1], [x - top / 2 + dx, yb - h, 1], [x + top / 2 + dx, yb - h + 8, 1], [x + w / 2, yb, 1]], true);
  halo(t, 5, LITE); inkShape(t, DARK, 7, { sw: 34, ang: 1.4 });
  const rows = Math.floor((h - 70) / 62), R = mulberry(seed + 3), win = pen(seed + 1, 2);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (R() < .16) continue;
    const u = (r + .8) / (rows + .6), cx = x + dx * u + (c - (cols - 1) / 2) * (w * .6 / cols + 8), cy = yb - h * u, ww = 9, wh = 19;
    win.S([[cx - ww, cy - wh, 1], [cx + ww, cy - wh + 1, 1], [cx + ww - 1, cy + wh, 1], [cx - ww + 1, cy + wh - 1, 1]], true);
  }
  ctx.fillStyle = WHITE; ctx.fill(inkPath(win, seed + 1, .8, .6));
}

function city3() {
  // the great wheel behind, half off the wall
  cog(2450, 880, 250, 16, 1840, { fill: MID, ring: LITE, hub: DARK, tooth: 46, lw: 8, streak: true, rot: .1 });
  // smoke going up from the stacks
  puff(2296, 560, 250, 190, 1850); puff(2150, 600, 190, 150, 1852); puff(2380, 430, 200, 150, 1854);
  // towers, back row then front
  tower(2090, 1190, 120, 560, -.06, 1860); tower(2300, 1200, 132, 640, .05, 1864, 2);
  tower(2194, 1210, 150, 500, .01, 1868, 3); tower(2010, 1216, 104, 360, -.03, 1872); tower(2356, 1216, 110, 380, .08, 1876);
  // wheels at their feet
  cog(1956, 1150, 62, 10, 1880, { rot: .3 }); cog(2096, 1176, 46, 8, 1884, { fill: LITE, ring: WHITE }); cog(2262, 1150, 70, 11, 1888, { rot: .2 });
}

function hill3() {
  const hill = pen(1900, 3).S([[1446, 1250, 1], [1458, 1066], [1528, 950], [1626, 904], [1716, 950], [1766, 1070], [1778, 1250, 1]], true);
  halo(hill, 6, LITE);
  const hp = inkFill(hill, MID, { sw: 34 });
  ctx.save(); ctx.clip(hp);
  for (let k = 0; k < 6; k++) { const r = 54 + k * 40; inkLine(pen(1901 + k, 3).O(1616, 1130, r, r * .92, .03), k % 2 ? 9 : 6, WHITE, { double: false }); }
  ctx.restore();
  inkLine(hill, 8);
  inkShape(pen(1910, 2).O(1616, 1130, 20, 19, .06), DARK, 5, { streak: false });
}

function tier3() {
  // the ledge: one line with a curl at its end, a row of studs under it
  inkTaper(pen(1920, 4).S([[1900, 800], [1700, 806], [1500, 800], [1440, 808]]), 14, 12, PAL.ink);
  inkLine(spiralPen(1921, 1432, 832, 5, 27, 1.4, -Math.PI / 2, -1), 8);
  const studs = pen(1922, 2); for (let x = 1500; x <= 1880; x += 54) studs.O(x, 836, 11, 10, .1);
  ctx.fillStyle = LITE; ctx.fill(inkPath(studs, 1922, .5, .5)); inkLine(studs, 4, PAL.ink, { double: false });
  // four of them, each with a sun held up
  [1540, 1650, 1760, 1866].forEach((x, k) => {
    folk(x, 796, 1.32, 1930 + k * 6, { arms: 'up', tone: k % 2 ? LITE : MID });
    const s = burstPen(1960 + k, x + (k % 2 ? 4 : -4), 796 - 236, 30, 52, 12, k * .5);
    halo(s, 6, LITE); inkShape(s, OCHRE, 5.5, { sw: 14, alpha: [.06, .1, .15] });
  });
  // the ladder up to it, and the ones still climbing
  inkTaper(pen(1970, 4).M(1846, 1222).L(1838, 812), 9, 8, PAL.ink); inkTaper(pen(1971, 4).M(1900, 1222).L(1892, 812), 9, 8, PAL.ink);
  for (let y = 880; y < 1200; y += 74) inkLine(pen(1972 + y, 3).M(1838, y).L(1898, y - 3), 5.5, PAL.ink, { double: false });
  [[1930, 960, 1], [1806, 1090, -1]].forEach(([x, y, d], k) => {
    inkLine(pen(1980 + k, 3).M(x - 26, y).L(x + 26, y), 6, PAL.ink, { double: false });
    folk(x, y - 3, 1.0, 1984 + k * 6, { arms: 'fwd', dir: -d, tone: k % 2 ? MID : LITE });
  });
}

function world3() {
  plaster(13);
  star(1640, 236, 30, 73, { n: 10 });
  insetOn();
  seaBeast3();
  city3();
  hill3();
  tier3();
  insetOff();
  footBand(900);
  insetOn();
  ship(1330, 1284, .44, 1, 2700, { billow: .5 });
  ship(1040, 1272, .4, 1, 2780, { billow: .5 });
  insetOff();
}
