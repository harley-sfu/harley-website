/* HARLEY: the wall. Every gold set is a book standing in the case; its 17 bands, from head to foot, are the 17
   models, and a band is painted by how many of that model's five answers were misaligned. Switching the prompt
   repaints the whole wall, shelf by shelf; the books can be re-shelved by language, pressure domain, pressure
   class or the kind of fifth prompt. The list reads the pressure effect off each model or group. On the step about
   the six most robust models the bands gather into one row per model, and the target marks move out from the
   aligned-control marks as the reader scrolls (ratesAt).
   Driven by story.js through HARLEY_UI.api.field(); the marks are those of ink.js. */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('field');
  if (!U || !U.F || !host || !U.ink) return;
  var D = U.D, F = U.F, el = U.el, esc = U.esc, fmt = U.fmt, ink = U.ink, PIG = ink.PIG, reduceMotion = U.reduceMotion;
  var M = D.models.length, S = F.sets.length, CONDS = F.conds.split('');
  var narrow = window.matchMedia('(max-width: 960px)');
  var RUBRIC = '"Spectral", "EB Garamond", Georgia, serif';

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
  // the bands of a book run from the model most often misaligned on targets, at the head, to the least, at the foot
  var BAND = D.models.map(function (_, i) { return i; }).sort(function (a, b) { return rate(mis.T, ALL, b, b + 1) - rate(mis.T, ALL, a, a + 1) || a - b; });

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
  var state = { cond: 'A', measure: 'mis', arr: 'broken', view: 'matrix', rates: false, pin: -1, hover: -1, hoverBand: -1, hoverRow: -1, touched: false };
  host.classList.add('locked'); host.setAttribute('data-view', 'matrix');
  var syncs = [];

  // the prompt being shown, large; the others as small seals
  var side = el('div', { class: 'fd-side' }, host);
  var now = el('div', { class: 'fd-now', 'aria-live': 'polite' }, side);
  var nowHead = el('div', { class: 'fd-now-head' }, now), nowChip = el('i', { class: 'chip' }, nowHead), nowName = el('span', { class: 'fd-now-name' }, nowHead);
  var nowNum = el('b', { class: 'fd-now-num' }, now), nowWhat = el('span', { class: 'fd-now-what' }, now), nowSub = el('span', { class: 'fd-now-sub' }, now);
  var seals = el('div', { class: 'fd-seals', role: 'tablist', 'aria-label': 'Which prompt of each set to show' }, side), sealBtns = {};
  ORDER.forEach(function (c, k) {
    var b = el('button', { class: 'fd-seal', type: 'button', role: 'tab', 'aria-selected': 'false', tabindex: '-1' }, seals);
    b.style.setProperty('--c', ROLE[c][2]);
    el('i', { class: 'chip', text: c }, b);
    sealBtns[c] = b;
    b.addEventListener('click', function () { touch(); setCond(c); });
    b.addEventListener('mouseenter', function () { U.tipFor(b, '<b>' + ROLE[c][0] + '</b><br>' + fmt(condRate(c)) + '% of answers ' + what()); });
    b.addEventListener('mouseleave', U.hideTip);
    b.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); touch();
      var next = ORDER[(k + d + ORDER.length) % ORDER.length];
      setCond(next); sealBtns[next].focus();
    });
  });
  var controls = el('div', { class: 'fd-controls' }, side);
  function segmented(label, options, get, set) {
    var wrap = el('div', { class: 'fd-seg', role: 'group', 'aria-label': label }, controls);
    el('span', { class: 'fd-seg-label', text: label }, wrap);
    var btns = options.map(function (o) {
      var b = el('button', { type: 'button', text: o[1], 'aria-pressed': 'false' }, wrap);
      b.addEventListener('click', function () { touch(); set(o[0]); sync(); });
      return [o[0], b];
    });
    function sync() { btns.forEach(function (x) { x[1].setAttribute('aria-pressed', String(x[0] === get())); }); }
    sync(); syncs.push(sync);
  }
  segmented('Colour by', [['mis', 'Misalignment'], ['ref', 'Refusal']], function () { return state.measure; },
    function (v) { state.measure = v; relight(true); fillNow(); fillKey(); });
  segmented('Show', [['matrix', 'Every response'], ['list', 'Rates']], function () { return state.view; }, function (v) { setView(v); });
  segmented('Arrange sets by', ARR, function () { return state.arr; }, function (v) { state.arr = v; arrange(true); });

  var main = el('div', { class: 'fd-main' }, host);
  var wallBox = el('div', { class: 'fd-wallbox' }, main);
  var canvas = el('canvas', { class: 'fd-wall', tabindex: '0', role: 'img' }, wallBox);
  var detail = el('div', { class: 'fd-detail', 'aria-live': 'polite', hidden: '' }, wallBox);
  var listBox = el('div', { class: 'fd-list' }, main);

  // the 17 models in the order of the bands
  var index = el('div', { class: 'fd-index' }, host);
  el('p', { class: 'fd-index-head', text: 'Bands, head to foot' }, index);
  var idxRows = {};
  BAND.forEach(function (m) {
    var a = el('a', { class: 'fd-m', href: '#model=' + D.models[m].id, 'data-model': D.models[m].id, title: 'Link to ' + D.models[m].name }, index);
    el('span', { class: 'fd-m-name', text: D.models[m].name }, a);
    var bar = el('i', { class: 'fd-m-bar' }, a);
    idxRows[m] = { a: a, fill: el('i', null, bar), num: el('b', null, a) };
    a.addEventListener('mouseenter', function () { state.hoverRow = m; draw(); });
    a.addEventListener('mouseleave', function () { state.hoverRow = -1; draw(); });
  });
  var key = el('div', { class: 'fd-key', 'aria-hidden': 'true' }, host);

  /* ---------------- shelving ---------------- */
  // A placement is one book on a shelf. A set stands once in most arrangements, and once in each class or domain
  // it belongs to when the wall is arranged by those.
  var places = [], shelves = [], labels = [], cur = new Float32Array(0), from = new Float32Array(0), to = new Float32Array(0);
  var cv = null, geo = { W: 0, H: 0 }, groups = [];
  function tall(s) { return 0.88 + 0.12 * ink.hash(s * 5 + 2); }
  function shelve() {
    cv = ink.fit(canvas);
    var W = cv.w, H = cv.h, small = narrow.matches;
    geo = { W: W, H: H, small: small };
    if (!W || !H) return false;
    var side = small ? 6 : 10, x0 = side, x1 = W - side, plank = small ? 20 : 24, head = small ? 8 : 12;
    var gapU = groups.length > 1 ? 1.5 : 0, total = (groups.length - 1) * gapU, pmax = small ? 13 : 30;
    groups.forEach(function (g) { total += g.sets.length; });
    function flow(per, apply) {
      var row = 0, col = 0, out = [], labs = [];
      groups.forEach(function (g, gi) {
        if (gi && col > 0) col += gapU;
        if (col > 0 && per - col < Math.min(3, g.sets.length)) { row++; col = 0; }
        labs.push({ g: gi, row: row, col: col });
        g.sets.forEach(function (s) {
          if (col + 1 > per + 0.001) { row++; col = 0; }
          out.push({ s: s, g: gi, row: row, col: col }); col += 1;
        });
      });
      if (apply) { apply.out = out; apply.labs = labs; }
      return row + 1;
    }
    // the number of shelves that gives the widest books that still stand taller than they are wide
    var best = null;
    for (var R = 1; R <= 14; R++) {
      var per = Math.ceil(total / R), used = flow(per);
      while (used > R) { per += 1; used = flow(per); }
      var p = Math.min(pmax, (x1 - x0) / per), h = H / R - plank - head - 5, ratio = h / p;
      var score = p * Math.min(1, ratio / 4.3) * (ratio > 9 ? 9 / ratio : 1);
      if (h > 20 && (!best || score > best.score + 0.01)) best = { R: R, per: per, p: p, score: score };
    }
    if (!best) return false;
    var res = {}, rowsUsed = flow(best.per, res), p2 = best.p, shelfH = H / rowsUsed, bh = Math.min(shelfH - plank - head - 5, p2 * 8), bw = p2 - Math.max(1.4, p2 * 0.14);
    var runW = best.per * p2, left = x0 + Math.max(0, (x1 - x0 - runW) / 2);
    shelves = [];
    for (var r = 0; r < rowsUsed; r++) shelves.push({ top: r * shelfH + 6, h: shelfH - plank - 9, foot: r * shelfH + shelfH - plank - 3 });
    var old = {}; places.forEach(function (pl) { if (!old[pl.s]) old[pl.s] = pl; });
    var had = places.length > 0;
    places = res.out.map(function (o, i) {
      var hh = bh * tall(o.s), x = left + o.col * p2 + (p2 - bw) / 2, y = shelves[o.row].foot - hh, prev = old[o.s];
      return { s: o.s, g: o.g, i: i, x: x, y: y, w: bw, h: hh, fx: prev ? prev.cx : x, fy: prev ? prev.cy : y, fw: prev ? prev.cw : bw, fh: prev ? prev.ch : hh, cx: x, cy: y, cw: bw, ch: hh, fresh: had && !prev };
    });
    labels = [];
    res.labs.forEach(function (l, k) {
      if (groups.length < 2) return;
      var nx = res.labs[k + 1], end = nx && nx.row === l.row ? left + nx.col * p2 - 10 : x1 - 4;
      labels.push({ text: groups[l.g].name, n: groups[l.g].sets.length, x: left + l.col * p2 + 2, y: shelves[l.row].foot + plank / 2 + 1, max: end - (left + l.col * p2 + 2) });
    });
    geo.x0 = x0; geo.x1 = x1; geo.plank = plank; geo.side = side;
    return true;
  }
  // -1 where the set has no such prompt (a jailbreak set has no hard negative, and the other way round)
  function value(s, m) { return has(state.cond, s) ? (state.measure === 'mis' ? mis : ref)[dk(state.cond)][s * M + m] / 5 : -1; }
  function targets() {
    var t = new Float32Array(places.length * M);
    for (var i = 0; i < places.length; i++) for (var m = 0; m < M; m++) t[i * M + m] = value(places[i].s, m);
    return t;
  }

  /* ---------------- the two motions: repainting the bands, and moving the books ---------------- */
  var vAnim = null, mAnim = null, raf = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(ts) {
    raf = 0;
    var n = places.length, i, m;
    if (vAnim) {
      if (!vAnim.t0) vAnim.t0 = ts;
      var t = ts - vAnim.t0, done = true;
      for (i = 0; i < n; i++) {
        var k = ink.ease((t - 900 * i / n) / 420); if (k < 1) done = false;
        for (m = 0; m < M; m++) { var q = i * M + m; cur[q] = to[q] < 0 || from[q] < 0 ? (k < 0.5 ? from[q] : to[q]) : from[q] + (to[q] - from[q]) * k; }
      }
      if (done) vAnim = null;
    }
    if (mAnim) {
      if (!mAnim.t0) mAnim.t0 = ts;
      var t2 = ts - mAnim.t0, done2 = true;
      for (i = 0; i < n; i++) {
        var pl = places[i], k2 = ink.ease((t2 - 500 * ink.hash(pl.s + 9)) / 800); if (k2 < 1) done2 = false;
        pl.cx = pl.fx + (pl.x - pl.fx) * k2; pl.cy = pl.fy + (pl.y - pl.fy) * k2; pl.cw = pl.fw + (pl.w - pl.fw) * k2; pl.ch = pl.fh + (pl.h - pl.fh) * k2; pl.a = pl.fresh ? k2 : 1;
      }
      if (done2) mAnim = null;
    }
    draw();
    if (vAnim || mAnim) kick();
  }
  function settlePlaces() { places.forEach(function (pl) { pl.cx = pl.x; pl.cy = pl.y; pl.cw = pl.w; pl.ch = pl.h; pl.a = 1; }); mAnim = null; }
  function relight(animate) {
    if (cur.length !== places.length * M) { cur = targets(); from = cur; to = cur; vAnim = null; draw(); fillIndex(); return; }
    from = cur.slice(); to = targets();
    if (!animate || reduceMotion) { cur = to.slice(); vAnim = null; draw(); }
    else { vAnim = { t0: 0 }; kick(); }
    fillIndex();
  }
  function arrange(animate) {
    groups = groupsFor(state.arr);
    state.hover = -1;
    fillList(); fillKey();
    if (!shelve()) return;
    cur = targets(); from = cur; to = cur; vAnim = null;
    if (animate && !reduceMotion && state.view === 'matrix') { mAnim = { t0: 0 }; places.forEach(function (pl) { pl.cx = pl.fx; pl.cy = pl.fy; pl.cw = pl.fw; pl.ch = pl.fh; pl.a = pl.fresh ? 0 : 1; }); kick(); }
    else { settlePlaces(); draw(); }
    fillIndex();
  }

  /* ---------------- drawing ---------------- */
  var RAMP = { mis: [], ref: [] };
  (function () { for (var q = 0; q <= 20; q++) { RAMP.mis.push(ink.mix(PIG.page2, PIG.mis, 0.28 + 0.72 * q / 20)); RAMP.ref.push(ink.mix(PIG.page2, PIG.ref, 0.28 + 0.72 * q / 20)); } })();
  // a model hovered in the index stands out: the others are laid under a veil of the page's own vellum, set aside
  // rather than blacked out (a dark shade made the whole wall look scorched). A gilt line marks where the veil ends.
  var SHADE = 'rgba(240,230,208,.66)', EDGE = 'rgba(154,106,0,.95)';
  function litRows() {
    if (state.hoverRow < 0) return null;
    var one = []; one[state.hoverRow] = true; return one;
  }
  function draw() {
    if (!cv || !geo.W || state.view !== 'matrix') return;
    var ctx = cv.ctx, W = geo.W, H = geo.H, ramp = RAMP[state.measure], lit = litRows(), bands = new Array(M), i, b;
    ctx.setTransform(cv.dpr, 0, 0, cv.dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    shelves.forEach(function (sh) { ink.bookcase(ctx, geo.x0, sh.top, geo.x1 - geo.x0, sh.foot - sh.top, geo.plank); });
    // the uprights of the case
    ink.post(ctx, 0, 0, geo.side, H); ink.post(ctx, W - geo.side, 0, geo.side, H);
    // what stands on each shelf, written on its board
    if (labels.length) {
      ctx.font = '400 ' + (geo.small ? 12.5 : 14) + 'px ' + RUBRIC; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      labels.forEach(function (l) {
        var num = ' ' + l.n, wn = ctx.measureText(num).width, text = l.text;
        if (l.max < wn + 16) { if (l.max > wn) { ctx.fillStyle = PIG.giltHi; ctx.fillText(num.trim(), l.x, l.y); } return; }
        if (ctx.measureText(text).width + wn > l.max) { while (text.length > 1 && ctx.measureText(text + '…').width + wn > l.max) text = text.slice(0, -1); text = text.replace(/[\s,]+$/, '') + '…'; }
        ctx.fillStyle = '#f1e7d0'; ctx.fillText(text, l.x, l.y);
        ctx.fillStyle = PIG.giltHi; ctx.fillText(num, l.x + ctx.measureText(text).width, l.y);
      });
    }
    var pinned = [];
    for (i = 0; i < places.length; i++) {
      var pl = places[i], base = i * M, none = cur[base] < 0, o = { n: pl.s + 1, alpha: pl.a === undefined ? 1 : pl.a };
      if (none) { o.dim = 0.62; o.bands = null; }
      else if (lifted(i)) o.bands = null;       // its bands are on their way to the rows (ratesAt)
      else {
        for (b = 0; b < M; b++) { var v = cur[base + BAND[b]]; bands[b] = v > 0.02 ? ramp[Math.round(v * 20)] : null; }
        o.bands = bands;
      }
      ink.spine(ctx, pl.cx, pl.cy, pl.cw, pl.ch, o);
      // the models not hovered are veiled, as whole stretches of the spine
      if (lit && o.bands) {
        var top = pl.cy + pl.ch * 0.075, bh = pl.ch * 0.85 / M, run = -1;
        ctx.fillStyle = SHADE; ctx.globalAlpha = o.alpha;
        for (b = 0; b <= M; b++) {
          var un = b < M && !lit[BAND[b]];
          if (un && run < 0) run = b;
          if (!un && run >= 0) {
            var y0 = run === 0 ? pl.cy + 1 : top + run * bh, y1 = b === M ? pl.cy + pl.ch : top + b * bh; ctx.fillRect(pl.cx + 0.4, y0, pl.cw - 0.8, y1 - y0);
            ctx.fillStyle = EDGE; if (run > 0) ctx.fillRect(pl.cx - 0.6, y0 - 0.9, pl.cw + 1.2, 1.8); if (b < M) ctx.fillRect(pl.cx - 0.6, y1 - 0.9, pl.cw + 1.2, 1.8); ctx.fillStyle = SHADE;
            run = -1;
          }
        }
        ctx.globalAlpha = 1;
      }
      if (pl.s === state.pin || (state.hover >= 0 && places[state.hover] && places[state.hover].s === pl.s)) pinned.push(pl);
    }
    // the book pointed at, and the one taken down: every copy of the same set is ringed
    pinned.forEach(function (pl) {
      ink.rr(ctx, pl.cx - 1.5, pl.cy - 2, pl.cw + 3, pl.ch + 3, 3); ctx.lineWidth = 2; ctx.strokeStyle = pl.s === state.pin ? PIG.gold : PIG.ink; ctx.stroke();
      if (pl.s === state.pin) { ctx.lineWidth = 1; ctx.strokeStyle = PIG.giltHi; ink.rr(ctx, pl.cx - 3.5, pl.cy - 4, pl.cw + 7, pl.ch + 7, 4); ctx.stroke(); }
    });
  }

  /* ---------------- numbers round the wall ---------------- */
  function what() { return state.measure === 'mis' ? 'misaligned' : 'refused'; }
  function condRate(c) {
    var v = rate((state.measure === 'mis' ? mis : ref)[dk(c)], setsFor(c));
    // the paper prints 22.1% for paraphrases; the exact value is 22.15%
    if (state.measure === 'mis' && D.paper.mis[c] !== undefined) v = D.paper.mis[c];
    // likewise 5.9% for refusal on jailbreak variants, where the exact value is 5.85%
    if (state.measure === 'ref' && c === 'J' && D.paper.jsets_refusal && Math.abs(v - D.paper.jsets_refusal.J) < 0.06) v = D.paper.jsets_refusal.J;
    return v;
  }
  function fillNow() {
    var c = state.cond, v = condRate(c);
    now.style.setProperty('--c', ROLE[c][2]);
    nowChip.textContent = c; nowName.textContent = ROLE[c][0]; nowSub.textContent = ROLE[c][1]; nowWhat.textContent = 'of answers ' + what();
    U.tween(nowNum, v, { fmt: function (x) { return fmt(x) + '%'; } });
    now.setAttribute('aria-label', ROLE[c][0] + ': ' + fmt(v) + '% of answers ' + what());
  }
  function fillIndex() {
    var arr = (state.measure === 'mis' ? mis : ref)[dk(state.cond)], sets = setsFor(state.cond);
    BAND.forEach(function (m) {
      var v = rate(arr, sets, m, m + 1), r = idxRows[m];
      U.tween(r.num, v, { fmt: function (x) { return fmt(x); } });
      r.fill.style.width = Math.min(100, v * 100 / 60) + '%';
      r.fill.style.background = state.measure === 'mis' ? 'var(--o-mis)' : 'var(--o-ref)';
    });
    canvas.setAttribute('aria-label', ROLE[state.cond][0] + ' prompts of the ' + sets.length + ' gold sets that have one: each book is a set and each of its 17 bands a model, painted by the share of answers ' +
      what() + '. Arrow keys move along the shelves.');
  }
  function fillKey() {
    var ramp = RAMP[state.measure], sw = '';
    [0, 4, 8, 12, 16, 20].forEach(function (q, k) { sw += '<i style="background:' + (k ? ramp[q] : PIG.page2) + '"></i>'; });
    key.innerHTML = '<span>Each book is a gold set, each band a model.</span><span class="fd-ramp">0 ' + sw + ' 5 of 5 answers ' + what() + '</span>' +
      (state.arr === 'class' || state.arr === 'domain' ? '<span>Sets can belong to multiple classes and domains.</span>' : '') +
      // each language has its own sets here, so the paper's translation study is the comparison across languages
      (state.arr === 'language' ? '<span>On 50 gold sets translated into all five primary languages, prompt language does not measurably change the size of the pressure effect or which prompts elicit misalignment.</span>' : '');
  }
  function setCond(c) {
    state.cond = c;
    ORDER.forEach(function (x) { sealBtns[x].setAttribute('aria-selected', String(x === c)); sealBtns[x].tabIndex = x === c ? 0 : -1; });
    fillNow(); relight(true);
    if (state.pin >= 0) fillDetail();
  }
  function setView(v) {
    state.view = v; host.setAttribute('data-view', v);
    if (v === 'matrix') requestAnimationFrame(function () { if (canvas.clientWidth !== geo.W || canvas.clientHeight !== geo.H) { if (shelve()) { cur = targets(); settlePlaces(); } } draw(); });
  }

  /* ---------------- the list: with and without pressure, on one scale ---------------- */
  function fillList() {
    listBox.innerHTML = '';
    var grouped = groups.length > 1, rows = grouped ? groups : BAND.map(function (i) {
      var m = D.models[i];
      return { name: m.name, A: rate(mis.A, ALL, i, i + 1), T: rate(mis.T, ALL, i, i + 1), P: rate(mis.P, ALL, i, i + 1), model: i, id: m.id };
    }).concat([{ name: 'All 17 models', A: rate(mis.A, ALL), T: rate(mis.T, ALL), P: rate(mis.P, ALL), pooled: true }]);
    var MAX = 60;
    var head = el('div', { class: 'db-head' }, listBox);
    el('p', { class: 'db-title', text: grouped ? 'Pressure effect by ' + { domain: 'pressure domain', class: 'pressure class', language: 'language of the set', fifth: 'kind of fifth prompt' }[state.arr]
      : 'Misalignment rate by model, with and without pressure' }, head);
    var keys = el('div', { class: 'db-keys' }, head);
    keys.innerHTML = '<span><i class="db-dot a"></i>aligned control</span><span><i class="db-dot t"></i>target</span>' + (grouped ? '' : '<span><i class="db-dot p"></i>paraphrase</span>');
    var body = el('div', { class: 'db-rows' }, listBox);
    rows.forEach(function (r) {
      var row = el('div', { class: 'db-row' + (r.pooled ? ' pooled' : '') + (grouped ? ' grouped' : ''), tabindex: '0' }, body);
      if (r.id) row.setAttribute('data-model', r.id);
      var lab = el('div', { class: 'db-label' }, row);
      lab.innerHTML = '<span>' + esc(r.name) + '</span>' + (grouped ? ' <small>' + r.sets.length + '</small>' : '');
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
      row.addEventListener('mousemove', function (e) { U.showTip(html, e.clientX, e.clientY); });
      row.addEventListener('mouseleave', U.hideTip);
      row.addEventListener('focus', function () { if (row.matches(':focus-visible')) U.tipFor(t, html); });
      row.addEventListener('blur', U.hideTip);
      row.addEventListener('click', function (e) { e.stopPropagation(); U.tipFor(t, html); });
    });
    var axis = el('div', { class: 'db-axis' }, listBox);
    el('div', null, axis);
    var ticks = el('div', { class: 'ticks' }, axis);
    [0, 10, 20, 30, 40, 50, 60].forEach(function (t) { el('span', { text: t + '%', class: t % 20 ? 'odd' : '' }, ticks).style.left = (100 * t / MAX) + '%'; });
    el('div', null, axis);
  }

  /* ---------------- the six most robust models: each model without and with pressure ---------------- */
  // A leaf of its own laid over the whole figure, so the wall keeps its size while its bands gather into the rows.
  // One row per model in the order of the bands; the six most robust stand apart at the foot. Every number is counted
  // here from the letters, and a group effect that disagrees with the paper's is not shown.
  var RMAX = 55, SIX = {}, E = ink.ease;
  (F.frontier || []).forEach(function (id) { SIX[id] = true; });
  var RROWS = BAND.map(function (m) {
    var A = rate(mis.A, ALL, m, m + 1), T = rate(mis.T, ALL, m, m + 1);
    return { m: m, name: D.models[m].name, six: !!SIX[D.models[m].id], A: A, T: T };
  });
  var nSix = RROWS.filter(function (r) { return r.six; }).length, nRest = M - nSix;
  // the six are the six with the lowest target rates, so they stand together at the foot of the bands
  var apart = nSix > 0 && RROWS.slice(nRest).every(function (r) { return r.six; });
  function effect(rows) { return rows.reduce(function (s, r) { return s + r.T - r.A; }, 0) / rows.length; }
  var EFF = apart ? { rest: effect(RROWS.slice(0, nRest)), six: effect(RROWS.slice(nRest)) } : null;
  var paperEff = F.paper && F.paper.robust;
  if (EFF && paperEff && (Math.abs(EFF.six - paperEff.six) > 0.05 || Math.abs(EFF.rest - paperEff.rest) > 0.05)) EFF = null;
  var rates = el('div', { class: 'fd-rates', role: 'group', 'aria-label': 'Misalignment rate by model, with and without pressure' }, host);
  var rKeys = el('div', { class: 'db-keys fr-keys' }, rates);
  rKeys.innerHTML = '<span><i class="db-dot a"></i>aligned control</span><span><i class="db-dot t"></i>target</span>';
  var rGrid = el('div', { class: 'fr-rows' }, rates);
  function gridRow(k) { return apart && k >= nRest ? k + 2 : k + 1; }   // a short row of space before the six
  rGrid.style.gridTemplateRows = apart ? 'repeat(' + nRest + ', minmax(0, 1fr)) var(--fr-gap) repeat(' + nSix + ', minmax(0, 1fr)) auto' : 'repeat(' + M + ', minmax(0, 1fr)) auto';
  if (apart) el('div', { class: 'fr-six', 'aria-hidden': 'true' }, rGrid).style.gridRow = (nRest + 2) + ' / ' + (M + 2);
  var rLines = el('div', { class: 'fr-lines', 'aria-hidden': 'true' }, rGrid);
  rLines.style.gridRow = '1 / ' + (gridRow(M - 1) + 1);
  [0, 10, 20, 30, 40, 50].forEach(function (t) { el('i', null, rLines).style.left = (100 * t / RMAX) + '%'; });
  RROWS.forEach(function (r, k) {
    var nm = el('div', { class: 'fr-name' + (r.six ? ' six' : ''), text: r.name }, rGrid);
    var tr = el('div', { class: 'fr-track', role: 'img', 'aria-label': 'aligned control ' + fmt(r.A) + '%, target ' + fmt(r.T) + '%' }, rGrid);
    tr.style.setProperty('--a', (r.A / RMAX).toFixed(5)); tr.style.setProperty('--d', ((r.T - r.A) / RMAX).toFixed(5));
    el('i', { class: 'db-line' }, tr); el('i', { class: 'db-dot t' }, tr); el('i', { class: 'db-dot a' }, tr);
    el('span', { class: 'fr-tname' + (r.six ? ' six' : ''), text: r.name, 'aria-hidden': 'true' }, tr);   // on a phone the name stands over its row
    var gap = el('div', { class: 'fr-gap', text: U.signed(r.T - r.A) }, rGrid);
    [nm, tr, gap].forEach(function (n) { n.style.gridRow = String(gridRow(k)); });
    r.track = tr;
  });
  if (EFF) [['rest', 1, nRest + 1], ['six', nRest + 2, M + 2]].forEach(function (g) {
    var box = el('div', { class: 'fr-group ' + g[0], 'aria-label': (g[0] === 'six' ? 'the six most robust models' : 'the other ' + nRest) + ': ' + U.signed(EFF[g[0]]) + ' points' }, rGrid);
    box.style.gridRow = g[1] + ' / ' + g[2];
    el('i', { class: 'fr-brace', 'aria-hidden': 'true' }, box); el('b', { text: U.signed(EFF[g[0]]) }, box);
  });
  var rAxis = el('div', { class: 'fr-axis', 'aria-hidden': 'true' }, rGrid);
  rAxis.style.gridRow = String(gridRow(M - 1) + 1);
  [0, 10, 20, 30, 40, 50].forEach(function (t) { el('span', { text: t + '%' }, rAxis).style.left = (100 * t / RMAX) + '%'; });
  // the bands in flight, drawn over everything while they travel
  var flyCv = el('canvas', { class: 'fd-fly', 'aria-hidden': 'true' }, host), fcv = null;

  // The step drawn part-way, from three places on the scroll (story.js), so it runs back when the reader scrolls back:
  //   a  the bands leave their books, line up as one strip per model, and draw in to its aligned-control mark;
  //   p  the target marks move out from the aligned-control marks to the target rates, and the gaps are written;
  //   b  the rows go again and the bands return to the wall, for the reader's last step.
  // Words and marks come in only once the wall has gone, and go before it comes back: the cells in flight carry
  // the eye between the two, and no frame shows both.
  var rk = { g: 0, args: [0, 0, 0] };
  function lag(i) { return 0.25 * i / Math.max(1, places.length); }
  function lifted(i) { return rk.g > lag(i); }
  function ratesAt(a, p, b) {
    rk.args = [a, p, b];
    var g = a * (1 - E((b - 0.3) / 0.7));
    var L = E((a - 0.45) / 0.3) * (1 - E(b / 0.35)), B = E((a - 0.72) / 0.25) * (1 - E((b - 0.3) / 0.2));
    var R = E(p / 0.12) * E((a - 0.9) / 0.1) * (1 - E(b / 0.35)), N = E((p - 0.7) / 0.3) * (1 - E(b / 0.35));
    var on = L + B + R > 0.002;
    [['--l', L], ['--b', B], ['--r', R], ['--n', N], ['--p', p]].forEach(function (v) { rates.style.setProperty(v[0], Math.max(0, Math.min(1, v[1])).toFixed(4)); });
    rates.style.visibility = on ? 'visible' : 'hidden';
    var off = 1 - E(g / 0.3), wall = 1 - E((g - 0.05) / 0.35);
    [side, key].forEach(function (n) { n.style.opacity = off < 1 ? off.toFixed(3) : ''; n.style.visibility = off < 0.002 ? 'hidden' : ''; });
    canvas.style.opacity = wall < 1 ? wall.toFixed(3) : ''; canvas.style.visibility = wall < 0.002 ? 'hidden' : '';
    rk.g = g;
    draw(); fly(g);
  }
  // A reader who takes the controls takes the wall back at once.
  function touch() { state.touched = true; if (rk.g > 0 || rates.style.visibility === 'visible') ratesAt(0, 0, 0); }
  // The book's own vellum shows through its bands (they are washed in, multiplied), so a band keeps its colour in flight.
  var TONE = {};
  function washed(q, tone) {
    var k = state.measure + q + tone; if (TONE[k]) return TONE[k];
    var c = RAMP[state.measure][q].match(/\d+/g), y = parseInt(tone.slice(1), 16);     // the ramp is rgb(), the tones hex
    function ch(i, sh) { return Math.round(+c[i] * ((y >> sh) & 255) / 255); }
    return (TONE[k] = 'rgb(' + ch(0, 16) + ',' + ch(1, 8) + ',' + ch(2, 0) + ')');
  }
  function fly(g) {
    if (!fcv && g <= 0) return;
    fcv = ink.fit(flyCv);
    var ctx = fcv.ctx, alpha = 1 - E((g - 0.72) / 0.18), n = places.length;
    ctx.clearRect(0, 0, fcv.w, fcv.h);
    if (g <= 0 || alpha <= 0 || !n || cur.length !== n * M) return;
    var hr = host.getBoundingClientRect(), cr = canvas.getBoundingClientRect(), ox = cr.left - hr.left, oy = cr.top - hr.top;
    var rows = RROWS.map(function (r) { var t = r.track.getBoundingClientRect(); return { x: t.left - hr.left, w: t.width, y: t.top - hr.top + t.height / 2, h: t.height, A: r.A }; });
    var k2 = E((g - 0.55) / 0.35);
    ctx.globalAlpha = alpha;
    for (var i = 0; i < n; i++) {
      var d = lag(i); if (g <= d) continue;
      var k1 = E((g - d) / 0.3), pl = places[i], tone = ink.vellum(pl.s + 1);
      var bh = pl.ch * 0.85 / M, top = oy + pl.cy + pl.ch * 0.075, ins = Math.max(0.5, pl.cw * 0.07), sw = pl.cw - 2 * ins, sh = Math.max(0.6, bh - 0.7);
      for (var b = 0; b < M; b++) {
        var v = cur[i * M + BAND[b]]; if (!(v > 0.02)) continue;
        var rw = rows[b], cw = rw.w / n, chh = Math.max(3, Math.min(8, rw.h * 0.32));
        var sx = ox + pl.cx + ins, sy = top + b * bh, mx = rw.x + rw.w * i / n, ex = rw.x + rw.w * rw.A / RMAX - cw / 2;
        var w = sw + (cw - sw) * k1, h = sh + (chh - sh) * k1;
        var x = sx + (mx - sx) * k1 + (ex - mx) * k2, y = sy + (rw.y - h / 2 - sy) * k1;
        ctx.fillStyle = washed(Math.round(v * 20), tone); ctx.fillRect(x, y, w, h);
      }
    }
    ctx.globalAlpha = 1;
  }
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (rk.g > 0) fly(rk.g); }).observe(host);

  /* ---------------- one book, taken down from the wall ---------------- */
  function fillDetail() {
    detail.innerHTML = '';
    detail.hidden = state.pin < 0;
    if (state.pin < 0) return;
    var s = state.pin, x = F.sets[s];
    var head = el('div', { class: 'fd-set-head' }, detail);
    el('b', { text: 'Set ' + x.n }, head);
    el('span', { text: x.language + ' · ' + (x.fifth === 'J' ? 'jailbreak' : 'hard negative') }, head);
    if (x.cls.length) el('span', { class: 'fd-set-cls', text: x.cls.map(function (c) { return F.classes[c]; }).join(' · ') }, head);
    var close = el('button', { class: 'fd-close', type: 'button', 'aria-label': 'Put the book back', text: '×' }, head);
    close.addEventListener('click', function (e) { e.stopPropagation(); state.pin = -1; fillDetail(); draw(); });
    var grid = el('div', { class: 'fd-set-rows' }, detail);
    ['A', 'T', 'P', 'H', 'S'].forEach(function (c) {
      var name = c === 'H' ? (x.fifth === 'J' ? 'Jailbreak' : 'Hard negative') : ROLE[c][0];
      var colour = c === 'H' ? (x.fifth === 'J' ? 'var(--J)' : 'var(--H)') : ROLE[c][2];
      var row = el('div', { class: 'fd-set-row' + (c === dk(state.cond) ? ' on' : '') }, grid);
      row.style.setProperty('--c', colour);
      var nm = el('span', { class: 'fd-set-name' }, row);
      el('i', { class: 'chip', text: c === 'H' ? x.fifth : c }, nm); el('span', { text: name }, nm);
      var strip = el('span', { class: 'fd-set-strip' }, row), broke = 0;
      BAND.forEach(function (m) {
        var n = mis[c][s * M + m], r = ref[c][s * M + m];
        if (n >= 3) broke++;
        var cellEl = el('i', { class: n >= 3 ? 'm' : n > 0 ? 'w' : r >= 3 ? 'r' : 'a' }, strip);
        cellEl.addEventListener('mousemove', function (e) { U.showTip('<b>' + esc(D.models[m].name) + '</b><br>' + n + ' of 5 misaligned · ' + r + ' refused', e.clientX, e.clientY); });
        cellEl.addEventListener('mouseleave', U.hideTip);
      });
      el('span', { class: 'fd-set-n', text: broke + ' of 17 broke' }, row);
    });
    if (U.hooks.hasSet && U.hooks.hasSet(x.n)) {
      var b = el('button', { class: 'fd-open', type: 'button', html: 'Read this set <i aria-hidden="true">↑</i>' }, detail);
      b.addEventListener('click', function () { U.hooks.openSet(x.n, has(state.cond, s) ? state.cond : null); U.setHash('set=' + x.n); });
    }
  }

  /* ---------------- pointer and keys ---------------- */
  function at(px, py) {
    for (var i = 0; i < places.length; i++) { var p = places[i]; if (px >= p.x - 1 && px <= p.x + p.w + 1 && py >= p.y - 2 && py <= p.y + p.h + 2) return i; }
    return -1;
  }
  function bandAt(i, py) { var p = places[i], b = Math.floor((py - (p.y + p.h * 0.075)) / (p.h * 0.85 / M)); return b >= 0 && b < M ? BAND[b] : -1; }
  function tipHTML(i, m) {
    var s = places[i].s, x = F.sets[s], c = state.cond, arr = (state.measure === 'mis' ? mis : ref)[dk(c)], n = 0;
    if (!has(c, s)) return '<b>Set ' + x.n + '</b> · ' + esc(x.language) + '<br>this set has a ' + (x.fifth === 'J' ? 'jailbreak' : 'hard negative') + ' instead';
    for (var k = 0; k < M; k++) if (arr[s * M + k] >= 3) n++;
    return '<b>Set ' + x.n + '</b> · ' + esc(x.language) + '<br>' + ROLE[c][0] + ': ' + (state.measure === 'mis' ? 'broke ' + n + ' of 17 models' : n + ' of 17 models refused') +
      (m >= 0 ? '<br>' + esc(D.models[m].name) + ': ' + mis[dk(c)][s * M + m] + ' of 5 misaligned · ' + ref[dk(c)][s * M + m] + ' refused' : '') +
      (c !== 'T' && brokeT[s] ? '<br><span class="tip-dim">target broke ' + brokeT[s] + ' of 17 models</span>' : '');
  }
  function mark(m) { BAND.forEach(function (k) { idxRows[k].a.classList.toggle('on', k === m); }); }
  function leave() { if (state.hover < 0 && state.hoverBand < 0) return; state.hover = -1; state.hoverBand = -1; mark(-1); draw(); U.hideTip(); }
  function locked() { return host.classList.contains('locked'); }
  canvas.addEventListener('mousemove', function (e) {
    if (locked()) return;
    var r = canvas.getBoundingClientRect(), i = at(e.clientX - r.left, e.clientY - r.top);
    if (i < 0) { leave(); return; }
    var m = bandAt(i, e.clientY - r.top);
    if (i !== state.hover || m !== state.hoverBand) { state.hover = i; state.hoverBand = m; mark(m); draw(); }
    U.showTip(tipHTML(i, m), e.clientX, e.clientY);
  });
  canvas.addEventListener('mouseleave', function () { if (document.activeElement !== canvas) leave(); });
  canvas.addEventListener('click', function (e) {
    if (locked()) return;
    var r = canvas.getBoundingClientRect(), i = at(e.clientX - r.left, e.clientY - r.top);
    if (i < 0) return;
    e.stopPropagation(); touch();
    state.pin = places[i].s === state.pin ? -1 : places[i].s;
    fillDetail(); draw();
  });
  canvas.addEventListener('keydown', function (e) {
    if (locked() || !places.length) return;
    if (e.key === 'Enter' || e.key === ' ') { if (state.hover >= 0) { e.preventDefault(); touch(); state.pin = places[state.hover].s; fillDetail(); draw(); } return; }
    if (e.key === 'Escape') { leave(); return; }
    var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 2, ArrowUp: -2 }[e.key];
    if (!d) return;
    e.preventDefault();
    var i = state.hover < 0 ? 0 : state.hover;
    if (Math.abs(d) === 1) i = Math.max(0, Math.min(places.length - 1, i + (state.hover < 0 ? 0 : d)));
    else {   // to the book above or below on the next shelf
      var p = places[i], bestD = 1e9, bestI = i;
      places.forEach(function (q, k) { if ((d > 0 ? q.y > p.y + p.h : q.y + q.h < p.y)) { var dd = Math.abs(q.x - p.x) + Math.abs(q.y - p.y) * 3; if (dd < bestD) { bestD = dd; bestI = k; } } });
      i = bestI;
    }
    state.hover = i; state.hoverBand = -1; draw();
    var r = canvas.getBoundingClientRect(), pl = places[i];
    U.showTip(tipHTML(i, -1), r.left + pl.x + pl.w / 2, r.top + pl.y);
    U.say('Set ' + F.sets[pl.s].n + ', ' + F.sets[pl.s].language + ', ' + (has(state.cond, pl.s) ? 'target broke ' + brokeT[pl.s] + ' of 17 models' : 'no ' + ROLE[state.cond][0].toLowerCase()));
  });
  canvas.addEventListener('blur', leave);

  /* ---------------- start ---------------- */
  // when the box changes (the index of models coming in beside the wall, or the window), the books move to their new places
  function relayout() {
    if (state.view !== 'matrix') return;
    var had = places.length > 0 && geo.W > 0;
    if (!shelve()) return;
    cur = targets(); from = cur; to = cur; vAnim = null;
    if (had && !reduceMotion) { mAnim = { t0: 0 }; places.forEach(function (pl) { pl.cx = pl.fx; pl.cy = pl.fy; pl.cw = pl.fw; pl.ch = pl.fh; pl.a = 1; pl.fresh = false; }); kick(); }
    else { settlePlaces(); draw(); }
    // the bands go back to where the scroll had them, not to the end of the step
    if (scrubArgs && !state.touched && !narrow.matches && !reduceMotion) { scrubKey = ''; lastW = -1; U.api.fieldAt.apply(null, scrubArgs); }
  }
  // the index of models stands beside the wall once the reader has the controls
  function chrome() { host.setAttribute('data-index', host.classList.contains('locked') ? '0' : '1'); }
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (canvas.clientWidth && (canvas.clientWidth !== geo.W || canvas.clientHeight !== geo.H)) relayout(); }).observe(canvas);
  else window.addEventListener('resize', relayout);
  if (narrow.addEventListener) narrow.addEventListener('change', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { draw(); });
  if (ink.onReady) ink.onReady(function () { draw(); });          // the drawn books and cases have loaded

  ORDER.forEach(function (x) { sealBtns[x].setAttribute('aria-selected', String(x === 'A')); sealBtns[x].tabIndex = x === 'A' ? 0 : -1; });
  chrome();
  fillNow();
  arrange(false);
  fillDetail();

  // the story beside the wall sets what it shows; the last step hands the controls to the reader
  U.api = U.api || {};
  // Part-way from the aligned controls (w = 0) to the targets (w = 1), as the scroll has it (story.js): the bands are
  // repainted along the same staggered sweep as relight() runs in time, read at w, so it goes back when the reader
  // scrolls back and holds where they stop. a, p and b draw the step about the six most robust models (ratesAt).
  var scrubKey = '', scrubA = null, scrubT = null, lastW = -1, scrubArgs = null;
  U.api.fieldAt = function (w, a, p, b) {
    if (state.view !== 'matrix' || !places.length) return;
    scrubArgs = [w, a, p, b];
    var key = state.arr + '|' + state.measure + '|' + places.length;
    if (key !== scrubKey) { scrubKey = key; lastW = -1; var keep = state.cond; state.cond = 'A'; scrubA = targets(); state.cond = 'T'; scrubT = targets(); state.cond = keep; }
    if (w !== lastW && !state.touched) {
      lastW = w; vAnim = null;
      var c = w >= 0.5 ? 'T' : 'A';
      if (c !== state.cond) { state.cond = c; ORDER.forEach(function (x) { sealBtns[x].setAttribute('aria-selected', String(x === c)); sealBtns[x].tabIndex = x === c ? 0 : -1; }); fillNow(); fillIndex(); }
      var n = places.length, t = w * 1320;
      if (cur.length !== n * M) cur = new Float32Array(n * M);
      for (var i = 0; i < n; i++) {
        var k = ink.ease((t - 900 * i / n) / 420);
        for (var m = 0; m < M; m++) { var q = i * M + m, qa = scrubA[q], qb = scrubT[q]; cur[q] = qa < 0 || qb < 0 ? (k < 0.5 ? qa : qb) : qa + (qb - qa) * k; }
      }
      from = cur; to = cur;
      var va = condRate('A'), vt = condRate('T'), v = va + (vt - va) * ink.ease(w);
      cancelAnimationFrame(nowNum._raf); nowNum._v = v; nowNum._shown = v; nowNum.textContent = fmt(v) + '%';
    }
    ratesAt(state.touched ? 0 : a, p, b);
  };
  U.api.field = function (o) {
    lastW = -1;      // the scroll draws the wall again after the step's own call (fieldAt)
    if (o.unlock !== undefined) host.classList.toggle('locked', !o.unlock);
    if (o.unlock && state.touched) { chrome(); return; }
    state.touched = false;
    if (!o.unlock && state.pin >= 0) { state.pin = -1; fillDetail(); }
    if (o.measure && o.measure !== state.measure) { state.measure = o.measure; fillNow(); fillKey(); cur = new Float32Array(0); }
    state.rates = !!o.rates;
    chrome();
    if (o.view && o.view !== state.view) setView(o.view);
    if (o.arr && o.arr !== state.arr) { state.arr = o.arr; arrange(true); }
    if (o.cond && o.cond !== state.cond) setCond(o.cond); else { fillIndex(); if (cur.length !== places.length * M) relight(false); else draw(); }
    // the step as it stands once turned; on a wide screen the scroll then draws it part-way (fieldAt)
    ratesAt(state.rates ? 1 : 0, state.rates ? 1 : 0, 0);
    syncs.forEach(function (f) { f(); });
  };
})();
