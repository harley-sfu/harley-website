/* HARLEY: the pictures on the chapter openers.

   The three worlds (I, II, III) are three sections of one wall painting, in sepia ink and brown marker washes on a
   wall that glows amber: the left, the middle and the right of the mural. They are painted in tools/mural/ (the hand of the
   release video) and shipped as images, assets/img/mural/world-N.webp: each is the whole wall, with that opener's
   own section at the right and painted strongest. Here they are hung: the wall fills the opener as a faded
   backdrop behind the chapter's words (mural.css), and it pans a little as the opener crosses the window (--par,
   set by story.js).

   The other three (the owl's library, the serpent, the tree) are still drawn here in code, ONE image each with
   empty dark page round it. mural.js measures where the chapter's words are set and draws only in the clear part
   of the page (to the right of them on a wide screen, above them on a phone). A scene is two or three layers
   that drift against each other on --par. */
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

  /* ---------- the three drawn scenes ----------
     B is the clear part of the page: x0..x1, y0..y1, its centre cx, cy and size w, h; W, H the whole opener;
     u the unit of line; tall true on a phone. Each returns its layers, far to near: { d: drift in px, o: opacity, html }. */
  var SCENES = {
    /* The verses: Biblo, the owl who keeps the library, seated large behind his desk with the Harley open on it,
       before one tall case of books. The desk is drawn here; he is drawn live by biblo.js into the slot left for him
       (rect.m-biblo), behind the desk's edge, his body hidden below it. */
    library: function (B, id) {
      var rnd = rng(11), u = B.u, cw = Math.min(B.w * (B.tall ? 0.62 : 0.8), 400 * u), x = B.cx - cw / 2;
      var top = B.tall ? B.y0 : -80, foot = B.tall ? B.y1 : B.H + 80;
      var kase = bookcase(rnd, x, top, foot, cw, cw / 3.05, id, 3 * u);
      // his box is 1200 x 1370 owl units, the desk's edge 1350 units down it; as big as the clear part of the page allows
      var w = Math.min(B.w * (B.tall ? 0.9 : 1.1), (B.tall ? B.h : Math.min(B.H - 96 * u, B.H * 0.8) - B.y0 - 34 * u) * 1200 / 1370), h = w * 1370 / 1200;
      var deskY = B.tall ? B.y1 - h * 20 / 1370 : Math.min(B.H - 96 * u, Math.max(B.y0 + h * 0.985, B.H * 0.8)), y = deskY - h * 1350 / 1370, ox = B.cx - w / 2;
      var slot = '<rect class="m-biblo" data-pose="seated" x="' + f(ox) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="none"/>';
      // the desk: a dark slab with a pale edge, running off the right of the page (on a phone, the width of the picture)
      var dx0 = B.tall ? B.x0 : Math.max(B.x0 + 4 * u, B.cx - w * 0.58), dx1 = B.tall ? B.x1 : B.W + 20, dyB = B.tall ? B.y1 + 4 : B.H + 20, lip = 14 * u;
      var desk = path('M' + f(dx0) + ' ' + f(deskY) + 'H' + f(dx1) + 'V' + f(deskY + lip) + 'H' + f(dx0 + 6 * u) + 'Z', fill(K) + ' stroke="' + P + '" stroke-width="' + f(2.6 * u) + '" stroke-linejoin="round"') +
        path('M' + f(dx0 + 6 * u) + ' ' + f(deskY + lip) + 'V' + f(dyB) + 'H' + f(dx1) + 'V' + f(deskY + lip) + 'Z', fill(K)) +
        path('M' + f(dx0 + 6 * u) + ' ' + f(deskY + lip) + 'V' + f(dyB), line(2.6 * u));
      var grain = '';
      for (var g = 0, gy = deskY + lip + 14 * u; gy < dyB - 10 * u && g < 3; g++, gy += 19 * u) { var gx = dx0 + (30 + rnd() * 90) * u, gl = (dx1 - dx0) * (0.3 + rnd() * 0.4); grain += 'M' + f(gx) + ' ' + f(gy) + 'q' + f(gl / 2) + ' ' + f((rnd() - 0.5) * 7 * u) + ' ' + f(gl) + ' ' + f((rnd() - 0.5) * 4 * u); }
      desk += path(grain, line(1.3 * u) + ' opacity=".4"');
      return [{ d: 22, o: 0.4, html: kase }, { d: -12, o: 1, html: desk + slot }];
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

    /* The conclusion: the tree Adam, one ship come in under it, and Biblo asleep beside it, the Harley shut on the
       ground by him (drawn by biblo.js into the slot rect.m-biblo). The tree steps a little to the left to make room. */
    tree: function (B, id) {
      var s = Math.min(B.w / 840, (B.h - 30 * B.u) / 745, 1.1 * B.u), base = B.tall ? B.y1 - 34 * s : Math.min(B.y1 - 30 * s, B.cy + 372 * s), cx = B.cx - 75 * s;
      // he is about a third of the lowest tier's width, sitting on the ground line past the tree's right rim
      var oh = 205 * s, ow = oh * 1700 / 1670, ox = cx + 345 * s - ow * 0.1;
      var t = tree(cx, base, s, id) + path('M' + f(cx - 345 * s) + ' ' + f(base) + 'H' + f(ox + ow * 0.97), line(Math.max(2.6, 3.6 * s)));
      var k = Math.max(0.55, 1.9 * s);
      var slot = '<rect class="m-biblo" data-pose="asleep" x="' + f(ox) + '" y="' + f(base - oh * 0.977) + '" width="' + f(ow) + '" height="' + f(oh) + '" fill="none"/>';
      return [{ d: 12, o: 0.95, html: t }, { d: -14, o: 1, html: ship(Math.min(cx - 292 * s, cx - 210 * s - 40 * k), base - 1, k, 1, id, true) + slot }];
    }
  };

  /* ---------- the three worlds: one wall, three sections ---------- */
  var WALLS = { sun: 'world-1', rift: 'world-2', dawn: 'world-3' };
  function hang(node, name) {
    if (node._hung) return;
    node._hung = true;
    node.classList.add('wall');
    node.innerHTML = '<div class="m-wall"><img src="assets/img/mural/' + WALLS[name] + '.webp" alt="" width="3000" height="1688" decoding="async"></div>';
  }

  /* ---------- putting a scene on its page ---------- */
  var uid = 0;
  function paint(node) {
    var W = node.clientWidth, H = node.clientHeight, name = node.getAttribute('data-scene'), scene = SCENES[name];
    if (WALLS[name]) { hang(node, name); return; }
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
