# Sunrise World's structure: tasks

The tasks for [WORLD_REDESIGN_PRD.md](WORLD_REDESIGN_PRD.md) (core track,
[PROCESS.md](../PROCESS.md#pick-the-track)). The design they build:
[WORLD-ARCHITECTURE.md](../WORLD-ARCHITECTURE.md).

## How the work runs, step by step

**One task at a time, in order.** For each task:

1. **Read** only what the task touches (its functions, by grep).
2. **Code** the whole task in one go.
3. **Test**: the task's own test, once (World tests one at a time).
4. **Tick** it on the board below and add one line to the [Log](#log):
   what changed, the test result.

No review per task: at the **end of each stage**, one **code review** (a fresh reviewer) of the
whole stage's change (PROCESS.md step 7), fixes, the stage's tests once more.

**Stops** (the work waits for the product owner):

- At the **end of each stage**: the stage review and its fixes, its Result
  in the PRD, the product owner approves, **one commit** for the stage.
- At **T3.3** (the Pets trial: the product owner looks before the rest move).
- If something found **changes the design**: stop and ask, don't work round it.
- If a test **fails twice for the same reason** and it isn't a known
  flaky check (WORKING_FAST rule 7): stop and report.

**Rules for every task** (the PRD's "always Musts"): nothing the player can
see changes; old saved worlds open; within the budgets; the test names
(`worldShown`, `worldWalk`, `worldBuilder`, `worldNow`, `worldMode`) keep
working; each moved or new file gets its line in hello.html's import map.

Sizes: **S** under 50 changed lines · **M** 50–200 (code moved unchanged
counts as reviewed once) · anything bigger is split.

## The board

| Stage | Tasks | Status |
|---|---|---|
| 0 Agree | T0.1 ☑ | ☑ |
| 1 Foundations | T1.1 ☑ · T1.2 ☑ · T1.3 ☑ · T1.4 ☑ · T1.5 ☑ · T1.6 ☑ · T1.7 ☑ · T1.8 ☑ · T1.9 ☑ · T1.10 ☑ · T1.11 ☑ · T1.12 ☑ · T1.13 ☑ · T1.14 ☑ | ☑ |
| 2 Maps | T2.1 ☑ · T2.2 ☑ · T2.3 ☑ · T2.4 ☑ · T2.5 ☑ · T2.6 ☑ · T2.7 ☑ · T2.8 ☑ · T2.9 ☑ | ☑ |
| 3 Trial: Pets | T3.1 ☑ · T3.2 ☑ · T3.3 ☑ | ☑ |
| 4 Features (4a: T4.1–T4.7; 4b: T4.8–T4.17) | T4.1 ☑ · T4.2 ☑ · T4.3 ☑ · T4.4 ☑ · T4.5 ☑ · T4.6 ☑ · T4.7 ☑ · T4.8 ☑ · T4.9 ☑ · T4.10 ☑ · T4.11 ☑ · T4.12 ☑ · T4.13 ☑ · T4.14 ☑ · T4.15 ☑ · T4.16 ☑ · T4.17 ☑ | ☑ |
| 5 Finish | T5.1 ☑ · T5.2 ☑ · T5.3 ☑ · T5.4 ☑ · T5.5 ☑ · T5.6 ☑ · T5.7 ☑ | ☑ |
| 6 Finishing the design | Its own PRD: [WORLD_STAGE6_PRD.md](WORLD_STAGE6_PRD.md), tasks: [WORLD_STAGE6_TASKS.md](WORLD_STAGE6_TASKS.md) | ☐ |

---

## Stage 0: agree

### T0.1 Approval
- **Change**: none. The product owner reads the PRD, WORLD-ARCHITECTURE.md, decisions 0001–0004, and answers the PRD's open questions.
- **Done when**: the answers are written in the PRD §8; decisions marked Accepted. **Done**: all six approved.
- **Test**: none · **Size**: none

---

## Stage 1: foundations

The core grows round the old code. No feature moves yet; the nine
`world*.js` files keep working through the old names.

### T1.1 Inventory of shared names and saved keys
- **Change**: docs only. For each shared name (`worldNow`, `worldShown`, `worldWalk`, `worldParts`, `worldMode`, `worldBuilder`, `worldOpening`, and the cross-file ones: `worldCoins`, `worldOwns`, `worldShopItem`, `worldMyLook`, `worldChannel`, `worldPeopleNow`, `worldTogether`, `worldLinkedItem`, `worldUseNow`, `worldLinkData`, `worldModelList`, `worldVisitModels`, `worldComing`, `worldComingFrom`, `worldLookTimer`, `worldStopKeepChunks`, `worldCanGarden`, `worldPresetName`, `worldIslePlan`, `worldNewIsleSeed`, `worldLandNow`, `worldBigNow`): who writes it, who reads it. Every `worlds.settings` key and every `sunrise-world-*` / `sunrise-isle-*` localStorage key: who owns it.
- **Done when**: WORLD-ARCHITECTURE.md's Saved data table is complete; anything that doesn't fit the design is written in the Log (and stops the work if it changes the design).
- **Test**: none · **Size**: S

### T1.2 `util/random.js`: seeded random and noise in one place
- **Change**: `island.js` `randomFrom`, `noiseFrom`, `mix`; `terrain.js`'s `hash` and `noise` inside `makeLand`; `nature.js` `seeded` → `js/world/util/random.js`; the old places import them. **Different maths stays different** (each keeps its own named function): merging them would change every island and the big world.
- **Done when**: a Node check gives the same numbers before and after: `planIsland` fingerprints for seeds 1–20, `makeLand` heights at 100 sample spots, 1 000 `seeded` numbers.
- **Test**: the Node check, then steps77 · **Size**: M

### T1.3 `util/geometry.js`: `mergeByMaterial`
- **Change**: `mergeByMaterial` from `cottage.js` → `js/world/util/geometry.js`; `cottage.js` re-exports it for now; the six importers (`actors`, `home`, `kits`, `linked`, `modelmaker`, `view`) import from util.
- **Done when**: `npm run check` passes; models look the same.
- **Test**: steps71 (Blender models, the fountain, gazebo, windmill) · **Size**: S

### T1.4 Old comments
- **Change**: comments that are no longer true: `terrain.js`'s header (16 × 16 km, causeways), `world.js`'s header (phases 1 to 3, the parts list), `view.js`'s header.
- **Done when**: they say what the code does now.
- **Test**: `npm run check` · **Size**: S

### T1.5 The layer check
- **Change**: `tools/check-world-layers.mjs` (Node): reads every `js/world/**/*.js` import; a table gives each file its layer; fails on an upward import, a feature importing a feature, or the core importing a feature. Allowed for now (listed in the tool, each with "until stage N"): `view.js` → `actors`, `animals`, `linked`, `modelmaker`, `home`, `kits`; the classic `world*.js` files. `package.json`'s `check` runs `tsc` then the tool.
- **Done when**: passes on today's code; a pretend upward import makes it fail (tried, then undone).
- **Test**: `npm run check` · **Size**: M

### T1.6 `core/events.js`
- **Change**: `js/world/core/events.js`: the event list (WORLD-ARCHITECTURE.md's table), `on(event, fn, owner)`, `emit`, `offOwner(owner)` (removes all of a feature's listeners); an unknown event name throws. `tests/node/world-core.mjs` checks it.
- **Done when**: the Node checks pass (on, emit, offOwner, unknown name).
- **Test**: `node tests/node/world-core.mjs` · **Size**: S

### T1.7 `core/game.js` and `core/compat.js`
- **Change**: the game object holds today's state: `game.world` (`worldNow`), `game.shown` (`worldShown`), `game.me` (`worldWalk`), `game.parts` (`worldParts`), `game.mode` (`worldMode`), `game.builder` (`worldBuilder`), `game.opening` (`worldOpening`). `compat.js` defines the old names on `window` as getters and setters onto `game`, so the nine files and the tests work unchanged. `world.js`'s `let` lines for them go. Check first that the classic files aren't strict mode (bare assignment must reach the setter).
- **Done when**: World opens, you walk, Build works, as before.
- **Test**: steps59, then steps60 · **Size**: M

### T1.8 `core/settings.js`: this device's choices
- **Change**: `core/settings.js`: `game.device.get/set/getJSON/setJSON` for this device's choices, by name (the localStorage names as always, so nobody loses their choices); a name that isn't in its list is an error. *(Changed while coding: the old screen files' own reads, and the quality and distance rules, stay in `world.js` until their code moves in T4.5: `worldQuality()` is called by old code before any module can load, and the rule must only ever be in one place.)*
- **Done when**: Node checks: the same names, JSON, a misspelt name is an error.
- **Test**: the Node checks · **Size**: S

### T1.9 `core/owned.js`: coins and what you own
- **Change**: the data part of coins: the coin count, what you own, shop prices (`worldCoins`, `worldOwns`, `worldShopItem`, the loading in `worldLoadCoins`) → `game.owned`. Build (tray locks) and Look (hats, capes) ask `game.owned`, not Coins. The windows stay in `world-coins.js` until T4.7.
- **Done when**: the same coins, locks and prices; the server still decides.
- **Test**: steps62 · **Size**: M

### T1.10 `core/ui.js`, part 1: side buttons, play buttons, keys
- **Change**: `game.ui.sideButton`, `playButton`, `keys`; `worldBuild`'s side and play buttons are made from slot entries (same ids, same order, same icons, same listeners).
- **Done when**: the screen is the same (ids, order, labels).
- **Test**: steps59, then steps61 · **Size**: M

### T1.11 `core/ui.js`, part 2: the ⋮ menu
- **Change**: `game.ui.menuItem({ icon, label, order, when, run })`; the ⋮ menu in `worldBuild` is made from entries. Each of today's lines becomes an entry with its condition as `when`.
- **Done when**: a Node check lists the menu in six situations (own island, visiting, at home, the big world, the Nature preview, the island preview) and each list matches today's exactly.
- **Test**: the Node check, then steps74 · **Size**: M

### T1.12 The lifecycle
- **Change**: `game.open/close/tick/setMode` runners in `core/game.js`. What `worldShow` starts (`worldShowStats`, `worldLoadCoins`, `worldApplyLook`, `worldPetStart`, `worldStartAdventure`, `worldJoin`) and what `worldStop` stops (`worldStopAdventure`, `worldLeave`, `worldPetStop`, the look timer, the builder, the mini-map, the hotbar) become entries in an "old features" list, **in today's order**; close runs in reverse.
- **Done when**: a Node check confirms the order; World opens and closes as before.
- **Test**: the Node check, steps60, then steps67 (pets, look, vehicles) · **Size**: M

### T1.13 `core/save.js`
- **Change**: `worldSaveSoon`, `worldSaveNow`, `worldSavedSays` (`world-build.js`) and the piece merging in `worldStop` → `game.save.soon/now`; the old names call it. Same timing, same "newest wins".
- **Done when**: saving works as before (soon, now, on close, another device's newer piece).
- **Test**: steps61 · **Size**: M

### T1.14 `main.js`
- **Change**: `js/world/main.js` makes the game and lists the "old features" and (for now, no) maps; `world.js`'s `openWorld` loads it.
- **Done when**: World opens from the Dashboard as before.
- **Test**: steps59 · **Size**: S

**End of stage 1 (Stop)**: the stage review and its fixes; its Result in the PRD; the product owner approves; one commit.

---

## Stage 2: maps

### T2.1 The map manager and My Land
- **Change**: `core/maps.js` (`game.go(id)`, the land for it, the starting place) and `maps/my-land.js` (`worldLand`'s last branch: `makePersonalLand`, `worldHomePieces`, `worldOldPieces`). `terrain.js` → `land/terrain.js`. `makeFarLand` (it draws: Three.js) moves out of terrain into `render/far-land.js` first, so `land/` stays plain data (found in T1.4); the layer check's allowance for terrain → engine3d goes. From stage 1's review: (1) **the order** of going somewhere is decided here and written in WORLD-ARCHITECTURE.md's lifecycle: today worldShow saves, then closes the features; the design says close, then save; (2) a save that clashes must not start a second `go` inside the first (today save.now's clash hook runs a whole worldShow): save.now returns `{ clash }` and `go` shows the newest itself; (3) `go` owns `game.opening` (today set by 5 files).
- **Done when**: My Land opens as before (same land, same place); `tests/node/world-land.mjs` still passes.
- **Test**: steps74 · **Size**: M

### T2.2 The island preview
- **Change**: `maps/island-preview.js` (flag `isleTry`; and worlds made with the island maker, `settings.isle`): `worldGoIsleTry`, `worldIsleSeed`, `worldIsleReport`, `worldNewIsleSeed`, `worldIslePlan` from `world-island.js`. `island.js` → `land/island.js`.
- **Done when**: the preview, Another island and the Island report as before; `tests/node/world-land.mjs` still passes.
- **Test**: steps77 · **Size**: M

### T2.3 The Explore preview
- **Change**: `maps/explore-preview.js` (flag `exploreTry`): `worldGoExploreTry`, `worldExploreReport`; `world-island.js` goes. `explore.js` → `land/explore.js`.
- **Done when**: the preview and its report as before; `tests/node/world-land.mjs` still passes.
- **Test**: steps78 · **Size**: M

### T2.4 The Nature preview
- **Change**: `maps/nature-preview.js` (flag `bench`): `worldGoBench`, `worldBenchLand`, `makeBenchLand`.
- **Done when**: the Nature preview as before.
- **Test**: steps76 · **Size**: S

### T2.5 The big world
- **Change**: `maps/big-world.js` (flag `shared`): `worldGoBig`, `WORLD_BIG_SEED`, `WORLD_BIG_KM`, `worldBigLand`, `worldBigNow`; `worldGoHome` → `game.go("myLand")`.
- **Done when**: Explore and Home as before, and others near you.
- **Test**: steps74, then two75 · **Size**: M

### T2.6 Your home as a map
- **Change**: `maps/home.js` (flag `inside`, `room`): the map description only; `worldGoInside`/`worldGoOutside` call `game.go("home")`/`game.go("myLand")`. The rooms stay where they are until T4.11.
- **Done when**: in and out of your home as before.
- **Test**: steps68 · **Size**: M

### T2.7 Session: own, visiting, preview
- **Change**: `worldNow.visiting` and `canBuild` → `game.session` and `game.canBuild`; menu and button `when`s use them.
- **Done when**: visiting a friend's island as before (no Build, no Your look, no coins; builders can build).
- **Test**: two66 · **Size**: M

### T2.8 The flags go
- **Change**: no `bench`, `isleTry`, `exploreTry`, `shared`, `inside` left on `worldNow`; the ⋮ preview items come from the map descriptions.
- **Done when**: a search finds none of the flags in `js/world/`; `tests/node/world-screen.mjs` still passes (kept in stage 1's review).
- **Test**: the Node check, then steps74 · **Size**: S

### T2.9 Map Node checks
- **Change**: `tests/node/world-core.mjs`: each kind of world (new, old saved, island-maker, visiting, previews) goes to the right map with the right rules doc.
- **Done when**: the checks pass.
- **Test**: `node tests/node/world-core.mjs` · **Size**: S

**End of stage 2 (Stop)**: the stage review and its fixes; its Result in the PRD; the product owner approves; one commit.

---

## Stage 3: the trial feature: Pets

### T3.1 The pet's 3D model is shared
- **Change**: `pets.js` → `people/pet-model.js` (both your pet and other people's pets in Together use it, so it's a world system, not the feature's).
- **Done when**: your pet and a visitor's pet show as before.
- **Test**: steps67 · **Size**: S

### T3.2 `features/pets/`
- **Change**: `worldPetStart`, `worldPetStop`, `worldPet` (`world-home.js`) → `features/pets/index.js` in the feature shape (`open`, `tick`, `mode`, `close`); out of the "old features" list, into `main.js`'s features list. Your look sends `look:changed` when the pet is changed (a small change in `worldPickLook`).
- **Done when**: the pet follows you, changes when picked, goes when you leave, as before.
- **Test**: steps67 · **Size**: M

### T3.3 **Stop**: the product owner looks at it
- **Change**: none. Show `features/pets/index.js` side by side with the old code; any design change is made now, in WORLD-ARCHITECTURE.md, before the rest move.
- **Done when**: approved (or the design changed and approved).
- **Test**: none · **Size**: none

---

## Stage 4: the features, smallest first

Each task: the code moves to `features/NAME/` in the feature shape; its
buttons and menu items become slot entries; it leaves the "old features"
list and joins `main.js`'s list; its 3D file moves in if only it uses it.
**Done when** (every task, plus its own): its tests pass and `world.js`
doesn't name it any more.

### T4.1 Photo
- **Change**: `worldTakePhoto` (`world-look.js`), the Photo side button, the R key → `features/photo/`.
- **Test**: steps71 · **Size**: S

### T4.2 Vehicles
- **Change**: `worldVehicleLeft` (`world-home.js`); walking's `onVehicle` reaches it through the game → `features/vehicles/`.
- **Test**: steps67 · **Size**: S

### T4.3 Island look
- **Change**: first, `game.settings.of(name)` in `core/settings.js` (a feature's own keys of the world's saved settings, saved through the core; Node checks: found missing in stage 1). Then `worldLookNow`, `worldApplyLook`, `worldOpenIslandLook`, `worldLookTimer` (`world-home.js`); `worldPickPreset`, `worldPresets`, `worldPresetName` (`world-look.js`) → `features/island-look/`. Owns `theme`, `time`, `weather`.
- **Test**: steps67 · **Size**: M

### T4.4 Your look
- **Change**: `worldPickLook`, outfits (`world-look.js`); `worldMyLook` (`world-together.js`) becomes `game.me.look()` → `features/look/`. Sends `look:changed`. Owns `avatar`, `outfits`.
- **Test**: steps60, steps71, then steps62 (gold hat, outfits) · **Size**: M

### T4.5 The core's own menu items
- **Change**: `worldPickQuality`, `worldPickDistance`, `worldCredits`, `worldToggleFollow`, Show speed → the core's menu entries (`core/ui.js`, `core/settings.js`); the quality and distance rules (`worldQuality`, `worldDistance`) move into `core/settings.js` (`game.device.quality()`, `distance()`), and the old screen files' localStorage reads go through `game.device`. `world-look.js` goes. Show speed shows each feature's time per frame, `game.tickTimes` (R11: recorded since T1.12, not shown yet).
- **Test**: steps59 · **Size**: S

### T4.6 Map
- **Change**: all of `world-map.js` (`worldOpenMap`, `worldDrawLandMap`, `worldDrawMap`, `worldMiniZoom`, `worldMiniShow`, `worldMiniDraw`), the Map button, the mini-map panel → `features/map/`. Owns `places`. Its stop (still a direct call in worldStop after stage 1) becomes its close. `world-map.js` goes.
- **Test**: steps61 (the map, Name this place, Go), then steps74 (three zooms, fast travel) · **Size**: M

### T4.7 Coins: quests and the shop
- **Change**: `worldShowCoins`, `worldBuy`, `worldClaim`, `worldOpenCoins`, `worldCoinsQuests`, `worldCoinsShop`, `worldCoinsHistory`, `worldQuestCard`, `worldRefreshQuests`, the coin button, the Shop button, the quest list panel → `features/coins/` (the data is already `game.owned`, T1.9). The hotbar stays in `world-coins.js` until T4.17.
- **Test**: steps62, then steps69 (the quest list) · **Size**: M

### T4.8 Your things
- **Change**: `worldLinks`, `worldLoadImage`, `worldBadgePicture`, `worldWordsPicture`, `worldAnimation`, `worldLink`, `worldChooseLink`, `worldChangeLink`, `worldPlayArcade`, `worldLinkData`, `worldLinkedItem` (`world-things.js`) → `features/things/`; using a thing arrives as `thing:used`. `linked.js` stays in render (`view.js` uses it) until stage 6.
- **Test**: steps63 · **Size**: M

### T4.9 Model Maker
- **Change**: `worldModels`, `worldModelData`, `worldOpenModelMaker`, `worldPickTemplate`, `worldModelList`, `worldVisitModels` (`world-things.js`) → `features/model-maker/`. `modelmaker.js` stays in render (`view.js` uses `buildModel`) until stage 6.
- **Test**: steps64 · **Size**: M

### T4.10 Adventures
- **Change**: `worldStartAdventure`, `worldStopAdventure`, `worldUseThing`, `worldTalk`, `worldTalkClose`, `worldBanner`, `worldShowQuests`, `worldSound`, `worldOpenRules`, `worldPlaceTreasureHunt` (`world-things.js`) and `adventure.js` → `features/adventures/`. `world-things.js` goes.
- **Test**: steps65 · **Size**: M

### T4.11 Home, part 1: rooms
- **Change**: `worldGoRoom`, `worldRoomsShow`, `worldPickRoom`, `worldAddRoom`, `worldRemoveRoom`, the rooms panel (`world-home.js`) → `features/home/`.
- **Test**: steps70 · **Size**: M

### T4.12 Home, part 2: in and out, comfort
- **Change**: `worldGoInside`, `worldGoOutside`, `worldFade`, `worldComing`, `worldComingFrom`, `worldBuildForPlace`, `worldComfort`, `worldComfortTips` → `features/home/`. `home.js`'s 3D part stays in render (`view.js` uses it) until stage 6. `world-home.js` goes.
- **Test**: steps68 · **Size**: M

### T4.13 Together, part 1: people near you
- **Change**: `worldJoin`, `worldSendWhereIAm`, `worldRegionKey`, `worldEveryoneHere`, `worldEveryoneMoved`, `worldPickNear`, `worldBigTick`, `worldLeave`, `worldShowPeople`, `worldPickGesture`, `worldGesture` and `together.js` → `features/together/`. Sends `people:changed`.
- **Test**: steps74, then two75 · **Size**: M

### T4.14 Together, part 2: visits and builders
- **Change**: `worldSomeoneChanged`, `worldReloadIsland`, `worldCleanForVisitor`, `worldVisit`, `worldPickFriendWorld`, `worldOpenVisitors` → `features/together/`. `world-together.js` goes.
- **Test**: two66 · **Size**: M

### T4.15 Build, part 1: Build mode
- **Change**: `worldModeShown`, `worldEnterBuild`, `worldLeaveBuild` → `features/build/` using `game.setMode("build")`; `build.js` and `garden.js` move into `features/build/` (only Build uses them). Stopping the builder (still a direct call in worldStop after stage 1) becomes Build's close. `paint.js`, `kits.js` stay in render.
- **Test**: steps61 · **Size**: M

### T4.16 Build, part 2: the tray and the garden
- **Change**: `worldTrayItems`, `worldNiceName`, `worldShowTray`, `worldBuildPanelSetUp`, `worldBuildChanged`, `worldAddGarden`, `worldCanGarden`, `worldCategories` → `features/build/`.
- **Test**: steps61, then steps76 (the example garden) · **Size**: M

### T4.17 Build, part 3: the hotbar
- **Change**: `worldHotbarList`, `worldHotbarRemember`, `worldHotbarShow`, `worldHotbarUse` (`world-coins.js`: it's things to put down, so it's Build's) → `features/build/hotbar.js`; its reset in worldStop becomes Build's close. `world-build.js` and `world-coins.js` go.
- **Test**: steps69 · **Size**: M

**No task for Animals**: it has no screen code; `animals.js` stays with
`view.js` until stage 6.

**End of stage 4 (Stop)**: the stage review and its fixes; its Result in the PRD; the product owner approves; one commit.

---

## Stage 5: finish

**Where stage 5 stands** (after the night of 17–18 December): T5.3 done; the
import map is now checked too. Not done, needing a decision first:

- **T5.1** means moving the screen (worldShow, worldStop, worldBuild, the
  prompts, the notes, where you were: about 430 lines of world.js) into the
  core as a typed module (`core/screen.js`), with the stand-ins and the
  tests' names (`worldShow`, `worldSaveNow`, `worldQuality`…) pointing at it.
  That's a core change: under PROCESS.md it needs its design and a decision
  record (0005) before the code. Proposed: the screen as `core/screen.js`;
  the stand-ins move to compat.js (they're old names too); world.js keeps
  the card, openWorld and loading main.js.
- **T5.4** means typing the moved screens (the `@ts-nocheck` features: look,
  map, coins, things, model-maker, adventures, home, together, build) and
  the old files; mostly DOM types (a dialog is an HTMLDialogElement…) and
  Sunrise's own names through `game.app` with their types in
  js/types/globals.d.ts. One feature at a time, each with its tests.
- **T5.2** (compat.js keeps only the tests' names) and **T5.5** (the layer
  check without the old files' exemption) follow T5.1.

### T5.1 `world.js` is small
- **Change**: `world.js` keeps only the Dashboard card, `openWorld` and loading `main.js`; the "old features" list is empty and goes.
- **Done when**: under about 300 lines; World opens as before.
- **Test**: steps59 · **Size**: M

### T5.2 Only the test names stay
- **Change**: `compat.js` keeps only the names the tests use (35, listed in the [inventory](#inventory-t11)); TESTING.md lists them as World's test names, so new tests use `game` instead.
- **Test**: steps60, then steps61 · **Size**: S

### T5.3 The render and people folders
- **Change**: `engine3d`, `view`, `nature`, `cottage`, `kits`, `waterfx`, `paint`, `assets`, `actors`, `animals`, `linked`, `modelmaker`, `home` → `render/`; `avatar`, `vrm`, `walk` → `people/`. The import map.
- **Test**: steps74 · **Size**: M (moves)

### T5.4 Type check everything
- **Change**: `tsconfig.json`'s exclude goes; fix what it finds.
- **Test**: `npm run check` · **Size**: M

### T5.5 The layer check, strict
- **Change**: the tool's allowed list keeps only `view.js`'s stage 6 exceptions; the classic files' exemption goes.
- **Test**: `npm run check` · **Size**: S

### T5.6 Docs
- **Change**: PROJECT.md's file list, TESTING.md, WORLD-ARCHITECTURE.md's status, decisions marked Accepted.
- **Test**: none · **Size**: S

### T5.7 The full suite
- **Change**: none. Ask the product owner first, then run the whole suite; the PRD's Result.
- **Test**: all · **Size**: none

**End of the PRD (Stop)**: the final review, the full set ([REVIEWS.md](../REVIEWS.md)) on the whole redesign; fixes; the tests once more; `## Final review` in the PRD; the product owner signs off.

---

## Task review

- **Every Must has tasks**: R1 → T1.6–T1.14; R2, R3 → T3.2, T4.*; R4 → T2.*; R5 → T1.5, T5.5; R6–R8 → every task's test; R9 → T5.4; R10 → T1.6, T1.11, T1.12, T2.9; R11 → T1.12 (timed ticks); R12 → T1.2, T1.3.
- **Found while writing the tasks** (the design is updated to match):
  1. `pets.js` is used by Together too (other people's pets), so it's a world system (`people/pet-model.js`, T3.1), not the Pets feature's.
  2. The hotbar (in `world-coins.js`) starts Build: it's Build's (T4.17).
  3. Build and Look read what you own from Coins: that data moves to the core (`game.owned`, T1.9), so no feature depends on Coins.
  4. `garden.js` is only used by Build: it goes to `features/build/` (T4.15), not `land/`.
  5. Animals has no screen code: no stage 4 task.
- **Risks found**: T1.2 must not merge different random maths (it would change every island), hence the before/after Node numbers. T1.7 depends on the classic files not being strict mode; it's checked first.
- **Order**: the risky tasks are early (T1.7 the old names, T1.12 the order, T3 the trial); Build and Together last (biggest, saving and other people).

## Log

(One line per finished task: date, task, what changed, what the review found, the test result.)

- T0.1: the product owner approved the design, decisions 0001–0004 and all six open questions.
- T1.1: inventory done (below). Review: two findings, plan details only, the design unchanged: (1) the tests use 35 World names (functions too), not 6, so T5.2 keeps 35; (2) `worldOpening` and `worldStopKeepChunks` are written by 4–5 files: both belong to opening and closing, so the core (T1.7, T1.12). Saved data tables in WORLD-ARCHITECTURE.md completed. Test: none (docs).

- T1.2: `js/world/util/random.js` (randomFrom, seeded, hash32, hash01, mix, noiseFrom): one copy each; island, explore, terrain (6 inline copies), paint, kits, nature, cottage, view, build use it. Different maths kept apart (terrain's own value and gradient noise stay in terrain). Review: same bits by hand for the browser-only files; `world.js`'s two copies stay (an old script: stage 2). Node: the fingerprints of 20 islands, My Land, the big world, the Nature preview, the Explore world and the random lists identical before and after (same time, ~7.5 s). Test: steps77 37 ok, 0 fail.
- T1.3: `js/world/util/geometry.js` (mergeByMaterial, Three.js straight from vendor: util can't import engine3d); actors, kits, linked, view, cottage import it; cottage's unused import gone. Test: steps71 32 ok, 0 fail.
- T1.4: headers of terrain.js, world.js, view.js say what's true now. Found: makeLand's old 16 km land (no big, personal or bench) isn't used any more (a later tidy-up); makeFarLand draws (Three.js), so it can't go to land/ with terrain (added to T2.1). Test: npm run check.
- T1.5: `tools/check-world-layers.mjs` in `npm run check` (with tsc and the core's Node checks); checks itself first (8 imports that must fail, 6 that must pass); a real upward import tried in util/random.js: failed as it should, undone. One allowance: terrain → engine3d until T2.1. package.json: "type": "module" (Node reads World's modules as modules; no Node script in the project was the old kind). Test: npm run check (81 imports).
- T1.6: `js/world/core/events.js` (8 events, on/emit/offOwner/count; a misspelt name is an error; one broken listener doesn't stop the others) and `tests/node/world-core.mjs`. Test: Node, 9 checks.
- T1.7: `js/world/core/game.js` (the game over World's state) and `js/world/core/compat.js`: an ordinary script loaded before world.js (a module loads too late for the old names); `worldNow`, `worldShown`, `worldWalk`, `worldParts`, `worldMode`, `worldBuilder`, `worldOpening` now point at one state object; their `let` lines gone from world.js. Review: the game was first made in openWorld, but visits, Explore, Home and the previews go straight to worldShow: moved there. Test: steps59 19 ok, steps60 65 ok, 0 fail.
- T1.8: `js/world/core/settings.js` (game.device). Plan detail changed (see T1.8 and T4.5): the quality and distance rules stay in world.js until T4.5, so there's only ever one copy. Test: Node (21 checks in all).
- T1.9: `js/world/core/owned.js` (game.owned: load, refreshQuests, item, owns, questsReady); the coin data is World's state (`worldCoins` points at it through compat.js); world-coins.js's rules call the core's. Review: before the game exists the old functions give what the rules give with no data (nothing for sale, everything free), so still one copy of each rule. Test: Node (27 checks); steps62 runs with the next browser batch.

- T1.9 (test): steps62 37 ok, 0 fail (and steps59, steps61, steps74, two66 in the same run).
- T1.10: `js/world/core/ui.js` (sideButton, playButton, menuItem, keys; entries in order, `when`, `fill`, `menu`); `world.js` makes its 6 side buttons and 4 play buttons from slot entries (`worldScreenSlots`). The game is now made first on every way into World (`worldStartGame`: opening it and visiting, before the screen is built; worldShow for the rest). Whether a side button shows stays in worldModeShown until each feature moves (one copy of each rule). Keys: the slot is there, taken up as features move. Node (scratchpad, not kept): all 10 buttons the same as before (id, classes, title, aria-label, hidden, words, icon, order). Test: steps59 19, steps61 63, steps74 69 ok, 0 fail.
- T1.11: the ⋮ menu from 17 menu entries with `when`. Plan detail changed: the check that it's the same as before was done in Node with the real old code and the real new code (scratchpad, not kept: it reads the old file), not as a kept check. 12 situations (own island, garden possible, low quality and the device choices, autumn theme, visiting, visiting as a builder in a bedroom, visiting in a bedroom, home, a study, the big world, the Nature preview, the island preview, the Explore preview): the same items, words, icons, order, and each one calls the same thing. Kept Node checks: the slots' rules (order, when, labels worked out when it opens). Test: two66 29 ok, 0 fail (visiting).
- T1.12: the lifecycle in `core/game.js` (addFeature, open, close, tick with times for Show speed, watchFrames, setMode); `worldOldFeatures` (island-look, pets, adventures, coins, together) replaces the calls by name in worldShow and worldStop; worldModeShown tells the game the mode. Found by the Node checks and fixed: (1) a feature for some maps opened when no map was set; (2) listeners a feature added with game.on didn't carry its name, so closing it couldn't take them away: each feature now gets the game with its own `on`. Review: the speed readout and the coin data start before you're there today (and still do if your avatar can't load): they stay core steps, not features. Close is last-opened-first: adventures and together swap places compared with before (independent: nothing you can see). Test: Node (42 checks); steps60 65, steps67 43 ok, 0 fail.
- T1.13: `js/world/core/save.js` (soon, now → { clash, shown }, keep): the saving itself, with its "Not saved yet… / Saving… / Saved" and its problems through hooks; on success the event `world:saved`, which coins (refresh the quests) and together (tell the others here) listen to, instead of saving calling them. Showing the newest after a clash stays in worldSaveNow until stage 2's map manager. `worldStopKeepChunks` is World's state (compat.js); `worldSaveTimer` and `worldSaving` gone from world.js. Review found before testing: the clash branch used the world's id that the move had dropped (it would have said "Not saved" instead of showing the newest): fixed. Test: Node (52 checks); two66 29 ok; steps61 first 61 ok, **2 failed**: a save that clashed (another device's change) no longer showed the newest island. Cause: the core's own timer (save a moment after a change) called save.now directly, and the clash handling was still in worldSaveNow, which only the other ways in went through. Fixed: the clash handling is a hook the core calls itself however the save started (worldShowNewest; the map manager takes it over in stage 2), and a Node check for exactly that (54 checks). steps61 again: 63 ok, 0 fail.
- Stage 1 review (one code review, plus tests, data, security and performance, by two fresh reviewers; docs/REVIEWS.md): see the PRD's Result: stage 1. Fixed: the World screen waited for the game's code before showing (now at once, with its busy note; the code loads alongside the island); quests didn't refresh after building when your avatar couldn't load (a core listener now, not a feature); features get a frozen game (writing to it fails loudly); compat's names can't be quietly redeclared; two dead fallbacks and a stray comment; the layer check sees absolute imports; kept checks for the screen (`tests/node/world-screen.mjs`) and the land (`tests/node/world-land.mjs`), which T1.2, T1.10, T1.11 had only run once. Tests: Node 55 + screen + land; every World test once (the list was too wide: TESTING.md "Testing effectively" now says pick by what can break), then the failures only: see the Result.
- T1.14: `js/world/main.js` (startWorld; MAPS and FEATURES, empty until stages 2 and 3); worldStartGame loads it. Test: steps59 19 ok, 0 fail.
- Found during stage 1, for later: `game.settings.of(name)` had no task: added to T4.3. Line endings: the edit scripts wrote the files they touched with Unix line endings; git (core.autocrlf) keeps them the same in the repository, so nothing to do.
- Faster tests (before stage 2, the product owner's request): the runner's `-parallel 1` really one at a time (it wasn't: World tests overlapped and failed on timing), `-parallel` above 5 followed; TESTING.md's World map one line per part; the "Testing effectively" rules; two75 and steps68 fixed for the smaller maps. Reviewed (one code review): fixed the runner's job states and limit, steps68's search and its no-beach case, the map's missing files. Committed on its own.
- T2.1: `core/maps.js` (enter, land, go) and `game.go`; `maps/my-land.js`; `land/starter.js` (the starter island, causeways, old mainland, the one-time upgrade: moved from world.js); `terrain.js`, `island.js`, `explore.js` → `land/`; `makeFarLand` → `render/far-land.js`; the ground heights → `land/ground.js` (engine3d re-exports them), so `land/` has no drawing code and the layer check's last allowance went. The three decisions from stage 1's review: (1) **saving comes first** when going somewhere, while the view still has the changes (the design said close, then save: the view must still be there to save from; WORLD-ARCHITECTURE.md's lifecycle updated); (2) a save that clashes while going somewhere **takes the newest without a second show** (save.js doesn't call the clash hook while `game.opening`; go takes the newest, then says so after showing); (3) **go owns `game.opening`** for every trip; opening World and visiting (they load from the server first) still set it themselves. Test: Node; steps74.
- T2.2–T2.4: `maps/island-preview.js` (its seed in `game.mapOptions`), `maps/explore-preview.js` (its layout on its land, for the report), `maps/nature-preview.js`. Test: steps77, steps78, steps76; `tests/node/world-land.mjs` the same.
- T2.5: `maps/big-world.js` (its seed and size). Plan detail: Home still goes through openWorld (it loads your world from the server again), not `game.go("myLand")`. Test: steps74, two75.
- T2.6: `maps/home.js` (indoor, no land); in and out, the rooms, adding and taking away a room go through `game.go`. Test: steps68, steps70.
- T2.7: `game.session` ("own", "visiting", "preview") and `game.canBuild` in place of `visiting`/`canBuild`. Test: two66.
- T2.8: no flag left on worldNow in js/world or the tests: the old screen files ask `worldMap()` (the map's own settings: `indoor`, `big`, `readOnly`, `preview`), `worldAt(id)`, `worldVisiting()`. Checked: the ⋮ menu and buttons in 14 real situations from the old code (each place's real flags; the kept snapshot had described the previews without theirs) against the new: the same; `tests/node/world-screen.mjs` now describes situations by map. The core sends `map:opened` and `map:closing`. Test: Node; steps74.
- T2.9: Node checks of the map manager (enter, the land kept, go's order, one at a time, a clash, a failed step) and of the real maps (their rules docs, My Land's and the big world's kept apart, the right land for a new world, an island-maker world, the island preview). Test: Node (73).
- T3.1: `pets.js` → `people/pet-model.js` (Together shows other people's pets with it). Test: steps67.
- T3.2: `features/pets/index.js`, the first feature in the feature shape (open, tick, close; `look:changed` from Your look restarts it), first in `main.js`'s list (so it opens before the old features: nothing depends on the order); `worldPet` for the tests through compat.js (`game.feature(name)`). Test: steps67.
- T3.3: the product owner asked for no stops tonight: the side-by-side is in the PRD's Result: stages 2 and 3, for when they look.
- Stage 2's tests: steps59, 60, 61, 68, 70, 74, 76, 77, 78, two66, two75 (two66 first failed: my test edit broke its quoting; fixed). steps67 needed one setup line changed: it made its world with `worldStarterIsland()`, now in `land/starter.js` (the test names: 34).

- Stage 4 is 17 tasks, past the ~15 a stage may have: split into 4a (T4.1–T4.7) and 4b (T4.8–T4.17), each with its own review. 4a was committed before its review came back (the product owner asked for no stops; its findings were fixed in 4b's commit).
- How the screens moved (every task): each old screen part moved into `features/NAME/index.js` unchanged but for World's own names, renamed by a tool outside strings and comments (`worldNow` → `game.world`, `worldWalk` → `game.me`, `worldShown` → `game.shown`, `worldCoins` → `game.coinData`…); Sunrise's own names (Server, askText, the Maker's) still read directly. The big moved screens are marked `@ts-nocheck` (never type-checked as old scripts: typed in T5.4). The old names the other old files and the tests still call stay as one-line stand-ins in world.js (they go in stage 5: T5.1, T5.2); the tests' names that are a feature's state read through compat.js (`worldPet`, `worldApplyLook`, `worldLookTimer`, `worldAdventure`, `worldTogether`, `worldPeopleNow`, `worldChannel`). Features open in the order they did before (island look, pets, adventures, together, then the rest): Together opened after the Map once and joined the big world late.
- T4.1 Photo: `features/photo/` (its button, the R key). Test: steps71.
- T4.2 Vehicles: `features/vehicles/`; walking's onVehicle sends a new event, `vehicle:left` (9 events). Test: steps67.
- T4.3 Island look: `game.settings.of(name)` (a feature's own keys of the world's saved settings; Node checks) and `features/island-look/` (owns theme, time, weather; its ⋮ items). Test: steps67, steps76.
- T4.4 Your look: `features/look/` (the Avatar button). Plan detail: `worldMyLook` stays the screen's (your avatar is made before you're there, so it can't be `game.me.look()`). Test: steps60, 62, 71.
- T4.5 The core's own items: `core/choices.js` (camera, quality, how far you see, speed, credits) and the quality and distance rules in `core/settings.js` (Node checks); world.js's own device reads through `game.device`; Show speed shows the slowest feature's time a frame (R11). `world-look.js` gone. Test: steps59, 74.
- T4.6 Map: `features/map/` (the button, the mini-map, places). `world-map.js` gone. Test: steps61, 68, 74.
- T4.7 Coins: `features/coins/` (the pill, the coins window, the Shop button, the quest list); the quests refresh after every save, set up once. Test: steps62, 68, 69 (one rename inside a string, "worldCoins", found and fixed: the tool since renames outside strings only).
- 4a review (one code review): no blockers; fixed: four reads of the old coins name, `askText` through `game.app`, the quest list's choice through `game.device`, the speed readout's feature times, world.js's device reads, docs. Kept, written here: Look and Map own their settings keys but still save the world's settings themselves (only Island look goes through `settings.of`); features keep their game in a module variable (World makes one game).
- T4.8 Your things: `features/things/`. Test: steps63.
- T4.9 Model Maker: `features/model-maker/`. Test: steps64, 73.
- T4.10 Adventures: `features/adventures/` with `adventure.js`. Test: steps65.
- T4.11, T4.12 Home: `features/home/` (in and out, rooms, comfort); the fade and where you come in stay the screen's (world.js: worldShow uses them). `world-home.js` gone. Test: steps68, 70.
- T4.13, T4.14 Together: `features/together/` with `together.js`. Found by two66: a local named `game` in the moved visit hid the feature's game (fixed). `world-together.js` gone. Test: steps71, 74, two66, two75.
- T4.15–T4.17 Build: `features/build/` with `build.js`, `garden.js` and the hotbar; saving stays the screen's (world.js) until stage 5; the build panel is set up once the game is there. `world-build.js` and `world-coins.js` gone. Stopping the builder stays in worldStop. Test: steps61, 62, 69, 72, 76.
- T5.3: the drawing files → `render/` (engine3d, view, nature, cottage, kits, waterfx, paint, assets; and actors, animals, linked, modelmaker, home, which view.js draws for the features), avatar, vrm, walk → `people/`; every import, module name, the import map and the tests' paths rewritten by a tool; the layer table keeps only `main.js` at the top. Two slow redraws in steps74 (the big world's channel, the paving) wait 20 s, not 8 (the test browser draws in software). Test: steps59, 67, 72, 74, 76.
- T5.1 (the product owner's go-ahead, 18 December; decision record 0005): the screen's logic → `core/screen.js` (`game.screen`: show, stop, where you were, the speed readout, the Sit and Use buttons and their key labels, the notes when a save clashed), typed. world.js keeps what must work before the game loads: the card, opening and closing World, the screen's bare page, the note, the fade, loading main.js (365 lines: about 110 are the page's markup). The old names → `world-names.js` (an ordinary script, for the tests and the previews' screens). Home's "where you come in" and the Use button's thing are the screen's (`game.screen.coming`, `useNow`). Found by steps59: a test takes 3D away by replacing `worldHas3D`, so the game's service looks it up each time. Test: steps59, 60, 61, 68, 70, 71, 74, two66, then all the World tests.
- T5.4: every feature without `@ts-nocheck`, and the old files no longer left out: all of js/world type-checked. World's old names inside the features → `game.app`, `game.screen`, `game.save`, `game.owned`, `game.feature(name)` (a tool, only names the module doesn't define); DOM types by casts where the checker pointed (a dialog is an HTMLDialogElement…); the state some functions keep on themselves declared at the top; Sunrise's own names World reads (Server, currentUser, Maker's blocks…) and World's shared state by its old names declared in js/types/globals.d.ts; a selector lookup gives an HTML element (Sunrise only looks those up). Test: all the World tests.
- T5.1 and T5.4 review (one code review): no blockers. Fixed: the screen asked features by name with no guard (a feature left out of main.js broke stopping World): a feature that isn't there is skipped, and decision 0005 says so, with the stage 6 plan; the 3D modules load alongside the screen's buttons again (they'd become part of loading the game); decision 0005 matched to the code (and its two exceptions written down: Sunrise's own services read directly; the screen asks some features by name); the type declarations of the tests' read-only names, `blocked`, `makerId`, `learnPeople`, `openApp`; six stand-ins nobody used; docs. Test: all 20 World tests (before the fixes), then steps59, 60, 74.
- T5.2: compat.js keeps only names the tests read (worldParts, worldOpening, worldStopKeepChunks, worldChannel gone: the old files write `worldState.opening`); world-names.js keeps only stand-ins something uses (11 unused gone); TESTING.md lists World's test names and says new tests use the game. Test: steps59, 77, 78.
- T5.5: the layer check without the old files' exemption: they're the top layer, and each module they load by name (`worldModule("…")`) must be there (checked by breaking one on purpose). No allowances left. Test: `npm run check`.
- T5.6: WORLD-ARCHITECTURE.md's status (built; what's still the old way, on purpose), PROJECT.md's news and file list, TESTING.md; decisions 0001–0005 Accepted.
- Final review (the full set, two fresh reviewers): no blockers; fixed: features calling each other with nothing in between (`game.ask`: a feature left out is skipped), the cross-feature routes through `game.app`, visitors' word filter on every fresh fetch, the 3D check before downloading the 3D part, the import map's version checked, comments and docs. The rest: the PRD's open items (stage 6).
- T5.7: the full suite: 76 of 78 first time (`steps`'s known failure; steps53's timing when 8 run at once, alone 22 of 22); all 20 World tests pass.
## Inventory (T1.1)

**Shared names** (written by → read by; all `let`/`const` in classic scripts, none in strict mode, so T1.7's getters and setters work):

| Name | Written in | Used in | Goes to |
|---|---|---|---|
| `worldNow` | world, world-island, world-together | all nine | `game.world` |
| `worldShown` | world | all but world-island | `game.shown` |
| `worldWalk` | world | all but world-island | `game.me` |
| `worldParts` | world | world, build, coins, look, things, together | `game.parts` |
| `worldMode` | world, world-build | all but world-island | `game.mode` |
| `worldBuilder` | world, world-build | world, build, coins, things | `game.builder` (Build's, T4.15) |
| `worldOpening` | world, home, island, together | the same | `game.opening` (core) |
| `worldStopKeepChunks` | world, build, home, look, together | the same | core (save, T1.13) |
| `worldCoins`, `worldOwns`, `worldShopItem` | world-coins | world, build, look | `game.owned` (T1.9) |
| `worldGame` (new in T1.7) | world | world, world-build, world-coins | the game itself: the old files' way to it, until they're gone (stage 5) |
| `worldMyLook` | world, look, together | the same | `game.me.look()` (T4.4) |
| `worldChannel`, `worldPeopleNow` | world-together | build, together | together (T4.13) |
| `worldTogether` | world-together | map, together | together (T4.13) |
| `worldLinkedItem` | world-things | build, things | things (T4.8) |
| `worldUseNow`, `worldLinkData`, `worldModelList`, `worldVisitModels` | world, world-things | the same | things, model-maker (T4.8, T4.9); `worldUseNow` became the screen's (`game.screen.useNow`, T5.1) |
| `worldComing`, `worldComingFrom` | world, world-home | the same | the screen's (`game.screen.coming`, `comingFrom`, T5.1) |
| `worldLookTimer` | world-home | world, home | island-look (T4.3) |
| `worldCanGarden` | world-build | world, build | build (T4.16) |
| `worldPresetName` | world-look | world, look | island-look (T4.3) |
| `worldIslePlan`, `worldNewIsleSeed` | world-island | world, island | maps (T2.2) |
| `worldLandNow`, `worldBigNow` | world | world, island | maps (T2.1, T2.5) |

**Names the tests use** (35 at the start; 34 since stage 2, when `worldStarterIsland` moved to `land/starter.js` and steps67 loads it from there; `worldPet` reads the Pets feature through compat.js since stage 3; they only read them, never assign): `worldAddRoom`, `worldAdventure`, `worldApplyLook`, `worldBanner`, `worldBuilder`, `worldCard`, `worldClaim`, `worldCoins`, `worldComfort`, `worldEnterBuild`, `worldEveryoneHere`, `worldEveryoneMoved`, `worldGesture`, `worldGoInside`, `worldLoadCoins`, `worldLookTimer`, `worldMode`, `worldModels`, `worldModule`, `worldNow`, `worldPeopleNow`, `worldPet`, `worldPickDistance`, `worldPickNear`, `worldQuality`, `worldSaveNow`, `worldSaveSoon`, `worldSendWhereIAm`, `worldShow`, `worldShowTray`, `worldShown`, `worldStarterIsland`, `worldTalk`, `worldTogether`, `worldWalk`.

**Saved keys**: in WORLD-ARCHITECTURE.md → Saved data.
