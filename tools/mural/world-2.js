"use strict";
// The second world: the middle of the wall. The great tree, its boughs fanned out and hung with leaves; the beast
// hanging down into its crown from the top of the wall; to the left a rider, a striped giant and ships under sail
// either side of the trunk; to the right the moon, a ship of oars, a bolt, the hill of rings with its tower, and a
// row of people and their beasts along the ground.

const TREE2 = [
  [[512, 705], [440, 610], [350, 530], [282, 468]], [[518, 700], [476, 570], [420, 450], [340, 352]], [[526, 696], [508, 560], [474, 420], [432, 318]],
  [[534, 694], [542, 560], [548, 440], [566, 350]], [[542, 698], [588, 580], [630, 490], [652, 440]], [[548, 702], [620, 620], [690, 580], [756, 548]],
  [[552, 708], [640, 676], [704, 656], [748, 614]],
];
const TWIG2 = [[[340, 352], [300, 260], [282, 170], [262, 104]], [[432, 318], [404, 230], [352, 170], [338, 104]], [[282, 468], [240, 430], [232, 380], [250, 330]], [[566, 350], [584, 300], [612, 280], [636, 290]]];

function tree2() {
  const all = TREE2.map(K => [K, [30, 22, 14, 5]]).concat(TWIG2.map(K => [K, [13, 10, 6, 3]]));
  // leaves: outlined ovals in pairs along every bough and twig
  all.forEach(([K, ws], b) => {
    const P = pen(1300 + b, 3).S(K).subs[0].p, S = cumLen(P), N = normals(P), T = S[S.length - 1], R = mulberry(1310 + b);
    let k = 0;
    for (let s = T * (b < TREE2.length ? .24 : .1); s < T - 6; s += 38, k++) {
      let i = 1; while (i < P.length - 1 && S[i] < s) i++;
      const [nx, ny, tx, ty] = N[i], wb = lerp(ws[0], ws[3], s / T) / 2;
      for (const side of [-1, 1]) {
        if ((k + (side > 0 ? 1 : 0)) % 5 === 4) continue;
        const off = wb + 15 + R() * 6, lx = P[i][0] + nx * side * off + tx * R() * 12, ly = P[i][1] + ny * side * off + ty * R() * 12;
        disc(1320 + b * 60 + k * 2 + (side > 0 ? 1 : 0), lx, ly, 15 + R() * 4, (k + b + (side > 0 ? 1 : 0)) % 3 === 0 ? LITE : WHITE, LF, { ry: .56, rot: Math.atan2(ty, tx) + side * (.8 + R() * .3), col: INK2 });
      }
    }
    const [x1, y1] = K[3], [x0, y0] = K[2], a = Math.atan2(y1 - y0, x1 - x0);
    disc(1300 + b * 60 + 59, x1 + Math.cos(a) * 14, y1 + Math.sin(a) * 14, 16, b % 2 ? LITE : WHITE, LF, { ry: .56, rot: a, col: INK2 });
  });
  // twigs, then the boughs and the trunk as one heavy outline
  TWIG2.forEach((K, b) => shape(1900 + b, taper(1900 + b, K, [13, 10, 6, 3]), WHITE, LD, { streak: false }));
  const pens = TREE2.map((K, b) => taper(1560 + b, K, [30, 22, 14, 5]));
  pens.push(pen(1570, 3).S([[440, 1300, 1], [468, 1100], [492, 900], [506, 760], [508, 700, 1], [556, 698, 1], [560, 760], [578, 900], [606, 1100], [640, 1300, 1]], true));
  mass(pens, WHITE, LW + .6, { streak: false });
  const tr = pens[pens.length - 1];
  ctx.save(); ctx.clip(inkPath(tr, tr.seed * 101, INK.amp, INK.drift));
  wash(pen(1571, 3).S([[540, 700, 1], [560, 760], [578, 900], [606, 1100], [640, 1300, 1], [560, 1300, 1], [548, 1000]], true), LITE, { sw: 14, ang: 1.5 });
  [[[474, 1260], [498, 1040], [516, 860], [520, 740]], [[520, 1280], [530, 1060], [532, 880], [532, 760]], [[590, 1260], [566, 1050], [552, 880], [548, 750]], [[454, 1290], [478, 1150]], [[612, 1290], [590, 1160]]]
    .forEach((G, k) => line(1575 + k, G, LF, INK2));
  ctx.restore();
}

function beast2() {
  layer(() => {
    const pens = [];
    // one slab let down from the top of the wall: a lobe drooping at the left, a shallow notch, and at the right
    // the neck curving down and round to a long head held level
    pens.push(pen(1600, 3).S([[372, -150, 1], [366, 180], [380, 268], [420, 306], [470, 300], [520, 258], [570, 216], [630, 186], [700, 172], [724, -150, 1]], true));
    pens.push(pen(1601, 3).S([[690, -150, 1], [690, 168], [668, 200], [650, 250], [636, 300], [642, 352], [700, 332], [770, 292], [820, 250], [850, 200], [856, -150, 1]], true));
    const head = beastHead(1620, headAt(712, 356, 1.12, .78, .02), .95, { horns: false, crest: false });
    head.pens.forEach(p => pens.push(p));
    // horns: two crescents swept back into the notch
    pens.push(taper(1612, [[642, 310], [618, 278], [612, 242], [626, 208]], [22, 18, 10, 2]));
    pens.push(taper(1613, [[664, 300], [644, 266], [642, 232], [654, 204]], [20, 16, 9, 2]));
    mass(pens, DARK, LW, { sw: 40, ang: 1.3 });
    cut([[410, 60, 190], [444, 74, 206], [478, 60, 180], [712, 60, 176], [746, 70, 196], [780, 60, 186], [814, 70, 170]].map(([x, y0, y1], k) => leaf(1630 + k, [[x - 2, y0], [x + 3, (y0 + y1) / 2 - 20], [x + 2, (y0 + y1) / 2 + 20], [x - 1, y1]], 14)));
    head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
  });
}

function moon2() {
  const x = 918, y = 196, r = 62;
  disc(1700, x, y, r, GLOW, LW + 1);
  [[-24, -22, 18], [22, 16, 13], [-12, 34, 8], [32, -30, 7]].forEach(([dx, dy, cr], k) => press(pen(1701 + k, 2).O(x + dx, y + dy, cr, cr * .94, .08), LF, INK2));
  disc(1706, x - 24, y - 22, 5, PAL.ink, 0);
}

function left2() {
  // the rider with a raised sword
  quad(236, 322, .95, 1720, { tone: WHITE });
  warrior(230, 296, 96, 1730, { helm: 'horns', weapon: 'sword', tone: MID });
  // the striped giant, fist up
  place(150, 606, .4, 1, () => giantStand(HELMED, { spear: false, hand: [150, -470], elbow: [140, -330], handKind: 'fist', shield: false, jaw: 14 }), 1.05);
  star(96, 250, 20, 61); star(330, 410, 18, 62, { n: 10 }); star(410, 722, 20, 63);
  ship(318, 696, .44, 1, 2400, { billow: .6, lw: 1 });
  ship(292, 894, .5, -1, 2440, { billow: .5, lw: .9 });
  ship(170, 1088, .4, 1, 2480, { billow: .4, lw: 1.1 });
}

function right2() {
  // the ship of oars: a fan of rings, its oars let down
  const cx = 884, cy = 446;
  for (let k = 0; k < 4; k++) { const x = cx - 44 + k * 28; seg(1750 + k, x, cy - 4, x - 12, cy + 58, LD); shape(1754 + k, [[x - 20, cy + 54, 1], [x - 6, cy + 56, 1], [x - 9, cy + 72, 1], [x - 23, cy + 70, 1]], WHITE, LF, { streak: false }); }
  const fan = shape(1760, [[cx - 68, cy, 1], [cx - 62, cy - 40], [cx - 34, cy - 68], [cx, cy - 78], [cx + 34, cy - 68], [cx + 62, cy - 40], [cx + 68, cy, 1]], LITE, LD, { sw: 12 });
  ctx.save(); ctx.clip(inkPath(fan, 1760 * 101)); for (const r of [20, 38, 56]) press(pen(1761 + r, 2).O(cx, cy, r, r, .03), LF, PAL.ink); ctx.restore();
  // the bolt
  const Z = [[858, 512], [820, 566], [856, 606], [812, 664], [850, 706], [806, 772], [828, 826]];
  for (const d of [0, 9]) press(pen(1770 + d, 3).S(Z.map(([x, y]) => [x + d, y + d * .3, 1])), LD);
  // the crowned one standing in the prow
  shape(1780, [[684, 640, 1], [700, 690], [740, 716], [796, 718], [822, 690, 1], [790, 700], [744, 698], [710, 676]], LITE, LD, { streak: false });
  seg(1781, 720, 690, 700, 746, LD); seg(1782, 752, 704, 736, 760, LD);
  shape(1783, [[742, 694, 1], [760, 612, 1], [778, 694, 1]], DARK, LD, { streak: false });
  disc(1784, 760, 602, 9, WHITE, LF); shape(1785, [[751, 596, 1], [750, 580, 1], [756, 588, 1], [760, 576, 1], [764, 588, 1], [770, 580, 1], [769, 596, 1]], WHITE, LF, { streak: false });
  // the hill of rings, its tower and ladder, and the ones going up
  const hill = shape(1790, [[690, 1122, 1], [700, 960], [740, 842], [810, 772], [880, 762], [940, 802], [972, 900], [980, 1122, 1]], MID, LW, { sw: 26 });
  ctx.save(); ctx.clip(inkPath(hill, 1790 * 101, INK.amp, INK.drift));
  for (let k = 0; k < 6; k++) { const r = 26 + k * 27; press(pen(1791 + k, 3).O(828, 962, r, r * .94, .03), k % 2 ? LW : LD, WHITE); }
  ctx.restore();
  disc(1798, 828, 962, 9, DARK, LF);
  shape(1800, [[878, 806, 1], [916, 796, 1], [924, 944, 1], [888, 952, 1]], WHITE, LD, { streak: false });
  for (let k = 0; k < 6; k++) disc(1801 + k, 892 + (k % 2) * 16 + Math.floor(k / 2) * 2, 826 + Math.floor(k / 2) * 40, 4, DARK, 0);
  [[712, 952], [736, 884], [770, 824]].forEach(([x, y], k) => folk(x, y, .36, 1810 + k * 8, { arms: 'fwd', tone: k % 2 ? WHITE : LITE }));
  folk(934, 1012, .5, 1840, { wings: true, tone: WHITE });
  // along the ground: people and their beasts
  seg(1850, 690, 1124, 964, 1122, LD);
  quad(730, 1122, .5, 1852); quad(802, 1122, .5, 1858, { tone: LITE });
  [862, 896, 930].forEach((x, k) => folk(x, 1122, .42, 1864 + k * 8, { tone: [MID, WHITE, LITE][k] }));
  star(948, 540, 20, 64); star(690, 760, 16, 65, { n: 9 });
}

function solo2() { beast2(); }
function cast2() {
  moon2();
  tree2();
  beast2();
  left2();
  right2();
}
function late2() { ship(258, 1196, .34, -1, 2520, { billow: .5, lw: 1.2 }); }
section(2, { seed: 12, cast: cast2, late: late2, solo: solo2 });
