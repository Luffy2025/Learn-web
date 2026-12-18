# The Explore world: the product owner's map

**Status:** stage 5's regions are all built (the product owner checks each); then the end-of-plan reviews (docs/REVIEWS.md). Stage 1's map: [images/explore-plan.png](images/explore-plan.png). World → Explore; ⋮ → Island report has its checks and maps. **Explore goes to the new world now** (the product owner, 18 December 2026: "make the explore button go to the new world"), while it's built stage by stage.

**The pictures:**
- **First** (20 February 2027): "this should be the layout of the place when you click the explore button".
- **Second** (18 December 2026): the **Sunrise World Map**, [images/explore-world-map.png](images/explore-world-map.png). It is the layout we build to now.

**The rules:** [SUNRISE_MY_LAND_GENERATION_RULES.md](../SUNRISE_MY_LAND_GENERATION_RULES.md) (the product owner says they apply to the Explore world too), the art in [SUNRISE_NATURE_ART.md](../SUNRISE_NATURE_ART.md), the sizes in [SIZES.md](../SIZES.md) (everything in proportion to the avatar) and the budgets in [PERFORMANCE.md](../PERFORMANCE.md).

## Decisions

- **Size:** 4096 × 3072 m with north up (20 February; kept on 18 December 2026).
- **Order:** land first, then buildings (20 February).
- **Extras:** the Sky Gardens (now Event Island), the rainbow and the volcano islet (20 February). The volcano islet stays (18 December 2026), out in the sea to the far south-east. Luminous Isle stays too (18 December 2026), in the bay.
- **The map screen:** later (18 December 2026). It is not part of this plan.
- **The second picture replaces the first one's layout** ("combine your plan with this one", 18 December 2026).

## How big studios build a world this size (the research, 18 December 2026)

1. **Paper map first.** Every region, road, river and landmark is placed and sized on paper, with walking times, before anything is built.
   - Big shapes hide what's behind them, so you want to go and look (Zelda: Breath of the Wild).
   - A few landmarks can be seen from anywhere so you never get lost: here the castle, the snowy peaks and the lighthouse.
2. **Block-out before art.** The real ground, water and roads come first, with plain blocks at each building's real size. The team walks it and fixes distances, slopes and sight lines while changes are cheap.
3. **Landmarks by hand, filler by rules.** The castle, the plaza, the lighthouse, the windmill and the tree house are placed by hand. Trees, flowers, fences and rocks follow painted "what grows here" maps (Horizon Zero Dawn, Far Cry 5).
4. **Only what's near you is loaded fully.** The world is cut into a grid of squares. Faraway squares show one cheap stand-in (Unreal's World Partition and its stand-ins, called HLODs).
5. **One region finished first.** Its look is approved, then the rest follows (our rule: the benchmark comes first).
6. **A budget per region**, measured on the weakest device the game supports.

The sources:
- [GDC: Horizon Zero Dawn's placement](https://gdcvault.com/play/1024120/contactUs)
- [GDC: Far Cry 5's world generation](https://gdcvault.com/play/1025557/Procedural-World-Generation-of-Far)
- [Unreal World Partition](https://dev.epicgames.com/documentation/unreal-engine/world-partition-in-unreal-engine)
- [How Nintendo solved Zelda's open world problem](https://gmtk.substack.com/p/how-nintendo-solved-zeldas-open-world)
- [Legibility in open world design](https://gamedeveloper.com/design/realism-and-legibility-in-open-world-level-design)

## The layout (the second picture; the Town Plaza's fountain is the middle)

| Region | Where | What's there |
|---|---|---|
| **Town Plaza** | the middle | a round paved square with the fountain, a clock tower, market stalls, banners and lamp posts; a flower arch with steps on its south side; roads out to every region |
| **Castle Kingdom** | the north | the castle on a high plateau with blossom trees, walls and stairs; waterfalls off its cliffs; an arched stone bridge |
| **Mountain Region** | north-east | rocky hills, a wooden watchtower, a stone bridge over the river, pine woods |
| **Snowy Peaks** | far north-east | snowy mountains, a frozen waterfall, ice crystals, snowy pines |
| **Event Island** | floating, north-west | a small island in the sky with a moon arch, glowing rings and a balloon (the Sky Gardens) |
| **Forest** | west | thick woods, a giant tree with a tree house, mushrooms, lanterns |
| **River & Lake** | centre-west | the lake with a gazebo on an island, a swan, lily pads and a small dock; the river runs through it with stone bridges and waterfalls |
| **Residential Village** | east | cottages with purple roofs, gardens, white fences, banners |
| **Flower Garden** | south-east of the plaza | a white gazebo, purple and pink trees, flower arches, fences |
| **Farm Fields** | south-west | the windmill, a red barn, wheat fields, a vegetable patch, sheep, a scarecrow, fences |
| **Beach & Harbor** | the south | sand, palms, umbrellas, loungers and surfboards; the lighthouse, a wooden pier, a sailboat; rocks in the sea |
| **Volcano islet** | far south-east, in the sea | a small rocky cone (kept from the first picture) |
| **Rivers** | | from the castle and the mountains, through the lake and over waterfalls to the sea between the farm and the beach |

All of it sits on cliffs above the sea, with grass on top and rocky edges.

## The stages

Each stage ends with one test and one review ([PROCESS.md](../PROCESS.md)). Nothing moves on without the product owner's OK.

| Stage | What's built | What the product owner sees |
|---|---|---|
| **1. Paper map** | The second picture's layout in `js/world/explore.js`: the regions, roads, rivers, lake and waterfalls. Each building's footprint is sized by SIZES.md. Checked in Node on a 4 m grid: everything reachable on foot from the plaza, roads at 20° or less and never under water, nothing growing on roads, water or houses, the walking times between regions. | One top-down picture of the map to approve |
| **2. Block-out** | The real ground and water, with plain blocks at each building's real size. Walk it from ⋮ → New Explore world preview. | Walking it and saying what to move |
| **3. Speed groundwork** | Loading by grid squares, a cheap stand-in for each faraway square, and plants drawn in batches per square. Done before the art so it never gets slow. | The ⋮ → Show speed numbers on a computer and a phone |
| **4. One region finished** | The Town Plaza at full quality: the fountain, clock tower, stalls and banners, as Blender models ([BLENDER.md](../BLENDER.md)). | Approving the look |
| **5. The other regions** | One at a time: Castle, Village, Farm, Forest and its tree house, Lake, Flower Garden, Mountains and Snowy Peaks, Beach & Harbor, Event Island. | One check per region |
| *Later* | The World Map screen from the picture: region names, the regions bar, the My Home Land card, travel to a region. Its own plan when the product owner asks. | |

**Kept from stage 1 (the first picture):** the preview menu item, the land plan hooks (`heightAt`, `kindAt`, `biomeAt`, `objectsIn`), the checks, the Island report and the fountain square, the houses, the windmill, the dock, the boat, the fences and the animals. The layout itself is redrawn.

## Explore goes there (18 December 2026)

`maps/big-world.js` loads this layout (4 km of land round it, the island look `preset_b`); the old 1 × 1 km world is no longer used. The live channels are one per square km (20 now: `big:-2..2:-1..2`), the squares centred on the Town Plaza's fountain so no border runs through the plaza where everyone meets (`features/together`, after the final review); the Map's Whole world zoom shows its 4 km; ⋮ → Island report works there too. Its land takes about 1.7 ms a piece to work out (the old world's: 1.1); stage 3 makes it quicker.

## Stage 1: what was built (18 December 2026)

- `js/world/land/explore.js` (version 2): the 13 regions where the picture has them; 20 roads (the town's ring and streets, the village's loop, the garden's paths, one to each region, the harbour road); 3 rivers (the castle river, the mountain river down a wide valley, the lake's river to the sea), stone railings where roads cross them.
- **Every building's spot kept** at its size (docs/SIZES.md), levelled: the clock tower, 8 market stalls, the castle, the watchtower, the tree house, the village green, the gazebos, the barn, the windmill, the lighthouse, the isle's arch; the two waterfalls' feet; Event Island's (40 m over the north-west sea). `world.spots`.
- **Put there now, with the models Sunrise has:** the fountain, benches, lanterns, a rose arch; 60 houses round the town and 38 round the village; the garden's beds, 4 arches and fence; the farm's fields and pastures, fences, cows, sheep, the windmill; the harbour's dock and boat, the lake's dock; the giant tree; the isle's gazebo and arch; the volcano's rocks. No small waterfalls stacked down cliffs any more (docs/SIZES.md).
- **9 checks, all passing:** land 69%, steep 9%, woods 28%, roads at most 14° and never under water, all 11 places reachable on foot, every place within 6 minutes' run of the plaza, every spot on land and level, nothing growing on roads or in water, the same every time.
- Test: steps78 (and `tests/node/world-land.mjs`: only the Explore preview's fingerprints changed).

## Stage 2: the block-out (18 December 2026)

Every building as plain blocks at its real size (docs/SIZES.md), on its spot, so the world can be walked and judged before the real models: `kit.block_*` in `js/world/render/kits.js` (made in code, plain colours, not in the Build tray; you can't walk through them), put by `land/explore.js`.

| Block | Size |
|---|---|
| The castle | a keep 26 m, four towers 32 m (39 m with their roofs), walls 10 m round a 44 × 36 m yard, a gate 6 m high to walk through |
| The clock tower | 6 × 6 m, 15 m, its roof to 18 m |
| 8 market stalls | 3 × 2 m, their roofs 2.8 m up |
| The watchtower | a platform 6 m up, its roof to 9 m |
| The lighthouse | 6 m across, 16 m, its cap to 19 m |
| The barn | 14 × 10 m, its ridge 8.5 m |
| The tree house | a platform 6 m up round the giant tree, a hut on it, a ladder |
| The village well | |
| Two waterfalls | a sheet of water 34 m by 8 m at the foot of its cliff (the castle's: found by walking up from its river) |
| Event Island | 30 m across, 40 m over the north-west sea, a moon arch |
| Luminous Isle's crystals | up to 4 m |

The gazebos (the garden's, the lake's island's) are the real model Sunrise has. Big buildings only show when you're near them (the land loads round you): seeing the castle from far off comes in stage 3.

## Stage 3: speed groundwork, seeing far (18 December 2026)

- **The far-off land reaches further here:** 1600 m on High, 1280 m on Medium, 800 m on Low (it was 640 m), in coarser 16 m squares (`render/view.js`, only for this world). The mist starts further off too.
- **It doesn't make a hitch as you travel:** the far-off land is worked out again every 96 m or so; it now keeps every point it already knew and works out only the new edge (`render/far-land.js`; before: all of it, about 100 ms on a computer, more on a phone).
- **Landmarks from far off** (`render/far-things.js`): the castle, the clock tower, the lighthouse, the watchtower, the barn, the tree house, Event Island and both waterfalls, made from their own blocks, plain colours, all joined into one mesh (one thing to draw). Near you the real blocks show instead, so a landmark's stand-in is left out when its piece is loaded.
- **Its land worked out quicker:** roads and rivers looked up at 8 m segments with a quick skip of far ones, and the last answer kept (the land asks for the same spot three times in a row); the noise only worked out where it matters. A piece: about 1.7 ms (the old 1 km world's: 1.1).
- **Already in place from before:** the land loaded a piece at a time round you; trees, rocks and flowers drawn in batches (one per kind); the grass and water cached per piece (the main map's speed work).
- Test: steps78 checks the reach and the stand-ins; steps74 the drawing budget with all of it.

## Stage 4: the Town Plaza finished (18 December 2026)

- **The clock tower:** a new model, `tools/blender/models/town_plaza.py` → `assets/world/sunrise/plaza_clock_tower.glb` (6 m square, 18.1 m, 7,108 triangles): a stone foot, cream plaster, stone corners, a big arched door, four clocks 2.4 m across, an open belfry with a bell, a tall purple roof with a gold top, like the picture. `kit.clock_tower` (`render/kits.js`): where you can't walk and its far-off stand-in come from the code piece. Build's own clock tower (10.7 m) is unchanged.
- **8 market stalls:** Build's market stall (striped awnings, crates of fruit), drawn 1.25 × bigger (2.9 m: docs/SIZES.md's 2.5 to 3.5), facing the fountain.
- **8 purple banners with a gold sun** (Build's banner, 3.7 m) either side of each street where it comes into the plaza.
- Kept from before: the fountain, its benches, tulip beds and lanterns, the rose arch at the south side, the houses and shops round the streets.
- **Added (the product owner: "add all three"):** the paving (one disc 68 m across with pink and cream rings of setts and a rose round the fountain painted on: one picture, one thing to draw); bunting across each street's mouth between its banners (2.75 m up at its lowest); 8 tall lamp posts (2.6 m) round the fountain and at the plaza's edge, in place of the 1.6 m lanterns there. All in `tools/blender/models/town_plaza.py`.

## Stage 5: the other regions, one at a time

| Region | Built | What |
|---|---|---|
| Castle Kingdom | 18 December 2026 | `tools/blender/models/castle.py` → `castle.glb` (`kit.castle`): the block-out's footprint exactly, so walking round it and through its gate are the same. 53 × 45 m, 40 m to its flags, 10,308 triangles. A cream palace with a purple roof, two turrets and a spire; four round stone corner towers with purple cone roofs and flags; battlemented walls round the yard; the open gate; purple banners with a gold sun |
| Residential Village | 18 December 2026 | `tools/blender/models/village_lilac.py`: two new houses in the picture's colours (white or cream plaster, lavender or purple roofs), built at the right size (doors 1.9 m; the old village cottage's are 1.2 m, too small for the avatar: left as it is, it's in Build); 38 of them round the loop, each with a white picket fence along its front garden (a gap for the path) and flower beds either side of the path; the well on the green (`kit.well`); banners where the road comes in |
| Farm Fields | 18 December 2026 | `tools/blender/models/farm.py`: a 10 m windmill with turning sails (Build's `sunrise.windmill`, which another session made 10 m for everyone: `render/actors.js`; a separate farm windmill was dropped in the final review as a copy of it), the red barn on its block's footprint, golden wheat filling the fields (6 × 6 m patches), a scarecrow in every third field, a vegetable patch by the barn, white fences round the pastures only (round every field it would be about 10,000 fence pieces: too many to draw) with cows and sheep, hay bales by the barn |
| Forest and its tree house | 18 December 2026 | `tools/blender/models/treehouse.py`: the tree house round the giant tree's trunk (a round deck 5.5 m up, a railing, lanterns, a hut with a purple roof, a ladder); storybook fairy mushrooms, red and purple, in a ring round the tree and now and then deep in the forest (97 in all); banners where the road ends. You can't climb up yet (the ladder's for looks) |
| River & Lake | 18 December 2026 | `tools/blender/models/river_bridges.py`: a pale stone bridge with arches where each road crosses a river (the castle road and the forest road over the castle river: 18 m; the farm road over the lake's river: 24 m), in place of the stone railings; lily pads on the lake (`nature.lily`); benches either side of its dock, banners where its road ends; kept: the gazebo on its island, the dock, willows and blossom on its banks, ducks. Swans (`animal.swan`, `tools/blender/models/harbour.py`, 18 December 2026): about 8 on the lake among the ducks. Not done: waterfalls down the river (the rivers lie at the sea's level, no drops) |
| Flower Garden | 18 December 2026 | `tools/blender/models/flower_garden.py`: a white garden pavilion in the middle (8 m, an openwork dome, roses climbing) in place of the small gazebo; 8 wisteria trees round it between the rose arches; kept: the flower beds in two rings, the 4 rose arches, the white picket fence, the flowers and blossom trees |
| The jacaranda avenue | 18 December 2026 | `tools/blender/models/jacaranda.py`: lilac jacarandas in pairs either side of the road from the town to the Flower Garden, every 9 m, their crowns meeting over it, fallen petals under them (the product owner's photo of a jacaranda street; the road stays the game's own earth road). Their petals meet into one carpet along the road. Only where the ground round a tree is level to 35 cm out to 4.5 m (110 trees); nothing else grows within 10 m of that road |
| Mountain Region and Snowy Peaks | 18 December 2026 | `tools/blender/models/mountains.py`: a wooden watchtower; one waterfall as tall as the castle's cliff (34 m), its water flowing, foam and a rippling pool; a frozen waterfall in the Snowy Peaks with pale blue crystals round it (and crystals on Luminous Isle). Kept: the rocky hills, the snow, pines and rocks. Not done: the picture's arched viaduct (no road crosses a gorge there) |
| Beach & Harbor | 18 December 2026 | `tools/blender/models/beach.py`: the lighthouse (white, red bands, a glowing lamp room); a sailing boat moored off the dock; along the beach west of the dock, 7 groups of a pink umbrella and two sun loungers, surfboards; palms on the wide beach (about 100); banners where the dock starts. Kept: the dock, the rowing boat, the lanterns. The harbour kiosk (`kit.kiosk`, `tools/blender/models/harbour.py`, 18 December 2026): sky blue planks, a striped awning over its serving window, a sign with a fish and an ice cream, a coral roof, 3.6 m, beside the dock's foot. Not done: starfish |
| Event Island | 18 December 2026 | `tools/blender/models/event_island.py`: the floating island 40 m over the north-west sea: a rocky underside, a grassy top with a path, a golden crescent moon arch with glowing rings, a white stage, blossom trees, lanterns, a hot-air balloon. Seen from below and far off; you can't get up to it yet (a way up, a portal or the balloon, would be its own work) |

## Final review (18 December 2026)

The full set (docs/REVIEWS.md), fresh reviewers. Findings and what was done:

**Tests, data, security (lenses 3 to 5):**
- Build's windmill now 10 m on saved islands: that's another session's change to `render/actors.js` (its comment: the 4.5 m one was too small), not this work's; left to them. Because of it, this work's separate `farm.windmill` (in the Build tray as "Farm windmill (10 m)") was an exact copy: removed (never committed, so no saved island has one); the farm uses `sunrise.windmill`.
- A live-channel border ran 16 m from the fountain, through the plaza: fixed, the squares are centred on the fountain (`worldRegionKey`); steps74's check follows, steps75's far-off player goes 700 m west (it was 400).
- The channel count in this file: 20, not 12. Fixed.
- steps78's far-off stand-ins check couldn't tell if the near one is hidden: it now checks fewer are drawn than there are.
- `tests/node/world-land.mjs`: the Explore land's fingerprint uses the live seed (`BIG_WORLD_SEED`). Its `bigWorld` fingerprint still guards the old 1 km land (the land code keeps it; nothing loads it now).
- **Not tested (written down):** Low quality's 800 m reach (the tests run the default); the sailboat at the sea's level; the windmill's sails turning in the Explore world (steps71 checks Build's); the Blender models other than the plaza's actually drawn (the castle, the lighthouse…: only their placing is checked); a model that fails to load falling back to its code blocks (`kitLook` does it; not tested for the new pieces). steps74 waits 60 s (was 30) for the land after fast travel: the land is slower to work out (1.7 ms a piece, the old 1.1).
- Security: nothing touches saving, the server or what people type; channel names stay within the server's rule.

**Code and architecture (lenses 1 and 2):**
- Build's windmill: the same as above (another session's; this work's copy removed).
- The harbour kiosk (`kit.kiosk`) and the swan (`animal.swan`) in `land/explore.js` are another session's work in the same files (`tools/blender/models/harbour.py`, `render/animals.js`, `swan.glb`, `harbour_kiosk.glb`): they must be committed with this work, or the swan is an unknown thing on every lake piece.
- The Explore world's rules were only in a code comment: decision record [0007](../decisions/0007-the-explore-world.md); CLAUDE.md and SUNRISE_NATURE_GENERATION.md say so.
- "Island report" and "Another island" showed in the real Explore world: hidden there (everywhere else as before: the previews, an island made by the island maker).
- Leftovers from the block-out: the `block` helper, the `kit.block_*` ids and the stall's block removed; the code pieces stay under the real ids (where you can't walk, the far-off stand-ins, the fallback).
- Written down, not changed: the Explore preview map is now the same land as Explore (kept for its report and test); the old 1 km generator in `terrain.js` is reached by nothing (kept, decision 0007); the far view is switched on by the land having landmarks, not by a field of the map; on Low the far land is 100 squares a side (was 48: about 4 × the points, about 50 ms the first time); a bump is filed under the piece its middle is in and looked for one piece round, so a piece over 32 m long (the castle's walls are 44 m) relies on its corner towers' bumps at the walls' ends; `kit.sailboat` is named in view.js's `settle`; `tools/blender/models/__pycache__/` now ignored by git.

**Performance and UI (lenses 6 and 7):**
- The Town Plaza, where everyone arrives, was likely over the phone's 150 draws: the town's lanterns (each one its own few things to draw) are now lamp posts (all drawn together), the town's houses two kinds, not four; steps78 now measures the plaza's draws and triangles against docs/PERFORMANCE.md at the test's quality.
- The Residential Village's planter beds were 223,000 triangles on High: now light flower patches (`nature.flowers`).
- The 10 m windmill vanished past 46 m (actors rest when far): a windmill now stays in sight while its piece is loaded; its sails rest.
- The bunting's flags hung to 2.37 m: raised, their lowest now 2.7 m. The fairy mushrooms: 1.9 m (were 2.2).
- Palms and mushrooms were given a size variety kit pieces don't use: removed.
- Written down, not changed: the lilac cottage and house are one mesh in two colours (19 materials each: two kinds, 38 draws); the models' pictures aren't shared between files (atlases: docs/PERFORMANCE.md §4, later); measured to their very tops, the barn (9.5 m, its vane), the watchtower (11.2 m, its flag), the lighthouse (18.6 m, its finial), the clock tower (18.1 m) and the lilac houses (9.2 m, chimneys) are a little over their rows in docs/SIZES.md: the product owner: tops don't count (SIZES.md rule 6), so they're in range; the automatic size check (steps79, SIZES.md rule 4) doesn't exist yet; steps74's budget numbers (from WORLD-ASSETS.md) differ from PERFORMANCE.md's; the paving's picture is 613 KB.
- UI: no screen, button or words changed (lens 7: nothing to review).

**Readiness (lens 8):** answered above. Known for the player: you can't climb the tree house or reach Event Island; the windmill on saved islands is 10 m (another session's change); the Explore land takes longer to load after fast travel. To undo: `git revert` of the commit (Explore then goes back to the 1 km world). Next: the product owner's checks in the game, real-device speed (Show speed). Committed together with the other session's work in the same files (the harbour kiosk, the swan, Build's 10 m windmill), as the product owner asked.
