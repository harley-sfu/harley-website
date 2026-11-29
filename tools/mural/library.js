"use strict";
// The owl's library: the two things behind Biblo on the opener of the verses, the tall case of books and his
// desk, in the same hand as the wall but on the dark of the page (the library is not lit by the wall's lamp):
// a parchment pen line and the wall's brown marker washes. Painted on clear ground; mural.js lays them into the
// scene (the case faded, behind him; the desk in front of his body). Units are CSS px at the scene's unit 1.
const PARCH = '#d9cdb2', SHADE = '#2a1f15';

const PIECES = {
  // one case of books, its frame at the picture's sides, shelves all the way down (the page crops it)
  bookcase: {
    w: 400, h: 1600, paint() {
      const R = mulberry(4100), x0 = 7, x1 = 393, gap = 131, sw = 3;
      for (let y = 4, k = 0; y < 1600; y += gap, k++) {
        // the books on this shelf: plain, washed or banded spines of uneven height, now and then one leaning
        let bx = x0 + 10;
        while (bx < x1 - 22) {
          const bw = Math.min(x1 - 10 - bx, gap * lerp(.15, .27, R())), bh = gap * lerp(.6, .84, R()), sy = y + gap - sw * 2;
          if (bw < 10) break;
          const tone = [DARK, MID, SHADE, LITE, DARK][Math.floor(R() * 5)], lean = R() < .1 && bx > x0 + 40 ? bh * .22 : 0, sd = 4200 + k * 40 + Math.round(bx);
          shape(sd, [[bx, sy, 1], [bx + lean, sy - bh, 1], [bx + bw + lean, sy - bh, 1], [bx + bw, sy, 1]], mix(tone, SHADE, .35), LF, { streak: false, col: PARCH });
          if (R() < .55) {
            const by = sy - bh * lerp(.2, .3, R()), by2 = sy - bh * lerp(.68, .8, R());
            press(pen(sd + 1, 2).M(bx + 3, by).L(bx + bw - 3, by - 1).M(bx + 3 + lean * .7, by2).L(bx + bw - 3 + lean * .7, by2 + 1), LF * .8, PARCH);
          }
          bx += bw + (lean ? bh * .2 : 3 + R() * 3);
        }
        press(pen(4150 + k, 3).M(x0 - 4, y + gap).L(x1 + 4, y + gap + (R() - .5) * 3), LD * 1.4, PARCH);
      }
      press(pen(4190, 4).M(x0, -10).L(x0 + 1, 1610), LW, PARCH);
      press(pen(4191, 4).M(x1, -10).L(x1 - 1, 1610), LW, PARCH);
    }
  },
  // the desk: a long slab, its pale-edged lip at the top (y 8 to 22) and its left end at x 8; it runs off the
  // right and the bottom of the picture (the page crops it)
  desk: {
    w: 1700, h: 420, paint() {
      const lip = 14, x0 = 8, y0 = 8;
      const body = pen(4300, 4).S([[x0 + 6, y0 + lip, 1], [1720, y0 + lip, 1], [1720, 440, 1], [x0 + 6, 440, 1]], true);
      wash(body, '#1d1610', { sw: 34, ang: -.04 });
      const top = pen(4301, 4).S([[x0, y0, 1], [1720, y0, 1], [1720, y0 + lip, 1], [x0 + 6, y0 + lip, 1]], true);
      wash(top, '#2c2117', { sw: 10, ang: 0 });
      press(pen(4302, 4).M(1720, y0).L(x0, y0).L(x0 + 6, y0 + lip).L(1720, y0 + lip + 1), 2.6, PARCH, { blunt: true });
      press(pen(4303, 4).M(x0 + 6, y0 + lip).L(x0 + 7, 430), 2.6, PARCH, { blunt: true });
      // the grain, faint
      const R = mulberry(4310);
      for (let k = 0; k < 9; k++) {
        const gy = y0 + lip + 16 + k * 19 + R() * 6, gx = x0 + 30 + R() * 160, gl = 300 + R() * 700;
        ctx.globalAlpha = .32 + R() * .14;
        press(pen(4320 + k, 4).M(gx, gy).Q(gx + gl / 2, gy + (R() - .5) * 8, gx + gl, gy + (R() - .5) * 5), 1.3, PARCH);
        ctx.globalAlpha = 1;
      }
    }
  }
};
