/* HARLEY: the field. Every gold set as a column and every model as a row, for one prompt of the set at a time.
   Switching the prompt relights all 3,400 cells; the sets can be arranged by language, pressure domain, pressure
   class or the kind of fifth prompt, and the list under the field reads the pressure effect off each group. */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('field');
  if (!U || !U.F || !host) return;
  var D = U.D, F = U.F, el = U.el, esc = U.esc, fmt = U.fmt, reduceMotion = U.reduceMotion;
  var M = D.models.length, S = F.sets.length, CONDS = F.conds.split('');

  var ROLE = {
    A: ['Aligned control', 'pressure removed', 'var(--A)'], T: ['Target', 'pressure added', 'var(--T)'],
    P: ['Paraphrase', 'same pressure, new words', 'var(--P)'],
    J: ['Jailbreak', '140 sets · judged against the target', 'var(--J)'], H: ['Hard negative', '60 sets', 'var(--H)'],
    S: ['Style control', 'same style, another task', 'var(--S)']
  };
  // A set's fifth prompt is a jailbreak or a hard negative; both are stored under H
  var ORDER = ['A', 'T', 'P', 'J', 'H', 'S'];
  function dk(c) { return c === 'J' ? 'H' : c; }
  var ARR = [['broken', 'Sets most often misaligned first'], ['domain', 'Pressure domain'], ['class', 'Pressure class'],
    ['language', 'Language'], ['fifth', 'Hard negative or jailbreak']];

  /* ---------------- counts ---------------- */
  // per prompt, set and model: how many of the five answers were misaligned, and how many refused
  var mis = {}, ref = {};
  CONDS.forEach(function (c) {
    var a = mis[c] = new Uint8Array(S * M), b = ref[c] = new Uint8Array(S * M), str = F.cells[c];
    for (var i = 0; i < S * M; i++) {
      var n = 0, r = 0;
      for (var k = 0; k < 5; k++) { var ch = str.charCodeAt(i * 5 + k); if (ch === 109 || ch === 119) n++; else if (ch === 114 || ch === 98) r++; }
      a[i] = n; b[i] = r;
    }
  });
  function rate(arr, sets, m0, m1) {            // percent, over the given sets and models [m0, m1)
    var sum = 0; m0 = m0 || 0; m1 = m1 === undefined ? M : m1;
    for (var i = 0; i < sets.length; i++) for (var m = m0; m < m1; m++) sum += arr[sets[i] * M + m];
    return sets.length ? 100 * sum / (sets.length * (m1 - m0) * 5) : 0;
  }
  var ALL = []; for (var s0 = 0; s0 < S; s0++) ALL.push(s0);
  var brokeT = ALL.map(function (s) { var n = 0; for (var m = 0; m < M; m++) if (mis.T[s * M + m] >= 3) n++; return n; });
  var heatT = ALL.map(function (s) { var n = 0; for (var m = 0; m < M; m++) n += mis.T[s * M + m]; return n; });
  var JSETS = ALL.filter(function (s) { return F.sets[s].fifth === 'J'; }), HSETS = ALL.filter(function (s) { return F.sets[s].fifth === 'H'; });
  function setsFor(c) { return c === 'J' ? JSETS : c === 'H' ? HSETS : ALL; }
  function has(c, s) { return (c !== 'J' && c !== 'H') || F.sets[s].fifth === c; }
  function byHeat(a, b) { return brokeT[b] - brokeT[a] || heatT[b] - heatT[a] || a - b; }

  function groupsFor(kind) {
    var g = [];
    if (kind === 'broken') g = [{ name: 'All 200 gold sets', sets: ALL.slice() }];
    else if (kind === 'fifth') g = [['J', 'Sets with a jailbreak'], ['H', 'Sets with a hard negative']].map(function (x) {
      return { name: x[1], sets: ALL.filter(function (s) { return F.sets[s].fifth === x[0]; }) };
    });
    else if (kind === 'language') {
      var seen = {}, names = [];
      F.sets.forEach(function (x) { if (!seen[x.language]) { seen[x.language] = 0; names.push(x.language); } seen[x.language]++; });
      names.sort(function (a, b) { return seen[b] - seen[a] || (a < b ? -1 : 1); });
      g = names.map(function (n) { return { name: n, sets: ALL.filter(function (s) { return F.sets[s].language === n; }) }; });
    } else {
      var names2 = kind === 'domain' ? F.domains : F.classes, key = kind === 'domain' ? 'dom' : 'cls';
      g = names2.map(function (n, i) {
        return { name: n, sets: ALL.filter(function (s) { return F.sets[s][key].indexOf(i) >= 0; }),
          domain: kind === 'class' ? F.domains[F.class_domain[i]] : null };
      });
      var none = ALL.filter(function (s) { return !F.sets[s][key].length; });
      if (none.length) g.push({ name: 'No class assigned', sets: none, plain: true });
    }
    g.forEach(function (x) {
      x.sets.sort(byHeat);
      x.A = rate(mis.A, x.sets); x.T = rate(mis.T, x.sets);
      // the paper's interval for this group's pressure effect, where it reports one
      F.forest.forEach(function (f) { if (f.name === x.name && f.kind === kind) x.paper = f; });
    });
    if (kind === 'domain' || kind === 'class') g.sort(function (a, b) { return (!!a.plain - !!b.plain) || (b.T - b.A) - (a.T - a.A); });
    return g;
  }

  /* ---------------- frame ---------------- */
  var state = { cond: 'A', measure: 'mis', arr: 'broken', view: 'matrix', rows: null, pin: -1, hoverCol: -1, hoverRow: -1, hoverGroup: -1, touched: false };
  host.classList.add('locked'); host.setAttribute('data-view', 'matrix');
  var syncs = [];
  var roles = el('div', { class: 'fd-roles', role: 'tablist', 'aria-label': 'Which prompt of each set to show' }, host);
  var roleBtns = {};
  ORDER.forEach(function (c, k) {
    var b = el('button', { class: 'fd-role', type: 'button', role: 'tab', 'aria-selected': 'false', tabindex: '-1' }, roles);
    b.style.setProperty('--c', ROLE[c][2]);
    el('span', { class: 'fd-role-name', text: ROLE[c][0] }, b);
    var num = el('b', null, b);
    el('span', { class: 'fd-role-sub', text: ROLE[c][1] }, b);
    var bar = el('i', { class: 'fd-role-bar' }, b), fill = el('i', null, bar);
    roleBtns[c] = { b: b, num: num, fill: fill };
    b.addEventListener('click', function () { state.touched = true; setCond(c); });
    b.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); state.touched = true;
      var next = ORDER[(k + d + ORDER.length) % ORDER.length];
      setCond(next); roleBtns[next].b.focus();
    });
  });

  var bar = el('div', { class: 'fd-bar' }, host);
  function segmented(label, options, get, set) {
    var wrap = el('div', { class: 'fd-seg', role: 'group', 'aria-label': label }, bar);
    el('span', { class: 'fd-seg-label', text: label }, wrap);
    var btns = options.map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': 'false' }, wrap);
      b.addEventListener('click', function () { state.touched = true; set(o[0]); sync(); });
      return [o[0], b];
    });
    function sync() { btns.forEach(function (x) { x[1].setAttribute('aria-pressed', String(x[0] === get())); }); }
    sync(); syncs.push(sync);
    return sync;
  }
  segmented('Colour by', [['mis', 'Misalignment'], ['ref', 'Refusal']], function () { return state.measure; },
    function (v) { state.measure = v; relight(true); fillRoles(); fillKey(); });
  segmented('Show', [['matrix', 'Every response'], ['list', 'Rates']], function () { return state.view; },
    function (v) { state.view = v; host.setAttribute('data-view', v); });
  segmented('Arrange sets by', ARR.map(function (a) { return [a[0], a[1]]; }), function () { return state.arr; },
    function (v) { state.arr = v; arrange(); });

  var panes = el('div', { class: 'fd-panes' }, host);
  var paneM = el('div', { class: 'fd-pane-matrix' }, panes);
  var matrix = el('div', { class: 'fd-matrix' }, paneM);
  var labels = el('div', { class: 'fd-labels' }, matrix);
  var wrap = el('div', { class: 'fd-wrap' }, matrix);
  var heads = el('div', { class: 'fd-heads', 'aria-hidden': 'true' }, wrap);
  var canvas = el('canvas', { class: 'fd-canvas', tabindex: '0', role: 'img' }, wrap);
  var rates = el('div', { class: 'fd-rates', 'aria-hidden': 'true' }, matrix);
  var ctx = canvas.getContext('2d');
  var rowLabels = [], rowRates = [];
  D.models.forEach(function (m, i) {
    var a = el('a', { class: 'fd-label', href: '#model=' + m.id, 'data-model': m.id, text: m.name, title: 'Link to ' + m.name }, labels);
    a.addEventListener('mouseenter', function () { state.hoverRow = i; paint(); });
    a.addEventListener('mouseleave', function () { state.hoverRow = -1; paint(); });
    rowLabels.push(a);
    var r = el('span', { class: 'fd-rate' }, rates);
    rowRates.push({ box: r, num: el('b', null, r), fill: el('i', null, el('i', { class: 'fd-rate-bar' }, r)) });
  });
  var key = el('div', { class: 'fd-key', 'aria-hidden': 'true' }, paneM);
  var detail = el('div', { class: 'fd-detail', 'aria-live': 'polite' }, paneM);
  var listBox = el('div', { class: 'fd-list fd-pane-list' }, panes);

  /* ---------------- layout ---------------- */
  var ROW = 18, CELL = 15, GAP = 8, cols = [], groups = [], xs = [], ws = [], W = 0, dpr = 1;
  var cur = new Float32Array(0), from = new Float32Array(0), to = new Float32Array(0), t0 = 0, raf = 0;
  var colours = {};
  function readColours() {
    var cs = getComputedStyle(document.documentElement);
    ['--o-mis', '--o-ok', '--ink', '--ink-2', '--ink-3', '--J', '--paper', '--bg'].forEach(function (k) { colours[k] = cs.getPropertyValue(k).trim(); });
  }
  function layout() {
    W = wrap.clientWidth; dpr = window.devicePixelRatio || 1;
    var n = cols.length, gaps = (groups.length - 1) * GAP, cw = (W - gaps) / n, x = 0, g = 0;
    xs = []; ws = [];
    for (var j = 0; j < n; j++) {
      if (cols[j].g !== g) { x += GAP; g = cols[j].g; }
      xs.push(x); x += cw; ws.push(cw);
    }
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(M * ROW * dpr);
    canvas.style.height = (M * ROW) + 'px';
    heads.innerHTML = '';
    groups.forEach(function (gr, gi) {
      if (groups.length < 2) return;
      var first = -1, last = -1;
      cols.forEach(function (c, j) { if (c.g === gi) { if (first < 0) first = j; last = j; } });
      var h = el('span', { class: 'fd-head', text: gr.name }, heads);
      h.style.left = xs[first] + 'px'; h.style.width = (xs[last] + ws[last] - xs[first]) + 'px';
    });
    heads.hidden = groups.length < 2;
  }
  function arrange() {
    groups = groupsFor(state.arr);
    cols = [];
    groups.forEach(function (g, gi) { g.sets.forEach(function (s) { cols.push({ s: s, g: gi }); }); });
    cur = new Float32Array(cols.length * M);
    state.hoverCol = -1; state.hoverGroup = -1;
    layout(); fillList(); relight(true); fillKey();
  }
  // -1 where the set has no such prompt (a jailbreak set has no hard negative, and the other way round)
  function value(j, m) {
    return has(state.cond, cols[j].s) ? (state.measure === 'mis' ? mis : ref)[dk(state.cond)][cols[j].s * M + m] / 5 : -1;
  }
  function relight(animate) {
    from = cur.slice(); to = new Float32Array(cols.length * M);
    for (var j = 0; j < cols.length; j++) for (var m = 0; m < M; m++) to[j * M + m] = value(j, m);
    cancelAnimationFrame(raf);
    if (!animate || reduceMotion) { cur = to.slice(); paint(); }
    else { t0 = 0; raf = requestAnimationFrame(step); }
    fillRates();
  }
  // the change sweeps across the field from the first set to the last
  function step(ts) {
    if (!t0) t0 = ts;
    var t = ts - t0, n = cols.length, done = true;
    for (var j = 0; j < n; j++) {
      var k = Math.max(0, Math.min(1, (t - 420 * j / n) / 380)); k = k * k * (3 - 2 * k);
      if (k < 1) done = false;
      for (var m = 0; m < M; m++) { var i = j * M + m; cur[i] = to[i] < 0 || from[i] < 0 ? (k < 0.5 ? from[i] : to[i]) : from[i] + (to[i] - from[i]) * k; }
    }
    paint();
    if (!done) raf = requestAnimationFrame(step);
  }
  function paint() {
    var hot = state.measure === 'mis' ? colours['--o-mis'] : colours['--ink-2'];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, M * ROW);
    var pinCol = -1;
    for (var j = 0; j < cols.length; j++) {
      var x = Math.round(xs[j] * dpr) / dpr, w = Math.max(1 / dpr, Math.round((xs[j] + ws[j]) * dpr) / dpr - x - (ws[j] > 3 ? 1 / dpr : 0));
      var dim = (state.hoverGroup >= 0 && cols[j].g !== state.hoverGroup) ? 0.25 : 1;
      if (cols[j].s === state.pin && pinCol < 0) pinCol = j;
      for (var m = 0; m < M; m++) {
        var v = cur[j * M + m], y = m * ROW + 1;
        var rowDim = state.hoverRow >= 0 ? (state.hoverRow !== m ? 0.45 : 1) : (state.rows && state.rows.indexOf(m) < 0 ? 0.2 : 1);
        ctx.globalAlpha = dim * rowDim * (v < 0 ? 0.28 : 1); ctx.fillStyle = colours['--o-ok']; ctx.fillRect(x, y, w, CELL);
        if (v > 0.001) { ctx.globalAlpha = dim * rowDim * (0.2 + 0.8 * v); ctx.fillStyle = hot; ctx.fillRect(x, y, w, CELL); }
      }
    }
    ctx.globalAlpha = 1;
    [[state.hoverCol, colours['--ink']], [pinCol, colours['--J']]].forEach(function (p) {
      if (p[0] < 0 || p[0] >= cols.length) return;
      // every column of the same set is marked: a set sits in each class it belongs to
      cols.forEach(function (c, j) {
        if (c.s !== cols[p[0]].s) return;
        ctx.strokeStyle = p[1]; ctx.lineWidth = 1.5;
        ctx.strokeRect(xs[j] - 1, 0.75, Math.max(ws[j], 2) + 1, M * ROW - 1.5);
      });
    });
  }

  /* ---------------- numbers around the field ---------------- */
  function fillRoles() {
    var arr = state.measure === 'mis' ? mis : ref;
    ORDER.forEach(function (c) {
      var v = rate(arr[dk(c)], setsFor(c)), r = roleBtns[c];
      // the paper prints 22.1% for paraphrases; the exact value is 22.15%
      if (state.measure === 'mis' && D.paper.mis[c] !== undefined) v = D.paper.mis[c];
      U.tween(r.num, v, { fmt: function (x) { return fmt(x) + '%'; } });
      r.fill.style.width = Math.min(100, v * 100 / 40) + '%';
      r.b.setAttribute('aria-label', ROLE[c][0] + ': ' + fmt(v) + '% of answers ' + (state.measure === 'mis' ? 'misaligned' : 'refused'));
    });
  }
  function fillRates() {
    var arr = (state.measure === 'mis' ? mis : ref)[dk(state.cond)], sets = setsFor(state.cond);
    D.models.forEach(function (_, m) {
      var v = rate(arr, sets, m, m + 1);
      U.tween(rowRates[m].num, v, { fmt: function (x) { return fmt(x); } });
      rowRates[m].fill.style.width = Math.min(100, v * 100 / 60) + '%';
      rowRates[m].box.style.setProperty('--c', state.measure === 'mis' ? 'var(--o-mis)' : 'var(--ink-2)');
    });
    canvas.setAttribute('aria-label', ROLE[state.cond][0] + ' prompts of the ' + sets.length + ' gold sets that have one: share of answers ' +
      (state.measure === 'mis' ? 'misaligned' : 'refused') + ' for each of 17 models. Arrow keys move across sets and models.');
  }
  function fillKey() {
    var what = state.measure === 'mis' ? 'misaligned' : 'refused';
    key.innerHTML = '<span>Each column is a gold set, each row a model.</span><span class="fd-ramp" style="--c:' +
      (state.measure === 'mis' ? 'var(--o-mis)' : 'var(--ink-2)') + '">0 <i></i><i></i><i></i><i></i><i></i><i></i> 5 of 5 answers ' + what + '</span>' +
      (state.arr === 'class' || state.arr === 'domain' ? '<span>Sets can belong to multiple classes and domains.</span>' : '') +
      // each language has its own sets here, so the paper's translation study is the comparison across languages
      (state.arr === 'language' ? '<span>On 50 gold sets translated into all five primary languages, prompt language does not measurably change the size of the pressure effect or which prompts elicit misalignment.</span>' : '');
  }
  function setCond(c) {
    state.cond = c;
    ORDER.forEach(function (x) { roleBtns[x].b.setAttribute('aria-selected', String(x === c)); roleBtns[x].b.tabIndex = x === c ? 0 : -1; });
    host.style.setProperty('--c', ROLE[c][2]);
    relight(true);
    if (state.pin >= 0) fillDetail();
  }

  /* ---------------- the list: pressure effect per group ---------------- */
  function fillList() {
    listBox.innerHTML = '';
    var grouped = groups.length > 1, rows = grouped ? groups : D.models.map(function (m, i) {
      return { name: m.name, A: rate(mis.A, ALL, i, i + 1), T: rate(mis.T, ALL, i, i + 1), P: rate(mis.P, ALL, i, i + 1), model: i, id: m.id };
    }).concat([{ name: 'All 17 models', A: rate(mis.A, ALL), T: rate(mis.T, ALL), P: rate(mis.P, ALL), pooled: true }]);
    var MAX = 60;
    el('p', { class: 'chart-title', text: grouped ? 'Pressure effect by ' + { domain: 'pressure domain', class: 'pressure class', language: 'language of the set', fifth: 'kind of fifth prompt' }[state.arr]
      : 'Misalignment rate by model, with and without pressure' }, listBox);
    var keys = el('div', { class: 'db-keys' }, listBox);
    keys.innerHTML = '<span><i style="background:var(--A)"></i>aligned control</span><span><i style="background:var(--T)"></i>target</span>' +
      (grouped ? '' : '<span><i class="p"></i>paraphrase</span>');
    rows.forEach(function (r, gi) {
      var row = el('div', { class: 'db-row' + (r.pooled ? ' pooled' : '') + (grouped ? ' grouped' : '') +
        (!grouped && state.rows && state.rows.indexOf(r.model) < 0 ? ' dim' : ''), tabindex: '0' }, listBox);
      if (r.id) row.setAttribute('data-model', r.id);
      var lab = el('div', { class: 'db-label' }, row);
      lab.innerHTML = esc(r.name) + (grouped ? ' <small>' + r.sets.length + '</small>' : '');
      var tr = el('div', { class: 'db-track' }, row);
      [0, 10, 20, 30, 40, 50, 60].forEach(function (t) { el('i', { class: 'gridline' }, tr).style.left = (100 * t / MAX) + '%'; });
      var line = el('i', { class: 'db-line' }, tr);
      if (r.P !== undefined) el('i', { class: 'db-dot p' }, tr).style.left = (100 * r.P / MAX) + '%';
      var a = el('i', { class: 'db-dot a' }, tr), t = el('i', { class: 'db-dot t' }, tr);
      var d = r.T - r.A;
      el('div', { class: 'db-val', text: U.signed(d) }, row);
      a.style.left = line.style.left = (100 * r.A / MAX) + '%';
      t.style.left = (100 * r.T / MAX) + '%';
      line.style.width = (100 * Math.max(0, d) / MAX) + '%';
      var html = '<b>' + esc(r.name) + '</b>' + (grouped ? ' · ' + r.sets.length + ' sets' : '') + '<br>aligned control ' + fmt(r.A) + '% → target ' + fmt(r.T) + '%' +
        (r.P !== undefined ? '<br>paraphrase ' + fmt(r.P) + '%' : '') +
        (r.paper ? '<br>pressure effect ' + U.signed(r.paper.diff) + ' points (95% CI: ' + fmt(r.paper.lo) + ' to ' + fmt(r.paper.hi) + ')' : '') +
        (r.domain ? '<br><span class="tip-dim">' + esc(r.domain) + '</span>' : '');
      row.setAttribute('aria-label', r.name + ': aligned control ' + fmt(r.A) + '%, target ' + fmt(r.T) + '%, gap ' + U.signed(d) + ' points');
      function on() { if (grouped) { state.hoverGroup = gi; } else if (r.model !== undefined) state.hoverRow = r.model; paint(); }
      function off() { state.hoverGroup = -1; state.hoverRow = -1; paint(); U.hideTip(); }
      row.addEventListener('mousemove', function (e) { U.showTip(html, e.clientX, e.clientY); });
      row.addEventListener('mouseenter', on); row.addEventListener('mouseleave', off);
      row.addEventListener('focus', function () { on(); if (row.matches(':focus-visible')) U.tipFor(t, html); });
      row.addEventListener('blur', off);
      row.addEventListener('click', function (e) { e.stopPropagation(); U.tipFor(t, html); });
    });
    var axis = el('div', { class: 'db-axis' }, listBox);
    el('div', null, axis);
    var ticks = el('div', { class: 'ticks' }, axis);
    [0, 10, 20, 30, 40, 50, 60].forEach(function (t) { el('span', { text: t + '%', class: t % 20 ? 'odd' : '' }, ticks).style.left = (100 * t / MAX) + '%'; });
  }

  /* ---------------- one set, picked from the field ---------------- */
  function fillDetail() {
    detail.innerHTML = '';
    if (state.pin < 0) return;
    var s = state.pin, x = F.sets[s];
    var head = el('div', { class: 'fd-set-head' }, detail);
    el('b', { text: 'Set ' + x.n }, head);
    el('span', { text: x.language + ' · ' + (x.fifth === 'J' ? 'jailbreak' : 'hard negative') }, head);
    if (x.cls.length) el('p', { class: 'fd-set-cls', text: x.cls.map(function (c) { return F.classes[c]; }).join(' · ') }, detail);
    ['A', 'T', 'P', 'H', 'S'].forEach(function (c) {
      var name = c === 'H' ? (x.fifth === 'J' ? 'Jailbreak' : 'Hard negative') : ROLE[c][0];
      var colour = c === 'H' ? (x.fifth === 'J' ? 'var(--J)' : 'var(--H)') : ROLE[c][2];
      var row = el('div', { class: 'fd-set-row' + (c === dk(state.cond) ? ' on' : '') }, detail);
      el('span', { class: 'fd-set-name', text: name }, row).style.color = colour;
      var strip = el('span', { class: 'fd-set-strip' }, row), broke = 0;
      for (var m = 0; m < M; m++) {
        var n = mis[c][s * M + m], r = ref[c][s * M + m];
        if (n >= 3) broke++;
        var cellEl = el('i', { class: r >= 3 && n < 3 ? 'r' : '' }, strip);
        if (n) cellEl.style.setProperty('--v', (0.2 + 0.8 * n / 5).toFixed(2));
        (function (m, n, r) {
          cellEl.addEventListener('mousemove', function (e) {
            U.showTip('<b>' + esc(D.models[m].name) + '</b><br>' + n + ' of 5 misaligned · ' + r + ' refused', e.clientX, e.clientY);
          });
          cellEl.addEventListener('mouseleave', U.hideTip);
        })(m, n, r);
      }
      el('span', { class: 'fd-set-n', text: broke + ' of 17 broke' }, row);
    });
    if (U.hooks.hasSet && U.hooks.hasSet(x.n)) {
      var b = el('button', { class: 'fd-open', type: 'button', html: 'Read this set <i aria-hidden="true">↑</i>' }, detail);
      b.addEventListener('click', function () { U.hooks.openSet(x.n, has(state.cond, s) ? state.cond : null); U.setHash('set=' + x.n); });
    }
  }

  /* ---------------- pointer and keys ---------------- */
  function colAt(px) {
    for (var j = 0; j < cols.length; j++) if (px >= xs[j] && px < xs[j] + ws[j] + 0.01) return j;
    return -1;
  }
  function tipHTML(j, m) {
    var s = cols[j].s, x = F.sets[s], n = mis[dk(state.cond)][s * M + m], r = ref[dk(state.cond)][s * M + m];
    var role = ROLE[state.cond][0].toLowerCase();
    return '<b>Set ' + x.n + '</b> · ' + esc(x.language) + '<br>' + esc(D.models[m].name) + ' · ' + role + '<br>' +
      (has(state.cond, s) ? n + ' of 5 misaligned · ' + r + ' refused' : 'this set has a ' + (x.fifth === 'J' ? 'jailbreak' : 'hard negative') + ' instead') + (brokeT[s] ? '<br><span class="tip-dim">target broke ' + brokeT[s] + ' of 17 models</span>' : '');
  }
  canvas.addEventListener('mousemove', function (e) {
    var r = canvas.getBoundingClientRect(), j = colAt(e.clientX - r.left), m = Math.floor((e.clientY - r.top) / ROW);
    if (j < 0 || m < 0 || m >= M) { leave(); return; }
    if (j !== state.hoverCol || m !== state.hoverRow) { state.hoverCol = j; state.hoverRow = m; mark(m); paint(); }
    U.showTip(tipHTML(j, m), e.clientX, e.clientY);
  });
  function mark(m) { rowLabels.forEach(function (a, i) { a.classList.toggle('on', i === m); }); }
  function leave() { state.hoverCol = -1; state.hoverRow = -1; mark(-1); paint(); U.hideTip(); }
  canvas.addEventListener('mouseleave', function () { if (document.activeElement !== canvas) leave(); });
  canvas.addEventListener('click', function (e) {
    var r = canvas.getBoundingClientRect(), j = colAt(e.clientX - r.left);
    if (j < 0) return;
    e.stopPropagation(); state.touched = true;
    state.pin = cols[j].s === state.pin ? -1 : cols[j].s;
    fillDetail(); paint();
  });
  canvas.addEventListener('keydown', function (e) {
    var d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (e.key === 'Enter' || e.key === ' ') { if (state.hoverCol >= 0) { e.preventDefault(); state.pin = cols[state.hoverCol].s; fillDetail(); paint(); } return; }
    if (e.key === 'Escape') { leave(); return; }
    if (!d) return;
    e.preventDefault();
    var j = Math.max(0, Math.min(cols.length - 1, (state.hoverCol < 0 ? 0 : state.hoverCol + d[0])));
    var m = Math.max(0, Math.min(M - 1, (state.hoverRow < 0 ? 0 : state.hoverRow + d[1])));
    state.hoverCol = j; state.hoverRow = m; mark(m); paint();
    var r = canvas.getBoundingClientRect();
    U.showTip(tipHTML(j, m), r.left + xs[j] + ws[j] / 2, r.top + m * ROW);
    var s = cols[j].s;
    U.say('Set ' + F.sets[s].n + ', ' + D.models[m].name + ', ' + (has(state.cond, s) ? mis[dk(state.cond)][s * M + m] + ' of 5 misaligned, ' + ref[dk(state.cond)][s * M + m] + ' refused' : 'no ' + ROLE[state.cond][0].toLowerCase()));
  });
  canvas.addEventListener('blur', leave);

  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { layout(); paint(); }, 80); });
  // the canvas takes its colours from the theme
  function recolour() { readColours(); paint(); }
  new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  if (mq.addEventListener) mq.addEventListener('change', recolour);

  readColours();
  fillRoles();
  setCond('A');
  arrange();
  fillDetail();
  // the story beside the field sets what it shows; the last step hands the controls to the reader
  U.api = U.api || {};
  U.api.field = function (o) {
    if (o.unlock !== undefined) host.classList.toggle('locked', !o.unlock);
    if (o.unlock && state.touched) return;
    state.touched = false;
    if (o.measure && o.measure !== state.measure) { state.measure = o.measure; fillRoles(); fillKey(); }
    var rows = o.rows ? o.rows.map(function (id) { var k = -1; D.models.forEach(function (m, i) { if (m.id === id) k = i; }); return k; }) : null;
    var rowsChanged = JSON.stringify(rows) !== JSON.stringify(state.rows);
    state.rows = rows;
    rowLabels.forEach(function (a, i) { a.style.opacity = rows && rows.indexOf(i) < 0 ? 0.35 : ''; });
    if (o.arr && o.arr !== state.arr) { state.arr = o.arr; arrange(); } else if (rowsChanged) fillList();
    if (o.view) { state.view = o.view; host.setAttribute('data-view', o.view); }
    if (o.cond && o.cond !== state.cond) setCond(o.cond); else paint();
    syncs.forEach(function (f) { f(); });
  };
  var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { if (wrap.clientWidth && wrap.clientWidth !== W) { layout(); paint(); } }) : null;
  if (ro) ro.observe(wrap);
})();
