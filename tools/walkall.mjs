// Every map's walk map, one after another (docs/COLLISION.md; docs/design/CORE_DEV_TOOLS_PRD.md R10): Lantern Cove, a new
// island, the Nature preview, and the Explore world a region at a time. One line each; the whole list of what's wrong
// for any that isn't clean. Run it when collision changes (a model's shape, physics/, a map's layout): a few minutes.
//   npm run walk:all
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const { EXPLORE_REGIONS } = await import(new URL("../js/world/land/explore-layout.js", import.meta.url).href);
const maps = ["lantern", "island:1", "nature", ...EXPLORE_REGIONS.map((r) => "explore:" + r.id)];
const t0 = Date.now();
let bad = 0;
for (const name of maps) {
  const t = Date.now();
  const run = spawnSync(process.execPath, [join(HERE, "walkmap.mjs"), name], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const out = run.stdout || "";
  const traps = (/TRAPS[^:]*: (\d+)/.exec(out) || [])[1];
  const edges = (/EDGES: (\d+)/.exec(out) || [])[1];
  const ok = run.status === 0;
  if (!ok) bad++;
  console.log((ok ? "ok    " : "WRONG ") + name.padEnd(20) + " traps " + (traps ?? "?") + ", edges wrong " + (edges ?? "?") + " (" + Math.round((Date.now() - t) / 1000) + " s)");
  if (!ok) console.log(out.split("\n").filter((l) => /^  |^TRAPS|^EDGES/.test(l)).slice(0, 30).join("\n") + (run.stderr ? "\n" + run.stderr.slice(0, 800) : ""));
}
console.log((bad ? bad + " of " + maps.length + " maps have places to fix" : "All " + maps.length + " maps: nowhere to get stuck") + " (" + Math.round((Date.now() - t0) / 1000) + " s)");
process.exit(bad ? 1 : 0);
