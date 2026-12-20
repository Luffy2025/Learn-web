// Lantern Cove's house square: the cottage and its front garden (docs/design/lantern-cove/section-05/brief.md).
// Plain data (land/: no drawing). The starter's square (land/starter.js) as everyone gets it, with the example
// garden (land/garden.js: a stone walk from the door to a fountain courtyard, on through a rose arch in a wooden
// fence; a seating terrace west, a dining pergola east) laid round the cottage, and the brief's own touches:
//   - the old starter's bits in the garden's way gone (its straight path, bench, street lamps, little table and
//     chairs, bushes, scattered trees and rocks), and the causeways' old paving squares (there's no sea here);
//   - the west terrace a shallow arc of low stone wall with benches in front, facing the fountain, a big and a
//     small terracotta planter at its north end, roses behind;
//   - the fence's ends curving back towards the sides of the garden;
//   - the garden's trees Lantern Cove's own (section 04), the flowering ones by the arch kept.
// Only for the Lantern Cove preview (maps/island-preview.js): nobody's island changes.
//   lanternHome(chunks) → the house square's four pieces, garden and all
import { gardenPlan } from "./garden.js";

const N = 32; // (the square: tiles 0 … 32, 2 × 2 pieces)
const COTTAGE = { x: 16, z: 10.4, r: 0 }; // (the starter's cottage, its door facing south)
const FOUNTAIN = { x: 16, z: 10.4 + 8.2 }; // (garden.js: the courtyard, 8.2 m out from the cottage's middle)
const round2 = (v) => Math.round(v * 100) / 100;

export function lanternHome(chunks) {
  // (the square as one 32 × 32 picture of tiles, and its things in its own tiles)
  const tiles = new Array(N * N).fill("g");
  let things = [];
  for (const c of chunks) {
    if (c.cx < 0 || c.cz < 0 || c.cx > 1 || c.cz > 1) continue;
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) tiles[(c.cz * 16 + j) * N + c.cx * 16 + i] = c.data.tiles[j * 16 + i];
    for (const o of c.data.objects || []) things.push(Object.assign({}, o, { x: o.x + c.cx * 16, z: o.z + c.cz * 16 }));
  }
  // (Lantern Cove's square sits in the middle of the island's lawn: no sea, no beach, no causeways, no straight path)
  for (let n = 0; n < N * N; n++) if (tiles[n] !== "g") tiles[n] = "g";
  // (only the cottage stays: the garden replaces the rest)
  things = things.filter((o) => o.a === "sunrise.cottage");
  // (the example garden round it)
  const plan = gardenPlan(COTTAGE, (i, j) => (i >= 0 && j >= 0 && i < N && j < N ? tiles[j * N + i] : null));
  for (const t of plan.tiles) tiles[t.j * N + t.i] = "p"; // (the walks and paved spaces: the game's own stone paving)
  const story = { "nature.tree@garden_round": "nature.tree@story_round", "nature.tree@garden_spread": "nature.tree@story_spread", "nature.tree@garden_oval": "nature.tree@story_tall" };
  const terraceX = COTTAGE.x - 9.4; // (garden.js's terrace, west of the courtyard)
  // (the section's own models, made to its pictures (tools/blender/models/cove_*.py): the rustic rose pergola, the
  // plank table with four ladder-back chairs, short post lanterns, the rose arch, the rustic fence)
  const PATIO = { x: COTTAGE.x + 9.4, z: FOUNTAIN.z }; // (garden.js's dining patio, east of the courtyard)
  for (const t of plan.things) {
    // (the terrace's square of walls and its two benches: the curved seat below instead; the old fence pieces, table
    // and chairs: the new ones below instead)
    if ((t.a === "garden.stone_wall" || t.a === "garden.bench") && t.x < COTTAGE.x - 5) continue;
    if (t.a === "kit.fence_wood" || t.a === "garden.table" || t.a === "garden.chair") continue;
    const swap = { "sunrise.lantern": "garden.lantern_post", "sunrise.lantern_ground": "garden.lantern_post", "garden.pergola": "garden.pergola_rustic", "kit.arch_roses": "garden.rose_arch" };
    const a = swap[t.a] || story[t.a] || t.a;
    const sized = { "garden.lantern_post": 0.39, "garden.pergola_rustic": 5.83, "garden.rose_arch": 3.61 };
    const w = sized[a] || (a === "nature.tree@story_spread" ? 0.8 : a.startsWith("nature.tree@story") ? 1.0 : t.w);
    things.push({ a, x: t.x, z: t.z, r: t.r, w });
  }
  // (under the pergola: the plank table, two ladder-back chairs each side facing it, a hanging lantern over it)
  things.push({ a: "garden.table_rustic", x: round2(PATIO.x), z: round2(PATIO.z), r: 0, w: 1.64 });
  for (const dx of [-0.42, 0.42]) {
    things.push({ a: "garden.chair_ladder", x: round2(PATIO.x + dx), z: round2(PATIO.z - 0.72), r: round2(Math.PI), w: 0.53 });
    things.push({ a: "garden.chair_ladder", x: round2(PATIO.x + dx), z: round2(PATIO.z + 0.72), r: 0, w: 0.53 });
  }
  things.push({ a: "garden.lantern_hanging", x: round2(PATIO.x), z: round2(PATIO.z), r: 0, w: 0.38 });
  // (wall lanterns either side of the cottage's door, facing out)
  for (const s of [-1, 1]) things.push({ a: "garden.lantern_wall", x: round2(COTTAGE.x + s * 0.88), z: round2(COTTAGE.z + 1.62), r: round2(Math.PI), w: 0.29 });
  // (the rustic fence: 2 m sections either side of the arch, out to the garden's sides)
  {
    const archZ = COTTAGE.z + 14.8;
    for (let dx = -9; dx <= 9; dx += 2) if (Math.abs(dx) > 2.6) things.push({ a: "garden.fence_rustic", x: round2(COTTAGE.x + dx), z: round2(archZ), r: 0, w: 2.18 });
  }
  // (the west terrace: the curved stone seat (tools/blender/models/cove_garden.py) on its west edge, its front facing
  // the fountain, its middle open; a big and a small terracotta planter at its north end; roses and lavender behind)
  things.push({ a: "garden.stone_seat", x: round2(terraceX - 1.8), z: round2(FOUNTAIN.z), r: round2(-Math.PI / 2), w: 4.44 });
  things.push({ a: "garden.planter", x: round2(terraceX - 0.3), z: round2(FOUNTAIN.z - 2.9), r: 0, w: 1.0 });
  things.push({ a: "garden.planter", x: round2(terraceX + 0.6), z: round2(FOUNTAIN.z - 2.5), r: 0, w: 0.65 });
  for (const [dz, mix] of /** @type {[number, string][]} */ ([[-1.9, "cottage"], [0, "lavender"], [1.9, "cottage"]]))
    things.push({ a: "nature.border@" + mix, x: round2(terraceX - 3.6), z: round2(FOUNTAIN.z + dz), r: round2(Math.PI / 2), w: 0.8 });
  // (the fence's two ends curving back towards the sides of the garden)
  const archZ = COTTAGE.z + 14.8;
  for (const s of [-1, 1])
    for (const [dx, dz, turn] of [[10.75, -0.55, 0.55], [12.0, -2.1, 1.2]])
      things.push({ a: "garden.fence_rustic", x: round2(COTTAGE.x + s * dx), z: round2(archZ + dz), r: round2(s * turn), w: 2.18 });
  // (back into four pieces)
  const out = [];
  for (let cz = 0; cz < 2; cz++)
    for (let cx = 0; cx < 2; cx++) {
      let t = "";
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) t += tiles[(cz * 16 + j) * N + cx * 16 + i];
      const mine = things
        .filter((o) => Math.floor(o.x / 16) === cx && Math.floor(o.z / 16) === cz)
        .map((o) => ({ a: o.a, x: round2(o.x - cx * 16), z: round2(o.z - cz * 16), r: o.r || 0, w: o.w || 1 }));
      out.push({ cx, cz, data: { v: 1, tiles: t, objects: mine } });
    }
  return out.concat(chunks.filter((c) => c.cx < 0 || c.cz < 0 || c.cx > 1 || c.cz > 1));
}
