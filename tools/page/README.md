# The things laid on the leaves

The plate every figure is drawn on, the bosses of the figures and the ribbon of the last spread are inked from renders of a Blender model, in the same way as the shelves (`tools/shelf`) and the cover book (`tools/book`).

```sh
B=/local-scratch/localhome/wgb/personal-site/tools/blender-4.5.16-linux-x64/blender
$B -b -P tools/page/scene.py -- tools/page/out part=leaf px=438 lw=3 lh=2.09589 margin=0.086758   # the tipped-in leaf
$B -b -P tools/page/scene.py -- tools/page/out part=boss lamp=1.6                                 # one boss, from above
$B -b -P tools/page/scene.py -- tools/page/out part=ribbon                                        # the silk ribbon
python3 tools/page/paint.py tools/page/out                                                        # ink them into assets/img/page
```

Each render takes a few seconds on the Quadro RTX 4000. `png=1` keeps the inked sheets in `tools/page/out` as PNGs; `dest=` writes somewhere else for a trial. `tools/page/out/` is git-ignored. The leaf's numbers are chosen so the picture is 1390 × 994 px with the plate's box 38 px in from each side.

What is written to `assets/img/page`:

- `leaf-light.webp`, `leaf-dark.webp`: the frame of a plate, for CSS `border-image` with a slice of 200. It holds the leaf's deckled edge standing a hair proud of the box, its pen line, a double ruling inside it, the shadow it throws to the right and below (hatched), and the lifted corner at the foot right. The middle is empty: the plate's own vellum is the page's background, so the grain and tone stay the page's. The hair of vellum outside the box is painted in the plate tone of each theme. The four sides repeat with the period of the side (`round`), so the frame fits a plate of any shape without the hand being stretched.
- `boss.webp`: the pen round a boss and the hatching on its shadow side, with a small highlight; transparent elsewhere, so it is laid over a disc of any colour (`ink.boss` in `ink.js`; `--boss` in CSS for the dots of the set, the wall, the profiles and the ladders).
- `ribbon.webp`: the ribbon marker down the gutter of the last reading spread.

How the page uses them (`codex.css`): `--leaf` picks the sheet for the theme, `--leaf-w` is the width of the border (200 px of the picture), and `--leaf-out` is how far the frame stands outside the plate's box (38/200 of `--leaf-w`), so the box of the picture lands on the plate's box. A plate draws the frame in its `::before`; the slip of the library and the set taken down from the wall use the same frame at a smaller `--leaf-w`.
