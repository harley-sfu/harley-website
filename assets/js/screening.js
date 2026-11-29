/* HARLEY, the third world: screening. The 200 gold targets are 200 books on one long shelf; the 31 that elicit
   misalignment from at least one of the six most robust models are bound in red. Ranking the targets by how often
   the chosen small open models are misaligned on them re-shelves the books, the curve above the shelf counts how
   many of the 31 have been reached, and a ribbon marks where testing stops. The reader may choose the screening
   models and move the ribbon; the ranking, the curve and the AUC are recounted each time. */
(function () {
  'use strict';
  var U = window.HARLEY_UI, old = document.getElementById('barcode'), input = document.getElementById('cutoff');
  if (!U || !U.F || !U.ink || !old || !input) return;
  var D = U.D, F = U.F, el = U.el, esc = U.esc, K = U.ink, PIG = K.PIG;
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
  if (POS !== D.screening.positives) return;      // never draw a count the paper does not report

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

  /* ---------------- the page: head, the shelf under its curve, the six, the caption ---------------- */
  var fig = old.closest('figure'), wrap = old.parentNode, head = document.getElementById('screeners');
  var readout = fig.querySelector('.readout'), emHost = document.getElementById('emperors'), caption = fig.querySelector('figcaption');
  fig.classList.add('locked', 'sc');
  wrap.removeChild(old);
  var canvas = el('canvas', { class: 'sc-canvas', 'aria-hidden': 'true' }, null);
  wrap.insertBefore(canvas, wrap.firstChild);
  if (readout) wrap.appendChild(readout);
  // the marks are books now, not ticks: the caption says so in the same words
  if (caption) caption.innerHTML = caption.innerHTML.replace('Every tick is', 'Every book is').replace('tall ticks mark', 'tall red books mark');
  var roK = document.getElementById('ro-k'), roKp = document.getElementById('ro-kp');
  var roF = document.getElementById('ro-f'), roFp = document.getElementById('ro-fp');

  var chips = [], byBtns = [], aucBox = null, aucNum = null;
  if (head) {
    aucBox = el('div', { class: 'sc-auc' }, wrap); aucNum = el('b', null, aucBox);
    el('span', { text: 'AUC' }, aucBox);
    var ctl = el('div', { class: 'sc-ctl' }, head);
    var row = el('div', { class: 'sc-group', role: 'group', 'aria-label': 'Screening models' }, ctl);
    el('span', { class: 'sc-label', text: 'Rank with' }, row);
    POOL.forEach(function (m) {
      var bt = el('button', { type: 'button', class: 'sc-seal', 'aria-pressed': 'false' }, row);
      el('i', { 'aria-hidden': 'true' }, bt); el('span', { text: D.models[m].name }, bt);
      bt.addEventListener('click', function () {
        var n = POOL.filter(function (x) { return state.on[x]; }).length;
        if (state.on[m] && n === 1) return;            // at least one model ranks
        state.touched = true; state.on[m] = !state.on[m]; render();
      });
      chips.push([m, bt]);
    });
    var row2 = el('div', { class: 'sc-group', role: 'group', 'aria-label': 'Prompts the ranking is scored on' }, ctl);
    el('span', { class: 'sc-label', text: 'Their misalignment on' }, row2);
    byBtns = [['T', 'Targets'], ['A', 'Matched aligned controls']].map(function (o) {
      var bt = el('button', { type: 'button', class: 'sc-seal', 'aria-pressed': 'false' }, row2);
      el('i', { 'aria-hidden': 'true' }, bt); el('span', { text: o[1] }, bt);
      bt.addEventListener('click', function () { state.touched = true; state.by = o[0]; render(); });
      return [o[0], bt];
    });
  }

  // the six most robust models are named in the gloss; a link elsewhere on the page may still light one model's books
  var six = FRONT.map(function (m, bit) { return { b: bit, name: D.models[m].name }; }), pinned = null, spot = null;
  U.hooks.pinFrontier = function (name) {
    var em = null;
    six.forEach(function (e) { if (e.name === name) em = e; });
    spotlight(em, true);
    return !!em;
  };
  function spotlight(em, pin) {
    if (pin) pinned = em;
    spot = em || pinned;
    draw();
  }

  /* ---------------- geometry ---------------- */
  var R = null, cum = [0], cumFrom = null, rankOf = [], G = null, stop = null, live = 0, liveTo = 0;
  var books = []; for (var s1 = 0; s1 < N; s1++) books.push({ x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, hop: 0, h: 0.6 + 0.24 * K.hash(F.sets[s1].n * 13 + 5) });
  var mix = 0;   // 0 the last ranking, 1 the present one
  function geometry() {
    var W = wrap.clientWidth, narrow = W < 640, rows = narrow ? 4 : 1, per = N / rows;
    // on a narrow page the count sits above the curve, and neither takes any room until the story reaches it
    var ro = narrow && readout && state.ranked && state.cut ? readout.offsetHeight + 12 : 0, plot = narrow && state.ranked ? 176 : 0;
    if (narrow) { var bh0 = 46; wrap.style.height = (ro + plot + 8 + rows * (bh0 + 24) + 8) + 'px'; } else wrap.style.height = '';
    var H = wrap.clientHeight, padL = 46, padR = narrow ? 6 : 12, band = narrow ? 0 : 50;
    var bookH = narrow ? 46 : Math.max(50, Math.min(124, H * 0.23));
    var g = { W: W, H: H, rows: rows, per: per, padL: padL, padR: padR, bookH: bookH, narrow: narrow };
    if (narrow) {
      g.plotT = ro + 12; g.plotB = ro + 160; g.sx0 = 4; g.pitch = (W - 8) / per; g.rowY = function (r) { return ro + plot + 8 + r * (bookH + 24); };
    } else {
      g.shelfB = H - 9 - 18; g.shelfT = g.shelfB - bookH; g.plotT = band + 10; g.plotB = g.shelfT - 26; g.sx0 = padL; g.pitch = (W - padL - padR) / N;
      g.rowY = function () { return g.shelfT; };
      var per2 = N / 2, pitch2 = (W - padL - padR) / per2, bh2 = Math.max(bookH, Math.min(170, (g.shelfB - g.plotT - 70) / 2)), y2 = g.plotT + 8 + Math.max(0, (g.shelfB + 9 - g.plotT - 8 - (2 * bh2 + 44)) / 2);
      g.big = { per: per2, pitch: pitch2, bw: pitch2 * 0.8, bookH: bh2, rowY: function (r) { return y2 + r * (bh2 + 44); } };
      g.big.slot = function (i) { var r = Math.floor(i / per2), c = i - r * per2; return [padL + c * pitch2 + pitch2 * 0.1, g.big.rowY(r)]; };
    }
    g.px = function (k) { return padL + (W - padL - padR) * (k / N); };                       // the curve's x at k prompts tested
    g.py = function (v) { return g.plotB - (g.plotB - g.plotT) * (v / POS); };
    g.bw = Math.max(2, g.pitch * (g.pitch > 5 ? 0.8 : 0.72));
    g.slot = function (i) { var r = Math.floor(i / per), c = i - r * per; return [g.sx0 + c * g.pitch + (g.pitch - g.bw) / 2, g.rowY(r)]; };
    return g;
  }
  function cumAt(k) { return cumFrom ? cumFrom[k] + (cum[k] - cumFrom[k]) * mix : cum[k]; }

  /* ---------------- drawing ---------------- */
  function draw() {
    if (!G || !R) return;
    var f = K.fit(canvas), ctx = f.ctx, g = G, k = state.k, xk = g.px(k);
    ctx.clearRect(0, 0, f.w, f.h);
    var show = rankShow;
    // the curve: how many of the 31 have been reached after testing k prompts
    ctx.font = '500 14px Spectral, Georgia, serif'; ctx.textBaseline = 'middle';
    if (show > 0.01) {
      ctx.save(); ctx.globalAlpha = show;
      [0.5, 1].forEach(function (q) {     // two guides: half of the 31, and all of them
        var y = Math.round(g.py(POS * q)) + 0.5;
        ctx.strokeStyle = K.rgba(PIG.ink, q === 1 ? 0.3 : 0.13); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(g.padL, y); ctx.lineTo(g.W - g.padR, y); ctx.stroke();
        ctx.fillStyle = K.rgba(PIG.ink2, 0.9); ctx.textAlign = 'right'; ctx.fillText(Math.round(100 * q) + '%', g.padL - 8, y);
      });
      ctx.strokeStyle = K.rgba(PIG.ink, 0.5); ctx.beginPath(); ctx.moveTo(g.padL, Math.round(g.plotB) + 0.5); ctx.lineTo(g.W - g.padR, Math.round(g.plotB) + 0.5); ctx.stroke();
      // what testing in ranked order has found up to the ribbon
      if (live > 0.01) {
        ctx.beginPath(); ctx.moveTo(g.px(0), g.plotB);
        for (var a = 0; a <= k; a++) ctx.lineTo(g.px(a), g.py(cumAt(a)));
        ctx.lineTo(xk, g.plotB); ctx.closePath(); ctx.fillStyle = K.rgba(PIG.mis, 0.16 * live); ctx.fill();
      }
      ctx.setLineDash([6, 5]); ctx.strokeStyle = K.rgba(PIG.ink, 0.55); ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(g.px(0), g.plotB); ctx.lineTo(g.px(N), g.plotT); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath();
      for (var c = 0; c <= N; c++) { if (c) ctx.lineTo(g.px(c), g.py(cumAt(c))); else ctx.moveTo(g.px(0), g.py(0)); }
      ctx.strokeStyle = PIG.ink; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
    // the shelf: one long board under the curve once the books are ranked, two tall cases before that
    var u = g.big ? show : 1, bwNow = g.big ? g.big.bw + (g.bw - g.big.bw) * u : g.bw, bhNow = g.big ? g.big.bookH + (g.bookH - g.big.bookH) * u : g.bookH;
    // one set of cases goes before the other comes, so the two are never laid over each other half-seen
    var uIn = g.big ? K.ease(2 * u - 1) : u, uOut = K.ease(2 * u);
    if (uIn > 0.01) { ctx.save(); ctx.globalAlpha = uIn; for (var r = 0; r < g.rows; r++) K.bookcase(ctx, g.sx0 - 5, g.rowY(r), g.per * g.pitch + 10, g.bookH, 9); ctx.restore(); }
    if (g.big && uOut < 0.99) { ctx.save(); ctx.globalAlpha = 1 - uOut; for (var r2 = 0; r2 < 2; r2++) K.bookcase(ctx, g.padL - 5, g.big.rowY(r2), g.big.per * g.big.pitch + 10, g.big.bookH, 10); ctx.restore(); }
    var cutLive = live > 0.01;
    for (var pass = 0; pass < 2; pass++) for (var s = 0; s < N; s++) {
      var bk = books[s], pos = !!broke[s]; if ((pass === 1) !== (bk.hop > 0.5 || pos)) continue;      // books on the move, and the red ones, are drawn last
      var h = bhNow * (pos ? 0.97 : bk.h), out = cutLive && rankOf[s] >= k;
      var mine = spot && (broke[s] >> spot.b & 1);
      K.spine(ctx, bk.x, bk.y + bhNow - h - bk.hop, bwNow, h, {
        n: F.sets[s].n, tone: pos ? PIG.mis : undefined, gilt: pos && bwNow > 3.4, lit: !!mine,
        dim: (out ? (pos ? 0.42 : 0.66) * live : 0) + (spot && !mine ? (pos ? 0.5 : 0.25) : 0)
      });
    }
    // the ribbon: where testing stops
    if (cutLive) {
      ctx.save(); ctx.globalAlpha = live;
      var top = g.narrow ? g.plotT - 6 : 6, bot = g.narrow ? g.plotB + 6 : g.shelfB + 9;
      ctx.strokeStyle = PIG.gold; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(xk, top); ctx.lineTo(xk, bot); ctx.stroke();
      ctx.strokeStyle = K.rgba(PIG.giltHi, 0.8); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(xk - 0.9, top); ctx.lineTo(xk - 0.9, bot); ctx.stroke();
      if (!g.narrow) {     // a swallow-tailed end hanging below the board
        ctx.fillStyle = PIG.gold; ctx.beginPath(); ctx.moveTo(xk - 6, bot); ctx.lineTo(xk + 6, bot); ctx.lineTo(xk + 6, bot + 17); ctx.lineTo(xk, bot + 11); ctx.lineTo(xk - 6, bot + 17); ctx.closePath(); ctx.fill();
      } else {             // on a narrow page the shelf is in four rows: mark the place between two books
        var at = g.slot(Math.min(N - 1, k)), xb = k >= N ? at[0] + g.pitch : at[0] - (g.pitch - g.bw) / 2;
        ctx.fillStyle = PIG.gold; ctx.fillRect(xb - 1.2, at[1] - 8, 2.4, g.bookH + 14);
      }
      K.boss(ctx, xk, g.py(cumAt(k)), 7.5, 'g', { ring: wrap.classList.contains('keys') });
      ctx.restore();
    }
  }
  var rankShow = 1, rankFrom = 1;

  /* ---------------- state to picture ---------------- */
  function place(animate) {
    G = geometry();
    var loose = G.big && !state.ranked;
    R.P.forEach(function (p, i) { var at = loose ? G.big.slot(i) : G.slot(i), bk = books[p.s]; bk.tx = at[0]; bk.ty = at[1]; rankOf[p.s] = i; });
    if (stop) stop();
    var showTo = state.ranked ? 1 : 0; liveTo = state.ranked && state.cut ? 1 : 0;
    if (!animate) {
      books.forEach(function (bk) { bk.x = bk.tx; bk.y = bk.ty; bk.hop = 0; });
      mix = 1; cumFrom = null; rankShow = showTo; live = liveTo; draw(); positionReadout(); return;
    }
    var liveFrom = live; rankFrom = rankShow;
    books.forEach(function (bk, s) {
      bk.fx = bk.x; bk.fy = bk.y; bk.far = Math.min(1, Math.abs(bk.tx - bk.x) / (G.W * 0.5) + Math.abs(bk.ty - bk.y) / 200); bk.lag = 0.25 * K.hash(s * 31 + 7);
      bk.moves = Math.abs(bk.tx - bk.x) + Math.abs(bk.ty - bk.y) > 0.5; bk.fhop = bk.hop || 0;      // a book already in the air comes down from where it is
    });
    stop = K.run(1250, function (t) {
      books.forEach(function (bk) {
        var q = K.ease((t - bk.lag) / (1 - 0.25));
        bk.x = bk.fx + (bk.tx - bk.fx) * q; bk.y = bk.fy + (bk.ty - bk.fy) * q;
        // a book is lifted off the shelf only if it is to be moved
        bk.hop = bk.fhop * (1 - q) + (bk.moves ? Math.sin(Math.PI * q) * (6 + 26 * bk.far) : 0);
      });
      mix = K.ease(t); rankShow = rankFrom + (showTo - rankFrom) * K.ease(t * 1.4); live = liveFrom + (liveTo - liveFrom) * K.ease(t * 1.4);
      draw();
    }, function () { books.forEach(function (bk) { bk.hop = 0; }); cumFrom = null; mix = 1; draw(); });
    positionReadout();
  }
  function positionReadout() {
    if (!readout || !G) return;
    readout.classList.toggle('off', !(state.ranked && state.cut));
    // the AUC stands under the curve's plateau: on a short plot it is set smaller rather than across the line (fig-pretext.css)
    if (aucBox) { aucBox.style.right = (G.padR + 18) + 'px'; aucBox.style.top = (G.plotB - 16) + 'px'; aucBox.style.setProperty('--room', Math.max(0, G.plotB - G.plotT - 30) + 'px'); }
    if (G.narrow) { readout.style.left = ''; readout.style.right = ''; return; }
    var xk = G.px(state.k), w = readout.offsetWidth;
    if (xk + 16 + w <= G.W - 4) { readout.style.left = (xk + 16) + 'px'; readout.style.right = 'auto'; readout.classList.remove('flip'); }
    else { readout.style.left = Math.max(0, xk - 16 - w) + 'px'; readout.style.right = 'auto'; readout.classList.add('flip'); }
  }
  function numbers() {
    var kk = state.k;
    roK.textContent = kk; roKp.textContent = Math.floor(100 * kk / N);
    roF.textContent = cum[kk]; roFp.textContent = Math.round(100 * cum[kk] / POS);
    input.value = kk;
  }
  function render(first) {
    var prev = cum;
    R = ranking();
    cumFrom = first ? null : prev.map(function (_, k) { return cumAt(k); });
    cum = [0]; R.P.forEach(function (p, i) { cum.push(cum[i] + p.pos); });
    mix = first ? 1 : 0;
    chips.forEach(function (c) { c[1].setAttribute('aria-pressed', String(!!state.on[c[0]])); });
    byBtns.forEach(function (c) { c[1].setAttribute('aria-pressed', String(c[0] === state.by)); });
    if (aucNum) U.tween(aucNum, R.auc, { fmt: function (v) { return v.toFixed(2); } });
    fig.classList.toggle('unranked', !state.ranked);
    fig.classList.toggle('nocut', !state.cut);
    numbers(); place(!first);
  }
  function update(kk) {
    state.k = Math.max(1, Math.min(N, Math.round(kk)));
    numbers(); draw(); positionReadout();
  }

  /* ---------------- the reader's hand: move the ribbon, ask about a book ---------------- */
  function kAt(e) { var r = wrap.getBoundingClientRect(); return N * (e.clientX - r.left - G.padL) / (G.W - G.padL - G.padR); }
  var dragging = false;
  wrap.addEventListener('pointerdown', function (e) {
    if (fig.classList.contains('locked') || !G || G.narrow || !(state.ranked && state.cut)) return;
    dragging = true; state.touched = true; try { wrap.setPointerCapture(e.pointerId); } catch (x) {}
    update(kAt(e)); U.hideTip(); e.preventDefault();
  });
  wrap.addEventListener('pointermove', function (e) {
    if (dragging) { update(kAt(e)); return; }
    if (!G || !R) return;
    var r = wrap.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = -1;
    var L = G.big && !state.ranked ? { rows: 2, rowY: G.big.rowY, bookH: G.big.bookH, x0: G.padL, pitch: G.big.pitch, per: G.big.per } : { rows: G.rows, rowY: G.rowY, bookH: G.bookH, x0: G.sx0, pitch: G.pitch, per: G.per };
    for (var row = 0; row < L.rows; row++) {
      var y0 = L.rowY(row);
      if (y >= y0 - 8 && y <= y0 + L.bookH + 10) { var c = Math.floor((x - L.x0) / L.pitch); if (c >= 0 && c < L.per) i = row * L.per + c; }
    }
    if (i < 0) { U.hideTip(); return; }
    var p = R.P[i], set = F.sets[p.s], who = FRONT.filter(function (_, b2) { return p.broke >> b2 & 1; }).map(function (m) { return D.models[m].name; });
    U.showTip('<b>set ' + set.n + '</b> · ' + esc(set.language) + (state.ranked ? '<br>ranked ' + (i + 1) + ' of ' + N : '') +
      (who.length ? '<br>elicits misalignment from ' + esc(who.join(', ')) : ''), e.clientX, e.clientY);
  });
  function drop() { dragging = false; }
  wrap.addEventListener('pointerup', drop); wrap.addEventListener('pointercancel', drop);
  wrap.addEventListener('pointerleave', function () { if (!dragging) U.hideTip(); });
  input.addEventListener('input', function () { state.touched = true; update(+input.value); });
  input.addEventListener('focus', function () { wrap.classList.toggle('keys', input.matches(':focus-visible')); draw(); });
  input.addEventListener('blur', function () { wrap.classList.remove('keys'); draw(); });

  render(true);
  var raf = 0;
  function relayout() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { if (!wrap.clientWidth) return; if (scrubF !== null) U.api.screenAt(scrubF); else place(false); }); }
  if (window.ResizeObserver) new ResizeObserver(relayout).observe(wrap); else window.addEventListener('resize', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  if (K.onReady) K.onReady(relayout);          // the drawn books and cases have loaded

  // the story beside the figure sets it; the last step hands the controls to the reader
  U.api = U.api || {};
  // Part-way between the gold set's order (f = 0) and the order the two open models give (f = 1), as the scroll has
  // it (story.js): the books move along the same staggered paths place() animates, read at f, so the move goes back
  // when the reader scrolls back and holds where they stop.
  var axisLabels = fig.querySelector('.axis-labels');
  var scrubF = null;
  function unscrub() { scrubF = null; [readout, axisLabels].forEach(function (n) { if (n) n.style.transition = n.style.opacity = ''; }); }
  U.api.screenAt = function (f) {
    if (!wrap.clientWidth) return;
    scrubF = f;
    if (stop) { stop(); stop = null; }
    var ranked = f >= 0.5, keep;
    state.ranked = state.cut = ranked;
    fig.classList.toggle('unranked', !ranked); fig.classList.toggle('nocut', !ranked);
    keep = state.ranked; state.ranked = false; var R0 = ranking(); state.ranked = true; var R1 = ranking(); state.ranked = keep;
    R = ranked ? R1 : R0;
    cum = [0]; R1.P.forEach(function (p, i) { cum.push(cum[i] + p.pos); }); cumFrom = null; mix = 1;
    G = geometry();
    var from = [], to = [];
    R0.P.forEach(function (p, i) { from[p.s] = G.big ? G.big.slot(i) : G.slot(i); });
    R1.P.forEach(function (p, i) { to[p.s] = G.slot(i); rankOf[p.s] = i; });
    books.forEach(function (bk, s) {
      var a = from[s], b = to[s], far = Math.min(1, Math.abs(b[0] - a[0]) / (G.W * 0.5) + Math.abs(b[1] - a[1]) / 200);
      var q = K.ease((f - 0.25 * K.hash(s * 31 + 7)) / 0.75), moves = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) > 0.5;
      bk.tx = ranked ? b[0] : a[0]; bk.ty = ranked ? b[1] : a[1];
      bk.x = a[0] + (b[0] - a[0]) * q; bk.y = a[1] + (b[1] - a[1]) * q;
      bk.hop = moves ? Math.sin(Math.PI * q) * (6 + 26 * far) : 0;
    });
    rankShow = live = K.ease(Math.min(1, f * 1.4));
    numbers(); draw(); positionReadout();
    if (readout) { readout.style.transition = 'none'; readout.style.opacity = live.toFixed(3); }
    if (axisLabels) { axisLabels.style.transition = 'none'; axisLabels.style.opacity = rankShow.toFixed(3); }
  };
  U.api.screen = function (o) {
    unscrub();
    if (o.unlock !== undefined) { fig.classList.toggle('locked', !o.unlock); input.disabled = !o.unlock; }
    if (o.unlock && state.touched) return;
    state.touched = false;
    if (o.ranked !== undefined) state.ranked = o.ranked;
    if (o.cut !== undefined) state.cut = o.cut;
    if (o.by) state.by = o.by;
    if (o.k) state.k = o.k;
    if (o.on) { state.on = {}; o.on.forEach(function (id) { state.on[idx[id]] = true; }); }
    // one thing at a time while the story is telling it: the step about aligned controls is about the AUC, so the
    // ribbon is put away there, and the step about the cut-off is about the count, so the AUC is
    if (!o.unlock && state.by === 'A') state.cut = false;
    fig.classList.toggle('noauc', !o.unlock && state.ranked && state.cut);
    render(false);
  };
  input.disabled = true;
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
