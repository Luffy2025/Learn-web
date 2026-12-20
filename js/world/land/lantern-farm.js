// Lantern Cove's vegetable garden and animal paddock (docs/design/lantern-cove/section-06/brief.md and
// section-07/brief.md). Plain data (land/: no drawing). In the island's drawing coordinates (u east, v south, metres
// from the map's north-west corner; the game's tiles + 80). The briefs' coordinates are on the old 128 m drawing:
// their u, v + 32 here (the house's square there 48 … 80, here 80 … 112).
//   farmThings() → the things to put down: [{ a, u, v, r, w }]
//   farmSoil(u, v) → true where the ground is packed earth (the vegetable garden's cross path)
// Only for Lantern Cove (land/lantern-cove.js puts them on its pieces): nobody else's island changes.

const B = 32; // (the briefs' drawing → this one)
// (the vegetable garden: 10 × 12 m west of the cottage's terrace; its gate in the middle of the south side)
const VEG = { u0: 38 + B, u1: 48 + B, v0: 54 + B, v1: 66 + B, gate: 43 + B };
// (the paddock: 14 × 12 m east of the dining pergola; its gate in the middle of the south side)
const PEN = { u0: 80 + B, u1: 94 + B, v0: 54 + B, v1: 66 + B, gate: 87 + B };
const round2 = (v) => Math.round(v * 100) / 100;

// The models' sizes (registry widths) and how high the crops sit (on the beds' soil)
export const FARM = {
  fence: "garden.fence_rustic", fenceW: 2.18, gate: "garden.gate_arched", gateW: 2.45, bed: "garden.bed_raised", bedW: 3.51,
  // (the crops' and stones' widths, as made: tools/blender/models/cove_crops_*.py, cove_beds.py)
  sizes: { "garden.crop_cabbage": 0.86, "garden.crop_lettuce": 0.86, "garden.crop_carrots": 0.42, "garden.crop_tomato_tripod": 1.13, "garden.stepping_stone": 0.72 },
};

// (a fence round a rectangle: 2 m sections (posts shared), inside its edges; a gap in the south side for the gate)
function fence(out, r, gateU) {
  const inset = 0.12; // (the posts inside the boundary)
  const along = (a0, a1, fixed, horizontal, skip) => {
    const n = Math.round((a1 - a0) / 2);
    const step = (a1 - a0) / n;
    for (let k = 0; k < n; k++) {
      const mid = a0 + step * (k + 0.5);
      if (skip && Math.abs(mid - skip) < 1.6) continue;
      out.push(horizontal ? { a: FARM.fence, u: mid, v: fixed, r: 0, w: FARM.fenceW * (step / 2) } : { a: FARM.fence, u: fixed, v: mid, r: Math.PI / 2, w: FARM.fenceW * (step / 2) });
    }
  };
  along(r.u0 + inset, r.u1 - inset, r.v0 + inset, true, null); // (north)
  along(r.u0 + inset, gateU - 1.01, r.v1 - inset, true, null); // (south, west of the gate)
  along(gateU + 1.01, r.u1 - inset, r.v1 - inset, true, null); // (south, east of the gate; the fence's end posts at the gate's)
  along(r.v0 + inset, r.v1 - inset, r.u0 + inset, false, null); // (west)
  along(r.v0 + inset, r.v1 - inset, r.u1 - inset, false, null); // (east)
  // (turned round: its door hangs on the east post and stands open outwards, onto the grass, clear of the beds and seen
  // as you come up)
  out.push({ a: FARM.gate, u: gateU, v: r.v1 - inset, r: Math.PI, w: FARM.gateW });
}

export function farmThings() {
  const out = [];
  // ----- The vegetable garden (section 06) -----
  fence(out, VEG, VEG.gate);
  // (four 3 × 3.5 m beds round the cross path; the tallest plants (tomatoes) at the back right)
  const beds = [
    { u: 39 + B + 1.5, v: 55.5 + B + 1.75, crop: "cabbage" }, // (back left)
    { u: 44 + B + 1.5, v: 55.5 + B + 1.75, crop: "tomato" }, // (back right)
    { u: 39 + B + 1.5, v: 61 + B + 1.75, crop: "carrot" }, // (front left)
    { u: 44 + B + 1.5, v: 61 + B + 1.75, crop: "lettuce" }, // (front right)
  ];
  for (const b of beds) {
    out.push({ a: FARM.bed, u: b.u, v: b.v, r: 0, w: FARM.bedW });
    if (b.crop === "cabbage" || b.crop === "lettuce")
      for (const dz of [-0.78, 0.78]) for (const dx of [-0.88, 0, 0.88]) out.push({ a: "garden.crop_" + b.crop, u: b.u + dx, v: b.v + dz, r: ((dx + dz) * 2.3) % 6.28, w: 0 });
    if (b.crop === "carrot") for (const dz of [-1.05, -0.35, 0.35, 1.05]) for (const dx of [-1.04, -0.52, 0, 0.52, 1.04]) out.push({ a: "garden.crop_carrots", u: b.u + dx, v: b.v + dz, r: ((dx * 3 + dz) * 1.7) % 6.28, w: 0 });
    if (b.crop === "tomato") for (const [dx, dz] of [[-0.85, -0.75], [0.85, -0.6], [0, 0.8]]) out.push({ a: "garden.crop_tomato_tripod", u: b.u + dx, v: b.v + dz, r: dx * 1.3, w: 0 });
  }
  // (small pink and lavender patches beside the two front corner posts, outside, clear of the walk)
  out.push({ a: "nature.flowers@lavender", u: VEG.u0 - 0.5, v: VEG.v1 + 0.45, r: 0.4, w: 1.1 });
  out.push({ a: "nature.flowers@tulip", u: VEG.u1 + 0.5, v: VEG.v1 + 0.45, r: 1.9, w: 1.0 });
  // ----- The animal paddock (section 07) -----
  fence(out, PEN, PEN.gate);
  // (pale stepping stones in pairs outside the gate, stopping by the brief's south 68)
  for (const [dx, dv] of [[-0.4, 0.7], [0.42, 0.78], [-0.34, 1.5], [0.46, 1.58], [-0.38, 2.3], [0.4, 2.4]]) out.push({ a: "garden.stepping_stone", u: PEN.gate + dx, v: PEN.v1 + dv, r: dx * 3 + dv, w: 0 });
  // (patches outside the south fence either side of the stones, clear of the walk and the open door)
  out.push({ a: "nature.flowers@lavender", u: PEN.gate - 3.2, v: PEN.v1 + 0.6, r: 0.8, w: 1.0 });
  out.push({ a: "nature.flowers@tulip", u: PEN.gate + 3.4, v: PEN.v1 + 0.6, r: 2.6, w: 0.9 });
  out.push({ a: "nature.flowers@lavender", u: PEN.u0 - 0.6, v: PEN.v1 + 0.5, r: 1.4, w: 1.0 });
  out.push({ a: "nature.flowers@tulip", u: PEN.u1 + 0.6, v: PEN.v1 + 0.5, r: 0.2, w: 1.0 });
  // (uneven dusty pink and lavender patches by three of the posts, inside; the middle clear)
  out.push({ a: "nature.flowers@lavender", u: PEN.u0 + 0.8, v: PEN.v0 + 0.8, r: 0.3, w: 0.9 });
  out.push({ a: "nature.flowers@tulip", u: PEN.u0 + 0.8, v: PEN.v1 - 0.9, r: 0.9, w: 0.8 });
  out.push({ a: "nature.flowers@tulip", u: PEN.u1 - 0.8, v: PEN.v0 + 0.9, r: 1.1, w: 0.8 });
  out.push({ a: "nature.flowers@lavender", u: PEN.u1 - 0.9, v: PEN.v1 - 0.8, r: 2.2, w: 1.0 });
  // (the animals where the brief puts them, each at least 3 m from the fence: they wander only about 2 to 3 m from
  // where they're put (render/animals.js: roam), so they stay inside)
  out.push({ a: "animal.cow", u: 87.5 + B, v: 57 + B + 0.3, r: Math.PI - 0.3, w: 1 });
  out.push({ a: "animal.sheep", u: 83 + B, v: 60 + B, r: 2.4, w: 1 });
  out.push({ a: "animal.sheep", u: 91 + B, v: 61 + B, r: -2.3, w: 1 });
  out.push({ a: "animal.chick", u: 84.5 + B, v: 63 + B, r: 1.2, w: 1 });
  out.push({ a: "animal.chick", u: 85.2 + B, v: 62.7 + B, r: -1.6, w: 1 });
  return out.map((t) => Object.assign({}, t, { u: round2(t.u), v: round2(t.v), r: round2(t.r), w: round2(t.w || FARM.sizes[t.a] || 1), farm: true }));
}

// The vegetable garden's packed-earth paths: the walk from the gate to the back, between the brief's east 42 and 44,
// and the cross between its south 59 and 61; inside the fence
export function farmSoil(u, v) {
  const inside = u > VEG.u0 + 0.3 && u < VEG.u1 - 0.3 && v > VEG.v0 + 0.3 && v < VEG.v1 + 0.6;
  if (!inside) return false;
  return (u > 42 + B && u < 44 + B) || (v > 59 + B && v < 61 + B && v < VEG.v1);
}
