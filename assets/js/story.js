/* HARLEY: the book. The rings sit on a cover whose eight seals are the eight parts of the page; each chapter keeps
   one figure in view while the text beside it turns, and each step of the text sets what the figure shows.
   The figures themselves live in board.js, field.js, pretext.js, behaviours.js and screening.js. */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U) return;
  var D = U.D, F = U.F, el = U.el, svg = U.svg, reduceMotion = U.reduceMotion, A = U.api || {};
  var desktop = window.matchMedia('(min-width: 961px)');

  /* ---------------- the cover ---------------- */
  // A tall codex in tooled brown leather: gilt rules, a rope band, a triangle in each corner, and the rings set
  // in a medallion with eight bosses round it, one for each part of the page (reference board 06, rules 1 and 2).
  (function cover() {
    var fig = document.querySelector('.rings-figure'), rings = document.getElementById('rings');
    if (!fig || !rings) return;
    var book = el('div', { class: 'book' });
    el('div', { class: 'book-back' }, book); el('div', { class: 'book-fore' }, book); el('div', { class: 'book-head' }, book);
    var front = el('div', { class: 'book-front' }, book);
    fig.insertBefore(book, fig.firstChild);
    var W = 400, H = 600, CX = 200, CY = 292;
    var art = svg('svg', { class: 'cover-art', viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, front);
    var defs = svg('defs', null, art), f = svg('filter', { id: 'leather-grain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
    svg('feTurbulence', { type: 'fractalNoise', baseFrequency: '.85', numOctaves: 3, seed: 7, result: 'n' }, f);
    svg('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 .92' }, f);
    svg('rect', { x: 0, y: 0, width: W, height: H, filter: 'url(#leather-grain)', class: 'grain' }, art);
    // raised bands where the cords cross the spine
    [86, 214, 386, 514].forEach(function (y) { svg('rect', { x: 0, y: y - 5, width: 13, height: 10, rx: 2, class: 'band' }, art); });
    function frame(i, cls) { svg('rect', { x: 14 + i, y: i, width: W - 14 - 2 * i, height: H - 2 * i, rx: 1.5, class: cls }, art); }
    frame(8, 'blind'); frame(15, 'gilt'); frame(19, 'gilt thin'); frame(34, 'gilt thin'); frame(38, 'gilt');
    // a two-strand rope in the band between the rules
    function rope(x0, y0, x1, y1) {
      var len = Math.hypot(x1 - x0, y1 - y0), n = Math.round(len / 12), ux = (x1 - x0) / len, uy = (y1 - y0) / len, d = ['', ''];
      for (var k = 0; k <= n * 6; k++) {
        var t = k / (n * 6) * len, w = Math.sin(k / 6 * Math.PI) * 4.4;
        [w, -w].forEach(function (o, j) { d[j] += (k ? 'L' : 'M') + (x0 + ux * t - uy * o).toFixed(1) + ' ' + (y0 + uy * t + ux * o).toFixed(1); });
      }
      d.forEach(function (p) { svg('path', { d: p, class: 'gilt thin' }, art); });
    }
    var L = 14 + 26.5, R = W - 26.5, T = 26.5, B = H - 26.5;
    rope(L + 10, T, R - 10, T); rope(L + 10, B, R - 10, B); rope(L, T + 10, L, B - 10); rope(R, T + 10, R, B - 10);
    [[L, T], [R, T], [L, B], [R, B]].forEach(function (c) { svg('circle', { cx: c[0], cy: c[1], r: 4.2, class: 'gilt fill' }, art); });
    // a triangle in each corner of the panel, with a second line inside it, as on the Harley's own cover
    var px0 = 14 + 46, px1 = W - 46, py0 = 46, py1 = H - 46;
    [[px0, py0, 1, 1], [px1, py0, -1, 1], [px0, py1, 1, -1], [px1, py1, -1, -1]].forEach(function (c) {
      [[66, 'gilt'], [44, 'gilt thin']].forEach(function (t) {
        var o = t[0] === 66 ? 0 : 7;
        svg('path', { d: 'M' + (c[0] + c[2] * o) + ' ' + (c[1] + c[3] * o) + 'h' + (c[2] * t[0]) + 'L' + (c[0] + c[2] * o) + ' ' + (c[1] + c[3] * (o + t[0])) + 'Z', class: t[1] }, art);
      });
    });
    // sun above the medallion and moon below it
    var sun = svg('g', null, art);
    svg('circle', { cx: CX, cy: 82, r: 9, class: 'gilt' }, sun);
    for (var q = 0; q < 12; q++) { var a = q * Math.PI / 6; svg('line', { x1: CX + 12 * Math.cos(a), y1: 82 + 12 * Math.sin(a), x2: CX + (q % 2 ? 17 : 21) * Math.cos(a), y2: 82 + (q % 2 ? 17 : 21) * Math.sin(a), class: 'gilt thin' }, sun); }
    svg('path', { d: 'M' + (CX - 4) + ' 492a13 13 0 1 0 13 20a10.5 10.5 0 1 1-13-20z', class: 'gilt' }, art);
    // waves along the foot of the panel
    var wave = '';
    for (var wx = px0 + 66; wx < px1 - 66; wx += 20) wave += 'M' + wx + ' 548q10-16 20 0';
    svg('path', { d: wave, class: 'gilt thin' }, art);
    // the medallion
    svg('circle', { cx: CX, cy: CY, r: 164, class: 'gilt' }, art);
    svg('circle', { cx: CX, cy: CY, r: 159.5, class: 'gilt thin' }, art);
    svg('circle', { cx: CX, cy: CY, r: 134, class: 'well' }, art);
    svg('circle', { cx: CX, cy: CY, r: 134, class: 'gilt' }, art);
    svg('circle', { cx: CX, cy: CY, r: 138.5, class: 'gilt thin' }, art);
    var medal = el('div', { class: 'cover-medal' }, front);
    medal.style.top = (100 * CY / H) + '%';
    medal.appendChild(rings);
    var PARTS = [['#intro', 'Introduction', ''], ['#library', 'The Owl Library', ''], ['#sets', 'The verses', ''], ['#pressure', 'The first world · pressure', 'I'],
      ['#split', 'The second world · pretext', 'II'], ['#behaviours-chapter', 'How models fail', ''], ['#prophecy', 'The third world · screening', 'III'], ['#conclusion', 'Conclusion', '']];
    PARTS.forEach(function (p, i) {
      var t = -Math.PI / 2 + i * Math.PI / 4;
      var s = el('a', { class: 'seal', href: p[0], 'aria-label': p[1] }, front);
      s.style.left = (100 * (CX + 149 * Math.cos(t)) / W) + '%'; s.style.top = (100 * (CY + 149 * Math.sin(t)) / H) + '%';
      el('span', { text: p[2] }, s);
      s.addEventListener('mouseenter', function () { U.tipFor(s, '<b>' + p[1] + '</b>'); });
      s.addEventListener('focus', function () { U.tipFor(s, '<b>' + p[1] + '</b>'); });
      s.addEventListener('mouseleave', U.hideTip); s.addEventListener('blur', U.hideTip);
    });
    // the book turns to face the reader as they start down the page
    if (!reduceMotion) {
      var onScroll = function () { book.style.setProperty('--tilt', Math.max(0, Math.min(1, window.scrollY / (window.innerHeight * 0.8))).toFixed(3)); };
      window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    }
  })();

  /* ---------------- the library: every set a mark, on its language's ring ---------------- */
  var library = (function () {
    var fig = document.getElementById('lib'), canvas = document.getElementById('lib-canvas');
    if (!fig || !canvas) return function () {};
    var ctx = canvas.getContext('2d'), C = 240, R0 = 60, R1 = 232, step = 0;
    // the rings and the places of the marks are those of the cover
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
        marks.push({ ring: i, gold: !!goldSet[k], t: t, r: r, lang: lang.language, extra: lang.gold === 0, delay: Math.random() * 260 });
      }
    });
    // the gold sets by language: five primary languages with 25 sets, five secondary with 15
    var rows = gold.slice().sort(function (a, b) { return b.gold - a.gold || (a.language < b.language ? -1 : 1); });
    var rowOf = {}; rows.forEach(function (l, i) { rowOf[l.language] = i; });
    var seen = {}, chosen = null;
    marks.forEach(function (m) {
      if (!m.gold) return;
      m.j = seen[m.lang] = (seen[m.lang] === undefined ? 0 : seen[m.lang] + 1);
      m.row = rowOf[m.lang];
      if (m.lang === 'English' && m.j === 8) chosen = m;
    });
    var ROW_Y = 66, ROW_H = 38, COL_X = 118, PITCH = 13.6;
    var rowsBox = fig.querySelector('.lib-rows');
    rows.forEach(function (l, i) {
      var s = el('span', { html: l.language + '<small>' + l.gold + '</small>' }, rowsBox);
      s.style.top = (100 * (ROW_Y + i * ROW_H) / 480) + '%';
    });
    var slip = fig.querySelector('.lib-slip'), board = F && F.board[0];
    if (slip && board && chosen) {
      slip.querySelector('.prompt').textContent = board.prompts[board.anchor];
      slip.querySelector('.lib-slip-meta').textContent = board.language + ' · set ' + board.set;
      slip.style.left = (100 * (COL_X + chosen.j * PITCH) / 480) + '%';
      slip.style.top = (100 * (ROW_Y + chosen.row * ROW_H + 44) / 480) + '%';
      slip.hidden = false;
    }
    var center = { sub: fig.querySelector('.lib-sub'), num: fig.querySelector('.lib-num'), lab: fig.querySelector('.lib-lab') };
    var P = D.paper, CENTER = [[P.languages + ' languages', P.sets.toLocaleString('en-US'), 'sets'], [P.gold_languages + ' languages', String(P.gold_sets), 'gold sets'],
      [(P.languages - P.gold_languages) + ' more languages', P.silver_sets.toLocaleString('en-US'), 'silver sets']];

    // where a mark stands at each step: [x, y, direction x, direction y, half length, opacity, width]
    function target(m, s) {
      if (s >= 3 && m.gold) {
        var one = s === 4;
        return [COL_X + m.j * PITCH, ROW_Y + m.row * ROW_H, 0, 1, one && m === chosen ? 13 : 8, one ? (m === chosen ? 1 : 0.2) : 1, one && m === chosen ? 3 : 1.9];
      }
      var cs = Math.cos(m.t), sn = Math.sin(m.t), a;
      if (m.gold) a = s === 2 ? 0.3 : 1;
      else a = s === 0 ? 0.42 : s === 1 ? 0.07 : s === 2 ? (m.extra ? 0.75 : 0.3) : 0;
      return [C + m.r * cs, C + m.r * sn, cs, sn, m.gold ? (s === 1 ? 5.4 : 4.2) : 3.2, a, m.gold ? 1.7 : 1];
    }
    marks.forEach(function (m) { m.cur = target(m, 0); m.from = m.cur; m.to = m.cur; });
    var ringA = { cur: 1, from: 1, to: 1 }, t0 = 0, raf = 0, colours = {}, W = 0, dpr = 1;
    function readColours() {
      var cs = getComputedStyle(document.documentElement);
      colours.gold = cs.getPropertyValue('--J').trim(); colours.silver = cs.getPropertyValue('--ink-3').trim(); colours.rule = cs.getPropertyValue('--rule').trim();
    }
    function size() { W = canvas.clientWidth; dpr = window.devicePixelRatio || 1; canvas.width = Math.round(W * dpr); canvas.height = Math.round(W * dpr); }
    function draw() {
      var k = W * dpr / 480;
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 480, 480); ctx.lineCap = 'round';
      if (ringA.cur > 0.01) {
        ctx.strokeStyle = colours.rule; ctx.lineWidth = 1; ctx.globalAlpha = ringA.cur;
        order.forEach(function (_, i) { ctx.beginPath(); ctx.arc(C, C, R0 + i * dr, 0, Math.PI * 2); ctx.stroke(); });
      }
      // one path per colour and opacity level, not one stroke per mark
      var buckets = {};
      marks.forEach(function (m) {
        var c = m.cur; if (c[5] < 0.02) return;
        var key = (m.gold ? 'g' : 's') + Math.round(c[5] * 10) + (c[6] > 2.4 ? 'w' : '');
        (buckets[key] || (buckets[key] = [])).push(c);
      });
      Object.keys(buckets).forEach(function (key) {
        var list = buckets[key];
        ctx.strokeStyle = key.charAt(0) === 'g' ? colours.gold : colours.silver;
        ctx.globalAlpha = Math.min(1, parseInt(key.slice(1), 10) / 10); ctx.lineWidth = list[0][6];
        ctx.beginPath();
        for (var i = 0; i < list.length; i++) { var c = list[i]; ctx.moveTo(c[0] - c[2] * c[4], c[1] - c[3] * c[4]); ctx.lineTo(c[0] + c[2] * c[4], c[1] + c[3] * c[4]); }
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    }
    function frame(ts) {
      if (!t0) t0 = ts;
      var t = ts - t0, done = true;
      for (var i = 0; i < marks.length; i++) {
        var m = marks[i], p = Math.max(0, Math.min(1, (t - m.delay) / 900)); if (p < 1) done = false;
        p = p * p * (3 - 2 * p);
        var c = m.cur = m.cur === m.from || m.cur === m.to ? m.from.slice() : m.cur;
        for (var q = 0; q < 7; q++) c[q] = m.from[q] + (m.to[q] - m.from[q]) * p;
      }
      var pr = Math.min(1, t / 700); ringA.cur = ringA.from + (ringA.to - ringA.from) * pr;
      draw();
      if (!done) raf = requestAnimationFrame(frame);
    }
    function set(s) {
      step = s; fig.setAttribute('data-step', s);
      var c = CENTER[Math.min(s, 2)]; center.sub.textContent = c[0]; center.num.textContent = c[1]; center.lab.textContent = c[2];
      marks.forEach(function (m) { m.from = m.cur.slice(); m.to = target(m, s); m.cur = m.from; });
      ringA.from = ringA.cur; ringA.to = s >= 3 ? 0 : s === 0 ? 1 : 0.7;
      cancelAnimationFrame(raf);
      if (reduceMotion) { marks.forEach(function (m) { m.cur = m.to; }); ringA.cur = ringA.to; draw(); }
      else { t0 = 0; raf = requestAnimationFrame(frame); }
    }
    readColours(); size(); draw();
    window.addEventListener('resize', function () { size(); draw(); });
    new MutationObserver(function () { readColours(); draw(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { readColours(); draw(); });
    return set;
  })();

  /* ---------------- what each step of each chapter shows ---------------- */
  function pane(name) {
    var host = document.getElementById('pretext-stage');
    if (!host) return;
    host.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-name') === name); });
  }
  var modelIndex = {}; D.models.forEach(function (m, i) { modelIndex[m.id] = i; });
  var FIELD = { cond: 'T', view: 'matrix', arr: 'broken', measure: 'mis', rows: null, unlock: false };
  function field(o) { var s = {}, k; for (k in FIELD) s[k] = FIELD[k]; for (k in o) s[k] = o[k]; if (A.field) A.field(s); }
  var SCREEN = { ranked: true, cut: true, by: 'T', k: 67, on: F ? F.screeners : [], unlock: false };
  function screen(o) { var s = {}, k; for (k in SCREEN) s[k] = SCREEN[k]; for (k in o) s[k] = o[k]; if (A.screen) A.screen(s); }
  var SCRIPT = {
    library: [0, 1, 2, 3, 4].map(function (s) { return function () { library(s); }; }),
    sets: ['A', 'T', 'P', 'J', 'S'].map(function (c) { return function () { if (A.board) A.board({ set: F.board[0].set, code: c, unlock: false }); }; })
      .concat([function () { if (A.board) A.board({ unlock: true }); }]),
    pressure: [
      function () { field({ cond: 'A' }); },
      function () { field({ cond: 'T' }); },
      function () { field({ cond: 'P' }); },
      function () { field({ cond: 'S' }); },
      function () { field({ rows: F.frontier }); },
      function () { field({ view: 'list', rows: ['gpt-oss-120b', 'gemma-4-31b-it'] }); },
      function () { field({ view: 'list', arr: 'class' }); },
      function () { field({ unlock: true }); }
    ],
    pretext: [
      function () { pane('split'); },
      function () { pane('ladder'); if (A.ladder) A.ladder('jref'); },
      function () { pane('ladder'); if (A.ladder) A.ladder('jmis'); },
      function () { pane('fate'); if (A.fate) A.fate('T'); },
      function () { pane('fate'); if (A.fate) A.fate('J'); },
      function () { pane('ladder'); if (A.ladder) A.ladder('href'); }
    ],
    behaviours: [
      function () { if (A.beh) A.beh({ mode: 'family', describe: 6 }); },
      function () { if (A.beh) A.beh({ mode: 'group', k: 6 }); },
      function () { if (A.beh) A.beh({ mode: 'group', k: 2 }); },
      function () { if (A.beh) A.beh({ mode: 'model', m: modelIndex['gemma-4-12b-it'] }); }
    ],
    screening: [
      function () { screen({ ranked: false, cut: false }); },
      function () { screen({ cut: false }); },
      function () { screen({}); },
      function () { screen({ by: 'A' }); },
      function () { screen({ unlock: true }); }
    ]
  };

  /* ---------------- the scrolly engine ---------------- */
  // On a wide screen the step nearest the middle of the window is the current one. On a narrow one the steps are
  // turned with two buttons, and the figure sits under the text.
  document.querySelectorAll('[data-scrolly]').forEach(function (section) {
    var script = SCRIPT[section.getAttribute('data-scrolly')] || [];
    var steps = Array.prototype.slice.call(section.querySelectorAll('.step')), cur = -1;
    steps.forEach(function (st, i) {
      var d = el('div', { class: 'dashes', 'aria-hidden': 'true' }, null);
      steps.forEach(function (_, k) { el('i', { class: k === i ? 'on' : '' }, d); });
      var card = st.querySelector('.card'); card.insertBefore(d, card.firstChild);
    });
    var stepper = el('div', { class: 'stepper' }, section.querySelector('.story-steps'));
    var prev = el('button', { type: 'button', 'aria-label': 'Previous step', text: '←' }, stepper);
    var next = el('button', { type: 'button', 'aria-label': 'Next step', text: '→' }, stepper);
    function set(i) {
      i = Math.max(0, Math.min(steps.length - 1, i));
      if (i === cur) return;
      cur = i;
      steps.forEach(function (st, k) { st.classList.toggle('on', k === i); });
      section.setAttribute('data-step', i);
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      if (script[i]) script[i]();
    }
    prev.addEventListener('click', function () { set(cur - 1); });
    next.addEventListener('click', function () { set(cur + 1); });
    // the current step is the last one whose card has reached the middle of the window; read from the scroll
    // position, so a jump down the page lands on the right step as well
    var queued = false;
    function onScroll() {
      if (queued) return; queued = true;
      requestAnimationFrame(function () {
        queued = false;
        if (!desktop.matches) return;
        var r = section.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var mid = window.innerHeight * 0.56, i = 0;
        steps.forEach(function (st, k) { if (st.getBoundingClientRect().top < mid) i = k; });
        set(i);
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    set(0);
  });
  pane('split');
})();
