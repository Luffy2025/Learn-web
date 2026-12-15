// Sunrise World: nature made in code (trees, pines, rocks, flowers, grass)
// and generated textures (wood grain), in the Sunrise low-poly style.
// Lots of the same thing are drawn as one (instancing), so a forest is fast.
// (docs/WORLD-PLAN.md section 6: route 3, made in code)

import { THREE } from "./engine3d.js";

const greens = [0x6cc35a, 0x7fd068, 0x5cb455, 0x8fd672];

// A little random, the same every time for the same seed
export function seeded(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const flat = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, flatShading: true }, extra || {}));
// (the cosy look: round and smooth, soft light on it, no facets)
const soft = (color, extra) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85 }, extra || {}));

// Many copies of one shape, each at its own place, turn, size and colour
function instanced(geometry, material, spots, scaleY) {
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  spots.forEach(function (s, n) {
    e.set(0, s.turn || 0, 0);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.size, s.size * (scaleY || 1) * (s.tall || 1), s.size));
    mesh.setMatrixAt(n, m);
    if (s.color !== undefined) mesh.setColorAt(n, new THREE.Color(s.color));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Round trees: a trunk and a puffy crown of a few soft round balls
export function trees(spots, look) {
  const crowns = (look && look.crowns) || greens;
  const group = new THREE.Group();
  const trunk = new THREE.CylinderGeometry(0.1, 0.15, 0.9, 10);
  trunk.translate(0, 0.45, 0);
  group.add(instanced(trunk, soft(0x9a6a45), spots));
  // (round enough, and light: hundreds of trees on a big island; on Low, simpler still)
  const crown = new THREE.IcosahedronGeometry(0.56, look && look.low ? 1 : 2);
  crown.scale(1, 0.9, 1);
  const parts = [];
  const r = seeded(7);
  const blossoms = look && look.blossoms;
  for (const s of spots) {
    // (some trees in blossom: pink or lilac all over)
    const pick = blossoms && r() < 0.35 ? blossoms : crowns;
    for (const [dx, dy, dz, k] of [[0, 1.25, 0, 1], [0.32, 1.05, 0.1, 0.7], [-0.28, 1.1, -0.12, 0.72], [0.05, 1.6, 0.05, 0.62]])
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: pick[Math.floor(r() * pick.length)] });
  }
  group.add(instanced(crown, soft(0xffffff), parts));
  // a few apples or blossoms
  const dots = [];
  for (const s of spots.filter((_, n) => n % 2 === 0))
    for (let n = 0; n < 3; n++) dots.push({ x: s.x + (r() - 0.5) * 0.8 * s.size, y: s.y + (1.0 + r() * 0.5) * s.size, z: s.z + (r() - 0.5) * 0.8 * s.size + 0.3 * s.size, size: 0.07 * s.size, color: r() > 0.5 ? 0xff8787 : 0xfff3bf });
  if (dots.length) group.add(instanced(new THREE.IcosahedronGeometry(1, 2), soft(0xffffff), dots));
  return group;
}

// Pines: a trunk and three stacked cones
export function pines(spots, look) {
  const needles = (look && look.pine) || 0x3f9d6a;
  const group = new THREE.Group();
  const trunk = new THREE.CylinderGeometry(0.08, 0.12, 0.5, 10);
  trunk.translate(0, 0.25, 0);
  group.add(instanced(trunk, soft(0x8a5a3a), spots));
  const parts = [];
  for (const s of spots)
    [[0.55, 0.62, 0.7], [0.95, 0.5, 0.6], [1.3, 0.36, 0.5]].forEach(([y, w, h]) => parts.push({ x: s.x, y: s.y + y * s.size, z: s.z, size: s.size * w, tall: h / w, color: needles, turn: y }));
  const cone = new THREE.ConeGeometry(1, 1, 14);
  cone.translate(0, 0.5, 0);
  group.add(instanced(cone, soft(0xffffff), parts));
  return group;
}

// Bushes: a few puffy green balls, low to the ground
export function bushes(spots, look) {
  const leaves = (look && look.crowns) || greens;
  const ball = new THREE.IcosahedronGeometry(0.32, 1);
  const parts = [];
  const r = seeded(11);
  for (const s of spots)
    for (const [dx, dy, dz, k] of [[0, 0.3, 0, 1], [0.26, 0.22, 0.08, 0.75], [-0.24, 0.24, -0.06, 0.8], [0.04, 0.5, 0.02, 0.62]])
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: leaves[Math.floor(r() * leaves.length)] });
  const leavesMesh = instanced(ball, soft(0xffffff), parts);
  // (in flower: little round clusters of blooms all over, like hydrangeas)
  const blooms = look && look.blooms;
  if (!blooms) return leavesMesh;
  const group = new THREE.Group();
  group.add(leavesMesh);
  const dots = [];
  for (const s of spots) {
    const colour = blooms[Math.floor(r() * blooms.length)];
    for (let n = 0; n < 7; n++) {
      const a = r() * Math.PI * 2;
      const up = 0.25 + r() * 0.35;
      dots.push({ x: s.x + Math.sin(a) * 0.3 * s.size, y: s.y + up * s.size + 0.18 * s.size, z: s.z + Math.cos(a) * 0.3 * s.size, size: s.size * (0.1 + r() * 0.04), color: colour });
    }
  }
  group.add(instanced(new THREE.IcosahedronGeometry(1, 1), soft(0xffffff, { roughness: 0.7 }), dots));
  return group;
}

// Rocks: squashed, smooth pebbly stones in soft greys
export function rocks(spots) {
  const geometry = new THREE.DodecahedronGeometry(0.35, 1);
  geometry.scale(1, 0.6, 1);
  return instanced(geometry, soft(0xffffff, { roughness: 1 }), spots.map((s, n) => Object.assign({ color: [0xb7b2ad, 0xa39e98, 0xc9c3bd][n % 3] }, s)));
}

// Flowers: a stem and a five-petal head, in Sunrise colours
export function flowers(spots) {
  const group = new THREE.Group();
  const stem = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 4);
  stem.translate(0, 0.125, 0);
  group.add(instanced(stem, flat(0x4c9a3e), spots));
  const head = new THREE.CylinderGeometry(0.09, 0.07, 0.03, 5);
  head.translate(0, 0.26, 0);
  const colours = [0xff6b9a, 0xffd43b, 0xb197fc, 0xff922b, 0xffffff];
  group.add(instanced(head, flat(0xffffff), spots.map((s, n) => Object.assign({}, s, { color: colours[n % colours.length] }))));
  const middle = new THREE.SphereGeometry(0.035, 8, 6);
  middle.translate(0, 0.28, 0);
  group.add(instanced(middle, soft(0xfff3bf), spots));
  return group;
}

// Grass tufts: three thin blades
export function grass(spots) {
  const blade = new THREE.ConeGeometry(0.03, 0.22, 3);
  blade.translate(0, 0.11, 0);
  const parts = [];
  for (const s of spots)
    for (const [dx, dz, t] of [[0, 0, 0], [0.05, 0.03, 0.4], [-0.04, 0.04, -0.3]]) parts.push({ x: s.x + dx, y: s.y, z: s.z + dz, size: s.size, turn: t, color: 0x6cbf55 });
  const mesh = instanced(blade, flat(0xffffff), parts);
  mesh.castShadow = false;
  return mesh;
}

// A wood texture drawn in code: warm planks with grain and knots
export function woodTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const p = c.getContext("2d");
  const r = seeded(11);
  for (let plank = 0; plank < 4; plank++) {
    const y = plank * 64;
    p.fillStyle = ["#c98b5a", "#bf8150", "#d39563", "#c4875a"][plank];
    p.fillRect(0, y, 256, 64);
    p.strokeStyle = "rgba(110, 60, 30, 0.18)";
    for (let g = 0; g < 9; g++) {
      p.beginPath();
      const gy = y + 6 + g * 6.5;
      p.moveTo(0, gy);
      for (let x = 0; x <= 256; x += 16) p.lineTo(x, gy + Math.sin(x / 30 + plank + g) * 1.6);
      p.stroke();
    }
    p.fillStyle = "rgba(90, 50, 25, 0.35)";
    p.beginPath();
    p.ellipse(40 + r() * 170, y + 20 + r() * 24, 5, 3, 0, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = "rgba(70, 40, 20, 0.5)";
    p.fillRect(0, y + 62, 256, 2);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

// A little wooden dock (planks on posts), using the wood texture
export function dock(length) {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 });
  const deck = new THREE.BoxGeometry(1.4, 0.12, length);
  const uv = deck.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.4, uv.getY(i) * length * 0.5);
  const top = new THREE.Mesh(deck, wood);
  top.position.y = 0.32;
  top.castShadow = top.receiveShadow = true;
  group.add(top);
  const post = new THREE.CylinderGeometry(0.07, 0.07, 1, 6);
  for (let z = -length / 2 + 0.2; z <= length / 2; z += 1.2)
    for (const x of [-0.62, 0.62]) {
      const m = new THREE.Mesh(post, new THREE.MeshStandardMaterial({ color: 0x8d5b3a, roughness: 0.9, flatShading: true }));
      m.position.set(x, -0.1, z);
      m.castShadow = true;
      group.add(m);
    }
  return group;
}
