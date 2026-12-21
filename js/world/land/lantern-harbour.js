// Lantern Cove's harbour and Sunrise Beach bench (docs/design/lantern-cove/section-11/): the south dock in the cove, a
// wooden rowing boat moored on its east side, the short landing walk from the deck across the sand to the grass with
// two path lanterns, and one bench on the east beach's grassy edge facing the sea. Plain data (land/: no drawing). In
// the island's drawing coordinates (u east, v south, metres from the map's north-west corner); the brief's 128 m
// drawing × 1.5 for places: its dock start (65, 109) is the cove Section 01 kept, (97.5, 163.5).
//   harbourThings() → the things to put down: [{ a, u, v, r, w }]
//   harbourPath(u, v) → true where the landing walk's packed earth is (on grass only: on the sand, the sand shows)
// Only for Lantern Cove: nobody else's island changes.

const round2 = (v) => Math.round(v * 100) / 100;
// (the dock: pointing south from the cove's head, its deck 0.38 m over the sea (the game's dock); its inner end where the
// sand is the deck's height (v 162.6: flush, no lip). The cove is very shallow (Section 03's clear shallows: the water
// starts at v 169 and is 0.3 m deep only at v 173), so it's 10 m long, not the brief's 6: its outer third over the water
// and the boat beside it where the water's deep enough for its keel)
export const DOCK = { u: 97.5, v0: 162.6, length: 10 };
// (the landing walk: from the deck's inner end across the sand, curving gently through the brief's (65, 105), (63, 100)
// and (65, 95) to the grass; 2 m wide; Section 13 joins it to the rose arch and the loop)
export const HARBOUR_PATH_CTRL = [[97.5, 163], [97.5, 157.5], [94.5, 150], [97.5, 142.5]];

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
const PATH = smoothLine([HARBOUR_PATH_CTRL[0]].concat(HARBOUR_PATH_CTRL, [HARBOUR_PATH_CTRL[HARBOUR_PATH_CTRL.length - 1]]), 0.5);
const ALONG = PATH.reduce((acc, p, k) => (acc.push(k ? acc[k - 1] + Math.hypot(p[0] - PATH[k - 1][0], p[1] - PATH[k - 1][1]) : 0), acc), /** @type {number[]} */ ([]));
const LENGTH = ALONG[ALONG.length - 1];
// (where the walk's line is at a given v (its middle), for setting the lanterns beside it)
const middleAt = (v) => PATH.reduce((best, p) => (Math.abs(p[1] - v) < Math.abs(best[1] - v) ? p : best), PATH[0]);

export function harbourPath(u, v) {
  if (u < 91 || u > 101 || v < 140 || v > 164) return false;
  for (let k = 0; k < PATH.length; k++) {
    // (1 m each side, its far end fading into the grass; the ground is painted a metre square at a time (asked at a
    // square's middle): every square the walk's width reaches into)
    const half = 1.0 * Math.min(1, (LENGTH - ALONG[k]) / 1.5);
    if (half > 0.1 && Math.hypot(u - PATH[k][0], v - PATH[k][1]) < half + 0.45) return true;
  }
  return false;
}

export function harbourThings() {
  const out = [];
  /** @param {string} a @param {number} u @param {number} v @param {number} w @param {number} r @param {object} [more] */
  const put = (a, u, v, w, r, more) => out.push(Object.assign({ a, u: round2(u), v: round2(v), r: round2(r), w: round2(w) }, more || {}));
  // (the dock: its middle, along the v (south) line)
  put("sunrise.dock", DOCK.u, DOCK.v0 + DOCK.length / 2, DOCK.length, 0);
  // (the rowing boat, as 11A: its bow at the dock's outer east post, lying out past the deck's end where the water's 0.25
  // to 0.47 m deep (its keel clear of the sand), turned 0.25 so its bow points north and a little west; 4.2 m long (the
  // product owner: bigger than the pictures); riding a little high (registry raise -0.044) so the sea never shows inside
  // it. Just to look at: tools/blender/models/cove_rowboat.py)
  put("landmark.rowboat_cove", DOCK.u + 1.8, DOCK.v0 + DOCK.length + 1.7, 4.2, 0.25);
  // (two path lanterns beside the walk, their bases 0.4 m beyond its edges: one on the west by the brief's south 102,
  // one on the east by its south 96; the line to the gate kept clear)
  const west = middleAt(153);
  const east = middleAt(144);
  put("garden.lantern_post", west[0] - 1.4, west[1], 0.39, Math.PI / 2, { walk: true }); // (walk: the walk's own, allowed in the lawn)
  put("garden.lantern_post", east[0] + 1.4, east[1], 0.39, -Math.PI / 2, { walk: true });
  // (the Sunrise Beach bench: on level grass at the east beach's top, about 1 m back from the sand (the grass ends at
  // u 164.9 here), well east of the building plot (u 150), facing east to the open sea; 1.5 m kept clear behind it)
  put("garden.bench_rustic", 163.3, 117, 1.79, Math.PI / 2);
  return out;
}
