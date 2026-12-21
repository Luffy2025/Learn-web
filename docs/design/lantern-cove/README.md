# Lantern Cove: a preset starter island (My Land)

**This folder:** `README.md` (this: the briefs' numbers, what was built, what's open), `plan.png` (the labelled plan,
from above), and one folder a section: `section-01/` (the product owner's overhead; its brief is below),
`section-02/`, `section-03/` and `section-04/` (each `brief.md`, its reference pictures, and `review/`: the before and after pictures).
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

## Section 04: trees, woodland edges and coastal planting (19 December 2026)

The brief: [section-04/brief.md](section-04/brief.md) (its pictures [04A-tree.png](section-04/04A-tree.png),
[04B-glade.png](section-04/04B-glade.png), [04C-coast.png](section-04/04C-coast.png)). Its coordinates are on the old
128 m drawing: × 1.5 here, like Section 01's.

- **The trees remodelled** (the product owner's go-ahead): the existing trees ([section-04/review/existing-trees.png](section-04/review/existing-trees.png))
  were one ragged mass of small cards on a thin straight trunk, the same yellow-olive all over. New, made in Blender
  (`tools/blender/models/storybook_trees.py`): a spreading broadleaf (6 to 8 m, about 8 m across, a forked trunk over
  exposed roots, heavy limbs), three woodland broadleaves (round, tall, leaning; 4.5 to 6.9 m) and a soft tiered pine.
  Their crowns are rounded leaf cushions: light olive on top, forest green under. Only on Lantern Cove (put by name).
  Colours: the brief's greens (`lantern` theme: crowns #73864D and its neighbours, pine #506747).
- **The woods** (`placeNature` in `lantern-cove.js`): in the pockets Section 01 kept, the north and north-east grown by
  about 2 m (the brief: fuller there first), trunks 3 to 7 m apart in groups with breaks between them; pines at the
  back (a few behind the glade, more behind the falls and the lookout). Three spreading trees: the picnic knoll's
  meadow side (its crest and the sea view open, no woodland on the knoll), the east headland, the south-west headland.
- **Under the trees**: bushes in uneven twos and threes at the wood's edge, ferns in the shade, small pink and lavender
  patches just outside the crowns (7 m apart at least), one fallen log with mushrooms at the north wood's edge; a bush
  and ferns on the picnic tree's shaded side.
- **The coast**: five groups of straw-tipped beach grass along Sunrise Beach's upper sand edge, long bare stretches
  between (a new model, `tools/blender/models/coastal_grass.py`: the brief's "coastal grass clump"; the reeds were
  cattails, and the ornamental garden grass isn't drawn on this land); a rounded stone with two or three smaller ones
  at each end of the beach and on each of the south cove's shoulders, its middle and the way to the jetty open.

**Measured** (all checks pass): the woodland's crowns from above **5,208 m², 21.7 %** of the dry land (aim 23 %,
20 to 30 %; the dry land is about 24,000 m² on 192 m, not the brief's 10,200); **335 trees, 13.7 % pines**; clear
buildable ground **55.6 %** (at least 50 %); nothing in the clearings, the middle, the garden, the paddock or the view
to the cove; walks clear (trunks at least 2.6 m from a walk's middle).

Pictures: [section-04/review/](section-04/review/).

**Still different, or not done:**

- **From high above, far trees are crossed flat pictures** (the game's way of drawing trees past about 24 m, on every
  island): from straight above they look like dark X's. A fix (a picture facing up as well) would change every
  island's far trees: for the product owner to decide.
- The rocks sit on the sand, not sunk a quarter into it (things are put on the ground; sinking them needs a change to
  how things are placed).
- The ornamental garden grass (`nature.plant@grass`) is held by the game but not drawn on this land: not looked into.
- Not checked yet: walking across every chunk's edge for popping, and the trees' lighter phone copies in the game.

### Section 04, second pass (the product owner: "nothing like the plan, the trees are ugly, the layout is wrong")

- **The layout now follows the plan picture**, not the brief's 23 % woodland figure (they disagree): the trees are put
  by hand in the plan's groups (`GROVES` in `lantern-cove.js`): a ring round the Secret Glade (its south side open), a
  pocket behind the falls, a few by the lookout and the windmill, round the picnic knoll, on the cove's shoulders, the
  south-east and the east; each with a neighbour about 4.5 m off, so they stand in clumps; the lawns open. **112
  trees** (it was 335), crowns **14 %** of the dry land from above (the check, 20 to 30 %, fails: the plan has fewer,
  bigger trees: the product owner to choose).
- **Every tree and bush drawn as the real model** on Lantern Cove (`allNear`): the far-off stand-ins (two crossed flat
  pictures for trees, little polyhedra for bushes) were what looked grey and cardboard.
- **Fuller, brighter trees**: shorter bare trunks, bigger crowns, the clumps' middles in the tree's own green (not
  the shade colour), brighter greens (#8A9C58 and its neighbours).
- **The cost**: about 840,000 triangles and 280 draw calls from a high view on a computer (budget 1 million, 300). On
  phones the lighter trees: not measured yet.
- Pictures: [section-04/review/plan-groups-mid-height.png](section-04/review/plan-groups-mid-height.png), [plan-groups-eye.png](section-04/review/plan-groups-eye.png).

### Section 04, third pass: the trees rebuilt to docs/ASSET_GUIDELINES.md

The product owner: "it still looks weird". The trees rebuilt the standard way (the guideline's section 3): no solid
core and no separate dark cards (both showed: a smooth ball, black holes); a full shell of leaf cards round each clump,
**lit as if they were the clump's rounded surface** (soft normals, set after the parts are joined: `finish_soft` in
`storybook_trees.py`), **shaded smoothly** from forest green underneath to full green on top (a vertex colour).
Cheaper too: 1,400 to 2,600 triangles a tree (was 2,500 to 3,700); the north woods' view 488,000 triangles (was
724,000). Pictures: [soft-trees-eye.png](section-04/review/soft-trees-eye.png), [soft-trees-lawn.png](section-04/review/soft-trees-lawn.png).
Still: the crowns' edges a little ragged where single cards stick out.

## Section 05: the cottage and its front garden (19 December 2026)

The brief: [section-05/brief.md](section-05/brief.md) (pictures [05A-garden.png](section-05/05A-garden.png),
[05B-terrace.png](section-05/05B-terrace.png), [05C-pergola.png](section-05/05C-pergola.png)). Its coordinates are the
old 128 m drawing's: the square 48 … 80 there is game tiles 0 … 32 (the cottage at tile 16, 8; the courtyard 16, 19;
the arch 16, 30).

**Built** (`js/world/land/lantern-garden.js`, only in the Lantern Cove preview: everyone else's square unchanged):
the starter's square with the existing **example garden** laid round the cottage (`land/garden.js`, moved there from
Build so the preview can use it too: plain data, unchanged): a stone walk from the door to the fountain courtyard and
on through the rose arch in the wooden fence, short branches to a seating terrace west and a dining pergola east,
flower beds, lanterns, climbing roses, lavender pots. The brief's own touches: the starter's old bits in the way gone
(its straight path, bench, street lamps, little table, bushes, scattered trees and rocks, the causeways' paving
squares); the west terrace's wall a shallow arc round the fountain with benches in front, a big and a small planter,
roses behind; the fence's ends curving back; short garden lanterns, not street lamps; Section 04's trees. Existing
models only (the existing fountain, as the product owner said).

Pictures: [section-05/review/](section-05/review/) (entrance, west terrace, east pergola, from the door, overhead).

**Models that need improving or replacing** (to match the pictures):

- **The fountain** (`kit.fountain`): a tall three-tier fountain about 3 m across; it hides the door from the arch and
  the view out through the arch from the door. The pictures' is low, one basin about 2.2 m. The game draws it at its
  own size (it ignores the size setting): a lower model, or kit models made sizeable.
- **The west seat**: park benches (wood slats, metal) before a dark grey dry-stone wall. The pictures': a curved seat
  of warm buff stone blocks, a 0.45 m ledge and a 0.9 m back, cushions and a throw. A curved stone seat model.
- **The flower beds** (`nature.border`): bare brown soil ovals with thin spikes (the pink foxgloves read as pink
  sticks). The pictures: full pockets of dusty pink, lavender and cream, little soil showing.
- **The paths**: the paving follows the tiles, so its edges step and the walks run straight (a cross through the
  courtyard), not the pictures' gentle curves of big rounded flagstones. The brief says to use the existing paving;
  curving it means a change to how paving is drawn.
- **Optional extras not made**: cushions and throw, a table runner, a flower jug, hanging and wall lanterns.

**Not yet checked**: walking through the arch, round both sides of the fountain, into the cottage and up to both
seats; the fence leaving the farm plots reachable from outside.

### Section 05, second pass: all four improvements (the product owner: "all")

- **A low fountain** (`garden.fountain_low`, `tools/blender/models/cove_garden.py`): one stone basin 2.26 m across,
  0.96 m in all, eight thin streams from a small bowl; the door shows over it, the view out through the arch open.
- **A curved stone seat** (`garden.stone_seat`, the same script): warm buff blocks in an arc, a 0.45 m ledge and a
  0.9 m back, two cushions and a throw; on the terrace's west edge facing the fountain, planters at its north end,
  flowers behind.
- **Fuller flower beds** on Lantern Cove (its theme: `coveMixes` in `view.js`): four rows, seven plants a row, roses,
  lavender, daisies and ground cover, no foxgloves, no bare soil.
- **Curved flagstone walks** (`land.stones` → `makeGround`'s `stones`): big pale rounded stones of varied size and turn
  on a jittered 0.66 m grid, each where its middle is inside the garden's walk (`land/garden.js`'s `pavedHere`), narrow
  grass joins; the walks bend smoothly, not tile by tile. Only where a land gives the shape (Lantern Cove).
- Both new models are kept out of Build's tray (`"tray": false`): only the garden places them.

Pictures: [section-05/review/](section-05/review/). Still not checked by walking: through the arch, round the fountain,
into the cottage, up to both seats; the farm plots reachable past the fence.

### Section 05, third pass (the product owner: "I told you to use the existing fountain… and the road, what is that?")

Both undone: the garden keeps **the existing fountain** (`kit.fountain`; the low fountain model deleted) and **the
game's own stone paving** on the walks (the flagstone drawing removed: its stones were huge, overlapped into darker
doubled patches, and weren't checked closely before being shown). Kept: the curved stone seat, the fuller flower beds,
the short lanterns, the curved fence ends.

### Section 05, fourth pass: the garden's pieces made properly (one agent a piece, each checked in the game)

The product owner: take the time, make each piece properly. Each piece made by its own agent following
docs/ASSET_GUIDELINES.md (reference first, blockout, forms, materials, several rounds against the pictures), then
checked here in the game, close up, beside the references:

- **Rustic rose pergola** (`garden.pergola_rustic`, `cove_pergola.py`), **plank table with runner and jug, four
  ladder-back chairs** (`cove_dining.py`), **post, hanging and wall lanterns** (`cove_lanterns.py`; the registry's new
  `raise` draws the hanging and wall ones above the ground), **rose arch and rustic fence** (`cove_arch.py`), the
  **curved stone seat** rebuilt (`cove_garden.py`). The existing fountain and paving kept.
- Found in the game and fixed: the arch's foliage drew black (inward normals on two-sided cards; fixed with
  back-to-back cards); the pergola and the table shared rose material names, so one drew with the other's pictures
  (renamed; the asset standards now say a material name means one material across its pack).
- Pictures: [section-05/review/](section-05/review/) (final-entrance, final-west, final-east, final-door, final-top,
  close-pergola, close-seat, close-arch, close-door).

**Still different from the pictures:** the pergola's roses a deeper pink than the pictures' soft pink; the wood a
little more orange; the arch's top roses seen edge-on from eye level; the cushions and throw plainer; the existing
fountain hides the door from the entrance (kept, as the product owner chose). **Not yet checked by walking:** through
the arch, round the fountain, into the cottage, up to both seats. No lighter phone copies of the new pieces yet.

## Sections 06 and 07: the vegetable garden and the animal paddock (19 December 2026)

Briefs and pictures: [section-06/](section-06/) (brief.md, 06A-layout, 06B-crops) and [section-07/](section-07/)
(PROMPT.txt, brief.md, 07A-layout, 07B-animals). The layout is plain data in `js/world/land/lantern-farm.js`
(`farmThings`, `farmSoil`), put down by `land/lantern-cove.js`; only Lantern Cove changes.

- **Vegetable garden** (10 × 12 m west of the terrace, drawing u 70–80, v 86–98): a low rustic fence round it
  (`garden.fence_rustic`, reused from Section 05), an arched plank gate in the middle of the south side, a packed-earth
  cross path, four 3 × 3.5 m raised timber beds with **cabbages** (back left), **tomatoes on wooden tripods** (back
  right, the tallest at the back), **carrots** in rows (front left), **lettuces** (front right), and small lavender and
  tulip patches by the front corners.
- **Paddock** (14 × 12 m east of the dining pergola, drawing u 112–126, v 86–98): the same fence and gate, six pale
  stepping stones leading south from the gate, flower patches by the posts inside and along the south fence outside,
  **one cow, two sheep, two chicks** where 07A puts them (the existing `animal.cow`, `animal.sheep`, `animal.chick`).
  Each wanders 1.8–2.8 m around its place (`render/animals.js`), placed at least 3 m from the fence, so they stay in.
- **New models**, one agent each, checked here in the game close up beside 06B: `cove_crops_leafy.py`
  (`garden.crop_cabbage` 1,168 tris, `garden.crop_lettuce` 1,176), `cove_crops_vine.py` (`garden.crop_carrots` 424,
  `garden.crop_tomato_tripod` 2,968), `cove_beds.py` (`garden.bed_raised` 2,966, `garden.gate_arched` open and
  `garden.gate_arched_closed`, `garden.stepping_stone` 176). All `"tray": false`. Sent back and remade: the lettuce
  (flat rings → a frilly mound), the carrots twice (flowerpot roots → rounded shoulders; thin fern tops → full upright
  tufts), the tomatoes (topiary cones → an open pole tripod with fruit outside).
- **Code**: registry items may now list `bumps` (boxes in the model's own metres): the gates and the Section 05 rose
  arch stop you only at their posts (and the gate's open door), not across the opening. `raise` is now in true metres
  whatever the item's size (the crops sit on the beds' soil, 0.235 m up).
- The gates are turned so the door hangs open **outwards** onto the grass: opened inwards, the 1.8 m door would have
  cut into the carrot bed.
- Pictures: [section-06/review/](section-06/review/) (final-above, final-entrance, final-terrace,
  final-terrace-near, close-carrots, close-cabbages, close-tomatoes) and [section-07/review/](section-07/review/)
  (final-south, final-gate, final-pergola).

**Still different from the pictures:** the existing cow and sheep are low-poly and plainer than 07B's cute spotted cow
and fluffy sheep (kept, as the brief says to reuse them; new ones only if the product owner asks). The gates stand
open, where the pictures show them shut. The carrot tops read a little like round balls. The tomato tripods are a
little lighter in leaf than 06A. The beds' crops are fewer and larger than in the painting. A Section 04 tree stands
between the terrace and the garden and hides part of it from the terrace's middle. **Not yet checked by walking:**
through both gates and the rose arch (worked out from the post positions only); the animals checked in pictures
only. No lighter phone copies of the new pieces yet.

## Section 08: Lily Falls, the pond below the rise (19 December 2026)

Brief and pictures: [section-08/](section-08/) (PROMPT.txt, Lantern-Cove-08.md, 08A-layout, 08B-eye-level). The briefs'
128 m drawing is × 1.5 here: their pond at (92, 39) is about (138, 58.5); Section 01's pond at (140, 53) is reused.
Placed by `js/world/land/lantern-pond.js` (`pondThings`); no new models.

- **The pond** (`land/lantern-cove.js`): a little oval, about 6 m east to west and 5 m north to south. Its north bank a
  1.4 m drop for the falls; its other banks come down to 10 cm, then shelve gently (about a metre under 30 cm deep, 0.9 m
  in the middle): no step at the south-west lawn's edge. By the pond the steep ground is grass, not bare rock.
- **Its water** (`render/engine3d.js`, the island's `stillWater`): still, no washing edge and no beach foam; a muted
  blue-green (#4E9690 to #2F7276), warmer olive in its shallows (#86A07A); where the falls land, a small patch of
  bubbles and a few rings that fade before the banks.
- **The falls**: the existing rock waterfall (`nature.waterfall`) at w 0.8, its foot under the water so its lip is about
  1.2 m above the pond and the water falls straight in; two big boulders either side hide its sides against the bank.
- **Rocks**: rounded boulders in groups on the north and east banks, none from the south round to the west (the way in,
  more than 2.5 m of open grass; the west side clear for Section 13's path). On Lantern Cove the rocks' grey is now
  warm and their moss softer (`render/nature.js`: a tint, the models unchanged), as Sections 04, 08 and 09 ask:
  **this also warms the Section 03/04 rocks on the beach and the cove**.
- **Lilies**: three loose groups (west, east, south-middle), each one flowering lily group and one of plain pads, most
  of the water open, clear of the splash. **Reeds**: three clumps at the water's edge beside rocks. **Flowers**:
  lavender and pink patches on the dry turf behind the rocks.
- Pictures: [section-08/review/](section-08/review/) (final-above, final-southwest-lawn, final-from-west, final-side,
  close-falls, final-island; before-southwest-lawn: the pond as it was).

**Still different from the pictures:** the existing rocks are faceted, without 08B's light moss caps (the mossy rock
model's moss is a heavy dark blanket, so it isn't used here; the falls' own stones keep a little); the falling water is
a single smooth sheet, not soft separate strands; each flowering lily group has one pink and one white bloom, smaller
than 08B's, and the pads a darker green; no submerged stones show under the water. The whole-island view from above is
washed out by the distance fog (one pond shows, in the north-east). **Not yet checked by walking:** from the west lawn to
the south-west edge and into the shallows; the falls seen from the side in pictures only. A pink water-lily bloom (the
brief's one optional new model) not made.

## Section 09: Whispering Heights, the lookout's crown (19 December 2026)

Brief and pictures: [section-09/](section-09/) (PROMPT.txt, Lantern-Cove-09.md, 09A-summit, 09B-lookout). The briefs'
drawing × 1.5: the summit (31, 28) is Section 01's lookout crown at (46.5, 42), 7.6 m, its 10 × 8 m top level (kept as it
was). Placed by `js/world/land/lantern-summit.js` (`summitThings`, `summitPath`); no new models.

- **The arch**: the existing old stone arch (`landmark.ruin_arch`) on the crown's north-west side (the brief's (28.5,
  26.5): (42.75, 39.75)), about 3 m tall, its opening along the north-west to south-east view, both feet on the level
  crown; three low stones at its south-west foot, outside the opening. On Lantern Cove its stone is lifted to a warm pale
  limestone and its moss softened (`render/view.js`: its own copies of those materials; the model elsewhere unchanged).
  The registry now gives it `bumps` at its pillars only: you walk through it (about 1.2 m clear).
- **The bench**: the existing garden bench (`garden.bench`), 1.8 m wide, at the brief's (33, 30): (49.5, 45), its back
  to the summit, facing your house; level crown in front of it.
- **The path**: 1.8 m of packed earth up the east shoulder in a broad curve onto the crown, fading into the lawn at
  both ends (about 20 m, from 4.8 m up to 7.6 m; its steepest 2 m about 11°). Its way down to the island's loop is
  Section 13's.
- **Stones and flowers**: four rounded boulders scattered down the west slope (none on the crown); small pink and
  lavender patches by the arch's feet and those stones. The middle of the crown open grass (about 6 × 5 m).
- Pictures: [section-09/review/](section-09/review/) (final-above, final-from-bench, final-from-east, close-arch).

**Still different from the pictures:** the arch is a whole, even arch with thin ivy strands, not 09B's broken ruin with
big ivy leaves and a fallen wall at one foot; the bench is the garden bench, slimmer, with arms and a sage cushion, not
09A's chunky plank bench; the path is drawn by the ground's tiles, so its edges are softer and blotchier than 09A's
crisp trail. **From the bench, a front-garden tree (Section 05) by your house hides part of its terracotta roof**: moving
the bench along the crest doesn't clear it (the tree is about 60 m off and close to the house), so the bench stays at
the brief's spot; moving or trimming that tree would need Section 05 changed. **Not yet checked by walking:** up the path
from the east, through the arch, sitting on the bench (the views are from cameras placed there).

### Sections 08 and 09, second pass: new models (the product owner: "the existing one looks too bad"; "arch and bench need rework as well")

Each made by its own agent to docs/ASSET_GUIDELINES.md from 08B / 09A / 09B, compared side by side, then checked here in
the game and sent back until it matched (only by name, `"tray": false`):

- **Pond boulders** `nature.rock@cove_big`, `@cove_mid`, `@cove_small` and **the falls** `nature.waterfall@waterfall_cove`
  (`tools/blender/models/cove_falls.py`): broad, low, warm taupe boulders with light olive moss caps, their feet 10 cm in
  the ground (`render/nature.js`: `sink`); six translucent strands over a wet lip, about 1.2 m into the pond, a low bubble
  patch where they land. Sent back once: the boulders read pink and egg-shaped, the water an opaque cream curtain. Used
  round the pond and on the lookout's west slope.
- **The arch** `landmark.ruin_arch_cove` (`cove_ruin.py`): stout cream limestone piers, ivy over one shoulder, a broken
  side with a stepped wall and loose stones; 1.4 m clear, `bumps` at its piers only. Sent back once: piers too slim, ivy
  a curtain.
- **The bench** `garden.bench_rustic` (`cove_bench.py`): a chunky plank bench, no arms or cushion, bronze bolts, seat
  0.45 m. Sent back three times: thinner and crisper than 09B, then its bolts, then its colour (orange in the game's light).
- The old models are unchanged and still used elsewhere. Pictures: section-08/review and section-09/review (final-*,
  close-*, before-remake-*).

**Still different:** the falls' foam is fainter than 08B's white churn; the arch's blocks are tidier than 09B's pitted
ones; the bench reads a little longer than 09B's (the brief's 1.8 m). The roof seen from the bench is still partly behind
a Section 05 tree. **Not yet checked by walking** (through the arch, sitting on the bench), and no phone copies yet.

### Section 08, V4: calm pond below a 7 m cliff (the product owner: the earlier falls "as bad as before")

Design: [section-08/v4/](section-08/v4/) (Lantern-Cove-08-v4.md, PROMPT.txt, 08-calm.png the art target,
reference.webp the water). V2 and V3 were never received: V4 was built straight from the V1 pond.

- **The pond** (`land/lantern-cove.js`): 12 × 10 m, centred at the brief's (92, 39) (× 1.5: (138, 58.5)), its banks
  shelving gently, 1.5 m deep; still water, no waves or foam, only small slow ripples where the falls land
  (`render/engine3d.js`). The way to it ends on its open south-west bank.
- **The cliff** (`landmark.cliff_cove`, `tools/blender/models/cove_cliff.py`): 7.4 m of warm grey-tan limestone layers
  with crisp fractured edges, overhanging top slabs over a dark hollow, slabs tilting down eastwards, big fallen blocks
  at the west foot, moss on the ledge tops. The land behind rises to its top 2–3 m back (`FALLS`, `cliffTop`,
  `cliffFace`), and trees stand along it.
- **The falls** (`nature.waterfall@falls_column_cove`): one soft white column about 1 m wide from the 7 m lip, nearly
  straight down, low see-through mist at its foot and a pale patch on the water.
- Around the pond: a ring of small stones on the south and east shore, bigger boulders on the east bank, four small
  lily groups, flowers. Made by one agent over several rounds against both pictures, then checked here in the game:
  sent back as "a brick wall" (even blocks, thin streaky water), then as too green and too soft in the game's light.
- Pictures: [section-08/v4/review/](section-08/v4/review/) (final-bank-wide, final-bank-close, blender-vs-08calm,
  blender-falls-vs-reference, before-v4).

**Still different from 08-calm:** the slabs are chunkier than the painting's thin layers; the pond reads smaller in the
frame than in the painting (it is the brief's 12 × 10 m); no reflection (a drawn-in one was tried and taken out:
the product owner found it looked bad from above); the motion of the falls was checked in still pictures only. **Not checked by walking.** No phone copies.

Fixed after the product owner's checks:
- **Walking on air off the cliff, and stuck in the pond.** The cliff's one blocking box (its whole footprint) could be
  stood on, out over the water; and the pond was 1.5 m deep, too deep to wade (`view.js`: about a metre), so whoever fell
  in couldn't move. Now the cliff has blocking strips following its face's curve and its ledges' heights (its walkable top
  to half a metre from its front edge, then an edge you can't walk over), and the pond is 0.85 m at its deepest, wadeable
  everywhere (still drawn as deep). **Walked** in the game (`walk-test.png`: time moved on by hand): from the top you stop
  at the edge, 7.4 m up; from the south bank you wade in to the falls' foot and back out; in and out by the west boulders.
- **The reflection** (a drawn-in mirror of the cliff and the falls) was tried and taken out: it looked bad from above.

Fixed after the product owner's next checks (walking on the cliff):
- **Collision by the cliff's real shape.** Flat boxes can't follow slopes (people sank into the tilted boulders). The
  game now has surface collision (registry `"collide": "surface"`, `render/view.js`: `surfaceOf`, `surfaceAt`;
  `people/walk.js`): the model's solid triangles laid onto a 20 cm height grid; you stand on the highest rock under your
  whole width (no dropping into cracks), a rise of more than a step or steeper than about 50° is a wall, and you can't
  step off it into water too deep to wade. The cliff uses it; its boxes are gone.
- **Wading** stops at 0.6 m deep (the product owner's choice: the whole game). The pond is 1.5 m deep in the middle.
- **Arrival and camera:** Lantern Cove's preview has its own place kept and its own first spot (on the path under the
  rose arch: the garden's fountain stood on the usual spot); a kept camera always looks at you again (`people/walk.js`).
- **See-through** (the whole game): trees, bushes and placed things between the camera and you dissolve round you
  (`render/engine3d.js`: `seeThrough`), and anything right against the camera. (Removed later, 20 December 2026: the
  product owner: "remove this feature"; a roof still goes see-through when you're under it.)
- **Walked**, the whole cliff: a grid of 101 starts round it, each walked 3 s north, south, east and west (404 walks,
  time moved on by hand): never inside the rock, never stuck (some way always moves you).

## Section 10: the Secret Glade's way in and its woods (20 December 2026)

The brief: [section-10/Lantern-Cove-10.md](section-10/Lantern-Cove-10.md), its pictures
[10A-entrance.png](section-10/10A-entrance.png) and [10B-glade.png](section-10/10B-glade.png). Its coordinates are on the
128 m drawing (× 1.5 for places here): its plot centre (64, 31) is Section 01's glade (u 88 … 104, v 36 … 52), the
14 × 14 m plot u 89 … 103, v 37 … 51 at its middle (scene (−7 … 7, −59 … −45)). Built in `land/lantern-glade.js`:

- **The path**: from the island's loop (96, 60.8) north, bending gently west to (94.4, 56.6) and back, its last metre
  fading into the grass before the plot; 1.8 m of Lantern Cove's warm tan earth (the ground's "d"; its "p" is stone
  paving, tried and taken out). The walk kept free (`WALKS`, "to the glade") follows the same bend. Its join to the full
  loop: Section 13's.
- **The entrance**: two offset storybook trees (round, left; tall, right), their trunks set back from the plot by more
  than their crowns reach, their crowns over the path; left, mushrooms among three ferns at the trunk; right, a mossy log
  in low foliage with lavender and pink blooms at its end; a few pebbles at the path's edges. All existing models.
- **The woods**: a back row behind the glade (storybook trees and pines, 3 to 5.6 m between trunks), overlapping, the
  two daylight gaps at the sides kept; the plot's corners softened from outside with ferns, flower patches and a stone,
  gaps between (no hedge).
- **Checked** (Node, the game's own code): nothing in the plot, no shape or crown over any of its squares; the plot
  0° (1.14 m everywhere); 196 of 196 tiles buildable (Lantern Cove's own rule); the path at most 4.3°, nothing solid
  within 0.5 m of it; the whole island's walk map clean. Views: [section-10/review/](section-10/review/) (the approach,
  at the entrance, overhead, looking back from the north edge).
- **Open**: the sea shows low between the trunks at eye level (the glade is about 20 m from the north coast; hiding it
  needs a much thicker band of woods: the product owner's choice); the path reads darker than 10A's in the trees' shade;
  the mushrooms are the existing red toadstools (no tan model); the island's woodland is 15.1% against the brief's
  20–30% (Section 04's, before this section; its check doesn't count hand-placed trees); not run: the game's placement
  preview, walking it in the browser.

## Section 11: the south dock, the rowing boat and the beach bench (20 December 2026; look approved by the product owner)

The brief: [section-11/Lantern-Cove-11.md](section-11/Lantern-Cove-11.md), its pictures
[11A-jetty.png](section-11/11A-jetty.png), [11B-arrival.png](section-11/11B-arrival.png) and
[11C-beach.png](section-11/11C-beach.png). Built in `land/lantern-harbour.js`:

- **The dock**: the existing `sunrise.dock`, 10 m long at u 97.5, from the sand (v 162.6) out over the water; its deck
  is level with the sand (0.38 against 0.39), the biggest step from deck to shore 0.02 m. It is longer than the brief's
  6 m because the cove is shallow: at 6 m the deck's end would still stand in ankle-deep water.
- **The rowing boat**: a new wooden one (`landmark.rowboat_cove`, `tools/blender/models/cove_rowboat.py`), 4.3 × 1.6 m,
  bigger than the pictures' boat as asked; two oars, a rope coil at the bow; floating on the water just past the deck's
  end, turned a little (r 0.25). Its collision is three boxes built into the model.
- **The landing walk**: 2 m of warm tan earth from the dock's foot north with one gentle bend, joining the island's
  loop; the walk kept free (`WALKS`, "to the dock") follows it. Two garden lantern posts beside it (west at v ≈ 153,
  east at v ≈ 144), 1.4 m from its middle.
- **The beach bench**: `garden.bench_rustic` on the east grassy bank (163.3, 117), facing the sea.
- **Checked** (Node, the game's own code): Lantern Cove's checks 14 of 15 (only Section 04's woodland share); walking
  off the deck's end drops 0.65 m into water you can wade; the lanterns and the bench on grass; the boat at water level;
  the whole island's walk map clean (0 traps, 0 edges); every model's collision. Views:
  [section-11/review/](section-11/review/) (from above, arriving on the deck with the cottage and arch up the walk,
  the bench on the bank, sitting on it looking at the sea).
- **Open**: the rope is only a coil in the boat (no rope tying it to the dock); the boat sits a little high so no water
  shows inside it; the deck is 1.4 m wide (the existing model), not 2 m; the tall grass tufts near the walk can't be
  placed by hand; not watched: the waves against the boat over a full cycle; not run: the game's placement preview,
  walking it in the browser.

## Section 12: the windmill, the picnic table and the market stall (20 December 2026)

The brief: [section-12/Lantern-Cove-12.md](section-12/Lantern-Cove-12.md), its pictures
[12A-windmill.png](section-12/12A-windmill.png), [12B-picnic.png](section-12/12B-picnic.png) and
[12C-stall.png](section-12/12C-stall.png). Built in `land/lantern-landmarks.js`, at the spots Section 01 kept:

- **The windmill**: the game's windmill (`sunrise.windmill`, 10 m, its sails turning) at (22, 84) on level turf west of
  the meadows, the coast 10 m further west; its door and sails facing east to the lawn; two low lavender and tulip groups
  either side of the door, the door and 1.8 m in front of it clear. Nothing but those flowers within its sails' circle
  (the sails' lowest point 2.6 m up). Its cap is the existing model's brown shingles (the brief's terracotta: not changed).
- **The picnic table**: a new timber one (`garden.picnic_cove`, `tools/blender/models/cove_picnic.py`, the product
  owner's choice: the existing one is cream with a gingham cloth), 2.0 × 1.75 m, A-frame legs, a bare top, benches you
  can sit on; on the knoll's level crest (51.5, 141.5), its length north-north-east to south-south-west, its north-west
  bench looking south-east down to the dock.
- **The market stall**: a Lantern Cove version of the existing stall (`landmark.market_stall_cove`, made by
  `landmarks.py`'s `market_stall_cove`): faded rose and cream scalloped awning, no sign or things in front, three crates
  on the counter (tomatoes, leafy greens, carrots, left to right). At (156.5, 92) on dry grass at the top of Sunrise
  Beach, east of the flat middle, its counter turned south-south-east to people coming up from the beach bench; lavender
  and tulips by its back posts; the sand 4 to 5 m east of it, a grass strip between.
- **Checked** (Node, the game's own code): Lantern Cove's checks 14 of 15 (only Section 04's woodland share); the three
  on ground within 0.11 m across their footprints; the mill's door and the 1.8 m in front of it clear; 2 m clear in front
  of the stall and the grass strip on its seaward side clear; both building plots empty (the kept check); the whole
  island's walk map clean (0 traps, 0 edges). Views: [section-12/review/](section-12/review/) (the mill from the lawn,
  the picnic table, seated at it, the stall walking north up the shore, both plots from above).
- **Open**: from the picnic bench the dock shows through a gap, but Section 04's trees on the knoll's south-east slope
  hide much of the cove (opening it means moving two or three of them: the product owner's choice); the picnic tree
  (Section 04's spreading one) is 12 m away, so the table isn't in its shade; the mill's cap is brown, not terracotta;
  not run: the game's placement preview, walking it in the browser.

## Section 13: the Lantern Walk (20 December 2026)

The brief: [section-13/Lantern-Cove-13.md](section-13/Lantern-Cove-13.md), its pictures
[13A-paths.png](section-13/13A-paths.png) and [13B-woodland.png](section-13/13B-woodland.png). Built in
`land/lantern-walk.js`:

- **The walk**: one 2 m loop round the island's middle, on the line Section 01 kept free for it (so no tree, bush or rock
  from earlier sections moved), joined to every earlier path end: the dock's landing walk, the glade's path, the
  lookout's path, the windmill's door. South of the garden the loop meets the dock's walk at two soft forks a few metres
  apart (no crossroads), the walk going on north to the rose arch. Branches (1.6 to 1.8 m): the windmill, the west
  meadow, the lookout, the picnic knoll (stopping 4 m short of the table), the vegetable gate, the paddock gate, the east
  meadow, and the stall (passing its seaward side, then along the grass behind the beach bench) with a short way onto
  the sand. The meadows' entrances fade into the lawn at their edges; the loop itself passes the pond's south-west bank
  (the pond on its left going clockwise), moved 2 m south of Section 08's bank stones for a dry gap.
- **The earth**: Lantern Cove's earth paths now pale biscuit (#C9AE88, the `lantern` theme's soil; it was look B's dark
  #80634A), with flush pebbles and the lawn's earth bites at the edges: this also lightens Sections 06, 09, 10 and 11's
  earth paths, so they all match. On the sand, the sand shows.
- **The lanterns**: 17 more of the existing path lantern (`garden.lantern_post`), at the forks, the branches (across the
  walk from them) and the bends, about 15 to 20 m apart on the long stretches, never in pairs; each 0.4 m beyond the
  walk's edge; none in a clearing, by a gate or seat, or in the windmill's sails. Section 11's two arrival lights and the
  garden's kept.
- **Checked** (Node, the game's own code): every line walked both ways by the game's own walking, nothing stuck; the
  steepest stretch 13.4° (the picnic knoll's branch; the lookout's 13.1°; the loop 8.1°); nothing solid within the walk's
  width anywhere; no walk in a clearing or the water; every lantern on grass, 0.55 m clear of the walk, none within 8 m of
  another; Lantern Cove's checks 14 of 15 (only Section 04's woodland share); the whole island's walk map clean (0 traps,
  0 edges). Views: [section-13/review/](section-13/review/) (13A's view from the south lawn, 13B's woodland bend, the
  forks and the whole circuit from above).
- **Open**: the brief's guide points don't all fit the island as built (its loop round the outside of the west meadow and
  south of the east meadow): the walk keeps Section 01's loop inside them, with branches out to each place, rather than
  move earlier sections' trees; the path's edges follow the ground's 1 m squares, softened (no sub-metre edge detail);
  not run: walking it in the browser.

## Section 14: morning light, shadows and haze (20 December 2026)

The brief: [section-14/Lantern-Cove-14.md](section-14/Lantern-Cove-14.md), its pictures
[14A-cottage.png](section-14/14A-cottage.png) and [14B-glade.png](section-14/14B-glade.png). Only Lantern Cove's own
light (`themes.lantern.light` in `render/engine3d.js`); every other map is unchanged.

- **The sun**: a little south of east, 105° clockwise from north and 24° up, the same for every camera: a 1 m post's
  shadow 2.25 m long, falling west-north-west (before: look B's high sun from the west-south-west, about 52° up). A light
  honey sunlight (#FFE6BC); the shade softened by a pale blue sky above (#D9E4EE) and, new, the grass's green from below
  (#9BA56F, the light bouncing off the lawn); the sun a little stronger, since a low sun lights flat ground less.
- **The haze**: blue-grey (#D5DDE1) instead of look B's milky cream, starting as before past the island's middle;
  pushed out as the camera rises over 30 m, so from high up the coast and the sea show with no blanket over them (where
  you play, under 30 m, unchanged).
- **The sea**: its sun glint narrower (smoother water: roughness 0.2, was 0.42), so with the low sun ahead of you at
  Sunrise Beach it's a trail out towards the horizon, not a broad milky patch; the shoreline and wave edges readable.
- **Lanterns and windows**: unchanged (soft amber by day).
- **Before and after**, the same places, directions and zoom: [section-14/review/](section-14/review/) (the rose arch
  facing north, the Secret Glade, the dock facing home, the east bench facing the sea, the lookout, the whole island
  from above).
- **Open**: the shadows are the game's soft shadows (the same softness all along, not firmer at the foot); the sun glint
  is smooth rather than broken (the water has no fine ripples to break it); the whole island from 230 m up shows the
  land as one flat colour (the far-off stand-in, the same before; only above the game's 60 m camera limit); not
  checked: walking from sun into shade on a phone, or any device but this computer's headless browser (software
  drawing: its frame times aren't real); the sky plan for every map (docs/design/CORE_SKY_AND_TIME_PRD.md, the other
  session's, waiting for approval) will move the sun through the day: when it lands, this fixed morning becomes
  Lantern Cove's morning.

## Sections 10 to 14: the stage's code review (21 December 2026)

One fresh reviewer, lenses 1 (code) and 2 (architecture) (docs/REVIEWS.md). Its findings and what was done:

- **Major: the walk drawn wasn't the walk checked.** The island's plan and its "walk: 2 m, gentle, dry" check still used
  Section 01's kept-free lines, not Section 13's drawn ones (the vegetable and paddock gates' branches weren't in them
  at all). **Fixed**: the plan's walks are now the drawn walk (`WALK_LINES`, and Section 10's glade path); Section 01's
  lines stay as the strip that was kept free (moving them would move earlier sections' trees). Two new checks in the
  island's report: nothing standing on the walk (low flowers, ferns, stepping stones and pebbles allowed), and the
  walk's lanterns beside it, 8 m apart and out of the clearings (also the review's finding 6: lanterns sliding if a
  line is moved). Both tried by breaking them (a rock on the walk, a lantern in the west meadow): both fail.
- **Minor: five copies of the smooth-line helper** (glade, harbour, walk, cove, Explore). **Not changed now**: the
  copies end their lines slightly differently, and sharing one would reshape the approved glade and dock paths; for
  the next Lantern Cove change that touches them.
- **Minor: `physics/shapes.js` names the rowing boat** (it floats on the sea), and Build's own list of sea things
  doesn't. **Not changed**: the boat isn't in Build's tray (`"tray": false`), so Build can't place it; a registry flag
  for "floats on the sea" is for when a floating thing is added to the tray.
- **Minor: the haze lift switched on by the grass colours.** **Fixed**: switched on by the light's own `hazeLift`.
- **Minor: the Lily Falls recording changed without a reason given.** The reason: 2 of its 404 walks (going south from
  scene (52, −36.5) and (52, −34)) now stop at Section 13's north-east bend lantern, at scene (52.4, −25.6) (the
  drawing's (148.4, 70.4)); re-recorded from the game (steps80 `-record`, which only saves when nothing but the
  "as saved" checks differ).
- **Nits: fixed**: the rowing boat's pack name (Sunrise landmarks); the boat's three repeated comments made one.
- Checked and fine (the reviewer's lens notes): everything new in land/ is plain data, imports go downward; the
  Lantern light reaches only the preview; the ground light resets on every look change and indoors keeps its own;
  sunset and night keep their colours; nothing depends on shadows; the import map and version are consistent.

## The four open items: the picnic view, the windmill's cap, the sea through the glade, the woodland share (21 December 2026)

The product owner: "picnic view, windmill cap, sea through the glade, woodland share: make this for the map" (the open
items Sections 04, 10 and 12 left for the product owner's choice). Measured in Node with sight lines through the trees'
trunks and crowns, the pines, bushes and the ground (a scratch tool, not kept), then looked at in the game from the
review pictures' own cameras: [open-items/review/](open-items/review/).

- **The picnic view** (Section 12: "check the sea view at sitting height"): the knoll's two trees on its south-east slope,
  (64, 152) and (68, 145), moved round to the knoll's south ((41, 162), (55, 163)); a view wedge from the table
  (`PICNIC_VIEW` in `lantern-cove.js`: east to south-south-east, 24 m) where no crown may stand, and a narrower one on to
  the dock (46 m) for new trees and neighbours; the cove's shoulder trees (Section 04's, framing the dock) kept. Level
  sight lines from the seat reaching the sea: 18 of 61 before, 28 of 61 now (the rest: the shoulders' trees and the far
  south-east); from the seat ([seated.png](open-items/review/seated.png), the same camera as Section 12's 12-seated) the
  lawn runs open to the water, the dock and the boat in view. A new check in the island's report: "The picnic bench's
  view to the sea".
- **The windmill's cap**: terracotta, as the brief asked: a Lantern Cove copy of the farm's windmill body
  (`farm_windmill_cove`, `tools/blender/models/farm.py`; `landmarks.windmill` now takes a cap colour and a name, its
  materials its own), the same sails; drawn by `sunrise.windmill_cove` (`render/actors.js`, not in Build's tray). The
  Explore farm's and Build's windmill unchanged. [mill.png](open-items/review/mill.png).
- **The woodland share** (Section 04: 15.1 %, the brief's 20 to 30 %): the check now counts every storybook tree on the
  island, the ones later sections put by hand too (the glade's back row); and the plan's own groups filled out (Section
  04's step 5, `placeNature`): more trees, each 4.2 to 5.6 m beside one already there, only in the woodland pockets kept
  for trees (round the glade, behind the pond, the headlands, the hills' slopes), clear of the clearings, the walks, the
  picnic view and every later section's things; its own random numbers, so everything placed before stays. Now **22.6 %**
  (5,405 m², 222 trees, 12.2 % pines).
- **The sea through the glade**: low cover out in the woods behind it, 12 to 26 m from the plot's middle
  (`gladeUnderstory` in `land/lantern-glade.js`): leafy bushes 1.3 to 1.6 m tall in loose bands, and a few more tiered
  pines; never round the plot itself (no hedge), and at least 2.5 m apart (2 m from a trunk) so there's always room to
  walk between them. Eye-level sight lines from the glade reaching the sea: 25.5 % before, 11.7 % now; in the game
  ([glade-n.png](open-items/review/glade-n.png), [glade-nw.png](open-items/review/glade-nw.png)) the woods go back in
  layers, with no sea between the trunks.
- **Lantern Cove always its own island**: it was laid out "the same whatever the seed" only because its woodland check
  always failed (every seed fell back to seed 1); with the check passing a preview's own seed moved the trees' small
  random nudges. Now always made from seed 1 (`fixedSeed` in `land/island.js`): the island approved section by section.
- **Checked**: Lantern Cove's checks 18 of 18 (the woodland share passing for the first time); the whole island's walk map
  clean (0 traps, 0 edges; its two 0.3 m² specks on lavender by the pond were there before); the Lily Falls recording
  made again from the game (steps80 `-record`: the new trees behind the falls stop some of its walks) and Node walks the
  same (`npm run check`); steps77, 79 and 80 pass.
- **Open**: from the glade a thin band of sea still shows over the treetops at the horizon (hiding it means taller or
  more trees along the north coast); from the picnic seat the cove's two shoulder trees still cover part of the far sea
  (they frame the dock: kept); not looked at on a phone.

