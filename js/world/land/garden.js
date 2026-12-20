// Sunrise World: the example garden as a starting layout for your own land
// (My Land redesign Part 1, after stage 8: docs/design/MY_LAND_PART1_PRD.md
// "The garden on your land"). The Nature preview's benchmark garden, made to
// fit round your cottage wherever it stands and whichever way it faces: a
// stone path from its door to a round fountain courtyard, on through a rose
// arch in a wooden fence; west, a seating terrace held by low stone walls;
// east, a dining patio under a pergola; flower beds, lanterns, climbing roses,
// lavender pots, garden trees. Only a plan: Build puts it down as one step
// you can undo (build.js layout). Things you built are never moved (the
// garden goes round them); trees, rocks and flowers in the way move aside.
//
// Everything below is measured from the cottage's middle, in tiles (metres):
// dx to its right as you face its door, dz out from its door.

const DOOR = 1.9; // (the front of the cottage, its step)
const COURT = { x: 0, z: 8.2, r: 3 };
const TERRACE = { x: -9.4, z: 8.2, hx: 2.8, hz: 2.6 };
const PATIO = { x: 9.4, z: 8.2, hx: 2.8, hz: 2.8 };
const SIDE_Z = 8.4; // (the paths from the courtyard to the terrace and the patio)
const ARCH_Z = 14.8;
// (the paths' middle lines: a soft bend from the door, a gentle S out to the arch)
const doorPathX = (dz) => -0.5 * Math.sin(((dz - DOOR) / (COURT.z - COURT.r - DOOR)) * Math.PI);
const inPathX = (dz) => 1.1 * Math.sin(((dz - (COURT.z + COURT.r)) / (ARCH_Z + 0.8 - COURT.z - COURT.r)) * Math.PI);

// Is this spot (measured from the cottage) paved with stone?
export function pavedHere(dx, dz) {
  if (Math.hypot(dx - COURT.x, dz - COURT.z) < COURT.r) return true;
  if (dz > DOOR - 0.1 && dz < COURT.z && Math.abs(dx - doorPathX(dz)) < 0.95) return true;
  if (dz > COURT.z && dz < ARCH_Z + 1.2 && Math.abs(dx - inPathX(dz)) < 0.95) return true;
  if (Math.abs(dx - TERRACE.x) < TERRACE.hx && Math.abs(dz - TERRACE.z) < TERRACE.hz) return true;
  if (Math.abs(dx - PATIO.x) < PATIO.hx && Math.abs(dz - PATIO.z) < PATIO.hz) return true;
  if (Math.abs(dz - SIDE_Z) < 0.95 && Math.abs(dx) > COURT.r - 0.6 && Math.abs(dx) < Math.abs(TERRACE.x) - TERRACE.hx + 0.4) return true;
  return false;
}

// The garden's things, measured from the cottage: [id, dx, dz, turn, size, room]
// (room: how far round it must be clear of things you built; trees, rocks and
// flowers there move aside)
export function gardenThings() {
  const list = [];
  const put = (a, dx, dz, r = 0, w = 1, room = 0.5) => list.push({ a, dx, dz, r, w, room });
  // (by the cottage: climbing roses up its front corners, lavender pots by the door, beds along its front)
  for (const s of [-1, 1]) put("garden.rose_trellis", s * 1.45, DOOR, 0, 0.85, 0.3);
  for (const s of [-1, 1]) put("garden.planter", s * 0.85, DOOR + 0.25, 0, 0.55, 0.3);
  put("nature.border@cottage", -3.4, DOOR + 0.7, 0, 0.9, 1.2);
  put("nature.border@lavender", 3.4, DOOR + 0.7, 0, 0.9, 1.2);
  for (const s of [-1, 1]) put("sunrise.lantern", doorPathX(4) + s * 1.3, 4, 0, 1, 0.3);
  // (the fountain courtyard: the fountain, four beds between the paths, two little lanterns)
  put("kit.fountain", COURT.x, COURT.z, 0, 1, 1.6);
  for (const [a, mix] of /** @type {[number, string][]} */ ([[0.8, "cottage"], [2.35, "lavender"], [3.95, "cottage"], [5.5, "wild"]]))
    put("nature.border@" + mix, COURT.x + Math.cos(a) * (COURT.r + 1.1), COURT.z + Math.sin(a) * (COURT.r + 1.1), -a + Math.PI / 2, 0.9, 1.2);
  for (const a of [1.22, 4.37]) put("sunrise.lantern_ground", COURT.x + Math.cos(a) * (COURT.r - 0.3), COURT.z + Math.sin(a) * (COURT.r - 0.3), 0, 0.7, 0.3);
  // (out to the rose arch: beds either side of the path, a lantern; a wooden fence either side of the arch)
  const mid = COURT.z + COURT.r + 1.4;
  put("nature.border@wild", inPathX(mid) - 2.1, mid, Math.PI / 2, 0.75, 1);
  put("nature.border@cottage", inPathX(mid) + 2.1, mid, Math.PI / 2, 0.75, 1);
  put("sunrise.lantern", inPathX(mid + 1.2) - 1.25, mid + 1.2, 0, 1, 0.3);
  const archX = inPathX(ARCH_Z);
  put("kit.arch_roses", archX, ARCH_Z, 0, 1, 0.8);
  for (let dx = -9.5; dx <= 9.5; dx += 1) if (Math.abs(dx - archX) > 1.2) put("kit.fence_wood", dx, ARCH_Z, 0, 1, 0.3);
  // (the seating terrace: low stone walls round three sides, two benches looking over the courtyard, a lantern)
  const T = TERRACE;
  const west = T.x - T.hx - 0.35;
  for (const [dz, w] of [[T.z - 1.6, 2], [T.z + 0.4, 2], [T.z + 2, 1.2]]) put("garden.stone_wall", west, dz, Math.PI / 2, w, 0.5);
  for (const side of [-1, 1]) for (const [dx, w] of [[T.x - 1.8, 2], [T.x + 0.2, 2], [T.x + 2, 1.6]]) put("garden.stone_wall", dx, T.z + side * (T.hz + 0.35), 0, w, 0.5);
  put("garden.bench", T.x - 1.5, T.z - 1.2, Math.PI / 2, 1.6, 0.9);
  put("garden.bench", T.x - 1.5, T.z + 1.2, Math.PI / 2, 1.6, 0.9);
  put("sunrise.lantern", T.x + T.hx - 0.4, T.z - T.hz + 0.3, 0, 1, 0.3);
  put("nature.bush@hydrangea", T.x + T.hx + 0.7, T.z - T.hz - 0.6, 0, 0.8, 0.6);
  // (the dining patio: the pergola, a table with six chairs, lavender pots, a lantern)
  const P = PATIO;
  put("garden.pergola", P.x, P.z, 0, 3.5, 1.9);
  put("garden.table", P.x, P.z, 0, 1.8, 0.3);
  for (const dx of [-0.58, 0, 0.58]) {
    put("garden.chair", P.x + dx, P.z - 0.78, 0, 0.5, 0.2);
    put("garden.chair", P.x + dx, P.z + 0.78, Math.PI, 0.5, 0.2);
  }
  for (const s of [-1, 1]) put("garden.planter", P.x + s * (P.hx - 0.35), P.z + P.hz - 0.35, 0, 0.6, 0.3);
  put("sunrise.lantern", P.x - P.hx - 0.4, P.z - P.hz - 0.3, 0, 1, 0.3);
  put("nature.bush@hydrangea", P.x - P.hx - 0.7, P.z + P.hz + 0.4, 0, 0.8, 0.6);
  // (garden trees framing it: flowering ones by the arch, broad ones past the terrace and the patio, ovals behind the cottage)
  for (const [a, dx, dz, w] of /** @type {[string, number, number, number][]} */ ([["nature.tree@garden_blossom", -4.4, ARCH_Z + 1.6, 0.9], ["nature.tree@garden_blossom", 4.6, ARCH_Z + 2, 0.85], ["nature.tree@garden_round", -15, 5, 1.15], ["nature.tree@garden_spread", 14.6, 3.2, 1.1], ["nature.tree@garden_oval", -4.5, -5, 1.1], ["nature.tree@garden_oval", 5.5, -5.5, 1.05]]))
    put(a, dx, dz, 0, w, 1.2);
  return list;
}

// The plan for a cottage at (x, z) turned by r (tiles; its door faces (sin r, cos r)):
// { tiles: [{ i, j, kind: "p" }], things: [{ a, x, z, r, w, room }] }, in tiles.
// kindAt(i, j): what a tile is ("g" grass, "." water… or null where there's no land):
// paths only on grass, sand and soil; things only on land
export function gardenPlan(cottage, kindAt) {
  const c = Math.cos(cottage.r || 0);
  const s = Math.sin(cottage.r || 0);
  const toWorld = (dx, dz) => [cottage.x + dx * c + dz * s, cottage.z - dx * s + dz * c];
  const tiles = [];
  for (let j = Math.floor(cottage.z - 20); j <= cottage.z + 20; j++)
    for (let i = Math.floor(cottage.x - 20); i <= cottage.x + 20; i++) {
      const x = i + 0.5 - cottage.x;
      const z = j + 0.5 - cottage.z;
      if (!pavedHere(x * c - z * s, x * s + z * c)) continue;
      if (["g", "s"].includes(kindAt(i, j) || "")) tiles.push({ i, j, kind: "p" }); // (grass and sand: not ground you painted)
    }
  const things = [];
  for (const t of gardenThings()) {
    const [x, z] = toWorld(t.dx, t.dz);
    const k = kindAt(Math.floor(x), Math.floor(z));
    if (!k || k === ".") continue; // (not in the water, nor off the land)
    things.push({ a: t.a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(((t.r + (cottage.r || 0)) % (Math.PI * 2)) * 1000) / 1000, w: t.w, room: t.room });
  }
  return { tiles, things };
}
