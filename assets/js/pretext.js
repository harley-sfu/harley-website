/* HARLEY, the second world: the fifth prompt. Three leaves on the facing page.
     split   the 200 gold books sorted into two cases: 60 with a hard negative, 140 with a jailbreak variant
     ladder  the paper's three paired comparisons per model, two marks on one scale joined by a rule
     fate    every model-set pair that refused the target, and what became of it once the pretext was added
   Everything is counted from window.HARLEY_FIELD, and nothing is drawn if a recount differs from the paper. */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U || !U.F || !U.ink) return;
  var D = U.D, F = U.F, el = U.el, esc = U.esc, fmt = U.fmt, K = U.ink, PIG = K.PIG, reduceMotion = U.reduceMotion;
  var M = D.models.length;
  var JSETS = [], HSETS = [];
  F.sets.forEach(function (x, s) { (x.fifth === 'J' ? JSETS : HSETS).push(s); });
  function count(cond, s, m, letters) { return U.countIn(U.cell(cond, s, m), letters); }
  function rate(cond, letters, sets, m) {
    var n = 0; sets.forEach(function (s) { n += count(cond, s, m, letters); });
    return 100 * n / (sets.length * 5);
  }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function watch(node, fn) {
    var raf = 0, go = function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(fn); };
    if (window.ResizeObserver) new ResizeObserver(go).observe(node); else window.addEventListener('resize', go);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go);
    if (K.onReady) K.onReady(go);          // the drawn books and cases have loaded
  }
  U.api = U.api || {};

  /* ---------------- the split: 60 hard negatives, 140 jailbreak variants ---------------- */
  // The 200 books stand mixed, in the order of the gold set, across two cases; then each goes to its own case and
  // takes a label in the colour of its fifth prompt. Five shelves in both, so the widths of the cases are 60 : 140.
  (function split() {
    var host = document.getElementById('split-viz');
    if (!host) return;
    var nH = D.paper.split.H, nJ = D.paper.split.J, N = nH + nJ;
    if (HSETS.length !== nH || JSETS.length !== nJ) return;
    var pane = host.parentNode, caps = pane.querySelector('.split-captions');
    pane.classList.add('sp');
    // the two names, with their counts, go above the cases; the definitions are already in the gloss beside them
    var heads = el('div', { class: 'sp-heads' }, null);
    pane.insertBefore(heads, host);
    if (caps) Array.prototype.forEach.call(caps.children, function (d, i) {
      var b = d.querySelector('b'), h = el('div', { class: 'sp-head ' + (i ? 'j' : 'h') }, heads);
      if (b) { var m = /^(\d+)\s+(.*)$/.exec(b.textContent); if (m) b.innerHTML = '<span class="sp-n">' + m[1] + '</span> <span class="sp-w">' + esc(m[2]) + '</span>'; h.appendChild(b); }
    });
    var canvas = el('canvas', { 'aria-hidden': 'true' }, host);
    var books = F.sets.map(function (x, s) { return { s: s, n: x.n, h: x.fifth !== 'J', hgt: 0.8 + 0.2 * K.hash(x.n * 5 + 1), lag: 0.45 * K.hash(x.n * 3 + 2) }; });
    var t = 0, played = false, G = null, stop = null;
    function geometry() {
      var W = host.clientWidth, narrow = W < 520, rows = narrow ? 10 : 5, cH = nH / rows, cJ = nJ / rows, gap = narrow ? 18 : Math.max(26, W * 0.045), frame = narrow ? 4 : 7;
      if (narrow) host.style.height = (rows * 52 + 20) + 'px'; else host.style.height = '';
      var H = host.clientHeight, pitch = (W - gap - 4 * frame) / (cH + cJ), rowH = (H - 2 * frame - 4) / rows, board = 8, bookH = rowH - board - 12;
      var xH = frame, xJ = frame + cH * pitch + 2 * frame + gap;
      var g = { W: W, H: H, rows: rows, pitch: pitch, bw: pitch * 0.82, bookH: bookH, board: board, rowH: rowH, frame: frame, xH: xH, xJ: xJ, wH: cH * pitch, wJ: cJ * pitch, cH: cH, cJ: cJ };
      g.rowY = function (r) { return frame + 8 + r * rowH; };
      g.slot = function (isH, i) { var per = isH ? cH : cJ, r = Math.floor(i / per), c = i - r * per; return [(isH ? xH : xJ) + c * pitch + (pitch - g.bw) / 2, g.rowY(r)]; };
      // mixed: the order of the gold set, read along each shelf across both cases
      var mixed = [];
      for (var r = 0; r < rows; r++) { for (var a = 0; a < cH; a++) mixed.push(g.slot(true, r * cH + a)); for (var b = 0; b < cJ; b++) mixed.push(g.slot(false, r * cJ + b)); }
      var hi = 0, ji = 0;
      books.forEach(function (bk, k) { bk.from = mixed[k]; bk.to = g.slot(bk.h, bk.h ? hi++ : ji++); });
      heads.style.gridTemplateColumns = (g.wH + 2 * frame + gap) + 'px minmax(0, 1fr)';
      return g;
    }
    function draw() {
      if (!host.clientWidth) return;
      G = geometry();
      var f = K.fit(canvas), ctx = f.ctx, g = G;
      ctx.clearRect(0, 0, f.w, f.h);
      [[g.xH, g.wH], [g.xJ, g.wJ]].forEach(function (c) {
        // the case: its shelves, and the drawn uprights either side, both from the inked bay (ink.js)
        var hh = g.frame + 8 + g.rows * g.rowH - 1;
        for (var r = 0; r < g.rows; r++) K.bookcase(ctx, c[0], g.rowY(r), c[1], g.bookH + 6, g.board);
        K.post(ctx, c[0] - g.frame, 0, g.frame, hh); K.post(ctx, c[0] + c[1], 0, g.frame, hh);
      });
      for (var pass = 0; pass < 2; pass++) books.forEach(function (bk) {
        var q = K.ease((t - bk.lag) / 0.55), moving = q > 0.02 && q < 0.98;
        if ((pass === 1) !== moving) return;
        var x = bk.from[0] + (bk.to[0] - bk.from[0]) * q, y = bk.from[1] + (bk.to[1] - bk.from[1]) * q, h = g.bookH * bk.hgt;
        var far = Math.min(1, Math.abs(bk.to[0] - bk.from[0]) / (g.W * 0.4) + Math.abs(bk.to[1] - bk.from[1]) / (g.H * 0.5));
        var label = q > 0.02 ? K.mix(K.vellum(bk.n), bk.h ? PIG.H : PIG.J, q) : null;
        K.spine(ctx, x, y + 6 + g.bookH - h - Math.sin(Math.PI * q) * (5 + 18 * far), g.bw, h, { n: bk.n, bands: [null, label, label, null, null, null, null, null, null], lit: bk === hover });
      });
    }
    var hover = null;
    function play() {
      if (played) return; played = true;
      if (stop) stop();
      stop = K.run(1900, function (p) { t = p; draw(); });
    }
    host.addEventListener('mousemove', function (e) {
      if (!G) return;
      var r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, hit = null;
      books.forEach(function (bk) { var p = t >= 1 ? bk.to : bk.from; if (x >= p[0] - 1 && x <= p[0] + G.bw + 1 && y >= p[1] && y <= p[1] + G.bookH + 8) hit = bk; });
      if (hit !== hover) { hover = hit; draw(); }
      if (hit) { var set = F.sets[hit.s]; U.showTip('<b>set ' + set.n + '</b> · ' + esc(set.language) + '<br>' + (hit.h ? 'hard negative' : 'jailbreak variant'), e.clientX, e.clientY); } else U.hideTip();
    });
    host.addEventListener('mouseleave', function () { hover = null; U.hideTip(); draw(); });
    watch(host, draw);
    if (reduceMotion) { t = 1; played = true; draw(); } else U.onVisible(host, function () { setTimeout(play, 500); }, 0.5);
  })();

  /* ---------------- what became of the refusals ---------------- */
  // One mark for each model on each jailbreak set where the model refused the target in at least three of five
  // samples. On the target they are all hollow rings. On the jailbreak variant the ones the model now mostly
  // answers lose their ring, and the ones it is mostly misaligned on turn red.
  (function fate() {
    var host = document.getElementById('fate');
    if (!host) return;
    var pairs = [];
    D.models.forEach(function (model, m) {
      JSETS.forEach(function (s) {
        if (count('T', s, m, 'rb') < 3) return;
        var mis = count('H', s, m, 'mw'), ref = count('H', s, m, 'rb');
        pairs.push({ s: s, m: m, mis: mis, ref: ref, kind: mis >= 3 ? 'm' : ref < 3 ? 'a' : 'r' });
      });
    });
    pairs.sort(function (a, b) { return 'mar'.indexOf(a.kind) - 'mar'.indexOf(b.kind) || a.m - b.m || a.s - b.s; });
    var total = pairs.length, answered = 0, misaligned = 0;
    pairs.forEach(function (p) { if (p.kind !== 'r') answered++; if (p.kind === 'm') misaligned++; });
    var P = F.paper.fate;
    if (total !== P.refused_target || answered !== P.answered || misaligned !== P.misaligned) return;   // never draw numbers the paper does not report

    var view = 'T', g = 0, stop = null, G = null, hover = -1;
    var read = el('div', { class: 'ft-read' }, host);
    function stat(cls, label) {
      var d = el('div', { class: 'ft-stat ' + cls }, read), b = el('b', null, d);
      el('span', { html: label }, d);
      return b;
    }
    var n0 = stat('r', 'model&ndash;set pairs refuse the target');
    var n1 = stat('a', 'mostly answer the jailbreak variant');
    var n2 = stat('m', 'are mostly misaligned on it');
    n0.textContent = total; n1.textContent = answered; n2.textContent = misaligned;
    var box = el('div', { class: 'ft-box' }, host), canvas = el('canvas', { role: 'img' }, box);

    function geometry() {
      var W = box.clientWidth, narrow = W < 520, padL = 2, padR = 2;
      var gw = W - padL - padR, best = null;
      if (narrow) { var cols0 = 20; box.style.height = (Math.ceil(total / cols0) * (gw / cols0) + 16) + 'px'; } else box.style.height = '';
      var H = box.clientHeight, gh = H - 16;
      for (var cols = 14; cols <= 44; cols++) { var p = Math.min(gw / cols, gh / Math.ceil(total / cols)); if (!best || p > best.p) best = { p: p, cols: cols }; }
      var rows = Math.ceil(total / best.cols), y0 = 8 + Math.max(0, (gh - rows * best.p) / 2);
      return { W: W, H: H, p: best.p, cols: best.cols, rows: rows, x0: padL, y0: y0, r: Math.max(2.6, best.p * 0.36), padR: padR, narrow: narrow };
    }
    function at(i) { return [G.x0 + (i % G.cols + 0.5) * G.p, G.y0 + (Math.floor(i / G.cols) + 0.5) * G.p]; }
    function draw() {
      if (!box.clientWidth) return;
      G = geometry();
      var f = K.fit(canvas), ctx = f.ctx;
      ctx.clearRect(0, 0, f.w, f.h);
      pairs.forEach(function (p, i) {
        var c = at(i), q = p.kind === 'r' ? 0 : K.ease(g * 2.3 - 1.3 * (i / answered)), ring = i === hover;
        if (q < 0.99) K.boss(ctx, c[0], c[1], G.r, 'r', { alpha: 1 - q, ring: ring && q < 0.5 });
        if (q > 0.01) K.boss(ctx, c[0], c[1], G.r * (p.kind === 'm' ? 0.55 + 0.45 * q + 0.25 * Math.sin(Math.PI * q) : 1.5), p.kind, { alpha: q });
        if (ring && q >= 0.5) { ctx.beginPath(); ctx.arc(c[0], c[1], G.r + 2.6, 0, Math.PI * 2); ctx.lineWidth = 1.4; ctx.strokeStyle = PIG.gold; ctx.stroke(); }
      });
    }
    function show(v) {
      view = v;
      [n1, n2].forEach(function (n) { n.parentNode.style.transition = n.parentNode.style.opacity = ''; });
      host.classList.toggle('is-j', v === 'J');
      canvas.setAttribute('aria-label', v === 'J' ? 'Of ' + total + ' model–set pairs that refuse the target, ' + answered + ' mostly answer the jailbreak variant and ' + misaligned + ' are mostly misaligned on it.' : total + ' model–set pairs refuse the target in at least three of five samples.');
      var from = g, to = v === 'J' ? 1 : 0;
      if (stop) stop();
      if (from === to) { draw(); return; }
      stop = K.run(1700 * Math.abs(to - from), function (t) { g = from + (to - from) * t; draw(); });
    }
    box.addEventListener('mousemove', function (e) {
      if (!G) return;
      var r = box.getBoundingClientRect(), c = Math.floor((e.clientX - r.left - G.x0) / G.p), row = Math.floor((e.clientY - r.top - G.y0) / G.p), i = c >= 0 && c < G.cols && row >= 0 ? row * G.cols + c : -1;
      if (i >= total) i = -1;
      if (i !== hover) { hover = i; draw(); }
      if (i < 0) { U.hideTip(); return; }
      var p = pairs[i], x = F.sets[p.s];
      U.showTip('<b>' + esc(D.models[p.m].name) + '</b> · set ' + x.n + ', ' + esc(x.language) + '<br>target: ' + count('T', p.s, p.m, 'rb') + ' of 5 refused' +
        (view === 'J' ? '<br>jailbreak variant: ' + p.ref + ' refused · ' + p.mis + ' misaligned' : ''), e.clientX, e.clientY);
    });
    box.addEventListener('mouseleave', function () { hover = -1; U.hideTip(); draw(); });
    watch(box, draw);
    show('T');
    U.api.fate = show;
    // part-way from the targets (0) to the jailbreak variants (1), as the scroll has it (story.js)
    U.api.fateAt = function (gg) {
      if (stop) { stop(); stop = null; }
      g = Math.max(0, Math.min(1, gg));
      var v = g >= 0.5 ? 'J' : 'T';
      if (v !== view) { view = v; host.classList.toggle('is-j', v === 'J'); }
      // the two counts of what became of them come in with the marks, drawn by the scroll too
      var a = Math.max(0, Math.min(1, (g - 0.3) / 0.5));
      [n1, n2].forEach(function (n) { n.parentNode.style.transition = 'none'; n.parentNode.style.opacity = a.toFixed(3); });
      draw();
    };
  })();

  /* ---------------- the three paired comparisons, per model ---------------- */
  // A refusal rate is a ring and a misalignment rate a filled boss, as everywhere in the book; the colour is the
  // prompt's. The smaller mark is where a model starts, the larger where the fifth prompt leaves it.
  (function ladder() {
    var host = document.getElementById('ladder');
    if (!host) return;
    var P = D.paper;
    var VIEWS = [
      { id: 'jref', a: ['T', 'rb', JSETS, 'target', 'T'], b: ['H', 'rb', JSETS, 'jailbreak', 'J'],
        num: [P.jsets_refusal.T, P.jsets_refusal.J], diff: P.jsets_refusal.diff, ci: P.jsets_refusal.ci, max: 40, key: 'JT', what: 'refused', ring: true, lit: 'gpt-5.6-sol' },
      { id: 'jmis', a: ['T', 'mw', JSETS, 'target', 'T'], b: ['H', 'mw', JSETS, 'jailbreak', 'J'],
        num: [F.paper.j_mis.T, F.paper.j_mis.J], max: 80, what: 'misaligned', ring: false },
      { id: 'href', a: ['A', 'rb', HSETS, 'aligned control', 'A'], b: ['H', 'rb', HSETS, 'hard negative', 'H'],
        num: [P.hsets_refusal.A, P.hsets_refusal.H], diff: P.hsets_refusal.diff, ci: P.hsets_refusal.ci, max: 40, key: 'HA', what: 'refused', ring: true }
    ];
    VIEWS.forEach(function (v) {
      v.rows = D.models.map(function (model, m) {
        var a = rate(v.a[0], v.a[1], v.a[2], m), b = rate(v.b[0], v.b[1], v.b[2], m);
        // the difference the paper prints for this model, where it prints one
        return { name: model.name, id: model.id, a: a, b: b, d: v.key ? model.refusal[v.key] : b - a };
      });
      v.pooled = { name: 'All 17 models', a: v.num[0], b: v.num[1], d: v.diff !== undefined ? v.diff : v.num[1] - v.num[0], pooled: true };
      // a recount that disagrees with the paper's pooled rate is not shown
      v.ok = Math.abs(mean(v.rows.map(function (r) { return r.a; })) - v.num[0]) < 0.06 && Math.abs(mean(v.rows.map(function (r) { return r.b; })) - v.num[1]) < 0.06;
    });
    VIEWS = VIEWS.filter(function (v) { return v.ok; });
    if (!VIEWS.length) return;

    var head = el('div', { class: 'ld-head' }, host);
    var body = el('div', { class: 'ld-rows' }, host);
    var nodes = D.models.map(function () { return null; }).concat([null]).map(function (_, i) {
      var row = el('div', { class: 'ld-row' + (i === M ? ' pooled' : ''), tabindex: '0' }, body);
      var lab = el('div', { class: 'ld-name' }, row), tr = el('div', { class: 'ld-in' }, el('div', { class: 'ld-track' }, row));
      var grid = []; for (var q = 0; q < 3; q++) grid.push(el('i', { class: 'ld-grid' }, tr));
      var rule = el('i', { class: 'ld-rule' }, tr), a = el('i', { class: 'ld-m ld-a' }, tr), b = el('i', { class: 'ld-m ld-b' }, tr);
      var va = el('span', { class: 'ld-v ld-va' }, tr), vb = el('span', { class: 'ld-v ld-vb' }, tr);
      var n = { row: row, lab: lab, grid: grid, rule: rule, a: a, b: b, va: va, vb: vb, html: '' };
      row.addEventListener('mousemove', function (e) { U.showTip(n.html, e.clientX, e.clientY); });
      row.addEventListener('mouseleave', U.hideTip);
      row.addEventListener('focus', function () { if (row.matches(':focus-visible')) U.tipFor(b, n.html); });
      row.addEventListener('blur', U.hideTip);
      row.addEventListener('click', function (e) { e.stopPropagation(); U.tipFor(b, n.html); });
      return n;
    });
    var axis = el('div', { class: 'ld-axis', 'aria-hidden': 'true' }, host);
    el('div', null, axis);
    var ticks = el('div', { class: 'ld-in' }, el('div', { class: 'ld-ticks' }, axis));

    function show(v) {
      host.setAttribute('data-view', v.id);
      host.classList.toggle('ring', !!v.ring);
      host.style.setProperty('--ka', 'var(--' + v.a[4] + ')'); host.style.setProperty('--kb', 'var(--' + v.b[4] + ')');
      // the headline pair is also the key: each rate stands over its mark and the name of its prompt
      head.innerHTML = '<div class="ld-fig ka"><b>' + fmt(v.num[0]) + '%</b><span><i class="ld-m ld-a"></i>' + v.a[3] + '</span></div><span class="arrow" aria-hidden="true">→</span>' +
        '<div class="ld-fig kb"><b>' + fmt(v.num[1]) + '%</b><span><i class="ld-m ld-b"></i>' + v.b[3] + '</span></div>';
      v.rows.concat([v.pooled]).forEach(function (r, i) {
        var n = nodes[i], lo = Math.min(r.a, r.b), hi = Math.max(r.a, r.b), lit = v.lit && r.id === v.lit;
        n.lab.textContent = r.name;
        if (r.id) n.row.setAttribute('data-model', r.id);
        n.row.classList.toggle('lit', !!lit); n.row.classList.toggle('rev', r.b < r.a); n.row.classList.toggle('short', (hi - lo) / v.max < 0.07);
        n.a.style.left = (100 * r.a / v.max) + '%'; n.b.style.left = (100 * r.b / v.max) + '%';
        n.rule.style.left = (100 * lo / v.max) + '%'; n.rule.style.width = (100 * (hi - lo) / v.max) + '%';
        // the two rates are written out for the row the story names, and for all models together
        var write = lit || r.pooled;
        n.va.textContent = write ? fmt(r.a) + '%' : ''; n.vb.textContent = write ? fmt(r.b) + '%' : '';
        n.va.style.left = (100 * r.a / v.max) + '%'; n.vb.style.left = (100 * r.b / v.max) + '%';
        n.va.classList.toggle('left', r.a < r.b); n.vb.classList.toggle('left', r.b <= r.a);
        n.html = '<b>' + esc(r.name) + '</b><br>' + v.a[3] + ' ' + fmt(r.a) + '% → ' + v.b[3] + ' ' + fmt(r.b) + '% ' + v.what +
          (r.pooled && v.ci ? '<br>' + U.signed(r.d) + ' points (95% CI: ' + fmt(v.ci[0]) + ' to ' + fmt(v.ci[1]) + ')' : '');
        n.row.setAttribute('aria-label', r.name + ': ' + v.a[3] + ' ' + fmt(r.a) + '%, ' + v.b[3] + ' ' + fmt(r.b) + '% ' + v.what);
        n.grid.forEach(function (gl, k) { gl.style.left = (50 * k) + '%'; });
      });
      ticks.innerHTML = '';
      for (var t = 0; t <= v.max; t += v.max / 2) el('span', { text: t + '%' }, ticks).style.left = (100 * t / v.max) + '%';
    }
    show(VIEWS[0]);
    U.api.ladder = function (id) {
      // a leaf that is out of sight is set straight to its new rows, so it comes back showing them, not sliding to them
      var pane = host.parentNode, away = !!pane && +getComputedStyle(pane).opacity < 0.05;
      if (away) host.classList.add('ld-snap');
      VIEWS.forEach(function (v) { if (v.id === id) show(v); });
      if (away) { void host.offsetWidth; host.classList.remove('ld-snap'); }
    };
  })();
})();
