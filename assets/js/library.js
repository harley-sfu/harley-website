/* HARLEY: the library. Every set is a mark on its language's ring, as on the cover. The gold marks then leave the
   rings and become books: they stand on ten shelves by language, and one of them is taken down and opened.
   Driven by story.js through HARLEY_UI.api.library(step); the book is the mark the later chapters keep (ink.js). */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U) return;
  U.api = U.api || {};
  var fig = document.getElementById('lib'), canvas = document.getElementById('lib-canvas');
  if (!fig || !canvas || !U.ink) { U.api.library = function () {}; return; }
  var D = U.D, F = U.F, el = U.el, ink = U.ink, PIG = ink.PIG;
  var section = fig.closest ? fig.closest('.scrolly') : null, gloss = section ? section.querySelector('.gloss') : null;
  var narrow = window.matchMedia('(max-width: 960px)');
  var RUBRIC = '"Spectral", "EB Garamond", Georgia, serif', ROMAN = '"Spectral", "EB Garamond", Georgia, serif';

  /* ---------------- the marks: those of the cover ---------------- */
  var R0 = 60, R1 = 232, step = 0;
  var gold = D.rings.filter(function (r) { return r.gold > 0; }).sort(function (a, b) { return (a.gold + a.silver) - (b.gold + b.silver); });
  var rest = D.rings.filter(function (r) { return r.gold === 0; }).sort(function (a, b) { return a.silver - b.silver; });
  var order = gold.concat(rest), dr = (R1 - R0) / (order.length - 1), rnd = U.mulberry32(D.paper.sets), marks = [];
  order.forEach(function (lang, i) {
    var r = R0 + i * dr, n = lang.gold + lang.silver, off = rnd() * Math.PI * 2;
    var slots = []; for (var q = 0; q < n; q++) slots.push(q);
    for (var q2 = n - 1; q2 > 0; q2--) { var z = Math.floor(rnd() * (q2 + 1)); var tq = slots[q2]; slots[q2] = slots[z]; slots[z] = tq; }
    var goldSet = {}; slots.slice(0, lang.gold).forEach(function (s) { goldSet[s] = true; });
    for (var k = 0; k < n; k++) {
      var t = off + (k + (rnd() - 0.5) * 0.55) * (Math.PI * 2 / n);
      marks.push({ id: marks.length, ring: i, gold: !!goldSet[k], t: t, r: r, lang: lang.language, extra: lang.gold === 0, delay: ink.hash(marks.length + 17) * 320 });
    }
  });
  // the gold sets by language: five primary languages with 25 sets, five secondary with 15
  var rows = gold.slice().sort(function (a, b) { return b.gold - a.gold || (a.language < b.language ? -1 : 1); });
  var shelfOf = {}; rows.forEach(function (l, i) { shelfOf[l.language] = i; });
  var seen = {}, chosen = null, golds = [], silvers = [];
  marks.forEach(function (m) {
    if (!m.gold) { silvers.push(m); return; }
    golds.push(m);
    m.j = seen[m.lang] = (seen[m.lang] === undefined ? 0 : seen[m.lang] + 1);
    m.shelf = shelfOf[m.lang];
    m.tall = 0.9 + 0.1 * ink.hash(m.id * 3 + 1);
    if (m.lang === 'English' && m.j === 8) chosen = m;
  });
  var PRIMARY = rows.filter(function (l) { return l.gold === rows[0].gold; }).length;   // shelves in the first column

  /* ---------------- the page furniture round the canvas ---------------- */
  var center = { box: fig.querySelector('.lib-center'), sub: fig.querySelector('.lib-sub'), num: fig.querySelector('.lib-num'), lab: fig.querySelector('.lib-lab') };
  var P = D.paper, CENTER = [[P.languages + ' languages', P.sets.toLocaleString('en-US'), 'sets'], [P.gold_languages + ' languages', String(P.gold_sets), 'gold sets'],
    [(P.languages - P.gold_languages) + ' more languages', P.silver_sets.toLocaleString('en-US'), 'silver sets']];
  // on a narrow screen the names of the rings are listed under them
  var list = fig.querySelector('.lib-rows'), listNums = [];
  order.slice().reverse().forEach(function (l) {
    var s = el('span', { class: l.gold ? 'has-gold' : 'extra' }, list);
    el('b', { text: l.language }, s);
    listNums.push({ lang: l, node: el('i', null, s) });
  });
  var slip = fig.querySelector('.lib-slip'), board = F && F.board[0];
  if (slip && board && chosen) {
    slip.querySelector('.prompt').textContent = board.prompts[board.anchor];
    slip.querySelector('.lib-slip-meta').textContent = board.language + ' · set ' + board.set;
    slip.hidden = false;
  }

  /* ---------------- geometry ---------------- */
  var G = null, cv = null;
  function layout() {
    cv = ink.fit(canvas);
    var W = cv.w, H = cv.h, g = { W: W, H: H, small: narrow.matches };
    if (!W || !H) { G = null; return; }
    if (g.small) {
      var dia = Math.min(W - 12, 400);
      g.R = dia / 2; g.cx = W / 2; g.cy = g.R + 8; g.labels = false;
      g.rx = 8; g.ry = 6; g.rw = W - 16; g.rh = H - 12;
    } else {
      var left = W * 0.38;
      if (gloss) { var gr = gloss.getBoundingClientRect(), cr = canvas.getBoundingClientRect(); if (gr.width) left = gr.right - cr.left + 34; }
      var col = Math.max(150, Math.min(190, W * 0.12)), avail = W - left - col - 26;
      var dia2 = Math.max(240, Math.min(avail, H * 0.93));
      g.R = dia2 / 2; g.cx = left + avail / 2; g.cy = H / 2; g.labels = true; g.lx = g.cx + g.R + 22; g.lstep = Math.max(19, Math.min(26, H * 0.031));
      g.rx = left; g.ry = H * 0.05; g.rw = W - left - Math.max(34, W * 0.035); g.rh = H * 0.9;
    }
    g.u = g.R / (R1 + 5);
    // ten shelves in two columns: 25 books to a shelf in the first, 15 in the second
    var n1 = rows[0].gold, n2 = rows[rows.length - 1].gold, colGap = Math.max(g.small ? 14 : 36, g.rw * 0.06);
    g.p = Math.min(g.small ? 11 : 26, (g.rw - colGap - 16) / (n1 + n2));
    g.rowH = g.rh / PRIMARY; g.board = g.small ? 20 : 26; g.head = g.small ? 8 : 14;
    g.bh = Math.max(24, Math.min(g.rowH - g.board - (g.small ? 18 : 30), g.p * 6.4)); g.bw = g.p - Math.max(1.4, g.p * 0.14);
    var total = (n1 + n2) * g.p + colGap;
    g.x1 = g.rx + (g.rw - total) / 2; g.x2 = g.x1 + n1 * g.p + colGap;
    g.foot = function (shelf) { var row = shelf < PRIMARY ? shelf : shelf - PRIMARY; return g.ry + (row + 0.5) * g.rowH + (g.bh + g.board) / 2 - g.board; };
    g.left = function (shelf) { return shelf < PRIMARY ? g.x1 : g.x2; };
    G = g;
    // the centre count and the slip follow the figure
    center.box.style.left = g.cx + 'px'; center.box.style.top = g.cy + 'px';
    center.box.style.setProperty('--k', Math.max(0.5, Math.min(1.5, g.R / 330)).toFixed(3));
    if (slip && chosen) {
      if (g.small) { slip.style.left = ''; slip.style.top = ''; slip.style.width = ''; g.slipX = undefined; }
      else {
        var bx = g.left(chosen.shelf) + (chosen.j + 0.5) * g.p, by = g.foot(chosen.shelf) - g.bh / 2;
        var sw = Math.min(560, Math.max(320, g.rx + g.rw - bx - 70));
        g.slipX = Math.min(bx + 54, W - sw - 24);
        slip.style.width = sw + 'px'; slip.style.left = g.slipX + 'px'; slip.style.top = by + 'px';
      }
    }
  }

  /* ---------------- where a mark stands at each step ---------------- */
  // [x, y, turn of the long axis from upright, length, thickness, opacity, book (0 a tick, 1 a book), shade]
  function norm(a) { while (a > Math.PI / 2) a -= Math.PI; while (a <= -Math.PI / 2) a += Math.PI; return a; }
  function target(m, s) {
    var g = G, u = g.u;
    if (s >= 3 && m.gold) {
      var one = s === 4, me = m === chosen, h = g.bh * m.tall;
      return [g.left(m.shelf) + (m.j + 0.5) * g.p, g.foot(m.shelf) - h / 2 - (one && me ? Math.min(18, g.bh * 0.2) : 0), 0, h, g.bw, 1, 1, one && !me ? 0.74 : 0];
    }
    var a;
    if (m.gold) a = s === 2 ? 0.3 : 1;
    else a = s === 0 ? 0.6 : s === 1 ? 0.1 : s === 2 ? (m.extra ? 0.9 : 0.3) : 0;
    return [g.cx + m.r * u * Math.cos(m.t), g.cy + m.r * u * Math.sin(m.t), norm(m.t - Math.PI / 2), (m.gold ? (s === 1 ? 12 : 9.4) : 6.4) * u, m.gold ? Math.max(2, 1.6 * u) : Math.max(1, 0.78 * u), a, 0, 0];
  }
  // the scalars that are not marks: the rings, the names beside them, the cases, the cord to the slip
  function scene(s) { return { rings: s >= 3 ? 0 : s === 0 ? 1 : 0.75, names: s === 1 || s === 2 ? 1 : 0, cases: s >= 3 ? 1 : 0, pick: s === 4 ? 1 : 0 }; }
  var sc = { cur: scene(0), from: scene(0), to: scene(0) }, stop = function () {};
  function settle() {
    marks.forEach(function (m) { m.cur = target(m, step); m.from = m.cur; m.to = m.cur; });
    sc.cur = scene(step); sc.from = sc.cur; sc.to = sc.cur;
  }

  /* ---------------- drawing ---------------- */
  // the rings are named only on the steps that are about languages: the ten of the gold set, then the seven the silver set adds
  function nameAlpha(lang) { return step === 1 ? (lang.gold ? 1 : 0) : step === 2 ? (lang.gold ? 0 : 1) : 0; }
  function nameCount(lang) { return step === 1 ? String(lang.gold) : lang.silver.toLocaleString('en-US'); }
  function draw() {
    if (!G) return;
    var ctx = cv.ctx, g = G, u = g.u, s = sc.cur, i;
    ctx.setTransform(cv.dpr, 0, 0, cv.dpr, 0, 0); ctx.clearRect(0, 0, g.W, g.H); ctx.lineCap = 'round';
    // the rings
    if (s.rings > 0.01) {
      ctx.strokeStyle = '#ae9a70'; ctx.lineWidth = 1; ctx.globalAlpha = s.rings;
      order.forEach(function (_, k) { ctx.beginPath(); ctx.arc(g.cx, g.cy, (R0 + k * dr) * u, 0, Math.PI * 2); ctx.stroke(); });
      ctx.globalAlpha = 1;
    }
    // the cases the books will stand in
    if (s.cases > 0.01) {
      ctx.save(); ctx.globalAlpha = s.cases;
      rows.forEach(function (l, k) {
        var x = g.left(k) - 7, w = l.gold * g.p + 14, foot = g.foot(k), top = foot - g.bh - g.head;
        ink.bookcase(ctx, x, top, w, g.bh + g.head, g.board);
        ink.post(ctx, x - 5, top - 6, 5, g.bh + g.head + g.board + 6); ink.post(ctx, x + w, top - 6, 5, g.bh + g.head + g.board + 6);
        ctx.globalAlpha = s.cases * (1 - 0.8 * s.pick);
        ctx.font = '400 ' + (g.small ? 13 : 15) + 'px ' + RUBRIC; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f1e7d0';
        ctx.textAlign = 'left'; ctx.fillText(l.language, x + 8, foot + g.board / 2 + 1);
        ctx.textAlign = 'right'; ctx.fillStyle = PIG.giltHi; ctx.fillText(String(l.gold), x + w - 8, foot + g.board / 2 + 1);
        ctx.globalAlpha = s.cases;
      });
      ctx.restore();
    }
    // the silver marks: one path per opacity level, not one stroke per mark
    var buckets = {};
    for (i = 0; i < silvers.length; i++) {
      var c = silvers[i].cur; if (c[5] < 0.02) continue;
      var key = Math.round(c[5] * 10);
      (buckets[key] || (buckets[key] = [])).push(c);
    }
    ctx.strokeStyle = PIG.ink2;
    Object.keys(buckets).forEach(function (key) {
      var b = buckets[key]; ctx.globalAlpha = Math.min(1, key / 10); ctx.lineWidth = b[0][4]; ctx.beginPath();
      for (var q = 0; q < b.length; q++) { var c2 = b[q], sn = Math.sin(c2[2]), cs = Math.cos(c2[2]), h = c2[3] / 2; ctx.moveTo(c2[0] + sn * h, c2[1] - cs * h); ctx.lineTo(c2[0] - sn * h, c2[1] + cs * h); }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // the gold marks, which become books
    for (i = 0; i < golds.length; i++) {
      var m = golds[i], d = m.cur; if (d[5] < 0.02) continue;
      ctx.save(); ctx.translate(d[0], d[1]); ctx.rotate(d[2]);
      var bookA = Math.max(0, Math.min(1, (d[6] - 0.2) / 0.5));
      if (bookA < 1) { ctx.globalAlpha = d[5] * (1 - bookA); ctx.fillStyle = PIG.gold; ink.rr(ctx, -d[4] / 2, -d[3] / 2, d[4], d[3], Math.min(d[4] / 2, 2)); ctx.fill(); ctx.globalAlpha = 1; }
      if (bookA > 0) ink.spine(ctx, -d[4] / 2, -d[3] / 2, d[4], d[3], { n: m.id, gilt: true, alpha: d[5] * bookA, dim: d[7], lit: m === chosen && s.pick > 0.5 });
      ctx.restore();
    }
    // the names of the rings, fanned out beside them
    if (g.labels && s.names > 0.01) {
      ctx.textBaseline = 'middle';
      order.forEach(function (lang, k) {
        var dy = Math.ceil(k / 2) * g.lstep * (k % 2 ? 1 : -1), r = (R0 + k * dr) * u, y = g.cy + dy;
        var x0 = g.cx + Math.sqrt(Math.max(0, r * r - dy * dy)), a = s.names * nameAlpha(lang);
        if (a < 0.01) return;
        ctx.globalAlpha = a * 0.5; ctx.strokeStyle = PIG.ink3; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(g.lx - 6, y); ctx.stroke();
        ctx.globalAlpha = a; ctx.fillStyle = lang.gold ? PIG.gold : PIG.ink3; ctx.beginPath(); ctx.arc(x0, y, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.font = '400 15px ' + RUBRIC; ctx.textAlign = 'left'; ctx.fillStyle = PIG.ink; ctx.fillText(lang.language, g.lx, y + 0.5);
        var wName = ctx.measureText(lang.language).width;
        ctx.font = '500 14px ' + ROMAN; ctx.fillStyle = step === 1 ? PIG.gold : PIG.ink3; ctx.fillText(nameCount(lang), g.lx + wName + 8, y + 0.5);
      });
      ctx.globalAlpha = 1;
    }
    // the one book taken down: a gilt cord from it to the slip
    if (!g.small && s.pick > 0.01 && chosen && g.slipX !== undefined) {
      var cd = chosen.cur; ctx.globalAlpha = s.pick; ctx.strokeStyle = PIG.gold; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cd[0] + cd[4] / 2 + 3, cd[1]); ctx.lineTo(g.slipX, cd[1]); ctx.stroke();
      ink.boss(ctx, cd[0] + cd[4] / 2 + 5, cd[1], 4, 'g'); ctx.globalAlpha = 1;
    }
  }

  function set(s) {
    step = s; fig.setAttribute('data-step', s);
    var c = CENTER[Math.min(s, 2)]; center.sub.textContent = c[0]; center.num.textContent = c[1]; center.lab.textContent = c[2];
    listNums.forEach(function (x) { x.node.textContent = nameCount(x.lang); x.node.parentNode.style.display = nameAlpha(x.lang) ? '' : 'none'; });
    if (!G) layout();
    if (!G) return;
    marks.forEach(function (m) { m.from = m.cur.slice(); m.to = target(m, s); m.cur = m.from; });
    sc.from = sc.cur; sc.to = scene(s);
    stop();
    stop = ink.run(1500, function (t) {
      var ms = t * 1500, keys = ['rings', 'names', 'cases', 'pick'], cur = {}, e = ink.ease(Math.min(1, ms / 800));
      keys.forEach(function (k) { cur[k] = sc.from[k] + (sc.to[k] - sc.from[k]) * e; }); sc.cur = cur;
      for (var i = 0; i < marks.length; i++) {
        var m = marks[i], p = ink.ease((ms - m.delay) / 1050), a = m.from, b = m.to, o = m.cur === m.from || m.cur === m.to ? (m.cur = a.slice()) : m.cur;
        for (var q = 0; q < 8; q++) o[q] = a[q] + (b[q] - a[q]) * p;
      }
      draw();
    }, function () { marks.forEach(function (m) { m.cur = m.to; }); sc.cur = sc.to; draw(); });
  }

  function relayout() { layout(); if (!G) return; stop(); settle(); draw(); }
  layout();
  if (G) { settle(); draw(); } else marks.forEach(function (m) { m.cur = [0, 0, 0, 0, 0, 0, 0, 0]; m.from = m.cur; m.to = m.cur; });
  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { if (!G || canvas.clientWidth !== G.W || canvas.clientHeight !== G.H) relayout(); }).observe(canvas);
    // the gloss turns at every step; only a change of its right edge moves the figure
    if (gloss) { var edge = gloss.getBoundingClientRect().right; new ResizeObserver(function () { var e = gloss.getBoundingClientRect().right; if (!narrow.matches && Math.abs(e - edge) > 1) { edge = e; relayout(); } }).observe(gloss); }
  } else window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });
  if (ink.onReady) ink.onReady(function () { draw(); });          // the drawn books and cases have loaded
  if (narrow.addEventListener) narrow.addEventListener('change', relayout);

  U.api.library = set;
})();
