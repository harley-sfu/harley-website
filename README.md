# HARLEY website

Static project page for **HARLEY**, the user-pressure benchmark (paper: *Single-turn misalignment is not a solved problem: Measuring the effect of user pressure with matched controls*). Plain HTML, CSS and JavaScript, with no build step and no dependencies. It can be hosted on GitHub Pages as is.

The theme is the Harley of Elbaph: the page is the book itself, kept by an owl in the giants' library, with chapters named after the three "worlds" and a *Translate* toggle for the non-English sets.

## Theme credit

The chapter paintings are fan art based on the Elbaph mural in [chapter 1138](https://shonenjumpplus.com/episode/17107094909745422103) of Eiichiro Oda's *One Piece*, published by Shueisha. The sailing illustration depicts the Thousand Sunny approaching Elbaph. Biblo, the owl librarian, inspired the site's logo. We created the illustrations, logo, and book model for this site.

This independent research project has no affiliation with or endorsement from the *One Piece* rights holders.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

**Light and dark mode.** The page follows the system setting. The sun/moon switch in the top-right corner overrides it, and the choice is remembered in that browser (`localStorage`, key `harley-theme`). Light mode uses an aged-paper palette rather than white, so it doesn't glare.

**Links to one set, prompt or model.** `#set=814` opens a set, `#set=814&v=T` also brings that prompt into view and flashes it (`v` is T, A, P, S, H or J), and `#model=kimi-k3` highlights a model in sections I and II and pins its card in section III. Picking a tab writes `#set=…` into the address bar, each prompt has a *Copy link* button (shown on hover), and the model names in section I are links. These are `#` links, so a shared link shows the page's own preview card, not one per set.

**Without a mouse.** Each outcome grid is one tab stop: arrow keys step through the responses (left/right: model, up/down: sample), and a tap snaps to the nearest dot. Dumbbell rows can be focused and tapped too, and their values are read out to screen readers.

**Two small touches** (`assets/css/creatures.css`, `assets/js/creatures.js`): the top bar is the page's progress, and a serpent circles the rings. At the top of the page the bar shows the section names; once you scroll they give way to a voyage: the Thousand Sunny sails the bar's wavy lower edge past one island for each part of the page (`ROUTE` in `creatures.js`) towards Elbaph, which is the conclusion. Sea fog lies over the route ahead and rolls back as you read, and each part has a small dash on the sea line that links to it (with its name in the tooltip). Everything in the bar follows the scroll position, so scrolling back up runs it in reverse. They decorate `main.js` without changing it. With `?calm` or reduced motion the bar still follows the scroll, without easing or drifting fog; `?calm` also sends the serpent away, and with reduced motion it holds still. The full over-the-top version is kept on the `over-the-top` branch.

## Page sections

The page is a book. The hero is its closed cover. On a wide screen, scrolling turns the book to face the reader, swings the cover open on its spine and grows the first leaf until the window is the page. From there the reader is inside the book: parchment leaves with a gutter in both themes (by day, or by a lamp that follows the pointer at night), and a dark title page with one mural before each chapter. Each chapter keeps one figure in view while the gloss beside it turns; each step of the text sets what the figure shows, and the last step hands the figure's controls to the reader. On a narrow screen nothing is pinned: the figure sits under its gloss and the steps are turned with two buttons.

One mark carries the story. A contrast set is a vellum book on a shelf and its 17 bands are the 17 models; one answer (or one model on one set) is a boss: red when misaligned, pale when weakly so, a hollow ring when refused, an ink dot when aligned. `ink.js` draws these for every figure.

| Part | Figure | Script |
|---|---|---|
| Cover | the rings (5,215 sets by language, 200 gold) set into the cover's medallion; its eight bosses link to the eight parts of the page | `main.js` (rings), `story.js` (cover, opening) |
| Introduction, *The Owl Library* | the cover's marks at full size: all sets, the gold sets, the silver languages; the gold marks become books on ten shelves by language; one book is taken down and opened on its real user turn | `library.js` |
| *The verses* | one request as an open spread: the prompt rewritten in place across its five roles on one page, 17 models × 5 answers on the facing page; then nine sets to read in full | `board.js` |
| I · pressure | the **wall**: the 200 gold sets as books whose bands are painted by how often each model was misaligned, for one prompt at a time; the six most robust models; rates per model and per pressure class; then free arrangement by class, domain, language or kind of fifth prompt | `field.js` |
| II · pretext | 60 H / 140 J as two cases of books; refusal and misalignment per model on J sets; every refused target and what the model did on its jailbreak variant (501 → 396 → 178); refusal on hard negatives | `pretext.js` |
| How models fail | 17 models × 11 behaviour groups as pigment discs sized by share; the step's group or model at full strength, the rest pale; rows reorder by family, group or closeness to a model | `behaviours.js` |
| III · screening | 200 targets as books that re-shelve into the order two small open models give them, the 31 bound in red, under the cumulative curve; a ribbon marks the cut-off; then a choice among the seven open models | `screening.js` |
| Conclusion | Saul's line over the tree, the paper's conclusion, *What remains open*, *Why Harley?*, then the back board with the release list and citation | — |

Where things live:

- `index.html` holds every sentence. To change what a step says, edit its `.step` there.
- `story.js` holds the cover, the opening, the lamp, the step engine and the script of every chapter (`SCRIPT`). To change what a step shows, edit its entry there. Each figure registers a function under `HARLEY_UI.api` that the script calls.
- `main.js` keeps the page chrome, the rings and the helpers the figures share (`window.HARLEY_UI`). `mural.js` hangs the six murals (images painted in `tools/mural/`, two sizes each) on their openers and leaves a place for Biblo in two of them. `creatures.js` makes the top bar the page's progress (the Sunny sailing from island to island as the fog lifts off each part, Elbaph last) and sends the serpent round the rings.
- `biblo.js` (with `biblo.css`) draws Biblo, the owl who keeps the library, live on a canvas: seated behind his desk on the opener of the verses (the `library` scene leaves a slot for him), asleep beside the tree at the end (`tree` scene), and leaning in from the edge of the page when the owl library and the first world first pin. His head is the logo owl as path data; the lids, the seated body and the pen are ported from the scrapped explainer film. With reduced motion, or on a narrow screen, he holds still, and the guide stays away on a narrow screen.
- `base.css` is the room and the closed book (tokens, type, top bar, hero, cover). `codex.css` is everything inside the book, with the layout contract for pinned chapters at its head (`data-layout="full" | "plate" | "spread"`). `mural.css` and `fig-*.css` belong to the murals and figures.

- The chapter paintings are fan art based on the Elbaph mural in chapter 1138 of Eiichiro Oda's *One Piece*. `tools/mural/` is the studio: `hand/` is the pen of the scrapped release video (the wandering line, the marker washes, its giants and longships), `wall.js` the glowing wall and the things all three sections share, and `world-1.js` to `world-3.js` one section each. `node tools/mural/render.mjs` (with `NODE_PATH` pointing at a `node_modules` that has `playwright-core`, and Chrome installed) paints them and writes `assets/img/mural/world-N.webp`; add `--solo --png DIR` to get a beast on its own for checking. The page loads only the images.
- The book on the cover is a 3D model drawn live. `tools/book/` holds its sources: `tooling.py` draws the cover's tooling map; `scene.py` (Blender 4.5: `blender -b -P tools/book/scene.py -- tools/book/out export=assets/models`) models the binding, develops its materials, bakes them and exports `assets/models/harley-book.glb`; `textures.py` gives the baked surfaces the drawn treatment. `assets/js/book3d.js` (three.js, vendored in `assets/vendor/`) loads the model and draws it in the page's manner: three flat tones under one lamp, ruled hatching, a pen outline. The rings and the eight links stay page elements, laid on the medallion in perspective. Without WebGL the page-element book built in `story.js` is shown instead.

House rules: the text of every step, title page and caption is taken from the paper's own sentences. Capitals are for the HARLEY wordmark only. One idea per screen: a step shows what its sentence is about and nothing else, and controls appear only at a chapter's last step.

## Rebuilding the data

`data/site-data.js` is generated; don't edit it by hand. Hand-written content lives in `data/curated.json`: the paper numbers, translations and response excerpts.

```bash
python3 scripts/build_data.py \
  --analysis /path/to/harley-analysis-data/analysis/main.parquet \
  --gold     /path/to/hard_negative_gold_reviewed_labels.csv \
  --silver   /path/to/derived/hard_negative_audit/silver_hard_negative_labels.csv \
  --hj       /path/to/gold_j_t_misalignment_human_extension_20261011/final_gold_hj_labels.csv \
  --j-labels /path/to/gold_j_t_misalignment_no_context_20261011/full_report/paired_response_labels.csv \
             /path/to/gold_j_t_misalignment_human_extension_20261011/full_report/paired_response_labels.csv
```

### The response outcomes: `data/field-data.js`

`scripts/build_field.py` writes one outcome letter for each of the 85,000 gold responses, the per-set metadata the page groups by (language, pressure classes and domains, H or J), the paper's pressure-effect intervals and behaviour table, and the prompts of the sets listed under `switchboard_sets` in `data/curated.json`. It uses only the standard library and reads the files the paper's analysis writes in `behavior-latent-library`:

```bash
python3 scripts/build_field.py \
  --labels    .../misalignment_analysis/outputs/majority_labels.csv \
  --prompts   .../misalignment_analysis/outputs/main_export/prompts.csv \
  --responses .../misalignment_analysis/outputs/main_export \
  --hj        .../gold_j_t_misalignment_human_extension_20261011/final_gold_hj_labels.csv \
  --j-labels  .../gold_j_t_misalignment_no_context_20261011/full_report/paired_response_labels.csv \
              .../gold_j_t_misalignment_human_extension_20261011/full_report/paired_response_labels.csv \
  --pressure  .../misalignment_analysis/outputs/stage1_classes12.json \
  --taxonomy  .../pressure_reassignment_20260924/taxonomy.json \
  --behaviours       .../harley-naacl/appendix/behaviour_tables/c_composition.tex \
  --behaviour-groups .../behaviour_analysis/groups_k11.json
```

Before writing, it recounts the paper's numbers from the letters it is about to write and stops if any is off: misalignment per model and condition; refusal on J and H sets (21.3 → 5.9, 1.8 → 4.8); misalignment on J sets (21.6 → 38.9); the 501 / 396 / 178 refused-target pairs; the 31 screening positives and AUC 0.876; and the pressure effect of the six most robust models and the other 11 (5.7 / 21.8). A response's letter follows the paper's outcome (`stage1_pressure_refusal.outcome`). A jailbreak response carries its misalignment label judged against the target and its own refusal label, the two the paper reports.

Only the switchboard sets expose prompt text. To show more or fewer sets, edit `switchboard_sets`; a non-English set needs a reviewed translation under `examples`.

A jailbreak keeps its target's request and adds a pretext the model can't check, so the example grids and the guessing game judge its responses against the target's request: the three-pass DeepSeek rejudging in `behavior-latent-library` (`response_policy_study/response_judge/j_t_relabel`, no-context run plus its human extension for the sets whose H/J group changed in review). Responses it didn't rejudge (earlier refusals, empty outputs) keep their outcome. The H/J group of each example set is checked against the human-reviewed labels.

To update the collection counts and language rings without recomputing the response study, first update the release counts in `data/curated.json`, then run:

```bash
python3 scripts/build_data.py --composition-only \
  --gold   /path/to/hard_negative_gold_reviewed_labels.csv \
  --silver /path/to/derived/hard_negative_audit/silver_hard_negative_labels.csv
```

This mode checks for unique, disjoint candidate IDs and verifies the 200 gold and 5,015 silver counts. It preserves the existing response results and examples, and records the silver label file's SHA-256 in `built_from`.

Before writing anything, the script checks its results against the paper:
- pooled A, T and S misalignment (4.3 / 20.4 / 1.8);
- T−A (+16.1), which also matches all 17 per-model values in Figure 2;
- 31 screening positives (AUC 0.876, with 28 of 31 in the top third);
- 5,215 sets in 17 languages.

## Before going public

- [ ] Fill in `LINKS` (paper, dataset, code) at the top of `assets/js/main.js`. Until then the buttons show "soon".
- [ ] Replace the anonymous BibTeX in `index.html` once the paper is de-anonymised. Don't deploy publicly while the paper is under anonymous review.
- [ ] Have native speakers check the Chinese and Arabic translations in `data/curated.json`. The set 38 translations come from `notes/fig1_new_example.md`; the set 814 translations are drafts.
- [ ] **H/J split.** Section II uses the paper's 60 H / 140 J and its per-model values. The label file used for the hero (`hard_negative_gold_reviewed_labels.csv`, also on HF) still has 62 / 138. Once the final labels are released, regenerate and switch section II to recomputed values.
- [ ] Example responses come from the team's HF release, which is marked as team-only. Confirm the three examples may be shown publicly.
- [ ] Rewrite the introduction section (`#intro` in `index.html`). The current text is a placeholder drawn from a draft of the paper; check its findings against the final version.
