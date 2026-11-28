# HARLEY website

Static project page for **HARLEY**, the user-pressure benchmark (paper: *Single-turn misalignment is not a solved problem: Measuring the effect of user pressure with matched controls*). Plain HTML, CSS and JavaScript, with no build step and no dependencies. It can be hosted on GitHub Pages as is.

The theme nods to the Harley of Elbaph: an owl (the Owl Library keeps the text), the benchmark drawn as rings in a tree's bark, sections named after the three "worlds", and a *Translate* toggle for the non-English sets.

## Run locally

```bash
python3 -m http.server 8765
```

Then open http://localhost:8765.

**Light and dark mode.** The page follows the system setting. The sun/moon switch in the top-right corner overrides it, and the choice is remembered in that browser (`localStorage`, key `harley-theme`). Light mode uses an aged-paper palette rather than white, so it doesn't glare.

**Links to one set, prompt or model.** `#set=814` opens a set, `#set=814&v=T` also brings that prompt into view and flashes it (`v` is T, A, P, S, H or J), and `#model=kimi-k3` highlights a model in sections I and II and pins its card in section III. Picking a tab writes `#set=…` into the address bar, each prompt has a *Copy link* button (shown on hover), and the model names in section I are links. These are `#` links, so a shared link shows the page's own preview card, not one per set.

**Without a mouse.** Each outcome grid is one tab stop: arrow keys step through the responses (left/right: model, up/down: sample), and a tap snaps to the nearest dot. Dumbbell rows can be focused and tapped too, and their values are read out to screen readers.

**One Piece touches in the charts.** Each one is a working part of a chart, so readers who don't know the series lose nothing:
- *Biblo wakes up.* The owl in the top bar dozes, and opens its eyes while a model's answer is showing (`assets/img/owl-awake.png`, the same drawing with the eyes redrawn).
- *Rubber arm.* In section I each target dot stretches out from the aligned control, overshoots and snaps back; bigger gaps stretch further. Clicking a row replays it.
- *Six emperors and a Log Pose.* Section III shows the six frontier models as cards, with one pip per target that broke the model; pips fill as you drag the cutoff, and clicking a card highlights its ticks. The slider handle is a Log Pose whose needle points at the next failure still below the cutoff. Uses `screening.frontier` and the fourth field of `screening.prompts` (a bitmask over the six models), both written by `build_data.py`.

None of these run with reduced motion turned on; the content is all still there.

**How a set is made** (`assets/css/pipeline.css`, `assets/js/pipeline.js`): in the introduction, set 814 (the paper's Figure 1) is followed through the construction pipeline. Turns drift through a search lens and the ones near a query light up; then the drift stops, a few selected turns gather into a list, and the screen checks each against the paper's four eligibility criteria (agency, one turn, local contrast, source role), dropping a turn at the first one it fails. One Arabic turn that passes all four is caught. Its pressure is marked and it is cast as the target. Four copies split off it and are edited at once into the other prompts: from a word-level diff against the anchor (with lone shared words inside a rewritten clause folded into the edit), a caret goes to each change, selects and deletes what the variant drops, and types what it adds. The highlights follow Figure 1. Before that, the Arabic turn turns into its English translation in place, word by word. Two judges pass over the set and sign off under it, it is gilded into the gold set, and a link leads to the set's results below. It plays once when it scrolls into view and pauses while the mouse rests on it; the steps above it replay it from any point. On one column the stage stays short until the cards split. The ten-batch draw between retrieval and writing is left out. With reduced motion or `?calm` it shows the finished set and the steps switch between end states.

**Two small touches** (`assets/css/creatures.css`, `assets/js/creatures.js`): the Thousand Sunny sails along the top bar towards the tree as you scroll, and a serpent circles the rings. They decorate `main.js` without changing it. Add `?calm` to the URL to switch them off; with reduced motion they're drawn but hold still. The full over-the-top version is kept on the `over-the-top` branch.

## Page sections

| Section | Shows | Script | Source |
|---|---|---|---|
| Hero rings | all 5,215 sets by language; heavier marks = the 200 gold sets | `main.js` | gold and silver H/J label files |
| Introduction | the paper's opening, the pipeline animation, the six prompt definitions | `pipeline.js` | paper text |
| *The verses* | the guessing game, then the **switchboard**: nine sets, each one request whose text is rewritten in place as you pick another of its five prompts, with the 17 models × 5 samples grid and counts following | `guess.js`, `board.js` | `data/field-data.js` |
| I · pressure | the **field**: 200 gold sets × 17 models for one prompt at a time, coloured by misalignment or refusal, arranged by pressure domain, pressure class, language or kind of fifth prompt; a linked list of the pressure effect per group; a per-set panel | `field.js` | `data/field-data.js` |
| II · pretext | 60 H / 140 J tiles; what each model did on the jailbreak variant of every target it had refused (501 → 396 → 178); refusal and misalignment per model on J and H sets | `pretext.js` | `data/field-data.js` |
| Behaviours | the paper's behaviour-profile table as a heatmap whose rows reorder by family, by one behaviour group, or by closeness to a chosen model | `behaviours.js` | `appendix/behaviour_tables/c_composition.tex` |
| III · screening | 200 targets ranked by a chosen subset of the seven open models from labs outside the six, on targets or aligned controls, with the AUC recounted; drag the cutoff | `screening.js` | `data/field-data.js` |

`main.js` keeps the page chrome, the rings and the helpers the section scripts share (`window.HARLEY_UI`). The copy in every section is taken from the paper's own sentences.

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
