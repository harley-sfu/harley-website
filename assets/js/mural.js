/* HARLEY: the murals on the chapter openers, drawn in code in the manner of the Elbaph mural: flat silhouettes,
   the inside of a shape filled with pattern, small things repeated in ordered rows, and every edge a band of
   flame or wave. Two inks (parchment on the dark page) and gold for one thing in each scene.

   Each scene is ONE image with empty dark page round it: the owl at its lectern, the sun, the torn world, the
   serpent, the dawn, the tree. mural.js measures where the chapter's words are set and draws only in the clear
   part of the page (to the right of them on a wide screen, above them on a phone), so nothing runs under the text.
   A scene is two or three layers; story.js sets --par on the opener as it crosses the window and mural.css
   drifts the layers against each other. */
(function () {
  'use strict';
  var P = 'var(--mural)', G = 'var(--m-gold)', K = 'var(--m-ground)';
  var TAU = Math.PI * 2;
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function f(x) { return (Math.round(x * 10) / 10).toString(); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function line(w, c) { return ' fill="none" stroke="' + (c || P) + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  function path(d, attrs) { return '<path d="' + d + '"' + attrs + '/>'; }
  function circle(x, y, r, attrs) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r) + '"' + attrs + '/>'; }
  function fill(c) { return ' fill="' + (c || P) + '"'; }

  /* ---------- patterns: what the inside of a shape is filled with (never more than two in one object) ---------- */
  function defs(id) {
    function pat(name, w, h, body) { return '<pattern id="' + id + name + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse">' + body + '</pattern>'; }
    return '<defs>' +
      pat('stripe', 16, 16, '<rect width="7" height="16" fill="' + P + '"/>') +
      pat('gstripe', 12, 12, '<rect width="6" height="12" fill="' + G + '"/>') +
      pat('dots', 18, 18, '<circle cx="4.5" cy="4.5" r="2.5" fill="' + P + '"/><circle cx="13.5" cy="13.5" r="2.5" fill="' + P + '"/>') +
      pat('scale', 28, 28, '<path d="M0 14a14 14 0 0 0 28 0M-14 28a14 14 0 0 0 28 0M14 28a14 14 0 0 0 28 0M-14 0a14 14 0 0 0 28 0M14 0a14 14 0 0 0 28 0" stroke="' + P + '" stroke-width="2.2" fill="none"/>') +
      pat('arcs', 36, 18, '<path d="M0 18a18 18 0 0 1 36 0M9 18a9 9 0 0 1 18 0M-18 9a18 18 0 0 1 18 9M36 18a18 18 0 0 1 18 -9" stroke="' + P + '" stroke-width="2.2" fill="none"/>') +
      pat('bark', 22, 22, '<rect x="4" width="3" height="22" fill="' + P + '"/><rect x="14" width="3" height="22" fill="' + P + '"/>') +
      '</defs>';
  }

  /* ---------- the stock of the mural ---------- */
  // a run of scallops: the sea
  function scallops(x0, x1, y, r) {
    var d = '';
    for (var x = x0; x < x1 - r; x += 2 * r) d += 'M' + f(x) + ' ' + f(y) + 'a' + f(r) + ' ' + f(r) + ' 0 0 1 ' + f(2 * r) + ' 0';
    return d;
  }
  // a long ship with a striped sail and a row of shields; (x, y) is the middle of the waterline, dir 1 sails right
  function ship(x, y, s, dir, id, gold) {
    var c = gold ? G : P;
    var g = '<g transform="translate(' + f(x) + ' ' + f(y) + ') scale(' + f(s * dir) + ' ' + f(s) + ')">';
    g += path('M0 -5V-52', line(2.6, c));
    g += path('M-19 -49Q0 -44 19 -49L16.5 -17Q0 -12 -16.5 -17Z', ' fill="url(#' + id + (gold ? 'gstripe' : 'stripe') + ')" stroke="' + c + '" stroke-width="2.4" stroke-linejoin="round"');
    g += path('M0 -52l9 3.5l-9 3.5', fill(c));
    g += path('M-33 -4C-38 -12 -40 -19 -35 -24C-33 -17 -29 -10 -23 -6L23 -6C29 -10 34 -18 35 -26C41 -22 39 -11 33 -4C22 7 -22 7 -33 -4Z', fill(c));
    for (var i = -2; i <= 2; i++) g += circle(i * 9.5, -3.6, 3.4, ' fill="' + K + '" stroke="' + c + '" stroke-width="1.6"');
    return g + '</g>';
  }
  // a crescent
  function moon(x, y, r, c) {
    var px = x + r * 0.56, py = r * 0.83;
    return path('M' + f(px) + ' ' + f(y - py) + 'A' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(px) + ' ' + f(y + py) + 'A' + f(r * 0.86) + ' ' + f(r * 0.86) + ' 0 1 1 ' + f(px) + ' ' + f(y - py) + 'Z', fill(c));
  }
  // the rays of a sun, two orders of them
  function sunRays(cx, cy, r, n) {
    var d = '';
    for (var i = 0; i < n; i++) {
      var a = i * TAU / n - Math.PI / 2, long = i % 2 === 0, r0 = r * 1.08, r1 = r * (long ? 1.66 : 1.36), w = TAU / n * (long ? 0.34 : 0.24);
      d += 'M' + f(cx + r0 * Math.cos(a - w)) + ' ' + f(cy + r0 * Math.sin(a - w)) + 'L' + f(cx + r1 * Math.cos(a)) + ' ' + f(cy + r1 * Math.sin(a)) + 'L' + f(cx + r0 * Math.cos(a + w)) + ' ' + f(cy + r0 * Math.sin(a + w)) + 'Z';
    }
    return path(d, fill(P));
  }
  // its face: one band of arcs, a ring of beads, and a gold core with a spiral cut into it
  function sunFace(cx, cy, r, id) {
    var g = circle(cx, cy, r, ' fill="url(#' + id + 'arcs)" stroke="' + P + '" stroke-width="' + f(Math.max(3, r * 0.03)) + '"');
    g += circle(cx, cy, r * 0.66, fill(K) + ' stroke="' + P + '" stroke-width="' + f(Math.max(2.4, r * 0.022)) + '"');
    for (var i = 0; i < 16; i++) { var a = i * TAU / 16; g += circle(cx + r * 0.55 * Math.cos(a), cy + r * 0.55 * Math.sin(a), r * 0.045, fill(P)); }
    g += circle(cx, cy, r * 0.42, fill(G));
    var sp = 'M' + f(cx) + ' ' + f(cy);
    for (i = 1; i <= 70; i++) { var t = i * 0.2, rr = r * 0.33 * i / 70; sp += 'L' + f(cx + rr * Math.cos(t)) + ' ' + f(cy + rr * Math.sin(t)); }
    return g + path(sp, line(Math.max(2.2, r * 0.03), K));
  }
  // one tall case of books: shelves of plain and striped spines
  function bookcase(rnd, x, y0, y1, w, gap, id, sw) {
    var solid = '', striped = '', outline = '', frame = 'M' + f(x) + ' ' + f(y0) + 'V' + f(y1) + 'M' + f(x + w) + ' ' + f(y0) + 'V' + f(y1);
    for (var y = y0 + gap; y <= y1 + 1; y += gap) {
      frame += 'M' + f(x) + ' ' + f(y) + 'h' + f(w);
      var bx = x + sw * 2, h = gap * 0.76;
      while (bx < x + w - sw * 2 - 6) {
        var bw = Math.min(x + w - sw * 2 - bx, h * lerp(0.2, 0.36, rnd())), bh = h * lerp(0.66, 0.98, rnd()), k = rnd();
        if (bw < 6) break;
        var r = 'M' + f(bx) + ' ' + f(y - sw - bh) + 'h' + f(bw) + 'V' + f(y - sw) + 'h' + f(-bw) + 'Z';
        if (k < 0.4) solid += r; else if (k < 0.7) { striped += r; outline += r; } else outline += r;
        bx += bw + sw;
      }
    }
    return path(solid, fill(P)) + path(striped, ' fill="url(#' + id + 'stripe)"') + path(outline, line(sw * 0.7)) + path(frame, line(sw * 1.6));
  }
  // a tier of the tree's crown
  function tier(cx, cy, w, h, id, sw) {
    var d = 'M' + f(cx - w) + ' ' + f(cy) + 'C' + f(cx - w * 1.02) + ' ' + f(cy - h * 0.9) + ' ' + f(cx - w * 0.5) + ' ' + f(cy - h * 1.25) + ' ' + f(cx) + ' ' + f(cy - h * 1.25) +
      'C' + f(cx + w * 0.5) + ' ' + f(cy - h * 1.25) + ' ' + f(cx + w * 1.02) + ' ' + f(cy - h * 0.9) + ' ' + f(cx + w) + ' ' + f(cy) +
      'C' + f(cx + w * 0.6) + ' ' + f(cy + h * 0.34) + ' ' + f(cx - w * 0.6) + ' ' + f(cy + h * 0.34) + ' ' + f(cx - w) + ' ' + f(cy) + 'Z';
    return path(d, fill(K)) + path(d, ' fill="url(#' + id + 'scale)" stroke="' + P + '" stroke-width="' + f(sw) + '" stroke-linejoin="round"');
  }
  // the tree Adam: a trunk that flares into roots, four tiers of crown, water falling from their rims
  function tree(cx, base, s, id) {
    var sw = Math.max(2.4, 3.4 * s), g = '', H = 620 * s, wB = 120 * s, wT = 46 * s;
    var trunk = 'M' + f(cx - wB * 1.7) + ' ' + f(base) + 'C' + f(cx - wB * 0.8) + ' ' + f(base - 20 * s) + ' ' + f(cx - wB * 0.62) + ' ' + f(base - 120 * s) + ' ' + f(cx - wT) + ' ' + f(base - H) +
      'L' + f(cx + wT) + ' ' + f(base - H) + 'C' + f(cx + wB * 0.62) + ' ' + f(base - 120 * s) + ' ' + f(cx + wB * 0.8) + ' ' + f(base - 20 * s) + ' ' + f(cx + wB * 1.7) + ' ' + f(base) + 'Z';
    var tiers = [[base - 250 * s, 330, 74], [base - 400 * s, 250, 64], [base - 530 * s, 172, 56], [base - 640 * s, 96, 44]], water = '';
    tiers.forEach(function (t, k) {
      [-1, 1].forEach(function (side) {
        for (var q = 0; q < 2; q++) {
          var x = cx + side * (t[1] * s * (0.9 - q * 0.13)), y0 = t[0] + 14 * s + q * 6 * s, y1 = k === 0 ? base : tiers[k - 1][0] - tiers[k - 1][2] * s * 0.7;
          for (var y = y0; y < y1 - 8 * s; y += 34 * s) water += 'M' + f(x) + ' ' + f(y) + 'v' + f(Math.min(20 * s, y1 - y));
        }
      });
    });
    g += path(water, line(sw * 0.8));
    g += path(trunk, fill(K)) + path(trunk, ' fill="url(#' + id + 'bark)" stroke="' + P + '" stroke-width="' + f(sw) + '" stroke-linejoin="round"');
    g += path('M' + f(cx - 18 * s) + ' ' + f(base) + 'v' + f(-38 * s) + 'a' + f(18 * s) + ' ' + f(18 * s) + ' 0 0 1 ' + f(36 * s) + ' 0V' + f(base) + 'Z', fill(P));
    tiers.forEach(function (t, k) {
      g += tier(cx, t[0], t[1] * s, t[2] * s, id, sw);
      if (k > 1) return;                                   // three houses on each of the two lower tiers, and no more
      var hs = '';
      for (var q = -1; q <= 1; q++) {
        var hx = cx + q * t[1] * s * 0.46, hy = t[0] - t[2] * s * (1.2 - Math.abs(q) * 0.2), u = 9 * s * (q === 0 ? 1.3 : 1);
        hs += 'M' + f(hx - u) + ' ' + f(hy) + 'v' + f(-u * 1.5) + 'l' + f(u) + ' ' + f(-u * 1.1) + 'l' + f(u) + ' ' + f(u * 1.1) + 'v' + f(u * 1.5) + 'Z';
      }
      g += path(hs, fill(P));
    });
    return g;
  }
  // a long beast drawn as one tapering band, each length of it laid over the last so that it knots where it crosses
  function serpent(pts, w0, w1, id) {
    var s = [], i, j;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (j = 0; j < 14; j++) {
        var t = j / 14, t2 = t * t, t3 = t2 * t;
        s.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
          0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
      }
    }
    s.push(pts[pts.length - 1]);
    var n = s.length, g = '', CH = 10;
    function wid(k) { return lerp(w0, w1, Math.pow(k / (n - 1), 1.3)); }
    for (i = 0; i < n - 1; i += CH) {
      var d = 'M' + f(s[i][0]) + ' ' + f(s[i][1]), e = Math.min(n - 1, i + CH + 1);
      for (j = i + 1; j <= e; j++) d += 'L' + f(s[j][0]) + ' ' + f(s[j][1]);
      var w = wid(i + CH / 2);
      g += path(d, ' fill="none" stroke="' + K + '" stroke-width="' + f(w + 14) + '" stroke-linecap="butt"');
      g += path(d, ' fill="none" stroke="' + P + '" stroke-width="' + f(w) + '" stroke-linecap="round"');
      g += path(d, ' fill="none" stroke="' + K + '" stroke-width="' + f(w * 0.44) + '" stroke-linecap="round"');
      g += path(d, ' fill="none" stroke="' + G + '" stroke-width="' + f(Math.max(2, w * 0.17)) + '" stroke-linecap="round" stroke-dasharray="' + f(Math.max(2, w * 0.17)) + ' ' + f(w * 0.42) + '"');
    }
    // the head: a long skull with a round blank eye and a mouth of teeth
    var h0 = s[0], h1 = s[4], ang = Math.atan2(h0[1] - h1[1], h0[0] - h1[0]) * 180 / Math.PI, u = w0 / 36;
    g += '<g transform="translate(' + f(h0[0]) + ' ' + f(h0[1]) + ') rotate(' + f(ang) + ') scale(' + f(u) + ')">' +
      path('M-14 -27C8 -36 44 -30 78 -12C86 -8 90 -2 84 2L40 6L84 12C80 22 60 28 34 28C10 30 -8 28 -14 24Z', ' fill="' + P + '" stroke="' + K + '" stroke-width="5" paint-order="stroke"') +
      path('M40 6L84 2L84 12Z', fill(K)) + path('M46 4l5 5l5 -5l5 4.5l5 -5l5 4.5l5 -5', line(2.6, P)) +
      circle(22, -10, 9.5, fill(K)) + circle(22, -10, 4.2, fill(P)) +
      path('M-10 -28C-24 -48 -44 -52 -58 -46C-42 -44 -30 -36 -24 -22M4 -32C-4 -54 -20 -66 -38 -66C-22 -60 -14 -48 -10 -30', fill(P)) +
      '</g>';
    return g;
  }
  // a zig-zag from (x0,y0) to (x1,y1) as a list of points
  function jag(rnd, x0, y0, x1, y1, n, amp) {
    var pts = [[x0, y0]];
    for (var i = 1; i < n; i++) { var t = i / n; pts.push([lerp(x0, x1, t) + (i % 2 ? 1 : -1) * amp * lerp(0.6, 1, rnd()), lerp(y0, y1, t)]); }
    pts.push([x1, y1]); return pts;
  }
  function poly(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]); }).join(''); }

  /* ---------- the six scenes ----------
     B is the clear part of the page: x0..x1, y0..y1, its centre cx, cy and size w, h; W, H the whole opener;
     u the unit of line; tall true on a phone. Each returns its layers, far to near: { d: drift in px, o: opacity, html }. */
  var SCENES = {
    /* The verses: the owl dozing over the open Harley, at a lectern before one tall case of books. */
    library: function (B, id) {
      var rnd = rng(11), u = B.u, cw = Math.min(B.w * (B.tall ? 0.62 : 0.8), 400 * u), x = B.cx - cw / 2;
      var top = B.tall ? B.y0 : -80, foot = B.tall ? B.y1 : B.H + 80;
      var kase = bookcase(rnd, x, top, foot, cw, cw / 3.05, id, 3 * u);
      var s = cw / 330, by = B.tall ? B.y1 - 60 * s : B.H * 0.61, cx = B.cx, front = '';
      var col = 'M' + f(cx - 28 * s) + ' ' + f(by + 28 * s) + 'L' + f(cx - 46 * s) + ' ' + f(foot) + 'H' + f(cx + 46 * s) + 'L' + f(cx + 28 * s) + ' ' + f(by + 28 * s) + 'Z';
      front += path(col, fill(K) + ' stroke="' + P + '" stroke-width="' + f(3 * u) + '" stroke-linejoin="round"');
      front += path('M' + f(cx - 150 * s) + ' ' + f(by + 8 * s) + 'h' + f(300 * s) + 'l' + f(-14 * s) + ' ' + f(22 * s) + 'h' + f(-272 * s) + 'Z', fill(P));
      var bk = 'M' + f(cx) + ' ' + f(by) + 'C' + f(cx - 40 * s) + ' ' + f(by - 26 * s) + ' ' + f(cx - 96 * s) + ' ' + f(by - 24 * s) + ' ' + f(cx - 132 * s) + ' ' + f(by - 8 * s) + 'L' + f(cx - 132 * s) + ' ' + f(by + 6 * s) + 'C' + f(cx - 96 * s) + ' ' + f(by - 8 * s) + ' ' + f(cx - 40 * s) + ' ' + f(by - 8 * s) + ' ' + f(cx) + ' ' + f(by + 8 * s) +
        'C' + f(cx + 40 * s) + ' ' + f(by - 8 * s) + ' ' + f(cx + 96 * s) + ' ' + f(by - 8 * s) + ' ' + f(cx + 132 * s) + ' ' + f(by + 6 * s) + 'L' + f(cx + 132 * s) + ' ' + f(by - 8 * s) + 'C' + f(cx + 96 * s) + ' ' + f(by - 24 * s) + ' ' + f(cx + 40 * s) + ' ' + f(by - 26 * s) + ' ' + f(cx) + ' ' + f(by) + 'Z';
      front += path(bk, fill(G));
      var ow = 262 * s, oh = ow * 836 / 1034;
      var owl = '<image class="m-owl" href="assets/img/owl.png" x="' + f(cx - ow / 2) + '" y="' + f(by - oh * 0.93) + '" width="' + f(ow) + '" height="' + f(oh) + '"/>';
      return [{ d: 22, o: 0.46, html: kase }, { d: -12, o: 1, html: owl + front }];
    },

    /* The first world: the sun. */
    sun: function (B, id) {
      var r = Math.min(B.w / 3.5, B.h / 3.6, 200 * B.u), cy = B.tall ? B.cy : Math.min(B.cy, B.H * 0.46);
      return [{ d: 20, o: 0.9, html: sunRays(B.cx, cy, r, 24) }, { d: -10, o: 1, html: sunFace(B.cx, cy, r, id) }];
    },

    /* The second world: one disc of sky, land and sea, torn in two, under a gold moon. */
    rift: function (B, id) {
      var rnd = rng(37), u = B.u, R = Math.min(B.w * 0.4, B.h * 0.36, 290 * u), cx = B.cx + R * 0.04, cy = Math.max(B.tall ? B.cy : Math.min(B.cy, B.H * 0.47), B.y0 + R * 1.32), hz = cy + R * 0.16;
      var cut = jag(rnd, cx + R * 0.1, cy - R * 1.3, cx - R * 0.12, cy + R * 1.3, 7, R * 0.13);
      // the world: a dotted sky with a small sun, a hill with its houses, and the sea under it
      var w = circle(cx, cy, R, fill(K));
      w += '<rect x="' + f(cx - R) + '" y="' + f(cy - R) + '" width="' + f(2 * R) + '" height="' + f(R * 0.5) + '" fill="url(#' + id + 'dots)"/>';
      w += circle(cx - R * 0.42, cy - R * 0.2, R * 0.13, fill(P));
      var hill = 'M' + f(cx - R) + ' ' + f(hz) + 'C' + f(cx - R * 0.5) + ' ' + f(hz - R * 0.36) + ' ' + f(cx + R * 0.1) + ' ' + f(hz - R * 0.12) + ' ' + f(cx + R * 0.4) + ' ' + f(hz - R * 0.22) + 'C' + f(cx + R * 0.7) + ' ' + f(hz - R * 0.3) + ' ' + f(cx + R * 0.9) + ' ' + f(hz - R * 0.06) + ' ' + f(cx + R) + ' ' + f(hz) + 'Z';
      [[-0.56, 0.3, 1], [-0.32, 0.31, 1.3], [0.44, 0.28, 1.2], [0.68, 0.24, 0.95]].forEach(function (h) {
        var hx = cx + R * h[0], hy = hz - R * h[1], k = R * 0.05 * h[2];
        hill += 'M' + f(hx - k) + ' ' + f(hy + k * 2) + 'v' + f(-k * 3.4) + 'l' + f(k) + ' ' + f(-k * 1.2) + 'l' + f(k) + ' ' + f(k * 1.2) + 'v' + f(k * 3.4) + 'Z';
      });
      w += path(hill, fill(P));
      var waves = '';
      for (var y = hz + R * 0.2, row = 0; y < cy + R + 20; y += R * 0.15, row++) waves += scallops(cx - R - (row % 2 ? R * 0.09 : 0), cx + R + R * 0.2, y, R * 0.09);
      w += path(waves, line(Math.max(2.2, R * 0.011)));
      var rim = circle(cx, cy, R, ' fill="none" stroke="' + P + '" stroke-width="' + f(Math.max(4, R * 0.02)) + '"') + circle(cx, cy, R * 1.08, ' fill="none" stroke="' + P + '" stroke-width="' + f(Math.max(2, R * 0.008)) + '"');
      var L = poly(cut) + 'L' + f(cx - R * 3) + ' ' + f(cy + R * 1.3) + 'L' + f(cx - R * 3) + ' ' + f(cy - R * 1.3) + 'Z', Rr = poly(cut) + 'L' + f(cx + R * 3) + ' ' + f(cy + R * 1.3) + 'L' + f(cx + R * 3) + ' ' + f(cy - R * 1.3) + 'Z';
      var clips = '<defs><clipPath id="' + id + 'disc"><circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(R * 1.09) + '"/></clipPath><clipPath id="' + id + 'L"><path d="' + L + '"/></clipPath><clipPath id="' + id + 'R"><path d="' + Rr + '"/></clipPath><clipPath id="' + id + 'in"><circle cx="' + f(cx) + '" cy="' + f(cy) + '" r="' + f(R) + '"/></clipPath></defs>';
      function half(clip, tx, ty, rot) {
        return '<g transform="translate(' + f(tx) + ' ' + f(ty) + ') rotate(' + rot + ' ' + f(cx) + ' ' + f(cy) + ')"><g clip-path="url(#' + id + clip + ')"><g clip-path="url(#' + id + 'in)">' + w + '</g>' + rim +
          '<g clip-path="url(#' + id + 'disc)">' + path(poly(cut), line(Math.max(4, R * 0.02))) + '</g></g></g>';
      }
      var m = moon(cx - R * 0.98, cy - R * 1.02, R * 0.14, G);
      return [{ d: 20, o: 0.95, html: clips + half('L', -R * 0.07, -R * 0.05, -3) }, { d: -4, o: 0.95, html: half('R', R * 0.09, R * 0.09, 4) }, { d: -22, o: 1, html: m }];
    },

    /* How models fail: one great beast, knotted. */
    beasts: function (B, id) {
      var ax = Math.min(B.w * 0.8 / 5.6, B.h * 0.74 / 6.2 * 1.25), ay = Math.min(B.h * 0.74 / 6.2, ax * 1.25), pts = [], t;
      var cy = B.tall ? B.cy + ay * 0.3 : Math.min(B.cy, B.H * 0.5) + ay * 0.3;
      // a trefoil: three loops that cross three times, drawn from the head; the tail runs off the head of the page
      for (t = 0.62; t < 6.75; t += 0.3) pts.push([B.cx + ax * (Math.sin(t) + 2 * Math.sin(2 * t)), cy - ay * (Math.cos(t) - 2 * Math.cos(2 * t))]);
      var last = pts[pts.length - 1];
      pts.push([last[0] + ax * 1.5, last[1] - ay * 2.2]);
      if (!B.tall) pts.push([B.W + 60, last[1] - ay * 3.2]); else pts.push([B.W + 40, last[1] - ay * 2.6]);
      return [{ d: -10, o: 1, html: serpent(pts, Math.min(62 * B.u, ax * 0.62), 10 * B.u, id) }];
    },

    /* The third world, still being foretold: the sun half risen on one horizon, and three ships. */
    dawn: function (B, id) {
      var u = B.u, hz = B.tall ? B.y1 - 46 * u : Math.min(B.cy + B.h * 0.08, B.H * 0.56), r = Math.min(B.w / 3.7, (hz - B.y0) / 1.8, 180 * u), cx = B.cx;
      var clip = '<defs><clipPath id="' + id + 'sky"><rect x="-200" y="-400" width="' + f(B.W + 400) + '" height="' + f(hz + 400) + '"/></clipPath></defs>';
      var sunG = clip + '<g clip-path="url(#' + id + 'sky)">' + sunRays(cx, hz, r, 24) + sunFace(cx, hz, r, id) + '</g>';
      var fore = path('M' + f(B.x0) + ' ' + f(hz) + 'H' + f(B.W + 20), line(3.4 * u));
      var fleet = B.tall ? [[-1.25, 22, 0.62], [1.2, 26, 0.7]] : [[-1.3, 62, 0.95], [-0.1, 112, 1.5], [1.25, 78, 1.15]];
      fleet.forEach(function (s) {
        var sx = cx + s[0] * r, sy = hz + s[1] * u, k = s[2] * u;
        fore += ship(sx, sy, k, 1, id, false) + path(scallops(sx - 54 * k, sx + 66 * k, sy + 12 * k, 10 * k), line(2.2 * u));
      });
      return [{ d: 20, o: 1, html: sunG }, { d: -10, o: 0.95, html: fore }];
    },

    /* The conclusion: the tree Adam, and one ship come in under it. */
    tree: function (B, id) {
      var s = Math.min(B.w / 720, (B.h - 30 * B.u) / 745, 1.15 * B.u), base = B.tall ? B.y1 - 34 * s : Math.min(B.y1 - 30 * s, B.cy + 372 * s), cx = B.cx + (B.tall ? 0 : 20 * s);
      var t = tree(cx, base, s, id) + path('M' + f(cx - 345 * s) + ' ' + f(base) + 'H' + f(cx + 345 * s), line(Math.max(2.6, 3.6 * s)));
      var k = Math.max(0.55, 1.9 * s);
      return [{ d: 12, o: 0.95, html: t }, { d: -14, o: 1, html: ship(Math.min(cx - 292 * s, cx - 210 * s - 40 * k), base - 1, k, 1, id, true) }];
    }
  };

  /* ---------- putting a scene on its page ---------- */
  var uid = 0;
  function paint(node) {
    var W = node.clientWidth, H = node.clientHeight, name = node.getAttribute('data-scene'), scene = SCENES[name];
    if (!scene || !W || !H) return;
    // where the words are: the scene is drawn clear of them, to their right on a wide page and above them on a tall one
    var op = node.parentNode, inner = op.querySelector('.opener-inner'), nr = node.getBoundingClientRect(), ir = inner ? inner.getBoundingClientRect() : null;
    var tall = W < 700 || W / H < 0.9, B = { W: W, H: H, tall: tall, u: tall ? W / 520 : Math.max(0.85, Math.min(1.25, H / 900)) };
    if (tall) {
      var free = Math.max(190, Math.min(H * 0.62, (ir ? ir.top - nr.top : H * 0.42)));
      B.x0 = op.querySelector('.opener-num') ? Math.min(W * 0.3, 118) : 22; B.x1 = W - 22; B.y0 = 46; B.y1 = free - 18;
    } else {
      B.x0 = Math.min(W * 0.66, (ir ? ir.right - nr.left : W * 0.6) + W * 0.035); B.x1 = W - W * 0.04; B.y0 = 64; B.y1 = H - 56;
    }
    B.w = B.x1 - B.x0; B.h = B.y1 - B.y0; B.cx = (B.x0 + B.x1) / 2; B.cy = (B.y0 + B.y1) / 2;
    var key = [W, Math.round(H / 60), Math.round(B.x0 / 12), Math.round(B.y1 / 12)].join(':');     // a phone's address bar comes and goes; do not redraw for it
    if (node._key === key) return;
    node._key = key;
    var id = node._id || (node._id = 'mu' + (++uid) + '-');
    var layers = scene(B, id), html = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" focusable="false">' + defs(id);
    layers.forEach(function (l) { html += '<g class="m-layer" style="--d:' + l.d + ';opacity:' + l.o + '">' + l.html + '</g>'; });
    node.innerHTML = html + '</svg>';
    node.classList.toggle('tall', tall);
  }
  var murals = Array.prototype.slice.call(document.querySelectorAll('.mural[data-scene]'));
  function all() { murals.forEach(paint); }
  var timer = 0;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(all, 160); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(all, 60); });
  window.addEventListener('load', all);
  all();
})();
