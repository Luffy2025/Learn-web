// Sunrise World: nature: real models (Sunrise's own, made in Blender:
// assets/world/sunrise/, docs/BLENDER.md; and CC0: Quaternius, Isa Lousberg;
// assets/world/nature/, CREDITS.txt) for trees, pines, bushes and rocks,
// several of each, their leaves in the island's colours (blossom, autumn,
// snow); and made in code: flowers, grass, the dock's wood, and stand-ins
// if the models can't load. (WORLD-PLAN sections 6 and 44)
// Lots of the same thing are drawn as one (instancing), so a forest is fast.
// (docs/WORLD-PLAN.md section 6: route 3, made in code)

import { seeded } from "../util/random.js";
import { spotRandom } from "../physics/shapes.js";
import { THREE, sway, leafy as leafPattern, bothSidesLit, floating, flowing } from "./engine3d.js";
import { GLTFLoader } from "../../vendor/three/GLTFLoader.js";
import { mergeVertices, mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";

const greens = [0x6cc35a, 0x7fd068, 0x5cb455, 0x8fd672];
const grassGreens = [0x6cbf55, 0x74c65c, 0x62b450, 0x7acb60];
const forestGreens = [0x4f9a4a, 0x5aa552, 0x60ab4f];

// (a spot's own random numbers, from where it is: a thing's model and colour
// never change when other things near it come or go, or as it changes from a
// picture far off to the real model close up)
// (a spot's own random numbers: physics/shapes.js, so its collision is the model drawn there)
const ownRandom = (s) => spotRandom(s.x, s.z);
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
  if (spots.length && spots[0].fade !== undefined) mesh.userData.fades = spots.map((s) => s.fade); // (growing in by distance: engine3d.js growIn)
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
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: pick[Math.floor(r() * pick.length)], fade: s.fade });
  }
  const leaves = soft(0xffffff);
  if (!far) sway(leaves, 0.05, -0.6); // (the crowns sway a little)
  leafPattern(leaves, 11); // (little leaves in clusters, not smooth balls)
  group.add(instanced(crown, leaves, parts));
  if (far) return group;
  // a few apples or blossoms
  const dots = [];
  for (const s of spots.filter((_, n) => n % 2 === 0))
    for (let n = 0; n < 3; n++) dots.push({ x: s.x + (r() - 0.5) * 0.8 * s.size, y: s.y + (1.0 + r() * 0.5) * s.size, z: s.z + (r() - 0.5) * 0.8 * s.size + 0.3 * s.size, size: 0.07 * s.size, color: r() > 0.5 ? 0xff8787 : 0xfff3bf, fade: s.fade });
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
    (far ? [[0.55, 0.62, 0.95], [1.1, 0.42, 0.75]] : [[0.55, 0.62, 0.7], [0.95, 0.5, 0.6], [1.3, 0.36, 0.5]]).forEach(([y, w, h]) => parts.push({ x: s.x, y: s.y + y * s.size, z: s.z, size: s.size * w, tall: h / w, color: needles, turn: y, fade: s.fade }));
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
      parts.push({ x: s.x + dx * s.size, y: s.y + dy * s.size, z: s.z + dz * s.size, size: s.size * k, turn: r() * 6, color: leaves[Math.floor(r() * leaves.length)], fade: s.fade });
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
      dots.push({ x: s.x + Math.sin(a) * 0.3 * s.size, y: s.y + up * s.size + 0.18 * s.size, z: s.z + Math.cos(a) * 0.3 * s.size, size: s.size * (0.1 + r() * 0.04), color: colour, fade: s.fade });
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
  // (the real ones, made in Blender: daisies, tulips, lavender, hydrangeas)
  // (no shadows: there are hundreds, and they're small)
  if (models && models.flower) return fromModels("flower", spots, () => 0xffffff, false);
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

// The far-off grass: the same colours as the near tufts, one cheap model (view.js draws it bigger and fewer)
export function grassFar(spots, look) {
  const greens = (look && look.tufts) || grassGreens;
  if (!models || !models.grassFar) return new THREE.Group();
  return fromModels("grassFar", spots, (r) => greens[Math.floor(r() * greens.length)], false);
}
// Grass tufts: three thin blades
export function grass(spots, look) {
  // (the real tufts, made in Blender: soft curved blades; no shadows, there are thousands. A theme can give its own greens)
  const greens = (look && look.tufts) || grassGreens;
  if (models && models.grass) return fromModels("grass", spots, (r) => greens[Math.floor(r() * greens.length)], false);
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
// (Sunrise's own models, made in Blender (tools/blender, docs/BLENDER.md), in
// assets/world/sunrise/. Their addresses get this file's version, ?v=… from
// hello.html: the offline helper keeps a saved copy of a file for good, so a
// rebuilt model needs a new address, like the code)
const modelVersion = new URL(import.meta.url).search;
const ours = (file) => "../sunrise/" + file + modelVersion;
/** @typedef {[string, number, number?, { green?: boolean, across?: boolean, sink?: number }?]} ModelItem (a model: its file, how tall it's drawn, how often (1 if not given), green: never in blossom colours, across: the number is how wide, not how tall (flat things: lily pads), sink: how much of its own height (m) goes into the ground (a boulder's buried foot)) */
/** @type {Record<string, ModelItem[]>} (a kind's models) */
const kinds = {
  tree: [["tree_round.glb", 2.5], ["tree_soft.glb", 2.3]],
  pine: [[ours("pine_tall.glb"), 2.4], [ours("pine_full.glb"), 2.0], [ours("pine_story.glb"), 5.5, 0]], // (pine_story: Lantern Cove's soft tiered pine, only by name)
  // (lush painted bushes made in Blender: two leafy, one with hydrangea heads, one with blossoms)
  bush: [[ours("bush_leafy.glb"), 0.78], [ours("bush_leafy_wide.glb"), 0.74], [ours("bush_hydrangea.glb"), 0.95], [ours("bush_blossom.glb"), 0.8]],
  // (Sunrise's own rocks, made in Blender (tools/blender/models/rocks.py): boulders, mossy ones, a slab,
  // a cluster, pebbles, a layered crag, now and then a cairn; their own stone grey and moss green)
  rock: [
    [ours("rock_boulder.glb"), 0.45], [ours("rock_boulder_round.glb"), 0.42], [ours("rock_mossy.glb"), 0.52], [ours("rock_slab.glb"), 0.18, 0.6],
    [ours("rock_cluster.glb"), 0.5, 0.8], [ours("rock_pebbles.glb"), 0.08, 0.5], [ours("rock_crag.glb"), 0.6, 0.5], [ours("rock_cairn.glb"), 0.55, 0.2],
    // (Lantern Cove's soft warm boulders with light moss caps (tools/blender/models/cove_falls.py, section 08): only by
    // name; drawn their own size, their bottom 10 cm in the ground)
    [ours("rock_cove_big.glb"), 0.91, 0, { sink: 0.1 }], [ours("rock_cove_mid.glb"), 0.59, 0, { sink: 0.1 }], [ours("rock_cove_small.glb"), 0.35, 0, { sink: 0.1 }],
  ],
  flower: [[ours("flower_daisy.glb"), 0.3], [ours("flower_tulip.glb"), 0.34], [ours("flower_tulip_yellow.glb"), 0.34], [ours("flower_lavender.glb"), 0.38], [ours("flower_hydrangea.glb"), 0.3]],
  // (soft meadow grass, My Land redesign Part 1 (tools/blender/models/meadow.py): low dense clumps,
  // wider flat ones, and now and then longer grass (by rocks, trees and fences the game picks it))
  grass: [[ours("meadow_tuft.glb"), 0.14], [ours("meadow_tuft_wide.glb"), 0.11, 0.8], [ours("meadow_tuft_tall.glb"), 0.36, 0.08]],
  // (the far-off grass (docs/ASSET_GUIDELINES.md section 9): five wide blades, 15 triangles, drawn bigger and fewer far off)
  grassFar: [[ours("meadow_tuft_far.glb"), 0.14]],
  fern: [[ours("fern.glb"), 0.42]],
  mushrooms: [[ours("mushrooms.glb"), 0.28]],
  // (fallen wood: logs (mossy, hollow), a fallen branch, a pile of cut logs; stumps (with roots, broken off))
  log: [[ours("log.glb"), 0.42], [ours("log_mossy.glb"), 0.45], [ours("log_hollow.glb"), 0.47, 0.7], [ours("branch_fallen.glb"), 0.24, 0.8], [ours("log_pile.glb"), 0.44, 0.4]],
  stump: [[ours("stump.glb"), 0.43], [ours("stump_roots.glb"), 0.5], [ours("stump_broken.glb"), 0.58, 0.8]],
  reeds: [[ours("reeds.glb"), 1.1], [ours("reeds_dune.glb"), 0.5, 0]], // (reeds_dune: Lantern Cove's beach grass (tools/blender/models/coastal_grass.py), only by name)
  // (garden plants for flower beds, My Land redesign Part 1 stage 5 (tools/blender/models/garden_plants.py):
  // their leaves take the land's greens, their flowers keep the palette's own colours)
  // (the pond, My Land redesign Part 1 stage 6 (tools/blender/models/pond.py): lily pads lying on the
  // water (sized by how wide), now and then with water lilies; a small rock waterfall)
  lily: [[ours("pond_lilies.glb"), 1.2, 1, { across: true }], [ours("pond_lilies_flowering.glb"), 1.1, 0.7, { across: true }]],
  waterfall: [[ours("pond_waterfall.glb"), 2.0], [ours("pond_waterfall_cove.glb"), 1.76, 0], [ours("falls_column_cove.glb"), 7.118, 0, { sink: 0.061 }]], // (about 2 m: taller than you, a real little fall; Lantern Cove's Lily Falls (cove_falls.py): only by name, its own size, the pond's surface 0.3 m up it; V4's 7 m column (cove_cliff.py): its own size)
  plant: [[ours("plant_lavender.glb"), 0.5], [ours("plant_rose.glb"), 0.58], [ours("plant_grass.glb"), 0.77], [ours("plant_daisy.glb"), 0.36], [ours("plant_groundcover.glb"), 0.06], [ours("plant_foxglove.glb"), 0.82]],
};
// How a kind moves and looks: sway = [how much, from what height] for all its
// parts (a flower nods, petals and all); pattern: how fine the little leaves
// drawn on leaves without a picture are (9 if not given), or false for none
// (blades and fronds are leaves already). The rest: only leaves sway, a little.
// (Pines' needles are pictures on cards, like the leafy trees: no pattern)
const feel = {
  // (pines: hundreds of them, with a thousand needle cards each: drawn as solid
  // cut-outs, not blended see-through, which is much cheaper and sorts right)
  pine: { cutout: true },
  bush: { cutout: true },
  tree: { cutout: true }, // (Sunrise's own trees: their leaf cards come blended, from Blender)
  flower: { sway: [0.25, 0] },
  grass: { sway: [0.35, 0], pattern: false },
  grassFar: { sway: [0.35, 0], pattern: false },
  fern: { sway: [0.1, 0.05], pattern: false },
  reeds: { sway: [0.12, 0.1], pattern: false },
  plant: { cutout: true, sway: [0.1, 0.05], pattern: false, up: true },
  lily: { cutout: true, pattern: false, up: true, float: true },
  waterfall: { pattern: false },
};
const isLeaf = (m) => /green|leaves/i.test(m.name || "") && !/flower/i.test(m.name || "");
let models = null; // kind → [ [ { geometry, material, leaf, own } … ] (one list a model) ]
// Each model's name, from its file ("tree_willow.glb" → "willow"; a phone's
// lighter "tree_oak_lite.glb" → "oak" too): a thing put down as one model
// (nature.tree@willow) is that model on every device, or a similar one
const nameOfModel = (file) => file.replace(/\?.*$/, "").replace(/^.*\//, "").replace(/\.glb$/, "").replace(/_lite$/, "").replace(/^(tree|rock|bush|flower|log|stump|pine|plant|pond)_/, "");
/** @type {Record<string, string[]>} */
let modelNames = {};
// How many triangles one of a kind is drawn with, on average over its models (as loaded;
// null before they are): for sharing out a budget, like the grass and flowers' (view.js)
// (only: just these of its models, by number)
export function modelTriangles(kind, only) {
  if (!models || !models[kind] || !models[kind].length) return null;
  const w = weights[kind] || [];
  let total = 0;
  let weight = 0;
  models[kind].forEach(function (parts, i) {
    if (only && !only.includes(i)) return;
    const wi = w[i] ?? 1;
    total += parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count : p.geometry.attributes.position.count) / 3, 0) * wi;
    weight += wi;
  });
  return weight ? total / weight : null;
}
// (for tests: the names of a kind's models, as loaded)
export const modelNamesOf = (/** @type {string} */ kind) => (modelNames[kind] || []).slice();
// The models you can put down one by one in Build (name, what it's called)
export const natureVariants = {
  tree: [["garden_round", "Round garden tree"], ["garden_oval", "Oval garden tree"], ["garden_spread", "Spreading garden tree"], ["garden_blossom", "Flowering garden tree"], ["broadleaf", "Broadleaf tree"], ["broadleaf_tall", "Tall broadleaf"], ["oak", "Oak"], ["birch", "Birch"], ["willow", "Willow"], ["blossom", "Cherry blossom"], ["apple", "Apple tree"], ["maple", "Maple"], ["jacaranda", "Jacaranda"], ["ancient", "Ancient tree"], ["snag", "Dead tree"], ["leafy_a", "Leafy tree"], ["leafy_b", "Round leafy tree"]],
  pine: [["tall", "Tall pine"], ["full", "Full pine"]],
  bush: [["leafy", "Leafy bush"], ["leafy_wide", "Wide leafy bush"], ["hydrangea", "Hydrangea bush"], ["blossom", "Blossom bush"]],
  rock: [["boulder", "Boulder"], ["boulder_round", "Round boulder"], ["mossy", "Mossy rock"], ["slab", "Flat stone"], ["cluster", "Rock cluster"], ["pebbles", "Pebbles"], ["crag", "Crag"], ["cairn", "Cairn"]],
  flower: [["daisy", "Daisies"], ["tulip", "Pink tulips"], ["tulip_yellow", "Yellow tulips"], ["lavender", "Lavender"], ["hydrangea", "Hydrangeas"]],
  log: [["log", "Fallen log"], ["mossy", "Mossy log"], ["hollow", "Hollow log"], ["branch_fallen", "Fallen branch"], ["pile", "Log pile"]],
  stump: [["stump", "Tree stump"], ["roots", "Stump with roots"], ["broken", "Broken stump"]],
  lily: [["lilies", "Lily pads"], ["lilies_flowering", "Water lilies"]],
  plant: [["lavender", "Lavender"], ["rose", "Roses"], ["grass", "Ornamental grass"], ["daisy", "Daisies"], ["groundcover", "Ground cover"], ["foxglove", "Foxgloves"]],
};
/** @type {Record<string, number[]>} (kind → how often each of its models is picked) */
let weights = {};
/** @type {Record<string, boolean[]>} (kind → which of its models stay green) */
let greenOnly = {};
let loading = null;
// quality: "low" (a phone: lighter leafy trees, the light pine; bushes, rocks,
// flowers and grass are real, they're light), "medium"
// (the round trees), "high" (a computer: leafy trees too, full of little
// leaves on curving trunks, mixed with the round ones)
// (Sunrise's own tree families, made in Blender (tools/blender/models/trees.py): broadleaf,
// oak, birch, willow, cherry blossom, apple, maple, a huge old tree and a dead trunk, mixed with
// the two CC0 leafy trees; the big old tree and the dead trunk rarely)
// (green: the willow, birch, apple, cherry (its own flowers) and the big old tree stay green, never pink or lilac all over)
const G = { green: true };
/** @type {ModelItem[]} */
const leafy = [
  // (the garden trees, My Land redesign Part 1 (tools/blender/models/garden_trees.py): broad, rounded,
  // mature canopies on short trunks, the most often picked)
  [ours("tree_garden_round.glb"), 3.2, 1.6], [ours("tree_garden_oval.glb"), 3.3, 1.2], [ours("tree_garden_spread.glb"), 3.0, 1.0], [ours("tree_garden_blossom.glb"), 2.9, 0.6, G],
  ["leafy_a.glb", 2.9, 0.5], ["leafy_b.glb", 3.1, 0.5],
  [ours("tree_broadleaf.glb"), 3.1, 0.8], [ours("tree_broadleaf_tall.glb"), 3.6, 0.6], [ours("tree_oak.glb"), 2.9],
  [ours("tree_birch.glb"), 3.4, 0.8, G], [ours("tree_willow.glb"), 2.9, 0.4, G], [ours("tree_blossom.glb"), 2.2, 0.5, G],
  [ours("tree_apple.glb"), 1.9, 0.35, G], [ours("tree_maple.glb"), 1.7, 0.35, G], [ours("tree_ancient.glb"), 5, 0.25, G], [ours("tree_snag.glb"), 1.3, 0.2, G],
  // (the jacaranda (tools/blender/models/jacaranda.py): its own lilac, petals under it; never picked at random
  // (weight 0): only where it's put by name, the Explore world's avenue and Build)
  [ours("tree_jacaranda.glb"), 3.8, 0, G],
  // (Lantern Cove's storybook trees (tools/blender/models/storybook_trees.py; its section 04): crowns of rounded leaf
  // cushions, light on top, forest green under; never picked at random (weight 0): only where they're put by name)
  [ours("tree_story_spread.glb"), 7, 0, G], [ours("tree_story_round.glb"), 5.5, 0, G], [ours("tree_story_tall.glb"), 5.5, 0, G], [ours("tree_story_lean.glb"), 5.5, 0, G],
];
// (phones: lighter copies, fewer leaf cards and smaller pictures)
/** @type {ModelItem[]} */
const leafyLite = [
  [ours("tree_garden_round_lite.glb"), 3.2, 1.6], [ours("tree_garden_oval_lite.glb"), 3.3, 1.2], [ours("tree_garden_spread_lite.glb"), 3.0, 1.0], [ours("tree_garden_blossom_lite.glb"), 2.9, 0.6, G],
  [ours("tree_broadleaf_lite.glb"), 3.1, 0.8], [ours("tree_oak_lite.glb"), 2.9], [ours("tree_birch_lite.glb"), 3.4, 0.8, G], [ours("tree_jacaranda_lite.glb"), 3.8, 0, G],
  [ours("tree_story_spread_lite.glb"), 7, 0, G], [ours("tree_story_round_lite.glb"), 5.5, 0, G], [ours("tree_story_tall_lite.glb"), 5.5, 0, G], [ours("tree_story_lean_lite.glb"), 5.5, 0, G],
  // (the jacaranda only where it's put by name (weight 0). Seven trees picked on phones, not eleven: every kind of tree is more to draw in every piece. A tree put down as
  // one they don't have (a leafy tree, a cherry, an apple…) shows as one of these. No dead trunk either)
];
export function loadNature(base, quality) {
  if (loading) return loading;
  const low = quality === "low" || quality === true;
  // (only the leafy trees, little leaves in clusters; the round blob ones are left out. Phones: the
  // same trees made lighter (a simpler trunk, fewer leaf cards, smaller pictures: about a third))
  kinds.tree = low ? leafyLite : leafy;
  if (low) kinds.pine = [[ours("pine_lite.glb"), 2.2], [ours("pine_story_lite.glb"), 5.5, 0]]; // (about 100 triangles, not 600)
  // (phones: three of the rocks, not eight: each kind of rock is another thing to draw in every piece)
  if (low) kinds.rock = kinds.rock.filter((item) => /rock_(boulder|boulder_round|mossy)\.glb/.test(item[0]));
  if (low) kinds.grass = kinds.grass.filter((item) => !/meadow_tuft_tall/.test(item[0])); // (phones: two kinds of grass, not three: each is another thing to draw)
  if (low) kinds.flower = kinds.flower.filter((item) => /flower_(daisy|tulip|lavender)\.glb/.test(item[0])); // (phones: three kinds of flower, not five)
  lightCards = low; // (phones: far-off trees as pictures of two trees, not seven)
  for (const k of Object.keys(kinds)) modelNames[k] = kinds[k].map((item) => nameOfModel(item[0]));
  const loader = new GLTFLoader();
  const folder = (base || "assets/world/") + "nature/";
  const one = async function (/** @type {ModelItem} */ [file, tall, , extra], /** @type {string} */ kind) {
    const how = feel[kind] || {};
    const got = await loader.loadAsync(folder + file);
    got.scene.updateMatrixWorld(true);
    const parts = [];
    got.scene.traverse(function (o) {
      if (!o.isMesh) return;
      if (/^COL_/.test(o.name)) return; // (its built-in collision: never drawn (physics/trunks.js has it: tools/collide.mjs))
      let g = o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const material = o.material.clone();
      const leaf = isLeaf(material);
      // (leaves that keep their own painted colours ("leaves_own": the red maple): not greyed, not coloured)
      const own = leaf && /own/i.test(material.name || "");
      // (leaves with a picture: the picture made grey and bright, so each tree's own colour shows true)
      if (leaf && material.map && material.map.image) {
        if (!own) material.map = greyLeaves(material.map);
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
      // (the colour comes from each tree; a bush's dark middle ("leaves_shade"): its colour, in shade)
      if (leaf && !own) material.color.set(/shade/i.test(material.name || "") ? 0x8c9488 : 0xffffff);
      if (material.map) material.alphaTest = Math.max(material.alphaTest || 0, 0.4);
      if (material.map && how.cutout) {
        material.transparent = false;
        material.depthWrite = true;
      }
      // (lit like the ground they grow in: small standing cards lit from the side go
      // dark under a low sun and a weak sky light, and a bed of them looks muddy)
      if (how.up && g.getAttribute("normal")) {
        const nrm = g.getAttribute("normal");
        for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
        bothSidesLit(material);
      }
      // (water: see-through, blended, and the falling water flows down)
      // (Lantern Cove's falls: cove_fall_water and cove_fall_foam)
      if (/^water|^cove_fall_/i.test(material.name || "")) {
        const falling = /^water_fall|fall_water/i.test(material.name);
        material.transparent = true;
        material.depthWrite = false;
        material.alphaTest = 0;
        material.opacity = falling ? 0.85 : 0.75;
        if (falling && material.map) {
          material.map.wrapS = material.map.wrapT = THREE.RepeatWrapping;
          flowing(material);
        }
      }
      if (how.float) floating(material); // (lying on the water: rising and falling with its waves)
      parts.push({ geometry: g, material, leaf, own });
    });
    // (the right height, standing on the ground, in the middle)
    const box = new THREE.Box3();
    for (const p of parts) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox);
    }
    const k = extra && extra.across ? tall / Math.max(0.0001, box.max.x - box.min.x, box.max.z - box.min.z) : tall / Math.max(0.0001, box.max.y - box.min.y);
    const mid = box.getCenter(new THREE.Vector3());
    for (const p of parts) {
      p.geometry.translate(-mid.x, -box.min.y, -mid.z);
      p.geometry.scale(k, k, k);
      if (extra && extra.sink) p.geometry.translate(0, -extra.sink * k, 0); // (its foot in the ground)
      p.geometry.computeBoundingSphere();
      // (leaves sway in the wind, more at the top; the trunk stays still; leaves without a picture: a pattern of little leaves)
      if (how.sway) sway(p.material, how.sway[0], how.sway[1] * tall);
      else if (p.leaf || /bloom/i.test(p.material.name || "")) sway(p.material, 0.03, tall * 0.3); // (a tree's blossom too)
      if (p.leaf && !p.material.map && how.pattern !== false) leafPattern(p.material, how.pattern || 9);
    }
    return parts;
  };
  loading = (async function () {
    // (all at once: quicker to open)
    const wanted = Object.entries(kinds);
    const got = await Promise.all(wanted.map(([kind, list]) => Promise.all(list.map((item) => one(item, kind)))));
    const out = {};
    wanted.forEach(([kind], n) => (out[kind] = got[n]));
    weights = Object.fromEntries(wanted.map(([kind, list]) => [kind, list.map((item) => item[2] ?? 1)]));
    greenOnly = Object.fromEntries(wanted.map(([kind, list]) => [kind, list.map((item) => Boolean(item[3] && item[3].green))]));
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
const leafColours = new Map(); // (worked out once a colour)
function leafColour(hex) {
  const known = leafColours.get(hex);
  if (known) return known;
  const made = leafColourOf(hex);
  leafColours.set(hex, made);
  return made;
}
function leafColourOf(hex) {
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
// Which model each spot gets: the same every time (from where it is), the
// kind's models picked as often as their weights say; or the one it asks for
// (s.v: a patch of one kind of flower)
// (phones load fewer models: one put down by name that a phone doesn't have shows
// as the nearest one it does, not a random one: a cherry tree still flowers)
const standIns = {
  tree: { blossom: "garden_blossom", apple: "garden_blossom", maple: "garden_round", willow: "garden_spread", ancient: "oak", snag: "birch", leafy_a: "garden_round", leafy_b: "garden_oval", broadleaf_tall: "broadleaf" },
  flower: { tulip_yellow: "tulip", hydrangea: "lavender" },
  rock: { slab: "boulder", cluster: "boulder", pebbles: "boulder_round", crag: "mossy", cairn: "boulder" },
};
// Which model of a kind is drawn at a spot (its name; this device's: a phone's lighter set, its stand-ins), so its
// collision is that model's (render/view.js → physics/shapes.js natureShapes). null before the models are loaded
export function drawnVariant(kind, spot) {
  if (!models || !models[kind]) return null;
  return (modelNames[kind] || [])[pickModels(kind, [spot])[0]] ?? null;
}
function pickModels(kind, spots) {
  const w = weights[kind] || [];
  const count = (models && models[kind] ? models[kind].length : w.length) || 1;
  const total = w.reduce((a, b) => a + b, 0);
  const names = modelNames[kind] || [];
  return spots.map(function (s) {
    if (typeof s.v === "string") {
      const named = names.indexOf(s.v);
      if (named >= 0) return named;
      const stand = names.indexOf((standIns[kind] || {})[s.v]);
      if (stand >= 0) return stand;
    }
    if (Number.isInteger(s.v)) return s.v % count;
    const u = ownRandom(s)();
    if (!total) return Math.floor(u * count);
    let left = u * total;
    for (let i = 0; i < w.length; i++) if ((left -= w[i]) < 0) return i;
    return w.length - 1;
  });
}
// Many of each model, each at its own spot, turn and size; leaves in their colours
// (blooms: the colours a flowering bush's flowers can be (the island's), or none)
// (tints: { material name: colour }: those parts of every copy multiplied by it (Lantern Cove's warm stone))
function fromModels(kind, spots, colourOf, shadows = true, blooms = null, tints = null) {
  const group = new THREE.Group();
  const list = models[kind];
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();
  // (each spot's model, its own random numbers and where it stands: worked out once and kept on it, so the
  // grass round you, redrawn every few metres as you walk (view.js), costs little: the same answers each time)
  const pick = pickModels(kind, spots);
  const owns = spots.map((s) => {
    const kept = s._own || (s._own = (() => {
      const r = ownRandom(s);
      return [r(), r(), r(), r(), r(), r()];
    })());
    let k = 1; // (the first number chose its model)
    return () => (k < kept.length ? kept[k++] : 0.5);
  });
  const colours = spots.map((s, n) => colourOf(owns[n], pick[n]));
  const bloomColours = blooms ? spots.map((s, n) => blooms[Math.floor(owns[n]() * blooms.length)]) : null;
  const placed = spots.map(function (s) {
    if (s._at && s._at.x === s.x && s._at.z === s.z && s._at.y === s.y && s._at.size === s.size && s._at.turn === s.turn && s._at.tall === s.tall) return s._at.m;
    e.set(0, s.turn || 0, 0);
    q.setFromEuler(e);
    m.compose(at.set(s.x, s.y, s.z), q, scale.set(s.size, s.size * (s.tall || 1), s.size));
    const out = m.toArray(new Float32Array(16));
    s._at = { x: s.x, z: s.z, y: s.y, size: s.size, turn: s.turn, tall: s.tall, m: out };
    return out;
  });
  const byModel = list.map(() => /** @type {number[]} */ ([]));
  pick.forEach((v, n) => byModel[v] && byModel[v].push(n));
  const colour = new THREE.Color();
  list.forEach(function (parts, v) {
    const mine = byModel[v];
    if (!mine.length) return;
    for (const part of parts) {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
      const bloomPart = Boolean(bloomColours && /bloom/.test(part.material.name || ""));
      const tint = tints && tints[part.material.name];
      mine.forEach(function (n, i) {
        mesh.instanceMatrix.array.set(placed[n], i * 16);
        // (leaves drawn as little pictures: a sunnier, yellower green, like leaves in the light)
        // (pines keep their own deep green: no sunny yellow)
        if (part.leaf && !part.own) mesh.setColorAt(i, part.material.map && kind !== "pine" ? leafColour(colours[n]) : colour.set(colours[n]));
        else if (bloomPart) mesh.setColorAt(i, colour.set(/** @type {number[]} */ (bloomColours)[n]));
        else if (tint) mesh.setColorAt(i, colour.set(tint));
      });
      if (spots[mine[0]].fade !== undefined) mesh.userData.fades = mine.map((n) => spots[n].fade); // (growing in by distance: engine3d.js growIn)
      // (moving water casts no shadow: its shadow wouldn't move with it)
      mesh.castShadow = shadows && !/^water|^cove_fall_/i.test(part.material.name || "");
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
      // (leaves and flowers come white, for each bush's own colour: here, a leafy green, pink flowers)
      let material = p.material;
      if (p.leaf || /bloom/.test(material.name || "")) {
        material = material.clone();
        material.color.set(p.leaf ? 0x5cae5a : 0xffb3d1);
      }
      const m = new THREE.Mesh(p.geometry, material);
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
// (each tree's colour: some in blossom, pink or lilac; the others green, a little different each;
// v: which model, some always green (the willow, the birch…))
const treeColour = (look) =>
  function (/** @type {() => number} */ r, /** @type {number} */ v) {
    const crowns = (look && look.crowns) || greens;
    const blossoms = look && look.blossoms;
    // (now and then a tree all in blossom colours; never in the colour presets: there only the flowering trees flower)
    const share = look && look.blossomShare !== undefined ? look.blossomShare : 0.3;
    const pink = Boolean(blossoms) && r() < share && !(greenOnly.tree && greenOnly.tree[v]);
    const list = blossoms && pink ? blossoms : crowns;
    return list[Math.floor(r() * list.length)];
  };
export function trees(spots, look) {
  if (!models || !models.tree) return codeTrees(spots, look && look.far ? farLook(look) : look);
  // (far off: a picture of the same leafy tree, on two crossed cards: 8 triangles, not thousands)
  if (look && look.far) return cards ? cardTrees(spots, look) : codeTrees(spots, farLook(look));
  // (a cherry's flowers: the island's blossom colours; where it has none (autumn, snow), its leaf colours)
  const blooms = (look && (look.blossoms || look.crowns)) || [0xffb7d5, 0xf9a3c6, 0xfff0f6];
  return fromModels("tree", spots, treeColour(look), true, blooms);
}
// ----- Far-off trees: pictures of the leafy trees (made once for each 3D
// view, with its own renderer): the leaves (tinted each tree's colour, like
// the real ones) and the trunk, each on two cards crossed like an X, lit
// like the ground (so they darken at night with everything else)
let cards = null; // { renderer, list: [{ leaves, trunk (pictures), half, tall, own }] }
let lightCards = false; // (phones: only the first two trees' pictures far off, the round and oval garden trees)
// (a little light of their own: standing cards catch less sun than the ground,
// so under a strong sun and a weak sky light (the storybook look) they'd be dark)
const cardGlow = { value: 0 };
const cardMaterials = new Set();
export function setCardGlow(v) {
  cardGlow.value = v;
  for (const m of cardMaterials) m.emissiveIntensity = v;
}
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
    // (own: leaves in their own colours (the maple), not tinted far off either)
    list.push({ leaves: picture(true), trunk: picture(false), half, tall, own: parts.some((p) => p.own) });
  }
  cards = { renderer, list };
}
function cardTrees(spots, look) {
  const group = new THREE.Group();
  const colour = treeColour(look);
  // (the same model and colour each spot has close up, so a tree doesn't change as you come near)
  const pick = pickModels("tree", spots);
  const colours = spots.map(function (s, n) {
    const r = ownRandom(s);
    r();
    return leafColour(colour(r, pick[n]));
  });
  const white = new THREE.Color(0xffffff);
  // (phones: far off, every tree is a picture of one of the first two, the round and the oval garden
  // tree (each picture is two more things to draw): whichever is nearer its shape, colours as close up. A tree in its own colours (the jacaranda) keeps its own picture.
  // So a tall tree stays tall, but on a phone a far tree can change a little as you come near)
  const shapeOf = (c) => c.tall / Math.max(0.01, c.half);
  const nearest = cards.list.map((c, v) => (c.own ? v : cards.list.length < 2 || Math.abs(shapeOf(c) - shapeOf(cards.list[0])) <= Math.abs(shapeOf(c) - shapeOf(cards.list[1])) ? 0 : 1));
  const shown = lightCards ? pick.map((v) => nearest[v] || 0) : pick;
  cards.list.forEach(function (c, v) {
    const mine = spots.map((s, n) => (shown[n] === v ? n : -1)).filter((n) => n >= 0);
    if (!mine.length) return;
    const a = new THREE.PlaneGeometry(c.half * 2, c.tall);
    a.translate(0, c.tall / 2, 0);
    const b = a.clone().rotateY(Math.PI / 2);
    const geometry = mergeGeometries([a, b]);
    // (lit as if facing up, like the ground: day and night, never glowing)
    const normals = geometry.attributes.normal;
    for (let k = 0; k < normals.count; k++) normals.setXYZ(k, 0, 1, 0);
    for (const [target, tinted] of [[c.trunk, false], [c.leaves, true]]) {
      const material = new THREE.MeshLambertMaterial({ map: target.texture, alphaTest: 0.45, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: target.texture, emissiveIntensity: cardGlow.value });
      cardMaterials.add(material);
      const mesh = new THREE.InstancedMesh(geometry, material, mine.length);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      mine.forEach(function (n, i) {
        const s = spots[n];
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.turn || 0);
        m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.size, s.size, s.size));
        mesh.setMatrixAt(i, m);
        if (tinted) mesh.setColorAt(i, c.own ? white : colours[n]);
      });
      if (spots[mine[0]].fade !== undefined) mesh.userData.fades = mine.map((n) => spots[n].fade); // (engine3d.js growIn)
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
// Garden plants (lavender, roses, ornamental grass, daisies, ground cover,
// foxgloves): their leaves in the land's greens, their flowers their own; no
// shadows (beds are full of them)
export function plants(spots, look) {
  if (!models || !models.plant) return new THREE.Group();
  const leaves = (look && (look.tufts || look.crowns)) || greens;
  return fromModels("plant", spots, (r) => leaves[Math.floor(r() * leaves.length)], false);
}
// The soft dark earth under a flower bed: an oval of soil fading into the grass
// at its edges (no hard box), turned and sized with the bed. One draw for all
let soilPicture = null;
function soilFade() {
  if (soilPicture) return soilPicture;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const p = c.getContext("2d");
  // (an alpha map reads its green: white in the middle, fading to black at the edge)
  p.fillStyle = "#000";
  p.fillRect(0, 0, 64, 64);
  const g = p.createRadialGradient(32, 32, 6, 32, 32, 31);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.55, "#e6e6e6");
  g.addColorStop(1, "#000");
  p.fillStyle = g;
  p.fillRect(0, 0, 64, 64);
  soilPicture = new THREE.CanvasTexture(c);
  return soilPicture;
}
// (made once and shared: the shape, and a material for each land's soil colour)
let soilShape = null;
const soilMaterials = new Map();
export function bedSoil(spots, look) {
  const from = (look && look.ground && look.ground.soil) || 0x7d6249;
  if (!soilMaterials.has(from)) {
    // (the land's soil, darker and less orange: rich, freshly dug earth)
    const soil = new THREE.Color(from).lerp(new THREE.Color(0x3f3428), 0.45);
    soilMaterials.set(from, new THREE.MeshLambertMaterial({ color: soil, alphaMap: soilFade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  if (!soilShape) soilShape = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(soilShape, soilMaterials.get(from), spots.length);
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const across = new THREE.Vector3();
  const along = new THREE.Vector3();
  spots.forEach(function (s, i) {
    const k = s.size || 1;
    const c = Math.cos(s.turn || 0);
    const n = Math.sin(s.turn || 0);
    // (on a slope: tipped to lie along the ground (s.ground: its height at a spot), not buried or floating)
    const g = (dx, dz) => {
      const y = s.ground ? s.ground(s.x + dx, s.z + dz) : null;
      return y === null || y === undefined ? s.y : y;
    };
    const sx = (g(c * 1.2 * k, -n * 1.2 * k) - g(-c * 1.2 * k, n * 1.2 * k)) / (2.4 * k);
    const sz = (g(n * 0.7 * k, c * 0.7 * k) - g(-n * 0.7 * k, -c * 0.7 * k)) / (1.4 * k);
    across.set(c, sx, -n);
    along.set(n, sz, c);
    up.crossVectors(along, across).normalize();
    m.makeBasis(across.multiplyScalar(2.9 * k), up, along.multiplyScalar(1.75 * k));
    m.setPosition(s.x, g(0, 0) + 0.02, s.z);
    mesh.setMatrixAt(i, m);
  });
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return mesh;
}
export function bushes(spots, look) {
  if (!models || !models.bush) return codeBushes(spots, look);
  const leaves = (look && look.crowns) || greens;
  // (far off: simple soft balls, like the far pines: the real ones are a hundred
  // see-through leaf cards each, too much for a whole distant countryside)
  if (look && look.far) return codeBushes(spots, look);
  // (flowering bushes: the island's flower colours; soft hydrangea shades if it has none)
  const blooms = (look && look.blooms) || [0xa9c6ff, 0xc3a6f2, 0xffb3d1, 0xfff0f6, 0xffffff];
  return fromModels("bush", spots, (r) => leaves[Math.floor(r() * leaves.length)], true, blooms);
}
// The forest floor (made in Blender): ferns, mushrooms, fallen logs, stumps, and
// reeds by the water. Far off (the big world): too small to see, so nothing
function forestThing(kind, colours, shadows = true) {
  return function (spots, look) {
    if (look && look.far) return new THREE.Group();
    if (!models || !models[kind]) return standIn(kind, spots);
    return fromModels(kind, spots, (r) => colours[Math.floor(r() * colours.length)], shadows);
  };
}
export const ferns = forestThing("fern", forestGreens);
export const mushrooms = forestThing("mushrooms", [0xffffff]);
export const logs = forestThing("log", [0xffffff]);
export const stumps = forestThing("stump", [0xffffff]);
export const reeds = forestThing("reeds", [0x6fae5a, 0x7cb862]);
export const lilies = forestThing("lily", [0xffffff], false); // (no shadows: they rise and fall with the water)
export function waterfalls(spots, look) {
  if (look && look.far) return new THREE.Group();
  if (!models || !models.waterfall) return standIn("waterfall", spots);
  return fromModels("waterfall", spots, () => 0xffffff, true, null, look && look.cove ? coveStone : null); // (its stones as the rocks')
}
// (no models: something simple in their place)
function standIn(kind, spots) {
  if (kind === "fern" || kind === "reeds") return grass(spots.map((s) => Object.assign({}, s, { size: s.size * (kind === "reeds" ? 3 : 1.6) })));
  const g =
    kind === "mushrooms"
      ? new THREE.SphereGeometry(0.12, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.12, 0)
      : kind === "log"
        ? new THREE.CylinderGeometry(0.18, 0.18, 1.5, 10).rotateZ(Math.PI / 2).translate(0, 0.18, 0)
        : new THREE.CylinderGeometry(0.22, 0.28, 0.4, 10).translate(0, 0.2, 0);
  return instanced(g, soft(kind === "mushrooms" ? 0xe2604f : 0x7a5236), spots);
}
// (Lantern Cove (its briefs: "rounded warm-grey stone", section 04; "soft painted stone", section 08): the rocks' grey
// warmed and their moss a softer olive, on its island only; the models themselves unchanged)
const coveStone = { stone: 0xfff1d6, moss: 0xffd27a };
export function rocks(spots, look) {
  if (!models || (look && look.far)) return codeRocks(spots);
  return fromModels("rock", spots, () => 0xffffff, true, null, look && look.cove ? coveStone : null);
}
