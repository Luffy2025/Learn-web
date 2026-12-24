// Sunrise World's core: this device's choices (docs/WORLD-ARCHITECTURE.md →
// Saved data). Kept in the browser (localStorage) under the same names as
// always, so nobody loses their choices. Only the names below: a name that
// isn't here is an error (a misspelt name would quietly read nothing).
// Features ask through game.device: game.device.get("hotbar").
// The quality and distance rules are here too (game.device.quality(), distance()).
// (render/engine3d.js reads its three test switches, steady, clouds and effects, itself:
// render is below the core and can't reach game.device; their names are listed here.)

export const DEVICE_KEYS = Object.freeze({
  // the core's
  quality: "sunrise-world-quality", // low · medium · high (none: worked out from the device)
  distance: "sunrise-world-distance", // near · normal · far
  camera: "sunrise-world-camera", // where the camera was, for each place (JSON)
  follow: "sunrise-world-follow", // "off": the camera stays where you put it
  stats: "sunrise-world-stats", // "on": show the speed
  // render's (engine3d.js)
  steady: "sunrise-world-steady",
  clouds: "sunrise-world-clouds",
  effects: "sunrise-world-effects",
  // features'
  preset: "sunrise-world-preset", // island-look: colour and light
  hideToGet: "sunrise-world-hide-to-get", // build: "on": things earned by play you haven't got left out of the tray (decision 0012)
  hotbar: "sunrise-world-hotbar", // build (JSON)
  quests: "sunrise-world-quests", // coins: the quest list open or closed
  animalSounds: "sunrise-world-animal-sounds", // garden: "off": the ranch's animals make no sound
  isleTrySeed: "sunrise-isle-try-seed", // maps: the island preview
});
// (names with something after them, like a room's comfort: "comfort", "16")
export const DEVICE_PREFIXES = Object.freeze({
  comfort: "sunrise-world-comfort-", // home
});

/** @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void }} storage */
/**
 * @param {{ getItem: (k: string) => string | null, setItem: (k: string, v: string) => void, removeItem: (k: string) => void }} storage
 * @param {(query: string) => { matches: boolean }} [media] how the device's screen is asked about (window.matchMedia)
 */
export function createDevice(storage, media) {
  const keyOf = function (name, more) {
    if (more !== undefined) {
      if (!DEVICE_PREFIXES[name]) throw new Error("World's device choices have no " + JSON.stringify(name) + " with more after it (js/world/core/settings.js)");
      return DEVICE_PREFIXES[name] + more;
    }
    if (!DEVICE_KEYS[name]) throw new Error("World's device choices have no " + JSON.stringify(name) + " (js/world/core/settings.js)");
    return DEVICE_KEYS[name];
  };
  return {
    /** @param {string} name @param {string} [more] */
    get: (name, more) => storage.getItem(keyOf(name, more)),
    /** @param {string} name @param {string} value @param {string} [more] */
    set: (name, value, more) => storage.setItem(keyOf(name, more), String(value)),
    /** @param {string} name @param {string} [more] */
    remove: (name, more) => storage.removeItem(keyOf(name, more)),
    // (choices kept as JSON: anything that can't be read counts as none)
    /** @param {string} name @param {any} [none] @param {string} [more] */
    getJSON(name, none, more) {
      try {
        const value = JSON.parse(storage.getItem(keyOf(name, more)) || "null");
        return value === null ? none : value;
      } catch (problem) {
        return none;
      }
    },
    /** @param {string} name @param {any} value @param {string} [more] */
    setJSON: (name, value, more) => storage.setItem(keyOf(name, more), JSON.stringify(value)),
    // Picture quality: as chosen, or worked out from the device (phones: low,
    // so it stays smooth; big tablets: a little lighter; computers: the best)
    quality() {
      const saved = storage.getItem(DEVICE_KEYS.quality);
      if (saved === "low" || saved === "medium" || saved === "high") return saved;
      const m = media || (globalThis.matchMedia ? (/** @type {string} */ q) => globalThis.matchMedia(q) : null);
      if (!m) return "high";
      if (m("(pointer: coarse) and (max-width: 1023px), (pointer: coarse) and (max-height: 560px)").matches) return "low";
      return m("(pointer: coarse)").matches ? "medium" : "high";
    },
    // How far you see (pieces of 16 tiles each way): by picture quality, nearer or further
    distance() {
      const base = /** @type {any} */ ({ low: 3, medium: 4, high: 5 })[this.quality()] || 4;
      const pick = storage.getItem(DEVICE_KEYS.distance);
      return pick === "near" ? base - 1 : pick === "far" ? Math.min(8, base + 2) : base;
    },
  };
}

// A feature's own part of the world's saved settings (game.settings.of(name)):
// only the keys the feature says it owns (its `owns` list), so two features
// never write the same one. Saved through the server with the world.
/**
 * @param {any} game the game (core/game.js)
 * @param {any} server Sunrise's server (saveWorld)
 * @param {(name: string) => any} featureOf a feature by its name
 */
export function createWorldSettings(game, server, featureOf) {
  return {
    of(name) {
      const f = featureOf(name);
      const owns = (f && f.owns) || [];
      const mine = (/** @type {string} */ key) => {
        if (!owns.includes(key)) throw new Error("World feature " + name + " doesn't own the setting " + JSON.stringify(key) + " (its owns list)");
      };
      return {
        get(/** @type {string} */ key) {
          mine(key);
          return ((game.world && game.world.settings) || {})[key];
        },
        // (saved with the world; the world's other settings kept)
        async set(/** @type {string} */ key, /** @type {any} */ value) {
          mine(key);
          game.world.settings = Object.assign({}, game.world.settings, { [key]: value });
          await server.saveWorld(game.world.id, { settings: game.world.settings });
        },
        // (several of its keys, saved together: one save)
        async setMany(/** @type {Record<string, any>} */ values) {
          for (const key of Object.keys(values)) mine(key);
          game.world.settings = Object.assign({}, game.world.settings, values);
          await server.saveWorld(game.world.id, { settings: game.world.settings });
        },
      };
    },
  };
}
