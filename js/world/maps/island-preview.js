// Sunrise World's map: the new island preview, an island from the island
// maker (land/island.js) to walk round and check before it's what new people
// get. Like the Nature preview, nothing is saved. ⋮ → Island report: its
// seed, numbers, checks and maps. Its rules:
// docs/SUNRISE_MY_LAND_GENERATION_RULES.md.
import { makePersonalLand } from "../land/terrain.js";
import { homePieces, starter } from "../land/starter.js";
import { lanternHome } from "../land/lantern-garden.js";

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
  key: (game) => String(game.mapOptions.seed) + ":" + (game.mapOptions.template || "meadow"),
  // (the world for a seed: the starter island's pieces, in look B; Lantern Cove in its own (look B's light, its own grass:
  // docs/design/lantern-cove/section-02/brief.md); and its house square with the cottage's front garden laid round it (section 05))
  // (Lantern Cove's preview: its own id, so it never takes up where the other preview left you)
  world: (template) => ({ id: template === "lantern" ? "isle-try-lantern" : "isle-try", name: template === "lantern" ? "Lantern Cove preview" : "New island preview", settings: { theme: template === "lantern" ? "lantern" : "preset_b" }, chunks: (template === "lantern" ? lanternHome(starter()) : starter()).map((c) => ({ cx: c.cx, cz: c.cz, data: c.data })), owner: null, visitors: "nobody" }),
  // (where you arrive the first time (no spot kept from before): Lantern Cove's garden has its fountain on the usual spot,
  // so on the path south of it, facing the cottage)
  start: (game) => (game.mapOptions.template === "lantern" ? { x: 0, z: 7, face: 0 } : null),
  async land(game) {
    const seed = game.mapOptions.seed;
    const { planIsland } = await import("../land/island.js"); // (loaded only when needed: it's big)
    // (which template: the gentle meadow (a new island each seed), or a preset like Lantern Cove (docs/design/lantern-cove/README.md))
    return makePersonalLand(homePieces(), seed, null, game.world.chunks, planIsland(seed, game.mapOptions.template || "meadow", null));
  },
};
