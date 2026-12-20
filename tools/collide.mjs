// Sunrise World's collision file (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2): each registry model's size and
// footprint, and its walked-on surface where it has one ("collide": "surface"), measured from its model file the way the
// game reads it (js/world/physics/shapes.js: collisionOf, surfaceGrid), so Node's walk checks (tests/node/world-walk.mjs)
// know what stops you without a browser. One file, assets/world/collide.json, by model id, each with its model file's
// content hash: npm run check fails if a model changed and this wasn't run again.
//   node tools/collide.mjs          write it
//   node tools/collide.mjs --check  only check it's up to date (npm run check)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { surfaceGrid, collisionOf } from "../js/world/physics/shapes.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ASSETS = join(ROOT, "assets", "world");
const OUT = join(ASSETS, "collide.json");
const VERSION = 1;

// ----- A small glTF reader: positions, indices, node transforms and each material's alpha (no textures) -----
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function readGltf(file) {
  const bytes = readFileSync(file);
  let json;
  const buffers = [];
  if (file.endsWith(".glb")) {
    const length = bytes.readUInt32LE(12);
    json = JSON.parse(bytes.slice(20, 20 + length).toString("utf8"));
    let at = 20 + length;
    while (at < bytes.length) {
      const size = bytes.readUInt32LE(at);
      const kind = bytes.readUInt32LE(at + 4);
      if (kind === 0x004e4942) buffers[0] = bytes.slice(at + 8, at + 8 + size);
      at += 8 + size;
    }
  } else {
    json = JSON.parse(bytes.toString("utf8"));
    (json.buffers || []).forEach((b, n) => (buffers[n] = b.uri ? readFileSync(join(dirname(file), decodeURIComponent(b.uri))) : buffers[n]));
  }
  const files = [bytes, ...(file.endsWith(".glb") ? [] : (json.buffers || []).map((b) => (b.uri ? readFileSync(join(dirname(file), decodeURIComponent(b.uri))) : Buffer.alloc(0))))];
  const accessor = (n) => {
    const a = json.accessors[n];
    const v = json.bufferViews[a.bufferView];
    const buf = buffers[v.buffer];
    const T = TYPES[a.componentType];
    const width = COMPONENTS[a.type];
    const start = buf.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    const stride = v.byteStride || T.BYTES_PER_ELEMENT * width;
    const out = new Float64Array(a.count * width);
    const view = new DataView(buf.buffer);
    const get = { 5120: "getInt8", 5121: "getUint8", 5122: "getInt16", 5123: "getUint16", 5125: "getUint32", 5126: "getFloat32" }[a.componentType];
    for (let i = 0; i < a.count; i++) for (let c = 0; c < width; c++) out[i * width + c] = view[get](start + i * stride + c * T.BYTES_PER_ELEMENT, true);
    return out;
  };
  // (each node's matrix, column-major 4×4, with its parents')
  const mul = (a, b) => {
    const o = new Array(16).fill(0);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  };
  const local = (node) => {
    if (node.matrix) return node.matrix.slice();
    const [tx, ty, tz] = node.translation || [0, 0, 0];
    const [qx, qy, qz, qw] = node.rotation || [0, 0, 0, 1];
    const [sx, sy, sz] = node.scale || [1, 1, 1];
    return [
      (1 - 2 * (qy * qy + qz * qz)) * sx, 2 * (qx * qy + qz * qw) * sx, 2 * (qx * qz - qy * qw) * sx, 0,
      2 * (qx * qy - qz * qw) * sy, (1 - 2 * (qx * qx + qz * qz)) * sy, 2 * (qy * qz + qx * qw) * sy, 0,
      2 * (qx * qz + qy * qw) * sz, 2 * (qy * qz - qx * qw) * sz, (1 - 2 * (qx * qx + qy * qy)) * sz, 0,
      tx, ty, tz, 1,
    ];
  };
  const meshes = []; // [{ points: Float64Array (x, y, z placed), indices, solid }]
  const visit = (n, parent) => {
    const node = json.nodes[n];
    const m = mul(parent, local(node));
    if (node.mesh !== undefined)
      for (const prim of json.meshes[node.mesh].primitives) {
        if (prim.attributes.POSITION === undefined) continue;
        const raw = accessor(prim.attributes.POSITION);
        const points = new Float64Array(raw.length);
        for (let i = 0; i < raw.length; i += 3) {
          const [x, y, z] = [raw[i], raw[i + 1], raw[i + 2]];
          points[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
          points[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
          points[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        }
        const material = prim.material !== undefined ? json.materials[prim.material] : {};
        const solid = !material.alphaMode || material.alphaMode === "OPAQUE"; // (see-through cards aren't walked on)
        meshes.push({ points, indices: prim.indices !== undefined ? accessor(prim.indices) : null, solid, name: material.name || "", node: node.name || "" });
      }
    for (const c of node.children || []) visit(c, m);
  };
  const ID = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (const n of json.scenes[json.scene || 0].nodes) visit(n, ID);
  const hash = createHash("sha256");
  for (const f of files) hash.update(f);
  return { meshes, hash: hash.digest("hex").slice(0, 16) };
}

// ----- What the game measures, from the file -----
function measure(item) {
  const file = join(ASSETS, item.file);
  if (!existsSync(file)) return null;
  const all = readGltf(file);
  const hash = all.hash;
  // (its built-in collision (COL_ parts: docs/COLLISION.md) apart: never part of how it looks)
  const meshes = all.meshes.filter((m) => !/^COL_/.test(m.node));
  const cols = all.meshes.filter((m) => /^COL_/.test(m.node)).map((m) => ({ name: m.node, points: Array.from(m.points) }));
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const m of meshes)
    for (let i = 0; i < m.points.length; i += 3) {
      min.x = Math.min(min.x, m.points[i]);
      min.y = Math.min(min.y, m.points[i + 1]);
      min.z = Math.min(min.z, m.points[i + 2]);
      max.x = Math.max(max.x, m.points[i]);
      max.y = Math.max(max.y, m.points[i + 1]);
      max.z = Math.max(max.z, m.points[i + 2]);
    }
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const out = { hash, box: [min.x, min.y, min.z, max.x, max.y, max.z].map(r4) };
  const collision = collisionOf(cols);
  if (collision.length) out.collision = collision.map((q) => Object.fromEntries(Object.entries(q).map(([k, v]) => [k, typeof v === "number" ? r4(v) : v])));
  if (item.collide === "surface") {
    const s = surfaceGrid(function (fn) {
      for (const m of meshes) {
        if (!m.solid) continue;
        const p = m.points;
        const count = m.indices ? m.indices.length : p.length / 3;
        for (let i = 0; i + 2 < count; i += 3) {
          const [a, b, c] = m.indices ? [m.indices[i], m.indices[i + 1], m.indices[i + 2]] : [i, i + 1, i + 2];
          fn(p[a * 3], p[a * 3 + 1], p[a * 3 + 2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2], p[c * 3], p[c * 3 + 1], p[c * 3 + 2]);
        }
      }
    }, { min, max });
    // ("no rock": null in JSON)
    out.surface = { x0: r4(s.x0), z0: r4(s.z0), cell: s.cell, nx: s.nx, nz: s.nz, h: Array.from(s.h, (v) => (v === -Infinity ? null : r4(v))) };
  }
  return out;
}

// (the code that makes the file: if it changes, the file is made again)
const CODE = createHash("sha1").update(readFileSync(new URL("../js/world/physics/shapes.js", import.meta.url))).digest("hex").slice(0, 16);
// ----- Nature's trees and rocks: their real trunk or foot, as a circle (js/world/physics/trunks.js) -----
// (one picked at random, not by name: the game picks it in render/nature.js, which physics can't ask)
// (each model as render/nature.js draws it: its box's middle on the spot, its bottom on the ground, scaled to its height;
// a tree's or a pine's trunk: where it's solid below 0.5 m; a rock's foot: below your height)
function natureFits() {
  // (each model as render/nature.js draws it: its box's middle on the spot, its bottom on the ground, scaled to its
  // height; its collision: the COL_ pieces built into it (docs/COLLISION.md), never measured from its look)
  const src = readFileSync(join(ROOT, "js", "world", "render", "nature.js"), "utf8");
  const listed = [...src.matchAll(/(?:ours\("|\[")((tree|pine|rock|leafy|pond_waterfall|falls_column|bush|log|stump|branch)[a-z0-9_]*)\.glb"\)?, ([\d.]+)/g)].filter((m) => !/_lite$/.test(m[1]));
  const out = {};
  const r3 = (v) => Math.round(v * 1000) / 1000;
  for (const [, file, prefix, tallText] of listed) {
    const kind = ["pine", "rock", "bush", "log", "stump"].includes(prefix) ? prefix : prefix === "branch" ? "log" : /waterfall|falls/.test(prefix) ? "waterfall" : "tree";
    const path = existsSync(join(ASSETS, "sunrise", file + ".glb")) ? join(ASSETS, "sunrise", file + ".glb") : join(ASSETS, "nature", file + ".glb");
    if (!existsSync(path)) continue;
    const read = readGltf(path);
    const meshes = read.meshes.filter((m) => !/^COL_/.test(m.node));
    const own = collisionOf(read.meshes.filter((m) => /^COL_/.test(m.node)).map((m) => ({ name: m.node, points: Array.from(m.points) })));
    if (!own.length) continue; // (nothing at your height: it stops nothing)
    const min = { x: Infinity, y: Infinity, z: Infinity };
    const max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (const m of meshes)
      for (let i = 0; i < m.points.length; i += 3) {
        min.x = Math.min(min.x, m.points[i]);
        min.y = Math.min(min.y, m.points[i + 1]);
        min.z = Math.min(min.z, m.points[i + 2]);
        max.x = Math.max(max.x, m.points[i]);
        max.y = Math.max(max.y, m.points[i + 1]);
        max.z = Math.max(max.z, m.points[i + 2]);
      }
    const k = Number(tallText) / Math.max(0.0001, max.y - min.y);
    const [mx, mz] = [(min.x + max.x) / 2, (min.z + max.z) / 2];
    const sink = /cove/.test(file) && kind === "rock" ? 0.1 : 0;
    // (each piece as drawn at size 1: its middle from the spot, its size, its bottom and top above the ground)
    out[kind + "@" + file.replace(/_lite$/, "").replace(/^(tree|rock|bush|flower|log|stump|pine|plant|pond)_/, "")] = {
      pieces: own.map((q) => Object.assign({ cx: r3((q.x - mx) * k), cz: r3((q.z - mz) * k), y0: r3((q.y0 - min.y) * k - sink), y1: r3((q.y1 - min.y) * k - sink) }, q.round ? { r: r3(q.round * k) } : { hx: r3(q.hx * k), hz: r3(q.hz * k), rot: r3(q.r) }, q.soft ? { soft: true } : {}, q.water ? { water: true } : {})),
    };
  }
  // (a spot with no name: the model the drawing picks there, from these lists)
  for (const [kind, list] of Object.entries(pickLists())) out["pick:" + kind] = list;
  return out;
}
const TRUNKS = join(ROOT, "js", "world", "physics", "trunks.js");
// (each kind's list of models and how often each is picked, as render/nature.js draws them at full quality: for a spot
// with no name, physics picks the same model the drawing does)
const pickLists = () => {
  const src = readFileSync(join(ROOT, "js", "world", "render", "nature.js"), "utf8");
  const entries = (text) => [...text.matchAll(/(?:ours\("|\[")([a-z0-9_]+)\.glb"\)?, ([\d.]+)(?:, ([\d.]+))?/g)].map((m) => [m[1].replace(/_lite$/, "").replace(/^(tree|rock|bush|flower|log|stump|pine|plant|pond)_/, ""), m[3] === undefined ? 1 : Number(m[3])]);
  const block = (start) => {
    const i = src.indexOf(start);
    let depth = 0;
    for (let j = src.indexOf("[", i); j < src.length; j++) {
      if (src[j] === "[") depth++;
      if (src[j] === "]" && --depth === 0) return src.slice(i, j + 1);
    }
    return "";
  };
  return { tree: entries(block("const leafy = [")), pine: entries(block("  pine: [")), bush: entries(block("  bush: [")), rock: entries(block("  rock: [")), log: entries(block("  log: [")), stump: entries(block("  stump: [")), waterfall: entries(block("  waterfall: [")) };
};
const kitFiles = () => {
  const src = readFileSync(join(ROOT, "js", "world", "render", "kits.js"), "utf8");
  const block = src.slice(src.indexOf("const blenderModels = {"), src.indexOf("};", src.indexOf("const blenderModels = {")));
  return [...block.matchAll(/"(kit\.[a-z0-9_]+)": "([a-z0-9_]+\.glb)"/g)].map((m) => [m[1], m[2]]);
};
const trunksText = (fits) =>
  "// Made by tools/collide.mjs from the models (render/nature.js's trees, pines and rocks): don't edit. Each one's real\n" +
  "// collision pieces (built into each model: docs/COLLISION.md) as drawn at size 1: middle from the spot (before\n" +
  "// turning), size, bottom and top; pick:kind: the models a spot with no name is picked from, and how often.\n" +
  "// physics/shapes.js natureShape\n" +
  "export const TRUNKS = " + JSON.stringify(fits, null, 0).replace(/\},"/g, '},\n  "').replace(/^\{/, "{\n  ").replace(/\}\}$/, "},\n}") + ";\n";

const registry = JSON.parse(readFileSync(join(ASSETS, "registry.json"), "utf8"));
const models = registry.items.filter((i) => typeof i.file === "string" && /\.(glb|gltf)$/.test(i.file));
// ----- The report: every model's collision against the model itself (docs/COLLISION.md) -----
// For each model, as the game draws it: its solid body between 0.25 m (lower, you step onto it) and 1.7 m (your height; a tree's leaves aren't
// solid: only its bark), sampled every 3 cm, and the shapes that stop you there (built into the model, or else what the
// game works out). Missed: how much of its body no shape covers (you'd walk into it). Too big: how much of its shapes'
// floor has nothing of it within 15 cm (an unseen wall). Worst first.
//   node tools/collide.mjs --report
function bodyPoints(meshes, toDrawn, lo, hi, skip) {
  const cells = new Map();
  for (const m of meshes) {
    // (leaves and flowers don't stop you, on any model: a pergola's roses, a hedge's leaf cards)
    if (/^COL_/.test(m.node) || (skip && skip(m)) || /leaf|leaves|needle|bloom|petal|blossom|flower/i.test(m.name)) continue;
    const p = m.points;
    const count = m.indices ? m.indices.length : p.length / 3;
    for (let i = 0; i + 2 < count; i += 3) {
      const v = (m.indices ? [m.indices[i], m.indices[i + 1], m.indices[i + 2]] : [i, i + 1, i + 2]).map((q) => toDrawn(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]));
      if (Math.max(v[0][1], v[1][1], v[2][1]) < lo || Math.min(v[0][1], v[1][1], v[2][1]) > hi) continue;
      const n = Math.max(1, Math.ceil(Math.max(...[[0, 1], [0, 2], [1, 2]].map(([a, b]) => Math.hypot(v[a][0] - v[b][0], v[a][1] - v[b][1], v[a][2] - v[b][2]))) / 0.03));
      for (let a = 0; a <= n; a++)
        for (let b = 0; a + b <= n; b++) {
          const [u, w] = [a / n, b / n];
          const y = v[0][1] * (1 - u - w) + v[1][1] * u + v[2][1] * w;
          if (y < lo || y > hi) continue;
          const x = v[0][0] * (1 - u - w) + v[1][0] * u + v[2][0] * w;
          const z = v[0][2] * (1 - u - w) + v[1][2] * u + v[2][2] * w;
          const key = Math.round(x / 0.05) + "," + Math.round(z / 0.05);
          if (!cells.has(key)) cells.set(key, [x, y, z]);
        }
    }
  }
  return [...cells.values()];
}
// (shapes in the drawn model's metres: { x, z, r, hx, hz, round, y0, y1 } (y0, y1 undefined: from the ground up): is
// x, y, z inside one (5 cm round it)?)
function covered(shapes, x, y, z) {
  for (const q of shapes) {
    if (q.y0 !== undefined && (y < q.y0 - 0.05 || y > q.y1 + 0.05)) continue;
    if (q.round) {
      if (Math.hypot(x - q.x, z - q.z) <= q.round + 0.05) return true;
      continue;
    }
    const [c, s] = [Math.cos(q.r || 0), Math.sin(q.r || 0)];
    const lx = (x - q.x) * c - (z - q.z) * s;
    const lz = (x - q.x) * s + (z - q.z) * c;
    if (Math.abs(lx) <= q.hx + 0.05 && Math.abs(lz) <= q.hz + 0.05) return true;
  }
  return false;
}
function judgeFit(name, body, shapes, builtIn) {
  if (!body.length) return null;
  const out = body.filter(([x, y, z]) => !covered(shapes, x, y, z));
  const missed = out.length / body.length;
  if (process.argv.includes("--where") && process.argv.includes(name)) for (const p of out.slice(0, 400).filter((_, n) => n % 20 === 0)) console.log("  missed at " + p.map((v) => v.toFixed(2)).join(", "));
  // (too big: the shapes' floor every 5 cm, at your height, with none of the model within 15 cm)
  let floor = 0;
  let empty = 0;
  const near = new Set(body.map(([x, , z]) => Math.round(x / 0.15) + "," + Math.round(z / 0.15)));
  const has = (x, z) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => near.has(Math.round(x / 0.15) + a + "," + (Math.round(z / 0.15) + b))));
  for (const q of shapes) {
    if (q.y0 !== undefined && q.y0 > 1.7) continue;
    const R = q.round || Math.hypot(q.hx, q.hz);
    for (let x = q.x - R; x <= q.x + R; x += 0.05)
      for (let z = q.z - R; z <= q.z + R; z += 0.05) {
        if (!covered([Object.assign({}, q, { y0: undefined })], x, 1, z)) continue;
        floor++;
        if (!has(x, z)) empty++;
      }
  }
  return { name, builtIn, missed, tooBig: floor ? empty / floor : 0 };
}
if (process.argv.includes("--report")) {
  const rows = [];
  const kept = JSON.parse(readFileSync(OUT, "utf8"));
  // (registry models, drawn at their width: as tests/node/lib/world.mjs)
  for (const item of models) {
    const m = kept.models[item.id];
    const file = join(ASSETS, item.file);
    if (!m || !existsSync(file) || item.collide === "surface") continue;
    const [minX, minY, minZ, maxX, maxY, maxZ] = m.box;
    const k = ((item.w || 1) / Math.max(maxX - minX, maxZ - minZ, 0.01)) * (/^furniture\./.test(item.id) ? 0.75 : 1);
    // (hung up (a wall lantern, a shelf: its registry raise): its body that high)
    const raise = Number.isFinite(Number(item.raise)) ? Number(item.raise) : 0;
    const body = bodyPoints(readGltf(file).meshes, (x, y, z) => [x * k, (y - minY) * k + raise, z * k], 0.25, 1.7);
    const own = m.collision || item.collision;
    const shapes = own ? own.map((q) => ({ x: q.x * k, z: q.z * k, r: q.r, hx: q.hx * k, hz: q.hz * k, round: q.round ? q.round * k : 0, y0: (q.y0 - minY) * k + raise, y1: (q.y1 - minY) * k + raise })).filter((q) => !q.soft) : Array.isArray(item.bumps) && item.bumps.length ? item.bumps.map((b) => ({ x: b.x * k, z: b.z * k, r: b.r || 0, hx: b.hx * k, hz: b.hz * k, round: b.round ? b.round * k : 0 })) : [];
    const row = judgeFit(item.id, body, shapes, Boolean(own));
    if (row) rows.push(row);
  }
  // (nature: trees (their bark), rocks, waterfalls, as render/nature.js draws them: physics/trunks.js)
  const { TRUNKS } = await import(new URL("../js/world/physics/trunks.js", import.meta.url).href + "?" + Date.now());
  const src = readFileSync(join(ROOT, "js", "world", "render", "nature.js"), "utf8");
  for (const [, file, prefix, tallText] of [...src.matchAll(/(?:ours\("|\[")((tree|pine|rock|leafy|pond_waterfall|falls_column|bush|log|stump)[a-z0-9_]*)\.glb"\)?, ([\d.]+)/g)].filter((q) => !/_lite$/.test(q[1]))) {
    const kind = ["pine", "rock", "bush", "log", "stump"].includes(prefix) ? prefix : /waterfall|falls/.test(prefix) ? "waterfall" : "tree";
    const fit = TRUNKS[kind + "@" + file.replace(/^(tree|rock|pine|pond)_/, "")];
    const path = existsSync(join(ASSETS, "sunrise", file + ".glb")) ? join(ASSETS, "sunrise", file + ".glb") : join(ASSETS, "nature", file + ".glb");
    if (!fit || !existsSync(path)) continue;
    const meshes = readGltf(path).meshes;
    const look = meshes.filter((q) => !/^COL_/.test(q.node));
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (const q of look) for (let i = 0; i < q.points.length; i += 3) [x0, y0, z0, x1, y1, z1] = [Math.min(x0, q.points[i]), Math.min(y0, q.points[i + 1]), Math.min(z0, q.points[i + 2]), Math.max(x1, q.points[i]), Math.max(y1, q.points[i + 1]), Math.max(z1, q.points[i + 2])];
    const k = Number(tallText) / Math.max(0.0001, y1 - y0);
    const skip = kind === "tree" || kind === "pine" ? (q) => !q.solid || /leaf|leaves|needle|bloom|petal|blossom/i.test(q.name) : kind === "waterfall" ? (q) => !/fall/i.test(q.name) || /foam|mist/i.test(q.name) : null;
    const body = bodyPoints(meshes, (x, y, z) => [(x - (x0 + x1) / 2) * k, (y - y0) * k, (z - (z0 + z1) / 2) * k], 0.25, 1.7, skip);
    const shapes = fit.pieces ? fit.pieces.filter((q) => !q.soft).map((q) => (q.hx !== undefined ? { x: q.cx, z: q.cz, r: q.rot, hx: q.hx, hz: q.hz, y0: q.y0, y1: q.y1 } : { x: q.cx, z: q.cz, round: q.r, y0: q.y0, y1: q.y1 })) : [{ x: fit.cx, z: fit.cz, round: fit.r }];
    const row = judgeFit("nature." + kind + "@" + file.replace(/^(tree|rock|pine|pond)_/, ""), body, shapes, Boolean(fit.pieces));
    if (row) rows.push(row);
  }
  const pct = (v) => (Math.round(v * 100) + "%").padStart(5);
  const bad = rows.filter((r) => r.missed > 0.02 || r.tooBig > 0.35).sort((a, b) => Math.max(b.missed, b.tooBig / 2) - Math.max(a.missed, a.tooBig / 2));
  console.log("model".padEnd(34) + " built in   missed  too big");
  for (const r of bad) console.log(r.name.padEnd(34) + (r.builtIn ? " yes     " : " no      ") + pct(r.missed) + "   " + pct(r.tooBig));
  console.log("\n" + rows.length + " models: " + rows.filter((r) => r.builtIn).length + " with collision built in; " + bad.length + " need work (over 2% of the body missed, or over 35% of the shapes with nothing there)");
  process.exit(0);
}
if (process.argv.includes("--check")) {
  // (up to date: every model's entry there, with its file's hash now)
  const kept = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { models: {} };
  const stale = kept.code === CODE ? [] : ["(physics/shapes.js changed)"];
  for (const item of models) {
    const file = join(ASSETS, item.file);
    if (!existsSync(file)) continue;
    const want = kept.models[item.id];
    const { hash } = readGltf(file);
    if (!want || want.hash !== hash || Boolean(want.surface) !== (item.collide === "surface")) stale.push(item.id);
  }
  if (!existsSync(TRUNKS) || readFileSync(TRUNKS, "utf8") !== trunksText(natureFits())) stale.push("(js/world/physics/trunks.js)");
  for (const [id, file] of kitFiles()) {
    const path = join(ASSETS, "sunrise", file);
    if (existsSync(path) && (!kept.kits || !kept.kits[id] || kept.kits[id].hash !== readGltf(path).hash)) stale.push(id);
  }
  if (stale.length) {
    console.error("World's collision file is out of date for " + stale.length + " model(s) (" + stale.slice(0, 5).join(", ") + (stale.length > 5 ? "…" : "") + "): run node tools/collide.mjs");
    process.exit(1);
  }
  console.log("World collision file: " + models.length + " models up to date");
} else {
  const out = { version: VERSION, code: CODE, about: "made by tools/collide.mjs: don't edit", models: {} };
  for (const item of models) {
    const m = measure(item);
    if (m) out.models[item.id] = m;
  }
  // (the kits made in Blender (render/kits.js blenderModels): drawn as they are, so measured as they are)
  out.kits = {};
  for (const [id, file] of kitFiles()) {
    const m = measure({ file: "sunrise/" + file });
    if (m) out.kits[id] = m;
  }
  writeFileSync(OUT, JSON.stringify(out));
  writeFileSync(TRUNKS, trunksText(natureFits()));
  console.log("wrote " + OUT + ": " + Object.keys(out.models).length + " models");
}
