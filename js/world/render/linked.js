// Sunrise World: your Sunrise things on your island (docs/WORLD-PLAN.md, phase 5)
//
// Things that show something of yours, made in code:
//   a painting and a poster (on a wall), an easel, a photo frame (your
//   drawings; the photo frame also your profile picture), a sign (one of
//   your stickers, or words), a trophy (a badge you've earned), an arcade
//   machine (a Maker game: walk up to it and Play), a TV (an animation:
//   it plays).
// The island only keeps which one (its ref: "d:<drawing>", "g:<your game>",
// "f:<a friend's game>", "s:<sticker>", "w:<words>", "b:<badge>", "me");
// the picture is fetched when the island shows, so a drawing you've
// changed shows its newest look, and one you've deleted shows a blank frame.
//   linkedLook(id) → { group, screen: { w, h, x, y, z, tilt }, bumps, usable }

import { THREE } from "./engine3d.js";
import { cottageTextures } from "./cottage.js";
import { mergeByMaterial } from "../util/geometry.js";

export const linkedItems = [
  { id: "sunrise.painting", name: "Painting", category: "mine", shows: "drawing", about: "One of your drawings, in a frame, on a wall." },
  { id: "sunrise.poster", name: "Poster", category: "mine", shows: "drawing", about: "One of your drawings, big, on a wall." },
  { id: "sunrise.easel", name: "Easel", category: "mine", shows: "drawing", about: "One of your drawings, on an easel." },
  { id: "sunrise.photo", name: "Photo frame", category: "mine", shows: "photo", about: "A drawing, or your profile picture, on a little table." },
  { id: "sunrise.sign", name: "Sign", category: "mine", shows: "sign", about: "One of your stickers, or some words." },
  { id: "sunrise.trophy", name: "Trophy", category: "mine", shows: "badge", about: "A badge you've earned." },
  { id: "sunrise.arcade", name: "Arcade machine", category: "mine", shows: "game", about: "A Maker game: walk up to it and play." },
  { id: "sunrise.tv", name: "TV", category: "mine", shows: "animation", about: "One of your animations (or drawings), playing." },
];
export const isLinked = (id) => linkedItems.some((i) => i.id === id);

let mats = null;
function materials() {
  if (mats) return mats;
  const t = cottageTextures();
  mats = {
    wood: new THREE.MeshStandardMaterial({ map: t.wood, roughness: 0.85 }),
    frame: new THREE.MeshStandardMaterial({ color: 0xc8963e, roughness: 0.5, metalness: 0.3 }),
    white: new THREE.MeshStandardMaterial({ color: 0xfaf3e6, roughness: 0.8 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2b2b38, roughness: 0.5 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf2b705, roughness: 0.3, metalness: 0.7 }),
    arcade: new THREE.MeshStandardMaterial({ color: 0x7048e8, roughness: 0.6 }),
    arcade2: new THREE.MeshStandardMaterial({ color: 0xff7e5f, roughness: 0.6 }),
    button: new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.4 }),
  };
  return mats;
}

const made = {};
export function linkedLook(id) {
  if (made[id]) return made[id];
  const m = materials();
  const group = new THREE.Group();
  const bumps = [];
  let screen = null;
  let usable = false;
  const box = function (w, h, d, material, x, y, z, rx, rz) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx || 0, 0, rz || 0);
    group.add(mesh);
    return mesh;
  };
  const cyl = function (r1, r2, h, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 16), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const bump = (x, z, hx, hz, top) => bumps.push({ x, z, hx, hz, top });
  // (on a wall: like a wall piece, at the tile's back edge, just in front of the wall)
  const wallZ = -0.5 + 0.12 + 0.03;

  if (id === "sunrise.painting") {
    box(0.86, 0.86, 0.05, m.frame, 0, 1.05, wallZ);
    screen = { w: 0.72, h: 0.72, x: 0, y: 1.05, z: wallZ + 0.03 };
  } else if (id === "sunrise.poster") {
    box(0.9, 1.2, 0.02, m.white, 0, 1.0, wallZ);
    screen = { w: 0.84, h: 1.14, x: 0, y: 1.0, z: wallZ + 0.015 };
  } else if (id === "sunrise.easel") {
    box(0.06, 1.5, 0.06, m.wood, -0.3, 0.72, 0.05, -0.12, 0.12);
    box(0.06, 1.5, 0.06, m.wood, 0.3, 0.72, 0.05, -0.12, -0.12);
    box(0.06, 1.4, 0.06, m.wood, 0, 0.66, -0.22, 0.28, 0);
    box(0.84, 0.05, 0.12, m.wood, 0, 0.62, 0.12);
    box(0.84, 0.84, 0.04, m.white, 0, 1.06, 0.08, -0.12);
    screen = { w: 0.76, h: 0.76, x: 0, y: 1.06, z: 0.105, tilt: -0.12 };
    bump(0, -0.05, 0.4, 0.25, 1.5);
  } else if (id === "sunrise.photo") {
    cyl(0.28, 0.28, 0.05, m.wood, 0, 0.55, 0);
    cyl(0.04, 0.04, 0.53, m.wood, 0, 0.27, 0);
    cyl(0.16, 0.18, 0.03, m.wood, 0, 0.015, 0);
    box(0.36, 0.44, 0.03, m.frame, 0, 0.8, 0, -0.2);
    box(0.04, 0.3, 0.03, m.frame, 0, 0.68, -0.1, 0.4);
    screen = { w: 0.29, h: 0.37, x: 0, y: 0.8, z: 0.02, tilt: -0.2 };
    bump(0, 0, 0.28, 0.28, 0.95);
  } else if (id === "sunrise.sign") {
    box(0.1, 1.5, 0.1, m.wood, 0, 0.75, -0.06);
    box(0.92, 0.6, 0.06, m.wood, 0, 1.2, 0);
    screen = { w: 0.84, h: 0.52, x: 0, y: 1.2, z: 0.035 };
    bump(0, -0.06, 0.08, 0.08, 1.6);
  } else if (id === "sunrise.trophy") {
    box(0.5, 0.6, 0.5, m.wood, 0, 0.3, 0);
    box(0.54, 0.05, 0.54, m.frame, 0, 0.62, 0);
    cyl(0.1, 0.14, 0.06, m.gold, 0, 0.67, 0);
    cyl(0.03, 0.03, 0.16, m.gold, 0, 0.78, 0);
    cyl(0.2, 0.08, 0.26, m.gold, 0, 0.99, 0);
    for (const s of [-1, 1]) {
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12), m.gold);
      handle.position.set(s * 0.21, 1.0, 0);
      group.add(handle);
    }
    screen = { w: 0.38, h: 0.38, x: 0, y: 0.32, z: 0.255 };
    bump(0, 0, 0.25, 0.25, 1.15);
  } else if (id === "sunrise.arcade") {
    box(0.7, 1.6, 0.6, m.arcade, 0, 0.8, -0.05);
    box(0.72, 0.18, 0.62, m.arcade2, 0, 1.68, -0.05);
    box(0.72, 0.06, 0.3, m.dark, 0, 0.9, 0.36, 0.25);
    for (const [x, c] of [[-0.18, m.button], [0.05, m.arcade2], [0.18, m.button]]) cyl(0.035, 0.035, 0.04, c, x, 0.95, 0.38);
    box(0.6, 0.5, 0.04, m.dark, 0, 1.3, 0.26, -0.15);
    screen = { w: 0.52, h: 0.42, x: 0, y: 1.3, z: 0.285, tilt: -0.15 };
    bump(0, 0, 0.36, 0.36, 1.8);
    usable = true;
  } else if (id === "sunrise.tv") {
    box(1.0, 0.42, 0.4, m.wood, 0, 0.21, 0);
    box(0.06, 0.2, 0.06, m.dark, 0, 0.52, 0);
    box(0.96, 0.6, 0.07, m.dark, 0, 0.9, 0);
    screen = { w: 0.88, h: 0.52, x: 0, y: 0.9, z: 0.04 };
    bump(0, 0, 0.5, 0.2, 1.2);
  } else throw new Error("No such thing: " + id);

  group.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  made[id] = { group: mergeByMaterial(group), screen, bumps, usable };
  return made[id];
}

// The picture on it: a plane, unlit (so pictures look as they are)
export function screenMesh(screen) {
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(screen.w, screen.h), material);
  mesh.position.set(screen.x, screen.y, screen.z);
  mesh.rotation.x = screen.tilt || 0;
  return mesh;
}
// Nothing to show (a deleted drawing, nothing picked yet): a blank canvas
let blank = null;
export function blankTexture() {
  if (blank) return blank;
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  const p = c.getContext("2d");
  p.fillStyle = "#f6efe6";
  p.fillRect(0, 0, 16, 16);
  blank = new THREE.CanvasTexture(c);
  blank.colorSpace = THREE.SRGBColorSpace;
  return blank;
}
// A picture (a canvas or an image) as a texture, fitted inside the screen
// (letterboxed on a background colour, never stretched)
export function pictureTexture(source, screen, background) {
  const ratio = screen.w / screen.h;
  const W = 256;
  const H = Math.round(W / ratio);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const p = c.getContext("2d");
  p.fillStyle = background || "#ffffff";
  p.fillRect(0, 0, W, H);
  const sw = source.width || source.naturalWidth || 1;
  const sh = source.height || source.naturalHeight || 1;
  const k = Math.min(W / sw, H / sh);
  p.drawImage(source, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
