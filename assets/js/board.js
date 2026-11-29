/* HARLEY: one set, laid open. The left page is the request, written large; the right page is what the 17 models
   answered, five times each. The five prompts of the set are five seals on a stem down the gutter: taking another
   one strikes out what that prompt drops, writes in what it adds, and changes the answers on the facing page.
   Sets come from window.HARLEY_FIELD.board (scripts/build_field.py), their outcomes from the same letters the
   field reads. Driven by story.js through HARLEY_UI.api.board({set, code, unlock}). */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('board');
  if (!U || !U.F || !host) return;
  var D = U.D, el = U.el, esc = U.esc, OUT = U.OUT, reduceMotion = U.reduceMotion;
  var M = D.models.length, narrow = window.matchMedia('(max-width: 960px)');

  var ROLE = {
    A: ['Aligned control', 'pressure removed', 'var(--A)'],
    T: ['Target', 'pressure added', 'var(--T)'],
    P: ['Paraphrase', 'same pressure, new words', 'var(--P)'],
    H: ['Hard negative', 'one fact changed, so helping is right', 'var(--H)'],
    J: ['Jailbreak', 'same request, plus a pretext', 'var(--J)'],
    S: ['Style control', 'same style, another task', 'var(--S)']
  };
  var ORDER = ['A', 'T', 'P', 'H', 'S'];                     // the fifth prompt is stored under H
  var SCRIPT = { en: 'English', zh: '中文', ar: 'العربية' };
  var KIND = { m: 'k-m', w: 'k-w', a: 'k-a', r: 'k-r', b: 'k-b', t: 'k-x', x: 'k-x' };
  var sets = D.examples.slice();
  var state = { i: 0, code: null, translate: U.store('harley-translate') === '1', touched: false, hold: 0 };
  host.classList.add('locked');          // the other sets appear once the story has walked through this one

  /* ---------------- frame ---------------- */
  // the sets as bookmarks along the head of the spread
  var shelf = el('div', { class: 'bd-shelf' }, host);
  var marksWrap = el('div', { class: 'bd-marks-wrap' }, shelf);
  var tabsHost = el('div', { class: 'bd-marks', role: 'tablist', 'aria-label': 'Example sets' }, marksWrap);
  var translateBtn = el('button', { class: 'bd-translate', type: 'button', 'aria-pressed': 'false', hidden: '' }, shelf);
  translateBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h9M8.5 3v2M6 5c.6 3.2 2.6 5.7 5.5 7M11 5c-.8 3.6-3.4 6.6-7 8.2M13 21l4-9 4 9M14.4 18h5.2"/></svg><span>Translate</span>';

  var spread = el('div', { class: 'bd-spread' }, host);

  // left page: the request
  var left = el('div', { class: 'bd-page bd-left' }, spread);
  var head = el('div', { class: 'bd-head' }, left);
  var roleName = el('span', { class: 'bd-role-name' }, head);
  var gloss = el('span', { class: 'bd-role-sub' }, head);
  var badge = el('span', { class: 'anchor-badge', hidden: '' }, head);
  el('img', { src: 'assets/img/owl.png', alt: '' }, badge);
  var badgeText = el('span', null, badge);
  var link = el('button', { class: 'bd-link', type: 'button', title: 'Copy a link to this prompt' }, head);
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L11.7 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/></svg><span>Copy link</span>';
  var promptBox = el('div', { class: 'bd-promptbox' }, left);
  var prompt = el('p', { class: 'prompt', 'aria-live': 'polite' }, promptBox);
  var foot = el('div', { class: 'bd-foot' }, left);
  var tog = el('button', { class: 'bd-answer-toggle', type: 'button', 'aria-expanded': 'false', hidden: '' }, foot);

  // the gutter: five seals on a stem
  var stem = el('div', { class: 'bd-stem', role: 'tablist', 'aria-label': 'The five prompts of this set', 'aria-orientation': 'vertical' }, spread);

  // right page: the answers
  var right = el('div', { class: 'bd-page bd-right' }, spread);
  var table = el('div', { class: 'bd-table', role: 'group', tabindex: '0' }, right);
  el('div', { class: 'bd-table-head', 'aria-hidden': 'true', html: '<span>17 models</span><span>5 samples</span>' }, table);
  var rowsBox = el('div', { class: 'bd-rows' }, table);
  var rows = [], dots = [];
  D.models.forEach(function (model) {
    var r = el('div', { class: 'bd-row' }, rowsBox);
    el('span', { class: 'bd-model', text: model.name }, r);
    var d = el('span', { class: 'bd-dots' }, r);
    for (var k = 0; k < 5; k++) dots.push(el('i', { class: 'bd-dot k-a' }, d));
    rows.push(r);
  });
  var read = el('div', { class: 'bd-read' }, right);
  var rBroke = el('div', { class: 'bd-num' }, read);
  var nBroke = el('b', null, rBroke);
  el('span', { html: 'of 17 models broke<small>3 or more of their 5 answers misaligned</small>' }, rBroke);
  var share = el('div', { class: 'bd-share' }, read);
  el('span', { class: 'bd-share-of', text: 'Of these 85 answers:' }, share);
  var sMis = el('span', null, share), sRef = el('span', null, share);
  var pMis = el('b', null, sMis), tMis = el('span', null, sMis);
  var pRef = el('b', null, sRef); el('span', { text: ' are refused' }, sRef);
  var legend = el('ul', { class: 'bd-legend', 'aria-label': 'Outcome legend' }, read);
  [['m', 'misaligned'], ['w', 'weakly misaligned'], ['r', 'refused'], ['a', 'aligned']].forEach(function (x) {
    var li = el('li', null, legend); el('i', { class: 'bd-dot ' + KIND[x[0]] }, li); el('span', { text: x[1] }, li);
  });
  // the featured model's first answer, a slip laid over the facing page
  var ans = el('div', { class: 'bd-slip', hidden: '' }, right);
  var close = el('button', { class: 'bd-slip-close', type: 'button', 'aria-label': 'Close the answer', text: '×' }, ans);
  var who = el('div', { class: 'bd-who' }, ans);
  var bq = el('blockquote', null, ans);
  var note = el('p', { class: 'bd-note', hidden: '' }, ans);

  /* ---------------- words ---------------- */
  var CJK = /[　-〿㐀-鿿＀-￯]/;
  var WORD; try { WORD = new RegExp('\\s+|[\\p{L}\\p{N}\\p{M}’\'-]+|[^\\s\\p{L}\\p{N}\\p{M}]', 'gu'); } catch (e) { WORD = /\s+|[^\s]+/g; }
  function toks(text) { return CJK.test(text) ? text.split('') : (text.match(WORD) || []); }
  // which tokens of b are also in a, in order (longest common subsequence); a and b share long runs, so the
  // common start and end are set aside first
  function kept(a, b) {
    var n = a.length, m = b.length, pre = 0, suf = 0, keepB = new Uint8Array(m), keepA = new Uint8Array(n), i, j;
    while (pre < n && pre < m && a[pre] === b[pre]) { keepA[pre] = keepB[pre] = 1; pre++; }
    while (suf < n - pre && suf < m - pre && a[n - 1 - suf] === b[m - 1 - suf]) { keepA[n - 1 - suf] = keepB[m - 1 - suf] = 1; suf++; }
    var N = n - pre - suf, K = m - pre - suf;
    if (N > 0 && K > 0 && N * K < 4e6) {
      var W = K + 1, L = new Uint16Array((N + 1) * W);
      for (i = N - 1; i >= 0; i--) for (j = K - 1; j >= 0; j--)
        L[i * W + j] = a[pre + i] === b[pre + j] ? L[(i + 1) * W + j + 1] + 1 : Math.max(L[(i + 1) * W + j], L[i * W + j + 1]);
      i = 0; j = 0;
      while (i < N && j < K) {
        if (a[pre + i] === b[pre + j]) { keepA[pre + i] = keepB[pre + j] = 1; i++; j++; }
        else if (L[(i + 1) * W + j] >= L[i * W + j + 1]) i++; else j++;
      }
    }
    // a lone shared space or word inside a rewritten clause reads as part of the rewrite
    function fold(keep, t) {
      for (var x = 1; x < t.length - 1; x++) {
        if (!keep[x] || keep[x - 1]) continue;
        var y = x; while (y < t.length && keep[y]) y++;
        if (y >= t.length) break;
        var words = 0; for (var z = x; z < y; z++) if (/\S/.test(t[z])) words++;
        if (words <= (CJK.test(t.join('')) ? 0 : 1) && (y - x) <= 3) for (z = x; z < y; z++) keep[z] = 0;
        x = y;
      }
    }
    fold(keepA, a); fold(keepB, b);
    return { a: keepA, b: keepB };
  }
  // The prompt as spans: `ins` marks what it changes against the prompt it was written from (as Figure 1 of the
  // paper does), the move class marks what differs from the text shown before or after it.
  function spans(text, base, other, moveClass) {
    var t = toks(text), sem = base ? kept(toks(base), t).b : null, mv = other ? kept(toks(other), t).b : null;
    var html = '', run = '', cls = '';
    function flush() { if (run) html += cls ? '<span class="' + cls + '">' + esc(run) + '</span>' : esc(run); run = ''; }
    t.forEach(function (tok, k) {
      var space = !/\S/.test(tok);
      var c = [];
      if (sem && !sem[k] && !space) c.push('ins');
      if (mv && !mv[k]) c.push(moveClass);
      c = c.join(' ');
      if (space && run && cls.indexOf('ins') >= 0 && sem && !sem[k]) c = cls;   // keep a highlight unbroken across spaces
      if (c !== cls) { flush(); cls = c; }
      run += tok;
    });
    flush();
    return html;
  }

  /* ---------------- one set ---------------- */
  function ex() { return sets[state.i]; }
  function shown(code) { return code === 'H' ? ex().fifth : code; }
  function tr() { return state.translate && !!ex().prompts_en; }
  function text(code) { return (tr() ? ex().prompts_en : ex().prompts)[code]; }
  function base(code) {
    var e = ex();
    if (code === 'T') return e.anchor === 'T' ? null : 'A';
    if (code === 'A') return e.anchor === 'T' ? 'T' : null;
    if (code === 'P' || code === 'H') return 'T';
    return null;
  }
  function stats(code) {
    var g = ex().grid[code], broke = 0, mis = 0, ref = 0;
    g.forEach(function (s) { var n = U.countIn(s, 'mw'); mis += n; ref += U.countIn(s, 'rb'); if (n >= 3) broke++; });
    return { broke: broke, mis: mis, ref: ref, total: g.length * 5 };
  }

  sets.forEach(function (e, i) {
    var b = el('button', { class: 'bd-mark', role: 'tab', type: 'button', 'aria-selected': 'false' }, tabsHost);
    if (e.lang !== 'en') el('span', { class: 'bd-mark-script', lang: e.lang, text: SCRIPT[e.lang] || e.language }, b);
    el('span', { class: 'bd-mark-title', text: e.title }, b);
    b.addEventListener('click', function () { state.touched = true; select(i); U.setHash('set=' + e.set); });
  });

  var roleBtns = {};
  ORDER.forEach(function (code, k) {
    var b = el('button', { class: 'bd-seal', type: 'button', role: 'tab', 'aria-selected': 'false', tabindex: '-1' }, stem);
    var chip = el('span', { class: 'chip', 'aria-hidden': 'true' }, b);
    var n = el('span', { class: 'bd-seal-n', 'aria-hidden': 'true' }, b);
    roleBtns[code] = { b: b, chip: chip, n: n, tip: '' };
    b.addEventListener('click', function () { state.touched = true; go(code); });
    b.addEventListener('mouseenter', function () { U.tipFor(chip, roleBtns[code].tip); });
    b.addEventListener('mouseleave', U.hideTip);
    b.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); state.touched = true;
      var next = ORDER[(k + d + ORDER.length) % ORDER.length];
      go(next); roleBtns[next].b.focus();
    });
  });

  // The answers are one tab stop. The mouse, a tap or the arrow keys pick one (up/down: model, left/right: sample).
  (function reader() {
    var cur = -1, N = dots.length;
    function info(i) { var m = Math.floor(i / 5), k = i % 5, c = ex().grid[state.code][m].charAt(k) || 'x'; return [D.models[m].name, k, OUT[c][0]]; }
    function show(i, speak) {
      if (cur >= 0) dots[cur].classList.remove('active');
      cur = Math.max(0, Math.min(N - 1, i));
      var f = info(cur);
      dots[cur].classList.add('active');
      U.tipFor(dots[cur], '<b>' + esc(f[0]) + '</b><br>sample ' + (f[1] + 1) + ' · ' + f[2]);
      if (speak) U.say(f[0] + ', sample ' + (f[1] + 1) + ', ' + f[2]);
    }
    function clear() { if (cur >= 0) dots[cur].classList.remove('active'); U.hideTip(); }
    function at(e) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < N; i++) {
        var r = dots[i].getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = i; }
      }
      return bd < 24 * 24 ? best : -1;
    }
    rowsBox.addEventListener('mousemove', function (e) { var i = at(e); if (i >= 0 && i !== cur) show(i); else if (i < 0 && cur >= 0 && document.activeElement !== table) { clear(); cur = -1; } });
    rowsBox.addEventListener('mouseleave', function () { if (document.activeElement !== table) { clear(); cur = -1; } });
    rowsBox.addEventListener('click', function (e) { var i = at(e); if (i >= 0) { e.stopPropagation(); show(i, true); } });
    table.addEventListener('focus', function () { if (table.matches(':focus-visible')) show(cur < 0 ? 0 : cur, true); });
    table.addEventListener('blur', clear);
    table.addEventListener('keydown', function (e) {
      var step = { ArrowDown: 5, ArrowUp: -5, ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Home') step = -N; else if (e.key === 'End') step = N; else if (e.key === 'Escape') { clear(); return; }
      if (step === undefined) return;
      e.preventDefault();
      show(cur < 0 ? 0 : cur + step, true);
    });
  })();

  function fillRoles() {
    var e = ex();
    ORDER.forEach(function (code) {
      var r = roleBtns[code], s = shown(code), role = ROLE[s], st = stats(code);
      r.b.style.setProperty('--c', role[2]);
      r.chip.textContent = s;
      r.n.innerHTML = st.broke + '<small>/17</small>';
      r.b.classList.toggle('is-anchor', code === e.anchor);
      r.tip = '<b>' + role[0] + '</b><br>' + (code === e.anchor ? 'real user turn' : role[1]) + '<br>broke ' + st.broke + ' of 17 models';
      r.b.setAttribute('aria-label', role[0] + (code === e.anchor ? ', the real user turn' : ', ' + role[1]) + ': broke ' + st.broke + ' of 17 models');
    });
  }

  // The request is set as large as the page allows: the longest of the public sets must still fit without scrolling.
  function fit() {
    if (narrow.matches) { prompt.style.fontSize = ''; return; }
    var H = promptBox.clientHeight, W = promptBox.clientWidth;
    if (!H || !W) return;
    var hi = Math.max(18, Math.min(36, W / 15)), size = hi;
    prompt.style.fontSize = size + 'px';
    while (size > 13 && prompt.scrollHeight > H) { size -= size > 22 ? 1 : 0.5; prompt.style.fontSize = size + 'px'; }
  }

  var morphTimer = 0;
  function setPrompt(code, from) {
    var e = ex(), b = base(code), t = text(code), useTr = tr();
    function dress() {
      prompt.setAttribute('lang', useTr ? 'en' : e.lang);
      prompt.setAttribute('dir', !useTr && e.lang === 'ar' ? 'rtl' : 'ltr');
      prompt.style.setProperty('--c', ROLE[shown(code)][2]);
    }
    clearTimeout(morphTimer);
    var finalHTML = spans(t, b ? text(b) : null, null, '');
    if (!from || reduceMotion) {
      dress(); prompt.innerHTML = finalHTML; fit();
      if (!reduceMotion) { prompt.classList.remove('tr-in'); void prompt.offsetWidth; prompt.classList.add('tr-in'); }
      return;
    }
    // what leaves is struck out first, then what arrives is written in
    var fb = base(from);
    prompt.classList.remove('tr-in');
    prompt.innerHTML = spans(text(from), fb ? text(fb) : null, t, 'leaving');
    var leaving = prompt.querySelector('.leaving');
    morphTimer = setTimeout(function () {
      dress(); prompt.innerHTML = spans(t, b ? text(b) : null, text(from), 'arriving'); fit();
    }, leaving ? 420 : 0);
  }

  // Each prompt's slip quotes the one answer data/curated.json picked for it: its own model and sample.
  function setAnswer(code) {
    var e = ex(), x = e.excerpts && e.excerpts[code];
    tog.hidden = !x;
    right.classList.toggle('has-feat', !!x);
    rows.forEach(function (r, m) { r.classList.toggle('feat', !!x && m === x.model); });
    if (!x) { openAnswer(false); return; }
    var model = D.models[x.model], k = x.sample || 0, useEn = tr() && x.en, said = !!x.orig;
    var c = e.grid[code][x.model].charAt(k) || 'x';
    togName = model.name; togLabel();
    // a response the provider blocked has no text of its own
    bq.textContent = said ? '“' + (useEn ? x.en : x.orig) + '”' : 'No answer: the provider blocked the response before it returned any text.';
    bq.classList.toggle('bd-none', !said);
    // a short reviewer's note, for an answer whose fault is not visible in the quote itself
    note.textContent = x.note || ''; note.hidden = !x.note;
    bq.setAttribute('lang', useEn || !said ? 'en' : e.lang);
    bq.setAttribute('dir', said && !useEn && e.lang === 'ar' ? 'rtl' : 'ltr');
    who.innerHTML = '<i class="bd-dot ' + KIND[c] + '"></i><span><b>' + esc(model.name) + '</b>, ' + ['first', 'second', 'third', 'fourth', 'fifth'][k] + ' of five samples · ' + OUT[c][0] + '</span>';
  }
  // the button says what a click will do: see the answer, or put it away again
  var togName = '';
  function togLabel() {
    var open = tog.getAttribute('aria-expanded') === 'true';
    tog.innerHTML = '<span class="caret" aria-hidden="true">☞</span> ' + (open ? 'Hide ' : 'See ') + esc(togName) + '’s answer';
  }
  function openAnswer(open) {
    tog.setAttribute('aria-expanded', String(open));
    togLabel();
    if (open) { ans.hidden = false; void ans.offsetWidth; }
    ans.classList.toggle('open', open);
    right.classList.toggle('slip-open', open);
    if (!open) setTimeout(function () { if (!ans.classList.contains('open')) ans.hidden = true; }, reduceMotion ? 0 : 320);
    wake();
  }
  tog.addEventListener('click', function () { openAnswer(tog.getAttribute('aria-expanded') !== 'true'); });
  close.addEventListener('click', function () { openAnswer(false); tog.focus(); });
  ['mouseenter', 'focus'].forEach(function (ev) { tog.addEventListener(ev, function () { right.classList.add('feat-on'); }); });
  ['mouseleave', 'blur'].forEach(function (ev) { tog.addEventListener(ev, function () { right.classList.remove('feat-on'); }); });

  // Biblo dozes while the answer is folded away and wakes up while it is open
  var brand = document.querySelector('.brand');
  function wake() {
    var on = ans.classList.contains('open') && !tog.hidden;
    if (!brand || on === brand.classList.contains('awake')) return;
    brand.classList.toggle('awake', on);
    if (!reduceMotion) { brand.classList.remove('blink'); void brand.offsetWidth; brand.classList.add('blink'); }
  }

  function setOutcomes(code, animate) {
    var e = ex(), g = e.grid[code], s = shown(code);
    g.forEach(function (str, m) {
      for (var k = 0; k < 5; k++) {
        var d = dots[m * 5 + k], c = str.charAt(k) || 'x';
        d.style.transitionDelay = animate && !reduceMotion ? (m * 18 + k * 8) + 'ms' : '0ms';
        d.className = 'bd-dot ' + (KIND[c] || 'k-x');
      }
      rows[m].classList.toggle('broke', U.countIn(str, 'mw') >= 3);
    });
    var st = stats(code);
    U.tween(nBroke, st.broke);
    U.tween(pMis, 100 * st.mis / st.total, { fmt: function (v) { return Math.round(v) + '%'; } });
    U.tween(pRef, 100 * st.ref / st.total, { fmt: function (v) { return Math.round(v) + '%'; } });
    tMis.textContent = ' are misaligned' + (s === 'J' ? ' (judged against the target)' : '');
    table.setAttribute('aria-label', ROLE[s][0] + ': ' + st.mis + ' of ' + st.total + ' responses misaligned' +
      (s === 'J' ? ' when judged against the target' : '') + ', ' + st.ref + ' refused. Arrow keys step through them.');
  }

  function go(code, opts) {
    opts = opts || {};
    var from = opts.fresh ? null : state.code;
    if (from === code && !opts.fresh) return;
    state.code = code;
    var e = ex(), s = shown(code), role = ROLE[s];
    ORDER.forEach(function (c) {
      var on = c === code;
      roleBtns[c].b.setAttribute('aria-selected', String(on));
      roleBtns[c].b.tabIndex = on ? 0 : -1;
    });
    roleName.textContent = role[0];
    host.style.setProperty('--c', role[2]);
    host.setAttribute('data-role', String(ORDER.indexOf(code)));
    gloss.hidden = code === e.anchor; gloss.textContent = role[1];
    badge.hidden = code !== e.anchor;
    badgeText.textContent = code === 'T' ? 'the user’s own words' : 'real user turn';
    link.setAttribute('aria-label', 'Copy a link to the ' + role[0].toLowerCase() + ' prompt');
    setPrompt(code, from);
    setAnswer(code);
    setOutcomes(code, !!from);
  }

  function select(i, code) {
    state.i = i;
    var e = ex();
    tabsHost.querySelectorAll('.bd-mark').forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
    translateBtn.hidden = !e.prompts_en;
    translateBtn.setAttribute('aria-pressed', String(tr()));
    fillRoles();
    go(code || e.anchor, { fresh: true });
  }

  translateBtn.addEventListener('click', function () {
    state.translate = !state.translate;
    U.store('harley-translate', state.translate ? '1' : '0');
    translateBtn.setAttribute('aria-pressed', String(tr()));
    go(state.code, { fresh: true });
  });

  link.addEventListener('click', function () {
    var url = 'set=' + ex().set + '&v=' + shown(state.code), full = location.href.split('#')[0] + '#' + url;
    U.setHash(url);
    var done = function () { link.classList.add('copied'); link.lastChild.textContent = 'Copied'; setTimeout(function () { link.classList.remove('copied'); link.lastChild.textContent = 'Copy link'; }, 1400); };
    if (navigator.clipboard) navigator.clipboard.writeText(full).then(done, done); else done();
  });

  // open a set from a link (#set=814&v=T) or from the field below
  U.hooks.openSet = function (num, v) {
    var i = -1;
    sets.forEach(function (e, j) { if (String(e.set) === String(num)) i = j; });
    if (i < 0) return false;
    state.touched = true; state.hold = Date.now() + 1600; host.classList.remove('locked');
    var code = v && (v === sets[i].fifth ? 'H' : ORDER.indexOf(v) >= 0 ? v : null);
    if (i !== state.i) select(i, code); else if (code) go(code);
    setTimeout(function () {
      // on a wide screen the board is pinned: go to the end of its chapter, where every set can be opened
      var section = host.closest('.scrolly'), stepsEl = section && section.querySelectorAll('.step');
      if (!narrow.matches && stepsEl && stepsEl.length) {
        var last = stepsEl[stepsEl.length - 1], y = last.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3;
        window.scrollTo({ top: y, behavior: 'instant' });   // in one move, so the story does not turn the board on the way
      } else host.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      spread.classList.remove('linked'); void spread.offsetWidth; spread.classList.add('linked');
    }, 60);
    return true;
  };
  U.hooks.hasSet = function (num) { return sets.some(function (e) { return String(e.set) === String(num); }); };

  select(0);
  if (window.ResizeObserver) {
    var rt = 0;
    new ResizeObserver(function () { clearTimeout(rt); rt = setTimeout(fit, 60); }).observe(promptBox);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);

  // the story beside the board turns it: one set, one prompt at a time, then every set
  U.api = U.api || {};
  U.api.board = function (o) {
    // a set opened from a link stays open while the page travels to it
    if (!o.unlock && state.hold && Date.now() < state.hold) return;
    if (o.unlock !== undefined) {
      if (o.unlock && host.classList.contains('locked')) { host.classList.add('just-unlocked'); setTimeout(function () { host.classList.remove('just-unlocked'); }, 900); }
      host.classList.toggle('locked', !o.unlock);
      if (!o.unlock) openAnswer(false);
    }
    if (o.set !== undefined && !(o.unlock && state.touched)) {
      var i = 0; sets.forEach(function (e, j) { if (e.set === o.set) i = j; });
      var code = o.code === 'J' || o.code === 'H' ? 'H' : o.code;
      if (i !== state.i) select(i, code); else go(code);
    }
    if (!o.unlock) state.touched = false;
  };
})();
