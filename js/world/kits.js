// Sunrise World: the building kit, made in code (docs/WORLD-PLAN.md, phase 3)
//
// Walls (plain, with a window, with a doorway), fences and gates, a hedge,
// stairs and roofs, in the cottage's style (cream plaster, wood, stone,
// terracotta tiles). Each piece is one tile. A wall, fence or gate stands
// on its tile's back edge (local −z), so turning it picks which side of
// the tile it's on: four walls round a tile make a room. Roofs sit on top
// of the walls (WALL_H up). Stairs climb one height step (LEVEL).
//   kit("kit.wall") → { group (merged by material), bumps: [{ x, z, hx, hz, top }] }
// bumps are where you can't walk (in the piece's own space, top: how high).

import { THREE, LEVEL } from "./engine3d.js";
import { cottageTextures, mergeByMaterial } from "./cottage.js";

export const WALL_H = 1.8;
const T = 0.12; // (how thick a wall is)
const EDGE = -0.5 + T / 2; // (a wall's middle: on the tile's back edge, inside it)

// What's in the kit (the tray shows them in this order)
export const kitItems = [
  { id: "kit.wall", name: "Wall", category: "build" },
  { id: "kit.wall_window", name: "Wall with a window", category: "build" },
  { id: "kit.wall_door", name: "Doorway", category: "build" },
  { id: "kit.roof_slope", name: "Roof slope", category: "build" },
  { id: "kit.roof_top", name: "Roof top", category: "build" },
  { id: "kit.roof_flat", name: "Flat roof", category: "build" },
  { id: "kit.stairs", name: "Stairs", category: "build" },
  { id: "kit.fence", name: "Fence", category: "build" },
  { id: "kit.gate", name: "Gate", category: "build" },
  { id: "kit.hedge", name: "Hedge", category: "nature" },
];
export const isRoof = (id) => /^kit\.roof/.test(id);

let looks = null;
function materials() {
  if (looks) return looks;
  const t = cottageTextures();
  const tex = (base, x, y) => {
    const c = base.clone();
    c.repeat.set(x, y);
    c.needsUpdate = true;
    return c;
  };
  const roof = new THREE.MeshStandardMaterial({ map: tex(t.roof, 1, 1), roughness: 0.8 });
  looks = {
    plaster: new THREE.MeshStandardMaterial({ map: tex(t.plaster, 1, 1), roughness: 0.9 }),
    wood: new THREE.MeshStandardMaterial({ map: tex(t.wood, 1, 1), roughness: 0.85 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x9a6a45, roughness: 0.85 }),
    white: new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.8 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfe6ff, roughness: 0.15, metalness: 0.1, emissive: 0x2a3a48, emissiveIntensity: 0.2 }),
    stone: new THREE.MeshStandardMaterial({ map: tex(t.stone, 1, 1), roughness: 0.95 }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x4fa652, roughness: 0.95, flatShading: true }),
    ridge: new THREE.MeshStandardMaterial({ color: 0xa8432f, roughness: 0.8 }),
    roof,
  };
  return looks;
}
// (roofs: see-through when you're under one, and in Build mode)
export function roofMaterials() {
  const m = materials();
  return [m.roof, m.ridge];
}

const made = {};
export function kit(id) {
  if (made[id]) return made[id];
  const m = materials();
  const group = new THREE.Group();
  const bumps = [];
  const box = function (w, h, d, material, x, y, z, rx) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    if (rx) mesh.rotation.x = rx;
    group.add(mesh);
    return mesh;
  };
  const bump = (x, z, hx, hz, top) => bumps.push({ x, z, hx, hz, top });
  const wallBits = function (from, to, y0, y1) {
    // a piece of plaster wall from x = from to x = to, y0 to y1
    box(to - from, y1 - y0, T, m.plaster, (from + to) / 2, (y0 + y1) / 2, EDGE);
  };
  const skirting = () => box(1.0, 0.14, T + 0.03, m.trim, 0, 0.07, EDGE);
  const top = () => box(1.0, 0.08, T + 0.04, m.trim, 0, WALL_H - 0.04, EDGE);

  if (id === "kit.wall") {
    wallBits(-0.5, 0.5, 0, WALL_H);
    skirting();
    top();
    bump(0, EDGE, 0.5, T / 2, WALL_H);
  } else if (id === "kit.wall_window") {
    wallBits(-0.5, 0.5, 0, 0.75);
    wallBits(-0.5, 0.5, 1.4, WALL_H);
    wallBits(-0.5, -0.25, 0.75, 1.4);
    wallBits(0.25, 0.5, 0.75, 1.4);
    box(0.5, 0.65, 0.03, m.glass, 0, 1.075, EDGE);
    box(0.58, 0.05, T + 0.05, m.white, 0, 0.75, EDGE);
    box(0.58, 0.05, T + 0.05, m.white, 0, 1.4, EDGE);
    box(0.05, 0.65, T + 0.05, m.white, -0.27, 1.075, EDGE);
    box(0.05, 0.65, T + 0.05, m.white, 0.27, 1.075, EDGE);
    box(0.04, 0.65, 0.06, m.white, 0, 1.075, EDGE);
    skirting();
    top();
    bump(0, EDGE, 0.5, T / 2, WALL_H);
  } else if (id === "kit.wall_door") {
    // a wide doorway (you fit through it), with a wooden frame
    const post = 0.07;
    box(post, WALL_H, T + 0.02, m.wood, -0.5 + post / 2, WALL_H / 2, EDGE);
    box(post, WALL_H, T + 0.02, m.wood, 0.5 - post / 2, WALL_H / 2, EDGE);
    wallBits(-0.5 + post, 0.5 - post, 1.42, WALL_H);
    box(1.0, 0.08, T + 0.05, m.wood, 0, 1.42, EDGE);
    top();
    bump(-0.5 + post / 2, EDGE, post / 2, T / 2, WALL_H);
    bump(0.5 - post / 2, EDGE, post / 2, T / 2, WALL_H);
  } else if (id === "kit.fence" || id === "kit.gate") {
    const h = 0.72;
    for (const x of [-0.46, 0.46]) box(0.08, h + 0.08, 0.08, m.white, x, (h + 0.08) / 2, EDGE);
    if (id === "kit.fence") {
      for (const y of [0.22, 0.52]) box(1.0, 0.06, 0.04, m.white, 0, y, EDGE + 0.04);
      for (let n = 0; n < 5; n++) box(0.1, h, 0.04, m.white, -0.32 + n * 0.16, h / 2, EDGE - 0.02);
      bump(0, EDGE, 0.5, 0.06, h);
    } else {
      // a little arch over the opening
      box(1.0, 0.08, 0.1, m.white, 0, h + 0.38, EDGE);
      for (const x of [-0.46, 0.46]) box(0.06, 0.42, 0.06, m.white, x, h + 0.2, EDGE);
      bump(-0.46, EDGE, 0.05, 0.06, h + 0.4);
      bump(0.46, EDGE, 0.05, 0.06, h + 0.4);
    }
  } else if (id === "kit.hedge") {
    box(1.0, 0.8, 0.5, m.hedge, 0, 0.4, 0);
    for (let n = 0; n < 5; n++) {
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), m.hedge);
      blob.position.set(-0.4 + n * 0.2, 0.8, (n % 2) * 0.1 - 0.05);
      group.add(blob);
    }
    bump(0, 0, 0.5, 0.25, 0.95);
  } else if (id === "kit.stairs") {
    // two stone steps up to the back (−z): one height step (LEVEL)
    box(1.0, LEVEL / 2, 0.5, m.stone, 0, LEVEL / 4, 0.25);
    box(1.0, LEVEL, 0.5, m.stone, 0, LEVEL / 2, -0.25);
    bump(0, 0.25, 0.5, 0.25, LEVEL / 2);
    bump(0, -0.25, 0.5, 0.25, LEVEL);
  } else if (id === "kit.roof_slope") {
    // low at the front (+z), high at the back
    const rise = 0.55;
    const run = 1.06;
    box(1.06, 0.08, Math.hypot(rise, run), m.roof, 0, WALL_H + rise / 2 + 0.04, 0, Math.atan2(rise, run));
  } else if (id === "kit.roof_top") {
    const rise = 0.3;
    for (const side of [-1, 1]) {
      const slab = box(1.06, 0.08, Math.hypot(rise, 0.53), m.roof, 0, WALL_H + rise / 2 + 0.04, side * 0.265);
      slab.rotation.x = side * Math.atan2(rise, 0.53); // (each side low at its outer edge)
    }
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.06, 8), m.ridge);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, WALL_H + rise + 0.06, 0);
    group.add(ridge);
  } else if (id === "kit.roof_flat") {
    box(1.04, 0.1, 1.04, m.roof, 0, WALL_H + 0.05, 0);
    box(1.06, 0.05, 1.06, m.ridge, 0, WALL_H + 0.01, 0);
  } else throw new Error("No such piece: " + id);

  group.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  made[id] = { group: mergeByMaterial(group), bumps };
  return made[id];
}
