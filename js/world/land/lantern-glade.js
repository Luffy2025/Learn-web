// Lantern Cove's Secret Glade, its way in (docs/design/lantern-cove/section-10/): the short shaded path up from the
// island's loop, bending gently west and back, framed by two offset broadleaf trees; mushrooms among ferns at the left
// trunk, a mossy log in low foliage with blooms at its end on the right; and the plot's corners softened with ferns,
// flower patches and a stone (no hedge). The 14 × 14 m lawn itself is left to the player: nothing in it. Plain data
// (land/: no drawing). In the island's drawing coordinates (u east, v south, metres from the map's north-west corner);
// the brief's 128 m drawing × 1.5 for places: its plot centre (64, 31) is the glade Section 01 kept (u 88 … 104,
// v 36 … 52), the 14 × 14 m plot u 89 … 103, v 37 … 51 at its middle.
//   gladeThings() → the things to put down: [{ a, u, v, r, w }]
//   gladePath(u, v) → true where the ground is the path's packed earth
// Only for Lantern Cove: nobody else's island changes.
import { randomFrom } from "../util/random.js";

export const GLADE_PLOT = [89, 103, 37, 51]; // (the clear lawn: u0, u1, v0, v1)
const round2 = (v) => Math.round(v * 100) / 100;
// (the path: from the island's loop (Section 13 joins it) north, bending gently west and back, its last metre fading
// into the grass before the plot; 1.8 m wide, pale earth)
export const GLADE_PATH_CTRL = [[96, 60.8], [95.4, 58.6], [94.4, 56.6], [95.2, 54.4], [96, 52.6]];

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
const PATH = smoothLine([GLADE_PATH_CTRL[0]].concat(GLADE_PATH_CTRL, [GLADE_PATH_CTRL[GLADE_PATH_CTRL.length - 1]]), 0.5);
const ALONG = PATH.reduce((acc, p, k) => (acc.push(k ? acc[k - 1] + Math.hypot(p[0] - PATH[k - 1][0], p[1] - PATH[k - 1][1]) : 0), acc), /** @type {number[]} */ ([]));
const LENGTH = ALONG[ALONG.length - 1];

export function gladePath(u, v) {
  if (u < 91 || u > 100 || v < 51.5 || v > 62) return false;
  for (let k = 0; k < PATH.length; k++) {
    // (0.9 m each side; fading in over its first metre (from the loop's grass) and out over its last)
    // (the ground is painted a metre square at a time (this is asked at a square's middle): every square the path's
    // width reaches into is earth, its edges softened by the ground's own blending)
    const half = 0.9 * Math.min(1, ALONG[k] / 1, (LENGTH - ALONG[k]) / 1);
    if (half > 0.1 && Math.hypot(u - PATH[k][0], v - PATH[k][1]) < half + 0.45) return true;
  }
  return false;
}

export function gladeThings() {
  const rand = randomFrom(1010);
  const out = [];
  /** @param {string} a @param {number} u @param {number} v @param {number} w @param {number} [r] */
  const put = (a, u, v, w, r) => out.push({ a, u: round2(u), v: round2(v), r: round2(r === undefined ? rand() * 6.28 : r), w: round2(w) });
  // (the two framing trees, offset either side of the bend (Section 04's storybook trees): their trunks set back from
  // the plot by more than their crowns reach, their crowns over the path for its shade, the lawn bright beyond)
  put("nature.tree@story_round", 91.2, 57.4, 1.25);
  put("nature.tree@story_tall", 100.6, 55.2, 1.2);
  // (left: three ferns at the left trunk, mushrooms nested among them, half a metre and more back from the path)
  put("nature.fern", 91.9, 55.8, 1.0);
  put("nature.fern", 90.1, 56.4, 1.15);
  put("nature.fern", 92.4, 58.4, 0.95);
  put("nature.mushrooms", 92.5, 56.6, 0.8);
  // (right: a weathered mossy log tucked into low foliage, blooms near its end)
  put("nature.log@mossy", 98.7, 56.7, 1.0, 0.35);
  put("nature.fern", 97.9, 57.8, 0.9);
  put("nature.bush", 101.7, 57.9, 0.8);
  put("nature.flowers@lavender", 99.8, 57.6, 0.7);
  put("nature.flowers@tulip", 100.1, 56.3, 0.6);
  // (a few small pebbles at the path's edges, low: you walk over them)
  put("nature.rock@pebbles", 93.4, 55.4, 0.5);
  put("nature.rock@pebbles", 97.1, 53.8, 0.45);
  put("nature.rock@pebbles", 96.9, 58.6, 0.5);
  // (the woods behind the glade thickened (Section 04's back row was thin: the sea showed between its trunks): a second
  // row of its storybook trees and pines across the north, overlapping, with two daylight gaps kept at the sides (10B))
  /** @type {[string, number, number, number][]} */
  const back = [
    ["nature.tree@story_tall", 94.2, 21.6, 1.2],
    ["nature.tree@story_round", 101.6, 23.6, 1.25],
    ["nature.pine@story", 88.6, 22.0, 1.1],
    ["nature.tree@story_round", 96.8, 18.8, 1.3],
    ["nature.tree@story_tall", 91.2, 16.6, 1.15],
    // (pines in the gaps behind: their needles come down near the ground, so the sea doesn't show between the trunks)
    ["nature.pine@story", 99.4, 20.6, 1.1],
    ["nature.pine@story", 85.6, 26.2, 1.05],
    ["nature.pine@story", 109.2, 27.4, 1.05],
  ];
  for (const [a, u, v, w] of back) put(a, u, v, w);
  // (the plot's corners softened from outside: ferns, flower patches and a stone, with quiet gaps (no hedge))
  put("nature.fern", 87.2, 35.6, 1.0); // (north-west)
  put("nature.flowers@lavender", 88.4, 34.8, 0.8);
  put("nature.flowers@tulip", 105.0, 35.4, 0.8); // (north-east)
  put("nature.bush", 106.0, 36.6, 0.9);
  put("nature.flowers@lavender", 105.3, 52.6, 0.8); // (south-east)
  put("nature.fern", 104.8, 53.7, 1.0);
  put("nature.rock@cove_small", 87.0, 53.0, 0.9); // (south-west)
  put("nature.flowers@tulip", 87.9, 54.1, 0.7);
  return out;
}

// The woods' floor behind the glade (the product owner, 21 December 2026: "sea through the glade"): from the plot at eye
// level the sea still showed under the crowns, between the trunks, west-north-west round to north-north-east. Low cover
// out in the woods there, 12 to 22 m from the plot's middle (behind its back row: the plot stays open, no hedge round
// it): leafy bushes about 1.3 to 1.6 m tall, unevenly spaced, and a few more tiered pines (their needles low); none on a
// trunk, a walk or anything else. things: everything already on the island; ok(u, v): grass, off the walks, outside the
// kept places. Checked by sight lines from the plot (docs/design/lantern-cove/README.md)
export function gladeUnderstory(things, ok) {
  const rand = randomFrom(606);
  const out = [];
  const mid = [(GLADE_PLOT[0] + GLADE_PLOT[1]) / 2, (GLADE_PLOT[2] + GLADE_PLOT[3]) / 2];
  const trunks = things.filter((t) => /^nature\.(tree|pine)/.test(t.a));
  const small = things.filter((t) => !/^nature\.(tree|pine)/.test(t.a));
  const near = (list, u, v, d) => list.some((t) => (t.u - u) ** 2 + (t.v - v) ** 2 < d * d);
  const put = (a, u, v, w) => {
    const t = { a, u: round2(u), v: round2(v), r: round2(rand() * 6.28), w: round2(w) };
    out.push(t);
    return t;
  };
  // (bushes: two loose bands, every 2 to 3 m along them, each nudged in and out)
  for (const [r0, step] of [[13.5, 2.4], [17, 2.8], [20.5, 3.2]])
    for (let deg = 196; deg <= 312; deg += (step / r0) * (180 / Math.PI)) {
      const a = ((deg + (rand() - 0.5) * 6) * Math.PI) / 180;
      const r = r0 + (rand() - 0.5) * 2.2;
      const u = mid[0] + Math.cos(a) * r;
      const v = mid[1] + Math.sin(a) * r;
      // (room to walk between them, everywhere: a bush this size stops you 0.75 to 0.9 m from its middle, you're 0.52 m
      // wide; so never a pocket of ground you can't get into (the island's walk map))
      if (!ok(u, v) || near(trunks, u, v, 2.0) || near(small, u, v, 1.6) || near(out, u, v, 2.5)) continue;
      if (rand() < 0.12) continue; // (now and then a gap: a woodland floor, not a row)
      put("nature.bush", u, v, 1.65 + rand() * 0.4);
    }
  // (and a few pines in the gaps between the back row's trunks, further out)
  for (let deg = 200; deg <= 310; deg += 9) {
    const a = ((deg + (rand() - 0.5) * 5) * Math.PI) / 180;
    const r = 23 + rand() * 3;
    const u = mid[0] + Math.cos(a) * r;
    const v = mid[1] + Math.sin(a) * r;
    if (!ok(u, v) || near(trunks, u, v, 3.6) || near(small, u, v, 1.6) || near(out, u, v, 2.5)) continue;
    trunks.push(put("nature.pine@story", u, v, 1.0 + rand() * 0.2));
  }
  return out;
}

