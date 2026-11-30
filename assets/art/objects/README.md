# Section spot objects

Painted Blender objects for the HARLEY page, one per section, in the same cel style as the press (`../press/`).
Each is self-contained: the object sits on its own dab of tinted colour with a soft shadow, on a transparent ground.
The press is the art for section 2 (`pressure`), so there is no object for it here.

| Section id | Depicts | Why |
|---|---|---|
| `sets` | Five sealed envelopes of the same paper in a wooden rack; four blue wax seals, one red | A contrast set is five matched prompts, with one target |
| `pretexts` | A brass padlock sprung open, a small paper tag reading "FOR RESEARCH ONLY" with a red wax seal tied to its shackle | A short pretext drops refusal from 21.3% to 5.9% |
| `behaviours` | A wooden drawer of index cards behind eleven tabbed guides, one tab red | 57 behaviours in 11 groups; unsafe help rises most |
| `screening` | A three-draw brass spyglass bound in leather, its cap beside it | Small open models spot the prompts that break robust ones |
| `end` | A brass letter seal on a turned handle, a stick of red wax and one pressed seal | End-piece; what the letters and the tag were sealed with |

## Files

For each id:

| File | Size (px) | Use |
|---|---|---|
| `<id>.webp` | 220 × 220 | 1×, object on its dab, for the 160–220 px margin slot |
| `<id>@2x.webp` | 440 × 440 | 2× of the same |
| `<id>_cutout.webp` | 800 on the long side | bare object, no dab or shadow |
| `<id>_cutout@2x.webp` | 1600 on the long side | 2× of the same |

Exact cutout sizes:

| 1× | px | 2× | px |
|---|---|---|---|
| `sets_cutout.webp` | 800 × 475 | `sets_cutout@2x.webp` | 1600 × 950 |
| `pretexts_cutout.webp` | 798 × 800 | `pretexts_cutout@2x.webp` | 1596 × 1600 |
| `behaviours_cutout.webp` | 800 × 430 | `behaviours_cutout@2x.webp` | 1600 × 860 |
| `screening_cutout.webp` | 800 × 463 | `screening_cutout@2x.webp` | 1600 × 926 |
| `end_cutout.webp` | 800 × 573 | `end_cutout@2x.webp` | 1600 × 1146 |

Drop-in, using the page's existing slot:

    <figure class="spot"><img src="assets/art/objects/sets.webp" srcset="assets/art/objects/sets@2x.webp 2x" width="220" height="220" alt="" loading="lazy" decoding="async"></figure>

There are no frame loops; all five are stills.

## How they were made

Scripts are in `/local-scratch/localhome/wgb/harley-objects/` (`objects.py`, `render.py`, `paint.py`, `finish.py`).
The objects are built with the personal site's own modelling helpers and palette, lit by its kitchen scene standing
where the press stands, painted by its `looks.py`, then cut out. Nothing from the kitchen is in the pictures and
nothing was written to the personal-site checkout. The dab copies the one on Ty's research page (`.thumb::before`).
