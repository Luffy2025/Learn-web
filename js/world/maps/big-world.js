// Sunrise World's map: the big world, the same for everyone (one seed), to
// explore and meet people in, not to change. Since 18 December 2026 it's the
// product owner's Sunrise World Map (land/explore.js), 4096 × 3072 m, being
// built a stage at a time: docs/design/EXPLORE_WORLD_PRD.md. Its land's rules:
// docs/SUNRISE_MY_LAND_GENERATION_RULES.md (the product owner: they're for the
// Explore world too).
import { makeLand, seedOf, BIG_WORLD_SEED } from "../land/terrain.js";

export const BIG_KM = 4; // (4 × 3 km: the land round the layout fills out its 4 km)

export default {
  id: "bigWorld",
  title: "Sunrise World",
  rules: "docs/design/EXPLORE_WORLD_PRD.md",
  look: "bigWorld",
  big: true, // (open land you travel round: Explore takes you home from here)
  readOnly: true,
  saved: false,
  build: false,
  people: "near", // (everyone near you)
  world: () => ({ id: "big", name: "Sunrise World", settings: { theme: "preset_b" }, chunks: [], owner: null, visitors: "everyone" }),
  // (isle: its layout, for ⋮ → Island report, the way the preview carries it)
  async land() {
    const { makeExplore } = await import("../land/explore.js"); // (loaded only when needed: it's big)
    const isle = makeExplore();
    return Object.assign(makeLand(seedOf(BIG_WORLD_SEED), null, BIG_KM, { big: true, isle }), { isle });
  },
};
