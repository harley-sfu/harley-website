"use strict";
// HARLEY mural studio: the few helpers the hand needs, lifted from the release video (op_util.js): maths, colour,
// palette. The studio sets `ctx` to the canvas it is painting.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const inOutCubic = t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const inOutSine = t => -(Math.cos(Math.PI * clamp(t)) - 1) / 2;
const outCubic = t => 1 - Math.pow(1 - clamp(t), 3);
const outQuint = t => 1 - Math.pow(1 - clamp(t), 5);
const inCubic = t => Math.pow(clamp(t), 3);
const inQuad = t => clamp(t) * clamp(t);
const outBack = (t, k = 1.6) => { t = clamp(t) - 1; return 1 + (k + 1) * t * t * t + k * t * t; };
const prog = (s, t0, d) => clamp((s - t0) / d);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const env = (s, a, b, fi = .3, fo = .3) => Math.min(smooth(a, a + fi, s), 1 - smooth(b - fo, b, s));
function mulberry(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const RGB_CACHE = new Map();
function rgbOf(c) {
  let v = RGB_CACHE.get(c); if (v) return v;
  if (c[0] === '#') { const n = parseInt(c.slice(1), 16); v = [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  else { const m = c.match(/[\d.]+/g); v = [+m[0], +m[1], +m[2]]; }
  if (RGB_CACHE.size < 4000) RGB_CACHE.set(c, v); return v;
}
const hex = (c, a = 1) => { const [r, g, b] = rgbOf(c); return `rgba(${r},${g},${b},${clamp(a)})`; };
function mix(c1, c2, t) { const a = rgbOf(c1), b = rgbOf(c2), u = clamp(t); return `rgb(${Math.round(lerp(a[0], b[0], u))},${Math.round(lerp(a[1], b[1], u))},${Math.round(lerp(a[2], b[2], u))})`; }
function bez2(a, c, b, u) { const v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; }
const PAL = {
  night0: '#0f0b08', night1: '#1e150e', wood0: '#2c1d13', wood1: '#4a321f', wood2: '#6c4a2d', woodHi: '#a2754a',
  moss: '#4f6a34', mossHi: '#7f9c4c', lamp: '#ffb04a', lampHi: '#ffe0a3', moon: '#eef0e2', sky: '#1b2c3d', sea: '#173041', seaHi: '#6d9cae',
  paper: '#efe5cf', paper2: '#e3d4b4', paperEdge: '#b99f74', ink: '#1c1915', inkSoft: '#3b3127', cream: '#f3ead6', creamDim: '#c9bea8',
  gold: '#d6a03a', goldHi: '#f7d98d', green: '#2e7a4c', greenHi: '#62c28a', wash: 'rgba(60,46,32,.13)'
};
const COND = { T: '#C0392B', P: '#e0661c', A: '#1d5fc9', S: '#0d8080', H: '#99479B', J: '#99479B' };
const TAU = Math.PI * 2, WASH3 = '#8a7a64';
let ctx = null, FRAME_T = 0;
