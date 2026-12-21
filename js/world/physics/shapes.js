// What stops you in Sunrise World, as walking feels it (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2): each placed
// thing's shapes (boxes, circles, docks, walked-on surfaces), worked out the same in the game (render/view.js) and in
// Node's checks (tests/node/world-walk.mjs). Plain JavaScript: no drawing, no page, no clock. The scene's metres.
//   a shape: { x, z, r, hx, hz, round, top, e }   (round: a circle's radius; top: how high; e: the thing, for vehicles)
//   a dock:  { x, z, r, hx, hz, top, hump? }      (you walk on it; a bridge's hump: higher in the middle)
//   gap(shape, x, z)                              how far a spot is from a shape's edge (inside: 0)
//   natureShapes(kind, x, z, r, w, y, variant)    a tree's, rock's, bush's… shapes (its pieces: trunk, crown…), or null
//   actorShapes(id, open)                         an actor's (a chest, a door, the windmill…), in its own space
//   bridgeShapes(e, x, z, k)                      the stone bridge: { dock, walls }
//   slicesOf(points, minY, tall)                  a model's outline in 24 slices of its height (its points: x, y, z)
//   footOf(slices, tall, k)                       its outline below your height (REACH), or null: { cx, cz, hx, hz }
//   surfaceGrid(eachTriangle, box)                its top seen from above on a 20 cm grid (to walk on it)
//   collisionOf(parts)                            a model's built-in collision (its COL_ parts, made in Blender:
//                                                 docs/COLLISION.md): [{ x, z, r, hx, hz, round, y0, y1 }] in its own metres
//   placeCollision(shapes, e, x, z, k, base)      those shapes where the thing is (turned, sized; base: its bottom's height)
import { TRUNKS } from "./trunks.js";
import { seeded } from "../util/random.js";

export const REACH = 1.7; // (how high a thing's outline counts: what you'd bump into)
// (the stone bridge's shape, in its model's metres: half its length, half the way between its parapets, where their
// middles are, how high its ends are and how much higher its middle)
export const BRIDGE = { half: 3.0, inside: 0.74, wall: 0.85, end: 0.16, rise: 0.8 };
// (nature you walk through)
export const WALK_THROUGH = new Set(["nature.flowers", "nature.fern", "nature.mushrooms", "nature.reeds", "nature.lily", "nature.plant", "nature.border"]);

export function gap(b, x, z) {
  if (b.round) return Math.hypot(x - b.x, z - b.z) - b.round;
  const dx = x - b.x;
  const dz = z - b.z;
  const lx = dx * Math.cos(b.r) - dz * Math.sin(b.r);
  const lz = dx * Math.sin(b.r) + dz * Math.cos(b.r);
  const cx = Math.max(-b.hx, Math.min(b.hx, lx));
  const cz = Math.max(-b.hz, Math.min(b.hz, lz));
  return Math.hypot(lx - cx, lz - cz);
}

// A nature thing's shape (kind: "nature.tree" …; w its size; y the ground under it), or null: none of its own
// A spot's own random numbers (where it is, in the scene's metres): render/nature.js picks the model drawn there with it,
// and natureShapes the same model's collision
export const spotRandom = (x, z) => seeded(((Math.round(x * 100) * 73856093) ^ (Math.round(z * 100) * 19349663) ^ 0x5bd1e995) >>> 0);
// (which model of a kind a spot with no name gets: as render/nature.js pickModels, from the same list and weights
// (physics/trunks.js "pick:kind", from nature.js by tools/collide.mjs))
function pickedVariant(short, x, z) {
  const list = TRUNKS["pick:" + short];
  if (!list || !list.length) return null;
  const u = spotRandom(x, z)();
  const total = list.reduce((a, [, w]) => a + w, 0);
  if (!total) return list[Math.floor(u * list.length)][0];
  let left = u * total;
  for (const [name, w] of list) if ((left -= w) < 0) return name;
  return list[list.length - 1][0];
}
// A tree's, a pine's, a rock's, a bush's, a log's, a stump's, a waterfall's shapes where it stands (turned with it, w its
// size): the pieces built into its model (trunk, crown…: physics/trunks.js, from the model by tools/collide.mjs; one with
// no name: the model drawn at its spot). null: nothing (flowers, ferns, a model with nothing at your height)
export function natureShapes(kind, x, z, r, w, y, variant) {
  const short = kind.slice(7);
  const named = variant && TRUNKS[short + "@" + variant] ? variant : pickedVariant(short, x, z);
  const fit = ["tree", "pine", "rock", "waterfall", "bush", "log", "stump"].includes(short) && named ? TRUNKS[short + "@" + named] : null;
  const [c, s] = [Math.cos(r || 0), Math.sin(r || 0)];
  const at = (cx, cz) => [x + (cx * c + cz * s) * w, z + (-cx * s + cz * c) * w];
  if (fit && fit.pieces) {
    return stacked(fit.pieces.map((p) => {
      const [px, pz] = at(p.cx, p.cz);
      // (a box (a stone): turned with it; falling water: a wall at any height, never walked into, over or stood on)
      const box = p.hx !== undefined ? { r: (r || 0) + (p.rot || 0), hx: p.hx * w, hz: p.hz * w } : { round: p.r * w, hx: p.r * w, hz: p.r * w };
      return Object.assign({ x: px, z: pz, y0: y + p.y0 * w, top: y + p.y1 * w }, box, p.soft ? { soft: true } : {}, p.water ? { under: true, top: 99 } : {});
    }));
  }
  return null;
}

// A nature thing's outline when it has no shape of its own (a waterfall, a flower bed…): { x, z, r, hx, hz, y0, y1 }
const GROWN_TALL = { "nature.tree": 2.2, "nature.pine": 1.9, "nature.rock": 0.45, "nature.bush": 0.8, "nature.flowers": 0.35, "nature.fern": 0.42, "nature.mushrooms": 0.28, "nature.log": 0.42, "nature.stump": 0.43, "nature.reeds": 1.1, "nature.lily": 0.1, "nature.waterfall": 2.1, "nature.plant": 0.6, "nature.border": 0.9 };
const GROWN_WIDE = { "nature.tree": 0.6, "nature.pine": 0.55, "nature.rock": 0.38, "nature.bush": 0.5, "nature.flowers": 0.45, "nature.fern": 0.45, "nature.mushrooms": 0.22, "nature.log": 0.8, "nature.stump": 0.42, "nature.reeds": 0.25, "nature.lily": 0.55, "nature.waterfall": 1.6, "nature.plant": 0.35, "nature.border": 1.3 };
export function grownFoot(kind, x, z, r, w, y) {
  // (a flower bed: long and narrow, turned with it, the size of its soil)
  if (kind === "nature.border") return { x, z, r, hx: 1.4 * w, hz: 0.8 * w, y0: y, y1: y + 0.9 * w };
  const tall = GROWN_TALL[kind];
  const wide = GROWN_WIDE[kind];
  return { x, z, r: 0, hx: wide * w, hz: wide * w, y0: y, y1: y + tall * w, round: true };
}
// Where a thing stands (its foot's height): on the ground (top: the ground's height there); a dock, a boat, a sailboat and
// an animal of the water: at the sea; lily pads: on the water, or the ground where there's none
export function settleY(id, kind, top, onWater) {
  if (id === "sunrise.dock" || id === "sunrise.boat" || id === "kit.sailboat" || id === "landmark.rowboat_cove" || onWater) return 0;
  if (kind === "nature.lily") return Math.max(top, -0.04);
  return top;
}
// (a nature thing's id → its kind: "nature.rock@cove_big" → "nature.rock")
export const kindOfId = (id) => {
  const m = /^(nature\.[a-z]+)@([a-z_]+)$/.exec(id || "");
  return m ? m[1] : id;
};

const WALL = -0.5 + 0.06; // (a door stands on its tile's back edge, like a wall)
// An actor's shapes, in its own space (x, z from its middle, top from its foot): render/actors.js's things
export function actorShapes(id, open) {
  if (id === "sunrise.chest") return [{ x: 0, z: 0, hx: 0.36, hz: 0.24, top: 0.55 }];
  if (id === "sunrise.lamp") return [{ x: 0, z: 0, hx: 0.1, hz: 0.1, top: 1.8 }];
  // (the garden lantern: its post and foot, and its hanging basket, at head height, out on its arm)
  if (id === "sunrise.lantern") return [{ x: 0, z: 0, hx: 0.18, hz: 0.18, top: 2.3 }, { x: 0.34, z: 0, hx: 0.12, hz: 0.12, top: 1.5 }];
  if (id === "sunrise.lantern_ground") return [{ x: 0, z: 0, hx: 0.15, hz: 0.15, top: 0.45 }];
  if (id === "sunrise.windmill" || id === "sunrise.windmill_cove") return [{ x: 0, z: 0, hx: 1.8, hz: 1.8, top: 9 }];
  if (id === "sunrise.door")
    return [{ x: -0.465, z: WALL, hx: 0.035, hz: 0.06, top: 1.8 }, { x: 0.465, z: WALL, hx: 0.035, hz: 0.06, top: 1.8 }].concat(open ? [] : [{ x: 0, z: WALL, hx: 0.43, hz: 0.06, top: 1.8 }]);
  if (/^sunrise\.person_/.test(id)) return [{ x: 0, z: 0, hx: 0.22, hz: 0.22, top: 1.3 }];
  if (id === "sunrise.kart") return [{ x: 0, z: 0, hx: 0.36, hz: 0.55, top: 0.55 }];
  return []; // (a portal: walk into it)
}

// Shapes in a thing's own space, placed (turned with it, k its size; y its foot), the thing kept on each
export function placed(list, e, x, z, k, y) {
  return list.map((b) => ({ x: x + b.x * k * Math.cos(e.r) + b.z * k * Math.sin(e.r), z: z - b.x * k * Math.sin(e.r) + b.z * k * Math.cos(e.r), r: e.r, hx: b.hx * k, hz: b.hz * k, round: b.round ? b.round * k : b.round, top: y + b.top * k, e }));
}

// The stone bridge: you walk over its hump (a dock) between its parapets (walls)
export function bridgeShapes(e, x, z, k) {
  const dock = { x, z, r: e.r, hx: BRIDGE.half * k, hz: BRIDGE.inside * k, top: e.y + BRIDGE.end * k, hump: { y: e.y, end: BRIDGE.end * k, rise: BRIDGE.rise * k, half: BRIDGE.half * k } };
  const walls = [-1, 1].map((side) => {
    const along = side * BRIDGE.wall * k;
    return { x: x + along * Math.sin(e.r), z: z + along * Math.cos(e.r), r: e.r, hx: BRIDGE.half * k, hz: 0.1 * k, top: e.y + 1.5 * k };
  });
  return { dock, walls };
}

// A dock's top at a spot, or null: not on it (a bridge's hump: a curve along its length)
export function dockTop(d, x, z) {
  const dx = x - d.x;
  const dz = z - d.z;
  const lx = dx * Math.cos(d.r) - dz * Math.sin(d.r);
  const lz = dx * Math.sin(d.r) + dz * Math.cos(d.r);
  if (Math.abs(lx) > d.hx || Math.abs(lz) > d.hz) return null;
  if (!d.hump) return d.top;
  const along = lx / d.hump.half;
  return d.hump.y + d.hump.end + d.hump.rise * (1 - along * along);
}

// A model's outline in 24 slices of its height: each { x0, x1, z0, z1 } or empty. eachPoint(fn) calls fn(x, y, z) for
// every corner of the model (its own metres)
export function slicesOf(eachPoint, minY, tall) {
  const list = [];
  eachPoint(function (x, y, z) {
    const n = Math.max(0, Math.min(23, Math.floor(((y - minY) / tall) * 24)));
    const s = list[n] || (list[n] = { x0: x, x1: x, z0: z, z1: z });
    s.x0 = Math.min(s.x0, x);
    s.x1 = Math.max(s.x1, x);
    s.z0 = Math.min(s.z0, z);
    s.z1 = Math.max(s.z1, z);
  });
  return list;
}
// Its outline below your height (k: its size), or null (nothing low down): its middle and half-widths, sized
export function footOf(slices, tall, k) {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  slices.forEach(function (s, n) {
    if (!s || (n / 24) * tall * k >= REACH) return;
    x0 = Math.min(x0, s.x0);
    x1 = Math.max(x1, s.x1);
    z0 = Math.min(z0, s.z0);
    z1 = Math.max(z1, s.z1);
  });
  if (!(x1 >= x0)) return null;
  return { cx: ((x0 + x1) / 2) * k, cz: ((z0 + z1) / 2) * k, hx: ((x1 - x0) / 2) * k, hz: ((z1 - z0) / 2) * k };
}

// A model's top surface, to walk on (how games collide with shapes that aren't boxes): its solid triangles laid onto a
// 20 cm grid seen from above, each square keeping the highest point over it; small holes closed. eachTriangle(fn) calls
// fn(ax, ay, az, bx, by, bz, cx, cy, cz) for each solid triangle (its own metres; not see-through cards). Where nothing
// is: -Infinity. box: { min: { x, z }, max: { x, z } }
export function surfaceGrid(eachTriangle, box) {
  const cell = 0.2;
  const x0 = box.min.x;
  const z0 = box.min.z;
  const nx = Math.ceil((box.max.x - x0) / cell) + 1;
  const nz = Math.ceil((box.max.z - z0) / cell) + 1;
  const h = new Float32Array(nx * nz).fill(-Infinity);
  eachTriangle(function (ax, ay, az, bx, by, bz, cx, cy, cz) {
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(d) < 1e-8) return; // (an upright face: its edges are other faces' too)
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / cell));
    const i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx, cx) - x0) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / cell));
    const j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz, cz) - z0) / cell));
    for (let j = j0; j <= j1; j++)
      for (let k = i0; k <= i1; k++) {
        const px = x0 + k * cell;
        const pz = z0 + j * cell;
        const w1 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d;
        const w2 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d;
        const w3 = 1 - w1 - w2;
        if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
        const y = w1 * ay + w2 * by + w3 * cy;
        if (y > h[j * nx + k]) h[j * nx + k] = y;
      }
  });
  // (small holes closed: a square lower than rock on both sides within 0.6 m (a crack between slabs, a gap in the grid)
  // is as high as the lower side, so you never drop into one; looked at across and along, twice)
  for (let pass = 0; pass < 2; pass++)
    for (const [di, dj] of [[1, 0], [0, 1]])
      for (let j = 0; j < nz; j++)
        for (let k = 0; k < nx; k++) {
          const here = h[j * nx + k];
          let a = -Infinity;
          let b = -Infinity;
          for (let s = 1; s <= 3; s++) {
            const [i1, j1, i2, j2] = [k - di * s, j - dj * s, k + di * s, j + dj * s];
            if (i1 >= 0 && j1 >= 0) a = Math.max(a, h[j1 * nx + i1]);
            if (i2 < nx && j2 < nz) b = Math.max(b, h[j2 * nx + i2]);
          }
          const fill = Math.min(a, b);
          if (fill > here + 0.24) h[j * nx + k] = fill;
        }
  return { x0, z0, cell, nx, nz, h };
}

// A placed surface: { x, z, r, k, y0, s, reach } (y0: its own 0 in the scene); its top at a spot, or null
export function surfaceTop(f, x, z) {
  const dx = x - f.x;
  const dz = z - f.z;
  if (dx * dx + dz * dz > f.reach * f.reach) return null;
  const mx = (dx * Math.cos(f.r) - dz * Math.sin(f.r)) / f.k;
  const mz = (dx * Math.sin(f.r) + dz * Math.cos(f.r)) / f.k;
  const i = Math.round((mx - f.s.x0) / f.s.cell);
  const j = Math.round((mz - f.s.z0) / f.s.cell);
  if (i < 0 || j < 0 || i >= f.s.nx || j >= f.s.nz) return null;
  const h = f.s.h[j * f.s.nx + i];
  if (h === -Infinity || h === null) return null;
  return f.y0 + h * f.k;
}

// A model's built-in collision (docs/COLLISION.md, MODEL_COLLISION_PRD.md): its parts named COL_box_* and COL_cyl_*
// (parts: [{ name, points: [x, y, z, …] in the model's own metres, y up }]), as upright boxes and cylinders with their
// bottom (y0) and top (y1). A box: the smallest turned rectangle round its bottom's corners; a cylinder: round its middle
export function collisionOf(parts) {
  const out = [];
  for (const part of parts) {
    const kind = /^COL_(box|cyl|crown|water)/.exec(part.name || "");
    if (!kind) continue;
    const p = part.points;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 1; i < p.length; i += 3) [y0, y1] = [Math.min(y0, p[i]), Math.max(y1, p[i])];
    const foot = [];
    for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i + 1] - y0) < 1e-4 && !foot.some(([x, z]) => Math.abs(x - p[i]) < 1e-4 && Math.abs(z - p[i + 2]) < 1e-4)) foot.push([p[i], p[i + 2]]);
    const cx = foot.reduce((a, q) => a + q[0], 0) / foot.length;
    const cz = foot.reduce((a, q) => a + q[1], 0) / foot.length;
    if (kind[1] === "cyl" || kind[1] === "crown" || kind[1] === "water") {
      const round = Math.max(...foot.map(([x, z]) => Math.hypot(x - cx, z - cz)));
      // (soft: a tree's leaves: there for the camera, never in your way when you walk; water: falling water, a wall at
      // any height, never stood on)
      out.push(Object.assign({ x: cx, z: cz, r: 0, hx: round, hz: round, round, y0, y1 }, kind[1] === "crown" ? { soft: true } : {}, kind[1] === "water" ? { water: true } : {}));
      continue;
    }
    // (a box: turned as its sides are: the turn that fits it in the smallest rectangle)
    let best = null;
    for (let a = 0; a < foot.length; a++)
      for (let b = a + 1; b < foot.length; b++) {
        const r = Math.atan2(-(foot[b][1] - foot[a][1]), foot[b][0] - foot[a][0]);
        const [c, s] = [Math.cos(r), Math.sin(r)];
        const lx = foot.map(([x, z]) => (x - cx) * c - (z - cz) * s);
        const lz = foot.map(([x, z]) => (x - cx) * s + (z - cz) * c);
        const hx = (Math.max(...lx) - Math.min(...lx)) / 2;
        const hz = (Math.max(...lz) - Math.min(...lz)) / 2;
        if (!best || hx * hz < best.hx * best.hz - 1e-9) best = { r, hx, hz };
      }
    out.push({ x: cx, z: cz, r: best ? best.r : 0, hx: best ? best.hx : 0, hz: best ? best.hz : 0, y0, y1 });
  }
  return out;
}
// A model's built-in collision where a thing is: at x, z (its model's middle), turned by e.r, k times its size, its
// model's bottom at base (the scene's metres)
export function placeCollision(shapes, e, x, z, k, base) {
  const [c, s] = [Math.cos(e.r || 0), Math.sin(e.r || 0)];
  return stacked(shapes.map((q) => ({
    x: x + (q.x * c + q.z * s) * k,
    z: z + (-q.x * s + q.z * c) * k,
    r: (e.r || 0) + q.r,
    hx: q.hx * k,
    hz: q.hz * k,
    round: q.round ? q.round * k : undefined,
    y0: base + q.y0 * k,
    top: q.water ? 99 : base + q.y1 * k,
    soft: q.soft || undefined,
    under: q.water || undefined,
  })));
}

// (pieces of one thing stacked (a trunk's two bands): one with another sitting on its top is never stood on ("under"))
export function stacked(list) {
  for (const a of list)
    if (list.some((b) => b !== a && !b.soft && b.y0 !== undefined && Math.abs(b.y0 - a.top) < 0.03 && Math.hypot(a.x - b.x, a.z - b.z) < (a.round || Math.hypot(a.hx, a.hz)) + (b.round || Math.hypot(b.hx, b.hz))))
      a.under = true;
  return list;
}
