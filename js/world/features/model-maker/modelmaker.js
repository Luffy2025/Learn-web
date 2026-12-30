// Sunrise World: Model Maker (docs/WORLD-PLAN.md, phase 6; the big editor: section 42)
//
// A real little 3D editor: build your own things out of shapes (cube,
// sphere, cylinder, cone, torus, pyramid, plane, wedge, capsule, tube,
// rounded box, a shape you draw) and smart parts (a chair seat, a chair
// back, an armrest, a turned leg, a cushion, a pillow, a table top, a
// lampshade, a wheel). Move, turn and size each part with handles (or
// numbers), give it a material (wood, fabric, metal, ceramic, glass,
// stone, plastic, shiny, plain, or one of your drawings), a colour, a
// pattern (gingham, flowers, lace, dots, stripes), roughness and shine.
// Name parts, hide and lock them, copy, mirror, undo. A model can be a
// seat ("Sit on it"). Saved on the server (custom_models, update 32),
// then it's in Build → My models (placed as "custom.<its id>").
//
// A model is data, never code:
//   { v: 1, parts: [{ s: shape, p: [x, y, z] (tiles; y up from the ground),
//     r: [x, y, z] (turns, degrees), k: [width, height, depth], c: "#rrggbb",
//     m: material, d: drawing id (m "drawing"), e: [[x, y], …] (s "ext"),
//     n: its name, h: hidden (in the editor), l: locked, t: pattern,
//     ts: pattern size, ro: roughness 0…1, me: metal 0…1;
//     an edited part (Edit Mode: docs/design/CORE_MODEL_EDIT_MODE_PRD.md): s "mesh", mv: its points, mf: its
//     faces (mesh.js: whole millimetres, base64), ma: its smooth angle (degrees) }],
//     seat: { y } (how high you sit) or null }
//   buildModel(data, pictures) → a Group (pictures: drawing id → image)
//   openModelMaker(host, options) → the editor, on top of the island

import { THREE } from "../../render/engine3d.js";
import { OrbitControls } from "../../../vendor/three/OrbitControls.js";
import { TransformControls } from "../../../vendor/three/TransformControls.js";
import { RoundedBoxGeometry } from "../../../vendor/three/RoundedBoxGeometry.js";
import { mergeGeometries, toCreasedNormals } from "../../../vendor/three/BufferGeometryUtils.js";
import { cottageTextures } from "../../render/cottage.js";
import { decode as decodeMesh, encode as encodeMesh, count as countMesh, whole as wholeMesh, MOST_POINTS, MOST_TRIANGLES } from "./mesh.js";
import { meshOfTriangles } from "./shapes-to-mesh.js";
import { openEditMode } from "./edit-mode.js";

export const MOST_PARTS = 200;
// The shapes ("primitives"), then the smart parts (ready-made pieces of furniture)
export const shapes = [
  { id: "box", name: "Cube", icon: "box" },
  { id: "ball", name: "Sphere", icon: "circle" },
  { id: "cyl", name: "Cylinder", icon: "cylinder" },
  { id: "cone", name: "Cone", icon: "cone" },
  { id: "torus", name: "Torus", icon: "circle-dot" },
  { id: "pyramid", name: "Pyramid", icon: "triangle" },
  { id: "plane", name: "Plane", icon: "square" },
  { id: "wedge", name: "Wedge", icon: "triangle" },
  { id: "capsule", name: "Capsule", icon: "circle" },
  { id: "tube", name: "Tube", icon: "circle-dot" },
  { id: "rbox", name: "Rounded box", icon: "square" },
  { id: "ext", name: "Draw a shape", icon: "pencil" },
  // smart parts
  { id: "seat", name: "Chair seat", icon: "armchair", smart: true, k: [0.6, 0.1, 0.56], c: "#e8c39e", m: "wood" },
  { id: "back", name: "Chair back", icon: "armchair", smart: true, k: [0.6, 0.6, 0.06], c: "#e8c39e", m: "wood" },
  { id: "arm", name: "Armrest", icon: "armchair", smart: true, k: [0.08, 0.36, 0.56], c: "#e8c39e", m: "wood" },
  { id: "leg", name: "Turned leg", icon: "armchair", smart: true, k: [0.09, 0.42, 0.09], c: "#e8c39e", m: "wood" },
  { id: "cushion", name: "Cushion", icon: "armchair", smart: true, k: [0.56, 0.12, 0.52], c: "#f783ac", m: "fabric", t: "gingham" },
  { id: "pillow", name: "Pillow", icon: "armchair", smart: true, k: [0.42, 0.34, 0.14], c: "#ffc9de", m: "fabric", t: "floral" },
  { id: "top", name: "Table top", icon: "box", smart: true, k: [0.9, 0.06, 0.7], c: "#e8c39e", m: "wood" },
  { id: "shade", name: "Lampshade", icon: "cone", smart: true, k: [0.42, 0.32, 0.42], c: "#fff3bf", m: "fabric" },
  { id: "wheel", name: "Wheel", icon: "circle-dot", smart: true, k: [0.5, 0.5, 0.14], c: "#3b2a26", m: "plastic" },
];
export const materials = [
  { id: "wood", name: "Wood" },
  { id: "fabric", name: "Fabric" },
  { id: "metal", name: "Metal" },
  { id: "ceramic", name: "Ceramic" },
  { id: "glass", name: "Glass" },
  { id: "stone", name: "Stone" },
  { id: "plastic", name: "Plastic" },
  { id: "gold", name: "Gold" },
  { id: "marble", name: "Marble" },
  { id: "brick", name: "Brick" },
  { id: "shiny", name: "Shiny" },
  { id: "plain", name: "Plain" },
  { id: "drawing", name: "A drawing" },
];
export const patterns = [
  { id: "", name: "None" },
  { id: "gingham", name: "Gingham" },
  { id: "floral", name: "Flowers" },
  { id: "lace", name: "Lace" },
  { id: "polka", name: "Dots" },
  { id: "stripes", name: "Stripes" },
];
export const categories = [
  { id: "furniture", name: "Furniture" },
  { id: "decoration", name: "Decoration" },
  { id: "building", name: "Building" },
  { id: "nature", name: "Nature" },
  { id: "lights", name: "Lights" },
  { id: "toys", name: "Toys" },
  { id: "other", name: "Other" },
];
export const colours = ["#ffffff", "#fbe9cf", "#ffc9de", "#f783ac", "#ffd43b", "#b2f2bb", "#a5d8ff", "#b197fc", "#e03131", "#ff922b", "#51cf66", "#2b8a3e", "#4dabf7", "#1c3d7a", "#c8925a", "#3b2a26"];
const shapeOf = (id) => shapes.find((s) => s.id === id);
// (a part's name: its own, or its shape's; an edited part (Edit Mode) is a "Mesh")
const nameOfPart = (q) => q.n || (q.s === "mesh" ? "Mesh" : (shapeOf(q.s) || {}).name || "Part");
// (an edited part's shape mirrored left to right: its points' x turned round, each face's corners the other way so it
// still faces out)
const mirrorMesh = (q) => {
  const m = decodeMesh({ mv: q.mv, mf: q.mf });
  return m ? encodeMesh({ points: m.points.map(([x, y, z]) => [-x, y, z]), faces: m.faces.map((f) => f.slice().reverse()) }) : {};
};
// (a new shape's size: most are half a tile each way; some are flatter or taller)
const startSize = (id) => ({ plane: [0.8, 0.03, 0.8], torus: [0.6, 0.18, 0.6], capsule: [0.3, 0.6, 0.3], tube: [0.5, 0.6, 0.5] })[id] || [0.5, 0.5, 0.5];

const part = (s, p, k, c, m, r, more) => Object.assign({ s, p, r: r || [0, 0, 0], k, c: c || "#c8925a", m: m || "plain" }, more || {});
export const templates = [
  {
    id: "cafe",
    name: "Café chair",
    model: {
      v: 1,
      seat: { y: 0.5 },
      parts: [
        part("seat", [0, 0.42, 0], [0.62, 0.08, 0.58], "#f1d3a8", "wood", null, { n: "Seat" }),
        part("cushion", [0, 0.5, 0.02], [0.56, 0.1, 0.52], "#f783ac", "fabric", null, { n: "Seat cushion", t: "gingham" }),
        part("leg", [-0.25, 0.19, -0.22], [0.09, 0.38, 0.09], "#f1d3a8", "wood", null, { n: "Leg back left" }),
        part("leg", [0.25, 0.19, -0.22], [0.09, 0.38, 0.09], "#f1d3a8", "wood", null, { n: "Leg back right" }),
        part("leg", [-0.25, 0.19, 0.22], [0.09, 0.38, 0.09], "#f1d3a8", "wood", null, { n: "Leg front left" }),
        part("leg", [0.25, 0.19, 0.22], [0.09, 0.38, 0.09], "#f1d3a8", "wood", null, { n: "Leg front right" }),
        part("back", [0, 0.8, -0.26], [0.62, 0.64, 0.06], "#f1d3a8", "wood", null, { n: "Backrest" }),
        part("arm", [-0.31, 0.62, 0], [0.08, 0.36, 0.56], "#f1d3a8", "wood", null, { n: "Armrest left" }),
        part("arm", [0.31, 0.62, 0], [0.08, 0.36, 0.56], "#f1d3a8", "wood", null, { n: "Armrest right" }),
        part("pillow", [0.05, 0.74, -0.18], [0.36, 0.3, 0.13], "#fff0f6", "fabric", [-8, 0, 4], { n: "Pillow", t: "floral" }),
      ],
    },
  },
  {
    id: "chair",
    name: "Chair",
    model: {
      v: 1,
      seat: { y: 0.46 },
      parts: [
        part("box", [0, 0.42, 0], [0.62, 0.08, 0.6], "#c8925a", "wood", null, { n: "Seat" }),
        part("box", [-0.25, 0.19, -0.24], [0.07, 0.38, 0.07], "#c8925a", "wood", null, { n: "Leg back left" }),
        part("box", [0.25, 0.19, -0.24], [0.07, 0.38, 0.07], "#c8925a", "wood", null, { n: "Leg back right" }),
        part("box", [-0.25, 0.19, 0.24], [0.07, 0.38, 0.07], "#c8925a", "wood", null, { n: "Leg front left" }),
        part("box", [0.25, 0.19, 0.24], [0.07, 0.38, 0.07], "#c8925a", "wood", null, { n: "Leg front right" }),
        part("box", [0, 0.8, -0.27], [0.62, 0.62, 0.07], "#c8925a", "wood", null, { n: "Backrest" }),
      ],
    },
  },
  {
    id: "table",
    name: "Table",
    model: {
      v: 1,
      seat: null,
      parts: [
        part("top", [0, 0.74, 0], [1.0, 0.08, 0.8], "#c8925a", "wood", null, { n: "Table top" }),
        part("leg", [-0.42, 0.35, -0.32], [0.1, 0.7, 0.1], "#c8925a", "wood", null, { n: "Leg" }),
        part("leg", [0.42, 0.35, -0.32], [0.1, 0.7, 0.1], "#c8925a", "wood", null, { n: "Leg" }),
        part("leg", [-0.42, 0.35, 0.32], [0.1, 0.7, 0.1], "#c8925a", "wood", null, { n: "Leg" }),
        part("leg", [0.42, 0.35, 0.32], [0.1, 0.7, 0.1], "#c8925a", "wood", null, { n: "Leg" }),
      ],
    },
  },
  {
    id: "lamp",
    name: "Lamp",
    model: {
      v: 1,
      seat: null,
      parts: [
        part("cyl", [0, 0.03, 0], [0.36, 0.06, 0.36], "#3b2a26", "metal", null, { n: "Base" }),
        part("cyl", [0, 0.68, 0], [0.06, 1.3, 0.06], "#3b2a26", "metal", null, { n: "Stand" }),
        part("shade", [0, 1.42, 0], [0.5, 0.38, 0.5], "#fff3bf", "fabric", null, { n: "Lampshade" }),
      ],
    },
  },
  {
    id: "sign",
    name: "Sign",
    model: {
      v: 1,
      seat: null,
      parts: [part("box", [0, 0.6, 0], [0.1, 1.2, 0.1], "#c8925a", "wood", null, { n: "Post" }), part("box", [0, 1.15, 0.06], [0.9, 0.5, 0.06], "#ffffff", "plain", null, { n: "Board" })],
    },
  },
  { id: "empty", name: "Start from nothing", model: { v: 1, seat: null, parts: [part("box", [0, 0.25, 0], [0.5, 0.5, 0.5], "#a5d8ff", "plain", null, { n: "Cube" })] } },
];

// ----- Checking a model (from the server, or the editor): always a good one -----
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
const round = (v) => Math.round(v * 1000) / 1000;
export function cleanModel(raw) {
  const m = raw && typeof raw === "object" ? raw : {};
  let meshPoints = 0; // (the edited parts' points and triangles together: within the limits, or the part dropped)
  let meshTriangles = 0;
  const parts = (Array.isArray(m.parts) ? m.parts : []).slice(0, MOST_PARTS).flatMap(function (q) {
    let mesh = null;
    if (q && q.s === "mesh") {
      mesh = decodeMesh({ mv: q.mv, mf: q.mf }); // (only numbers, every one checked; null if anything's wrong)
      if (!mesh) return [];
      const n = countMesh(mesh);
      if (meshPoints + n.points > MOST_POINTS || meshTriangles + n.triangles > MOST_TRIANGLES) return [];
      meshPoints += n.points;
      meshTriangles += n.triangles;
    } else if (!q || !shapeOf(q.s)) return [];
    const three = (a, lo, hi, d) => [0, 1, 2].map((n) => round(num(a && a[n], lo, hi, d[n])));
    const out = {
      s: q.s,
      p: three(q.p, -2, 4, [0, 0.25, 0]),
      r: three(q.r, -360, 360, [0, 0, 0]),
      k: three(q.k, 0.02, 4, [0.5, 0.5, 0.5]),
      c: typeof q.c === "string" && /^#[0-9a-f]{6}$/i.test(q.c) ? q.c.toLowerCase() : "#c8925a",
      m: materials.some((x) => x.id === q.m) ? q.m : "plain",
    };
    if (out.m === "drawing") {
      if (typeof q.d === "string" && /^[\w-]{1,60}$/.test(q.d)) out.d = q.d;
      else out.m = "plain";
    }
    if (mesh) {
      Object.assign(out, encodeMesh(mesh)); // (saved again from what was read: the same, in one form)
      out.ma = round(num(q.ma, 0, 180, 30));
    }
    if (out.s === "ext") {
      const e = (Array.isArray(q.e) ? q.e : []).slice(0, 64).map((pt) => [round(num(pt && pt[0], -0.5, 0.5, 0)), round(num(pt && pt[1], -0.5, 0.5, 0))]);
      if (e.length < 3) return [];
      out.e = e;
    }
    // (the extras: only when they're not the plain default)
    if (typeof q.n === "string" && q.n.trim()) out.n = q.n.trim().slice(0, 30);
    if (q.h === true) out.h = true;
    if (q.l === true) out.l = true;
    if (patterns.some((x) => x.id && x.id === q.t)) out.t = q.t;
    if (out.t && Number.isFinite(Number(q.ts)) && Number(q.ts) !== 1) out.ts = round(num(q.ts, 0.25, 4, 1));
    if (Number.isFinite(Number(q.ro))) out.ro = round(num(q.ro, 0, 1, 0.8));
    if (Number.isFinite(Number(q.me))) out.me = round(num(q.me, 0, 1, 0));
    if (Number.isFinite(Number(q.em)) && Number(q.em) > 0) out.em = round(num(q.em, 0, 1, 0));
    return [out];
  });
  const seat = m.seat && Number.isFinite(Number(m.seat.y)) ? { y: round(num(m.seat.y, 0.05, 2, 0.45)) } : null;
  const out = { v: 1, parts, seat };
  // (what kind of thing it is, and a few tags: for finding it in Build)
  if (categories.some((c) => c.id === m.cat)) out.cat = m.cat;
  const tags = (Array.isArray(m.tags) ? m.tags : [])
    .map((t) => (typeof t === "string" ? t.trim().toLowerCase().replace(/^#/, "") : ""))
    .filter((t) => /^[\p{L}\p{N} _-]{1,16}$/u.test(t));
  if (tags.length) out.tags = [...new Set(tags)].slice(0, 5);
  return out;
}

// ----- The shapes, in 3D (each fits a 1 × 1 × 1 box round its middle) -----
const geometries = {};
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x || 0, y || 0, z || 0);
function smartGeometry(s) {
  if (s === "seat") return new RoundedBoxGeometry(1, 1, 1, 3, 0.18);
  if (s === "top") return new RoundedBoxGeometry(1, 1, 1, 3, 0.25);
  if (s === "rbox") return new RoundedBoxGeometry(1, 1, 1, 4, 0.18);
  if (s === "cushion") {
    const g = new RoundedBoxGeometry(1, 1, 1, 6, 0.45);
    // (puffed up in the middle)
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      p.setY(i, p.getY(i) * (1 + 0.35 * (1 - Math.min(1, (x * x + z * z) * 3))));
    }
    g.computeVertexNormals();
    return g;
  }
  if (s === "pillow") {
    const g = new RoundedBoxGeometry(1, 1, 1, 8, 0.48);
    // (thin at the edges, plump in the middle, corners pulled out a little)
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const edge = Math.min(1, Math.max(Math.abs(x), Math.abs(y)) * 2);
      p.setZ(i, p.getZ(i) * (1 - 0.6 * edge * edge));
      const corner = Math.abs(x) * Math.abs(y) * 4;
      p.setX(i, x * (1 + 0.12 * corner));
      p.setY(i, y * (1 + 0.12 * corner));
    }
    g.computeVertexNormals();
    return g;
  }
  if (s === "leg") {
    // a turned leg: a foot, a bulb, a slim neck, a collar, a top
    const pts = [[0, -0.5], [0.34, -0.5], [0.38, -0.44], [0.26, -0.38], [0.22, -0.2], [0.34, -0.06], [0.4, 0.04], [0.3, 0.14], [0.2, 0.26], [0.32, 0.34], [0.42, 0.4], [0.42, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 20);
  }
  if (s === "back") {
    // a chair back: two posts, a curved top rail, a lower rail, four spindles
    /** @type {THREE.BufferGeometry[]} */
    const parts = [box(0.12, 1, 1, -0.44, 0, 0), box(0.12, 1, 1, 0.44, 0, 0), box(1, 0.1, 1, 0, -0.2, 0)];
    const rail = new THREE.Shape();
    rail.moveTo(-0.5, 0.26);
    rail.quadraticCurveTo(0, 0.46, 0.5, 0.26);
    rail.lineTo(0.5, 0.42);
    rail.quadraticCurveTo(0, 0.62, -0.5, 0.42);
    rail.lineTo(-0.5, 0.26);
    const top = new THREE.ExtrudeGeometry(rail, { depth: 1, bevelEnabled: false });
    top.translate(0, -0.12, -0.5);
    parts.push(top.index ? top.toNonIndexed() : top);
    for (const x of [-0.24, -0.08, 0.08, 0.24]) parts.push(box(0.07, 0.5, 0.8, x, 0.07, 0));
    return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
  }
  if (s === "arm") {
    // an armrest: from the back, along, curling down at the front
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.3, -0.5), new THREE.Vector3(0, 0.46, -0.1), new THREE.Vector3(0, 0.46, 0.28), new THREE.Vector3(0, 0.3, 0.46), new THREE.Vector3(0, -0.5, 0.4)]);
    return new THREE.TubeGeometry(curve, 40, 0.45, 10, false);
  }
  if (s === "shade") return new THREE.CylinderGeometry(0.28, 0.5, 1, 32, 1, true);
  if (s === "wheel") {
    const tyre = new THREE.TorusGeometry(0.4, 0.1, 12, 32);
    const hub = new THREE.CylinderGeometry(0.16, 0.16, 1, 20).rotateX(Math.PI / 2);
    const spokes = [0, 1, 2].map((n) => box(0.06, 0.74, 0.6).rotateZ((n * Math.PI) / 3));
    return mergeGeometries([tyre, hub, ...spokes].map((g) => (g.index ? g.toNonIndexed() : g)));
  }
  return null;
}
export function geometryOf(q) {
  if (q.s === "mesh") return meshGeometry(q);
  if (q.s === "ext") {
    const shape = new THREE.Shape(q.e.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    return g;
  }
  if (geometries[q.s]) return geometries[q.s];
  let g = smartGeometry(q.s);
  if (g) {
    // (whatever it is: fits the 1 × 1 × 1 box exactly, so its size is its size)
    g.computeBoundingBox();
    const b = g.boundingBox;
    const size = b.getSize(new THREE.Vector3());
    const mid = b.getCenter(new THREE.Vector3());
    g.translate(-mid.x, -mid.y, -mid.z);
    g.scale(1 / (size.x || 1), 1 / (size.y || 1), 1 / (size.z || 1));
  } else if (q.s === "box") g = new THREE.BoxGeometry(1, 1, 1);
  else if (q.s === "ball") g = new THREE.SphereGeometry(0.5, 24, 16);
  else if (q.s === "cyl") g = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
  else if (q.s === "cone") g = new THREE.ConeGeometry(0.5, 1, 28);
  else if (q.s === "torus") g = new THREE.TorusGeometry(0.36, 0.14, 16, 36).rotateX(Math.PI / 2).scale(1 / 1, 1 / 0.28, 1 / 1);
  else if (q.s === "pyramid") g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4);
  else if (q.s === "plane") g = new THREE.BoxGeometry(1, 1, 1);
  else if (q.s === "capsule") g = new THREE.CapsuleGeometry(0.25, 0.5, 8, 20).scale(2, 1, 2);
  else if (q.s === "tube") g = new THREE.LatheGeometry([[0.34, -0.5], [0.5, -0.5], [0.5, 0.5], [0.34, 0.5], [0.34, -0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 32);
  else {
    // a wedge: a right-angled triangle, pushed out (a ramp)
    const tri = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(-0.5, 0.5)]);
    g = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
  }
  if (q.s === "torus") {
    g.computeBoundingBox();
    const s = g.boundingBox.getSize(new THREE.Vector3());
    g.scale(1 / s.x, 1 / s.y, 1 / s.z);
  }
  geometries[q.s] = g;
  return g;
}

// An edited part's geometry (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): its faces split into triangles (a face with more
// than three corners laid flat on its own best plane first, then split; a fan if that can't be done), shaded smooth or
// sharp by its angle (Three's creased normals: Blender's "smooth by angle"), its textures laid on each face by the way
// it faces at a steady size (as Unity's ProBuilder: never stretched). Kept by its saved text, the last 64; older ones
// given back (dispose) when pushed out: a placed model still using one has it made again when it's next drawn.
const meshGeometries = new Map();
const MESH_KEEP = 64;
const TEXTURE_SIZE = 0.5; // (metres a texture spans: a 0.5 m cube's face shows it once, as before)
// A mesh's geometry, made fresh (not kept): Edit Mode's, redrawn as you drag, given back by it
export function geometryOfMesh(mesh, angle) {
  const pos = [];
  const uv = [];
  const faceTris = []; // (each face's drawn triangles: corners less two, or fewer where corners lie in a straight line)
  const src = []; // (each drawn corner's point: Edit Mode moves the drawn shape in place while a drag or a slider runs)
  if (mesh)
    for (const f of mesh.faces) {
      const pts = f.map((i) => mesh.points[i]);
      // (the face's direction: Newell's sum, right for any flat or nearly flat polygon)
      const nrm = [0, 0, 0];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        nrm[0] += (a[1] - b[1]) * (a[2] + b[2]);
        nrm[1] += (a[2] - b[2]) * (a[0] + b[0]);
        nrm[2] += (a[0] - b[0]) * (a[1] + b[1]);
      }
      const big = [0, 1, 2].reduce((best, k) => (Math.abs(nrm[k]) > Math.abs(nrm[best]) ? k : best), 0);
      const [ua, va] = big === 0 ? [2, 1] : big === 1 ? [0, 2] : [0, 1]; // (the face laid on the plane it most faces)
      let tris = null;
      if (pts.length === 3) tris = [[0, 1, 2]];
      else if (pts.length === 4 && convexQuad(pts, ua, va)) tris = [[0, 1, 2], [0, 2, 3]]; // (the common case, quickly)
      else {
        const flat = pts.map((p) => new THREE.Vector2(p[ua], p[va]));
        if (THREE.ShapeUtils.isClockWise(flat)) flat.reverse();
        const found = THREE.ShapeUtils.triangulateShape(flat, []);
        // (stage 3: its triangles whenever they cover the whole face: corners in a straight line (loop cut and subdivide
        // give the faces beside them some) are left out by it, and the fan it fell back to was wrong on a face with a
        // dent; a twisted face it only half covers keeps the fan, never drawn with a hole)
        const area2 = (a, b, c) => Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y));
        let whole2 = 0;
        for (let i = 0; i < flat.length; i++) whole2 += flat[i].x * flat[(i + 1) % flat.length].y - flat[(i + 1) % flat.length].x * flat[i].y;
        const got2 = found.reduce((t, tr) => t + area2(flat[tr[0]], flat[tr[1]], flat[tr[2]]), 0);
        if (found.length > 0 && Math.abs(got2 - Math.abs(whole2)) <= 0.001 * Math.abs(whole2)) {
          const flipped = THREE.ShapeUtils.isClockWise(pts.map((p) => new THREE.Vector2(p[ua], p[va])));
          tris = found.map((t) => (flipped ? t.map((i) => pts.length - 1 - i) : t));
        } else tris = pts.slice(2).map((_, i) => [0, i + 1, i + 2]); // (a fan from the first corner)
      }
      faceTris.push(tris.length);
      for (const t of tris) {
        // (each triangle the same way round as its face)
        const [a, b, c] = t.map((i) => pts[i]);
        const cr = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
        const order = cr[0] * nrm[0] + cr[1] * nrm[1] + cr[2] * nrm[2] < 0 ? [t[0], t[2], t[1]] : t;
        for (const i of order) {
          src.push(f[i]);
          pos.push(...pts[i]);
          uv.push(pts[i][ua] / TEXTURE_SIZE, pts[i][va] / TEXTURE_SIZE);
        }
      }
    }
  let g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const out = toCreasedNormals(g, ((Number.isFinite(angle) ? angle : 30) * Math.PI) / 180 + 1e-4);
  out.userData.faceTris = faceTris;
  out.userData.src = src;
  return out;
}
// (a four-sided face that's convex laid flat: every turn the same way round)
function convexQuad(pts, ua, va) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 4];
    const c = pts[(i + 2) % 4];
    const z = (b[ua] - a[ua]) * (c[va] - b[va]) - (b[va] - a[va]) * (c[ua] - b[ua]);
    if (Math.abs(z) < 1e-12) return false;
    if (sign && Math.sign(z) !== sign) return false;
    sign = Math.sign(z);
  }
  return true;
}
function meshGeometry(q) {
  const key = q.mv + "|" + q.mf + "|" + q.ma;
  if (meshGeometries.has(key)) {
    const g = meshGeometries.get(key);
    meshGeometries.delete(key);
    meshGeometries.set(key, g); // (most recently used: last)
    return g;
  }
  const g = geometryOfMesh(decodeMesh({ mv: q.mv, mf: q.mf }), q.ma);
  g.userData.shared = true; // (kept here: whoever draws it doesn't give it back)
  meshGeometries.set(key, g);
  if (meshGeometries.size > MESH_KEEP) {
    const [oldest, old] = meshGeometries.entries().next().value;
    meshGeometries.delete(oldest);
    old.dispose();
  }
  return g;
}

// ----- Patterns, drawn in code (the part's colour on a light ground) -----
const patternCache = new Map();
export function patternTexture(id, colour) {
  const key = id + colour;
  if (patternCache.has(key)) return patternCache.get(key);
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d");
  const light = "#fffaf3";
  p.fillStyle = light;
  p.fillRect(0, 0, 128, 128);
  p.fillStyle = colour;
  if (id === "gingham") {
    p.globalAlpha = 0.55;
    for (let x = 0; x < 128; x += 32) p.fillRect(x, 0, 16, 128);
    for (let y = 0; y < 128; y += 32) p.fillRect(0, y, 128, 16);
    p.globalAlpha = 1;
  } else if (id === "stripes") {
    for (let x = 0; x < 128; x += 32) p.fillRect(x, 0, 14, 128);
  } else if (id === "polka") {
    for (let y = 0; y < 128; y += 32)
      for (let x = 0; x < 128; x += 32) {
        p.beginPath();
        p.arc(x + (y % 64 ? 16 : 0) + 8, y + 16, 7, 0, Math.PI * 2);
        p.fill();
      }
  } else if (id === "floral") {
    for (const [x, y] of [[24, 28], [88, 20], [56, 72], [20, 104], [104, 96]]) {
      for (let n = 0; n < 5; n++) {
        const a = (n / 5) * Math.PI * 2;
        p.fillStyle = colour;
        p.beginPath();
        p.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 0, Math.PI * 2);
        p.fill();
      }
      p.fillStyle = "#ffd43b";
      p.beginPath();
      p.arc(x, y, 4, 0, Math.PI * 2);
      p.fill();
      p.fillStyle = "#69db7c";
      p.beginPath();
      p.ellipse(x + 12, y + 12, 6, 3, 0.6, 0, Math.PI * 2);
      p.fill();
    }
  } else if (id === "lace") {
    p.strokeStyle = colour;
    p.lineWidth = 3;
    for (let y = 0; y < 128; y += 32)
      for (let x = 0; x < 128; x += 32) {
        p.beginPath();
        p.arc(x + 16, y + 16, 11, 0, Math.PI * 2);
        p.stroke();
        p.beginPath();
        p.arc(x + 16, y + 16, 4, 0, Math.PI * 2);
        p.fill();
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  patternCache.set(key, t);
  return t;
}
// (wood: light grain, so the colour you pick is the wood's colour)
let grain = null;
function grainTexture() {
  if (grain) return grain;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d");
  p.fillStyle = "#ffffff";
  p.fillRect(0, 0, 128, 128);
  for (let n = 0; n < 26; n++) {
    const y = (n * 37) % 128;
    p.strokeStyle = "rgba(110, 70, 30, " + (0.06 + (n % 4) * 0.035) + ")";
    p.lineWidth = 1 + (n % 3);
    p.beginPath();
    p.moveTo(0, y);
    p.bezierCurveTo(40, y + 4 * Math.sin(n), 90, y - 5 * Math.cos(n), 128, y + 2);
    p.stroke();
  }
  p.fillStyle = "rgba(110, 70, 30, 0.12)";
  p.beginPath();
  p.ellipse(84, 58, 7, 4, 0, 0, Math.PI * 2);
  p.fill();
  grain = new THREE.CanvasTexture(c);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  return grain;
}
// (marble with soft grey veins; bricks with pale mortar: white where the colour shows)
const drawn = {};
function drawnTexture(kind) {
  if (drawn[kind]) return drawn[kind];
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const p = c.getContext("2d");
  p.fillStyle = "#ffffff";
  p.fillRect(0, 0, 128, 128);
  if (kind === "marble") {
    p.lineCap = "round";
    for (let n = 0; n < 7; n++) {
      p.strokeStyle = "rgba(120, 110, 140, " + (0.12 + (n % 3) * 0.06) + ")";
      p.lineWidth = 1 + (n % 3);
      p.beginPath();
      let x = (n * 41) % 128;
      let y = 0;
      p.moveTo(x, y);
      while (y < 128) {
        x += Math.sin(y * 0.09 + n) * 6;
        y += 8;
        p.lineTo(x, y);
      }
      p.stroke();
    }
  } else {
    p.fillStyle = "rgba(255, 255, 255, 1)";
    p.fillRect(0, 0, 128, 128);
    p.fillStyle = "rgba(90, 60, 50, 0.28)";
    for (let row = 0; row < 8; row++) {
      p.fillRect(0, row * 16, 128, 2);
      for (let x = row % 2 ? 0 : 16; x < 128; x += 32) p.fillRect(x, row * 16, 2, 16);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(kind === "brick" ? 2 : 1, kind === "brick" ? 2 : 1);
  drawn[kind] = t;
  return t;
}
// (fabric: a soft woven look, very faint)
let weave = null;
function weaveTexture() {
  if (weave) return weave;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const p = c.getContext("2d");
  p.fillStyle = "#ffffff";
  p.fillRect(0, 0, 64, 64);
  p.fillStyle = "rgba(0,0,0,0.06)";
  for (let i = 0; i < 64; i += 4) {
    p.fillRect(i, 0, 2, 64);
    p.fillRect(0, i + 2, 64, 1);
  }
  weave = new THREE.CanvasTexture(c);
  weave.colorSpace = THREE.SRGBColorSpace;
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(3, 3);
  return weave;
}
const looks = new Map();
function materialOf(q, pictures) {
  const picture = q.m === "drawing" && pictures && pictures.get(q.d);
  const key = [q.m, q.c, picture ? q.d : "", q.t || "", q.ts || 1, q.ro, q.me, q.em].join("|");
  if (looks.has(key)) return looks.get(key);
  const t = cottageTextures();
  const o = { color: q.c, roughness: 0.8, metalness: 0, side: THREE.DoubleSide };
  if (q.m === "wood") o.map = grainTexture();
  if (q.m === "stone") o.map = t.stone;
  if (q.m === "fabric") Object.assign(o, { map: weaveTexture(), roughness: 1 });
  if (q.m === "metal") Object.assign(o, { metalness: 0.85, roughness: 0.3 });
  if (q.m === "ceramic") Object.assign(o, { roughness: 0.18, metalness: 0 });
  if (q.m === "plastic") Object.assign(o, { roughness: 0.45, metalness: 0 });
  if (q.m === "shiny") Object.assign(o, { roughness: 0.15, metalness: 0.1 });
  if (q.m === "glass") Object.assign(o, { transparent: true, opacity: 0.42, roughness: 0.05 });
  if (q.m === "gold") Object.assign(o, { metalness: 0.9, roughness: 0.25 });
  if (q.m === "marble") Object.assign(o, { map: drawnTexture("marble"), roughness: 0.15 });
  if (q.m === "brick") Object.assign(o, { map: drawnTexture("brick"), roughness: 0.95 });
  if (q.t) {
    // (a pattern: drawn in the part's colour; repeated more when it's smaller)
    const tex = patternTexture(q.t, q.c).clone();
    tex.needsUpdate = true;
    const k = 2 / (q.ts || 1);
    tex.repeat.set(k, k);
    Object.assign(o, { map: tex, color: "#ffffff" });
  }
  if (picture) {
    const tex = picture.isTexture ? picture : new THREE.Texture(picture);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    Object.assign(o, { map: tex, color: "#ffffff" });
  }
  if (Number.isFinite(q.ro)) o.roughness = q.ro;
  if (Number.isFinite(q.me)) o.metalness = q.me;
  // (glow: it shines in its own colour, even at night)
  if (q.em) Object.assign(o, { emissive: q.c, emissiveIntensity: q.em * 1.6 });
  const m = new THREE.MeshStandardMaterial(o);
  looks.set(key, m);
  return m;
}
export function buildModel(data, pictures, editor) {
  const model = cleanModel(data);
  const group = new THREE.Group();
  model.parts.forEach(function (q, n) {
    const mesh = new THREE.Mesh(geometryOf(q), materialOf(q, pictures));
    mesh.position.fromArray(q.p);
    mesh.rotation.set((q.r[0] * Math.PI) / 180, (q.r[1] * Math.PI) / 180, (q.r[2] * Math.PI) / 180);
    mesh.scale.fromArray(q.k);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.part = n;
    if (editor && q.h) mesh.visible = false; // (hidden while you work: still there in the world)
    group.add(mesh);
  });
  return group;
}
// The drawings a model shows (to fetch their pictures first)
export const drawingsIn = (data) => [...new Set(cleanModel(data).parts.filter((q) => q.m === "drawing").map((q) => q.d))];
// How heavy a model is: triangles, materials, size (in tiles: a tile is about a metre)
export function modelInfo(data) {
  const model = cleanModel(data);
  let tris = 0;
  for (const q of model.parts) {
    const g = geometryOf(q);
    tris += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
  }
  const group = buildModel(model);
  const b = new THREE.Box3().setFromObject(group);
  const s = b.isEmpty() ? new THREE.Vector3() : b.getSize(new THREE.Vector3());
  const mats = new Set(model.parts.map((q) => [q.m, q.c, q.t || ""].join("|"))).size;
  return { tris: Math.round(tris), parts: model.parts.length, materials: mats, size: [s.x, s.y, s.z].map((v) => Math.round(v * 10) / 10), light: tris <= 20000 && model.parts.length <= 120 };
}

// (is there a newer Sunrise than this page? Its page asked again, not from the cache: World's version in it)
const pageVersion = new URL(import.meta.url).search;
export async function newerSunrise(page) {
  try {
    const text = await (await fetch(page || location.href.split("#")[0], { cache: "no-store" })).text();
    const found = /model-maker\/modelmaker\.js(\?v=[\w.-]+)/.exec(text);
    return Boolean(pageVersion && found && found[1] !== pageVersion); // (a page without a version (a dev copy): can't tell; saves)
  } catch (problem) {
    return false; // (offline: can't tell; saving goes on, as it always has)
  }
}

// ----- A drawn outline → a few points, -0.5 … 0.5 (y up) -----
export function outlineFrom(points, size) {
  if (points.length < 3) return null;
  // (fewer points: Ramer-Douglas-Peucker, a little at a time until there are 48 or fewer)
  const simplify = function (pts, tolerance) {
    if (pts.length < 3) return pts;
    const [a, b] = [pts[0], pts[pts.length - 1]];
    let far = 0;
    let at = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / len;
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far <= tolerance) return [a, b];
    return simplify(pts.slice(0, at + 1), tolerance).slice(0, -1).concat(simplify(pts.slice(at), tolerance));
  };
  let tolerance = size * 0.01;
  let pts = simplify(points, tolerance);
  while (pts.length > 48) pts = simplify(points, (tolerance *= 1.5));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(x1 - x0, y1 - y0) || 1;
  if (span < size * 0.05) return null; // (a dot, not a shape)
  const out = pts.map(([x, y]) => [round((x - (x0 + x1) / 2) / span), round(-(y - (y0 + y1) / 2) / span)]);
  return out.length >= 3 ? out : null;
}

// ----- The editor -----
// options: { model (data), name, pickDrawing() → id, picture(id) → image,
//   onSave({ name, model, thumbnail, publish }), onDelete(), onClose() }
export function openModelMaker(host, options) {
  const o = options || {};
  let model = cleanModel(o.model);
  // (parts this copy of Sunrise couldn't read when it opened the model: saving would lose them, if a newer Sunrise made
  // them: then it asks you to reload instead (docs/design/CORE_MODEL_EDIT_MODE_PRD.md, R8))
  const unread = Math.max(0, ((o.model && Array.isArray(o.model.parts) ? o.model.parts.length : 0) - model.parts.length));
  let name = o.name || "My model";
  let at = model.parts.length ? 0 : -1; // (the picked part)
  let changed = false;
  const undoList = [];
  const redoList = [];
  const pictures = new Map(); // (drawing id → image: for parts with a drawing on them)
  const small = () => window.matchMedia("(max-width: 1023px)").matches;
  const lowQuality = window.matchMedia("(pointer: coarse) and (max-width: 1023px)").matches;

  // ----- The window -----
  const box = document.createElement("div");
  box.id = "worldModelMaker";
  box.className = "worldModelMaker";
  const rail = [
    ["build", "Build", "box"],
    ["edit", "Edit", "mouse-pointer-2"],
    ["paint", "Paint", "brush"],
    ["material", "Material", "layers"],
    ["texture", "Texture", "grid-3x3"],
    ["behavior", "Behavior", "sparkles"],
    ["parts", "Layers", "layers"],
    ["info", "Info", "info"],
    ["settings", "Settings", "settings"],
  ];
  box.innerHTML =
    '<div class="mmTop">' +
    '<button type="button" class="mmRound" data-mm="close" title="Close" aria-label="Close"></button>' +
    '<span class="mmBrand"><span class="mmLogo" aria-hidden="true"></span><b>Model Maker</b><em>Beta</em></span>' +
    '<label class="mmTitle"><input class="mmName" maxlength="40" aria-label="Your model\'s name" autocomplete="off" /><span class="mmPen" aria-hidden="true"></span></label>' +
    '<span class="mmTopEnd">' +
    '<button type="button" class="mmRound" data-mm="undo" title="Undo (Ctrl+Z)" aria-label="Undo" disabled></button>' +
    '<button type="button" class="mmRound" data-mm="redo" title="Redo (Ctrl+Y)" aria-label="Redo" disabled></button>' +
    '<button type="button" class="mmSave" data-mm="save" aria-label="Save"><span>Save</span></button>' +
    '<button type="button" class="mmPublish primary" data-mm="publish" aria-label="Publish to My World"><span>Publish to My World</span></button>' +
    '<button type="button" class="mmRound" data-mm="more" title="More" aria-label="More"></button>' +
    "</span>" +
    "</div>" +
    '<div class="mmBody">' +
    '<nav class="mmRail" aria-label="Model Maker tools">' +
    rail.map(([id, words]) => '<button type="button" data-rail="' + id + '" aria-pressed="false"><span>' + words + "</span></button>").join("") +
    "</nav>" +
    '<section class="mmLibrary mmPane" data-pane="build" aria-label="Shapes and parts">' +
    '<div class="mmTabs" role="tablist"><button type="button" role="tab" data-lib="shapes">Primitives</button><button type="button" role="tab" data-lib="smart">Parts</button><button type="button" role="tab" data-lib="templates">Templates</button></div>' +
    '<div class="mmLibBody"><div class="mmAdd" data-libpane="shapes"></div><h4 class="mmSmartHead" data-libpane="shapes"><span class="mmCrown" aria-hidden="true"></span> Smart Parts</h4><div class="mmAdd mmSmart" data-libpane="shapes smart"></div><div class="mmTemplates" data-libpane="templates"></div></div>' +
    "</section>" +
    '<div class="mmStage">' +
    '<canvas class="mmCanvas" aria-label="Your model in 3D. Drag empty space to turn round it; drag the arrows to move a part; tap a part to pick it."></canvas>' +
    '<div class="mmTools" role="toolbar" aria-label="Tools"></div>' +
    '<div class="mmCam" role="toolbar" aria-label="Camera"></div>' +
    '<div class="mmCube" aria-label="Views"><div class="mmCubeIn"></div></div>' +
    '<p class="mmTip">Tap a part to pick it · drag the arrows to move it · drag the empty space to turn round</p>' +
    "</div>" +
    '<aside class="mmProps mmPane" data-pane="style detail behavior" aria-label="The picked part">' +
    '<div class="mmTabs" role="tablist"><button type="button" role="tab" data-prop="style">Style</button><button type="button" role="tab" data-prop="detail">Detail</button><button type="button" role="tab" data-prop="behavior">Behavior</button></div>' +
    '<div class="mmPropBody">' +
    '<div class="mmPart" data-proppane="style">' +
    '<h4 data-sec="material"><span class="mmH" data-icon="sparkles"></span> Material</h4><div class="mmMaterials"></div>' +
    '<h4 data-sec="paint"><span class="mmH" data-icon="palette"></span> Colour</h4>' +
    '<div class="mmWheelRow"><canvas class="mmWheel" width="320" height="320" aria-label="Colour wheel: the ring for the colour, the middle for how light and strong"></canvas>' +
    '<div class="mmHexRow"><input class="mmHex" maxlength="7" aria-label="Colour as a code, like #B79CFF" autocomplete="off" spellcheck="false" /><button type="button" class="mmPick" title="Pick a colour from the screen" aria-label="Pick a colour from the screen"></button></div></div>' +
    '<div class="mmColours"></div>' +
    '<h4 data-sec="texture"><span class="mmH" data-icon="grid-3x3"></span> Texture</h4><div class="mmPatterns"></div>' +
    '<h4><span class="mmH" data-icon="sliders-horizontal"></span> Detail</h4><div class="mmRow mmSliders" data-group="look"></div>' +
    "</div>" +
    '<div class="mmPart" data-proppane="detail">' +
    '<div class="mmRow"><b>Name</b><input class="mmPartName" maxlength="30" aria-label="This part\'s name" autocomplete="off" /></div>' +
    '<div class="mmRow mmActions"></div>' +
    '<div class="mmRow mmSliders" data-group="move"><b>Move</b></div>' +
    '<div class="mmRow mmSliders" data-group="size"><b>Size</b></div>' +
    '<div class="mmRow mmSliders" data-group="turn"><b>Turn</b></div>' +
    "</div>" +
    '<div class="mmBehavior" data-proppane="behavior">' +
    '<h4>Behaviour</h4><p class="mmAbout">What people can do with it on your island.</p>' +
    '<div class="mmRow mmSeatRow"><label class="mmSeat"><input type="checkbox" /> <span>Sit: you can sit on it</span></label><span class="mmSeatHeight"><span class="mmAbout">How high you sit</span></span></div>' +
    '<p class="mmAbout">More to come: light up, open, play an animation. (Things with rules on your island: Build → pick it → Rules.)</p>' +
    "</div>" +
    '<p class="mmNone">Pick a part (tap it), or add one from the left.</p>' +
    "</div>" +
    "</aside>" +
    '<div class="mmBottom">' +
    '<section class="mmLayers mmPane" data-pane="parts" aria-label="Layers and parts"><h4><span class="mmLayersTitle">Layers / Parts</span></h4><ul class="mmTree" role="tree"></ul></section>' +
    '<section class="mmViews" aria-label="Views"></section>' +
    '<section class="mmInfo mmPane" data-pane="info" aria-label="Model info"><h4>Model info</h4><dl class="mmInfoList"></dl><p class="mmBadge"></p>' +
    '<div class="mmMeta"><label class="mmMetaRow"><span>Name</span><input class="mmMetaName" maxlength="40" autocomplete="off" aria-label="Its name" /></label>' +
    '<label class="mmMetaRow"><span>Category</span><select class="mmCategory" aria-label="What kind of thing it is"></select></label>' +
    '<div class="mmMetaRow"><span>Tags</span><div class="mmTags"></div></div></div></section>' +
    '<section class="mmPreview" aria-label="In-world preview"><h4><span class="mmH" data-icon="eye"></span> Preview in World<span class="mmPreviewWhere"></span></h4><div class="mmPreviewBox"><canvas class="mmPreviewCanvas" aria-label="Your model in a garden, next to someone your size"></canvas>' +
    '<button type="button" class="mmPrevBtn" data-preview="-1" aria-label="The garden before"></button><button type="button" class="mmPrevBtn" data-preview="1" aria-label="The next garden"></button></div></section>' +
    "</div>" +
    "</div>" +
    '<div class="mmRow mmDeleteRow" hidden><button type="button" class="mmDelete" data-mm="delete"></button></div>';
  host.appendChild(box);
  const $ = (s) => box.querySelector(s);
  const $$ = (s) => box.querySelectorAll(s);
  setIconLabel($('[data-mm="close"]'), "arrow-left");
  setIconLabel($('[data-mm="undo"]'), "undo-2");
  setIconLabel($('[data-mm="redo"]'), "redo-2");
  setIconLabel($('[data-mm="more"]'), "ellipsis");
  $('[data-mm="save"]').prepend(iconElement("save"));
  $('[data-mm="publish"]').prepend(iconElement("box"));
  $(".mmLogo").appendChild(iconElement("box"));
  $(".mmPen").appendChild(iconElement("pencil"));
  $(".mmCrown").appendChild(iconElement("crown"));
  $$(".mmH").forEach((s) => s.appendChild(iconElement(s.dataset.icon)));
  for (const [id, , icon] of rail) $('[data-rail="' + id + '"]').prepend(iconElement(icon));
  setIconLabel($('[data-mm="delete"]'), "trash-2", "Delete this model");
  setIconLabel($(".mmPick"), "pipette");
  setIconLabel($('[data-preview="-1"]'), "chevron-left");
  setIconLabel($('[data-preview="1"]'), "chevron-right");
  $('[data-mm="delete"]').hidden = !o.onDelete;
  $(".mmName").value = name;

  // ----- The 3D view -----
  const canvas = $(".mmCanvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowQuality, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(lowQuality ? 1 : 2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !lowQuality;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xe9e3f7);
  scene.add(new THREE.HemisphereLight(0xfff4fb, 0xc9b8ee, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  // the floor: a lavender stage with a grid, so sizes make sense (a tile: one square)
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.06, 48), new THREE.MeshStandardMaterial({ color: 0xd9cef5, roughness: 0.9 }));
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(4, 16, 0x9f86e0, 0xb9a8ec);
  grid.position.y = 0.002;
  scene.add(grid);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 60);
  camera.position.set(1.9, 1.6, 2.5);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.45, 0);
  controls.enableDamping = true;
  controls.minDistance = 0.6;
  controls.maxDistance = 9;
  let shown = null;
  const picked = new THREE.Box3Helper(new THREE.Box3(), 0x8a63d2);
  scene.add(picked);
  const seatMark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.5), new THREE.MeshBasicMaterial({ color: 0xff7e5f, transparent: true, opacity: 0.45 }));
  scene.add(seatMark);
  // (the handles: move, turn, size; arrows red, green and blue)
  const gizmo = new TransformControls(camera, canvas);
  gizmo.setSize(lowQuality ? 1.1 : 0.9);
  const gizmoHelper = gizmo.getHelper();
  scene.add(gizmoHelper);
  let tool = "move";
  let snap = true;
  let editing = null; // (Edit Mode while it's open: its handle)
  let wire = false;
  const applySnap = function () {
    gizmo.setTranslationSnap(snap && !editing ? 0.05 : null); // (Edit Mode steps its own moves from each drag's start)
    gizmo.setRotationSnap(snap ? THREE.MathUtils.degToRad(15) : null);
    gizmo.setScaleSnap(snap ? 0.05 : null);
  };
  applySnap();
  gizmo.addEventListener("dragging-changed", function (e) {
    controls.enabled = !e.value;
    if (editing) return; // (Edit Mode moves its own points)
    if (e.value) remember(); // (one Undo for one drag)
    else {
      model = cleanModel(model);
      update();
    }
  });
  gizmo.addEventListener("objectChange", function () {
    const mesh = gizmo.object;
    const q = mesh && model.parts[mesh.userData.part];
    if (!q) return;
    q.p = mesh.position.toArray().map(round);
    q.r = [mesh.rotation.x, mesh.rotation.y, mesh.rotation.z].map((v) => round((v * 180) / Math.PI));
    q.k = mesh.scale.toArray().map((v) => round(Math.max(0.02, Math.abs(v))));
    picked.box.setFromObject(mesh);
    sliderValues();
    info();
  });
  const resize = function () {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  let running = true;
  const cubeIn = $(".mmCubeIn");
  const frame = function () {
    if (!running) return;
    requestAnimationFrame(frame);
    controls.update();
    renderer.render(scene, camera);
    // (the view cube turns with the camera)
    const m = new THREE.Matrix4().copy(camera.matrixWorldInverse);
    m.setPosition(0, 0, 0);
    const e = m.elements;
    cubeIn.style.setProperty("--cube", "matrix3d(" + [e[0], -e[1], e[2], 0, -e[4], e[5], -e[6], 0, e[8], -e[9], e[10], 0, 0, 0, 0, 1].join(",") + ")");
  };
  resize();
  requestAnimationFrame(frame);

  function redraw() {
    if (shown) {
      scene.remove(shown);
      shown.traverse((x) => x.material && x.material.userData && x.material.userData.faint && x.material.dispose());
    }
    shown = buildModel(model, pictures, true);
    if (wire) shown.traverse((x) => x.isMesh && (x.material = x.material.clone(), (x.material.wireframe = true)));
    scene.add(shown);
    const mesh = shown.children[at];
    picked.visible = Boolean(mesh) && !(model.parts[at] && model.parts[at].h);
    if (mesh) {
      mesh.updateMatrixWorld(true);
      picked.box.setFromObject(mesh);
    }
    // (the handles: on the picked part, unless it's locked or hidden, or you're just picking; in Edit Mode, its own)
    const q = model.parts[at];
    if (editing) {
      if (mesh) mesh.visible = false; // (Edit Mode draws it)
      picked.visible = false;
      // (the rest of the model faint, so the part you're editing stands out; the faint copies given back next time)
      shown.children.forEach(function (x, i) {
        if (i === at || !x.material) return;
        x.material = x.material.clone();
        Object.assign(x.material, { transparent: true, opacity: 0.35, depthWrite: false });
        x.material.userData.faint = true;
      });
    } else if (mesh && q && !q.l && !q.h && tool !== "select") {
      gizmo.attach(mesh);
      gizmo.setMode(tool === "turn" ? "rotate" : tool === "size" ? "scale" : "translate");
    } else gizmo.detach();
    seatMark.visible = Boolean(model.seat);
    if (model.seat) seatMark.position.set(0, model.seat.y, 0.05);
    preview.later();
  }
  // Fetch the pictures of drawings on parts, then show them
  function fetchPictures() {
    for (const id of drawingsIn(model))
      if (!pictures.has(id) && o.picture) {
        pictures.set(id, null);
        Promise.resolve(o.picture(id)).then(function (img) {
          if (!img) return;
          pictures.set(id, img);
          redraw();
        });
      }
  }

  // ----- Changes (each one can be undone) -----
  function remember() {
    undoList.push(JSON.stringify({ model, at }));
    if (undoList.length > 100) undoList.shift();
    // (and within about 8 MB: a model with big edited parts keeps fewer steps, so a phone isn't filled up)
    let total = undoList.reduce((n, t) => n + t.length * 2, 0);
    while (undoList.length > 1 && total > 8e6) total -= undoList.shift().length * 2;
    redoList.length = 0;
    changed = true;
  }
  function restore(text) {
    const s = JSON.parse(text);
    model = s.model;
    at = Math.min(s.at, model.parts.length - 1);
  }
  function update() {
    fetchPictures();
    redraw();
    panel();
  }
  const change = function (fn) {
    remember();
    fn();
    const wanted = model.parts.length;
    model = cleanModel(model);
    // (an edited part that would take the model over the limit isn't kept: say so, and it's as if it didn't happen)
    if (model.parts.length < wanted && model.parts.length < MOST_PARTS) {
      restore(undoList.pop());
      window.tellUser("Too many points", { words: "A model's edited parts can have " + MOST_POINTS.toLocaleString() + " points and " + MOST_TRIANGLES.toLocaleString() + " triangles at most, together." });
    }
    update();
  };

  // ----- Little pictures of each shape and material (drawn once, in this view) -----
  const thumbs = [];
  const thumbOf = function (q) {
    return new Promise((done) => thumbs.push({ q, done }));
  };
  const drawThumbs = function () {
    if (!thumbs.length || !running) return;
    /** @type {any[]} */
    const was = [grid.visible, picked.visible, seatMark.visible, floor.visible, scene.background, gizmoHelper.visible];
    const shownWas = shown && shown.visible;
    grid.visible = picked.visible = seatMark.visible = floor.visible = gizmoHelper.visible = false;
    if (shown) shown.visible = false;
    scene.background = null;
    const size = renderer.getSize(new THREE.Vector2());
    renderer.setSize(96, 96, false);
    renderer.setClearColor(0x000000, 0);
    const shot = new THREE.PerspectiveCamera(30, 1, 0.05, 20);
    for (const { q, done } of thumbs.splice(0, 6)) {
      const g = q.whole ? buildModel(q.whole) : buildModel({ parts: [q] });
      scene.add(g);
      const b = new THREE.Box3().setFromObject(g);
      const mid = b.getCenter(new THREE.Vector3());
      const r = Math.max(0.2, b.getSize(new THREE.Vector3()).length() / 2);
      const d = r / Math.sin((30 * Math.PI) / 360);
      shot.position.set(mid.x + d * 0.5, mid.y + d * 0.45, mid.z + d * 0.75);
      shot.lookAt(mid);
      renderer.render(scene, shot);
      done(renderer.domElement.toDataURL("image/png"));
      scene.remove(g);
    }
    renderer.setSize(size.x, size.y, false);
    [grid.visible, picked.visible, seatMark.visible, floor.visible] = was;
    scene.background = was[4];
    gizmoHelper.visible = was[5];
    if (shown) shown.visible = shownWas;
    if (thumbs.length) requestAnimationFrame(drawThumbs);
  };
  const thumbImg = function (button, q) {
    const img = document.createElement("img");
    img.alt = "";
    img.width = 56;
    img.height = 56;
    button.prepend(img);
    thumbOf(q).then((url) => (img.src = url));
  };

  // ----- The library: shapes, smart parts, templates -----
  const addPart = async function (s) {
    if (model.parts.length >= MOST_PARTS) return window.tellUser("That's a lot of parts!", { words: "A model can have up to " + MOST_PARTS + " parts." });
    /** @type {any} */
    let q;
    if (s.id === "ext") {
      const e = await drawOutline();
      if (!e) return;
      q = { s: "ext", e, p: [0, 0.3, 0], r: [0, 0, 0], k: [0.6, 0.6, 0.12], c: "#b197fc", m: "plain", n: "My shape" };
    } else {
      const k = s.k || startSize(s.id);
      q = { s: s.id, p: [0, k[1] / 2 + 0.01, 0], r: [0, 0, 0], k, c: s.c || "#a5d8ff", m: s.m || "plain", n: s.name };
      if (s.t) q.t = s.t;
    }
    change(() => {
      model.parts.push(q);
      at = model.parts.length - 1;
    });
  };
  for (const s of shapes) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmTile";
    b.dataset.shape = s.id;
    b.title = s.name;
    const words = document.createElement("span");
    words.textContent = s.name;
    b.appendChild(words);
    if (s.id === "ext") {
      const icon = Object.assign(document.createElement("span"), { className: "mmTileIcon" });
      icon.appendChild(iconElement("pencil"));
      b.prepend(icon);
    } else thumbImg(b, { s: s.id, p: [0, 0, 0], r: [0, 0, 0], k: s.k || startSize(s.id), c: s.smart ? s.c : "#b9a8ec", m: s.smart ? s.m : "plastic", t: s.t });
    b.addEventListener("click", () => addPart(s));
    $(s.smart ? ".mmSmart" : ".mmAdd").appendChild(b);
  }
  for (const t of templates) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmTile mmTemplate";
    b.dataset.template = t.id;
    const words = document.createElement("span");
    words.textContent = t.name;
    b.appendChild(words);
    thumbImg(b, { whole: t.model }); // (a template's picture: the whole thing)
    b.addEventListener("click", async function () {
      if (changed && !(await window.askYesNo("Start again from the " + t.name.toLowerCase() + "?", { words: "What you've made so far goes (you can Undo).", yes: "Start again" }))) return;
      change(() => {
        model = cleanModel(JSON.parse(JSON.stringify(t.model)));
        at = model.parts.length ? 0 : -1;
      });
    });
    $(".mmTemplates").appendChild(b);
  }
  requestAnimationFrame(drawThumbs);
  // library tabs
  const showLib = function (id) {
    $$("[data-lib]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.lib === id)));
    $$("[data-libpane]").forEach((el) => (el.hidden = !el.dataset.libpane.split(" ").includes(id)));
  };
  $$("[data-lib]").forEach((b) => b.addEventListener("click", () => showLib(b.dataset.lib)));
  showLib("shapes");

  // ----- Tools over the view: pick, move, turn, size; grid; snap -----
  const tools = $(".mmTools");
  const toolButton = function (id, icon, words, fn) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tool = id;
    b.title = words;
    b.setAttribute("aria-label", words);
    b.appendChild(iconElement(icon));
    b.addEventListener("click", fn);
    return b;
  };
  const setTool = function (id) {
    tool = id;
    tools.querySelectorAll("[data-tool]").forEach((b) => b.dataset.tool !== "grid" && b.dataset.tool !== "snap" && b.dataset.tool !== "editshape" && b.setAttribute("aria-pressed", String(b.dataset.tool === id)));
    redraw();
  };
  for (const [id, icon, words] of [["select", "mouse-pointer-2", "Pick (no handles)"], ["move", "move", "Move (drag the arrows)"], ["turn", "rotate-cw", "Turn (drag the rings)"], ["size", "maximize-2", "Size (drag the handles)"]]) tools.appendChild(toolButton(id, icon, words, () => setTool(id)));
  tools.appendChild(toolButton("editshape", "pen-line", "Edit shape (Tab): its points, edges and faces", () => enterEdit()));
  const sep = document.createElement("span");
  sep.className = "mmSep";
  tools.appendChild(sep);
  const gridButton = toolButton("grid", "grid-3x3", "Grid on and off", function () {
    grid.visible = !grid.visible;
    gridButton.setAttribute("aria-pressed", String(grid.visible));
  });
  gridButton.setAttribute("aria-pressed", "true");
  tools.appendChild(gridButton);
  const snapButton = toolButton("snap", "magnet", "Snap to steps", function () {
    snap = !snap;
    applySnap();
    snapButton.setAttribute("aria-pressed", String(snap));
  });
  snapButton.setAttribute("aria-pressed", "true");
  tools.appendChild(snapButton);
  // the camera: pan, turn round, closer, further, fit
  const cam = $(".mmCam");
  const zoom = function (k) {
    const dir = camera.position.clone().sub(controls.target);
    const len = Math.min(controls.maxDistance, Math.max(controls.minDistance, dir.length() * k));
    camera.position.copy(controls.target).add(dir.setLength(len));
  };
  const fit = function () {
    const b = shown ? new THREE.Box3().setFromObject(shown) : new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
    if (b.isEmpty()) return;
    const mid = b.getCenter(new THREE.Vector3());
    const r = Math.max(0.4, b.getSize(new THREE.Vector3()).length() / 2);
    const dir = camera.position.clone().sub(controls.target).normalize();
    controls.target.copy(mid);
    camera.position.copy(mid).add(dir.multiplyScalar(r / Math.sin((camera.fov * Math.PI) / 360)));
  };
  let panMode = false;
  const panButton = toolButton("pan", "hand", "Pan (drag to slide the view)", function () {
    panMode = !panMode;
    controls.mouseButtons.LEFT = panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    controls.touches.ONE = panMode ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    panButton.setAttribute("aria-pressed", String(panMode));
    orbitButton.setAttribute("aria-pressed", String(!panMode));
  });
  const orbitButton = toolButton("orbit", "rotate-ccw", "Turn round (drag to turn the view)", function () {
    if (panMode) panButton.click();
  });
  panButton.setAttribute("aria-pressed", "false");
  orbitButton.setAttribute("aria-pressed", "true");
  cam.append(panButton, orbitButton, toolButton("in", "plus", "Closer", () => zoom(0.8)), toolButton("out", "minus", "Further", () => zoom(1.25)), toolButton("fit", "maximize-2", "See it all", fit));
  // the view cube: tap a side to look from there
  const look = function (dir) {
    const d = camera.position.distanceTo(controls.target);
    camera.position.copy(controls.target).add(new THREE.Vector3(...dir).normalize().multiplyScalar(d));
  };
  for (const [side, words, dir] of /** @type {Array<[string, string, number[]]>} */ ([["front", "Front", [0, 0, 1]], ["back", "Back", [0, 0, -1]], ["right", "Right", [1, 0, 0]], ["left", "Left", [-1, 0, 0]], ["top", "Top", [0, 1, 0.001]], ["bottom", "Under", [0, -1, 0.001]]])) {
    const f = document.createElement("button");
    f.type = "button";
    f.className = "mmFace mmFace-" + side;
    f.textContent = words;
    f.title = "Look from the " + words.toLowerCase();
    f.addEventListener("click", () => look(dir));
    cubeIn.appendChild(f);
  }

  // ----- The right side: style (material, colour, texture, roughness, shine), detail, behaviour -----
  const matBox = $(".mmMaterials");
  for (const m of materials) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmTile mmMat";
    b.dataset.material = m.id;
    const words = document.createElement("span");
    words.textContent = m.name;
    b.appendChild(words);
    if (m.id === "drawing") {
      const icon = Object.assign(document.createElement("span"), { className: "mmTileIcon" });
      icon.appendChild(iconElement("image"));
      b.prepend(icon);
    } else thumbImg(b, { s: "ball", p: [0, 0, 0], r: [0, 0, 0], k: [0.5, 0.5, 0.5], c: { wood: "#e8c39e", fabric: "#ffc9de", metal: "#c9ced6", ceramic: "#fff8ee", glass: "#a5d8ff", stone: "#d9d2cc", plastic: "#ffd43b", shiny: "#b197fc", plain: "#e9e3f7", gold: "#f2c14e", marble: "#f4f1f6", brick: "#d9785b" }[m.id], m: m.id, t: m.id === "fabric" ? "floral" : undefined });
    b.addEventListener("click", async function () {
      if (!model.parts[at]) return;
      if (m.id === "drawing") {
        const id = o.pickDrawing ? await o.pickDrawing() : null;
        if (!id) return;
        change(() => Object.assign(model.parts[at], { m: "drawing", d: id, t: undefined }));
      } else change(() => Object.assign(model.parts[at], { m: m.id, ro: undefined, me: undefined }));
    });
    matBox.appendChild(b);
  }
  const colourBox = $(".mmColours");
  for (const c of colours) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmColour";
    b.dataset.colour = c;
    b.title = c;
    b.setAttribute("aria-label", "Colour " + c);
    b.style.setProperty("--swatch", c);
    b.addEventListener("click", () => model.parts[at] && change(() => (model.parts[at].c = c)));
    colourBox.appendChild(b);
  }
  const more = document.createElement("input");
  more.type = "color";
  more.className = "mmMore";
  more.title = "Any colour";
  more.setAttribute("aria-label", "Any colour");
  more.addEventListener("change", () => model.parts[at] && change(() => (model.parts[at].c = more.value)));
  colourBox.appendChild(more);
  // ----- The colour wheel: the ring for the colour, the square in the middle for light and strong -----
  const wheel = $(".mmWheel");
  const wp = wheel.getContext("2d");
  let hsv = { h: 0, s: 0, v: 1 };
  const toHsv = function (hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    let h = 0;
    if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
  };
  const toHex = function (c) {
    const f = (k) => {
      const x = (k + c.h / 60) % 6;
      return c.v - c.v * c.s * Math.max(0, Math.min(x, 4 - x, 1));
    };
    return "#" + [f(5), f(3), f(1)].map((n) => Math.round(n * 255).toString(16).padStart(2, "0")).join("");
  };
  const W = 320;
  const C = W / 2;
  const RING = 134;
  const SQ = 84; // (half the square's side)
  function drawWheel() {
    wp.clearRect(0, 0, W, W);
    const ring = wp.createConicGradient(-Math.PI / 2, C, C);
    for (let a = 0; a <= 360; a += 30) ring.addColorStop(a / 360, "hsl(" + a + ", 90%, 60%)");
    wp.lineWidth = 30;
    wp.strokeStyle = ring;
    wp.beginPath();
    wp.arc(C, C, RING, 0, Math.PI * 2);
    wp.stroke();
    // the square: the colour, whiter to the left, darker going down
    wp.fillStyle = "hsl(" + hsv.h + ", 100%, 50%)";
    wp.fillRect(C - SQ, C - SQ, SQ * 2, SQ * 2);
    const white = wp.createLinearGradient(C - SQ, 0, C + SQ, 0);
    white.addColorStop(0, "#fff");
    white.addColorStop(1, "rgba(255,255,255,0)");
    wp.fillStyle = white;
    wp.fillRect(C - SQ, C - SQ, SQ * 2, SQ * 2);
    const black = wp.createLinearGradient(0, C - SQ, 0, C + SQ);
    black.addColorStop(0, "rgba(0,0,0,0)");
    black.addColorStop(1, "#000");
    wp.fillStyle = black;
    wp.fillRect(C - SQ, C - SQ, SQ * 2, SQ * 2);
    // where it is now
    const mark = function (x, y) {
      wp.lineWidth = 4;
      wp.strokeStyle = "#fff";
      wp.beginPath();
      wp.arc(x, y, 10, 0, Math.PI * 2);
      wp.stroke();
      wp.lineWidth = 2;
      wp.strokeStyle = "#3b2a26";
      wp.beginPath();
      wp.arc(x, y, 12, 0, Math.PI * 2);
      wp.stroke();
    };
    const a = ((hsv.h - 90) * Math.PI) / 180;
    mark(C + Math.cos(a) * RING, C + Math.sin(a) * RING);
    mark(C - SQ + hsv.s * SQ * 2, C - SQ + (1 - hsv.v) * SQ * 2);
  }
  let wheelDrag = null;
  const wheelAt = function (e) {
    const r = wheel.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * W;
    if (!wheelDrag) {
      const d = Math.hypot(x - C, y - C);
      wheelDrag = d > RING - 24 && d < RING + 24 ? "ring" : Math.abs(x - C) <= SQ && Math.abs(y - C) <= SQ ? "square" : null;
      if (!wheelDrag) return false;
      remember();
    }
    if (wheelDrag === "ring") hsv.h = ((Math.atan2(y - C, x - C) * 180) / Math.PI + 90 + 360) % 360;
    else {
      hsv.s = Math.max(0, Math.min(1, (x - (C - SQ)) / (SQ * 2)));
      hsv.v = Math.max(0, Math.min(1, 1 - (y - (C - SQ)) / (SQ * 2)));
    }
    model.parts[at].c = toHex(hsv);
    hexBox.value = model.parts[at].c.toUpperCase();
    drawWheel();
    redraw();
    return true;
  };
  wheel.addEventListener("pointerdown", function (e) {
    if (!model.parts[at]) return;
    wheelDrag = null;
    if (wheelAt(e)) wheel.setPointerCapture(e.pointerId);
  });
  wheel.addEventListener("pointermove", (e) => wheelDrag && wheelAt(e));
  const wheelEnd = function () {
    if (!wheelDrag) return;
    wheelDrag = null;
    model = cleanModel(model);
    update();
  };
  wheel.addEventListener("pointerup", wheelEnd);
  wheel.addEventListener("pointercancel", wheelEnd);
  // the colour as a code, and a picker from the screen (where the browser has one)
  const hexBox = $(".mmHex");
  hexBox.addEventListener("change", function () {
    let v = hexBox.value.trim();
    if (!v.startsWith("#")) v = "#" + v;
    if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + v.slice(1).split("").map((c) => c + c).join("");
    if (!/^#[0-9a-f]{6}$/i.test(v) || !model.parts[at]) return panel();
    change(() => (model.parts[at].c = v.toLowerCase()));
  });
  const pickButton = $(".mmPick");
  pickButton.hidden = typeof window.EyeDropper !== "function";
  pickButton.addEventListener("click", async function () {
    if (!model.parts[at]) return;
    try {
      const got = await new window.EyeDropper().open();
      if (got && /^#[0-9a-f]{6}$/i.test(got.sRGBHex)) change(() => (model.parts[at].c = got.sRGBHex.toLowerCase()));
    } catch (problem) {
      // (they changed their mind)
    }
  });
  // ----- Model info: its name, its category, its tags -----
  const metaName = $(".mmMetaName");
  metaName.addEventListener("input", function () {
    name = metaName.value;
    $(".mmName").value = name;
    changed = true;
    layers();
  });
  const catBox = $(".mmCategory");
  for (const c of [{ id: "", name: "Pick one…" }].concat(categories)) {
    const op = document.createElement("option");
    op.value = c.id;
    op.textContent = c.name;
    catBox.appendChild(op);
  }
  catBox.addEventListener("change", () => change(() => (model.cat = catBox.value || undefined)));
  const tagBox = $(".mmTags");
  function tags() {
    tagBox.textContent = "";
    for (const t of model.tags || []) {
      const chip = document.createElement("span");
      chip.className = "mmTag";
      chip.textContent = "#" + t;
      const x = document.createElement("button");
      x.type = "button";
      x.title = "Take away #" + t;
      x.setAttribute("aria-label", x.title);
      x.appendChild(iconElement("x"));
      x.addEventListener("click", () => change(() => (model.tags = (model.tags || []).filter((y) => y !== t))));
      chip.appendChild(x);
      tagBox.appendChild(chip);
    }
    if ((model.tags || []).length < 5) {
      const add = document.createElement("input");
      add.className = "mmTagAdd";
      add.maxLength = 16;
      add.placeholder = "Add a tag";
      add.setAttribute("aria-label", "Add a tag (press Enter)");
      add.addEventListener("keydown", function (e) {
        if (e.key !== "Enter" && e.key !== ",") return;
        e.preventDefault();
        const t = add.value.trim().replace(/^#/, "");
        if (!t) return;
        change(() => (model.tags = (model.tags || []).concat([t])));
        const again = tagBox.querySelector(".mmTagAdd");
        if (again) again.focus();
      });
      tagBox.appendChild(add);
    }
  }
  const patBox = $(".mmPatterns");
  for (const t of patterns) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmPattern";
    b.dataset.pattern = t.id;
    b.title = t.name;
    b.setAttribute("aria-label", "Pattern: " + t.name);
    if (t.id) b.style.setProperty("--pattern", "url(" + patternTexture(t.id, "#f783ac").image.toDataURL() + ")");
    else b.appendChild(iconElement("ban"));
    b.addEventListener("click", () => model.parts[at] && change(() => (model.parts[at].t = t.id || undefined)));
    patBox.appendChild(b);
  }
  const upload = document.createElement("button");
  upload.type = "button";
  upload.className = "mmPattern mmPatternAdd";
  upload.title = "One of your drawings";
  upload.setAttribute("aria-label", "Put one of your drawings on it");
  upload.appendChild(iconElement("plus"));
  upload.addEventListener("click", () => matBox.querySelector('[data-material="drawing"]').click());
  patBox.appendChild(upload);
  // Sliders: look (roughness, metal, pattern size), move, size, turn
  const sliders = [];
  let redrawSoon = false;
  const slider = function (group, words, get, set, lo, hi, step, show) {
    const row = document.createElement("label");
    row.className = "mmSlider";
    const span = document.createElement("span");
    span.textContent = words;
    const input = document.createElement("input");
    input.type = "range";
    input.min = lo;
    input.max = hi;
    input.step = step;
    input.dataset.slider = group + "-" + words;
    input.setAttribute("aria-label", group + ": " + words);
    const value = document.createElement("output");
    value.className = "mmValue";
    let started = false;
    input.addEventListener("input", function () {
      const q = model.parts[at];
      if (!q) return;
      if (!started) {
        remember(); // (one Undo for one slide)
        started = true;
      }
      set(q, Number(input.value));
      value.textContent = Number(input.value).toFixed(step < 1 ? 2 : 0);
      // (one redraw a frame: the Smooth angle remakes a whole edited part's shading)
      if (!redrawSoon) {
        redrawSoon = true;
        requestAnimationFrame(() => ((redrawSoon = false), redraw()));
      }
    });
    input.addEventListener("change", function () {
      started = false;
      model = cleanModel(model);
      update();
    });
    row.append(span, input, value);
    box.querySelector('[data-group="' + group + '"]').appendChild(row);
    sliders.push({ input, get, value, step, row, show });
  };
  slider("look", "Roughness", (q) => (Number.isFinite(q.ro) ? q.ro : materialOf(q).roughness), (q, v) => (q.ro = v), 0, 1, 0.05);
  slider("look", "Metallic", (q) => (Number.isFinite(q.me) ? q.me : materialOf(q).metalness), (q, v) => (q.me = v), 0, 1, 0.05);
  slider("look", "Pattern scale", (q) => q.ts || 1, (q, v) => (q.ts = v), 0.25, 4, 0.05);
  slider("look", "Emission", (q) => q.em || 0, (q, v) => (q.em = v), 0, 1, 0.05);
  // (Edit Mode stage 3: an edited part's smooth angle: edges where faces meet at more than this are sharp)
  slider("look", "Smooth angle", (q) => (Number.isFinite(q.ma) ? q.ma : 30), (q, v) => (q.ma = v), 0, 180, 5, (q) => q.s === "mesh");
  slider("move", "Left ↔ right", (q) => q.p[0], (q, v) => (q.p[0] = v), -1.5, 1.5, 0.01);
  slider("move", "Up ↕ down", (q) => q.p[1], (q, v) => (q.p[1] = v), 0, 3, 0.01);
  slider("move", "Front ↔ back", (q) => q.p[2], (q, v) => (q.p[2] = v), -1.5, 1.5, 0.01);
  slider("size", "Wide", (q) => q.k[0], (q, v) => (q.k[0] = v), 0.02, 3, 0.01);
  slider("size", "Tall", (q) => q.k[1], (q, v) => (q.k[1] = v), 0.02, 3, 0.01);
  slider("size", "Deep", (q) => q.k[2], (q, v) => (q.k[2] = v), 0.02, 3, 0.01);
  slider("turn", "Round", (q) => q.r[1], (q, v) => (q.r[1] = v), -180, 180, 5);
  slider("turn", "Tip forward", (q) => q.r[0], (q, v) => (q.r[0] = v), -180, 180, 5);
  slider("turn", "Tip sideways", (q) => q.r[2], (q, v) => (q.r[2] = v), -180, 180, 5);
  const sliderValues = function () {
    const q = model.parts[at];
    if (!q) return;
    for (const s of sliders) {
      if (s.show) s.row.hidden = !s.show(q);
      s.input.value = s.get(q);
      s.value.textContent = Number(s.input.value).toFixed(s.step < 1 ? 2 : 0);
    }
  };
  // Detail: name, copy, mirror, centre, delete
  const partName = $(".mmPartName");
  partName.addEventListener("change", () => model.parts[at] && change(() => (model.parts[at].n = partName.value)));
  const actions = $(".mmActions");
  for (const [id, words, icon] of [["copy", "Copy", "copy"], ["mirror", "Mirror", "flip-horizontal-2"], ["ground", "Onto the floor", "arrow-down"], ["next", "Next part", "chevron-right"], ["remove", "Delete", "trash-2"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.act = id;
    b.append(iconElement(icon), document.createTextNode(" " + words));
    b.addEventListener("click", function () {
      const q = model.parts[at];
      if (!q && id !== "next") return;
      if (id === "copy") change(() => (model.parts.push(Object.assign(JSON.parse(JSON.stringify(q)), { p: [q.p[0] + 0.15, q.p[1], q.p[2] + 0.15] })), (at = model.parts.length - 1)));
      // (a mirror copy on the other side: left ↔ right)
      if (id === "mirror") change(() => (model.parts.push(Object.assign(JSON.parse(JSON.stringify(q)), { p: [-q.p[0] || 0.3, q.p[1], q.p[2]], r: [q.r[0], -q.r[1], -q.r[2]], e: q.e ? q.e.map(([x, y]) => [-x, y]).reverse() : undefined }, q.s === "mesh" ? mirrorMesh(q) : {}, { n: q.n ? q.n.replace(/\bleft\b/i, "§").replace(/\bright\b/i, "left").replace("§", "right") : undefined })), (at = model.parts.length - 1)));
      if (id === "ground") {
        // (its bottom on the floor)
        const mesh = shown.children[at];
        const b = new THREE.Box3().setFromObject(mesh);
        change(() => (model.parts[at].p[1] = round(q.p[1] - b.min.y)));
      }
      if (id === "remove") change(() => (model.parts.splice(at, 1), (at = Math.min(at, model.parts.length - 1))));
      if (id === "next" && model.parts.length) {
        at = (at + 1) % model.parts.length;
        update();
      }
    });
    actions.appendChild(b);
  }
  // Behaviour: a seat
  const seatBox = $(".mmSeat input");
  const seatHeight = document.createElement("input");
  seatHeight.type = "range";
  seatHeight.min = "0.1";
  seatHeight.max = "1.5";
  seatHeight.step = "0.01";
  seatHeight.setAttribute("aria-label", "How high you sit");
  $(".mmSeatHeight").appendChild(seatHeight);
  seatBox.addEventListener("change", () => change(() => (model.seat = seatBox.checked ? { y: model.seat ? model.seat.y : 0.45 } : null)));
  seatHeight.addEventListener("input", function () {
    if (!model.seat) return;
    model.seat.y = Number(seatHeight.value);
    redraw();
  });
  seatHeight.addEventListener("change", () => change(() => {}));
  // right-side tabs
  let propNow = "style";
  const showProp = function (id) {
    propNow = id;
    $$("[data-prop]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.prop === id)));
    $$("[data-proppane]").forEach((el) => el.classList.toggle("mmOff", el.dataset.proppane !== id));
    panel();
  };
  $$("[data-prop]").forEach((b) => b.addEventListener("click", () => showProp(b.dataset.prop)));

  // ----- The left rail: tools and panels (on a phone: which panel shows) -----
  const railTo = function (id) {
    $$("[data-rail]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rail === id)));
    const pane = { build: "build", edit: "detail", paint: "style", material: "style", texture: "style", behavior: "behavior", parts: "parts", info: "info", settings: "settings" }[id];
    box.dataset.pane = pane;
    if (id === "edit") setTool("move");
    if (["paint", "material", "texture"].includes(id)) {
      showProp("style");
      const h = box.querySelector('[data-sec="' + id + '"]');
      if (h && !small()) h.scrollIntoView({ block: "start", behavior: "smooth" });
    }
    if (id === "behavior") showProp("behavior");
    if (id === "edit") showProp("detail");
    if (id === "settings") openSettings();
  };
  $$("[data-rail]").forEach((b) => b.addEventListener("click", () => railTo(b.dataset.rail)));
  function openSettings() {
    const dialog = document.createElement("dialog");
    dialog.id = "mmSettingsDialog";
    const h = document.createElement("h3");
    h.textContent = "Settings";
    const list = document.createElement("div");
    list.className = "worldChoices";
    const option = function (words, on, flip) {
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-pressed", String(on()));
      b.textContent = words;
      b.addEventListener("click", () => (flip(), b.setAttribute("aria-pressed", String(on()))));
      list.appendChild(b);
    };
    option("Show the grid", () => grid.visible, () => gridButton.click());
    option("Snap to steps (0.05, 15°)", () => snap, () => snapButton.click());
    option("See it as wires (wireframe)", () => wire, () => ((wire = !wire), redraw()));
    const buttons = document.createElement("div");
    buttons.className = "askButtons";
    const ok = document.createElement("button");
    ok.type = "button";
    ok.className = "primary";
    ok.textContent = "Done";
    ok.addEventListener("click", () => dialog.close());
    buttons.appendChild(ok);
    dialog.append(h, list, buttons);
    dialog.addEventListener("close", () => dialog.remove());
    document.body.appendChild(dialog);
    dialog.showModal();
  }

  // ----- Layers / parts -----
  const tree = $(".mmTree");
  function layers() {
    $(".mmLayersTitle").textContent = "Layers / Parts (" + model.parts.length + ")";
    tree.textContent = "";
    const root = document.createElement("li");
    root.className = "mmTreeRoot";
    root.append(iconElement("folder-open"), document.createTextNode(" " + (name || "My model")));
    tree.appendChild(root);
    model.parts.forEach(function (q, n) {
      const li = document.createElement("li");
      li.setAttribute("role", "treeitem");
      li.setAttribute("aria-selected", String(n === at));
      const pick = document.createElement("button");
      pick.type = "button";
      pick.className = "mmTreePick";
      pick.dataset.part = String(n);
      pick.append(iconElement("box"), document.createTextNode(" " + nameOfPart(q)));
      pick.addEventListener("click", () => ((at = n), update()));
      const eye = document.createElement("button");
      eye.type = "button";
      eye.className = "mmTreeEye";
      eye.title = q.h ? "Show it" : "Hide it (while you work)";
      eye.setAttribute("aria-label", eye.title);
      eye.setAttribute("aria-pressed", String(Boolean(q.h)));
      eye.appendChild(iconElement(q.h ? "eye-off" : "eye"));
      eye.addEventListener("click", () => change(() => (model.parts[n].h = !q.h || undefined)));
      const lock = document.createElement("button");
      lock.type = "button";
      lock.className = "mmTreeLock";
      lock.title = q.l ? "Unlock it" : "Lock it (no handles, can't be moved by accident)";
      lock.setAttribute("aria-label", lock.title);
      lock.setAttribute("aria-pressed", String(Boolean(q.l)));
      lock.appendChild(iconElement(q.l ? "lock" : "lock-open"));
      lock.addEventListener("click", () => change(() => (model.parts[n].l = !q.l || undefined)));
      li.append(pick, eye, lock);
      tree.appendChild(li);
    });
  }
  // ----- Views (front, side, top, wires) -----
  const views = $(".mmViews");
  for (const [id, words, dir] of /** @type {Array<[string, string, number[] | null]>} */ ([["front", "Front", [0.35, 0.3, 1]], ["side", "Side", [1, 0.3, 0.05]], ["top", "Top", [0.01, 1, 0.05]], ["wire", "Wireframe", null]])) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mmView";
    b.dataset.view = id;
    b.append(iconElement(id === "wire" ? "grid-3x3" : id === "top" ? "chevron-down" : "eye"), Object.assign(document.createElement("span"), { textContent: words }));
    b.addEventListener("click", function () {
      if (dir) {
        look(dir);
        fit();
      } else {
        wire = !wire;
        b.setAttribute("aria-pressed", String(wire));
        redraw();
      }
    });
    views.appendChild(b);
  }
  // ----- Model info -----
  function info() {
    const i = modelInfo(model);
    const dl = $(".mmInfoList");
    dl.textContent = "";
    for (const [k, v] of [["Polygons", i.tris.toLocaleString()], ["Parts", String(i.parts)], ["Materials", String(i.materials)], ["Size (m)", i.size.join(" × ")]]) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      dl.append(dt, dd);
    }
    const badge = $(".mmBadge");
    badge.textContent = "";
    badge.classList.toggle("heavy", !i.light);
    badge.append(iconElement(i.light ? "circle-check" : "triangle-alert"), document.createTextNode(i.light ? " Optimised" : " Heavy: fewer parts would be faster"));
  }
  // ----- In-world preview: your model in a little garden, next to someone your size -----
  const preview = (function () {
    const pc = $(".mmPreviewCanvas");
    if (lowQuality) {
      $(".mmPreview").hidden = true;
      return { later() {}, stop() {} };
    }
    let r2 = null;
    try {
      r2 = new THREE.WebGLRenderer({ canvas: pc, antialias: true });
    } catch (problem) {
      $(".mmPreview").hidden = true;
      return { later() {}, stop() {} };
    }
    r2.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    r2.outputColorSpace = THREE.SRGBColorSpace;
    r2.toneMapping = THREE.ACESFilmicToneMapping;
    const s2 = new THREE.Scene();
    s2.background = new THREE.Color(0xbfe6ff);
    s2.add(new THREE.HemisphereLight(0xfff4e6, 0x9ccf7a, 1.8));
    const sun2 = new THREE.DirectionalLight(0xfff0dc, 2);
    sun2.position.set(-3, 5, 4);
    s2.add(sun2);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(4, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x93d873, roughness: 1 }));
    s2.add(ground);
    // a few flowers, a cobbled path, a little person for size (you're 1.25 tall)
    const petal = new THREE.MeshStandardMaterial({ color: 0xf783ac });
    const lilac = new THREE.MeshStandardMaterial({ color: 0xb197fc });
    for (let n = 0; n < 18; n++) {
      const a = n * 2.4;
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 1), n % 2 ? petal : lilac);
      f.position.set(Math.sin(a) * (1.3 + (n % 3) * 0.4), 0.12, Math.cos(a) * (1.3 + (n % 3) * 0.4) - 0.6);
      s2.add(f);
    }
    for (let n = 0; n < 6; n++) {
      const st = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.04, 0.32, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xdcd5dc }));
      st.position.set(-0.2 + (n % 2) * 0.46, 0.02, 1.3 - n * 0.36);
      s2.add(st);
    }
    const person = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.45, 6, 14), new THREE.MeshStandardMaterial({ color: 0xb9a8ec }));
    body.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffd8c2 }));
    head.position.y = 1.0;
    person.add(body, head);
    person.position.set(-1.0, 0, 0.2);
    s2.add(person);
    // (where you see it: a sunny garden, at sunset, or at night: glowing parts shine)
    const times = [
      { name: "Garden", sky: 0xbfe6ff, hemi: 1.8, sun: 0xfff0dc, power: 2, ground: 0x93d873 },
      { name: "Sunset", sky: 0xffc9a8, hemi: 1.1, sun: 0xff9f6b, power: 1.5, ground: 0x8fc46a },
      { name: "Night", sky: 0x1d2340, hemi: 0.35, sun: 0x9db4ff, power: 0.3, ground: 0x3d5c45 },
    ];
    let time = 0;
    const hemi2 = s2.children.find((x) => x.isHemisphereLight);
    const setTime = function (n) {
      time = (n + times.length) % times.length;
      const t = times[time];
      s2.background = new THREE.Color(t.sky);
      hemi2.intensity = t.hemi;
      sun2.color.setHex(t.sun);
      sun2.intensity = t.power;
      ground.material.color.setHex(t.ground);
      $(".mmPreviewWhere").textContent = " · " + t.name;
    };
    $$("[data-preview]").forEach((b) => b.addEventListener("click", () => setTime(time + Number(b.dataset.preview))));
    setTime(0);
    const c2 = new THREE.PerspectiveCamera(36, 1.6, 0.1, 40);
    let copy = null;
    let wait = null;
    let turn = 0;
    let going = true;
    const draw = function () {
      if (!going) return;
      requestAnimationFrame(draw);
      if (document.hidden) return;
      turn += 0.004;
      const w = pc.clientWidth || 200;
      const h = pc.clientHeight || 120;
      if (pc.width !== Math.round(w * r2.getPixelRatio())) r2.setSize(w, h, false);
      c2.aspect = w / h;
      c2.updateProjectionMatrix();
      c2.position.set(Math.sin(turn) * 3.2, 1.7, Math.cos(turn) * 3.2);
      c2.lookAt(-0.3, 0.55, 0);
      r2.render(s2, c2);
    };
    requestAnimationFrame(draw);
    return {
      later() {
        clearTimeout(wait);
        wait = setTimeout(function () {
          if (copy) s2.remove(copy);
          copy = buildModel(model, pictures);
          s2.add(copy);
        }, 250);
      },
      stop() {
        going = false;
        clearTimeout(wait);
        r2.dispose();
      },
    };
  })();

  // ----- Keeping the panels right -----
  function panel() {
    const q = model.parts[at];
    $$(".mmPart").forEach((el) => (el.hidden = !q));
    $(".mmNone").hidden = Boolean(q) || propNow === "behavior";
    if (q) {
      sliderValues();
      colourBox.querySelectorAll(".mmColour").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.colour === q.c)));
      more.value = q.c;
      matBox.querySelectorAll("[data-material]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.material === q.m)));
      patBox.querySelectorAll("[data-pattern]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pattern === (q.t || ""))));
      if (document.activeElement !== partName) partName.value = q.n || (q.s === "mesh" ? "Mesh" : (shapeOf(q.s) || {}).name || "");
      if (!wheelDrag) hsv = toHsv(q.c);
      drawWheel();
      if (document.activeElement !== hexBox) hexBox.value = q.c.toUpperCase();
    }
    if (document.activeElement !== metaName) metaName.value = name;
    catBox.value = model.cat || "";
    tags();
    seatBox.checked = Boolean(model.seat);
    $(".mmSeatHeight").hidden = !model.seat;
    if (model.seat) seatHeight.value = String(model.seat.y);
    $('[data-mm="undo"]').disabled = !undoList.length;
    $('[data-mm="redo"]').disabled = !redoList.length;
    $$("[data-shape]").forEach((b) => (b.disabled = model.parts.length >= MOST_PARTS));
    layers();
    info();
  }

  // Tap a part in the view to pick it (not when you've just dragged)
  let down = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerup", function (e) {
    if (editing || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || !shown || gizmo.dragging) return;
    if (gizmo.axis) return; // (on a handle)
    const r = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(shown.children.filter((m) => m.visible), false)[0];
    at = hit ? hit.object.userData.part : -1;
    update();
  });
  // ----- Edit Mode (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): the picked part's shape, edited; Done gives it back as a
  // mesh part (one step in the undo). Model Maker's panels, keys, picking and handles step aside while it's open -----
  // (editing: declared before applySnap, which reads it)
  function enterEdit() {
    const q = model.parts[at];
    if (editing) return;
    if (!q) return window.tellUser("Pick a part first", { words: "Tap the part whose shape you want to change, then Edit shape." });
    if (q.l || q.h) return window.tellUser("That part is " + (q.l ? "locked" : "hidden"), { words: "Unlock it or show it (Layers) to change its shape." });
    let start;
    let angle = q.ma;
    if (q.s === "mesh") {
      // (its size, if you sized it after editing, folded into its points too: Edit Mode works at its real size)
      const m = decodeMesh({ mv: q.mv, mf: q.mf });
      start = m && { points: m.points.map((p) => [p[0] * q.k[0], p[1] * q.k[1], p[2] * q.k[2]]), faces: m.faces };
    } else {
      const g = geometryOf(q);
      const got = meshOfTriangles({ positions: g.attributes.position.array, normals: g.attributes.normal && g.attributes.normal.array, index: g.index && g.index.array }, q.k);
      start = got.mesh;
      angle = got.angle;
    }
    if (!start) return;
    // (the final review: a few shapes at odd sizes don't join into a whole mesh: said plainly, never "too many points")
    if (!wholeMesh(start).ok) return window.tellUser("This shape can't be edited at this size", { words: "Change its size a little, then try Edit shape again." });
    let otherTriangles = 0;
    const others = model.parts.reduce(function (n, x, i) {
      if (i === at || x.s !== "mesh") return n;
      const m = decodeMesh({ mv: x.mv, mf: x.mf });
      if (!m) return n;
      otherTriangles += countMesh(m).triangles;
      return n + m.points.length;
    }, 0);
    if (otherTriangles + countMesh(start).triangles > MOST_TRIANGLES)
      return window.tellUser("Too many triangles to edit", { words: "Together with the model's other edited parts, this shape would be over " + MOST_TRIANGLES.toLocaleString() + " triangles." });
    if (others + start.points.length > MOST_POINTS)
      return window.tellUser("Too many points to edit", { words: "This shape has " + start.points.length.toLocaleString() + " points and the model's other edited parts " + others.toLocaleString() + ": together they'd be over " + MOST_POINTS.toLocaleString() + "." });
    const index = at;
    box.classList.add("mmEditing");
    gizmo.detach();
    gizmo.setTranslationSnap(null); // (Edit Mode's moves step from where each drag starts, not to Model Maker's grid)
    editing = openEditMode({
      THREE, scene, camera, canvas, controls, gizmo,
      stage: $(".mmStage"),
      part: q,
      mesh: start,
      material: materialOf(q, pictures),
      otherPoints: others,
      otherTriangles, // (stage 2: the tools keep within the triangles left too)
      snap: () => snap, // (stage 3: Edit Mode steps moves itself, from the drag's start)
      geometryFor: (m) => geometryOfMesh(m, angle), // (made fresh each time: Edit Mode gives each one back)
      onDone(mesh, edited) {
        editing = null;
        applySnap(); // (Model Maker's own snapping back)
        box.classList.remove("mmEditing");
        const part = model.parts[index];
        const back = box.querySelector('[data-tool="editshape"]');
        if (back) back.focus({ preventScroll: true }); // (the keyboard back where it was)
        if (!part || !edited) return update(); // (R1: a shape only looked at in Edit Mode stays the shape it was)
        // (a shape you went into becomes a mesh part from then on: the same look, its size folded into its points)
        change(function () {
          delete part.e;
          Object.assign(part, { s: "mesh", ma: angle, k: [1, 1, 1] }, encodeMesh(mesh));
        });
      },
    });
    redraw();
    panel();
  }
  // Keys: Ctrl+Z / Ctrl+Y, Delete, W E R (move, turn, size), Q (pick)
  const keys = function (e) {
    if (editing || !box.isConnected || document.querySelector("dialog[open]")) return; // (Edit Mode has its own keys)
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && e.key.toLowerCase() === "z") (e.preventDefault(), $('[data-mm="undo"]').click());
    else if (ctrl && e.key.toLowerCase() === "y") (e.preventDefault(), $('[data-mm="redo"]').click());
    else if (ctrl && e.key.toLowerCase() === "d") (e.preventDefault(), actions.querySelector('[data-act="copy"]').click());
    else if (ctrl) return;
    else if (e.key === "Delete" || e.key === "Backspace") actions.querySelector('[data-act="remove"]').click();
    else if (e.key === "Tab" && canvas.matches(":hover")) (e.preventDefault(), enterEdit());
    else if (e.key === "q") setTool("select");
    else if (e.key === "w") setTool("move");
    else if (e.key === "e") setTool("turn");
    else if (e.key === "r") setTool("size");
  };
  document.addEventListener("keydown", keys);

  // Draw a shape (for "Draw a shape"): a finger or the mouse, then Done
  function drawOutline() {
    return new Promise(function (done) {
      const dialog = document.createElement("dialog");
      dialog.id = "mmDrawDialog";
      const h = document.createElement("h3");
      h.textContent = "Draw a shape";
      const p = document.createElement("p");
      p.className = "makerAddAbout";
      p.textContent = "Draw round it in one go (a star, a heart, a letter…). It becomes a part you can make thick.";
      const pad = document.createElement("canvas");
      pad.className = "mmPad";
      pad.width = pad.height = 480;
      const g = pad.getContext("2d");
      const clear = function () {
        g.fillStyle = "#ffffff";
        g.fillRect(0, 0, 480, 480);
        g.strokeStyle = "#eadcd3";
        for (let i = 60; i < 480; i += 60) {
          g.beginPath();
          g.moveTo(i, 0);
          g.lineTo(i, 480);
          g.moveTo(0, i);
          g.lineTo(480, i);
          g.stroke();
        }
      };
      clear();
      let points = [];
      let drawing = false;
      const spot = (e) => {
        const r = pad.getBoundingClientRect();
        return [((e.clientX - r.left) / r.width) * 480, ((e.clientY - r.top) / r.height) * 480];
      };
      pad.addEventListener("pointerdown", function (e) {
        drawing = true;
        points = [spot(e)];
        clear();
        try {
          pad.setPointerCapture(e.pointerId);
        } catch (problem) {
          // (fine)
        }
      });
      pad.addEventListener("pointermove", function (e) {
        if (!drawing) return;
        const s = spot(e);
        const last = points[points.length - 1];
        if (Math.hypot(s[0] - last[0], s[1] - last[1]) < 3) return;
        points.push(s);
        g.strokeStyle = "#7048e8";
        g.lineWidth = 6;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(last[0], last[1]);
        g.lineTo(s[0], s[1]);
        g.stroke();
      });
      const stop = () => (drawing = false);
      pad.addEventListener("pointerup", stop);
      pad.addEventListener("pointercancel", stop);
      const buttons = document.createElement("div");
      buttons.className = "askButtons";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.textContent = "Cancel";
      const ok = document.createElement("button");
      ok.type = "button";
      ok.className = "primary";
      ok.textContent = "Done";
      let answer = null;
      cancel.addEventListener("click", () => dialog.close());
      ok.addEventListener("click", function () {
        answer = outlineFrom(points, 480);
        if (!answer) return window.tellUser("Draw a bigger shape", { words: "Draw all the way round it, in one go." });
        dialog.close();
      });
      buttons.append(cancel, ok);
      dialog.append(h, p, pad, buttons);
      dialog.addEventListener("close", () => (dialog.remove(), done(answer)));
      document.body.appendChild(dialog);
      dialog.showModal();
      dialog.drawPoints = (list) => (points = list); // (for tests)
    });
  }

  // ----- Save, publish, close -----
  function picture() {
    // the model on its own, from the front corner, for the tray
    /** @type {any[]} */
    const was = [grid.visible, picked.visible, seatMark.visible, floor.visible, scene.background, gizmoHelper.visible];
    grid.visible = picked.visible = seatMark.visible = floor.visible = gizmoHelper.visible = false;
    scene.background = null;
    const whole = buildModel(model, pictures);
    const shownWas = shown.visible;
    shown.visible = false;
    scene.add(whole);
    const shot = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
    const b = new THREE.Box3().setFromObject(whole);
    const middle = b.getCenter(new THREE.Vector3());
    const radius = Math.max(0.3, b.getSize(new THREE.Vector3()).length() / 2);
    const d = radius / Math.sin((32 * Math.PI) / 360);
    shot.position.set(middle.x + d * 0.55, middle.y + d * 0.5, middle.z + d * 0.67);
    shot.lookAt(middle);
    const size = renderer.getSize(new THREE.Vector2());
    renderer.setSize(128, 128, false);
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, shot);
    const url = renderer.domElement.toDataURL("image/png");
    renderer.setSize(size.x, size.y, false);
    scene.remove(whole);
    shown.visible = shownWas;
    [grid.visible, picked.visible, seatMark.visible, floor.visible] = was;
    scene.background = was[4];
    gizmoHelper.visible = was[5];
    return url;
  }
  $(".mmName").addEventListener("input", function () {
    name = this.value;
    metaName.value = name;
    changed = true;
    layers();
  });
  $('[data-mm="undo"]').addEventListener("click", function () {
    if (!undoList.length) return;
    redoList.push(JSON.stringify({ model, at }));
    restore(undoList.pop());
    update();
  });
  $('[data-mm="redo"]').addEventListener("click", function () {
    if (!redoList.length) return;
    undoList.push(JSON.stringify({ model, at }));
    restore(redoList.pop());
    update();
  });
  let saving = false;
  async function save(publish) {
    if (saving) return false;
    if (editing) editing.close(); // (what's being edited, saved too)
    if (!model.parts.length) {
      window.tellUser("Add a part first", { words: "A model needs at least one part." });
      return false;
    }
    saving = true;
    try {
      if (unread && (await newerSunrise())) {
        window.tellUser("Reload to save", { words: "Sunrise has been updated since this page opened, and this model has parts this page can't read. Reload the page, then open the model again: saving here would lose them." });
        return false;
      }
      await o.onSave({ name: (name || "").trim().slice(0, 40) || "My model", model: cleanModel(model), thumbnail: picture(), publish: Boolean(publish) });
      changed = false;
      return true;
    } catch (problem) {
      window.tellUser("Not saved", { words: window.friendlyError ? window.friendlyError(problem) : String(problem) });
      return false;
    } finally {
      saving = false;
    }
  }
  $('[data-mm="save"]').addEventListener("click", async function () {
    if (await save(false)) close();
  });
  $('[data-mm="publish"]').addEventListener("click", async function () {
    if (await save(true)) close();
  });
  $('[data-mm="more"]').addEventListener("click", function (e) {
    const items = [{ icon: "maximize-2", label: "See it all", action: fit }];
    if (o.onDelete) items.push({ icon: "trash-2", label: "Delete this model", action: () => $('[data-mm="delete"]').click() });
    if (typeof window.showMenu === "function") window.showMenu(e.currentTarget, items);
  });
  $('[data-mm="close"]').addEventListener("click", async function () {
    if (editing) editing.close(); // (what you did in Edit Mode counts as a change: asked about below)
    if (changed && !(await window.askYesNo("Close without saving?", { words: "Your changes to this model won't be kept.", yes: "Close", danger: true }))) return;
    close();
  });
  $('[data-mm="delete"]').addEventListener("click", async function () {
    if (o.onDelete && (await o.onDelete())) close();
  });
  function close() {
    if (editing) editing.close();
    running = false;
    document.removeEventListener("keydown", keys);
    sizes.disconnect();
    gizmo.detach();
    gizmo.dispose();
    controls.dispose();
    preview.stop();
    renderer.dispose();
    box.remove();
    if (o.onClose) o.onClose();
  }
  showProp("style");
  railTo("build");
  update();

  // (for tests: what's being made, and the helpers)
  return {
    model: () => cleanModel(model),
    pick: (n) => ((at = n), update()),
    picked: () => at,
    tool: (id) => (id ? setTool(id) : tool),
    gizmo: () => gizmo,
    info: () => modelInfo(model),
    save,
    close,
    set: (fn) => change(() => fn(model.parts[at], model)),
    edit: () => (enterEdit(), editing), // (Edit Mode on the picked part: its handle, or null)
    editing: () => editing,
    camera,
    renderer, // (tests: draw calls and triangles)
    canvas,
  };
}
