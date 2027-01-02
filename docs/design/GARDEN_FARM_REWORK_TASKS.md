# The Farm's rework: tasks

The tasks for [GARDEN_FARM_REWORK_PRD.md](GARDEN_FARM_REWORK_PRD.md). Stage 1 (the screens) in full; stages 2 to 4
written after stage 1's result, each from its own look at the code.

## How the work runs
One task at a time: read what it touches → code → its test → tick it, one line in the log. No review per task. Stops:
the end of the stage (a stage review, fixes, tests again, the Result, the product owner's sign-off, pushed), anything that
changes the PRD, a test failing twice for the same reason.

**Kept for the tests** (they click and read these): `#worldFarm`, `.farmTop`, `.farmTitle`, `.farmStats`, `.farmLevel`,
`.farmXp`, `.farmNav`, `.farmPlace[data-place]` with `aria-pressed`, `.farmBack`, `.farmDot`, `.farmTools` and its
buttons, `.farmSlant`, `.farmField`, `.farmPlot[data-plot]`, `.farmMarks`, `.farmPicker`, `.farmPanel`, `.farmOn`,
`.farmSaid`, the Field / Big bed / Ranch switch's buttons. New pieces get new class names; old ones move, never vanish.

## The board
| Stage | Tasks | Status |
|---|---|---|
| 1: the screens | T1.1 ☑ · T1.2 ☑ · T1.3 ☑ · T1.4 ☑ · T1.5 ☑ · T1.6 ☑ | ☑ (signed off 30 Dec) |
| 2a: the benchmark | T2.1 ☑ · T2.2 ☑ · T2.3 ☑ · T2.4 ☑ · T2.5 ☑ (the chicken; the hut in 2c) · T2.6 ☑ | ☑ (approved 30 Dec) |
| 2b: the benchmark into the game | T2b.1 ☑ · T2b.2 ☑ · T2b.3 ☑ · T2b.4 ☑ · T2b.5 ☑ | ☑ |
| 2c: the paddock | T2c.1 ☑ · T2c.2 ☑ · T2c.3 ☑ · T2c.4 ☑ | ☑ |
| 2c2: the paddock twice as big where it fits | T2c2.1 ☑ · T2c2.2 ☑ · T2c2.3 ☑ · T2c2.4 ☑ · T2c2.5 ☑ · T2c2.6 ☑ | ☑ |
| 2d: the rest of the field and buildings | T2d.1 ☑ · T2d.2 ☑ · T2d.3 ☑ · T2d.4 ☑ | ☑ |
| 3a1: grade 1's crops and each growing stage's own look | T3a1.1 ☑ · T3a1.2 ☑ · T3a1.3 ☑ · T3a1.4 ☑ | ☑ |
| 3a2: grade 2's crops with their stages | T3a2.1 ☑ · T3a2.2 ☑ | ☑ |
| 3b: grades 3 and 4's crops with their stages | T3b.1 ☑ · T3b.2 ☑ | ☑ |
| 3c: grade 5's crops with their stages | T3c.1 ☑ · T3c.2 ☑ | ☑ |
| 3d: grades 6 and 7's crops with their stages | T3d.1 ☑ · T3d.2 ☑ | ☑ |
| 3e1: the special, precious and guard plants with their stages | T3e1.1 ☑ · T3e1.2 ☑ · T3e1.3 ☑ | ☑ |
| 3e2: the event plants with their stages | T3e2.1 ☑ · T3e2.2 ☑ | ☑ |
| 3e3: the travel crops with their stages | T3e3.1 ☑ · T3e3.2 ☑ | ☑ |
| 4a: the animals remade | T4a.1 ☑ · T4a.2 ☑ | ☑ |
| 4b: the legs' swing | T4b.1 ☑ · T4b.2 ☑ | ☑ |
| 4c: the goods, bubbles and grass | T4c.1 ☑ · T4c.2 ☑ | ☑ |

## Stage 1: the screens (the task review taken in)

The narrow rules follow **the window's own width**, not the screen's (container queries, as `@container farm` already
does, farm.css:894), so the tests' in-page narrowing (steps84) reaches them; 568 × 320 gets its own browser size in
`tests/run.ps1` (checked that Edge opens it that small).

### T1.1 The frame and the places (the dock, the rail, More)
- **Change**: the window as three rows: the top bar; the body (the rail and the place's content side by side when the
  window is 600 px or wider and taller than 560, or on a phone on its side; the content alone on a narrow window); the
  dock (narrow windows only). `.farmNav` first in the keyboard order (as Sunrise's own `#appNav`), laid out as the rail
  or the dock. On a narrow window the dock shows Field, Shop, Friends, Tasks and More; More opens a sheet (the farm's
  cream look in both themes) with the rest as the same `.farmPlace` buttons (always in the window, each place exactly
  once, so the tests' `.click()` finds them), each with its dot; More's dot adds theirs up; More pressed and focused
  when one of its places is open. The rail: every place, an icon over a word (13 px, a long word on two lines; the
  event's own name, as UI.md says). A friend's farm: only Back to my farm (`.farmNav button` exactly 1). The content
  scrolls inside its own box. The dock above `--safe-bottom`; the sheet's pull-down never starts on it. One helper puts
  an arriving card at the top of the content area (the six places that add one after `.farmTop` use it). The Big bed
  and Ranch views, `.farmNote` and the farm from the Dashboard (outside.js) in the same frame.
- **Tests fixed first**: steps84's and steps85's width checks also check every scrolling box inside the window (the
  tools' row may scroll sideways); steps84 at 320 px; steps85 at 568 × 320.
- **Done when**: no sideways scroll on any place at 320, 360, 390 and 600 px wide, 1280 × 860, 844 × 390 and 568 × 320;
  the dock or rail as above; each place opens; More's dot; the 14 phone-size tests that click places pass unchanged.
- **Test**: steps84, steps85, steps123 (new).

### T1.2 The field first (the riskiest fits)
- **Change**: the Field place: the arriving cards (T1.1's helper), the Field / Big bed / Ranch switch as a row above the
  field, the field picture edge to edge (all its plots in view), the tools against the field's foot, then `.farmOn` /
  `.farmSaid`. The tools (up to 7): an icon over a small word (13 px) in one row that scrolls sideways when it must (at
  320 px), the held one lavender; the seed picker takes the tools' row while it's open (as the sideways layout does);
  dragging a held tool across plots as today. A phone on its side (568 × 320 and 844 × 390): a narrower rail (icons
  with words under them, 64 px), the field on the left at full height, the tools and line beside it; every plot's
  circle at least 24 px (UI.md's plot exception), checked as steps85 does at 667. The Big bed and Ranch views keep their
  own phone and sideways rules inside the content.
- **Tests fixed**: steps84's `small()` skips buttons scrolled out of view inside `.farmTools`.
- **Done when**: at 390 × 844 and 360 × 740 the field (all its plots), the tools and the dock on screen without
  scrolling; at 568 × 320 every plot's circle 24 px or more; a drag across plots plants them all.
- **Test**: steps123, steps84, steps85.

### T1.3 The top bar
- **Change**: `drawStats` and the CSS: one row: a round level badge with the XP as a ring (3:1 against the bar, the
  number inside), farm gold, gems, acorns once you have any, the guarding dog as an icon, Close. Kept for the tests:
  `.farmLevel` still says "Level N" (in the badge, for the screen reader), `.farmXp` stays the progress bar under the
  ring's look, the dog's words stay in `.farmStats` as hidden text, a friend's "Alex · level 1" exactly. The place's
  name shown under the heading in its own element, outside `.farmTitle` (which stays exactly "Your farm" / "Alex's
  farm": five tests compare it, and draw() rewrites its last text). At 320 px nothing wraps (the money shortens).
- **Done when**: one row at 320 px; the badge's spoken words; steps83, 86, 94, 104, 106 unchanged.
- **Test**: steps123; those.

### T1.4 Quieter plots
- **Change**: `drawField`'s marks: every mark element kept (the tests read them); the time inside each in its own span,
  hidden by CSS unless "Show times on plots" is on, the plot is pointed at or focused (staying while the pointer's on it;
  Escape closes it, after the picker and before the held tool), or it's the plot you're on. Kept on show always: a plot
  for sale's price, the padlock, Pick / Picked / Spotted, a gift, a problem's icon, the rare / precious / special signs.
  Ripe: the word "Ripe" kept in the mark's text for the tests and screen readers, shown as a small gold star shape (own
  shape, not colour alone) with a soft glow (still with calm motion). **Kept and tested, not built**: the line under the
  field already says what's next (`G.nextUp`: "ripe in …", "Ripe now: …"); a held tool already shows the plot as the
  finger goes down and acts on lift (`dragStart` / `dragEnd`). The setting "Show times on plots": a switch in More's
  sheet and at the rail's foot, saved on the device (`sunrise-farm-times`, off to start; it's your own setting, set on
  your farm).
- **Done when**: a full field shows no time until a plot is pointed at or focused; the kept marks there; the setting
  shows them all and is kept; steps83, 86, 92, 95 pass unchanged (their marks and times still in the elements).
- **Test**: steps123; those.

### T1.5 The other places in the frame
- **Change**: panels.js, ranch-window.js, trips-window.js, event-window.js, tester-window.js: each in the content area
  (no width of its own past it); the Shop's and the Crop book's grids as many across as fit.
- **Done when**: each place and Shop tab at 320 px with no sideways scroll, inside any scrolling box too.
- **Test**: steps84.

### T1.6 The stage's checks and docs
- **Change**: `tests/pages/steps123.js` (narrow: the dock, More's sheet, its dot, the top bar at 320, the field, tools
  and dock without scrolling, quiet plots, the setting kept; wide: the rail); UI.md's farm section (the dock, rail, More,
  top bar, quiet plots; the event's name on its button kept); TESTING.md; the PRD's Result.
- **Done when**: steps123 and every farm page test pass; `npm run check`; screenshots at 390 × 844 (the window narrowed
  in the page), 1280 × 860 and 844 × 390 (the browser's own size) looked at by me. **Stop**: the stage review, fixes,
  the Result, the product owner's sign-off.

## Stage 2a: the benchmark (the PRD's R7: the product owner approves the look before anything else is remade)

The scripts today: the field `tools/blender/models/farm_field.py`; the shared mound and the seed mound
`garden_growing.py` (`farm_mound`, `plant_mound`) with the radish (`crop_radish`); the cabbage
`cove_crops_leafy.py`, the tomatoes `cove_crops_vine.py` (Lantern Cove's painted crops, used by the farm); the honey
bush `farm_crops_5.py`; the chicken and the paddock's shelter `farm_ranch.py`; the cells and the slanted field picture
`tools/blender/farm_sprites.py` (its camera `FIELD_VIEW` matched by `grow.js`, checked by `tests/node/garden.mjs`).
Old models kept beside the new ones until the product owner's yes (`…_v1` copies in the scratchpad, never shipped
twice).

**The task review (30 December 2026), taken in:** the benchmark is built into the scratchpad and shown to the product owner
in pictures and screenshots (the screenshot page given the new models), never pushed before the yes (main goes live). The
field picture keeps its 0.3 m of grass round the field (the border decorations stand in it; cropping it all would make
the plots only about 10 % bigger): so the plots stay as they are (the 568 × 320 circle is answered in stage 2b, if the
product owner wants it). The posts keep their size and tops (0.1 m, 0.27 m: the caps and arches on sale stand on them),
no caps of their own; the hut waits for stage 2b (the weathervane and lanterns sit on its ridge and gable). New
painted materials get new names (`farm_field_own`, `farm_mound_own`: the game shares a material by name; the crops' own
soil keeps `garden_soil_own`, which draw.js looks for). The cabbage and tomatoes are Lantern Cove's: the farm gets its
own copies (new ids), so Lantern Cove stays as it is. The picture script redoes every cell at once and sheet 1 is full:
the benchmark's cells are made in the scratchpad; the sheets move to WebP before stage 2b. The field has no paths today:
none added (a new walkable surface). The chicken already has its face, wings and feet: what changes is its shape (rounder,
softer, less faceted) and its painted feathers, its picture's four slots, `chicken_own4` and its size kept.

### T2.1 The farm's storybook materials
- **Change**: shared helpers (in `crop_kit.py` or a new `tools/blender/farm_kit.py`): painted wood (grain along the plank,
  worn lighter edges, a darker under-side), tilled soil (crumbly, darker furrows, lighter clods), straw, path earth with
  small stones; the colours from SUNRISE_NATURE_ART's palette (earth brown, warm beige, olive and meadow greens; no
  over-bright green, nothing flat). One small atlas per family, as the field decorations already share one.
- **Done when**: a test render of a plank, a patch of soil and a patch of path looks painted, not flat, in Blender and in
  the game's light (a model in the game, looked at once at the end).

### T2.2 The field and its picture
- **Change**: `farm_field.py`: the beds' planks with the painted wood (rounded, slightly uneven), chunkier posts with
  caps, the soil tilled in soft rows; the paths packed earth with a few stones; the straw cover restyled. Its plots, beds,
  sizes and collision exactly as now. `farm_sprites.py`: the slanted field picture made again from it with less empty
  grass round the beds (the field fills more of its picture), `FIELD_VIEW` and `grow.js` updated together.
- **Done when**: `node tests/node/garden.mjs` (the camera numbers agree), steps84/85/124 (every plot's soil pressed
  where it is; the plots' circles: 568 × 320's now 24 px or more), the plots exactly where they were in 3D.

### T2.3 The shared mound as soft tilled soil
- **Change**: `farm_mound` and `plant_mound` (the seed stage) remade: a low, soft, crumbly mound of the tilled soil (no
  hard lump), sized and placed as now (the shared mound's rules in draw.js unchanged).
- **Done when**: on the field in 3D and in every crop's cell, plants sit on soft soil; empty, sown and growing plots look
  different.

### T2.4 Three crops and a special plant
- **Change**: radish (root), cabbage (leafy), tomatoes (climbing) remade or reworked to the PRD's readability rules (a
  silhouette told apart at 30 px in greyscale; produce bigger than life, the brightest part; leaves in a narrow
  light-to-dark range; each stage a different silhouette, ripe the only one showing the produce's colour); the honey
  bush as a storybook plant that still looks fantastical (its gold and bees). Budgets as now; one palette a family.
- **Done when**: their cells at 30 px in colour and greyscale, side by side with today's, read clearly; triangles and
  materials within ASSET_GUIDELINES.

### T2.5 The chicken and the hut
- **Change**: the chicken: a rounded, plump body, a proper head with a face (eyes, beak, comb), wings, legs with feet,
  small and cute as now, its rare look kept; the paddock's shelter as a storybook hut (painted planks, a rounded roof
  with soft tiles or thatch, a little door and window), its collision as now.
- **Done when**: side by side with today's, in Blender and in their cells; budgets.

### T2.6 The benchmark for the product owner
- **Change**: one sheet (old and new side by side): the field and its picture, the three crops and the special plant
  (cells at 30 px, colour and greyscale, and close up), the chicken and the hut; a full field of 22 different crops in 3D
  measured for a phone's draw calls; the farm window and the island in the game with the new field (a screenshot each).
- **Done when**: looked at by me, sent to the product owner. **Stop**: the product owner approves the look (or says what
  to change) before stage 2b (the rest of the field and buildings).

## Stage 2b: the benchmark into the game (the product owner approved its look, 30 December 2026)

The approved models move from the bench scripts (`farm_bench*.py`, built into the scratchpad) into the farm's own
scripts and files, and the pictures are made again from them. Their looks exactly as approved. The crops and the chicken
belong to stages 3 and 4 but are done and approved: they ship now (stage 3's batches and stage 4 then skip them).

### T2b.1 The sheets as WebP
- **Change**: `farm_sprites.py` writes sheet 1 (`farm_sprites_<n>.webp`, its name in the JSON as `"file"`, as sheet 2
  and the field decorations already are), sheet 2 and the field decorations' sheet as WebP with their see-through edges
  (lossy, high quality: the cells looked at close up against the PNG's); the old files tidied by `tidy_sheets` (the one
  replaced kept for a page already open). `context.js` reads sheet 1's name from the JSON (`farm_sprites.png` if there's
  none). `before()` (the animals' "same as before" check) reads the sheet the JSON names (the PNG if none) and fails if a
  sheet is named but can't be read (never quietly comparing nothing). The checks that know the old names take both
  endings: `tests/node/garden.mjs` (the sizes at :368 and :1341: each sheet within 300 KB, or sheet 1 within its 400 if WebP can't reach it; the leftovers at :1332), steps83
  (:81, :120, :670), steps88 (:240), `tidy_sheets`' patterns (farm_sprites.py :926, :1067).
- **Done when**: every cell, the bubbles and the field decorations show in the farm window as before; garden.mjs.

### T2b.2 The field, the mounds and the radish
- **Change**: `farm_field.py` builds the bench's field (`farm_field_own`, every size, plot and collision box as now) and a
  painted straw cover (`plot_cover`: `farm_kit`'s straw, one material); `garden_growing.py` builds the bench's
  `farm_mound`, `plant_mound` and `crop_radish`. The field's painter and bed builder go into `farm_kit.py` (the big bed
  shares them: T2b.4). `farm_sprites.py` finds a bed's soil by where it is (its height and facing up), not by the old
  material's name (`render_field`: faces lying flat at the soil's height inside each bed); `till()` deleted (the soil is
  painted tilled; on the one-material field it would furrow the wood). The sprout (`plant_sprout`, every crop's sprout
  cell) stands on the new soil too: its own mound in the new soil, as the seed's. Each bench script deleted as its
  contents move. The field's picture keeps its grass round it, as approved (the plots at 568 × 320 stay about 21 px: a
  question for the product owner at the stage's end, with the PRD's difference recorded).
- **Done when**: `node tests/node/garden.mjs` (the camera numbers and the corner plots agree); `node tools/collide.mjs`
  (writes the hashes) then `--report`; myLand's walk map; the field 5.92 m deep (±5 mm: World scales it to the registry's
  `w` by its longest side); the plots exactly where they were; a plot with better soil (its tint 1.2 cm over the soil)
  looked at in 3D.

### T2b.3 The farm's own cabbage and tomatoes, the honey bush, the chicken
- **Change**: the cabbage and the tomatoes as the farm's own (`garden.farm_cabbage`, `garden.farm_tomato_tripod`: their
  scripts beside the farm's crops, their registry lines and collision; `index.js`'s MODELS and `farm_sprites.py`'s CELLS
  point at them); Lantern Cove keeps `crop_cabbage` and `crop_tomato_tripod` as they are. The honey bush and its bare
  bush into `farm_crops_5.py`; the chicken into `farm_ranch.py` (four slots, `chicken_own4`, its size kept, the rare
  look's slot as approved). `farm_sprites.py`'s "same as before" check knows the chicken was remade on purpose (a list of
  remade animals, each named). steps83's tomato check (:720) takes the new id; its "over a gap in the tomato" pick
  (:751 on) checked against the fuller new tomato. Only ripe models were benched: stage 3 still gives these crops R9's
  stage shapes.
- **Done when**: steps83 (a full field of every kind and stage within a phone's draw calls); the cells in the farm window;
  Lantern Cove's garden unchanged.

### T2b.4 The big bed
- **Change**: `farm_giant.py`'s `farm_bigbed` built with the field's bed (the same painted picture and material, so the
  game shares them; its size, 0.3 m height, soil at 0.26 m and its collision as now); its slanted picture made again.
- **Done when**: the giants stand on its soil in 3D and in its picture; collision as before.

### T2b.5 The stage's checks and docs
- **Change**: the pictures made again (`farm_sprites.py`, then `-- sheet2` and `-- fielddecos`); BLENDER.md's farm rows;
  the PRD's Result.
- **Done when**: garden.mjs; steps83, 84, 85, 124 and the farm's 3D page tests the field touches; `npm run check`; the
  farm window and the island looked at by me. **Stop**: the stage review, fixes, pushed.

## Stage 2c: the paddock

### T2c.1 The paddock's painted picture (changed when 2c began, from its code)
- **Change**: the paddock is built on crop_kit's Sheet like the field (`paddock_own`: one painted picture of bands from
  farm_kit's painters: honey wood, dark wood, packed earth, straw, soft red roof tiles, a dark window; one material, so
  one draw call instead of five), its posts and rails `fk.beam`s (rounded, a little uneven). The rooms' and decorations'
  shared picture (`room_own`, its 11 bands in the same order and places) repainted with the same painters. The general
  storybook pass (`fk.storybook`) moves to 2d, where the Build things and trophies need it (the paddock and rooms are
  remade outright).
- **Done when**: a rail, the roof and the earth look painted in a test render; the paddock one material.

### T2c.2 The paddock and its shelter as a storybook hut
- **Change**: `farm_ranch.py`'s paddock on its painted picture (T2c.1); `farm_ranch2.py`'s rooms 1 to 3 and the eight
  decorations share their own painted picture (`room_own`, one merged shape in World): `room_pic()` repainted in the
  storybook style (its layout kept, so its name too); the
  shelter remade as a storybook hut (painted planks, a rounded roof of soft tiles, a little door and window), the
  weathervane's and lanterns' places on its ridge and gable kept (they sit there); rails a little rounded. Sizes and the
  paddock's collision box as now.
- **Done when**: side by side with today's; collision report; the hay's floor where `farm_sprites.py` expects it.

### T2c.3 The paddock's decorations and pictures
- **Change**: the eight paddock decorations (sharing the rooms' repainted picture: every one looked at) on the new
  paddock (their colours moved to the palette where they clash); the paddock's pictures (full, half, none, rooms, decorations) made again.
- **Done when**: each decoration in its place on the new hut and paddock, in 3D and in the window.

### T2c.4 The stage's checks
- **Done when**: the ranch's page tests, steps83's draw calls, `npm run check`, collide report; looked at by me.
  **Stop**: the stage review, fixes, pushed.

## Stage 2c2: the paddock twice as big where it fits (the product owner's go, 31 December 2026: no more animals; ask before moving)

The plan: the PRD's "Stage 2c2". The layout (its one source): each thing in the paddock belongs to a corner or edge, and in
the big paddock (9.6 × 7.6 m) it moves out with it by half the difference (2.4 m along, 1.9 m across), never stretched:
written as (u, v) in the paddock's walking metres (paddock-places.js: u along, v across, the gate at +v, so back is
−v; Blender's y is −v): the trough and its hay left (−2.4, 0); the shelter, the lean-to, the weathervane and the lanterns
back right (+2.4, −1.9); the hay barn back left (−2.4, −1.9); the second shelter front right (+2.4, +1.9); the flower box
(+0.48, +1.9: half a post along, between the 0.96 and 1.92 posts); the water tub right (+2.4, 0); the bench and the
bunting front left (−2.4, +1.9); the paper moons front right (+2.4, +1.9); the scarecrow back (0, −1.9). The gate stays in
the front's middle with no post in its gap; the fence the same height, a post about every 0.96 m (the bunting's posts
fall on them). The big model: budget 6,000 triangles, 28 straw clumps (the small one's density), its floor in 8 × 8.

### T2c2.1 The models
- **Change**: `farm_ranch.py`'s paddock built at either size (`farm_paddock` 4.8 × 3.8 as now; `farm_paddock_big` 9.6 ×
  7.6: its trough and shelter moved out as above, its own collision box over it to 1.7 m, one material); `farm_ranch2.py`'s
  room split into its three pieces (`farm_paddock_leanto`, `farm_paddock_barn`, `farm_paddock_shelter2`: the same shapes
  at the small paddock's spots, `room_own`), the old `farm_paddock_room1..3` kept for pages from before; the
  registry's lines (the big one `w` 9.6) and collision.
- **Done when**: built within budgets; `node tools/collide.mjs` then `--report`; the small paddock's box as before.

### T2c2.2 The layout and the 3D
- **Change**: `paddock-places.js` gets the layout: `PADDOCK_SIZES` (small, big: the model, w, d), `SHIFT[size][piece]`
  (the offsets above), `ROOM_PIECES` by step, and `HUTS`/`RESTS`/`KEEP_OUT` taking the size (each spot moved by its
  piece's offset). `ranch.js`: either id is the paddock (`isPaddock`, `entry`, `anywhere`, `paddockModels` from the farm's
  `big`); the paddock's box measured per model (again when the id changes); the hay and each room piece and decoration
  drawn moved by its offset (merged as now: `mergeTemplates` with each template's parts moved); the size passed where
  `G.RANCH.paddock` is used today; an extra small `ref:"r"` paddock removed when a big one is there. `index.js`: Build's
  `isFarmBed` and the early fetch take both. The size in every cache's signature (the merged room's, the hay's, the
  keep-outs'), and the paddock's box, frame and merged room let go when the id changes. `mergeTemplates` takes an
  optional move for each template (its parts and box moved; the field decorations pass none). The hay: its offset turned
  by the paddock's turn and scaled by its frame, as the frame's own middle is (no big hay model: the PRD's dropped).
- **Done when**: on a big paddock the herd wanders the whole of it, rests in the shelters, keeps out of the trough and
  huts; the ranch's draw calls as now (steps96/97/99).

### T2c2.3 Putting it down, growing it, asking
- **Change**: `ranch.js`: a new paddock goes down big where `findFieldSpot` finds room for 9.6 × 7.6 (the paddock held
  out of the island's things), else small. A small one, when you're home and not building: the big one where it stands
  if it fits there (only nature moved aside): the same middle and turn, the small one removed and the big one added (the
  small one put back if that fails), you and Build's animals' homes moved clear as when it's put down; else, if a big one fits elsewhere beside the field, the
  Ranch view asks once ("Your paddock can be twice as big beside your field: move it there?" Move it / Keep it here), a
  "Keep it here" remembered on the device (`sunrise-paddock-keep`), with a small "Make it twice as big" on the Ranch
  view's paddock line after it; no room anywhere: not looked for again this visit. Moving: as putting it down (you moved
  out of its way, Build's animals' homes moved clear). The question only in World, at home (never the Dashboard's
  window); "Keep it here" is kept on the device (another device asks once more). The farm's `big` set (T2c2.4) when the
  island's paddock and it disagree, at home, at most once a visit; an older server (no `big`, no call) changes nothing.
- **Done when**: a new paddock on a roomy island is big, on the starter island small; a small one grows in place, or is
  asked about and moved, or kept; steps96.

### T2c2.4 Saved with the farm (done first: T2c2.2 and T2c2.3 read and set it)
- **Change**: update 90: `farm_farms.paddock_big boolean not null default false`; `farm_ranch_json` (a copy of the
  latest) with `big`; `farm_paddock_size(req text, big boolean)` (yours, with a paddock: sets it); setup.sql;
  `node tools/migrations.mjs`. `server.js` `farmPaddockSize(big)`; `fake.js` the same (`big` in `ranchJson`, a
  `paddockSizeOff` switch for before update 90); the refusal's words passed through to the page ("Get the paddock
  first…"). The Shop's paddock line: "twice as big where your island has room".
- **Done when**: `node tests/sql/garden.mjs` (set, read back, refused without a paddock); garden.mjs's update checks.

### T2c2.5 The Ranch view's pictures
- **Change**: `farm_sprites.py` renders both sizes from the same layout (the table it used written into
  farm_sprites.json and compared with paddock-places.js by garden.mjs; Blender's y = −v): `paddock` as now and
  `paddock_big` (its own camera framing, the files, the rooms by step from the pieces moved, the decorations moved and
  their boxes, the "hidden by a hut" check with the big room); `context.js` picks the farm shown's (`ranch.big`); a
  friend's farm by theirs.
- **Done when**: the Ranch view shows each size with its room and decorations laid right (looked at by me); steps97/99.

### T2c2.6 Checks and docs
- **Change**: garden.mjs: the decorations', huts' and rests' spots against the built boxes for both sizes; the placing
  test for the big size on the default home island (makePersonalLand with no island plan: what players have) and the
  meadows (fits), and the starter pieces alone (no room: small there); steps96 (the page tests' home is the default
  island: a big one put down; a small one there grown in place; asked and moved); BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, tests/sql, steps96/97/99, `npm run check`, the walk map, collision report. **Stop**: the stage
  review, fixes, pushed (the version stamp 2027-09-30).

**Its task review (31 December 2026):** no Blocker, 6 Major, 7 Minor, all taken in: no post in the gate's gap and the
flower box moved half a post (one stood through it); the offsets' signs written down; growing in place a remove, add and
put back, you moved clear; the size in the caches and the box measured again; who gets it: the review found every home
is the default island (no island plan), and the PRD's "no room on the starter island" had been measured on its pieces
alone: measured again on the real default island, the big one fits beside the field (7 to 10 m off, with the big bed
before it), so nearly everyone gets it and the page tests reach it. Also: the hay moved, not a model; `mergeTemplates`'s
move optional; the database first; an older server and the fake; the pictures' own framing and table in the JSON; the
big model's budget; the question only in World; old pages (an old page in Build can still delete a big paddock or put down
a small one: the new page removes the small one; nature it moved aside stays moved).

## Stage 2d: the rest of the field and buildings

### T2d.1 The farm things for Build and the trophies
- **Change**: `farm_things.py`'s six and `farm_trophies.py`'s three through the storybook pass (the trophies' metals
  kept as painted metal, their sprout, wheat and ribbon kept; each trophy 2 to 4 materials, garden.mjs :1181); their
  pictures made again (the `ware.*` cells on sheet 1: `farm_sprites.py`; the `trophy.*` cells on sheet 2: `-- sheet2`).
- **Done when**: side by side with today's; collision unchanged; looked at in Build.

### T2d.2 The giants
- **Change**: the three giant crops and their piles looked at on the new big bed; their colours moved to the palette where
  they clash (their own painted pictures kept); their slanted pictures made again.
- **Done when**: on the big bed in 3D and its picture, they read as before.

### T2d.3 The field decorations
- **Change**: the four field decorations looked at on the new field (the acorn caps on the same posts, the arch on the
  same posts, the gravel on the paths, the border just outside the frame: the tests' vertex checks); colours to the
  palette where they clash; their sheet made again.
- **Done when**: garden.mjs's decoration checks; in 3D and in the window.

### T2d.4 Stage 2's close
- **Done when**: the farm's page tests the stage touched; `npm run check`; the PRD's Result for stage 2. **Stop**: the
  stage review, fixes, pushed.

## Stage 2b–2d task review (30 December 2026)

A fresh reviewer: no Blocker, 6 Major, 7 Minor, all taken in: the page tests that know the PNG sheets' names (steps83,
steps88) and both size checks; steps83's tomato id and its gap pick; `before()` reading the named sheet (else the
chicken's check compares nothing); the rooms and paddock decorations share `room_own` (repainted, not the pass); the
sprout's own old mound; the grass round the field (kept as approved, the question at 2b's end); `till()` deleted; the
plain `collide.mjs` run before its report; the field's 5.92 m; better soil's tint; the trophies' and wares' pictures
named; each bench script deleted as it moves. Recorded as differences from the PRD (in its Result): the hut is shown in
2c's look check, not the benchmark; R8's "rounded storybook shapes" for the Build things and trophies is the painted
pass with their shapes kept (the hut and the field reshaped).

## Stage 3a1: grade 1's crops, and each growing stage's own look (PRD R9, R11)

The PRD's 3a (grades 1 and 2: 18 crops left after the benchmark's three) is split in two: 3a1 grade 1 and the machinery,
3a2 grade 2. Today a crop's young and growing stages are its ripe model smaller (55 % and 80 %), produce and all. R9: each
stage its own silhouette (sprout, leafy, flowering, ripe), only ripe showing the produce's colour; the product owner
chose the whole of it (31 December 2026): **young the leafy plant, growing its buds or flowers, ripe the produce**.

### T3a1.1 Each stage's own look (the machinery, proved on the radish)
- **Change**: a crop may have a leafy model (`<model>_leafy`: leaves and stems, no produce) for young and a budding one
  (`<model>_bloom`: the leafy plant with its buds or flowers, never the ripe produce's colour) for growing, with their
  cells (`<crop>:leafy`, `<crop>:bloom`). Which look is drawn, in order: a special plant's between-crops model and `bare`
  first crop as today; then for young the leafy, for growing the bloom; a crop that crops again shows between harvests
  what it shows today (its ripe model small, its ripe picture: steps88's check kept); a crop without them as today (the
  ripe model smaller). Each leafy and bloom model keeps its crop's own `garden_soil_own` mound box (so the shared mound
  under it is the ripe one's size, never jumping at ripe). `index.js` (modelOf), `farm.js` (`pictureOf`, `paint`: as
  `:vine`, sized by SIZE as now; the ripe picture smaller when a stage's cell isn't there). The stages' cells on sheets of
  their own, a list (`farm_sprites.json` "more": one sheet a crop batch, `farm_sprites_3_<n>.webp` the first; `-- more`
  renders them; `main()` and `sheet2()` keep it); `context.js` loads each with its metres, feet and boxes merged (as sheet
  2), and asks for it ahead (`picturesAhead`). The early fetch takes them (it uses `modelOf`). The radish's leafy and bloom
  models built here to prove it.
- **Done when**: garden.mjs (every stage cell's model registered and there; each sheet within 300 KB); a young and a growing
  radish show their looks in 3D and in the window.

### T3a1.2 Grade 1's crops remade, with their stages
- **Change**: potato, cress, carrot, sunflowers, spring onions, pumpkin, lettuce, strawberries and tulips remade to R9
  (each stage's silhouette told apart from the next, and the crop from the others, at 30 px in greyscale; the produce
  bigger than life, the brightest and most coloured part; leaves in a narrow light-to-dark range, the soil darker; the
  benchmark's Storybook look), each with its leafy and bloom models; the benchmark's cabbage and tomatoes get theirs. The
  scripts by family, new files (`farm_g1_*.py`), each crop's old function taken out of `garden_growing.py` as it moves;
  carrots and lettuce the farm's own (`garden.farm_carrots`, `garden.farm_lettuce`; Lantern Cove keeps its own), the
  others their ids. Budgets: a ripe model its crop's today or the benchmark's; a leafy or bloom model at most its ripe
  one's triangles; one material each plus its own soil. Their registry lines (`"tray": false`), collision
  (`node tools/collide.mjs` then `--report`), the version stamp. Built with helpers in parallel (one family each); every
  model looked at by me beside today's.
- **Done when**: each crop's leafy, bloom and ripe cells at 30 px in colour and greyscale beside today's, each told apart;
  budgets; garden.mjs's model checks.

### T3a1.3 A full field's cost
- **Change**: steps83's field of every kind and stage (the worst case: 24 plots, at most 24 models) measured again within
  its allowance (35 draws, 80k triangles more than an empty field); its model count check (:622) and its mound list
  (:629: the farm's cabbage, tomatoes, carrots and lettuce too) updated.
- **Done when**: steps83.

### T3a1.4 Checks and docs
- **Change**: garden.mjs (stage cells and models, the sheets), BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, steps83/84/88/124, `npm run check`; the window and island looked at by me. **Stop**: the stage
  review, fixes, pushed (stamp bumped).

**Its task review (31 December 2026):** no Blocker, 6 Major, 6 Minor, taken in: the shared mound under the new looks (each
keeps its crop's soil box); the order of between, bare and the stages (steps88); steps83's count and mound list; a sheet 1
run keeping the new sheets; registry lines and collision; R9's flowering stage (the product owner: leafy and bloom both).
Also: the machinery proved on the radish; the stage models' budgets; the sheets a list (about 90 crops × 2 cells: one
sheet a batch), merged and asked ahead; "told apart" said plainly.

## Stage 3a2: grade 2's crops, each with its stages (as 3a1)

The machinery is 3a1's (STAGED, the leafy and bloom models, the stages' sheets); this is the crops. Grade 2's are
`farm_crops_2.py`'s (made without a mound: the shared one goes under them, `onMound`), farm-only (their ids kept).

### T3a2.1 Grade 2's crops remade, with their stages
- **Change**: corn, roses, watermelon, squash, onion, blueberries, beans and peas remade to R9 as 3a1's were (each
  crop and each stage told apart at 30 px in greyscale; the produce bigger than life, the brightest part; leaves in a
  narrow range; the benchmark's look), each with its leafy and bloom models (corn: leafy a young stalk, bloom tasselled
  with green cobs; roses: leaves, then closed buds; watermelon and squash: a vine, then flowers and a small green fruit;
  onion: thin blades, then taller with the bulb just pale; blueberries: a leafy bush, then white bell flowers and green
  berries; beans and peas on their supports: low vine, then flowers and flat green pods). The grapes are a special plant
  (their bare vine already shows while young and growing): they go with the special plants in 3e. Each crop's three
  looks share its material's name and one picture (the game shares a material by name). New scripts by
  family (`farm_g2_*.py`), each crop's old function taken out of `farm_crops_2.py` as it moves. Budgets: a ripe model its
  today's (corn 1,600, roses 1,800, watermelon 1,600, squash 1,800, onion 1,600, blueberries 1,600, beans 2,400, peas 2,400,
  each stage model at most its ripe's; one material each, no soil (the shared mound). Registry lines, collision,
  `STAGED`, `MORE`'s second batch (`farm_sprites_4_<n>.webp`), sheet 1 rendered again (their ripe cells; its 400 KB
  checked), the version stamp. Built with helpers in parallel, every model looked at by me beside today's.
- **Done when**: each crop's three cells at 30 px in colour and greyscale, each told apart; garden.mjs (now also: each
  stage model's materials its ripe one's, its triangles at most the ripe one's).

**Its task review (31 December 2026):** 1 Blocker (the grapes, a special plant, would never show their stages: to 3e), 2
Major (one material and picture across a crop's looks, checked; sheet 1 rendered again), 5 Minor taken in (steps83's
field has no grade 2 crop: said; the budgets checked by garden.mjs; `more()` renders every batch: accepted; a Change line).

### T3a2.2 Checks and docs
- **Change**: garden.mjs's stage checks (materials, triangles), BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, steps83 (its full field holds grades 4 to 6 and the tomatoes' stages: unchanged, run for the
  ripe cells and draw calls), steps88 (unchanged: the grapes' vine), `npm run check`; the window and island looked at by me; BLENDER.md, the PRD's Result. **Stop**: the
  stage review, fixes, pushed.

## Stage 3b: grades 3 and 4's crops, each with its stages (as 3a1 and 3a2)

The machinery and checks are 3a1's and 3a2's. Grade 3's nine are `farm_crops_3.py`'s, grade 4's eight `farm_crops_7.py`'s;
all farm-only (ids kept), made without a mound (the shared one under them), none cropping again, none a special plant.

### T3b.1 Grades 3 and 4's crops remade, with their stages
- **Change**: garlic, lilies, melon, sugar cane, peppers, raspberries, cucumber, wheat, sweet potato (grade 3) and rice,
  cotton, pineapple, avocado, eggplant, lavender, leeks, asparagus (grade 4) remade to R9 as before (each crop and each
  stage told apart at 30 px in greyscale; the produce bigger than life, the brightest part; leaves in a narrow range;
  young the leafy plant, growing its buds or flowers and never the produce's ripe colour, ripe the produce), each crop's
  three looks one material (today's name) and one picture. Each look: garlic (thin flat blades; taller blades with a
  curled scape; fat white bulbs showing), lilies (strap leaves; tall stems with long green buds; open trumpet flowers),
  melon (a short vine; flowers and a small striped green fruit; a big netted golden melon), sugar cane (a low clump of
  blades; tall green canes; tall jointed canes turned gold-banded, the brightest part), peppers (a small bush; white
  flowers and small green peppers; big glossy red and yellow peppers), raspberries (leafy canes; white flowers and green
  berries; red berries), cucumber (a low vine; yellow flowers and small pale fruit; long green cucumbers, glossy, the
  brightest green), wheat (a green tuft; tall green ears; golden ears), sweet potato (a heart-leaf vine; the vine with
  lilac flowers; plump rose-red tubers showing), rice (a green tuft in water-dark soil; tall green panicles; drooping golden
  panicles), cotton (a small bush; cream flowers; white fluffy bolls), pineapple (a spiky rosette; the rosette with a
  small pink-red flower head; a big golden pineapple with its crown), avocado (a small tree; tiny yellow-green blossoms;
  big dark-green-purple fruit hanging), eggplant (a bush; lilac flowers and small pale fruit; big glossy purple eggplants),
  lavender (a grey-green mound; spikes in green bud; purple spikes, the brightest part), leeks (thin blades; thicker
  fans; tall fans with thick white shanks), asparagus (bare soil with a few tips; spears coming up green; a fan of thick
  spears with purple tips, never feathery fronds like the carrots'). New scripts by family (`farm_g34_*.py`), the old functions
  taken out of `farm_crops_3.py` and `farm_crops_7.py` as they move (each file then empty: deleted, BLENDER.md's rows
  updated; their mentions in other scripts' notes reworded as history). Budgets: a ripe model its today's (garlic, melon
  and sweet potato 1,600; cucumber and avocado 2,400; asparagus 1,200; the rest 2,000), each stage model at most its
  ripe's; each model one mesh, one material (asparagus not see-through, as today's), no soil. Registry lines, collision, `STAGED`, `MORE`'s third batch (`farm_sprites_5_<n>.webp`), sheet 1 rendered
  again (its 400 KB checked: over it, the ripe cells' quality lowered a step or the sheet split, said here), the stamp.
  Five helpers in parallel, every model looked at by me beside today's.
- **Done when**: each crop's three cells at 30 px in colour and greyscale, each told apart; garden.mjs (its stage checks).

**Its task review (31 December 2026):** no Blocker, 1 Major (each crop's three looks said, as 3a2's were), 4 Minor
(the one-mesh rule; the budgets listed; old notes naming the deleted files reworded; what no page test draws) taken in.

### T3b.2 Checks and docs
- **Change**: BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, steps83 (its full field holds grades 4 to 6: grade 4's eight ripe among them; its draw calls;
  no page test draws a grade 3 crop or these young and growing looks in 3D: garden.mjs checks their models and cells),
  `npm run check`; looked at by me. **Stop**: the stage
  review, fixes, pushed.

## Stage 3c: grade 5's crops, each with its stages (as 3b)

The pattern and checks are 3a's and 3b's. Grade 5's nine are `farm_crops_9.py`'s (made without a mound: the shared one
under them), farm-only, none cropping again, none special. Other scripts only copied its helpers (`farm_crops_10.py`,
`farm_crops_event.py`): it can go when its crops move.

### T3c.1 Grade 5's crops remade, with their stages
- **Change**: ginger (reed-like shoots; tall leafy stems with a pale cone bud; knobbly golden rhizomes showing by the
  stems), orchids (broad leaves; arching stems with green buds; open orchid sprays, the brightest part), taro (small heart
  leaves; big elephant-ear leaves; the leaves with purple-brown corms showing), kiwi (a young vine on its post; creamy
  cup flowers; fuzzy brown kiwis hanging, one cut to show green). The five little trees, each young look already its own
  grown outline: peaches (an open vase of branches; pink five-petal blossom along bare-ish twigs; round blushing
  peaches), cherries (a round lollipop crown; white blossom in puffy round clusters; pairs of glossy red cherries on long
  stalks), pomegranate (a many-stemmed shrub; orange trumpet flowers, no red fruit; big red pomegranates with their
  crowns), figs (low and wide with big lobed leaves; small green figs; plump purple figs), mango (an umbrella crown with
  bronze leaf tufts; upright cream blossom panicles like candles; mangoes green-yellow with a red cheek, as today), each
  told apart from the others and from the avocado (3b) at 30 px in greyscale by its outline first. Each crop's three
  looks one material (today's name) and one picture (each picture repacked for its new parts, each ripe model rebuilt);
  each model one mesh. Budgets: ripe 2,000 (taro 1,800), each stage model at most its ripe's; no soil. New scripts by
  family (`farm_g5_*.py`), `farm_crops_9.py` deleted (its mentions reworded as history: farm_crops_10.py,
  farm_crops_event.py, BLENDER.md's rows). Registry lines, collision, `STAGED`, `MORE`'s fourth batch
  (`farm_sprites_6_<n>.webp`), sheet 2 rendered again (grade 5's ripe cells are on sheet 2: `-- sheet2`, its 300 KB
  checked), the stamp. Helpers in parallel, every model looked at by me beside today's.
- **Done when**: each crop's three cells at 30 px in colour and greyscale, each told apart; garden.mjs's stage checks.

**Its task review (31 December 2026):** no Blocker, 2 Major (each young tree its own grown outline; each blossom's shape
said, the mango's fruit kept), 4 Minor (the pomegranate's flowers orange; the pictures repacked; what no page test draws;
BLENDER.md's mentions) taken in.

### T3c.2 Checks and docs
- **Change**: BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, steps83 (its full field holds grade 5's ripe; no page test draws their young or growing
  looks: garden.mjs checks those models and cells), `npm run check`;
  looked at by me. **Stop**: the stage review, fixes, pushed.

## Stage 3d: grades 6 and 7's crops, each with its stages (as 3b and 3c)

Grade 6's nine are `farm_crops_10.py`'s, grade 7's ten `farm_crops_11.py`'s (made without a mound, farm-only, none
cropping again, none special: each file deleted when its crops move, its mentions reworded as history).

### T3d.1 Grades 6 and 7's crops remade, with their stages
- **Change**: each crop's young, growing and ripe looks. The trees, each young look already its own grown outline:
  coconut (a sprouting nut with one leaf, then a short palm of fronds; the palm with a cluster of coconuts), papaya (a
  slim bare stem with a tuft of big leaves; cream flowers on the trunk; green-orange papayas under the crown), macadamia
  (a dense pyramid of holly-like leaves; long cream flower tassels; green husks split to show brown nuts), lychee (a low
  wide dome; yellow-green flower sprays; clusters of bumpy red lychees), coffee (two stacked narrow crowns on a thin
  stem; white star flowers along its branches; clusters of red coffee cherries), cocoa (a tall stem with big drooping
  leaves; tiny pink flowers on the trunk; big ridged golden-orange pods on the trunk), cherry blossom (a spreading
  umbrella of bare dark branches; tight green-tinged buds; the tree in full pink blossom), starfruit (a weeping crown;
  small pink-purple flowers; golden star fruit hanging), olives (a twisted twin trunk with a silvery crown; tiny cream
  flowers; dark olives on the silvery tree). The rest: peonies (a leafy bush; round green buds; big full pink blooms),
  tea (a low shrub; white flowers; a neat clipped bush with bright fresh-green tips, the produce), bamboo shoots (a few
  tips poking up; slim green canes; fat cream-yellow pointed shoots at the canes' feet), artichoke (a silvery fern-leaf
  rosette; a tall stem with a small tight bud; big green-purple heads), lotus (round leaves on a little patch of water;
  green-tinged buds on stalks; open pink flowers and a seed pod: the glazed bowl goes; told apart from the lilies by its
  round floating leaves and water), vanilla (a young vine on its post; pale yellow-green orchid flowers; long glossy
  golden-brown pods hanging), ginseng (one leaf whorl; a green bud cluster on its stem; a bright red berry cluster over
  the leaves, a pale root showing), yam (a heart-leaf vine low on its stake; twining up it; big purple-brown tubers at its
  foot), saffron (thin grassy leaves; closed green-tinged buds; open lilac flowers with bright red threads), moonflowers
  (a heart-leaf vine; long twisted green-white buds; big white moonflowers: no glow, as today). Every tree told apart by
  outline first from the others, from grade 5's five trees, the avocado, and sheet 2's plum blossom (against the cherry
  blossom), mandarins and moon cake blossom. Growing buds never the ripe colour (green-tinged). Each crop's three looks
  one material (today's name; all two-sided, none see-through; the cherry blossom's picture gains a green part) and one
  picture (each repacked, each ripe model rebuilt); each model one mesh. Budgets: ripe 2,000, each stage model at most
  its ripe's; no soil (the lotus' water an extra flat part on the shared mound's real shape, as the rice's). New scripts
  `farm_g67_*.py` by family (six helpers); `farm_crops_10.py` and `farm_crops_11.py` deleted (mentions reworded);
  registry lines, collision, `STAGED`, `MORE`'s fifth batch (`farm_sprites_7_38.webp`), sheet 2 rendered again (their
  ripe cells are on sheet 2: `-- sheet2`, within 300 KB), the stamp. Every model looked at by me.
- **Done when**: each crop's three cells at 30 px in colour and greyscale, each told apart; garden.mjs's stage checks.

### T3d.2 Checks and docs
- **Change**: BLENDER.md, the PRD's Result.
- **Done when**: garden.mjs, steps83 (its full field holds five of grade 6 ripe and none of grade 7; its triangle log
  checked; no page test draws these young or growing looks), `npm run check`; looked at by me. **Stop**: the stage
  review, fixes, pushed.

**Its task review (31 December 2026):** no Blocker, 3 Major (their ripe cells on sheet 2, which 3c's needed too: done;
each young tree its own outline and the look-alikes named; growing buds green-tinged), 5 Minor (no moonflower glow; the
cherry blossom's picture; the lotus' bowl gone; the batch, families and helpers named; steps83's field) taken in.

## Stage 3e: the special, precious, event and travel plants, each with its stages

The last 26 crops, in three sub-stages, as 3b–3d (each crop's three looks one material with today's name and one
picture, each model one mesh, no soil: the shared mound; ripe within today's triangles, each stage model and each
between-crops model within its ripe's; every model looked at by me; each sub-stage pushed on its own). The **special,
precious and event plants stay fantastical** (PRD's non-goals; the special seeds' rule: unreal colours, magical shapes),
their young and growing looks too: the plant's magic shows from the start (its odd leaf colour or shape), only ripe
shows its produce. All two-sided, none see-through (the glass roses keep their cut-out leaves, as today). Grass and
long grass are the ranch's (`farm_ranch.py`, `farm_ranch2.py`: the animals' feed, a tuft at every stage, no flower or
produce): looked at with the ranch in stage 4, not here.

### T3e1.1 A plant that crops again shows its stages on its first crop
- **Change**: today a special plant's first crop shows, while young and growing, its between-crops model smaller
  (`bare`, index.js modelOf; farm.js `bare` → its `:vine` picture), so the grapes (3a2's task review) and the other four
  would never show a stage look. A crop with stage looks shows them on its first crop instead (3D: `staged` before
  `bare`; the window: the `:leafy` / `:bloom` cell before `:vine`); `bare` stays for a special plant without them.
  Between crops (`row.cycle > 0`) nothing changes: the between-crops model, full size.
- **Done when**: steps95's young first-crop lantern tree (steps95.js:372-374) now `garden.crop_lantern_tree_leafy`
  with the picture `fruit.lantern_tree:leafy` (still smaller), and TESTING.md's steps95 line ("a young one bare")
  reworded; steps88 checks the grapes' first crop young → `crop_grapes_leafy` (its between-crops check, steps88.js:190,
  unchanged). (modelOf isn't exported and index.js loads the browser modules, so the page tests check it.)

### T3e1.2 The special, precious and guard plants remade, with their stages
- **Change**: grapes (a vine on its frame; leafy a young vine low on the frame; bloom green flower clusters; ripe the
  bunches), honey bush, marigolds, clover, lantern tree (the special plants: `farm_crops_2.py`'s grapes,
  `farm_honey_bush.py`, `farm_crops_5.py`), dusk melon, glass roses, wishing berries (precious: `farm_crops_4.py`) and
  guard berries (`farm_crops_6.py`): each its leafy and bloom looks, its ripe remade, and its between-crops model
  (`_vine` / `_bare`) remade to match (the plant alone, full size, the same material). Each told apart from its
  ordinary look-alike (glass roses from the roses, dusk melon from the melon and watermelon, wishing berries from the
  blueberries and travel berries, guard berries from both, the lantern tree from every grade's tree), each named in its
  docstring. Each crop's looks share one material and its picture, plus, for the lantern tree, honey bush, marigolds,
  dusk melon and wishing berries, its glow picture (their magic, kept; repacked with the colour picture): the stage
  models never use the glow picture's lit part for anything but what may glow young (the lantern tree's young look
  doesn't light up at night: draw.js:384 brightens `lantern_tree_own`). Budgets: ripe today's (grapes 1,472, honey bush 2,970, marigolds 2,826, clover 2,070, lantern tree 2,008,
  dusk melon 725 → up to 1,200 (today's is under every other crop's), glass roses 1,760, wishing berries 1,174, guard
  berries 3,056); stage and between-crops models within their ripe's. New scripts `farm_e1_*.py` by family (helpers in
  parallel); the old scripts deleted when their crops move (`farm_crops_2.py`, `farm_crops_4.py`, `farm_crops_5.py`,
  `farm_crops_6.py`, `farm_honey_bush.py`; mentions reworded as history). Registry lines, collision, `STAGED`, `MORE`'s
  sixth batch (`farm_sprites_8_<n>.webp`), sheet 1 rendered again (their ripe and `:vine` cells stay there; within 400 KB, 372 KB today: a risk to
  watch), the stamp. The 3D effects still fit the new models: the bees (draw.js:415), the clover's sparkles
  (draw.js:470, :495, set 0.17 m up, just over the clover's 0.15 m: if the clover's height changes, that number with
  it) and the night glow (draw.js:384).
- **Done when**: each crop's three cells (and its between-crops cell) at 30 px in colour and greyscale, each told
  apart; garden.mjs (its stage checks, and a new check looping over BETWEEN: each between-crops model within its ripe's
  triangles and of its material).

### T3e1.3 Checks and docs
- **Change**: BLENDER.md, TESTING.md (steps95), the PRD's Result. **Done when**: garden.mjs, steps83 (its triangle
  log), steps88, steps95 (the bees, sparkles and glow), `npm run check`. **Stop**: the stage review, fixes, pushed.

### T3e2.1 The event plants remade, with their stages
- **Change**: mandarins, plum blossom, dragon fruit, moon cake blossom (Lunar New Year), pomelos, osmanthus, moonlit
  pomelo, moon palace osmanthus (Mid-Autumn), all `farm_crops_event.py`'s: each its leafy and bloom looks and its ripe
  remade, the premium ones' magic kept (the moonlit pomelo's pale glowing fruit, the moon palace osmanthus' gold), each
  tree told apart by outline from the others and every grade's. Budgets: ripe today's (1,014 to 1,652), stage models
  within. New scripts `farm_e2_*.py`; `farm_crops_event.py` (it builds only these eight) deleted.
  Registry, collision, `STAGED`, `MORE`'s seventh batch (`farm_sprites_9_<n>.webp`), sheet 2 rendered again (their
  ripe cells; within 300 KB), the stamp.
- **Done when**: each crop's three cells at 30 px in colour and greyscale; garden.mjs.

### T3e2.2 Checks and docs
- As T3e1.3: garden.mjs (the cells), steps83, and the events' seeds and stalls (steps114, steps115, steps120,
  steps121). **Stop**: the stage review, pushed.

### T3e3.1 The travel crops remade, with their stages
- **Change**: sea kale, cloudberries, bluebells, cape gooseberry, wasabi, flax, passion fruit, prickly pear
  (`farm_crops_8.py`) and travel berries (`travel_berry.py`), real plants (not fantastical): each its leafy and bloom
  looks and its ripe remade. Budgets: ripe today's, raised to 1,200 where today's is under it (wasabi 274, passion fruit
  638, sea kale 738, prickly pear 778, cape gooseberry 776, cloudberries 792, flax 976: today's were made small, under
  the grades'), stage models within. New scripts `farm_e3_*.py`; the two old scripts deleted. Registry, collision,
  `STAGED`, `MORE`'s eighth batch (`farm_sprites_10_<n>.webp`), sheet 2 rendered again, the stamp.
- **Done when**: each crop's three cells at 30 px in colour and greyscale; garden.mjs.

### T3e3.2 Checks and docs
- As T3e1.3: garden.mjs, steps83 (its sea kale picture must still have a solid point over another plot's soil,
  steps83.js:669-713: a slimmer remake could fail it; the travel berry's 3D model, :720-724), steps98 (the merchant's
  travel berry seed). **Stop**: the stage review, pushed; then the
  rework's crops are all done (stage 4, the animals, next).

**Its task review (31 December 2026):** no Blocker, 4 Major (steps95 expects the young lantern tree bare: changed, and
the page tests check modelOf, not a node check; five plants have a glow picture: kept, the young lantern tree not lit;
the bees, sparkles and glow are 3D, their places named), 5 Minor (the BETWEEN check is new; farm_crops_event.py
deleted; the events' and travel tests named; grass with the ranch in stage 4; two-sided, sheet 1's size) taken in.

## Stage 4: the animals (R10, R11), in three sub-stages

The chicken (stage 2b, `farm_chicken.py`) is the pattern: soft rounded shapes shaded by normal, painted feathers or fur,
a face (eyes with a shine, cheeks, ears or comb), real legs and feet; the same model name, size, origin, material name
and its four picture slots (own, coat, the merchant's look at rows 512–767, spare; `animal_pics.py`'s `look_bands`
gutter); one mesh, one material, no collision; budget 1,200 (today's 800). Each kind stays one shared moving body
(ranch.js `buildHerd`: one InstancedMesh a kind, looks by the `look` attribute), so the ranch's draws don't change (at
most 14: steps96/97/99/102).

### T4a.1 The duck, sheep, cow, pig and alpaca remade
- **Change**: each kind remade as the chicken was, still small and cute (SIZES.md's sizes within 10 %; steps97's order
  kept: cow taller than pig, alpaca taller than cow, chicken shorter than sheep), each told apart by outline at the
  window's size in greyscale: the duck (flat bill, round body, webbed feet), the sheep (a cloud of wool, dark face and
  legs), the cow (patches, horns, a pink muzzle), the pig (round, snout, curly tail), the alpaca (long neck, fluffy
  topknot). Two limits leave no room: each animal's longest reach from its middle (the nose) at most 0.47 m (garden.mjs's
  decorations' clearance, DECO_MARGIN 0.3: the cow's is 0.466 today), and the alpaca at most 0.82 m tall (the event
  lanterns hang from 0.87 m; the shelter's eave 0.72 m). Every look kept in its slot: the merchant's (blue duck, black sheep (darker: steps102 counts its pixels),
  ginger cow, spotted pig, chocolate alpaca) and the coats (the sheep's New Year coat, the alpaca's moonlight coat); the
  chicken rebuilt only to gain its leg marks. **Leg marks** for 4b: a point attribute of their own, `_leg` (two floats:
  which leg (0 the body, 1–4: front-left, front-right, back-left, back-right; a bird's two legs 1 and 2) and how far
  below its hip in metres, so a toe swings further than its knee), exported with `k.finish(..., attributes=True)` (the
  glTF `_LEG`, which three.js's loader names `_leg`; COLOR_0 is saved without alpha, so not there); baked in the script,
  never guessed from height (a body's underside dips below the legs' tops); each leg built apart from the body (the
  kit's welding at 0.1 mm would join them). New scripts
  (`farm_animals_*.py`, helpers in parallel); `farm_ranch.py`'s and `farm_ranch2.py`'s animal functions taken out as
  they move (the paddock, rooms, decorations, goods and grass stay there). Collision boxes (collide.json) rewritten, the
  decorations' clearance checked (garden.mjs). The window's cells: `REMADE` gains the five, sheet 1 rendered again (its
  animal and look cells; within 400 KB), sheet 2's moonlight coat cell too (then `REMADE` emptied again, as its comment
  says, so later runs compare them); the stamp.
- **Done when**: each kind and look side by side with today's, close up and at the window's size in colour and
  greyscale, looked at by me; garden.mjs (a new check: each animal one mesh, one material named as today, at most
  1,200 triangles, its `_leg` marks present); steps96, steps97, steps102, steps115, steps121 (the alpaca's moonlight
  coat), `npm run check`.

### T4a.2 Checks and docs
- **Change**: BLENDER.md, SIZES.md if a size moved, TESTING.md (garden.mjs's new check), the PRD's Result. **Stop**: the
  stage review, fixes, pushed.

### T4b.1 The legs swing as an animal walks
- **Change**: ranch.js: every layer goes through `lookGeometry` (its own geometry, looks all 0 where it has none: the
  template's shared geometry never changed) and one patched material a kind (as `lookMat`, `onBeforeCompile`), each
  instance given its walk (a `walk` attribute: its phase and how much it swings, 0 at rest; DynamicDrawUsage, marked
  changed only when a value changes, as `slot` is); in the vertex shader a leg vertex (`_leg.x` > 0) turns about its hip
  by `sin(phase × the kind's gait speed (gait()'s: the cow's 0.5, the alpaca's 0.7 …) + the leg's offset) × amount ×
  its depth below the hip` (a trot: front-left with back-right; a bird's two legs opposite), on the graphics card, no
  skeletons. 0 under calm motion and at rest (eased in and out, never a snap). The shadows swing too: a MeshDepthMaterial
  (RGBADepthPacking) with the same patch as `customDepthMaterial`, the way engine3d.js's `growCopyOf` (≈1374–1398) does
  it; freed with the others in `dropLookMats`. The draws don't change (about two new shader builds in all); the stamp.
- **Done when**: steps97 gains: a walking animal's `walk` amount above 0 and the built shader holding the swing; at rest
  and under calm motion 0; a pixel check with the animal held in place by hand (its legs' pixels move between two
  frames, its body's don't); the layers and draws as before; steps96, steps99, `npm run check`.

### T4b.2 Checks and docs
- **Change**: TESTING.md (steps97's line), the PRD's Result. **Stop**: the stage review, pushed.

**Its task review (1 January 2027):** 1 Blocker (the leg marks can't go in COLOR_0's alpha, saved without one: a `_leg`
attribute of their own, `k.finish(attributes=True)`), 5 Major (every layer through `lookGeometry`; the shadows as
`growCopyOf` does them; the nose's 0.47 m and the alpaca's 0.82 m limits; the stamp in 4b and 4c; milk a bottle), 7
Minor (steps121; `REMADE` emptied after; the swing checked by its values and a held animal's pixels; each kind's gait
speed, depth in metres; grass out of STAGED and its cells, the goods only in sheet 1 and the bubbles, a size check for
the bubbles; TESTING.md in each stage's docs; the budget's room) taken in.

### T4c.1 The goods, their bubbles and the grass
- **Change**: the goods (egg, duck egg, wool, milk, truffle, fleece) remade as storybook things (`farm_kit.storybook()`
  or painted pictures: a speckled egg in straw, a pale duck egg, a fluffy wool skein, a milk churn, a knobbly truffle,
  a fleece bundle; milk is a bottle (its words say so: "1 milk bottle")), each told apart at a bubble's size; their window cells and `farm_bubbles.webp` rendered again
  (the goods are drawn nowhere in 3D: only their sheet 1 cells and the bubble atlas built from them, one sheet 1 run
  makes both; `farm_bubbles.webp` given a size limit, 40 KB, and a garden.mjs check; the giant pop and mosquito puff
  slots kept); grass and long grass (still out of STAGED: a tuft at every stage, smaller while young; their four sheet 1
  cells drawn again) (`farm_ranch.py`,
  `farm_ranch2.py`) remade in the field's storybook look with their cut looks (budgets today's, the cut within its
  ripe's: garden.mjs's between-crops check). New script(s) `farm_goods.py` (and the grass in it or its own); the old
  functions taken out; the stamp.
- **Done when**: each good and grass side by side with today's at the bubble's and the window's size; garden.mjs
  (the bubble slots' order); steps96, steps98 (giant goods), steps107 (the mosquito puff), `npm run check`.

### T4c.2 Checks and docs
- **Change**: BLENDER.md, TESTING.md (the bubbles' new check), the PRD's Result. **Stop**: the stage review, pushed;
  then the full set of reviews
  (docs/REVIEWS.md) for the rework.

## Stage 1 task review (30 December 2026)

A fresh reviewer: no Blocker, 8 Major, all taken in: the width checks would stop checking once the content scrolls
inside its own box (they check every scrolling box now); 320 px and 568 × 320 unreachable by the tests (the window's own
width, its own browser size); plots under 24 px at 568 × 320 (a narrower rail, checked); seven tools don't fit one row
(icon over a small word, scrolling sideways at 320); arriving cards land outside the content (one helper); five tests
compare `.farmTitle` exactly (the place's name outside it; the dog's words kept as hidden text); "Next ripe" and "the
time first with a held tool" already built (kept and tested); hiding times would break steps83 (the time hidden by CSS
in its own span, every mark element kept). Also: places in More's sheet stay in the window so no test needs editing; the
event button keeps the event's name; the setting's place made one; `.farmNav` first in the keyboard order; More pressed
and focused for its places; the Big bed, Ranch, notes and the Dashboard's farm in the frame; More's sheet cream in the
dark theme; the grids "as many as fit"; Escape's order. Order: the frame and places first, then the field's fit.

## Log
- 30 Dec 2026 · T1.1–T1.6 · the frame, places (dock, More, rail), the field first, the top bar, quiet plots, the other
  places in the frame · steps123 and steps124 new; steps83, 84 added to; every farm page test passes; `npm run check` ·
  the stage review (3 Major) fixed · the PRD's "Result: stage 1".
- 30 Dec 2026 · T2.1–T2.6 · the benchmark built in the scratchpad, approved by the product owner.
- 30 Dec 2026 · T2b.1–T2b.5 · the benchmark into the game: `farm_kit.py`'s beds and mound, the field, mounds, radish, big
  bed, the farm's cabbage and tomatoes (new ids), the honey bush and chicken (scripts of their own), the sheets as WebP
  (quality 80; sheet 1 within 400 KB), crops pictured on the shared mound · garden.mjs, steps83/84/85/88/124, `npm run
  check` · the PRD's "Result: stage 2b".
- 31 Dec 2026 · T2c.1–T2c.4 · the paddock on one painted picture, the shelter a storybook hut, the rooms' and decorations'
  picture repainted · garden.mjs, steps96/97/99, `npm run check` · the PRD's "Result: stage 2c". The product owner asked
  for the paddock twice as big: the plan (PRD, stage 2c2) written and reviewed (3 Blocker, 5 Major, taken in).
  The stage review: 1 Major (the hut's new lintel too low for the alpaca: the front left open to the roof, as before),
  the back gable seen from both sides, the roof's eaves closed; collision report (the paddock's box unchanged); steps96
  again; steps83 not run (the field's views have no paddock).
- 31 Dec 2026 · T2c2.1–T2c2.6 · the big paddock (one model; the room's pieces; one layout table), put down big where it
  fits, grown in place or asked and moved, update 90, both sizes' pictures · garden.mjs, tests/sql, steps96/97/99, `npm
  run check` · its stage review (1 Major: "Move it" checks again; 6 Minor) taken in · the PRD's "Result: stage 2c2".
- 31 Dec 2026 · T2d.1–T2d.4 · `farm_kit.storybook()` on the six farm things and three trophies, the field decorations'
  colours, the giants looked at · garden.mjs, steps101/112/113/83, `npm run check` · the PRD's "Result: stage 2d and
  stage 2".
- 31 Dec 2026 · T3a1.1–T3a1.4 · each stage's own look (leafy, bloom: STAGED, the "more" sheets), grade 1's twelve crops
  with their stages (four helpers), the farm's own carrots and lettuce, the shared mound under the four · garden.mjs,
  steps83/84/88/124, `npm run check` · its stage review (1 Major) taken in · the PRD's "Result: stage 3a1".
- 31 Dec 2026 · T3a2.1–T3a2.2 · grade 2's eight crops with their stages (four helpers), the grapes to 3e, the stage models'
  materials and triangles checked · garden.mjs, steps83/88, `npm run check` · the PRD's "Result: stage 3a2".
- 31 Dec 2026 · T3b.1–T3b.2 · grades 3 and 4's seventeen crops with their stages (five helpers), farm_crops_3.py and
  farm_crops_7.py deleted · garden.mjs, steps83, `npm run check` · the PRD's "Result: stage 3b".
- 31 Dec 2026 · T3c.1–T3c.2 · grade 5's nine crops with their stages (three helpers), farm_crops_9.py deleted, sheet 2
  rendered again · garden.mjs, steps83, `npm run check` · the PRD's "Result: stage 3c".
- 31 Dec 2026 · T3d.1–T3d.2 · grades 6 and 7's nineteen crops with their stages (six helpers), farm_crops_10.py and
  farm_crops_11.py deleted, sheet 2 rendered again · garden.mjs, steps83, `npm run check` · its stage review (2 Major:
  the lotus pads half sunk on the sloping water, now lying on it; the stamp; 4 Minor) taken in · the PRD's "Result: stage 3d".
- 31 Dec 2026 · T3e1.1–T3e1.3 · a special plant's first crop shows its stages; the special, precious and guard plants
  with their stages and between-crops looks (four helpers), five old scripts deleted, sheet 1 rendered again · garden.mjs,
  steps83/88/95, `npm run check` · its stage review (no Major; 3 Minor: a margin inside the glow pictures' lit parts, so a
  far-off young plant never catches their light; two doc lines) taken in · the PRD's "Result: stage 3e1".
- 31 Dec 2026 · T3e2.1–T3e2.2 · the eight event plants with their stages (four helpers), farm_crops_event.py deleted, sheet
  2 rendered again · garden.mjs, steps83/114/115/120/121, `npm run check` · its stage review (no Major; 3 Minor: the moon
  palace osmanthus's width and the dragon fruit's triangles recorded, history rows marked) taken in · the PRD's "Result:
  stage 3e2".
- 31 Dec 2026 · T3e3.1–T3e3.2 · the nine travel crops with their stages (three helpers), farm_crops_8.py and
  travel_berry.py deleted, sheet 2 rendered again · garden.mjs, steps83/98, `npm run check` · its stage review (no Major;
  3 Minor taken in) · the PRD's "Result: stage 3e3 and stage 3".
  steps98 failed since 2c2: the big paddock's search for room on its crowded island takes about 25 s (its wait 20 s,
  now 60 s); for the full reviews: that search's time for a player (the paddock appears late after buying).
- 1 Jan 2027 · T4a.1–T4a.2 · the duck, sheep, cow, pig and alpaca remade (five helpers), every animal's legs marked,
  `k.finish(attributes=True)`, sheets 1 and 2 rendered again · garden.mjs, steps96/97/102/115/121, `npm run check` · its
  stage review (1 Major: the stamp; 5 Minor) taken in · the PRD's "Result: stage 4a".
- 1 Jan 2027 · T4b.1–T4b.2 · the legs' swing on the graphics card (every layer its own geometry and patched material,
  each animal's `walk`, the shadows too) · steps96/97/99/102, `npm run check` · its stage review (1 Major: the held
  alpaca's pixel check, added; 6 Minor) taken in · the PRD's "Result: stage 4b".
- 1 Jan 2027 · T4c.1–T4c.2 · the six goods and the grass remade (two helpers), sheet 1 and the bubbles rendered again,
  the bubbles' size check · garden.mjs, steps96/98/107, `npm run check` · its stage review (no Major; 5 Minor) taken in ·
  the PRD's "Result: stage 4c and stage 4".
- 2 Jan 2027 · the full set of reviews (four fresh reviewers: code, architecture, tests, data, security, performance, UI)
  · 3 Major fixed (the crop looks' duplicate pictures, the dog's words, the place you're on), the cheap Minors fixed,
  the rest written down · garden.mjs, `npm run check`, steps83/86/88/89/95/96/97/98/102/123/124 · the PRD's "Final
  review".
