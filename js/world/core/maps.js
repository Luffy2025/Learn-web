// Sunrise World's core: the map manager (docs/WORLD-ARCHITECTURE.md → Maps).
// A map is a description (js/world/maps/*.js): plain settings and how its
// land is made. Which map is open, whose world it is and as whom you're there
// (game.map, game.session, game.canBuild) are set here, nowhere else: no
// flags on the world. game.go(id) is the one way from one place to another.

/**
 * @param {any} game the game (core/game.js)
 * @param {any[]} list the maps (main.js MAPS)
 * @param {{ fade?: (on: boolean) => any, stop?: () => any, show?: () => any, say?: (words: string) => any, newest?: () => any, newestSays?: () => any }} [hooks]
 *   what the screen does (world.js and core/screen.js): darken, stop what's shown, show, a busy note, take the newest from the server and say so
 */
export function createMaps(game, list, hooks) {
  const h = hooks || {};
  const byId = new Map();
  for (const m of list) {
    if (!m || !m.id) throw new Error("A World map needs an id");
    if (byId.has(m.id)) throw new Error("Two World maps called " + m.id);
    byId.set(m.id, m);
  }
  const lands = new Map(); // (each map's land, kept while it's the same: slot → { key, land })
  const maps = {
    get ids() {
      return [...byId.keys()];
    },
    get(id) {
      const m = byId.get(id);
      if (!m) throw new Error("No World map called " + id);
      return m;
    },
    // Be on a map now (opening World, visiting, or a step of go): which map,
    // and if given, whose world and as whom ("own", "visiting", "preview")
    enter(id, options) {
      const o = options || {};
      const m = maps.get(id);
      if (o.world) game.world = o.world;
      game.map = m;
      if (o.session) {
        game.session = o.session;
        game.canBuild = o.canBuild !== undefined ? Boolean(o.canBuild) : o.session === "own";
      }
      game.mapOptions = Object.freeze(Object.assign({}, o.options));
      return m;
    },
    // A map's land as it was last made, if it's still right for now (or null): your
    // island's land while you're in your home (its plan: ⋮ → Island report)
    keptLand(id) {
      const m = maps.get(id);
      const kept = lands.get(m.slot || m.id);
      return kept && game.world && kept.key === m.id + ":" + (m.key ? m.key(game) : "") ? kept.land : null;
    },
    // The open map's land (plain data from land/), made once and kept while it's the same
    async land() {
      const m = game.map;
      if (!m || !m.land) return null;
      const slot = m.slot || m.id;
      const key = m.id + ":" + (m.key ? m.key(game) : "");
      const kept = lands.get(slot);
      if (kept && kept.key === key) return kept.land;
      const land = await m.land(game);
      lands.set(slot, { key, land });
      return land;
    },
    // Go to a map: darken, save, stop what's shown (features close), be on the
    // new map, show it, light again. One at a time (game.opening). Saving
    // comes first, while the view still has the changes to save. A save that
    // clashed, staying in the same world (no options.world), takes the newest
    // from the server (h.newest), never a second show, and says so if it got it.
    // If the caller's own step fails: options.failed(problem) while it's still
    // dark and still opening (it puts back where you were), else it throws.
    // → true if it went
    async go(id, options) {
      const o = options || {};
      maps.get(id);
      if (game.opening) return false;
      game.opening = true;
      const fade = o.fade !== false && h.fade;
      try {
        if (fade) await h.fade(true);
        const saved = await game.save.now();
        if (h.stop) h.stop();
        const fresh = saved.clash && !o.world && h.newest ? await h.newest() : false;
        if (o.before) {
          try {
            await o.before();
          } catch (problem) {
            if (!o.failed) throw problem;
            await o.failed(problem);
            if (fresh && h.newestSays) h.newestSays(); // (where you were is shown again: the newest, say so)
            return false;
          }
        }
        maps.enter(id, o);
        if (o.say && h.say) h.say(o.say);
        if (h.show) await h.show();
        if (fresh && h.newestSays) h.newestSays();
        return true;
      } finally {
        game.opening = false;
        if (fade) h.fade(false);
      }
    },
  };
  return maps;
}
