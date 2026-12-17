// Sunrise World's layer check (docs/WORLD-ARCHITECTURE.md → The layers).
// Part of `npm run check`. It reads every import in js/world and fails if:
//   - a file imports from a layer above it,
//   - land/ (plain data) imports drawing code or Three.js,
//   - the core imports a map or a feature,
//   - a feature or map imports another feature or map.
// Before it checks Sunrise, it checks itself: pretend imports that break
// each rule must fail (so a broken check can't quietly pass everything).
//   node tools/check-world-layers.mjs

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WORLD = join(ROOT, "js", "world");
const VENDOR = join(ROOT, "js", "vendor");

// The layers, lowest first
const LEVEL = { vendor: 1, util: 2, land: 3, render: 3, people: 3, core: 4, map: 5, feature: 5, entry: 6 };

// Files still at the top of js/world (the old layout): which part each one is,
// until it moves into its folder (docs/design/WORLD_REDESIGN_TASKS.md)
const FLAT = {
  "engine3d.js": "render", "view.js": "render", "nature.js": "render", "cottage.js": "render",
  "kits.js": "render", "waterfx.js": "render", "paint.js": "render", "assets.js": "render",
  // (drawn by view.js: render until stage 6)
  "actors.js": "render", "animals.js": "render", "linked.js": "render", "modelmaker.js": "render", "home.js": "render",
  "avatar.js": "people", "vrm.js": "people", "walk.js": "people", "pets.js": "people",
  "terrain.js": "land", "island.js": "land", "explore.js": "land",
  "garden.js": "feature:build", "build.js": "feature:build", "adventure.js": "feature:adventures", "together.js": "feature:together",
  "main.js": "entry",
};
// The old screen files (ordinary scripts, not modules): checked from stage 5 (T5.5)
const CLASSIC = /^world(-[a-z]+)?\.js$/;

// Allowed for now, each with when it stops being allowed
const ALLOWED = [
  { from: "terrain.js", to: "engine3d.js", until: "T2.1 (makeFarLand moves to render)" },
];

// Which part a file is: { part, name } (name: a feature's or map's own name)
function partOf(file) {
  const rel = relative(WORLD, file).split(sep).join("/");
  if (rel.startsWith("..")) return relative(VENDOR, file).startsWith("..") ? { part: "outside" } : { part: "vendor" };
  const [top, second] = rel.split("/");
  if (!second) {
    if (CLASSIC.test(top)) return { part: "classic" };
    const p = FLAT[top];
    if (!p) return { part: "unknown" };
    const [part, name] = p.split(":");
    return { part, name };
  }
  if (top === "features") return { part: "feature", name: second };
  if (top === "maps") return { part: "map", name: second.replace(/\.js$/, "") };
  if (["util", "land", "render", "people", "core"].includes(top)) return { part: top };
  return { part: "unknown" };
}

// What's wrong with one import (null: nothing)
function problem(fromFile, toFile) {
  const a = partOf(fromFile);
  const b = partOf(toFile);
  const name = (f) => relative(WORLD, f).split(sep).join("/");
  if (a.part === "classic") return null; // (the old screen files: from stage 5)
  if (ALLOWED.some((x) => name(fromFile) === x.from && name(toFile) === x.to)) return null;
  if (a.part === "unknown") return "isn't in the layer table (tools/check-world-layers.mjs: FLAT, or put it in its folder)";
  if (b.part === "outside") return "imports from outside World and vendor";
  if (b.part === "unknown") return "imports " + name(toFile) + ", which isn't in the layer table";
  if (b.part === "classic") return "imports an old screen file";
  if (a.part === "land" && (b.part === "render" || b.part === "people" || b.part === "vendor")) return "land is plain data: no drawing code or Three.js";
  if (a.part === "core" && (b.part === "feature" || b.part === "map")) return "the core never imports a " + b.part + " (main.js lists them)";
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
];
const mustPass = [
  ["features/pets/index.js", "features/pets/model.js"],
  ["features/pets/index.js", "core/game.js"],
  ["maps/my-land.js", "land/terrain.js"],
  ["render/view.js", "land/terrain.js"],
  ["main.js", "features/pets/index.js"],
  ["util/geometry.js", "../vendor/three/three.module.js"],
];
const self = [];
for (const [a, b] of mustFail) if (!problem(w(a), w(b))) self.push("should fail but passed: " + a + " → " + b);
for (const [a, b] of mustPass) if (problem(w(a), w(b))) self.push("should pass but failed: " + a + " → " + b + " (" + problem(w(a), w(b)) + ")");
if (self.length) {
  console.error("The layer check is broken:\n  " + self.join("\n  "));
  process.exit(1);
}

// ----- Sunrise World -----
const found = [];
let count = 0;
for (const file of filesIn(WORLD)) {
  for (const spec of importsOf(file)) {
    if (!spec.startsWith(".") && !spec.startsWith("/")) continue; // (only World's own and vendor files)
    count++;
    const to = spec.startsWith("/") ? resolve(ROOT, "." + spec.split("?")[0]) : resolve(dirname(file), spec);
    const why = problem(file, to);
    if (why) found.push(relative(ROOT, file).split(sep).join("/") + " → " + spec + ": " + why);
  }
}
if (found.length) {
  console.error("World's layers (docs/WORLD-ARCHITECTURE.md → The layers):\n  " + found.join("\n  "));
  process.exit(1);
}
console.log("World's layers: " + count + " imports checked, all downward (" + ALLOWED.length + " allowed for now).");
