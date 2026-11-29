"use strict";
// The first world: the left of the wall. A dark horned beast rears out of the fire: a great wedge of a body
// scored with long slits, one arm swept over the sky to a hand of hooks, the other reaching under the sun to lay
// its fingers across it. Round it, the giants and their small allies with spear, sword and shield, a whale and
// its riders in the rain, and longships on the flames.

// the beast was studied on a 1.5x enlargement; B() brings those measures into the study frame
const B = (x, y) => [x / 1.5, y / 1.5 + 90];
const BK = K => K.map(p => { const q = B(p[0], p[1]); return p[2] ? [q[0], q[1], 1] : q; });
const BW = ws => ws.map(w => w / 1.5);

function sun1() {
  const [x, y] = B(745, 745), r = 98 / 1.5, n = 12;
  // S-shaped hooks in an even rhythm, a thick root and a curled tip, all turning the same way
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU + .15, long = k % 2 === 0;
    ctx.save(); ctx.translate(x + Math.cos(a) * (r - 5), y + Math.sin(a) * (r - 5)); ctx.rotate(a + Math.PI / 2);
    shape(1200 + k, hookPen(1200 + k, 0, 0, long ? 38 : 32, long ? 72 : 54, long ? 12 : 8), LITE, LD, { streak: true, sw: 12, open: true });
    ctx.restore();
  }
  disc(1230, x, y, r, GLOW, LW);
}

function beast1() {
  layer(() => {
    const pens = [];
    // the back and the raised arm are one sweep: thick at the shoulder, thinning steadily to the wrist, and the
    // end of it curling over as the last hook of the hand
    pens.push(tubePen(1100, BK([[60, 812], [100, 722], [164, 600], [252, 456], [350, 336], [470, 246], [600, 190], [750, 156], [900, 142], [1000, 142], [1048, 166], [1054, 226], [1034, 262]]),
      BW([8, 120, 232, 250, 205, 140, 96, 68, 60, 60, 50, 34, 14]), [0, 1]));
    // the wedge of the back under it, ending in pointed blades
    pens.push(pen(1101, 3).S(BK([[70, 812, 1], [150, 640], [260, 470], [380, 352], [432, 420], [384, 600], [304, 800], [212, 968, 1], [180, 902], [156, 846], [118, 880, 1], [100, 824]]), true));
    // the hand: short curled hooks, each a plump comma
    [[892, 1], [941, 1], [990, .92]].forEach(([x, f], k) => pens.push(tubePen(1104 + k, BK([[x, 150], [x + 6, 150 + 62 * f], [x - 12, 150 + 108 * f], [x - 42, 150 + 118 * f]]), BW([46, 42, 30, 14]), [0, 1])));
    // the body: a wedge that leans, narrow at the neck and wide at the foot, running down into lobes
    pens.push(tubePen(1110, BK([[410, 400], [350, 560], [330, 760], [380, 960], [470, 1150], [540, 1290]]), BW([150, 230, 272, 360, 480, 550]), [1, 0]));
    pens.push(pen(1111, 3).S(BK([[262, 1240], [236, 1380], [270, 1470], [326, 1482], [368, 1402], [420, 1380], [468, 1440], [520, 1502], [580, 1482], [612, 1402], [660, 1380], [708, 1440], [760, 1492], [822, 1470], [852, 1384], [826, 1284], [600, 1180]]), true));
    // the head: small and angular, hung off the shoulder
    const head = beastHead(1120, headAt(...B(585, 505), 1, 1), 1);
    head.pens.forEach(p => pens.push(p));
    // the arm that goes out under the sun, and four thin fingers laid up across the disc
    pens.push(tubePen(1130, BK([[440, 800], [470, 826], [560, 844], [640, 846], [700, 836], [760, 838]]), BW([40, 36, 34, 34, 40, 46]), [1, 1]));
    [[704, 698, 708], [740, 736, 694], [776, 776, 698], [810, 814, 720]].forEach(([bx, tx, ty], k) => pens.push(tubePen(1132 + k, BK([[bx, 836], [bx - 3, 770], [tx, ty]]), BW([22, 18, 10]), [0, 1])));
    // and three tongues of it running on down into the fire
    [[300, 1440, 1700], [520, 1470, 1740], [742, 1460, 1716]].forEach(([x, y0, y1], k) => pens.push(taper(1116 + k, BK([[x, y0], [x + 16, (y0 + y1) / 2], [x - 6, y1]]), BW([84, 56, 12]))));
    mass(pens, DARK, LW, { sw: 46, ang: -1.0 });
    // cut out of it: the long leaf slits down the back, the mouth with its teeth left standing, and the eye
    cut([leaf(1140, BK([[276, 340], [200, 462], [130, 604], [92, 724]]), 34 / 1.5), leaf(1141, BK([[282, 424], [224, 556], [164, 706], [130, 820]]), 40 / 1.5),
      leaf(1142, BK([[286, 540], [252, 660], [216, 792], [198, 906]]), 36 / 1.5)]);
    head.cuts.forEach((c, i) => cut(c, i ? { w: LD * .7 } : {}));   // the mouth, then the eye (a lighter line, so it stays an eye)
  });
}

const SPEARMAN = { seed: 16, helm: 'horns', beard: 'long', hair: WHITE, body: MID, cape: 'fur', capeTone: WHITE, legs: LITE, legPat: 'stripe',
  bands: [['zig', -300, 36], ['dots', -236, 26]], bootFur: true, tattoo: 'spiral', shield: LITE };
const HELMED = { seed: 13, helm: 'nasal', beard: 'short', hair: MID, body: WHITE, legs: LITE, legPat: 'stripe', bands: [['checks', -300, 36], ['zig', -236, 30]], scar: true };

function sky1() {
  star(410, 135, 34, 31); star(506, 250, 30, 32); star(520, 118, 26, 33, { n: 10 });
  // the whale, its riders and the rain
  [[700, 110], [745, 96], [758, 118], [804, 100], [850, 122], [742, 150], [772, 160], [924, 150], [956, 196]].forEach(([x, y], k) => drop(x, y, .9, 40 + k));
  const wh = shape(1400, [[752, 292], [766, 238], [816, 208], [871, 208], [902, 172], [892, 112, 1], [918, 138], [940, 106, 1], [938, 172], [916, 236], [871, 300], [811, 326], [766, 316]], WHITE, LD, { streak: false });
  ctx.save(); ctx.clip(inkPath(wh, 1400 * 101));
  for (let k = 0; k < 5; k++) line(1402 + k, [[792 + k * 4, 300 - k * 14], [850, 318 - k * 16], [912, 292 - k * 18], [956, 232 - k * 16]], LF, INK2);
  ctx.restore();
  disc(1410, 774, 262, 3.5, PAL.ink, 0);
  [[804, 210], [834, 204], [864, 206]].forEach(([x, y], k) => folk(x, y, .3, 1412 + k * 8, { arms: 'spear', tone: k % 2 ? LITE : MID }));
  // a bird going up past the hand
  shape(1440, [[655, 322], [690, 282], [720, 236], [746, 190, 1], [760, 232], [744, 276], [714, 312], [680, 332]], LITE, LD, { streak: false });
  shape(1441, [[692, 272], [652, 216], [640, 170, 1], [676, 196], [706, 236]], WHITE, LD, { streak: false });
  line(1442, [[660, 200], [684, 226]], LF, INK2); line(1443, [[654, 186], [690, 214]], LF, INK2);
  disc(1444, 664, 320, 9, WHITE, LF); seg(1445, 656, 322, 646, 328, LF);
}

function solo1() { sun1(); beast1(); }
function cast1() {
  sky1();
  sun1();
  beast1();
  // the longship caught against the belly, heeling
  ship(322, 902, .74, -1, 2100, { billow: .7, lw: .7, rot: .56 });
  // the second giant, helmeted and striped, behind the first
  place(928, 552, .36, -1, () => giantStand(HELMED, { spear: false, hand: [214, -436], elbow: [130, -330], handKind: 'open', shield: false, jaw: 14 }), 1.05);
  // the sword-bearer with the studded shield
  warrior(718, 562, 190, 1300, { dir: -1, helm: 'plume', weapon: 'sword', shield: 'dots', tone: DARK, run: true });
  // the giant: spear levelled across the sun at the beast
  place(868, 926, .58, -1, () => giantStand(SPEARMAN, { spearAng: -1.08, hand: [182, -296], spearOut: 634, spearBack: 210, shieldKind: 'dots' }), .9);
  // the small ones between them
  warrior(626, 800, 104, 1360, { dir: -1, helm: 'ears', weapon: 'spear', tone: WHITE });
  warrior(724, 906, 150, 1390, { dir: -1, helm: 'crown', weapon: 'trident', tone: LITE });
  warrior(596, 1040, 220, 1330, { dir: -1, helm: 'horns', weapon: 'sword', shield: 'cross', run: true, tone: LITE });
  const fish = shape(1460, [[772, 962], [796, 936], [830, 934], [850, 952], [868, 938, 1], [866, 980, 1], [850, 968], [828, 990], [796, 986]], WHITE, LD, { streak: false });
  line(1461, [[800, 944], [808, 962], [800, 980]], LF, INK2); line(1462, [[816, 942], [824, 962], [816, 984]], LF, INK2); disc(1463, 784, 958, 3, PAL.ink, 0);
  // the fleet
  ship(730, 1076, .42, -1, 2180, { billow: .4, lw: 1 });
  ship(930, 1060, .36, 1, 2260, { billow: .6, lw: 1.1 });
}
function late1() { ship(820, 1196, .5, -1, 2340, { billow: .5, lw: .9 }); }
section(1, { seed: 11, cast: cast1, late: late1, solo: solo1 });
