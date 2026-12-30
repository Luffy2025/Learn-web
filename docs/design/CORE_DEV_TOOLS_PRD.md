# Fast testing and direct map links: core PRD

Status: **Done**: stages 1 to 3 built (19 to 30 December 2026), the final review done and fixed, signed off by the product
owner (30 December 2026)
Track: Core
Decision record: written with the design's approval (where the plain movement code lives; the collision-shape format)
Asked for by: the product owner, 19 December 2026 ("the game should have a way to fast load for testing, no
graphics … and a fast way of opening any map directly")

## 1. Problem

- **Every World check needs the whole game in a browser.** A test page loads Sunrise, logs in, opens the dashboard,
  opens World, picks the map from the ⋮ menu and waits for it to draw: one to two minutes before the first check runs.
  So walking was tested rarely and too little, and the product owner found the Lily Falls bugs (walking on air, stuck in
  the pond, sinking into boulders).
- **Opening a map takes clicks.** To check Lantern Cove you go dashboard → World → ⋮ → the preview, then walk to the
  spot to look at.

## 2. Goals

- On a development computer, open any World map straight away, at a chosen spot, from a link.
- Run World's ground, the things on it, their collision and the walking rules in Node, with no browser and no drawing.
- A walk test of a whole area that runs in seconds, so it's run whenever anything walkable changes.
- One copy of the rules: the game and the tests run the same code, checked to agree.

## 3. Non-goals

- Nothing changes for players: the link is for development only (the product owner's decision).
- No physics engine (Rapier, Ammo): our movement rules stay, only moved so Node can run them.
- Not a replacement for looking: pictures and the product owner's checks stay for anything visible.
- Visiting someone else's island by link; automatic test runs on GitHub.
- **The camera** (it zooming where you aren't; trees in the way) is fixed separately, as small changes (see-through,
  the kept camera re-centred: done 19 December); a plain camera rule with its own Node check can follow this PRD.

## 4. Requirements

### Stage 1: the link

- **R1 (Must) A development link.** On localhost only (refused elsewhere, silently: the address is cleaned as now),
  `hello.html?world=MAP&at=X,Z` (and `&face=`, and a map's own options: `&template=lantern&seed=3`) opens World on that
  map at that spot, skipping the dashboard and the tour (the tour is shown another time, not lost).
  - It goes through World's normal opening (`openWorld`), so a first-timer's island is made, an old saved world is
    upgraded, your look is set, and a device without 3D says so; then straight to the map in one show.
  - It survives the page's start-up (today `setAppMode` rewrites the address and would drop it): read it first, keep
    it, act on it after logging in. A page refresh opens it again.
  - Every value is checked: `world` is a known map you may open now (your land, the previews, Explore, your home);
    `template` a known one; `seed`, `at`, `face` finite numbers inside the map. Anything else: the dashboard, with a
    plain message that never shows the link's own text.
  - `at` is in the scene's metres (as `spot()` gives). You stand on the highest place you can stand there (on a cliff's
    top, not under it); inside something or in deep water: the nearest free spot.
  - Map names in the link: the map ids (`myLand`, `islandPreview`, `explorePreview`, `naturePreview`, `bigWorld`). (Not
    `home`, as first written: the task review left your home out: going in the first time makes a room, which a link
    shouldn't do.)

### Stage 2: the world without graphics, and the walk test (its design is written before stage 2 starts)

- **R2 (Must) The movement rules in one plain module** (no Three.js, no DOM, no clock, no random numbers: time comes in
  as an argument): step height, your width, walkable slope, wading depth, boxes, docks, walked-on surfaces, falling and
  jumping. It holds its own state (where you are, on the ground or falling) and takes the input direction in world space.
  The game uses it; the camera, the avatar, keys, sitting and vehicles stay in `people/walk.js` (vehicles' rules are a
  known leftover, moved later).
- **R3 (Must) A fixed time step.** Movement advances in fixed steps (1/60 s), the leftover carried to the next frame, so
  it walks the same at any frame rate (today it moves by each frame's own time: a test proves only the speed it ran at).
- **R4 (Must) The world's solid state in a plain module**: the ground (its heights, pieces, wading) and every thing's
  collision (nature, registry models, kits, actors, the cottage, docks and bridges, room walls), built from the same
  code in the game and in Node. `render/` draws from it and keeps no copy. The shapes are a list with a `kind` (box,
  circle, dock, surface height grid), so more kinds can come.
- **R5 (Must) Models' collision made once, when the model is made.** Each model's collision (its size; its surface grid
  when it's walked on) saved as a small data file next to it by the model tools, read by both the game and Node: no
  model reader in Node, and less work on phones when a map opens; a check fails if a data file is older than its model.
- **R6 (Must) The walk test.** `npm run walk -- MAP x0,z0,x1,z1` (scene metres) walks a grid of starts over the area,
  each in 8 directions, at 1/60, 1/30 and 1/20 s steps, and fails on:
  - **inside**: not free at your feet after a step;
  - **on air**: standing with nothing under your middle within 5 cm;
  - **too deep**: on foot where the water is deeper than wading;
  - **stuck**: from a free spot, under 30 cm moved in every one of 8 directions in 1 s.
  About 400 walks in under 10 seconds.
- **R7 (Must) A test map of known cases**: a small plain map in `tests/` with one of each rule (a step just under and
  just over the limit, a slope at the limit, a pond deeper than wading, a dock, a thin wall, a gap narrower than you),
  checked in under a second, so the rules are tested apart from any map's art.
- **R8 (Must) A recorded result.** The Lily Falls grid's results saved in `tests/` (a fingerprint with a version, like
  `world-land.mjs`'s) before anything moves, compared on every check; walking changed on purpose: recorded again, said
  in the commit.
- **R9 (Must) Game and test agree.** A test page writes the ground, walls and surfaces at about 200 points round the
  cliff; Node gives the same.
- **R10 (Must) Time**: `npm run check` stays under 30 s in all (replaced: under a minute, docs/COLLISION.md; about 36 s now with
  every map's quick walk), running the test map and one small grid per map;
  the full grids are `npm run walk:all`, run when collision changes (TESTING.md says when).
- **Always Must**: nothing the player sees changes; old saved worlds open; walking's time per frame and `refreshBumps`'s
  time don't grow (measured with the existing timings); every feature keeps working; new files in the import map.

## 5. Who depends on it (from the code)

| Who | Uses | Must change? |
|---|---|---|
| `js/online/server.js`, `accounts.js`, `js/tour.js` | the address, logging in, the tour | yes (stage 1): keep and act on the link |
| `js/world/world.js` `openWorld`, `core/maps.js`, `core/screen.js` | opening World, the map, your start | yes (stage 1) |
| `people/walk.js` | the movement rules | yes (stage 2): uses the plain module |
| `render/view.js` (`groundAt`, `wadeAt`, `refreshBumps`, `surfaceOf`), `render/engine3d.js` (`smoothHeight`), `render/assets.js` | the ground and collision | yes (stage 2): built from the solid state |
| `render/kits.js`, `actors.js`, `linked.js`, `home.js` | collision shapes next to meshes | yes (stage 2): shapes to plain data |
| `land/ground.js`, `land/lantern-cove.js` | heights; the pond's depth | no (read) |
| `features/vehicles`, `adventures` (`bumpsChanged`), `pets`, `together` (`groundAt`), `map` (`groundAt`), `build` (`goTo`); `render/animals.js` | the same `shown.*` calls | no: kept as they are |
| `tools/check-world-layers.mjs` | the layer rules | yes: plain files may not import `render/`, `vendor/` or the DOM |
| `hello.html` import map, `sw.js` (offline: links already work, `ignoreSearch`) | modules, offline | yes: new files listed; one offline check for a link |
| tests: `tests/node/*`, `tests/pages/steps60, 67, 68, 74, 78` (`worldWalk`, `shown.bumps`) | the walking and bumps' shape | no: kept; their shape is now a contract |

## 6. Acceptance

- R1: on localhost, `hello.html?world=islandPreview&template=lantern&at=42,-47` shows Lantern Cove with you on the
  cliff top in one step, after logging in if needed; a refresh does the same. A new person by link gets their island
  made; an old saved world opens upgraded; a device without 3D says so; an unknown map, a map you can't open, and `at`
  go to the dashboard with a message; `at` past the map's edge: the map's start, with a message. On the live site the link does nothing.
- R2/R3: the recorded Lily Falls result (R8) is the same after the move, at every step size.
- R4/R5/R9: Node and the browser agree at the 200 points; the check fails if a model's collision file is out of date.
- R6/R7: the walk test reproduces the Lily Falls grid (0 inside, 0 stuck) in under 10 s and finds the old bugs when put
  back on purpose (flat boxes on the cliff; a 1.5 m pond with no edge); the test map passes in under a second.
- R10: `npm run check` is timed under 30 s (replaced: under a minute, docs/COLLISION.md).

## Design

### Stage 1 (built)
The link is read at the page's start (`js/online/worldlink.js`, a plain file Node tests), kept in the address while
you're on its map, opened after logging in by `openWorldLink` → `worldOpenTo` (World's normal opening, straight to the
map), standing you through the screen's arrival spot (`game.arriveAt`).

### Stage 2 (for approval before its code)

**Context.** Walking (`people/walk.js`) asks the view four things: `groundAt`, `wadeAt`, `bumpsNear`, `surfaceAt`
(and docks through `groundAt`). Those live inside `render/view.js`'s closure: the ground from the shown pieces (`store`,
`readPiece`, `cornerAt`, `topAt`, `smoothHeight` from `engine3d.js`), the things' shapes from `refreshBumps` (nature by
formula; registry models by `bodyFoot`'s slices of their loaded meshes, or their `bumps`, or `surfaceOf`; kits' shapes
made next to their meshes in `kits.js`; actors' in `actors.js` (already a plain table); the cottage, bridge and dock
written in `view.js`; room walls in `home.js`).

**The contract** (a new plain folder `js/world/physics/`, layer 3, importing only `land/` and `util/`; the layer
check keeps it free of `render/`, `vendor/`, the DOM and the clock):
- `physics/ground.js`: `makeGround({ land, home, kinds })` → `{ addPiece(cx, cz, data), removePiece(cx, cz),
  topAt(x, z), kindAt(i, j), groundAt(x, z), wadeAt(x, z), docks }`: the piece store and every height rule moved from
  `view.js` (with `smoothHeight`, `cornerAt`, `liftOf`, wading at 0.6 m). `view.js` keeps one and draws from it.
- `physics/shapes.js`: `shapesOf(entry, info)` → a list of `{ kind: "box" | "circle" | "dock" | "surface", … }` for any
  placed thing, from plain data: nature formulas, the registry's `bumps`/`collide`, the collision files (below), the
  actors' table (moved here), the kits' shapes (moved out of `kits.js` as a table), the cottage, bridge and dock, room
  walls. `physics/solid.js`: `makeSolid(ground)` → `{ set(entries), bumpsNear(x, z), surfaceAt(x, z) }` (the grid by
  piece, as now). `view.js`'s `refreshBumps` keeps seats and usables (what you can do, not where you can go) and gets
  bumps, docks and surfaces from it.
- **Collision files**: `assets/world/collide/<model>.json`: the model's box, its foot (the slices `bodyFoot` uses), and
  for `collide: "surface"` its 20 cm height grid (as `surfaceOf` makes now), with the model file's size and date. Made by
  `tools/collide.mjs` (Node, a small GLB reader of positions and indices only; skips see-through materials by the
  material's alpha mode) for every registry model; `npm run check` fails if one is missing or older than its model. The
  game reads them instead of measuring meshes at load.
- `physics/move.js`: `makeMover(world)` (world: `groundAt`, `wadeAt`, `bumpsNear`, `surfaceAt`) → `{ state: { x, y, z,
  face, fall, onGround }, step(input, dt) }`: `floorAt`, `free`, the step, slope and width rules, falling and jumping,
  in fixed 1/60 s steps (`step` runs as many as `dt` holds and carries the rest). `walk.js` keeps the camera, the avatar,
  keys, sitting, vehicles and `goTo`, and moves you with it.

**The Node world** (`tests/node/world-walk.mjs`): the map's plan (`land/island.js`, as the land checks do), its pieces
into a `physics/ground.js`, its things (`objectsIn`) through `physics/shapes.js` with the registry and the collision
files read from disk, a mover; the walk grid as R6 says. The test map of known cases (R7) is a plain plan in `tests/`.

**Changes from the design review (ready with changes; all taken in):**
- **The layer rule is enforced**: `physics/` may import only `land/` and `util/random.js`; the layer check scans
  `physics/*.js` for the DOM and the clock (`document`, `window`, `performance`, `Date`, `Math.random`, `fetch`), with a
  self-test case each. What physics needs from render (`kinds`, `walkThrough`, `baseOf`, `BRIDGE`, `CHUNK`, the home's
  chunk rule, `animalOnWater`) moves to `physics/` (or `land/`) and render imports it from there.
- **One collision file**: `assets/world/collide.json` (by model id), fetched with the registry's `?v=` (the offline
  helper keeps files for good), each model's entry with a hash of its file's content (not its date); the check compares
  hashes. Surface grids store "no rock" as `null`. Models without an entry (Model Maker's, `city.bush`, kits and linked
  things with no shapes) keep their foot measured from their drawn mesh by the view, passed in (`shapesOf(entry, { foot,
  open })`); Node skips them and says so.
- **The ground and the world**: `physics/ground.js` offers `topAt`, `kindAt`, `levelAt`, the bed, and the piece store with
  its edits (`setTiles`, lifts, read-only, the home lock, saving's data out, a "piece changed" callback); `physics/world.js`
  composes `groundAt`/`wadeAt` from the ground plus docks and bridges, and `settle(entry)` (every thing's height, with the
  dock, boat and lily rules). `shown.groundAt`/`wadeAt` call it, so animals, pets, vehicles and the map keep docks.
- **The shapes**: a list of `{ kind, x, z, r, hx, hz, round, top, e }` (scene metres; `e`, the thing, kept: vehicles use
  it), hidden things skipped, actors' doors open or shut, linked things included, surfaces in a grid by piece.
- **The mover** returns `{ state, step(input, dt) → events, jump(), place(), free(), floorAt(), gap() }`; events (landed,
  left the ground) collected per frame for the animations; `wading`; the leftover time reset when you sit, ride or move.
- **The fixed step is drawn smoothly**: you and the camera drawn between the last two steps; at most 3 steps a frame;
  its time measured per step and per frame on the phone budget.
- **Order**: the baseline first (the recorded walks and the browser's ground, walls and surfaces at 0.25 m round the
  cliff, dumped from the browser); the mover moved early so Node replays the baseline at once; then the ground and the
  shapes, each checked in Node against the dump.

**Alternatives considered.** A faster browser test still loads the whole app. A physics library changes how walking
feels and adds a big dependency. Reading models in Node at test time (three's loader needs workarounds, and the game's
shared materials can differ) drifts from the game: one collision file both read is simpler and also saves phones the
measuring at load. Keeping the ground in `view.js` and copying it for Node breaks "one copy of the rules".

**Moving over.** One piece at a time, each behind the same `shown.*` calls, so every feature keeps working: ground first,
then shapes, then the mover; the recorded walk result (T2.1) checks each step; the old code is removed in the same task
that replaces it (nothing kept twice).

**Cross-cutting.** Performance: `refreshBumps` and walking timed before and after with the existing timings (no slower);
the collision files are a few KB a model (surfaces: about 30 KB for the cliff), fetched with the model. Saved data: none
changes. Phones: less work at load (no measuring meshes). Tests: the Node checks below, `npm run check` under 30 s.

**Risks.** The ground move is the biggest (it's under every map): done first, checked by the recorded result and the
land fingerprints. The fixed step changes walking very slightly: recorded again on purpose, said in the commit.

## Stages

- **Stage 1**: R1, the development link (small; useful at once).
- **Stage 2**: R8 first (record today's result), then R2, R3, R4, R5, R7, R6, R9, R10, for Lantern Cove.
- **Stage 3**: walk tests for every map's walkable models; TESTING.md says when to run what.

## 9. Decisions (the product owner, 19 December 2026)

1. **Dev only for now**: the link works only on a development computer (localhost), not on the live site.
2. **The link first** (stage 1), then the fast tests.

## PRD review

- **Design review** (fresh reviewer): ready with changes. Taken in: the link survives start-up and goes through
  `openWorld` (it was erased by `setAppMode`, and skipping `openWorld` would skip making islands and upgrading old ones);
  `at` stands you on top, not under a cliff; every link value checked; the no-graphics world covers the ground and every
  thing's collision, not only boxes and surfaces (R4); a plain layer-3 folder, not `util/` (upward import), with the
  layer check extended; the walk test's failures defined (R6); a time limit on `npm run check` (R10); game-and-test
  agreement a Must (R9); the mover holds its state; the camera named as a non-goal; budgets measured; the "who depends"
  table completed from the code.
- **Industry review** (fresh reviewer, sources below): approve with changes. Taken in: a fixed time step (R3: without
  it a test proves only one frame rate); no clock or random numbers in the rules (R2); a recorded result compared on
  every check (R8, golden/replay tests); a test map of known cases (R7, like Unreal's functional-test levels and Sea of
  Thieves' tests); dev shortcuts kept from players (the product owner chose localhost only); collision data read without
  three's loader (R5); a time budget for the tests (R10).
- Sources: [Unreal Gauntlet](https://dev.epicgames.com/documentation/en-us/unreal-engine/gauntlet-automation-framework-overview-in-unreal-engine) ·
  [Unreal command line](https://dev.epicgames.com/documentation/unreal-engine/command-line-arguments-in-unreal-engine) ·
  [Unreal functional testing](https://dev.epicgames.com/documentation/en-us/unreal-engine/functional-testing-in-unreal-engine) ·
  [Unreal cheat manager](https://docs.unrealengine.com/4.27/en-US/API/Runtime/Engine/GameFramework/UCheatManager/) ·
  [Godot command line](https://docs.godotengine.org/en/stable/tutorials/editor/command_line_tutorial.html) ·
  [Unity test framework command line](https://docs.unity3d.com/Packages/com.unity.test-framework@1.4/manual/reference-command-line.html) ·
  [Unity Physics.Simulate](https://docs.unity3d.com/ScriptReference/Physics.Simulate.html) ·
  [Fix your timestep](https://gafferongames.com/post/fix_your_timestep/) ·
  [Reproducible game behaviour](https://www.gamedeveloper.com/design/instant-replay-building-a-game-engine-with-reproducible-behavior) ·
  [Automated testing of gameplay features (Sea of Thieves)](https://gdcvault.com/play/1026366/Automated-Testing-of-Gameplay-Features) ·
  [GLTFLoader in Node](https://discourse.threejs.org/t/using-gltfloader-on-node/2309)

Tasks: written after approval (CORE_DEV_TOOLS_TASKS.md).

## Result: stage 3 (30 December 2026)

The product owner: "Dev tools, stage 3", then "Yes, build it" to this plan: the full walk test already passed on every
map, so stage 3 adds the quick form to every check and says when to run which (no separate plan review: tests and docs
only, nothing players see; the final review covers it).

- **Found first:** `npm run walk:all` (built with docs/COLLISION.md's whole-map walk map, after stage 2) walks all 16
  maps whole: Lantern Cove, a new island, the Nature preview and the Explore world's 13 regions: traps 0, edges wrong 0
  on every one (209 s). The kits (fences, bridges, the castle) are built in Node now (`tests/node/lib/world.mjs` uses
  `render/kits.js`), so stage 2's "not yet" is done.
- **The quick form** (`node tools/walkall.mjs --quick`, in `npm run check` as `walkmaps`): a 30 m square round each map's
  start (an Explore region's middle; where that's water or cliff, a walkable spot 20 to 60 m off, found by trying them;
  the small event area whole). Each square must have at least 30 m² of ground walked (341 to 2,079 m² now), so a square
  of water can't pass by testing nothing. About 30 s; `npm run check` 15 checks in about 51 s.
- **TESTING.md** says when to run which: `npm run check` on every change; `npm run walk:all` after any change to a
  model's shape or collision, `physics/`, `walk.js` or a map's layout, and before pushing it.
- **R10's "under 30 s"** for `npm run check`: written when it was smaller; docs/COLLISION.md's "under a minute" is the
  rule now (51 s).
- **Still as stage 2 left it:** `refreshBumps`' choice of shape written twice (`render/view.js` and
  `tests/node/lib/world.mjs`), held equal by the shapes check.

## Final review (30 December 2026)

Three fresh reviewers, every lens of docs/REVIEWS.md: code, architecture and performance (1, 2, 6); tests (3); data,
security, UI and readiness (4, 5, 7, 8). No Blocker.

**Fixed:**
- **The quick walk couldn't see collision vanishing** (a reviewer took all collision away in a copy: every map passed,
  as you could walk everywhere). Each quick square's ground walked and collision shapes are now compared with a record
  (`tests/node/fixtures/walkmaps-quick.json`): more than 5 % off is wrong ("collision changed or the square moved; if
  meant, --quick --record"); tried by changing the record (both kinds of change caught).
- **The quick walk slowed the whole check** (each walk map started 11 workers for a 30 m square, alongside the other
  checks): 2 workers each now (`SUNRISE_WALK_WORKERS`); the quick run 23 s, `npm run check` 36 s (it was 51 to 71).
- **A map with nowhere to stand passed the full run**: the walk map now fails it.
- **Every other edge row walked twice** where a worker's share started on an odd row: each row in one share only.
- **No time limits**: each map in `walk:all` is stopped after 2 minutes (10 for the full run) and counted wrong.
- **The judge (what went wrong at a walk's end) was never tested**: `world-rules.mjs` places a body inside a shape, on air,
  in deep water and boxed in, and expects each word; the step height and width are pinned (24 cm, 26 cm: a wrong one
  passed checks built from it); the slope limit bracketed at 43° and 46°.
- **The recorded result's size** checked (version 2, at least 400 walks and 2,700 points).
- **steps80 compares the game's shapes** round the falls with the record, both ways (it recorded them but never
  compared them: so `refreshBumps`' choice of shape, written in the game and in Node, is held equal on both sides).
- **steps79**: the cottage checked (it was only printed); leaving World waited for, not a fixed wait.
- **The link's tests**: a look-alike host, a home-network address, a file, the live site, 0.0.0.0 and "localhost." refused.
- **Docs**: R1 (not `home`), R10 (under a minute), the tasks' board and stale lines, TESTING.md's list, COLLISION.md
  (every map at once; Lantern Cove's cliff walls gone).

**Left (written down, for later):**
- The bump grid, `groundAt` and `surfaceAt` written twice (`render/view.js` and `tests/node/lib/world.mjs`): the PRD's
  `physics/solid.js` was never made; held equal by world-walk and steps80. view.js is about 2,240 lines (the size
  guide's 800).
- The game still measures walked-on surfaces when a map opens (`surfaceOf`), where Node reads `collide.json` (R5 said
  both would read the file).
- The vehicles' blocking repeats walking's rule (`walk.js`): one `blocks()` helper from `move.js`.
- `surfaceAt` looks at every surface on the map each time (none now: cheap; worth filing by piece when cliffs come back).
- Islands (ground you can't reach from the start) never fail the walk map; `collide --check` skips a model whose file is
  missing and hashes only `shapes.js`, not its own measuring code.
- The link: not from a phone on the home network (the product owner's decision: localhost only); a refresh, a new
  person's first visit and an old world's upgrade by link not tested in a browser.
- `world-walk.mjs` walks 4 ways (R6 says 8) and takes about 25 s (R6 says under 10).

**Undoing it:** stage 3 is a `git revert` of its commits (the quick walk and its record, the check's entry). Stage 1: take
`worldlink.js`'s script tag and the `openWorldLink` call in `accounts.js` out: the address is cleaned as before. Stage 2's
physics is how the game walks now: revert it only together with view.js and walk.js (the old way is gone).

**Signed off by the product owner, 30 December 2026.**
