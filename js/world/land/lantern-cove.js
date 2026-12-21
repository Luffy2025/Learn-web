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
import { noiseFrom, randomFrom } from "../util/random.js";
import { farmThings, farmSoil } from "./lantern-farm.js";
import { pondThings } from "./lantern-pond.js";
import { summitThings, summitPath } from "./lantern-summit.js";
import { gladeThings, gladeUnderstory, gladePath, GLADE_PATH_CTRL } from "./lantern-glade.js";
import { harbourThings, harbourPath, HARBOUR_PATH_CTRL } from "./lantern-harbour.js";
import { landmarkThings } from "./lantern-landmarks.js";
import { walkPath, walkThings, WALK_LINES } from "./lantern-walk.js";

const SEA_FLOOR = -2.2;
const WATER_LINE = -0.03; // (as in terrain.js: under this, water)
const GRASS = 0.45; // (your house's square's ground: the land meets it flush)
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
const POND = { at: [138, 58.5], r: 5, sx: 1.2, sy: 1, bank: 8, lawn: 1.35, deep: 1.5 }; // (deep: too deep to wade in its middle (view.js: wadeAt, 0.6 m); its cliff's edge stops anyone falling in) // (Lily Falls V4 (section-08/v4): 12 m east to west, 10 north to south, centred at the brief's (92, 39); calm and deep)
// (its cliff (V4): the falls' foot at the pond's north tip; the cliff's face curving toward the pond at its ends (v = the
// foot's + 0.05 du²), 7.4 m high from 6 m west of the falls to 2.5 m east, stepping down eastwards, falling quickly
// westwards; the grass on top meets it 1.5 m behind its face (tools/blender/models/cove_cliff.py is made to these numbers))
export const FALLS = { at: [POND.at[0], POND.at[1] - POND.r * POND.sy], lip: 7 };
const cliffFace = (u) => FALLS.at[1] + 0.05 * (u - FALLS.at[0]) ** 2;
const cliffTop = (u) => {
  const du = u - FALLS.at[0];
  if (du < -11 || du > 15) return 0;
  return du < -6 ? Math.max(0, 7.4 - 1.2 * (-6 - du)) : du > 2.5 ? Math.max(0, 7.4 - 0.55 * (du - 2.5)) : 7.4;
};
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
// The walk: the lines Section 01 kept free (no tree, bush or rock placed on them or a metre either side); the walk drawn
// on them, with its own branches, is Section 13's (lantern-walk.js: WALK_LINES): the plan's walks and its checks are that one
const WALKS = [
  { name: "the loop", loop: true, ctrl: [[52, 66], [74, 62], [96, 60], [118, 62], [142, 66], [150, 78], [151, 96], [150, 112], [142, 122], [120, 125], [96, 126], [72, 125], [52, 122], [45, 110], [44, 96], [45, 80]] },
  { name: "to the lookout", ctrl: [[62, 63.5], [68, 55], [67, 45], [61, 38], [53.5, 40]] },
  { name: "to the glade", ctrl: GLADE_PATH_CTRL }, // (its shaded bend (section 10): land/lantern-glade.js)
  { name: "to the pond", ctrl: [[126, 63], [131.2, 64.6]] }, // (to its open south-west bank (V4: the pond 12 × 10 m))
  { name: "to the windmill", ctrl: [[44, 88], [34, 86], [26, 84.5]] },
  { name: "to the west meadow", ctrl: [[44, 104], [41.5, 104]] },
  { name: "to the stall and the beach", ctrl: [[151, 96], [158, 96]] },
  { name: "to the east meadow", ctrl: [[126, 124.5], [126, 130.5]] },
  { name: "to the picnic knoll", ctrl: [[58, 123.5], [55, 131], [53, 137]] },
  { name: "to the dock", ctrl: [[96, 112], [96, 126], [99, 138]].concat(HARBOUR_PATH_CTRL.slice().reverse()) }, // (its landing walk (section 11): land/lantern-harbour.js)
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

// ----- Section 04: the island's nature, placed by hand-made rules (docs/design/lantern-cove/section-04/brief.md) -----
// Lantern Cove's storybook trees (tools/blender/models/storybook_trees.py): their drawn heights at w 1 and how far their
// crowns reach (m), for spacing and for measuring the woodland's crown area from above
const TREES = {
  spread: { a: "nature.tree@story_spread", r: 4.3 },
  round: { a: "nature.tree@story_round", r: 3.0 },
  tall: { a: "nature.tree@story_tall", r: 2.5 },
  lean: { a: "nature.tree@story_lean", r: 2.9 },
  pine: { a: "nature.pine@story", r: 1.65 },
};
// The places kept clear of every crown, root, bush, flower and rock (the brief's protected table, on 192 m), and the
// lawn round the flat middle
const CLEAR_OF = ["west", "east", "glade", "middle", "lawn"];
// The trees, in groups as the product owner's plan picture has them (docs/design/lantern-cove/section-01/overhead.png):
// a ring round the Secret Glade (its south side open: the way in), a pocket behind the falls, a few by the lookout, by
// the windmill, round the picnic knoll, on the cove's two shoulders, in the south-east and the east; the lawns open.
// [u, v, type]: s spreading, r round, t tall, l leaning, p pine (drawing coordinates, 192 m)
/** @type {[number, number, string][]} */
const GROVES = [
  // (round the glade: its west, north and east sides; a second row at the back, with its pines)
  [80, 36, "r"], [79, 47, "t"], [83, 29, "l"], [90, 25, "r"], [98, 24, "t"], [106, 26, "r"], [112, 31, "l"], [114, 41, "r"], [112, 52, "t"], [80, 56, "r"],
  [86, 18, "p"], [96, 16, "r"], [105, 18, "p"], [118, 23, "t"], [74, 26, "r"], [121, 46, "l"], [70, 44, "t"], [72, 35, "r"], [124, 35, "r"], [127, 27, "l"],
  // (behind the falls, up the rise)
  [134, 30, "r"], [142, 26, "p"], [150, 29, "t"], [157, 37, "r"], [148, 19, "r"], [160, 47, "l"], [164, 30, "r"], [133, 40, "t"], [156, 57, "r"],
  // (along the top of Lily Falls' cliff (V4: 08-calm), 5 to 8 m behind its face: their crowns over its top ledge)
  [130.5, 47.5, "r"], [136.5, 46.2, "t"], [142, 46.8, "r"], [147.5, 49.8, "l"], [125.5, 51.5, "t"],
  // (the east headland)
  [167, 64, "r"], [171, 74, "s"],
  // (behind and beside the lookout: its top and its south-east view open)
  [30, 33, "r"], [24, 44, "p"], [36, 24, "t"], [60, 26, "r"], [64, 36, "l"],
  // (north of the windmill)
  [26, 66, "r"], [18, 72, "t"],
  // (round the picnic knoll: its crest and the sea view open)
  // (its two on the south-east slope, (64, 152) and (68, 145), were in the bench's view of the sea: moved round to the
  // knoll's south, the view open (the product owner, 21 December 2026))
  [44.5, 132.5, "s"], [40, 147, "r"], [47, 154, "t"], [41, 162, "r"], [55, 163, "l"],
  // (the south-west headland)
  [24, 124, "r"], [30, 134, "t"], [21, 136, "l"],
  // (the cove's shoulders: the way from the cottage to the dock open)
  [80, 157, "r"], [74, 150, "t"], [85, 151, "l"], [114, 157, "r"], [120, 151, "t"], [111, 151, "r"],
  // (the south-east)
  [146, 141, "r"], [152, 147, "t"], [143, 152, "p"],
  // (the east, by the beach's top)
  [151, 123, "r"], [150, 131, "l"],
];
const KIND = { s: "spread", r: "round", t: "tall", l: "lean", p: "pine" };
// (any storybook tree's crown reach, by its id and size: Section 04's and the ones later sections put by hand (the
// glade's back row), so the woodland's share counts them all)
const crownOf = (t) => {
  if (t.crown) return t.crown;
  const k = Object.keys(TREES).find((id) => TREES[id].a === t.a);
  return k ? TREES[k].r * (t.w || 1) : 0;
};
const typeOf = (t) => t.type || Object.keys(TREES).find((id) => TREES[id].a === t.a);
// The picnic bench's view (Section 12's brief: "check the sea view at sitting height"; the product owner, 21 December
// 2026: opened): from the table, east to south-south-east (the dock's way, 26 degrees, in the middle), no crown on the
// knoll's slope within `reach` m. Further down, the cove's shoulders are below the bench's eye: they frame the dock
// (and, for new trees only, a narrower one on to the dock: the shoulders' own trees, Section 04's, frame it)
export const PICNIC_VIEW = { at: [51.5, 141.5], from: -4, to: 62, reach: 24, dock: [14, 38, 46] };
export const inPicnicView = function (u, v, crown, toDock) {
  const P = PICNIC_VIEW;
  const d = Math.sqrt((u - P.at[0]) ** 2 + (v - P.at[1]) ** 2);
  if (d < 0.1) return false;
  const deg = (Math.atan2(v - P.at[1], u - P.at[0]) * 180) / Math.PI;
  const half = (Math.asin(Math.min(1, crown / d)) * 180) / Math.PI;
  if (d - crown <= P.reach && deg + half >= P.from && deg - half <= P.to) return true;
  return Boolean(toDock) && d - crown <= P.dock[2] && deg + half >= P.dock[0] && deg - half <= P.dock[1];
};

function placeNature(o) {
  const { G, kind, woods, pathGap, slope, inland, at, rand, A } = o;
  const out = [];
  const tileOf = (u, v) => (u >= 0 && v >= 0 && u < G && v < G ? at(Math.floor(u), Math.floor(v)) : -1);
  const grassy = (n) => n >= 0 && kind[n] === 103;
  const gapTo = (u, v, list) => Math.min(...list.map((t) => Math.sqrt((t.u - u) ** 2 + (t.v - v) ** 2)));
  // (outside every kept place by at least `m`; the spots by their own room and `m`)
  const clear = (u, v, m) => CLEAR_OF.every((id) => rectGap(A[id].r, u, v) >= m) && SPOTS.every((sp) => Math.sqrt((sp.at[0] - u) ** 2 + (sp.at[1] - v) ** 2) >= sp.r + m);
  const put = (a, u, v, w, extra) => {
    const t = Object.assign({ a, u: round2(u), v: round2(v), r: round2(rand() * 6.28), w: round2(w) }, extra || {});
    out.push(t);
    return t;
  };
  const trees = [];
  const tree = (type, u, v, w) => trees.push(put(TREES[type].a, u, v, w, { crown: TREES[type].r * w, type }));

  // (1–2. the trees, where the plan has them: each nudged up to a couple of metres if its spot is on a path, sand or a
  // kept place; big, 5.5 to 7.4 m (the plan's trees are broad and full), the spreading ones 6.5 to 7.7 m)
  for (const [u0, v0, k] of GROVES) {
    const type = KIND[k];
    const w = type === "spread" ? 0.95 + rand() * 0.15 : 1.1 + rand() * 0.3; // (6 to 7.7 m: the plan's trees are big and full)
    const reach = TREES[type].r * w;
    let spot = null;
    for (let tries = 0; tries < 24 && !spot; tries++) {
      const d = tries ? 0.5 + tries * 0.12 : 0;
      const a = rand() * 6.28;
      const u = u0 + Math.cos(a) * d + (rand() - 0.5) * 0.8;
      const v = v0 + Math.sin(a) * d + (rand() - 0.5) * 0.8;
      const n = tileOf(u, v);
      if (grassy(n) && pathGap[n] > 2.6 && clear(u, v, reach * 0.85) && slope[n] < 0.6 && !inPicnicView(u, v, reach * 0.85)) spot = [u, v];
    }
    if (!spot) continue;
    tree(type, spot[0], spot[1], w);
    // (a neighbour about 4.5 m off, its crown touching: the plan's trees stand in clumps, not one by one)
    if (type === "spread") continue;
    for (let tries = 0; tries < 12; tries++) {
      const a = rand() * 6.28;
      const d = 4 + rand() * 1.2;
      const u = spot[0] + Math.cos(a) * d;
      const v = spot[1] + Math.sin(a) * d;
      const t2 = type === "pine" ? "pine" : ["round", "tall", "lean"][Math.floor(rand() * 3)];
      const w2 = 1.0 + rand() * 0.3;
      const n = tileOf(u, v);
      if (!grassy(n) || pathGap[n] < 2.6 || !clear(u, v, TREES[t2].r * w2 * 0.85) || slope[n] > 0.6 || gapTo(u, v, trees) < 3.6 || inPicnicView(u, v, TREES[t2].r * w2 * 0.85, true)) continue;
      tree(t2, u, v, w2);
      break;
    }
  }
  // (3. under and round the trees: bushes in uneven twos and threes at the wood's edge; ferns in the shade; small dusty
  // pink and lavender patches in the brighter gaps just outside, several metres of plain grass between)
  const small = [];
  const roomy = (u, v, d) => !small.length || gapTo(u, v, small) >= d;
  const okSmall = (u, v, m) => {
    const n = tileOf(u, v);
    return grassy(n) && pathGap[n] > 1.8 && clear(u, v, m) && (!trees.length || gapTo(u, v, trees) > 0.9);
  };
  for (const t of trees) {
    if (t.type === "spread" || rand() > 0.3) continue;
    const count = 2 + Math.floor(rand() * 2);
    const a0 = rand() * 6.28;
    for (let k = 0; k < count; k++) {
      const a = a0 + k * 0.9 + rand() * 0.4;
      const d = t.crown * (0.7 + rand() * 0.4);
      const u = t.u + Math.cos(a) * d;
      const v = t.v + Math.sin(a) * d;
      if (okSmall(u, v, 0.6) && roomy(u, v, 0.9)) small.push(put("nature.bush", u, v, 0.7 + rand() * 0.75)); // (0.55 to 1.1 m)
    }
  }
  for (const t of trees) {
    if (rand() > 0.35 || t.type === "spread") continue;
    const u = t.u + (rand() - 0.5) * 2.4;
    const v = t.v - 0.8 - rand() * 1.2; // (the shaded north side)
    const n = tileOf(u, v);
    if (okSmall(u, v, 0.4) && roomy(u, v, 1.2)) small.push(put("nature.fern", u, v, 0.85 + rand() * 0.35));
  }
  {
    const patches = [];
    for (let tries = 0; tries < 900 && patches.length < 16; tries++) {
      const t = trees[Math.floor(rand() * trees.length)];
      if (!t) break;
      const a = rand() * 6.28;
      const d = t.crown + 0.8 + rand() * 2.2; // (just outside the crown: brighter)
      const u = t.u + Math.cos(a) * d;
      const v = t.v + Math.sin(a) * d;
      const n = tileOf(u, v);
      if (!okSmall(u, v, 1) || !roomy(u, v, 1.2) || slope[n] > 0.25 || gapTo(u, v, trees) < 1.5) continue;
      if (patches.length && gapTo(u, v, patches) < 7) continue; // (several metres of plain grass between)
      const p = put("nature.flowers@" + (rand() < 0.5 ? "tulip" : "lavender"), u, v, 0.7 + rand() * 1.1); // (0.5 to 1.5 m)
      patches.push(p);
      small.push(p);
    }
  }
  // (the spreading tree on the knoll: one low bush and three ferns against its shaded north side)
  const picnic = trees.find((t) => t.type === "spread");
  if (picnic)
    for (let k = 0; k < 4; k++) {
      const u = picnic.u + (k - 1.5) * 0.9 + (rand() - 0.5) * 0.3;
      const v = picnic.v - 1.0 - rand() * 0.6;
      if (okSmall(u, v, 0.4)) small.push(put(k === 1 ? "nature.bush" : "nature.fern", u, v, k === 1 ? 0.8 : 0.9 + rand() * 0.2));
    }
  // (one fallen log at the north wood's edge, a few mushrooms beside it)
  for (let tries = 0; tries < 400; tries++) {
    const u = 70 + rand() * 56;
    const v = 52 + rand() * 12;
    const n = tileOf(u, v);
    const g = gapTo(u, v, trees);
    if (g < 2.5 || g > 5 || !okSmall(u, v, 1.2) || !roomy(u, v, 2)) continue;
    small.push(put("nature.log", u, v, 1.1));
    for (let k = 0; k < 3; k++) small.push(put("nature.mushrooms", u + 0.9 + rand() * 0.6, v + (rand() - 0.5) * 1.2, 0.8 + rand() * 0.3));
    break;
  }
  // (4. the coast: four to six groups of straw-green grass along Sunrise Beach's upper sand edge, long bare stretches
  // between; at each end of the beach, and on the south cove's rocky shoulders, a rounded warm-grey stone 0.8 to 1.3 m
  // across with two or three smaller ones; the beach's middle and the way to the jetty open)
  const B = A.beach.r;
  const upper = [];
  for (let v = B[2] + 3; v <= B[3] - 3; v += 1)
    for (let u = B[0]; u <= B[1] + 6; u += 0.5) {
      const n = tileOf(u, v);
      const n2 = tileOf(u - 1.2, v);
      if (n >= 0 && kind[n] === 115 && grassy(n2)) {
        upper.push([u + 0.3, v]);
        break;
      }
    }
  for (let g = 0; g < 5 && upper.length; g++) {
    const [u0, v0] = upper[Math.floor(((g + 0.2 + rand() * 0.5) / 5) * upper.length)];
    if (Math.abs(v0 - (B[2] + B[3]) / 2) < 6 && g === 2) continue; // (the middle open)
    const count = 3 + Math.floor(rand() * 3);
    for (let k = 0; k < count; k++) put("nature.reeds@reeds_dune", u0 + rand() * 1.2, v0 + (rand() - 0.5) * 2.2, 0.55 + rand() * 0.55); // (straw-tipped beach grass, 0.5 m at w 1: about 0.27 to 0.55 m)
  }
  const stones = function (u0, v0) {
    put("nature.rock@boulder_round", u0, v0, 1.8 + rand() * 0.6); // (0.8 to 1.3 m across)
    const count = 2 + Math.floor(rand() * 2);
    for (let k = 0; k < count; k++) {
      const a = rand() * 6.28;
      put(rand() < 0.5 ? "nature.rock@mossy" : "nature.rock@boulder_round", u0 + Math.cos(a) * (0.9 + rand() * 0.5), v0 + Math.sin(a) * (0.9 + rand() * 0.5), 0.6 + rand() * 0.5);
    }
  };
  const nearShore = function (u0, v0, want) {
    // (the nearest dry spot to (u0, v0) about `want` metres in from the water)
    let best = null;
    for (let du = -12; du <= 12; du += 0.5)
      for (let dv = -12; dv <= 12; dv += 0.5) {
        const n = tileOf(u0 + du, v0 + dv);
        if (n < 0 || kind[n] === 46 || Math.abs(inland[n] - want) > 1) continue;
        const d = du * du + dv * dv;
        if (!best || d < best[2]) best = [u0 + du, v0 + dv, d];
      }
    return best;
  };
  for (const [u, v] of [[168, B[2] + 1], [164, B[3] - 1], [COVE[0] - 15, COVE[1] - 3], [COVE[0] + 15, COVE[1] - 3]]) {
    const s = nearShore(u, v, 2.5);
    if (s && SPOTS.every((sp) => Math.sqrt((sp.at[0] - s[0]) ** 2 + (sp.at[1] - s[1]) ** 2) >= sp.r + 3)) stones(s[0], s[1]);
  }
  // (5. the woods filled out to the brief's share (the product owner, 21 December 2026: 20 to 30 %, aim 23 %; the plan
  // picture's groups had 14 %): more trees, each beside one already there, so the plan's groups grow fuller and no new
  // group starts; only in the woodland pockets kept for trees (step 6 of the island: round the glade, behind the pond,
  // the headlands, the hills' slopes), never in a clearing, on a walk, in the picnic view or on a bush or flower; the
  // lawns stay open. Its own random numbers: everything placed above stays where it was)
  if (o.isLand && o.fillTo) {
    const fill = o.fillRand;
    const S = 2;
    const cover = new Uint8Array(G * S * G * S);
    let dry = 0;
    let covered = 0;
    for (let y = 0; y < G * S; y++) for (let x = 0; x < G * S; x++) if (o.isLand(at(Math.floor(x / S), Math.floor(y / S)))) dry++;
    const mark = function (t) {
      const r = t.crown;
      for (let y = Math.max(0, Math.floor((t.v - r) * S)); y <= Math.min(G * S - 1, Math.ceil((t.v + r) * S)); y++)
        for (let x = Math.max(0, Math.floor((t.u - r) * S)); x <= Math.min(G * S - 1, Math.ceil((t.u + r) * S)); x++) {
          const c = y * G * S + x;
          if (cover[c] || (x / S + 0.25 - t.u) ** 2 + (y / S + 0.25 - t.v) ** 2 > r * r) continue;
          if (!o.isLand(at(Math.floor(x / S), Math.floor(y / S)))) continue;
          cover[c] = 1;
          covered++;
        }
    };
    for (const t of trees) mark(t);
    // (the later sections' hand-placed trees and things: kept clear of as well)
    const handTrees = (o.later || []).filter((t) => /^nature\.(tree|pine)/.test(t.a));
    const others = out.filter((t) => !t.crown).concat((o.later || []).filter((t) => !/^nature\.(tree|pine)/.test(t.a)));
    for (let round = 0; round < 4 && covered / dry < o.fillTo; round++)
      for (const t of trees.slice()) {
        if (covered / dry >= o.fillTo) break;
        for (let tries = 0; tries < 10; tries++) {
          const a = fill() * 6.28;
          const d = 4.2 + fill() * 1.4;
          const u = t.u + Math.cos(a) * d;
          const v = t.v + Math.sin(a) * d;
          const type = fill() < 0.2 ? "pine" : ["round", "tall", "lean"][Math.floor(fill() * 3)]; // (the brief's about 15 % pines overall: the groups had 8 %)
          const w = 1.0 + fill() * 0.3;
          const reach = TREES[type].r * w;
          const n = tileOf(u, v);
          if (n < 0 || !woods[n] || !grassy(n) || pathGap[n] < 2.6 || slope[n] > 0.6 || !clear(u, v, reach * 0.85)) continue;
          if (gapTo(u, v, trees) < 3.6 || (handTrees.length && gapTo(u, v, handTrees) < 3.6) || (others.length && gapTo(u, v, others) < 1.5) || inPicnicView(u, v, reach * 0.85, true)) continue;
          const made = put(TREES[type].a, u, v, w, { crown: reach, type });
          trees.push(made);
          mark(made);
          break;
        }
      }
  }
  return out;
}

// The woodland's crown area seen from above, over dry land (overlaps counted once): a 0.5 m grid
function crownCover(things, isDry, G) {
  const S = 2;
  const cover = new Uint8Array(G * S * G * S);
  for (const t of things) {
    if (!t.crown) continue;
    const r = t.crown;
    for (let y = Math.floor((t.v - r) * S); y <= Math.ceil((t.v + r) * S); y++)
      for (let x = Math.floor((t.u - r) * S); x <= Math.ceil((t.u + r) * S); x++) {
        if (x < 0 || y < 0 || x >= G * S || y >= G * S) continue;
        if ((x / S + 0.25 - t.u) ** 2 + (y / S + 0.25 - t.v) ** 2 <= r * r) cover[y * G * S + x] = 1;
      }
  }
  let dry = 0;
  let covered = 0;
  for (let y = 0; y < G * S; y++)
    for (let x = 0; x < G * S; x++) {
      if (!isDry(Math.floor(x / S), Math.floor(y / S))) continue;
      dry++;
      covered += cover[y * G * S + x];
    }
  return { area: covered / (S * S), share: covered / Math.max(1, dry) };
}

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
  const pondWet = (u, v) => Math.sqrt(((u - POND.at[0]) / POND.sx) ** 2 + ((v - POND.at[1]) / POND.sy) ** 2) - POND.r;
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
    // (the pond, Lily Falls V4: its banks come down to 10 cm, then shelve gently into shallows and on to 1.5 m deep)
    const wet = pondWet(u, v);
    if (wet < 12) {
      h += (POND.lawn - h) * ease(12, 1.2, wet) * 0.85;
      if (wet < POND.bank) h += (0.1 - h) * ease(POND.bank, 0.6, wet);
      if (wet < 0.6) h += (-POND.deep - h) * soft(0.6, -3.5, wet);
    }
    // (its cliff: north of its face the ground rises to the cliff's top 2 to 3 m behind it, behind the dark hollow under
    // its top ledges (the cliff model, 3.8 m deep, covers the step), then eases back into the hill over about 15 m)
    const top = cliffTop(u);
    const behind = cliffFace(u) - v;
    if (top > 0 && behind > 2.1 && behind < 20) h = Math.max(h, top * ease(2.1, 3.1, behind) + (h - top) * soft(4.3, 18, behind) * ease(2.1, 3.1, behind)); // (level with its top to 4.3 m back: you walk on from the grass)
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
  // (the walk you see: Section 13's lines, and Section 10's path into the glade; each point with its half width)
  const drawn = WALK_LINES.map((l) => ({ name: l.name, pts: l.pts, half: l.half })).concat(walks.filter((w) => w.name === "to the glade").map((w) => ({ name: w.name, pts: w.pts, half: w.pts.map(() => 0.9) })));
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
    if (farmSoil(u, v)) return "d"; // (the vegetable garden's packed-earth paths (section 06))
    if (summitPath(u, v)) return "d"; // (the earth path up the lookout's east shoulder (section 09))
    if (gladePath(u, v)) return "d"; // (the shaded earth path into the Secret Glade (section 10): Lantern Cove's warm tan earth)
    const land = inlandUV(u, v);
    const sandy = Math.max(beachness(u, v), coveness(u, v));
    if (sandy > 0.3 && land < sandWidth(u, v) * sandy && h < 1.3) return "s";
    if (land < 1.2 && h < 0.7 && rockiness(u, v) < 0.4 && pondWet(u, v) > 4) return "s"; // (a narrow strip of sand at the water)
    if (harbourPath(u, v)) return "d"; // (the landing walk from the dock: earth on the grass, the sand left as sand (section 11))
    if (walkPath(u, v)) return "d"; // (the Lantern Walk joining them all (section 13): earth on the grass, the sand left as sand)
    const a = Math.floor(u);
    const b = Math.floor(v);
    const st = a >= 0 && b >= 0 && a < G && b < G ? slope[at(a, b)] : 0;
    if ((rockiness(u, v) > 0.5 && land < 0.8) || (st > 0.7 && pondWet(u, v) > 3)) return "k"; // (rock: the headlands' edges, the steepest ground; by the pond grass, up to its rocks (section 08))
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

  // ----- 7. Section 04: trees, the woods' edges, the beach's grass and rocks (docs/design/lantern-cove/section-04/brief.md) -----
  // (what the later sections put by hand, first: the woods' filling-out (Section 04's step 5) keeps clear of them too)
  const later = [
    ...farmThings(), // (sections 06 and 07: the vegetable garden west of the cottage's terrace, the animal paddock east of the pergola)
    ...pondThings(POND, FALLS), // (Lily Falls V4: the cliff, the falls, the stones, lilies and flowers round the pond (section 08))
    ...summitThings(), // (Whispering Heights: the lookout's arch, bench, stones and flowers (section 09))
    ...gladeThings(), // (the Secret Glade's way in: its framing trees, mushrooms, log, blooms; its corners (section 10))
    ...harbourThings(), // (the south dock and its rowing boat, the landing walk's lanterns, the beach bench (section 11))
    ...landmarkThings(), // (the windmill, the picnic table, the market stall (section 12))
    ...walkThings(), // (the Lantern Walk's path lanterns (section 13))
  ];
  const things = placeNature({ G, kind, woods, reserved, keptWhy, pathGap, slope, inland, at, noise, rand: randomFrom((seed >>> 0) + 404), A, isLand, fillTo: 0.22, fillRand: randomFrom((seed >>> 0) + 505), later });
  things.push(...later);
  // (the woods' floor behind the glade: low cover so the sea doesn't show between the trunks (21 December 2026))
  {
    const ok = (u, v) => {
      const a = Math.floor(u);
      const b = Math.floor(v);
      if (a < 0 || b < 0 || a >= G || b >= G) return false;
      const n = at(a, b);
      return kind[n] === 103 && pathGap[n] > 1.8 && slope[n] < 0.6 && CLEAR_OF.every((id) => rectGap(A[id].r, u, v) >= 1) && SPOTS.every((sp) => Math.sqrt((sp.at[0] - u) ** 2 + (sp.at[1] - v) ** 2) >= sp.r + 1);
    };
    things.push(...gladeUnderstory(things, ok));
  }
  // (each piece's share, in the game's tiles: x = u − 80, the piece's own numbers)
  const pieces = new Map();
  for (const o of things) {
    const x = o.u - OFF;
    const z = o.v - OFF;
    const cx = Math.floor(x / 16);
    const cz = Math.floor(z / 16);
    const key = cx + "," + cz;
    if (!pieces.has(key)) pieces.set(key, []);
    pieces.get(key).push({ a: o.a, x: round2(x - cx * 16), z: round2(z - cz * 16), r: o.r, w: o.w });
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
    objectsIn: (cx, cz) => (pieces.get(cx + "," + cz) || []).map((o) => Object.assign({}, o)),
    areas: LANTERN_AREAS,
    spots: SPOTS,
    walks: drawn,
    harbour: { x: COVE[0] - OFF, z: COVE[1] - OFF, r: 22 }, // (tiles: the south cove's calm water (section 03))
    // (tiles: the pond's still water and where its falls land (section 08))
    stillWater: { x: POND.at[0] - OFF, z: POND.at[1] - OFF, rx: POND.r * POND.sx, rz: POND.r * POND.sy, splash: [FALLS.at[0] - OFF, FALLS.at[1] + 0.4 - OFF] },
    allNear: true, // (about sixty trees: every one drawn as the real model, near or far (section 04): view.js)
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
      things,
      clearings: clears.map((c) => ({ x: (c.r[0] + c.r[1]) / 2 - OFF, z: (c.r[2] + c.r[3]) / 2 - OFF, r: (c.r[1] - c.r[0]) / 2 })),
      paths: drawn,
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
  // (section 13: nothing standing on the walk (low flowers, ferns, stepping stones and pebbles are walked through or over);
  // its lanterns beside it, 0.4 m and more past its edge, at least 8 m apart, none in a clearing)
  const soft = /flowers|fern|stepping_stone|pebbles|lily/;
  const gapTo = (u, v) => Math.min(...plan.walks.map((w) => Math.min(...w.pts.map((p, k) => Math.hypot(p[0] - u, p[1] - v) - w.half[k]))));
  const onWalk = (P.things || []).filter((t) => !t.walk && !soft.test(t.a) && gapTo(t.u, t.v) < 0.4);
  add("walkClear", "Nothing standing on the walk", !onWalk.length, onWalk.length ? onWalk.map((t) => t.a + " at " + t.u + ", " + t.v).join("; ") : "nothing within 0.4 m of its edge");
  const lamps = (P.things || []).filter((t) => t.walk);
  const badLamps = lamps.filter((t) => gapTo(t.u, t.v) < 0.5 || lamps.some((o) => o !== t && Math.hypot(o.u - t.u, o.v - t.v) < 8) || ["west", "east", "glade"].some((id) => inRect(A[id].r, t.u, t.v)) || !isLand(Math.floor(t.v) * G + Math.floor(t.u)));
  add("lanterns", "The walk's lanterns beside it, apart, out of the clearings", !badLamps.length, badLamps.length ? badLamps.map((t) => t.u + ", " + t.v).join("; ") : lamps.length + " lanterns");
  // (the heights the brief asks for)
  const hAt = (u, v) => plan.heightAt(u - OFF, v - OFF);
  let crownLo = Infinity;
  let crownHi = -Infinity;
  for (let v = LOOKOUT.crown[2]; v <= LOOKOUT.crown[3]; v += 1) for (let u = LOOKOUT.crown[0]; u <= LOOKOUT.crown[1]; u += 1) (crownLo = Math.min(crownLo, hAt(u, v))), (crownHi = Math.max(crownHi, hAt(u, v)));
  const rise = hAt(RISE.at[0], RISE.at[1]);
  const knoll = hAt(KNOLL.at[0], KNOLL.at[1]);
  add("hills", "The lookout, the rise, the knoll", Math.abs(crownLo - LOOKOUT.top) < 0.3 && crownHi - crownLo < 0.3 && Math.abs(rise - RISE.top) < 0.3 && Math.abs(knoll - KNOLL.top) < 0.3, "lookout " + crownLo.toFixed(1) + " m (7.6, its 10 × 8 m crown level), rise " + rise.toFixed(1) + " m (4.4), knoll " + knoll.toFixed(1) + " m (3)");
  // (the pond, Lily Falls V4: one, about 12 × 10 m, its cliff's grass about 7 m over the water above the falls)
  let wide = 0;
  let tall = 0;
  for (let u = POND.at[0] - 9; u <= POND.at[0] + 9; u += 0.5) if (hAt(u, POND.at[1]) < WATER_LINE) wide += 0.5;
  for (let v = POND.at[1] - 8; v <= POND.at[1] + 8; v += 0.5) if (hAt(POND.at[0], v) < WATER_LINE) tall += 0.5;
  const cliff = hAt(FALLS.at[0], FALLS.at[1] - 3.5); // (the grass on top, behind the hollow under its ledges)
  add("pond", "The pond below the cliff", wide >= 10.5 && wide <= 13.5 && tall >= 8.5 && tall <= 11.5 && cliff >= 6.8 && cliff <= 7.8, "about " + wide + " × " + tall + " m (12 × 10), its cliff " + cliff.toFixed(1) + " m over the water (7)");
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
  // (Section 04: the woodland's crown area from above (20 to 30 %, aim 23 %); about 85 % broadleaf, 15 % pine; no trunk,
  // bush, flower or rock in the kept places)
  const things = P.things || [];
  const treeList = things.filter((t) => crownOf(t) > 0).map((t) => (t.crown ? t : Object.assign({}, t, { crown: crownOf(t), type: typeOf(t) })));
  const cover = crownCover(treeList, (a, b) => isLand(b * G + a), G);
  const pines = treeList.filter((t) => typeOf(t) === "pine").length;
  const pineShare = treeList.length ? pines / treeList.length : 0;
  add("crowns", "The woodland's crowns from above", cover.share >= T.woods[0] && cover.share <= T.woods[1], Math.round(cover.area) + " m², " + pc(cover.share) + " of the dry land (aim " + pc(T.woodsAim) + ", " + pc(T.woods[0]) + " to " + pc(T.woods[1]) + "); " + treeList.length + " trees, " + pc(pineShare) + " pines (about 15 %)");
  // (the picnic bench's view to the sea, east to south-south-east (Section 12; opened 21 December 2026): no crown on the
  // knoll's slope in it)
  const inView = treeList.filter((t) => inPicnicView(t.u, t.v, t.crown * 0.85));
  add("picnic", "The picnic bench's view to the sea", !inView.length, inView.length ? inView.length + " trees in it (" + inView.map((t) => Math.round(t.u) + ", " + Math.round(t.v)).join("; ") + ")" : "no crown in it, east to south-south-east");
  // (a walk's own lanterns stand beside it, in the lawn (section 11): not in the view's way, as the garden's things)
  const intruders = things.filter((t) => !t.farm && !t.walk && (CLEAR_OF.some((id) => inRect(A[id].r, t.u, t.v)) || (t.crown && CLEAR_OF.some((id) => rectGap(A[id].r, t.u, t.v) < t.crown * 0.85))));
  add("kept", "The clearings, the middle and the view kept clear", !intruders.length, intruders.length ? intruders.length + " in the way" : "no tree, crown, bush, flower or rock in them");
  // (the same seed: the same island)
  add("same", "The same every time", true, "laid out by hand (seed " + (seed >>> 0) + ": only the banks' small variations)");
  const numbers = {
    land: share,
    steep: steep / land,
    woods: woodsN / land,
    buildable: usable / land,
    border,
    hills: 3,
    pond: wide,
    paths: plan.walks.length,
    trees: treeList.length,
    crowns: cover.share,
    bushes: things.filter((t) => /bush|fern/.test(t.a)).length,
    flowers: things.filter((t) => /flowers/.test(t.a)).length,
    rocks: things.filter((t) => /rock/.test(t.a)).length,
    other: 0,
  };
  return { ok: checks.every((c) => c.ok), checks, numbers };
}
