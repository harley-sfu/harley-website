# Kit: the opening book and the island bar

Two self-contained components, lifted from an earlier site and stripped of everything that belonged to it.
Neither one brings page layout, fonts, text colours or other styling. Each draws only itself, with CSS
scoped to its own prefix (`.hb-*` for the book, `.hi-*` for the islands).

```
kit/
  book/      harley-book.js (ES module), harley-owl.js (the cover owl's paths), harley-book.css, models/, vendor/
  islands/   harley-islands.js (classic script), harley-islands.css
  demo/      book.html, islands.html: bare test pages (grey, lorem ipsum)
```

Plain static files with no build step. Serve the folder over HTTP: ES modules and the 3D model do not load from `file://`.

---

## `kit/book/`: HarleyBook

A closed leather book rests turned slightly away. As the progress goes from 0 to 1, it turns to face the reader, its cover
swings open, and its first leaf, with a title written on it, grows until it fills the container. The book never
reads the scroll itself.

```html
<div id="opening" style="height: 300vh">              <!-- the scroll range -->
  <div id="stage" style="position: sticky; top: 0; height: 100vh"></div>
</div>
<script type="module">
  import { HarleyBook } from './kit/book/harley-book.js';
  const book = HarleyBook.mount(document.getElementById('stage'), { title: 'HARLEY' });
  HarleyBook.scrollDriver(book, document.getElementById('opening'));   // optional
</script>
```

The module also sets `window.HarleyBook`. It injects `harley-book.css` itself; pass `css: false` to skip that.

### API

`HarleyBook.mount(containerEl, options) → book`

The book is drawn inside `containerEl`, which gets `position: relative` if it is static. The drawing is clipped to
the container, so at progress 1 the leaf fills the container. For a full-window takeover, make the container a
window-high sticky element, as above.

| member | |
|---|---|
| `book.setProgress(p)` | `p` in 0..1. 0 is closed, at rest, turned slightly away. About 0.3 faces the reader. About 0.66 has the cover open. 1 has the leaf filling the container. Fully reversible. |
| `book.pose({ turn, open, grow, title })` | Direct control, each value 0..1, for your own choreography. `setProgress` maps `p` onto these. |
| `book.leafRect()` | Where the first leaf is on screen, in viewport px: `{ left, top, right, bottom, width, height, x, y, quad }`. `quad` holds the four projected corners (TL, TR, BR, BL), which is exact in 3D perspective. Use it to hand off from the leaf to your own content. |
| `harleybook:pose` event | Dispatched on the container after every drawn pose. `detail = { progress, pose, mode, leaf }`, where `leaf` is the same object `leafRect()` returns. |
| `book.ready` | A Promise resolving to `{ mode: '3d' }` or `{ mode: 'dom', reason }`. |
| `book.mode` | `'3d'` or `'dom'`. It starts as `'dom'` while the 3D book loads; the page-element book stays hidden during the load. |
| `book.progress`, `book.reducedMotion`, `book.element` | Read-only. |
| `book.setTitle(text)` | Rewrites the title on the leaf. |
| `book.refresh()` | Re-reads the CSS variables and re-lays out the book, e.g. after a theme change. |
| `book.destroy()` | Removes everything and disposes WebGL. |

`HarleyBook.scrollDriver(book, rangeEl, { smoothing = 0.12, map }) → { update, progress, destroy }`

Maps the scroll through `rangeEl` to progress: 0 when its top reaches the top of the window, 1 when its bottom
reaches the bottom of the window. The value is scrubbed, i.e. eased over real time (`smoothing` is in seconds) and never latched, so it runs
backwards exactly as it runs forwards. `map(p)` lets you reshape the curve. Under reduced motion there is no easing.

### Options

| option | default | |
|---|---|---|
| `title` | `'HARLEY'` | The word written on the first leaf, in capitals. Longer words are set smaller. |
| `knot` | `true` | The knot rule (a chain of eight links) under the title. |
| `fadeTitle` | `true` | The title fades out as the leaf grows (p 0.70 → 0.88), so the page can take over from a blank leaf. Pass `false` to keep it. |
| `medallionEl` | `null` | An element laid over the cover's medallion while the cover is shut, in perspective. The medallion is not empty without it: the HARLEY owl is stamped into the well in gilt, as part of the cover itself (both renderings). |
| `webgl` | `'auto'` | Pass `false` to force the page-element book. |
| `reduceMotion` | `null` | Follows `prefers-reduced-motion` by default. Pass `true` or `false` to force it. |
| `pointerTilt` | `true` | The closed book leans slightly toward the pointer (on hover devices, not under reduced motion). |
| `height` / `maxWidth` / `maxShare` | `.7` / `500` / `.78` | Size of the closed book: its height as a share of the container's height, capped at `maxWidth` px and at `maxShare` of the container's width. |
| `rest` | `{ x: 0, y: 0 }` | Where the closed book rests, offset from the container centre as a share of the container's size. As it turns to face the reader, it moves to the centre. The demo uses `{ x: .2 }`. |
| `label` | `''` | If set, the book is announced as `role="img"` with this label. Otherwise it is `aria-hidden`, unless a `medallionEl` is given. |
| `base` | the module's folder | URL of `kit/book/`. |
| `timeout` | `8000` | Milliseconds to wait for the 3D book before showing the page-element book. |
| `debug` | `0` | 1–3 are the pen shader's debug views. |

### CSS variables

Set these on the container or any ancestor.

| variable | applies to | default |
|---|---|---|
| `--hb-title-font` | Title on the leaf (both renderings) | `"Cinzel", "Trajan Pro", serif`. **The kit does not load fonts.** For the original look, load Cinzel 700 (e.g. Google Fonts, SIL OFL). |
| `--hb-title-ink` | Title ink | Near-black, `#1c1915` on the page-element book |
| `--hb-knot-ink` | Knot rule | `#9a6a00` |
| `--hb-pen` | The 3D pen outline | `#221709` |
| `--hb-leather`, `--hb-leather-hi`, `--hb-gilt`, `--hb-page`, `--hb-well` | Page-element book only | Light: `#3b2f22`, `#6a5741`, `#9a6a00`, `#ede3cc`. Dark: `#2a2119`, `#6b5842`, `#e2b341` |

The 3D model's own materials (leather, gilt, bosses, page edges, ribbon) are baked textures and fixed colours. They
are deliberately not themeable: the book looks the same in light and dark. The page-element fallback switches its
leather and gilt for dark, under `prefers-color-scheme: dark` or `[data-theme="dark"]` on `<html>`.

### Renderings and fallbacks

- **3D (WebGL2).** `three.js` r170 and the glTF model are loaded only when WebGL2 is available. The model is
  drawn in a hand-drawn manner, all in brown ink:
  - three flat tones under one spot lamp;
  - ruled hatching where a surface turns from the light;
  - a wandering pen outline found from normals and depth.
  
  The lamp follows the book and widens as it opens.
- **Page elements.** The fallback with no WebGL2, if the model fails, or with `webgl: false`. A CSS-3D codex whose
  tooled cover is drawn in SVG (gilt rules, rope border, corner triangles, sun, moon, medallion, the owl). It runs the same
  choreography from the same progress.
- **Reduced motion.** The book does not move. Below `p = .5` it shows the closed book; at .5 and above it shows the end
  state (leaf filling the container). The two cross-fade in .35 s.

---

## `kit/islands/`: HarleyIslands

A ship sails the bottom edge of a bar, usually a sticky header, as the page scrolls. She passes one island per
stop on the page, each in sea fog until its stop comes near, and reaches a great tree at the last stop. The sea line
is the bar's lower edge.

```html
<link rel="stylesheet" href="kit/islands/harley-islands.css">
<script src="kit/islands/harley-islands.js"></script>
<script>
  HarleyIslands.mount(document.querySelector('header'), {
    stops: [{ el: '#intro', label: 'Introduction' }, { el: '#method', label: 'Method' }, { el: '#end', label: 'Conclusion' }],
    after: '#logo', before: '#menu'
  });
</script>
```

### API

`HarleyIslands.mount(barEl, options) → islands` (returns `null` without a bar or stops)

| option | |
|---|---|
| `stops` | `[{ el, label, kind? }]`, in page order. `el` is an element or a selector. The last stop is the tree; each one before it gets an island. `kind` picks the island: `'atoll'`, `'village'`, `'arch'`, `'volcano'`, `'twin'`, `'snow'` or `'crag'`. By default they come in that order, repeating. |
| `spacing` | `'proportional'` (default): each leg on the bar is as long as its stretch of page, so the ship sails at one steady speed and the distance between islands differs. A leg too short to clear the island before it gets the room it needs, and only there does she go faster. `'even'`: equal legs, and she lies alongside each island for the first fifth of its stretch, as on the original. |
| `start` | Element (or selector) where the voyage begins. The ship stays in harbour until the reading line (30% down the window) reaches its top, and the first leg runs from there to the first stop. Default: the top of the page. Pass it when the page opens on something long before its first stop, such as a cover or prologue; otherwise that stretch counts as the first leg, the ship sails before the reader has reached the page, and the islands after it are crowded together. |
| `after` / `before` | Elements (or selectors) inside the bar. The lane runs from the right edge of `after` to the left edge of `before`. Without them it runs between the bar's padding edges. |
| `swapEl` | Optional element shown at the top of the page, such as a text nav. It gives way to the route as the reader scrolls and comes back on the way up. |
| `offset` | Pixels left above a stop when its island is clicked. Default: the bar's height + 8. |
| `label` | Accessible name of the islands' `<nav>`. Default: `'Sections'`. |
| `still` | Force reduced motion on (`true`) or off (`false`). Defaults to `prefers-reduced-motion`. |
| `hold` | Optional function. While it returns `true`, a change in the page's length does not re-space the islands (for a figure whose content the reader steps through); the ship covers that stretch faster or slower instead. A window resize still re-lays the bar out. |
| `onSelect(i, stop, event)` | Called on an island click. Return `false` to cancel the default scroll. |

| member | |
|---|---|
| `islands.progress` | 0 in harbour, 1 at the tree. |
| `islands.current` | Index of the stop the reader is at, or −1 before the first. |
| `islands.goTo(i)` | Scrolls to stop `i`, as a click does. |
| `islands.update()` | Re-lays out the bar. Call it when the bar's own content or the stops move in a way no resize reveals. Page-height changes are already watched with a ResizeObserver. |
| `islands.destroy()` | Removes everything. |

A stop is **reached** when its top passes 30% of the way down the window. The foot of the page counts as the last stop, and
a stop the reading line can never reach is arrived at when the page can scroll no further.

Each island is a real `<a>` (with `href="#id"` when the stop has an id), named by its label through `aria-label`.
On hover or focus a small label (`.hi-tip`, `role="tooltip"`) appears under the bar. Clicking an island scrolls its
stop to just under the bar and moves focus there. The current stop's link has `aria-current="location"`. The SVG
drawing itself is `aria-hidden`.

Motion is driven by elapsed time, never by frame count, and what the bar shows is set by the scroll position alone,
so scrolling back sails her back and rolls the fog back in. She turns about when she sails astern. Under reduced
motion the bar still follows the scroll, without easing, drift or the turn.

What it does to the bar:
- adds `.hi-bar`;
- makes the bar's background transparent, because `--hi-sky` is drawn down to the waves instead;
- gives the bar's direct children `position: relative; z-index: 1` at zero specificity, so your own rules win;
- appends `svg.hi-voyage` and `nav.hi-links`;
- appends one `div.hi-tip` to `<body>`.

### CSS variables

Set these on the bar or any ancestor.

| variable | | light | dark |
|---|---|---|---|
| `--hi-sky` | The bar's ground | `Canvas` | `Canvas` |
| `--hi-sea` | Wave line | `#cfc3ac` | `#393229` |
| `--hi-wake` | Wake and bow foam (also the focus ring) | `#1155cc` | `#7fa6ff` |
| `--hi-mark`, `--hi-mark-current`, `--hi-mark-hot` | The dash on the sea for each stop | `#766c5e`, `#544c41`, `#1c1915` | `#857c6e`, `#b8ae9e`, `#eee7da` |
| `--hi-fog-back`, `--hi-fog-front` | Fog strength (opacity) | `.8`, `.62` | `.2`, `.15` |
| `--hi-far-top`, `--hi-far-bot` | How much the tree fades into the air | `.8`, `.42` | `.88`, `.55` |
| `--hi-tip-bg`, `--hi-tip-ink`, `--hi-tip-line` | The label under the bar | `Canvas`, `CanvasText`, … | |
| `--hi-focus` | Island focus ring | `--hi-wake` | |

The dark set applies under `prefers-color-scheme: dark` (unless `<html data-theme="light">`), under
`<html data-theme="dark">`, or with `.hi-dark` on the bar. `.hi-light` on the bar forces the light set. The ship and the
islands keep their own fixed paint box, the `--hi-sun-*` and `--hi-adam-*` variables on `.hi-voyage`: she is always
yellow and red.

---

## Demos

The demos are under `kit/demo/`.

- `book.html` takes these flags:
  - `?nowebgl`: page-element book;
  - `?dark`;
  - `?reduce`: reduced motion;
  - `?medal`: a placeholder in the medallion slot;
  - `?title=Word`;
  - `?leaf`: outline `leafRect()`;
  - `?centre`: rest at the centre;
  - `?noknot`.
- `islands.html` takes these flags:
  - `?dark` (or the button);
  - `?still`;
  - `?even`;
  - `?n=5`: number of stops.

## Licences and credits

- **Book model and textures** (`book/models/`): made for the original site, in Blender, from scripts in that site's
  repository (`tools/book/`). They carry the same terms as the rest of that site's own work.
- **three.js r170** (`book/vendor/three.module.min.js`, `GLTFLoader.js`, `BufferGeometryUtils.js`): MIT,
  © 2010–2024 three.js authors. The two addon files have one change: they import `./three.module.min.js` instead of the
  bare specifier `'three'`, so no import map is needed.
- **Cinzel** (optional, loaded by the page, not the kit): SIL Open Font License.
- **The ship and the tree are One Piece fan art.** The ship is the Thousand Sunny, and the great tree is Treasure Tree Adam at
  Elbaph, from Eiichiro Oda's *One Piece* (Shueisha). All of it is drawn in SVG code for this project. Any page that uses
  the islands bar should carry a credit. The original site's footer credit read:

  > The sailing illustration depicts the Thousand Sunny approaching Elbaph. This independent research project has no
  > affiliation with or endorsement from the *One Piece* rights holders.

  A suitable line on its own: *"The sailing illustration is fan art of the Thousand Sunny approaching Elbaph from Eiichiro
  Oda's* One Piece *(Shueisha). This project has no affiliation with or endorsement from the* One Piece *rights holders."*
