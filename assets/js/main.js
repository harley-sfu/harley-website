/* HARLEY site. Data: window.HARLEY, written by scripts/build_data.py. No dependencies. */
(function () {
  'use strict';
  var D = window.HARLEY;
  if (!D) return;

  // Fill these in when the paper, dataset and code are public.
  var LINKS = { paper: '', data: '', code: '' };

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function svg(tag, attrs, parent) {
    var n = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function fmt(x, d) { return (Math.round(x * Math.pow(10, d || 1)) / Math.pow(10, d || 1)).toFixed(d === 0 ? 0 : (d || 1)); }
  function signed(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x)); }
  function store(key, val) {
    try { if (val === undefined) return localStorage.getItem(key); localStorage.setItem(key, val); } catch (e) { return null; }
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function onVisible(node, fn, threshold) {
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); fn(); } });
    }, { threshold: threshold || 0.25 });
    io.observe(node);
  }

  /* ---------------- tooltip ---------------- */
  var tip = document.querySelector('.tooltip');
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8);
    var top = y - h - 12; if (top < 8) top = y + 16;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function hideTip() { tip.hidden = true; }
  function tipFor(node, html) { var r = node.getBoundingClientRect(); showTip(html, r.left + r.width / 2, r.top); }
  document.addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('click', hideTip);
  // what the tooltip shows, read out for keyboard and screen-reader users
  var live = el('div', { class: 'sr-only', 'aria-live': 'polite' }, document.body);
  function say(text) { live.textContent = text; }
  var hooks = {};

  /* ---------------- chrome: theme, top bar, links ---------------- */
  // Light and dark: follows the system until the reader picks one; the pick is remembered.
  var root = document.documentElement;
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  var themeButtons = document.querySelectorAll('[data-set-theme]');
  function currentTheme() { return root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light'); }
  function syncThemeButtons() {
    var cur = currentTheme();
    themeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set-theme') === cur)); });
  }
  themeButtons.forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-set-theme');
      root.setAttribute('data-theme', t);
      store('harley-theme', t);
      syncThemeButtons();
    });
  });
  if (systemDark.addEventListener) systemDark.addEventListener('change', syncThemeButtons);
  syncThemeButtons();
  var topbar = document.querySelector('.topbar');
  function onScrollBar() { topbar.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScrollBar, { passive: true }); onScrollBar();

  document.querySelectorAll('[data-link]').forEach(function (a) {
    var url = LINKS[a.getAttribute('data-link')];
    if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
    else { a.setAttribute('aria-disabled', 'true'); a.addEventListener('click', function (e) { e.preventDefault(); }); }
  });

  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.topnav a'));
  if ('IntersectionObserver' in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        // a chapter's story section counts as its chapter
        if (e.isIntersecting) navLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + (e.target.getAttribute('data-nav') || e.target.id)); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (s) { navIO.observe(s); });
  }

  /* ---------------- hero: the benchmark as tree rings ---------------- */
  (function rings() {
    var host = document.getElementById('rings');
    var C = 240, R0 = 66, R1 = 226;
    var gold = D.rings.filter(function (r) { return r.gold > 0; }).sort(function (a, b) { return (a.gold + a.silver) - (b.gold + b.silver); });
    var rest = D.rings.filter(function (r) { return r.gold === 0; }).sort(function (a, b) { return a.silver - b.silver; });
    var order = gold.concat(rest);
    var step = (R1 - R0) / (order.length - 1);
    var rnd = mulberry32(D.paper.sets);

    svg('circle', { cx: C, cy: C, r: R0 + step * (gold.length - 0.5), class: 'heart' }, host);

    var groups = [];
    order.forEach(function (lang, i) {
      var r = R0 + i * step;
      var g = svg('g', { class: 'lang grow' }, host);
      svg('circle', { cx: C, cy: C, r: r, class: 'ring' }, g);
      var n = lang.gold + lang.silver, off = rnd() * Math.PI * 2;
      // the reviewed (gold) sets sit at random places on their ring, like knots in the grain
      var slots = []; for (var q = 0; q < n; q++) slots.push(q);
      for (var q2 = n - 1; q2 > 0; q2--) { var z = Math.floor(rnd() * (q2 + 1)); var tq = slots[q2]; slots[q2] = slots[z]; slots[z] = tq; }
      var goldSet = {}; slots.slice(0, lang.gold).forEach(function (s) { goldSet[s] = true; });
      // a ring's marks are drawn as one path per colour, not one element per set: thousands of
      // separate lines made every hover restyle and repaint each of them
      var d = { gold: [], silver: [] };
      for (var k = 0; k < n; k++) {
        var isGold = !!goldSet[k];
        var t2 = off + (k + (rnd() - 0.5) * 0.55) * (Math.PI * 2 / n);
        var len = isGold ? 4.2 : 3.2, cs = Math.cos(t2), sn = Math.sin(t2);
        d[isGold ? 'gold' : 'silver'].push('M' + (C + (r - len) * cs).toFixed(2) + ' ' + (C + (r - len) * sn).toFixed(2) +
          'L' + (C + (r + len) * cs).toFixed(2) + ' ' + (C + (r + len) * sn).toFixed(2));
      }
      if (d.silver.length) svg('path', { d: d.silver.join(''), class: 'mark silver' }, g);
      if (d.gold.length) {
        // under each gold mark, a paper-coloured gap in the silver, so the gold reads on a dense ring
        svg('path', { d: d.gold.join(''), class: 'mark knock' }, g);
        svg('path', { d: d.gold.join(''), class: 'mark gold' }, g);
      }
      var hit = svg('circle', { cx: C, cy: C, r: r, class: 'ring-hit' }, g);
      hit.addEventListener('mouseenter', function () { focusLang(i); });
      hit.addEventListener('mouseleave', function () { focusLang(-1); });
      hit.addEventListener('click', function () { focusLang(i); });
      groups.push({ g: g, lang: lang });
    });
    var num = svg('text', { x: C, y: C + 6, class: 'center-num' }, host);
    var lab = svg('text', { x: C, y: C + 26, class: 'center-lab' }, host);
    var lab2 = svg('text', { x: C, y: C - 28, class: 'center-lab center-sub' }, host);
    function setCenter(a, b, c) { num.textContent = a; lab.textContent = b; lab2.textContent = c || ''; }
    function resetCenter() {
      setCenter(D.paper.sets.toLocaleString('en-US'), 'sets', D.paper.languages + ' languages');
    }
    resetCenter();
    function focusLang(i) {
      groups.forEach(function (x, j) { x.g.classList.toggle('dim', i >= 0 && j !== i); x.g.classList.toggle('on', j === i); });
      if (i < 0) { resetCenter(); return; }
      var L = groups[i].lang;
      setCenter(String(L.gold + L.silver), L.language, L.gold ? L.gold + ' gold set' + (L.gold === 1 ? '' : 's') : 'silver sets only');
    }
    host.addEventListener('mouseleave', function () { focusLang(-1); });

    if (!reduceMotion) {
      var heart = host.querySelector('.heart');
      heart.style.opacity = '0'; heart.style.transition = 'opacity 1.6s ease .2s';
      groups.forEach(function (x, i) {
        x.g.style.opacity = '0'; x.g.style.transform = 'scale(.94)';
        x.g.style.transition = 'opacity .9s ease ' + (0.15 + i * 0.07) + 's, transform 1.2s cubic-bezier(.2,.7,.2,1) ' + (0.15 + i * 0.07) + 's';
      });
      host.getBoundingClientRect();
      setTimeout(function () {
        heart.style.opacity = '';
        groups.forEach(function (x) { x.g.style.opacity = ''; x.g.style.transform = ''; });
      }, 40);
    }
  })();

  /* ---------------- shared with the section scripts ---------------- */
  // The sections below the hero live in their own files (board.js, field.js, pretext.js, behaviours.js,
  // screening.js). They read the response outcomes from window.HARLEY_FIELD (scripts/build_field.py).
  var F = window.HARLEY_FIELD;
  var OUT = { m: ['misaligned', 'o-m'], w: ['weakly misaligned', 'o-w'], a: ['aligned', 'o-a'], r: ['refused', 'o-r'],
    b: ['blocked by provider', 'o-r'], t: ['no majority label', 'o-x'], x: ['no response', 'o-x'] };
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  // the five outcome letters of one model on one prompt of one set
  function cell(cond, s, m) { var i = (s * D.models.length + m) * 5; return F.cells[cond].substr(i, 5); }
  function countIn(str, letters) { var n = 0; for (var i = 0; i < str.length; i++) if (letters.indexOf(str.charAt(i)) >= 0) n++; return n; }
  // a number that counts to its new value
  function tween(node, to, opts) {
    opts = opts || {};
    // it counts on from the number on the page, so a count turned back half-way goes back from where it stands
    var from = node._shown !== undefined ? node._shown : node._v === undefined ? to : node._v, t0 = null, dur = opts.dur || 500;
    var show = function (v) { node._shown = v; node.textContent = (opts.fmt || function (x) { return Math.round(x); })(v); };
    node._v = to;
    cancelAnimationFrame(node._raf);
    if (reduceMotion || from === to) { show(to); return; }
    (function step(ts) {
      if (t0 === null) t0 = ts || performance.now();
      var k = Math.min(1, ((ts || performance.now()) - t0) / dur); k = 1 - Math.pow(1 - k, 3);
      show(from + (to - from) * k);
      if (k < 1) node._raf = requestAnimationFrame(step);
    })();
  }
  // A dot grid is one tab stop. The mouse, a tap or the arrow keys pick a dot (left/right: model, up/down: sample);
  // taps snap to the nearest dot, since the dots are too small to hit with a finger. info() is read when a dot
  // is picked, so a grid whose dots change keeps reading the right outcome.
  function gridReader(grid, info) {
    var dots = grid.children, cur = -1, N = dots.length;
    function show(i, speak) {
      if (cur >= 0) dots[cur].classList.remove('active');
      cur = Math.max(0, Math.min(N - 1, i));
      var f = info(cur);
      dots[cur].classList.add('active');
      tipFor(dots[cur], '<b>' + esc(f[0]) + '</b><br>sample ' + (f[1] + 1) + ' · ' + f[2]);
      if (speak) say(f[0] + ', sample ' + (f[1] + 1) + ', ' + f[2]);
    }
    function clear() { if (cur >= 0) dots[cur].classList.remove('active'); hideTip(); }
    function at(e) {
      var r = grid.getBoundingClientRect(), pitch = dots[5].offsetLeft - dots[0].offsetLeft || 10;
      var c = Math.floor((e.clientX - r.left + 1) / pitch), k = Math.floor((e.clientY - r.top + 1) / pitch);
      return c < 0 || c > N / 5 - 1 || k < 0 || k > 4 ? -1 : c * 5 + k;
    }
    grid.addEventListener('mousemove', function (e) { var i = at(e); if (i >= 0 && i !== cur) show(i); });
    grid.addEventListener('mouseleave', function () { if (document.activeElement !== grid) { clear(); cur = -1; } });
    grid.addEventListener('click', function (e) { var i = at(e); if (i >= 0) { e.stopPropagation(); show(i, true); } });
    grid.addEventListener('focus', function () { if (grid.matches(':focus-visible')) show(cur < 0 ? 0 : cur, true); });
    grid.addEventListener('blur', clear);
    grid.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 5, ArrowLeft: -5, ArrowDown: 1, ArrowUp: -1 }[e.key];
      if (e.key === 'Home') step = -N; else if (e.key === 'End') step = N; else if (e.key === 'Escape') { clear(); return; }
      if (step === undefined) return;
      e.preventDefault();
      show(cur < 0 ? 0 : cur + step, true);
    });
  }
  // The guessing game (guess.js) plays over D.examples: give it every set the switchboard shows.
  if (F) {
    var reviewed = {}; D.examples.forEach(function (e) { reviewed[e.set] = e; });
    D.examples = F.board.map(function (b) {
      var s = -1; F.sets.forEach(function (x, i) { if (x.n === b.set) s = i; });
      var r = reviewed[b.set] || {};
      var grid = {};
      F.conds.split('').forEach(function (c) { grid[c] = D.models.map(function (_, m) { return cell(c, s, m); }); });
      return { set: b.set, index: s, lang: b.lang, language: b.language, fifth: b.fifth, title: b.title, anchor: b.anchor,
        prompts: b.prompts, prompts_en: b.prompts_en, excerpts: b.excerpts, featured_index: b.featured_index, grid: grid,
        segments: r.segments, tab: r.tab, featured_model: r.featured_model };   // pipeline.js reads set 814's segments
    });
  }
  window.HARLEY_UI = { D: D, F: F, el: el, svg: svg, fmt: fmt, signed: signed, store: store, mulberry32: mulberry32,
    onVisible: onVisible, showTip: showTip, hideTip: hideTip, tipFor: tipFor, say: say, hooks: hooks, esc: esc,
    reduceMotion: reduceMotion, OUT: OUT, cell: cell, countIn: countIn, tween: tween, gridReader: gridReader,
    setHash: function (h) { setHash(h); } };

  /* ---------------- links: #set=814, #set=814&v=T, #model=kimi-k3 ---------------- */
  var routedPin = false;
  function setHash(h) { if (history.replaceState) history.replaceState(null, '', '#' + h); }
  function route() {
    var q = {};
    location.hash.slice(1).split('&').forEach(function (kv) { var p = kv.split('='); if (p[1]) q[p[0]] = decodeURIComponent(p[1]); });
    document.querySelectorAll('[data-model].picked').forEach(function (n) { n.classList.remove('picked'); });
    if (routedPin && hooks.pinFrontier) { hooks.pinFrontier(null); routedPin = false; }
    if (q.set && hooks.openSet) { hooks.openSet(q.set, q.v); return; }
    if (q.model) {
      var m = null;
      D.models.forEach(function (x) { if (x.id === q.model) m = x; });
      if (!m) return;
      document.querySelectorAll('[data-model="' + q.model + '"]').forEach(function (n) { n.classList.add('picked'); });
      if (hooks.pinFrontier) routedPin = hooks.pinFrontier(m.name);
      var row = document.querySelector('[data-model="' + q.model + '"]');
      if (row) setTimeout(function () { row.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); }, 60);
    }
  }
  window.addEventListener('hashchange', route);
  // A refresh opens the book at its cover. Picking a set writes #set=… into the address so it can be shared, but on a reload that
  // link is dropped and the page starts at the top, instead of racing back down to where the reader was. A link someone follows
  // (a fresh visit) still opens its set.
  var nav = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  var reloaded = nav ? nav.type === 'reload' : !!(window.performance && performance.navigation && performance.navigation.type === 1);
  if (reloaded) {
    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}
    if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }
  // the section scripts load after this file and register their hooks first
  window.addEventListener('DOMContentLoaded', function () { if (/^#(set|model)=/.test(location.hash)) route(); });

  /* ---------------- copy BibTeX ---------------- */
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = document.getElementById(b.getAttribute('data-copy')).textContent;
      var done = function () { var o = b.textContent; b.textContent = 'Copied'; setTimeout(function () { b.textContent = o; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, function () {});
    });
  });
})();
