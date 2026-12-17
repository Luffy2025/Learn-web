// Sunrise World's map: the Nature preview (docs/SUNRISE_NATURE_ART.md,
// section 17): a little place laid out by hand, to walk round and try things
// in. Build works; nothing is saved: the same fresh place each time. In My
// Land's own look, B. Its rules: docs/SUNRISE_NATURE_RENDERING.md.
import { makeBenchLand } from "../land/terrain.js";

export default {
  id: "naturePreview",
  title: "Nature preview",
  rules: "docs/SUNRISE_NATURE_RENDERING.md",
  look: "myLand",
  preview: true, // (try things out: nothing saved, nobody else)
  saved: false,
  build: true,
  people: "none",
  world: () => ({ id: "bench", name: "Nature preview", settings: { theme: "preset_b" }, chunks: [], owner: null, visitors: "nobody" }),
  async land() {
    return makeBenchLand();
  },
};
