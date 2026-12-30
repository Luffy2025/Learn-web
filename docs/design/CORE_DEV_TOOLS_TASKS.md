# Fast testing and direct map links: tasks

PRD: [CORE_DEV_TOOLS_PRD.md](CORE_DEV_TOOLS_PRD.md) (approved by the product owner, 19 December 2026: "start all the way")

## Stage 1: the development link (R1)

- [x] **T1.1 Read the link at the page's start** (`js/online/server.js`): on localhost only (`localhost`, `127.0.0.1`,
  `::1`), `?world=` with `at`, `face`, `template`, `seed` read and checked (a known map id; numbers finite, `at` within
  ±5000 m, `seed` a whole number, `template` meadow or lantern) before `setAppMode` tidies the address; kept in the
  address (rebuilt from the checked values, never the raw text) so a refresh opens it again. Not localhost, or no
  `world=`: as now. Done when: a node check of the reader gives the right link or none for good, bad and non-local
  addresses.
- [x] **T1.2 Open it after logging in** (`js/online/accounts.js` → `openWorldLink` in `js/world/world.js`): a good link
  skips the Home page; World's normal opening (`worldOpenTo`: island made or upgraded, your look, 3D checked) enters the
  link's map in one show: your land, the previews (the previews feature's `target`), the big world (not your home). A bad
  link: the dashboard and a plain message (never the link's text). The address keeps the link while you're on its map.
  Done when: Lantern Cove opens by link in one show; a bad link reaches the dashboard with its message.
- [x] **T1.3 Stand where the link says** (`core/screen.js` arrival via `game.arriveAt`; `people/walk.js`): on top of what's
  there (a cliff's rock, not the ground under it); a start that isn't free: the nearest free spot within 8 m; past the
  map's edge: its start, said. Done when: `at=42,-47` on Lantern Cove stands you on the cliff top.
- [x] **T1.4 Tests and checks**: the reader's node check added to `npm run check`; one page check that the link opens
  Lantern Cove on the cliff top; `npm run check`. **Stage review** (one code review).

## Stage 2: the world without graphics, and the walk test (R2 to R10)

- [x] **T2.0 The design** (the PRD's Design, stage 2) reviewed by a fresh reviewer and approved by the product owner.
- [x] **T2.1 Record today's walking (R8)**: the Lily Falls grid (the browser test page `gridtest`, time moved on by hand,
  1/20 s steps) writes every walk's end as JSON to `tests/node/walk-lily-falls.json` (with a version). Done when: the
  file is saved and its 404 ends listed.
- [x] **T2.2 The plain folder and its rule**: `js/world/physics/`; `tools/check-world-layers.mjs` keeps it from importing
  `render/`, `vendor/`, the DOM or the clock (with a self-test); a decision record (the folder, the shapes' format).
  Done when: the check passes and its self-test fails a planted bad import.
- [x] **T2.3 A thin slice in Node (the risk early)**: one map's ground (Lantern Cove) built in Node through a first
  `physics/ground.js` with `topAt` equal to the land's heights. Done when: Node's `topAt` matches the game's at 200 points
  (from the browser test page).
- [x] **T2.4 Collision files (R5)**: `tools/collide.mjs` writes `assets/world/collide/*.json` for every registry model;
  the game reads them instead of measuring meshes; `npm run check` fails on a missing or old one. Done when: the cliff's
  surface from its file equals today's, and the check catches a stale file planted on purpose.
- [x] **T2.5 The ground moved (R4)**: `physics/ground.js` holds the piece store and every height and wading rule;
  `view.js` uses it and keeps no copy. Done when: the land fingerprints, the screen checks and the recorded walk (T2.1)
  are unchanged; walking's and drawing's timings no slower.
- [x] **T2.6 The shapes moved (R4)**: `physics/shapes.js` and `physics/solid.js` (nature, registry, collision files,
  actors' table, kits' shapes as a table, cottage, bridge, dock, room walls); `view.js`'s `refreshBumps` keeps seats and
  usables only. Done when: the recorded walk is unchanged; `steps74`'s bumps shape check passes; `refreshBumps` no slower.
- [x] **T2.7 The mover (R2, R3)**: `physics/move.js` with its own state; `walk.js` uses it. First with the frame's own
  time (the recording unchanged), then the fixed 1/60 s step (the recording made again on purpose, at 1/60, 1/30, 1/20).
  Done when: both, and walking's time per frame no slower.
- [x] **T2.8 The Node world, the test map and the walk test (R6, R7, R10)**: `npm run walk -- MAP x0,z0,x1,z1`; the test
  map of known cases; both in `npm run check` (one small grid per map), under 30 s in all. Done when: the Lily Falls grid
  gives 0 inside, 0 stuck, 0 on air, 0 too deep, and finds the old bugs put back on purpose (flat boxes on the cliff; a
  1.5 m pond with no edge); the test map's every case right.
- [x] **T2.9 Game and test agree (R9)**: the browser test page writes ground, walls and surfaces at 200 points round the
  cliff; Node gives the same. Done when: equal (to 1 cm).
- [ ] **Stage review**, the result for the product owner.

## Stage 3: every map

- [x] **T3.1** Walk tests for each map's walkable models (a grid each in `npm run walk:all`; one small one each in
  `npm run check`); TESTING.md: when to run which. Done when: every map's grid passes and `npm run check` stays under 30 s (replaced: under a minute, docs/COLLISION.md).
- [x] **The result** for the product owner (the PRD's "Result: stage 3").
- [x] **Final review** (the full set, REVIEWS.md): the PRD's "Final review".

## Task review

One fresh reviewer: ready with changes. Taken in for stage 1: the reader in its own plain file (`js/online/worldlink.js`)
so Node tests it; the address keeps the link only while you're on its map (`worldLinkDone`); a good link skips the Home
page (and its tour); World's opening split (`worldOpenTo`) so the link's map opens in one show (the previews feature's
`target`); you're placed through the screen's arrival spot (`game.arriveAt`, `screen.js`), not by changing `goTo`, and a
start that isn't free moves to the nearest free spot (`walk.js`); your home left out (going in the first time makes a
room on the server); options only on the map that takes them; `at` past the map's edge: its start, said; the stops
(stage 1's result; stage 2's design approved first). For stage 2: its tasks rewritten with done-whens after its design,
T2.4 before T2.3, T2.3 split, a thin slice early, old-way removal and performance tasks, the recording's page named.

## Log

- **Stage 1** (19 December 2026): the link built (`js/online/worldlink.js`, `server.js`, `accounts.js`,
  `world.js` `openWorldLink`/`worldOpenTo`, previews `target`, `core/screen.js` arrival, `people/walk.js` nearest free
  start). Tested: `tests/node/world-link.mjs` (16 checks, in `npm run check`); in the browser (headless Edge, the test
  page `linktest.js`): `?world=islandPreview&template=lantern&at=42,-47` opened Lantern Cove in one show, standing on the
  cliff top (y 7.35), the address keeping the link; `?world=castle<b>` went to the dashboard, the address cleaned, the
  message "There's no World map by that name." (never the link's text; the test page silences dialogs, so the message
  was seen by its call). Not tested in the browser: a refresh (the test page can't keep its fake login over a reload),
  a new person's first visit, an old world's upgrade (both are openWorld's own, unchanged).
- **Stage 1 review** (fresh reviewer): not ready, then fixed: the "nearest free spot" ran before "stand on top" (it moved
  people off cliff tops and decks): now after it, searching the same level first, dry ground first; `world=myLand` opens
  your land even if you were last inside; a failed or slow load shows World at once and a message; the edge and
  "nowhere to stand" messages shown after loading; the island's name right; the link dropped on `map:closing`, not by
  polling; the ways into previews and the big world shared (`previewTarget`, `worldBigTarget`); `face` limited (radians);
  the Node check counts its checks (21) with the round trip and the `::1` hosts; the page test `steps79` (9 checks);
  TESTING.md says how to use the link; WORLD-ARCHITECTURE.md lists `game.arriveAt`.
- **Found while testing stage 1** (not the link's): the see-through change (19 December) broke the loading of every
  registry and kit model (a name clash in `view.js`: its own roof `seeThrough` hid the imported one): the cottage, the
  garden, the cliff and the rest weren't drawn after version 2027-05-16; fixed (`dissolveRoundYou`). It also meant the
  cliff's first 404-walk test ran with no cliff: run again with it loaded: first 4 inside and 3 stuck (under the overhang;
  holes in the surface grid), then fixed (small holes closed in `surfaceOf`; anyone inside a surface pushed out to the
  nearest free spot, dry ground first): 404 walks, 0 inside, 0 stuck, the surface loaded.
- **Stage 2** (20 December 2026): built.
  - `js/world/physics/` (plain, layer 3, checked by `tools/check-world-layers.mjs` with a self-test):
    `ground.js` (the piece store, heights, wading), `shapes.js` (nature, actors, registry, bridges, docks, slices,
    surface grids), `move.js` (the rules, the mover, the fixed-step clock). `view.js`, `engine3d.js`, `actors.js` and
    `people/walk.js` use them and keep no copy.
  - `tools/collide.mjs` writes `assets/world/collide.json` (154 models); `--check` in `npm run check`.
  - Node builds the maps without graphics (`tests/node/lib/world.mjs`). `tests/node/world-walk.mjs` (8 checks, about
    15 s) and `tests/node/world-rules.mjs` (the test map of known cases, 18 checks, under 0.1 s) are in
    `npm run check`. `npm run walk -- MAP x0,z0,x1,z1 [step]` walks any map (8 directions).
  - Walking at a fixed 1/60 s step (at most 3 a frame), drawn between steps; the same walks at 20, 30, 60 and 144
    frames a second.
- **Walking changed on purpose in stage 2** (each found by the new tests; the browser's walks recorded again):
  - a slide that went nowhere counted as a move, so you could be stuck in a notch at the cliff's foot (found by
    `npm run walk` on Lantern Cove);
  - with nowhere free to go, only what's ahead of you stops you (as a game's sweep), so you walk out of a notch;
  - not free where you were, you could walk anywhere there was ground, into rock too: no longer into rock higher than
    a step;
  - your feet eased up to the floor (90% a step at 1/20 s, 30% at 1/60 s): at 1/60 they trailed 16 cm on a slope and
    a 35° slope stopped you; now your feet are on the floor and only the drawn you eases up a step;
  - 178 of the 404 walks changed with the fixed step and the rules above, then 30 with the feet on the floor; Node and
    the browser give the same 404 ends and 2,709 points. Walks from below onto the cliff's top: 86 then 103 of 4,084.
- **Old bugs put back on purpose, all caught** by `world-walk.mjs`: the cliff as boxes, not its surface (466 points,
  270 walks, 46 inside); wading as deep as you like (the 1.5 m pond with no edge); a slide that goes nowhere; escaping
  into rock; 60 cm steps; no push-out (55 inside, 52 stuck); steps as long as the frame (127 differ by frame rate).
- **Not yet**: kits and linked things' shapes in Node (the Explore world's fences, bridges, castle…; listed by
  `npm run walk` as not built): stage 3. `npm run check` takes about a minute (TypeScript 16 s and the land 10 s were
  there before; the new checks add about 16 s): over the PRD's 30 s.
- **Stage 2 review** (fresh reviewer, 20 December 2026): not ready, then fixed:
  - once "not free", walls and height stopped nothing (a 10 cm slot in rock, a 20 cm strip over the sea, up a 3 m
    terrace, through a thin wall): one rule now (`canMove`: your middle and each point of your edge, a 5 cm skin beside
    you, never further into a shape); the four cases in `world-rules.mjs`, seen failing on the old mover;
  - tests that couldn't fail: "on air" asks the world itself; "inside" looks round your body; the frame-rate case's
    shape is in the way; the game's shapes are compared with Node's both ways; the collision file is made again when
    `shapes.js` changes;
  - the drawn you no longer sinks on slopes (eased only up a step of over 5 cm); the camera stays centred after
    `goTo`; a push-out that found nothing isn't searched again every step; `-record` saves only a run where nothing but
    the "as saved" checks went wrong.
- **The product owner's direction** (20 December 2026): collision fixed per model and checked per whole map, never spot
  by spot (docs/COLLISION.md, from how studios do it). Built:
  - `npm run walkmap -- MAP`: the walk map (25 cm squares, traps, islands, edges walked there and back), on all cores:
    Lantern Cove about 30 s, a new island 7 s, the Nature preview 14 s;
  - every model's **foot grid** (`physics/shapes.js footGrid`, 10 cm, solid between your feet and your head) instead
    of one box round it: the two pergolas blocked 91 to 92% empty space; now their posts;
  - every tree's real **trunk** and rock's foot (`physics/trunks.js`, made by `tools/collide.mjs`): trunks 0.1 to 0.5 m
    where they really are (a leaning tree's is 0.6 m from its middle), not 0.4 to 1.25 m under the crown.
- **Changed from the PRD's design** (said here as the review asked): one collision file (`assets/world/collide.json`),
  not one per model; the game measures its models itself with the same code (`footGrid`, `surfaceGrid`, `slicesOf`),
  and Node reads the file that code made, so they agree (checked: the shapes compared both ways, the walks by
  `steps80`). `trunks.js` is a made table, imported by both.
- **Still open**: kits' shapes in Node (needed for the Explore world's walk map); traps at Lantern Cove's cliff foot and
  cove boulders (31 edge walks in 12 places); `refreshBumps`' shape choice still written twice (`view.js` and
  `tests/node/lib/world.mjs`), held equal by the shapes check.
- **Stage 3** (30 December 2026): `npm run walk:all` already clean on all 16 maps (209 s); its quick form (a 30 m square
  round each map's start, at least 30 m² walked each) in `npm run check` as `walkmaps` (about 30 s; the check 51 s in
  all); TESTING.md says when to run which. The PRD's Result.
- **Done since** (the final review): stage 2's "Not yet: kits and linked things' shapes in Node" (built:
  `tests/node/lib/world.mjs` uses `render/kits.js`) and "Still open: traps at Lantern Cove's cliff foot" (`npm run
  walk:all`: no traps on any map). `footGrid` (named above) is now the collision built into each model (docs/COLLISION.md).
- **Final review** (30 December 2026): three fresh reviewers, no Blocker; fixed: the quick walk compared with a record
  (collision vanishing was invisible), 2 workers a square, a map with nowhere to stand fails, edge rows walked once, time
  limits, the judge tested, the step and slope pinned, the record's size, steps80's shapes compared, steps79's waits,
  the link's tricky hosts; the rest written in the PRD's "Final review".
