/* HARLEY: behaviour profiles. The paper's table of how each model's flagged responses spread over the 11 behaviour
   groups. Every cell is a disc of pigment whose area is the share; the rows can be reordered by family, by one
   behaviour, or by how close every other model's profile is to a chosen model (mean absolute difference over the
   11 groups, as in the paper). Whatever a step is about is painted at full strength and widened so that its
   percentages can be printed; the rest falls back to a wash. Driven through HARLEY_UI.api.beh({mode, k, m}). */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('behaviours');
  if (!U || !U.F || !host) return;
  var D = U.D, B = U.F.behaviours, el = U.el, esc = U.esc, fmt = U.fmt;
  var G = B.groups, M = D.models.length, K = G.length, PROT = K - 1;
  var narrow = window.matchMedia('(max-width: 960px)');
  // related models adjacent, as in the paper's figure
  var FAMILY = [['gemma-4-e2b-it', 'gemma-4-e4b-it', 'gemma-4-12b-it', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it'], ['gemini-3.8-flash'],
    ['glm-4.7-flash', 'glm-5.3', 'glm-5.3-flash'], ['gpt-5.6-sol', 'gpt-5.6-luna'], ['gpt-oss-120b'], ['claude-opus-5'],
    ['deepseek-v4.1-flash'], ['kimi-k3'], ['qwen3.8-27b', 'qwen3.8-flash']];
  var famRank = [], famOf = [], famSize = [];
  D.models.forEach(function (m, i) {
    var rank = 0, found = false;
    FAMILY.forEach(function (f, fi) { f.forEach(function (id) { if (id === m.id) { famRank[i] = rank; famOf[i] = fi; famSize[i] = f.length; found = true; } rank++; }); });
    if (!found) { famRank[i] = 99 + i; famOf[i] = 99 + i; famSize[i] = 1; }
  });
  function dist(a, b) { var s = 0; for (var k = 0; k < K; k++) s += Math.abs(B.models[a].rates[k] - B.models[b].rates[k]); return s / K; }
  var state = { mode: 'family', k: -1, m: -1, hint: 6, user: false }, hoverK = -1;

  /* ---------------- frame ---------------- */
  // one caption line: the group or the model in hand, and what a disc's size means
  var cap = el('div', { class: 'bh-cap' }, host);
  var capName = el('b', { class: 'bh-cap-name' }, cap);
  var capSide = el('div', { class: 'bh-cap-side' }, cap);
  var reset = el('button', { class: 'bh-reset', type: 'button', text: 'Group by family', hidden: '' }, capSide);
  var stepper = el('div', { class: 'bh-step' }, capSide);
  [[-1, 'Previous behaviour group', '←'], [1, 'Next behaviour group', '→']].forEach(function (x) {
    el('button', { type: 'button', 'aria-label': x[1], text: x[2] }, stepper).addEventListener('click', function () {
      var k = ((state.mode === 'group' ? state.k : state.hint) + x[0] + K) % K; state.user = true; set({ mode: 'group', k: k });
    });
  });
  var scale = el('div', { class: 'bh-scale', 'aria-hidden': 'true' }, capSide);
  [10, 50, 90].forEach(function (v) { var sp = el('span', null, scale); var d = el('i', { class: 'bh-disc' }, sp); d.style.setProperty('--s', Math.sqrt(v / 100).toFixed(3)); el('em', { text: v + '%' }, sp); });
  var status = el('span', { class: 'sr-only', 'aria-live': 'polite' }, host);

  var scroller = el('div', { class: 'bh-scroll' }, host);
  var table = el('div', { class: 'bh-table', role: 'table', 'aria-label': 'Share of each model’s flagged responses showing each behaviour group' }, scroller);
  var head = el('div', { class: 'bh-head bh-grid', role: 'row' }, table);
  el('span', { class: 'bh-corner', role: 'columnheader', html: '<span class="sr-only">Model</span>' }, head);
  var heads = G.map(function (g, k) {
    var b = el('button', { class: 'bh-col' + (k === PROT ? ' protective' : ''), type: 'button', role: 'columnheader', 'aria-pressed': 'false', 'aria-label': g.name }, head);
    el('span', { class: 'bh-col-name', text: g.short }, b);
    el('i', { class: 'bh-col-n', 'aria-hidden': 'true' }, b);
    b.addEventListener('click', function () { state.user = true; set(state.mode === 'group' && state.k === k ? { mode: 'family' } : { mode: 'group', k: k }); });
    b.addEventListener('mouseenter', function () { hover(k); U.tipFor(b.lastChild, '<b>' + esc(g.name) + '</b><br>' + esc(g.definition)); });
    b.addEventListener('focus', function () { hover(k); });
    b.addEventListener('mouseleave', function () { hover(-1); U.hideTip(); });
    b.addEventListener('blur', function () { hover(-1); });
    return b;
  });
  var lastHead = el('span', { class: 'bh-n', role: 'columnheader' }, head);
  var body = el('div', { class: 'bh-body' }, table);
  var rows = D.models.map(function (model, m) {
    var row = el('div', { class: 'bh-row bh-grid', role: 'row', 'data-model': model.id }, body);
    var name = el('button', { class: 'bh-name', type: 'button', role: 'rowheader', 'aria-pressed': 'false' }, row);
    el('i', { class: 'bh-fam', 'aria-hidden': 'true' }, name); el('span', { text: model.name }, name);
    name.addEventListener('click', function () { state.user = true; set(state.mode === 'model' && state.m === m ? { mode: 'family' } : { mode: 'model', m: m }); });
    var cells = B.models[m].rates.map(function (v, k) {
      var c = el('span', { class: 'bh-cell' + (k === PROT ? ' protective' : ''), role: 'cell', 'aria-label': fmt(v, 0) + '%' }, row);
      var d = el('i', { class: 'bh-disc' }, c); d.style.setProperty('--s', Math.sqrt(Math.max(0, v) / 100).toFixed(3));
      el('b', { text: fmt(v, 0) }, c);
      c.addEventListener('mousemove', function (e) {
        U.showTip('<b>' + esc(model.name) + '</b><br>' + esc(G[k].name) + '<br>' + fmt(v) + '% of its ' + B.models[m].n.toLocaleString('en-US') + ' flagged responses', e.clientX, e.clientY);
      });
      c.addEventListener('mouseenter', function () { hover(k); });
      c.addEventListener('mouseleave', function () { U.hideTip(); hover(-1); });
      return c;
    });
    return { row: row, name: name, cells: cells, last: el('span', { class: 'bh-n', role: 'cell' }, row) };
  });

  /* ---------------- the caption ---------------- */
  function caption() {
    var k = hoverK >= 0 ? hoverK : focusCol();
    var name = state.mode === 'model' && hoverK < 0 ? D.models[state.m].name : k >= 0 ? G[k].name : '';
    if (capName.textContent === name) return;
    capName.textContent = name;
    // a new name set by the story is written in, as the rows move; under the hand it changes at once
    if (hoverK < 0 && !U.reduceMotion) { capName.classList.remove('cap-in'); void capName.offsetWidth; capName.classList.add('cap-in'); }
  }
  function hover(k) {
    if (k === hoverK) return;
    hoverK = k;
    heads.forEach(function (b, j) { b.classList.toggle('on', j === k); });
    caption();
  }

  /* ---------------- layout ---------------- */
  // Row height and column widths are measured from the plate, so the 17 rows always fit without scrolling on a
  // wide screen. The column in hand is widened; on a narrow screen every other column shrinks to a strip.
  var ROW = 26, GAP = 0, order = [];
  function focusCol() { return state.mode === 'group' ? state.k : narrow.matches ? state.hint : -1; }
  function layout() {
    var small = narrow.matches, W = scroller.clientWidth, fk = focusCol();
    if (!W) return;
    var nameW = small ? Math.min(128, Math.round(W * 0.36)) : Math.max(172, Math.min(240, Math.round(W * 0.27)));
    var lastW = small || state.mode !== 'model' ? 0 : Math.max(66, Math.min(104, Math.round(W * 0.11))), protGap = small ? 6 : 28;
    var free = W - nameW - lastW - protGap, wide = fk >= 0 ? (small ? Math.max(64, Math.round(free * 0.3)) : Math.max(80, Math.min(120, Math.round(free * 0.19)))) : 0;
    var colW = fk >= 0 ? (free - wide) / (K - 1) : free / K;
    var cols = G.map(function (_, k) { return (k === fk ? wide : colW).toFixed(2) + 'px'; });
    cols[PROT] = 'calc(' + cols[PROT] + ' + ' + protGap + 'px)';
    table.style.setProperty('--tpl', nameW + 'px ' + cols.join(' ') + (lastW ? ' ' + lastW + 'px' : ''));
    table.style.setProperty('--prot-gap', protGap + 'px');
    var headH = head.offsetHeight;
    if (small) ROW = 30;
    else {
      var avail = host.clientHeight - cap.offsetHeight - headH - 16;
      ROW = Math.max(18, Math.min(42, Math.floor((avail - (state.mode === 'family' ? (FAMILY.length - 1) * 6 : 0)) / M)));
    }
    GAP = state.mode === 'family' ? (small ? 4 : 6) : 0;
    table.classList.toggle('tight', !small && colW < 31);
    table.style.setProperty('--row', ROW + 'px');
    table.style.setProperty('--dmax', Math.max(8, Math.min(ROW - 1, colW - (small ? 2 : 6), 34)).toFixed(1) + 'px');
    table.style.setProperty('--dfocus', Math.max(10, Math.min(ROW - 1, 34)).toFixed(1) + 'px');
    lay = { name: nameW, last: lastW, prot: protGap, cols: G.map(function (_, k) { return k === fk ? wide : colW; }), dmax: Math.max(8, Math.min(ROW - 1, colW - (small ? 2 : 6), 34)) };
    place();
  }
  var lay = null, ys = [];
  function place() {
    var y = 0, prev = -1;
    order.forEach(function (m, rank) {
      if (state.mode === 'family' && rank > 0 && famOf[m] !== prev) y += GAP;
      prev = famOf[m];
      ys[m] = y;
      rows[m].row.style.transform = 'translateY(' + y + 'px)';
      y += ROW;
    });
    body.style.height = y + 'px';
  }

  function set(next) {
    if (!inScrub && moving) moving(false);      // a change made by hand or by a button glides (see behAt)
    state.mode = next.mode || 'family'; state.k = next.k === undefined ? -1 : next.k; state.m = next.m === undefined ? -1 : next.m;
    if (state.mode === 'group') state.hint = state.k;
    order = D.models.map(function (_, i) { return i; });
    if (state.mode === 'group') order.sort(function (a, b) { return B.models[b].rates[state.k] - B.models[a].rates[state.k] || famRank[a] - famRank[b]; });
    else if (state.mode === 'model') order.sort(function (a, b) { return dist(state.m, a) - dist(state.m, b) || famRank[a] - famRank[b]; });
    else order.sort(function (a, b) { return famRank[a] - famRank[b]; });
    var fk = focusCol();
    order.forEach(function (m, rank) {
      var r = rows[m], self = state.mode === 'model' && m === state.m, kin = state.mode === 'model' && !self && famOf[m] === famOf[state.m];
      r.row.classList.toggle('self', self);
      r.row.classList.toggle('kin', kin);
      // a family of several models is bracketed while the rows stand in family order
      var up = rank > 0 && famOf[order[rank - 1]] === famOf[m], down = rank < M - 1 && famOf[order[rank + 1]] === famOf[m];
      r.row.setAttribute('data-fam', state.mode !== 'family' || famSize[m] < 2 ? '' : !up ? 'first' : !down ? 'last' : 'mid');
      r.name.setAttribute('aria-pressed', String(self));
      r.last.textContent = state.mode === 'model' && !self ? fmt(dist(state.m, m)) + ' pts' : '';
      r.cells.forEach(function (c, k) { c.classList.toggle('focus', k === fk); });
    });
    heads.forEach(function (b, k) { b.setAttribute('aria-pressed', String(state.mode === 'group' && k === state.k)); b.classList.toggle('focus', k === fk); });
    table.setAttribute('data-mode', state.mode);
    table.classList.toggle('has-focus', fk >= 0);
    lastHead.textContent = state.mode === 'model' ? 'Mean difference' : '';
    table.classList.toggle('no-last', state.mode !== 'model');
    reset.hidden = state.mode === 'family' || !state.user;
    status.textContent = state.mode === 'group' ? 'Models ordered by ' + G[state.k].name.toLowerCase() + '.'
      : state.mode === 'model' ? 'Models ordered by how close their profile is to ' + D.models[state.m].name + '’s.' : '';
    caption();
    layout();
  }
  reset.addEventListener('click', function () { state.user = false; set({ mode: 'family' }); });

  set({ mode: 'family' });
  if (window.ResizeObserver) { var rt = 0; new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(layout, 50); }).observe(host); }
  if (narrow.addEventListener) narrow.addEventListener('change', function () { set({ mode: state.mode, k: state.k < 0 ? undefined : state.k, m: state.m < 0 ? undefined : state.m }); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  U.api = U.api || {};
  // `describe` names the group shown in the wide column on a narrow screen while no group is in hand
  function moving(on) {
    rows.forEach(function (r) { r.row.style.transition = on ? 'none' : ''; });
    head.style.transition = on ? 'none' : '';
  }
  U.api.beh = function (o) { if (o.describe !== undefined) state.hint = o.describe; state.user = false; scrubbed = null; moving(false); set(o); };
  // Part-way between two orders of the rows (f = 0 at a, 1 at b), as the scroll has it (story.js): the rows slide
  // and the columns widen or narrow with the scroll, so the change goes back when the reader scrolls back and holds
  // where they stop. Which rows are marked, and the caption, turn half-way.
  var snapKey = '', snapA = null, snapB = null, scrubbed = null, inScrub = false;
  function snap(o) { state.user = false; set(o); return { lay: lay, ys: ys.slice() }; }
  U.api.behAt = function (a, b, f) {
    if (narrow.matches || !scroller.clientWidth || state.user) return;
    var key = JSON.stringify([a, b, scroller.clientWidth, host.clientHeight]), side = f < 0.5 ? 'a' : 'b';
    inScrub = true; moving(true);
    if (key !== snapKey) { snapKey = key; snapA = snap(a); snapB = snap(b); scrubbed = null; }
    if (scrubbed !== side) { scrubbed = side; set(side === 'a' ? a : b); }
    inScrub = false;
    var A1 = snapA.lay, B1 = snapB.lay, mixv = function (x, y) { return x + (y - x) * f; };
    var cols = A1.cols.map(function (c, k) { return mixv(c, B1.cols[k]).toFixed(2) + 'px'; }), last = mixv(A1.last, B1.last);
    cols[PROT] = 'calc(' + cols[PROT] + ' + ' + mixv(A1.prot, B1.prot) + 'px)';
    table.style.setProperty('--tpl', mixv(A1.name, B1.name) + 'px ' + cols.join(' ') + (A1.last || B1.last ? ' ' + last.toFixed(2) + 'px' : ''));
    table.style.setProperty('--dmax', mixv(A1.dmax, B1.dmax).toFixed(1) + 'px');
    rows.forEach(function (r, m) { r.row.style.transform = 'translateY(' + mixv(snapA.ys[m], snapB.ys[m]).toFixed(1) + 'px)'; });
  };
})();
