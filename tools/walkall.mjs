// Every map's walk map, one after another (docs/COLLISION.md; docs/design/CORE_DEV_TOOLS_PRD.md R10): Lantern Cove, a new
// island, the Nature preview, and the Explore world a region at a time. One line each; the whole list of what's wrong
// for any that isn't clean. Run it when collision changes (a model's shape, physics/, a map's layout): a few minutes.
//   npm run walk:all
//   node tools/walkall.mjs --quick      (stage 3: a 30 m square round each map's start (an Explore region's middle):
//                                        every map in about 20 s: part of npm run check, so a broken map shows on every
//                                        change; the full run above still goes everywhere)
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const { EXPLORE_REGIONS } = await import(new URL("../js/world/land/explore-layout.js", import.meta.url).href);
const maps = ["lantern", "island:1", "nature", ...EXPLORE_REGIONS.map((r) => "explore:" + r.id)];
const QUICK = process.argv.includes("--quick");
// (the quick squares: round Lantern Cove's start, an island's and the Nature preview's middle, each region's middle)
const R = 15;
const around = ([x, z]) => [x - R, z - R, x + R, z + R].join(",");
// (where a region's middle is water or cliff, a walkable spot near it, found by trying spots 20 to 60 m off; the event
// area is small, so all of it)
const OFF = { mountains: [60, 20], peaks: [20, -20], lake: [-20, -20] };
const quickBox = (name) => {
  if (name === "lantern") return around([0, 7]);
  if (name === "explore:event") return null;
  if (name.startsWith("explore:")) {
    const r = EXPLORE_REGIONS.find((x) => "explore:" + x.id === name);
    const [dx, dz] = OFF[r.id] || [0, 0];
    return around([r.at[0] - 16 + dx, r.at[1] - 16 + dz]);
  }
  return around([0, 0]);
};
const MIN_REACH = 30; // (m²: a quick square with less walkable ground than this tests nothing: counted as wrong)
const t0 = Date.now();
let bad = 0;
for (const name of maps) {
  const t = Date.now();
  const box = QUICK ? quickBox(name) : null;
  const run = spawnSync(process.execPath, [join(HERE, "walkmap.mjs"), name].concat(box ? [box] : []), { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const out = run.stdout || "";
  const traps = (/TRAPS[^:]*: (\d+)/.exec(out) || [])[1];
  const edges = (/EDGES: (\d+)/.exec(out) || [])[1];
  const reach = Number((/reach ([\d.]+) m²/.exec(out) || [])[1] || 0);
  const ok = run.status === 0 && (!QUICK || reach >= MIN_REACH);
  if (!ok) bad++;
  console.log((ok ? "ok    " : "WRONG ") + name.padEnd(20) + " traps " + (traps ?? "?") + ", edges wrong " + (edges ?? "?") + ", " + Math.round(reach) + " m² walked (" + Math.round((Date.now() - t) / 1000) + " s)");
  if (!ok) console.log(out.split("\n").filter((l) => /^  |^TRAPS|^EDGES/.test(l)).slice(0, 30).join("\n") + (run.stderr ? "\n" + run.stderr.slice(0, 800) : ""));
}
console.log((bad ? bad + " of " + maps.length + " maps have places to fix" : "All " + maps.length + " maps: nowhere to get stuck") + (QUICK ? " round their starts (the quick run; npm run walk:all goes everywhere)" : "") + " (" + Math.round((Date.now() - t0) / 1000) + " s)");
process.exit(bad ? 1 : 0);
