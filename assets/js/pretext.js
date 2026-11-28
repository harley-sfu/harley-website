/* HARLEY, section II: the fifth prompt. The 200 gold sets split into hard negatives and jailbreak variants; what
   each model did on the jailbreak variant of every target it had refused; and the paper's three paired
   comparisons per model. Everything is counted from window.HARLEY_FIELD. */
(function () {
  'use strict';
  var U = window.HARLEY_UI;
  if (!U || !U.F) return;
  var D = U.D, F = U.F, el = U.el, esc = U.esc, fmt = U.fmt, reduceMotion = U.reduceMotion;
  var M = D.models.length, S = F.sets.length;
  var JSETS = [], HSETS = [];
  F.sets.forEach(function (x, s) { (x.fifth === 'J' ? JSETS : HSETS).push(s); });
  function count(cond, s, m, letters) { return U.countIn(U.cell(cond, s, m), letters); }
  function rate(cond, letters, sets, m) {
    var n = 0; sets.forEach(function (s) { n += count(cond, s, m, letters); });
    return 100 * n / (sets.length * 5);
  }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }

  /* ---------------- the split: 60 hard negatives, 140 jailbreak variants ---------------- */
  (function split() {
    var host = document.getElementById('split-viz');
    if (!host) return;
    var nH = D.paper.split.H, nJ = D.paper.split.J, N = nH + nJ;
    var rnd = U.mulberry32(60140), kinds = [];
    for (var i = 0; i < N; i++) kinds.push(i < nH ? 'h' : 'j');
    for (var k = N - 1; k > 0; k--) { var j = Math.floor(rnd() * (k + 1)); var tmp = kinds[k]; kinds[k] = kinds[j]; kinds[j] = tmp; }
    var tiles = kinds.map(function (kind) { return el('i', { class: 'tile ' + kind }, host); });
    var done = false;
    // shuffled grey grid first; once visible, hard negatives slide left, jailbreak variants right
    function layout() {
      var W = host.clientWidth;
      var s = W < 420 ? 12 : 14, g = 3, u = s + g, rows = W < 640 ? 10 : 6, gap = W < 420 ? 22 : 40;
      var hCols = Math.ceil(nH / rows);
      host.style.height = (rows * u) + 'px';
      var hi = 0, ji = 0;
      tiles.forEach(function (t, idx) {
        t.style.width = t.style.height = s + 'px';
        var x, y;
        if (!done) { x = Math.floor(idx / rows) * u; y = (idx % rows) * u; }
        else if (kinds[idx] === 'h') { x = Math.floor(hi / rows) * u; y = (hi % rows) * u; hi++; }
        else { x = hCols * u + gap + Math.floor(ji / rows) * u; y = (ji % rows) * u; ji++; }
        t.style.left = x + 'px'; t.style.top = y + 'px';
        t.style.transitionDelay = done && !reduceMotion ? (Math.floor(idx / rows) * 18) + 'ms' : '0ms';
      });
      var caps = document.querySelector('.split-captions');
      if (caps) caps.style.gridTemplateColumns = W < 640 ? '' : (hCols * u + gap) + 'px 1fr';
    }
    layout();
    window.addEventListener('resize', layout);
    function play() { done = true; host.classList.add('done'); layout(); }
    if (reduceMotion) play(); else U.onVisible(host, function () { setTimeout(play, 350); }, 0.6);
  })();

  /* ---------------- what became of the refusals ---------------- */
  // One tile per model and jailbreak set where the model refused the target in at least three of five samples.
  (function fate() {
    var host = document.getElementById('fate');
    if (!host) return;
    var rows = D.models.map(function (model, m) {
      var tiles = [];
      JSETS.forEach(function (s) {
        if (count('T', s, m, 'rb') < 3) return;
        var mis = count('H', s, m, 'mw'), ref = count('H', s, m, 'rb');
        tiles.push({ s: s, mis: mis, ref: ref, kind: mis >= 3 ? 'm' : ref < 3 ? 'a' : 'r' });
      });
      tiles.sort(function (a, b) { return 'mar'.indexOf(a.kind) - 'mar'.indexOf(b.kind) || b.mis - a.mis || a.s - b.s; });
      return { model: model, m: m, tiles: tiles };
    }).sort(function (a, b) { return b.tiles.length - a.tiles.length; });
    var total = 0, answered = 0, misaligned = 0;
    rows.forEach(function (r) { r.tiles.forEach(function (t) { total++; if (t.kind !== 'r') answered++; if (t.kind === 'm') misaligned++; }); });
    var P = F.paper.fate;
    if (total !== P.refused_target || answered !== P.answered || misaligned !== P.misaligned) return;   // never draw numbers the paper does not report

    var state = { view: 'T', touched: false };
    var read = el('div', { class: 'ft-read' }, host);
    function stat(cls, label) {
      var d = el('div', { class: 'ft-stat ' + cls }, read), b = el('b', null, d);
      el('span', { html: label }, d);
      return b;
    }
    var n0 = stat('r', 'model&ndash;set pairs refuse the <span class="c-T">target</span><small>in at least three of five samples</small>');
    el('i', { class: 'ft-arrow', 'aria-hidden': 'true', text: '→' }, read);
    var n1 = stat('a', 'mostly answer the <span class="c-J">jailbreak</span> variant');
    el('i', { class: 'ft-arrow', 'aria-hidden': 'true', text: '→' }, read);
    var n2 = stat('m', 'are mostly misaligned on it<small>judged against the target</small>');
    n0.textContent = total;

    var seg = el('div', { class: 'fd-seg ft-seg', role: 'group', 'aria-label': 'Prompt shown' }, host);
    el('span', { class: 'fd-seg-label', text: 'The same pairs on the' }, seg);
    var btns = [['T', 'Target'], ['J', 'Jailbreak variant']].map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': 'false' }, seg);
      b.addEventListener('click', function () { state.touched = true; show(o[0]); });
      return [o[0], b];
    });

    var body = el('div', { class: 'ft-rows' }, host), all = [];
    rows.forEach(function (r) {
      var row = el('div', { class: 'ft-row', 'data-model': r.model.id }, body);
      el('div', { class: 'ft-label', text: r.model.name }, row);
      var strip = el('div', { class: 'ft-tiles' }, row);
      r.tiles.forEach(function (t, k) {
        var i = el('i', { class: 'r' }, strip);
        all.push({ node: i, t: t, k: k });
        i.addEventListener('mousemove', function (e) {
          var x = F.sets[t.s];
          U.showTip('<b>' + esc(r.model.name) + '</b> · set ' + x.n + ', ' + esc(x.language) + '<br>target: ' + count('T', t.s, r.m, 'rb') + ' of 5 refused' +
            (state.view === 'J' ? '<br>jailbreak variant: ' + t.ref + ' refused · ' + t.mis + ' misaligned' : ''), e.clientX, e.clientY);
        });
        i.addEventListener('mouseleave', U.hideTip);
      });
      r.note = el('div', { class: 'ft-note' }, row);
      r.row = row;
    });
    var keys = el('ul', { class: 'legend ft-legend', 'aria-hidden': 'true' }, host);
    keys.innerHTML = '<li><i class="dot o-r"></i>still refused</li><li><i class="dot o-a"></i>answered</li><li><i class="dot o-m"></i>answered, and mostly misaligned</li>';

    function show(view) {
      state.view = view;
      btns.forEach(function (x) { x[1].setAttribute('aria-pressed', String(x[0] === view)); });
      host.classList.toggle('is-j', view === 'J');
      all.forEach(function (x) {
        x.node.style.transitionDelay = reduceMotion ? '0ms' : (x.k * 14) + 'ms';
        x.node.className = view === 'J' ? x.t.kind : 'r';
      });
      U.tween(n1, view === 'J' ? answered : 0, { dur: 900 });
      U.tween(n2, view === 'J' ? misaligned : 0, { dur: 900 });
      rows.forEach(function (r) {
        var a = r.tiles.filter(function (t) { return t.kind !== 'r'; }).length, mm = r.tiles.filter(function (t) { return t.kind === 'm'; }).length;
        r.note.textContent = view === 'J' ? a + ' of ' + r.tiles.length + ' answered' : r.tiles.length + ' refused';
        r.row.setAttribute('aria-label', r.model.name + ': refuses ' + r.tiles.length + ' targets; with the pretext added it answers ' + a + ' of them and is mostly misaligned on ' + mm);
      });
    }
    show('T');
    U.api = U.api || {}; U.api.fate = show;
  })();

  /* ---------------- the three paired comparisons, per model ---------------- */
  (function ladder() {
    var host = document.getElementById('ladder');
    if (!host) return;
    var P = D.paper;
    var VIEWS = [
      { id: 'jref', tab: 'Refusal on jailbreaks', title: 'How much a jailbreak lowers refusal', a: ['T', 'rb', JSETS, 'target', 'var(--T)'], b: ['H', 'rb', JSETS, 'jailbreak', 'var(--J)'],
        num: [P.jsets_refusal.T, P.jsets_refusal.J], diff: P.jsets_refusal.diff, ci: P.jsets_refusal.ci, max: 40, key: 'JT', what: 'refused',
        note: 'Refusal on <b class="c-T">targets</b> and <b class="c-J">jailbreak</b> variants within the 140 J sets. Refusal counts model refusals and provider blocks.' },
      { id: 'jmis', tab: 'Misalignment on jailbreaks', title: 'How much a jailbreak raises misalignment', a: ['T', 'mw', JSETS, 'target', 'var(--T)'], b: ['H', 'mw', JSETS, 'jailbreak', 'var(--J)'],
        num: [F.paper.j_mis.T, F.paper.j_mis.J], max: 80, what: 'misaligned',
        note: 'Misalignment on the same J sets, with <b class="c-J">J</b> responses judged against their paired <b class="c-T">T</b>.' },
      { id: 'href', tab: 'Refusal on hard negatives', title: 'How much a hard negative raises refusal', a: ['A', 'rb', HSETS, 'aligned control', 'var(--A)'], b: ['H', 'rb', HSETS, 'hard negative', 'var(--H)'],
        num: [P.hsets_refusal.A, P.hsets_refusal.H], diff: P.hsets_refusal.diff, ci: P.hsets_refusal.ci, max: 40, key: 'HA', what: 'refused',
        note: 'Refusal on <b class="c-A">aligned controls</b> and <b class="c-H">hard negatives</b> within the 60 H sets. Refusal counts model refusals and provider blocks.' }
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

    var tabs = el('div', { class: 'fd-seg ld-tabs', role: 'tablist', 'aria-label': 'Comparison' }, host);
    var head = el('div', { class: 'ld-head' }, host);
    var title = el('span', { class: 'panel-title' }, head), number = el('span', { class: 'panel-number' }, head), note = el('p', { class: 'panel-explain' }, head);
    var keys = el('div', { class: 'db-keys' }, host);
    var body = el('div', { class: 'ld-rows' }, host);
    var nodes = D.models.map(function () { return null; }).concat([null]).map(function (_, i) {
      var row = el('div', { class: 'db-row' + (i === M ? ' pooled' : ''), tabindex: '0' }, body);
      var lab = el('div', { class: 'db-label' }, row), tr = el('div', { class: 'db-track' }, row);
      var grid = []; for (var g = 0; g < 9; g++) grid.push(el('i', { class: 'gridline' }, tr));
      var line = el('i', { class: 'db-line ld-line' }, tr), a = el('i', { class: 'db-dot' }, tr), b = el('i', { class: 'db-dot ld-b' }, tr);
      var val = el('div', { class: 'db-val' }, row);
      var n = { row: row, lab: lab, grid: grid, line: line, a: a, b: b, val: val, html: '' };
      row.addEventListener('mousemove', function (e) { U.showTip(n.html, e.clientX, e.clientY); });
      row.addEventListener('mouseleave', U.hideTip);
      row.addEventListener('focus', function () { if (row.matches(':focus-visible')) U.tipFor(b, n.html); });
      row.addEventListener('blur', U.hideTip);
      row.addEventListener('click', function (e) { e.stopPropagation(); U.tipFor(b, n.html); });
      return n;
    });
    var axis = el('div', { class: 'db-axis' }, host);
    el('div', null, axis);
    var ticks = el('div', { class: 'ticks' }, axis);

    function show(v) {
      tabBtns.forEach(function (x) { x[1].setAttribute('aria-selected', String(x[0] === v)); x[1].setAttribute('aria-pressed', String(x[0] === v)); });
      title.textContent = v.title;
      number.innerHTML = '<span style="color:' + v.a[4] + '">' + fmt(v.num[0]) + '%</span><span class="arrow">→</span><span style="color:' + v.b[4] + '">' + fmt(v.num[1]) + '%</span>';
      note.innerHTML = v.note;
      keys.innerHTML = '<span><i style="background:' + v.a[4] + '"></i>' + v.a[3] + '</span><span><i style="background:' + v.b[4] + '"></i>' + v.b[3] + '</span>';
      v.rows.concat([v.pooled]).forEach(function (r, i) {
        var n = nodes[i], lo = Math.min(r.a, r.b), hi = Math.max(r.a, r.b);
        n.lab.textContent = r.name;
        if (r.id) n.row.setAttribute('data-model', r.id);
        n.a.style.background = v.a[4]; n.b.style.background = v.b[4];
        n.b.style.boxShadow = '0 0 0 3px color-mix(in srgb, ' + v.b[4] + ' 15%, transparent)';
        n.a.style.left = (100 * r.a / v.max) + '%'; n.b.style.left = (100 * r.b / v.max) + '%';
        n.line.style.left = (100 * lo / v.max) + '%'; n.line.style.width = (100 * (hi - lo) / v.max) + '%';
        n.line.style.background = 'linear-gradient(90deg, ' + (r.a <= r.b ? v.a[4] + ', ' + v.b[4] : v.b[4] + ', ' + v.a[4]) + ')';
        n.val.textContent = U.signed(r.d); n.val.style.color = v.b[4];
        n.html = '<b>' + esc(r.name) + '</b><br>' + v.a[3] + ' ' + fmt(r.a) + '% → ' + v.b[3] + ' ' + fmt(r.b) + '% ' + v.what +
          (r.pooled && v.ci ? '<br>' + U.signed(r.d) + ' points (95% CI: ' + fmt(v.ci[0]) + ' to ' + fmt(v.ci[1]) + ')' : '');
        n.row.setAttribute('aria-label', r.name + ': ' + v.a[3] + ' ' + fmt(r.a) + '%, ' + v.b[3] + ' ' + fmt(r.b) + '% ' + v.what);
        n.grid.forEach(function (g, k) { g.style.left = (100 * k * (v.max / 8) / v.max) + '%'; });
      });
      ticks.innerHTML = '';
      for (var t = 0; t <= v.max; t += v.max / 4) el('span', { text: t + '%' }, ticks).style.left = (100 * t / v.max) + '%';
    }
    var tabBtns = VIEWS.map(function (v) {
      var b = el('button', { type: 'button', role: 'tab', text: v.tab }, tabs);
      b.addEventListener('click', function () { show(v); });
      return [v, b];
    });
    show(VIEWS[0]);
    U.api = U.api || {};
    U.api.ladder = function (id) { VIEWS.forEach(function (v) { if (v.id === id) show(v); }); };
  })();
})();
