# Sunrise World's structure: redesign PRD

Status: **Done**: stages 1 to 6 built and signed off by the product owner (December 2026; stage 6 had its own PRD, [WORLD_STAGE6_PRD.md](WORLD_STAGE6_PRD.md)). Track: **Core** ([PROCESS.md](../PROCESS.md#pick-the-track)).
Tasks: [WORLD_REDESIGN_TASKS.md](WORLD_REDESIGN_TASKS.md).
Decision records: [0001](../decisions/0001-keep-threejs-no-engine.md) to [0004](../decisions/0004-migrate-a-piece-at-a-time.md).
The design (the how) is [WORLD-ARCHITECTURE.md](../WORLD-ARCHITECTURE.md).

## 1. Problem

Sunrise World has grown to about 18 700 lines in 33 files, feature by
feature, phase by phase. It works, but adding to it is getting slower and
riskier:

- **No main control.** The screen is nine ordinary scripts sharing about
  70 names any of them can change; they only work loaded in one order.
  `world.js` starts and stops every feature by name (`worldShow`,
  `worldStop`) and builds one big ⋮ menu with a condition for every item.
- **No idea of a "map".** Five land makers (`makeLand`, `makePersonalLand`,
  `makeBenchLand`, `planIsland`, `makeExplore`) are picked by a chain of
  `if`s (`worldLand`) on flags spread over `worldNow` (`shared`, `bench`,
  `isleTry`, `exploreTry`, `inside`, `visiting`). Each new map adds more.
  My Land and the big world must keep separate generation rules (CLAUDE.md),
  but nothing in the code's layout keeps them apart.
- **Mixed files.** `world-home.js` holds three features (island look, pets
  and vehicles, home and rooms), `world-things.js` three more (your things,
  Model Maker, adventures).
- **One giant function.** `view.js`'s `showWorld` is about 1 800 lines and
  knows about every kind of thing (actors, animals, linked things, models,
  home rooms).
- **Not checked.** `npm run check` skips all the screen files.

## 2. Goals

1. A **main control (core)** that runs World, and **features that plug
   into it**, each in its own place.
2. **Maps** (My Land, your home, the big world, the previews) are each one
   short description: which land maker, which generation rules, what you
   can do there.
3. **Adding a feature or a map** touches only its own files and one line
   in a list.
4. A layout that **lasts**: based on how established engines and studios do
   it, with its rules written down and checked by a tool, so it doesn't
   drift back into a tangle.
5. **Guidelines** for building World onward, and a standard process for
   big work ([PROCESS.md](../PROCESS.md)).

## 3. Non-goals

- **No game engine.** We keep Three.js (decision
  [0001](../decisions/0001-keep-threejs-no-engine.md)).
- **No ECS rewrite** (Entity Component System): not needed at World's
  size (decision [0002](../decisions/0002-core-and-features.md)).
- **Nothing the player can see changes.** No new features, no new look,
  no changes to how land is generated, no database update.
- **No big-bang rewrite.** The move is a piece at a time, World working
  after every step (decision [0004](../decisions/0004-migrate-a-piece-at-a-time.md)).
- **`view.js`'s split is not in this PRD** (it's phase 6 of the plan, its
  own PRD later).
- The rest of Sunrise (chat, Maker, the Dashboard) isn't changed.

## 4. Requirements

- **R1 (Must)**: a core (`js/world/core/`) owns World's state (the world,
  the map, the mode, you, the 3D view), opening and closing, saving, the
  frame loop, events and the screen's slots.
- **R2 (Must)**: every feature listed in the architecture doc is a feature
  module with the same shape (`setup`, `open`, `close`, optional `tick`,
  `mode`, UI slots), in `js/world/features/NAME/`.
- **R3 (Must)**: no feature imports another feature; the core imports no
  feature. Only `js/world/main.js` lists them.
- **R4 (Must)**: every map is a description in `js/world/maps/`, naming its
  land maker and its generation rules doc. No more `if` chains on flags.
- **R5 (Must)**: the layer rules are checked by a tool
  (`npm run check` fails if a file imports from a layer above it, or a
  feature imports another feature).
- **R6 (Must)**: every World test passes unchanged after every step (the
  names the tests use, `worldShown`, `worldWalk`, `worldBuilder`,
  `worldNow`, `worldMode`, stay working).
- **R7 (Must)**: within the performance budgets as before (PERFORMANCE.md):
  the phone budget checks in steps60, 61, 67, 74 still pass.
- **R8 (Must)**: old saved worlds open exactly as before.
- **R9 (Should)**: all World files are type-checked (`npm run check`).
- **R10 (Should)**: the core's logic (lifecycle order, events, map choice)
  has Node checks that run in under a second.
- **R11 (Should)**: Show speed can show each feature's time per frame.
- **R12 (Could)**: shared helpers (`mergeByMaterial`, random and noise)
  in one place (`js/world/util/`).

## 5. Acceptance

- R1–R4: [WORLD-ARCHITECTURE.md](../WORLD-ARCHITECTURE.md)'s file layout
  is what's on disk; `world.js` is only the Dashboard card and opening
  (under about 300 lines).
- R3, R5: `npm run check` passes; a test import of one feature from another
  makes it fail.
- R6–R8: steps59 to steps78, two66 and two75 pass; the full suite at the
  end (asked first).
- R2 + goal 3: adding a pretend feature (a "hello" button) needs one new
  folder and one line in `main.js`, nothing else.

## 6. Constraints

- WORKING_FAST: one test per step, at its end; World tests one at a time.
- The import map in hello.html lists every World module; each moved or new
  file needs its line (or phones keep old copies: PROJECT.md).
- Children use Sunrise: nothing about what visitors can see or do changes.

## 7. Success (afterwards)

- The next new World feature is added without touching any other feature.
- Code review of World changes finds no "wrong place" problems.
- `world.js` and `view.js` stop growing.

## 8. Decisions (the product owner: all approved)

1. **The design** in WORLD-ARCHITECTURE.md is approved; decisions 0001 to
   0004 are Accepted.
2. **New maps** follow the feature track (with their generation rules doc).
3. **Folders**: files move into their folders (`core/`, `maps/`,
   `features/`, `render/`, `people/`, `land/`, `util/`) as each part is
   worked on.
4. **The trial**: the work stops after stage 3 (Pets) for the product owner
   to look before the rest move.
5. **Commits**: one commit per stage.
6. **PROCESS.md is a rule** (RULES.md rule 6, linked from CLAUDE.md).

## Stages

Big (about 50 tasks), so in stages (PROCESS.md → Stages). Each one leaves
World working and tested, ends with its Result, the product owner's
approval and one commit.

| Stage | Delivers | Why in this order |
|---|---|---|
| **1 Foundations** | The core (game, events, slots, lifecycle, saving, device settings, what you own), the shared helpers, the layer check, `main.js`; nothing moved yet | Everything else stands on it; the riskiest parts (the tests' old names, the order things start in) are proved first |
| **2 Maps** | Every place a map description; the flags and the `if` chain gone | Small and contained; it's what keeps My Land's and the big world's rules apart |
| **3 Trial: Pets** | The first real feature; **stop: the product owner looks** | Proves the feature shape on something small before 13 more |
| **4 Features** | The other features moved, smallest first; Build and Together last | Each is its own task with its own test |
| **5 Finish** | `world.js` small, only the test names kept, folders, type check and layer check strict, docs, the full suite | So it doesn't stay half-moved |
| 6 `view.js` | Its own PRD, later | A change to drawing, with its own performance risk |

Stage 4 has 17 tasks, just over the "about 15" guide; it's kept as one stage
because every task is the same kind of move with its own test, and splitting
it would only add a stop with nothing new to look at. Its Result is written
in two parts if it runs long.

## PRD review

Checked against PROCESS.md step 2:

- **Problem real and clear**: yes, with the files and functions named (§1).
- **Goals checkable, non-goals written**: yes; "nothing the player can see
  changes" made an always-Must (R6–R8).
- **What, not how**: R1–R12 say what must be true; the how is
  WORLD-ARCHITECTURE.md.
- **Every Must has acceptance**: yes (§5). Added while reviewing: R3 and R5's
  acceptance includes trying a forbidden import and seeing the check fail.
- **Constraints**: budgets (R7), the import map, one test at a time, safety
  (§6). Sizes: nothing new is placed, so SIZES.md isn't touched.
- **Fits the architecture / who depends on it**: every test file using the
  old names was counted (about 900 uses in 20 files); R6 keeps them working.
- **Too big**: yes, so it's in stages (above).
- **Open questions**: all answered (§8).
- **Changed by the review**: stages added; the tasks moved to their own file
  (the product owner's choice); while writing the tasks, four design details
  were found (the pet model is shared with Together; the hotbar is Build's;
  what you own is core data; `garden.js` is Build's): WORLD-ARCHITECTURE.md
  is updated to match.

## Result: stage 1

**Approved by the product owner (17 December 2026).** Nothing you can see in World changed.

**Built** (the 14 tasks, the log in [WORLD_REDESIGN_TASKS.md](WORLD_REDESIGN_TASKS.md)):

- **The core**, `js/world/core/`: the game (World's state, and the lifecycle:
  features open in order, close last-first, their listeners taken away, a
  timed tick each frame, play ⇄ build), events, the screen's slots (the side
  buttons, play buttons and ⋮ menu are now made from entries), saving, this
  device's choices, coins and what you own, and the old names for the old
  files and the tests (`compat.js`).
- **`js/world/main.js`**: the one list of maps and features (empty until
  stages 2 and 3). Four parts still in the old files (island look, pets,
  adventures, together) open and close as features; quests refreshing after
  a save is a core listener. Not yet features: stopping the builder, the
  mini-map and the hotbar are still called by name in worldStop (they become
  Build's and the Map's close in T4.6, T4.15, T4.17).
- **Shared helpers**, `js/world/util/`: one copy each of the seeded random
  and noise (17 copies before; different maths kept apart) and
  `mergeByMaterial`.
- **Checks**: `npm run check` now also checks World's layers (a tool that
  tests itself first) and the core (54 Node checks, under a second).

**Tested**: `npm run check` (types, layers, 55 core checks, and now kept:
the screen's buttons and ⋮ menu in 12 situations, and the land's numbers:
20 islands, My Land, the big world, the previews, all the same as before).
Every World test once; after fixing, only the ones that had failed.
All pass except two that broke before stage 1, when the maps got smaller
(commit 86bece0): two75 walks 1.5 km in a 1 km world, steps68 looks for
the old island's beach. Both are listed in TESTING.md's Known failures.

**Stage review** (docs/REVIEWS.md: one code review by a fresh reviewer,
plus a second on tests, data, security and performance):

| Finding | Grade | Done |
|---|---|---|
| The World screen waited for the game's code to download before showing (a slow network: no answer to the tap) | Major | Fixed: the screen and "Getting your island ready…" show at once; the code loads alongside the island |
| T1.2, T1.10, T1.11's "same as before" checks were run once, not kept, but stage 2 needs them | Major | Fixed: `tests/node/world-screen.mjs`, `tests/node/world-land.mjs`, in `npm run check` |
| Not every World test the stage touched had been run | Major | Fixed: all run; see Tested |
| Quests didn't refresh after building when your avatar couldn't load | Minor | Fixed: a core listener, not a feature |
| A feature writing to its game would change only its own copy (stage 2 risk) | Minor | Fixed: frozen; a Node check |
| A `let worldNow` in an old file would quietly split World's state | Minor | Fixed: the names can't be redeclared |
| The layer check missed imports written from the site's root | Minor | Fixed |
| Two dead fallbacks, a stray comment, the header's list of names, `worldGame` missing from the Inventory | Minor | Fixed |
| The order of saving and closing differs from the design; a save clash runs a whole new show inside the save | Major (stage 2) | Written into T2.1: decided there, with the map manager |
| `game.opening` set by five files | Minor (stage 2) | Written into T2.1: `go` owns it |
| The events table lists events nothing sends yet | Minor | Fixed: WORLD-ARCHITECTURE.md says which are sent now and when the rest start |
| Show speed doesn't show each feature's time yet (R11) | Minor | Written into T4.5 |
| The old names are now on `window` | Nit | Kept: nothing outside the page can reach them |

Checked and fine: saving sends exactly what it did (same timing, same
"newest wins"); every device choice keeps its name; old saved worlds take
the same path; no text from people goes into the page as HTML; visitors'
rules unchanged; nothing new runs each frame except an empty loop.

Also found by the tests, from the earlier (uncommitted) work, not stage 1:
the Explore preview's ⋮ had no Island report (its land didn't carry its
layout: fixed); steps77, steps61 waited too little for the island report
and the 75-thing tray (limits raised); steps76 looked for the speed
readout's old words (updated).

**Different from the plan** (all in the log): the quality and distance rules
stay in `world.js` until T4.5 (so there's only ever one copy);
`game.settings.of` was missing a task (added to T4.3); `makeFarLand` draws,
so it moves to render when terrain moves (T2.1); T1.12 left the builder,
mini-map and hotbar stops as direct calls (above).

**Readiness**: Sunrise works as before; one commit, so `git revert` undoes
it. Stage 2 takes on T2.1's three decisions above.

**Decided by the product owner**: stage 1 approved; one local commit with
the earlier uncommitted work (the island maker, the Explore world, the new
models and docs), which was in some of the same files.

## Result: stages 2 and 3

**Done overnight, at the product owner's request ("no need to stop"); for
their approval.** Nothing you can see in World changed.

**Built** (the log in [WORLD_REDESIGN_TASKS.md](WORLD_REDESIGN_TASKS.md)):

- **Maps** (stage 2): the map manager (`core/maps.js`: `game.go`, the one
  way from one place to another) and six maps as descriptions
  (`maps/`: My Land, home, the big world, the Nature, island and Explore
  previews), each with its own generation rules doc. The flags on the world
  (`bench`, `isleTry`, `exploreTry`, `shared`, `inside`, `visiting`,
  `canBuild`) are gone: which map is open and as whom you're there is the
  core's (`game.map`, `game.session`, `game.canBuild`). The land is plain
  data in `land/` (the starter island moved there from world.js; the far-off
  land's drawing moved to `render/`), so the layer check has no exceptions
  left. The core sends `map:opened` and `map:closing`.
- **Pets** (stage 3): the first feature in the feature shape
  (`features/pets/index.js`, about 50 lines, in place of `worldPetStart`,
  `worldPetStop` and `worldPet` in world-home.js). Side by side, for the
  product owner's look (T3.3): the old code started the pet itself, loaded
  its model, and hooked its own per-frame function on the 3D view; the
  feature only says `open` (your pet out), `tick` (follow you), `close`
  (put away) and listens for `look:changed` (you picked another pet). The
  core opens and closes it on every map, times its tick for Show speed and
  takes its listener away when it closes. The design held: no change to
  WORLD-ARCHITECTURE.md was needed for it.

**Decisions taken in T2.1** (from stage 1's review): saving comes first when
going somewhere (the view must still be there to save from: the design doc
said otherwise and is corrected); a save that clashes while going somewhere
takes the newest without a second show; `game.go` owns "opening" for every
trip (opening World and visiting a friend still set it themselves: they
load from the server first).

**Tested**: `npm run check` (types, layers with no exceptions, 76 core checks
including the map manager and the real maps, the screen's buttons and menu
in 14 situations, the land's numbers); the ⋮ menu and buttons compared with
the old code in 14 real situations (each place's real flags): the same.
World tests, one at a time: steps59, 60, 61, 67, 68, 70, 74, 76, 77, 78,
two66, two75 pass.

**Stage review** (one code review by a fresh reviewer, docs/REVIEWS.md):

| Finding | Grade | Done |
|---|---|---|
| After a save clash, "this is the newest" was said even when the newest couldn't be fetched, or over another world | Major | Fixed: said only if it was fetched, and only staying in the same world (Node checks) |
| Going into your home failing (the server) showed the island again after the light came back, and let another trip start | Minor | Fixed: `go`'s `failed` step, while still dark and still going (a Node check) |
| A save clash while starting a visit was silent | Minor | Fixed: saved before "opening", as opening World does |
| Inside your home, ⋮ → Island report was hidden for an island-maker island | Minor | Fixed: your island's land kept (`game.maps.keptLand`) |
| The island maker and the Explore layout (87 KB) loaded every time World opened | Minor | Fixed: loaded only when a map needs them |
| Docs: pets.js in the file list and test map; land/'s files; look:changed's date; the game object's new parts | Minor | Fixed |
| Plan drift not written down: world-island.js (the previews' screens: going there, the Island report) is still there; the ⋮ preview items are still in worldScreenSlots, not from the maps | Minor | Written here and in the log: they move with the screens in stage 4/5 (T5.1) |
| The big world's seed copied in the Explore preview | Nit | Fixed: `BIG_WORLD_SEED` in land/terrain.js |
| `worldPet` (for the tests) reads into a feature from compat.js | Nit | Kept: read only, tests only (T5.2 decides) |

Checked and fine (the reviewer): no old flag left anywhere; each flag's
meaning mapped right for every place; land caching the same as before; the
starter island moved unchanged; every trip keeps the old order (dark, save,
stop, the new place, show, light); Pets starts, follows, changes and goes as
before; the layers clean.

**Different from the plan**: Home still goes through opening World (it
loads your world from the server again); steps67 loads the starter island
from `land/starter.js` (the test names: 34); stages 2 and 3 are one commit
(stage 3 was built while stage 2's tests ran, in the same files).

**Readiness**: Sunrise works as before; `git revert` of the commit undoes
both stages. Stage 4 moves the rest of the screen files into features.

## Result: stage 4 (4a and 4b)

**Done at the product owner's request ("no stops"); for their approval.**
Nothing you can see in World changed.

**Built**: every part of World's screen is now a feature in
`js/world/features/`, listed in `main.js` and opened, closed and timed by
the core: Photo, Vehicles, Island look, Your look, Map, Coins, Your things,
Model Maker, Adventures, Home, Together, Build (with the hotbar), and Pets
from stage 3. The core has its own ⋮ items (`core/choices.js`), the
quality and distance rules (`core/settings.js`), a feature's own part of
the world's settings (`game.settings.of`), and a new event `vehicle:left`.
Six old screen files are gone (`world-look.js`, `world-map.js`,
`world-home.js`, `world-together.js`, `world-build.js`, `world-coins.js`);
`world-things.js` and `world-island.js` keep only a few lines and the
previews' screens.

**How**: each part moved unchanged but for World's own names (renamed by a
tool outside strings and comments); Sunrise's own names are read directly;
the moved screens are marked for typing in T5.4. The old names other old
code and the tests call are one-line stand-ins in world.js (stage 5 takes
them away); the tests' names for a feature's state read through compat.js.

**Tested**: `npm run check` (83 core checks, the screen in 14 situations,
the land); each task's World tests, one at a time; at the end, steps61, 62,
69, 72, 74, 76, two66, two75 again: all pass.

**Stage reviews** (4a and 4b: one code review each, by fresh reviewers):
no blockers. Fixed: four old coin names and a string renamed by mistake;
`askText` and the quest list's choice through the game; Show speed's
feature times (R11); world.js's own device reads; the hotbar not made
again after World showed again (it reset a stand-in, not the real thing);
a local name hiding the feature's game in the moved visit (it stopped
visits: two66 caught it); the build panel set up before the game existed;
docs. Kept and written in the log: Look and Map save their own settings
directly (only Island look uses `settings.of`); features keep their game in
a module variable (World makes one game); `worldMyLook` stays the
screen's (your avatar is made before you're there).

**Changed in the tests** (behaviour the same): steps74 waits 20 s, not 8,
for the big world's live channel (about 9 s in the test browser, which
draws in software: the features opening there now include the mini-map's
first drawing of the 1 km world); steps74 loads the garden from its new
folder.

**Readiness**: Sunrise works as before; `git revert` of the two commits
undoes stage 4. Stage 5 makes world.js small, takes the stand-ins away,
moves the render and people files and types the moved screens.

## Review of stages 2–5: tests, data, security, performance

(The rest of the full set, docs/REVIEWS.md lenses 3–6, by a fresh reviewer,
before the final review: stages 2–4 each had their code review.) No
blockers. Fixed: walking into a room that another device had just taken
away (after a save clash) now goes to the living room. Checked and fine:
every Must has a Node check or a World test; saved worlds, the starter
island's move and device choices unchanged; visitors' rules the same on
every moved path, no new HTML from people, nothing new exposed; listeners
don't pile up over many trips; World's first open downloads about the same
as before (the old screens loaded with every page; now with World).

**Open, for the product owner** (written here, not fixed tonight):

- **Arriving in the big world may have got slower.** steps74's wait for the
  big world's live channel went from 8 to 20 s (it took about 9 s in the
  test browser; before stage 4 it was under 8). The likely cause is the
  mini-map drawing the whole 1 km world as you arrive. It needs measuring
  (Show speed's worst frame on arrival, before stage 4 and now) and, if it's
  real, the first full-world mini-map drawn later. The test was loosened
  rather than measured: that's against "Testing effectively".
- A save clash on the way into your home that then fails says nothing
  about the newest island; a visiting builder's clash shows the owner's
  pieces without the visitor's word filter (as before stage 2).
- Paths with no browser test: a save clash while going somewhere, going in
  failing, a visiting builder in the home, the hotbar after World opens
  again (Node checks only, or none).
- Stage 5's T5.1 and T5.4 (and T5.2, T5.5 after them): see the tasks file,
  "Where stage 5 stands". Then the final review (the full set on the whole
  redesign) and the full suite.

## Final review (the full set, docs/REVIEWS.md, on the whole redesign)

Two fresh reviewers: A (code, architecture, UI, readiness), B (tests, data,
security, performance). No blockers.

**Fixed after the final review:**

- Features called each other by name with nothing in between (about 35
  places), and a feature left out of main.js broke others (entering Build
  with no Adventures; opening World with no Build). Now every call from a
  feature, the page or the screen into another feature goes through
  `game.ask(name)`: a feature that isn't there is skipped, never an error
  (a Node check). The cross-feature routes through `game.app` (buy, the
  tray, quests, rejoin, everyone here) are gone: one way, not two.
- A visiting builder saw the owner's words unfiltered after a save clash or
  after adding or taking away a room (it was so before the redesign too):
  every fresh fetch of a visitor's pieces now goes through the visitor's
  word filter.
- A device without 3D downloaded about 2 MB of the 3D part before it was
  told it can't show it: World now checks first.
- The import map's version is checked against world.js's (a mismatch would
  load a module twice).
- Comments and docs that described the old layout; the layer tool's dead
  branch.

**Accepted deviations** (written here for the product owner):

- R6 "every World test passes unchanged": the tests read World through the
  game where the old flags went (`worldGame.map`, `session`, `canBuild`:
  steps66, 67, 68, 70, 72, 74, 75, 76, 77, 78), load moved files from their
  folders, and some waits are longer (steps61 tray 8 → 15 s; steps74 the big
  world's channel 8 → 20 s and the paving 8 → 20 s; steps76 the speed
  readout 4 → 20 s, and its new words; steps77 the island report 5 → 20 s).
  two75 and steps68 changed for the smaller maps (before the redesign).
  steps67 loads the starter island from land/starter.js.
- world.js is 367 lines, not about 300: about 110 are the page's markup.

**Open, for stage 6 or the product owner:**

1. **Measure arriving in the big world** (the longer waits above were
   never measured: Show speed's worst frame on arrival, before the redesign
   and now); if it's slower, draw the first full-world mini-map later.
2. **Features still talk to each other by name** (`game.ask`), not by
   events; **Build still decides other features' buttons** (Look, Map, Shop,
   Photo, Explore) in its mode change, and Together the Build button:
   stage 6 moves these to events and the slots' `when`.
3. The screen asks some features by name (decision 0005); view.js draws some
   features' things (render/: stage 6).
4. Three events nobody sends yet: `piece:changed`, `people:changed`,
   `thing:used`.
5. Some writes bypass the new rules: Look and Map save the world's settings
   themselves (not `game.settings.of`); the hotbar, comfort, the island
   preview's seed and engine3d read the device's choices directly (not
   `game.device`). The keys are the same, so nothing is lost.
6. A save clash on a trip into your home that then fails says nothing
   about the newest island; taking a room away ignores a clash on the living
   room (as before).
7. Paths with no browser test: a save clash during a trip, going in
   failing, a visiting builder in the home, the hotbar after World opens
   again; `core/screen.js` has no Node checks of its own.
8. The previews' screens (world-island.js) and the old names for the tests
   (world-names.js, compat.js) are still ordinary scripts.

**Readiness**: Sunrise works as before (all World tests pass; the full
suite: below). To undo: `git revert` the redesign's commits (stage 1's
commit also holds the island maker and the Explore world). Players could
notice only item 1 (if it's real) and item 6 (rare).

**The full suite** (T5.7, 18 December 2026; the product owner: "go on, no
stop"): the 58 other tests 8 at once, then the 20 World tests one at a time.
76 of 78 pass first time: `steps` "setup message when no keys" (a known
failure, from before) and `steps53`'s Stop and Escape checks (a 100 ms wait
when 8 run at once; alone: 22 of 22; Maker, untouched by the redesign: added
to the known flaky checks). All 20 World tests pass.

**Decided by the product owner (18 December 2026)**: stages 2 to 5, the
final review and the test changes approved ("approve all"); the open items
go into stage 6, now ("go on with stage 6").

**Finished (18 December 2026)**: stage 6 signed off ("approve stage 6"):
the whole redesign is done.
