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
    // (each side: the Blender model's trellis, two posts 0.22 apart)
    bump(-R, 0, 0.05, 0.16, h);
    bump(R, 0, 0.05, 0.16, h);
  } else if (id === "kit.bench") {
    // a cosy garden bench: cream legs and arms, honey wood slats, a lilac cushion, a little sun on its back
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
        return { group, bumps: code.bumps, sit: code.sit };
      })
      .catch(function (problem) {
        console.warn("Couldn't load " + file + ": showing the one made in code", problem);
        return kit(id);
      });
  return loading[id];
}
