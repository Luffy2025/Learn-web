// The quick checks (npm run check), side by side instead of one after another.
//
//   npm run check                          every check
//   npm run check -- --for FILE FILE …     only the checks those files can break
//
// The checks only read files, so they can run together. Each has a time limit:
// one that hangs is stopped and counts as failed. A file this doesn't know
// runs every check (never fewer than needed by mistake).
import { spawn } from "node:child_process";
import { cpus } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const LIMIT = 180000; // ms, one check
const AT_ONCE = Math.max(1, Math.min(6, Math.floor(cpus().length / 2)));

// Longest first, so the slow ones don't start last
const CHECKS = {
  economy: ["tools/farm-economy.mjs", "--check"],
  walk: ["tests/node/world-walk.mjs"],
  walkmaps: ["tools/walkall.mjs", "--quick"], // (every map round its start: docs/design/CORE_DEV_TOOLS_PRD.md, stage 3)
  types: ["node_modules/typescript/bin/tsc", "-p", "tsconfig.json"],
  land: ["tests/node/world-land.mjs"],
  garden: ["tests/node/garden.mjs"],
  core: ["tests/node/world-core.mjs"],
  mesh: ["tests/node/model-mesh.mjs"],
  collide: ["tools/collide.mjs", "--check"],
  rules: ["tests/node/world-rules.mjs"],
  screen: ["tests/node/world-screen.mjs"],
  layers: ["tools/check-world-layers.mjs"],
  importmap: ["tests/node/world-importmap.mjs"],
  screenlogic: ["tests/node/world-screen-logic.mjs"],
  link: ["tests/node/world-link.mjs"],
};
const ALL = Object.keys(CHECKS);
const FEATURE = ["types", "layers", "importmap", "core", "screen", "screenlogic", "garden"];

// The first line that matches a file says which checks it can break
const RULES = [
  [/\.md$|^docs\/|^tools\/blender\/.*\.py$|^tests\/pages\/(steps|two)\w*\.(js|html)$|^tests\/(run\.ps1|server\.py)$/, []],
  [/^js\/world\/features\/garden\//, [...FEATURE, "economy"]],
  [/^js\/world\/features\/model-maker\//, [...FEATURE, "mesh"]],
  [/^js\/world\/features\//, FEATURE],
  [/^js\/world\//, ALL],
  [/^js\/online\/worldlink\.js$/, ["link"]],
  [/^js\/types\//, ["types"]],
  [/^hello\.html$/, ["importmap"]],
  [/^(js|css|icons)\//, []],
  [/^supabase\//, ["garden", "core"]],
  [/^tests\/pages\/(fake\.js|farm-rows\.json)$/, ["garden"]],
  [/^tests\/sql\//, []],
  [/^tools\/farm-economy\.mjs$/, ["economy", "garden"]],
];

function pick(files) {
  const wanted = new Set();
  for (const f of files) {
    const path = relative(ROOT, resolve(ROOT, f)).replace(/\\/g, "/");
    const own = ALL.find((n) => CHECKS[n][0] === path && path.startsWith("tests/node/"));
    const rule = RULES.find(([re]) => re.test(path));
    for (const n of own ? [own] : rule ? rule[1] : ALL) wanted.add(n);
  }
  return ALL.filter((n) => wanted.has(n));
}

function run(name) {
  return new Promise((done) => {
    const t0 = Date.now();
    let out = "";
    let stuck = false;
    const p = spawn(process.execPath, CHECKS[name], { cwd: ROOT });
    const timer = setTimeout(() => { stuck = true; p.kill(); }, LIMIT);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (out += d));
    p.on("error", (e) => (out += e.message));
    p.on("close", (code) => {
      clearTimeout(timer);
      if (stuck) out += `\nStopped: still going after ${LIMIT / 1000} s`;
      done({ name, good: code === 0 && !stuck, out: out.trim(), secs: ((Date.now() - t0) / 1000).toFixed(1) });
    });
  });
}

const args = process.argv.slice(2);
if (args.length && (args[0] !== "--for" || args.length < 2)) {
  console.error("Use: npm run check   or   npm run check -- --for FILE FILE …");
  process.exit(2);
}
const names = args.length ? pick(args.slice(1)) : ALL;
const t0 = Date.now();
const queue = [...names];
const results = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  while (queue.length) {
    const r = await run(queue.shift());
    results.push(r);
    console.log(`${r.good ? "ok  " : "FAIL"} ${r.name} ${r.secs}s`);
  }
}));
const bad = results.filter((r) => !r.good);
for (const r of bad) console.log(`\n=== ${r.name}: node ${CHECKS[r.name].join(" ")}\n${r.out}`);
console.log(names.length ? `\n${results.length - bad.length} of ${results.length} checks passed, in ${((Date.now() - t0) / 1000).toFixed(1)}s` : "No quick check covers those files.");
process.exitCode = bad.length ? 1 : 0;
