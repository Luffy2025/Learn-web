// The Explore world, laid out from the product owner's picture
// (docs/design/EXPLORE_WORLD_PRD.md): 4096 × 3072 m, north up, Sunrise Village
// in the middle (its fountain at tile 16, 16). Round it: the Frostpeak
// Mountains (north), the Castle District on a high plateau (north-east), the
// Verdant Forest (west), the Golden Fields Farm (east), Silverfall Valley with
// its waterfalls and lake (south-west), Blossom Beach (south), Luminous Isle
// over the water (south-east), a volcano islet (far south-east); rivers from
// the mountains and the castle's cliffs to the sea, roads from the village to
// every place, bridges where they cross.
// Too big to work out all at once: heights and ground anywhere, at once; what
// grows, a piece (16 × 16 tiles) at a time, when it's asked for. The same for
// everyone: only + − × ÷, sqrt and floor go into where things are.
//   const world = makeExplore(seed)
//   world.heightAt(x, z), world.kindAt(x, z, h, steep), world.biomeAt(x, z)
//   world.objectsIn(cx, cz)    a piece's things, in its own numbers
//   world.bounds               in pieces: [first x, first z, past x, past z]
//   world.check()              the rules' checks (docs/SUNRISE_MY_LAND_GENERATION_RULES.md
//                              section 12) on a 4 m grid, and the report's maps
import { noiseFrom, randomFrom, mix } from "../util/random.js";

export const EXPLORE = { version: 1, width: 4096, depth: 3072, seed: 20270220 };

const MID = 16; // (the village's fountain)
const HW = EXPLORE.width / 2;
const HD = EXPLORE.depth / 2;
const SEA_FLOOR = -2.2;
const WATER_LINE = -0.03;
const VILLAGE_LEVEL = 3; // (the village: level ground, 3 m above the sea)
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const round2 = (v) => Math.round(v * 100) / 100;
// (a place on the map: u from -1 (west edge) to 1 (east), v from -1 (north edge) to 1 (south))
const P = (u, v) => [MID + u * HW, MID + v * HD];
const DIRS = [
  [1, 0], [0.92388, 0.382683], [0.707107, 0.707107], [0.382683, 0.92388], [0, 1], [-0.382683, 0.92388], [-0.707107, 0.707107], [-0.92388, 0.382683],
  [-1, 0], [-0.92388, -0.382683], [-0.707107, -0.707107], [-0.382683, -0.92388], [0, -1], [0.382683, -0.92388], [0.707107, -0.707107], [0.92388, -0.382683],
];

// ----- The places (the picture's layout) -----
const VILLAGE = { r: 150, blend: 90 }; // (round the fountain: level, its houses and streets)
const RING = 110; // (the village's ring road)
const CASTLE = { at: P(0.64, -0.6), r: 330, top: 42, spot: P(0.665, -0.625), spotR: 75 }; // (the plateau; the castle's place, stage 2)
const VALLEY = { at: P(-0.74, 0.36), r: 300, top: 34, cliff: [0.85, 0.53] }; // (Silverfall: a plateau, its cliffs facing the valley)
const LAKE = { at: P(-0.37, 0.14), r: 115, bank: 26 };
const FARM = { at: P(0.55, 0.1), rx: 380, rz: 250, level: 3.2, barn: P(0.63, 0.03), windmill: P(0.41, -0.04) };
const FOREST = { tree: P(-0.75, -0.25) }; // (the giant old tree in its clearing: the treehouse, stage 2)
const ISLE = { at: P(0.58, 0.82), r: 150 }; // (Luminous Isle)
const VOLCANO = { at: P(0.86, 0.9), r: 75, top: 38 };
const BAY = { at: P(0.48, 0.8), r: 430 }; // (the south-east bay: Luminous Isle is in it)

// (smooth lines through hand-placed points (Catmull-Rom), a point every `step` m)
function smoothLine(ctrl, step) {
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
// (a ring of points round the fountain)
const ringOf = (r) => DIRS.map(([ux, uz]) => [MID + ux * r, MID + uz * r]).concat([[MID + r, MID]]);
const ringAt = (k) => [MID + DIRS[k][0] * RING, MID + DIRS[k][1] * RING];

// The roads (3 m of packed earth): the ring, the four streets from the square to it, and one from the ring to each place
const ROADS = [
  { name: "ring", w: 3, ctrl: ringOf(RING) },
  { name: "street north", w: 3, ctrl: [[MID, MID - 13], [MID, MID - RING]] },
  { name: "street south", w: 3, ctrl: [[MID, MID + 13], [MID, MID + RING]] },
  { name: "street east", w: 3, ctrl: [[MID + 13, MID], [MID + RING, MID]] },
  { name: "street west", w: 3, ctrl: [[MID - 13, MID], [MID - RING, MID]] },
  { name: "to the mountains", w: 3, to: "mountains", ctrl: [ringAt(12), P(0.01, -0.17), P(-0.02, -0.28), P(0.0, -0.37)] },
  { name: "to the castle", w: 3, to: "castle", ctrl: [ringAt(14), P(0.12, -0.14), P(0.24, -0.21), P(0.36, -0.3), P(0.47, -0.4), P(0.56, -0.5), P(0.63, -0.585)] },
  { name: "to the farm", w: 3, to: "farm", ctrl: [ringAt(0), P(0.15, 0.02), P(0.28, 0.05), P(0.4, 0.07), P(0.5, 0.1)] },
  { name: "to the beach", w: 3, to: "beach", ctrl: [ringAt(4), P(0.01, 0.2), P(0.04, 0.38), P(0.06, 0.55), P(0.07, 0.7), P(0.075, 0.8)] },
  { name: "to the forest", w: 3, to: "forest", ctrl: [ringAt(8), P(-0.13, -0.02), P(-0.24, -0.07), P(-0.36, -0.14), P(-0.5, -0.2), P(-0.62, -0.24), P(-0.72, -0.25)] },
  { name: "to the valley", w: 3, to: "valley", ctrl: [ringAt(6), P(-0.1, 0.14), P(-0.2, 0.24), P(-0.3, 0.34), P(-0.42, 0.44), P(-0.5, 0.5)] },
];
// The rivers (always at the sea's level, in gentle valleys): from the mountains past the village to the
// lake, on to the sea; from the castle's cliffs to the south-east bay; from Silverfall's cliffs to the lake
const RIVERS = [
  { name: "the mountain river", w: [6, 11], ctrl: [P(0.02, -0.44), P(-0.03, -0.33), P(-0.1, -0.2), P(-0.17, -0.1), P(-0.24, 0.0), P(-0.31, 0.08), LAKE.at] },
  { name: "the lake's river", w: [11, 18], ctrl: [LAKE.at, P(-0.34, 0.28), P(-0.36, 0.42), P(-0.32, 0.58), P(-0.29, 0.74), P(-0.27, 0.95)] },
  { name: "the castle river", w: [6, 13], ctrl: [P(0.7, -0.37), P(0.6, -0.22), P(0.48, -0.1), P(0.36, 0.02), P(0.31, 0.18), P(0.34, 0.36), P(0.38, 0.56)] },
  { name: "Silverfall stream", w: [5, 8], ctrl: [P(-0.6, 0.31), P(-0.52, 0.25), P(-0.45, 0.19), LAKE.at] },
];
// The places to get to (the checks: each must be reachable on foot from the village)
const PLACES = {
  village: [MID, MID + 24],
  mountains: P(0.0, -0.37),
  castle: CASTLE.spot,
  farm: FARM.at,
  beach: P(0.075, 0.8),
  forest: FOREST.tree,
  valley: P(-0.5, 0.5),
  lake: P(-0.37, 0.04),
};

// (lines, looked up quickly: which segments are near a spot)
function lineIndex(lines, step) {
  const CELL = 64;
  const cells = new Map();
  const segs = [];
  for (const line of lines) {
    const pts = smoothLine(line.ctrl, step);
    line.pts = pts;
    let along = 0;
    let total = 0;
    for (let k = 1; k < pts.length; k++) total += Math.sqrt((pts[k][0] - pts[k - 1][0]) ** 2 + (pts[k][1] - pts[k - 1][1]) ** 2);
    line.length = total;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1];
      const b = pts[k];
      const len = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
      const seg = { a, b, len, line, t0: total ? along / total : 0, t1: total ? (along + len) / total : 1 };
      along += len;
      segs.push(seg);
      const key = Math.floor((a[0] + b[0]) / 2 / CELL) * 65536 + Math.floor((a[1] + b[1]) / 2 / CELL);
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(seg);
    }
  }
  // (the nearest line to x, z within 64 m: { d, line, t (0 at its start, 1 at its end) }, or null)
  return function (x, z) {
    let best = null;
    const ci = Math.floor(x / CELL);
    const cj = Math.floor(z / CELL);
    for (let a = ci - 1; a <= ci + 1; a++)
      for (let b = cj - 1; b <= cj + 1; b++)
        for (const s of cells.get(a * 65536 + b) || []) {
          const dx = s.b[0] - s.a[0];
          const dz = s.b[1] - s.a[1];
          const k = s.len ? clamp01(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (s.len * s.len)) : 0;
          const px = s.a[0] + dx * k;
          const pz = s.a[1] + dz * k;
          const d = Math.sqrt((x - px) ** 2 + (z - pz) ** 2);
          if (!best || d < best.d) best = { d, line: s.line, t: s.t0 + (s.t1 - s.t0) * k, dx: dx / (s.len || 1), dz: dz / (s.len || 1) };
        }
    return best;
  };
}

export function makeExplore(seed) {
  const s = (seed === undefined ? EXPLORE.seed : seed) >>> 0;
  const noise = noiseFrom(s);
  const roads = ROADS.map((r) => Object.assign({}, r));
  const rivers = RIVERS.map((r) => Object.assign({}, r));
  const roadNear = lineIndex(roads, 2);
  const riverNear = lineIndex(rivers, 3);
  const dist = (a, x, z) => Math.sqrt((x - a[0]) ** 2 + (z - a[1]) ** 2);

  // ----- How far inland (metres; under 0, the sea): the main land (a rounded block, uneven
  // coast), less the south-east bay; Luminous Isle and the volcano islet on their own -----
  const inlandAt = function (x, z) {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    const a = u / 0.9;
    const b = v / 0.86;
    const q = a * a * a * a + b * b * b * b;
    let main = (1 - Math.sqrt(Math.sqrt(q))) * 1350 + noise(x, z, 320, 3, 211) * 120;
    main = Math.min(main, dist(BAY.at, x, z) - BAY.r - noise(x, z, 90, 2, 215) * 40);
    const isle = ISLE.r - dist(ISLE.at, x, z) + noise(x, z, 40, 2, 217) * 25;
    const volcano = VOLCANO.r - dist(VOLCANO.at, x, z);
    return Math.max(main, isle, volcano);
  };
  // (a plateau: its top, with cliffs on most sides and a gentle slope on one: `gentle` (a direction) and how wide)
  const plateau = function (p, x, z, cliffDir, cliffsFace) {
    const dx = x - p.at[0];
    const dz = z - p.at[1];
    const d = Math.sqrt(dx * dx + dz * dz) + noise(x, z, 60, 2, 223) * 14;
    if (d > p.r + 330) return 0;
    const facing = ((dx * cliffDir[0] + dz * cliffDir[1]) / (Math.sqrt(dx * dx + dz * dz) || 1)) * (cliffsFace ? 1 : -1);
    const width = 12 + 300 * ease(0.25, 0.75, -facing);
    return p.top * ease(p.r + width, p.r, d);
  };
  const toVillageFromCastle = (() => {
    const dx = MID - CASTLE.at[0];
    const dz = MID - CASTLE.at[1];
    const l = Math.sqrt(dx * dx + dz * dz);
    return [dx / l, dz / l];
  })();
  // (a ridge for the mountains: sharp tops, smooth valleys, 0 … 1)
  const ridge = function (x, z) {
    let sum = 0;
    let w = 1;
    for (const [size, amp, shift] of [[420, 0.55, 73], [190, 0.3, 79], [90, 0.15, 83]]) {
      let n = 1 - Math.abs(noise(x, z, size, 1, shift)) * 2.6;
      n = n < 0 ? 0 : n * n;
      sum += n * amp * w;
      w = 0.6 + 0.4 * clamp01(n * 1.6);
    }
    return sum;
  };
  const mountainsAt = (x, z) => {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.36, -0.62, v) * ease(-0.62, -0.38, u) * ease(0.74, 0.52, u) * ease(CASTLE.r * 0.7, CASTLE.r + 260, dist(CASTLE.at, x, z)); // (not on the castle's plateau)
  };
  const forestAt = (x, z) => {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.28, -0.42, u) * ease(0.12, -0.02, v) * ease(-0.78, -0.62, v) * ease(-0.98, -0.9, u);
  };
  const farmAt = (x, z) => {
    const dx = (x - FARM.at[0]) / FARM.rx;
    const dz = (z - FARM.at[1]) / FARM.rz;
    return ease(1.25, 0.95, Math.sqrt(dx * dx + dz * dz));
  };
  const valleyFloor = (x, z) => {
    // (between Silverfall's cliffs and the lake: low, gentle)
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.66, -0.56, u) * ease(-0.3, -0.42, u) * ease(0.06, 0.16, v) * ease(0.66, 0.54, v);
  };

  // ----- The land's height -----
  const heightAt = function (x, z) {
    const inland = inlandAt(x, z);
    if (inland < 0) return Math.max(SEA_FLOOR, 0.1 + inland * 0.05); // (the sea, shelving gently)
    // (rolling meadows; rougher hills in the forest; level farm fields)
    const forest = forestAt(x, z);
    let h = 3 + noise(x, z, 260, 3, 31) * 7 * ease(40, 300, inland) + noise(x, z, 70, 2, 37) * (1.2 + 5 * forest);
    if (h < 1.6) h = 1.6 - (1.6 - h) * 0.2; // (hollows level out: meadows, not puddles)
    h += forest * 6 * (0.5 + noise(x, z, 140, 2, 41));
    const farm = farmAt(x, z);
    if (farm > 0) h += (FARM.level - h) * farm;
    h -= valleyFloor(x, z) * (h - 2.2) * 0.8;
    // (the mountains)
    const m = mountainsAt(x, z);
    if (m > 0) h += m * m * (45 + ridge(x, z) * 240);
    // (the castle's plateau (gentle towards the village) and Silverfall's (cliffs towards the valley))
    h += plateau(CASTLE, x, z, toVillageFromCastle, false);
    h += plateau(VALLEY, x, z, VALLEY.cliff, true);
    // (the village: level)
    const r = Math.sqrt((x - MID) ** 2 + (z - MID) ** 2);
    if (r < VILLAGE.r + VILLAGE.blend) h += (VILLAGE_LEVEL - h) * ease(VILLAGE.r + VILLAGE.blend, VILLAGE.r, r);
    // (the volcano islet: a cone, a crater on top)
    const vd = dist(VOLCANO.at, x, z);
    if (vd < VOLCANO.r) h = Math.max(h, vd > 12 ? VOLCANO.top * (1 - vd / VOLCANO.r) : VOLCANO.top * (1 - 12 / VOLCANO.r) - (12 - vd) * 0.7);
    // (the rivers and the lake: water at the sea's level, gently sloping banks)
    const river = riverNear(x, z);
    if (river && h < 60) {
      const w = (river.line.w[0] + (river.line.w[1] - river.line.w[0]) * river.t) / 2;
      const bank = w + 16;
      if (river.d < bank) h += (1.3 - h) * ease(bank, w, river.d);
      if (river.d < w) h += (-1.1 - h) * ease(w, w * 0.3, river.d);
    }
    const ld = dist(LAKE.at, x, z) - LAKE.r - noise(x, z, 50, 2, 91) * 30;
    if (ld < LAKE.bank) h += (1.2 - h) * ease(LAKE.bank, 2, ld);
    if (ld < 2) h += (-1.6 - h) * ease(2, -30, ld);
    // (the beach: down gently to the sea)
    const shore = 0.1 + inland * 0.06;
    h = shore + (h - shore) * ease(4, 45, inland);
    // (the roads: bridges over the water, never under it)
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2 + 3) {
      const deck = 1.6 * ease(road.line.w / 2 + 3, road.line.w / 2 + 1, road.d);
      if (h < deck) h = deck;
    }
    return h;
  };

  // ----- What the ground is -----
  const sandWidth = (x, z) => {
    const u = (x - MID) / HW;
    const beach = ease(-0.25, -0.12, u) * ease(0.32, 0.2, u) * ease(0.6, 0.72, (z - MID) / HD); // (Blossom Beach: wide)
    return 6 + noise(x, z, 30, 2, 71) * 6 + beach * 60;
  };
  const kindAt = function (x, z, h, steep) {
    if (h < WATER_LINE) return ".";
    const r2 = (x - MID) ** 2 + (z - MID) ** 2;
    if (r2 < 14 * 14) return "k"; // (the fountain square: pale stone)
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2) {
      const river = riverNear(x, z);
      return river && river.d < (river.line.w[1] + 8) / 2 ? "k" : "p"; // (a bridge: stone)
    }
    const vd = dist(VOLCANO.at, x, z);
    if (vd < VOLCANO.r - 6) return vd < 12 ? "d" : "k";
    if (h > 118 + noise(x, z, 40, 2, 51) * 30) return "w"; // (snow)
    if ((steep || 0) > 1.3 || (h > 70 && (steep || 0) > 0.7)) return "k"; // (cliffs, bare rock)
    const field = fieldAt(x, z);
    if (field) return field;
    if (inlandAt(x, z) < sandWidth(x, z) && h < 4.5) return "s";
    return "g";
  };
  // (the farm's fields: rows of crops in rectangles, grass lanes between)
  const FIELD_W = 46;
  const FIELD_D = 30;
  const fieldAt = function (x, z) {
    if (farmAt(x, z) < 0.98) return null;
    const fx = x - (FARM.at[0] - FARM.rx * 0.7);
    const fz = z - (FARM.at[1] - FARM.rz * 0.6);
    if (fx < 0 || fz < 0) return null;
    const a = fx % (FIELD_W + 6);
    const b = fz % (FIELD_D + 6);
    if (a >= FIELD_W || b >= FIELD_D) return null;
    const col = Math.floor(fx / (FIELD_W + 6));
    const row = Math.floor(fz / (FIELD_D + 6));
    if (col > 7 || row > 4) return null;
    if ((col + row * 3) % 4 === 3) return null; // (a pasture: grass, for the animals)
    return Math.floor(b / 1.5) % 2 === 0 ? "d" : "g"; // (rows)
  };
  const fieldOf = function (x, z) {
    if (farmAt(x, z) < 0.98) return null;
    const fx = x - (FARM.at[0] - FARM.rx * 0.7);
    const fz = z - (FARM.at[1] - FARM.rz * 0.6);
    if (fx < 0 || fz < 0) return null;
    const col = Math.floor(fx / (FIELD_W + 6));
    const row = Math.floor(fz / (FIELD_D + 6));
    if (col > 7 || row > 4) return null;
    return { col, row, pasture: (col + row * 3) % 4 === 3, x0: FARM.at[0] - FARM.rx * 0.7 + col * (FIELD_W + 6), z0: FARM.at[1] - FARM.rz * 0.6 + row * (FIELD_D + 6) };
  };
  // (woods: the forest, and pockets of wood elsewhere)
  const POCKET = 0.18;
  const pocketAt = (x, z) => noise(x, z, 110, 3, 171) + forestAt(x, z) * 0.6 + mountainsAt(x, z) * 0.25;
  const biomeAt = function (x, z) {
    const r2 = (x - MID) ** 2 + (z - MID) ** 2;
    if (r2 < VILLAGE.r * VILLAGE.r || farmAt(x, z) > 0.9) return "o";
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2 + 2) return "o";
    if (forestAt(x, z) > 0.5 || pocketAt(x, z) > POCKET) return "f";
    if (mountainsAt(x, z) > 0.4) return "c";
    return "m";
  };

  // ----- The things put by hand (by the plan): the square, the village's houses and lanterns,
  // the farm's fences, sunflowers and windmill, the dock and boat, bridges' railings, waterfalls,
  // the isle's arch and gazebo, the giant tree. Worked out once, kept by piece -----
  const placed = [];
  const put = (a, x, z, r, w) => placed.push({ a, x: round2(x), z: round2(z), r: round2(r || 0), w: round2(w || 1) });
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  // (the fountain square, as the town had it)
  put("kit.fountain", MID, MID, 0, 1);
  for (const [sx, sz, turn] of [[1, 1, 3.93], [-1, 1, 2.36], [1, -1, 5.5], [-1, -1, 0.79]]) {
    put("kit.bench", MID + sx * 0.7071 * 8.5, MID + sz * 0.7071 * 8.5, turn, 1);
    put("sunrise.lantern", MID + sx * 0.7071 * 11.5, MID + sz * 0.7071 * 11.5, 0, 1);
    put("kit.bed_tulips", MID + sx * 0.7071 * 5.5, MID + sz * 0.7071 * 5.5, turn, 1);
  }
  // (houses along the village's streets and ring, facing them; lanterns along them)
  const houses = [];
  const HOUSE_KINDS = ["village.house", "village.cottage", "village.townhouse", "village.bakery", "village.tower_house", "village.house", "village.cottage"];
  {
    const rnd = randomFrom(mix(s, 31));
    for (const road of roads) {
      if (!/ring|street/.test(road.name)) continue;
      const pts = road.pts;
      for (let k = 2; k < pts.length - 1; k += 11) {
        const [x, z] = pts[k];
        const dx = pts[k + 1][0] - pts[k - 1][0];
        const dz = pts[k + 1][1] - pts[k - 1][1];
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        for (const side of [-1, 1]) {
          const hx = x - (dz / l) * 10 * side;
          const hz = z + (dx / l) * 10 * side;
          const rr = Math.sqrt((hx - MID) ** 2 + (hz - MID) ** 2);
          if (rr < 30 || rr > VILLAGE.r - 8) continue;
          const near = roadNear(hx, hz);
          if (near && near.d < 7) continue;
          if (houses.some((h) => (h.x - hx) ** 2 + (h.z - hz) ** 2 < 19 * 19)) continue;
          houses.push({ x: hx, z: hz });
          put(HOUSE_KINDS[Math.floor(rnd() * HOUSE_KINDS.length)], hx, hz, face(hx, hz, x, z), 1);
        }
        if (k % 22 === 2) put("sunrise.lantern", x + (dz / l) * 2.6, z - (dx / l) * 2.6, 0, 1);
      }
    }
  }
  // (the farm: a wooden fence round each field and pasture, sunflowers in some, the windmill, the barn's place)
  {
    for (let col = 0; col < 8; col++)
      for (let row = 0; row < 5; row++) {
        const x0 = FARM.at[0] - FARM.rx * 0.7 + col * (FIELD_W + 6);
        const z0 = FARM.at[1] - FARM.rz * 0.6 + row * (FIELD_D + 6);
        if (!fieldOf(x0 + FIELD_W / 2, z0 + FIELD_D / 2)) continue;
        const pasture = (col + row * 3) % 4 === 3;
        for (let x = 0; x < FIELD_W; x++) {
          put("kit.fence_wood", x0 + x + 0.5, z0 - 0.5, 0, 1);
          if (x < FIELD_W / 2 - 2 || x > FIELD_W / 2 + 1) put("kit.fence_wood", x0 + x + 0.5, z0 + FIELD_D + 0.5, Math.PI, 1); // (a way in, south)
        }
        for (let z = 0; z < FIELD_D; z++) {
          put("kit.fence_wood", x0 - 0.5, z0 + z + 0.5, Math.PI / 2, 1);
          put("kit.fence_wood", x0 + FIELD_W + 0.5, z0 + z + 0.5, -Math.PI / 2, 1);
        }
        if (!pasture && (col + row) % 3 === 0) for (let k = 0; k < 6; k++) put("kit.bed_sunflowers", x0 + 6 + k * 7, z0 + FIELD_D / 2, 0, 1);
        if (pasture) for (let k = 0; k < 5; k++) put(k % 2 ? "animal.cow" : "animal.sheep", x0 + 8 + k * 7, z0 + 8 + (k % 3) * 6, k * 1.3, 1);
      }
    put("sunrise.windmill", FARM.windmill[0], FARM.windmill[1], -0.6, 2.6);
    for (const [a, dx, dz] of /** @type {[string, number, number][]} */ ([["animal.pig", 6, 4], ["animal.horse", -7, 6], ["animal.chick", 4, -5], ["animal.chick", 5, -4.2], ["animal.alpaca", -6, -6]])) put(a, FARM.barn[0] + dx * 3, FARM.barn[1] + dz * 3 + 30, dx, 1);
  }
  // (Blossom Beach: the dock out into the sea, a boat by it)
  {
    let [x, z] = P(0.075, 0.8);
    for (let k = 0; k < 600 && heightAt(x, z) > 0.05; k++) z += 1;
    put("sunrise.dock", x, z - 1, 0, 6);
    put("sunrise.boat", x + 5, z + 8, 0.4, 1);
    for (let k = 0; k < 4; k++) put("sunrise.lantern", x - 6 + k * 4, z - 10, 0, 1);
  }
  // (bridges: stone railings along both sides where a road crosses a river)
  for (const road of roads) {
    if (/ring|street/.test(road.name)) continue;
    let along = 0;
    for (let k = 1; k < road.pts.length; k++) {
      const [x, z] = road.pts[k];
      const [px, pz] = road.pts[k - 1];
      along += Math.sqrt((x - px) ** 2 + (z - pz) ** 2);
      const river = riverNear(x, z);
      if (!river || river.d > (river.line.w[1] + 8) / 2 || along < 1) continue;
      along = 0;
      const dx = x - px;
      const dz = z - pz;
      const l = Math.sqrt(dx * dx + dz * dz) || 1;
      const turn = Math.atan2(dx, dz) + Math.PI / 2;
      for (const side of [-1, 1]) put("kit.fence_stone", x - (dz / l) * (road.w / 2 + 0.3) * side, z + (dx / l) * (road.w / 2 + 0.3) * side, turn, 1);
    }
  }
  // (waterfalls: stacked down a slope, each about 5 m, from a foot going up a direction)
  const cascade = function (foot, dir, most) {
    let [x, z] = foot;
    let last = heightAt(x, z);
    put("nature.waterfall", x, z, face(x, z, x - dir[0], z - dir[1]), 2.5);
    for (let k = 0, made = 1; k < 400 && made < most; k++) {
      x += dir[0];
      z += dir[1];
      const h = heightAt(x, z);
      if (h - last >= 4.5) {
        put("nature.waterfall", x, z, face(x, z, x - dir[0], z - dir[1]), 2.5);
        last = h;
        made++;
      }
    }
  };
  cascade(RIVERS[0].ctrl[0], [0, -1], 6); // (where the mountain river starts)
  cascade(RIVERS[2].ctrl[0], [0.15, -0.99], 8); // (off the castle's cliff)
  for (const [ux, uz] of [[0.92388, 0.382683], [0.85, 0.53], [0.707107, 0.707107]]) {
    const foot = [VALLEY.at[0] + ux * (VALLEY.r + 26), VALLEY.at[1] + uz * (VALLEY.r + 26)];
    cascade(foot, [-ux, -uz], 8); // (Silverfall's three falls)
  }
  // (the forest's giant old tree, in its clearing: the treehouse comes in stage 2)
  put("nature.tree@ancient", FOREST.tree[0], FOREST.tree[1], 0.4, 2.6);
  // (Luminous Isle: a rose arch and a gazebo on its top)
  put("kit.gazebo", ISLE.at[0], ISLE.at[1], 0.3, 1.4);
  put("kit.arch_roses", ISLE.at[0] - 18, ISLE.at[1] + 6, 1.2, 1.3);
  // (the volcano islet: rocks round it)
  for (let k = 0; k < 16; k += 2) put("nature.rock@crag", VOLCANO.at[0] + DIRS[k][0] * (VOLCANO.r - 14), VOLCANO.at[1] + DIRS[k][1] * (VOLCANO.r - 14), k, 2.2);
  const placedIn = new Map();
  for (const o of placed) {
    const key = Math.floor(o.x / 16) + "," + Math.floor(o.z / 16);
    if (!placedIn.has(key)) placedIn.set(key, []);
    placedIn.get(key).push(o);
  }
  // (kept clear of what grows: round the houses, the castle's place, the barn's, the giant tree, the windmill)
  const KEEP = [
    { at: CASTLE.spot, r: CASTLE.spotR },
    { at: FARM.barn, r: 30 },
    { at: FARM.windmill, r: 14 },
    { at: FOREST.tree, r: 22 },
    { at: ISLE.at, r: 22 },
  ];
  const kept = function (x, z) {
    if ((x - MID) ** 2 + (z - MID) ** 2 < 40 * 40) return true;
    for (const k of KEEP) if (dist(k.at, x, z) < k.r) return true;
    for (const h of houses) if ((h.x - x) ** 2 + (h.z - z) ** 2 < 8 * 8) return true;
    return false;
  };

  // ----- What grows in a piece: each 4 m square of it, by where it is -----
  const DEEP = ["nature.tree@broadleaf", "nature.tree@broadleaf_tall", "nature.tree@oak", "nature.tree@garden_oval", "nature.tree@broadleaf"];
  const EDGE = ["nature.tree@birch", "nature.tree@garden_round", "nature.tree@birch", "nature.tree@garden_oval", "nature.tree@maple"];
  const cache = new Map();
  const objectsIn = function (cx, cz) {
    const key = cx + "," + cz;
    if (cache.has(key)) return cache.get(key).map((o) => Object.assign({}, o));
    const rnd = randomFrom(mix(s, (cx * 73856093) ^ (cz * 19349663)));
    const out = [];
    const add = (a, x, z, w) => out.push({ a, x: round2(x - cx * 16), z: round2(z - cz * 16), r: round2(rnd() * 6.28), w: round2(w) });
    for (const o of placedIn.get(key) || []) out.push({ a: o.a, x: round2(o.x - cx * 16), z: round2(o.z - cz * 16), r: o.r, w: o.w });
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) {
        const x = cx * 16 + a * 4 + 0.5 + rnd() * 3;
        const z = cz * 16 + b * 4 + 0.5 + rnd() * 3;
        const roll = rnd();
        const pickN = rnd();
        const size = rnd();
        const h = heightAt(x, z);
        if (h < -0.3) continue;
        const steep = Math.abs(heightAt(x + 1, z) - h) + Math.abs(heightAt(x, z + 1) - h);
        const k = kindAt(x, z, h, steep);
        const road = roadNear(x, z);
        if (road && road.d < road.line.w / 2 + 2.5) continue;
        if (k === "." || k === "p" || kept(x, z) || fieldAt(x, z)) {
          // (reeds in the shallows by the banks)
          if (k === "." && h > -0.35 && roll < 0.35) add("nature.reeds", x, z, 0.9 + size * 0.4);
          continue;
        }
        if (k === "w") {
          if (roll < 0.05) add("nature.rock@crag", x, z, 1 + size * 1.5);
          continue;
        }
        if (k === "k") {
          if (roll < 0.12) add(pickN < 0.5 ? "nature.rock@boulder" : "nature.rock@crag", x, z, 0.8 + size * 1.6);
          continue;
        }
        if (k === "d") continue;
        const river = riverNear(x, z);
        if (river && river.d < (river.line.w[1] + 6) / 2) continue;
        const forest = forestAt(x, z);
        const mount = mountainsAt(x, z);
        const valley = valleyFloor(x, z) + ease(-0.3, -0.42, (x - MID) / HW) * ease(0.1, 0.3, (z - MID) / HD) * ease(0.85, 0.65, (z - MID) / HD) * 0.5;
        const isle = dist(ISLE.at, x, z) < ISLE.r + 30;
        const village = (x - MID) ** 2 + (z - MID) ** 2 < (VILLAGE.r + 40) ** 2;
        const pocket = pocketAt(x, z);
        if (k === "s") {
          if (roll < 0.01) add("nature.rock@pebbles", x, z, 0.6 + size * 0.5);
          continue;
        }
        if (h > 85 || (mount > 0.3 && h > 30)) {
          // (the mountains' feet and slopes: pines, rocks)
          if (roll < 0.35) add("nature.pine", x, z, 1.2 + size * 0.8);
          else if (roll < 0.42) add("nature.rock@mossy", x, z, 0.7 + size);
          continue;
        }
        if (village || isle || valley > 0.3) {
          // (the village, the isle, the valley: blossom trees in little groves, flowers)
          const grove = noise(x, z, 40, 2, 177) > 0.08;
          if (grove && roll < (village ? 0.25 : 0.4)) add(pickN < 0.75 ? "nature.tree@blossom" : "nature.tree@garden_round", x, z, 1.4 + size * 0.5);
          else if (roll < 0.5 && roll > 0.44) add("nature.flowers@" + ["daisy", "tulip", "lavender", "hydrangea"][Math.floor(pickN * 4)], x, z, 0.9 + size * 0.3);
          continue;
        }
        if (pocket > POCKET) {
          // (woods: the forest thick and old, pockets of wood elsewhere)
          const deep = pocket > 0.25;
          if (roll < (forest > 0.5 ? 0.78 : 0.55)) add(deep && pickN < 0.18 ? "nature.pine" : (deep ? DEEP : EDGE)[Math.floor(pickN * (deep ? DEEP : EDGE).length)], x, z, (deep ? 1.5 : 1.15) + size * 0.5);
          else if (roll < 0.86) add(pickN < 0.5 ? "nature.fern" : pickN < 0.7 ? "nature.bush" : pickN < 0.85 ? "nature.mushrooms" : "nature.log", x, z, 0.85 + size * 0.3);
          continue;
        }
        // (the meadows: open, now and then a lone tree, a bush, a patch of flowers)
        if (roll < 0.012) add(["nature.tree@oak", "nature.tree@garden_spread", "nature.tree@broadleaf"][Math.floor(pickN * 3)], x, z, 1.7 + size * 0.4);
        else if (roll < 0.03) add("nature.bush", x, z, 0.8 + size * 0.4);
        else if (roll < 0.05) add("nature.flowers@" + ["daisy", "tulip", "lavender", "tulip_yellow"][Math.floor(pickN * 4)], x, z, 0.9 + size * 0.3);
      }
    // (now and then deer or a fox in the forest; ducks on the lake)
    const animal = rnd();
    const ax = cx * 16 + 8;
    const az = cz * 16 + 8;
    if (forestAt(ax, az) > 0.6 && animal < 0.015 && !kept(ax, az)) add(animal < 0.01 ? "animal.deer" : "animal.fox", ax, az, 1);
    if (dist(LAKE.at, ax, az) < LAKE.r - 20 && animal < 0.06) add("animal.duck", ax, az, 1);
    if (cache.size > 600) cache.delete(cache.keys().next().value);
    cache.set(key, out);
    return out.map((o) => Object.assign({}, o));
  };

  const bounds = [Math.floor((MID - HW) / 16), Math.floor((MID - HD) / 16), Math.floor((MID - HW) / 16) + EXPLORE.width / 16, Math.floor((MID - HD) / 16) + EXPLORE.depth / 16];
  const world = {
    template: "explore",
    version: EXPLORE.version,
    seed: s,
    bounds,
    heightAt,
    kindAt,
    biomeAt,
    inlandAt,
    objectsIn,
    roads,
    rivers,
    places: PLACES,
    houses: houses.length,
    report: null,
    // The rules' checks (their section 12), on a 4 m grid (made the first time they're asked for: a second or two)
    check() {
      if (!world.report) world.report = checkExplore(world, makeExplore);
      return world.report;
    },
  };
  return world;
}

// ----- The checks: is the Explore world good to give everyone? On a 4 m grid -----
const STEP = 4;
export function checkExplore(world, again) {
  const W = EXPLORE.width / STEP;
  const D = EXPLORE.depth / STEP;
  const X0 = world.bounds[0] * 16;
  const Z0 = world.bounds[1] * 16;
  const h = new Float32Array(W * D);
  const kind = new Uint8Array(W * D);
  const biome = new Uint8Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const x = X0 + i * STEP + STEP / 2;
      const z = Z0 + j * STEP + STEP / 2;
      h[j * W + i] = world.heightAt(x, z);
    }
  const slope = new Float32Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const n = j * W + i;
      const gx = i + 1 < W ? h[n + 1] - h[n] : 0;
      const gz = j + 1 < D ? h[n + W] - h[n] : 0;
      slope[n] = Math.sqrt(gx * gx + gz * gz) / STEP;
      kind[n] = world.kindAt(X0 + i * STEP + STEP / 2, Z0 + j * STEP + STEP / 2, h[n], slope[n]).charCodeAt(0);
      biome[n] = world.biomeAt(X0 + i * STEP + STEP / 2, Z0 + j * STEP + STEP / 2).charCodeAt(0);
    }
  const checks = [];
  const add = (id, label, ok, text) => checks.push({ id, label, ok: Boolean(ok), text });
  const pc = (v) => Math.round(v * 100) + "%";
  const tanWalk = Math.tan((20 * Math.PI) / 180);
  let land = 0;
  let steep = 0;
  let woods = 0;
  for (let n = 0; n < W * D; n++) {
    if (kind[n] === 46) continue;
    land++;
    if (slope[n] > tanWalk) steep++;
    if (biome[n] === 102) woods++;
  }
  add("land", "Land above the water", land / (W * D) > 0.5 && land / (W * D) < 0.8, pc(land / (W * D)) + " of the map (50% to 80%)");
  add("steep", "Steep land (the mountains and cliffs)", steep / land < 0.2, pc(steep / land) + " of the land (at most 20%)");
  add("woods", "Woodland", woods / land >= 0.2 && woods / land <= 0.35, pc(woods / land) + " of the land (20% to 35%: the forest and woods elsewhere)");
  // (the roads: above the water everywhere, gentle)
  let wet = 0;
  let worst = 0;
  for (const road of world.roads) {
    let before = world.heightAt(road.pts[0][0], road.pts[0][1]);
    for (let k = 1; k < road.pts.length; k++) {
      const [x, z] = road.pts[k];
      const now = world.heightAt(x, z);
      if (now < 0.05) wet++;
      const d = Math.sqrt((x - road.pts[k - 1][0]) ** 2 + (z - road.pts[k - 1][1]) ** 2) || 1;
      worst = Math.max(worst, Math.abs(now - before) / d);
      before = now;
    }
  }
  add("roads", "Roads above the water, gentle to walk", wet === 0 && worst <= tanWalk, (wet ? wet + " points under water; " : "") + "steepest " + Math.round((Math.atan(worst) * 180) / Math.PI) + "° (at most 20°)");
  // (every place reachable on foot from the village: over gentle ground)
  const reach = new Uint8Array(W * D);
  const cellOf = ([x, z]) => Math.floor((z - Z0) / STEP) * W + Math.floor((x - X0) / STEP);
  const list = new Int32Array(W * D);
  let len = 0;
  const start = cellOf(world.places.village);
  list[len++] = start;
  reach[start] = 1;
  const step = (n, m) => {
    if (reach[m] || kind[m] === 46 || Math.abs(h[m] - h[n]) > tanWalk * STEP) return;
    reach[m] = 1;
    list[len++] = m;
  };
  for (let q = 0; q < len; q++) {
    const n = list[q];
    const i = n % W;
    if (i + 1 < W) step(n, n + 1);
    if (i > 0) step(n, n - 1);
    if (n + W < W * D) step(n, n + W);
    if (n - W >= 0) step(n, n - W);
  }
  const near = (p) => {
    const c = cellOf(p);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (reach[c + a + b * W]) return true;
    return false;
  };
  const missing = Object.keys(world.places).filter((k) => !near(world.places[k]));
  add("access", "Every place reachable on foot from the village", !missing.length, missing.length ? "not: " + missing.join(", ") : Object.keys(world.places).length + " places");
  // (what grows: never on the roads, in the water or in the houses; nothing from the shop. On every piece a road or river crosses)
  const pieces = new Set();
  for (const line of world.roads.concat(world.rivers)) for (const [x, z] of line.pts) pieces.add(Math.floor(x / 16) + "," + Math.floor(z / 16));
  let wrong = 0;
  let looked = 0;
  for (const key of pieces) {
    const [cx, cz] = key.split(",").map(Number);
    for (const o of world.objectsIn(cx, cz)) {
      if (!/^nature\.(tree|pine|rock|bush|log|stump)/.test(o.a)) continue;
      looked++;
      const x = cx * 16 + o.x;
      const z = cz * 16 + o.z;
      const t = world.kindAt(x, z, world.heightAt(x, z), 0);
      if (t === "." || t === "p") wrong++;
    }
  }
  add("plants", "Trees and rocks off the roads and out of the water", wrong === 0, wrong ? wrong + " of " + looked + " in the way" : looked + " checked by the roads and rivers");
  // (the same seed: the same world, here and there)
  const other = again(world.seed);
  let same = true;
  for (let k = 0; k < 400; k++) {
    const x = X0 + ((k * 7919) % EXPLORE.width);
    const z = Z0 + ((k * 104729) % EXPLORE.depth);
    if (other.heightAt(x, z) !== world.heightAt(x, z)) same = false;
  }
  for (const key of [...pieces].slice(0, 40)) {
    const [cx, cz] = key.split(",").map(Number);
    if (JSON.stringify(other.objectsIn(cx, cz)) !== JSON.stringify(world.objectsIn(cx, cz))) same = false;
  }
  add("same", "The same seed makes the same world", same, same ? "heights and things checked" : "different!");
  return { ok: checks.every((c) => c.ok), checks, grid: { W, D, X0, Z0, h, kind, biome, slope, reach }, numbers: { land: land / (W * D), steep: steep / land, woods: woods / land, houses: world.houses, roads: world.roads.length, rivers: world.rivers.length } };
}

// ----- The report's maps: one layer, a picture (W × D, RGBA) -----
export const EXPLORE_LAYERS = [
  ["ground", "Ground"],
  ["height", "Height"],
  ["slope", "Slope"],
  ["water", "Water"],
  ["woods", "Woods"],
  ["kept", "Roads and places"],
];
export function exploreLayer(world, layer) {
  const g = world.check().grid;
  const { W, D, h, kind, biome, slope } = g;
  const px = new Uint8ClampedArray(W * D * 4);
  const ground = { 46: [100, 142, 145], 115: [214, 196, 161], 112: [198, 185, 163], 107: [168, 162, 148], 103: [137, 155, 100], 100: [150, 118, 84], 119: [240, 244, 246] };
  const tan20 = Math.tan((20 * Math.PI) / 180);
  for (let n = 0; n < W * D; n++) {
    let c = ground[kind[n]] || ground[103];
    const sea = kind[n] === 46;
    if (layer === "height" && !sea) {
      const t = Math.min(1, Math.max(0, h[n]) / 200);
      c = [60 + t * 180, 90 + t * 150, 60 + t * 160];
    } else if (layer === "slope" && !sea) c = slope[n] > tan20 ? [200, 80, 60] : slope[n] > 0.0875 ? [230, 190, 90] : [130, 175, 110];
    else if (layer === "water") c = sea ? [70, 130, 170] : [225, 220, 205];
    else if (layer === "woods" && !sea) c = biome[n] === 102 ? [61, 96, 69] : biome[n] === 99 ? [150, 170, 165] : [205, 215, 170];
    else if (layer === "kept" && !sea) c = kind[n] === 112 || kind[n] === 107 ? [200, 120, 60] : biome[n] === 111 ? [240, 200, 110] : [215, 220, 200];
    px.set([c[0], c[1], c[2], 255], n * 4);
  }
  return { w: W, h: D, pixels: px };
}
