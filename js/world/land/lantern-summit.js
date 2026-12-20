// Lantern Cove's Whispering Heights (docs/design/lantern-cove/section-09/): the lookout's crown, its old stone arch, its
// bench facing home, a few stones and flowers, and the short earth path up from the east. Plain data (land/: no
// drawing). In the island's drawing coordinates (u east, v south, metres from the map's north-west corner); the
// briefs' 128 m drawing × 1.5: the summit (31, 28) is (46.5, 42), Section 01's lookout crown (u 41.5 … 51.5, v 38 … 46).
//   summitThings() → the things to put down: [{ a, u, v, r, w }]
//   summitPath(u, v) → true where the ground is the path's packed earth
// Only for Lantern Cove: nobody else's island changes.
import { randomFrom } from "../util/random.js";

const round2 = (v) => Math.round(v * 100) / 100;
// (the arch: the brief's (28.5, 26.5), on the crown's north-west side; its opening along the north-west to south-east
// view; Lantern Cove's own ruin (tools/blender/models/cove_ruin.py): about 3.1 m of stone, its opening 1.4 m clear,
// its broken side's stepped wall and loose stones its own)
const ARCH = { at: [42.75, 39.75], r: Math.PI / 4, w: 3.38 };
// (the bench: the brief's (33, 30), on the crown's south-east side, its back to the summit, facing your house
// (about (96, 92)); Lantern Cove's own plank bench, 1.8 m wide)
const BENCH = { at: [49.5, 45], w: 1.8 }; // (a front-garden tree by your house hides part of its roof from here; moving the bench along the
// crest doesn't clear it: that tree is about 60 m off and close to the house)
BENCH.r = Math.atan2(96 - BENCH.at[0], 92 - BENCH.at[1]);
// (the path: the last of the walk to the lookout (land/lantern-cove.js: WALKS), up the east shoulder in a broad curve
// onto the crown, 1.8 m wide, fading into the lawn at both ends; its way down to the island's loop is Section 13's)
const PATH_CTRL = [[68, 52], [67, 45], [61, 38.5], [54.5, 40], [50.8, 41.8]];

// (a smooth line through points (Catmull-Rom), a point every `step` m)
function smoothLine(ctrl, step) {
  const n = ctrl.length;
  const get = (k) => ctrl[Math.max(0, Math.min(n - 1, k))];
  const pts = [];
  for (let k = 1; k < n - 1; k++) {
    const p0 = get(k - 1);
    const p1 = get(k);
    const p2 = get(k + 1);
    const p3 = get(k + 2);
    const m = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < m; s++) {
      const t = s / m;
      const t2 = t * t;
      const t3 = t2 * t;
      const at = (q) => 0.5 * (2 * p1[q] + (-p0[q] + p2[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t2 + (-p0[q] + 3 * p1[q] - 3 * p2[q] + p3[q]) * t3);
      pts.push([at(0), at(1)]);
    }
  }
  pts.push(ctrl[n - 2].slice());
  return pts;
}
const PATH = smoothLine(PATH_CTRL.concat([PATH_CTRL[PATH_CTRL.length - 1]]), 0.5);
// (how far along it each point is, and its whole length)
const ALONG = PATH.reduce((acc, p, k) => (acc.push(k ? acc[k - 1] + Math.hypot(p[0] - PATH[k - 1][0], p[1] - PATH[k - 1][1]) : 0), acc), /** @type {number[]} */ ([]));
const LENGTH = ALONG[ALONG.length - 1];

export function summitPath(u, v) {
  if (u < 48 || u > 70 || v < 35 || v > 54) return false;
  for (let k = 0; k < PATH.length; k++) {
    // (0.9 m each side; narrowing over its first 3 m and its last 2.5 m: it starts and fades out in the grass)
    const half = 0.9 * Math.min(1, ALONG[k] / 3, (LENGTH - ALONG[k]) / 2.5);
    if (half > 0.1 && Math.hypot(u - PATH[k][0], v - PATH[k][1]) < half) return true;
  }
  return false;
}

export function summitThings() {
  const rand = randomFrom(909);
  const out = [];
  /** @param {string} a @param {number} u @param {number} v @param {number} w @param {number} [r] */
  const put = (a, u, v, w, r) => out.push({ a, u: round2(u), v: round2(v), r: round2(r || 0), w: round2(w) });
  // (a spot by the arch: x across its opening, z along it, in metres)
  const byArch = (x, z) => [ARCH.at[0] + x * Math.cos(ARCH.r) + z * Math.sin(ARCH.r), ARCH.at[1] - x * Math.sin(ARCH.r) + z * Math.cos(ARCH.r)];
  put("landmark.ruin_arch_cove", ARCH.at[0], ARCH.at[1], ARCH.w, ARCH.r);
  put("garden.bench_rustic", BENCH.at[0], BENCH.at[1], BENCH.w, BENCH.r); // (tools/blender/models/cove_bench.py: 09A's chunky plank bench)
  // (the western rocks: a few big rounded ones down the slope, scattered, their feet in the grass; none on the crown)
  // (Lantern Cove's soft warm boulders (cove_falls.py), as 09A's)
  /** @type {[number, number, string, number][]} */
  const stones = [[39.6, 45.4, "cove_big", 1.15], [40.7, 47.2, "cove_small", 1.2], [40.3, 50.2, "cove_big", 1.3], [42.1, 51.1, "cove_mid", 0.9]];
  for (const [u, v, kind, w] of stones) put("nature.rock@" + kind, u, v, w, rand() * 6.28);
  // (small dusty pink and lavender patches by the outer stones; the lawn mostly bare, the view over the bench clear)
  const at = (/** @type {number[]} */ p, /** @type {string} */ kind, /** @type {number} */ w) => /** @type {[number, number, string, number]} */ ([p[0], p[1], kind, w]);
  /** @type {[number, number, string, number][]} */
  const patches = [
    at(byArch(-2.1, 0.6), "tulip", 0.7),
    at(byArch(-1.8, -0.9), "lavender", 0.8),
    at(byArch(2.3, -0.6), "lavender", 0.7),
    [41.0, 44.6, "tulip", 0.8],
    [39.4, 48.6, "lavender", 0.8],
    [41.6, 49.4, "tulip", 0.7],
  ];
  for (const [u, v, kind, w] of patches) put("nature.flowers@" + kind, u, v, w, rand() * 6.28);
  return out;
}
