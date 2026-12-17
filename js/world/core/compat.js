// Sunrise World's core: the old names (docs/WORLD-ARCHITECTURE.md → The core;
// docs/decisions/0004-migrate-a-piece-at-a-time.md).
//
// An ordinary script (not a module), loaded by hello.html just before
// world.js, so the old names work from the very first moment.
// World's state is one object, worldState. js/world/core/game.js reads and
// changes it as game.world, game.shown…; the old screen files (world.js,
// world-*.js) and the tests still use the old names, which point at the
// same state. The list shrinks as parts move into features; at the end only
// the names the tests use are left (docs/design/WORLD_REDESIGN_TASKS.md, T5.2).

var worldState = { world: null, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null, showingNewest: false };

(function () {
  const oldNames = {
    worldNow: "world", // { id, name, settings, chunks… }: the world that's open
    worldShown: "shown", // the 3D view (view.js showWorld)
    worldWalk: "me", // you, walking (walk.js startWalking)
    worldParts: "parts", // the modules: { avatar, walk, view, assetsBase }
    worldMode: "mode", // "play" or "build"
    worldBuilder: "builder", // Build mode (build.js startBuilding)
    worldOpening: "opening", // (World is opening: not again)
    worldCoins: "owned", // your coins and what you own (core/owned.js)
    worldStopKeepChunks: "showingNewest", // (what comes next is the newest from the server: don't keep this device's pieces)
  };
  for (const [old, key] of Object.entries(oldNames)) {
    Object.defineProperty(window, old, {
      get: () => worldState[key],
      set: (value) => (worldState[key] = value),
      configurable: false, // (so a `let worldNow` in an old file is an error, not a second copy)
      enumerable: true,
    });
  }
  // (things that moved into a feature, by their old names: read only, for the tests)
  const inFeatures = {
    worldPet: ["pets", "pet"], // your pet (features/pets)
    worldApplyLook: ["island-look", "apply"], // the island's look again (features/island-look)
    worldLookTimer: ["island-look", "timer"], // its minute timer
    worldAdventure: ["adventures", "adventure"], // the rules at work (features/adventures)
    worldTogether: ["together", "others"], // everyone else here (features/together)
    worldPeopleNow: ["together", "people"], // who's here
    worldChannel: ["together", "channel"], // the island's live channel
  };
  for (const [old, [feature, key]] of Object.entries(inFeatures)) {
    Object.defineProperty(window, old, {
      get: () => {
        // @ts-ignore (world.js's worldGame: an ordinary script's name, made when World opens)
        const game = typeof worldGame !== "undefined" ? worldGame : null;
        const f = game && game.feature(feature);
        return f ? f[key] : null;
      },
      configurable: false,
      enumerable: true,
    });
  }
})();
