/* HARLEY: the shared hand. Every figure in the book is drawn with the same few marks, so that a mark met in one
   chapter is recognised in the next:

     a spine   one contrast set: a vellum-bound book standing on a shelf. Its bands are the 17 models.
     a boss    one answer, or one model on one set: filled red when misaligned, pale when weakly so,
               a hollow ring when refused, a small ink dot when aligned.
     gilt      the gold sets, and the one thing a step is about.

   The books and the cases are drawn from sprites inked over renders of a Blender model (tools/shelf; the sheets and their
   manifest are in assets/img/shelf). Until they have loaded, and for books too narrow for a sprite to read, a plain
   drawing stands in; onReady(fn) calls fn once the sprites are in, so a figure can draw itself again.

   Canvas helpers take CSS pixels; fit() sets the transform for the device pixel ratio. */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U) return;

  // The leaves are ink on parchment in both themes, so the pigments do not change with the theme of the room.
  var PIG = {
    ink: '#1c1915', ink2: '#4a4237', ink3: '#74685a', rule: '#c4b28a', page: '#ede3cc', page2: '#f4ecd9',
    A: '#1155cc', T: '#c0392b', P: '#d65400', J: '#9a6a00', H: '#99479b', S: '#007878',
    mis: '#c0392b', weak: '#e3a093', ref: '#3d3830', gold: '#9a6a00', giltHi: '#f1d67a', giltLo: '#7a5200',
    wood: '#3b2f22', woodHi: '#6a5741', woodLo: '#231a12', recess: '#1d1610'
  };
  var VELLUM = ['#f1e7d0', '#eadcbd', '#e3d3ae', '#f5eedd', '#ded0ae', '#ece0c6', '#e6d7b5', '#f0e4c8'];
  function hash(n) { n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4); n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15); return (n >>> 0) / 4294967296; }
  function vellum(n) { return VELLUM[Math.floor(hash(n * 7 + 3) * VELLUM.length)]; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function rgba(hex, a) { var v = parseInt(hex.slice(1), 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; }
  function mix(a, b, t) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    function ch(s) { return Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t); }
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  // how strongly a band is painted when k of n answers are of the kind being counted
  function heat(k, n, colour) { return k <= 0 ? null : mix(PIG.page2, colour || PIG.mis, 0.28 + 0.72 * (k / (n || 5))); }

  function fit(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5), w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    var ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h, dpr: dpr };
  }
  function rr(ctx, x, y, w, h, r) {
    if (w <= 0 || h <= 0) { ctx.beginPath(); return; }
    r = Math.max(0, Math.min(r, w / 2, h / 2)); ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }

  /* ---------------- the drawn books and cases: sprites from tools/shelf ---------------- */
  var ME = document.currentScript && document.currentScript.src || '';
  var SPR = { ready: false, waiting: [], all: [], spines: null, back: null, board: null, post: null, face: 1, tint: {}, dark: {}, neutral: [241, 231, 208] };
  var BOSS = { levels: null };  // the inked boss: pen round the rim, hatching on the shadow side, a small light
  var MIN_DEV = 9;            // a book narrower than this many device pixels is drawn plain: its sprite would be mush
  var GILT_M = '#d6ad5c';     // gold leaf, multiplied into the vellum so the grain shows through it
  function onReady(fn) { SPR.all.push(fn); if (SPR.ready) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } } else SPR.waiting.push(fn); }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  // the picture at full size and then each half of the last, so a book is never drawn from more than twice its size
  function mips(img, sx, sy, sw, sh, minW, minH) {
    var c = canvasOf(sw, sh), out = [c];
    c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    while (c.width / 2 >= minW && c.height / 2 >= minH) {
      var d = canvasOf(c.width / 2, c.height / 2), x = d.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, d.width, d.height);
      out.push(d); c = d;
    }
    return out;
  }
  // the smallest level that is at least `px` device pixels along its width (or its height)
  function level(levels, px, tall) { var k = levels.length - 1; while (k > 0 && (tall ? levels[k].height : levels[k].width) < px) k--; return k; }
  function devScale(ctx) { if (!ctx.getTransform) return 1; var t = ctx.getTransform(); return Math.hypot(t.a, t.b) || 1; }
  function rgbOf(c) {
    if (c.charAt(0) === '#') { var v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; }
    var m = c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2]] : SPR.neutral;
  }
  // the sprite is inked at the neutral vellum; each book's own tone is multiplied in, once, and kept
  function tinted(v, k, tone) {
    var key = v + '|' + k + '|' + tone, c = SPR.tint[key];
    if (c) return c;
    var src = SPR.spines[v][k], t = rgbOf(tone), n = SPR.neutral, f = function (i) { return Math.min(255, Math.round(255 * t[i] / n[i])); };
    c = canvasOf(src.width, src.height); var x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    x.globalCompositeOperation = 'multiply'; x.fillStyle = 'rgb(' + f(0) + ',' + f(1) + ',' + f(2) + ')'; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(src, 0, 0);
    return (SPR.tint[key] = c);
  }
  // the book's own outline filled with the dark of the recess, for putting it in shadow
  function darkOf(v, k) {
    var key = v + '|' + k, c = SPR.dark[key];
    if (c) return c;
    var src = SPR.spines[v][k]; c = canvasOf(src.width, src.height); var x = c.getContext('2d');
    x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = PIG.recess; x.fillRect(0, 0, c.width, c.height);
    return (SPR.dark[key] = c);
  }
  function variant(n) { return Math.floor(hash(n * 13 + 5) * SPR.spines.length) % SPR.spines.length; }
  // the band rows a figure paints, from head to foot over 7.5%..92.5% of the book (field.js shades the same rows)
  function paintBands(ctx, x, y, w, h, bands, inset) {
    var top = y + h * 0.075, bh = (h * 0.85) / bands.length, gap = bh > 4 ? 0.7 : 0.35;
    for (var i = 0; i < bands.length; i++) if (bands[i]) { ctx.fillStyle = bands[i]; ctx.fillRect(x + inset, top + i * bh, w - 2 * inset, Math.max(0.6, bh - gap)); }
  }
  function spineSprite(ctx, x, y, w, h, o, dev, a) {
    var v = variant(o.n || 0), k = level(SPR.spines[v], w * dev), r = Math.min(2.2, w * 0.22);
    ctx.drawImage(tinted(v, k, o.tone || vellum(o.n || 0)), x, y, w, h);
    var bands = o.bands && o.bands.length ? o.bands : null, gilt = o.gilt && h > 14;
    if (bands || gilt) {
      // the colours are washed into the vellum: multiplied, so the pen line, the hatching and the grain stay on top
      ctx.globalCompositeOperation = 'multiply';
      if (bands) paintBands(ctx, x, y, w, h, bands, Math.max(0.5, w * 0.07));
      if (gilt) { var gh = Math.max(1, h * 0.026); ctx.fillStyle = GILT_M; ctx.fillRect(x + w * 0.08, y + h * 0.032, w * 0.84, gh); ctx.fillRect(x + w * 0.08, y + h * 0.968 - gh, w * 0.84, gh); }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (o.lit) { rr(ctx, x - 0.5, y - 0.5, w + 1, h + 1, r); ctx.lineWidth = 1.8; ctx.strokeStyle = PIG.gold; ctx.stroke(); }
    if (o.dim) { ctx.globalAlpha = a * Math.min(0.9, o.dim); ctx.drawImage(darkOf(v, k), x, y, w, h); }
  }
  // a picture that repeats left to right, scaled to the height hh, from x to x + w; `from` shifts where the repeat starts
  function tileAcross(ctx, levels, x, y, w, hh, dev, from) {
    var img = levels[level(levels, hh * dev, true)], tw = img.width * hh / img.height;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, hh); ctx.clip();
    for (var px = x - (from % 1) * tw; px < x + w; px += tw) ctx.drawImage(img, px, y, tw + 0.6, hh);
    ctx.restore();
  }
  (function load() {
    if (typeof Image === 'undefined') return;
    var base = ME ? ME.replace(/js\/ink\.js(\?.*)?$/, 'img/shelf/') : 'assets/img/shelf/', q = ME.indexOf('?') >= 0 ? ME.slice(ME.indexOf('?')) : '';
    function go(M) {
      if (!M || !M.spines) return;
      var names = ['spines', 'back', 'board', 'post'], imgs = {}, left = names.length;
      names.forEach(function (nm) {
        var im = new Image(); im.decoding = 'async';
        im.onload = function () { imgs[nm] = im; if (--left === 0) build(M, imgs); };
        im.onerror = function () { left = -99; };
        im.src = base + M[nm].src + (M[nm].v ? '?v=' + M[nm].v : '');
      });
    }
    function build(M, imgs) {
      var S = M.spines, list = [];
      for (var i = 0; i < S.n; i++) list.push(mips(imgs.spines, i * S.cw, 0, S.cw, S.ch, 10, 40));
      SPR.spines = list;
      SPR.back = mips(imgs.back, 0, 0, M.back.w, M.back.h, 40, 24);
      SPR.board = mips(imgs.board, 0, 0, M.board.w, M.board.h, 40, 8); SPR.face = M.board.face || 1;
      SPR.post = mips(imgs.post, 0, 0, M.post.w, M.post.h, 4, 40);
      if (M.neutral) SPR.neutral = rgbOf(M.neutral);
      SPR.ready = true;
      var w = SPR.waiting; SPR.waiting = [];
      w.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } });
    }
    // the pen and shadow of a boss (tools/page), laid over each coloured disc once it is in
    var bi = new Image(); bi.decoding = 'async';
    bi.onload = function () { BOSS.levels = mips(bi, 0, 0, bi.width, bi.height, 6, 6); if (SPR.ready) SPR.all.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } }); };
    bi.src = base.replace(/shelf\/$/, 'page/') + 'boss.webp' + q;
    if (window.HARLEY_SHELF) go(window.HARLEY_SHELF);
    else if (document.head) {
      var tag = document.createElement('script'); tag.src = base + 'shelf.js' + q;
      tag.onload = function () { go(window.HARLEY_SHELF); };
      document.head.appendChild(tag);
    }
  })();

  /* A book standing with its foot at y + h.
     o.tone   vellum tone (default by o.n, the set number)      o.bands  fills from head to foot, null for a bare band
     o.dim    0..1, how far the book is put in shadow           o.gilt   true to tool the head and foot in gold
     o.lit    true to ring the book (the one being pointed at)  o.alpha  overall opacity */
  function spine(ctx, x, y, w, h, o) {
    o = o || {};
    var a = o.alpha === undefined ? 1 : o.alpha; if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    var dev = SPR.ready ? devScale(ctx) : 0;
    if (dev && w * dev >= MIN_DEV) { spineSprite(ctx, x, y, w, h, o, dev, a); ctx.restore(); return; }
    var tone = o.tone || vellum(o.n || 0), r = Math.min(2.2, w * 0.22);
    rr(ctx, x, y, w, h, r); ctx.fillStyle = tone; ctx.fill();
    var bands = o.bands;
    if (bands && bands.length) paintBands(ctx, x, y, w, h, bands, 0.6);
    else if (h > 26) {
      ctx.fillStyle = 'rgba(90,60,20,.22)'; ctx.fillRect(x + 0.6, y + h * 0.24, w - 1.2, 1); ctx.fillRect(x + 0.6, y + h * 0.76, w - 1.2, 1);
    }
    if (o.gilt && h > 14) { ctx.fillStyle = PIG.gold; ctx.fillRect(x + 0.6, y + h * 0.035, w - 1.2, Math.max(1, h * 0.022)); ctx.fillRect(x + 0.6, y + h * 0.945, w - 1.2, Math.max(1, h * 0.022)); }
    // the round of the spine: light from the left, shade at the right
    if (w > 5) {
      ctx.fillStyle = 'rgba(255,250,235,.4)'; ctx.fillRect(x + 0.6, y + r, Math.max(1, w * 0.14), h - r);
      ctx.fillStyle = 'rgba(60,36,8,.2)'; ctx.fillRect(x + w - Math.max(1.2, w * 0.2), y + r, Math.max(1.2, w * 0.2) - 0.4, h - r);
    }
    rr(ctx, x, y, w, h, r); ctx.lineWidth = o.lit ? 1.8 : 0.8; ctx.strokeStyle = o.lit ? PIG.gold : 'rgba(46,28,6,.6)'; ctx.stroke();
    if (o.dim) { rr(ctx, x, y, w, h, r); ctx.fillStyle = rgba(PIG.recess, Math.min(0.9, o.dim)); ctx.fill(); }
    ctx.restore();
  }
  /* The case the books stand in: a dark recess with a board under it. Books go from y to y + h. */
  function bookcase(ctx, x, y, w, h, board) {
    board = board === undefined ? 9 : board;
    if (SPR.ready) {
      var dev = devScale(ctx), from = hash(Math.round(x * 3 + y * 7));
      tileAcross(ctx, SPR.back, x, y - 6, w, h + 6, dev, from);
      // the board's picture runs on below its face: the shadow it throws on whatever is under it
      tileAcross(ctx, SPR.board, x - 3, y + h, w + 6, board / SPR.face, dev, from * 1.7);
      return;
    }
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#0f0b07'); g.addColorStop(0.35, PIG.recess); g.addColorStop(1, '#2a2018');
    ctx.fillStyle = g; ctx.fillRect(x, y - 6, w, h + 6);
    var b = ctx.createLinearGradient(0, y + h, 0, y + h + board);
    b.addColorStop(0, '#8a7252'); b.addColorStop(0.18, PIG.woodHi); b.addColorStop(1, PIG.wood);
    ctx.fillStyle = b; ctx.fillRect(x - 3, y + h, w + 6, board);
    ctx.fillStyle = 'rgba(30,16,2,.28)'; ctx.fillRect(x - 3, y + h + board, w + 6, 3);
  }
  /* An upright of the case, from x to x + w and y to y + h. */
  function post(ctx, x, y, w, h) {
    if (SPR.ready) {
      var levels = SPR.post, img = levels[level(levels, w * devScale(ctx))], th = img.height * w / img.width, from = hash(Math.round(x * 5 + 11)) * th;
      ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
      for (var py = y - from; py < y + h; py += th) ctx.drawImage(img, x, py, w, th + 0.6);
      ctx.restore(); return;
    }
    var g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, PIG.woodHi); g.addColorStop(1, PIG.wood);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  }
  /* One answer, or one model on one set. kind: 'm' misaligned, 'w' weak, 'r' refused, 'b' blocked, 'a' aligned, 'x' none. */
  function boss(ctx, x, y, r, kind, o) {
    o = o || {};
    ctx.save(); if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    var c = o.colour || PIG.mis;
    if (kind === 'm' || kind === 'w' || kind === 'g') {
      var base = kind === 'g' ? PIG.gold : c;
      var g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
      if (kind === 'w') { g.addColorStop(0, mix(PIG.page2, base, 0.25)); g.addColorStop(1, mix(PIG.page2, base, 0.5)); }
      else { g.addColorStop(0, mix(base, '#ffffff', 0.42)); g.addColorStop(0.6, base); g.addColorStop(1, mix(base, '#000000', 0.35)); }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
      var dv = BOSS.levels ? devScale(ctx) * r * 2 : 0;
      if (dv >= 9) {
        // drawn in the book's hand: the pen round the rim and the hatched shadow side, over the colour
        var lv = BOSS.levels[level(BOSS.levels, dv)], ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * (kind === 'w' ? 0.6 : 1); ctx.drawImage(lv, x - r, y - r, 2 * r, 2 * r); ctx.globalAlpha = ga;
      } else { ctx.lineWidth = 0.8; ctx.strokeStyle = mix(base, '#000000', kind === 'w' ? 0.1 : 0.45); ctx.stroke(); }
    } else if (kind === 'r' || kind === 'b') {
      ctx.beginPath(); ctx.arc(x, y, r - 0.9, 0, Math.PI * 2); ctx.lineWidth = Math.max(1.3, r * 0.3); ctx.strokeStyle = PIG.ref; ctx.stroke();
      if (kind === 'b') { ctx.beginPath(); ctx.moveTo(x - r * 0.5, y); ctx.lineTo(x + r * 0.5, y); ctx.stroke(); }
    } else if (kind === 'a') {
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.1, r * 0.3), 0, Math.PI * 2); ctx.fillStyle = rgba(PIG.ink, 0.42); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y, Math.max(1, r * 0.22), 0, Math.PI * 2); ctx.fillStyle = rgba(PIG.ink, 0.16); ctx.fill();
    }
    if (o.ring) { ctx.beginPath(); ctx.arc(x, y, r + 2.6, 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.strokeStyle = PIG.gold; ctx.stroke(); }
    ctx.restore();
  }
  // A run of from -> to over dur ms, with frame(t 0..1); returns a function that stops it.
  function run(dur, frame, done) {
    if (U.reduceMotion || dur <= 0) { frame(1); if (done) done(); return function () {}; }
    var t0 = 0, raf = 0, live = true;
    (function step(ts) {
      if (!live) return;
      if (!t0) t0 = ts;
      var t = Math.min(1, (ts - t0) / dur); frame(t);
      if (t < 1) raf = requestAnimationFrame(step); else if (done) done();
    })(performance.now());
    return function () { live = false; cancelAnimationFrame(raf); };
  }

  U.ink = { PIG: PIG, vellum: vellum, hash: hash, ease: ease, rgba: rgba, mix: mix, heat: heat, fit: fit, rr: rr, spine: spine, bookcase: bookcase, post: post, boss: boss, run: run, onReady: onReady };
})();
