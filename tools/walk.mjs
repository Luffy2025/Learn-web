// Walk a map in Node, in seconds, and say where walking goes wrong (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2: R8).
// The map is built without graphics with the game's own rules (tests/node/lib/world.mjs), then walked from every
// start every STEP metres in the box, in 8 directions for 3 s (tests/node/lib/walking.mjs).
//   npm run walk -- lantern 30,-52,52,-30        the box x0,z0,x1,z1 in the scene's metres (as the dev link's at=)
//   npm run walk -- island:7 -10,-10,10,10 1     a new island (seed 7), every 1 m
//   maps: lantern (Lantern Cove), island[:seed] (a new island), nature, explore
// Prints each walk that ends inside something, on air, in water too deep or stuck (from, way, where it ended),
// then a count. Exits 1 if any went wrong.
import { pathToFileURL } from "node:url";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWorld } from "../tests/node/lib/world.mjs";
import { makeWalker, DIRS8 } from "../tests/node/lib/walking.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [name = "", boxText = "", stepText = "2.5"] = process.argv.slice(2);
const box = boxText.split(",").map(Number);
const step = Number(stepText);
const [mapName, seedText] = name.split(":");
const MAPS = {
  lantern: { map: "islandPreview", template: "lantern", seed: 1 },
  island: { map: "islandPreview", template: "meadow", seed: Number(seedText) || 1 },
  nature: { map: "naturePreview" },
  explore: { map: "explorePreview" },
};
if (!MAPS[mapName] || box.length !== 4 || box.some(Number.isNaN) || !(step > 0)) {
  console.log("npm run walk -- MAP x0,z0,x1,z1 [step]   (MAP: " + Object.keys(MAPS).join(", ") + "; island:SEED)");
  process.exit(2);
}
const t0 = Date.now();
const move = await import(pathToFileURL(join(ROOT, "js", "world", "physics", "move.js")).href);
const world = await buildWorld(MAPS[mapName]);
const rules = move.makeRules(world);
const { goTo, walk, judge } = makeWalker(world, rules, move);
const r2 = (v) => Math.round(v * 100) / 100;
const [x0, z0, x1, z1] = [Math.min(box[0], box[2]), Math.min(box[1], box[3]), Math.max(box[0], box[2]), Math.max(box[1], box[3])];
const count = { walks: 0, noRoom: 0, inside: 0, "on air": 0, "too deep": 0, stuck: 0 };
for (let x = x0; x <= x1 + 1e-9; x += step)
  for (let z = z0; z <= z1 + 1e-9; z += step)
    for (const [way, [dx, dz]] of Object.entries(DIRS8)) {
      const body = goTo(x, z);
      if (!body) continue;
      if (!rules.free(x, z, body.y)) {
        if (way === "N") count.noRoom++;
        continue; // (not a spot you could stand on: inside a shape, up against a slope)
      }
      const from = [r2(x), r2(body.y), r2(z)];
      walk(body, dx, dz, 3);
      count.walks++;
      const wrong = judge(body);
      for (const what of wrong) count[what]++;
      if (wrong.length) console.log(wrong.join(", ") + ": " + way + " from " + from + " ended at " + [r2(body.x), r2(body.y), r2(body.z)]);
    }
const bad = count.inside + count["on air"] + count["too deep"] + count.stuck;
const skipped = Object.entries(world.skipped).map(([id, n]) => id + " ×" + n).join(", ");
console.log(count.walks + " walks on " + name + " (" + (Date.now() - t0) + " ms): " + count.inside + " inside, " + count["on air"] + " on air, " + count["too deep"] + " too deep, " + count.stuck + " stuck; " + count.noRoom + " starts with no room skipped" + (skipped ? " (not built in Node: " + skipped + ")" : ""));
process.exit(bad ? 1 : 0);
