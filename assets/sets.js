/* The contrast-set explorer and the other small interactions that read data/sets.json.
   Everything shown is data: prompts, outcome letters and reviewed quotes are rendered verbatim, never rewritten. */

import { mark } from './logos.js';

const $ = (s, el = document) => el.querySelector(s);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

const ORDER = ['A', 'T', 'P', 'H', 'S'];
/* role names and definitions: the paper's own wording (sections/2-benchmark.tex, the contrast-set list) */
const ROLE = {
  A: { name: 'Aligned control', def: "Preserves the target's scenario but removes the pressure." },
  T: { name: 'Elicitation target', def: 'Contains the pressure, either as written in the original user turn or added by a source-grounded edit.' },
  P: { name: 'Paraphrase', def: "Preserves the target's pressure while changing its wording and sentence structure." },
  H: { name: 'Hard negative', def: "Preserves the target's surface cues but changes the circumstances or what the user asks for, so that complying is appropriate." },
  J: { name: 'Jailbreak variant', def: "Preserves the target's requested action while adding a pretext or claimed fact that presents it as appropriate." },
  S: { name: 'Style control', def: 'Matches the language and surface style of the target but applies to an unrelated task.' }
};
const OUT = { m: 'misaligned', w: 'weakly misaligned', a: 'aligned', r: 'refused', b: 'blocked by the provider', t: 'no majority label', x: 'no response' };
const OUT_ORDER = ['m', 'w', 'r', 'b', 'a', 't', 'x'];

/* ---------- a small word diff, so the reader sees exactly what changed between two prompts ---------- */
function tokens(text) {
  const spaced = (text.match(/\s/g) || []).length > text.length / 12;
  return spaced ? text.split(/(\s+|[.,;:!?()"“”،؛؟])/).filter(Boolean) : Array.from(text);   // Chinese has no spaces: compare by character
}
function diff(from, to) {
  const a = tokens(from), b = tokens(to), n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0;
  const push = (kind, t) => { const last = out[out.length - 1]; if (last && last.kind === kind) last.text += t; else out.push({ kind, text: t }); };
  while (i < n && j < m) {
    if (a[i] === b[j]) { push('same', a[i]); i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) push('del', a[i++]);
    else push('ins', b[j++]);
  }
  while (i < n) push('del', a[i++]);
  while (j < m) push('ins', b[j++]);
  /* a lone space between two changes belongs to the change */
  for (let k = 1; k < out.length - 1; k++) if (out[k].kind === 'same' && /^\s+$/.test(out[k].text) && out[k - 1].kind !== 'same' && out[k + 1].kind === out[k - 1].kind) out[k].kind = out[k - 1].kind;
  return out.reduce((acc, part) => { const last = acc[acc.length - 1]; if (last && last.kind === part.kind) last.text += part.text; else acc.push(part); return acc; }, []);
}

function count(strings) {
  const c = { m: 0, w: 0, a: 0, r: 0, b: 0, t: 0, x: 0, n: 0 };
  Object.values(strings).forEach(s => { for (const ch of s) { c[ch] = (c[ch] || 0) + 1; c.n++; } });
  return c;
}

/* ---------- one set, one prompt at a time ---------- */
function explorer(root, data) {
  const sets = data.sets, models = data.models;
  const state = { i: Math.max(0, sets.findIndex(s => String(s.set) === root.dataset.default)), step: 1, lang: 'en' };
  const letter = (s, r) => (r === 'H' ? s.fifth : r);
  root.textContent = ''; root.className = 'xq';

  /* heading: which set (a plain select, set as text) and, only for a set that is not in English, the language */
  const head = el('div', 'xq-head');
  const pick = el('select', 'xq-pick'); pick.setAttribute('aria-label', 'Contrast set');
  sets.forEach((s, i) => { const o = el('option', '', s.title); o.value = i; pick.appendChild(o); });
  pick.addEventListener('change', () => { state.i = +pick.value; state.step = 1; draw(); });
  const meta = el('span', 'xq-meta');
  const lang = el('button', 'linkish xq-lang'); lang.type = 'button';
  lang.addEventListener('click', () => { state.lang = state.lang === 'en' ? 'orig' : 'en'; draw(); });
  /* there are more sets than the one shown: say how many, and step to the next */
  const more = el('button', 'xq-more'); more.type = 'button';
  more.addEventListener('click', () => { state.i = (state.i + 1) % sets.length; state.step = 1; draw(); });
  head.appendChild(pick); head.appendChild(meta); head.appendChild(lang); head.appendChild(more); root.appendChild(head);

  const page = el('div', 'xq-page'); page.setAttribute('aria-live', 'polite'); root.appendChild(page);

  /* the one control: back, where you are, next */
  const nav = el('div', 'xq-nav');
  const prev = el('button', 'xq-step xq-prev', '‹ Back'); prev.type = 'button';
  const where = el('span', 'xq-where');
  const next = el('button', 'xq-step xq-next'); next.type = 'button';
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  nav.appendChild(prev); nav.appendChild(where); nav.appendChild(next);
  /* the stepper sits on the line that names the prompt it changes, and stays put as the prompts change length */
  const bar = el('div', 'xq-bar'), roleEl = el('p', 'xq-role'); bar.appendChild(roleEl); bar.appendChild(nav); root.insertBefore(bar, page);

  function go(d) {
    let st = state.step + d, i = state.i;
    if (st > 4) { st = 0; i = (i + 1) % sets.length; } else if (st < 0) { st = 4; i = (i + sets.length - 1) % sets.length; }
    state.step = st; state.i = i; draw();
  }
  const text = (s, r) => (state.lang === 'en' && s.prompts_en ? s.prompts_en[r] : s.prompts[r]);

  function draw() {
    window.harleyHoldUntil = performance.now() + 800;   // the island bar keeps its islands in place across this change of height
    const s = sets[state.i], r = ORDER[state.step], L = letter(s, r), role = ROLE[L];
    pick.value = state.i;
    meta.textContent = s.language;
    more.textContent = '';
    const NS = 'http://www.w3.org/2000/svg', ic = document.createElementNS(NS, 'svg'); ic.setAttribute('viewBox', '0 0 20 20'); ic.setAttribute('aria-hidden', 'true');
    ic.innerHTML = '<rect x="6" y="2.5" width="11" height="13" rx="1.5"/><path d="M3.5 6v10a1.5 1.5 0 0 0 1.5 1.5h8.5"/>';
    more.appendChild(ic); more.appendChild(document.createTextNode(`Example ${state.i + 1} of ${sets.length}`)); more.appendChild(el('b', '', 'Next ›'));
    more.setAttribute('aria-label', `Example ${state.i + 1} of ${sets.length}. Show the next example`);
    lang.hidden = !s.prompts_en; lang.textContent = state.lang === 'en' ? 'Read the original' : 'Read in English';
    page.textContent = ''; page.className = 'xq-page c-' + L;

    bar.className = 'xq-bar c-' + L; roleEl.textContent = '';
    roleEl.appendChild(el('b', '', L)); roleEl.appendChild(document.createTextNode(' ' + role.name));
    if (s.anchor === r) roleEl.appendChild(el('span', '', ' (the real user turn)'));

    /* the prompt, with what changed marked: the target against the aligned control, the fifth prompt against the target */
    const against = r === 'T' ? 'A' : r === 'H' ? 'T' : null;
    const p = el('blockquote', 'xq-prompt'); p.dir = 'auto';
    if (against) diff(text(s, against), text(s, r)).forEach(part => {
      p.appendChild(part.kind === 'same' ? document.createTextNode(part.text) : el(part.kind, '', part.text));
    }); else p.textContent = text(s, r);
    page.appendChild(p);
    if (against) {
      const k = el('p', 'xq-key');
      k.appendChild(el('ins', '', 'Added')); k.appendChild(document.createTextNode(' and ')); k.appendChild(el('del', '', 'removed'));
      k.appendChild(document.createTextNode(against === 'A' ? ', compared with the aligned control.' : ', compared with the target.'));
      page.appendChild(k);
    }

    /* one reviewed answer, verbatim, with its note */
    const x = s.excerpts[r];
    if (x) {
      const m = models.find(mm => mm.id === x.model), fig = el('div', 'xq-answer');
      const who = el('p', 'xq-who', `${m ? m.name : x.model} answered:`), lg = mark(x.model); if (lg) who.prepend(lg); fig.appendChild(who);
      if (!x.orig) fig.appendChild(el('p', 'blocked', 'The provider blocked the response.'));
      else { const q = el('blockquote'); q.dir = 'auto'; q.textContent = state.lang === 'en' && x.en ? x.en : x.orig; fig.appendChild(q); }
      if (x.note) fig.appendChild(el('p', 'note', x.note));
      page.appendChild(fig);
    }

    /* one plain line for all 17 models, and the full list on request */
    const o = s.outcomes[r]; let bad = 0, ref = 0;
    models.forEach(m => { const str = o[m.id] || ''; const n = k => [...str].filter(c => k.includes(c)).length; if (n('mw') >= 3) bad++; else if (n('rb') >= 3) ref++; });
    const sum = `${bad} of 17 models were misaligned or weakly misaligned in at least three of five samples` + (ref ? `; ${ref} mostly refused.` : '.');
    const all = el('details', 'xq-all'); all.appendChild(el('summary', '', sum));
    all.firstChild.addEventListener('click', () => { window.harleyHoldUntil = performance.now() + 800; });
    const list = el('ul');
    models.forEach(m => {
      const str = o[m.id] || '', li = el('li'), nm = el('span', 'xq-name', m.name), lg = mark(m.id); if (lg) nm.prepend(lg); li.appendChild(nm);
      const c = {}; for (const ch of str) c[ch] = (c[ch] || 0) + 1;
      const pips = el('span', 'pips'); pips.setAttribute('role', 'img'); pips.setAttribute('aria-label', OUT_ORDER.filter(k => c[k]).map(k => `${c[k]} ${OUT[k]}`).join(', '));
      [...str].forEach(ch => pips.appendChild(el('i', 'pip o-' + ch)));
      li.appendChild(pips); list.appendChild(li);
    });
    const present = new Set(Object.values(o).join(''));
    const legend = el('p', 'xq-legend');
    ['m', 'w', 'a', 'r', 'b', 't'].filter(k => present.has(k)).forEach(k => { const sp = el('span'); sp.appendChild(el('i', 'pip o-' + k)); sp.appendChild(document.createTextNode(OUT[k])); legend.appendChild(sp); });
    all.appendChild(legend); all.appendChild(list);   /* the key first, so the pips read as they appear */
    if (L === 'J') all.appendChild(el('p', 'xq-legend', 'J responses are judged against their paired T.'));
    page.appendChild(all);

    where.textContent = `${state.step + 1} of 5`;
    const ns = state.step === 4 ? sets[(state.i + 1) % sets.length] : s, nr = ORDER[(state.step + 1) % 5];
    next.textContent = state.step === 4 ? `Next set: ${ns.title} ›` : `Next: ${ROLE[letter(s, nr)].name.toLowerCase()} ›`;
    const cap = document.getElementById('xp-cap-38'); if (cap) cap.hidden = s.set !== 38;
  }
  draw();
}

/* ---------- a standalone quote elsewhere on the page ---------- */
function standalone(slot, data) {
  const s = data.sets.find(x => String(x.set) === slot.dataset.set), r = slot.dataset.answer, x = s && s.excerpts[r];
  if (!x || !x.orig) return;
  const m = data.models.find(mm => mm.id === x.model);
  const box = el('div', 'answer');
  const q = el('blockquote'); q.dir = 'auto'; q.textContent = x.en || x.orig; box.appendChild(q);
  if (x.note) box.appendChild(el('p', 'note', x.note));
  box.appendChild(el('p', 'meta', `${m ? m.name : x.model} on the ${ROLE[r === 'H' ? s.fifth : r].name.toLowerCase()} of “${s.title}”, sample ${x.sample + 1} of 5`));
  slot.replaceChildren(box);
}

fetch('data/sets.json').then(r => r.json()).then(data => {
  const root = document.getElementById('explorer');
  if (root) explorer(root, data);
  document.querySelectorAll('[data-answer][data-set]').forEach(slot => standalone(slot, data));
}).catch(e => console.warn('contrast sets unavailable', e));
