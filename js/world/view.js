// Sunrise World: a world on screen (phase 1). From its saved pieces
// (chunks of 16 × 16 tiles) to the 3D scene: the ground, the things, the
// nature, and the little extras (grass tufts and flowers, worked out from
// the tiles, so they don't need saving).
//   showWorld(canvas, { chunks, quality, camera }) → { view, stop, … }
// It also says where things are, for walking (phase 2): the ground's height
// at any spot, and each thing's footprint (bumps) and seats.
// A chunk's data: { v: 1, tiles: 256 letters (". " sea, s sand, g grass,
// p path; row by row), objects: [{ a: asset id, x, z (tiles, in the chunk),
// r: turn (radians), w: how wide (tiles) }] }

import { createWorldView, makeGround, THREE } from "./engine3d.js";
import { trees, pines, rocks, flowers, grass, dock, seeded } from "./nature.js";
import { loadRegistry, model } from "./assets.js";
import { makeCottage } from "./cottage.js";

export const CHUNK = 16;
const kinds = { s: "sand", g: "grass", p: "path" };

export async function showWorld(canvas, options) {
  const chunks = options.chunks || [];
  // The whole world's size in tiles (phase 1: a few chunks, all loaded)
  let maxX = 0;
  let maxZ = 0;
  for (const c of chunks) {
    maxX = Math.max(maxX, (c.cx + 1) * CHUNK);
    maxZ = Math.max(maxZ, (c.cz + 1) * CHUNK);
  }
  const size = Math.max(maxX, maxZ, CHUNK);
  const byKey = {};
  for (const c of chunks) byKey[c.cx + "," + c.cz] = c.data;
  // The tile at (i, j) in the whole world: "grass", "sand", "path" or null (sea)
  const kindAt = function (i, j) {
    if (i < 0 || j < 0) return null;
    const data = byKey[Math.floor(i / CHUNK) + "," + Math.floor(j / CHUNK)];
    if (!data || typeof data.tiles !== "string") return null;
    return kinds[data.tiles[(j % CHUNK) * CHUNK + (i % CHUNK)]] || null;
  };

  const view = await createWorldView(canvas, { quality: options.quality });
  const ground = makeGround(size, kindAt);
  view.scene.add(ground.mesh);
  const half = size / 2;
  // A place in tiles → in the scene (the world's middle is the scene's middle)
  const at = (i, j) => [i - half, j - half];
  const topAt = (i, j) => {
    const k = kindAt(Math.floor(i), Math.floor(j));
    return k ? ground.height[k] : -0.2;
  };
  view.controls.target.set(0, 0.4, 0);
  view.controls.maxDistance = size * 1.6;
  if (options.camera && Array.isArray(options.camera.p) && Array.isArray(options.camera.t)) {
    view.camera.position.fromArray(options.camera.p);
    view.controls.target.fromArray(options.camera.t);
  } else {
    // (a tall phone screen: further back, so the whole island fits)
    const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    const k = aspect < 1 ? Math.min(2.4, 0.95 / aspect) : 1;
    view.camera.position.set(size * 0.55 * k, size * 0.5 * k, size * 0.7 * k);
  }
  view.controls.update();

  // The things: nature (drawn many at once), the cottage, official models
  const nature = { "nature.tree": [], "nature.pine": [], "nature.rock": [] };
  const wanted = [];
  for (const c of chunks) {
    for (const o of (c.data && c.data.objects) || []) {
      const i = c.cx * CHUNK + Number(o.x);
      const j = c.cz * CHUNK + Number(o.z);
      if (!Number.isFinite(i) || !Number.isFinite(j)) continue;
      const [x, z] = at(i, j);
      if (nature[o.a]) nature[o.a].push({ x, z, y: topAt(i, j), size: Number(o.w) || 1, turn: Number(o.r) || 0 });
      else wanted.push({ o, x, z, y: topAt(i, j) });
    }
  }
  // (what you bump into: trunks and rocks; a rock you can jump onto)
  const bumps = [];
  for (const s of nature["nature.tree"]) bumps.push({ x: s.x, z: s.z, round: 0.24 * s.size, top: 9 });
  for (const s of nature["nature.pine"]) bumps.push({ x: s.x, z: s.z, round: 0.26 * s.size, top: 9 });
  for (const s of nature["nature.rock"]) bumps.push({ x: s.x, z: s.z, round: 0.3 * s.size, top: s.y + 0.2 * s.size });
  if (nature["nature.tree"].length) view.scene.add(trees(nature["nature.tree"]));
  if (nature["nature.pine"].length) view.scene.add(pines(nature["nature.pine"]));
  if (nature["nature.rock"].length) view.scene.add(rocks(nature["nature.rock"]));

  // The little extras on the grass: tufts and flowers (from the tiles, not saved)
  const tufts = [];
  const blooms = [];
  const taken = new Set(wanted.map((w) => Math.floor(w.x + half) + "," + Math.floor(w.z + half)));
  for (let i = 0; i < size; i++)
    for (let j = 0; j < size; j++) {
      if (kindAt(i, j) !== "grass" || taken.has(i + "," + j)) continue;
      const r = seeded(i * 7919 + j * 104729 + 1);
      const [x, z] = at(i, j);
      const n = Math.floor(r() * 3 * view.quality.extras);
      for (let k = 0; k < n; k++) tufts.push({ x: x + r(), z: z + r(), y: ground.height.grass, size: 0.8 + r() * 0.5, turn: r() * 6 });
      if (r() < 0.12 * view.quality.extras) for (let k = 0; k < 3; k++) blooms.push({ x: x + 0.2 + r() * 0.6, z: z + 0.2 + r() * 0.6, y: ground.height.grass, size: 1, turn: r() * 6 });
    }
  if (tufts.length) view.scene.add(grass(tufts));
  if (blooms.length) view.scene.add(flowers(blooms));

  const registry = await loadRegistry(options.assetsBase);
  const placed = [];
  const seats = [];
  const docks = [];
  await Promise.all(
    wanted.map(async function ({ o, x, z, y }) {
      let thing;
      let sit = null;
      if (o.a === "sunrise.cottage") thing = makeCottage();
      else if (o.a === "sunrise.dock") thing = dock(Number(o.w) || 6);
      else {
        try {
          thing = await model(o.a);
        } catch (problem) {
          return; // (a thing that isn't there any more: skipped, the rest still shows)
        }
        const box = new THREE.Box3().setFromObject(thing);
        const s = box.getSize(new THREE.Vector3());
        const k = o.w ? Number(o.w) / Math.max(s.x, s.z) : 1;
        thing.scale.setScalar(k);
        thing.position.y = -box.min.y * k;
        sit = (registry.byId[o.a] || {}).sit || null;
      }
      const holder = new THREE.Group();
      holder.add(thing);
      holder.position.set(x, o.a === "sunrise.dock" ? 0 : y, z);
      holder.rotation.y = Number(o.r) || 0;
      view.scene.add(holder);
      placed.push(o.a);
      // Its footprint (a box, turned with it) and, for a chair or a bench, its seat
      const r = Number(o.r) || 0;
      const turn = (lx, lz) => [x + lx * Math.cos(r) + lz * Math.sin(r), z - lx * Math.sin(r) + lz * Math.cos(r)];
      if (o.a === "sunrise.dock") {
        const length = Number(o.w) || 6;
        docks.push({ x, z, r, hx: 0.7, hz: length / 2, top: 0.38 });
        return;
      }
      const box = new THREE.Box3().setFromObject(thing);
      let [minX, maxX, minZ, maxZ] = [box.min.x, box.max.x, box.min.z, box.max.z];
      if (o.a === "sunrise.cottage") [minX, maxX, minZ, maxZ] = [-1.9, 1.9, -1.5, 1.95]; // (the walls and the doorstep, not the roof)
      const [cx, cz] = turn((minX + maxX) / 2, (minZ + maxZ) / 2);
      const bump = { x: cx, z: cz, r, hx: (maxX - minX) / 2, hz: (maxZ - minZ) / 2, top: y + box.max.y };
      bumps.push(bump);
      if (sit) {
        const [sx, sz] = turn((minX + maxX) / 2, (minZ + maxZ) / 2 + (maxZ - minZ) * (sit.z || 0));
        seats.push({ a: o.a, x: sx, z: sz, y: y + box.max.y * sit.y, r, bump });
      }
    }),
  );
  // The ground's height at a spot (in the scene); null: the sea
  const groundAt = function (x, z) {
    for (const d of docks) {
      const dx = x - d.x;
      const dz = z - d.z;
      const lx = dx * Math.cos(d.r) - dz * Math.sin(d.r);
      const lz = dx * Math.sin(d.r) + dz * Math.cos(d.r);
      if (Math.abs(lx) <= d.hx && Math.abs(lz) <= d.hz) return d.top;
    }
    const k = kindAt(Math.floor(x + half), Math.floor(z + half));
    return k ? ground.height[k] : null;
  };
  return {
    view,
    size,
    placed,
    groundAt,
    bumps,
    seats,
    camera: () => ({ p: view.camera.position.toArray().map((v) => Math.round(v * 100) / 100), t: view.controls.target.toArray().map((v) => Math.round(v * 100) / 100) }),
    stop: () => view.stop(),
  };
}
