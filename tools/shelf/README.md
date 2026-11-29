# The drawn shelves

The books and cases in every shelf figure (`library.js`, `field.js`, `pretext.js`, `screening.js`) are drawn by `assets/js/ink.js` from sprites inked over renders of a Blender model. This folder makes them.

```sh
B=/local-scratch/localhome/wgb/personal-site/tools/blender-4.5.16-linux-x64/blender
$B -b -P tools/shelf/scene.py -- tools/shelf/out part=spines px=240 samples=128   # twelve spines side by side
$B -b -P tools/shelf/scene.py -- tools/shelf/out part=bay px=300 samples=128      # one bay: back, board, its shadow
python3 tools/shelf/paint.py tools/shelf/out                                      # ink them into assets/img/shelf
```

Each render takes well under a minute on the Quadro RTX 4000 (OPTIX). Add `png=1` to `paint.py` to keep the inked sheets in `tools/shelf/out` as PNGs too, and `dest=` to write somewhere else for a trial run. `tools/shelf/out/` is git-ignored.

- `scene.py` models the books and the bay, gives them their materials and lights them with one lamp from the upper left. The books are bindings of about 900 years: limp vellum or pale tawed skin over cords, with raised bands or thongs laced through the cover, headcaps, sometimes a blank panel, cockle, stains and wear. There are no titles. Every spine fills the same box, because the figure decides each book's height and width. Passes written: beauty, albedo, clay shade, ao, material index, Freestyle line, alpha.
- `paint.py` draws over the passes in the cover book's manner (`tools/book/paint.py`): a wandering pen line, flat washes in three tones, hatching in the shadow, marker streaks, brownscale only. It writes:
  - `spines.webp`: twelve cells of 120 × 720
  - `back.webp` and `board.webp`: tile left to right; the board keeps its shadow underneath
  - `post.webp`: tiles top to bottom
  - `shelf.js`: the manifest, with a version hash per picture

How `ink.js` uses them:

- The variant is picked from the set number, so a set is always the same book.
- The spine is inked at the neutral vellum `#f1e7d0`, and each book's tone is multiplied in.
- The data bands are multiplied over 7.5% to 92.5% of the box, so the pen line and the grain stay on top of them.
- Each picture is pre-scaled by halves.
- A book narrower than 9 device pixels is drawn plain.
- Until the pictures load, everything is drawn plain. `ink.onReady(fn)` then lets each figure redraw.
