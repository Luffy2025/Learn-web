// Sunrise World's map: the big world, the same for everyone (one seed), to
// explore and meet people in, not to change. Its rules:
// docs/SUNRISE_NATURE_GENERATION.md.
import { makeLand, seedOf, BIG_WORLD_SEED } from "../land/terrain.js";

export const BIG_KM = 1; // (1 × 1 km: towns, forests, rivers, gardens; it can grow when it needs to)

export default {
  id: "bigWorld",
  title: "Sunrise World",
  rules: "docs/SUNRISE_NATURE_GENERATION.md",
  look: "bigWorld",
  big: true, // (open land you travel round: Explore takes you home from here)
  readOnly: true,
  saved: false,
  build: false,
  people: "near", // (everyone near you)
  world: () => ({ id: "big", name: "Sunrise World", settings: {}, chunks: [], owner: null, visitors: "everyone" }),
  async land() {
    return makeLand(seedOf(BIG_WORLD_SEED), null, BIG_KM, { big: true });
  },
};
