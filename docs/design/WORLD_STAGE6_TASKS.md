# World redesign, stage 6: tasks

The tasks for [WORLD_STAGE6_PRD.md](WORLD_STAGE6_PRD.md) (core track). The
decision: [0006](../decisions/0006-broadcasts-are-events-requests-are-asks.md).

## How the work runs

One task at a time: code → its tests (TESTING.md's map, picked by what can
break) → tick it, one line in the log. No review per task: one code review
at the end of each stage (REVIEWS.md). The product owner asked for no stops.

## The board

| Stage | Tasks | Status |
|---|---|---|
| 6a Measure and gaps | T6.1 ☑ · T6.2 ☑ · T6.3 ☑ · T6.4 ☑ · T6.5 ☑ | ☑ |
| 6b Model Maker into the view | T6.6 ☑ | ☑ |
| 6c Events, asks, buttons | T6.7 ☑ · T6.8 ☑ · T6.9 ☑ · T6.10 ☑ · T6.11 ☑ | ☑ |
| 6d The previews | T6.12 ☑ | ☑ |

## Stage 6a: measure and close the gaps

### T6.1 Measure the arrival in the big world (R1)
- **Change**: the same timing probe in steps74 (Explore → there, the land
  ready, the live channel, the worst frame) at b4e6309 and now, 3 runs each,
  one at a time; the medians and worsts in the Result. If now is more than
  10 % slower: find the cause and fix it (first suspect: the mini-map's
  first drawing of the whole 1 km world as you arrive). Then steps74's waits
  back to 8 s, and a budget check in steps74 (the channel within the
  measured time + 10 %).
  The baseline is measured in a separate worktree at b4e6309 (not committed).
- **Test**: steps74 · **Size**: M

### T6.2 Device choices through the core (R5)
- **Change**: the hotbar (features/build), home comfort (features/home), the
  island preview's seed (world-island.js) through `game.device` (their keys
  in DEVICE_KEYS / DEVICE_PREFIXES already). engine3d's three test switches
  stay (written in settings.js). Private browsing: `game.device` reads and
  writes inside try/catch, as the old code did.
- **Test**: steps69 (hotbar), steps70 (comfort), steps77 (the seed) · **Size**: S

### T6.3 Saved settings through `settings.of` (R5)
- **Change**: `settings.of(name).setMany({...})` (Node checks); Look saves
  avatar and outfits with it, Map its places with `set`.
- **Test**: steps60, steps71 (look), steps61, steps74 (places) · **Size**: S

### T6.4 The two save-clash gaps (R6)
- **Change**: `go`'s `failed` path says the newest when it was taken;
  taking a room away checks the living room's save and says so if it
  clashed.
- **Test**: Node (go), steps70 · **Size**: S

### T6.5 Node checks of the screen (R7)
- **Change**: tests/node: core/screen.js's place, wasInside, keepPlace,
  takeNewest (the living room and My Land fallbacks, a visitor's filter), and
  stop() with a feature left out, and show()'s "no 3D" path (stubs for the
  DOM; show()'s 3D modules aren't loaded in Node). The new Node file in
  package.json's check and TESTING.md's list.
- **Test**: Node · **Size**: M

**End of 6a**: one code review; the tests; a line in the PRD's Result.

## Stage 6b: Model Maker's models into the view (R4)

### T6.6 `options.customModel` gives the built model
- **Change**: view.js stops importing modelmaker.js (`buildModel`,
  `drawingsIn`): Model Maker's feature builds a model (its modelmaker.js,
  moved to features/model-maker/) and the screen passes `customModel(id)`
  that returns it (and its drawings' list). Layer check: render can't import
  it (it's a feature's now). Details (task review): view.js's call is already
  async (`await options.customModel`, :700-713); what it returns carries the
  model and its seat (`data.seat`); the drawings' pictures come through
  `game.ask("things").link` as Model Maker does already; Model Maker loads
  modelmaker.js lazily inside `customModel` (`game.app.module`), never at
  the top (or Three would load with every page). The import map; the paths
  in model-maker/index.js:27, WORLD-ARCHITECTURE.md, TESTING.md, PROJECT.md.
- **Test**: steps64, steps73 (Model Maker), steps61, steps67 (phone budget) · **Size**: M

**End of 6b**: one code review.

## Stage 6c: news as events, asks as methods, buttons by `when` (R2, R3)

### T6.7 The events catalogue (contract first)
- **Change**: core/events.js: each event with its data (JSDoc typedefs),
  `people:changed {people}`, `thing:used {use}`, `owned:changed {}`;
  `piece:changed` goes; how emitting works, in the file; `game.trace`.
  WORLD-ARCHITECTURE.md's table. Node checks.
- **Test**: Node · **Size**: S

### T6.8 Asks are methods only
- **Change**: Together's `channel`, `people`, `others` and Build's
  `trayNow` become methods (`setBuilding(on)`, `building()`, `list()`,
  `trayNow()`); every `game.ask(x).y` a method call; compat.js's
  `worldTogether` and `worldPeopleNow`, and world-names.js's
  `worldShowTray.now`, call the new methods (the tests read them); a Node
  check that every `game.ask("x").y` and `feature("x").y` (screen.js's alias
  too) is a function of x's export.
- **Test**: Node, steps61 (turns), two66 · **Size**: S

### T6.9 The mode by the lifecycle
- **Change**: Build stops telling Adventures, Coins and Home: each does it in
  its own `mode(game, m)` (Adventures stops in build, starts in play; Coins
  its pill and quest list; Home its rooms panel and Build at home); each
  also reads `game.mode` when it opens. **The screen's shared parts** (the
  play bar and its `building` class, the page's `building` class, the name's
  read-only, whose island, Explore's icon and words, the hint) move from
  Build's worldModeShown to the screen, set when a map opens and when the
  mode changes (the screen calls `game.setMode`; Build's enter/leave call
  the screen). Build keeps its panel and the Build button; its `close`
  resets the hotbar. **Things' and Model Maker's resets stay at show** (the
  view asks them before any feature opens, and opening is skipped if your
  avatar can't load): a lifecycle step, not news.
- **Test**: steps61, 62, 65, 68, 69, 70 · **Size**: M

### T6.10 Buttons by `when`
- **Change**: `ui.fill` makes every button (not only those whose `when` is
  true then) and `ui.refresh(game)` sets `hidden` from `when`, only for
  buttons that declare one, after a map opens and after the mode changes
  (the core). Look, Photo, Map and Explore declare `when`; the Shop's
  depends on the coins being loaded, so Coins calls `refresh` after it
  loads. The play buttons keep their own rules (Use: what's near you).
  Build stops setting them. The screen check (world-screen.mjs) records the
  buttons per situation, in build mode too (a deliberate `--update`,
  checked against worldModeShown's old rules).
- **Test**: Node (world-screen), steps59, 61, 66 (two66), 74 · **Size**: M

### T6.11 The rest of the news as events
- **Change**: Together sends `people:changed` (Build listens for its button
  and reads `building()` when it opens); Coins sends `owned:changed` (Build's
  tray listens); the screen sends `thing:used` (Adventures listens, the one
  listener). The calls they replace go.
- **Test**: two66 (turns), steps62 (the tray's locks), steps63, steps65 · **Size**: M

**End of 6c**: one code review.

## Stage 6d: the previews as a feature (R8)

### T6.12 `features/previews/`
- **Change**: world-island.js's screens (going to the island and Explore
  previews, the Island report, Another island) → features/previews/ (their
  ⋮ items from world.js as its slots); world-island.js and its script tag
  go (and its CLASSIC mention in the checks); the old names the tests read
  stay in world-names.js; TESTING.md's island-maker row.
- **Test**: steps76, 77, 78 · **Size**: M

**End of stage 6 (the PRD)**: the final review (the full set) on stage 6;
fixes; the World tests; the Result; the product owner signs off.

## Task review

One review by a fresh reviewer (PROCESS.md step 4). Every Must has a task;
the order and the early risky slice are right. Changed: T6.10 `fill` makes
every button, `refresh` only touches buttons with a `when`, the play
buttons keep their rules, the Shop refreshes after the coins load; T6.9 says
who sets the screen's shared parts and who calls `setMode`, and keeps
Things' and Model Maker's resets at show (the view needs them before
features open; opening can be skipped); T6.8 covers compat.js,
world-names.js and the screen's alias; T6.6's details (async already, the
seat, the drawings, a lazy load); T6.5 tests stop() and the "no 3D" path;
T6.12's extra steps; T6.3's steps74; T6.2's private browsing.

## Log

(One line per finished task.)

- T6.1: the arrival in the big world measured with a probe in steps74, at b4e6309 (before the features moved, a separate worktree) and now, 3 runs each, one at a time. Medians: there 13.9 → 14.4 s (+3 %), the live channel 24.1 → 24.8 s (+3 %), the worst frame 4.3 → 4.1 s: within 10 %, so **not slower** (the slowest of each 3: there 15.0 → 14.7 s, the channel 25.3 → 25.0 s, the worst frame 4.4 → 4.8 s; only 3 runs each, so ±3 % is within the noise). The budget check: the channel within 27.3 s of Explore, timed from the click by itself. The 8 s wait was simply tight for the test browser (b4e6309 fails it too under the probe). steps74 keeps the 20 s wait and gets a budget check: the channel within 27.3 s of Explore (the median + 10 %). The paving check failed at both commits (its redraw is slow in the test browser): listed as a known flaky check.
- T6.2: the hotbar, home comfort and the island preview's seed through `game.device` (private browsing still caught); engine3d's three test switches noted in settings.js (render can't reach the core).
- T6.3: `settings.of(name).setMany` (Node checks); Look saves your look and outfits with it (one save), Map its places with `set`.
- T6.4: a trip that fails after taking the newest says it's the newest (a Node check); taking a room away tries the living room once more from the newest if it clashed, then says so.
- T6.5: tests/node/world-screen-logic.mjs (9 checks: where you were, the newest and its fallbacks, a visitor's filter, stopping with no features, no 3D), in `npm run check`.
- 6a review (one code review): fixed: the arrival budget timed from the click to the channel by itself (not the test's later work), the limit the median + 10 % (27.3 s), the PRD saying why the 20 s waits stay; Look's save can't escape unhandled; taking a room away treats no answer as a clash, as adding one does; the log's worst times and n = 3 caveat. Tests: steps60, 61, 69, 70, 71, 74, 77; after the fixes steps60, 64, 67, 70, 73, 74 (the budget: passes).
- T6.6: modelmaker.js → features/model-maker/ (a pure move); Model Maker's `modelBuilt(id)` loads it only when needed, gets the drawings' pictures through Things and gives the view the built model and its seat (`options.customModel`); view.js imports nothing of Model Maker's. Reviewed (one code review): the same model, drawings, seat and error; nothing loads early; docs fixed. Test: steps64, 73, 61, 67.
- Stages 6a, 6b and 6c are one commit: 6c's edits went into the same files while 6a's and 6b's tests ran.
- T6.7: the events catalogue in core/events.js (each event's data, how emitting works, `events.trace`): `people:changed {people}`, `thing:used {use}`, `owned:changed`, `quests:changed` (found in T6.11: Adventures told Coins to redraw its quest list), `piece:changed` gone (never sent). WORLD-ARCHITECTURE.md's table (who sends, who listens). Node checks.
- T6.8: asks are methods only: Together's `peopleHere()`, `builder()`, `setBuilding(on)`, `othersHere()`, Build's `tray()` (the getters the tests read stay, through compat.js); a Node check that every ask in js/world (game.ask, the screen's feature(), world-names.js's helpers: 40+) names a method of that feature.
- T6.9, T6.10: `game.redraw()` (the core): the screen's shared parts (`screen.page`: the play bar, the name, whose island, Explore's words, the hint), then each feature's `redraw` (Build: its panel, button and hotbar; Coins: its pill and quest list; Home: its rooms), then `ui.refresh` (each button's `when`); after a mode change, on show and on stop. Build enters and leaves with `game.setMode`; Adventures stops and starts in its own `mode`; Build at home moved into Build (it's Build's panel). `ui.fill` makes every button; Look, Photo, Map, Shop, Explore and Build declare `when`. The screen check records which buttons show in 14 situations × play and Build: all 28 the same as the old rules (checked against worldModeShown's).
- T6.11: Together sends `people:changed` (Build listens: the wait on its button, also redrawn), Coins `owned:changed` (Build's tray), the screen and the Use button `thing:used` (Adventures, the one listener), Adventures `quests:changed` (Coins). No feature tells another news by name.
- 6c review (one code review): no blockers; fixed: Build's tray-lock listener set up once (it works if your avatar didn't load), Build reads who's building when it opens, WORLD-ARCHITECTURE.md's lifecycle (`redraw`, `game.redraw()`, `ui.refresh`), two comments. Names differ from the task: `builder()`, `othersHere()`, `tray()`, `events.trace` (for `building()`, `list()`, `trayNow()`, `game.trace`); compat.js reads Together's `people` and `others` getters (kept for the tests). Better than before: after World stops, the play bar is hidden (the old screen left the last place's stick).
- T6.12: `features/previews/` (the Nature, island and Explore previews, their reports, Another island; their five ⋮ items with their `when`); world-island.js and its script tag gone. The screen check: the same menus in all 14 situations (only the five items now the previews feature's). Test: steps76, 77, 78 (the first run used a copy made before this task: run again on the final code, below).
- Final review (the full set, two fresh reviewers: A design, docs and contract; B tests, data, security, performance): no blockers. Fixed: the last news told by name made events, `look:saved` (Together rejoins: the others see your new look) and `models:changed` (Build's Models tray), 12 events now; one request kept as an ask and written down (after the treasure hunt, Build redraws its panel); the previews load modules with `game.app.module`; world-things.js's helpers use `game.ask`; the asks check covers them and asks held in a name (80 asks; shown to fail on a wrong one); a Node check that a mode change redraws and hides a play-only button (shown to fail without it); the screen check records which function each feature's item runs (the previews' five can't be swapped unnoticed); WORLD-ARCHITECTURE.md (status, render's catalogue, previews, the events table, listening in setup), PROJECT.md, the PRD's R1 and Acceptance. Kept as they are, with the reason in the PRD's Result: the arrival budget's margin, the paving check on the flaky list, taking a room away's retry, Look's `outfits: []`, the double redraw.
- The full World suite on the final code (20 tests, one at a time, 21 min): **20 of 20 passed** (steps74 with its budget and the paving check too). `npm run check`: all seven.
- Signed off by the product owner: "approve stage 6" (18 December 2026).
