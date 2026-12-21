// Sunrise World: the entry (docs/WORLD-ARCHITECTURE.md → The layers, 6).
// The one place that lists every map and every feature: the core never
// imports them, and they never import each other. Adding a feature or a map
// is one line here (and its line in hello.html's import map).
// world.js (the Dashboard card, opening) loads this when World first opens.

import { createGame } from "./core/game.js";
import myLand from "./maps/my-land.js";
import home from "./maps/home.js";
import bigWorld from "./maps/big-world.js";
import naturePreview from "./maps/nature-preview.js";
import islandPreview from "./maps/island-preview.js";
import explorePreview from "./maps/explore-preview.js";
import pets from "./features/pets/index.js";
import photo from "./features/photo/index.js";
import vehicles from "./features/vehicles/index.js";
import islandLook from "./features/island-look/index.js";
import look from "./features/look/index.js";
import map from "./features/map/index.js";
import coins from "./features/coins/index.js";
import things from "./features/things/index.js";
import modelMaker from "./features/model-maker/index.js";
import adventures from "./features/adventures/index.js";
import homeFeature from "./features/home/index.js";
import together from "./features/together/index.js";
import garden from "./features/garden/index.js";
import build from "./features/build/index.js";
import previews from "./features/previews/index.js";

// The maps (docs/WORLD-ARCHITECTURE.md → Maps)
export const MAPS = [myLand, home, bigWorld, naturePreview, islandPreview, explorePreview];

// The features, in the order they open. The parts still in the old screen
// files: none left (stage 4).
// (in the order they opened before they were features: island look, your pet,
// adventures and everyone else here first; the rest after)
export const FEATURES = [islandLook, pets, adventures, together, look, map, coins, things, modelMaker, homeFeature, photo, vehicles, garden, build, previews];

/**
 * Make the game, with every map and feature
 * @param {Parameters<typeof createGame>[0]} state World's state (core/compat.js's worldState)
 * @param {Parameters<typeof createGame>[1]} app Sunrise's services
 * @param {Parameters<typeof createGame>[2]} storage this device's choices (localStorage)
 */
export function startWorld(state, app, storage) {
  const game = createGame(state, app, storage, MAPS);
  for (const feature of FEATURES) game.addFeature(feature);
  return game;
}
