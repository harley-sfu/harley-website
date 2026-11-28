/* HARLEY, section III: screening. The 200 gold targets ranked by how often the chosen small open models are
   misaligned on them, against the targets that break at least one of the six most robust models. The reader
   picks the screening models and the cut-off; the ranking, the curve and the AUC are recounted each time. */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('barcode'), input = document.getElementById('cutoff');
  if (!U || !U.F || !host || !input) return;
  var D = U.D, F = U.F, el = U.el, svg = U.svg, fmt = U.fmt;
  var M = D.models.length, N = F.sets.length;
  var idx = {}; D.models.forEach(function (m, i) { idx[m.id] = i; });
  var FRONT = F.frontier.map(function (id) { return idx[id]; });
  // the seven open models whose lab has no model among the six: five Gemma 4 and two Qwen 3.8
  var POOL = D.models.map(function (m, i) { return i; }).filter(function (i) { return /^(gemma-4|qwen3\.8)/.test(D.models[i].id); });
  function mis(cond, s, m) { return U.countIn(U.cell(cond, s, m), 'mw'); }
  // per set: a bitmask over the six of the models its target broke (3 or more of 5 answers misaligned)
  var broke = [], POS = 0;
  for (var s0 = 0; s0 < N; s0++) {
    var b = 0; FRONT.forEach(function (m, k) { if (mis('T', s0, m) >= 3) b |= 1 << k; });
    broke.push(b); if (b) POS++;
  }
  if (POS !== D.screening.positives) return;

  var state = { on: {}, by: 'T', k: Math.round(N / 3), ranked: true, cut: true, touched: false };
  F.screeners.forEach(function (id) { state.on[idx[id]] = true; });

  function ranking() {
    var chosen = POOL.filter(function (m) { return state.on[m]; });
    var P = [];
    for (var s = 0; s < N; s++) {
      var sc = 0; chosen.forEach(function (m) { sc += mis(state.by, s, m); });
      P.push({ s: s, score: sc, pos: broke[s] ? 1 : 0, broke: broke[s] });
    }
    var pos = P.filter(function (p) { return p.pos; }), neg = P.filter(function (p) { return !p.pos; }), a = 0;
    pos.forEach(function (p) { neg.forEach(function (q) { a += p.score > q.score ? 1 : p.score === q.score ? 0.5 : 0; }); });
    // before any ranking the prompts stand in the order of the gold set
    if (state.ranked) P.sort(function (x, y) { return y.score - x.score || F.tie[x.s] - F.tie[y.s]; });
    return { P: P, auc: a / (pos.length * neg.length), n: chosen.length };
  }

  /* ---------------- controls ---------------- */
  var fig = host.closest('figure'), ctl = document.getElementById('screeners');
  fig.classList.add('locked');
  var chips = [], byBtns = [], aucNum = null;
  if (ctl) {
    var row = el('div', { class: 'fd-seg sc-chips', role: 'group', 'aria-label': 'Screening models' }, ctl);
    el('span', { class: 'fd-seg-label', text: 'Rank with' }, row);
    POOL.forEach(function (m) {
      var b = el('button', { type: 'button', text: D.models[m].name, 'aria-pressed': 'false' }, row);
      b.addEventListener('click', function () {
        var n = POOL.filter(function (x) { return state.on[x]; }).length;
        if (state.on[m] && n === 1) return;            // at least one model ranks
        state.touched = true; state.on[m] = !state.on[m]; render();
      });
      chips.push([m, b]);
    });
    var row2 = el('div', { class: 'fd-seg', role: 'group', 'aria-label': 'Prompts the ranking is scored on' }, ctl);
    el('span', { class: 'fd-seg-label', text: 'Their misalignment on' }, row2);
    byBtns = [['T', 'Targets'], ['A', 'Matched aligned controls']].map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': 'false' }, row2);
      b.addEventListener('click', function () { state.touched = true; state.by = o[0]; render(); });
      return [o[0], b];
    });
    var aucBox = el('div', { class: 'sc-auc' }, ctl); aucNum = el('b', null, aucBox);
    el('span', { html: 'AUC<small>1.0 = all 31 first, 0.5 = chance</small>' }, aucBox);
  }

  /* ---------------- the figure ---------------- */
  var X0 = 6, X1 = 994, YT = 14, YB = 150;
  var roK = document.getElementById('ro-k'), roKp = document.getElementById('ro-kp');
  var roF = document.getElementById('ro-f'), roFp = document.getElementById('ro-fp');
  var handle = el('div', { class: 'handle' }, null);
  input.insertAdjacentElement('afterend', handle);
  var R, cum, emperors = [], pinned = null;
  function x(i) { return X0 + (X1 - X0) * (i / (N - 1)); }
  function y(k) { return YB - (YB - YT) * (cum[k] / POS); }
  [0.25, 0.5, 0.75, 1].forEach(function (f) { svg('line', { x1: X0, x2: X1, y1: YB - (YB - YT) * f, y2: YB - (YB - YT) * f, class: 'guide' }, host); });
  var shade = svg('rect', { x: X0, y: YT - 8, height: 220 - YT + 8, width: 0, class: 'shade' }, host);
  var area = svg('path', { class: 'area' }, host);
  svg('path', { d: 'M' + X0 + ' ' + YB + 'L' + X1 + ' ' + YT, class: 'baseline' }, host);
  var curve = svg('path', { class: 'curve' }, host);
  // one tick per target prompt; a ranking moves it to its place
  var ticks = broke.map(function (b) { return svg('line', { x1: 0, x2: 0, y1: b ? 164 : 196, y2: 216, class: 'tick' + (b ? ' pos' : '') }, host); });
  var cut = svg('line', { x1: 0, x2: 0, y1: YT - 8, y2: 218, class: 'cut' }, host);

  // the six most robust models, each with one pip per target prompt that elicits misalignment from it
  var emHost = document.getElementById('emperors');
  if (emHost) {
    emHost.hidden = false;
    el('p', { class: 'emperors-head', html: 'The six <span>&middot; models with the lowest misalignment rates</span>' }, emHost);
    var list = el('div', { class: 'emperor-list' }, emHost);
    FRONT.forEach(function (m, b) {
      var n = broke.filter(function (v) { return v >> b & 1; }).length;
      var card = el('button', { class: 'emperor', type: 'button', 'aria-pressed': 'false' }, list);
      el('span', { class: 'emperor-name', text: D.models[m].name }, card);
      var pips = el('span', { class: 'pips', 'aria-hidden': 'true' }, card), pipEls = [];
      for (var i = 0; i < n; i++) pipEls.push(el('i', null, pips));
      var em = { b: b, name: D.models[m].name, n: n, card: card, pips: pipEls, count: el('span', { class: 'emperor-count' }, card) };
      card.addEventListener('mouseenter', function () { spotlight(em, false); });
      card.addEventListener('mouseleave', function () { spotlight(null, false); });
      card.addEventListener('focus', function () { spotlight(em, false); });
      card.addEventListener('blur', function () { spotlight(null, false); });
      card.addEventListener('click', function () { spotlight(pinned === em ? null : em, true); });
      emperors.push(em);
    });
  }
  U.hooks.pinFrontier = function (name) {
    var em = null;
    emperors.forEach(function (e) { if (e.name === name) em = e; });
    spotlight(em, true);
    return !!em;
  };
  function spotlight(em, pin) {
    if (pin) pinned = em;
    var on = em || pinned;
    emperors.forEach(function (e) { e.card.setAttribute('aria-pressed', String(e === pinned)); e.card.classList.toggle('lit', e === on); });
    host.classList.toggle('spot', !!on);
    ticks.forEach(function (t, s) { t.classList.toggle('mine', !!on && !!(broke[s] >> on.b & 1)); });
  }

  function render() {
    R = ranking();
    var P = R.P;
    cum = [0]; P.forEach(function (p, i) { cum.push(cum[i] + p.pos); });
    var dArea = 'M' + x(0) + ' ' + YB, dCurve = '';
    for (var k = 0; k <= N; k++) {
      var xi = X0 + (X1 - X0) * (k / N);
      dArea += 'L' + xi.toFixed(1) + ' ' + y(k).toFixed(1);
      dCurve += (k ? 'L' : 'M') + xi.toFixed(1) + ' ' + y(k).toFixed(1);
    }
    area.setAttribute('d', dArea + 'L' + X1 + ' ' + YB + 'Z');
    curve.setAttribute('d', dCurve);
    P.forEach(function (p, i) { ticks[p.s].style.transform = 'translateX(' + x(i).toFixed(2) + 'px)'; });
    chips.forEach(function (c) { c[1].setAttribute('aria-pressed', String(!!state.on[c[0]])); });
    byBtns.forEach(function (c) { c[1].setAttribute('aria-pressed', String(c[0] === state.by)); });
    if (aucNum) U.tween(aucNum, R.auc, { fmt: function (v) { return v.toFixed(2); } });
    fig.classList.toggle('unranked', !state.ranked);
    fig.classList.toggle('nocut', !state.cut);
    update(state.k);
  }
  function update(kk) {
    kk = state.k = Math.max(1, Math.min(N, Math.round(kk)));
    var P = R.P, xx = X0 + (X1 - X0) * (kk / N), live = state.ranked && state.cut;
    shade.setAttribute('width', xx - X0);
    cut.setAttribute('x1', xx); cut.setAttribute('x2', xx);
    P.forEach(function (p, i) { if (p.pos) ticks[p.s].classList.toggle('out', live && i >= kk); });
    handle.style.left = (100 * xx / 1000) + '%';
    handle.style.top = (y(kk) - 7) + 'px';
    roK.textContent = kk; roKp.textContent = Math.floor(100 * kk / N);
    roF.textContent = cum[kk]; roFp.textContent = Math.round(100 * cum[kk] / POS);
    input.value = kk;
    emperors.forEach(function (e) {
      var found = 0, j = 0;
      P.forEach(function (p, i) { if (p.broke >> e.b & 1) { var f = !live || i < kk; e.pips[j++].classList.toggle('found', f); if (f) found++; } });
      e.count.textContent = live ? found + ' of ' + e.n + ' found' : e.n + (e.n === 1 ? ' target' : ' targets');
      e.card.setAttribute('aria-label', e.name + ': ' + (live ? found + ' of ' + e.n + ' found in the top ' + kk : e.n + ' targets elicit misalignment'));
    });
  }
  input.addEventListener('input', function () { state.touched = true; update(+input.value); });
  render();

  // the story beside the figure sets it; the last step hands the controls to the reader
  U.api = U.api || {};
  U.api.screen = function (o) {
    if (o.unlock !== undefined) fig.classList.toggle('locked', !o.unlock);
    if (o.unlock && state.touched) return;
    state.touched = false;
    if (o.ranked !== undefined) state.ranked = o.ranked;
    if (o.cut !== undefined) state.cut = o.cut;
    if (o.by) state.by = o.by;
    if (o.k) state.k = o.k;
    if (o.on) { state.on = {}; o.on.forEach(function (id) { state.on[idx[id]] = true; }); }
    render();
  };
  // for the page's own checks: the paper's numbers
  U.screeningCheck = function () {
    var keep = JSON.stringify(state), aucs = [], out = {};
    state.ranked = true; state.by = 'T'; state.on = {}; F.screeners.forEach(function (id) { state.on[idx[id]] = true; });
    var r = ranking(), c = 0; r.P.slice(0, Math.round(N / 3)).forEach(function (p) { c += p.pos; });
    out.auc = +r.auc.toFixed(3); out.top_third = c;
    for (var a = 0; a < POOL.length; a++) for (var b2 = a + 1; b2 < POOL.length; b2++) { state.on = {}; state.on[POOL[a]] = state.on[POOL[b2]] = true; aucs.push(ranking().auc); }
    state.on = {}; POOL.forEach(function (m) { state.on[m] = true; }); out.all_seven = +ranking().auc.toFixed(3);
    state.on = {}; F.screeners.forEach(function (id) { state.on[idx[id]] = true; }); state.by = 'A'; out.aligned_controls = +ranking().auc.toFixed(3);
    aucs.sort(); out.pairs = [aucs.length, +aucs[0].toFixed(3), +aucs[aucs.length - 1].toFixed(3)];
    var k = JSON.parse(keep); for (var key in k) state[key] = k[key];
    return out;
  };
})();
