# Gardening: tasks

The tasks for [CORE_GARDEN_PRD.md](CORE_GARDEN_PRD.md).

**Next**: its stages 2 and 3 are replaced by the Farm ([GARDEN_FARM_PRD.md](GARDEN_FARM_PRD.md), decision 0011): their tasks are in [GARDEN_FARM_TASKS.md](GARDEN_FARM_TASKS.md) (stage 2a built 22 December 2026: stage 1's 3D play removed).

## How the work runs
One task at a time: read what it touches → code → its one test → tick it on the board, one line in the log. No review
per task (this list gets one review first). Stops: the end of each stage (stage review of the whole stage, with lens 5
(security) as well, since visitors and coins are involved; fixes; tests again; Result; the product owner approves; one
commit), the checks marked **Stop**, anything that changes the PRD or the design, a test failing twice for the same
reason.

**The hotbar** (the product owner: "do not have the props in the hotbar, make it fruits, tools etc."; asked again after
the task review: "Garden things always"): on your island, outside Build, the hotbar holds your tools (watering can,
trowel, basket) and your seeds and fruit; props are placed from Build's tray (the props hotbar's quick jump into Build
goes; indoors it stays). No separate "Garden mode": pick a tool or a seed, tap the ground or a plant. **Until update 37
is on the server** the garden hides itself and the hotbar stays as it is now (as coins do before update 31).

## The board
| Stage | Tasks | Status |
|---|---|---|
| 1: vegetables at home | T1.1 ☑ · T1.2a ☑ · T1.2b ☑ · T1.3 ☑ · T1.4 ☑ · T1.5 ☑ · T1.6 ☑ · T1.7 ☑ · T1.8 ☑ · T1.9 ☑ · T1.10 ☑ · T1.12 ☑ · T1.11 ☑ | ☐ |
| 2: friends water and pick | T2.1–T2.6 (written when Stage 1 is done) | ☐ |
| 3: flowers, trees, quests | T3.1–T3.5 (written when Stage 2 is done) | ☐ |

## Stage 1: vegetables at home (the riskiest first: the server's rules and sums)

### T1.1 The growth sums
- **Change**: new `js/world/features/garden/grow.js` (plain data): `bringUpToDate(plant, kind, now)`, `stageOf`,
  `wilted`, `fruitReady`, `afterHarvest` (fruit coming back by watered time), `wateredFor` (hours left); the server's
  clock offset (`clockFrom(answerNow)`).
- **Done when**: a plant watered once grows for a day then stops; watering again resumes from there; stages at the
  right watered seconds; fruit comes back after `regrow`; the same numbers as the SQL (T1.2) on the same inputs.
- **Test**: new `tests/node/garden.mjs` (in `npm run check`).
- **Size**: M

### T1.2a The server: update 37's tables and kinds
- **Change**: new `supabase/updates/update-37-garden.sql`: `garden_kinds` (seeded: the PRD's balance table),
  `garden_plants`, `garden_basket`, `garden_picks`, `garden_claims`, `garden_requests` (RLS; written only by
  functions; cascades; indexes); the growth sum as a SQL function the same as T1.1's.
- **Done when**: reads through; runs twice. **Size**: M

### T1.2b The server: update 37's functions
- **Change**: the same file: `garden_start`, `garden_buy_seeds`,
  `garden_plant`, `garden_water`, `garden_harvest`, `garden_remove`, `garden_return`, `garden_sell`, `garden_now`,
  `garden_plants_of(world)` (each: `for update` on the plant, brought up to date, checked; coins and basket under the
  `coins:` lock; request ids once; 5 calls a second; the daily sale limit); the world setting "friends may pick" read
  from `worlds.settings` (on unless set off); "inside the island": the tile within ±128 of the world's middle (My Land's
  biggest island is 192 m). Stage 2's `garden_pick` and `garden_news` written here too, tested in Stage 2.
- **Done when**: it reads through as safe (every write checked, locked, once); runs twice without error.
- **Test**: read through (and the fakes in T1.3 copy it, tested there). **Stop**: the product owner runs update 37.
- **Size**: M

### T1.3 The calls and the pretend servers
- **Change**: `js/online/server.js`: the garden calls (each returns the server's `now`); `tests/pages/fake.js`: the
  same rules on `FB` (a pretend clock: `FB.clockShift`), the coins through `FAKE_COINS`.
- **Done when**: every fake call refuses what the SQL refuses (owner only, no seed, too close, grown only, twice, the
  daily limit); a fake without the garden (update 37 not run) answers as the real server would (missing function).
- **Test**: `tests/node/garden.mjs` runs the fake's rules; **new `tests/pages/steps83.js`** started here (the garden at
  home: starter pack, buy, plant) and grown task by task (added to run.ps1's `$singles`, a row in TESTING.md).
- **Size**: M

### T1.4 Coins after a sale (core)
- **Change**: `js/world/core/owned.js` `setCoins(n)`, the one place the balance is kept (`game.coinData.coins` read
  from it: coins/index.js's `worldBuy`, `worldClaim` use it too); the coin pill shows it.
- **Done when**: a sale's answer updates the coins shown at once; buying and quests as before.
- **Test**: `npm run check` (world-core), steps62 (coins), steps83.
- **Size**: S

### T1.5 The plant models
- **Change**: Blender: a seed mound, a sprout, a radish (SUNRISE_NATURE_ART.md's look; sizes against the avatar:
  SIZES.md; a simpler far version: ASSET_GUIDELINES.md); young stages are the grown model scaled down; no collision
  (walked over, as flowers: `collide_none`); registered (`garden.plant_*`, `"tray": false`, so Build's tray never shows
  them).
- **Done when**: built, registered, looked at in the game next to the avatar (ASSET_GUIDELINES' check);
  `node tools/collide.mjs --check` up to date.
- **Test**: `npm run check`; a picture in the game.
- **Size**: M

### T1.6 Drawing the garden
- **Change**: new `features/garden/draw.js`: the island's plants as instanced layers (one per stage model in use),
  added to the island's scene (as `features/pets`); wilting as a per-plant colour and tilt; stages looked at again once
  a minute (so a plant moves on while you watch) and redrawn only when one changed; far plants simpler.
- **Done when**: 500 plants of every stage draw in at most about 30 draw calls, within the Low budget.
- **Test**: steps83 (draw calls and triangles with 500 plants).
- **Size**: M

### T1.7 The hotbar: tools, seeds, fruit
- **Change**: `features/build/index.js`'s hotbar shows props only in Build; outside Build it asks garden for its slots
  (`game.ask("garden").hotbar()`): watering can, trowel, basket, then your seeds and fruit with how many; keys 1–9 the
  same; `features/garden/index.js` answers: the 3 tools first, then seeds and fruit you have most recently used (more
  than fit: in the basket); tapping a fruit opens the basket at it (to sell); phones held sideways (the hotbar is hidden
  at `max-height: 560px` today) get a smaller garden hotbar.
- **Done when**: on your island outside Build: tools and seeds in the hotbar, no props; in Build: as before; indoors and
  on a friend's island: as before (a visitor gets the watering can in Stage 2); without update 37: as now.
- **Test**: steps83; **steps69** (the props hotbar in Play: changed to the garden hotbar's checks, its Build part kept);
  steps61 unchanged.
- **Size**: M

### T1.8 Planting, watering, harvesting, digging up
- **Change**: `features/garden/index.js`: with a seed picked, tap the ground: the page checks it's soil (or a bed's or
  planter's top) and asks the server to plant; with the can, tap a plant: water; with nothing (or the basket), tap a
  grown vegetable: harvest; with the trowel: dig up (asked first if grown); a short label on tap ("Carrot · growing ·
  watered for 20 more hours"); the server's answer drawn at once.
- **Done when**: each works at home and is refused with words where it should be (grass, too close, not grown).
- **Test**: the browser test.
- **Size**: M

### T1.9 The basket, selling, the starter pack
- **Change**: a Basket window (from the hotbar's basket): your seeds and harvests with how many; Sell (one, all of a
  kind); the shop's Garden page (seeds, with prices: the coins feature gets them through `game.ask("garden")`, no
  imports); the starter pack given the first time (once, by the server).
- **Done when**: buying seeds takes coins; selling gives the server's price; the daily limit says so; the starter pack
  only once.
- **Test**: the browser test.
- **Size**: M

### T1.10 Plants and the land
- **Change**: Build asks garden before painting ground or placing a thing (`game.ask("garden").plantsAt(x, z, r)`):
  "Dig up the plants here first"; on loading the island, plants on ground that isn't soil any more (or the island made
  again) go back as seeds (`garden_return`), told in words.
  Moving or deleting a raised bed or planter with plants on it: refused the same way.
- **Done when**: Build refuses to paint under a plant or move a bed with plants; a plant on changed ground comes back as
  a seed.
- **Test**: steps83; steps61 (Build) unchanged.
- **Size**: M

### T1.12 The decision record and the docs
- **Change**: `docs/decisions/0010-gardening.md`; TESTING.md; WORLD-ARCHITECTURE.md (the garden feature, its server
  tables); the PRD's Result.
- **Done when**: written.
- **Size**: S

### T1.11 Stage 1's checks
- **Change**: `tests/pages/steps83.js` finished: the starter pack, buying seeds, planting (refused
  on grass), the pretend clock moved on, growing, a day without water (wilted), watering (recovered), harvesting,
  selling (coins), the daily limit, digging up, Build refusing, without update 37 (as now); 500 plants: draw calls and
  triangles; new `steps84.js` at 390 × 844 and `steps85.js` at 844 × 390 (phones upright and sideways; run.ps1's
  window sizes): the garden hotbar and every garden button on the screen, 44 px, with words.
- **Done when**: all pass with `npm run check`, steps61, steps62, steps66, steps69, and the phone budget test.
- **Size**: M. **Stop**: stage review (lenses 1, 2 and 5), fixes, Result, approval, one commit.

## Task review
A fresh reviewer (21 December 2026): 1 Blocker, 5 Major, 9 Minor, 1 Nit; taken in: the hotbar asked again ("Garden
things always": the PRD changed to match); steps69 (the props hotbar) changes; phones sideways; steps83 from T1.3 on;
without update 37 the garden hides; the core and coins tests (steps61, 62, 66, 69, the phone budget); the docs before
the Stop; `setCoins` the one balance; the models' sizes and in-game check; a once-a-minute stage look; beds with plants
protected; more than 9 slots; tapping fruit; T1.2 split; "inside the island"; the shop through `game.ask`; the tray.

## Log
- 21 Dec 2026 · T1.1 · `features/garden/grow.js` (bring up to date, stages, wilted, water, after a harvest, who may pick,
  the server's clock) · `tests/node/garden.mjs` 18 checks, in `npm run check`.
- 21 Dec 2026 · T1.2a, T1.2b · `supabase/updates/update-37-garden.sql` (tables, kinds, the growth sum, every function:
  checked, locked, once) · **run in a real Postgres** (PGlite) by new `tests/sql/garden.mjs`: 45 checks (the owner, two
  friends, a stranger; time moved on) and run twice; it found two bugs (a broken quote from an edit, an ambiguous
  column), fixed · **Stop**: the product owner runs update 37.
- 21 Dec 2026 · T1.3 · `server.js` the garden calls (`gardenKinds`, `gardenPlants`, `gardenBasket`, `gardenStart`,
  `gardenBuySeeds`, `gardenPlant`, `gardenWater`, `gardenHarvest`, `gardenPick`, `gardenRemove`, `gardenReturn`,
  `gardenSell`, `gardenNews`); `fake.js` `FAKE_GARDEN` copying update 37's rules (a pretend clock `FB.gardenShift`;
  `FB.gardenOff` as if update 37 weren't run) · the real rules are tested in Postgres (`tests/sql/garden.mjs`), so the
  fake's are tested through steps83 (started with T1.7–T1.8, when there's something to press).
- 21 Dec 2026 · T1.4 · `owned.setCoins` (the one place the balance changes; coins' buy, claim and refresh use it; the
  coin pill redraws on `owned:changed`) · world-core 90, steps62 37/37.
- 21 Dec 2026 · T1.5 · `tools/blender/models/garden_growing.py`: `plant_mound` (298 triangles), `plant_sprout` (269),
  `crop_radish` (685), `plant_tulip` (752), no collision, registered `"tray": false` · collide.json 161 models.
- 21 Dec 2026 · T1.6 · `features/garden/draw.js`: instanced layers by model and part; wilted paler and drooping per
  plant; a level-of-detail budget (the nearest in full up to 120,000 triangles, stand-ins up to 50,000, the rest not
  drawn; stand-ins cast no shadow); redrawn on a change, once a minute, or after walking 6 m · 500 plants: 14 layers,
  within the budget (found by measuring: the tomato model alone is 3,100 triangles).
- 21 Dec 2026 · T1.7–T1.10 · `features/garden/index.js` (open: kinds, plants, the starter pack; the garden button by
  the stick, its word following what you hold; plant on soil or a bed in front of you, water, harvest, dig up; the
  basket: sell, buy seeds; plants on changed ground back as seeds); Build: the hotbar is the garden's outside Build
  (`worldGardenSlots`/`worldGardenHotbar`, keys 1–9 to it), and won't paint, place, move or delete under plants
  (`ui.plantsAt`); styles (counts, the held slot, sideways phones, the basket); the screen check updated (a Garden
  button) · seed shopping is in the basket, not the coins Shop (simpler; no coins feature change).
- 21 Dec 2026 · T1.11 · steps83 27/27, steps84 9/9, steps85 11/11, steps61 71/71, steps62 37/37, two66 29/29,
  steps69 31/32 (changed for the garden hotbar; its one failure, "the rose arch: you walk through it", fails with the
  garden off too: it was already broken, not by this work), `npm run check` all passing.
- 21 Dec 2026 · T1.12 · decision 0010; TESTING.md; WORLD-ARCHITECTURE.md (the garden feature).
- 21 Dec 2026 · Stage 1 review · 3 Major, 9 Minor, 4 Nits: fixed or left for stage 2 (the PRD's Result) · after:
  tests/sql/garden.mjs 46, `npm run check`, steps83 27/27, steps84 9/9, steps85 11/11, steps69 31/32 (the rose arch:
  already broken).
- 21 Dec 2026 · the product owner's additions to stage 1 · **the Seeds tab** in the Shop window (features/coins hosts it
  only where there's a garden; the garden fills it: cards with each seed's picture (Build's `picture` through
  `game.ask`), grow time, value, Buy 1 / 5); the basket's "Shop for seeds"; **the free garden bed** (6 spots;
  `garden_claim_bed` once per person; placed by the cottage on clear, level land, saved with the island; the raised bed
  in Build's tray for more); planting only into a bed's free spot by you; plants not in a bed asked about on opening ·
  tests/sql/garden.mjs 47, steps83 35/35, steps84 10/10, steps85 12/12, steps61 71/71, steps62 37/37, steps69 31/32 (the
  rose arch, as before) · the pretend server gives the free bed only in the garden's own tests (FB.freeBed), so other
  features' tests keep their islands as they were.
- The product owner's look-over (the bed): plants stand on the bed's soil (79% up the bed's height: cove_beds.py's
  SOIL_Z), not on its rim; the planter dropped as a bed (it has lavender in it); a springy grow-in when a plant is new or
  moves on a stage, a wiggle when watered (only moving plants touched each frame); a pulsing ring on the soil under what
  your tool acts on (green: the spot seeds go in; blue: water; orange: dig up; gold: harvest) · steps83 41/41, steps84
  10/10, steps85 15/15, steps69 31/32 (the rose arch, as before).
