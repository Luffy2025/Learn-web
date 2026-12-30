# Sunrise World's architecture

How Sunrise World is laid out: a **core** (the main control) that runs it,
**features** that plug into it, and **maps** that say what each place is.
What it's for: [design/WORLD_REDESIGN_PRD.md](design/WORLD_REDESIGN_PRD.md).
How big work is done: [PROCESS.md](PROCESS.md).

Status: **approved** by the product owner, and **built** (the migration's
stages 1 to 5, December 2026: the board in
[design/WORLD_REDESIGN_TASKS.md](design/WORLD_REDESIGN_TASKS.md); stage 6,
the open items, December 2026:
[design/WORLD_STAGE6_TASKS.md](design/WORLD_STAGE6_TASKS.md)). News goes
through the lifecycle or an event, a request is `game.ask(name).method()`
(safe if that feature is left out), and each button says when it shows
with its `when` ([decision 0006](decisions/0006-broadcasts-are-events-requests-are-asks.md)).
What's still the old way, on purpose and written down: the old names the
tests and the page read (world-names.js, world-things.js, core/compat.js),
the two exceptions in [decision 0005](decisions/0005-the-screen-in-the-core.md),
and render's catalogue of things in the world (decision 0006).

Contents: [Why this design](#why-this-design) ·
[The layers](#the-layers) · [The folders](#the-folders) ·
[The core](#the-core) · [Features](#features) · [Maps](#maps) ·
[Talking between parts](#talking-between-parts) · [Saved data](#saved-data) ·
[Checks](#checks-that-keep-it-tidy) · [Alternatives](#alternatives-considered) ·
[The migration plan](#the-migration-plan) ·
[Building onward](#building-onward-the-guidelines)

---

## Why this design

It's the layout studios and engines use for games that keep growing, made
the size of Sunrise:

| Practice | Who does it | In Sunrise |
|---|---|---|
| **Layers that only depend downward**, enforced by a tool, not just written down | Game engine architecture (Games104 lecture; Standard of Iron; Bevy layering write-ups) | [The layers](#the-layers), checked by `npm run check` |
| **The core doesn't know the features exist**; features plug in and can be added or removed | Unreal Engine 5's **Game Features** (Fortnite adds and removes content this way); Bevy's **plugins** (the engine itself is plugins) | `core/` never imports a feature; `main.js` lists them |
| **One plugin per folder, a tiny entry that adds them all** | Bevy (`app.add_plugins((player::plugin, enemy::plugin))`) | `main.js`: one line per feature |
| **Game rules apart from drawing**; generation makes data, drawing shows it | Nystrom, *Game Programming Patterns* (update vs render); MVC/ECS write-ups for Three.js; procedural world pipelines | `land/` makes plain data; `render/` draws it |
| **A level/scene manager** | Common in engines (Godot scenes, Unity scenes, Unreal "experiences") | `maps/` + the core's map manager |
| **State for modes** | Nystrom's State pattern | Play, Build: one mode at a time, with enter and leave |
| **Events for broadcast only; ordered work stays explicit**; listeners always removed | Event-bus pitfalls (hard to trace, leaks) in game-dev write-ups | [Talking between parts](#talking-between-parts) |
| **Service locator**: features get the app's services from one place | Nystrom | `game.app` |
| **UI isolated from the rules** | GDQuest (AAA lead's Godot layout) | features put buttons in the core's slots |
| **No ECS at this size** | Godot's own reasoning; GDQuest | Three.js's scene graph stays |

Sources are at [the end](#sources).

---

## The layers

Each layer may use the layers **below** it, never above. Features never
use each other.

```
  6  Entry        world.js (Dashboard card, opening) → main.js (lists maps and features)
  ─────────────────────────────────────────────────────────────────────────────────────
  5  Content      maps/*            features/*         (never import each other's folders)
  ─────────────────────────────────────────────────────────────────────────────────────
  4  Core         core/: game, maps (the manager), events, ui (slots), save, settings
  ─────────────────────────────────────────────────────────────────────────────────────
  3  World        render/ (3D view, ground, nature, models)   people/ (avatar, walking)
     systems      land/ (generation: plain data, no Three.js)   physics/ (where you can walk: plain, no Three.js)
  ─────────────────────────────────────────────────────────────────────────────────────
  2  Helpers      util/ (random, noise, geometry helpers)
  1  Vendor       js/vendor/three/
```

Rules:

1. **Downward only.** A file imports only from its own layer's shared
   parts or below. `land/` doesn't import `render/`; `core/` doesn't import
   `features/`.
2. **Features are islands.** `features/pets/` never imports
   `features/home/`. If two features need the same thing, it moves down (to
   the core or a world system), or they talk through an event.
3. **`land/` and `physics/` are plain JavaScript.** No Three.js, no DOM, no clock: they run in Node
   (so they're checked in seconds, WORKING_FAST rule 4). `physics/` (the ground's heights and wading, every thing's
   collision shape, the walking rules and the fixed 1/60 s step) is the same code in the game and in Node's walk
   checks (docs/COLLISION.md).
4. **Only the entry knows everything.** `main.js` is the one place that
   lists every map and feature (the "composition root").

**Render's catalogue** ([decision 0006](decisions/0006-broadcasts-are-events-requests-are-asks.md)):
`render/view.js` draws every kind of thing in the world, so the files that
make them (actors, animals, linked things, kits, home rooms) stay in
`render/` with it. The one that belonged to a feature, Model Maker's
`modelmaker.js`, moved to the feature in stage 6: the view is given the
models built (`customModel`), and doesn't import it.

---

## The folders

```
js/world/
  world.js              (classic script) the Dashboard card, opening and closing World, the bare page; loads main.js
  world-names.js        (classic script) the old names, one-line stand-ins, for the tests and the page (world.js)
  main.js               the entry: makes the game, lists the maps and features
  core/
    game.js             the game object: state, opening and closing, the lifecycle, the frame loop
    maps.js             the map manager: go to a map, the land for it, coming back
    events.js           the list of events and on/emit (listeners removed for you)
    ui.js               the screen and its slots: side buttons, ⋮ menu, play buttons, panels, notes
    screen.js           the screen: showing and stopping the 3D view, where you were, the Sit and Use buttons (decision 0005)
    save.js             saving pieces (soon / now), carefully (newest wins)
    choices.js          the core's own ⋮ items: the camera, picture quality, how far you see, speed, credits
    owned.js            your coins and what you own (from the server): Build, Look and Coins all ask here; things earned
                        by play (decision 0012: a registry mark `earned`/`from`, locked till the server's `earned` says)
    settings.js         this device's choices (game.device: quality, distance, camera…) and each feature's saved settings (game.settings.of)
    compat.js           the old names (worldShown, worldWalk…) pointing at the core's state: an ordinary
                        script, not a module, loaded before world.js (a module loads too late for them)
  maps/
    my-land.js  home.js  big-world.js  explore-preview.js  nature-preview.js  island-preview.js
  features/
    build/  coins/  together/  map/  look/  photo/  island-look/  pets/  vehicles/
    home/  things/  model-maker/  adventures/  previews/
      index.js          the feature (its shape: below)
      *.js              its other parts (its screens, its 3D part)
  render/               engine3d.js view.js nature.js cottage.js kits.js waterfx.js paint.js assets.js far-land.js far-things.js (far-off landmarks)
                        (and render's catalogue of things in the world: actors.js animals.js linked.js kits.js home.js: decision 0006)
  people/               avatar.js vrm.js walk.js pet-model.js (pets: yours and other people's)
  land/                 terrain.js island.js explore.js (+ explore-layout.js, explore-checks.js: the Explore world) starter.js (the starter island) ground.js (the ground's heights)
  physics/              ground.js (heights, wading) shapes.js (collision shapes, foot grids) move.js (walking's rules, the fixed step) trunks.js (made by tools/collide.mjs)
  util/                 random.js (seeded random, noise) geometry.js (mergeByMaterial…)
```

Files move into their folder **when they're worked on in the migration**,
not all at once. Each move changes its line in hello.html's import map.

### Where today's code goes

| Today | Goes to |
|---|---|
| `world.js`: card, openWorld, closeWorld | `world.js` (stays, small) |
| `world.js`: worldShow, worldStop, worldPlace, screen building | `core/screen.js` (decision 0005); the bare page and the note stay in world.js |
| `world.js`: worldLand, worldGoBig, worldGoBench, worldGoHome, starter island | `core/maps.js`, `maps/*` |
| `world.js` + `world-build.js`: saving (worldSaveSoon, worldSaveNow) | `core/save.js` |
| `world-build.js`: Build mode, tray, garden + `build.js`, `garden.js` | `features/build/` (`kits.js`, `paint.js` stay in render); `garden.js` later to `land/` (the Lantern Cove preview uses it too: plain data) |
| `world-coins.js`: the hotbar (it starts Build) | `features/build/` (in its index.js) |
| `world-coins.js`: coins, what you own, prices (the data) | `core/owned.js` (Build and Look use it too) |
| `world-coins.js`: quests, shop, history (the windows) | `features/coins/` |
| `world-together.js` + `together.js` | `features/together/` |
| `world-map.js` | `features/map/` (map, mini-map, named places) |
| `world-look.js`: your look, outfits | `features/look/` |
| `world-look.js`: photo | `features/photo/` |
| `world-look.js`: quality, distance, credits | `core/settings.js` (the rules), `core/choices.js` (the ⋮ items) |
| `world-look.js`: colour and light presets; `world-home.js`: island look | `features/island-look/` |
| `world-home.js`: pets | `features/pets/` |
| `pets.js` (used by Pets and by Together for other people's pets) | `people/pet-model.js` |
| `world-home.js`: vehicles | `features/vehicles/` |
| `world-home.js`: home, rooms, comfort | `features/home/` + `maps/home.js` (`home.js`'s 3D part: in render's catalogue, decision 0006) |
| `world-things.js`: your things | `features/things/` (`linked.js`: in render's catalogue, decision 0006) |
| `world-things.js`: models | `features/model-maker/` (with `modelmaker.js` since stage 6: the view gets models built) |
| `world-things.js`: rules, talk, quests + `adventure.js` | `features/adventures/` |
| `animals.js` (no screen code) | stays in render's catalogue (decision 0006: the view draws them) |
| `world-island.js` + flags `isleTry`, `exploreTry`, `bench` | `maps/island-preview.js`, `maps/explore-preview.js`, `maps/nature-preview.js`; their ⋮ items and reports: `features/previews/` (stage 6) |
| `cottage.js` `mergeByMaterial`; noise in `terrain.js`, `island.js`; `seeded` in `nature.js` | `util/geometry.js`, `util/random.js` |

---

## The core

The core is **small and rarely changes**. It's the one thing every feature
can count on. Changing it needs a decision record
([decisions/](decisions/)).

### The game object

```js
game.world      // the world that's open: { id, name, settings, chunks, owner } (was worldNow)
game.map        // the map description that's open (maps/*)
game.session    // "own" · "visiting" · "preview"   (whose it is: separate from which map)
game.mode       // "play" · "build"
game.shown      // the 3D view (was worldShown)
game.me         // you, walking (was worldWalk)
game.app        // Sunrise's services: Server, showMenu, iconElement, friendlyError…
game.module(n)  // load a World module by name (the import map's ?v=)

game.go(mapId, options)   // go to a map (the map manager)
game.setMode(mode)        // play ⇄ build (asks features; one mode at a time)
game.save.soon() / .now()
game.settings.of("pets")  // this feature's part of the saved settings (see Saved data)
game.device.get("quality")// this device's choices (localStorage)
game.say(words, options)  // the note at the top (was worldSays)
game.session / game.canBuild / game.mapOptions  // as whom you're here, may you build, the map's own choices (the island preview's seed)
game.arriveAt                                    // where you'll stand when the next map shows ({ x, z, face }, scene metres); only the shell's development link sets it (js/world/world.js openWorldLink)
game.feature(name)        // a feature by name (the old names for the tests: compat.js)
game.ask(name)            // ask another feature for something (a method of its export): skipped if it isn't there
game.redraw()             // the screen as it should look now: the shared parts, each feature's redraw, each button's when
game.screen.*             // the screen: show, stop, where you were… (core/screen.js)
game.on(event, fn) / game.emit(event, data)
game.ui.*                 // the slots (below)
```

### The lifecycle: the order things happen

The core runs this **in this order**, always. Ordered work is never left to
events (events don't promise an order).

```
openWorld()                           (world.js: from the Dashboard)
  └─ game made once (main.js): every feature's setup(game)   — put its buttons, menu items in the slots
game.go(map)
  1  close the old map: save.now() first (while the view still has your changes);
     emit "map:closing"; features' close(game) in REVERSE order; the 3D view stopped.
     A save that clashed: the newest taken from the server here (no second show).
     Then the caller's own step (options.before), and the new map entered
     (game.map, game.world, game.session, game.canBuild)
     Then features' prepare(game, assetsBase, map), if any: what they can read while the map loads (the farm);
     also at the tap on World, with map null (not known yet)
  2  the map's land:   map.land(game)        (land/: plain data)
  3  the 3D view:      render/view.js showWorld(…)
  4  you:              people/avatar, people/walk
  5  features:         open(game) in list order, only those whose `maps` include this map
                       and whose `when(game)` (if any) is true
  6  emit "map:opened"
every frame:          each open feature's tick(game, dt)   (timed for Show speed)
game.setMode(m):      each open feature's mode(game, m); emit "mode:changed"; game.redraw()
game.redraw():        the screen's shared parts; every feature's redraw(game) (open or not);
                      every button's when (ui.refresh). Also on show (before step 5) and at stop
closeWorld():         step 1, then the screen goes
```

### The screen's slots

Features never write into another part's buttons or the core's HTML. They
ask for a slot, and the core puts it in the right place (following
[UI.md](UI.md)):

| Slot | What | Example |
|---|---|---|
| `game.ui.sideButton({ id, icon, label, order, when, run })` | The big buttons down the right | Build, Map, Avatar, Shop, Photo, Explore |
| `game.ui.menuItem({ icon, label, order, when, run })` | The ⋮ menu (label can be a function) | Island look, Visit a friend's island |
| `game.ui.playButton({ … })` | The buttons by the stick | Sit, Jump, Use, Hi! |
| `game.ui.panel(id)` | A place of its own on the screen | the Build panel, the quest list, the mini-map |
| `game.ui.keys({ key, when, run })` | Keyboard keys | R photo, 1–9 hotbar |

`when(game)` decides if it shows now (e.g. not when visiting, not at home).
That's what replaces the one big ⋮ menu with a condition per line.

---

## Features

A feature is one folder, `features/NAME/`, whose `index.js` gives the core
this shape. Everything except `name` is optional.

```js
// features/pets/index.js
export default {
  name: "pets",
  maps: ["myLand", "bigWorld", "naturePreview"],   // where it works (leave out: everywhere)
  when: (game) => game.session !== "preview",      // and only when this is true

  // (each function is given the game with the feature's own game.on: whatever it
  //  listens to is taken away when it closes, even if it started listening later)
  setup(game) {        // once, when World is first opened: slots, menu items (pets has none:
  },                   //   the pet is picked on the avatar screen, a part of the look feature)
  async open(game) {   // each time a map opens (after you're there)
    pet = await makePet(game.me.look().pet);
    game.on("look:changed", ({ avatar }) => pet.change(avatar.pet));   // removed for you on close
  },
  tick(game, dt) {     // each frame: keep it cheap (PERFORMANCE.md)
    pet.follow(game.me.spot(), dt);
  },
  mode(game, mode) {   // play ⇄ build
    pet.hidden = mode === "build";
  },
  close(game) {        // before the map goes: take away what you made
    pet.remove(); pet = null;
  },
};
```

### The features

| Feature | What it is | Its test(s) |
|---|---|---|
| `build` | Build mode: tray, paint, height, undo, the hotbar (another feature can lend it a set of its own: `hotbarOf`, the farm's seeds by your field), the example garden | steps61, 69, 76, 90 |
| `coins` | Coins, quests, shop, quest list (the data is the core's `owned`) | steps62, 69 |
| `together` | People near you, visiting friends, gestures, building in turns | two66, two75, steps74 |
| `map` | The map, the mini-map, named places, fast travel | steps61, 74 |
| `look` | Your look (the avatar screen), outfits, emotes | steps60, 62, 71 |
| `photo` | Take a photo | steps71 |
| `island-look` | Theme, time, weather; colour and light | steps67 |
| `pets` | A pet that follows you | steps67 |
| `vehicles` | Boat, go-kart | steps67 |
| `home` | Your home inside the cottage, rooms, comfort | steps68, 70 |
| `things` | Your Sunrise things: paintings, TV, arcade, signs, trophies | steps63 |
| `model-maker` | Making your own models | steps64 |
| `adventures` | Rules, talking, quests, doors, the treasure hunt | steps65 |
| `previews` | The previews' ⋮ items and their reports (for review) | steps76, 77, 78 |
| `garden` | The Farm: the Garden button on your home island opens the farm screen (`farm.js`, `panels.js`: a window of plain buttons that takes a context, never `game`); the one farm state; the farm's sums (`grow.js`); the field in 3D on your home island: put down for you beside the cottage (`land/farm-field.js` says where: plain data), each plot's crop drawn by its stage (`draw.js`), straw on plots not bought; Build asks it `isFarmBed(e)` (the field moves and turns but is never copied or deleted). Friends (stage 3a): on a friend's home island (`session: "visiting"`, the island their field is on) it reads their farm (`farm_look`: nothing logged) and draws their plants on their field (the 3D always draws the island owner's farm, never yours), and the Garden button opens their farm in the window; the window's Friends place, visiting and helping take their calls from the same context; stage 3b's picking, tricks, settings and dogs too, and Block and Report through it (World passes Sunrise's `openReport` as it passes `askYesNo`). Stage 3c: the window's own part (`context.js`: your farm's state, its calls, its pictures, the context) is made from Sunrise's services alone, so the Dashboard's Farm card (`world.js`) opens the same window outside World through `outside.js` (loaded on a tap); `index.js` gives it World's hooks (the 3D, wiggles, World's coins, pausing). The layer check keeps the window's modules (`context.js`, `farm.js`, `panels.js`, `grow.js`, `outside.js`) importing only each other. Stage H (`plant3d.js`): by your field the hotbar is your seeds (each the ripe crop's model, its count), lent to Build's hotbar by a request (`game.ask("build").hotbarOf(set | null)`: Build draws the set and its line, its keys call the set's `use(n)`, its own things in Build mode); hold one and tap a plot on the 3D field to plant it (the view's `pointAt` and `hitAt`, the garden's `cropUnder`; the tap's listeners only while you hold seeds). Its data on the server: updates 38 to 41 (decision 0011; docs/design/GARDEN_FARM_PRD.md), stage 4's 42 to 46 (soil and luck, crops, rare and golden, precious, the big bed). Stage 4e (`bigbed.js`): the big bed, an island thing marked `ref: "b"` put down beside the field (land/farm-field.js's search anchored on the field), its giant drawn in its own group, a tap on your own ripe giant harvesting it; Build's `isFarmBed` covers it. Stage 5a1 (`ranch.js`): the paddock, an island thing marked `ref: "r"` put down beside the field the same way (whoever stands there moved out first; Build's tray animals' homes under it moved clear, never removed), its hay at the trough's level, the herd (one instanced layer per part, a fixed bounding sphere), taps on your own animals (collect or pet; the hotbar's planting leaves them alone), the WebAudio cluck and quack (World's ⋮ Animal sounds, kept on the device); the window's ranch (`ranch-window.js`: the Shop's Ranch tab, the Ranch view) is one of the window's own modules. Stage 5b3a: Build asks it `whereToEarn(id, done)` for a locked thing earned on the farm (decision 0012): your own farm's window at the Merchant tab, saying where that thing is. Stage 5a2: six kinds; the goods as one bubble layer (an instanced quad, its atlas slot by an instanced attribute); the room's model drawn with the hay; taps found by a ray, else a bubble within 22 px (never over the field's plots: the hotbar's) | steps83, 84, 85, 86, 87; `tests/node/garden.mjs`, `tests/sql/garden.mjs`; steps90, 91 (the hotbar) |

---

## Maps

A map is a **description**: plain settings plus the function that makes its
land. The map manager (`core/maps.js`) reads it; nothing else asks "which
map is this?" with flags.

```js
// maps/my-land.js
import { makePersonalLand, seedOf } from "../land/terrain.js";
export default {
  id: "myLand",
  title: "Your island",
  rules: "docs/SUNRISE_MY_LAND_GENERATION_RULES.md",   // the generation rules this map follows
  look: "myLand",              // which look (Colour and light applies here)
  saved: true,                 // changes are saved
  build: true,                 // Build allowed (and visitors who are builders)
  people: "visitors",          // who else can be here: "none" · "visitors" · "near" (the big world)
  async land(game) {           // plain data from land/
    return makePersonalLand(…, seedOf(game.world.id), …);
  },
  start(game) { … },           // where you start if there's nowhere saved
};
```

| Map | Today's flag | Land | Rules doc |
|---|---|---|---|
| `myLand` | (none) | `makePersonalLand` (+ `planIsland` for new islands, once approved) | SUNRISE_MY_LAND_GENERATION_RULES.md |
| `home` | `inside` | none (rooms) | none |
| `bigWorld` | `shared` | `makeLand(… big, isle: makeExplore)` (since 18 December 2026) | design/EXPLORE_WORLD_PRD.md |
| `explorePreview` | `exploreTry` | `makeExplore` | design/EXPLORE_WORLD_PRD.md |
| `naturePreview` | `bench` | `makeBenchLand` | SUNRISE_NATURE_RENDERING.md |
| `islandPreview` | `isleTry` | `planIsland` → `makePersonalLand` | SUNRISE_MY_LAND_GENERATION_RULES.md |

**Visiting** isn't a map: it's `game.session === "visiting"` on someone
else's `myLand` or `home` (`game.canBuild`: a builder). The previews are
`game.session === "preview"`; the big world is "visiting" (no one's).

What a map description says about itself (the old flags' jobs):
`saved`, `build`, `people` ("none" · "visitors" · "near"), `indoor` (home),
`big` (open land you travel round; Explore takes you home from it),
`readOnly` (the view can't be changed), `preview` (try things out: nothing
saved, nobody else), `slot`/`key` (its land is kept while the key is the
same; maps sharing a slot keep one land between them), `land(game)`, and
for some `world()` (the world record it makes: the big world, the
previews). Since stage 2 nothing reads flags on the world: the old screen
files ask `worldMap()` / `worldAt(id)` / `worldVisiting()` (world-names.js) until
they move. A map's generation rules come from its `rules`,
so My Land's and the big world's rules can't get mixed (CLAUDE.md).

---

## Talking between parts

Three ways, in this order of preference:

1. **The lifecycle** for anything that must happen in order (open, close,
   mode, tick). It's explicit and always the same order.
2. **The core's services** for asking something (`game.me.spot()`,
   `game.shown.groundAt(x, z)`, `game.save.soon()`).
3. **Events** only for *broadcast* news, where the sender doesn't care
   who listens or in what order:

| Event | Sent by | Data | Who listens |
|---|---|---|---|
| `map:opened` | core | `{ map }` | (features that redo something per place) |
| `map:closing` | core | `{ map }` | |
| `mode:changed` | core (after each feature's `mode`) | `{ mode }` | |
| `world:saved` | core (save) | `{}` | coins (quests), together (the newest for the others) |
| `look:changed` | look (each change, while you choose) | `{ avatar }` | pets |
| `look:saved` | look (the look window closed, saved) | `{ avatar }` | together (the others here see it) |
| `people:changed` | together | `{ people }` | build (whose turn: its button) |
| `thing:used` | core (the screen) | `{ use }` | adventures (the one listener) |
| `vehicle:left` | core (walking) | `{ e, from }` | vehicles |
| `owned:changed` | coins; garden (Sunrise coins from the farm); the core (things earned by play read: decision 0012) | `{}` | build (the tray's and the hotbar's locks); coins (the coin button) |
| `quests:changed` | adventures | `{}` | coins (the quest list) |
| `models:changed` | model-maker (a model saved or deleted) | `{}` | build (its Models tray) |
| `trip:changed` | garden (a farm answer: your pet sent, home, or moved by the testers' time); pets (its own read or timer flipped it) | `{ away, back, now }` | pets (no pet out while it's away); together (the others here see none) |

The catalogue, each event's data and how emitting works (now, in order,
each caught, no queue; `game.events.trace` logs them) are in
`core/events.js` (decision 0006).

Event rules (from the known event-bus pitfalls):

- Every event is in the list in `core/events.js` (a misspelt name is an error, not silence).
- Listen with `game.on` inside `open`: the core removes it at `close` for you (no leaks).
  The exception: news a feature must hear even when it isn't open (it keeps
  something for good, not only while open) is heard with `game.events.on`
  in `setup`, once: Build's `owned:changed` and `models:changed` (its tray),
  Coins' `world:saved` and `quests:changed` (the quest list): they stay right
  even if your avatar couldn't load.
- One request stays an ask: after placing the treasure hunt, Adventures asks
  Build to redraw its panel for the builder's new state
  (`game.ask("build").changed(state)`): one feature, at once, in order, so a
  request, not news.
- So is the farm lending Build's hotbar its seeds (`game.ask("build").hotbarOf(set | null)`): the first feature to
  lend it a set; a second wanting the hotbar makes it the core's (the core track).
- No event sends a reply, and nothing waits for an event to be handled.
- A new event is added to the table above in the same change.

---

## Saved data

- **The world's pieces** (chunks) are saved by `core/save.js` only.
  Features change pieces through the 3D view and call `game.save.soon()`.
  A thing in a piece may carry a mark, `ref`: what it shows or what it is. Each
  kind of mark has one owner:

| `ref` | On | Owner |
|---|---|---|
| a drawing's, game's or picture's id | a picture frame, an arcade, a TV… (what it shows) | build (Change), things |
| `"f"` | `garden.farm_field`: your farm's field (the first one on your home island) | garden (puts it down, and back if it's gone; Build moves and turns it, never copies or deletes it) |
- **The world's settings** (`worlds.settings`) are shared by features. Each
  key belongs to one owner (checked in T1.1: every key the code reads or
  writes is here):

| Key | Owner | Also read by |
|---|---|---|
| `avatar` (who you are, hat, cape, colours, `pet`) | look | the core (making you), pets (`avatar.pet`), together (your look when visiting) |
| `outfits` | look | none |
| `places` | map | together (a friend's named places) |
| `theme`, `time`, `weather` | island-look | the core (a new theme draws the land again) |
| `isle` (made with the island maker: its template and version) | core (maps) | `land/island.js`, `land/terrain.js` |
| `big` (the land's version mark) | core (maps) | none |

  The world's other columns (`name`, `visitors`) are saved by the core
  (`name`) and together (`visitors`).

  A feature reads and writes only its own keys, through
  `game.settings.of(name)`. A new key is added to this table.
- **This device's choices** (localStorage) go through `game.device` with
  the same names as now, so nobody loses their choices:

| Key | Owner |
|---|---|
| `sunrise-world-quality`, `-distance`, `-camera`, `-follow`, `-stats` | core (settings) |
| `sunrise-world-steady`, `-clouds`, `-effects` | render (`engine3d.js`) |
| `sunrise-world-preset` (colour and light) | island-look |
| `sunrise-world-hotbar` | build |
| `sunrise-world-quests` (the quest list open or closed) | coins |
| `sunrise-world-comfort-…` | home |
| `sunrise-isle-try-seed` | maps (island preview) |
- **Saved formats only grow.** A saved world from any earlier version
  still opens (R8). A change to a saved format needs a decision record.

---

## Checks that keep it tidy

The design only lasts if it's checked; written rules drift.

| Check | What it catches | When |
|---|---|---|
| `npm run check`: type check | Wrong names, wrong types, in **every** World file (after stage 5) | Every task |
| `npm run check`: layer check (`tools/check-world-layers.mjs`) | An import upward; a feature importing another feature; the core importing a feature; a new import into `view.js` from a feature | Every task |
| Node checks of the core (`tests/node/world-core.mjs`) | Lifecycle order, listeners removed on close, map choice, `when` | When the core changes |
| The World tests (TESTING.md) | The game still works the same | Each task's own test |
| Stage review (PROCESS.md step 7): one code review | The design rules (the checklist below) | The end of each stage |
| Final review (PROCESS.md): the full set | Code, design, tests, data, security, performance, UI, readiness | The end of the whole PRD |

---

## Alternatives considered

| Alternative | Why not |
|---|---|
| **Keep the layout, tidy only** | Fixes the small things, not the tangle: every new map and feature would still add `if`s to `world.js` and `view.js`. |
| **A game engine** (Babylon.js, PlayCanvas, Godot) | What's missing is a main control, not an engine (Three.js draws; this design adds the control in a few hundred lines). Switching means rewriting about 18 700 lines; World is one screen of a bigger web app (chat, Maker, accounts), and Godot's web build would be a big extra download on phones. Decision [0001](decisions/0001-keep-threejs-no-engine.md). |
| **ECS** (Entity Component System) | Built for thousands of moving things sharing behaviour; World's things are mostly still and already drawn in batches (instancing). Godot's and GDQuest's own advice: not at this size. It would also mean rewriting everything. |
| **Everything through events** | Hard to follow and debug, order not promised, leaks. Events only for broadcasts; ordered work in the lifecycle. |
| **A UI framework** (React…) | The rest of Sunrise is plain JavaScript; World's screen is small. Slots do the job. |
| **One big rewrite** | Weeks with World broken; everything tested at once at the end. The piece-at-a-time move (the "strangler fig") keeps World working after every step. Decision [0004](decisions/0004-migrate-a-piece-at-a-time.md). |

---

## The migration plan

A piece at a time (the **strangler fig** pattern): the new core grows round
the old code, taking over one part at a time, with World working and tested
after every task. The tests keep using the old names through `core/compat.js`
until the end. **Nothing the player can see changes**; if something does,
that's a bug.

The PRD is [design/WORLD_REDESIGN_PRD.md](design/WORLD_REDESIGN_PRD.md);
**every task, its test and the board** are in
[design/WORLD_REDESIGN_TASKS.md](design/WORLD_REDESIGN_TASKS.md) (the one
place they're kept). The stages:

| Stage | Delivers |
|---|---|
| 1 Foundations | The core, shared helpers, the layer check, `main.js`; nothing moved yet |
| 2 Maps | Every place a map description; the flags gone |
| 3 Trial: Pets | The first real feature; the product owner looks before the rest |
| 4 Features | The rest moved, smallest first; Build and Together last |
| 5 Finish | `world.js` small, folders, strict checks, docs, the full suite |
| 6 The open items | Its own PRD ([design/WORLD_STAGE6_PRD.md](design/WORLD_STAGE6_PRD.md)): requests are asks, news is events, buttons have `when`, previews a feature, render keeps its catalogue (decision 0006) |

### Risks
| Risk | What we do |
|---|---|
| A test breaks because something starts in a different order | The lifecycle keeps today's order (T1.12); each task's own test catches it at once |
| Half-moved for ever (the strangler fig's known risk) | Stage 5 is part of the plan, with its tasks; `world.js` lines are counted each stage |
| Slower on phones | The core adds one function call per feature per frame; Show speed shows each feature's time; the phone budget tests run in T1.12 (steps60, 67), T4.13 (steps74) and T4.15 (steps61) |
| Listeners left behind (leaks) | `game.on` removes them at close; Node check |
| The design is wrong for a real feature | The trial (stage 3) before the rest |

---

## Building onward: the guidelines

### Where does it go?

| You're adding… | It goes in… |
|---|---|
| Something to put down in Build (a model) | `assets/world/registry.json` + the model (BLENDER.md); no code if it's an ordinary thing |
| Something new the player can **do** (a button, a game, a tool) | A new feature: `features/NAME/` |
| A new **place** (a new island kind, a level, a preview) | A new map: `maps/NAME.js`, and its generation rules doc |
| A new way of **making land** | `land/` (plain JS, checked in Node), used by a map |
| A new way of **drawing** (an effect, a material, water) | `render/`, within PERFORMANCE.md's budgets |
| Something about **you** (moving, the avatar) | `people/` |
| Where you can **walk** (a collision rule, a kind of shape) | `physics/` (plain JS; docs/COLLISION.md: a case in `world-rules.mjs` first) |
| A small helper several parts need | `util/` |
| Something every feature needs | The core, with a decision record |

### Adding a feature

1. The **feature track** ([PROCESS.md](PROCESS.md#pick-the-track)):
   its PRD from [templates/FEATURE_PRD.md](templates/FEATURE_PRD.md). If it
   needs something new from the core, that's a core request (core track first).
2. Make `features/NAME/index.js` with the feature shape (copy `features/pets/`).
3. Add one line to `main.js`'s feature list, and its files to hello.html's import map.
4. Buttons and menu items through `game.ui` slots, each with its `when`
   (when it shows: the core redraws them after a map opens and a mode
   change); its own panel's look in its `redraw` hook. Saved settings
   through `game.settings.of(NAME)` (add its keys to [Saved data](#saved-data));
   this device's choices through `game.device`, never `localStorage`.
5. Talking to others ([decision 0006](decisions/0006-broadcasts-are-events-requests-are-asks.md)):
   news it has (something changed) is an **event** (add it to `core/events.js`
   and the [events table](#talking-between-parts)); something it needs from
   another feature is a request, `game.ask(NAME).method()` (a method in that
   feature's export: the Node check makes sure). Never tell another feature
   news by name, and never import it.
6. Its own test (TESTING.md: writing a new test), plus Node checks for its plain logic.
7. Add it to [The features](#the-features).

### Adding a map

1. The **feature track** ([PROCESS.md](PROCESS.md#pick-the-track)): its
   PRD, and its **generation rules doc** (the product owner sets those).
2. `land/` code for its land (plain JS, Node checks).
3. `maps/NAME.js` (copy `maps/nature-preview.js` for a preview).
4. One line in `main.js`'s map list; the import map.
5. Say which features work there (their `maps` lists).
6. Add it to [the maps table](#maps).

### The rules (for code review)

1. **Downward only**, features never import features (the tool checks).
2. **No new global names.** Everything goes through `game`.
3. **Ordered work in the lifecycle; events only for news; requests are asks.** (One request is named by data: a registry
   entry's `earned` names the feature Build asks `whereToEarn(id, done)`; the core's Node check makes sure that feature
   has it: decision 0012.)
   Every event in the catalogue (`core/events.js`) and the table; listen in
   `open` (in `setup` only for news it must hear even when closed); every
   `game.ask(name).x` is a method. Buttons say when they show (`when`).
4. **Whatever `open` makes, `close` takes away** (3D objects, timers, listeners).
5. **`tick` is cheap**: no new objects each frame, no searching all things;
   heavy work is spread over frames (PERFORMANCE.md: never a big job in one frame).
6. **Each map follows its own generation rules.** Never mix My Land's and the big world's.
7. **Saved data only grows**; old worlds always open.
8. **Size guide:** a file over about 800 lines or a function over about
   150 lines is a sign to split (the review asks why).
9. **Everything in proportion** (SIZES.md) and **UI.md** for anything on screen.
10. **Changing the core or these rules is the core track** ([PROCESS.md](PROCESS.md#pick-the-track)):
    a core PRD with its design, a decision record, and the product owner's yes.
    A feature never changes the core itself: it makes a core request.

### Stage review checklist for World

- [ ] Right place? (the "Where does it go?" table)
- [ ] No feature importing another; nothing upward; no new globals
- [ ] `open` and `close` match: everything made is taken away
- [ ] `tick` is cheap; within the budgets (phone too)
- [ ] Works on every map in its `maps` list, as a visitor and in a preview (or says it doesn't)
- [ ] Saved settings only its own keys; device choices through `game.device`; old saves open
- [ ] News as events (in the catalogue and the table), requests as asks; buttons with `when`
- [ ] Its test checks the new thing; `npm run check` says nothing
- [ ] This doc and the feature/map tables still true

---

## Sources

- Unreal Engine: [Game Features and Modular Gameplay](https://dev.epicgames.com/documentation/unreal-engine/game-features-and-modular-gameplay-in-unreal-engine); [Modular Game Features in UE5: plug 'n play](https://www.unrealengine.com/en-US/blog/modular-game-features-in-ue5-plug-n-play-the-unreal-way)
- Bevy plugins: [Bevy's plugin docs](https://bevy.org/learn/quick-start/getting-started/plugins/); [bevy_best_practices](https://github.com/tbillington/bevy_best_practices); [bevy_new_2d's design](https://raw.githubusercontent.com/TheBevyFlock/bevy_new_2d/main/docs/design.md)
- Layers enforced by a tool: [Standard of Iron's architecture](https://raw.githubusercontent.com/djeada/Standard-of-Iron/main/docs/ARCHITECTURE.md); [Layers in Bevy games](https://morgenthum.dev/blog/introduce-layers-into-bevy/); [Games104: layered architecture of a game engine](https://www.slideshare.net/piccoloengine/lecture-02-layered-architecture-of-game-engine-games104-modern-game-engine-theory-and-practice)
- Robert Nystrom, [Game Programming Patterns](https://gameprogrammingpatterns.com/contents.html) (game loop, update method, state, component, event queue, service locator)
- GDQuest: [How AAA veterans structure Godot projects](https://www.gdquest.com/library/modular_game_architecture/); Godot: [Why isn't Godot an ECS-based engine?](https://godotengine.org/article/why-isnt-godot-ecs-based-game-engine/)
- Three.js: [forum: the right app architecture](https://discourse.threejs.org/t/how-to-build-the-right-threejs-app-architecture/69571); [ECS](https://dev.to/i_babkov/threejs-architecture-ecs-3fg2) and [MVC](https://dev.to/i_babkov/threejs-architecture-mvc-f9c) write-ups
- Event pitfalls: [Event systems in game architecture](https://abratabia.com/game-architecture/event-systems.php); [Event pitfalls and how to avoid them](https://dev.to/peholmst/event-pitfalls-and-how-to-avoid-them-4d31)
- Strangler fig: [Microsoft](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig); [AWS](https://docs.aws.amazon.com/prescriptive-guidance/latest/modernization-decomposing-monoliths/strangler-fig.html)
