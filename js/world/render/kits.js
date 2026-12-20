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

import { seeded } from "../util/random.js";
import { THREE, LEVEL } from "./engine3d.js";
import { cottageTextures } from "./cottage.js";
import { mergeByMaterial } from "../util/geometry.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import { addWaterFx } from "./waterfx.js";
import { collisionOf } from "../physics/shapes.js";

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
  { id: "kit.fence_wood", name: "Wooden fence", category: "build" },
  { id: "kit.fence_stone", name: "Stone railing", category: "build" },
  { id: "kit.arch_roses", name: "Rose arch", category: "build" },
  { id: "kit.bench", name: "Cosy bench", category: "outdoors" },
  { id: "kit.fountain", name: "Fountain", category: "outdoors" },
  { id: "kit.gazebo", name: "Gazebo", category: "outdoors" },
  { id: "kit.hedge", name: "Hedge", category: "nature" },
  { id: "kit.bed_tulips", name: "Tulip bed", category: "nature" },
  { id: "kit.bed_lavender", name: "Lavender bed", category: "nature" },
  { id: "kit.bed_sunflowers", name: "Sunflower bed", category: "nature" },
  { id: "kit.bed_hydrangea", name: "Hydrangeas", category: "nature" },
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
    // (fences, arches and flower beds: soft and round)
    cream: new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.85 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x5cb455, roughness: 0.9 }),
    soil: new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 1 }),
    pink: new THREE.MeshStandardMaterial({ color: 0xff9fc4, roughness: 0.7 }),
    red: new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.7 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.7 }),
    lavender: new THREE.MeshStandardMaterial({ color: 0xa98bf0, roughness: 0.75 }),
    blue: new THREE.MeshStandardMaterial({ color: 0x91a7ff, roughness: 0.75 }),
    lilac: new THREE.MeshStandardMaterial({ color: 0xd8c4ff, roughness: 0.75 }),
    petal: new THREE.MeshStandardMaterial({ color: 0xfff5f8, roughness: 0.7 }),
    brown: new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 }),
    water: new THREE.MeshStandardMaterial({ color: 0x7fdcef, roughness: 0.15, metalness: 0.05, emissive: 0x1d6f86, emissiveIntensity: 0.25, transparent: true, opacity: 0.85 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.35, metalness: 0.5 }),
  };
  return looks;
}
// (the code pieces' plain colours (the Explore world's buildings): a building's parts told apart, no pictures)
let blockLooks = null;
function blockMaterials() {
  if (blockLooks) return blockLooks;
  const plain = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
  blockLooks = { stone: plain(0xd8d2c4), plaster: plain(0xf0e8da), roof: plain(0x9a8ab8), wood: plain(0xb08a62), cloth: plain(0xe7a0a8), mark: plain(0xf2c75c), barn: plain(0xb85b4e), grass: plain(0x8fb070), water: new THREE.MeshStandardMaterial({ color: 0x9fd0ea, roughness: 0.3, transparent: true, opacity: 0.75 }) };
  return blockLooks;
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
  const ring = (x, z, r, top) => bumps.push({ x, z, hx: r, hz: r, top, round: r }); // (a round one: no corners to catch on)
  let sit = null; // (a seat: how high, how far forward; like the models' list)
  // any shape, anywhere (turned ry round the up axis)
  const part = function (geometry, material, x, y, z, ry, rz) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (ry) mesh.rotation.y = ry;
    if (rz) mesh.rotation.z = rz;
    group.add(mesh);
    return mesh;
  };
  const r = seeded(7);
  // a wooden planter (a flower bed's box, with soil in it)
  const planter = function (w, d) {
    box(w, 0.2, d, m.wood, 0, 0.1, 0);
    box(w - 0.08, 0.02, d - 0.08, m.soil, 0, 0.2, 0);
    box(w + 0.04, 0.04, 0.06, m.trim, 0, 0.21, d / 2);
    box(w + 0.04, 0.04, 0.06, m.trim, 0, 0.21, -d / 2);
    bump(0, 0, w / 2, d / 2, 0.3);
  };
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
      // a white picket fence: pointed pickets on two rails
      for (const y of [0.22, 0.52]) box(1.0, 0.06, 0.04, m.white, 0, y, EDGE + 0.04);
      const point = new THREE.ConeGeometry(0.071, 0.09, 4);
      for (let n = 0; n < 5; n++) {
        box(0.1, h - 0.06, 0.04, m.white, -0.32 + n * 0.16, (h - 0.06) / 2, EDGE - 0.02);
        const tip = part(point, m.white, -0.32 + n * 0.16, h - 0.015, EDGE - 0.02, Math.PI / 4);
        tip.scale.z = 0.4;
      }
      bump(0, EDGE, 0.5, 0.06, h);
    } else {
      // a little arch over the opening
      box(1.0, 0.08, 0.1, m.white, 0, h + 0.38, EDGE);
      for (const x of [-0.46, 0.46]) box(0.06, 0.42, 0.06, m.white, x, h + 0.2, EDGE);
      bump(-0.46, EDGE, 0.05, 0.06, h + 0.4);
      bump(0.46, EDGE, 0.05, 0.06, h + 0.4);
    }
  } else if (id === "kit.fence_wood") {
    // a country fence: two posts and two round rails
    for (const x of [-0.45, 0.45]) {
      part(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 8), m.wood, x, 0.4, EDGE);
      part(new THREE.ConeGeometry(0.065, 0.08, 8), m.wood, x, 0.84, EDGE);
    }
    for (const y of [0.32, 0.62]) part(new THREE.CylinderGeometry(0.04, 0.04, 1.02, 8), m.wood, 0, y, EDGE + 0.03, 0, Math.PI / 2);
    bump(0, EDGE, 0.5, 0.06, 0.8);
  } else if (id === "kit.fence_stone") {
    // a cream stone railing: a base, round balusters and a rail on top
    box(1.0, 0.1, 0.18, m.cream, 0, 0.05, EDGE);
    box(1.04, 0.08, 0.22, m.cream, 0, 0.72, EDGE);
    for (const x of [-0.44, 0.44]) box(0.14, 0.64, 0.18, m.cream, x, 0.4, EDGE);
    const baluster = new THREE.CylinderGeometry(0.035, 0.05, 0.58, 10);
    const bulge = new THREE.SphereGeometry(0.065, 10, 8);
    for (let n = 0; n < 4; n++) {
      const x = -0.255 + n * 0.17;
      part(baluster, m.cream, x, 0.39, EDGE);
      part(bulge, m.cream, x, 0.28, EDGE);
    }
    bump(0, EDGE, 0.5, 0.1, 0.76);
  } else if (id === "kit.arch_roses") {
    // a garden arch you walk through, covered in leaves and roses
    const h = 1.5;
    const R = 0.47; // (as wide as a doorway: you fit through)
    for (const x of [-R, R]) part(new THREE.CylinderGeometry(0.04, 0.04, h, 8), m.white, x, h / 2, 0);
    part(new THREE.TorusGeometry(R, 0.04, 8, 20, Math.PI), m.white, 0, h, 0);
    const blob = new THREE.IcosahedronGeometry(0.1, 1);
    const rose = new THREE.IcosahedronGeometry(0.055, 1);
    for (let n = 0; n < 26; n++) {
      // (up one side, over the top, down the other)
      const t = n / 25;
      const onTop = t > 0.25 && t < 0.75;
      const x = onTop ? -Math.cos((t - 0.25) * 2 * Math.PI) * R : t <= 0.25 ? -R : R;
      const y = onTop ? h + Math.sin((t - 0.25) * 2 * Math.PI) * R : t <= 0.25 ? 0.3 + t * 4 * (h - 0.3) : 0.3 + (1 - t) * 4 * (h - 0.3);
      // (the leaves stay on the outside of the posts, so the way through is clear)
      const out = onTop ? 0 : Math.sign(x) * 0.03;
      part(blob, m.leaf, x + out, y, (r() - 0.5) * 0.1);
      if (n % 2 === 0) part(rose, n % 4 === 0 ? m.pink : m.petal, x + out + Math.sign(x) * 0.03, y + 0.05, (r() < 0.5 ? -1 : 1) * 0.08);
    }
    // (each side: the Blender model's trellis, two posts 0.22 apart; the model is this piece 1.2 × bigger,
    // 2.6 m tall: docs/SIZES.md)
    bump(-R * 1.2, 0, 0.06, 0.19, h * 1.2);
    bump(R * 1.2, 0, 0.06, 0.19, h * 1.2);
  } else if (id === "kit.bench") {
    // a cosy garden bench: cream legs and arms, honey wood slats, a lilac cushion, a little sun on its back
    bump(0, -0.015, 0.53, 0.22, 0.92); // (what stops you: all of it, a little bigger (docs/COLLISION.md))
    const leg = new THREE.CylinderGeometry(0.035, 0.04, 0.4, 8);
    for (const x of [-0.42, 0.42]) for (const z of [-0.13, 0.15]) part(leg, m.cream, x, 0.2, z);
    for (const z of [-0.11, 0, 0.11]) box(0.96, 0.045, 0.1, m.wood, 0, 0.42, z);
    box(0.86, 0.06, 0.3, m.lilac, 0, 0.475, 0.01);
    // the back: two posts, three slats, a rail with a sun on it
    for (const x of [-0.44, 0.44]) box(0.06, 0.52, 0.06, m.cream, x, 0.66, -0.17);
    for (const y of [0.56, 0.68]) box(0.84, 0.06, 0.035, m.wood, 0, y, -0.175);
    box(0.96, 0.08, 0.06, m.cream, 0, 0.86, -0.17);
    const sun = part(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), m.yellow, 0, 0.78, -0.15);
    sun.rotation.x = Math.PI / 2;
    for (let n = 0; n < 8; n++) {
      const a = (n / 8) * Math.PI * 2;
      const ray = part(new THREE.ConeGeometry(0.022, 0.05, 4), m.yellow, Math.sin(a) * 0.11, 0.78 + Math.cos(a) * 0.11, -0.15);
      ray.rotation.z = -a;
    }
    // arms, and a pink pillow at one end
    for (const x of [-0.47, 0.47]) {
      box(0.07, 0.04, 0.36, m.cream, x, 0.62, -0.01);
      box(0.05, 0.2, 0.05, m.cream, x, 0.52, 0.14);
    }
    const pillow = part(new THREE.SphereGeometry(0.11, 12, 8), m.pink, 0.3, 0.58, -0.08);
    pillow.scale.set(1, 0.85, 0.45);
    pillow.rotation.z = 0.25;
    sit = { y: 0.52, z: 0.05 };
  } else if (id === "kit.fountain") {
    // a round stone fountain: a wide basin, water, a column with a bowl, water falling
    part(new THREE.CylinderGeometry(0.95, 1.0, 0.36, 40), m.cream, 0, 0.18, 0);
    part(new THREE.TorusGeometry(0.95, 0.07, 10, 40), m.cream, 0, 0.36, 0).rotation.x = Math.PI / 2;
    part(new THREE.CylinderGeometry(0.88, 0.88, 0.04, 40), m.water, 0, 0.32, 0);
    part(new THREE.CylinderGeometry(0.12, 0.16, 0.7, 14), m.cream, 0, 0.6, 0);
    part(new THREE.CylinderGeometry(0.4, 0.12, 0.14, 24), m.cream, 0, 0.98, 0);
    part(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 24), m.water, 0, 1.04, 0);
    part(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 10), m.cream, 0, 1.18, 0);
    part(new THREE.SphereGeometry(0.08, 12, 8), m.gold, 0, 1.36, 0);
    // (the water falling from the bowl, in a soft see-through skirt)
    part(new THREE.CylinderGeometry(0.4, 0.62, 0.66, 24, 1, true), m.water, 0, 0.68, 0);
    ring(0, 0, 1.02, 0.45);
  } else if (id === "kit.gazebo") {
    // a white gazebo with a lavender roof: six columns, a floor you step up onto, railings
    const R = 1.15;
    part(new THREE.CylinderGeometry(R + 0.12, R + 0.18, 0.14, 6), m.cream, 0, 0.07, 0);
    const column = new THREE.CylinderGeometry(0.06, 0.07, 1.9, 10);
    const rail = new THREE.BoxGeometry(R, 0.05, 0.05);
    for (let n = 0; n < 6; n++) {
      // (columns either side of the front, so the way in is in the middle)
      const a = ((n + 0.5) / 6) * Math.PI * 2;
      const x = Math.sin(a) * R;
      const z = Math.cos(a) * R;
      part(column, m.white, x, 1.09, z);
      bump(x, z, 0.07, 0.07, 2.1);
      // (railings between the columns, but not at the front: the way in)
      if (n === 0) continue;
      const b = (n / 6) * Math.PI * 2;
      for (const y of [0.42, 0.7]) {
        const r = part(rail, m.white, Math.sin(b) * R * 0.866, y, Math.cos(b) * R * 0.866);
        r.rotation.y = b + Math.PI / 2;
      }
    }
    // the roof: a soft lavender dome, a ring, a little gold top
    const dome = part(new THREE.SphereGeometry(R + 0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.lavender, 0, 2.02, 0);
    dome.scale.y = 0.62;
    part(new THREE.TorusGeometry(R + 0.2, 0.06, 8, 30), m.white, 0, 2.04, 0).rotation.x = Math.PI / 2;
    part(new THREE.SphereGeometry(0.1, 12, 8), m.gold, 0, 2.95, 0);
    part(new THREE.ConeGeometry(0.05, 0.22, 8), m.gold, 0, 3.1, 0);
    // (flowers round its foot)
    const bloom = new THREE.IcosahedronGeometry(0.09, 1);
    for (let n = 0; n < 10; n++) {
      const a = (n / 10) * Math.PI * 2 + 0.3;
      if (Math.cos(a) > 0.8) continue;
      part(bloom, n % 3 === 0 ? m.pink : n % 3 === 1 ? m.lilac : m.leaf, Math.sin(a) * (R + 0.3), 0.12, Math.cos(a) * (R + 0.3));
    }
    bump(0, 0, R + 0.15, R + 0.15, 0.14); // (the floor: you step up onto it)
  } else if (id === "kit.bed_tulips") {
    planter(0.92, 0.46);
    const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.2, 5);
    const cup = new THREE.SphereGeometry(0.045, 10, 8);
    const leaf = new THREE.ConeGeometry(0.025, 0.14, 4);
    const colours = [m.pink, m.red, m.yellow, m.petal];
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 3; j++) {
        const x = -0.36 + i * 0.145 + (r() - 0.5) * 0.03;
        const z = -0.13 + j * 0.13 + (r() - 0.5) * 0.03;
        const tall = 0.85 + r() * 0.3;
        const s = part(stem, m.leaf, x, 0.21 + 0.1 * tall, z);
        s.scale.y = tall;
        part(leaf, m.leaf, x + 0.02, 0.27, z, r() * 3);
        const c = part(cup, colours[(i + j * 2) % colours.length], x, 0.21 + 0.2 * tall + 0.03, z);
        c.scale.y = 1.35;
      }
  } else if (id === "kit.bed_lavender") {
    planter(0.92, 0.46);
    const tuft = new THREE.IcosahedronGeometry(0.07, 1);
    const spike = new THREE.CylinderGeometry(0.018, 0.028, 0.18, 6);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 2; j++) {
        const x = -0.34 + i * 0.17;
        const z = -0.1 + j * 0.2;
        const t = part(tuft, m.leaf, x, 0.27, z);
        t.scale.set(1.2, 0.8, 1.2);
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 + r();
          const sp = part(spike, k % 2 ? m.lavender : m.lilac, x + Math.sin(a) * 0.04, 0.42 + r() * 0.05, z + Math.cos(a) * 0.04);
          sp.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
        }
      }
  } else if (id === "kit.bed_sunflowers") {
    planter(0.92, 0.46);
    const stem = new THREE.CylinderGeometry(0.018, 0.022, 0.7, 6);
    const face = new THREE.CylinderGeometry(0.09, 0.09, 0.025, 14);
    const middle = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12);
    const leaf = new THREE.SphereGeometry(0.05, 8, 6);
    for (let n = 0; n < 4; n++) {
      const x = -0.3 + n * 0.2;
      const z = (n % 2 ? 0.06 : -0.06);
      const tall = 0.9 + r() * 0.25;
      const s = part(stem, m.leaf, x, 0.2 + 0.35 * tall, z);
      s.scale.y = tall;
      const l = part(leaf, m.leaf, x + 0.06, 0.45, z);
      l.scale.set(1.4, 0.3, 0.8);
      const top = 0.2 + 0.7 * tall;
      const f = part(face, m.yellow, x, top, z + 0.03);
      f.rotation.x = Math.PI / 2 - 0.35;
      const c = part(middle, m.brown, x, top + 0.005, z + 0.045);
      c.rotation.x = Math.PI / 2 - 0.35;
    }
  } else if (id === "kit.bed_hydrangea") {
    // a round hydrangea bush, with big soft flower balls
    const leafBall = new THREE.IcosahedronGeometry(0.22, 2);
    for (const [x, y, z, k] of [[0, 0.24, 0, 1.15], [0.22, 0.2, 0.08, 0.9], [-0.22, 0.2, -0.06, 0.95], [0.02, 0.2, -0.22, 0.85], [-0.04, 0.2, 0.22, 0.85]]) {
      const b = part(leafBall, m.leaf, x, y, z);
      b.scale.setScalar(k);
    }
    const flower = new THREE.IcosahedronGeometry(0.11, 2);
    const colours = [m.blue, m.lilac, m.pink, m.lavender, m.blue, m.lilac, m.pink];
    for (let n = 0; n < 7; n++) {
      const a = (n / 7) * Math.PI * 2;
      const up = n === 6 ? 0.5 : 0.4;
      const out = n === 6 ? 0 : 0.2;
      part(flower, colours[n], Math.sin(a) * out, up, Math.cos(a) * out);
    }
    bump(0, 0, 0.36, 0.36, 0.55);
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
  } else if (id === "kit.plaza_paving") {
    // (the Town Plaza's paving, 68 m across, 3 cm thick: drawn by its model, plaza_paving.glb, its rings painted on)
    part(new THREE.CylinderGeometry(34, 34, 0.03, 48), blockMaterials().stone, 0, 0.015, 0);
  } else if (id === "kit.plaza_bunting" || id === "kit.plaza_bunting_long") {
    // (bunting across a street's mouth, 8 or 15 m, 2.75 m up at its lowest: drawn by its model; a plain string here)
    box(id === "kit.plaza_bunting" ? 8 : 15, 0.03, 0.03, blockMaterials().cloth, 0, 3.1, 0);
  } else if (id === "kit.lamp_post") {
    // (a tall lamp post, 2.6 m: drawn by its model, plaza_lamp.glb; where you can't walk)
    part(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), blockMaterials().stone, 0, 1.3, 0);
    bump(0, 0, 0.18, 0.18, 2.6);
  } else if (id === "kit.kiosk") {
    // (the harbour's kiosk, 3.6 m: drawn by its model, tools/blender/models/harbour.py; where you can't walk:
    // its walls, the counter out front, the crates by its side)
    box(3, 2.5, 2.4, blockMaterials().plaster, 0, 1.25, 0);
    part(new THREE.ConeGeometry(2.2, 1, 4), blockMaterials().roof, 0, 3, 0).rotation.y = Math.PI / 4;
    bump(0, 0, 1.56, 1.26, 3.6);
    bump(0, 1.4, 1.1, 0.16, 1.05);
    bump(-1.92, 0.3, 0.3, 0.45, 0.8);
  } else if (id === "kit.sailboat") {
    // (a little sailing boat, floating (view.js puts it at the sea's level): drawn by its model, tools/blender/models/beach.py)
    part(new THREE.SphereGeometry(1, 12, 6), blockMaterials().plaster, 0, 0.15, 0).scale.set(1.1, 0.8, 3);
    part(new THREE.CylinderGeometry(0.07, 0.07, 7, 6), blockMaterials().wood, 0, 4.1, 0.4);
    bump(0, 0, 1.1, 3, 1);
  } else if (id === "kit.beach_umbrella" || id === "kit.surfboard") {
    // (a beach umbrella, 2.4 m; a surfboard in the sand, 2 m: drawn by their models)
    part(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), blockMaterials().plaster, 0, 1.2, 0);
    if (id === "kit.beach_umbrella") part(new THREE.ConeGeometry(1.4, 0.55, 8), blockMaterials().cloth, 0, 2.2, 0);
    ring(0, 0, 0.12, 2);
  } else if (id === "kit.sun_lounger") {
    box(0.62, 0.4, 1.9, blockMaterials().wood, 0, 0.2, 0);
    bump(0, 0, 0.33, 0.95, 0.45);
  } else if (id === "kit.palm_tree") {
    // (a palm, 7 m: drawn by its model; its trunk, where you can't walk)
    part(new THREE.CylinderGeometry(0.18, 0.26, 7, 8), blockMaterials().wood, 0, 3.5, 0);
    ring(0, 0, 0.28, 7);
  } else if (id === "kit.garden_pavilion") {
    // (the Flower Garden's white pavilion, 8 m across, 7.6 m: drawn by its model (tools/blender/models/flower_garden.py);
    // here its floor and eight columns, where you can't walk)
    part(new THREE.CylinderGeometry(4, 4, 0.4, 24), blockMaterials().stone, 0, 0.2, 0);
    for (let i = 0; i < 8; i++) {
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const [x, z] = [Math.cos(a) * 3.2, -Math.sin(a) * 3.2];
      part(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), blockMaterials().plaster, x, 1.8, z);
      ring(x, z, 0.2, 3.6);
    }
  } else if (id === "kit.wisteria") {
    // (a wisteria tree, 4.7 m: drawn by its model; here its trunk, where you can't walk)
    part(new THREE.CylinderGeometry(0.15, 0.2, 3.2, 8), blockMaterials().wood, 0, 1.6, 0);
    part(new THREE.SphereGeometry(2, 12, 8), blockMaterials().roof, 0, 3.6, 0).scale.y = 0.5;
    ring(0, 0, 0.25, 4.5);
  } else if (/^kit\.river_bridge_\d+$/.test(id)) {
    // (a flat stone road bridge over a river, 12, 18 or 24 m long, 4 m wide, its top at the road's level: drawn by its
    // model (tools/blender/models/river_bridges.py); here its deck, and its two walls (0.9 m) where you can't walk)
    const L = Number(id.split("_").pop());
    box(L, 0.3, 4, blockMaterials().stone, 0, -0.13, 0);
    for (const side of [-1, 1]) {
      box(L, 0.9, 0.35, blockMaterials().stone, 0, 0.45, side * 1.825);
      bump(0, side * 1.825, L / 2, 0.18, 0.95);
    }
  } else if (id === "kit.fairy_mushrooms_red" || id === "kit.fairy_mushrooms_purple") {
    // (a cluster of big storybook mushrooms, up to 1.8 m: drawn by their models, tools/blender/models/treehouse.py)
    part(new THREE.CylinderGeometry(0.2, 0.25, 1.8, 8), blockMaterials().plaster, 0, 0.9, 0);
    part(new THREE.SphereGeometry(0.75, 12, 6), id === "kit.fairy_mushrooms_red" ? blockMaterials().barn : blockMaterials().roof, 0, 1.8, 0).scale.y = 0.55;
    ring(0, 0, 0.3, 1.8);
  } else if (id === "kit.hay_bale") {
    // (the farm's round hay bale, 1.5 m across: drawn by its model, hay_bale.glb)
    part(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 12), blockMaterials().mark, 0, 0.75, 0).rotation.x = Math.PI / 2;
    bump(0, 0, 0.75, 0.62, 1.5);
  } else if (id === "kit.scarecrow") {
    // (a scarecrow, 1.9 m: drawn by its model, scarecrow.glb)
    box(0.1, 1.9, 0.1, blockMaterials().wood, 0, 0.95, 0);
    box(1.5, 0.1, 0.1, blockMaterials().wood, 0, 1.35, 0);
    bump(0, 0, 0.15, 0.15, 1.9);
  } else if (id === "kit.wheat_patch" || id === "kit.veg_patch") {
    // (6 × 6 m of wheat, or of vegetables: drawn by their models; you walk through them)
    box(6, id === "kit.wheat_patch" ? 1 : 0.3, 6, id === "kit.wheat_patch" ? blockMaterials().mark : blockMaterials().grass, 0, id === "kit.wheat_patch" ? 0.5 : 0.15, 0);
  } else if (id === "kit.clock_tower" || id === "kit.castle" || id === "kit.well" || id === "kit.barn" || id === "kit.treehouse" || id === "kit.watchtower" || id === "kit.cliff_falls" || id === "kit.frozen_falls" || id === "kit.ice_crystals" || id === "kit.lighthouse" || id === "kit.event_island") {
    // The Explore world's buildings in code (docs/design/EXPLORE_WORLD_PRD.md; stage 2's block-out): each as
    // plain blocks at its real size (docs/SIZES.md). Its Blender model draws it (blenderModels); these give where
    // you can't walk, its far-off stand-in (render/far-things.js), and what shows if the model can't load.
    // Not in the Build tray. Front: +z (where it faces)
    const B = blockMaterials();
    const cyl = (r, h, mat, x, y, z, sides) => part(new THREE.CylinderGeometry(r, r, h, sides || 12), mat, x, y + h / 2, z);
    const cone = (r, h, mat, x, y, z, sides) => part(new THREE.ConeGeometry(r, h, sides || 12), mat, x, y + h / 2, z);
    if (id === "kit.castle") {
      // (kit.castle: drawn by its Blender model, castle.glb (tools/blender/models/castle.py), the same footprint; this is where you can't walk, and its far-off stand-in)
      // (a keep 26 m tall, four towers 32 m, walls 10 m round a 44 × 36 m yard, a gate in the front)
      box(18, 26, 16, B.stone, 0, 13, -6);
      for (const [x, z] of [[-22, -18], [22, -18], [-22, 18], [22, 18]]) {
        cyl(4, 32, B.stone, x, 0, z);
        cone(4.6, 7, B.roof, x, 32, z);
      }
      box(44, 10, 1.6, B.stone, 0, 5, -18);
      box(1.6, 10, 36, B.stone, -22, 5, 0);
      box(1.6, 10, 36, B.stone, 22, 5, 0);
      box(17.5, 10, 1.6, B.stone, -13.25, 5, 18);
      box(17.5, 10, 1.6, B.stone, 13.25, 5, 18);
      box(9, 4, 1.6, B.stone, 0, 8, 18); // (over the gate: 6 m high to walk under)
      bump(0, -6, 9, 8, 26);
      for (const [x, z] of [[-22, -18], [22, -18], [-22, 18], [22, 18]]) ring(x, z, 4, 32);
      bump(0, -18, 22, 0.8, 10);
      bump(-22, 0, 0.8, 18, 10);
      bump(22, 0, 0.8, 18, 10);
      bump(-13.25, 18, 8.75, 0.8, 10);
      bump(13.25, 18, 8.75, 0.8, 10);
    } else if (id === "kit.clock_tower") {
      // (the clock tower: 15 m, a pointed roof to 18 m. kit.clock_tower: the Town Plaza's, drawn by its Blender model
      // (plaza_clock_tower.glb, 6 m square, 18 m); this is where you can't walk, and its far-off stand-in)
      box(6, 15, 6, B.plaster, 0, 7.5, 0);
      box(4, 4, 0.2, B.mark, 0, 12, 3.05); // (where the clock goes)
      cone(4.6, 3, B.roof, 0, 15, 0, 4);
      bump(0, 0, 3, 3, 18);
    } else if (id === "kit.watchtower") {
      // (kit.watchtower: drawn by its Blender model (tools/blender/models/mountains.py))
      // (a wooden watchtower: legs, a platform 6 m up, a roof to 9 m)
      for (const [x, z] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]]) box(0.4, 6, 0.4, B.wood, x, 3, z);
      box(4.6, 0.4, 4.6, B.wood, 0, 6.2, 0);
      box(4.6, 1, 0.2, B.wood, 0, 6.9, -2.2);
      cone(3.6, 2.6, B.roof, 0, 6.4 + 0.9, 0, 4);
      bump(0, 0, 2, 2, 6.4);
    } else if (id === "kit.lighthouse") {
      // (kit.lighthouse: drawn by its Blender model (tools/blender/models/beach.py))
      // (the lighthouse: a round tower 16 m, the lamp room, a red cap to 19 m)
      cyl(3, 16, B.plaster, 0, 0, 0, 16);
      cyl(2.2, 2, B.mark, 0, 16, 0, 16);
      cone(2.8, 1.6, B.roof, 0, 18, 0, 16);
      ring(0, 0, 3, 19);
    } else if (id === "kit.barn") {
      // (kit.barn: drawn by its Blender model, barn.glb (tools/blender/models/farm.py))
      // (the barn: 14 × 10 m, its walls 5 m, the roof's ridge 8.5 m)
      box(14, 5, 10, B.barn, 0, 2.5, 0);
      const roof = new THREE.CylinderGeometry(5.6, 5.6, 14.4, 3, 1);
      const r1 = part(roof, B.roof, 0, 5 + 1.4, 0);
      r1.rotation.set(0, 0, Math.PI / 2);
      r1.scale.set(1, 1, 1.1);
      box(4, 4, 0.2, B.wood, 0, 2, 5.05); // (its big doors)
      bump(0, 0, 7, 5, 8.5);
    } else if (id === "kit.treehouse") {
      // (kit.treehouse: drawn by its Blender model, treehouse.glb (tools/blender/models/treehouse.py))
      // (the tree house: a platform 6 m up round the giant tree, a hut on it, a ladder)
      box(9, 0.4, 9, B.wood, 0, 6, 0);
      box(4, 3, 4, B.wood, 2, 7.7, 2);
      cone(3.4, 2, B.roof, 2, 9.2, 2, 4);
      box(0.8, 6, 0.15, B.wood, 0, 3, 4.6);
    } else if (id === "kit.well") {
      // (kit.well: drawn by its Blender model, village_well.glb (tools/blender/models/village_lilac.py))
      // (the village green's well)
      cyl(1, 0.9, B.stone, 0, 0, 0);
      for (const x of [-0.8, 0.8]) box(0.15, 2.2, 0.15, B.wood, x, 1.1, 0);
      cone(1.3, 0.8, B.roof, 0, 2.2, 0, 4);
      ring(0, 0, 1, 0.9);
    } else if (id === "kit.cliff_falls" || id === "kit.frozen_falls") {
      // (kit.cliff_falls, kit.frozen_falls: drawn by their Blender models (tools/blender/models/mountains.py))
      // (a waterfall as tall as its cliff: a sheet of water 34 m, 8 m wide, its pool)
      box(8, 34, 1, B.water, 0, 17, -1);
      cyl(6, 0.3, B.water, 0, 0, 2);
    } else if (id === "kit.event_island") {
      // (kit.event_island: drawn by its Blender model (tools/blender/models/event_island.py))
      // (Event Island: a floating island 30 m across, 40 m up, a moon arch on it)
      cyl(15, 4, B.grass, 0, 40, 0, 16);
      cone(13, 14, B.stone, 0, 26, 0, 16).rotation.x = Math.PI;
      box(1, 8, 1, B.mark, -3, 44 + 4, 0);
      box(1, 8, 1, B.mark, 3, 44 + 4, 0);
      box(7, 1, 1, B.mark, 0, 52, 0);
    } else if (id === "kit.ice_crystals") {
      // (kit.ice_crystals: drawn by its Blender model (tools/blender/models/mountains.py))
      // (Luminous Isle's crystals)
      for (const [x, z, h] of [[0, 0, 4], [1.6, 0.8, 2.6], [-1.4, 1, 2], [0.6, -1.5, 3]]) cone(0.7, h, B.mark, x, 0, z, 6);
      ring(0, 0, 2, 4);
    } else throw new Error("No such piece: " + id);
  } else throw new Error("No such piece: " + id);

  group.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  made[id] = { group: mergeByMaterial(group), bumps, sit };
  return made[id];
}

// Pieces drawn by a real model made in Blender (tools/blender, docs/BLENDER.md),
// in assets/world/sunrise/. Same id, so saved islands don't change; where you
// can't walk and where you sit still come from the code piece above. If the
// model can't load, the code piece is shown instead.
const blenderModels = {
  "kit.fountain": "fountain.glb",
  "kit.gazebo": "gazebo.glb", // (tools/blender/models/landmarks.py)
  "kit.clock_tower": "plaza_clock_tower.glb", // (the Town Plaza's: tools/blender/models/town_plaza.py)
  "kit.plaza_paving": "plaza_paving.glb",
  "kit.plaza_bunting": "plaza_bunting.glb",
  "kit.plaza_bunting_long": "plaza_bunting_long.glb",
  "kit.lamp_post": "plaza_lamp.glb",
  "kit.castle": "castle.glb", // (tools/blender/models/castle.py)
  "kit.well": "village_well.glb", // (tools/blender/models/village_lilac.py)
  // (tools/blender/models/farm.py)
  "kit.barn": "barn.glb",
  "kit.hay_bale": "hay_bale.glb",
  "kit.scarecrow": "scarecrow.glb",
  "kit.wheat_patch": "wheat_patch.glb",
  "kit.veg_patch": "veg_patch.glb",
  "kit.event_island": "event_island.glb", // (tools/blender/models/event_island.py)
  // (tools/blender/models/beach.py)
  "kit.lighthouse": "lighthouse.glb",
  "kit.sailboat": "sailboat.glb",
  "kit.kiosk": "harbour_kiosk.glb",
  "kit.beach_umbrella": "beach_umbrella.glb",
  "kit.sun_lounger": "sun_lounger.glb",
  "kit.surfboard": "surfboard.glb",
  "kit.palm_tree": "palm_tree.glb",
  // (tools/blender/models/mountains.py)
  "kit.watchtower": "watchtower.glb",
  "kit.cliff_falls": "cliff_falls.glb",
  "kit.frozen_falls": "frozen_falls.glb",
  "kit.ice_crystals": "ice_crystals.glb",
  // (tools/blender/models/flower_garden.py)
  "kit.garden_pavilion": "garden_pavilion.glb",
  "kit.wisteria": "wisteria.glb",
  // (tools/blender/models/river_bridges.py)
  "kit.river_bridge_12": "river_bridge_12.glb",
  "kit.river_bridge_18": "river_bridge_18.glb",
  "kit.river_bridge_24": "river_bridge_24.glb",
  // (tools/blender/models/treehouse.py)
  "kit.treehouse": "treehouse.glb",
  "kit.fairy_mushrooms_red": "fairy_mushrooms_red.glb",
  "kit.fairy_mushrooms_purple": "fairy_mushrooms_purple.glb",
  // (tools/blender/models/garden.py)
  "kit.arch_roses": "arch_roses.glb",
  "kit.bed_tulips": "bed_tulips.glb",
  "kit.bed_lavender": "bed_lavender.glb",
  "kit.bed_sunflowers": "bed_sunflowers.glb",
  "kit.bed_hydrangea": "bed_hydrangea.glb",
};
// (a model's address gets this file's version, ?v=… from hello.html: the
// offline helper keeps a saved copy of every file for good, so a rebuilt
// model needs a new address to be fetched, like the code)
const modelVersion = new URL(import.meta.url).search;
const loading = {};
export function kitLook(id, assetsBase) {
  const file = blenderModels[id];
  if (!file) return Promise.resolve(kit(id));
  loading[id] =
    loading[id] ||
    new GLTFLoader()
      .loadAsync((assetsBase || "assets/world/") + "sunrise/" + file + modelVersion)
      .then(function (got) {
        const code = kit(id);
        // (its built-in collision (COL_ parts: docs/COLLISION.md): kept as shapes, never drawn)
        got.scene.updateMatrixWorld(true);
        const cols = [];
        got.scene.traverse((o) => o.isMesh && /^COL_/.test(o.name) && cols.push(o));
        const v = new THREE.Vector3();
        const collision = collisionOf(cols.map((o) => {
          const at = o.geometry.attributes.position;
          const points = [];
          for (let i = 0; i < at.count; i++) {
            v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld);
            points.push(v.x, v.y, v.z);
          }
          return { name: o.name, points };
        }));
        for (const o of cols) o.removeFromParent();
        // (its water moves: the effects its materials ask for, waterfx.js)
        const group = addWaterFx(mergeByMaterial(got.scene));
        group.traverse(function (o) {
          if (!o.isMesh) return;
          const material = o.material;
          // (leaf pictures, like the rose's leaves: solid cut-outs, not blended see-through, so they sort right)
          if (material.map && material.transparent) {
            material.transparent = false;
            material.depthWrite = true;
            material.alphaTest = 0.4;
          }
          // (see-through parts, like water, don't throw a solid shadow)
          o.castShadow = !material.transparent;
        });
        return { group, bumps: code.bumps, sit: code.sit, collision: collision.length ? collision : null };
      })
      .catch(function (problem) {
        console.warn("Couldn't load " + file + ": showing the one made in code", problem);
        return kit(id);
      });
  return loading[id];
}
