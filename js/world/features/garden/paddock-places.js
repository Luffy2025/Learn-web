// Sunrise World: the paddock's own places (GARDEN_FARM_PRD.md stages 5a2 and 5b2), in its metres as the animals walk them
// (u along it, v across, the gate at +v, from the middle of its box): what the animals keep out of (the trough, the huts'
// walls, the decorations on the ground), where they rest, and the decorations' models. No imports: ranch.js walks the
// animals by it; a Node check (tests/node/garden.mjs) tests every spot against the models' own built boxes
// (assets/world/collide.json), never boxes guessed from their look.
//   KEEP_OUT(room, decos, boxes, frame, size) → [{ u, v, hu, hv }]   RESTS(room, size) → [{ u, v }]
//   PADDOCK_SIZES { small, big }   sizeOf(model) → "small" | "big"   SHIFT[size][piece] → [du, dv]   ROOM_PIECES[step]
//   clearAt(out, u, v, margin)   clearWalk(out, u0, v0, u1, v1)   inPaddock(box, frame) → { u0, u1, v0, v1, y0, y1 }
//   DECO_MODEL { id: model }   DECO_GROUND [ids]   DECO_MARGIN
//   boxes: { model: [x0, y0, z0, x1, y1, z1] } in the model's own metres (z across); frame: { k, cx, cz }: the paddock's
//   scale as drawn and its box's middle (its models share its origin)

// (the farm rework, stage 2c2: two sizes, one layout. The big paddock (where the island has room) is twice as big; each
// thing in it belongs to a corner or edge and moves out with it, never stretched: SHIFT gives each piece's move in these
// metres (back is -v; Blender's y is -v), the small paddock's all none. tools/blender/farm_sprites.py writes the table it
// pictured into farm_sprites.json; tests/node/garden.mjs checks the two agree)
export const PADDOCK_SIZES = { small: { model: "garden.farm_paddock", w: 4.8, d: 3.8 }, big: { model: "garden.farm_paddock_big", w: 9.6, d: 7.6 } };
export const sizeOf = (model) => (model === PADDOCK_SIZES.big.model ? "big" : "small");
const BIG = { trough: [-2.4, 0], shelter: [2.4, -1.9], leanto: [2.4, -1.9], barn: [-2.4, -1.9], shelter2: [2.4, 1.9], flower_box: [0.48, 1.9], water_tub: [2.4, 0], bench: [-2.4, 1.9], bunting: [-2.4, 1.9], scarecrow: [0, -1.9], weathervane: [2.4, -1.9], lanterns_red: [2.4, -1.9], paper_moons: [2.4, 1.9] };
export const SHIFT = { small: Object.fromEntries(Object.keys(BIG).map((k) => [k, [0, 0]])), big: BIG };
export const shiftOf = (size, piece) => (SHIFT[size] && SHIFT[size][piece]) || [0, 0];
// (the room's pieces by the steps bought: each its own model, drawn at its spot moved by SHIFT)
export const ROOM_PIECES = [[], ["leanto"], ["leanto", "barn"], ["leanto", "barn", "shelter2"]];
export const PIECE_MODEL = { leanto: "garden.farm_paddock_leanto", barn: "garden.farm_paddock_barn", shelter2: "garden.farm_paddock_shelter2" };
const moved = (size, piece, o) => { const [du, dv] = shiftOf(size, piece); return Object.assign({}, o, { u: o.u + du, v: o.v + dv }); };

// (the trough; the shelter's side walls (it opens toward the gate); the hay barn, full of bales; the second shelter's
// three walls (it opens toward the middle): animals rest inside the shelters, walking in by their open sides)
const HUTS = (room, size = "small") =>
  [moved(size, "trough", { u: -1.85, v: 0.2, hu: 0.35, hv: 0.65 }), moved(size, "shelter", { u: 1.08, v: -1.28, hu: 0.06, hv: 0.45 }), moved(size, "shelter", { u: 2.22, v: -1.28, hu: 0.06, hv: 0.45 })].concat(
    room >= 2 ? [moved(size, "barn", { u: -1.78, v: -1.35, hu: 0.55, hv: 0.45 })] : [],
    room >= 3 ? [moved(size, "shelter2", { u: 2.25, v: 1.35, hu: 0.06, hv: 0.4 }), moved(size, "shelter2", { u: 1.8, v: 1.0, hu: 0.5, hv: 0.06 }), moved(size, "shelter2", { u: 1.8, v: 1.7, hu: 0.5, hv: 0.06 })] : [],
  );
export const RESTS = (room, size = "small") =>
  [moved(size, "shelter", { u: 1.65, v: -1.25 })].concat(room >= 1 ? [moved(size, "leanto", { u: 0.45, v: -1.25 })] : [], room >= 3 ? [moved(size, "shelter2", { u: 1.85, v: 1.35 })] : []);

// (stage 5b2: the decorations' models (tools/blender/models/farm_ranch2.py: each at its own spot, the paddock's origin);
// the ones on the ground are kept out of by their built box and DECO_MARGIN (a cow's nose is 0.47 m ahead of its middle:
// with the walk's 0.12 the animals at most brush them); the rest sit on the fence or above the animals)
export const DECO_MODEL = {
  flower_box: "garden.farm_paddock_deco_flower_box",
  water_tub: "garden.farm_paddock_deco_water_tub",
  bench: "garden.farm_paddock_deco_bench",
  bunting: "garden.farm_paddock_deco_bunting",
  scarecrow: "garden.farm_paddock_deco_scarecrow",
  weathervane: "garden.farm_paddock_deco_weathervane",
  lanterns_red: "garden.farm_paddock_deco_lanterns_red", // (stage 7c2b: an event's premium side's, on the shelter)
  paper_moons: "garden.farm_paddock_deco_paper_moons", // (stage 7g3: Mid-Autumn's premium side's, on the front fence)
};
export const DECO_GROUND = ["water_tub", "bench", "scarecrow"];
export const DECO_MARGIN = 0.3;

// (a model's built box in the paddock's walking metres)
export function inPaddock(b, frame) {
  const k = frame.k;
  return { u0: (b[0] - frame.cx) * k, u1: (b[3] - frame.cx) * k, v0: (b[2] - frame.cz) * k, v1: (b[5] - frame.cz) * k, y0: b[1] * k, y1: b[4] * k };
}
// (what the animals keep out of: the room's huts and trough, and each decoration on the ground you have)
export function KEEP_OUT(room, decos, boxes, frame, size = "small") {
  const out = HUTS(room, size);
  for (const id of decos || []) {
    const b = DECO_GROUND.includes(id) && boxes && frame && boxes[DECO_MODEL[id]];
    if (!b) continue;
    const p = inPaddock(b, frame);
    const [du, dv] = shiftOf(size, id);
    out.push({ u: (p.u0 + p.u1) / 2 + du, v: (p.v0 + p.v1) / 2 + dv, hu: (p.u1 - p.u0) / 2 + DECO_MARGIN, hv: (p.v1 - p.v0) / 2 + DECO_MARGIN });
  }
  return out;
}
export const clearAt = (out, u, v, m = 0.2) => !out.some((o) => Math.abs(u - o.u) < o.hu + m && Math.abs(v - o.v) < o.hv + m);
// (a straight walk clear of them; a box it starts in it may walk out of (one that came where it stands: a decoration
// just bought))
export const clearWalk = (out, u0, v0, u1, v1) => {
  const ahead = out.filter((o) => clearAt([o], u0, v0, 0.12));
  for (let t = 0.1; t <= 1.0001; t += 0.1) if (!clearAt(ahead, u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, 0.12)) return false;
  return true;
};
