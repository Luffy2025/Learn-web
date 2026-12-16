// Sunrise World: the starter cottage, made in code (docs/WORLD-PLAN.md
// section 6, route 3). Cream plaster walls on a stone base, a terracotta
// tiled roof, a chimney, a wooden door, windows with shutters and flower
// boxes. Its textures are drawn in code too (plaster, roof tiles, stone).
// About 4 × 3 tiles; its front (the door) faces +z.

import { THREE } from "./engine3d.js";
import { woodTexture, seeded } from "./nature.js";
import { mergeGeometries } from "../vendor/three/BufferGeometryUtils.js";
import { GLTFLoader } from "../vendor/three/GLTFLoader.js";

// Many little pieces → one shape per material (it looks the same, but the
// graphics card draws it in a few goes instead of dozens: important on phones)
export function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map();
  group.traverse(function (o) {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
    byMaterial.get(o.material).push(g);
  });
  const merged = new THREE.Group();
  for (const [material, list] of byMaterial) {
    const mesh = new THREE.Mesh(mergeGeometries(list, false), material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    merged.add(mesh);
  }
  merged.userData = group.userData;
  return merged;
}

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 4;
  return t;
}
let textures = null;
export function cottageTextures() {
  if (textures) return textures;
  const r = seeded(5);
  textures = {
    plaster: canvasTexture(128, 128, function (p, w, h) {
      p.fillStyle = "#fbe9cf";
      p.fillRect(0, 0, w, h);
      for (let n = 0; n < 260; n++) {
        p.fillStyle = r() > 0.5 ? "rgba(214, 180, 140, 0.12)" : "rgba(255, 255, 255, 0.25)";
        p.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3);
      }
    }),
    roof: canvasTexture(128, 128, function (p, w, h) {
      p.fillStyle = "#c4553f";
      p.fillRect(0, 0, w, h);
      // rows of rounded tiles, each row shifted by half a tile
      for (let row = 0; row < 8; row++)
        for (let col = -1; col < 9; col++) {
          const x = col * 16 + (row % 2) * 8;
          const y = row * 16;
          p.fillStyle = ["#e0694f", "#d65f47", "#e8735a"][(row + col + 3) % 3];
          p.beginPath();
          p.moveTo(x, y);
          p.lineTo(x + 16, y);
          p.lineTo(x + 16, y + 10);
          p.quadraticCurveTo(x + 8, y + 18, x, y + 10);
          p.closePath();
          p.fill();
          p.strokeStyle = "rgba(120, 40, 25, 0.35)";
          p.stroke();
        }
    }, [3, 2]),
    stone: canvasTexture(128, 64, function (p, w, h) {
      p.fillStyle = "#9d968f";
      p.fillRect(0, 0, w, h);
      for (let row = 0; row < 4; row++)
        for (let x = (row % 2) * -10; x < w; x += 22 + r() * 10) {
          p.fillStyle = ["#c9c3bd", "#b7b1aa", "#d4cec8"][Math.floor(r() * 3)];
          p.beginPath();
          if (p.roundRect) p.roundRect(x + 1, row * 16 + 1, 20 + r() * 8, 14, 5);
          else p.rect(x + 1, row * 16 + 1, 20, 14);
          p.fill();
        }
    }, [4, 1]),
    wood: woodTexture(),
  };
  return textures;
}

// The cottage made in Blender (tools/blender/models/cottage.py: the same
// footprint and door), or the one made in code below if it can't load
const version = new URL(import.meta.url).search;
let blender = null;
export function cottageModel(base) {
  blender =
    blender ||
    new GLTFLoader()
      .loadAsync((base || "assets/world/") + "sunrise/cottage.glb" + version)
      .then(function (got) {
        const group = mergeByMaterial(got.scene);
        group.traverse((o) => o.isMesh && (o.castShadow = o.receiveShadow = true));
        group.userData.footprint = [3.8, 3.5];
        return group;
      })
      .catch(function (problem) {
        console.warn("Couldn't load the cottage model: the one made in code", problem);
        return null;
      });
  return blender.then((g) => g || makeCottage());
}

export function makeCottage() {
  const t = cottageTextures();
  const group = new THREE.Group();
  const add = function (geometry, material, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // (the same look = the same material, so pieces can be merged)
  const mats = {};
  const mat = function (o) {
    const key = JSON.stringify(o, (k, v) => (v && v.isTexture ? v.uuid : v));
    return (mats[key] = mats[key] || new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85 }, o)));
  };
  const W = 3.6; // (along x)
  const D = 2.8; // (along z)
  const base = 0.3;
  const wallH = 1.8;
  const roofH = 1.25;
  // Stone base, plaster walls
  add(new THREE.BoxGeometry(W + 0.2, base, D + 0.2), mat({ map: t.stone }), 0, base / 2, 0);
  const walls = new THREE.BoxGeometry(W, wallH, D);
  add(walls, mat({ map: t.plaster }), 0, base + wallH / 2, 0);
  // The gables (the triangles under the roof, at each end)
  const gable = new THREE.Shape();
  gable.moveTo(-D / 2, 0);
  gable.lineTo(D / 2, 0);
  gable.lineTo(0, roofH);
  gable.closePath();
  const gableGeometry = new THREE.ExtrudeGeometry(gable, { depth: W, bevelEnabled: false });
  gableGeometry.translate(0, 0, -W / 2);
  add(gableGeometry, mat({ map: t.plaster }), 0, base + wallH, 0, 0, Math.PI / 2, 0);
  // The roof: two tiled slopes with an overhang, and a ridge
  const slope = Math.atan2(roofH, D / 2);
  const len = Math.hypot(roofH, D / 2) + 0.45;
  const roofMat = mat({ map: t.roof, roughness: 0.8 });
  for (const side of [-1, 1]) {
    const plane = new THREE.BoxGeometry(W + 0.6, 0.12, len);
    const m = add(plane, roofMat, 0, base + wallH + roofH / 2 + 0.03, side * (D / 4 + 0.1), side * slope, 0, 0);
    m.translateZ(side * 0.12);
  }
  add(new THREE.CylinderGeometry(0.1, 0.1, W + 0.6, 8), mat({ color: 0xa8432f }), 0, base + wallH + roofH + 0.06, 0, 0, 0, Math.PI / 2);
  // Chimney
  add(new THREE.BoxGeometry(0.45, 1.2, 0.45), mat({ map: t.stone }), W / 2 - 0.7, base + wallH + roofH * 0.8, -D / 4);
  add(new THREE.BoxGeometry(0.55, 0.12, 0.55), mat({ color: 0x8d8780 }), W / 2 - 0.7, base + wallH + roofH * 0.8 + 0.62, -D / 4);
  // Door (front, +z), with a frame and a handle
  const front = D / 2 + 0.015;
  add(new THREE.BoxGeometry(0.86, 1.36, 0.06), mat({ color: 0xf3e3c8 }), 0, base + 0.68, front);
  add(new THREE.BoxGeometry(0.7, 1.24, 0.06), mat({ map: t.wood }), 0, base + 0.62, front + 0.02);
  add(new THREE.SphereGeometry(0.045, 8, 6), mat({ color: 0xe8b923, metalness: 0.5, roughness: 0.4 }), 0.24, base + 0.62, front + 0.07);
  add(new THREE.BoxGeometry(1.1, 0.1, 0.5), mat({ map: t.stone }), 0, 0.12, D / 2 + 0.25);
  // Windows: a frame, glass, shutters and a flower box
  const glass = mat({ color: 0xbfe6ff, roughness: 0.15, metalness: 0.1, emissive: 0x2a3a48, emissiveIntensity: 0.2 });
  const frame = mat({ color: 0xffffff, roughness: 0.6 });
  const shutter = mat({ color: 0x5fa878 });
  const window = function (x, y, z, ry) {
    const w = new THREE.Group();
    const piece = (g, m, px, py, pz) => {
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(px, py, pz);
      mesh.castShadow = true;
      w.add(mesh);
    };
    piece(new THREE.BoxGeometry(0.62, 0.62, 0.06), frame, 0, 0, 0);
    piece(new THREE.BoxGeometry(0.5, 0.5, 0.07), glass, 0, 0, 0.01);
    piece(new THREE.BoxGeometry(0.04, 0.5, 0.08), frame, 0, 0, 0.02);
    piece(new THREE.BoxGeometry(0.5, 0.04, 0.08), frame, 0, 0, 0.02);
    for (const side of [-1, 1]) piece(new THREE.BoxGeometry(0.24, 0.6, 0.04), shutter, side * 0.45, 0, 0.01);
    piece(new THREE.BoxGeometry(0.66, 0.14, 0.18), mat({ map: t.wood }), 0, -0.38, 0.08);
    const colours = [0xff6b9a, 0xffd43b, 0xb197fc, 0xff922b];
    for (let n = 0; n < 6; n++) piece(new THREE.IcosahedronGeometry(0.07, 0), mat({ color: n % 2 ? 0x5fb85a : colours[n % 4], flatShading: true }), -0.25 + n * 0.1, -0.27, 0.1);
    w.position.set(x, y, z);
    w.rotation.y = ry;
    group.add(w);
  };
  const wy = base + 1.1;
  window(-1.05, wy, front, 0);
  window(1.05, wy, front, 0);
  window(W / 2 + 0.015, wy, 0, Math.PI / 2);
  window(-W / 2 - 0.015, wy, 0, -Math.PI / 2);
  // A little lantern by the door
  add(new THREE.BoxGeometry(0.14, 0.2, 0.14), mat({ color: 0xffe066, emissive: 0xffc94d, emissiveIntensity: 0.6 }), 0.62, base + 1.25, front + 0.1);
  group.userData.footprint = [W + 0.2, D + 0.7];
  return mergeByMaterial(group);
}
