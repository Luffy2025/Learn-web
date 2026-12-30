// Walking in Sunrise World, checked in Node in seconds (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2: R6, R8, R9):
// Lantern Cove built without graphics (tests/node/lib/world.mjs, the game's own rules), the Lily Falls grid walked
// (every start every 2.5 m, north, south, east and west for 3 s, time moved on by hand as the browser's test did), and:
//   - every walk ends where the browser's did (tests/node/fixtures/lily-falls-baseline.json, recorded from the game);
//   - the ground, the water and the rock agree with the browser's at every recorded point;
//   - never inside something, never standing on air, never on foot in water too deep, never stuck.
//   node tests/node/world-walk.mjs            (part of npm run check)
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWorld } from "./lib/world.mjs";
import { makeWalker, DIRS } from "./lib/walking.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const t0 = Date.now();
const move = await import(pathToFileURL(join(ROOT, "js", "world", "physics", "move.js")).href);
const world = await buildWorld({ map: "islandPreview", template: "lantern", seed: 1 });
const rules = move.makeRules(world);
const base = JSON.parse(readFileSync(join(ROOT, "tests", "node", "fixtures", "lily-falls-baseline.json"), "utf8"));
let failed = 0;
let checks = 0;
const problems = [];
const check = (ok, what) => {
  checks++;
  if (!ok) {
    failed++;
    problems.push(what);
  }
};
// (the final review: the recorded result is the one meant: its version and its size, so a short or empty file can't pass)
check(base.version === 2 && base.walks.length >= 400 && base.points.length >= 2700, "the recorded result: version 2, at least 400 walks and 2,700 points (" + base.version + ", " + base.walks.length + ", " + base.points.length + ")");

const { goTo, walk, judge } = makeWalker(world, rules, move);
const r3 = (v) => Math.round(v * 1000) / 1000;

// ----- The ground, the water and the rock agree with the browser's (R9) -----
let off = 0;
for (const [x, z, g, wd, s] of base.points) {
  const mine = [world.groundAt(x, z), world.wadeAt(x, z), world.surfaceAt(x, z)];
  [g, wd, s].forEach((want, n) => {
    const got = mine[n];
    if ((want === null) !== (got === null) || (want !== null && Math.abs(want - got) > 0.01)) off++;
  });
}
check(off === 0, "the ground, water and rock agree with the browser's at " + base.points.length + " points (" + off + " differ)");
// ----- The shapes that stop you, round the falls, the same as the game's (both ways) -----
const r3s = (v) => (v === null || v === undefined ? null : Math.round(v * 1000) / 1000);
const mine = world.bumps.filter((b) => b.x > 20 && b.x < 65 && b.z > -60 && b.z < -27).map((b) => ({ x: r3s(b.x), z: r3s(b.z), r: r3s(b.r || 0), hx: r3s(b.hx), hz: r3s(b.hz), round: r3s(b.round), top: r3s(b.top) }));
const same1 = (a, b) => ["x", "z", "hx", "hz", "round", "top"].every((k) => (a[k] === null || a[k] === undefined) === (b[k] === null || b[k] === undefined) && (a[k] === null || a[k] === undefined || Math.abs(a[k] - b[k]) < 0.011));
const missing = base.bumps.filter((g) => !mine.some((n) => same1(g, n)));
const extra = mine.filter((n) => !base.bumps.some((g) => same1(g, n)));
check(!missing.length && !extra.length, "the " + base.bumps.length + " shapes round the falls are the game's (" + missing.length + " of the game's not in Node" + (missing.length ? ", e.g. " + (missing[0].a || "") + " at " + missing[0].x + "," + missing[0].z : "") + "; " + extra.length + " of Node's not in the game)");

// ----- The walks: as the browser's, and none going wrong -----
let same = 0;
let worst = 0;
const count = { inside: 0, "on air": 0, "too deep": 0, stuck: 0 };
const where = [];
let noRoom = 0;
for (const w of base.walks) {
  const body = goTo(w.from[0], w.from[2]);
  if (!body) {
    where.push("couldn't start at " + w.from);
    continue;
  }
  const [dx, dz] = DIRS[w.dir];
  const could = rules.free(body.x, body.z, body.y); // (a start a player could stand on: only those are judged, as npm run walk's)
  walk(body, dx, dz, 3);
  const d = Math.hypot(body.x - w.to[0], body.y - w.to[1], body.z - w.to[2]);
  worst = Math.max(worst, d);
  if (d < 0.01) same++;
  else if (where.length < 6) where.push(w.dir + " from " + w.from + ": " + [r3(body.x), r3(body.y), r3(body.z)] + " (the browser: " + w.to + ")");
  if (could) for (const what of judge(body)) count[what]++;
  else noRoom++;
}
check(same === base.walks.length, "every walk ends where the browser's did (" + same + " of " + base.walks.length + "; furthest off " + r3(worst) + " m)" + (where.length ? ": " + where.join("; ") : ""));
check(count.inside === 0, "never inside something (" + count.inside + "; " + noRoom + " walks from spots you couldn't stand on not judged)");
check(count["on air"] === 0, "never standing on air (" + count["on air"] + ")");
check(count["too deep"] === 0, "never on foot in water too deep (" + count["too deep"] + ")");
check(count.stuck === 0, "never stuck (" + count.stuck + ")");
// ----- The same walks whatever the frame rate (R3: walking steps 1/60 s, however fast the device draws) -----
let differ = 0;
const atRate = (frame) => {
  const w = makeWalker(world, rules, move, frame);
  return base.walks.filter((_, n) => n % 4 === 0).map((wk) => {
    const b = w.goTo(wk.from[0], wk.from[2]);
    return b ? w.walk(b, ...DIRS[wk.dir], 3) : null;
  });
};
const at20 = atRate(1 / 20);
for (const frame of [1 / 60, 1 / 30, 1 / 144])
  atRate(frame).forEach((b, n) => {
    const a = at20[n];
    if ((a === null) !== (b === null) || (a && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 1e-6)) differ++;
  });
check(differ === 0, "the same walks at 20, 30, 60 and 144 frames a second (" + differ + " differ)");
const cliffShapes = world.bumps.filter((b) => b.top > 5 && b.top < 8.5 && Math.abs(b.x - 42) < 13 && Math.abs(b.z + 44) < 6).length;
check(cliffShapes > 20, "the cliff's own collision is there to walk on and stop you (" + cliffShapes + " of its shapes)");
const skipped = Object.entries(world.skipped).map(([id, n]) => id + " ×" + n).join(", ");
for (const p of problems) console.log("FAIL " + p);
console.log(failed ? failed + " of " + checks + " World walk checks failed" : "World walk: " + checks + " checks passed (" + base.walks.length + " walks round Lily Falls, " + (Date.now() - t0) + " ms" + (skipped ? "; not built in Node: " + skipped : "") + ")");
process.exit(failed ? 1 : 0);
