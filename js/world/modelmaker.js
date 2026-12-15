// Sunrise World: Model Maker (docs/WORLD-PLAN.md, phase 6)
//
// Make your own 3D things out of parts: boxes, balls, cylinders, cones,
// wedges, and shapes you draw (they're pushed out into 3D: "extruded").
// Move, size and turn each part, give it a colour and a material (plain,
// wood, stone, metal, glass, shiny, or one of your drawings on it), copy
// it, mirror it. Start from a template (a chair, a table, a lamp, a sign)
// or from nothing. A model can be a seat ("Sit on it"). Saved on the
// server (custom_models, update 32), then it's in Build → My models, and
// you place it like anything else (as "custom.<its id>").
//
// A model is data, never code:
//   { v: 1, parts: [{ s: shape (box ball cyl cone wedge ext), p: [x, y, z]
//     (tiles; y up from the ground), r: [x, y, z] (turns, degrees),
//     k: [width, height, depth], c: "#rrggbb", m: material, d: drawing id
//     (m "drawing"), e: [[x, y], …] (ext: the drawn outline, -0.5 … 0.5) }],
//     seat: { y } (how high you sit) or null }
//   buildModel(data, pictures) → a Group (pictures: drawing id → image)
//   openModelMaker(host, options) → the editor, on top of the island

import { THREE } from "./engine3d.js";
import { OrbitControls } from "../vendor/three/OrbitControls.js";
import { cottageTextures } from "./cottage.js";

export const MOST_PARTS = 200;
export const shapes = [
  { id: "box", name: "Box", icon: "box" },
  { id: "ball", name: "Ball", icon: "circle" },
  { id: "cyl", name: "Cylinder", icon: "cylinder" },
  { id: "cone", name: "Cone", icon: "cone" },
  { id: "wedge", name: "Wedge", icon: "triangle" },
  { id: "ext", name: "Draw a shape", icon: "pencil" },
];
export const materials = [
  { id: "plain", name: "Plain" },
  { id: "wood", name: "Wood" },
  { id: "stone", name: "Stone" },
  { id: "metal", name: "Metal" },
  { id: "glass", name: "Glass" },
  { id: "shiny", name: "Shiny" },
  { id: "drawing", name: "A drawing" },
];
export const colours = ["#ffffff", "#3b2a26", "#e03131", "#ff922b", "#ffd43b", "#51cf66", "#2b8a3e", "#4dabf7", "#1c3d7a", "#b197fc", "#f783ac", "#c8925a"];

const part = (s, p, k, c, m, r) => ({ s, p, r: r || [0, 0, 0], k, c: c || "#c8925a", m: m || "plain" });
export const templates = [
  {
    id: "chair",
    name: "Chair",
    model: {
      v: 1,
      seat: { y: 0.46 },
      parts: [
        part("box", [0, 0.42, 0], [0.62, 0.08, 0.6], "#c8925a", "wood"),
        part("box", [-0.25, 0.19, -0.24], [0.07, 0.38, 0.07], "#c8925a", "wood"),
        part("box", [0.25, 0.19, -0.24], [0.07, 0.38, 0.07], "#c8925a", "wood"),
        part("box", [-0.25, 0.19, 0.24], [0.07, 0.38, 0.07], "#c8925a", "wood"),
        part("box", [0.25, 0.19, 0.24], [0.07, 0.38, 0.07], "#c8925a", "wood"),
        part("box", [0, 0.8, -0.27], [0.62, 0.62, 0.07], "#c8925a", "wood"),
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
        part("box", [0, 0.74, 0], [1.0, 0.08, 0.8], "#c8925a", "wood"),
        part("box", [-0.42, 0.35, -0.32], [0.08, 0.7, 0.08], "#c8925a", "wood"),
        part("box", [0.42, 0.35, -0.32], [0.08, 0.7, 0.08], "#c8925a", "wood"),
        part("box", [-0.42, 0.35, 0.32], [0.08, 0.7, 0.08], "#c8925a", "wood"),
        part("box", [0.42, 0.35, 0.32], [0.08, 0.7, 0.08], "#c8925a", "wood"),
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
        part("cyl", [0, 0.03, 0], [0.36, 0.06, 0.36], "#3b2a26", "metal"),
        part("cyl", [0, 0.68, 0], [0.06, 1.3, 0.06], "#3b2a26", "metal"),
        part("cone", [0, 1.45, 0], [0.5, 0.4, 0.5], "#ffd43b", "plain"),
      ],
    },
  },
  {
    id: "sign",
    name: "Sign",
    model: {
      v: 1,
      seat: null,
      parts: [part("box", [0, 0.6, 0], [0.1, 1.2, 0.1], "#c8925a", "wood"), part("box", [0, 1.15, 0.06], [0.9, 0.5, 0.06], "#ffffff", "plain")],
    },
  },
  { id: "empty", name: "Start from nothing", model: { v: 1, seat: null, parts: [part("box", [0, 0.25, 0], [0.5, 0.5, 0.5], "#4dabf7", "plain")] } },
];

// ----- Checking a model (from the server, or the editor): always a good one -----
const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
const round = (v) => Math.round(v * 1000) / 1000;
export function cleanModel(raw) {
  const m = raw && typeof raw === "object" ? raw : {};
  const parts = (Array.isArray(m.parts) ? m.parts : []).slice(0, MOST_PARTS).flatMap(function (q) {
    if (!q || !shapes.some((s) => s.id === q.s)) return [];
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
    if (out.s === "ext") {
      const e = (Array.isArray(q.e) ? q.e : []).slice(0, 64).map((pt) => [round(num(pt && pt[0], -0.5, 0.5, 0)), round(num(pt && pt[1], -0.5, 0.5, 0))]);
      if (e.length < 3) return [];
      out.e = e;
    }
    return [out];
  });
  const seat = m.seat && Number.isFinite(Number(m.seat.y)) ? { y: round(num(m.seat.y, 0.05, 2, 0.45)) } : null;
  return { v: 1, parts, seat };
}

// ----- Building it in 3D -----
const geometries = {};
function geometryOf(q) {
  if (q.s === "ext") {
    const shape = new THREE.Shape(q.e.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
    return g;
  }
  if (geometries[q.s]) return geometries[q.s];
  let g;
  if (q.s === "box") g = new THREE.BoxGeometry(1, 1, 1);
  else if (q.s === "ball") g = new THREE.SphereGeometry(0.5, 20, 14);
  else if (q.s === "cyl") g = new THREE.CylinderGeometry(0.5, 0.5, 1, 24);
  else if (q.s === "cone") g = new THREE.ConeGeometry(0.5, 1, 24);
  else {
    // a wedge: a right-angled triangle, pushed out (a ramp)
    const tri = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(-0.5, 0.5)]);
    g = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false });
    g.translate(0, 0, -0.5);
  }
  geometries[q.s] = g;
  return g;
}
const looks = new Map();
function materialOf(q, pictures) {
  const picture = q.m === "drawing" && pictures && pictures.get(q.d);
  const key = q.m + q.c + (picture ? "|" + q.d : "");
  if (looks.has(key)) return looks.get(key);
  const t = cottageTextures();
  const o = { color: q.c, roughness: 0.8, metalness: 0 };
  if (q.m === "wood") o.map = t.wood;
  if (q.m === "stone") o.map = t.stone;
  if (q.m === "metal") Object.assign(o, { metalness: 0.8, roughness: 0.3 });
  if (q.m === "shiny") Object.assign(o, { roughness: 0.15, metalness: 0.1 });
  if (q.m === "glass") Object.assign(o, { transparent: true, opacity: 0.45, roughness: 0.1 });
  if (picture) {
    const tex = picture.isTexture ? picture : new THREE.Texture(picture);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    Object.assign(o, { map: tex, color: "#ffffff" });
  }
  const m = new THREE.MeshStandardMaterial(o);
  looks.set(key, m);
  return m;
}
export function buildModel(data, pictures) {
  const model = cleanModel(data);
  const group = new THREE.Group();
  model.parts.forEach(function (q, n) {
    const mesh = new THREE.Mesh(geometryOf(q), materialOf(q, pictures));
    mesh.position.fromArray(q.p);
    mesh.rotation.set((q.r[0] * Math.PI) / 180, (q.r[1] * Math.PI) / 180, (q.r[2] * Math.PI) / 180);
    mesh.scale.fromArray(q.k);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.part = n;
    group.add(mesh);
  });
  return group;
}
// The drawings a model shows (to fetch their pictures first)
export const drawingsIn = (data) => [...new Set(cleanModel(data).parts.filter((q) => q.m === "drawing").map((q) => q.d))];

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
//   onSave({ name, model, thumbnail }), onDelete(), onClose() }
export function openModelMaker(host, options) {
  const o = options || {};
  let model = cleanModel(o.model);
  let name = o.name || "My model";
  let at = model.parts.length ? 0 : -1; // (the picked part)
  let changed = false;
  const undoList = [];
  const redoList = [];
  const pictures = new Map(); // (drawing id → image: for parts with a drawing on them)

  // The window
  const box = document.createElement("div");
  box.id = "worldModelMaker";
  box.className = "worldModelMaker";
  box.innerHTML =
    '<div class="mmTop">' +
    '<button type="button" class="mmRound" data-mm="close" title="Close" aria-label="Close"></button>' +
    '<input class="mmName" maxlength="40" aria-label="Your model\'s name" autocomplete="off" />' +
    '<button type="button" class="mmRound" data-mm="undo" title="Undo" aria-label="Undo" disabled></button>' +
    '<button type="button" class="mmRound" data-mm="redo" title="Redo" aria-label="Redo" disabled></button>' +
    '<button type="button" class="mmSave primary" data-mm="save" aria-label="Save"><span>Save</span></button>' +
    "</div>" +
    '<div class="mmStage"><canvas class="mmCanvas" aria-label="Your model in 3D. Drag to turn it, pinch or scroll to zoom, tap a part to pick it."></canvas><p class="mmTip">Tap a part to pick it · drag to turn it round</p></div>' +
    '<div class="mmPanel">' +
    '<div class="mmRow"><b>Add a part</b><div class="mmAdd"></div></div>' +
    '<div class="mmPart">' +
    '<div class="mmRow mmActions"></div>' +
    '<div class="mmRow"><b>Colour</b><div class="mmColours"></div></div>' +
    '<div class="mmRow"><b>Material</b><div class="mmMaterials"></div></div>' +
    '<div class="mmRow mmSliders" data-group="move"><b>Move</b></div>' +
    '<div class="mmRow mmSliders" data-group="size"><b>Size</b></div>' +
    '<div class="mmRow mmSliders" data-group="turn"><b>Turn</b></div>' +
    "</div>" +
    '<p class="mmNone">Pick a part (tap it), or add one.</p>' +
    '<div class="mmRow mmSeatRow"><label class="mmSeat"><input type="checkbox" /> <span>You can sit on it</span></label><span class="mmSeatHeight"></span></div>' +
    '<div class="mmRow"><button type="button" class="mmDelete" data-mm="delete"></button></div>' +
    "</div>";
  host.appendChild(box);
  const $ = (s) => box.querySelector(s);
  setIconLabel($('[data-mm="close"]'), "x");
  setIconLabel($('[data-mm="undo"]'), "undo-2");
  setIconLabel($('[data-mm="redo"]'), "redo-2");
  $('[data-mm="save"]').prepend(iconElement("check"));
  setIconLabel($('[data-mm="delete"]'), "trash-2", "Delete this model");
  $('[data-mm="delete"]').hidden = !o.onDelete;
  $(".mmName").value = name;

  // The 3D preview: its own small view
  const canvas = $(".mmCanvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeaf6ff);
  scene.add(new THREE.HemisphereLight(0xd6ecff, 0xf3d9b1, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d6, 2.2);
  sun.position.set(-3, 6, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);
  // the floor: one tile, with a grid, so sizes make sense
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0x8ed46b, roughness: 0.95 }));
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(3, 6, 0x6aa84f, 0x7fbf5f);
  grid.position.y = 0.002;
  scene.add(grid);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 50);
  camera.position.set(1.8, 1.7, 2.4);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.5, 0);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 0.8;
  controls.maxDistance = 8;
  let shown = null;
  const picked = new THREE.Box3Helper(new THREE.Box3(), 0xff7e5f);
  scene.add(picked);
  const seatMark = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.01, 0.5), new THREE.MeshBasicMaterial({ color: 0xff7e5f, transparent: true, opacity: 0.45 }));
  scene.add(seatMark);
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
  const frame = function () {
    if (!running) return;
    requestAnimationFrame(frame);
    controls.update();
    renderer.render(scene, camera);
  };
  resize();
  requestAnimationFrame(frame);

  function redraw() {
    if (shown) scene.remove(shown);
    shown = buildModel(model, pictures);
    scene.add(shown);
    const mesh = shown.children[at];
    picked.visible = Boolean(mesh);
    if (mesh) {
      mesh.updateMatrixWorld(true);
      picked.box.setFromObject(mesh);
    }
    seatMark.visible = Boolean(model.seat);
    if (model.seat) seatMark.position.set(0, model.seat.y, 0.05);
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
    model = cleanModel(model);
    update();
  };

  // ----- The panel -----
  const add = $(".mmAdd");
  for (const s of shapes) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.shape = s.id;
    b.append(iconElement(s.icon), document.createTextNode(" " + s.name));
    b.addEventListener("click", async function () {
      if (model.parts.length >= MOST_PARTS) return window.tellUser("That's a lot of parts!", { words: "A model can have up to " + MOST_PARTS + " parts." });
      let q;
      if (s.id === "ext") {
        const e = await drawOutline();
        if (!e) return;
        q = { s: "ext", e, p: [0, 0.3, 0], r: [0, 0, 0], k: [0.6, 0.6, 0.12], c: "#b197fc", m: "plain" };
      } else q = { s: s.id, p: [0, 0.25, 0], r: [0, 0, 0], k: [0.5, 0.5, 0.5], c: "#4dabf7", m: "plain" };
      change(() => {
        model.parts.push(q);
        at = model.parts.length - 1;
      });
    });
    add.appendChild(b);
  }
  const actions = $(".mmActions");
  for (const [id, words, icon] of [["copy", "Copy", "copy"], ["mirror", "Mirror", "flip-horizontal-2"], ["next", "Next part", "chevron-right"], ["remove", "Delete", "trash-2"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.act = id;
    b.append(iconElement(icon), document.createTextNode(" " + words));
    b.addEventListener("click", function () {
      const q = model.parts[at];
      if (!q && id !== "next") return;
      if (id === "copy") change(() => (model.parts.push(Object.assign(JSON.parse(JSON.stringify(q)), { p: [q.p[0] + 0.15, q.p[1], q.p[2] + 0.15] })), (at = model.parts.length - 1)));
      // (a mirror copy on the other side: left ↔ right)
      if (id === "mirror") change(() => (model.parts.push(Object.assign(JSON.parse(JSON.stringify(q)), { p: [-q.p[0] || 0.3, q.p[1], q.p[2]], r: [q.r[0], -q.r[1], -q.r[2]], e: q.e ? q.e.map(([x, y]) => [-x, y]).reverse() : undefined })), (at = model.parts.length - 1)));
      if (id === "remove") change(() => (model.parts.splice(at, 1), (at = Math.min(at, model.parts.length - 1))));
      if (id === "next" && model.parts.length) {
        at = (at + 1) % model.parts.length;
        update();
      }
    });
    actions.appendChild(b);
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
  more.setAttribute("aria-label", "Any colour");
  more.addEventListener("change", () => model.parts[at] && change(() => (model.parts[at].c = more.value)));
  colourBox.appendChild(more);
  const matBox = $(".mmMaterials");
  for (const m of materials) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.material = m.id;
    b.textContent = m.name;
    b.addEventListener("click", async function () {
      if (!model.parts[at]) return;
      if (m.id === "drawing") {
        const id = o.pickDrawing ? await o.pickDrawing() : null;
        if (!id) return;
        change(() => Object.assign(model.parts[at], { m: "drawing", d: id }));
      } else change(() => (model.parts[at].m = m.id));
    });
    matBox.appendChild(b);
  }
  // Sliders: move (x, up, z), size (w, h, d), turn (three ways)
  const sliders = [];
  const slider = function (group, words, get, set, lo, hi, step) {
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
    let started = false;
    input.addEventListener("input", function () {
      const q = model.parts[at];
      if (!q) return;
      if (!started) {
        remember(); // (one Undo for one slide)
        started = true;
      }
      set(q, Number(input.value));
      redraw();
    });
    input.addEventListener("change", function () {
      started = false;
      model = cleanModel(model);
      update();
    });
    row.append(span, input);
    box.querySelector('[data-group="' + group + '"]').appendChild(row);
    sliders.push({ input, get });
  };
  slider("move", "Left ↔ right", (q) => q.p[0], (q, v) => (q.p[0] = v), -1.5, 1.5, 0.01);
  slider("move", "Up ↕ down", (q) => q.p[1], (q, v) => (q.p[1] = v), 0, 3, 0.01);
  slider("move", "Front ↔ back", (q) => q.p[2], (q, v) => (q.p[2] = v), -1.5, 1.5, 0.01);
  slider("size", "Wide", (q) => q.k[0], (q, v) => (q.k[0] = v), 0.02, 3, 0.01);
  slider("size", "Tall", (q) => q.k[1], (q, v) => (q.k[1] = v), 0.02, 3, 0.01);
  slider("size", "Deep", (q) => q.k[2], (q, v) => (q.k[2] = v), 0.02, 3, 0.01);
  slider("turn", "Round", (q) => q.r[1], (q, v) => (q.r[1] = v), -180, 180, 5);
  slider("turn", "Tip forward", (q) => q.r[0], (q, v) => (q.r[0] = v), -180, 180, 5);
  slider("turn", "Tip sideways", (q) => q.r[2], (q, v) => (q.r[2] = v), -180, 180, 5);
  // Seat
  const seatBox = $(".mmSeat input");
  const seatHeight = document.createElement("input");
  seatHeight.type = "range";
  seatHeight.min = 0.1;
  seatHeight.max = 1.5;
  seatHeight.step = 0.01;
  seatHeight.setAttribute("aria-label", "How high you sit");
  $(".mmSeatHeight").appendChild(seatHeight);
  seatBox.addEventListener("change", () => change(() => (model.seat = seatBox.checked ? { y: model.seat ? model.seat.y : 0.45 } : null)));
  seatHeight.addEventListener("input", function () {
    if (!model.seat) return;
    model.seat.y = Number(seatHeight.value);
    redraw();
  });
  seatHeight.addEventListener("change", () => change(() => {}));

  function panel() {
    const q = model.parts[at];
    $(".mmPart").hidden = !q;
    $(".mmNone").hidden = Boolean(q);
    if (q) {
      for (const s of sliders) s.input.value = s.get(q);
      colourBox.querySelectorAll(".mmColour").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.colour === q.c)));
      more.value = q.c;
      matBox.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.material === q.m)));
    }
    seatBox.checked = Boolean(model.seat);
    $(".mmSeatHeight").hidden = !model.seat;
    if (model.seat) seatHeight.value = model.seat.y;
    $('[data-mm="undo"]').disabled = !undoList.length;
    $('[data-mm="redo"]').disabled = !redoList.length;
    add.querySelectorAll("button").forEach((b) => (b.disabled = model.parts.length >= MOST_PARTS));
  }

  // Tap a part in the preview to pick it
  let down = null;
  canvas.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
  canvas.addEventListener("pointerup", function (e) {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || !shown) return;
    const r = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(shown.children, false)[0];
    at = hit ? hit.object.userData.part : -1;
    update();
  });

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

  // ----- Save, close -----
  function picture() {
    // the model on its own, from the front corner, for the tray
    const was = [grid.visible, picked.visible, seatMark.visible, floor.visible, scene.background];
    grid.visible = picked.visible = seatMark.visible = floor.visible = false;
    scene.background = null;
    const shot = new THREE.PerspectiveCamera(32, 1, 0.05, 50);
    const b = new THREE.Box3().setFromObject(shown);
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
    [grid.visible, picked.visible, seatMark.visible, floor.visible] = was;
    scene.background = was[4];
    return url;
  }
  $(".mmName").addEventListener("input", function () {
    name = this.value;
    changed = true;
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
  async function save() {
    if (saving) return false;
    if (!model.parts.length) {
      window.tellUser("Add a part first", { words: "A model needs at least one part." });
      return false;
    }
    saving = true;
    try {
      await o.onSave({ name: (name || "").trim().slice(0, 40) || "My model", model: cleanModel(model), thumbnail: picture() });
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
    if (await save()) close();
  });
  $('[data-mm="close"]').addEventListener("click", async function () {
    if (changed && !(await window.askYesNo("Close without saving?", { words: "Your changes to this model won't be kept.", yes: "Close", danger: true }))) return;
    close();
  });
  $('[data-mm="delete"]').addEventListener("click", async function () {
    if (o.onDelete && (await o.onDelete())) close();
  });
  function close() {
    running = false;
    sizes.disconnect();
    controls.dispose();
    renderer.dispose();
    box.remove();
    if (o.onClose) o.onClose();
  }
  update();

  // (for tests: what's being made, and the helpers)
  return {
    model: () => cleanModel(model),
    pick: (n) => ((at = n), update()),
    picked: () => at,
    save,
    close,
    set: (fn) => change(() => fn(model.parts[at], model)),
  };
}
