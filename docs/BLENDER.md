# Making Sunrise's own 3D models with Blender

Before making a model, read [ASSET_GUIDELINES.md](ASSET_GUIDELINES.md): what a finished model must look like, its budget, its levels of detail, and the in-game check (eye level, gameplay distance, from above) before it's done.

Blender (free, version 5.2) is on this computer, so Sunrise isn't limited
to free model packs: we can make our own. There are two ways, each with a
name. Tell Claude which one to use ("make the bench with **Model
Scripts**", "let's try ideas in **Live Blender**").

| | **Model Scripts** | **Live Blender** |
|---|---|---|
| What it is | Each model is a Python script in `tools/blender/models/`. Blender builds it in the background (no window) and saves a `.glb` | Claude works in your open Blender window while you watch, and you can change things by hand too |
| Good for | Models that go in the game: you can rebuild them any time, change one number ("bigger roof"), and every model shares the same colours | Trying ideas, sculpting by eye, tidying a downloaded model, getting free Poly Haven models and textures |
| Blender open? | No | Yes, with the add-on connected |
| What you get | `assets/world/sunrise/<name>.glb`, and day and night pictures to look at | A `.blend` file in Blender (export a `.glb` when it's ready) |
| Saved in git | The script and the `.glb` | Nothing, unless you export it, or turn it into a Model Script |

Use them together: try an idea in **Live Blender**, then turn it into a
**Model Script** so it's kept and can be rebuilt.

Every official model follows the
[art style guide](SUNRISE_ART_STYLE_GUIDE.md): its colours, materials and
triangle budgets.

---

## Model Scripts

### Build a model

```powershell
tools\blender\make-model.ps1 lantern          # one model
tools\blender\make-model.ps1                  # every model
tools\blender\make-model.ps1 lantern -NoPreview
```

It prints the triangles, the size in metres and the materials, and warns
if a model is over its triangle budget:

```
SUNRISE-MODEL name=lantern tris=2554 size_m=(0.64, 0.36, 2.29) materials=['ivory_paint', 'gold', 'lantern_iron', 'lantern_leaf', 'lantern_bloom', 'glow']
SUNRISE-MODEL wrote ...\assets\world\sunrise\lantern.glb (119 KB)
```

- The model: `assets/world/sunrise/<name>.glb`
- The pictures: `tools/blender/previews/<name>-day.png` and
  `<name>-night.png` (not saved in git; build again to make them).

It finds Blender in `D:\Program Files\Blender Foundation` (or
`C:\Program Files\…`). If it's somewhere else, set `SUNRISE_BLENDER` to the
full path of `blender.exe`. It starts Blender with `--factory-startup`, so
your own Blender settings and add-ons don't change what it builds.

### The files

| File | What it is |
|---|---|
| `tools/blender/make-model.ps1` | Builds models (above) |
| `tools/blender/sunrise_kit.py` | The kit every model script uses: the palette, materials, shapes with rounded edges, and `finish()` |
| `tools/blender/models/<name>.py` | One model each |
| `tools/blender/farm_sprites.py` | The farm screen's pictures: renders the crops' models into one sprite sheet (`assets/world/sunrise/farm_sprites.png` and `.json`); run it with Blender (`-b --factory-startup --python tools/blender/farm_sprites.py`) after changing a crop's model or adding a crop (its line in `CELLS`). Stage 6b2: the travel crops (and later grades) in a second sheet of their own, `CELLS2`: `-- sheet2` renders only it (`farm_sprites_2.png`, "sheet2" in the JSON), leaving the first sheet and everything else as it is; a run of the first keeps "sheet2" as it was. It writes the sheet as a palette PNG itself (255 colours found for it, see-through; Blender can't save one). Stage 2c: one camera, one sun and one look for everything (turned 45°, looking down 42°: `grow.js` `FIELD_VIEW` says the same, a Node check compares them); the field's picture (`farm_field_slant.webp`: the field's model, its soil tilled for the picture only, on a patch of Meadow-green grass) with its camera and four corners measured from the model's soil; each cell's metres and foot point, and where its picture shows in the cell (its visible box: a bug goes on the plant by it). The ranch's bubbles (`farm_bubbles.webp`, `BUBBLES`: a slot for each good, then the giant's, then stage 5c3's mosquito cloud, drawn in the script itself (`mosquito_puff`: dark specks with pale wings in a soft grey puff); new slots go at the end, the old kept). 35 cells in 198 KB (stage 4b's crops pictured on `farm_mound.glb`, as they stand in the game); the field 65 KB. The farm rework's stage 2b (`docs/design/GARDEN_FARM_REWORK_PRD.md`): every sheet a lossy WebP (`farm_sprites_1_<cells>.webp`, `farm_sprites_2_<cells>.webp`, `farm_field_decos_<pieces>.webp`; their names in the JSON; a Node check: sheet 1 within 400 KB, the others 300 KB; sheet 1 is about 360 KB at quality 80, so a few dozen more cells move to a sheet of their own); a crop with its own mound pictured as the field draws it (its `garden_soil_own` held out, the shared mound under it, sized to it); the field's soil found by where it is (flat at the soil's height), the field being one painted material; `REMADE` names an animal remade on purpose (its cell not compared with the sheet before) |
| `tools/blender/tray_pictures.py` | Build's tray pictures made once (the full review of the farm's stages 7f and 7g): each farm event thing (`garden.event_*`) rendered from the tray's own view on a clear background, 128 px square WebP, 2 to 3 KB each, in `assets/world/sunrise/tray/`; its registry line names it (`"thumb"`) and the tray shows it instead of loading the whole model to draw one. Run it (`-b --factory-startup --python tools/blender/tray_pictures.py`, or `-- <ids>` for just those) after changing one of those models, or when adding one (a Node check wants every event thing's) |
| `tools/blender/previews/` | Preview pictures (not in git) |

### Make a new model

Copy `tools/blender/models/lantern.py` and change it. The pattern:

```python
import sunrise_kit as k
opts = k.args()
k.empty_scene()

wood = k.material("oak", "oak", "wood")       # name in the .glb, colour, kind
k.box((1.2, 0.4, 0.05), wood, at=(0, 0, 0.45), bevel=0.01)
k.cylinder(0.03, 0.45, wood, at=(0.5, 0, 0.225))

k.finish("bench", opts, budget=3000)
```

- **Sizes are in metres**, and in the script Z is up (the `.glb` comes out
  Y-up, which is what the game uses). Make it the same size as the thing
  it replaces (the code models are in `js/world/actors.js`, `kits.js`,
  `nature.js` and `cottage.js`).
- **Colours:** a palette name (`forest`, `leaf`, `fresh`, `lavender`,
  `pink`, `ivory`, `gold`, `oak`, `sand`, `water`) or a `#hex` colour.
- **Kinds** set the roughness and metalness from the style guide:
  `leaves`, `wood`, `cloth`, `painted`, `stone`, `ceramic`, `metal`,
  `glass`. (`metal` is 0.6, not the guide's 0.8 to 1.0: tuned in the
  game, where more turns gold dark brown on Low quality.)
- **Shapes:** `box`, `cylinder` (a cone if you give `radius_top`), `sphere`
  (`scale=` stretches it: petals, cushions), `torus`, `pyramid`. Give
  `bevel=` for softly rounded edges (the style guide wants them on
  furniture, not on rocks or roof tiles).
- **`lathe`** spins a side profile round the middle: basins, bowls, vases,
  columns, posts. List `(radius, height)` points up the outside and back
  down the inside. `wave=(10, 0.05)` gives a scalloped edge (10 lobes),
  `arc=(start, end)` in degrees makes part of a turn (a lily pad with a
  notch, one stream of water). `fountain.py` shows all of these.
- **Moving water (effects):** give a material `fx=` and the game makes it
  move on the graphics card (`js/world/waterfx.js`), with nothing to do each
  frame, even for many copies:
  - `{"fx": "pool", "ripple_r": 0.69, "ripple_n": 10}`: still water that
    shimmers and glints, with ripples and foam spreading from where the
    water lands (`ripple_n` spots round a circle `ripple_r` metres out; 0
    spots: bubbling up in the middle). Make the surface with `lathe(...,
    uv="flat")`.
  - `{"fx": "stream"}`: falling water with streaks flowing down, soft edges
    and foam at its foot. A `lathe` with `arc=` (its texture coordinates
    go across and down it).
  - `{"fx": "foam"}`: a churning crown where a stream lands.
  - `{"fx": "droplets"}`: splashes that jump up and fall back. See
    `droplets()` in `fountain.py`: each droplet carries its own timing.
  The water only moves in the game, not in the preview pictures.
- **Painted pictures (cards, like the leafy trees):** `k.Canvas(size)` paints a
  picture with soft strokes (`stroke`, `disc`, `leaf`), `canvas.image(name)`
  finishes it, and `k.picture_material("leaves", image)` shows it on cards
  (see-through where nothing's painted, or `cutout=False` for solid). Paint
  leaves dark: the game brightens leaf pictures before colouring them. A
  material called `blooms` is coloured with the island's flower colours. See
  `bushes.py` and `pines.py`.
- **Flat colours made one painted material:** build with ordinary `k.material`s, then call
  `k.painted_bands(name, order)` before `finish()`: every part's colour becomes a band of one tiny colour picture
  (shaded darker at each part's foot, lighter at its top, faint paper ribs) and its glow a band of a glow picture
  (worked out in linear colour, so it glows as before), each part's UVs made to run up its band. One material, one
  draw, a few hundred bytes of pictures. `order` is the family's list of material names (every model of the family
  defines them all and uses the same list, so they share one picture). See `zodiac_lanterns.py`,
  `mid_autumn_things.py` and `event_things.py` (stage 7h).
- **Trees, bark and wood:** `k.paint_bark(name, size, base, dark, light,
  style=...)` paints bark that repeats round and along a branch ("ridged",
  "smooth", "birch"; `moss=` adds soft moss in the furrows; it comes out
  lighter than the colours given, `bright=1.8`, because the game's light
  darkens bark a lot). `k.paint_rings(name)` paints a cut end (rings, cracks,
  bark round the edge). `k.branch(path, radii, mat)` makes a round branch,
  trunk, root or log with the bark picture on it (`cap=True` closes its
  end); `k.cut_end(centre, normal, radius, rings)` puts a cut end on.
  `picture_material(..., two_sided=False)` for solid bark. A leaf material
  called `leaves_own` keeps its own painted colours (the red maple). See
  `trees.py` (a tree grown from a seed: trunk, limbs, branches, leaf
  clusters like little bushes at their ends) and `logs.py`.
- **Buildings:** `tools/blender/building_kit.py` has a storybook house's
  parts: `Builder(seed, plaster=, tiles=, shutters=)` paints plaster, stone
  and roof tiles, then `walls`, `base`, `gable_roof` (ridge along x or y;
  `ends` for a roof that runs into another; `ridge_from` for a dormer),
  half-timbering (`timber_wall`, `side_timber`, `beam`), `window`,
  `round_window`, `door`; `done()` makes the flat faces before `k.finish`.
  Timber under the eaves must stop short of the roof, or it pokes through.
  `front_dormer`, `tower` and `cone_roof` too. Give each house its own
  `tag`: the game shares one material per name between all the models in
  `assets/world/sunrise/`, so two houses' "plaster" would both look like
  the first one loaded (`tag` adds a word to the plaster, roof tiles,
  shutters, door and ridge names).
  See `village_house.py`.
- **Characters (on a skeleton):** import the KayKit people's skeleton
  (`rogue.glb`) and keep only its armature, build the body round it, then
  `k.finish_rigged(name, opts, rig, nodes)`: each part gets a rule, a bone's
  name or a function of where a point is giving bone weights (`k.blend(a, b,
  t)` blends at a joint). The skeleton must stay exactly as it is (same bones,
  same resting pose), or the moves file won't fit. `tube()` makes hair locks,
  arms and legs; `Canvas.oval` paints eyes. See `avatar.py`.
- **Material extras:** `rough=` and `metal=` change the kind's numbers;
  `alpha=` makes it see-through; `two_sided=True` is for thin sheets seen
  from both sides (falling water, leaf cards). Everything else is
  one-sided, which is cheaper to draw.
- **Material names end up in the `.glb`,** so the game can find a part by
  its material. A part that lights up at night uses a material called
  `glow` (give it the glow colour with `emit_strength=1`; the game turns
  it up and down).
- `finish()` joins the parts into one model (fewer things to draw), puts
  the pivot at the bottom middle (where it stands on the ground), smooths
  the shading, saves the `.glb` and makes the pictures.
- **Triangle budgets** (style guide, section 13): small prop 100 to 1,000,
  furniture 500 to 3,000, a feature piece 3,000 to 10,000, a small
  building 3,000 to 15,000.

Anything `sunrise_kit` can't do, a script can do with Blender's own
Python (`bpy`) directly: it's all just Blender.

### Check a model

1. Look at the day and night pictures.
2. A model only shows in the game once something uses it. For nature
   (pines, flowers, grass, ferns, the forest things), add it to `kinds` in
   `js/world/nature.js` with how tall it's drawn: parts whose material is
   `leaves` take the island's colours, and `feel` says how a kind sways.
   For furniture and other things you place, add it to
   `assets/world/registry.json` (`file: "sunrise/<name>.glb"`, its width
   `w`, and `sit` for a seat: how high and how far forward, as parts of its
   size, **not metres**: `y` = the seat's top ÷ the model's height, `z` = (where
   you stand to sit, about the seat's front edge) ÷ its depth, from its middle,
   + towards its front; e.g. the timber picnic table, 0.76 m tall and 1.75 m
   deep, its seat 0.45 m up and its bench's front edge 0.57 m behind the middle:
   `{"y": 0.62, "z": -0.4}`); `assets.js` gives Sunrise's own files the version.
   For a building
   kit piece (`kit.…`), add it to `blenderModels` in `js/world/kits.js`:
   the piece keeps its id, so saved islands stay the same, and where you
   can't walk and where you sit still come from the code piece. Ask the
   product owner before a model replaces one in the game.
   **After rebuilding a model that's in the game, change the version date
   (`?v=…`) in `hello.html`** (every line, like any change: UI.md). The
   offline helper (`sw.js`) keeps its saved copy of a file for good, so
   without a new date, browsers keep showing the old model. (The model's
   address gets the same `?v=` as `kits.js`.)
3. Look at it in the real game, near and at playing distance (style
   guide, section 4).

### Models so far

| Model | Script | Replaces | In the game yet? |
|---|---|---|---|
| Garden lantern | `models/lantern.py` | `sunrise.lantern` (code, `render/actors.js`) | **Yes** (`loadLantern` in `actors.js`; the code one if it can't load). 2.3 m (docs/SIZES.md): a two-step foot, a cream post with gold collars, an iron arm with a hanging basket of pink flowers, a gold lantern on top whose glass ("glow") the actor lights at night (its own copy of the material). Six materials on purpose: lanterns are drawn one by one, each material a draw. 2,554 triangles |
| Swan and harbour kiosk | `models/harbour.py` (with `building_kit.py`) | new: `animal.swan` (`render/animals.js`: an animal of ours, `ours: true`, loaded from `sunrise/`; also in Build → Animals), `kit.kiosk` (`render/kits.js`: where you can't walk from its code piece); both in the Explore world (the lake, the harbour) | **Yes**. The swan: 0.8 m to its head, its bottom the waterline, facing -y; 864 triangles. The kiosk: 3.6 m, a 2 m side door, 2,736 triangles; its sign's picture is painted in the middle band the board shows (`V0`, `V1`) |
| Flowers: daisy, tulip (pink, yellow), lavender, hydrangea | `models/flowers.py` | the flowers made in code (in the grass, and Build's Flowers) | **Yes** (`nature.js`). 56 to 152 triangles each; they nod in the wind |
| Grass tufts (short, tall) and a fern | `models/grass.py` | the grass made in code; the fern is new (`nature.fern`) | **Yes**. 18 and 20 triangles (thousands are drawn), each blade a painted picture (dark foot, light tip); fern 175; the island's colours |
| Soft meadow grass: a low clump, a wide clump, a tall clump | `models/meadow.py` | the grass tufts (in place of `grass_tuft`, `grass_tuft_tall`) | **Yes** (`kinds.grass` in `nature.js`). Thin, smoothly arching blades, light at the foot (no dark base); 75 to 100 triangles; coloured by the land |
| The far-off grass tuft (`meadow_tuft_far`) | `models/meadow.py` | the grass beyond about 16 to 30 m (docs/ASSET_GUIDELINES.md section 9) | **Yes** (`kinds.grassFar` in `nature.js`). Five wide blades, 15 triangles, the same material; drawn 1.5× bigger and fewer, out to 36 to 60 m |
| Garden trees: round, oval, spreading, flowering (and _lite) | `models/garden_trees.py` | new kinds of `nature.tree`, the most often picked; each in Build on its own | **Yes**. Broad, rounded crowns on short trunks, grown with `trees.py`'s own machinery (read from that file); softer leaf pictures; 2,300 to 3,000 triangles, lite about 1,500 |
| Storybook trees: spreading, round, tall, leaning broadleaf; a soft tiered pine (and _lite) | `models/storybook_trees.py` | Lantern Cove's trees (`nature.tree@story_*`, `nature.pine@story`; weight 0: only where put by name) | **Yes**. Grown with `trees.py`'s machinery; clumps of big lobed leaf cards with soft normals (lit as the clump's rounded surface) and a vertex-colour gradient, light on top, forest green under (ASSET_GUIDELINES.md, section 3); the spreading one forks into heavy limbs over exposed roots. 1,400 to 2,600 triangles, lite 950 to 1,750; the pine 808 (lite 432) |
| Coastal grass | `models/coastal_grass.py` | Lantern Cove's beach grass (`nature.reeds@reeds_dune`, only by name) | **Yes**. Thirty-four arching blades, olive at the root, straw at the tips (its own colours), a few seed heads; 282 triangles |
| Curved stone seat | `models/cove_garden.py` | Lantern Cove's front garden (`garden.stone_seat` in `registry.json`, `"tray": false`: only the garden places it) | **Yes**. Buff stone blocks in an arc, 0.45 m ledge, 0.9 m back, cushions and a throw, 2,732 triangles |
| Rustic rose pergola | `models/cove_pergola.py` | Lantern Cove's garden (`garden.pergola_rustic`, `"tray": false`) | **Yes**. Chunky posts on stone bases, braces, heavy beams and rafters, a climbing rose (leaf cards with soft normals, 3D roses); 7,958 triangles |
| Rustic table, ladder-back chair | `models/cove_dining.py` | `garden.table_rustic` (with a plaid runner and a jug of roses), `garden.chair_ladder` (`"tray": false`) | **Yes**. Chamfered planks, painted grain, vertex-colour shading; 3,180 and 1,484 triangles |
| Garden lanterns: post, hanging, wall | `models/cove_lanterns.py` | `garden.lantern_post`, `garden.lantern_hanging` and `garden.lantern_wall` (`"raise"` in the registry: drawn above the ground), `"tray": false` | **Yes**. Iron and bronze frames, `window_glass` panes (lit at dusk); 824 to 1,476 triangles |
| Rose arch, rustic fence | `models/cove_arch.py` | `garden.rose_arch`, `garden.fence_rustic` (2 m sections), `"tray": false` | **Yes**. Bent timber, roses heavier on one side, back-to-back leaf cards with outward soft normals; 5,692 and 448 triangles |
| Cabbage, lettuce | `models/cove_crops_leafy.py` | `garden.crop_cabbage`, `garden.crop_lettuce` (`"tray": false`, `raise` onto a bed's soil) | **Yes**. Cupped leaf shells round a head, masked leaf cards; 1,168 and 1,176 triangles |
| Carrots, tomato tripod | `models/cove_crops_vine.py` | `garden.crop_carrots`, `garden.crop_tomato_tripod` (`"tray": false`, `raise`) | **Yes**. A rounded orange shoulder under an upright tuft; three tied poles with vines and 30 tomatoes; 424 and 2,968 triangles |
| Growing plants and the Farm's crops | `models/garden_growing.py` | `garden.plant_mound`, `garden.plant_sprout` (every crop's first two stages), `garden.crop_radish`, `garden.plant_tulip`, `garden.crop_potato`, `garden.crop_sunflower`, `garden.crop_pumpkin`, `garden.crop_cress`, `garden.crop_spring_onion`, `garden.crop_strawberry` (`"tray": false`: the farm draws them on its field by stage, `features/garden/draw.js`) | **Yes**. Every leaf a real curved sheet, each material a painted picture times a vertex colour; on a small mound of tilled earth; 269 to 1,253 triangles. The farm rework (stage 2b): the seed mound and the shared mound the farm's soft tilled soil (`farm_kit.soft_mound`, `farm_mound_own`), the radish's root bigger and brighter. Also `garden.farm_mound` (stage 4b: the farm's one shared mound, drawn under every crop for one draw call; a crop's own mound isn't drawn there), `garden.farm_weed`, `garden.farm_bug` |
| The Farm's grade 2 and 3 crops (stage 4b; grade 2's but the grapes remade in the 3a2 row) | (was `models/farm_crops_2.py`, gone: the grapes in `models/farm_e1_vines.py` since 3e1), (grade 3's: `models/farm_g34_*.py` since 3b) (their helpers: `crop_kit.py`, copied from `garden_growing.py`, which builds when run) | `garden.crop_corn`, `crop_roses`, `crop_watermelon`, `crop_squash`, `crop_onion`, `crop_blueberries`, `crop_beans`, `crop_peas`, `crop_grapes`; `crop_garlic`, `crop_lilies`, `crop_melon`, `crop_sugar_cane`, `crop_peppers`, `crop_raspberries`, `crop_cucumber`, `crop_wheat`, `crop_sweet_potato` | **Yes**. The plant only (no mound: the shared one), one material of its own each (a unique name: a Node check), each script's docstring listing its crops' reference features and look-alikes; 552 to 1,952 triangles |
| The Farm's guard berries (stage P) | (was `models/farm_crops_6.py`, gone: `models/farm_e1_precious.py`, the 3e1 row) | `garden.crop_guard_berry`, `garden.crop_guard_berry_bare` (between its crops) | **Yes**. A low, dense dome of glossy dark oval leaves with clusters of pearl-white berries (never like the blueberries or wishing berries: its docstring says how); the plant only (the shared mound under it), `guard_berry_own`; no collision; 3,056 and 2,288 triangles then (remade with its stages in 3e1: see that row) |
| The Farm's travel crops (stage 6b2; remade with their stages in 3e3: the 3e3 row) | (was `models/farm_crops_8.py`, gone since 3e3: `models/farm_e3_*.py`) | `garden.crop_sea_kale`, `crop_cloudberries`, `crop_bluebells`, `crop_cape_gooseberry`, `crop_wasabi`, `crop_flax`, `crop_passion_fruit`, `crop_prickly_pear` (`"tray": false`; their pictures in the second sprite sheet) | **Yes**. One from each trip place, told apart from their look-alikes: sea kale's blue-grey rosette and white flower dome (not cabbage), cloudberries' amber berries held up, bluebells' nodding bells on bowing stems (not lavender), cape gooseberries' papery husks (not the lantern tree), wasabi's round leaves on long stalks, flax's sky-blue flowers on slender stems, passion fruit on a small frame (not the grape vine), prickly pears' pads; 274 to 1,196 triangles, one material each |
| The Farm's grade 5 crops (stage 6d) (remade with their stages in the farm rework's 3c: the 3c row) | (was `models/farm_crops_9.py`, gone: `models/farm_g5_*.py`) | `garden.crop_ginger`, `crop_peaches`, `crop_pomegranate`, `crop_figs`, `crop_kiwi`, `crop_cherries`, `crop_orchids`, `crop_taro`, `crop_mango` (`"tray": false`; their pictures in the second sprite sheet) | **Yes**. See the 3c row |
| The Farm's grade 6 crops (stage 7d) (remade with their stages in the farm rework's 3d: the 3d row) | (was `models/farm_crops_10.py`, gone: `models/farm_g67_*.py`) | `garden.crop_coconut`, `crop_peonies`, `crop_papaya`, `crop_macadamia`, `crop_lychee`, `crop_tea`, `crop_bamboo`, `crop_artichoke`, `crop_lotus` (`"tray": false`; their pictures in the second sprite sheet) | **Yes**. See the 3d row |
| The Farm's grade 7 crops (stage 7e) (remade with their stages in the farm rework's 3d: the 3d row) | (was `models/farm_crops_11.py`, gone: `models/farm_g67_*.py`) | `garden.crop_coffee`, `crop_vanilla`, `crop_ginseng`, `crop_yam`, `crop_cocoa`, `crop_cherry_blossom`, `crop_saffron`, `crop_starfruit`, `crop_olives`, `crop_moonflowers` (`"tray": false`; the second sprite sheet, 44 cells, 257 KB) | **Yes**. See the 3d row |
| The Farm's travel berries (stage 6t; remade with their stages in 3e3: the 3e3 row) | (was `models/travel_berry.py`, gone since 3e3: `models/farm_e3_climbers.py`) | `garden.crop_travel_berry` (`"tray": false`; its picture in the second sprite sheet) | **Yes**. The travel food: a small round leafy bush, glossy oval leaves, hanging bunches of magenta berries (not the cloudberries' amber berries held up, not the guard berries' low dome); 1,264 triangles, one material; smooth shading at 70° so its six-sided berries read round |
| The Farm's grade 4 crops (stage 5d; remade with their stages in the farm rework's 3b: the row below) | (was `models/farm_crops_7.py`, gone: `models/farm_g34_*.py`) | `garden.crop_rice`, `crop_cotton`, `crop_pineapple`, `crop_avocado`, `crop_eggplant`, `crop_lavender`, `crop_leeks`, `crop_asparagus` | **Yes**. Remade with their stages in the farm rework's 3b: see the 3b row |
| The Farm's postcards and pets (stage 6a1) | `postcards.py` (not a model script: run it with Blender; `postcard_kit.py`'s soft shapes, sun and sky; the places' scenes in `places/<place>.py`, outside `models/`), `pets_kit.py` (the cat, dog and bunny from `pets.json`, which `node tools/pets-json.mjs` writes from `js/world/people/pet-shapes.js`: the game's own shapes and colours) | `assets/world/sunrise/postcards/<place>_<n>_<pet>.webp` (each view three times, once with each pet painted in, 360 × 240, under 20 KB each) and `pets/<pet>.webp` (the Trips place's) | **Yes**. Pebble Bay (boats by a jetty, striped huts, a big shell, the lighthouse, a picnic, a sandcastle), Snowcap Village (deep snow among pines, chimneys smoking, a sled, the inn's fire, pink mountains at sunrise, a snowman), and stage 6a2's six: Bluebell Valley, Lantern Market (an evening place: `postcard_kit.py`'s lamps), Mossy Bridge, Windmill Hill, Coral Cove and Starry Dunes (night: the kit's stars and fill light, the pet never a silhouette); render only a place you changed (`postcards.py -- <place>`); stage 6c2: `postcards.py -- together [place]` renders each place's `TOGETHER` view with two pets (yours as on its postcard, the friend's beside it across the camera's view, the camera centred on the pair) for the 6 pairs: `together/<place>_<a>_<b>.webp` (a and b alphabetical), about 7 KB each; each view's line its docstring's; checked close up, the pet in the scene (never pasted on) |
| The Farm's souvenirs' pictures (stage 6b1) | `souvenirs.py` (not a model script: run it with Blender after `make-model.ps1 trip_souvenirs`; `postcard_kit.py`'s shapes and light, a see-through glass for the jars and bottles; `-- <place>` renders one place) | `assets/world/sunrise/souvenirs/<id>.webp` (240 × 240, see-through round it: each keepsake made small there, each decoration from its model, its collision hidden) | **Yes**. 32 pictures, 3 to 8 KB each, about 175 KB in all; each framed to fill its picture from three quarters in front |
| The Farm's souvenir decorations (stage 6b1) | `models/trip_souvenirs.py` | `garden.trip_lighthouse`, `trip_sled`, `trip_bluebell_barrow`, `trip_lantern_post`, `trip_stone_lantern`, `trip_windmill`, `trip_hammock`, `trip_telescope` (`"earned": "garden"`: locked in Build till your pet brings it home, `from` "your pet's trips to …") | **Yes**. One a place: a little lighthouse (680 triangles), a wooden sled (584), a wheelbarrow of nodding bluebells (1,376), a lantern post with four paper lanterns (890), a mossy stone lantern (828), a garden windmill (272), a striped beach hammock (380), a brass telescope (488); 2 to 4 materials each (the field's own and the island's `glow` shared); collision built in (the lanterns and the sails at head height); no far version (small props: ASSET_GUIDELINES.md 9.5) |
| The Farm's trophies (stage 7a) | `models/farm_trophies.py` | `garden.trophy_bronze`, `trophy_silver`, `trophy_gold` (`"earned": "garden"`: locked in Build till the stars claimed from the farm's achievements reach 10, 30 and 48, `from` "achievements on your farm") | **Yes**. Each its own outline: a small bronze cup on a short wooden post with a plaque (932 triangles); a silver urn with a domed lid and a green sprout on a stone plinth (1,324); a wide gold cup with a tied sheaf of wheat on a stepped plinth with a red rosette (2,850). A painted metal, a quarter shiny, so it reads solid at a picture's size; smooth loop handles (the tube's `up` square to the loop, so it never twists). Collision boxes built in; their pictures on the second sprite sheet (`trophy.bronze` …). The farm rework's stage 2d: their plinths' wood and stone (and the merchant's six farm things in `models/farm_things.py`) through `farm_kit.storybook()`: the flat farm colours on one painted picture, `farm_props_own` (grain, tiles, straw, stone; each face's picture projected from its side over its part, a soft shade), shapes and collision as they were, the metals kept; the farm things 1 material each now. |
| The Farm's field decorations (stage 7b1) | `models/farm_field_decos.py` | `garden.fielddeco_path_gravel`, `fielddeco_arch_wood`, `fielddeco_caps_acorn`, `fielddeco_border_marigold` (`tray: false`: drawn by the farm on the field, never placed) | **Yes**. At their spots in the field's own metres (the field's origin): gravel tiles on the cross of paths (528 triangles), a wooden arch over the back path's entrance, 2.4 m, on the back beds' inner corner posts (144), an acorn on each outer corner post (480), a marigold border just outside the frame with gaps for the paths (768). One material, `field_deco_own3` since 7c1 (`field_deco_own2` in 7b2, `field_deco_own` before: a new name with the new picture, so an older page never mixes them; a picture of their colours in bands, the paddock's way), so whatever is shown is one shape and one draw call. Every vertex on a bed, flat on a path, 2.1 m up or in the border strip (a Node check). The farm rework's stage 2d: `field_deco_own4`, its wood the field's honey and its gravel warm sandy earth (were cold greys). Their window pieces: `farm_sprites.py -- fielddecos` (each piece alone from the field's camera, the field held out, cropped, with its foot; it stops if a piece covers a plot's foot). |
| The Farm's field decorations, the other eight (stage 7b2) | `models/farm_field_decos.py` (the same script) | `garden.fielddeco_path_shell`, `path_brick`, `arch_wisteria`, `arch_lantern`, `caps_copper`, `caps_lantern`, `border_lavender`, `border_tulip` (`tray: false`) | **Yes**. Crushed shells (528 triangles) and red bricks in rows (308: tops only, too small to see their sides); the wooden arch hung with wisteria (576) or with three lanterns and one on each post (336); copper caps going green with an arrow pointing into the field (288) or little lanterns (192); lavender (960) and tulips with daisies (960). The lanterns' glass a second material, `field_deco_glow` (brighter at night, the lantern tree's way: one draw call more when shown). Each colour band 2 pixels inside its stripe (no neighbour's colour bleeding in). The same vertex check. |
| Lunar New Year on the farm (stage 7c1; its two crops remade in 3e2: the 3e2 row) | (was `models/farm_crops_event.py`, gone since 3e2: `models/farm_e2_lunar.py`); `models/event_things.py`; `models/farm_field_decos.py` (its fourth border); `event_banner.py` (the banner, with `postcard_kit.py`) | `garden.crop_mandarins`, `crop_plum_blossom` (`tray: false`; their pictures on the second sprite sheet); `garden.event_lantern_post` (`"earned": "garden"`, `from` "Lunar New Year on your farm": the stall's, once); `garden.fielddeco_border_redlantern` (`tray: false`); `assets/world/sunrise/event_lunar.webp` | **Yes**. A little mandarin tree, its fruit in the crown (1,264 triangles, 0.6 m), and bare plum branches in pink and white blossom (1,500, 0.55 m), one material each. The lantern post: a red wooden frame on stone feet, gold caps, two lanterns hung from its arms (880 triangles, 1.98 m; its paper `event_glow`; a collision cylinder built in). The border: the leaf strip with squat red paper lanterns and gold tops every 0.7 m, all under 0.15 m (the border strip's rule: walked through; 576 triangles). The banner (720 × 240, 11 KB): the ranch's sheep for the year of the goat, the two crops, two lantern posts with lanterns on a line, a warm sky; no lettering: `blender -b --factory-startup --python tools/blender/event_banner.py`. |
| The year's animal (stage 7f) | `models/zodiac_lanterns.py` (all twelve, their base, frame and paper shared; `ZODIAC_ONLY=pig,rat` for a few); `event_banner.py` (the twelve banners, the year's lantern in the middle; `-- old` for the first one) | `garden.event_zodiac_<animal>` (earned on the farm, from step 10 or the stall); `event_lunar_<animal>.webp` |
| Mid-Autumn (stage 7g2) | (was `models/farm_crops_event.py`, gone since 3e2: `models/farm_e2_pomelos.py`, `farm_e2_osmanthus.py`: pomelos, osmanthus); `models/mid_autumn_things.py` (the twelve rabbit lanterns, the moon lantern post; `MA_ONLY=jade,post` for a few); `models/farm_field_decos.py` (the osmanthus border, the border's fifth style); `event_banner.py -- midautumn` (its twelve banners) | `garden.crop_pomelos`, `crop_osmanthus` (`tray: false`), `garden.event_rabbit_<colour>`, `garden.event_moon_post`; `event_midautumn_<colour>.webp` |
| Mid-Autumn's premium side (stage 7g3) | (was `models/farm_crops_event.py`, gone since 3e2: `models/farm_e2_pomelos.py`, `farm_e2_osmanthus.py`: the Moonlit pomelo tree, the Moon palace osmanthus); `models/mid_autumn_things.py` (`MA_ONLY=mortar`: the jade rabbit with its mortar); `models/farm_field_decos.py` (the rabbit caps, the caps' fourth style); `models/farm_ranch2.py` (the paper moons; the alpaca's moonlight coat in its picture's second slot) | `garden.crop_moonlit_pomelo`, `crop_moon_palace_osmanthus`, `fielddeco_caps_rabbit`, `farm_paddock_deco_paper_moons` (`tray: false`), `garden.event_mortar_rabbit` |
| Lunar New Year's premium side (stage 7c2a; its two crops remade in 3e2: the 3e2 row) | (was `models/farm_crops_event.py`, gone since 3e2: `models/farm_e2_lunar_premium.py`); `models/farm_field_decos.py` (the Arch spot's fourth style); `models/event_things.py`; `animal_pics.py` with `models/farm_ranch.py` and `farm_ranch2.py` (the animals' pictures) | `garden.crop_dragon_fruit`, `crop_moon_cake_blossom` (`tray: false`; second sheet); `garden.fielddeco_arch_moongate` (`tray: false`); `garden.event_lion` (`"earned": "garden"`, `from` "Lunar New Year's premium side on your farm") | **Yes**. The dragon fruit tree: a post, the cactus's three-sided stems arching out and drooping, magenta fruit, a red paper dragon coiling up the post with its head and horns out (532 triangles, 0.54 m). Moon cake blossom: a round crown of glossy leaves with flat golden discs like moon cakes (1,080, 0.53 m). The red moon gate: red posts, a beam from 2.11 m, a round red ring with a gold knot, tassels over the beds (288; all over the path 2.1 m up or more). The lion dance lion: a big round red head with a gold brow, horn and jaw, big eyes, white fur, a red body with gold scallops on four short legs, on a stone plinth, facing the front (3,412, 0.97 m; a collision box). The animals' pictures four slots high since 7c2a (own, a coat, the merchant's look half-way up as before, a spare; materials `*_own4`): the sheep's New Year coat red with gold dots and gold hooves; the window's coat cell `animal.sheep~new_year_coat`. Stage 7c2b: `garden.farm_paddock_deco_lanterns_red` (`models/farm_ranch2.py`'s decorations): three little red paper lanterns with gold caps on a cord under the shelter's front gable, in the room's picture (168 triangles; their bottoms 0.87 m up, over every animal). |
| The farm's field, straw | `models/farm_field.py` (its beds, `farm_kit.py`'s `garden_bed`, shared with the big bed) | `garden.farm_field` (`"tray": false`, `"covers": true`: the island grows no grass or flowers under any of it; put down for you by the garden feature, marked `ref: "f"`), `garden.plot_cover` (straw on a plot not bought yet) | **Yes**. Four farm beds of 2 × 3 plots (0.8 m) with 0.8 m paths between, 4.32 × 5.92 m, each bed's frame a solid collision box (the paths walkable). The farm rework's storybook look (stage 2b): rounded planks in painted honey wood, the soil tilled in soft rows, low ridges of drier soil between the plots, one material (`farm_field_own`, a painted picture of bands times a soft vertex shade); straw a soft painted pillow with loose straws (`plot_straw_own`); 4,912 and 408 triangles |
| The farm's grade 1 crops, each with its stages (the farm rework, stage 3a1) | `models/farm_g1_roots.py` (potato, the farm's carrots, spring onions), `farm_g1_leaves.py` (cress, the farm's lettuce), `farm_g1_fruit.py` (pumpkin, strawberries), `farm_g1_flowers.py` (sunflowers, tulips); `farm_cabbage.py`, `farm_tomato.py` and `garden_growing.py`'s radish with their stages | each crop's ripe model (`garden.crop_potato`, `garden.farm_carrots`, `garden.farm_lettuce` …) and its two stage looks (`…_leafy`: young, the plant alone; `…_bloom`: growing, its buds or flowers, never the ripe produce's colour), `"tray": false` | **Yes**. Remade to the readability rules (each crop and each stage told apart at 30 px in greyscale; the produce bigger than life and the brightest part); a crop's three looks share one material and the identical soil mound (so the shared mound under it never jumps); the stages' cells on `farm_sprites_3_<n>.webp` (`farm_sprites.py -- more`, the JSON's "more" list: one sheet a crop batch); index.js's `STAGED` lists the crops that have them. **After building any crop's looks, run `node tools/share-pictures.mjs`** (the rework's final review): each young, growing and between-crops look's pictures taken out (it shares its ripe model's material by name; its registry line's `"picture"` names that model, which the game loads first; `farm_sprites.py` borrows its material for the cell); garden.mjs fails until it's run |
| The farm's grade 2 crops, each with its stages (the farm rework, stage 3a2) | `models/farm_g2_bulbs.py` (corn, onion), `farm_g2_vines.py` (watermelon, squash), `farm_g2_bushes.py` (roses, blueberries), `farm_g2_climbers.py` (beans, peas); the grapes (a special plant) in `farm_e1_vines.py` since 3e1 | `garden.crop_corn` … `crop_peas` and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As grade 1's (3a1): each crop and each stage told apart at 30 px in greyscale, one material and one picture across a crop's three looks (a Node check), no soil (the shared mound under them); their stage cells on the second stage sheet (`farm_sprites_4_<n>.webp`) |
| The farm's grade 3 and 4 crops, each with its stages (the farm rework, stage 3b) | `models/farm_g34_grains.py` (garlic, sugar cane, wheat, rice), `farm_g34_flowers.py` (lilies, lavender, cotton), `farm_g34_vines.py` (melon, cucumber, sweet potato, pineapple), `farm_g34_bushes.py` (peppers, raspberries, eggplant), `farm_g34_others.py` (avocado, leeks, asparagus); `farm_crops_3.py` and `farm_crops_7.py` deleted | the 17 crops and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As 3a's: each crop and each stage told apart at 30 px in greyscale, one material and one picture across a crop's looks, no soil (the shared mound); their stage cells on the third stage sheet (`farm_sprites_5_<n>.webp`) |
| The farm's grade 5 crops, each with its stages (the farm rework, stage 3c) | `models/farm_g5_trees_a.py` (peaches, cherries, mango), `farm_g5_trees_b.py` (pomegranate, figs, kiwi), `farm_g5_ground.py` (ginger, orchids, taro); `farm_crops_9.py` deleted | the nine crops and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As 3b's; the little trees told apart by outline even young (peach an open vase, cherry a round lollipop, mango an umbrella, pomegranate a many-stemmed shrub, fig low and wide); their stage cells on the fourth stage sheet (`farm_sprites_6_<n>.webp`) |
| The farm's grade 6 and 7 crops, each with its stages (the farm rework, stage 3d) | `models/farm_g67_tropic.py` (coconut, papaya, cocoa), `farm_g67_trees_a.py` (macadamia, lychee, starfruit), `farm_g67_trees_b.py` (coffee, olives, cherry blossom), `farm_g67_flowers.py` (peonies, lotus, saffron, moonflowers), `farm_g67_ground.py` (tea, bamboo, artichoke), `farm_g67_vines.py` (vanilla, ginseng, yam); `farm_crops_10.py` and `farm_crops_11.py` deleted | the nineteen crops and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As 3c's; each young tree its own outline, the growing buds green-tinged; the lotus in a patch of water on the mound (its bowl gone), the moonflowers without a glow, the yam on one stake; their ripe cells on the second sprite sheet, their stage cells on the fifth stage sheet (`farm_sprites_7_<n>.webp`) |
| The farm's special, precious and guard plants, each with its stages (the farm rework, stage 3e1) | `models/farm_e1_vines.py` (grapes, wishing berries), `farm_e1_glow.py` (lantern tree, honey bush), `farm_e1_ground.py` (marigolds, clover), `farm_e1_precious.py` (dusk melon, glass roses, guard berries); `farm_crops_2.py`, `farm_crops_4.py`, `farm_crops_5.py`, `farm_crops_6.py` and `farm_honey_bush.py` deleted | the nine crops, their `_leafy` and `_bloom` looks and their between-crops models (`_vine`, `_bare`), `"tray": false` | **Yes**. As 3d's, the special and precious plants still fantastical from young (the marigolds' teal fern leaves and flame pompoms, the clover's lilac-edged leaves and golden four-leaf clovers, kept under 0.15 m for its sparkles; the lantern tree a teal chandelier of curled crooks, its lanterns lit at night, its young and bare looks never lit; the honey bush's shape kept, so its bees still fit); five keep their glow picture (lantern tree, honey bush, marigolds, dusk melon, wishing berries); a special plant's first crop shows its stage looks (3e1's T3e1.1), its between-crops model after; their ripe and between-crops cells on sheet 1, their stage cells on the sixth stage sheet (`farm_sprites_8_<n>.webp`) |
| The farm's event plants, each with its stages (the farm rework, stage 3e2) | `models/farm_e2_lunar.py` (mandarins, plum blossom), `farm_e2_lunar_premium.py` (dragon fruit, moon cake blossom), `farm_e2_pomelos.py` (pomelos, moonlit pomelo), `farm_e2_osmanthus.py` (osmanthus, moon palace osmanthus); `farm_crops_event.py` deleted | the eight crops and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As 3e1's; each premium plant told apart from its ordinary twin even young and magical from young: the moonlit pomelo a deep leafy crescent moon hung with moon-blue moons (at least two seen from every side) and its jade rabbit, the moon palace osmanthus tall and silver-trunked under a small moon, the moon cake blossom's baked golden cakes under a crescent turning full, the dragon fruit's dragon on its post; the mandarins a round tree with a red ribbon, the plum blossom an upright V of twigs (never the cherry blossom's umbrella); their ripe cells on sheet 2, their stage cells on the seventh stage sheet (`farm_sprites_9_<n>.webp`) |
| The farm's travel crops, each with its stages (the farm rework, stage 3e3) | `models/farm_e3_leafy.py` (sea kale, wasabi, flax), `farm_e3_berries.py` (cloudberries, bluebells, cape gooseberry), `farm_e3_climbers.py` (passion fruit, prickly pear, travel berries); `farm_crops_8.py` and `travel_berry.py` deleted | the nine crops and their `_leafy` and `_bloom` looks, `"tray": false` | **Yes**. As 3e2's, real plants: sea kale's white flower dome over its blue-grey rosette (at least as wide as before: steps83's picture check), wasabi's fat rhizome, flax's sky-blue flowers, cloudberries' amber berries held up, bluebells nodding, cape gooseberries' papery husks, passion fruit on a fan trellis (never the grape frame) with a halved fruit at its foot, prickly pear's pads with red fruit, travel berries' magenta bunches; ripe up to 1,200 triangles (today's were made small; the travel berries 1,250, within their 1,264); their ripe cells on sheet 2, their stage cells on the eighth stage sheet (`farm_sprites_10_<n>.webp`) |
| The farm's animals remade (the farm rework, stage 4a) | `models/farm_animals_duck.py`, `farm_animals_sheep.py`, `farm_animals_cow.py`, `farm_animals_pig.py`, `farm_animals_alpaca.py` (as `farm_chicken.py`, which gained its leg marks; the old functions taken out of `farm_ranch.py` and `farm_ranch2.py`) | `garden.animal_duck`, `animal_sheep`, `animal_cow`, `animal_pig`, `animal_alpaca` (and `animal_chicken`) | **Yes**. As the chicken (stage 2b): soft rounded shapes shaded by normal, painted feathers, wool or fur, faces with eyes with a shine, ears, real legs with feet or hooves; today's colours and every look kept in its slot (the blue duck, black sheep, ginger cow, spotted pig, chocolate alpaca; the sheep's New Year coat, the alpaca's moonlight coat); one mesh, one material named as before, 1,152 to 1,190 triangles (budget 1,200, was 800); each nose at most 0.47 m from its middle, the alpaca 0.81 m tall. **Leg marks** for the legs' swing: a point attribute `_leg` (which leg, 1–4 (a bird's 1–2), and how far below its hip in metres; 0 on the body), exported with `k.finish(..., attributes=True)` (the glTF `_LEG`), each leg built apart from the body (the kit's welding). Their window cells on sheet 1 rendered again (`REMADE` named them for that run, then emptied) |
| The farm's goods and grass remade (the farm rework, stage 4c) | `models/farm_goods.py` (the six goods), `farm_grass.py` (grass and long grass with their cut looks); the old functions taken out of `farm_ranch.py` and `farm_ranch2.py` | `garden.goods_egg`, `goods_duck_egg`, `goods_wool`, `goods_milk`, `goods_truffle`, `goods_fleece` (only their sheet 1 cells and the bubbles' sheet, `farm_bubbles.webp`, built from them: drawn nowhere in 3D); `garden.crop_grass`, `crop_grass_cut`, `crop_long_grass`, `crop_long_grass_cut` | **Yes**. Storybook things, each told apart at a bubble's size: a speckled egg in a straw nest, a pale blue-green duck egg in a nest of down, a cream wool skein with a pink bow, a milk bottle with a red cap and a label, a knobbly truffle with leaves and crumbs of soil, a tan fleece bundle with a blue bow; 448 to 764 triangles, one material each (names as before). Grass a soft tuft, long grass golden with plumes (today's colours), each with its cut look (560 / 256 and 752 / 268 triangles). The bubbles' sheet within 40 KB (26 KB; a garden.mjs check) |
| The farm's storybook kit (the farm rework) | `farm_kit.py` | (helpers) | Painters (wood, soil, path, straw, roof), shapes on crop_kit's Sheet (`beam`, `surface`, `dome`), the beds (`field_picture`, `garden_bed`) and the soft mound (`mound_picture`, `soft_mound`). The farm's own cabbage and tomatoes (`models/farm_cabbage.py`, `models/farm_tomato.py`: `garden.farm_cabbage`, `garden.farm_tomato_tripod`, copies of Lantern Cove's, which keeps its own), the honey bush (`models/farm_honey_bush.py`, from `farm_crops_5.py`; both gone since 3e1: `models/farm_e1_glow.py`) and the chicken (`models/farm_chicken.py`, from `farm_ranch.py`: its picture's four slots, `chicken_own4`). Stage 2c: the paddock (`models/farm_ranch.py`, `garden.farm_paddock`) on one painted picture, `paddock_own` (rounded painted posts and rails, crumbly packed earth laid in 4 × 4 pieces, loose straw, the trough), its shelter a storybook hut (plank walls, a rounded roof of soft red tiles, a ridge cap 1.05 m up where the weathervane stands, its front open up to the roof, a little window in its side), its size and collision box as before, 3,912 triangles; the rooms and paddock decorations' shared picture (`room_own`, `farm_ranch2.py`'s `room_pic`) repainted with the same painters, its 11 bands in the same places. Stage 2c2: the paddock at either size (`paddock(name, W, D)`: `garden.farm_paddock_big`, 9.6 × 7.6 m, where the island has room: its trough and shelter at the same edge and corner, the fence the same height with a post about every 0.96 m and none in the gate's gap, 5,824 triangles, its own collision box); the room split into its pieces (`farm_paddock_leanto`, `_barn`, `_shelter2`, `room_parts`; `room1..3` still built for older pages), drawn by the game and pictured by `farm_sprites.py` each moved to its spot for the paddock's size (`paddock-places.js` `SHIFT`, written into farm_sprites.json's `paddock_layout`; the big paddock's pictures `farm_paddock_big_*.webp`, "paddock_big") |
| Raised bed, arched gate, stepping stone | `models/cove_beds.py` | `garden.bed_raised`, `garden.gate_arched` (open; `bumps` at its posts and door), `garden.gate_arched_closed`, `garden.stepping_stone` | **Yes**. Bolted plank bed with soil; plank door with strap hinges and ring latch; 2,966, 2,220 and 176 triangles |
| Pond boulders, Lily Falls | `models/cove_falls.py` | `nature.rock@cove_big` / `@cove_mid` / `@cove_small`, `nature.waterfall@waterfall_cove` (only by name) | **Yes**. Soft warm taupe boulders with olive moss caps (vertex colours); translucent strands and a bubble patch; 768 / 768 / 588 and 2,558 triangles |
| Lily Falls V4 cliff and falls | `models/cove_cliff.py` | `landmark.cliff_cove` (`raise`, `"tray": false`), `nature.waterfall@falls_column_cove` | **Yes**. Layered limestone ledges with a dark hollow, vertex-colour shading; a soft white column with mist; 9,268 and 498 triangles |
| Ruin arch (Lantern Cove) | `models/cove_ruin.py` | `landmark.ruin_arch_cove` (`bumps` at its piers, `"tray": false`) | **Yes**. Cream limestone blocks, ivy cards, moss cushions, a broken stepped side; 5,116 triangles |
| Rustic plank bench | `models/cove_bench.py` | `garden.bench_rustic` (`sit`, `"tray": false`) | **Yes**. Chunky soft planks, bronze bolts, painted grain; 2,358 triangles |
| Garden plants: lavender, rose, ornamental grass, daisy, ground cover, foxglove | `models/garden_plants.py` | `nature.plant` (each in Build on its own) and the flower beds `nature.border` | **Yes** (`kinds.plant` in `nature.js`). Leaf cards in the land's greens, flowers on painted cards in the palette's colours; 46 to 158 triangles; lit like the ground (`feel.plant.up`) |
| Pond: lily pads, water lilies, a rock waterfall | `models/pond.py` | `nature.lily` (on the water, bobbing) and `nature.waterfall` | **Yes** (`kinds.lily`, `kinds.waterfall` in `nature.js`). Pads keep their own green (`leaves_own`); the waterfall's stones come from rocks.py's stone maker; its `water_fall` material flows in the game; 60, 138 and 2 217 triangles |
| Garden pergola, stone garden wall | `models/garden_build.py` | registry `garden.pergola`, `garden.stone_wall` (Build → Outdoors) | **Yes**. Warm wood on stone footings, a climbing rose (`leaves_own`); the wall's stones from rocks.py's stone maker; 2 226 and 1 688 triangles |
| Garden table, chair, bench, climbing-rose trellis, lavender pot | `models/garden_furniture.py` | registry `garden.table`, `garden.chair`, `garden.bench`, `garden.rose_trellis`, `garden.planter` (Build → Outdoors) | **Yes**. The pergola's wood, sage cushions, terracotta; one bevel step (rounded, few triangles): 230 to 616 |
| Bushes: two leafy, a hydrangea bush, a blossom bush | `models/bushes.py` | `nature.bush` (the CC0 bushes) | **Yes**. Like the leafy trees: painted leaf-cluster cards round a shaded core; flower heads painted near-white and coloured by the game with the island's flower colours (`blooms` in the theme). 270 to 336 triangles; far off: simple soft balls |
| Pines: tall, full, and a light one for phones | `models/pines.py` | `nature.pine` (the CC0 pine on computers, cones on phones) | **Yes**. Built like the leafy trees: cards with a painted picture of needle sprays (painted by the script), in whorls. About 1,000 triangles; the phone one 390 with a smaller picture. Drawn as solid cut-outs (`feel.pine` in `nature.js`) |
| Trees: broadleaf, tall broadleaf, oak, birch, willow, cherry blossom, apple, maple, a huge old tree, a dead trunk; lighter copies for phones | `models/trees.py` | new, mixed with the two CC0 leafy trees in `nature.tree` | **Yes** (`leafy` and `leafyLite` in `nature.js`, each with how often it comes up: the old tree and the dead trunk rarely; the willow, birch, apple, cherry and old tree never pink or lilac all over). Painted bark that repeats; clusters of painted leaf cards; the cherry's flowers take the island's blossom colours, the maple keeps its red, the apple tree has apples. 916 to 3,724 triangles; phones 981 to 1,423 (no dead trunk on phones: its five materials are five draw calls in every piece); far off, pictures on crossed cards like the leafy trees |
| Jacaranda, and a lighter copy for phones | `models/jacaranda.py` | new: `nature.tree@jacaranda` (in `leafy`/`leafyLite` with weight 0: never picked at random, only put by name) | **Yes**: Build → Nature → Jacaranda, and the avenue along the Explore world's road to the Flower Garden (110, in pairs either side, the crowns meeting over the road, the petals one carpet along it). About 7 m: a short dark trunk, long limbs arching out, a wide crown of painted soft-lavender flower heads with fern-like leaves (`leaves_own`: its own colour, never tinted), fallen petals painted on cards lying under it, out to 5.5 m (`petals`). 2,247 triangles; phones 1,447; far off, its own picture in lilac |
| Logs and stumps: a mossy log, a hollow log, a fallen branch, a log pile, a stump with roots, a broken stump | `models/logs.py` | new, mixed with `forest.py`'s log and stump in `nature.log` and `nature.stump` | **Yes**: on forest floors and in Build → Nature (the same room as the log and stump). Painted bark and cut ends; 298 to 1,078 triangles |
| Rocks: a boulder, a round boulder, a mossy boulder, a slab, a cluster, pebbles, a layered crag, a cairn | `models/rocks.py` | `nature.rock` (the three CC0 rocks, no longer used) | **Yes**: everywhere rocks go (Build → Nature too); phones get the three boulders only (every kind of rock is another draw call in every piece). Big flat facets with bevelled edges (the outline of random points, wrapped tight), painted grey stone seen from the side it faces (box mapping), thick ragged moss cushions over the faces that look up. 224 to 1,625 triangles |
| Mushrooms, fallen log, tree stump, reeds | `models/forest.py` | new: `nature.mushrooms`, `nature.log`, `nature.stump`, `nature.reeds` | **Yes**: in Build → Nature, and on forest floors (reeds by lakes and rivers) in newly worked-out land |
| Pastel, an avatar | `models/avatar.py` | new: a person to be in Your look (`pastel` in `js/world/avatar.js`) | **Yes**. A chibi with a painted face, hair in 9 colours and a bow (her "hat"); four outfits in one file (sailor dress, strawberry pinafore, cosy hoodie, overalls), one shown at a time, each with a main piece in your colour. Built on the KayKit people's skeleton with her own proportions (a short slim body, long slender legs close together, narrow shoulders, short arms): the bones are moved, never turned, so she plays their moves file (`ownShape`: `fitMoves` in `avatar.js` shifts the few moves that move a bone to her joints). 7,200 to 8,200 triangles drawn, depending on the outfit (16,718 in the file, all four outfits) |
| The cottage | `models/cottage.py` | `sunrise.cottage` (code, `cottage.js`; on every island) | **Yes** (`cottageModel` in `cottage.js`; the code one if it can't load). The same footprint and door, so walking round it and going in are unchanged. Painted plaster, stone and shingles, repeated at their real size. 6,526 triangles |
| Cosy furniture: armchair, loveseat, café table and chair, bed, dresser, picnic table | `models/furniture.py` | new things in Build (`furniture.cosy_*`, `furniture.cafe_*`, `garden.picnic_table` in `registry.json`); the KayKit furniture stays | **Yes**. Cream, soft gold and pastels; 1,148 to 2,632 triangles each. Materials with the same name are shared between these files in the game, so a name always means the same colour |
| Indoor furniture: bookshelf, coffee table, floor lamp, round rug, pouf, wardrobe, bedside table, writing desk, kitchen counter, stove, bathtub | `models/furniture_home.py` | new things in Build (`furniture.cosy_bookshelf`, `furniture.pouf`… in `registry.json`; the lamp under Lights, the rug under Decorations) | **Yes**. The same colours and material names as `furniture.py`; 676 to 3,824 triangles each; the pouf is a seat |
| Village house | `models/village_house.py` (with `building_kit.py`) | new in Build → Buildings (`village.house` in `registry.json`, 7.6 tiles wide) | **Yes**. A storybook house: a tall steep front gable, half-timbering over cream plaster, the upper floor jutting out, a lower wing, a dormer, terracotta tiles, a stone chimney, an arched door under a little gabled hood, shutters and flower boxes. 11,910 triangles (small building budget 3,000 to 15,000). You walk round it, not into it |
| More village houses: a little cottage, a townhouse, a bakery, a tower house | `models/village_houses.py` (with `building_kit.py`) | new in Build → Buildings (`village.cottage`, `village.townhouse`, `village.bakery`, `village.tower_house`) | **Yes**. The same style, each its own shape and colours: white plaster and a slate roof with dormers; three jutting storeys in pink with mustard shutters; butter yellow with a striped awning over a shop window, a bread sign and a bench; a round stone tower with a pointed roof. 5,606 to 8,662 triangles |
| Fountain | `models/fountain.py` | `kit.fountain` (code, `kits.js`; also the one in the town square) | **Yes** (`kitLook` in `kits.js`; the code one if it can't load). 9,568 triangles (feature budget 3,000 to 10,000); moving water: pools, streams, foam, droplets |
| Rose arch and flower beds | `models/garden.py` | `kit.arch_roses`, `kit.bed_tulips`, `kit.bed_lavender`, `kit.bed_sunflowers`, `kit.bed_hydrangea` (code, `kits.js`; also in the town) | **Yes** (`kitLook` in `kits.js`, same as the fountain; where you can't walk still comes from the code piece). A white trellis arch with a climbing rose (leaf-picture cards, made solid cut-outs by the game; pink and cream roses), made 1.2 × bigger at the end (2.6 m tall, docs/SIZES.md), so its posts are at x = ±0.56 and the way through stays clear (the code piece's bumps in `render/kits.js` match); wooden planter boxes of tulips, lavender and sunflowers; a hydrangea bush with heads of four-petal florets. 1,724 to 7,696 triangles |
| Landmarks: windmill, gazebo, market stall, clock tower, old stone arch, banner, stone bridge | `models/landmarks.py` (with `building_kit.py`) | `sunrise.windmill` (code actor, `actors.js`), `kit.gazebo` (code, `kits.js`); new in Build: `village.market_stall`, `village.clock_tower` (Buildings), `landmark.ruin_arch`, `landmark.bridge_stone` (Outdoors), `landmark.banner` (Decorations) | **Yes**. Sizes (docs/SIZES.md): the clock tower is made 1.4 × bigger (15 m) and the market stall 1.25 × (2.9 m) at the end of their functions (`grow`); Build's windmill shows the farm's 10 m one (`farm.py`), so `landmarks.windmill()` stays 4.5 m for `farm.py` to grow. The windmill is two models: `windmill` (body) and `windmill_sails` (pivot at the hub, `HUB` in the script = `WINDMILL_HUB` in `actors.js`): the actor turns the sails. The gazebo replaces the code one through `kitLook`. The bridge is walkable: its hump and parapets are `BRIDGE` in `view.js`, the same numbers as `deck()` in the script (change both together). 806 to 6,484 triangles |
| Town Plaza: clock tower, paving, bunting, lamp post | `models/town_plaza.py` (with `building_kit.py`) | new: `kit.clock_tower`, the Explore world's Town Plaza (`blenderModels` in `kits.js`; where you can't walk and its far-off stand-in come from the code piece) | **Yes**. 6 m square, 18.1 m: a stone foot, cream plaster, stone corners, a big arched door, a clock 2.4 m across on each side, an open belfry with a bell, a tall eight-sided purple roof with a gold top. 7,108 triangles. Landmarks.py's village clock tower (15 m) is Build's. The paving (`kit.plaza_paving`): one flat disc 68 m across, its pink and cream rings of setts painted in one 1024 picture, 96 triangles. Bunting (`kit.plaza_bunting`, 8 m; `kit.plaza_bunting_long`, 15 m): 2.75 m up at its lowest, the flags' colours in one little picture (two materials). The lamp post (`kit.lamp_post`, `plaza_lamp.glb`): 2.6 m, 570 triangles, its glow lit |
| Castle | `models/castle.py` (with `building_kit.py`) | new: `kit.castle`, the Explore world's Castle Kingdom (`blenderModels` in `kits.js`; where you can't walk and its far-off stand-in come from the code piece, `kit.block_castle`'s footprint) | **Yes**. 53 × 45 m, 40 m to its flags: a cream palace (18 × 16 m, walls 20 m, a purple roof) with two front turrets and a spire; four round stone corner towers (32 m, purple cone roofs, gold tops and flags); 10 m walls with battlements round the yard; an open gate 9 m wide, 6 m high; purple banners with a gold sun. 10,308 triangles, 12 materials |
| Residential Village: two houses, the well | `models/village_lilac.py` (with `building_kit.py`) | new: `village.lilac_cottage`, `village.lilac_house` (`registry.json`, Build → Buildings too), `kit.well` (`blenderModels`) | **Yes**. village_houses.py's little cottage in the picture's colours (white or cream plaster, lavender or purple roofs, pink or sage doors), built 1.6 × bigger so its door is 1.9 m (docs/SIZES.md; the old cottage's is 1.2 m): 9.4 m wide, 9.2 m to the chimney, 5,142 triangles. The well: a round stone wall, posts, a purple roof, a bucket, 320 triangles |
| Farm Fields: windmill, barn, scarecrow, hay bale, wheat, vegetables | `models/farm.py` | the windmill (landmarks.py's built 2.2 × bigger, 10 m, `farm_windmill.glb` and its sails: `sunrise.windmill` in `actors.js` draws it, its sails turning round `FARM_SCALE` × the hub), `kit.barn`, `kit.hay_bale`, `kit.scarecrow`, `kit.wheat_patch`, `kit.veg_patch` (`blenderModels`) | **Yes**. The barn: red walls, white trim, crossed-brace doors, a hayloft door, a gambrel roof to 8.5 m, a weathervane, 672 triangles. Wheat: 6 × 6 m of painted cards (one picture), 40 triangles, golden ears. Vegetables: rows of cabbages and carrot tops, 1,116. Scarecrow 1.96 m, 752; hay bale 1.5 m, 444 |
| Lantern Cove's windmill (`farm_windmill_cove`) | `models/farm.py` (`SUNRISE_FARM_ONLY=windmill_cove` builds only it) | `sunrise.windmill_cove` in `actors.js` (Lantern Cove only, `"tray": false`), the same sails | **Yes**. The farm's windmill body with the terracotta cap its Section 12 brief asks for (`landmarks.windmill(cap=…, name=…)`: its own material names), 1,668 triangles, 10 m |
| Forest: the tree house, fairy mushrooms | `models/treehouse.py` (with `building_kit.py`) | new: `kit.treehouse`, `kit.fairy_mushrooms_red`, `kit.fairy_mushrooms_purple` (`blenderModels`) | **Yes**. The tree house goes round the giant tree's trunk (`nature.tree@ancient`, about 13 m): a round deck 9 m across, 5.5 m up, a hole for the trunk, a railing, braces, lanterns hanging under it, a plank hut with a purple roof, a door, a round window and a flag, a ladder; 2,872 triangles. The mushrooms: three each, up to 1.8 m, red or purple caps with pale spots; 1,608 triangles |
| River & Lake: stone road bridges | `models/river_bridges.py` (with `building_kit.py`) | new: `kit.river_bridge_12`, `_18`, `_24` (`blenderModels`; where you can't walk: its two walls, from the code piece) | **Yes**. Flat stone bridges for a 3 m road, 4 m wide, waist-high walls (0.9 m) with caps and a ball on a post at each end, pale stone sides, arches underneath into the water (one about every 6 m), cobbles on top at the road's level (the land lays the road flat across the river, so you walk on it). 806 to 990 triangles. Build's small humped bridge (`landmark.bridge_stone`, 6 m, 1.9 m wide) stays as it is |
| Flower Garden: pavilion, wisteria | `models/flower_garden.py` | new: `kit.garden_pavilion`, `kit.wisteria` (`blenderModels`; where you can't walk: the columns, the trunk) | **Yes**. The pavilion: 8 m across, 7.6 m, a round floor two steps up, eight slender white columns, a scalloped ring beam, an openwork dome of white ribs, a lantern and a gold top, roses climbing two columns; 5,308 triangles. The wisteria: 4.7 m, a gently twisting trunk, a flat crown mostly of purple flowers, long bunches hanging from its edge; 5,372 |
| Mountains: watchtower, waterfalls, crystals | `models/mountains.py` (with `building_kit.py`) | new: `kit.watchtower`, `kit.cliff_falls`, `kit.frozen_falls`, `kit.ice_crystals` (`blenderModels`) | **Yes**. The watchtower: log legs with cross braces, a platform 6 m up with a railing, a shingle roof, a flag, a lantern, a ladder; 11.2 m, 1,044 triangles. The cliff waterfall: one sheet 34 m tall, 8 m wide, that flows in the game (fx stream), foam and a rippling pool (fx foam, pool), stones; 706. The frozen waterfall: columns of pale blue ice, icicles, a frozen pool, chunks of ice and snow; 500. Crystals: six pale blue (one pink) glowing a little, up to 4 m; 176 |
| Beach & Harbor: lighthouse, sailboat, umbrella, sun lounger, surfboard, palm | `models/beach.py` | new: `kit.lighthouse`, `kit.sailboat` (floats: `settle` in `view.js` puts it at the sea's level, like the dock and the boat), `kit.beach_umbrella`, `kit.sun_lounger`, `kit.surfboard`, `kit.palm_tree` (`blenderModels`) | **Yes**. The lighthouse: 18.6 m, white with two red bands, a balcony with a railing, a glass lamp room that glows, a red dome, a gold top; 1,560 triangles. The sailboat: 6 m, a white hull with a blue stripe, a cream sail, a purple pennant; 490. The umbrella: pink and white stripes, 2.5 m; 124. The lounger, 288; the surfboard, 208. The palm: 7 m, a curving ringed trunk, arching fronds, coconuts; 1,304 (it doesn't sway) |
| Event Island | `models/event_island.py` | new: `kit.event_island` (`blenderModels`; its far-off stand-in from the code piece) | **Yes**. One model, its floating part 40 m up from where it stands on the sea: a lumpy rock underside narrowing to a point, a grassy top 30 m across with a stone path, a golden crescent moon (an arch) with two glowing rings round it, a small white stage, pink blossom trees, lanterns, a hot-air balloon beside it; 4,980 triangles. You can't get up to it yet |

---

## Live Blender

Claude talks to your open Blender through the **MCP for Blender** add-on
(it's already installed in Blender). It can see the scene, add and change
things, run Blender Python, take a picture of the view, and (once you tick
it in the panel) get free CC0 models, textures and skies from Poly Haven.

### Turn it on

1. Open Blender.
2. In the 3D view, press **N** to open the side panel, pick the **MCP for
   Blender** tab and press **Connect to MCP server** (port 9876). It says
   "Connected on port 9876".
3. In Claude Code (this project), the `blender` tools work while that's
   connected. The first time, Claude Code asks whether to use the
   `blender` server from `.mcp.json`: say yes. If the tools aren't there,
   restart Claude Code (or run `/mcp` to check it).
4. Tell Claude "use **Live Blender**" and what to make.

To stop: **Disconnect** in the same panel, or close Blender.

### How it's set up

- **Claude Code (this project):** `.mcp.json` in the project folder starts
  the server with `D:\uv\bin\uvx.exe mcp-for-blender` (its downloads go in
  `D:\uv\cache`). These are this computer's paths: on another computer,
  change them, or run `uvx mcp-for-blender setup` there.
- **Claude Desktop** has the same server
  (`%APPDATA%\Claude\claude_desktop_config.json`), so Live Blender works
  there too.
- **Blender:** its settings and add-ons live in
  `I:\Ryan learning\blender\UserResources` (the `BLENDER_USER_RESOURCES`
  setting). The add-on is `scripts\addons\blender_mcp.py` (MCP for
  Blender 1.8). To update the add-on and server together:
  `uvx mcp-for-blender update`.
- Blender's own official **MCP** add-on (Blender Lab, 1.0.3) is also
  installed. It's a different server; Sunrise uses MCP for Blender.

### Keeping what you made

Live Blender's work lives in Blender until it's saved. For the game,
either export it (**File → Export → glTF 2.0**, `.glb`, Y-up, into
`assets/world/sunrise/`), or ask Claude to write it down as a Model
Script, which is better.

### Careful

- Live Blender can run any Python inside Blender. Save your own `.blend`
  work before you connect.
- Every download source in the add-on starts switched off; each is a
  tick box in the same panel.
  - **Poly Haven** (models, textures, skies) is all CC0 (free, no credit
    needed): fine to tick. Add each thing used to the asset list in
    [WORLD-ASSETS.md](WORLD-ASSETS.md) like any other download.
  - **Poly Pizza:** only models marked CC0 on their own page
    (WORLD-ASSETS.md, section 2).
  - **Sketchfab** and the AI model makers (**Hyper3D**, **Hunyuan3D**,
    **Tripo**) need accounts or keys: only with the product owner's OK
    (licences vary, and some cost money).

## Collision: built into every model

Every model has its own collision, made in its script with the model (docs/COLLISION.md has the rules and the
research). The game reads only that: **nothing is worked out from how a model looks**, so a model without collision
stops nothing.

Before `finish`, one line per model:

| Model | Line | What it makes |
|---|---|---|
| Most things (furniture, fences, lamps, houses, crops, rocks) | `k.collide_parts()` | a fitted box round each part between a step (0.25 m) and your head (1.7 m), touching ones joined; parts over your head left out (you walk under) |
| Trees and pines | `k.collide_tree()` | the trunk up to your head as the game draws it (`nature.js` says how tall), near its core; the crown above, the camera's (walking ignores leaves) |
| A waterfall | `k.collide_parts(skip=("water", "fall", "foam", "mist"))` then `k.collide_water()` | its stones as boxes; its falling water a wall at any height |
| Things you walk through or over (flowers, grass, lily pads, rugs) | `k.collide_none()` | nothing (said, so building it gives no warning) |
| A shape the parts don't give (a pergola's posts and roof, a cliff in slices) | `k.collide_box(...)`, `k.collide_cylinder(...)` | by hand, with its own bottom and top |

Rules: several shapes stacked by height, never one box round it all; a little bigger than the model (5 cm); a script
that makes several models starts each with `k.empty_scene()` (or its own export calls `k.clear_collision()` after it).
A script with its own export selects with `k.export_selection(o)` so the collision goes into the file.

Models we didn't make: a downloaded one, `blender --background --python tools/blender/add_collision.py -- FILE.glb tree PART`
(check its look is unchanged); bought ones (KayKit, the potted plants), `node tools/kaykit-collision.mjs` (kept in the
registry, their files untouched).

**Checking it**, every time a model is made or changed:
1. Build it, then `node tools/collide.mjs` (the collision file and table).
2. `node tools/collide.mjs --report`: the model must not be listed (nothing of its body at your height missed, no shape
   standing where it isn't).
3. In the game: Build mode, select it: its collision is drawn over it (pink: stops you; blue: the camera's).
4. `npm run walkmap -- MAP` on a map it's on: nothing new.
