// The land comes out the same: fingerprints of every land maker and seeded
// random list, taken when they were proved unchanged by stage 1 (T1.2).
// A change here changes everyone's island and the shared world: only on
// purpose, with the product owner's yes (then: node tests/node/world-land.mjs --show,
// and copy the new numbers in). Stage 2 moves these files into land/ (T2.1, T2.2): the paths follow.
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const W = resolve(dirname(fileURLToPath(import.meta.url)), "../../js/world");
const load = (name) => import(pathToFileURL(resolve(W, name)).href);
const SAME = {
  islands: "64de099e27e743df",
  bigWorld: "4c62cf588ec37794",
  myLand: "9496e4062570c11b",
  myLandIsle: "e8974bc11f4c7dff",
  bench: "8780c4d349434731",
  explore: "07342d0274ca5115",
  exploreLand: "d2ca0f9198ae2e78",
  seeded: "4c9ec0deddfd3319",
  random: "3307b3c36c517487",
};
const h = (v) => createHash("sha256").update(JSON.stringify(v, (k, x) => (ArrayBuffer.isView(x) ? Array.from(x) : typeof x === "function" ? undefined : x))).digest("hex").slice(0, 16);
const [island, terrain, explore, R] = await Promise.all([load("island.js"), load("terrain.js"), load("explore.js"), load("util/random.js")]);
const out = {};
const plans = [];
for (let s = 1; s <= 20; s++) plans.push(island.fingerprint(island.planIsland(s))); // (20 islands from the island maker)
out.islands = h(plans);
const sample = (land, from, to, step) => {
  const a = [];
  for (let cx = from; cx < to; cx += step)
    for (let cz = from; cz < to; cz += step) {
      const c = land.chunk(cx, cz);
      a.push(c && c.data, land.corners && land.corners(cx, cz), land.biome && land.biome(cx, cz));
    }
  for (let i = from * 16; i < to * 16; i += step * 16 + 3) for (let j = from * 16; j < to * 16; j += step * 16 + 5) a.push(land.height(i, j));
  return a;
};
out.bigWorld = h(sample(terrain.makeLand(terrain.seedOf("sunrise-big-world"), null, 1, { big: true }), -30, 30, 7));
out.myLand = h(sample(terrain.makePersonalLand(new Map(), terrain.seedOf("w-123"), null, []), -3, 5, 1));
out.myLandIsle = h(sample(terrain.makePersonalLand(new Map(), 77, null, [], island.planIsland(77)), -3, 5, 1));
out.bench = h(sample(terrain.makeBenchLand(), -8, 8, 2));
const ex = explore.makeExplore();
out.explore = h(explore.checkExplore(ex, explore.makeExplore).numbers);
out.exploreLand = h(sample(terrain.makeLand(terrain.seedOf("sunrise-big-world"), null, 4, { big: true, isle: ex }), -60, 60, 13));
const seq = (r, n) => Array.from({ length: n }, () => r());
out.seeded = h([seq(R.seeded(0), 500), seq(R.seeded(7), 500), seq(R.seeded(20270207), 500), seq(R.seeded(-5.5), 50)]);
out.random = h([seq(R.randomFrom(0), 500), seq(R.randomFrom(123456789), 500), R.mix(5, 9), R.noiseFrom(3)(1.3, 2.7, 10, 4, 0.5)]);

if (process.argv.includes("--show")) console.log(JSON.stringify(out, null, 1));
const changed = Object.keys(SAME).filter((k) => out[k] !== SAME[k]);
if (changed.length) {
  console.error("World's land changed: " + changed.join(", ") + " (tests/node/world-land.mjs)");
  process.exit(1);
}
console.log("World land: " + Object.keys(SAME).length + " fingerprints the same");
