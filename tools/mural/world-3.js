"use strict";
// The third world: the right of the wall. The sea beast lies along the top, its body curling down the edge of the
// wall, and breathes a band of flame; under it a city of dark towers with lit windows smokes among its wheels;
// on a ledge a row of small figures lift suns over their heads, more come down the slope and up the post with
// theirs, and others walk the top of the dark mound.

function breath3() {
  const K = [[338, 336], [280, 328], [196, 338], [118, 330], [66, 342]], ws = [34, 78, 80, 66, 26];
  const P = pen(1820, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1];
  let k = 0;
  for (let s = 18; s < T - 8; s += 36, k++) {
    let i = 1; while (i < P.length - 1 && S[i] < s) i++;
    const u = s / T, w = lerp(ws[0], ws[4], u) / 2 + 9 * Math.sin(Math.PI * u), tall = k % 2 === 0;
    for (const side of [1, -1]) {
      ctx.save(); ctx.translate(P[i][0] + N[i][0] * side * (w - 8), P[i][1] + N[i][1] * side * (w - 8));
      if (side > 0) ctx.scale(-1, 1); else ctx.rotate(Math.PI);
      shape(1822 + k * 2 + (side > 0 ? 1 : 0), hookPen(1822 + k, 0, 4, 30, (tall ? 62 : 44) * (1 - u * .3), 10), WHITE, LF, { streak: false, open: true });
      ctx.restore();
    }
  }
  shape(1821, taper(1821, K, ws), LITE, LD, { sw: 16, ang: 0, streak: true });
}

function seaBeast3() {
  layer(() => {
    const pens = [];
    // the body: off the back of the head, along the top and down the edge of the wall, tapering to nothing
    pens.push(tubePen(1800, [[620, 300], [750, 252], [872, 280], [938, 400], [952, 620], [930, 840], [896, 1016]], [180, 226, 220, 190, 158, 116, 40], [1, 0]));
    // teeth of a wheel along its inner side
    for (let k = 0; k < 6; k++) { const y = 700 + k * 52, x = 884 - k * 3 + (k > 3 ? (k - 3) * 10 : 0); pens.push(pen(1802 + k, 3).S([[x - 30, y - 12, 1], [x, y - 14, 1], [x, y + 14, 1], [x - 30, y + 12, 1]], true)); }
    const head = beastHead(1820, headAt(540, 300, 2.3, 1.55, 0, true), 1.7, { horns: false });
    // two horns swept back off the top of the skull
    pens.push(taper(1816, [[640, 200], [690, 150], [744, 128], [790, 140]], [44, 34, 20, 3])); pens.push(taper(1817, [[700, 210], [760, 176], [812, 170], [850, 192]], [40, 30, 18, 3]));
    head.pens.forEach(p => pens.push(p));
    mass(pens, DARK, LW, { sw: 44, ang: .3 });
    head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
    // crossed marks scored in the hide
    [[790, 330], [856, 396], [828, 262]].forEach(([x, y], k) => { cut([taper(1840 + k * 2, [[x - 18, y - 18], [x, y], [x + 18, y + 18]], [4, 12, 4]), taper(1841 + k * 2, [[x + 18, y - 18], [x, y], [x - 18, y + 18]], [4, 12, 4])], { w: LD * .8 }); });
  });
  // the banded strap along the back of the skull and down the back; it starts behind the eye (cut at about
  // x 410-456, y 243-264) so the eye stays clear
  const strap = shape(1850, tubePen(1850, [[494, 234], [570, 230], [700, 214], [820, 232], [900, 330], [930, 520]], [22, 38, 44, 44, 42, 36], [1, 1]), LITE, LD, { streak: false });
  ctx.save(); ctx.clip(inkPath(strap, 1850 * 101, INK.amp, INK.drift)); patChevrons(strap.bbox(), { pitch: 22, h: 16, gap: 17, lw: 2.6, seed: 1853 }); ctx.restore();
}

function tower(x, yb, w, h, lean, seed, cols = 2) {
  const top = w * .84, dx = lean * h;
  shape(seed, [[x - w / 2, yb, 1], [x - top / 2 + dx, yb - h, 1], [x + top / 2 + dx, yb - h + 6, 1], [x + w / 2, yb, 1]], DARK, LD + .6, { sw: 22, ang: 1.4 });
  const rows = Math.floor((h - 40) / 40), R = mulberry(seed + 3), win = pen(seed + 1, 2);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (R() < .15) continue;
    const u = (r + .8) / (rows + .6), cx = x + dx * u + (c - (cols - 1) / 2) * (w * .6 / cols + 6), cy = yb - h * u, ww = 5.5, wh = 12;
    win.S([[cx - ww, cy - wh, 1], [cx + ww, cy - wh + 1, 1], [cx + ww - 1, cy + wh, 1], [cx - ww + 1, cy + wh - 1, 1]], true);
  }
  // lit windows, each ringed with the tower's pen
  ctx.fillStyle = GLOW; ctx.fill(inkPath(win, (seed + 1) * 101, INK.amp, INK.drift));
  press(win, LF);
}

function city3() {
  puff(850, 316, 220, 160, 1860); puff(672, 474, 150, 112, 1864);
  tower(640, 770, 104, 268, -.04, 1870); tower(772, 722, 96, 250, .04, 1874);
  puff(902, 560, 130, 100, 1868);
  tower(688, 1012, 108, 420, 0, 1878); tower(848, 1012, 136, 392, .03, 1882, 3); tower(740, 1018, 140, 272, 0, 1886, 3); tower(572, 1008, 56, 104, -.04, 1890, 1);
  // wheels and engines at their feet
  cog(602, 1040, 28, 9, 1900, { rot: .3 }); cog(676, 1150, 46, 11, 1904, { rot: .2 }); press(spiralPen(1908, 676, 1150, 4, 24, 1.8, 0), LF, PAL.ink);
  cog(800, 1140, 30, 9, 1910, { fill: LITE, ring: WHITE }); cog(892, 1104, 26, 8, 1914); cog(560, 1140, 30, 9, 1918, { fill: LITE, ring: WHITE, rot: .4 });
  [[742, 1072], [786, 1052], [836, 1066]].forEach(([x, y], k) => {
    shape(1920 + k * 4, [[x - 13, y - 13, 1], [x + 13, y - 14, 1], [x + 14, y + 13, 1], [x - 12, y + 14, 1]], WHITE, LF, { streak: false }); disc(1921 + k * 4, x, y, 5, DARK, 0);
    seg(1922 + k * 4, x - 4, y - 14, x - 6, y - 30, LF); disc(1923 + k * 4, x - 6, y - 34, 4.5, WHITE, LF);
  });
}

function people3() {
  // the mound the others come down, a quarter of the hill of rings
  const hill = shape(1930, [[-70, 1260, 1], [-66, 820], [-10, 730], [50, 700], [112, 720], [200, 812], [268, 902], [282, 1000], [280, 1260, 1]], MID, LW, { sw: 26 });
  ctx.save(); ctx.clip(inkPath(hill, 1930 * 101, INK.amp, INK.drift));
  for (let k = 0; k < 5; k++) { const r = 60 + k * 44; press(pen(1931 + k, 3).O(60, 1010, r, r * .94, .03), k % 2 ? LW : LD, WHITE); }
  ctx.restore();
  [[98, 716], [142, 770], [190, 830], [238, 890]].forEach(([x, y], k) => { folk(x, y, .46, 1940 + k * 8, { arms: 'fwd', tone: k % 2 ? WHITE : LITE }); star(x + 26, y - 50, 13, 1970 + k, { n: 9, lw: LF }); });
  folk(156, 1006, .56, 1980, { wings: true, tone: WHITE });
  quad(122, 1112, .56, 1990); folk(196, 1112, .44, 1996, { tone: LITE }); folk(232, 1112, .44, 2000, { tone: WHITE });
  // the ledge: one line with a curl at its end, studs under it, and four of them each holding up a sun
  press(pen(2010, 4).S([[612, 664], [470, 668], [320, 664], [200, 668]]), LW + 1);
  press(spiralPen(2011, 196, 686, 3, 18, 1.4, -Math.PI / 2, -1), LW);
  for (let x = 240; x <= 600; x += 40) disc(2012 + x, x, 688, 7, LITE, LF);
  [248, 334, 420, 506].forEach((x, k) => {
    folk(x, 661, .74, 2060 + k * 8, { arms: 'up', tone: k % 2 ? LITE : MID });
    shape(2100 + k, burstPen(2100 + k, x + (k % 2 ? 3 : -3), 661 - 136, 21, 37, 12, k * .5), GLOW, LD, { streak: false });
  });
  // the post, its steps, and the ones climbing with theirs
  seg(2110, 312, 716, 312, 1244, LD); seg(2111, 326, 716, 326, 1244, LD); seg(2112, 298, 718, 340, 718, LW); seg(2113, 300, 760, 338, 760, LD);
  [[905, -1], [985, 1], [1060, -1], [1135, 1], [1210, -1]].forEach(([y, d], k) => {
    seg(2114 + k, 319, y, 319 + d * 66, y, LD);
    folk(319 + d * 40, y - 2, .4, 2120 + k * 8, { tone: k % 2 ? WHITE : LITE, arms: 'fwd', dir: d }); star(319 + d * 40 + d * 22, y - 44, 11, 2170 + k, { n: 8, lw: LF });
  });
  // the dark mound, the walkers along its top and the things inside it
  shape(2180, [[392, 1260, 1], [392, 902], [420, 852], [500, 834], [580, 838], [604, 872], [610, 1260, 1]], DARK, LW, { sw: 26 });
  [432, 476, 520, 564].forEach((x, k) => folk(x, 836, .46, 2184 + k * 8, { tone: k % 2 ? LITE : WHITE, arms: k === 0 ? 'fwd' : null }));
  cog(470, 914, 24, 9, 2220, { fill: WHITE, ring: LITE }); cog(548, 1000, 18, 8, 2224, { fill: LITE, ring: WHITE, rot: .3 }); cog(430, 1040, 20, 8, 2228, { rot: .2 });
  [[520, 1100], [456, 1160], [560, 1180]].forEach(([x, y], k) => {
    shape(2232 + k * 4, [[x - 12, y - 12, 1], [x + 12, y - 13, 1], [x + 13, y + 12, 1], [x - 11, y + 13, 1]], k % 2 ? LITE : WHITE, LF, { streak: false });
    seg(2233 + k * 4, x + 3, y - 13, x + 5, y - 28, LF); disc(2234 + k * 4, x + 5, y - 32, 4, WHITE, LF);
  });
  star(500, 950, 13, 2250, { n: 9, lw: LF });
}

function solo3() { breath3(); seaBeast3(); }
function cast3() {
  star(400, 120, 20, 71); star(372, 188, 15, 72, { n: 9 }); star(540, 468, 20, 73); star(572, 718, 16, 74, { n: 9 }); star(390, 738, 15, 75);
  breath3();
  seaBeast3();
  city3();
  people3();
}
function late3() {}
section(3, { seed: 13, cast: cast3, late: late3, solo: solo3 });
