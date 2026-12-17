// Sunrise World's map: My Land, your own island (yours, or a friend's when
// visiting). Its rules: docs/SUNRISE_MY_LAND_GENERATION_RULES.md.
import { makePersonalLand, seedOf } from "../land/terrain.js";
import { homePieces, oldPieces, starter, upgrade } from "../land/starter.js";

export default {
  id: "myLand",
  title: "Your island",
  rules: "docs/SUNRISE_MY_LAND_GENERATION_RULES.md",
  look: "myLand",
  saved: true, // (changes are saved)
  build: true, // (you, and visitors who are builders)
  people: "visitors", // (who else can be here)
  slot: "land", // (its land is kept with the previews', as it always was: one at a time)
  key: (game) => {
    const w = game.world;
    const isle = w.settings && w.settings.isle;
    return w.id + (isle ? ":" + isle.t + ":" + isle.v : "");
  },
  // (an island from the island maker if the world was made with it (settings.isle), else the old way)
  async land(game) {
    const w = game.world;
    const isle = w.settings && w.settings.isle;
    if (isle) {
      const { planIsland } = await import("../land/island.js"); // (loaded only when needed: it's big)
      return makePersonalLand(homePieces(), seedOf(w.id), null, w.chunks, planIsland(seedOf(w.id), isle.t, isle.v));
    }
    return makePersonalLand(homePieces(), seedOf(w.id), oldPieces(), w.chunks);
  },
  starter, // (a new world's pieces: the starter island)
  upgrade, // (a world saved before the big world: its causeways, once)
};
