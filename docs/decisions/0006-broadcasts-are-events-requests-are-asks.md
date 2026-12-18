# 0006. News is the lifecycle or an event; requests are asks; render keeps its catalogue

Status: Accepted (the product owner: "go on with stage 6", 18 December 2026; the stage 6 PRD and its reviews)

## Context
After stage 5 features still told each other news by name (`game.ask`: the
screen told Build the mode, Build told Adventures, Coins and Home; Coins
told Build to redraw its tray; Together set Build's button) and Build set
other features' buttons. render/view.js imports modelmaker.js (Model
Maker's) and the files that draw world things (actors, animals, linked,
kits, home).

## Decision
- **News** is told by the core's lifecycle (open, close, mode: in order) or
  by an event (core/events.js: each event in a catalogue with its data;
  emitted now, in the order listeners were added, each caught; no queue;
  `game.trace` logs them). No listener depends on another's order; where
  order matters, the lifecycle does it. A state event has a value to read,
  so a feature that opens late reads it.
- **Requests** are `game.ask(name).method()`: methods of a feature's export
  only (no values), so a feature left out is skipped safely.
- **Buttons**: each feature's buttons show by their `when(game)`, checked
  again by the core when the mode changes or a map opens (`ui.refresh`).
- **Render's catalogue**: actors.js, animals.js, linked.js, kits.js and
  home.js say how things in the world are drawn: they're render's, not
  features' (a feature adds things to the catalogue in render, as before).
  Model Maker's models come into the view already built
  (`options.customModel`), so modelmaker.js is Model Maker's.

## Consequences
- Easier: a new feature hears news without editing another; a feature can
  be left out; the asks are the features' exports.
- Harder: a new kind of world thing still means editing render's catalogue
  (a registry was rejected: view.js uses those files in about ten ways, and
  registering at setup would load the 3D part on every page).
