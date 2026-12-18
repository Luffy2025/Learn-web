# World redesign, stage 6: finishing the design: core PRD

Status: Done and signed off (approved: "go on with stage 6"; the result: "approve stage 6", 18 December 2026; reviewed: design and industry)
Track: Core
Decision record: docs/decisions/0006-broadcasts-are-events-requests-are-asks.md
Asked for by: the product owner (the redesign's final review, open items 1 to 8)

## 1. Problem

The redesign (stages 1 to 5) is built, but its final review left eight open
items (docs/design/WORLD_REDESIGN_PRD.md, Final review). The important ones:

- **Features still steer each other.** About 40 calls go from one feature
  (or the screen) into another by name through `game.ask`. Some are
  *requests* (Build asks Model Maker for your models), which is fine; many
  are *news* told to one listener by name (the screen tells Build the mode
  changed; Build tells Adventures, Coins and Home to start, stop or redraw).
  Build also sets other features' buttons (Avatar, Map, Shop, Photo,
  Explore) and Together sets Build's. A new feature can't hear the news
  without someone editing Build.
- **The 3D view knows features' things** (`render/view.js` imports actors,
  animals, linked things, Model Maker's models and the home's rooms), so a
  feature's things can't be added without editing view.js.
- **Arriving in the big world may be slower** (two test waits were raised
  from 8 to 20 s without measuring).
- **Small gaps**: some saves and device choices skip the core's rules; two
  rare save-clash cases; risky paths without tests; the previews' screens
  are still an old script.

## 2. Goals

- News goes by events; requests go by `game.ask`; no feature sets another
  feature's buttons.
- view.js draws what features register, without importing them.
- The arrival in the big world measured, and fixed if it got slower.
- The small gaps closed, and the risky paths tested.

## 3. Non-goals

- No change anyone can see (except a faster arrival, if it was slower).
- Not routing Sunrise's own services (Server, Maker's…) through `game.app`
  (decision 0005's first exception stays).
- Not removing the old names the tests read (they stay for the tests).
- Not new features.

## 4. Requirements

- **R1 (Must)**: the arrival in the big world measured against a named
  baseline: commit b4e6309 (after stages 2 and 3, before the features moved),
  the same machine, quality and test,
  at least 3 runs each, the median and the worst: the time to be there, to
  the land ready, to the live channel, and the worst frame. "No slower" =
  within 10 %. If slower: fixed. A budget check stays in the test (the
  live channel within the measured median + 10 %). (Measured: not slower;
  the 8 s waits were too tight for the test browser at the old commit too,
  so steps74 keeps 20 s waits: T6.1's log.)
- **R2 (Must)**: news is told by the lifecycle or an event, never to one
  feature by name. Listed calls that go (the tasks list each): the screen →
  Build's mode, Build → Adventures start/stop, Build → Coins show and the
  quest list, Build → Home's rooms and Build at home, the screen → Things'
  and Model Maker's resets, Coins → Build's tray (news: `owned:changed`),
  Together → Build's button (news: `people:changed`), the screen → a thing
  used (news: `thing:used`, one listener: Adventures). Requests stay
  `game.ask`, and **asks are methods only** (Together's `channel`, `people`,
  `others` and Build's `trayNow` become methods), so a missing feature's
  stand-in is always safe.
- **R3 (Must)**: each feature sets only its own buttons. The core checks each
  side button's `when(game)` again whenever the mode changes or a map opens
  (`ui.refresh`), so Look, Photo, Map, Shop and Explore just declare `when`;
  the screen sets the page's shared parts (the play bar, the name, whose
  island); Build sets only the Build button and its panel.
- **R4 (Must)**: view.js imports nothing that belongs to a feature: Model
  Maker's models come in built (`options.customModel` gives the model, not
  its data), so modelmaker.js moves to features/model-maker/. actors.js,
  animals.js, linked.js, kits.js and home.js (the rooms' walls and floors)
  are render's own catalogue of how things in the world are drawn (written
  down in decision 0006), not features'. No registry; nothing more loads at
  page load.
- **R5 (Must)**: Look and Map save through `game.settings.of` (Look's two
  keys at once: `setMany`); the hotbar, home comfort and the island
  preview's seed (world-island.js) through `game.device`. render/engine3d.js
  keeps its three test switches in localStorage on purpose (render is below
  the core and can't reach `game.device`).
- **R6 (Should)**: the two save-clash gaps closed.
- **R7 (Should)**: Node checks: core/screen.js (where you were, taking the
  newest, a missing feature), every event's data, `ui.refresh`, asks are
  methods only (a check over each feature's export).
- **R8 (Could)**: the previews' screens (world-island.js) become a feature.
- **Always Must**: nothing the player can see changes; old saved worlds open;
  within the budgets; every World test passes (changed only to read the game).

## 5. Who depends on it

| Who | Uses | Must change? |
|---|---|---|
| core/screen.js | build.modeShown, build.enter, build.hotbarReset, things/model-maker reset, adventures.use, coins.load, island-look.lookNow, together.cleanForVisitor | the news ones: lifecycle/events (resets in the features' own `close`; the mode through `setMode` and `mode` hooks); requests stay |
| features/build (worldModeShown, build/index.js:18-55) | sets Look, Map, Shop, Photo, Explore; tells Adventures, Coins, Home | yes |
| features/together (:178) | sets Build's button | yes: `people:changed` |
| features/coins (:19, :52) | tells Build to redraw the tray | yes: `owned:changed` |
| render/view.js (:26) | modelmaker.js | yes: Model Maker gives built models (options.customModel) |
| render/view.js (:27-31) | actors, animals, linked, kits, home | no: render's own catalogue (decision 0006) |
| core/ui.js (:28, :51) | `when` checked once at fill | yes: `refresh` |
| core/events.js | 9 events; `thing:used {thing}`, `people:changed {count}` | yes: the catalogue with each event's data; `owned:changed`; `piece:changed` goes (unused) |

## 6. Acceptance

- R1: the numbers in the Result; steps74 keeps its 20 s waits (the 8 s
  waits fail at the baseline too), plus a budget check (the live channel
  within the measured time + 10 %).
- R2: each listed call gone (grep in the Result); a Node check that every
  `game.ask("x").y` is a method of x's export.
- R3: the screen check (world-screen.mjs) adds the mode and the maps: the
  same buttons shown as before in every situation, Build and play.
- R4: the layer check: modelmaker.js is in features/model-maker/, so render
  can't import it (the tool already says so); steps59, 60, 64, 67 (the phone budget),
  68, 70, 72, 74 pass.
- R5: grep: no `localStorage` in features or world-island.js; Node checks of
  `setMany`.
- R6, R7: Node checks. R8: steps76, 77, 78.

## Design

### Context

Events (core/events.js: 9; listeners owned and removed on close; an emit
copies its list and catches each listener's error). The lifecycle: `open`,
`close` (reverse), `tick`, `mode` (setMode calls each open feature's `mode`,
then emits `mode:changed`, only when the mode changes). `game.ask(name)`:
a feature or a do-nothing stand-in. view.js gets `customModel` and `links`
as options already (core/screen.js).

### The contract

- **The events catalogue** (core/events.js): each event with its data, a
  JSDoc typedef, checked by name: `map:opened {map}`, `map:closing {map}`,
  `mode:changed {mode}`, `world:saved {}`, `look:changed {avatar}`,
  `people:changed {people}` (was `{count}`: nothing used it), `thing:used
  {use}` (was `{thing}`: nothing used it), `vehicle:left {e, from}`,
  `owned:changed {}`. **How emitting works**, written in the file: it runs
  the listeners now, in the order they were added, each in its own try (one
  that throws doesn't stop the others); an emit from inside a listener runs
  at once too (no queue: nothing in World emits in a loop); `game.trace =
  true` logs each event and how many heard it (for finding who reacts).
- **State events have a value to read**: a feature that opens late reads it
  (`game.mode`; Together's people: `game.ask("together").people()`), so
  every listener also reads the current value when it opens.
- **Order**: listeners must not depend on each other's order. Where order
  matters, the core calls in order (the lifecycle: open, close, mode).
- **Asks** are methods of a feature's default export; nothing else.
- **`ui.refresh(game)`**: each side and play button's `hidden` from its
  `when(game)`; called by the core after a map opens and after the mode
  changes.
- **view.js's options**: `customModel(id)` returns the built model (Model
  Maker builds it with its modelmaker.js). The rooms are still drawn by
  render/home.js (drawing, render's own).

### Alternatives considered

- **A registry of 3D makers** (the first draft): view.js uses those files in
  about ten ways (the catalogue, sizes and seats, water, bumps, vehicles,
  glow at night, the ghost and tray pictures, roofs); a registry would need
  ten hooks and would load the 3D part at setup: rejected (design review).
- **Everything as events**: requests need answers; events with replies are
  the event-bus trap: no.
- **A `provides` list per feature**: a second list to keep in step with the
  export: the export is the list (design review).
- **Dependency injection; ECS**: heavier than needed (decision 0002).
- **`world:showing` / `world:stopped` events**: features are closed at those
  moments, so nobody would hear them; the features' own `close` does it.

### Moving over

Each news call and its listener change in the same task. view.js's options
change with Model Maker and Home in one task each.

### Cross-cutting

Performance: events a few times a trip; `ui.refresh` on a mode change or a
map (a dozen buttons); nothing per frame; nothing more at page load.
Saving: the same keys. Safety: visitors' rules unchanged. Tests: Node checks;
the World tests; the phone budget.

### Risks

- A feature that relied on being told in an order (the hotbar after the
  mode): kept as a lifecycle call (Build's own `mode`).
- `ui.refresh` and a button whose words change too (Explore says Home in
  the big world): `when` only shows or hides; its words stay its owner's
  (the screen's page code sets Explore's words with the map).

## Stages

- **6a**: R1 (measure), R5, R6, R7's screen checks.
- **6b**: R4 (Model Maker's models into view.js as options: a small, risky
  slice early, in view.js).
- **6c**: R2 and R3 (events, asks as methods, buttons).
- **6d**: R8 (the previews as a feature).

## PRD review

Two fresh reviewers (docs/REVIEWS.md → Reviewing a plan).

- **Design review**: changed the PRD: the 3D registry dropped (view.js
  uses those files in ten ways, and registering at setup would load the 3D
  part on every page); Model Maker's models and the home's walls come in as
  view.js's options, actors/animals/linked/kits are render's own; the
  showing/stopped events dropped (nobody's open to hear them: the
  features' `close` does it); the mode through the `mode` hooks; buttons by
  `when` checked again (`ui.refresh`); `provides` dropped (the export is the
  list); asks methods only (a bug: a missing Together broke Build's
  `channel.setBuilding`); `owned:changed` added; each Must made checkable;
  the Model Maker slice early (6b); decision 0006 to write.
- **Industry review** (sources: [Unity event channels](https://unity.com/how-to/scriptableobjects-event-channels-game-code),
  [Godot signals good practices](https://www.gdquest.com/library/signals_good_practices),
  [Lyra's Gameplay Message System](https://unrealcommunity.wiki/gameplaymessagesystem-74b916),
  [Bevy events](https://taintedcoders.com/bevy/events),
  [Nystrom: Event Queue](https://gameprogrammingpatterns.com/event-queue.html) and
  [Service Locator](https://gameprogrammingpatterns.com/service-locator.html),
  [web.dev: performance budgets](https://web.dev/articles/performance-budgets-101)):
  news as events and requests as asks, each feature owning its UI, are how
  engines do it. Changed the PRD: the events catalogue with each event's
  data; how emitting works (now, in order, each caught, no queue; tracing);
  state events have a value to read for late openers; no listener depends
  on order; R1's method (baseline, runs, tolerance, a budget check kept in
  the test).

Tasks: [WORLD_STAGE6_TASKS.md](WORLD_STAGE6_TASKS.md)

## Result

Built, December 2026 (stages 6a to 6d; the board and the log:
[WORLD_STAGE6_TASKS.md](WORLD_STAGE6_TASKS.md)). **Signed off** by the
product owner ("approve stage 6", 18 December 2026).

- **R1**: the big world's arrival, 3 runs each, one at a time, at b4e6309
  and now. Medians: there 13.9 → 14.4 s, the live channel 24.1 → 24.8 s
  (both +3 %), the worst frame 4.3 → 4.1 s: within 10 %, **not slower**
  (only 3 runs: weak evidence, but no sign of a slowdown). steps74 keeps
  its 20 s waits (the 8 s waits fail at b4e6309 too) and checks the live
  channel within 27.3 s of Explore (the median + 10 %).
- **R2**: news goes through the lifecycle (`mode`, `redraw`) or one of 12
  events; a Node check that every ask (80, including asks held in a name)
  names a method. One request stays an ask, on purpose: after placing the
  treasure hunt, Adventures asks Build to redraw its panel
  (`game.ask("build").changed(state)`): one feature, at once, in order.
- **R3**: every button says when it shows (`when`), redrawn by
  `game.redraw()` → `ui.refresh`; the screen check: the same buttons in 14
  situations × play and Build as the old rules; a Node check that a mode
  change redraws.
- **R4**: modelmaker.js is Model Maker's; the view is given models built.
- **R5, R6, R7**: no `localStorage` in the features; `setMany`; a failed
  trip says it's the newest; Node checks of the screen (12).
- **R8**: `features/previews/`; world-island.js gone.
- **Reviews**: the PRD (design + industry), the tasks, one code review per
  stage (6a, 6b+, 6c), and the full set at the end (two fresh reviewers):
  their findings are fixed or listed in the log.
- **Tests**: the full World suite on the final code, 20 of 20; `npm run
  check`, all seven.

Deviations and what's kept as it is (with the reason):

- R1 asked for "land ready" too: not measured on its own (the probe timed
  there, the channel and the worst frame).
- The budget's margin is 10 % (about 2.5 s): World tests always run one at
  a time (WORKING_FAST.md rule 6), the same way it was measured. If it
  fails, measure again before widening it.
- steps74's paving check is on WORKING_FAST's flaky list (it failed at
  b4e6309 too); it passed in the final run.
- Taking a room away: if the retry's fetch fails after the room was taken
  away, you're told it couldn't be removed (it was). Rare, and older than
  this stage; left for when Home is next worked on.
- Look's save writes `outfits: []` when there were none (the readers
  expect a list); a mode change during show or stop redraws twice (cheap:
  about ten buttons).
- 6a, 6b and 6c are one commit with 6d: their edits shared files while the
  tests ran.
