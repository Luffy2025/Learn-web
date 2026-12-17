// Sunrise World: the entry (docs/WORLD-ARCHITECTURE.md → The layers, 6).
// The one place that lists every map and every feature: the core never
// imports them, and they never import each other. Adding a feature or a map
// is one line here (and its line in hello.html's import map).
// world.js (the Dashboard card, opening) loads this when World first opens.

import { createGame } from "./core/game.js";

// The maps (stage 2 of docs/design/WORLD_REDESIGN_TASKS.md)
export const MAPS = [];

// The features, in the order they open (stage 3 on). The parts still in the
// old screen files are added after these by world.js (worldOldFeatures).
export const FEATURES = [];

/**
 * Make the game, with every map and feature
 * @param {Parameters<typeof createGame>[0]} state World's state (core/compat.js's worldState)
 * @param {Parameters<typeof createGame>[1]} app Sunrise's services
 * @param {Parameters<typeof createGame>[2]} storage this device's choices (localStorage)
 */
export function startWorld(state, app, storage) {
  const game = createGame(state, app, storage);
  for (const feature of FEATURES) game.addFeature(feature);
  return game;
}
