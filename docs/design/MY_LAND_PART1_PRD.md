# My Land redesign: Part 1 PRD (models, ground and the garden)

From [SUNRISE_MY_LAND_VISUAL_REDESIGN.md](SUNRISE_MY_LAND_VISUAL_REDESIGN.md), Part 1, after Part 2 ([MY_LAND_PART2_PRD.md](MY_LAND_PART2_PRD.md)). **Approved foundation: B, warm storybook sunlight.** My Land's look for every land with the default theme; other themes stay; ⋮ → Colour and light can still pick A, C or Classic.

Visual targets: `images/target-overhead.png` (Target A) and `images/palette.png`.

## Stages (the brief's order, section 13)

| Stage | What | Status |
|---|---|---|
| 1 | **Grass**: soft, short meadow grass, not dark spikes | Done |
| 2 | **Paths**: natural stone paving, not square concrete tiles | Done |
| 3 | **Colour fixes on today's models** under B: the cottage roof terracotta, blossom dusty pink | Done |
| 4 | Trees: broad irregular canopies, a coherent set (fewer dark pines on My Land) | Done |
| 5 | Flower beds in layers (ground cover, lavender, daisies, roses, hydrangeas, ornamental grass) | Done |
| 6 | Pond, waterfall, lily pads, rounded rocks, reeds | Done |
| 7 | The benchmark garden layout (Target A): curved entrance path, floral arch, fountain courtyard, pond and waterfall, raised seating terrace, dining pergola, fences, retaining walls, lanterns | Done |
| 8 | Cottage details and matching garden furniture | Done |
| 9 to 10 | Testing and speed | Done |

## Stage 1: Grass

**Problem**: the tufts (`grass_tuft`, `grass_tuft_tall`: 5 or 6 long blades, dark at the foot) read as hundreds of identical dark spikes on the ground (brief, section 4).

**Requirements**:

- **G1 New tufts** (Blender, `tools/blender/models/meadow.py`):
  - `meadow_tuft`: a low, dense clump of many short, soft, tapered, bent blades;
  - `meadow_tuft_wide`: a wider, flatter clump;
  - `meadow_tuft_tall`: longer, for the edges by rocks, fences and woods.

  The pictures are light at the foot (no black base), with a gentle gradient. They use the "leaves" material, so the game colours them (and they sway). Each about 20 to 60 triangles: thousands are drawn.
- **G2 Use them** (nature.js `kinds.grass`): the soft ones mostly, the tall one only where grass is long. The old tufts stay in the files but aren't used.
- **G3 Length by place** (view.js extras):
  - **shorter** within about 2 m of your house, paths, paving and stone;
  - **longer** next to rocks, trees, logs and fences, and at woodland edges;
  - lush patches denser, not taller.
- **G4 Low contrast**: tuft colours close to the ground's (B's tufts are already its meadow greens).

## Stage 2: Paths

**Problem**: the island's paths (stepped tiles, letter `p`) are four square cobbles a tile on a grey grout, which look like concrete tiles (brief, section 7).

**Requirements**:

- **P1** Each path tile: 3 to 5 irregular rounded stones of different sizes (soft 7 to 9 sided shapes, slightly raised, bevelled edge), rotated and jittered, fitting the tile with no grid look. Same seed, same stones.
- **P2** Colours: warm beige and grey from the palette (path stone #C6B9A3, stone #A8A294, cream #EEE4D2, warm gold #C5A16B as rare accents), varied per stone; joints a soft darker soil-grey.
- **P3** Edges: next to grass, a few stones step out and a little grass tuft spills over (the extras already spill on path edges).
- **P4** Cost: about 14 triangles a stone (a fan); only on stepped land (your house's pieces and painted paths).

## Stage 3: Colour fixes under B

- **C1** The cottage roof: terracotta #B67D61 in B (the model's own colour is a bright orange). Tint the roof material when the theme says so (`theme.roof`).
- **C2** Blossom trees: dusty pink #D4A1A5. The leaf pictures are darkened before they're tinted, so B's blossom colours go lighter to land on the target.

## Task review

- **G1** It's a new model script file, so the other session's `grass.py` isn't touched. Build it with `make-model.ps1 meadow`.
- **G2** `kinds.grass` is shared by every world. The brief asks for the spiky grass to go, so the new tufts are used everywhere (the big world too).
- **G3** The extras already know when a tile is next to a path (`edge`, `walk`); rocks, trees and fences are known from `taken` and `entries`. Shorter grass by the house uses the stepped tiles (your house's pieces).
- **P1** Paving is built in `makeGround` (engine3d.js): the cobble code is replaced, keeping the same top height so walking and things placed on paths are unchanged.
- **C1** The cottage model is the other session's (`cottage.js`). The tint is applied in view.js after the model loads, to the roof material by name, only when the theme asks. Nothing in cottage.js changes.
- **Tests**: steps74, steps61, steps67, steps76; screenshots from the same cameras as Part 2 (B before and after).

## Result: stages 1 to 3 (December 2026)

Before (B, Part 2): `images/part2-b-gameplay.png` and `images/part2-b-overhead.png`. After: `images/part1-stage1-3-gameplay.png` and `images/part1-stage1-3-overhead.png`, from the same cameras.

- **Grass**: `meadow_tuft` (90 triangles), `meadow_tuft_wide` (100) and `meadow_tuft_tall` (75), from `tools/blender/models/meadow.py`.
  - Thin, smoothly arching blades, light at the foot.
  - Used everywhere (`kinds.grass`); the tall one is rare at random, and picked next to things.
  - On your land, grass is 70% as tall beside paths and paving.
- **Paving**: rounded, irregular stones in three layouts, about 16 triangles a stone (an eight-sided fan), the theme's colours (B: warm beiges and greys, a muted sandy gold now and then), narrow darker joints. Classic keeps its grey colours, with the new shapes.
- **Cottage under the presets**: the roof tinted to terracotta, cream frames, dusty pink, soft yellow and lavender window flowers, a terracotta pot. Blossom trees lighter.
- **Still to do** (next stages): trees (canopies, fewer dark pines on My Land), flower beds in layers, the pond and waterfall, the benchmark garden layout, cottage details and garden furniture. The paving stones are flat; a soft bevel would help.

## Result: stage 4, trees (December 2026)

Before: `images/part1-stage1-3-*.png`. After: `images/part1-stage4-gameplay.png` and `images/part1-stage4-overhead.png`, from the same cameras.

**Diagnosis**:
- A tree had a 30% chance to be all pink or lilac (the brief: no randomly coloured canopies).
- Narrow crowns on tall trunks.
- Dark pines, three in ten in woods.

**Done**:
- **Garden trees** (`tools/blender/models/garden_trees.py`, grown with `trees.py`'s machinery without touching that file):
  - round, oval, spreading and flowering;
  - broad, rounded crowns on short sturdy trunks;
  - softer leaf pictures;
  - 2 300 to 3 000 triangles, lighter copies about 1 500 for phones.
- **The mix**: garden trees most often (`leafy` weights in nature.js); the older narrow leafy trees and broadleafs less; snags rare.
- **Build → Nature**: each garden tree on its own.
- **Colour presets**:
  - `blossomShare: 0`: only real flowering trees flower;
  - pines a lighter sage evergreen;
  - on your land, pines are about one in eight in woods, not three in ten.
- **Budget**: a computer at your house, about 840 000 triangles (limit 1 000 000).

**Not changed**: the trees already placed on a saved island stay as they are (the user's own island; the brief: don't overwrite user creations).

## Stage 5 PRD: flower beds in layers

**Problem** (brief, section 5): flower beds are wooden planter boxes of one flower (`kit.bed_tulips`, `kit.bed_lavender`…) and round flowering bushes. Target A's beds are natural drifts in layers along paths and the house: low ground cover at the front, daisies, lavender and roses in the middle, tall foxgloves and ornamental grasses behind, no box.

**Requirements**:

- **F1 Garden plants** (Blender, new `tools/blender/models/garden_plants.py`), each about 70 to 200 triangles, in the palette's colours:

  | Model | What it is |
  |---|---|
  | `plant_lavender` | A clump of grey-green leaves with lavender spikes (#A39AC1) |
  | `plant_rose` | A small rose bush, leafy, with dusty pink roses (#D4A1A5) |
  | `plant_grass` | An ornamental grass: arching blades with soft cream plumes (#E3D9AC) |
  | `plant_daisy` | A low cushion of leaves with white daisies |
  | `plant_groundcover` | A low creeping mat of small leaves and tiny flowers |
  | `plant_foxglove` | Tall pink flower spires over a rosette of leaves |

  Leaves use the "leaves" material, so the land's greens colour them and they sway. Flowers keep their own painted colours (material names without "leaves").
- **F2 In the game**: a new kind, `nature.plant`, each plant in Build → Nature on its own (`nature.plant@lavender` …), walked through like flowers.
- **F3 Flower beds**: a new kind, `nature.border`, a whole planted bed put down in one go and turned and sized like anything else. About 2.6 × 1.4 m, 12 to 16 plants in natural layers (tall behind, low in front), nudged and varied, no box. Three mixes:
  - `nature.border@cottage`: roses, foxgloves, lavender, daisies, ground cover;
  - `nature.border@lavender`: a lavender drift with grasses;
  - `nature.border@wild`: daisies, grasses, foxgloves, ground cover.
- **F4 Cost**: one bed is about 1 500 to 2 500 triangles, drawn with the plants' shared instanced meshes. Phones the same (the plants are light).
- **F5 Unchanged**: the old planter beds stay in Build, and what's already placed is unchanged.

**Task review**:
- **New files only**: the other session's flowers and bushes aren't touched.
- **Beds are made of plants**: one grower expands a bed into its plants and draws them with the plants' grower, so beds and single plants share materials and draw calls.
- **Placement**: Build's preview box, height and width (view.js `tall`, `wide`), and walking through (`walkThrough`) must know the two new kinds.
- **Determinism**: a bed's plants come from its own seeded random numbers (its place), so it never changes.
- **Tests**: steps76 adds the plant and bed names to the model-name check; steps74, steps67 and steps61 must still pass.

## Result: stage 5, flower beds (December 2026)

After: `images/part1-stage5-bed.png` (a cottage bed by the cottage, preset B).

**Done**:
- **Six garden plants** (`tools/blender/models/garden_plants.py`), 46 to 158 triangles each:
  - lavender: a soft leafy cushion with lilac spikes;
  - rose: a leafy bush with pale dusty pink roses;
  - ornamental grass: arching blades with cream plumes;
  - daisy: a low cushion with white daisies on stems;
  - ground cover: a low mat of small leaves and tiny flowers;
  - foxglove: pink spires (three crossed cards each, so they're round from every side) over a leafy rosette.
- **In the game**: `nature.plant` (each plant on its own in Build → Nature) and `nature.border` (Cottage flower bed, Lavender bed, Wildflower bed, first in Build → Nature). A bed is 14 plants in three rows (tall at the back), nudged by its own seeded random numbers, so it never changes.
- **Soft soil under each bed**: an oval of dark earth that fades into the grass at its edge (no box). The colour is the land's soil, darker and less orange. All beds on a piece share one draw call.
- **Lit like the ground**: the plants' light points up, and both sides of their cards are lit the same. Small standing cards lit from the side went dark (the lavender looked navy) under the storybook sun.
- Beds and plants are drawn only on the pieces near you (like flowers).
- **Cost**: a bed is about 1 300 to 1 700 triangles; a bed piece adds about 3 to 13 draw calls (the plants that are in it, and the soil).

**Not changed**: the old planter boxes stay in Build; nothing already placed changes.

**Tests**: steps76 checks the plant names, the three beds, and that a cottage bed has soil and at least three kinds of flower. steps76, steps74, steps67 and steps61 pass.

**Code review fixes** (stage 5):
- Build's see-through preview of a bed points the way the bed will go (it was turned about 34° more).
- The soil's shape and material are made once (moving a bed's preview made new ones every move); the preview's instance buffers are freed each move.
- On a slope, each plant of a bed stands on the ground where it is, and the soil tips to lie along the ground.
- A bed's footprint is a turned box the size of its soil, not a circle.
- Phones: a tree, flower or rock put down by name that phones don't load shows as the nearest one they do (a cherry tree as the flowering garden tree), not a random one. Far-off trees on phones are pictures of the round or the oval garden tree, whichever is nearer their shape.
- Far-off tree pictures get their little light of their own under presets B and C too, not only Storybook.
- Colour and light: if the land can't be drawn again, a message says so.
- Known and accepted: islands from before this batch have their unsaved grass and flowers in new places once (the fix that stops flowers moving when you put things down changed the order of the random numbers).

After the fixes, steps76, steps74, steps67 and steps61 pass again.

## Stage 6: the pond (December 2026)

**Brief** (section 8): a natural garden pond, not a flat blue surface: soft ripples, blue-green water deeper in the middle, gentle banks, rounded rocks, reeds, lily pads, water flowers, a small waterfall; no trench walls or jagged shores; nothing floating over deep water; cheap shaders.

**Before** (`images/part1-stage5-*` era): the island's pond had a sand beach all round it, its shore was a chain of straight steps (the flat water cutting the ground's 1 m triangles, with a hard foam line on the cut), and nothing in or by it.

**Task review**:
- The water shader already does depth colour, see-through shallows, ripples and foam (WORLD-PLAN section 60): keep it, fix the edge.
- The reeds and rocks exist: place them, don't remake them.
- New: lily pads (with water lilies) and a waterfall, as Blender models; placed on your island's pond only (the benchmark layout comes in stage 7).
- Lily pads must sit on the water and move with its waves, so the waves must be the same everywhere (they were worked out on the moving water sheet, and jumped when it moved).

**Done**:
- **Soft shore**: the water fades to clear as it meets the land (its edge follows the smooth depth, not the triangles), with soft foam just off the shore.
- **Grass banks**: on your island, the pond's and river's banks are grass down to the water; sand only by the sea.
- **New models** (`tools/blender/models/pond.py`): `pond_lilies` (60 triangles), `pond_lilies_flowering` (138: a pink and a white water lily) and `pond_waterfall` (2 217: rounded stones from rocks.py's stone maker, a lip, a sheet of falling water, foam).
- **In the game**: `nature.lily` (Lily pads, Water lilies) and `nature.waterfall` (Rock waterfall) in Build → Nature. Lily pads sit at water level, rise and fall with the waves (`floating`), and are drawn only near you. The waterfall's water flows (`flowing`: its picture slides down). The waves are now worked out where they are in the world (`waveAt`), so they no longer jump.
- **Your island's pond** (terrain.js `pondThings`): a waterfall on the far bank from your house, where the bank is furthest from the sea, with rounded rocks beside it; four more rocks round the edge; three clumps of reeds in the shallows; up to ten groups of lily pads, only where the water is 0.25 to 0.8 m deep. Laid out once; whatever grew there makes room.

**Not changed**: a saved piece keeps what it had. The sea coast's sand edge is still a little stepped (not part of this stage).

After: `images/part1-stage6-pond.png`, `images/part1-stage6-waterfall.png`.

**Tests**: steps76 checks the pond models by name, and that the island has its waterfall and lily pads. steps76, steps74, steps67 and steps61 pass.

**Code review fixes** (stage 6):
- The pond's own things no longer clear each other away (an edge rock could remove the waterfall on some islands); things grown in the next piece also make room.
- A lily pad rises and falls exactly with the water, whatever its size; one put down on land stays still.
- The water sheet follows you before its waves are worked out, so they never jump for a frame.
- Lily pads keep off the deepest middle (deeper than 0.72 m).
- Lily pads and moving water cast no shadow (it wouldn't move with them).
- steps76 puts the quality setting back when it ends.

After the fixes: `images/part1-stage6-pond-close.png`; steps76, steps74, steps67 and steps61 pass again.

## Stage 7: the benchmark garden (December 2026)

**Brief** (sections 3, 7, 11, 13): one polished benchmark garden like Target A: a curved stone entrance path, a floral arch, a round fountain courtyard, a pond and waterfall, a raised seating terrace, a dining pergola, fences, retaining walls, lanterns, trees, flower beds, open grass. Made of things users can change; not forced on every land; saved worlds untouched; approval before it spreads.

**Task review**:
- **Where**: in the Nature preview (World ⋮ → Nature preview), round its cottage. It is already the benchmark place (CLAUDE.md: nothing spreads until the product owner approves), Build works there, and nothing is saved, so no one's land changes. Not added to new or saved islands until approved.
- **Made of ordinary things**: the fountain, rose arch, wooden fence, benches, lanterns, picnic table, flower beds, garden trees and bushes already exist. New: a dining pergola and a stone retaining wall (Blender, `garden_build.py`), as registry items in Build → Outdoors.
- **Ground**: the garden's ground smoothed into gentle levels, the terrace raised 0.75 m with a ramp; paths, courtyard, terrace and patio painted as path tiles and laid with the island's stone paving (new on the smooth land, only where the land says: `land.paved`).
- **Look**: the preview now shows in B (My Land's look), so the garden is seen as your land would be.
- **Cost**: lanterns are several draws each (they light up at night), so only a few.

**Done**:
- `tools/blender/models/garden_build.py`: `garden_pergola` (2 226 triangles: posts on stone footings, beams, rafters, braces, a climbing rose) and `garden_stone_wall` (1 688: rounded stones in courses, cap stones). Registry: `garden.pergola` (Garden pergola), `garden.stone_wall` (Stone garden wall).
- **The garden** (terrain.js `benchGarden`, `gardenPaved`): from the lane, a rose arch in a wooden fence; a curving paved path to a round courtyard with the fountain and four flower beds; on to the cottage's door (beds along its front); west, a ramp up to a raised terrace held by stone walls, with two benches and lanterns; east, a paved dining patio under the pergola with a long table, by the pond; the pond with a waterfall, rocks, reeds and lily pads (the island pond's dressing, now `dressPond`, for both); garden trees framing it; lanterns along the way. The preview's other trees and rocks make room.
- **Paving on smooth land** (engine3d.js `pavingOn`): the island's rounded paving stones, each lying on the ground's own slope.
- Computer, from above: about 470 draw calls and 910 000 triangles.

After: `images/part1-stage7-overhead.png`, `images/part1-stage7-courtyard.png`.

**Tests**: steps76 checks the garden's things, that its courtyard is paved and the stones are drawn, and the preview's look (now B); it waits longer for Build to open (the preview is fuller now). steps74's coast check now only looks where every island has land (it failed now and then on islands whose coast came in close). steps76, steps74, steps67 and steps61 pass.

**Next, with approval**: offer the garden on your own land (for example as a starting layout to place), and paving on painted paths on the smooth land.

**Code review fixes** (stage 7):
- The paving stones are freed with their ground piece (they stayed in graphics memory when a piece was redrawn or put away).
- The preview pond's waterfall is on the garden's side (a tie in choosing its spot picked the wrong end).
- The ramp up to the terrace is level across its whole paved width, with stone walls right up to it on both sides.
- The pergola's corner braces run from the posts up to the beams (they were the wrong way round).
- The fence follows the lane's curve, turned along it.
- The lane keeps its sunk bed through the garden (lower banks there, so the garden opens onto it); the bridge's railings are never cleared away.
- The wall's ends are square, so walls in a row meet flush.
- steps76: the paving check looks for the paving itself (by name); the quality setting is put back however the test ends.

steps76 and steps74 pass again.

## Stage 8: cottage details and garden furniture (December 2026)

**Brief** (section 6): a storybook cottage (cream walls, terracotta roof, wooden beams, sage shutters, stone base, flower boxes, climbing roses, warm window lighting, a chimney) and one design language across houses, fences, pergolas and garden furniture.

**Task review**:
- **The cottage already has most of it** (the other session's `cottage.py`: cream plaster, oak beams and half-timbered gables, a stone base, a terracotta roof, a stone chimney, an oak door, sage shutters, flower boxes). Missing: climbing roses and warm window light. The cottage model is the other session's, so it isn't changed: climbing roses come as a trellis to stand against any wall, and the windows' warm light is done in the game, for every house with "window_glass".
- **Matching furniture**: the pergola's warm wood and the palette's sage and terracotta: a table, a chair, a bench, the climbing-rose trellis and a lavender pot, as registry items (Build → Outdoors), all with few triangles.

**Done**:
- `tools/blender/models/garden_furniture.py`: `garden_table` (528 triangles), `garden_chair` (528, a sage cushion), `garden_bench` (616, arms, cushions), `garden_rose_trellis` (536: a cream trellis with a climbing rose), `garden_planter` (230: a terracotta pot of lavender, trailing leaves). Registry: `garden.table`, `garden.chair` and `garden.bench` (you can sit on them), `garden.rose_trellis` (Climbing roses), `garden.planter` (Lavender pot).
- **Warm windows** (view.js `warmWindows`): at sunset a soft glow, at night lamplight in every "window_glass" (the cottage, the village houses); by day their own look. Houses that come in after dark are lit too.
- **The benchmark garden**: a table with six chairs under the pergola (in place of the picnic table), garden benches on the terrace, climbing roses up the cottage's front corners, lavender pots by its door and at the patio's corners.

After: `images/part1-stage8-furniture.png` (the new pieces), `images/part1-stage8-night.png` (the garden at night: the cottage's windows lit).

**Tests**: steps76 checks the garden's new furniture, and the windows' light at night and by day. The island pond's lily pads are looked for harder (a pond on some islands had only a few); the check wants three or more.

**Code review fixes** (stage 8):
- Every new material has a name of its own (`leaves_own_pergola`, `leaves_own_trellis`, `leaves_own_planter`, `stone_pergola`, `stone_garden_wall`, `pot_clay_garden`, `cushion_sage_garden`…): the game shares a pack's materials by name, so the lavender pot could have shown the pergola's roses, and the chairs another model's sage.
- The windows' light is set for every house as it comes in, by day too (the glass is shared and could still be lit from a night before), and from a list kept as houses come in, not by looking through the whole world each time.
- The cottage's climbing roses are full height (about 2 m), just in front of its wall.
- Sitting on the new chair and bench: on the cushion, not in it.
- steps76 checks the windows go back to exactly their own light by day, and puts the preview's own look back after.

steps76 passes again.

## The garden on your land: a starting layout (December 2026)

**Approved** by the product owner: "add the garden to my land as a starting layout".

**PRD**: World ⋮ → **Add the example garden** (your own land only: not visiting, not the shared world, not the preview, not inside). It asks first, opens Build and puts the benchmark garden round your cottage, wherever it stands and whichever way it faces: stone paths from the door to a fountain courtyard and out through a rose arch in a wooden fence; a seating terrace with low stone walls and benches; a dining patio under the pergola with a table and six chairs; flower beds, lanterns, climbing roses and lavender pots by the cottage; garden trees. One step: Undo takes it all away.

**Task review**:
- **Never overwrite what you built**: a piece of the garden that would go where something you built is (a bench, furniture, a house; anything not nature) is left out, and the garden goes round it. Trees, rocks and flowers in the way (yours too: they can't be told apart from the island's) move aside, and Undo brings them back; the question says so.
- **Paths** only over grass and sand (not ground you painted).
- **Not forced on anyone**: nothing happens unless you choose it; new islands don't get it by themselves.
- **On your island the ground is in steps** (0.35 m a level; you step up 0.24 m), so the terrace is level with the ground, held by low walls; a raised one would need stairs.
- **Quick**: the models load together first, then it all goes in and is drawn once (`shown.hold`), not once a piece.

**Done**:
- `js/world/garden.js` (new, in the import map): the layout, measured from the cottage (`gardenThings`, `pavedHere`), and `gardenPlan(cottage, kindAt)` turning it into tiles and things.
- `build.js` `layout(plan, ignore)`: paints the paths, moves aside nature in the way (and on the new paths), puts the things down; one undo step, recorded even if something fails; a model that won't load is left out.
- `view.js`: `shown.thingsNear(x, z, room)` (by footprint), `shown.hold(on)` (many changes, drawn once).
- `world-build.js` `worldAddGarden`; World ⋮ item in `world.js`. If you're standing where something went (the fountain), you're moved onto the path by your door.
- **The waterfall** (your report: smaller than your character, on the grass): now about 2 m tall, and on a pond its foot is at the water's edge, so it falls into the pond. A waterfall already saved on your land keeps its place (move it with Build); it's bigger everywhere.

After: `images/garden-on-my-land-overhead.png`, `images/garden-on-my-land-courtyard.png`, `images/part1-waterfall-bigger.png`.

**Tests**: steps74 puts a bench of yours where the fountain would go, adds the garden from ⋮, and checks the paths, the dining set, the roses and pots by the cottage, that your bench stayed and the fountain was left out, and that Undo takes it all away. In the test browser (one frame a second) it takes about 25 s with Build opening; on a computer, a moment.

**Code review fixes**: the cottage no longer counts as in the way (the roses, pots and front beds were always left out); nature in the way only moves once its replacement is in (else it comes straight back); one undo step even if something fails, and a model that won't load is left out; the question says your own trees and flowers move aside too; paths only on grass and sand; the selection is cleared; the cottage is the one you come home to, looked for again after you answer.

## Speed (the brief's stages 9 and 10, December 2026)

**PRD**: make My Land with the garden lighter to draw, without changing how it looks, measured on the same scene before and after.

**Task review** (measured on the Nature preview's garden, which is the same every time; your island is random each run, so it can't be compared fairly):
- Before: a computer 473 draw calls and 926 000 triangles; your island with the garden 495 and 893 000.
- **Grass was counted wrong**: the grass budget still counted each clump as 19 triangles (the old grass); stage 1's meadow tufts are about 90. So computers drew about 590 000 triangles of grass and flowers against a budget of 380 000, and phones about 100 000 against 25 000.
- **Lanterns**: 11 pieces each (7 draws on screen); the garden has 10.
- **Every Build piece** was drawn even when out of sight (`frustumCulled = false`, from when things moved in Build), and drawn a piece per mesh even where meshes shared a material.
- **Each variety of a tree or plant had its own layer**, so the mixed trees and a "Round garden tree" drew the same models twice, and the three flower beds each drew all six plants.

**Done**:
- **The grass budget counts each model as it really is** (`modelTriangles` in nature.js), with the budgets raised a little so it doesn't look bare: computers 450 000, tablets 220 000, phones 45 000 (if the models can't load, the old count and budget).
- **Lanterns**: their still parts joined by material: three draws each.
- **Build pieces**: parts sharing a material joined into one (their shared corners kept), and not drawn when out of sight (their bounds are worked out again whenever one moves).
- **All varieties of a grower in one layer** (`refreshKind` by `baseOf`), each layer drawn again once, not once a variety. While you drag a tree or a bed, it's drawn on a little layer of its own; together again when you let go.
- After (the same garden): **a computer 328 draw calls (−31%) and 695 000 triangles (−25%); a phone 155 draw calls and 164 000 triangles.**

**Still to do on real devices**: frames a second can only be measured on your computer and phone (World ⋮ → Show speed); the test browser draws in software, about one frame a second.

**Tests**: steps60, 61, 67, 69, 71, 72, 74 and 76 pass (steps67's save check failed once on timing, and passed again).

**Code review fixes**: each layer drawn again once when pieces load or go (not once a variety); dragging draws only what you drag; joined parts keep their shared corners; a part with several materials is never joined; joined parts and the lanterns' pieces are freed; the flowering bushes counted as themselves; a weight of 0 counts as 0; the old count and budget if the models can't load.

## Your island: more land, a little pond, a soft coast (December 2026)

**From the product owner** (with a picture of their island): "fix the zig-zag sand edge on the coast, make the land better, why is the land covered half by water, we don't need water on the land, the pond is supposed to be little, not covering the whole island".

**Diagnosis**:
- The water inside the island was the island's own: a pond 6 to 9 m across that lowered the land 7 m round it, a river from it to the sea that widened as it went (about 8 m with its banks), and lakes wherever the hills' noise dipped below the water. The coast came in as close as 32 m from the middle, so much of the island's square was sea.
- The coast's zig-zag had four causes: tiles counted as water up to 8 cm above the water's surface (tan squares along the shore); the bed under the water a different colour from the sand, changing tile by tile; the water's soft edge following the ground's 1 m triangles; and, far off, the water's depth only known 64 m round you.

**Done**:
- **The island**: the coast 51 to 59 m out (land fills most of its square); one little pond (about 4 to 5 m of water) with wide gentle grassy banks; no river; inland, the land never dips below a meadow, so no lakes. Its waterfall, rocks, reeds and lily pads as before, sized to it.
- **A soft coast**: a tile is water only below the water's surface (`WATER_LINE`); the ground under the water is the sand itself, and at the water's edge the land's own colours; the water is clear exactly where it meets the land and its colour comes in over the first 30 cm, on a smoothed depth; soft foam just off the shore; the water's depth known over your whole island, two samples a metre; the waves 4 cm, not 12.
- **Round your house**: the land eases to the height of your house's square of steps, so there's no step or line at its edge.
- **Pieces you saved before** (all kinds: smooth, the old stepped pieces, your house's square): any water where the land is dry now becomes land (the product owner: "there is still water on the land", "we don't need water on the land"); the land's own old beach too; sand you painted stays. Pieces saved from now on are marked (`isle: 2`) and never changed again, so water you paint from now on stays.

After: `images/island-reshaped.png`, `images/coast-soft-edge.png`.

**Tests**: steps74 checks a little pond (and no river), and that a piece saved before has the old pond's water turned to land while painted water stays. steps60, 61, 67, 69, 71, 72, 74 and 76 pass.

**Code review fixes**: pieces saved since are marked and never reshaped again (water or sand you paint later where the old pond was stays); the old island's pond banks were grass, so sand painted there isn't taken for its beach.
