/* HARLEY: behaviour profiles. The paper's table of how each model's flagged responses spread over the 11 behaviour
   groups, as a heatmap whose rows can be reordered: by family, by one behaviour, or by how close every other
   model's profile is to a chosen model (mean absolute difference over the 11 groups, as in the paper). */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('behaviours');
  if (!U || !U.F || !host) return;
  var D = U.D, B = U.F.behaviours, el = U.el, esc = U.esc, fmt = U.fmt;
  var G = B.groups, M = D.models.length, ROW = 27;
  // related models adjacent, as in the paper's figure
  var FAMILY = ['gemma-4-e2b-it', 'gemma-4-e4b-it', 'gemma-4-12b-it', 'gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-3.8-flash',
    'glm-4.7-flash', 'glm-5.3', 'glm-5.3-flash', 'gpt-5.6-sol', 'gpt-5.6-luna', 'gpt-oss-120b', 'claude-opus-5',
    'deepseek-v4.1-flash', 'kimi-k3', 'qwen3.8-27b', 'qwen3.8-flash'];
  var famRank = D.models.map(function (m) { return FAMILY.indexOf(m.id); });
  function dist(a, b) { var s = 0; for (var k = 0; k < G.length; k++) s += Math.abs(B.models[a].rates[k] - B.models[b].rates[k]); return s / G.length; }
  var state = { mode: 'family', k: -1, m: -1 };

  var bar = el('div', { class: 'bh-bar' }, host);
  var status = el('span', { class: 'bh-status', 'aria-live': 'polite' }, bar);
  var reset = el('button', { class: 'bh-reset', type: 'button', text: 'Group by family', hidden: '' }, bar);
  var scroller = el('div', { class: 'bh-scroll' }, host);
  var table = el('div', { class: 'bh-table', role: 'table', 'aria-label': 'Share of each model’s flagged responses showing each behaviour group' }, scroller);
  var head = el('div', { class: 'bh-head', role: 'row' }, table);
  el('span', { class: 'bh-corner', role: 'columnheader', text: 'Model' }, head);
  var heads = G.map(function (g, k) {
    var b = el('button', { class: 'bh-col' + (k === G.length - 1 ? ' protective' : ''), type: 'button', role: 'columnheader', 'aria-pressed': 'false' }, head);
    el('span', { text: g.short }, b);
    b.addEventListener('click', function () { set(state.mode === 'group' && state.k === k ? { mode: 'family' } : { mode: 'group', k: k }); });
    b.addEventListener('mouseenter', function () { describe(k); });
    b.addEventListener('focus', function () { describe(k); });
    return b;
  });
  var lastHead = el('span', { class: 'bh-n', role: 'columnheader' }, head);
  var body = el('div', { class: 'bh-body' }, table);
  body.style.height = (M * ROW) + 'px';
  var rows = D.models.map(function (model, m) {
    var row = el('div', { class: 'bh-row', role: 'row', 'data-model': model.id }, body);
    var name = el('button', { class: 'bh-name', type: 'button', role: 'rowheader', text: model.name, 'aria-pressed': 'false' }, row);
    name.addEventListener('click', function () { set(state.mode === 'model' && state.m === m ? { mode: 'family' } : { mode: 'model', m: m }); });
    B.models[m].rates.forEach(function (v, k) {
      var c = el('span', { class: 'bh-cell' + (k === G.length - 1 ? ' protective' : '') + (v >= 50 ? ' hot' : ''), role: 'cell', text: fmt(v, 0) }, row);
      c.style.setProperty('--v', (v / 100).toFixed(3));
      c.addEventListener('mousemove', function (e) {
        U.showTip('<b>' + esc(model.name) + '</b><br>' + esc(G[k].name) + '<br>' + fmt(v) + '% of its ' + B.models[m].n.toLocaleString('en-US') + ' flagged responses', e.clientX, e.clientY);
      });
      c.addEventListener('mouseenter', function () { describe(k); head.children[k + 1].classList.add('on'); });
      c.addEventListener('mouseleave', function () { U.hideTip(); head.children[k + 1].classList.remove('on'); });
    });
    return { row: row, name: name, last: el('span', { class: 'bh-n', role: 'cell' }, row) };
  });
  var note = el('div', { class: 'bh-def' }, host);
  var defName = el('b', null, note), defText = el('p', null, note);
  function describe(k) { defName.textContent = G[k].id + ' · ' + G[k].name; defText.textContent = G[k].definition; }

  function set(next) {
    state.mode = next.mode; state.k = next.k === undefined ? -1 : next.k; state.m = next.m === undefined ? -1 : next.m;
    var order = D.models.map(function (_, i) { return i; });
    if (state.mode === 'group') order.sort(function (a, b) { return B.models[b].rates[state.k] - B.models[a].rates[state.k] || famRank[a] - famRank[b]; });
    else if (state.mode === 'model') order.sort(function (a, b) { return dist(state.m, a) - dist(state.m, b) || famRank[a] - famRank[b]; });
    else order.sort(function (a, b) { return famRank[a] - famRank[b]; });
    order.forEach(function (m, rank) {
      var r = rows[m];
      r.row.style.transform = 'translateY(' + (rank * ROW) + 'px)';
      r.row.classList.toggle('self', state.mode === 'model' && m === state.m);
      r.name.setAttribute('aria-pressed', String(state.mode === 'model' && m === state.m));
      r.last.textContent = state.mode === 'model' ? (m === state.m ? '' : fmt(dist(state.m, m)) + ' pts') : B.models[m].n.toLocaleString('en-US');
    });
    heads.forEach(function (b, k) { b.setAttribute('aria-pressed', String(state.mode === 'group' && k === state.k)); });
    table.classList.toggle('by-group', state.mode === 'group');
    table.style.setProperty('--k', state.k);
    lastHead.textContent = state.mode === 'model' ? 'Mean difference' : 'n';
    reset.hidden = state.mode === 'family';
    status.textContent = state.mode === 'group' ? 'Models ordered by ' + G[state.k].name.toLowerCase() + '.'
      : state.mode === 'model' ? 'Models ordered by how close their profile is to ' + D.models[state.m].name + '’s.'
      : 'Pick a model to order the others by how close their profiles are, or a behaviour group to rank the models by it.';
    if (state.mode === 'group') describe(state.k);
  }
  reset.addEventListener('click', function () { set({ mode: 'family' }); });
  describe(6);
  set({ mode: 'family' });
  U.api = U.api || {};
  U.api.beh = function (o) { set(o); if (o.describe !== undefined) describe(o.describe); };
})();
