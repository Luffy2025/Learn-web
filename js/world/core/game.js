// Sunrise World's core: the game (docs/WORLD-ARCHITECTURE.md → The game object).
// The one thing every part of World can count on: what's open (game.world,
// game.map), you (game.me), the 3D view (game.shown), the mode, events, and
// Sunrise's services (game.app). It grows a task at a time
// (docs/design/WORLD_REDESIGN_TASKS.md); for now it holds World's state,
// shared with the old screen files through core/compat.js.

import { createEvents } from "./events.js";
import { createDevice, createWorldSettings } from "./settings.js";
import { createOwned } from "./owned.js";
import { createUI } from "./ui.js";
import { createSave } from "./save.js";
import { createMaps } from "./maps.js";
import { createChoices } from "./choices.js";
import { createScreen } from "./screen.js";

/**
 * @typedef {{ world: any, shown: any, me: any, parts: any, mode: string, builder: any, opening: boolean, owned: any, showingNewest: boolean }} WorldState
 * @param {WorldState} state World's state (compat.js's worldState: the old names point at it too)
 * @param {object} [app] Sunrise's services World uses (Server, showMenu, iconElement, friendlyError…)
 * @param {Parameters<typeof createDevice>[0]} [storage] where this device's choices are kept (the browser's localStorage)
 * @param {any[]} [mapList] the maps (main.js MAPS: the core never imports them)
 */
// (what game.ask gives for a feature that isn't there: every method does nothing)
const NONE = new Proxy({}, { get: (target, key) => (key === "then" ? undefined : () => undefined) });

export function createGame(state, app, storage, mapList) {
  const events = createEvents();
  const features = []; // every feature, in main.js's order
  let opened = []; // the ones open now
  let here = false; // a map is open and you're there (between open and close)
  const tickTimes = {}; // ms each open feature's tick took, last frame (Show speed)
  const say = (what, f, problem) => console.error("World feature " + f.name + " (" + what + "):", problem);
  // (each feature gets the game with its own on(): its listeners carry its name, so they go when it closes;
  // frozen, so a feature writing game.something fails loudly instead of changing only its own copy)
  const own = new Map(); // feature → its game
  const gameOf = (f) => {
    if (!own.has(f)) own.set(f, Object.freeze(Object.create(game, { on: { value: (event, fn) => events.on(event, fn, f.name) } })));
    return own.get(f);
  };
  /** @param {keyof WorldState} key */
  const shared = (key) => ({
    get: () => state[key],
    set: (value) => {
      /** @type {any} */ (state)[key] = value;
    },
    enumerable: true,
  });
  const game = Object.defineProperties(
    {
      app: app || {},
      /** @type {any} */ map: null, // the map description that's open (core/maps.js)
      /** @type {string | null} */ session: null, // as whom you're here: "own", "visiting" or "preview"
      canBuild: false, // you may build here (yours, or a friend made you a builder, or a preview)
      /** @type {any} */ mapOptions: {}, // the open map's own choices (the island preview's seed)
      /** @type {any} */ arriveAt: null, // where you'll stand when the next map shows ({ x, z, face }, the scene): a development link
      device: createDevice(storage || globalThis.localStorage), // this device's choices
      // your coins and what you own (decision 0012: things earned by play, their marks from the registry through the page's
      // module loader, never a static import)
      owned: createOwned(state, /** @type {any} */ (app || {}).Server, {
        emit: (name, detail) => events.emit(name, detail),
        marks: async () => ((app || {}).module ? (await (await app.module("render/assets.js")).loadRegistry(state.parts && state.parts.assetsBase)).items : []),
      }),
      ui: createUI(globalThis.document, /** @type {any} */ (app || {}).iconElement), // the screen's slots
      events,
      on: events.on,
      emit: events.emit,
      tickTimes,

      // ----- The lifecycle (WORLD-ARCHITECTURE.md → The lifecycle) -----
      // A feature: { name, maps?, when?, setup?, open?, close?, tick?, mode? }
      addFeature(feature) {
        if (!feature || !feature.name) throw new Error("A World feature needs a name");
        if (features.some((f) => f.name === feature.name)) throw new Error("Two World features called " + feature.name);
        features.push(feature);
        if (feature.setup) feature.setup(gameOf(feature));
      },
      get features() {
        return features.map((f) => f.name);
      },
      // A feature by its name (or null): what it shows of itself, for the old names (compat.js)
      feature(name) {
        return features.find((f) => f.name === name) || null;
      },
      // Ask another feature for something: the feature, or a stand-in that does nothing
      // (and gives undefined) if it isn't in main.js's list, so leaving a feature out
      // never breaks another. Features talk to each other this way until stage 6 makes
      // these events (docs/decisions/0005-the-screen-in-the-core.md).
      ask(name) {
        return features.find((f) => f.name === name) || NONE;
      },
      get openFeatures() {
        return opened.map((f) => f.name);
      },
      // A map is about to load (core/screen.js): a feature with a `prepare(game, assetsBase, map)` starts its own reading
      // now, alongside it. `map` null: World was just tapped, the map not known yet. A problem here never stops the map
      prepare(assetsBase, map) {
        for (const f of features) {
          if (!f.prepare || (map && f.maps && !f.maps.includes(map.id))) continue;
          try {
            f.prepare(gameOf(f), assetsBase, map || null);
          } catch (problem) {
            say("prepare", f, problem);
          }
        }
      },
      // A map has opened and you're there: open the features that work here, in order
      open() {
        if (opened.length) game.close();
        const mapId = game.map && game.map.id;
        for (const f of features) {
          if (f.maps && !(mapId && f.maps.includes(mapId))) continue; // (only on its maps)
          if (f.when && !f.when(gameOf(f))) continue;
          opened.push(f);
          try {
            const started = f.open && f.open(gameOf(f));
            if (started && typeof started.catch === "function") started.catch((problem) => say("open", f, problem));
          } catch (problem) {
            say("open", f, problem);
          }
        }
        here = true;
        events.emit("map:opened", { map: game.map });
      },
      // The map is going: close them, last opened first; their listeners go too
      close() {
        if (here) events.emit("map:closing", { map: game.map });
        here = false;
        for (const f of opened.slice().reverse()) {
          try {
            if (f.close) f.close(gameOf(f));
          } catch (problem) {
            say("close", f, problem);
          }
          events.offOwner(f.name);
        }
        opened = [];
      },
      // Each frame: each open feature's tick, timed
      tick(dt, t) {
        for (const f of opened) {
          if (!f.tick) continue;
          const started = globalThis.performance ? performance.now() : Date.now();
          try {
            f.tick(gameOf(f), dt, t);
          } catch (problem) {
            say("tick", f, problem);
          }
          tickTimes[f.name] = (globalThis.performance ? performance.now() : Date.now()) - started;
        }
      },
      // The 3D view's frames run the ticks (once for each view)
      watchFrames(view) {
        view.onTick((t, dt) => game.tick(dt || 0, t));
      },
      // Play ⇄ Build: tell the open features (only when it changes)
      setMode(mode) {
        if (state.mode === mode) return;
        state.mode = mode;
        for (const f of opened) {
          try {
            if (f.mode) f.mode(gameOf(f), mode);
          } catch (problem) {
            say("mode", f, problem);
          }
        }
        events.emit("mode:changed", { mode });
        game.redraw();
      },
      // The screen as it should look now (a map shown, World stopped, the mode changed):
      // the screen's shared parts, then each feature's own (its redraw: open or not,
      // as the old screen did), then every button's when (decision 0006)
      redraw() {
        if (/** @type {any} */ (game).screen) /** @type {any} */ (game).screen.page();
        for (const f of features) {
          if (!f.redraw) continue;
          try {
            f.redraw(gameOf(f));
          } catch (problem) {
            say("redraw", f, problem);
          }
        }
        game.ui.refresh(game);
      },
    },
    {
      world: shared("world"), // the world that's open (was worldNow)
      shown: shared("shown"), // the 3D view (was worldShown)
      me: shared("me"), // you, walking (was worldWalk)
      parts: shared("parts"), // the 3D modules (was worldParts)
      mode: shared("mode"), // "play" or "build" (was worldMode)
      builder: shared("builder"), // Build mode while it's on (was worldBuilder)
      opening: shared("opening"), // World is opening (was worldOpening)
      coinData: shared("owned"), // your coins and what you own, as the server said: { coins, owned, shop, board } (was worldCoins; the rules: game.owned)
      showingNewest: shared("showingNewest"), // what's shown next is the newest from the server (was worldStopKeepChunks)
    },
  );
  const a = /** @type {any} */ (app || {});
  /** @type {any} */ (game).save = createSave(game, a.Server, { status: a.savedSays, problem: a.problemSays, friendly: a.friendlyError, clash: a.showNewest }); // saving the pieces that changed
  /** @type {any} */ (game).screen = createScreen(game); // the screen: showing and stopping, where you were, the Sit and Use buttons (decision 0005)
  /** @type {any} */ (game).choices = createChoices(game); // the core's own ⋮ items: camera, quality, how far you see, speed, credits
  /** @type {any} */ (game).settings = createWorldSettings(game, a.Server, (name) => game.feature(name)); // each feature's part of the world's settings
  /** @type {any} */ (game).maps = createMaps(game, mapList || [], { fade: a.fade, stop: a.stop, show: a.show, say: a.busy, newest: a.takeNewest, newestSays: a.newestSays }); // the maps (core/maps.js)
  /** @type {any} */ (game).go = (/** @type {string} */ id, /** @type {any} */ options) => /** @type {any} */ (game).maps.go(id, options); // go to a map
  return game;
}
