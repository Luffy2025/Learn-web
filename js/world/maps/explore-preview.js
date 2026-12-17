// Sunrise World's map: the new Explore world's preview, laid out by hand
// from the product owner's picture (land/explore.js), 4 × 3 km: like the big
// world (look only, nothing saved), just you. Its rules:
// docs/design/EXPLORE_WORLD_PRD.md.
import { makeLand, seedOf, BIG_WORLD_SEED } from "../land/terrain.js";

export default {
  id: "explorePreview",
  title: "New Explore world (preview)",
  rules: "docs/design/EXPLORE_WORLD_PRD.md",
  look: "myLand",
  preview: true,
  big: true,
  readOnly: true,
  saved: false,
  build: false,
  people: "none",
  slot: "land",
  world: () => ({ id: "explore-try", name: "New Explore world (preview)", settings: { theme: "preset_b" }, chunks: [], owner: null, visitors: "everyone" }),
  // (isle: its layout, for ⋮ → Island report, the way an island-maker land carries its plan)
  async land() {
    const { makeExplore } = await import("../land/explore.js"); // (loaded only when needed: it's big)
    const isle = makeExplore();
    return Object.assign(makeLand(seedOf(BIG_WORLD_SEED), null, 4, { big: true, isle }), { isle });
  },
};
