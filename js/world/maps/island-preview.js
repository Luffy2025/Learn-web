// Sunrise World's map: the new island preview, an island from the island
// maker (land/island.js) to walk round and check before it's what new people
// get. Like the Nature preview, nothing is saved. ⋮ → Island report: its
// seed, numbers, checks and maps. Its rules:
// docs/SUNRISE_MY_LAND_GENERATION_RULES.md.
import { makePersonalLand } from "../land/terrain.js";
import { homePieces, starter } from "../land/starter.js";

export default {
  id: "islandPreview",
  title: "New island preview",
  rules: "docs/SUNRISE_MY_LAND_GENERATION_RULES.md",
  look: "myLand",
  preview: true,
  saved: false,
  build: true,
  people: "none",
  slot: "land",
  key: (game) => String(game.mapOptions.seed),
  // (the world for a seed: the starter island's pieces, in look B)
  world: () => ({ id: "isle-try", name: "New island preview", settings: { theme: "preset_b" }, chunks: starter().map((c) => ({ cx: c.cx, cz: c.cz, data: c.data })), owner: null, visitors: "nobody" }),
  async land(game) {
    const seed = game.mapOptions.seed;
    const { planIsland } = await import("../land/island.js"); // (loaded only when needed: it's big)
    return makePersonalLand(homePieces(), seed, null, game.world.chunks, planIsland(seed, "meadow", null));
  },
};
