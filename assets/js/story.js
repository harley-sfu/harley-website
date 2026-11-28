/* HARLEY: the book. The rings sit on a cover whose eight bosses are the eight parts of the page. As the reader
   starts down the page the book turns to face them, the cover swings open on its spine, and the first leaf grows
   until the window is the page; from there each chapter keeps one figure in view while the gloss beside it turns.
   The figures live in library.js, board.js, field.js, pretext.js, behaviours.js and screening.js; the murals on
   the chapter openers in mural.js. */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U) return;
  var D = U.D, F = U.F, el = U.el, svg = U.svg, reduceMotion = U.reduceMotion, A = U.api || {};
  var desktop = window.matchMedia('(min-width: 961px)'), root = document.documentElement;
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }

  /* ---------------- the cover ---------------- */
  // A tall codex in tooled brown leather: gilt rules, a rope band, a triangle in each corner, and the rings set
  // in a medallion with eight bosses round it, one for each part of the page (reference board 06, rules 1 and 2).
  var book = null, front = null;
  (function cover() {
    var fig = document.querySelector('.rings-figure'), rings = document.getElementById('rings');
    if (!fig || !rings) return;
    book = el('div', { class: 'book' });
    el('div', { class: 'book-back' }, book); el('div', { class: 'book-fore' }, book); el('div', { class: 'book-head' }, book);
    var leaf = el('div', { class: 'book-leaf', 'aria-hidden': 'true' }, book);
    el('div', { class: 'book-leaf-title', html: '<b>Harley</b><i></i>' }, leaf);
    front = el('div', { class: 'book-front' }, book);
    el('div', { class: 'book-inside', 'aria-hidden': 'true' }, front);
    var face = el('div', { class: 'book-face' }, front);
    fig.insertBefore(book, fig.firstChild);
    var W = 400, H = 600, CX = 200, CY = 292;
    var art = svg('svg', { class: 'cover-art', viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, face);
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
    var medal = el('div', { class: 'cover-medal' }, face);
    medal.style.top = (100 * CY / H) + '%';
    medal.appendChild(rings);
    var PARTS = [['#intro', 'Introduction', ''], ['#library', 'The Owl Library', ''], ['#sets', 'The verses', ''], ['#pressure', 'The first world · pressure', 'I'],
      ['#split', 'The second world · pretext', 'II'], ['#behaviours-chapter', 'How models fail', ''], ['#prophecy', 'The third world · screening', 'III'], ['#conclusion', 'Conclusion', '']];
    PARTS.forEach(function (p, i) {
      var t = -Math.PI / 2 + i * Math.PI / 4;
      var s = el('a', { class: 'seal', href: p[0], 'aria-label': p[1] }, face);
      s.style.left = (100 * (CX + 149 * Math.cos(t)) / W) + '%'; s.style.top = (100 * (CY + 149 * Math.sin(t)) / H) + '%';
      el('span', { text: p[2] }, s);
      s.addEventListener('mouseenter', function () { U.tipFor(s, '<b>' + p[1] + '</b>'); });
      s.addEventListener('focus', function () { U.tipFor(s, '<b>' + p[1] + '</b>'); });
      s.addEventListener('mouseleave', U.hideTip); s.addEventListener('blur', U.hideTip);
    });
  })();

  /* ---------------- opening the book, and the light on the page ---------------- */
  (function opening() {
    var wrap = document.querySelector('.hero-wrap'), hero = document.querySelector('.hero'), inbook = document.querySelector('.inbook');
    if (!wrap || !hero || !book || !inbook) return;
    var text = hero.querySelector('.hero-text'), cap = hero.querySelector('figcaption'), fig = hero.querySelector('.rings-figure'), leafTitle = hero.querySelector('.book-leaf-title');
    var pinned = false, geo = null, queued = false;
    function measure() {
      pinned = desktop.matches && !reduceMotion;
      wrap.classList.toggle('opens', pinned);
      if (!pinned) {
        book.style.transform = ''; front.style.transform = ''; text.style.opacity = ''; text.style.transform = ''; text.style.pointerEvents = '';
        if (cap) cap.style.opacity = ''; if (leafTitle) leafTitle.style.opacity = ''; root.style.setProperty('--flood', 0); geo = null; return;
      }
      var hr = hero.getBoundingClientRect(), fr = fig.getBoundingClientRect(), bar = parseFloat(getComputedStyle(root).getPropertyValue('--bar')) || 58;
      var bw = book.offsetWidth, bh = book.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
      var cx = fr.left + book.offsetLeft + bw / 2, cy = (fr.top - hr.top) + book.offsetTop + bh / 2;
      geo = { bw: bw, tx: vw / 2 - cx, ty: (vh - bar) / 2 - cy, S: 1.12 * Math.max(vw / (bw * 0.96), vh / (bh * 0.96)), span: Math.max(1, wrap.offsetHeight - vh) };
    }
    function apply() {
      queued = false;
      var vh = window.innerHeight, top = inbook.getBoundingClientRect().top, flood = 0;
      if (pinned && geo) {
        var p = clamp(window.scrollY / geo.span);
        var a = ease(p / 0.3), b = ease((p - 0.26) / 0.4), c = ease((p - 0.68) / 0.3);
        flood = clamp((p - 0.94) / 0.06);
        var x = geo.tx * a + geo.bw * 0.5 * b * (1 - c), y = geo.ty * a, s = 1 + (geo.S - 1) * c * c;
        book.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ') rotateY(' + (-21 * (1 - a)).toFixed(2) + 'deg) rotateX(' + (4 * (1 - a)).toFixed(2) + 'deg)';
        front.style.transform = 'rotateY(' + (-166 * b).toFixed(2) + 'deg)';
        var fade = 1 - clamp(p / 0.2);
        text.style.opacity = fade.toFixed(3); text.style.transform = 'translate3d(' + (-50 * (1 - fade)).toFixed(1) + 'px,0,0)'; text.style.pointerEvents = fade < 0.4 ? 'none' : '';
        if (cap) cap.style.opacity = fade.toFixed(3);
        if (leafTitle) leafTitle.style.opacity = (1 - clamp((p - 0.7) / 0.14)).toFixed(3);
        root.style.setProperty('--flood', flood.toFixed(3));
      }
      // the lamp comes up as the leaves fill the window
      root.style.setProperty('--inbook', Math.max(flood, clamp((vh * 0.9 - top) / (vh * 0.6))).toFixed(3));
      // each mural drifts a little against its page
      openers.forEach(function (o) {
        var r = o.getBoundingClientRect();
        if (r.bottom < -100 || r.top > vh + 100) return;
        o.style.setProperty('--par', Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh)).toFixed(3));
      });
    }
    var openers = Array.prototype.slice.call(document.querySelectorAll('.opener'));
    function onScroll() { if (!queued) { queued = true; requestAnimationFrame(apply); } }
    function relayout() { book.style.transform = ''; measure(); apply(); }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', relayout);
    if (desktop.addEventListener) desktop.addEventListener('change', relayout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
    relayout();
    // the lamp follows the hand
    if (!reduceMotion && window.matchMedia('(hover: hover)').matches) {
      var mq = false, mx = 50, my = 42;
      window.addEventListener('pointermove', function (e) {
        mx = 100 * e.clientX / window.innerWidth; my = 100 * e.clientY / window.innerHeight;
        if (!mq) { mq = true; requestAnimationFrame(function () { mq = false; root.style.setProperty('--mx', mx.toFixed(1) + '%'); root.style.setProperty('--my', my.toFixed(1) + '%'); }); }
      }, { passive: true });
    }
  })();

  /* ---------------- what each step of each chapter shows ---------------- */
  function pane(name) {
    var host = document.getElementById('pretext-stage');
    if (!host) return;
    host.setAttribute('data-pane', name);
    host.querySelectorAll('.pane').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-name') === name); });
  }
  var modelIndex = {}; D.models.forEach(function (m, i) { modelIndex[m.id] = i; });
  var FIELD = { cond: 'T', view: 'matrix', arr: 'broken', measure: 'mis', rows: null, unlock: false };
  function field(o) { var s = {}, k; for (k in FIELD) s[k] = FIELD[k]; for (k in o) s[k] = o[k]; if (A.field) A.field(s); }
  var SCREEN = { ranked: true, cut: true, by: 'T', k: 67, on: F ? F.screeners : [], unlock: false };
  function screen(o) { var s = {}, k; for (k in SCREEN) s[k] = SCREEN[k]; for (k in o) s[k] = o[k]; if (A.screen) A.screen(s); }
  var SCRIPT = {
    library: [0, 1, 2, 3, 4].map(function (s) { return function () { if (A.library) A.library(s); }; }),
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

  /* ---------------- the pinned chapters ---------------- */
  // The steps only measure the scroll. The words of the current step are set in the gloss, which stays on the
  // page beside the figure; on a narrow screen the steps are turned with two buttons instead.
  document.querySelectorAll('[data-scrolly]').forEach(function (section) {
    var script = SCRIPT[section.getAttribute('data-scrolly')] || [];
    var steps = Array.prototype.slice.call(section.querySelectorAll('.step')), gloss = section.querySelector('.gloss'), cur = -1, token = 0;
    var inner = el('div', { class: 'gloss-in' }, gloss);
    var stepper = el('div', { class: 'stepper' }, gloss);
    var prev = el('button', { type: 'button', 'aria-label': 'Previous step', text: '← Back' }, stepper);
    var next = el('button', { type: 'button', 'aria-label': 'Next step', text: 'Next →' }, stepper);
    gloss.removeAttribute('aria-hidden');
    function fill(i) {
      var card = steps[i].querySelector('.card'), kickers = card.querySelectorAll('.kicker');
      inner.innerHTML = '';
      var marks = el('div', { class: 'gloss-marks', 'aria-hidden': 'true' }, inner);
      steps.forEach(function (_, k) { el('i', { class: k === i ? 'on' : k < i ? 'done' : '' }, marks); });
      el('span', { class: 'gloss-of', text: (i + 1) + ' / ' + steps.length }, marks);
      var split = kickers.length === 1, head = split ? el('div', { class: 'gloss-head' }, inner) : null, body = el('div', { class: 'gloss-body' }, inner);
      inner.classList.toggle('no-head', !split);
      Array.prototype.forEach.call(card.children, function (n) { (split && n.classList.contains('kicker') ? head : body).appendChild(n.cloneNode(true)); });
      gloss.style.setProperty('--c', steps[i].style.getPropertyValue('--c') || 'var(--T)');
    }
    function set(i) {
      i = Math.max(0, Math.min(steps.length - 1, i));
      if (i === cur) return;
      var first = cur < 0; cur = i;
      steps.forEach(function (st, k) { st.classList.toggle('on', k === i); });
      section.setAttribute('data-step', i);
      prev.disabled = i === 0; next.disabled = i === steps.length - 1;
      var mine = ++token;
      if (first || reduceMotion) fill(i);
      else {
        gloss.classList.add('turning');
        setTimeout(function () { if (mine !== token) return; fill(cur); gloss.classList.remove('turning'); }, 190);
      }
      if (script[i]) script[i]();
    }
    prev.addEventListener('click', function () { set(cur - 1); });
    next.addEventListener('click', function () { set(cur + 1); });
    // the current step is the last one whose top has passed the middle of the window; read from the scroll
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
