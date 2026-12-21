// Lantern Cove's Lantern Walk (docs/design/lantern-cove/section-13/): the earlier sections' path ends joined into one
// walk round the island's middle, with short branches to every place, and its path lanterns. Plain data (land/: no
// drawing). In the island's drawing coordinates (u east, v south, metres from the map's north-west corner).
//   walkPath(u, v) → true where the Lantern Walk's packed earth is (asked after the sand: on the sand, the sand shows)
//   walkThings() → its lanterns: [{ a, u, v, r, w, walk }]
//   WALK_LINES → its lines, for the checks: [{ name, w, pts }]
// The walk follows the lines Section 01 kept free for it (lantern-cove.js: WALKS), so nothing earlier moves; where the
// brief's guide points (its 128 m drawing) don't fit the island as built, the island wins (the brief: "follow the actual
// island for distances"). Only for Lantern Cove: nobody else's island changes.

const round2 = (v) => Math.round(v * 100) / 100;
// (the main walk 2 m; the branches 1.6 to 1.8 m; `fade`: the end that fades into the lawn, metres)
const LINES = [
  // (the loop, clockwise from the west fork south of the garden: west along the south lawn, up the west side, past the
  // windmill's and west meadow's branches, along the north, down the east side past the stall's branch, back west north
  // of the east meadow to the east fork; the stretch between the two forks is the dock's walk: no crossroads)
  { name: "the loop", w: 2, ctrl: [[96.3, 125.6], [84, 125.8], [72, 125], [52, 122], [45, 110], [44, 96], [45, 80], [52, 66], [62, 63.4], [74, 62], [96, 60], [118, 62], [128, 64.4], [138, 67.4], [145.5, 69.6], [150, 78], [151, 96], [150, 112], [142, 122], [128, 124.6], [114, 123.6], [104, 121], [96.6, 119.4]] },
  // (the dock's walk: from the landing walk's top (section 11) north through both forks to the rose arch)
  { name: "to the rose arch", w: 2, ctrl: [[97.5, 142.5], [98.6, 137.5], [96.6, 131], [96.3, 125.6], [96.6, 119.4], [96.2, 112], [96, 106.6]] },
  // (branches)
  { name: "to the lookout", w: 1.8, ctrl: [[62, 63.4], [66.4, 58], [68, 53]] }, // (joins Section 09's path up its east shoulder)
  { name: "to the windmill", w: 1.8, ctrl: [[44.6, 88], [38, 86.6], [31, 85.2], [25.4, 84.2]] },
  { name: "to the west meadow", w: 1.6, ctrl: [[44.2, 104], [42.6, 104], [40.6, 104]], fade: 1.5 },
  { name: "to the stall and the beach", w: 1.8, ctrl: [[150.9, 96], [155, 96.4], [158.4, 97.4], [160, 103], [160.6, 110], [161, 116.6]] }, // (seaward of the stall, along the grass behind the beach bench)
  { name: "onto the sand", w: 1.6, ctrl: [[158.6, 97.8], [161, 98.6], [163.5, 99]] }, // (fades into the sand by itself)
  { name: "to the east meadow", w: 1.6, ctrl: [[126, 124.4], [126, 127.5], [126, 131.2]], fade: 1.5 },
  { name: "to the picnic knoll", w: 1.8, ctrl: [[58, 123.4], [55.6, 129], [53.8, 134], [53, 137.2]], fade: 0.8 },
  { name: "to the vegetable gate", w: 1.6, ctrl: [[71, 124.9], [73.4, 116], [74.6, 107], [75, 100.2]] },
  { name: "to the paddock gate", w: 1.6, ctrl: [[119.4, 123.9], [119.2, 112], [119, 101]] },
];

function smoothLine(ctrl, step) {
  const n = ctrl.length;
  const get = (k) => ctrl[Math.max(0, Math.min(n - 1, k))];
  const pts = [];
  for (let k = 0; k < n - 1; k++) {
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
  pts.push(ctrl[n - 1].slice());
  return pts;
}

/** @type {{ name: string, w: number, pts: number[][], half: number[] }[]} */
export const WALK_LINES = LINES.map((l) => {
  const pts = smoothLine(l.ctrl, 0.5);
  const along = [0];
  for (let k = 1; k < pts.length; k++) along.push(along[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
  const total = along[along.length - 1];
  const half = along.map((a) => (l.w / 2) * (l.fade ? Math.min(1, (total - a) / l.fade) : 1));
  return { name: l.name, w: l.w, pts, half };
});
// (looked up by 4 m cells: the ground asks for every metre square)
const CELL = 4;
const cells = new Map();
for (const line of WALK_LINES)
  line.pts.forEach((p, k) => {
    const r = line.half[k] + 0.5;
    for (let a = Math.floor((p[0] - r) / CELL); a <= Math.floor((p[0] + r) / CELL); a++)
      for (let b = Math.floor((p[1] - r) / CELL); b <= Math.floor((p[1] + r) / CELL); b++) {
        const key = a + "," + b;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push([p[0], p[1], line.half[k]]);
      }
  });

export function walkPath(u, v) {
  const here = cells.get(Math.floor(u / CELL) + "," + Math.floor(v / CELL));
  if (!here) return false;
  // (the ground is painted a metre square at a time (asked at its middle): every square the walk's width reaches into,
  // less a little, so its edges break into the lawn rather than run as a straight band)
  for (const [pu, pv, half] of here) if (half > 0.1 && Math.hypot(u - pu, v - pv) < half + 0.35) return true;
  return false;
}

// (its lanterns: the existing path lantern, at the forks and the blind bends first, then 12 to 18 m apart on the long open
// stretches; each 0.4 m beyond the walk's edge, on the side away from the view, never in a pair; none in the clearings,
// by the gates or seats, or in the windmill's sails)
// [line, how far along (m), side (+1 right of the way the line runs, −1 left)]
/** @type {[string, number, number][]} */
const LIGHTS = [
  ["the loop", 6, -1], // (the west fork, just west of it on its outer side)
  ["the loop", 22, -1], // (where the vegetable gate's branch leaves: across the walk from it)
  ["the loop", 41, 1], // (where the picnic knoll's branch leaves)
  ["the loop", 55, -1], // (the south-west bend)
  ["the loop", 84, 1], // (the windmill's branch, across from it)
  ["the loop", 99, -1], // (the north-west bend)
  ["the loop", 118, 1], // (the lookout's branch, across from it)
  ["the loop", 134, 1],
  ["the loop", 152, 1], // (the glade's path, across from it)
  ["the loop", 166, 1],
  ["the loop", 182, 1], // (the pond's south-west bank: the loop itself passes it, the pond on its left)
  ["the loop", 203, -1], // (the north-east bend)
  ["the loop", 231, 1], // (the stall's branch, across from it)
  ["the loop", 252, -1], // (the south-east bend)
  ["the loop", 272, 1], // (the east meadow's branch, across from it)
  ["to the rose arch", 26, 1], // (the east fork, just north of it)
  ["to the stall and the beach", 14, -1], // (the blind bend round the stall)
];

export function walkThings() {
  const out = [];
  for (const [name, at, side] of LIGHTS) {
    const line = WALK_LINES.find((l) => l.name === name);
    if (!line) continue;
    let k = 1;
    let d = 0;
    while (k < line.pts.length - 1 && d + Math.hypot(line.pts[k][0] - line.pts[k - 1][0], line.pts[k][1] - line.pts[k - 1][1]) < at) {
      d += Math.hypot(line.pts[k][0] - line.pts[k - 1][0], line.pts[k][1] - line.pts[k - 1][1]);
      k++;
    }
    const [u0, v0] = line.pts[k - 1];
    const [u1, v1] = line.pts[k];
    const len = Math.hypot(u1 - u0, v1 - v0) || 1;
    const du = (u1 - u0) / len;
    const dv = (v1 - v0) / len;
    // (right of the way it runs, u east and v south: (−dv, du))
    const off = line.w / 2 + 0.4 + 0.15;
    const u = u0 + side * -dv * off;
    const v = v0 + side * du * off;
    out.push({ a: "garden.lantern_post", u: round2(u), v: round2(v), r: round2(Math.atan2(-side * -dv, -side * du)), w: 0.39, walk: true });
  }
  return out;
}
