// The farm's crop looks share their ripe model's picture (the farm rework's final review: each young, growing and
// between-crops model carried its own copy of its ripe model's picture, downloaded and then thrown away, as the game
// shares a material by its name). For every such model (its id its ripe one's with _leafy, _bloom, _vine, _bare or _cut,
// the same material names): its pictures taken out of its .glb, and its registry line told where the picture is
// (`"picture": "garden.crop_x"`): the game loads that model first (render/assets.js), and farm_sprites.py borrows its
// material to draw the cell. Run it after building a crop's looks in Blender (docs/BLENDER.md); tests/node/garden.mjs
// checks it's been run.
//
//   node tools/share-pictures.mjs            (writes the .glb files and registry.json)
//   node tools/share-pictures.mjs --check    (says what it would change, changes nothing)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const regPath = path.join(root, "assets/world/registry.json");
let regText = fs.readFileSync(regPath, "utf8");
const reg = JSON.parse(regText);
const byId = new Map(reg.items.map((x) => [x.id, x]));
const check = process.argv.includes("--check");

function readGlb(file) {
  const b = fs.readFileSync(file);
  const jl = b.readUInt32LE(12);
  const json = JSON.parse(b.slice(20, 20 + jl).toString("utf8"));
  const binStart = 20 + jl + 8;
  const binLen = b.readUInt32LE(20 + jl);
  return { json, bin: b.slice(binStart, binStart + binLen) };
}
function writeGlb(file, json, bin) {
  const pad = (buf, fill) => (buf.length % 4 ? Buffer.concat([buf, Buffer.alloc(4 - (buf.length % 4), fill)]) : buf);
  const j = pad(Buffer.from(JSON.stringify(json), "utf8"), 0x20);
  const bn = pad(bin, 0);
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + 8 + j.length + 8 + bn.length, 8);
  const jh = Buffer.alloc(8);
  jh.writeUInt32LE(j.length, 0);
  jh.writeUInt32LE(0x4e4f534a, 4);
  const bh = Buffer.alloc(8);
  bh.writeUInt32LE(bn.length, 0);
  bh.writeUInt32LE(0x004e4942, 4);
  fs.writeFileSync(file, Buffer.concat([head, jh, j, bh, bn]));
}
const matNames = (json) => (json.materials || []).map((m) => m.name).sort().join();

// (the pictures out: images, textures and samplers gone, the materials' texture slots cleared, the buffer views the
// images used dropped and the rest packed again, every index into them renumbered)
function withoutPictures({ json, bin }) {
  const imageViews = new Set((json.images || []).map((im) => im.bufferView).filter((v) => v !== undefined));
  for (const m of json.materials || []) {
    if (m.pbrMetallicRoughness) {
      delete m.pbrMetallicRoughness.baseColorTexture;
      delete m.pbrMetallicRoughness.metallicRoughnessTexture;
    }
    for (const k of ["normalTexture", "occlusionTexture", "emissiveTexture"]) delete m[k];
  }
  delete json.images;
  delete json.textures;
  delete json.samplers;
  const keep = [];
  const newIndex = new Map();
  const parts = [];
  let at = 0;
  (json.bufferViews || []).forEach((v, i) => {
    if (imageViews.has(i)) return;
    const data = bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const padBy = at % 4 ? 4 - (at % 4) : 0;
    if (padBy) parts.push(Buffer.alloc(padBy)), (at += padBy);
    newIndex.set(i, keep.length);
    keep.push(Object.assign({}, v, { byteOffset: at }));
    parts.push(data);
    at += data.length;
  });
  json.bufferViews = keep;
  for (const a of json.accessors || []) if (a.bufferView !== undefined) a.bufferView = newIndex.get(a.bufferView);
  const out = Buffer.concat(parts);
  json.buffers = [{ byteLength: out.length }];
  if (json.extensionsUsed) json.extensionsUsed = json.extensionsUsed.filter((e) => e !== "KHR_texture_transform");
  return { json, bin: out };
}

let changed = 0;
let regChanged = false;
for (const item of reg.items) {
  const m = /^(garden\.[a-z_]+?)_(leafy|bloom|vine|bare|cut)$/.exec(item.id);
  if (!m) continue;
  const ripe = byId.get(m[1]);
  if (!ripe || !item.file || !ripe.file) continue;
  const file = path.join(root, "assets/world", item.file);
  const ripeFile = path.join(root, "assets/world", ripe.file);
  if (!fs.existsSync(file) || !fs.existsSync(ripeFile)) continue;
  const glb = readGlb(file);
  if (matNames(glb.json) !== matNames(readGlb(ripeFile).json)) continue; // (its own material: keeps its own picture)
  const has = (glb.json.images || []).length > 0;
  if (item.picture !== ripe.id) {
    console.log((check ? "would mark " : "marked ") + item.id + " → " + ripe.id);
    if (!check) {
      // (written into the file's text beside its id, so nothing else in it changes: its numbers kept as they're written)
      const idLine = new RegExp('(\\n(\\s*)"id": "' + item.id.replace(/\./g, "\\.") + '",\\r?\\n)(\\s*"picture": "[^"]*",\\r?\\n)?');
      const found = idLine.exec(regText);
      if (!found) throw new Error("registry.json: no line for " + item.id);
      const nl = found[1].endsWith("\r\n") ? "\r\n" : "\n";
      regText = regText.slice(0, found.index) + found[1] + found[2] + '"picture": "' + ripe.id + '",' + nl + regText.slice(found.index + found[0].length);
      regChanged = true;
    }
  }
  if (has) {
    const before = fs.statSync(file).size;
    if (!check) {
      const out = withoutPictures(glb);
      writeGlb(file, out.json, out.bin);
      console.log("pictures out of " + item.file + ": " + Math.round(before / 1024) + " KB → " + Math.round(fs.statSync(file).size / 1024) + " KB");
    } else console.log("would take the pictures out of " + item.file + " (" + Math.round(before / 1024) + " KB)");
    changed++;
  }
}
if (regChanged) fs.writeFileSync(regPath, regText);
console.log((check ? "would change " : "changed ") + changed + " models" + (regChanged ? "; registry.json written" : ""));
if (!check && changed) console.log("now run: node tools/collide.mjs (its file knows each model by its bytes)");
