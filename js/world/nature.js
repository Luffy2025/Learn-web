// Sunrise World: nature: real models (CC0: Quaternius, Isa Lousberg;
// assets/world/nature/, CREDITS.txt) for trees, pines, bushes and rocks,
// several of each, their leaves in the island's colours (blossom, autumn,
// snow); and made in code: flowers, grass, the dock's wood, and stand-ins
// if the models can't load. (WORLD-PLAN sections 6 and 44)
// Lots of the same thing are drawn as one (instancing), so a forest is fast.
// (docs/WORLD-PLAN.md section 6: route 3, made in code)

import { THREE, sway, leafy as leafPattern } from "./engine3d.js";
import { GLTFLoader } from "../vendor/three/GLTFLoader.js";
import { mergeVertices, mergeGeometries } from "../vendor/three/BufferGeometryUtils.js";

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
function codeTrees(spots, look) {
  const crowns = (look && look.crowns) || greens;
  const group = new THREE.Group();
  const far = Boolean(look && look.far); // (the big world, far off: as light as can be, about 60 triangles a tree)
  const trunk = new THREE.CylinderGeometry(0.1, 0.15, 0.9, far ? 5 : 10);
  trunk.translate(0, 0.45, 0);
  group.add(instanced(trunk, soft(0x9a6a45), spots));
  // (round enough, and light: hundreds of trees on a big island; on Low, simpler still)
  const crown = new THREE.IcosahedronGeometry(0.56, far ? 0 : look && look.low ? 1 : 2);
  crown.scale(1, 0.9, 1);
  const parts = [];
  const r = seeded(7);
  const blossoms = look && look.blossoms;
  for (const s of spots) {
    // (some trees in blossom: pink or lilac all over)
    const pick = blossoms && r() < 0.35 ? blossoms : crowns;
    for (const [dx, dy, dz, k] of far ? [[0, 1.3, 0, 1.25], [0.05, 1.75, 0.05, 0.8]] : [[0, 1.25, 0, 1], [0.32, 1.05, 0.1, 0.7], [-0.28, 1.1, -0.12, 0.72], [0.05, 1.6, 0.05, 0.62]])
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: pick[Math.floor(r() * pick.length)] });
  }
  const leaves = soft(0xffffff);
  if (!far) sway(leaves, 0.05, -0.6); // (the crowns sway a little)
  leafPattern(leaves, 11); // (little leaves in clusters, not smooth balls)
  group.add(instanced(crown, leaves, parts));
  if (far) return group;
  // a few apples or blossoms
  const dots = [];
  for (const s of spots.filter((_, n) => n % 2 === 0))
    for (let n = 0; n < 3; n++) dots.push({ x: s.x + (r() - 0.5) * 0.8 * s.size, y: s.y + (1.0 + r() * 0.5) * s.size, z: s.z + (r() - 0.5) * 0.8 * s.size + 0.3 * s.size, size: 0.07 * s.size, color: r() > 0.5 ? 0xff8787 : 0xfff3bf });
  if (dots.length) group.add(instanced(new THREE.IcosahedronGeometry(1, look && look.low ? 0 : 2), soft(0xffffff), dots)); // (Low: little apples of 20 triangles, not 320)
  return group;
}

// Pines: a trunk and three stacked cones
function codePines(spots, look) {
  const needles = (look && look.pine) || 0x3f9d6a;
  const group = new THREE.Group();
  const far = Boolean(look && look.far); // (far off: two cones of six sides)
  const trunk = new THREE.CylinderGeometry(0.08, 0.12, 0.5, far ? 5 : 10);
  trunk.translate(0, 0.25, 0);
  group.add(instanced(trunk, soft(0x8a5a3a), spots));
  const parts = [];
  for (const s of spots)
    (far ? [[0.55, 0.62, 0.95], [1.1, 0.42, 0.75]] : [[0.55, 0.62, 0.7], [0.95, 0.5, 0.6], [1.3, 0.36, 0.5]]).forEach(([y, w, h]) => parts.push({ x: s.x, y: s.y + y * s.size, z: s.z, size: s.size * w, tall: h / w, color: needles, turn: y }));
  const cone = new THREE.ConeGeometry(1, 1, far ? 6 : 14);
  const needlesMaterial = soft(0xffffff);
  leafPattern(needlesMaterial, 9); // (tufts of needles)
  cone.translate(0, 0.5, 0);
  group.add(instanced(cone, needlesMaterial, parts));
  return group;
}

// Bushes: a few puffy green balls, low to the ground
function codeBushes(spots, look) {
  const leaves = (look && look.crowns) || greens;
  const far = Boolean(look && look.far); // (far off: one ball, no flowers)
  const ball = new THREE.IcosahedronGeometry(0.32, far ? 0 : 1);
  const parts = [];
  const r = seeded(11);
  for (const s of spots)
    for (const [dx, dy, dz, k] of far ? [[0, 0.32, 0, 1.3]] : [[0, 0.3, 0, 1], [0.26, 0.22, 0.08, 0.75], [-0.24, 0.24, -0.06, 0.8], [0.04, 0.5, 0.02, 0.62]])
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: leaves[Math.floor(r() * leaves.length)] });
  const bushMaterial = soft(0xffffff);
  leafPattern(bushMaterial, 9);
  const leavesMesh = instanced(ball, bushMaterial, parts);
  // (in flower: little round clusters of blooms all over, like hydrangeas)
  const blooms = !far && look && look.blooms;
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
function codeRocks(spots) {
  const geometry = new THREE.DodecahedronGeometry(0.35, 1);
  geometry.scale(1, 0.6, 1);
  return instanced(geometry, soft(0xffffff, { roughness: 1 }), spots.map((s, n) => Object.assign({ color: [0xb7b2ad, 0xa39e98, 0xc9c3bd][n % 3] }, s)));
}

// Flowers: a stem and a five-petal head, in Sunrise colours
export function flowers(spots) {
  const group = new THREE.Group();
  const stem = new THREE.CylinderGeometry(0.015, 0.015, 0.25, 4);
  stem.translate(0, 0.125, 0);
  // (they nod in the wind: stem, petals and middle together)
  const nod = (m) => (sway(m, 0.25, 0), m);
  group.add(instanced(stem, nod(flat(0x4c9a3e)), spots));
  const head = new THREE.CylinderGeometry(0.09, 0.07, 0.03, 5);
  head.translate(0, 0.26, 0);
  const colours = [0xff6b9a, 0xffd43b, 0xb197fc, 0xff922b, 0xffffff];
  group.add(instanced(head, nod(flat(0xffffff)), spots.map((s, n) => Object.assign({}, s, { color: colours[n % colours.length] }))));
  const middle = new THREE.SphereGeometry(0.035, 8, 6);
  middle.translate(0, 0.28, 0);
  group.add(instanced(middle, nod(soft(0xfff3bf)), spots));
  return group;
}

// Grass tufts: three thin blades
export function grass(spots) {
  const blade = new THREE.ConeGeometry(0.03, 0.22, 3);
  blade.translate(0, 0.11, 0);
  const parts = [];
  for (const s of spots)
    for (const [dx, dz, t] of [[0, 0, 0], [0.05, 0.03, 0.4], [-0.04, 0.04, -0.3]]) parts.push({ x: s.x + dx, y: s.y, z: s.z + dz, size: s.size, turn: t, color: 0x6cbf55 });
  const bladeMaterial = flat(0xffffff);
  sway(bladeMaterial, 0.35, 0); // (the tips sway in the wind)
  const mesh = instanced(blade, bladeMaterial, parts);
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

// ----- The real models -----
// (each kind: a few models, how tall each is made, and which of its parts are
// leaves: those take the island's colours)
const kinds = {
  tree: [["tree_round.glb", 2.5], ["tree_soft.glb", 2.3]],
  pine: [["pine_soft.glb", 2.2]],
  bush: [["bush_round.glb", 0.75], ["bush_large.glb", 0.85], ["bush_flowers.glb", 0.8]],
  rock: [["rock_smooth.glb", 0.45], ["rock_moss.glb", 0.55], ["rocks_group.glb", 0.4]],
};
const isLeaf = (m) => /green|leaves/i.test(m.name || "") && !/flower/i.test(m.name || "");
let models = null; // kind → [ [ { geometry, material, leaf } … ] (one list a model) ]
let loading = null;
// quality: "low" (a phone: the trees stay the light ones made in code, for the
// triangle budget; pines, bushes and rocks are real, they're light), "medium"
// (the round trees), "high" (a computer: leafy trees too, full of little
// leaves on curving trunks, mixed with the round ones)
const leafy = [["leafy_a.glb", 2.9], ["leafy_b.glb", 3.1]];
const leafyLite = [["leafy_a_lite.glb", 2.9], ["leafy_b_lite.glb", 3.1]];
export function loadNature(base, quality) {
  if (loading) return loading;
  const low = quality === "low" || quality === true;
  // (only the leafy trees, little leaves in clusters; the round blob ones are left out. Phones: the
  // same trees made lighter (a simpler trunk, fewer leaf cards, smaller pictures: about a third))
  kinds.tree = low ? leafyLite : leafy;
  const loader = new GLTFLoader();
  const folder = (base || "assets/world/") + "nature/";
  const one = async function ([file, tall]) {
    const got = await loader.loadAsync(folder + file);
    got.scene.updateMatrixWorld(true);
    const parts = [];
    got.scene.traverse(function (o) {
      if (!o.isMesh) return;
      let g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const material = o.material.clone();
      const leaf = isLeaf(material);
      // (leaves with a picture: the picture made grey and bright, so each tree's own colour shows true)
      if (leaf && material.map && material.map.image) {
        material.map = greyLeaves(material.map);
        material.side = THREE.DoubleSide; // (leaf cards: seen from both sides, a full crown)
        material.alphaTest = 0.3;
      }
      // (leaves: soft and round, not faceted: shared corners, smooth light)
      if (leaf && !material.map) {
        g.deleteAttribute("normal");
        g = mergeVertices(g, 1e-4);
        g.computeVertexNormals();
        material.flatShading = false;
      }
      if (leaf) material.color.set(0xffffff); // (the colour comes from each tree)
      if (material.map) material.alphaTest = Math.max(material.alphaTest || 0, 0.4);
      parts.push({ geometry: g, material, leaf });
    });
    // (the right height, standing on the ground, in the middle)
    const box = new THREE.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox);
    }
    const k = tall / Math.max(0.0001, box.max.y - box.min.y);
    const mid = box.getCenter(new THREE.Vector3());
    for (const p of parts) {
      p.geometry.translate(-mid.x, -box.min.y, -mid.z);
      p.geometry.scale(k, k, k);
      p.geometry.computeBoundingSphere();
      // (leaves sway in the wind, more at the top; the trunk stays still; leaves without a picture: a pattern of little leaves)
      if (p.leaf) sway(p.material, 0.03, tall * 0.3);
      if (p.leaf && !p.material.map) leafPattern(p.material, 9);
    }
    return parts;
  };
  loading = (async function () {
    // (all at once: quicker to open)
    const wanted = Object.entries(kinds).filter(([kind]) => !(low && kind === "pine"));
    const got = await Promise.all(wanted.map(([, list]) => Promise.all(list.map(one))));
    const out = {};
    wanted.forEach(([kind], n) => (out[kind] = got[n]));
    models = out;
    return true;
  })().catch(function () {
    models = null; // (no models: the ones made in code)
    return false;
  });
  return loading;
}
const sunny = new THREE.Color(0xe6f57a);
// (leaves drawn as pictures: green ones a sunnier, yellower green, like leaves in the light; blossom
// (pink, lilac) and autumn colours a little richer, not mixed with the yellow, or pink goes grey)
const hsl = { h: 0, s: 0, l: 0 };
function leafColour(hex) {
  const c = new THREE.Color(hex);
  c.getHSL(hsl);
  if (hsl.h > 0.17 && hsl.h < 0.5) return c.lerp(sunny, 0.4);
  return c.offsetHSL(0, 0.12, -0.06);
}
function greyLeaves(tex) {
  try {
    const img = tex.image;
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height;
    const p = c.getContext("2d");
    p.drawImage(img, 0, 0);
    const d = p.getImageData(0, 0, c.width, c.height);
    const px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      const l = Math.min(255, (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) * 2.4 + 70);
      px[i] = px[i + 1] = px[i + 2] = l;
    }
    p.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.flipY = tex.flipY;
    t.wrapS = tex.wrapS;
    t.wrapT = tex.wrapT;
    return t;
  } catch (problem) {
    return tex; // (as it is)
  }
}
// Many of each model, each at its own spot, turn and size; leaves in their colours
function fromModels(kind, spots, colourOf) {
  const group = new THREE.Group();
  const list = models[kind];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const r = seeded(17);
  // (which model each spot gets: the same every time)
  const pick = spots.map((s, n) => Math.floor(((Math.sin(n * 12.9898 + s.x * 78.233 + s.z * 37.719) * 43758.5453) % 1 + 1) % 1 * list.length));
  const colours = spots.map((s) => colourOf(r));
  list.forEach(function (parts, v) {
    const mine = spots.map((s, n) => (pick[n] === v ? n : -1)).filter((n) => n >= 0);
    if (!mine.length) return;
    for (const part of parts) {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
      mine.forEach(function (n, i) {
        const s = spots[n];
        e.set(0, s.turn || 0, 0);
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.size, s.size * (s.tall || 1), s.size));
        mesh.setMatrixAt(i, m);
        // (leaves drawn as little pictures: a sunnier, yellower green, like leaves in the light)
        if (part.leaf) mesh.setColorAt(i, part.material.map ? leafColour(colours[n]) : new THREE.Color(colours[n]));
      });
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  });
  return group;
}
// (look.far: the big world's trees far off: the simple ones made in code, a lot lighter)
const farLook = (look) => Object.assign({}, look, { low: true });
// A potted shrub (it used to be a pointed cone in a pot): a round terracotta
// pot with a rim and soil, a soft round bush in it (the real model, or made
// in code). About 0.7 tiles across and 1 tall
export function pottedShrub() {
  const group = new THREE.Group();
  const clay = new THREE.MeshStandardMaterial({ color: 0xc8714a, roughness: 0.8 });
  const pot = new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0.27, 0.36), new THREE.Vector2(0.27, 0.36), new THREE.Vector2(0.31, 0.38), new THREE.Vector2(0.31, 0.46), new THREE.Vector2(0.26, 0.46)], 18);
  const potMesh = new THREE.Mesh(pot, clay);
  potMesh.castShadow = potMesh.receiveShadow = true;
  group.add(potMesh);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18).rotateX(-Math.PI / 2).translate(0, 0.44, 0), new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 1 }));
  group.add(soil);
  const parts = natureParts("bush", 0);
  if (parts) {
    // (the bush's own model, sized to sit in the pot)
    const box = new THREE.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox);
    }
    const k = 0.62 / Math.max(box.max.x - box.min.x, box.max.z - box.min.z, 0.01);
    for (const p of parts) {
      const m = new THREE.Mesh(p.geometry, p.material);
      m.scale.setScalar(k);
      m.position.y = 0.4;
      m.castShadow = true;
      group.add(m);
    }
  } else {
    const leaves = soft(0x5cae5a);
    leafPattern(leaves, 9);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 2), leaves);
    ball.position.y = 0.7;
    ball.castShadow = true;
    group.add(ball);
  }
  return group;
}
// One nature model's parts ([{ geometry, material, leaf }]: kind "bush", "tree"…; n: which), or null (none loaded)
export function natureParts(kind, n) {
  const list = models && models[kind];
  return list && list.length ? list[(n || 0) % list.length] : null;
}
// (each tree's colour: some in blossom, pink or lilac; the others green, a little different each)
const treeColour = (look) =>
  function (r) {
    const crowns = (look && look.crowns) || greens;
    const blossoms = look && look.blossoms;
    const list = blossoms && r() < 0.3 ? blossoms : crowns;
    return list[Math.floor(r() * list.length)];
  };
export function trees(spots, look) {
  if (!models || !models.tree) return codeTrees(spots, look && look.far ? farLook(look) : look);
  // (far off: a picture of the same leafy tree, on two crossed cards: 8 triangles, not thousands)
  if (look && look.far) return cards ? cardTrees(spots, look) : codeTrees(spots, farLook(look));
  return fromModels("tree", spots, treeColour(look));
}
// ----- Far-off trees: pictures of the leafy trees (made once for each 3D
// view, with its own renderer): the leaves (tinted each tree's colour, like
// the real ones) and the trunk, each on two cards crossed like an X, lit
// like the ground (so they darken at night with everything else)
let cards = null; // { renderer, list: [{ leaves, trunk (pictures), half, tall }] }
export function prepareTreeCards(renderer) {
  if (!models || !models.tree || (cards && cards.renderer === renderer)) return;
  if (cards) for (const c of cards.list) (c.leaves.dispose(), c.trunk.dispose());
  const list = [];
  for (const parts of models.tree) {
    const box = new THREE.Box3();
    for (const p of parts) box.union(p.geometry.boundingBox || (p.geometry.computeBoundingBox(), p.geometry.boundingBox));
    const tall = box.max.y;
    const half = Math.max(box.max.x, -box.min.x, box.max.z, -box.min.z, tall / 4);
    const picture = function (leaves) {
      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 0.9));
      const sun = new THREE.DirectionalLight(0xffffff, 0.55);
      sun.position.set(1, 2, 3);
      scene.add(sun);
      for (const p of parts) if (Boolean(p.leaf) === leaves) scene.add(new THREE.Mesh(p.geometry, p.material));
      const camera = new THREE.OrthographicCamera(-half, half, tall, 0, -20, 20);
      camera.position.set(0, 0, 10);
      const target = new THREE.WebGLRenderTarget(256, Math.round((256 * tall) / (half * 2)), { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const was = renderer.getRenderTarget();
      const clear = renderer.getClearColor(new THREE.Color());
      const alpha = renderer.getClearAlpha();
      renderer.setRenderTarget(target);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(was);
      renderer.setClearColor(clear, alpha);
      return target;
    };
    list.push({ leaves: picture(true), trunk: picture(false), half, tall });
  }
  cards = { renderer, list };
}
function cardTrees(spots, look) {
  const group = new THREE.Group();
  const colour = treeColour(look);
  const r = seeded(17);
  const colours = spots.map(() => leafColour(colour(r)));
  cards.list.forEach(function (c, v) {
    const mine = spots.map((s, n) => (n % cards.list.length === v ? n : -1)).filter((n) => n >= 0);
    if (!mine.length) return;
    const a = new THREE.PlaneGeometry(c.half * 2, c.tall);
    a.translate(0, c.tall / 2, 0);
    const b = a.clone().rotateY(Math.PI / 2);
    const geometry = mergeGeometries([a, b]);
    // (lit as if facing up, like the ground: day and night, never glowing)
    const normals = geometry.attributes.normal;
    for (let k = 0; k < normals.count; k++) normals.setXYZ(k, 0, 1, 0);
    for (const [target, tinted] of [[c.trunk, false], [c.leaves, true]]) {
      const material = new THREE.MeshLambertMaterial({ map: target.texture, alphaTest: 0.45, side: THREE.DoubleSide });
      const mesh = new THREE.InstancedMesh(geometry, material, mine.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      mine.forEach(function (n, i) {
        const s = spots[n];
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.turn || 0);
        m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.size, s.size, s.size));
        mesh.setMatrixAt(i, m);
        if (tinted) mesh.setColorAt(i, colours[n]);
      });
      mesh.castShadow = false;
      group.add(mesh);
    }
  });
  return group;
}
export function pines(spots, look) {
  if (!models || !models.pine || (look && look.far)) return codePines(spots, look && look.far ? farLook(look) : look);
  const needles = (look && look.pine) || 0x3f9d6a;
  return fromModels("pine", spots, () => needles);
}
export function bushes(spots, look) {
  if (!models || !models.bush) return codeBushes(spots, look);
  const leaves = (look && look.crowns) || greens;
  // (far off: the real bushes too, only the two lightest (180 and 310 triangles); no blobs)
  if (look && look.far && !models.bushFar) models.bushFar = models.bush.slice(0, 2);
  return fromModels(look && look.far ? "bushFar" : "bush", spots, (r) => leaves[Math.floor(r() * leaves.length)]);
}
export function rocks(spots, look) {
  if (!models || (look && look.far)) return codeRocks(spots);
  return fromModels("rock", spots, () => 0xffffff);
}
