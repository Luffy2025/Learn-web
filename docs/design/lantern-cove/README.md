# Lantern Cove: a preset starter island (My Land)

**This folder:** `README.md` (this: the briefs' numbers, what was built, what's open), `plan.png` (the labelled plan,
from above), and one folder a section: `section-01/` (the product owner's overhead; its brief is below),
`section-02/` and `section-03/` (each `brief.md`, its reference pictures, and `review/`: the before and after pictures).
The code: `js/world/land/lantern-cove.js` (the land), the `lantern` theme (`js/world/render/engine3d.js`), its grass and
sand (`js/world/render/paint.js`), its sea (`makeWater` in `engine3d.js`).

**Set by the product owner (18 December 2026).** A preset island template, laid out by hand, next to the island maker's "Gentle meadow" (a new random island for each seed). The rules: [SUNRISE_MY_LAND_GENERATION_RULES.md](../../SUNRISE_MY_LAND_GENERATION_RULES.md). The reference: [section-01/overhead.png](section-01/overhead.png) (foreshortened: the distances come from the brief below).

**Status:** Section 01 (the coastline, the heights, the places kept) is built as a preview, waiting for the product owner's visual review. Nobody's island changes. World → ⋮ → **Lantern Cove preview (for review)**; ⋮ → Island report has its checks and maps. Its plan: [plan.png](plan.png).

Code: `js/world/land/lantern-cove.js` (the template `lantern`, version 1, in `land/island.js`'s makers); the preview: `maps/island-preview.js` with `template: "lantern"`.

## Section 01: the brief

Work only on the visual terrain: the coastline, the heights and the places kept free. Keep the existing handmade centre and players' edits as they are. Leave the shared world alone. Models, detailed planting, paths and lighting come in later sections.

- **Drawing coordinates:** metres from the north-west corner, east then south, the middle (64, 64): the game's tiles + 48 (your house's square is 48–80 each way).
- **The coast** (clockwise from the west), rounded within 8–120 m: (8,48) (13,31) (19,16) (34,10) (49,13) (63,8) (79,10) (90,14) (104,13) (115,26) (120,42) (117,54) (112,66) (116,81) (119,91) (106,105) (91,110) (79,119) (65,109) (52,117) (36,115) (24,106) (12,100) (9,87) (13,74) (8,63). One island, no sea stacks; 62–66% dry land; 7 m of sea at every edge.
- **Places:** Home 48–80 × 48–80 (kept exactly); vegetable beds 38–48 × 54–66 and the animal paddock 80–94 × 54–66 (level); the west meadow 20–36 × 55–71, the east meadow 84–100 × 70–86 (16 × 16 m, clear), the Secret Glade 57–71 × 24–38 (14 × 14 m, entered from the south); the south lawn 58–70 × 80–105 (the view to the sea, a winding path to the dock); Sunrise Beach 103–116 × 58–90 (dry sand 6–12 m wide).
- **Heights:** lawns about 1.5–2 m, meeting your house's height at its edge, 0–3°; the lookout (31,28) 7.6 m, a 10 × 8 m crown, easing down to the south-east over 25–30 m, an approach from the east; the north-east rise (96,26) 4.4 m, the pond (6 m across) at (92,39) below it, a 1–1.5 m drop at the waterfall on its north bank; the picnic knoll (34,93) 3 m, blended over 12–15 m; the south cove (65,109), sand to lawn over 10–14 m, the dock pointing south.
- **Kept:** woodland pockets (23%; 20–30%) round the northern clearing, behind the pond and on the outer headlands, on the hills' slopes; rocks and steep ground under 10%; at least half the dry ground clear to build on (not farms, paths, buildings or woods); a 2 m walk looping round the meadows with branches to each clearing, the shore, the pond and the lookout, under 20°; the clearings free of everything.

## The size: 192 m (the product owner's choice, 18 December 2026)

The first try, on 128 m, didn't look like the overhead: your house's 32 m square took a quarter of the
island's width, leaving no room for the garden and the paddock beside it. The product owner chose a
bigger island: **192 × 192 m** (the meadow stays 128). The brief's coast points × 1.5; the layout
follows the overhead: **one flat middle** (your house, the vegetable garden west of it (24 × 24 m), the
animal paddock east of it (28 × 24 m) and the lawn round them, all at your house's ground, 0.45 m), the
lookout and its ruin north-west, the woods round the Secret Glade north, the rise, the pond and the
waterfall north-east, the windmill west, the stall and Sunrise Beach east, the picnic knoll south-west,
the dock south. A 2 m walk loops round the flat middle with a branch to each place.

## What was built, measured (192 m)

| Check | Result |
|---|---|
| Dry land | 64.8% (62–66) |
| Sea at every edge | 10 m |
| One island | yes |
| Rocks and steep ground | 4.5% (under 10) |
| Woodland | 21.4% (20–30) |
| Clear buildable ground | 59.8% (at least 50) |
| The three clearings | level (0°), clear |
| The walk | 11 parts, steepest 13°, dry |
| Lookout / rise / knoll | 7.6 m (crown level) / 4.4 m / 2.8 m |
| Pond | about 5.5 m across, its north bank 1.4 m over the water |
| The flat middle | met within 0.00 m all round; your house's square unchanged |
| Sunrise Beach | 8–11 m of dry sand |
| The lawns past the flat middle | about 0.9 m (`LAWN` 1.1; the brief asks 1.5–2: still to choose) |

All the checks pass. The land is 12 × 12 pieces (144) instead of 8 × 8 (64): more ground to draw.

Plan: [plan.png](plan.png).

## Section 02: grass, ground textures and colour (19 December 2026)

The brief: [section-02/brief.md](section-02/brief.md) (its pictures [02A-path.png](section-02/02A-path.png), [02B-meadow.png](section-02/02B-meadow.png)).
Only on Lantern Cove: its own theme, `lantern` (look B's light, fog and water; its own grass), used by the island
preview when the template is Lantern Cove. Nothing else changes.

- **The dark specks came from the grass tufts** (the same view with them hidden: gone; the darker blobs were the wild
  bushes). Lantern Cove's tufts are now few, short (about 4 to 7 cm on the lawn, 2 to 4 cm by paths and paving, 8 to
  14 cm only in the woods) and light (the lawn's tip colours); no wild bushes or flowers (later sections plant it).
- **The lawn's colour** (`paint.js`, `coveGround`): the olive base (#919F60) at three sizes: broad 4 to 9 m olive and
  sage areas with wandering edges, broken 0.4 to 1.5 m patches of light tips and cooler green with quiet ground between,
  and low-contrast brush marks, clearer close by and fading out further off (no glitter). No stripes (the old sine
  bands are off here), no moss darkening on the low lawns, no painted shadows.
- **Edges:** small bites of warm earth (#B49A75) where the lawn meets a path or paving; drier grass (#B9B67D) next to
  the sand; a deeper green (#738657) in the woods.
- Before and after, the same views and light: [section-02/review/](section-02/review/).

- **No grass tufts on Lantern Cove** (the product owner: they didn't fit the new lawn, even lit like it): the lawn's
  paint is its grass.

**Found and fixed after (Section 01, the product owner's go-ahead):** the straight edges seen from above were not the
shore. (1) The sea's water surface was a 160 m square following the camera: past about 80 m from where you looked, no
water, the sky's colour showing (the white patches). An island bigger than 128 m now gets one twice its size.
(2) From your house, the land loaded 5 pieces each way, missing the west and north coasts' last 16 m: on a bigger
island all of it is loaded, wherever you are. (3) The fog was set for a 128 m island: on a bigger one it's pushed out
with its size (115 to 274 m on Lantern Cove). The 128 m islands are unchanged.

## Section 03: ocean, shallows, shoreline and beaches (19 December 2026)

The brief: [section-03/brief.md](section-03/brief.md) (its pictures [03A-beach.png](section-03/03A-beach.png), [03B-harbour.png](section-03/03B-harbour.png)).
Only on Lantern Cove (its theme turns the sea's look on: `water.cove`; its plan gives the harbour and the smooth shore).

- **The sea's colour by depth**, the brief's: #A4BFA5 under 0.4 m (the sand showing), #659E95 to 1.5 m, #427885
  beyond; see-through in the shallows, more opaque deeper; less pale sky reflected; a rougher surface, so the sun's
  glint is narrow and broken, not a mirror.
- **Waves washing up and back**: each washes about 20 cm each way up the sand and back, roughly every 4 to 7 seconds,
  its timing changing along the shore; the south cove (the harbour) half as high.
- **Foam**: a thin warm cream line (#F3EBD9) at the moving edge, broken with gaps, thinning into flecks; never on dry
  land, no fixed white outline.
- **Sand**: dry sand pale biscuit (#E8C99D), matte, its grit softened, broad soft strokes; a broken strip of damp sand
  (#C39C78) with a soft sheen where the waves reach; warm sand under the shallow water, darker deeper down.
- **The shore drawn smooth** (`smoothShore`): the game pushed any ground corner touching a water tile down to −0.3 m and
  any touching land up to 0.12 m (for water and land you paint), which made a 42 cm step along the tiles all round the
  coast: hidden under the old opaque water, a staircase once you can see through it. On Lantern Cove that's only done
  where you painted water or land yourself.
- **Wider shallows** (the product owner, after the first look): past the shore's last 60 cm (the coast where it was),
  the sea floor shelves gently: off the beaches 1 in 16 (the sand showing through for about 7 m, 0.4 to 1.5 m deep out
  to about 25 m), off the grassy banks 1 in 8, off the rocky headlands 1 in 5. Every Section 01 check still passes.
- Pictures: [section-03/review/](section-03/review/).

**Not done, still different from the pictures:**

- The stones showing under the water by the cove's rocky sides, and rock clusters at the beach's ends: they need
  models or terrain work (the brief: no new models; terrain separate).
- Contact shadows and rings round posts and a boat: there are none on Lantern Cove yet.
- From very high up (the overhead), the land is pale with haze (the atmosphere, left alone by the brief); the coast's
  outline is clear, no straight edges, sea on all four sides.
