# The Farm's rework: its models and its screens (feature PRD)

Status: Approved in its design (the reviews taken in; the product owner's four answers, 30 December 2026); stage 1's tasks next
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
  - **Computer and tablet** (600 px and wider, taller than 560 px): a rail down the left (icon over a word, 80 px wide,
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
