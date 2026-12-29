// Sunrise World's layer check (docs/WORLD-ARCHITECTURE.md → The layers).
// Part of `npm run check`. It reads every import in js/world and fails if:
//   - a file imports from a layer above it,
//   - land/ (plain data) imports drawing code or Three.js,
//   - the core imports a map or a feature,
//   - a feature or map imports another feature or map,
//   - the farm window's modules (features/garden: context, farm, panels, grow, outside) import anything but each other
//     (the window opens from Sunrise's Dashboard too: nothing of World, its 3D or Three.js comes with it).
// Before it checks Sunrise, it checks itself: pretend imports that break
// each rule must fail (so a broken check can't quietly pass everything).
//   node tools/check-world-layers.mjs

import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORLD = join(ROOT, "js", "world");
const VENDOR = join(ROOT, "js", "vendor");

// The layers, lowest first
const LEVEL = { vendor: 1, util: 2, land: 3, physics: 3, render: 3, people: 3, core: 4, map: 5, feature: 5, entry: 6 };

// The files at the top of js/world: only the entry (everything else is in its
// folder since stage 5; the old screen files (CLASSIC, below) are the page: the top layer)
const FLAT = {
  "main.js": "entry",
};
// The old screen files (ordinary scripts, not modules): checked from stage 5 (T5.5)
const CLASSIC = /^world(-[a-z]+)?\.js$/;

// Allowed for now, each with when it stops being allowed
const ALLOWED = [
];

// Which part a file is: { part, name } (name: a feature's or map's own name)
function partOf(file) {
  const rel = relative(WORLD, file).split(sep).join("/");
  if (rel.startsWith("..")) return relative(VENDOR, file).startsWith("..") ? { part: "outside" } : { part: "vendor" };
  const [top, second] = rel.split("/");
  if (!second) {
    if (CLASSIC.test(top)) return { part: "entry" }; // (the old screen files: the page, the top layer; they load modules by name: worldModule("…"))
    const p = FLAT[top];
    if (!p) return { part: "unknown" };
    const [part, name] = p.split(":");
    return { part, name };
  }
  if (top === "features") return { part: "feature", name: second };
  if (top === "maps") return { part: "map", name: second.replace(/\.js$/, "") };
  if (["util", "land", "physics", "render", "people", "core"].includes(top)) return { part: top };
  return { part: "unknown" };
}

// (the farm window: opened from the Dashboard as well as World (GARDEN_FARM_PRD.md, stage 3c): only each other)
const FARM_WINDOW = ["context.js", "farm.js", "panels.js", "ranch-window.js", "tester-window.js", "trips-window.js", "event-window.js", "grow.js", "outside.js"].map((n) => "features/garden/" + n);

// What's wrong with one import (null: nothing)
function problem(fromFile, toFile) {
  const a = partOf(fromFile);
  const b = partOf(toFile);
  const name = (f) => relative(WORLD, f).split(sep).join("/");
  if (ALLOWED.some((x) => name(fromFile) === x.from && name(toFile) === x.to)) return null;
  if (a.part === "unknown") return "isn't in the layer table (tools/check-world-layers.mjs: FLAT, or put it in its folder)";
  if (b.part === "outside") return "imports from outside World and vendor";
  if (b.part === "unknown") return "imports " + name(toFile) + ", which isn't in the layer table";
  if (a.part === "land" && (b.part === "render" || b.part === "people" || b.part === "vendor" || b.part === "physics")) return "land is plain data: no drawing code or Three.js";
  // (physics: walking's rules, the same in Node's checks: only plain land/ and util/random.js, never drawing, Three.js or people)
  if (a.part === "physics" && !(b.part === "physics" || b.part === "land" || name(toFile) === "util/random.js")) return "physics is plain: only land/ and util/random.js (docs/design/CORE_DEV_TOOLS_PRD.md)";
  if (a.part === "core" && (b.part === "feature" || b.part === "map")) return "the core never imports a " + b.part + " (main.js lists them)";
  if (FARM_WINDOW.includes(name(fromFile)) && !FARM_WINDOW.includes(name(toFile))) return "the farm window imports only its own modules (it opens from the Dashboard too: no World, no 3D)";
  if ((a.part === "feature" || a.part === "map") && (b.part === "feature" || b.part === "map") && !(a.part === b.part && a.name === b.name))
    return "a " + a.part + " never imports another " + b.part + " (" + a.name + " → " + b.name + ")";
  if (LEVEL[b.part] > LEVEL[a.part]) return "imports upward (" + a.part + " → " + b.part + ")";
  return null;
}

// Every import in a file: static, re-exports and import()
function importsOf(file) {
  const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const out = [];
  const re = /(?:^|[\s;])(?:import|export)\s[^"';]*?from\s*["']([^"']+)["']|(?:^|[\s;])import\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/gm;
  let m;
  while ((m = re.exec(text))) out.push(m[1] || m[2] || m[3]);
  return out;
}

function filesIn(dir) {
  const out = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...filesIn(p));
    else if (n.endsWith(".js")) out.push(p);
  }
  return out;
}

// ----- The check checks itself first -----
const w = (p) => join(WORLD, ...p.split("/"));
const mustFail = [
  ["util/random.js", "engine3d.js"], // upward
  ["land/x.js", "render/view.js"], // land drawing
  ["land/x.js", "../vendor/three/three.module.js"], // land with Three.js
  ["core/game.js", "features/pets/index.js"], // the core and a feature
  ["core/game.js", "maps/my-land.js"], // the core and a map
  ["features/pets/index.js", "features/home/index.js"], // feature → feature
  ["maps/home.js", "features/home/index.js"], // map → feature
  ["features/pets/index.js", "main.js"], // upward to the entry
  ["physics/x.js", "render/view.js"], // physics with drawing code
  ["physics/x.js", "util/geometry.js"], // physics with a helper that brings Three.js
  ["physics/x.js", "../vendor/three/three.module.js"], // physics with Three.js
  ["physics/x.js", "people/walk.js"], // physics with people
  ["features/garden/context.js", "features/garden/index.js"], // the farm window with World's feature
  ["features/garden/farm.js", "features/garden/draw.js"], // the farm window with the 3D
  ["features/garden/outside.js", "core/game.js"], // the farm window with the core
];
const mustPass = [
  ["features/pets/index.js", "features/pets/model.js"],
  ["features/pets/index.js", "core/game.js"],
  ["maps/my-land.js", "land/terrain.js"],
  ["render/view.js", "land/terrain.js"],
  ["main.js", "features/pets/index.js"],
  ["util/geometry.js", "../vendor/three/three.module.js"],
  ["physics/x.js", "land/ground.js"],
  ["physics/x.js", "util/random.js"],
  ["render/view.js", "physics/ground.js"],
  ["features/garden/outside.js", "features/garden/context.js"],
  ["features/garden/index.js", "features/garden/context.js"],
];
const self = [];
for (const [a, b] of mustFail) if (!problem(w(a), w(b))) self.push("should fail but passed: " + a + " → " + b);
for (const [a, b] of mustPass) if (problem(w(a), w(b))) self.push("should pass but failed: " + a + " → " + b + " (" + problem(w(a), w(b)) + ")");
// (physics never touches the page or the clock: the same in Node and the game, and the same every run)
const NOT_PLAIN = /\b(document|window|navigator|performance|requestAnimationFrame|fetch|localStorage)\b|\bDate\b|\bMath\.random\b/;
const plainProblem = (text) => {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, '""');
  const m = NOT_PLAIN.exec(code);
  return m ? "uses " + m[0] + " (physics is plain: no page, no clock, no chance)" : null;
};
if (!plainProblem("const t = performance.now();")) self.push("should fail but passed: physics using the clock");
if (!plainProblem("const r = Math.random();")) self.push("should fail but passed: physics using Math.random");
if (plainProblem("// performance and Date only in a note\nconst a = 1;")) self.push("should pass but failed: physics naming the clock in a note");
if (self.length) {
  console.error("The layer check is broken:\n  " + self.join("\n  "));
  process.exit(1);
}

// ----- Sunrise World -----
const found = [];
let count = 0;
for (const file of filesIn(WORLD)) {
  // (an old screen file loads World's modules by name, from js/world: worldModule("land/island.js"))
  const byName = CLASSIC.test(relative(WORLD, file)) ? [...readFileSync(file, "utf8").matchAll(/worldModule\(\s*"([^"]+)"\s*\)/g)].map((m) => "./" + m[1]) : [];
  for (const spec of [...importsOf(file), ...byName]) {
    if (!spec.startsWith(".") && !spec.startsWith("/")) continue; // (only World's own and vendor files)
    count++;
    const to = spec.startsWith("/") ? resolve(ROOT, "." + spec.split("?")[0]) : resolve(dirname(file), spec.split("?")[0]);
    if (!existsSync(to)) {
      found.push(relative(ROOT, file).split(sep).join("/") + " → " + spec + ": no such file");
      continue;
    }
    const why = problem(file, to);
    if (why) found.push(relative(ROOT, file).split(sep).join("/") + " → " + spec + ": " + why);
  }
  if (partOf(file).part === "physics") {
    const why = plainProblem(readFileSync(file, "utf8"));
    if (why) found.push(relative(ROOT, file).split(sep).join("/") + ": " + why);
  }
}
if (found.length) {
  console.error("World's layers (docs/WORLD-ARCHITECTURE.md → The layers):\n  " + found.join("\n  "));
  process.exit(1);
}
console.log("World's layers: " + count + " imports checked, all downward (" + ALLOWED.length + " allowed for now).");
