// The Explore world's layout (docs/design/EXPLORE_WORLD_PRD.md): the places,
// roads, rivers and regions laid out by hand from the product owner's map,
// and the helpers for lines. Plain data (land/: no Three.js); land/explore.js
// makes the world from it.
export const EXPLORE = { version: 2, width: 4096, depth: 3072, seed: 20270220 };

export const MID = 16; // (the Town Plaza's fountain)
export const HW = EXPLORE.width / 2;
export const HD = EXPLORE.depth / 2;
export const SEA_FLOOR = -2.2;
export const WATER_LINE = -0.03;
export const RUN = 4.2; // (running speed, m a second: people/walk.js)
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const round2 = (v) => Math.round(v * 100) / 100;
// (a place on the map: u from -1 (west edge) to 1 (east), v from -1 (north edge) to 1 (south))
export const P = (u, v) => [MID + u * HW, MID + v * HD];
export const DIRS = [
  [1, 0], [0.92388, 0.382683], [0.707107, 0.707107], [0.382683, 0.92388], [0, 1], [-0.382683, 0.92388], [-0.707107, 0.707107], [-0.92388, 0.382683],
  [-1, 0], [-0.92388, -0.382683], [-0.707107, -0.707107], [-0.382683, -0.92388], [0, -1], [0.382683, -0.92388], [0.707107, -0.707107], [0.92388, -0.382683],
];

// ----- The regions (the picture's layout) -----
export const TOWN = { r: 150, blend: 90, level: 3, plaza: 34 }; // (round the fountain: level; the paved plaza; shops along its streets)
export const RING = 110; // (the town's ring road)
export const CLOCK = [MID, MID - 30]; // (the clock tower, at the plaza's north edge)
export const CASTLE = { at: P(-0.04, -0.6), r: 300, top: 40, spot: P(-0.04, -0.62), spotR: 70 };
export const WATCH = P(0.34, -0.235); // (the Mountain Region's watchtower, by the river)
export const PEAKS = P(0.555, -0.425); // (the foot of the Snowy Peaks, by the frozen waterfall)
export const EVENT = P(-0.74, -0.8); // (Event Island: floating over the north-west sea)
export const NW_SEA = { at: P(-0.95, -1.0), r: 650 };
export const FOREST = { tree: P(-0.7, -0.2) }; // (the giant tree: the tree house)
export const LAKE = { at: P(-0.3, -0.12), r: 180, bank: 26, isle: P(-0.315, -0.135), isleR: 16 };
export const VILLAGE = { at: P(0.42, -0.05), r: 140, blend: 70, level: 4, loop: 80 };
export const GARDEN = { at: P(0.3, 0.25), r: 60, blend: 50, level: 3.5 };
export const FARM = { at: P(-0.55, 0.38), rx: 360, rz: 260, level: 3.2, barn: P(-0.4, 0.25), windmill: P(-0.66, 0.237) };
export const ISLE = { at: P(0.58, 0.82), r: 150 }; // (Luminous Isle)
export const VOLCANO = { at: P(0.88, 0.9), r: 75, top: 38 };
export const BAY = { at: P(0.55, 0.82), r: 430 }; // (the south-east bay: Luminous Isle is in it)

// (smooth lines through hand-placed points (Catmull-Rom), a point every `step` m)
export function smoothLine(ctrl, step) {
  const pts = [];
  for (let k = 0; k < ctrl.length - 1; k++) {
    const p0 = ctrl[Math.max(0, k - 1)];
    const p1 = ctrl[k];
    const p2 = ctrl[k + 1];
    const p3 = ctrl[Math.min(ctrl.length - 1, k + 2)];
    const len = Math.sqrt((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2);
    const n = Math.max(1, Math.ceil(len / step));
    for (let s = 0; s < n; s++) {
      const t = s / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3);
      pts.push([at(0), at(1)]);
    }
  }
  pts.push(ctrl[ctrl.length - 1].slice());
  return pts;
}
// (a ring of points round a middle)
export const ringOf = (c, r) => DIRS.map(([ux, uz]) => [c[0] + ux * r, c[1] + uz * r]).concat([[c[0] + r, c[1]]]);
export const ringAt = (k) => [MID + DIRS[k][0] * RING, MID + DIRS[k][1] * RING];

// The roads (3 m of packed earth): the town's ring and streets, the village's loop, the garden's
// paths, and one from the ring to each region
export const ROADS = [
  { name: "ring", w: 3, ctrl: ringOf([MID, MID], RING) },
  { name: "street north", w: 3, ctrl: [[MID, MID - 38], [MID, MID - RING]] },
  { name: "street south", w: 3, ctrl: [[MID, MID + TOWN.plaza], [MID, MID + RING]] },
  { name: "street east", w: 3, ctrl: [[MID + TOWN.plaza, MID], [MID + RING, MID]] },
  { name: "street west", w: 3, ctrl: [[MID - TOWN.plaza, MID], [MID - RING, MID]] },
  { name: "to the castle", w: 3, to: "castle", ctrl: [ringAt(12), P(-0.005, -0.15), P(-0.02, -0.25), P(-0.035, -0.36), P(-0.04, -0.46), P(-0.04, -0.565)] },
  { name: "to the mountains", w: 3, to: "mountains", ctrl: [ringAt(14), P(0.08, -0.1), P(0.16, -0.16), P(0.24, -0.205), P(0.3, -0.225), [WATCH[0] - 14, WATCH[1]]] },
  { name: "to the snowy peaks", w: 3, to: "peaks", ctrl: [[WATCH[0] + 12, WATCH[1]], P(0.39, -0.27), P(0.44, -0.315), P(0.49, -0.36), P(0.525, -0.4), PEAKS] },
  { name: "to the village", w: 3, to: "village", ctrl: [ringAt(0), P(0.12, -0.01), P(0.22, -0.03), P(0.3, -0.045), [VILLAGE.at[0] - VILLAGE.loop, VILLAGE.at[1]]] },
  { name: "village loop", w: 3, ctrl: ringOf(VILLAGE.at, VILLAGE.loop) },
  { name: "to the garden", w: 3, to: "garden", ctrl: [ringAt(2), P(0.1, 0.1), P(0.18, 0.17), P(0.24, 0.22), [GARDEN.at[0] - GARDEN.r, GARDEN.at[1]]] },
  { name: "garden path east-west", w: 2, ctrl: [[GARDEN.at[0] - GARDEN.r, GARDEN.at[1]], [GARDEN.at[0] - 8, GARDEN.at[1]]] },
  { name: "garden path east", w: 2, ctrl: [[GARDEN.at[0] + 8, GARDEN.at[1]], [GARDEN.at[0] + GARDEN.r, GARDEN.at[1]]] },
  { name: "garden path north", w: 2, ctrl: [[GARDEN.at[0], GARDEN.at[1] - GARDEN.r], [GARDEN.at[0], GARDEN.at[1] - 8]] },
  { name: "garden path south", w: 2, ctrl: [[GARDEN.at[0], GARDEN.at[1] + 8], [GARDEN.at[0], GARDEN.at[1] + GARDEN.r]] },
  { name: "to the beach", w: 3, to: "beach", ctrl: [ringAt(4), P(0.02, 0.2), P(0.05, 0.36), P(0.09, 0.52), P(0.13, 0.66), P(0.15, 0.76)] },
  { name: "to the lake", w: 3, to: "lake", ctrl: [ringAt(8), P(-0.1, -0.04), P(-0.16, -0.07), P(-0.19, -0.09)] },
  { name: "to the forest", w: 3, to: "forest", ctrl: [ringAt(10), P(-0.12, -0.24), P(-0.22, -0.29), P(-0.34, -0.3), P(-0.46, -0.27), P(-0.58, -0.23), P(-0.68, -0.205)] },
  { name: "to the farm", w: 3, to: "farm", ctrl: [ringAt(6), P(-0.1, 0.12), P(-0.2, 0.2), P(-0.3, 0.255), P(-0.38, 0.265)] },
];
// The rivers (always at the sea's level, in gentle valleys): from the castle's cliffs to the lake;
// from the Snowy Peaks' waterfall down the mountains' valley to the castle river; from the lake
// south to the sea, between the farm and the beach
export const RIVERS = [
  { name: "the castle river", w: [6, 12], ctrl: [P(0.13, -0.55), P(0.13, -0.42), P(0.1, -0.3), P(0.05, -0.21), P(-0.04, -0.175), P(-0.15, -0.15), LAKE.at] },
  { name: "the mountain river", w: [5, 9], ctrl: [P(0.57, -0.46), P(0.5, -0.38), P(0.42, -0.31), P(0.32, -0.27), P(0.22, -0.27), P(0.1, -0.3)] },
  { name: "the lake's river", w: [11, 18], ctrl: [LAKE.at, P(-0.31, 0.02), P(-0.29, 0.18), P(-0.27, 0.34), P(-0.25, 0.5), P(-0.22, 0.66), P(-0.2, 0.82), P(-0.19, 0.98)] },
];
// The regions' names and middles (for the map, and the stages after this one)
export const EXPLORE_REGIONS = [
  { id: "town", name: "Town Plaza", at: [MID, MID] },
  { id: "castle", name: "Castle Kingdom", at: CASTLE.at },
  { id: "mountains", name: "Mountain Region", at: P(0.34, -0.42) },
  { id: "peaks", name: "Snowy Peaks", at: P(0.72, -0.68) },
  { id: "event", name: "Event Island", at: EVENT, sky: true },
  { id: "forest", name: "Forest", at: P(-0.68, -0.25) },
  { id: "lake", name: "River & Lake", at: LAKE.at },
  { id: "village", name: "Residential Village", at: VILLAGE.at },
  { id: "garden", name: "Flower Garden", at: GARDEN.at },
  { id: "farm", name: "Farm Fields", at: FARM.at },
  { id: "beach", name: "Beach & Harbor", at: P(0.17, 0.8) },
  { id: "isle", name: "Luminous Isle", at: ISLE.at },
  { id: "volcano", name: "Volcano islet", at: VOLCANO.at },
];

// (lines, looked up quickly: which segments are near a spot)
export function lineIndex(lines, step) {
  const CELL = 64;
  const cells = new Map();
  for (const line of lines) {
    line.pts = smoothLine(line.ctrl, step); // (fine: where houses, railings and the checks go)
    const pts = smoothLine(line.ctrl, 8); // (coarser for looking up: under 10 cm off on these curves, and 4 × quicker)
    let along = 0;
    let total = 0;
    for (let k = 1; k < pts.length; k++) total += Math.sqrt((pts[k][0] - pts[k - 1][0]) ** 2 + (pts[k][1] - pts[k - 1][1]) ** 2);
    line.length = total;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      const len = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
      const seg = { a, b, len, line, t0: total ? along / total : 0, t1: total ? (along + len) / total : 1, x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) };
      along += len;
      const key = Math.floor((a[0] + b[0]) / 2 / CELL) * 65536 + Math.floor((a[1] + b[1]) / 2 / CELL);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(seg);
    }
  }
  // (the nearest line to x, z within 64 m: { d, line, t (0 at its start, 1 at its end) }, or null.
  // The last answer kept: the land asks for the same spot's height, ground and biome one after another)
  let lastX = NaN;
  let lastZ = NaN;
  let last = null;
  return function (x, z) {
    if (x === lastX && z === lastZ) return last;
    let best = null;
    const ci = Math.floor(x / CELL);
    const cj = Math.floor(z / CELL);
    for (let a = ci - 1; a <= ci + 1; a++)
      for (let b = cj - 1; b <= cj + 1; b++)
        for (const s of cells.get(a * 65536 + b) || []) {
          const m = best ? best.d : 64;
          if (x < s.x0 - m || x > s.x1 + m || z < s.z0 - m || z > s.z1 + m) continue; // (too far to be nearer)
          const dx = s.b[0] - s.a[0];
          const dz = s.b[1] - s.a[1];
          const k = s.len ? clamp01(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (s.len * s.len)) : 0;
          const px = s.a[0] + dx * k;
          const pz = s.a[1] + dz * k;
          const d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2);
          if (d <= 64 && (!best || d < best.d)) best = { d, line: s.line, t: s.t0 + (s.t1 - s.t0) * k, dx: dx / (s.len || 1), dz: dz / (s.len || 1) };
        }
    lastX = x;
    lastZ = z;
    last = best;
    return best;
  };
}
