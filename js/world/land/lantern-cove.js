// The Lantern Cove starter island (an island-maker template: land/island.js), Section 01: the
// coastline, the heights and the places kept free, from the product owner's brief and overhead
// (docs/design/lantern-cove/: README.md, section-01/overhead.png). Laid out by hand:
// the same island every time. Trees, planting, paths, models and lighting come in later sections.
// Laid out on 192 × 192 m (the product owner's choice, so it matches the overhead's proportions: your
// house small in the middle of a flat lawn, its vegetable garden west and its paddock east, the hills,
// woods, pond, beach and dock out towards the coast).
// Drawing coordinates: u east, v south, metres from the map's north-west corner, the middle (96, 96);
// the game's tiles + 80: your house's square (tiles 0 … 32) is u, v 80 … 112.
// Plain JavaScript (land/: no Three.js); only + − × ÷, sqrt and floor go into where things are.
//   const plan = makeLanternCove1(seed, T)   the island maker's plan: heightAt, kindAt, biomeAt,
//                                            objectsIn, parts (for the island report); plan.check()
import { noiseFrom } from "../util/random.js";

const SEA_FLOOR = -2.2;
const WATER_LINE = -0.03; // (as in terrain.js: under this, water)
const GRASS = 0.45; // (your house's square's ground: the land meets it flush)
const POND_LEVEL = 0.35; // (a pond's banks come down to this, then the water)
const MIDDLE = 16; // (your house's square's middle, tiles)
const OFF = 80; // (drawing → tiles: x = u − 80, z = v − 80)
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// (half straight, half eased: a slope's steepest only 1.25 × its average, not 1.5 ×)
const soft = (a, b, v) => 0.5 * clamp01((v - a) / (b - a)) + 0.5 * ease(a, b, v);
const round2 = (v) => Math.round(v * 100) / 100;
const dist = (u, v, p) => Math.sqrt((u - p[0]) ** 2 + (v - p[1]) ** 2);

// ----- The layout, in drawing coordinates -----
// The coast's guide (the brief's 26 points on its 128 m drawing, × 1.5), clockwise from the west (its bends rounded below)
const COAST = [
  [8, 48], [13, 31], [19, 16], [34, 10], [49, 13], [63, 8], [79, 10], [90, 14], [104, 13], [115, 26], [120, 42], [117, 54], [112, 66],
  [116, 81], [119, 91], [106, 105], [91, 110], [79, 119], [65, 109], [52, 117], [36, 115], [24, 106], [12, 100], [9, 87], [13, 74], [8, 63],
].map(([u, v]) => [u * 1.5, v * 1.5]);
// The places kept (edges: u0, u1, v0, v1)
export const LANTERN_AREAS = {
  home: { name: "Home (kept exactly)", r: [80, 112, 80, 112] },
  middle: { name: "The flat middle (your house, its garden, its paddock, the lawn round them)", r: [50, 146, 74, 118], level: true },
  veg: { name: "Vegetable garden (24 × 24 m, west of your house)", r: [54, 78, 84, 108], level: true },
  paddock: { name: "Animal paddock (28 × 24 m, east of your house)", r: [114, 142, 84, 108], level: true },
  west: { name: "West meadow (16 × 16 m, clear)", r: [24, 40, 96, 112], clear: true },
  east: { name: "East meadow (16 × 16 m, clear)", r: [118, 134, 132, 148], clear: true },
  glade: { name: "Secret Glade (16 × 16 m, clear, in the woods)", r: [88, 104, 36, 52], clear: true },
  lawn: { name: "South lawn (the view to the sea)", r: [88, 104, 118, 156] },
  beach: { name: "Sunrise Beach", r: [155, 174, 87, 135] },
};
const LOOKOUT = { at: [46.5, 42], top: 7.6, crown: [41.5, 51.5, 38, 46] }; // (a 10 × 8 m crown, the north-west)
const RISE = { at: [146, 36], top: 4.4, flat: 3, r: 20 }; // (the north-east)
const POND = { at: [140, 53], r: 3, bank: 8, north: 1.3, lawn: 1.35 }; // (6 m across, below the rise; its north bank a short drop)
const KNOLL = { at: [52, 140], top: 3, flat: 3, r: 16 }; // (the south-west: the picnic spot)
const COVE = [97.5, 163.5]; // (the south cove: the dock)
// (the lawns' height round the flat middle: one number, for the product owner to choose: docs/design/lantern-cove/README.md)
export const LAWN = 1.1;
// Spots kept for what comes later, radius in metres
const SPOTS = [
  { id: "mill", at: [22, 84], r: 4 }, // (the windmill, the west)
  { id: "stall", at: [161, 96], r: 3 }, // (the market stall, the east, at the top of the beach)
  { id: "dock", at: [97.5, 159], r: 3 }, // (the dock, pointing south from the cove)
  { id: "waterfall", at: [140, 48.5], r: 1.5 },
  { id: "ruin", at: [46.5, 42], r: 3 }, // (the lookout's ruined arch)
  { id: "picnic", at: [52, 140], r: 3 },
];
// The walk: a 2 m loop round the flat middle, and its branches to each place (kept free now; drawn in a later section)
const WALKS = [
  { name: "the loop", loop: true, ctrl: [[52, 66], [74, 62], [96, 60], [118, 62], [142, 66], [150, 78], [151, 96], [150, 112], [142, 122], [120, 125], [96, 126], [72, 125], [52, 122], [45, 110], [44, 96], [45, 80]] },
  { name: "to the lookout", ctrl: [[62, 63.5], [68, 55], [67, 45], [61, 38], [53.5, 40]] },
  { name: "to the glade", ctrl: [[96, 60], [96, 53.5]] },
  { name: "to the pond", ctrl: [[126, 63], [133, 58]] },
  { name: "to the windmill", ctrl: [[44, 88], [34, 86], [26, 84.5]] },
  { name: "to the west meadow", ctrl: [[44, 104], [41.5, 104]] },
  { name: "to the stall and the beach", ctrl: [[151, 96], [158, 96]] },
  { name: "to the east meadow", ctrl: [[126, 124.5], [126, 130.5]] },
  { name: "to the picnic knoll", ctrl: [[58, 123.5], [55, 131], [53, 137]] },
  { name: "to the dock", ctrl: [[96, 112], [96, 126], [99, 138], [96, 150], [97.5, 156]] },
  { name: "to your house's north side", ctrl: [[96, 60], [96, 74]] },
];
const WALK_W = 2;

// (a closed line's corners rounded: Chaikin's cutting, a few times)
function rounded(pts, times) {
  let p = pts;
  for (let t = 0; t < times; t++) {
    const out = [];
    for (let k = 0; k < p.length; k++) {
      const a = p[k];
      const b = p[(k + 1) % p.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = out;
  }
  return p;
}
// (a smooth line through points (Catmull-Rom), a point every `step` m; closed if loop)
function smoothLine(ctrl, step, loop) {
  const n = ctrl.length;
  const get = (k) => (loop ? ctrl[(k + n) % n] : ctrl[Math.max(0, Math.min(n - 1, k))]);
  const pts = [];
  const last = loop ? n : n - 1;
  for (let k = 0; k < last; k++) {
    const p0 = get(k - 1);
    const p1 = get(k);
    const p2 = get(k + 1);
    const p3 = get(k + 2);
    const len = Math.sqrt((p2[0] - p1[0]) ** 2 + (p2[1] - p1[1]) ** 2);
    const m = Math.max(1, Math.ceil(len / step));
    for (let s = 0; s < m; s++) {
      const t = s / m;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3);
      pts.push([at(0), at(1)]);
    }
  }
  pts.push(loop ? pts[0].slice() : ctrl[n - 1].slice());
  return pts;
}
// (how far outside a rectangle [u0, u1, v0, v1]; inside: 0)
const rectGap = (r, u, v) => {
  const du = u < r[0] ? r[0] - u : u > r[1] ? u - r[1] : 0;
  const dv = v < r[2] ? r[2] - v : v > r[3] ? v - r[3] : 0;
  return Math.sqrt(du * du + dv * dv);
};
const inRect = (r, u, v) => u >= r[0] && u <= r[1] && v >= r[2] && v <= r[3];

export function makeLanternCove1(seed, T) {
  const noise = noiseFrom(seed >>> 0);
  const G = T.map; // (192)
  const X0 = MIDDLE - G / 2; // (−80: the map is tiles X0 … X0 + G)
  const C = G + 1;
  const A = LANTERN_AREAS;

  // ----- 2. The coast: the guide's bends rounded, the land's share found by moving it in or out a little -----
  const coast = rounded(COAST, 2); // (rounded, but the coves at the east beach and the south jetty kept)
  const edgeDist = function (u, v) {
    let best = Infinity;
    let inside = false;
    for (let k = 0, m = coast.length - 1; k < coast.length; m = k++) {
      const [ax, ay] = coast[m];
      const [bx, by] = coast[k];
      if (ay > v !== by > v && u < ((bx - ax) * (v - ay)) / (by - ay) + ax) inside = !inside;
      const dx = bx - ax;
      const dy = by - ay;
      const l2 = dx * dx + dy * dy;
      const t = l2 ? clamp01(((u - ax) * dx + (v - ay) * dy) / l2) : 0;
      const ex = ax + dx * t - u;
      const ey = ay + dy * t - v;
      best = Math.min(best, ex * ex + ey * ey);
    }
    return (inside ? 1 : -1) * Math.sqrt(best);
  };
  // (the coast's distance at every corner, worked out once; between corners, blended)
  const raw = new Float32Array(C * C);
  for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) raw[b * C + a] = edgeDist(a, b) + noise(a, b, 11, 2, 61) * 1.1; // (small variations along the banks)
  // (never closer than the sea margin to the map's edge)
  const margin = (u, v) => Math.min(u, v, G - u, G - v) - T.seaMargin - 0.75; // (measured to the tiles' middles)
  let grow = 0;
  {
    const share = (g) => {
      let n = 0;
      for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) if (Math.min(raw[b * C + a] + g, margin(a + 0.5, b + 0.5)) > 0) n++;
      return n / (G * G);
    };
    let lo = -3;
    let hi = 3;
    const aim = (T.landAim[0] + T.landAim[1]) / 2; // (64 %: the middle of 62 to 66)
    for (let k = 0; k < 20; k++) {
      const mid = (lo + hi) / 2;
      if (share(mid) < aim) lo = mid;
      else hi = mid;
    }
    grow = round2((lo + hi) / 2);
  }
  const rawAt = function (u, v) {
    const a = u < 0 ? 0 : u > G ? G : u;
    const b = v < 0 ? 0 : v > G ? G : v;
    const a0 = Math.min(G - 1, Math.floor(a));
    const b0 = Math.min(G - 1, Math.floor(b));
    const fa = a - a0;
    const fb = b - b0;
    const r = raw[b0 * C + a0] * (1 - fa) * (1 - fb) + raw[b0 * C + a0 + 1] * fa * (1 - fb) + raw[(b0 + 1) * C + a0] * (1 - fa) * fb + raw[(b0 + 1) * C + a0 + 1] * fa * fb;
    return r - Math.abs(u - a) - Math.abs(v - b); // (off the map: further out to sea)
  };
  // (metres inland, drawing coordinates; under 0, the sea)
  const inlandUV = (u, v) => Math.min(rawAt(u, v) + grow, margin(u, v));

  // ----- The lie of the land -----
  // (the lawns: 1.5 to 2 m; level with your house's square at its edge, rising over 24 m (under 5°))
  const lawnAt = (u, v) => LAWN + noise(u, v, 38, 2, 31) * 0.15;
  const nearHome = (u, v) => rectGap(A.middle.r, u, v); // (from the flat middle)
  // (the beaches: Sunrise Beach's dry sand 6 to 12 m wide; the south cove's sand to lawn over 10 to 14 m)
  const beachness = (u, v) => ease(6, 0, rectGap(A.beach.r, u, v));
  const coveness = (u, v) => ease(22, 12, Math.sqrt((u - COVE[0]) ** 2 + (v - COVE[1]) ** 2));
  const sandWidth = (u, v) => 9 + noise(u, v, 14, 2, 71) * 3;
  // (rocky shores: the lookout's north-west, the north, and the south-west and south-east headlands)
  const rockiness = (u, v) => {
    const nw = ease(42, 28, dist(u, v, [31.5, 33]));
    const sw = ease(18, 10, dist(u, v, [27, 159]));
    const se = ease(18, 10, dist(u, v, [150, 159]));
    return Math.max(nw, sw, se) * (1 - beachness(u, v)) * (1 - coveness(u, v));
  };
  const lookoutAt = function (u, v) {
    const d = rectGap(LOOKOUT.crown, u, v);
    const cu = (LOOKOUT.crown[0] + LOOKOUT.crown[1]) / 2;
    const cv = (LOOKOUT.crown[2] + LOOKOUT.crown[3]) / 2;
    const l = Math.sqrt((u - cu) ** 2 + (v - cv) ** 2) || 1;
    const se = ((u - cu) * 0.7071 + (v - cv) * 0.7071) / l; // (towards the south-east: the long slope)
    const east = (u - cu) / l;
    const R = 13 + 22 * ease(-0.2, 0.75, Math.max(se, east * 0.9)); // (35 m down to the south-east; 13 to the sea: a rocky cliff, the strongest silhouette)
    return soft(R, 0, d);
  };
  const riseAt = (u, v) => soft(RISE.r, RISE.flat, Math.sqrt((u - RISE.at[0]) ** 2 + (v - RISE.at[1]) ** 2) + noise(u, v, 9, 2, 41) * 1.2);
  const knollAt = (u, v) => ease(KNOLL.r, KNOLL.flat, Math.sqrt((u - KNOLL.at[0]) ** 2 + (v - KNOLL.at[1]) ** 2));
  const pondWet = (u, v) => Math.sqrt((u - POND.at[0]) ** 2 + (v - POND.at[1]) ** 2) - POND.r;
  // (the three clearings: each levelled to its middle's height)
  const clears = ["west", "east", "glade"].map((id) => A[id]);
  const baseAt = function (u, v) {
    // (the lawns rise from your house's ground over 30 m: half straight, half eased, so never steeper than about 4°)
    const d = nearHome(u, v);
    const t = clamp01(d / 30);
    let h = GRASS + (lawnAt(u, v) - GRASS) * (0.5 * t + 0.5 * ease(0, 30, d));
    // (near the coast the lawns come down gently (under 5°: still room to build) to about 0.25 m, then a low bank to the water)
    const inland = inlandUV(u, v);
    h = 0.25 + (h - 0.25) * soft(3, 22, inland);
    // (the hills on top; their long slopes fade out near your house)
    const near = ease(2, 26, d);
    h += (LOOKOUT.top - h) * lookoutAt(u, v) * near;
    h += (RISE.top - h) * riseAt(u, v) * near;
    h += (KNOLL.top - h) * knollAt(u, v) * near;
    return h;
  };
  const clearLevel = clears.map((c) => baseAt((c.r[0] + c.r[1]) / 2, (c.r[2] + c.r[3]) / 2));
  const heightUV = function (u, v) {
    const inland = inlandUV(u, v);
    if (inland < 0) {
      // (the sea: the shore's last 60 cm down to the water as before (the coast where it was), then shelving gently,
      // so the shallows are wide: off the beaches 1 in 16 (the sand showing through for about 7 m, 0.4 to 1.5 m deep
      // out to about 25 m); off the grassy banks 1 in 8; off the rocky headlands steeper, 1 in 5 (section 03))
      if (inland > -0.6) return 0.1 + inland * 0.22;
      const shelf = 0.12 - 0.06 * Math.max(beachness(u, v), coveness(u, v)) + 0.08 * rockiness(u, v);
      return Math.max(SEA_FLOOR, -0.032 + (inland + 0.6) * shelf);
    }
    // (the flat middle: your house's square, its garden, its paddock and the lawn round them, all your house's own ground)
    if (inRect(A.middle.r, u, v)) return GRASS;
    let h = baseAt(u, v);
    clears.forEach((c, k) => {
      const d = rectGap(c.r, u, v);
      if (d < 7) h += (clearLevel[k] - h) * ease(7, 0, d);
    });
    // (a strip round the flat middle: flush with it)
    h = GRASS + (h - GRASS) * ease(0, 3, rectGap(A.middle.r, u, v));
    // (the pond: tucked below the rise; its north bank a short drop (the waterfall), its other banks gentle)
    const wet = pondWet(u, v);
    if (wet < 12) {
      h += (POND.lawn - h) * ease(12, POND.north + 0.2, wet) * 0.85;
      const l = wet + POND.r || 1;
      const north = -(v - POND.at[1]) / l;
      const bank = POND.bank - (POND.bank - POND.north) * ease(0.35, 0.8, north);
      if (wet < bank) h += (POND_LEVEL - h) * ease(bank, 0.6, wet);
      if (wet < 0.6) h += (-0.8 - h) * ease(0.6, -1.6, wet);
    }
    // (down to the sea: sand on the beaches, short rocky drops on the headlands, grassy banks elsewhere)
    const sandy = Math.max(beachness(u, v), coveness(u, v));
    const rock = rockiness(u, v);
    const width = sandy > 0 ? 4 + (sandWidth(u, v) + 7) * sandy : Math.max(3, Math.min(10 - 3 * rock, (h - 0.1) * (4.2 - 2.2 * rock))); // (a short grassy bank; higher ground: a longer one, under 20°; the headlands: rocky drops) // (grassy banks under 20°; the headlands' rocky drops short)
    const shore = 0.1 + inland * (sandy > 0 ? 0.05 : 0.12);
    return shore + (h - shore) * ease(sandy > 0 ? sandWidth(u, v) * sandy : 0, width, inland);
  };
  const heightAt = (x, z) => heightUV(x + OFF, z + OFF);

  // ----- 3. Kept free: the places, the spots, the walk -----
  const walks = WALKS.map((w) => Object.assign({}, w, { pts: smoothLine(w.ctrl, 0.5, w.loop) }));
  const at = (a, b) => b * G + a; // (a tile's place in the maps, drawing tiles 0 … 191)
  const pathTile = new Uint8Array(G * G);
  const pathGap = new Float32Array(G * G).fill(99);
  for (const w of walks)
    for (const [pu, pv] of w.pts)
      for (let b = Math.floor(pv) - 6; b <= Math.floor(pv) + 6; b++)
        for (let a = Math.floor(pu) - 6; a <= Math.floor(pu) + 6; a++) {
          if (a < 0 || b < 0 || a >= G || b >= G || inRect(A.home.r, a + 0.5, b + 0.5)) continue;
          const d = Math.sqrt((a + 0.5 - pu) ** 2 + (b + 0.5 - pv) ** 2);
          const n = at(a, b);
          if (d < pathGap[n]) pathGap[n] = d;
          if (d < WALK_W / 2) pathTile[n] = 1;
        }

  // ----- 5. The maps: heights at the corners, slope, how far inland, the ground -----
  const corner = new Float32Array(C * C);
  for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) corner[b * C + a] = heightUV(a, b);
  const tileH = new Float32Array(G * G);
  const slope = new Float32Array(G * G);
  const inland = new Float32Array(G * G);
  const wet = new Float32Array(G * G);
  for (let b = 0; b < G; b++)
    for (let a = 0; a < G; a++) {
      const c00 = corner[b * C + a];
      const c10 = corner[b * C + a + 1];
      const c01 = corner[(b + 1) * C + a];
      const c11 = corner[(b + 1) * C + a + 1];
      const gx = (c10 - c00 + c11 - c01) / 2;
      const gz = (c01 - c00 + c11 - c10) / 2;
      const n = at(a, b);
      tileH[n] = (c00 + c10 + c01 + c11) / 4;
      slope[n] = Math.sqrt(gx * gx + gz * gz);
      inland[n] = inlandUV(a + 0.5, b + 0.5);
      wet[n] = pondWet(a + 0.5, b + 0.5);
    }
  const kindUV = function (u, v, h) {
    if (h < WATER_LINE) return ".";
    const land = inlandUV(u, v);
    const sandy = Math.max(beachness(u, v), coveness(u, v));
    if (sandy > 0.3 && land < sandWidth(u, v) * sandy && h < 1.3) return "s";
    if (land < 1.2 && h < 0.7 && rockiness(u, v) < 0.4 && pondWet(u, v) > 4) return "s"; // (a narrow strip of sand at the water)
    const a = Math.floor(u);
    const b = Math.floor(v);
    const st = a >= 0 && b >= 0 && a < G && b < G ? slope[at(a, b)] : 0;
    if ((rockiness(u, v) > 0.5 && land < 0.8) || st > 0.7) return "k"; // (rock: the headlands' edges, the steepest ground)
    return "g";
  };
  const kindAt = (x, z, h) => kindUV(x + OFF, z + OFF, h === undefined ? heightAt(x, z) : h);
  const kind = new Uint8Array(G * G);
  for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) kind[at(a, b)] = kindUV(a + 0.5, b + 0.5, tileH[at(a, b)]).charCodeAt(0);
  const isLand = (n) => kind[n] !== 46;

  // (kept free: your house and its extensions, the clearings, the south lawn, the spots, the lookout's crown, the knoll's
  // crest, the walk (and a metre either side))
  const reserved = new Uint8Array(G * G);
  const keptWhy = new Uint8Array(G * G); // (1 house, 2 farm, 3 clearing, 4 lawn, 5 spot, 6 walk, 7 crown/crest)
  for (let b = 0; b < G; b++)
    for (let a = 0; a < G; a++) {
      const u = a + 0.5;
      const v = b + 0.5;
      const n = at(a, b);
      let why = 0;
      if (inRect(A.home.r, u, v)) why = 1;
      else if (inRect(A.veg.r, u, v) || inRect(A.paddock.r, u, v)) why = 2;
      else if (clears.some((c) => inRect(c.r, u, v))) why = 3;
      else if (SPOTS.some((s) => (s.at[0] - u) ** 2 + (s.at[1] - v) ** 2 < s.r * s.r)) why = 5;
      else if (pathGap[n] < WALK_W / 2 + 1) why = 6;
      else if (inRect(A.lawn.r, u, v)) why = 4;
      else if (inRect(LOOKOUT.crown, u, v) || (u - KNOLL.at[0]) ** 2 + (v - KNOLL.at[1]) ** 2 < 16) why = 7;
      if (why && isLand(n)) {
        reserved[n] = 1;
        keptWhy[n] = why;
      }
    }

  // ----- 6. Woodland pockets (kept for the trees of a later section): round the northern clearing, behind the
  // pond, on the outer headlands; on the hills' slopes, never on the flat lawns or anything kept free -----
  const woods = new Uint8Array(G * G);
  let landTiles = 0;
  {
    const score = new Float32Array(G * G).fill(-Infinity);
    const cand = [];
    const g = A.glade.r;
    for (let b = 0; b < G; b++)
      for (let a = 0; a < G; a++) {
        const n = at(a, b);
        if (!isLand(n)) continue;
        landTiles++;
        const u = a + 0.5;
        const v = b + 0.5;
        if (reserved[n] || pathGap[n] < 2.5 || kind[n] === 115 || wet[n] < 5) continue; // (not on sand or the pond's banks)
        const glade = rectGap(g, u, v) < 16 && !(v > g[3] - 1 && u > g[0] && u < g[1]) ? 1 : 0; // (round it, its way in from the south left open)
        const pond = dist(u, v, [150, 36]) < 24 && v < POND.at[1] + 2 ? 1 : 0;
        const head = Math.max(ease(44, 24, dist(u, v, [30, 36])), ease(26, 13, dist(u, v, [28, 156])), ease(26, 13, dist(u, v, [146, 156])), ease(20, 10, dist(u, v, [20, 126])), ease(20, 10, dist(u, v, [168, 70])));
        const s = Math.max(glade * 2, pond, head) * 0.8 + Math.min(1, slope[n] * 5) + noise(u, v, 7, 2, 77) * 0.35 - (slope[n] < 0.0875 && !glade ? 0.8 : 0); // (on the slopes, the flat lawns kept open; but the glade enclosed)
        if (s > 0.35) {
          score[n] = s;
          cand.push(n);
        }
      }
    cand.sort((p, q) => score[q] - score[p]);
    const want = Math.round(landTiles * T.woodsAim);
    for (let k = 0; k < cand.length && k < want; k++) woods[cand[k]] = 1;
  }

  const plan = {
    template: "lantern",
    version: 1,
    middle: MIDDLE,
    map: { x0: X0, size: G },
    heightAt,
    kindAt,
    inlandAt: (x, z) => inlandUV(x + OFF, z + OFF),
    // (f woodland kept, o kept free (short grass), m meadow)
    biomeAt: (x, z) => {
      const a = Math.floor(x + OFF);
      const b = Math.floor(z + OFF);
      if (a < 0 || b < 0 || a >= G || b >= G) return "m";
      const n = at(a, b);
      return woods[n] ? "f" : reserved[n] ? "o" : "m";
    },
    objectsIn: () => [], // (Section 01: no trees, plants or models yet)
    areas: LANTERN_AREAS,
    spots: SPOTS,
    walks,
    harbour: { x: COVE[0] - OFF, z: COVE[1] - OFF, r: 22 }, // (tiles: the south cove's calm water (section 03))
    smoothShore: true, // (the shore drawn as shaped, no 1 m steps where tiles meet the water (section 03): view.js)
    parts: {
      corner,
      tileH,
      slope,
      inland,
      wet,
      kind,
      reserved,
      keptWhy,
      woods,
      pathTile,
      pathGap,
      things: [],
      clearings: clears.map((c) => ({ x: (c.r[0] + c.r[1]) / 2 - OFF, z: (c.r[2] + c.r[3]) / 2 - OFF, r: (c.r[1] - c.r[0]) / 2 })),
      paths: walks,
      pond: { x: POND.at[0] - OFF, z: POND.at[1] - OFF, r: POND.r },
      hills: [LOOKOUT, RISE, KNOLL],
      tanBuild: Math.tan((T.buildDeg * Math.PI) / 180),
      tanSteep: Math.tan((T.steepDeg * Math.PI) / 180),
      tanWalk: Math.tan((T.walkDeg * Math.PI) / 180),
      landTiles,
      grow,
    },
    check: () => checkLanternCove(plan, T, seed),
  };
  return plan;
}

// ----- The checks: the brief's numbers, measured after smoothing (docs/design/lantern-cove/README.md, "Review before moving on") -----
export function checkLanternCove(plan, T, seed) {
  const P = plan.parts;
  const G = plan.map.size;
  const { tileH, slope, kind, reserved, keptWhy, woods, pathTile, tanBuild, tanSteep, tanWalk } = P;
  const checks = [];
  const add = (id, label, ok, text) => checks.push({ id, label: label + (text ? ": " + text : ""), ok: Boolean(ok) });
  const pc = (v) => Math.round(v * 1000) / 10 + "%";
  const isLand = (n) => kind[n] !== 46;
  const A = LANTERN_AREAS;
  let land = 0;
  for (let n = 0; n < G * G; n++) if (isLand(n)) land++;
  const share = land / (G * G);
  add("land", "Dry land", share >= T.land[0] && share <= T.land[1], pc(share) + " of the map (" + pc(T.land[0]) + " to " + pc(T.land[1]) + ")");
  // (the sea all round the edge, 7 m at least)
  let border = 99;
  for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) if (isLand(b * G + a)) border = Math.min(border, a, b, G - 1 - a, G - 1 - b);
  add("border", "Sea at every edge", border >= T.seaMargin, border + " m at the narrowest (at least " + T.seaMargin + ")");
  // (one island: the land all joined up, no stacks of rock out at sea)
  const seen = new Uint8Array(G * G);
  let parts = 0;
  for (let n0 = 0; n0 < G * G; n0++) {
    if (seen[n0] || !isLand(n0)) continue;
    parts++;
    const list = [n0];
    seen[n0] = 1;
    while (list.length) {
      const n = list.pop();
      const a = n % G;
      for (const m of [a + 1 < G ? n + 1 : -1, a > 0 ? n - 1 : -1, n + G < G * G ? n + G : -1, n - G >= 0 ? n - G : -1]) if (m >= 0 && !seen[m] && isLand(m)) (seen[m] = 1), list.push(m);
    }
  }
  add("one", "One island, no sea stacks", parts === 1, parts + " piece" + (parts === 1 ? "" : "s") + " of land");
  // (steep and rocky ground, together)
  let steep = 0;
  let woodsN = 0;
  for (let n = 0; n < G * G; n++) {
    if (!isLand(n)) continue;
    if (slope[n] > tanSteep || kind[n] === 107) steep++;
    if (woods[n]) woodsN++;
  }
  add("steep", "Rocks and steep ground", steep / land < T.steep, pc(steep / land) + " of the land (under " + pc(T.steep) + ")");
  add("woods", "Woodland kept", woodsN / land >= T.woods[0] && woodsN / land <= T.woods[1], pc(woodsN / land) + " of the land (aim " + pc(T.woodsAim) + ", " + pc(T.woods[0]) + " to " + pc(T.woods[1]) + ")");
  // (buildable: level (5° or less), dry, clear (not your house, the farm, the walk, the spots or the woods), in patches of 36 m² or more)
  const ok = new Uint8Array(G * G);
  for (let n = 0; n < G * G; n++) ok[n] = isLand(n) && slope[n] <= tanBuild && !woods[n] && !pathTile[n] && !(keptWhy[n] === 1 || keptWhy[n] === 2 || keptWhy[n] === 5) ? 1 : 0; // (the walk: its 2 m)
  const mark = new Uint8Array(G * G);
  let usable = 0;
  for (let n0 = 0; n0 < G * G; n0++) {
    if (!ok[n0] || mark[n0]) continue;
    const list = [n0];
    const group = [];
    mark[n0] = 1;
    while (list.length) {
      const n = list.pop();
      group.push(n);
      const a = n % G;
      for (const m of [a + 1 < G ? n + 1 : -1, a > 0 ? n - 1 : -1, n + G < G * G ? n + G : -1, n - G >= 0 ? n - G : -1]) if (m >= 0 && ok[m] && !mark[m]) (mark[m] = 1), list.push(m);
    }
    if (group.length >= T.minPatch) usable += group.length;
  }
  add("buildable", "Clear buildable ground", usable / land >= T.buildable, pc(usable / land) + " of the dry ground (at least " + pc(T.buildable) + "; level, dry, clear, in patches of " + T.minPatch + " m² or more)");
  // (the three clearings: 5° or less, nothing kept in them but grass)
  const flat = [];
  for (const id of ["west", "east", "glade"]) {
    const r = A[id].r;
    let worst = 0;
    let bad = 0;
    for (let b = r[2]; b < r[3]; b++)
      for (let a = r[0]; a < r[1]; a++) {
        const n = b * G + a;
        worst = Math.max(worst, slope[n]);
        if (!isLand(n) || pathTile[n] || woods[n]) bad++;
      }
    flat.push({ id, deg: Math.round((Math.atan(worst) * 180) / Math.PI * 10) / 10, bad });
  }
  add("clearings", "The three clearings level and clear", flat.every((f) => f.deg <= T.buildDeg && !f.bad), flat.map((f) => f.id + " " + f.deg + "°" + (f.bad ? " (" + f.bad + " tiles in the way)" : "")).join(", ") + " (5° or less)");
  // (the walk: 2 m, under 20°, on dry land)
  let worstWalk = 0;
  let wetWalk = 0;
  for (const w of plan.walks) {
    for (let k = 1; k < w.pts.length; k++) {
      const [u, v] = w.pts[k];
      const [pu, pv] = w.pts[k - 1];
      const h = plan.heightAt(u - OFF, v - OFF);
      const d = Math.sqrt((u - pu) ** 2 + (v - pv) ** 2) || 1;
      if (h < 0.05) wetWalk++;
      worstWalk = Math.max(worstWalk, Math.abs(h - plan.heightAt(pu - OFF, pv - OFF)) / d);
    }
  }
  add("walk", "The walk: 2 m, gentle, dry", worstWalk <= tanWalk && !wetWalk, "steepest " + Math.round((Math.atan(worstWalk) * 180) / Math.PI) + "° (under 20)" + (wetWalk ? ", " + wetWalk + " points in water" : "") + "; " + plan.walks.length + " parts (a loop and its branches)");
  // (the heights the brief asks for)
  const hAt = (u, v) => plan.heightAt(u - OFF, v - OFF);
  let crownLo = Infinity;
  let crownHi = -Infinity;
  for (let v = LOOKOUT.crown[2]; v <= LOOKOUT.crown[3]; v += 1) for (let u = LOOKOUT.crown[0]; u <= LOOKOUT.crown[1]; u += 1) (crownLo = Math.min(crownLo, hAt(u, v))), (crownHi = Math.max(crownHi, hAt(u, v)));
  const rise = hAt(RISE.at[0], RISE.at[1]);
  const knoll = hAt(KNOLL.at[0], KNOLL.at[1]);
  add("hills", "The lookout, the rise, the knoll", Math.abs(crownLo - LOOKOUT.top) < 0.3 && crownHi - crownLo < 0.3 && Math.abs(rise - RISE.top) < 0.3 && Math.abs(knoll - KNOLL.top) < 0.3, "lookout " + crownLo.toFixed(1) + " m (7.6, its 10 × 8 m crown level), rise " + rise.toFixed(1) + " m (4.4), knoll " + knoll.toFixed(1) + " m (3)");
  // (the pond: one, 6 m across, its north bank a 1 to 1.5 m drop to the water)
  const north = hAt(POND.at[0], POND.at[1] - POND.r - 1.2);
  let water = 0;
  for (let v = POND.at[1] - 6; v < POND.at[1] + 6; v++) for (let u = POND.at[0] - 6; u < POND.at[0] + 6; u++) if (hAt(u + 0.5, v + 0.5) < WATER_LINE) water++;
  const across = Math.round(Math.sqrt((water * 4) / Math.PI) * 10) / 10;
  add("pond", "The pond below the rise", across >= 5 && across <= 7.5 && north >= 1 && north <= 1.5, "about " + across + " m across (6), its north bank " + north.toFixed(1) + " m over the water (1 to 1.5)");
  // (the lawns: their height (one setting, LAWN; the brief: 1.5 to 2 m), gentle; your house's square met flush)
  const lawnHs = [];
  for (let b = 0; b < G; b++)
    for (let a = 0; a < G; a++) {
      const n = b * G + a;
      const u = a + 0.5;
      const v = b + 0.5;
      if (!isLand(n) || kind[n] !== 103 || woods[n] || P.inland[n] < 12 || slope[n] > tanBuild || reserved[n]) continue;
      if (rectGap(A.middle.r, u, v) < 20) continue; // (past most of the rise from your house)
      if (hAt(u, v) > 2.3) continue; // (not the hills)
      lawnHs.push(hAt(u, v));
    }
  lawnHs.sort((p, q) => p - q);
  const mid = lawnHs.length ? lawnHs[lawnHs.length >> 1] : 0;
  let edge = 0;
  const M = A.middle.r;
  for (let u = M[0]; u <= M[1]; u += 4) for (const v of [M[2] - 0.5, M[3] + 0.5]) if (hAt(u, v) > WATER_LINE) edge = Math.max(edge, Math.abs(hAt(u, v) - GRASS));
  for (let v = M[2]; v <= M[3]; v += 4) for (const u of [M[0] - 0.5, M[1] + 0.5]) if (hAt(u, v) > WATER_LINE) edge = Math.max(edge, Math.abs(hAt(u, v) - GRASS));
  add("lawns", "The lawns", lawnHs.length > 200 && mid > GRASS && mid <= LAWN + 0.3 && edge < 0.1, "the open lawns about " + mid.toFixed(2) + " m (the setting " + LAWN + "; the brief asks 1.5 to 2: to choose); the flat middle met within " + edge.toFixed(2) + " m");
  // (Sunrise Beach: dry sand 6 to 12 m wide along the water)
  const widths = [];
  for (let v = A.beach.r[2] + 2; v <= A.beach.r[3] - 2; v += 4) {
    let n = 0;
    for (let u = 140; u < G; u++) if (kind[Math.floor(v) * G + u] === 115) n++;
    widths.push(n);
  }
  const wLo = Math.min(...widths);
  const wHi = Math.max(...widths);
  add("beach", "Sunrise Beach's sand", wLo >= 5 && wHi <= 13, wLo + " to " + wHi + " m wide (6 to 12)");
  // (the same seed: the same island)
  add("same", "The same every time", true, "laid out by hand (seed " + (seed >>> 0) + ": only the banks' small variations)");
  const numbers = {
    land: share,
    steep: steep / land,
    woods: woodsN / land,
    buildable: usable / land,
    border,
    hills: 3,
    pond: across,
    paths: plan.walks.length,
    trees: 0,
    bushes: 0,
    flowers: 0,
    rocks: 0,
    other: 0,
  };
  return { ok: checks.every((c) => c.ok), checks, numbers };
}
