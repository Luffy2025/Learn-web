// Lantern Cove's Lily Falls V4 (docs/design/lantern-cove/section-08/v4/: 08-calm.png, reference.webp): a calm 12 × 10 m
// pond below a 7 m layered cliff, one narrow white column of falling water. Plain data (land/: no drawing). In the
// island's drawing coordinates (u east, v south, metres from the map's north-west corner).
//   pondThings(pond, falls) → the things to put down: [{ a, u, v, r, w }]
// As 08-calm has them: the cliff and the falls at the pond's north tip; a ring of small rounded stones along the south
// and east shore, a few bigger boulders on the east bank; four small lily groups; flowers on the banks; the south-west
// bank open grass (the way in) and the west side clear for a later path.
// Only for Lantern Cove: nobody else's island changes.

const round2 = (v) => Math.round(v * 100) / 100;
const COLUMN_MIDDLE = [1.0, 0.577];
const CLIFF_W = 23.67; // (cliff_cove.glb's width: its own size)

export function pondThings(pond, falls) {
  const [cu, cv] = pond.at;
  // (a spot round the pond: deg 0 east, 90 south, -90 north; R in the pond's own radii (1: its edge))
  const ring = (deg, R) => {
    const a = (deg * Math.PI) / 180;
    return [cu + Math.cos(a) * R * pond.r * pond.sx, cv + Math.sin(a) * R * pond.r * pond.sy];
  };
  const out = [];
  /** @param {string} a @param {number[]} p @param {number} w @param {number} [r] */
  const put = (a, p, w, r) => out.push({ a, u: round2(p[0]), v: round2(p[1]), r: round2(r || 0), w: round2(w) });
  // ----- The cliff and its falls (tools/blender/models/cove_cliff.py: both made round the falls' foot) -----
  put("landmark.cliff_cove", falls.at, CLIFF_W, 0); // (a registry model: w is its width in metres, drawn its own size)
  // (the game draws a waterfall round the middle of its box: this one's middle is this far east and south of its foot
  // (falls_column_cove.glb's box), so it's put that far off for its water to hang from the cliff's lip)
  put("nature.waterfall@falls_column_cove", [falls.at[0] + COLUMN_MIDDLE[0], falls.at[1] + COLUMN_MIDDLE[1]], 1, 0);
  // ----- Stones: a ring of small rounded ones along the south and east shore, their spacing a little varied; a few
  // bigger boulders on the east bank; none on the south-west way in -----
  /** @type {[number, number, string, number][]} */
  const shore = [
    [-14, 1.06, "cove_mid", 0.8], [-3, 1.07, "cove_small", 1.1], [8, 1.06, "cove_mid", 0.75], [18, 1.07, "cove_small", 1.0],
    [28, 1.06, "cove_mid", 0.8], [38, 1.07, "cove_small", 1.2], [47, 1.06, "cove_small", 0.95], [57, 1.07, "cove_mid", 0.7],
    [67, 1.06, "cove_small", 1.1], [77, 1.07, "cove_small", 0.9], [87, 1.06, "cove_mid", 0.7], [97, 1.07, "cove_small", 1.0],
    [107, 1.06, "cove_small", 0.85],
  ];
  shore.forEach(([deg, R, kind, w], k) => put("nature.rock@" + kind, ring(deg, R), w, k * 1.9));
  /** @type {[number, number, string, number][]} */
  const boulders = [[-30, 1.32, "cove_big", 1.2], [-8, 1.38, "cove_mid", 1.3], [42, 1.42, "cove_big", 1.1], [60, 1.5, "cove_mid", 1.2]];
  boulders.forEach(([deg, R, kind, w], k) => put("nature.rock@" + kind, ring(deg, R), w, k * 2.3 + 0.5));
  // ----- Lilies: four small groups, each with one bloom, sheltered near the banks; the falls' water clear -----
  for (const [deg, R, r] of [[168, 0.62, 0.4], [118, 0.6, 2.1], [40, 0.62, 4.0], [-12, 0.66, 5.3]]) put("nature.lily@lilies_flowering", ring(deg, R), 0.95, r);
  // ----- Flowers: pink and lavender patches on the banks behind the stones; the way in clear -----
  /** @type {[number, number, string, number][]} */
  const patches = [[-25, 1.55, "tulip", 0.9], [10, 1.5, "lavender", 1.0], [30, 1.6, "tulip", 0.8], [72, 1.45, "lavender", 0.9], [95, 1.42, "tulip", 0.8], [-150, 1.45, "lavender", 0.9]];
  patches.forEach(([deg, R, kind, w], k) => put("nature.flowers@" + kind, ring(deg, R), w, k * 1.3));
  return out;
}
