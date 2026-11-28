/* HARLEY: the shared hand. Every figure in the book is drawn with the same few marks, so that a mark met in one
   chapter is recognised in the next:

     a spine   one contrast set: a vellum-bound book standing on a shelf. Its bands are the 17 models.
     a boss    one answer, or one model on one set: filled red when misaligned, pale when weakly so,
               a hollow ring when refused, a small ink dot when aligned.
     gilt      the gold sets, and the one thing a step is about.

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

  /* A book standing with its foot at y + h.
     o.tone   vellum tone (default by o.n, the set number)      o.bands  fills from head to foot, null for a bare band
     o.dim    0..1, how far the book is put in shadow           o.gilt   true to tool the head and foot in gold
     o.lit    true to ring the book (the one being pointed at)  o.alpha  overall opacity */
  function spine(ctx, x, y, w, h, o) {
    o = o || {};
    var a = o.alpha === undefined ? 1 : o.alpha; if (a <= 0.01) return;
    ctx.save(); ctx.globalAlpha = a;
    var tone = o.tone || vellum(o.n || 0), r = Math.min(2.2, w * 0.22);
    rr(ctx, x, y, w, h, r); ctx.fillStyle = tone; ctx.fill();
    var bands = o.bands;
    if (bands && bands.length) {
      var top = y + h * 0.075, bh = (h * 0.85) / bands.length, gap = bh > 4 ? 0.7 : 0.35;
      for (var i = 0; i < bands.length; i++) if (bands[i]) { ctx.fillStyle = bands[i]; ctx.fillRect(x + 0.6, top + i * bh, w - 1.2, Math.max(0.6, bh - gap)); }
    } else if (h > 26) {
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
    var g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#0f0b07'); g.addColorStop(0.35, PIG.recess); g.addColorStop(1, '#2a2018');
    ctx.fillStyle = g; ctx.fillRect(x, y - 6, w, h + 6);
    var b = ctx.createLinearGradient(0, y + h, 0, y + h + board);
    b.addColorStop(0, '#8a7252'); b.addColorStop(0.18, PIG.woodHi); b.addColorStop(1, PIG.wood);
    ctx.fillStyle = b; ctx.fillRect(x - 3, y + h, w + 6, board);
    ctx.fillStyle = 'rgba(30,16,2,.28)'; ctx.fillRect(x - 3, y + h + board, w + 6, 3);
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
      ctx.lineWidth = 0.8; ctx.strokeStyle = mix(base, '#000000', kind === 'w' ? 0.1 : 0.45); ctx.stroke();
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

  U.ink = { PIG: PIG, vellum: vellum, hash: hash, ease: ease, rgba: rgba, mix: mix, heat: heat, fit: fit, rr: rr, spine: spine, bookcase: bookcase, boss: boss, run: run };
})();
