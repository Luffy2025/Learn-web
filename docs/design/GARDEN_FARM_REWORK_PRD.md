# The Farm's rework: its models and its screens (feature PRD)

Status: Building: stage 1 (the screens) signed off; stage 2a's benchmark approved and stage 2b (the benchmark into the game) done (30 December 2026); 2c (the paddock's look) done; 2c2 (the paddock twice as big where it fits) and 2d done: stage 2 complete (31 December 2026); stage 3a1 (grade 1's crops, each stage its own look) done (31 December 2026); 3a2 (grade 2), 3b (grades 3 and 4), 3c (grade 5), 3d (grades 6 and 7), 3e1 (the special, precious and guard plants), 3e2 (the event plants) and 3e3 (the travel crops) done: stage 3 complete; stage 4 done (4a the animals remade, 4b the legs' swing, 4c the goods, bubbles and grass); the full set of reviews done and taken in (2 January 2027): waiting for the product owner's sign-off
Track: Feature (`js/world/features/garden/`, `css/farm.css`, the farm's Blender scripts and picture sheets)

Asked for by the product owner (30 December 2026): "models and ui rework for the farm": every part (the crop models,
the field and its buildings, the animals, the farm window's screens), for every goal (a more polished look, easier to
use, a fuller rework); the art in the **Storybook, like nature** look (docs/SUNRISE_NATURE_ART.md: Painterly Storybook
Nature); **the screens first**.

## 1. Problem

An audit (30 December 2026: the farm window on a computer (1280 × 860), a phone (390 × 844) and a phone on its side
(844 × 390); both picture sheets: about 100 crops, the animals, goods and farm things):

**The screens**
- (The audit's screenshots showed the phone window wider than the screen; the design review found that was the
  screenshot tool (its browser opens about 480 px wide, TESTING.md), and steps84 already checks nothing is wider than
  a 390 or 360 px phone on every place: not a problem to fix.)
- The nine places are three rows of big pills and the tools two more: on a phone the field gets less than half the
  height, under five rows of buttons.
- Every plot carries a tag ("Ripe", "19h", "3d"): a full field is a field of labels, covering the crops it's about.
- On a computer the window leaves wide empty bands and its places wrap; on a phone on its side the places and tools are
  bare icons (no words).

**The models**
- Most crops stand on their own lump of brown dirt, so a field reads as mud with leaves; climbing crops are thin
  sticks; sizes and detail differ a lot from crop to crop; the colours are flat plastic shades.
- The animals are blocky, with stick legs and box heads; goods (wool, milk, fleece) are crude shapes.
- The field, beds, paddock and huts are plain flat-coloured boxes: none of the storybook look the island round them
  is moving to (docs/SUNRISE_NATURE_ART.md: "not basic geometric low-poly"; "primitives must not stay visibly
  primitive").

## 2. Goals

- The farm window fits every screen, the field is the main thing on it, and every place is one tap away.
- A full field reads at a glance: what's ripe, what needs a hand, what's growing, without a label on every plot.
- Every crop, animal and farm building in the Painterly Storybook look, consistent in size and detail, readable at the
  farm window's small size and close up in 3D.
- Nothing a player has or can do changes: the same rules, numbers, plots, items and progress.

## 3. Non-goals

- No new features, crops, animals or numbers; no database update.
- Not a 3D farm window (the window keeps its slanted picture of the field, made from the 3D models).
- Not the rest of Sunrise World's screens (Build, the map): only the farm window and its places.
- The events' and special plants' fantasy look stays fantastical (their own rule): they get the storybook materials
  and quality, not an ordinary look.

## 4. Requirements

### Stage 1: the screens (R1–R6)

Built from the pieces Sunrise already has (UI.md: no new kind of top bar, pop-up or menu): the dock copies Sunrise's
own bottom bar on phones and the menu's rail on computers; More is a sheet like the app's other sheets; the farm
section of UI.md updated once the product owner agrees.

- **R1 (Must) Fits every screen**, from 320 px wide up (steps84 already checks 390 and 360: 320 added), and a small
  phone on its side (568 × 320) gets its own rule (the rail, as a phone on its side).
- **R2 (Must) The places, one tap away.**
  - **Phone** (under 600 px wide): a bottom dock of five 56 px slots, an icon over a short word each (Field, Shop, Friends,
    Tasks, More: the product owner's choice); More opens a sheet with the rest (each with its own dot). The dock sits above
    the home bar (`--safe-bottom`), the sheet's pull-down never starts on it, and the keyboard reaches it in the order
    seen.
  - **Computer and tablet** (600 px and wider, taller than 560 px): a rail down the left (icon over a word, 88 px wide,
    a long word on two lines at most: "Sunrise coins", "Warehouse"; the event's own name, as UI.md says).
  - **Phone on its side** (560 px high or less): the rail on the left, clear of the notch (`--safe-left`).
  - Dots and counts as UI.md says today (a count in the dot where it has one, e.g. Tasks 5; spoken: "Tasks, 5 to
    claim").
  - **Field, Big bed and Ranch** (today a switch over the field): stay one place, Field, with the switch as a row of
    three just above the field (the product owner's choice).
- **R3 (Must) A slim top bar**: one row: the level in a round badge with its XP as a ring round it ("Level N" still
  said, the ring with 3:1 contrast, its number inside; `.farmLevel`/`.farmXp` kept for the tests), farm gold, gems,
  acorns once you have any, the guarding dog as a small icon (its words in its spoken name and on tap), Close. On a
  narrow phone the money shortens ("2.7M") and the dog's words go; nothing wraps. The heading stays whose farm it is
  ("Your farm", "Alex's farm": the window's spoken name), with the place under it ("Shop").
- **R4 (Must) The field first.** On the Field place the field picture runs edge to edge with its plots fully in view,
  and the field, its tools and the dock all fit on screen without scrolling (on a 390 × 844 phone the picture is about
  260 px tall at full width: stage 2 crops its empty grass so it can grow). Beside it, in this order: the cards that
  arrive (gifts, trips home, news, welcome back, level up: as today, under the top bar, one at a time), the switch
  (R2), the field, the tools in one row against the field's foot (never over its plots: dragging a held tool across
  plots stays as today), the seed picker taking the tools' row while it's open (as the sideways layout already does),
  then the line of words (two lines high on phones, as today).
- **R5 (Must) Quieter plots.**
  - Kept on every plot, because they ask you to act: a plot for sale's price, the padlock, Pick / Picked / Spotted on
    a friend's farm, a gift to take, a problem's icon (droplet, weed, ladybird), and the rare / precious / special
    signs.
  - Ripe: a small gold sparkle with its own shape (not colour alone) and a soft glow (still with calm motion), no word.
  - Time left: on the plot you point at or focus (staying while the pointer's on it, closed by Escape: WCAG 1.4.13), in
    the line of words for the plot you're on, and the line says what's next when nothing's picked (as it already does: "ripe in …", "Ripe now: …"). With no tool held a tap on a growing plot says its time (as today); with a tool held, the time shows in
    the line as the finger goes down, before the tool acts on lift (as UI.md says tools act).
  - **"Show times on plots"**: a player's own setting (a switch in More's sheet and at the rail's foot; saved on the device:
    `sunrise-farm-times`, off to start: the product owner's choice), for anyone who plans by the clock.
  - Each plot's spoken name as today ("Radish, ripe", "Carrot, 2 hours left").
- **R6 (Must) The other places in the same frame**: the same top bar and dock, their content where the field goes,
  scrolling inside it; the Shop's cards as many across as fit (2 on a narrow phone).
- **R6b (Must) A friend's farm**: the heading "Alex's farm" and "level 12", the dog's line as today; the dock holds only
  Back to my farm (and the switch for their Ranch); the tools row: Help all, Pick all, Put a weed, Put a bug (as today);
  `.farmBack` kept.
- **Always (Must)**: every place, tool, mark and button works as today, with the same names the tests read (class names
  and data attributes kept: `.farmPlace[data-place]`, `.farmTools`, `.farmPlot`, `.farmSaid`, `.farmBack`, …), the
  keyboard and screen reader as today (UI.md: 44 px, 13 px text and up, focus seen), the dark theme, calm motion.

### Stage 2: the field and its buildings (R7–R8)

- **R7 (Must) A benchmark first** (CLAUDE.md: "nothing spreads until the product owner approves"): the field (its beds,
  soil, paths, its picture's grass cropped), three crops from three shape families (radish: root; cabbage: leafy;
  tomatoes: climbing), one special plant (it must look fantastical), the chicken and one hut, in the storybook look,
  side by side with today's, in the game in 3D and in the farm window at its own size (a plant's picture about 30 px).
  It proves the hard parts too: the readability rules (R9) checked in greyscale at that size, and a full field of 22
  different crops measured for a phone's draw calls. The product owner approves before the rest.
- **R8 (Must) The field and buildings remade**: the field, the big bed (and its picture), the paddock, its shelters and
  huts, the trough, the field decorations and paddock decorations (their sheet), the farm things for Build, the giants,
  the trophies: painterly wood (grain, worn edges), stone, straw; rounded storybook shapes; the slanted field picture
  made again from them.

### Stages 3 and 4: the crops and the animals (R9–R11)

- **R9 (Must) Every crop remade**, made with shared kits by shape family (root, leafy, climbing, bush, tree, flower:
  set by the benchmark's three), scheduled in batches by grade (1–2, 3–4, 5, 6–7, then the special, precious and event
  plants, which stay fantastical). Readability rules (from the industry review):
  - each crop's silhouette tells it apart at the farm window's size, checked in greyscale;
  - the produce drawn bigger than life against the leaves, and the brightest, most coloured part;
  - leaves in a narrow light-to-dark range, the soil darker still;
  - each growth stage changes the silhouette (sprout, leafy, flowering, ripe), and only ripe shows the produce's colour,
    so the model itself says "ripe";
    (the product owner, 31 December 2026: all of it: young the leafy plant, growing its buds or flowers: two models a crop);
  - the inner leaf layers dropped at the far level of detail; all crops sharing one palette texture and a few
    materials (a full field within a phone's draw calls).
  - Each plant on its plot: the shared mound under it (today's, the product owner's choice: it's what makes the picture
    stand on the slanted field) restyled as soft tilled soil (the product owner's choice), the seed
    stage still the mound with its seeds; empty, sown and growing plots each look different.
  - Sizes kept to SIZES.md and the plots; the pictures made again on the sheets, which move to WebP (both are at their
    size limits: 399 of 400 KB and 296 of 300 KB; the field's picture is already WebP), or a third sheet if WebP isn't
    enough.
- **R10 (Must) The animals remade**: chickens, ducks, sheep, cows, pigs, alpacas and every rare look and coat: rounded
  bodies, legs and feet, faces with eyes and ears, still small and cute (the product owner's choice). Each kind is one
  shared moving body (ranch.js), so legs don't walk on their own: a small swing of the legs on the graphics card as an
  animal moves (cheap: no skeletons), stopped with calm motion. The goods (eggs, wool, milk, truffles, fleece) and their
  bubbles as storybook things.
- **R11 (Must) Each batch checked**: side by side with today's (the farm window's cell and 3D), in greyscale at the
  window's size, by me; within the budgets (docs/PERFORMANCE.md, docs/ASSET_GUIDELINES.md); collision and the plots'
  places unchanged.

### Stage 2c2: the paddock twice as big where it fits (R8b; the product owner, 31 December 2026)

- **R8b (Must)** The paddock about twice as big, **9.6 × 7.6 m** (today 4.8 × 3.8), on every island with room for it
  beside the field; where there isn't room (the small starter island: even 1.5× finds no room there, checked with the
  island test's own placing), today's size, as now (the product owner's choice). Measured: on the meadow islands the
  big one goes 7 to 13 m from the field, with the big bed before or after it; the task review found every player's home
  is the default island (the starter pieces inside 128 m of land), where it fits too (7 to 10 m off): "no room" was the
  starter pieces alone. So nearly everyone gets the big one; the small one is for a crowded island. Never stretched: scaling the small one
  would make its fence and collision twice as tall.
- **One big model, the rest moved** (the plan review's simpler build): only the big paddock is a new model
  (`garden.farm_paddock_big`: the same script with the size as a setting; the hay moved with the trough, not a model; the fence the
  same height with more posts; its own collision box). The room is split into its three pieces (the lean-to, the hay
  barn, the second shelter: one model each, used by both sizes, still merged into one shape with the decorations), and
  each room piece and decoration is drawn moved by one table of offsets per size (`paddock-places.js`: which corner or
  edge it belongs to), used by the 3D (`mergeTemplates`), the animals' huts, rests and keep-outs, the pictures
  (`farm_sprites.py`, its copy of the table checked equal by a Node check) and the tests. A new decoration is still made
  once. The Ranch view's pictures for the big paddock (`farm_paddock_big_*.webp`, `sprites.paddock_big`).
- **The game knows both**: every "is this the paddock?" (`isPaddock`, `entry`, `anywhere`, Build's `isFarmBed`,
  `paddockModels`) takes either id; the paddock's box (its frame: the room's, hay's and keep-outs' scale) is measured per
  model, again when the id changes; the size passed wherever it's used (moving you out of its way, Build animals' homes,
  `islandBeside`, the tests' 4.8). An old page that finds no small paddock and puts one down: the new page removes an
  extra small one when a big one is there.
- **Putting it down** (`ranch.js`): a new paddock the big one where it fits, else the small one. **An existing small
  paddock**: grown where it stands when the big one fits there (nothing of yours moved but nature); otherwise the Ranch
  view asks once, "Your paddock can be twice as big beside your field: move it there?" (Move it / Keep it here), and a
  "no" is remembered (it can be asked for again from the Ranch view's paddock line). Where nothing fits (the starter
  island) it's tried once a visit, never searched again till the island changes.
- **Saved with the farm** (the plan review's answer to question 2): `farm_farms.paddock_big` (a database update, run by
  itself on push), shown in the ranch's data and set by a small server call when the big one is put down or grown; the
  island's entry stays the truth in 3D (home, the two disagree: the page sets the farm's). The window from the Dashboard,
  a friend's farm in the window and the models fetched while the island loads all read it.
- **The animals**: the same places (4, up to 10 with room bought: the server's rules unchanged); they wander the whole
  paddock. **The Shop** says it: "twice as big where your island has room".
- **Costs**: the big paddock one material (one draw call), the room and decorations one merged shape as now: the ranch's
  14 draw calls unchanged; one more model (about 470 KB) fetched only for a big paddock, and three small room pieces (70 to 80 KB).
- **Checks**: the decorations' and huts' spots against the built boxes for both sizes (garden.mjs); the placing test for
  both sizes on every test island; the database's tests (tests/sql/garden.mjs); steps96/97/99 (put down, grown in place,
  asked and moved, the Ranch view's picture for each size, a friend's, 3D); collision report and the walk map.

**Questions for the product owner:**
1. Should the big paddock hold more animals than today's 10? (Recommended: no, the same places, just more room.)
2. Where a bigger paddock doesn't fit where the old one stands, ask before moving it (Recommended), or move it without
   asking?

## 5. Acceptance

- **R1**: steps84 at 390, 360 and 320 px and steps85 on a phone on its side (568 × 320 added): no place wider than the
  window.
- **R2**: the dock's five (phone) and the rail (computer) present, each 44 px or more with its word; More's sheet lists
  the rest; each place opens; a count inside More's sheet shows on More; spoken names with their counts.
- **R3**: one row at 320 px; "Level N" and the ring's spoken words; acorns and the dog.
- **R4**: on 390 × 844 the field (all its plots), the tools and the dock on screen without scrolling; the cards, the
  switch, the picker and the line in their places.
- **R5**: a full field shows no time on any plot until one's pointed at or focused; the kept marks all there; "Next
  ripe" in the line; a held tool's press shows the time first; the setting shows every time and is kept on the device.
- **R6, R6b**: each place in the frame; a friend's farm's heading, Back to my farm and its tools.
- **Always**: every existing farm page test passes (their selectors kept; any words changed, with a note).
- **R7–R11**: the benchmark approved; each batch's side by side and greyscale looked at by me; the budgets and sheets
  measured; `npm run check`.

## 6. Fit (docs/WORLD-ARCHITECTURE.md)

- **Folder**: `js/world/features/garden/` (farm.js builds the window, its marks in `drawField`; panels.js,
  ranch-window.js, trips-window.js, event-window.js, tester-window.js the places; draw.js the 3D plants and mounds);
  `css/farm.css`; UI.md's farm section. Models: `tools/blender/models/farm_*.py`, `farm_sprites.py` (the sheets),
  `assets/world/sunrise/`.
- **Maps it works on**: myLand (your farm), visiting a friend's farm; the Dashboard's Farm card opens it without World.
- **Saved settings keys**: `sunrise-farm-times` (the device: show times on plots).
- **Events / tick**: none new.
- **Core requests**: none.

## 7. Constraints

docs/PERFORMANCE.md (a full field of 22 different crops within a phone's draw calls, as stage 4b measured), SIZES.md,
docs/SUNRISE_NATURE_ART.md (the look, set by the product owner), docs/ASSET_GUIDELINES.md (budgets, LOD, checked in the
game), UI.md (no new kinds of bar or menu; 44 px; words with icons; the farm's section), the picture sheets' sizes,
phones in both directions with their notches and home bars, players of any age.

## 8. Success

The product owner opens the farm on a phone and sees the field first, finds every place in a tap, reads a full field
at a glance; the farm in 3D looks like it belongs on the storybook island.

## 9. Questions for the product owner (answered 30 December 2026)

1. **The dock's five on a phone**: **Field, Shop, Friends, Tasks, More** (Warehouse in More).
2. **Ranch**: **a row on the Field place** (Field, Big bed, Ranch), as today.
3. **Times on plots**: **off to start** (the time on the plot you point at or tap, the line saying what's ripe next, the setting
   to show them all).
4. **The mound under each plant**: **kept, restyled as soft tilled soil**.

## Stages

- **Stage 1: the screens** (R1–R6b). Whole on its own: the farm works and looks the same in 3D.
- **Stage 2: the field and its buildings** (R7, R8): the benchmark first (the product owner's yes), then the rest.
- **Stage 3: the crops**, one batch a sub-stage (3a grades 1–2, 3b 3–4, 3c 5, 3d 6–7, 3e special, precious and event).
- **Stage 4: the animals**, their looks and coats, and the goods.
- Then the full set of reviews (docs/REVIEWS.md).

## PRD review

**Design review** (a fresh reviewer, 30 December 2026): 2 Blockers, 8 Major, Minors: all taken in. The phone overflow
in the audit was the screenshot tool, not the farm (the problem taken out; 320 px added to steps84); "55 % of the
height" impossible with the field's shape (now: the field, tools and dock all on screen, and stage 2 crops the grass);
the Field / Big bed / Ranch switch placed (question 2); a friend's farm designed (R6b); the dots keep their counts
(UI.md); every plot mark listed, those asking you to act kept; the cards, picker and line placed; both sheets at their
limits (WebP); the shared mound is the product owner's earlier choice (question 4); the dock and rail as Sunrise's own
pieces (UI.md); acorns, long words on the rail, a small phone on its side, the tools beside the field (not over it), the
keyboard order and home bar, the device key, the animals' legs (a cheap swing), the giants, big bed, bubbles,
decorations and trophies included, the benchmark with a special plant and a hut at the window's size.

**Industry review** (a fresh reviewer, with sources): the layout matches common practice (a bottom bar of up to five
with More on phones and a rail on wide screens; tools in a bottom panel; time not on every plot). Taken in: a tap with a
tool held (the time first, then the tool on lift); times as a player's setting and "Next ripe" in the line, the time on
pointing following WCAG 1.4.13; Friends in the dock (question 1); readability rules for the crops (silhouettes in
greyscale, produce oversized and brightest, stages that change the shape, ripe the only coloured stage, LOD, one
palette); kits by shape family; the benchmark proving the hard parts (greyscale, a full field's draw calls); the ripe
sparkle's own shape and calm motion; the safe areas; dots spoken with their counts. Kept: the fixed tool row (easier
with a keyboard than a radial menu by the plot; dragging across plots stays).

## Sources

- Bottom navigation (3 to 5 places), navigation rail on large screens: https://developer.android.com/design/ui/mobile/guides/layout-and-content/layout-and-nav-patterns · https://m2.material.io/components/navigation-rail
- Tab bars and More: https://developer.apple.com/design/human-interface-guidelines/tab-bars
- Hidden navigation found less often: https://www.nngroup.com/articles/hamburger-menus/
- Township's tools in a bottom panel: https://playrix.helpshift.com/hc/en/3-township/faq/6589-planting-and-harvesting-1624983059
- Stardew Valley: growth shown by the crop, time on hover (UI Info Suite): https://www.nexusmods.com/stardewvalley/mods/1150
- Hay Day: time and speed-ups when you tap a thing: https://www.supercheats.com/hay-day/walkthrough/diamonds
- Content on hover or focus (WCAG 1.4.13): https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus
- Readable shapes and contrast at small sizes: https://unity.com/blog/design-recognizable-video-game-characters · https://gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game
- Foliage and draw calls: https://www.gamedeveloper.com/programming/foliage-optimization-in-unity

Tasks: GARDEN_FARM_REWORK_TASKS.md (after the PRD is approved).

## Result: stage 1 (30 December 2026)

Built as its contract says (the product owner's "yes build it"):
- **The frame** (`farm.js` `make()`, `css/farm.css`'s new block at its end): a slim top bar pinned to the window's top
  (whose farm it is, the place's name under it in `.farmWhere`, the level as a round badge with its XP as a ring
  (`.farmLevelN`, `--xp`; "Level N" still its words, `.farmXp` still there for the screen reader), farm gold, gems,
  acorns, the guarding dog as an icon (its words kept), the ✕ in the bar); under it `.farmBody`: the places and
  `.farmMain` (the place's content; arriving cards at its top through one helper, `addCard`). The narrow rules follow the
  window's own width (`@container farmwin`), so the tests' in-page narrowing reaches them.
- **The places**: a narrow window's dock pinned to the bottom (Field, Shop, Friends, Tasks, More, 56 px, an icon over its
  word; after the content in the keyboard's order, moved by a ResizeObserver; a swipe on it never pulls the sheet shut);
  More's sheet (always in the window, each place once, so the tests' clicks find them; its dot adds up theirs; More
  pressed while one is open; closed by Escape first, a tap outside it, or choosing a place; closed in a new window); a
  wide window's rail (88 px, every place, the switch at its foot); a phone on its side: a rail of just their pictures
  (scrolling itself), and on the Field the field at the window's full height with the top bar, tools and words in a
  column beside it (the body and content `display: contents` so the three share the window's grid; on a very short
  screen that column scrolls while the field and rail stay).
- **The field first**: edge to edge on a phone, as big as the window's height lets it on a computer; the tools in one row
  under it (an icon over a small word on a narrow window, scrolling sideways at 320 px).
- **Quiet plots**: each mark's words in their own span; a growing plot's time shows only on the plot you're on (pointed
  at, focused or tapped) unless "Show times on plots" is on (a switch with a clock, `role="switch"`, kept on the device
  as `sunrise-farm-times`, off to start; this visit's choice if the device can't keep it); a plot with nothing else to say
  shows nothing; ripe is a small gold sparkle with a soft glow ("Ripe" kept in its text); prices, padlocks, Pick, Picked,
  Spotted, gifts, problems' icons and the rare, precious and special signs always show. The line under the field already
  said what's next ("ripe in …", "Ripe now: …"), and a held tool already showed the plot as the finger went down: kept.

**Stage review** (one fresh reviewer: no Blocker, 3 Major): fixed: More's sheet stayed open in a new window; the dock came
before the content in the keyboard's order on a phone; a swipe starting on the dock could pull the sheet shut; Escape
used up when More was hidden; focus lost on a redraw while on More or the switch; the switch's choice lost when the
device keeps nothing; the sheet now closes on a tap outside it; the switch has a clock and its words as a title on a
phone on its side; `role="switch"`; fallbacks for the field's sizes before it's drawn; an unused container name. Left:
Escape doesn't hide a time shown on the plot you're on (it sits in its own mark's place, covering nothing; making Escape
do it would change the order players and tests rely on); the screenshot helper kept out of the repo.

**As built, differences:** the rail is 88 px (80 in the plan); on a phone on its side the places show just their
pictures (their names their spoken names, as the farm's sideways layout always had), not words under them; at 568 × 320
the test browser leaves 227 px of height, so the plots come out about 21 px across (24 at 667 px wide, steps85): stage 2
crops the field picture's grass, which raises it. The phone overflow in the first audit was the screenshot tool, not the
farm.

**Tests:** steps123 (new: 19 checks on a phone), steps124 (new: a small phone on its side), steps83 (the rail on a
computer), steps84 (320 px added), steps85; every farm page test (steps83 to steps124) passes (four 3D checks once failed
with three tests sharing the computer and passed alone; steps111's "back about" also matches "back tomorrow about", a
time-of-day slip that had nothing to do with this stage); `npm run check` 15 of 15. Screenshots at 390 × 844 (the window
narrowed in the page), 1280 × 860 and 844 × 390, looked at by me.

**Stage 1 signed off by the product owner, 30 December 2026.**

## Result: stage 2b (30 December 2026)

**The approved benchmark is in the game.** The field (rounded painted planks, soil tilled in soft rows, drier ridges
between the plots: one material), the seed mound and the shared mound (soft tilled soil), the radish, the farm's own
cabbage and tomatoes (`garden.farm_cabbage`, `garden.farm_tomato_tripod`: Lantern Cove keeps its own), the honey bush and
its bare bush, and the chicken, each exactly as approved (the field's picture pixel for pixel the benchmark's). The big
bed is built from the same beds (`farm_kit.garden_bed`, the same picture and material, three planks a side, a post at
each corner and halfway along). The straw on an unbought plot is a soft painted pillow.

**The pictures:** every sheet is WebP now (lossy, quality 80): sheet 1 358 KB (its limit 400; as a PNG it had 1 KB to
spare), sheet 2 233 KB and the field decorations 165 KB (limits 300). A crop with its own mound is pictured as the field
draws it (the shared soft mound under it), so the sprout and the older crops stand on the new soil in their cells too.
The old PNG sheets are kept one more round for pages already open.

**Differences from the plan:** the honey bush and the chicken have scripts of their own (`farm_honey_bush.py`,
`farm_chicken.py`) rather than going back into `farm_crops_5.py` and `farm_ranch.py` (their helpers' names clash). The
sheets' limit stays 400 KB for sheet 1 (300 was the task's aim; WebP at a quality that still looks right can't reach it).
The field's picture keeps its grass round it, as approved, so the plots at 568 × 320 stay about 21 px (cropping the
grass would give about 23): the product owner's answer (30 December 2026): keep it as it is. The hut is shown in stage 2c's look check, and the Build
things' and trophies' "rounded storybook shapes" are the painted pass with their shapes kept (T2c/T2d).

**Tests:** garden.mjs (376 checks: the camera and corner plots, the WebP sheets and their sizes, the leftovers);
steps83 (182, its draw-call and triangle limits on a full field), steps84, steps85, steps88, steps124; `npm run check` 15
of 15; the collision file remade and the island's walk map clean. The farm window and the island looked at by me.

## Result: stage 2c (31 December 2026)

**The paddock in the storybook look.** One painted picture and one material (`paddock_own`, was five flat colours):
rounded painted posts and rails, crumbly packed earth (laid in 4 × 4 pieces so its clods keep their size), loose straw,
the trough; the shelter a storybook hut (plank walls, a rounded roof of soft red tiles, a ridge cap where the weathervane
stands, its front open up to the roof as before (the alpaca walks in under it), a little window in its side). Its size, collision and box as before (the box within
2 mm: the decorations are placed by it). The rooms' and decorations' shared picture repainted with the same painters
(the same 11 bands, so every decoration kept its colours' places).

**Differences from the plan:** the general storybook pass moves to 2d (the paddock and rooms are remade outright); the
product owner asked during the stage for the paddock twice as big: planned as stage 2c2 (above), not built yet.

**Tests:** garden.mjs (376); steps96, 97, 99 (the ranch's draw calls 5, 11 and 10 of their 14); `npm run check` 15 of 15;
the Ranch view's picture with every room and decoration looked at by me.

## Result: stage 2c2 (31 December 2026)

**The paddock twice as big where the island has room** (9.6 × 7.6 m): on the default home island (every player's) and
the meadow islands it fits beside the field (7 to 10 m off), so nearly everyone gets it; on a crowded island, today's.
One new model (`farm_paddock_big`, the same script at its size: the fence the same height with more posts, no post in the
gate's gap, its trough and shelter moved out to their edge and corner, its own collision box); the room split into its
three pieces, used by both sizes; each piece, the hay and every decoration drawn moved to its corner or edge by one table
(`paddock-places.js` `SHIFT`, the pictures' copy written into farm_sprites.json and checked equal). The animals keep out
of the moved huts and trough and rest in the moved shelters; the same 10 places (the product owner).

**An existing paddock** grows where it stands when the big one fits there; otherwise the Ranch view asks ("Your paddock
can be twice as big beside your field: move it there?" Move it / Keep it here: the product owner's "ask before moving"),
"Keep it here" kept on the device, "Make it twice as big" to ask again. **Saved with the farm** (update 90:
`farm_farms.paddock_big`, `big` in the ranch's data, `farm_paddock_size`), so the window (yours from the Dashboard, a
friend's) shows the right paddock and the models fetched early are the right ones.

**Differences from the plan:** no big hay model (the hay moved with the trough); "no room on the starter island" was the
starter's pieces alone (the task review): the real home island has room. **Costs:** the ranch's draw calls 8 to 11 of
14 (steps96/97/99); the big paddock 5,824 triangles, one material.

**Tests:** garden.mjs (383: both sizes' spots against the built boxes, the big one's room on the default home island and
the meadows, none on the starter's pieces alone, the tables equal); tests/sql (1,224: update 90 set, read, refused
without a paddock, run twice); steps96 (a new paddock big; one from before grown in place; a bench beside it: asked, kept,
asked again, moved; nobody walks in), steps97, steps99; `npm run check` 15 of 15. Its task review (6 Major) and stage
review (1 Major: "Move it" checks the room again) taken in.

## Result: stage 2d and stage 2 (31 December 2026)

**Stage 2d:** the merchant's six farm things (beehive, sign, hay cart, dovecote, well, wind pump) and the three trophies'
plinths in the painted look through one pass (`farm_kit.storybook()`): their flat farm colours on one painted picture
(`farm_props_own`: wood grain, soft roof tiles, straw coils, stone, cream), their shapes, sizes and collision as they
were, the metals kept; the farm things one material each (were up to four: fewer draw calls). The field decorations'
colours moved to the palette (`field_deco_own4`: the gravel warm sandy earth, the wood the field's honey). The giants
looked at on the new big bed: they read well (their own painted pictures), unchanged till stage 3.

**Differences from the plan:** the field decorations' and giants' shapes unchanged (their colours only); the marigold and
other flower borders still read as small blocks: a weak spot for stage 3's flowers or the full reviews.

**Stage 2 in all:** the field, mounds, big bed, paddock (and twice as big where it fits), its rooms and decorations, the
farm things and trophies in the storybook look; four crops and the chicken from the benchmark; every sheet WebP.

**Tests (2d):** garden.mjs (383; the farm things at most 4 materials, 1 now); steps101, 112, 113, 83 (steps83's "the
field's picture can't load" failed once and passed on the run after the fixes: a timing slip, nothing in 2d touches it);
`npm run check`; the collision report unchanged; the things side by side with today's, the field and its decorations, the
giants looked at by me. Its stage review (1 Major: the gold trophy's ribbon painted as roof tiles: its own material now;
round parts shaded smooth) taken in; every GLB now carries its own 256 px picture (about +1 MB over the nine).

## Result: stage 3a1 (31 December 2026)

**Each growing stage its own look** (R9; the product owner chose the whole of it): young the leafy plant, growing its buds
or flowers, ripe the produce, which only ripe shows in its colour. A crop's stage models (`…_leafy`, `…_bloom`) keep its
material and its exact soil mound, so the shared mound under it never jumps; a crop that crops again shows between
harvests what it always has. Their pictures on a sheet of their own (`farm_sprites_3_24.webp`, 88 KB: the JSON's "more"
list, one sheet a crop batch), sized as their ripe one in the window.

**Grade 1's twelve crops**, each with its stages: the radish, potato, cress, carrots, sunflowers, spring onions, cabbage,
pumpkin, lettuce, tomatoes, strawberries and tulips (nine remade, the benchmark's three given their stages), built by four
helpers in parallel and every one looked at by me (each crop and each stage told apart at 30 px in greyscale). The carrots
and lettuce are the farm's own now (Lantern Cove keeps its own). The farm's cabbage, tomatoes, carrots and lettuce stand
on the shared soft mound like every other crop (they had none).

**Tests:** garden.mjs (384: every staged crop's models and cells, the sheets' sizes); steps83 (182: every kind and stage,
26 draws more of its 35), steps84, steps88 (a crop that crops again keeps its plant between harvests), steps124; `npm run
check` 15 of 15. steps83's "the field's picture can't load" check had raced the window's redraw (it pointed the picture
at another address, which a redraw put back): it now fails the picture as a real failure does, and passes every time.
Its stage review (1 Major: a crop cropping again showed its leafy look in 3D; fixed) taken in.

## Result: stage 3a2 (31 December 2026)

**Grade 2's eight crops**, each with its three looks (young leafy, growing in bud or flower, ripe): corn, roses,
watermelon, squash, onion, blueberries, beans and peas, built by four helpers in parallel and every one looked at by me
(each crop and each stage told apart at 30 px in greyscale), on the shared soft mound, their stage cells on the second
stage sheet (`farm_sprites_4_16.webp`, 68 KB). A Node check now holds every stage model to its ripe one's materials (one
picture: the game shares a material by name) and at most its triangles (it caught the squash's flowers 4 over).

**Differences from the plan:** the grapes, a special plant whose bare vine already shows while young and growing, go
with the special plants in 3e (the task review); the new rose bush is round (36 % deeper than today's flat fan, its width
and height within 15 %), the ripe squash 2 cm taller.

**Tests:** garden.mjs (384), steps83 (182; 26 draws more of 35), steps88, `npm run check` 15 of 15. Sheet 1 366 of its
400 KB.

## Result: stage 3b (31 December 2026)

**Grades 3 and 4's seventeen crops**, each with its three looks: garlic, lilies, melon, sugar cane, peppers, raspberries,
cucumber, wheat, sweet potato, rice, cotton, pineapple, avocado, eggplant, lavender, leeks and asparagus, built by five
helpers in parallel and every one looked at by me, on the shared soft mound, their stage cells on the third stage sheet
(`farm_sprites_5_34.webp`, 140 KB). `farm_crops_3.py` and `farm_crops_7.py` deleted (their crops moved). The stage
models' triangle check caught the growing sugar cane and eggplant over their ripe ones (trimmed). Sheet 1 363 of its 400
KB. The young and growing rice stand in a little dark water (a paddy), gone when ripe.

**Tests:** garden.mjs (384), steps83 (182; 26 draws more of 35), `npm run check` 15 of 15. Its stage review (2 Major: the rice's
water laid on the shared mound's real shape, 5 mm above it, so no soil shows through; the stamp) taken in.

## Result: stage 3c (31 December 2026)

**Grade 5's nine crops**, each with its three looks: ginger, peaches, pomegranate, figs, kiwi, cherries, orchids, taro and
mango (three helpers), every one looked at by me. The five little trees are told apart by outline even young (peach an
open vase, cherry a round lollipop, mango an umbrella, pomegranate a many-stemmed shrub, fig low and wide), their blossom
and fruit by shape. Their ripe cells are on sheet 2 (rendered again: 233 of its 300 KB; the 3d task review found it, and
3c's own run had missed it), their stage cells on the fourth stage sheet (`farm_sprites_6_18.webp`). `farm_crops_9.py`
deleted. The mango keeps today's green-yellow fruit with a red cheek.

**Tests:** garden.mjs (384), steps83, `npm run check`. Its stage review (the stamp; three notes) taken in.

## Result: stage 3d (31 December 2026)

**Grades 6 and 7's nineteen crops**, each with its three looks (six helpers, every one looked at by me): coconut, papaya,
cocoa; macadamia, lychee, starfruit; coffee, olives, cherry blossom; peonies, lotus, saffron, moonflowers; tea, bamboo,
artichoke; vanilla, ginseng, yam. Each young tree its own outline; the growing buds green-tinged, so only ripe shows the
produce's colour. The lotus grows in a patch of water on the shared mound (its glazed bowl gone), the moonflowers have no
glow, the yam climbs one stake. Their ripe cells on sheet 2 (rendered again: 239 KB), their stage cells on the fifth
stage sheet (`farm_sprites_7_38.webp`). `farm_crops_10.py` and `farm_crops_11.py` deleted.

**Tests:** garden.mjs, steps83 (26 draws more, as before), `npm run check`. Its stage review (the lotus pads lying on
the water, the stamp; four notes) taken in.

## Result: stage 3e1 (31 December 2026)

**The special, precious and guard plants**, each with its three looks and its between-crops look (four helpers, every one
looked at by me): grapes and wishing berries, the lantern tree and honey bush, marigolds and clover, dusk melon, glass
roses and guard berries. The special and precious plants stay fantastical from young: the marigolds' teal fern leaves and
flame pompoms, the clover's lilac-edged leaves and golden four-leaf clovers (under 0.15 m, for its sparkles), the lantern
tree a teal chandelier of curled crooks hung with glowing lanterns (its young and bare looks never lit), the honey bush's
shape kept for its bees, the grapes their deep purple. Five keep their glow picture. A special plant's first crop now shows
its stage looks (the grapes' too, 3a2's Blocker), its between-crops plant after. Their ripe and between-crops cells on
sheet 1 (rendered again: 364 KB), their stage cells on the sixth stage sheet (`farm_sprites_8_18.webp`).
`farm_crops_2.py`, `farm_crops_4.py`, `farm_crops_5.py`, `farm_crops_6.py` and `farm_honey_bush.py` deleted.

**Differences from the plan:** grass and long grass are the ranch's, looked at in stage 4 (the task review).

**Tests:** garden.mjs (its new between-crops check), steps83, steps88, steps95, `npm run check`. Its stage review (no
Major; the glow pictures' lit parts given a black margin, `crop_kit.glow_gutter`, so a far-off young plant never catches
their light) taken in.

## Result: stage 3e2 (31 December 2026)

**The event plants**, each with its three looks (four helpers, every one looked at by me, each premium plant beside its
ordinary twin): mandarins (a round tree with a red ribbon) and plum blossom (an upright V of twigs, never the cherry
blossom's umbrella); the dragon fruit (its dragon on the post from young) and moon cake blossom (baked golden cakes under
a crescent that turns full); pomelos (three leafy lobes on a forked trunk) and the moonlit pomelo (a deep leafy crescent
moon hung with moon-blue moons, at least two seen from every side, as a plot can face any way); osmanthus (an egg-shaped
shrub) and the moon palace osmanthus (tall, silver-trunked, under a small moon). Their ripe cells on sheet 2 (rendered
again: 240 KB), their stage cells on the seventh stage sheet (`farm_sprites_9_16.webp`). `farm_crops_event.py` deleted.

**Differences from the plan:** the moon palace osmanthus is 17 % wider than today's (0.36 m, its crown under the moon;
the others within 15 %); the dragon fruit is lighter (700 triangles, was 1,014).

**Tests:** garden.mjs, steps83, the events' steps114, steps115, steps120, steps121, `npm run check`. Its stage review (no
Major; the two differences above recorded, two history rows marked) taken in.

## Result: stage 3e3 and stage 3 (31 December 2026)

**The travel crops**, each with its three looks (three helpers, every one looked at by me), real plants: sea kale (its
white flower dome over a blue-grey rosette, as wide as before), wasabi (its fat rhizome), flax (sky-blue flowers),
cloudberries (amber berries held up), bluebells (nodding), cape gooseberry (papery husks), passion fruit (on a fan
trellis, never the grapes' frame, a halved fruit at its foot), prickly pear and travel berries. Their ripe cells on sheet
2 (rendered again: 239 KB), their stage cells on the eighth stage sheet (`farm_sprites_10_18.webp`). `farm_crops_8.py`
and `travel_berry.py` deleted.

**Differences from the plan:** the prickly pear's pads stand flatter (0.10 m deep, was 0.15; its width from the
farm's camera about the same).

**Stage 3, the crops, is complete:** every crop the field grows has its young, growing and ripe looks (grass and long
grass, the ranch's, with stage 4).

**Tests:** garden.mjs, steps83, steps98, `npm run check`. Its stage review (no Major; a doc line, the prickly pear's
depth recorded; each stage model's triangles are garden.mjs's check) taken in.

## Result: stage 4a (1 January 2027)

**The animals remade** as the chicken was (five helpers, every one looked at by me beside today's, close up and at the
window's size in greyscale): the duck (feathered, a flat bill, webbed feet), the sheep (a cloud of curly wool, floppy
ears), the cow (today's brown patches on white, horns, a big pink muzzle, hooves), the pig (round and pink, a snout, a
curly tail, trotters) and the alpaca (a fluffy long neck and topknot, banana ears, lashes); today's colours and every
look and coat kept; 1,152 to 1,190 triangles each (budget 1,200, was 800), one mesh and one material, so the ranch's
draws don't change. Each nose within 0.47 m of its middle (the decorations' clearance), the alpaca 0.81 m tall (under
the event lanterns). Every animal's legs marked (`_leg`) for 4b's swing; the chicken rebuilt only to gain them (its look
the same to the pixel). Their window cells on sheet 1 rendered again (368 KB), the moonlight coat's on sheet 2; the version
stamp 2027-10-10.

**Differences from the plan:** the sheep 10.5 % longer (0.58 m, was 0.53); the old scripts' unused helpers left in
place (harmless).

**Tests:** garden.mjs (a new check: each animal one mesh, its material, at most 1,200 triangles, its legs marked),
steps96, steps97, steps102, steps115, steps121, `npm run check` (steps96's giant egg by chance and steps97's far-off
bubble tap failed once each and passed again). Its stage review (1 Major: the stamp; 5 Minor) taken in.

## Result: stage 4b (1 January 2027)

**The legs swing as an animal walks**, on the graphics card (no skeletons): every animal layer has its own geometry
and the patched material (ranch.js), each animal a `walk` (its stride's phase, each kind's own stride against it, as
its bob; how much it swings), each leg's points (4a's `_leg` marks) turned about its hip, at most 0.45 rad, a trot
(front-left with back-right, a bird's legs opposite); eased in as it sets off and out as it stops, none under calm
motion; its shadow swinging too (a depth material with the same change, as engine3d.js's `growCopyOf` does). The draws
the same (11 with six kinds and the full room; at most 14); two new shader builds in all.

Each kind's swing and stride set so its feet keep about its walking pace (the alpaca's long legs slower and less).

**Tests:** steps96, steps97 (the swing's values, its shadows' materials, the drawn shader, and an alpaca held still in
the open sky drawn at rest and swung: its legs' pixels change, its body's don't), steps99, steps102, `npm run check`.
Its stage review (1 Major: that pixel check, added; 6 Minor: each kind's swing, the swing worked out once an animal,
float compare, steps102's count, the block) taken in; steps97's far-off bubble tap and steps96's giant egg listed as
flaky (WORKING_FAST.md).

## Result: stage 4c and stage 4 (1 January 2027)

**The goods and grass remade** (two helpers, every one looked at by me beside today's at a bubble's and the window's
size): a speckled egg in a straw nest, a pale blue-green duck egg in a nest of down, a cream wool skein with a pink bow, a
milk bottle (its words say so) with a red cap and a label, a knobbly truffle on leaves, a tan fleece bundle with a blue
bow; grass a soft tuft, long grass golden with plumes (today's colours), each with its cut look. Their sheet 1 cells and
the bubbles' sheet rendered again (372 KB and 26 KB; the bubbles' sheet given a 40 KB limit and a check); the animals'
cells compared with 4a's and the same.

**Stage 4, the animals, is complete**; so is the rework's building. Next: the full set of reviews (docs/REVIEWS.md).

**Tests:** garden.mjs, steps96, steps98, steps107, `npm run check`. Its stage review (no Major; the old scripts' unused
imports, a dead helper and a docstring tidied) taken in; the version stamp 2027-10-12.

## Final review (2 January 2027)

The full set (docs/REVIEWS.md): four fresh reviewers over the rework's 19 commits (cbb91aa to ffd5ae9): code and
architecture (lenses 1, 2), tests and data (3, 4), security and performance (5, 6), UI and accessibility (7); the
readiness gate (8) below. No Blocker. Three Major, all fixed; the Minors fixed where cheap, the rest written down.

**Fixed:**
- *Major (performance):* each young, growing and between-crops model carried its own copy of its ripe model's picture
  (191 models, about 34 MB; on a phone about half a MB each time one crop grows up), downloaded and thrown away, as the
  game shares a material by name. `tools/share-pictures.mjs` takes them out and names the ripe model in the look's
  registry line (`"picture"`); `render/assets.js` loads that model first (a look whose picture didn't load is drawn plain,
  never kept as the shared one); `farm_sprites.py` borrows the ripe material to draw the cell (every sheet rendered again:
  the same to the pixel); garden.mjs checks it's been run. The farm's models: 128 MB to 92 MB.
- *Major (UI):* the guard dog's words were an icon only on a phone, even the friend's-farm warning "A dog guards this
  farm": that one shows its words always (as before the rework); every sign is a button, a tap showing its words.
- *Major (UI):* the place you're on was shown only by a faint fill (about 1.3:1): a lavender ring (about 4.5:1) and bolder
  words too.
- The stage sheets no longer all fetched ahead (about 780 KB for a field that shows one or two): each when painted.
- A tap near a far-off bubble goes to the bubble before another animal's body in front of it (steps97's "flaky" tap was
  this: off the flaky list); steps96's collect holds its giant roll (as steps98 does: off the flaky list too).
- The big paddock: tried again after you couldn't be moved out of its way; "no room beside the field for the big one"
  remembered on the device for the island as it is (a crowded island's long search not run every visit); "Keep it here"
  kept for the island, not the whole device; "Move it" says it's working and is pressed once, the question and its
  answers one named group, its words right when it grew or there's no room.
- Escape (the key, not the ✕) hides the time shown for the plot you're on before it closes the window (R5, WCAG 1.4.13); the keyboard order
  measured by the window's own content width (as its CSS); the Crop book's stages show the young and growing looks; the
  legs' stride phase kept small for phones' shaders.

**Written down, not fixed (Minor and Nit):**
- The old room models (`farm_paddock_room1–3`) still built and shipped though 2c2 draws the pieces (garden.mjs's hay
  budget still reads room3): to go in a tidy-up.
- `STAGED` is a hand-kept list (every crop but the grasses): a new crop must join it (garden.mjs fails if its cells are
  missing, not if it's forgotten).
- Not tested: an older server (update 90 missing) changing nothing; a friend's farm showing the big paddock's picture; the
  herd wandering the whole of the big paddock; an older page's small paddock beside a big one.
- An older page alongside a newer one can wear away nature beside the paddock (accepted in the 2c2 review).
- A young crop is drawn at 0.55 of its ripe size in the window, as in 3D (by design); R9's readability is checked at the
  ripe size.
- Nits: two scales in the paddock's layout table; today's small paddock model loaded before the search; More's
  `aria-pressed` with `aria-expanded`; the sideways rail's times switch has no tap bubble.

**Readiness (lens 8):**
- Every lens answered; no known problem left that's wrong for a player.
- Known for players: a crowded island's first big paddock can take a few seconds to appear (it's found in the background);
  a young crop is small in the window.
- Undo: each stage is its own commit (`git revert` of it); update 90 only adds a column and two functions (nothing else
  reads `paddock_big`), so a revert of the code leaves the data harmless.
- Next: the product owner's sign-off.

**Tests after the fixes:** garden.mjs, `npm run check`, steps83, 86, 88, 89, 95, 96, 97, 98, 102, 123, 124 (steps86 and 88
first caught the ✕ closing nothing while a plot's time showed: fixed); the sheets rendered again from the picture-less
looks, the same to the pixel. The version stamp 2027-10-13.

