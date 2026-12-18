# 0005. World's screen logic moves into the core (`core/screen.js`)

Status: Accepted (the product owner, 18 December 2026: "go on with T5.1 and T5.4")

## Context
After stage 4 every feature is a module, but the screen's logic is still in
`world.js` (an ordinary script, not type-checked): showing the 3D view and
stopping it, the note at the top, the prompts, the speed readout, where you
were, sitting. The features reach it through old global names (`worldSays`,
`worldShow`…), and `world.js` is about 720 lines (T5.1 wants about 300).

## Decision
The screen's logic becomes `core/screen.js`, a typed module of the core:
`game.screen.show`, `stop`, `showStats`, `seatChanged`, `prompts`, `place`,
`wasInside`, `keepPlace`, `takeNewest`, `newestSays`, `showNewest`,
`savedSays`, and its state `useNow`, `coming`, `comingFrom`. Features call
`game.screen.*`, `game.save`, `game.owned`, `game.feature(name)` and World's
own services through `game.app`, never the old global names (T5.4).
`world.js` keeps only what has to work before the game has loaded: the
Dashboard card, opening and closing World, building the screen's bare page
and its buttons (so the screen shows at once on a slow network), the note
(`worldSays`), the fade and loading `main.js`. The old names the tests and
the previews' screens read are stand-ins in `world-names.js` until T5.2.

Two exceptions, written here so they're not forgotten:
- Sunrise's own services outside World (`Server`, `currentUser`,
  `friendlyError`, `askYesNo`, Maker's blocks…) are still read directly by
  the features, typed in js/types/globals.d.ts: they're the app's, not
  World's; routing every one through `game.app` is left for later.
- The screen asks some features by name (Build: the mode and the hotbar;
  Things and Model Maker: the pictures for the 3D view; Island look: the
  look; Coins: loading; Home: going out and between rooms; Adventures:
  using a thing). That's the old screen's job carried over; a feature
  that's left out of main.js is skipped (a stand-in that does nothing).
  Stage 6 turns these into events the features listen to.

## Consequences
- Easier: the screen is type-checked; features depend on the core only, as
  the design says; `world.js` is small.
- Harder: the core grows by the screen (it was always going to: the design
  puts the screen in the core, "core/ui.js"); `core/screen.js` imports the
  3D view and walking (render/, people/: downward, allowed).
