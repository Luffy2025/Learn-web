// Sunrise World: the garden drawn (docs/design/CORE_GARDEN_PRD.md, T1.6). The island's plants as instanced layers added
// to the island's scene (as features/pets adds your pet): one layer for each part of each model in use, so hundreds of
// plants are a handful of draw calls; a wilted plant paler and drooping (its own colour and tilt, no extra layer).
// Each plant stands with its foot (the model's origin) on the soil it's given. Rebuilt only when a plant is added, goes,
// or moves on a stage, or you've walked a way (the feature looks).
// A level-of-detail budget, as games keep one: the nearest plants in full (up to `full` triangles in all), the next ones
// as a light stand-in (up to `light`), the rest not drawn; only full ones cast shadows: so a garden of any size stays
// within PERFORMANCE.md's 300,000 triangles on a phone.
// Little animations (the product owner: "add growing animations"): a new plant, or one moving on a stage, grows in
// with a springy overshoot; a watered one wiggles happily; only the moving ones are touched each frame. And a soft ring
// on the soil showing what your tool will act on (the product owner: "highlight the plant I'm removing or watering").
//   const garden = drawGarden(game.shown, assets, { full, light }) → { set(plants), tick(dt), wiggle(id),
//     ring(x, y, z, colour) (null: hide it), remove() }
//   plants, nearest first: [{ id, model (a registry id), light (its stand-in's id), lightSize, x, y, z, turn, size, wilted }]
import { THREE } from "../../render/engine3d.js";

const WILTED = new THREE.Color(0.78, 0.74, 0.62); // (paler, drier)
const WELL = new THREE.Color(1, 1, 1);
const GROW = 0.75; // (seconds: growing in)
const WIGGLE = 0.9; // (seconds: a happy wiggle)
const trianglesOf = (t) => t.parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count : p.geometry.attributes.position.count) / 3, 0);
// (growing in: from small, past its size a little, back: an elastic ease)
const springy = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * Math.PI * 2.4));

export function drawGarden(shown, assets, budget) {
  const FULL = (budget && budget.full) || 120000; // (triangles: the plants drawn in full)
  const LIGHT = (budget && budget.light) || 50000; // (triangles: their stand-ins)
  const root = new THREE.Group();
  root.name = "garden";
  shown.view.scene.add(root);
  let made = []; // (the layers now)
  let wanted = 0; // (the last set: a newer one wins if models load out of order)
  let where = new Map(); // (each plant's id → its instances: [{ layer, i, p, part }])
  let was = new Map(); // (each plant's id → what it was drawn as last time: to see what's new or moved on)
  let drawnOnce = false; // (the island's first drawing doesn't animate: its plants were already there)
  const moving = new Map(); // (id → { kind: "grow" | "wiggle", t })
  const matrix = new THREE.Matrix4();
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const tilt = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3(1, 0, 0);
  const forward = new THREE.Vector3(0, 0, 1);
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();

  // (the soft ring showing what your tool will act on)
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.36, 32).rotateX(-Math.PI / 2), ringMaterial);
  ring.renderOrder = 2;
  ring.visible = false;
  root.add(ring);
  let ringTime = 0;

  // (one plant's matrix for one of its parts: where it stands, its turn, wilting, and how far through an animation)
  function matrixFor(p, part, anim) {
    turn.setFromAxisAngle(up, p.turn || 0);
    if (p.wilted) turn.multiply(tilt.setFromAxisAngle(side, 0.28)); // (drooping)
    let k = p.size || 1;
    let squash = p.wilted ? 0.85 : 1;
    if (anim && anim.kind === "grow") k *= Math.max(0.05, springy(anim.t / GROW));
    if (anim && anim.kind === "wiggle") {
      const w = anim.t / WIGGLE;
      turn.multiply(tilt.setFromAxisAngle(forward, Math.sin(w * Math.PI * 5) * 0.22 * (1 - w))); // (side to side, dying away)
      squash *= 1 + Math.sin(w * Math.PI * 3) * 0.08 * (1 - w);
    }
    place.compose(at.set(p.x, p.y, p.z), turn, scale.set(k, k * squash, k));
    return matrix.multiplyMatrices(place, part.matrix);
  }

  async function set(plants) {
    const mine = ++wanted;
    // (each model's parts, once)
    const ids = new Set();
    for (const p of plants) ids.add(p.model).add(p.light || p.model);
    const templates = new Map();
    await Promise.all([...ids].map((id) => assets.template(id).then((t) => templates.set(id, t), () => null)));
    if (mine !== wanted) return; // (a newer set came while these loaded)
    // (nearest first: full while the budget lasts, then stand-ins, then nothing)
    let full = 0;
    let light = 0;
    const byModel = new Map();
    for (const p of plants) {
      const t = templates.get(p.model);
      const l = templates.get(p.light || p.model);
      let use = null;
      if (t && full + trianglesOf(t) <= FULL) (full += trianglesOf(t)), (use = { key: p.model + "|full", id: p.model, p, far: false });
      else if (l && light + trianglesOf(l) <= LIGHT) (light += trianglesOf(l)), (use = { key: (p.light || p.model) + "|light", id: p.light || p.model, p: Object.assign({}, p, { size: p.lightSize || p.size }), far: true });
      if (!use) continue;
      if (!byModel.has(use.key)) byModel.set(use.key, { id: use.id, far: use.far, list: [] });
      byModel.get(use.key).list.push(use.p);
    }
    // (what's new, or moved on a stage, grows in; the first drawing of the island doesn't animate)
    const first = !drawnOnce;
    drawnOnce = true;
    const now = new Map();
    for (const p of plants) {
      const what = p.model + "|" + (p.size || 1);
      now.set(p.id, what);
      if (!first && was.get(p.id) !== what) moving.set(p.id, { kind: "grow", t: 0 });
    }
    for (const id of moving.keys()) if (!now.has(id)) moving.delete(id);
    was = now;
    clear();
    where = new Map();
    for (const { id, far, list } of byModel.values()) {
      const t = templates.get(id);
      if (!t) continue;
      for (const part of t.parts) {
        const layer = new THREE.InstancedMesh(part.geometry, part.material, list.length);
        layer.castShadow = !far; // (stand-ins: no shadows)
        layer.receiveShadow = true;
        if (moving.size) layer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        list.forEach(function (p, i) {
          layer.setMatrixAt(i, matrixFor(p, part, moving.get(p.id)));
          layer.setColorAt(i, p.wilted ? WILTED : WELL);
          if (!where.has(p.id)) where.set(p.id, []);
          where.get(p.id).push({ layer, i, p, part });
        });
        layer.instanceMatrix.needsUpdate = true;
        if (layer.instanceColor) layer.instanceColor.needsUpdate = true;
        layer.computeBoundingSphere();
        root.add(layer);
        made.push(layer);
      }
    }
  }
  // Each frame: the plants that are moving (only those), and the ring's gentle pulse
  function tick(dt) {
    const step = Math.min(dt || 0, 0.1);
    if (ring.visible) {
      ringTime += step;
      const k = 1 + Math.sin(ringTime * 5) * 0.08;
      ring.scale.set(k, 1, k);
      ringMaterial.opacity = 0.65 + Math.sin(ringTime * 5) * 0.2;
    }
    if (!moving.size) return;
    const touched = new Set();
    for (const [id, anim] of moving) {
      anim.t += step;
      const done = anim.t >= (anim.kind === "grow" ? GROW : WIGGLE);
      for (const e of where.get(id) || []) {
        e.layer.setMatrixAt(e.i, matrixFor(e.p, e.part, done ? null : anim));
        touched.add(e.layer);
      }
      if (done) moving.delete(id);
    }
    for (const layer of touched) layer.instanceMatrix.needsUpdate = true;
  }
  function clear() {
    for (const layer of made) {
      root.remove(layer);
      layer.dispose(); // (its instance buffers; the shapes and materials are the shared model's)
    }
    made = [];
  }
  return {
    set,
    tick,
    wiggle(id) {
      if (where.has(id)) moving.set(id, { kind: "wiggle", t: 0 });
    },
    ring(x, y, z, colour) {
      ring.visible = colour !== null && colour !== undefined;
      if (!ring.visible) return;
      ring.position.set(x, y + 0.02, z);
      ringMaterial.color.setHex(colour);
    },
    remove() {
      wanted++;
      clear();
      ring.geometry.dispose();
      ringMaterial.dispose();
      shown.view.scene.remove(root);
    },
    yOf(id) {
      // (where a plant's foot is drawn: the tests)
      const e = where.get(id);
      return e ? e[0].p.y : null;
    },
    get layers() {
      return made.length;
    },
    get moving() {
      return moving.size;
    },
  };
}
