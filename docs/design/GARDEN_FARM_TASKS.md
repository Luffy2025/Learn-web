# The Farm: tasks

The tasks for [GARDEN_FARM_PRD.md](GARDEN_FARM_PRD.md) (approved 21 December 2026). Stage 1 is
[CORE_GARDEN_PRD.md](CORE_GARDEN_PRD.md)'s (built); this file starts at stage 2.

## How the work runs

One task at a time: read what it touches → code → its one test → tick it on the board, one line in the log. No review
per task (this list gets one review first). Stops: the end of each stage (a stage review of the whole stage, fixes,
tests again, the Result, the product owner approves, one commit), the checks marked **Stop**, anything that changes the
PRD or the design, a test failing twice for the same reason (not a known flaky one). World browser tests one at a time
(`tests\run.ps1 -names X -parallel 1`). Never JS `String.replace` with a replacement holding `$$` on SQL (it becomes
`$`): split/join.

## The board

| Stage | Tasks | Status |
|---|---|---|
| 2 Your farm in 2D | T2.1 ☐ · T2.2 ☐ · T2.3 ☐ · T2.4 ☐ · T2.5 ☐ · T2.6 ☐ · T2.7 ☐ · T2.8 ☐ · T2.9 ☐ · T2.10 ☐ · T2.11 ☐ · T2.12 ☐ | ☐ |
| 3 Friends | (written when stage 2 is approved: outline below) | ☐ |
| 4 More to grow | (written when stage 3 is approved: outline below) | ☐ |

## Stage 2: your farm in 2D

Order: the sums first (everything else stands on them), then the server (the riskiest: money and saved data), the
pretend server, the models and pictures (they take Blender time; can go alongside), the screen, the 3D mirror, the
tests, the docs.

### T2.1 The numbers in the checks
- **Change**: `package.json` `check` runs `node tools/garden-economy.mjs --check`; the model exports the crop table in
  the shape the server's rows take (`kindsRows()`: id, name, kind, level, rank, label, stage, T, harvests, regrow, yield,
  seed, sell, xp per harvest, xp per hour).
- **Done when**: `npm run check` runs the 166 checks; `kindsRows()` gives 18 rows.
- **Test**: `npm run check`.
- **Size**: S

### T2.2 The farm's sums (`grow.js`)
- **Change**: `js/world/features/garden/grow.js` rewritten for the farm (plain data, no DOM): `bringUpToDate(plant, kind,
  now)` (growth while watered: a watering lasts 3 days; a weed or bug coming at `pest_at`; ripe and its fruit; regrowth
  for multi-crop kinds), `stageOf`, `thirsty`, `clear(plant)` (+1 fruit before ripe), `harvest(plant, kind)`
  (fruit with the bonus; regrow or empty), `room(farm, now)` (fills by the hour: (8 + 1.4 × plots + 0.5 × rich plots)
  × rank; at most 3 days), `sell(farm, value, now)` → { back, profit, paid, left } (the seed credit first, then the
  room), `levelFrom(xp)` / `xpToNext(L)`, `rankOf(level)`, `giftsDue(farm, day)` (saved up to 3), `bedOf(plot)` /
  `spotOf(plot)`, `clockFrom` (stage 1's). Numbers from `tools/garden-economy.mjs` (imported there or copied with a
  Node check that they match).
- **Done when**: `tests/node/garden.mjs` rewritten: growth, thirst after 3 days and back, pests (+1 fruit, never
  slower), multi-crop regrowth, the room (filling, the cap, the rank), selling (credit, room, past the room), levels,
  gifts saved up to 3, bed and spot; the model and `grow.js` agree on the numbers.
- **Test**: `node tests/node/garden.mjs` (in `npm run check`).
- **Size**: M

### T2.3 Update 38: the farm's tables and the owner's actions (**risky: early**)
- **Change**: `supabase/updates/update-38-farm.sql`: drops update 37's garden functions and tables; makes
  `garden_kinds` (the 18 rows from `kindsRows()`, stage-4 kinds `for_sale = false`), `garden_farms`, `garden_plants`
  (owner, plot), `garden_basket`, `garden_requests`, `garden_pace`, `garden_log` (stage 3 uses it; made now so the
  table's there); RLS on, no direct writes; functions: `garden_now`, `garden_farm(owner)` (makes yours the first time:
  6 plots, the starter seeds; the day's gifts; plants brought up to date; the room), `garden_act(owner, plots[], what,
  kind, request)` for the owner (plant: a seed, gifted ones first, else bought with coins (the seed credit); water;
  clear; harvest: into the basket with XP and level ups and their free seeds; dig: the seed back before it sprouts).
  The same sums as `grow.js`, line for line. Copied into `supabase/setup.sql` (split/join, never replace).
- **Done when**: `tests/sql/garden.mjs` (PGlite) rewritten for update 38: a new farm, planting (gift, then bought),
  growing by a moved clock, thirst after 3 days and back, a pest cleared (+1 fruit), harvesting (XP, a level up, its
  seeds), multi-crop regrowth, digging up, a resent request doing nothing twice, someone else's farm refused, the rate
  limit.
- **Test**: `node tests/sql/garden.mjs` (with `npm i --no-save @electric-sql/pglite@0.2`).
- **Size**: L: split into **T2.3** (tables, `garden_farm`, `garden_act`) and **T2.4**.

### T2.4 Update 38: the market, land and soil
- **Change**: in update 38: `garden_sell(items, request)` (the seed credit back, then the profit while there's room;
  past the room, the produce stays in the basket, or with `all` sells for the credit only; coins through update 31's
  lock and ledger), `garden_buy_plot(request)` (the next plot: its level, its price), `garden_richer(bed, request)`;
  the basket's limit (500). A Node check that update 38's kind rows match `kindsRows()`.
- **Done when**: `tests/sql/garden.mjs` adds: selling with credit and room, the room filling with time and capped at 3
  days, past the room (kept; or sold for credit), gifted fruit paying no credit, buying plots in order (level and
  coins checked), richer soil (+1 fruit, more room), a resent sale paid once.
- **Test**: `node tests/sql/garden.mjs`; `npm run check` (the rows check).
- **Size**: M · **Stop**: the product owner runs update 38 in Supabase (it replaces update 37: their test garden goes).

### T2.5 The page's server calls and the pretend server
- **Change**: `js/online/server.js`: update 37's garden calls replaced by `gardenFarm`, `gardenAct`, `gardenSell`,
  `gardenBuyPlot`, `gardenRicher`, `gardenNow`. `tests/pages/fake.js`: `FAKE_GARDEN` rewritten as the farm, using
  `grow.js`'s sums so it can't drift from the SQL's rules; `FB.gardenShift` (the pretend clock), `FB.gardenOff`
  (update 38 not run), `FB.coinsBroken` kept.
- **Done when**: the pretend server answers every call in the shapes the SQL gives (checked by T2.11's tests).
- **Test**: steps83 (T2.11).
- **Size**: M

### T2.6 The potato and pumpkin models
- **Change**: `tools/blender/models/garden_growing.py` gains `crop_potato` (a leafy potato plant with a few potatoes
  showing at the soil) and `crop_pumpkin` (a pumpkin on its vine with leaves), in the painterly storybook style
  (SUNRISE_NATURE_ART.md), origin at the soil, sized to a plot (SIZES.md), collision none (`k.collide_none`), LOD as
  ASSET_GUIDELINES.md; `assets/world/registry.json` (tray false); `node tools/collide.mjs --report`.
- **Done when**: both glbs made by the script; collide.json up to date; a close look in the game next to the bed
  (ASSET_GUIDELINES.md's check: one screenshot, close up).
- **Test**: `node tools/collide.mjs --report`; one screenshot batch.
- **Size**: M

### T2.7 The farm's pictures (a sprite sheet)
- **Change**: `tools/blender/farm_sprites.py`: renders each of the 8 stage-2 crops' 4 stages (seed mound, sprout, young
  (the ripe model smaller), ripe), and the 3 state icons' backgrounds if needed, from one camera (three-quarter view,
  soft light, transparent background) at 192 px a cell (shown at 96: sharp on phones) into
  `assets/world/sunrise/farm_sprites.png` and `farm_sprites.json` (cell of each kind and stage). Stage 4's crops added
  as their models come.
- **Done when**: the sheet and its map are made by the script; each picture matches its 3D model (looked at side by side
  once).
- **Test**: the farm screen shows them (T2.11's test checks every kind and stage has a cell).
- **Size**: M

### T2.8 The farm screen: the field and playing in it
- **Change**: `js/world/features/garden/farm.js` (new; an import-map line in `hello.html`; the version bumped): the
  `<dialog id="worldFarm">` (large; a sheet on phones; a ✕ via `js/ask.js`'s list), the top bar (farm level and XP bar,
  coins, the market's room), the field (beds of 2 × 3 plot buttons: the picture from the sprite sheet, state icons
  (Lucide: droplet, sprout/leaf for a weed, bug, sparkles for ripe), "ready at" on the viewer's clock, "for sale: 40,
  level 6" on plots not bought), **tap does the obvious thing** (empty: the seed picker, the last seed first; thirsty:
  water; weed or bug: clear; ripe: harvest; growing: how it's doing), the tools (can, seeds, trowel) with **drag**
  across plots (pointer events, `touch-action: none`, `noSheetPull`), **Water all** / **Harvest all**, keys (arrows,
  Tab, Enter, W, H; not reaching World's walking), a live region for news, reduced motion; what you did shows at once,
  the taps sent together (one `gardenAct` per gesture). `css/world.css` (or a new `css/farm.css` with its link): the
  three sizes, light and dark, 44 px targets.
- **Done when**: you can plant, water, clear, harvest and dig up by tapping, dragging and the "all" buttons, on a
  computer and on a phone; the screen reads right to a screen reader (each plot's label).
- **Test**: steps83 (T2.11).
- **Size**: L: split into **T2.8** (window, top bar, field, tap) and **T2.9**.

### T2.9 The farm screen: tools, basket, Shop, gifts, levels
- **Change**: in `farm.js`: the tools and drag (from T2.8's split), the **Basket** (what you have; Sell: the seed credit
  back, then the room; "The market's full for now: it fills up again over time. Your basket keeps everything."; Sell
  the rest for seed cost), the **Shop** (seeds of your level with their labels ("once a day"), price, Buy 1 / 5; the
  next plot with its level and price; richer soil), the **day's gift** (the week's gifts shown; "3 gifts saved"), a
  level up (its new seeds, said kindly). `features/coins`: the Seeds tab opens the farm's Shop.
- **Done when**: selling, buying seeds, plots and soil, the gift and a level up all work and say what happened.
- **Test**: steps83, steps85 (T2.11).
- **Size**: M

### T2.10 The 3D garden mirrors the farm; stage 1's 3D tools go
- **Change**: `features/garden/index.js`: loads the farm (`gardenFarm`) on your home island; plants drawn by plot
  (`bedOf`, `spotOf` in the beds the garden keeps: bed 0 the free bed, beds 1 and 2 placed by the cottage when plot 7
  and 13 are bought, on clear level land; a missing bed put back); the Garden button opens the farm screen (on a
  friend's island: nothing yet, stage 3); `shown.pause(true)` while the farm's open; the garden hotbar, the
  Plant/Water/Dig/Harvest button and the ring removed (`draw.js` keeps the animations; the ring goes); the hotbar back to
  props (`features/build/index.js`: `worldGardenSlots`, `worldGardenHotbar` and their hand-offs removed);
  `game.ask("garden").isFarmBed(entry)` for Build (no delete, no copy; moving keeps the plants with the bed: they're
  by plot); `garden.bed_raised` off Build's tray (registry `tray: false`); the planter as before.
- **Done when**: what the farm screen plants shows in the right bed and spot in 3D; buying plot 7 puts bed 2 by the
  cottage; Build won't delete or copy a farm bed; the hotbar is props again.
- **Test**: steps83 (T2.11), steps61 (Build), steps69 (the hotbar: back to its props version), `npm run check`
  (world-screen.json updated for the button).
- **Size**: M

### T2.11 The tests
- **Change**: `tests/pages/steps83.js` rewritten (computer size, at home): the farm opens from the Garden button, 3D
  paused; the first farm (6 plots, the gift); tap to plant (gift seeds first), the pretend clock, a weed cleared (+1
  fruit), tap to harvest; drag to plant 3; Water all after 3 days thirsty; Harvest all; the basket: sell (credit, room,
  full for now, sell the rest); the room filling with the clock and capped at 3 days; buy seeds; buy plot 7 (bed 2 in
  3D); a level up (new seeds); keys; every kind and stage has a picture. `steps84` (phone upright: every farm button
  pressed, nothing wider than the screen, the sheet), `steps85` (phone sideways; update 38 not run: the Garden button
  says so kindly; coins broken), `steps69` back to the props hotbar, `steps61` for the tray. `docs/TESTING.md`'s rows.
- **Done when**: steps83, 84, 85, 61, 69 pass (69's known rose-arch failure aside), one at a time; `npm run check`.
- **Test**: those.
- **Size**: M

### T2.12 The docs, then the stage review (**Stop**)
- **Change**: `docs/decisions/0011-the-farm.md` (the farm in 2D, the room, the seed credit, by owner and plot,
  replacing update 37); `docs/WORLD-ARCHITECTURE.md`'s garden row; `docs/TESTING.md`; the PRD's Result: stage 2;
  CORE_GARDEN_TASKS.md pointing here.
- **Done when**: the docs say what was built; then the stage review (a fresh reviewer: lenses 1-6), fixes, tests again,
  the Result, the product owner approves, one commit (no co-author line; never `CORE_SKY_AND_TIME_PRD.md`).
- **Size**: S

## Stage 3: friends (outline: written in full when stage 2 is approved)

- Update 39: `garden_friends()` (friends' farms: needs water, weeds, bugs), `garden_act` for friends (water, clear:
  XP, 5 a farm and 30 a day; the owner's crop +1 fruit), `garden_pick` (1 fruit per friend per crop, the owner losing
  at most 1; after the owner's fair chance; 5 a farm and 20 a day; no seed credit), the log and `garden_thank`,
  `garden_set_picking`, the rules against second accounts (7 days of friendship, 5 days tended), Family view's rule
  (`family_rules`, `set_family_rules`); PGlite tests.
- The farm screen: the friends column (needs-help icons only), visiting a friend's farm (help and pick by tapping),
  the log with Thank, the "Friends may pick" setting; reloads every 20 seconds while a friend's farm is open; the
  Garden button on a friend's island opens their farm; the 3D mirror on a friend's island.
- The farm from Sunrise's main menu (a module outside World, using the same sprite sheet), if it fits; else stage 4.
- Tests: the two-window test (help, pick, the caps, picking off, a too-new friendship), phones.

## Stage 4: more to grow (outline)

- The 10 new crop models (onion, corn, melon, sunflowers, strawberries, beans, roses, blueberries, watermelon, lilies)
  and their sprites; their kinds for sale.
- Garden decorations in the Shop (R12: at least 10, from the models we have).
- Orders (R16), fertiliser (R17), the friends' crate (R18); garden quests.
- The final reviews of the whole PRD (REVIEWS.md: the full set).

## Task review

(To come: a fresh reviewer, PROCESS.md step 4's checklist.)

## Log

- 21 December 2026: the PRD approved as recommended, all four extras chosen; this task list written.
