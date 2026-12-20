// Collision for the bought models (KayKit city, furniture, characters, the potted plants; docs/COLLISION.md): their files untouched, their
// collision made once in Blender with the kit's own helper (tools/blender/kaykit_collision.py: a box round each part
// between a step and your head) and kept in the registry next to them (registry.json: "collision", the same shapes as a
// model's COL_ parts: physics/shapes.js collisionOf). The game and Node read it as they read a model's own.
//   node tools/kaykit-collision.mjs            (again after a bought model is added or changed)
import { readFileSync, writeFileSync, existsSync, mkdtempSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { collisionOf } from "../js/world/physics/shapes.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REG = join(ROOT, "assets", "world", "registry.json");
const registry = JSON.parse(readFileSync(REG, "utf8"));
// (every model that isn't Sunrise's own (KayKit's, the potted plants'…): Sunrise's have theirs built in by their scripts)
const bought = registry.items.filter((i) => typeof i.file === "string" && /\.(glb|gltf)$/.test(i.file) && !/^sunrise\//.test(i.file) && !i.collide && !(Array.isArray(i.bumps) && i.bumps.length));
const dir = mkdtempSync(join(tmpdir(), "kaykit-"));
// (a step's height and your head's in each model's own units: it's drawn w wide (furniture at three quarters), as
// render/view.js scaleOf)
const sizes = JSON.parse(readFileSync(join(ROOT, "assets", "world", "collide.json"), "utf8")).models;
const scaleOf = (i) => {
  const b = sizes[i.id] && sizes[i.id].box;
  return b ? ((i.w || 1) / Math.max(b[3] - b[0], b[5] - b[2], 0.01)) * (/^furniture\./.test(i.id) ? 0.75 : 1) : 1;
};
writeFileSync(join(dir, "list.json"), JSON.stringify(bought.map((i) => [i.id, join(ROOT, "assets", "world", i.file), 0.25 / scaleOf(i), 1.7 / scaleOf(i)])));
const blender = process.env.SUNRISE_BLENDER || ["D:/Program Files/Blender Foundation", "C:/Program Files/Blender Foundation"].flatMap((b) => (existsSync(b) ? readdirSafe(b).map((d) => join(b, d, "blender.exe")) : [])).filter(existsSync).sort().pop();
function readdirSafe(p) {
  try {
    return spawnSync("cmd", ["/c", "dir", "/b", p], { encoding: "utf8" }).stdout.split(/\r?\n/).filter(Boolean);
  } catch {
    return [];
  }
}
if (!blender) throw new Error("Can't find blender.exe: set SUNRISE_BLENDER");
const run = spawnSync(blender, ["--background", "--factory-startup", "--python", join(ROOT, "tools", "blender", "kaykit_collision.py"), "--", join(dir, "list.json"), join(dir, "out.json")], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (!existsSync(join(dir, "out.json"))) throw new Error("Blender made nothing:\n" + (run.stdout || "").slice(-2000) + (run.stderr || "").slice(-2000));
const made = JSON.parse(readFileSync(join(dir, "out.json"), "utf8"));
let n = 0;
const r4 = (v) => Math.round(v * 10000) / 10000;
for (const item of registry.items) {
  if (!made[item.id]) continue;
  const shapes = collisionOf(made[item.id]);
  if (shapes.length) {
    item.collision = shapes.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, typeof v === "number" ? r4(v) : v])));
    n++;
  }
}
writeFileSync(REG, JSON.stringify(registry, null, 1) + "\n");
console.log("bought models: " + bought.length + "; " + n + " given their collision in the registry");
