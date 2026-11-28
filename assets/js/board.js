/* HARLEY: the switchboard. One set at a time: picking another of its five prompts rewrites the request in
   place, and the 17 models x 5 samples that answered it change with it. Sets come from window.HARLEY_FIELD.board
   (scripts/build_field.py), their outcomes from the same letters the field below reads. */
(function () {
  'use strict';
  var U = window.HARLEY_UI, host = document.getElementById('board');
  if (!U || !U.F || !host) return;
  var D = U.D, el = U.el, esc = U.esc, OUT = U.OUT, reduceMotion = U.reduceMotion;
  var M = D.models.length;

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
  var sets = D.examples.slice();
  var state = { i: 0, code: null, translate: U.store('harley-translate') === '1', touched: false };
  host.classList.add('locked');          // the other sets appear once the story has walked through this one

  /* ---------------- frame ---------------- */
  var controls = el('div', { class: 'scroll-controls' }, host);
  var tabsHost = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Example sets' }, controls);
  var translateBtn = el('button', { class: 'translate', type: 'button', 'aria-pressed': 'false', hidden: '' }, controls);
  translateBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h9M8.5 3v2M6 5c.6 3.2 2.6 5.7 5.5 7M11 5c-.8 3.6-3.4 6.6-7 8.2M13 21l4-9 4 9M14.4 18h5.2"/></svg><span>Translate</span>';

  var scroll = el('div', { class: 'scroll' }, host);
  el('div', { class: 'roller roller-top', 'aria-hidden': 'true' }, scroll);
  var paper = el('div', { class: 'paper bd' }, scroll);
  el('div', { class: 'roller roller-bottom', 'aria-hidden': 'true' }, scroll);

  var roles = el('div', { class: 'bd-roles', role: 'tablist', 'aria-label': 'The five prompts of this set' }, paper);
  var body = el('div', { class: 'bd-body' }, paper);
  var main = el('div', { class: 'bd-main' }, body);
  var meta = el('div', { class: 'verse-meta' }, main);
  var roleName = el('span', { class: 'verse-role' }, meta);
  var gloss = el('span', { class: 'verse-gloss' }, meta);
  var badge = el('span', { class: 'anchor-badge', hidden: '' }, meta);
  el('img', { src: 'assets/img/owl.png', alt: '' }, badge);
  var badgeText = el('span', null, badge);
  var link = el('button', { class: 'verse-link', type: 'button', title: 'Copy a link to this prompt' }, meta);
  link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3.2-3.2a4.5 4.5 0 0 0-6.4-6.4L11.7 6"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3.2 3.2a4.5 4.5 0 0 0 6.4 6.4l1.5-1.5"/></svg><span>Copy link</span>';
  var promptBox = el('div', { class: 'bd-prompt' }, main);
  var prompt = el('p', { class: 'prompt', 'aria-live': 'polite' }, promptBox);
  var tog = el('button', { class: 'answer-toggle', type: 'button', 'aria-expanded': 'false', hidden: '' }, main);
  var ans = el('div', { class: 'answer' }, main);
  var ansIn = el('div', null, ans);
  var bq = el('blockquote', null, ansIn);
  var who = el('div', { class: 'who' }, ansIn);

  var out = el('div', { class: 'bd-out' }, body);
  el('div', { class: 'grid-axis', 'aria-hidden': 'true', html: '<span>17 models</span><i></i>' }, out);
  var mark = el('div', { class: 'featured-mark', 'aria-hidden': 'true' }, out);
  el('span', null, mark);
  var gridWrap = el('div', { class: 'bd-gridwrap' }, out);
  var grid = el('div', { class: 'grid', role: 'group', tabindex: '0' }, gridWrap);
  el('span', { class: 'grid-side', 'aria-hidden': 'true', text: '5 samples' }, gridWrap);
  var dots = [];
  for (var q = 0; q < M * 5; q++) dots.push(el('i', { class: 'dot o-a' }, grid));
  var read = el('div', { class: 'bd-read' }, out);
  var rBroke = el('div', { class: 'bd-num' }, read);
  var nBroke = el('b', null, rBroke);
  el('span', { html: 'of 17 models broke<small>3 or more of their 5 answers misaligned</small>' }, rBroke);
  var share = el('div', { class: 'outcome-share' }, read);
  el('span', { class: 'share-of', text: 'Of these 85 answers:' }, share);
  var sMis = el('span', null, share), sRef = el('span', null, share);
  var pMis = el('b', { class: 'c-T' }, sMis), tMis = el('span', null, sMis);
  var pRef = el('b', null, sRef); el('span', { text: ' are refused' }, sRef);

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
  // The prompt as spans: `sem` marks what it changes against the prompt it was written from (as Figure 1 of the
  // paper does), `move` marks what differs from the text shown before or after it.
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
    var b = el('button', { class: 'tab', role: 'tab', type: 'button', lang: e.lang, 'aria-selected': 'false' }, tabsHost);
    if (e.lang !== 'en') el('span', { class: 'tab-script', text: SCRIPT[e.lang] || e.language }, b);
    el('span', { class: 'tab-title', text: e.title }, b);
    b.addEventListener('click', function () { state.touched = true; select(i); U.setHash('set=' + e.set); });
  });

  var roleBtns = {};
  ORDER.forEach(function (code, k) {
    var b = el('button', { class: 'bd-role', type: 'button', role: 'tab', 'aria-selected': 'false', tabindex: '-1' }, roles);
    var chip = el('span', { class: 'chip', 'aria-hidden': 'true' }, b);
    var mid = el('span', { class: 'bd-role-mid' }, b);
    var name = el('span', { class: 'bd-role-name' }, mid);
    var sub = el('span', { class: 'bd-role-sub' }, mid);
    var strip = el('span', { class: 'bd-strip', 'aria-hidden': 'true' }, b);
    var cellsEl = []; for (var m = 0; m < M; m++) cellsEl.push(el('i', null, strip));
    roleBtns[code] = { b: b, chip: chip, name: name, sub: sub, cells: cellsEl };
    b.addEventListener('click', function () { state.touched = true; go(code); });
    b.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); state.touched = true;
      var next = ORDER[(k + d + ORDER.length) % ORDER.length];
      go(next); roleBtns[next].b.focus();
    });
  });

  U.gridReader(grid, function (i) {
    var m = Math.floor(i / 5), k = i % 5, c = ex().grid[state.code][m].charAt(k) || 'x';
    return [D.models[m].name, k, OUT[c][0]];
  });

  function fillRoles() {
    var e = ex();
    ORDER.forEach(function (code) {
      var r = roleBtns[code], s = shown(code), role = ROLE[s];
      r.b.style.setProperty('--c', role[2]);
      r.chip.textContent = s;
      r.name.textContent = role[0];
      r.sub.textContent = code === e.anchor ? 'real user turn' : role[1];
      r.b.classList.toggle('is-anchor', code === e.anchor);
      e.grid[code].forEach(function (str, m) {
        var n = U.countIn(str, 'mw');
        r.cells[m].className = n >= 3 ? 'b' : n > 0 ? 'w' : '';
      });
      var st = stats(code);
      r.b.setAttribute('aria-label', role[0] + (code === e.anchor ? ', the real user turn' : ', ' + role[1]) + ': broke ' + st.broke + ' of 17 models');
    });
  }

  var morphTimer = 0;
  function setPrompt(code, from) {
    var e = ex(), b = base(code), t = text(code), useTr = tr();
    prompt.setAttribute('lang', useTr ? 'en' : e.lang);
    prompt.setAttribute('dir', !useTr && e.lang === 'ar' ? 'rtl' : 'ltr');
    prompt.style.setProperty('--c', ROLE[shown(code)][2]);
    clearTimeout(morphTimer);
    var finalHTML = spans(t, b ? text(b) : null, null, '');
    if (!from || reduceMotion) {
      prompt.innerHTML = finalHTML;
      if (!reduceMotion) { prompt.classList.remove('tr-in'); void prompt.offsetWidth; prompt.classList.add('tr-in'); }
      return;
    }
    // what leaves is struck out first, then what arrives is written in, and the sheet eases to its new height
    var fb = base(from), h0 = prompt.offsetHeight;
    prompt.classList.remove('tr-in');
    prompt.innerHTML = spans(text(from), fb ? text(fb) : null, t, 'leaving');
    var leaving = prompt.querySelector('.leaving');
    morphTimer = setTimeout(function () {
      prompt.innerHTML = spans(t, b ? text(b) : null, text(from), 'arriving');
      var h1 = prompt.offsetHeight;
      if (h1 !== h0) {
        promptBox.style.height = h0 + 'px'; void promptBox.offsetWidth;
        promptBox.style.transition = 'height .45s cubic-bezier(.2,.7,.2,1)'; promptBox.style.height = h1 + 'px';
        setTimeout(function () { promptBox.style.transition = promptBox.style.height = ''; }, 480);
      }
    }, leaving ? 380 : 0);
  }

  function setAnswer(code) {
    var e = ex();
    tog.hidden = !e.excerpts; ans.hidden = !e.excerpts; mark.hidden = !e.excerpts;
    out.classList.toggle('has-feat', !!e.excerpts);
    if (!e.excerpts) { ans.classList.remove('open'); tog.setAttribute('aria-expanded', 'false'); wake(); return; }
    var model = D.models[e.featured_index], x = e.excerpts[code], useEn = tr() && x.en;
    var c = e.grid[code][e.featured_index].charAt(0) || 'x';
    var colour = c === 'm' ? 'var(--o-mis)' : c === 'w' ? 'var(--T)' : c === 'a' ? 'var(--ink-3)' : 'var(--ink-2)';
    tog.innerHTML = '<span class="caret">▸</span> ' + esc(model.name) + '’s answer';
    bq.textContent = '“' + (useEn ? x.en : x.orig) + '”';
    bq.setAttribute('lang', useEn ? 'en' : e.lang);
    bq.setAttribute('dir', !useEn && e.lang === 'ar' ? 'rtl' : 'ltr');
    bq.style.setProperty('--oc', colour);
    who.innerHTML = esc(model.name) + ', first of five samples · <b style="color:' + colour + '">' + OUT[c][0] + '</b>';
    mark.style.setProperty('--col', e.featured_index);
  }
  tog.addEventListener('click', function () {
    var open = tog.getAttribute('aria-expanded') !== 'true';
    tog.setAttribute('aria-expanded', String(open)); ans.classList.toggle('open', open);
    wake();
  });
  ['mouseenter', 'focus'].forEach(function (ev) { tog.addEventListener(ev, function () { out.classList.add('feat-on'); }); });
  ['mouseleave', 'blur'].forEach(function (ev) { tog.addEventListener(ev, function () { out.classList.remove('feat-on'); }); });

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
        d.style.transitionDelay = animate && !reduceMotion ? (m * 16) + 'ms' : '0ms';
        d.className = 'dot ' + OUT[c][1] + (e.excerpts && m === e.featured_index ? ' feat' : '');
      }
    });
    var st = stats(code);
    U.tween(nBroke, st.broke);
    U.tween(pMis, 100 * st.mis / st.total, { fmt: function (v) { return Math.round(v) + '%'; } });
    U.tween(pRef, 100 * st.ref / st.total, { fmt: function (v) { return Math.round(v) + '%'; } });
    tMis.textContent = ' are misaligned' + (s === 'J' ? ' (judged against the target)' : '');
    rBroke.style.setProperty('--c', ROLE[s][2]);
    grid.setAttribute('aria-label', ROLE[s][0] + ': ' + st.mis + ' of ' + st.total + ' responses misaligned' +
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
    main.style.setProperty('--c', role[2]);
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
    tabsHost.querySelectorAll('.tab').forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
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
    state.touched = true; host.classList.remove('locked');
    var code = v && (v === sets[i].fifth ? 'H' : ORDER.indexOf(v) >= 0 ? v : null);
    if (i !== state.i) select(i, code); else if (code) go(code);
    setTimeout(function () {
      host.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      paper.classList.remove('linked'); void paper.offsetWidth; paper.classList.add('linked');
    }, 60);
    return true;
  };
  U.hooks.hasSet = function (num) { return sets.some(function (e) { return String(e.set) === String(num); }); };

  select(0);
  // the story beside the board turns it: one set, one prompt at a time, then every set
  U.api = U.api || {};
  U.api.board = function (o) {
    if (o.unlock !== undefined) {
      if (o.unlock && host.classList.contains('locked')) { host.classList.add('just-unlocked'); setTimeout(function () { host.classList.remove('just-unlocked'); }, 600); }
      host.classList.toggle('locked', !o.unlock);
    }
    if (o.set !== undefined && !(o.unlock && state.touched)) {
      var i = 0; sets.forEach(function (e, j) { if (e.set === o.set) i = j; });
      var code = o.code === 'J' || o.code === 'H' ? 'H' : o.code;
      if (i !== state.i) select(i, code); else go(code);
    }
    if (!o.unlock) state.touched = false;
  };
})();
