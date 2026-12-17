// Sunrise World's core: this device's choices (docs/WORLD-ARCHITECTURE.md →
// Saved data). Kept in the browser (localStorage) under the same names as
// always, so nobody loses their choices. Only the names below: a name that
// isn't here is an error (a misspelt name would quietly read nothing).
// Features ask through game.device: game.device.get("hotbar").
// (The quality and distance rules move here in T4.5, with their menu items.)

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
  hotbar: "sunrise-world-hotbar", // build (JSON)
  quests: "sunrise-world-quests", // coins: the quest list open or closed
  isleTrySeed: "sunrise-isle-try-seed", // maps: the island preview
});
// (names with something after them, like a room's comfort: "comfort", "16")
export const DEVICE_PREFIXES = Object.freeze({
  comfort: "sunrise-world-comfort-", // home
});

/** @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void }} storage */
export function createDevice(storage) {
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
  };
}
