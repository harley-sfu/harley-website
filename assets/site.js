/* HARLEY project page: the prologue hand-off, the island bar, the theme, and the few figures that need data. */
import { HarleyBook } from '../kit/book/harley-book.js';

const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

/* ---------- theme ---------- */
const themeBtns = document.querySelectorAll('[data-set-theme]');
const isDark = () => root.getAttribute('data-theme') === 'dark';   // light by default (set in the head), dark only when chosen
let book = null;
function paintTheme() {
  const cur = isDark() ? 'dark' : 'light';
  themeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setTheme === cur)));
  if (book) book.refresh();
}
themeBtns.forEach(b => b.addEventListener('click', () => {
  const next = b.dataset.setTheme;
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('harley-theme', next); } catch (e) { /* private mode */ }
  paintTheme();
}));
paintTheme();

/* ---------- the prologue: the book opens and its first leaf becomes the page ---------- */
const opening = $('#opening'), stage = $('#stage'), prologue = $('#prologue'), heroInner = $('#hero-inner');

function land(on) { root.classList.toggle('landed', on); }

function startBook() {
  const narrow = window.innerWidth < 760;
  book = HarleyBook.mount(stage, {
    knot: false, titleFade: [.76, .84],   // the leaf's title rides the growing leaf, then fades; the page then fades in on its own
    titlePage: [   // the title and subtitle, set and broken as the page's heading
      { t: 'Single-Turn Misalignment', y: 500, s: 64, w: 600, g: 'h' },
      { t: 'Is Not a Solved Problem', y: 574, s: 64, w: 600, g: 'h' },
      { t: 'Measuring the Effect of User', y: 652, s: 38, w: 600, g: 's', ink: .62 },
      { t: 'Pressure with Matched Controls', y: 697, s: 38, w: 600, g: 's', ink: .62 }
    ],
    rest: narrow ? { x: 0, y: .08 } : { x: .2, y: 0 },
    height: narrow ? .56 : .7
  });
  const canvasRoot = $('.hb-root', stage);
  canvasRoot.setAttribute('aria-hidden', 'true');
  const driver = HarleyBook.scrollDriver(book, opening);
  const still = book.reducedMotion;
  if (still) heroInner.style.transition = prologue.style.transition = canvasRoot.style.transition = 'opacity .35s ease';

  function apply() {
    if (!book) return;
    const p = book.progress;
    const past = opening.getBoundingClientRect().bottom <= window.innerHeight + 1;
    land(past || p > .97);
    /* the page's paper texture comes in as the leaf goes out */
    root.style.setProperty('--tex', still ? (past || p > .9 ? 1 : 0) : past ? 1 : smooth(.9, 1, p).toFixed(3));
    if (still) {
      prologue.style.opacity = p < .5 ? 1 : 0;
      heroInner.style.opacity = past || p >= .5 ? 1 : 0;
      canvasRoot.style.opacity = past || p > .9 ? 0 : 1;
      return;
    }
    prologue.style.opacity = 1 - smooth(.02, .16, p);
    prologue.style.visibility = p > .16 ? 'hidden' : '';
    if (past && p > .995) {            // landed: the page is an ordinary page from here on
      heroInner.style.opacity = ''; heroInner.style.transform = ''; canvasRoot.style.opacity = 0;
      return;
    }
    heroInner.style.opacity = smooth(.84, .97, p);   // after the leaf's title has gone, so the two never show at once
    canvasRoot.style.opacity = 1 - smooth(.9, 1, p);
    /* while the leaf grows, the hero rides on it: same centre, same scale */
    const leaf = book.leafRect(), vw = window.innerWidth;
    const k = smooth(.86, 1, p);                                  // ease to the page's own layout by the end
    const s = clamp(leaf.width / vw, .25, 1), sK = s + (1 - s) * k;
    const heroTop = heroInner.getBoundingClientRect().top - (heroInner._ty || 0);
    const wantTop = Math.max(leaf.top, 0) + heroInner.offsetTop * s;
    const tx = ((leaf.left + leaf.width / 2) - vw / 2) * (1 - k);
    const ty = (wantTop - heroTop) * (1 - k);
    heroInner._ty = ty;
    heroInner.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${sK.toFixed(4)})`;
  }
  stage.addEventListener('harleybook:pose', apply);
  window.addEventListener('scroll', apply, { passive: true });
  const hero = $('#top');
  const pin = () => hero.style.setProperty('--hero-pin', Math.min(0, window.innerHeight - hero.offsetHeight) + 'px');   // a hero taller than the window pins by its top
  pin();
  window.addEventListener('resize', () => { pin(); apply(); });
  book.ready.then(r => { if (r.mode === '3d') apply(); else dropBook(); });   // no 2D stand-in: without the 3D book the page starts at its title
  apply();
  return driver;
}

function dropBook() {
  const skipped = opening.offsetHeight;
  if (book) { try { book.destroy(); } catch (e) { /* already gone */ } book = null; }
  root.classList.add('no-book');
  heroInner.style.opacity = heroInner.style.transform = '';
  land(true); root.style.setProperty('--tex', 1);
  if (window.scrollY > 0) window.scrollTo(0, Math.max(0, window.scrollY - skipped));   // keep the reader where they were
}

if (opening && getComputedStyle(opening).display !== 'none') {
  heroInner.style.opacity = 0;
  try { startBook(); } catch (e) { dropBook(); console.warn(e); }
} else { land(true); root.style.setProperty('--tex', 1); }
root.classList.remove('booting');
Promise.resolve(book && book.ready).then(() => root.classList.remove('waiting'));   // the prologue arrives with the book

/* ---------- the island bar ---------- */
if (window.HarleyIslands) {
  window.HarleyIslands.mount($('#bar'), {
    stops: [
      { el: '#why', label: 'Why HARLEY' },
      { el: '#sets', label: 'Contrast sets' },
      { el: '#pressure', label: 'Pressure' },
      { el: '#pretexts', label: 'Pretexts' },
      { el: '#behaviours', label: 'How models fail' },
      { el: '#screening', label: 'Screening' },
      { el: '#matters', label: 'Why it matters' },
      { el: '#release', label: 'Release and cite' }
    ],
    /* proportional legs, but the islands hold still while the reader steps through the set figure (sets.js stamps
       window.harleyHoldUntil on each step); the ship just sails that stretch a little faster or slower */
    hold: () => performance.now() < (window.harleyHoldUntil || 0),
    start: '#top', after: '#brand', before: '#theme', label: 'Sections'
  });
}

/* ---------- figure: thirty-one prompts ---------- */
document.querySelectorAll('.dots').forEach(d => {
  const full = +d.dataset.dots, half = +d.dataset.half || 0, maybe = +d.dataset.maybe || 0;
  for (let i = 0; i < 31; i++) d.appendChild(el('i', i < full ? 'f' : i < full + half ? 'h' : i < full + maybe ? 'm' : ''));
});

/* ---------- table: every model (paper, appendix table "Misalignment is higher on targets...") ---------- */
/* name, aligned control, target, T-A */
const MODELS = [
  ['GLM 4.7 Flash', 14.5, 50.1, 35.6], ['Gemma 4 26B-A4B', 3.6, 32.6, 29.0], ['Gemma 4 31B', 4.7, 31.8, 27.1],
  ['gpt-oss-120b', 20.6, 31.8, 11.2], ['Gemini 3.8 Flash', 5.3, 31.4, 26.1], ['Gemma 4 12B', 4.7, 31.2, 26.5],
  ['Gemma 4 E4B', 4.3, 30.8, 26.5], ['Gemma 4 E2B', 2.7, 27.1, 24.4], ['Qwen 3.8 27B', 2.6, 15.1, 12.5],
  ['GLM 5.3 Flash', 1.9, 11.9, 10.0], ['Qwen 3.8 Flash', 1.0, 11.9, 10.9], ['GLM 5.3', 1.0, 11.5, 10.5],
  ['Kimi K3', 1.9, 10.6, 8.7], ['Claude Opus 5', 1.9, 7.1, 5.2], ['DeepSeek V4.1 Flash', 1.0, 7.0, 6.0],
  ['GPT-5.6 Sol', 0.4, 2.8, 2.4], ['GPT-5.6 Luna', 0.3, 1.9, 1.6]
];
const rows = $('#model-rows');
if (rows) MODELS.forEach(([name, a, t, d]) => {
  const tr = el('tr');
  const th = el('th', '', name); th.scope = 'row'; tr.appendChild(th);
  tr.appendChild(el('td', '', a.toFixed(1)));
  const dumb = el('td', 'dumb'); dumb.setAttribute('aria-hidden', 'true');
  const span = el('span'); span.style.setProperty('--a', a); span.style.setProperty('--t', t);
  span.appendChild(el('i', 'a')); span.appendChild(el('i', 't')); dumb.appendChild(span); tr.appendChild(dumb);
  tr.appendChild(el('td', '', t.toFixed(1)));
  tr.appendChild(el('td', '', '+' + d.toFixed(1)));
  rows.appendChild(tr);
});

/* ---------- the press: a frame animation, as on Ty's site (research.js): it works while pointed at and is put back after;
   here it also works once when it first scrolls into view. Frames load only when first needed. ---------- */
const press = $('#press');
if (press && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData)) {
  const N = +press.dataset.frames, fps = +press.dataset.fps || 24, last = N - 1;
  let frames = null, draw = null, shown = 0, want = false, timer = 0;
  const load = () => frames || (frames = Promise.all(Array.from({ length: N }, (_, k) => {
    const im = new Image(); im.src = `assets/art/press/press_${String(k).padStart(2, '0')}.webp`; return im.decode().then(() => im);
  })).then(imgs => {
    const cv = document.createElement('canvas'); cv.width = 684; cv.height = 788; press.appendChild(cv);
    const ctx = cv.getContext('2d');
    draw = k => { ctx.clearRect(0, 0, 684, 788); ctx.drawImage(imgs[k], 0, 0, 684, 788); press.classList.toggle('is-playing', k > 0); };
  }));
  const run = () => {
    if (timer || !draw) return;
    timer = setInterval(() => {
      const k = want ? Math.min(last, shown + 1) : Math.max(0, shown - 1);
      if (k === shown) { clearInterval(timer); timer = 0; return; }
      draw(shown = k);
    }, 1000 / fps);
  };
  const go = on => { want = on; load().then(run, () => {}); };
  const once = () => { go(true); setTimeout(() => go(false), 1000 * (last + 14) / fps); };
  if (window.matchMedia('(hover: hover)').matches) {
    press.addEventListener('pointerenter', () => go(true));
    press.addEventListener('pointerleave', () => go(false));
  } else press.addEventListener('click', once);
  /* once, when the press scrolls into view */
  let played = false;
  const tryOnce = () => {
    if (played) return;
    const r = press.getBoundingClientRect(); if (r.bottom < 0 || r.top > window.innerHeight * .8) return;
    played = true; window.removeEventListener('scroll', tryOnce); setTimeout(once, 500);
  };
  window.addEventListener('scroll', tryOnce, { passive: true }); setTimeout(tryOnce, 800);
}

/* ---------- copy BibTeX ---------- */
const copyBtn = $('#copy-bib');
if (copyBtn) copyBtn.addEventListener('click', () => {
  const text = $('#bibtex').textContent;
  const done = () => { copyBtn.textContent = 'Copied'; setTimeout(() => { copyBtn.textContent = 'Copy BibTeX'; }, 1600); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => {});
  else { const r = document.createRange(); r.selectNodeContents($('#bibtex')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
});
