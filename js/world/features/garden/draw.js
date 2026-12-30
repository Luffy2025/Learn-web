// Sunrise World: the farm's plants drawn in 3D on its field (GARDEN_FARM_PRD.md stage 2b; first made for CORE_GARDEN_PRD.md's
// stage 1). Plants as instanced layers added to the island's scene (as features/pets adds your pet): one layer for each
// part of each model in use, so the whole field is a handful of draw calls; a wilted plant paler and drooping (its own
// colour and tilt, no extra layer). Each plant stands with its foot (the model's origin) on the soil it's given. The
// garden feature sets the plants again only when something changed (a stage moved on, a plot planted, the field moved
// and then still); while the field is dragged they're shifted together as they are (`shift`).
// A level-of-detail budget, as games keep one: the plants in the order given in full (up to `full` triangles in all),
// the next ones as a light stand-in (up to `light`; 0: none), the rest not drawn; only full ones cast shadows. The farm
// asks for all 24 plots in full (at most about 75,000 triangles: PERFORMANCE.md).
// One shared mound (stage 4b; the product owner's "One shared mound"): a crop's own soil mound (its `garden_soil_own`
// part) isn't drawn; one `garden.farm_mound` instance stands under it instead, sized to the crop's own mound, so a field
// of 24 different crops is each kind's plant once and one mound layer (within the phone's draw calls); a crop made
// without a mound (`mound: true`: grades 2 and 3) gets the shared one at its own size. The seed mound is drawn as it is.
// Little animations (the product owner: "add growing animations"): a new plant, or one moving on a stage, grows in
// with a springy overshoot; a tended one wiggles happily; only the moving ones are touched each frame.
//   const garden = drawGarden(game.shown, assets, { full, light }) → { set(plants), soil(cells), tick(dt), wiggle(id), shift(t), remove(),
//     cropUnder(nx, ny), outlines: { set(cells), light(plots), flash(plot), pulse() }, bees(spots, still) }
//   (stage S2: outline cells with `help` are the plots a special plant would help: lavender; bees: a few about each ripe
//   honey bush (spots [{ x, y, z }]), one instanced layer for every bee, moved without making anything each frame; `still`
//   (calm motion): they hover where they are)
//   cells (stage 4a: each upgraded plot's soil): [{ x, y, z, turn, w, d, color }]: one thin tinted layer, one draw call,
//   a little over the soil and drawn with a depth offset (never flickering against it); none while every plot is ordinary
//   plants: [{ id, model (a registry id), light (its stand-in's id), lightSize, x, y, z, turn, size, wilted, template }]
//   (stage 5b2: template: its own parts { parts, box }, made by its feature, used as it is (model: its own id))
//   (one sitting on another (a bug on a crop): on: that plant's id, across and along: shares of its half-width and
//   half-depth (turned with it); it sits on that plant's surface there, found by a ray down onto its model's triangles
//   (nearer its middle if the ray misses; up, a share of its height, if it misses there too))
import { THREE } from "../../render/engine3d.js";

const WILTED = new THREE.Color(0.78, 0.74, 0.62); // (paler, drier)
const WELL = new THREE.Color(1, 1, 1);
// (stage 4c: a rare crop a little brighter and cool (not gold, not the wilted colour); a golden one gold, once ripe; each
// an instance's colour (no draw call more), wilted with them the product of the two)
const RARE = new THREE.Color(1.08, 1.12, 1.25);
const GOLD = new THREE.Color(1.55, 1.25, 0.45);
const tintOf = (p) => {
  const c = (p.wilted ? WILTED : WELL).clone();
  if (p.golden) c.multiply(GOLD);
  else if (p.rare) c.multiply(RARE);
  return c;
};
const GROW = 0.75; // (seconds: growing in)
const WIGGLE = 0.9; // (seconds: a happy wiggle)
const SOIL = "garden_soil_own";
const SHADOW_FROM = 0.3; // (metres: plants at least this tall cast a shadow)
export const MOUND = "garden.farm_mound";
const SEED_SPOT = "garden.plant_mound";
const isSoil = (part) => Boolean(part.material && part.material.name === SOIL);
const trianglesOf = (t) => t.parts.reduce((n, p) => n + (p.geometry.index ? p.geometry.index.count : p.geometry.attributes.position.count) / 3, 0);
// (growing in: from small, past its size a little, back: an elastic ease)
const springy = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * Math.PI * 2.4));

export function drawGarden(shown, assets, budget) {
  const FULL = budget && Number.isFinite(budget.full) ? budget.full : 120000; // (triangles: the plants drawn in full)
  const LIGHT = budget && Number.isFinite(budget.light) ? budget.light : 50000; // (triangles: their stand-ins; 0: none)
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
  const tint = new THREE.Color();
  let soilLayer = null; // (stage 4a: the soil layer, or null)
  let moundOf = []; // (stage 4b: the plants standing on the shared mound: the tests)
  let idsOf = new Map(); // (stage H: each layer's plants by instance: what a tap hit)
  function dropSoil() {
    if (!soilLayer) return;
    root.remove(soilLayer);
    soilLayer.geometry.dispose();
    /** @type {any} */ (soilLayer.material).dispose();
    soilLayer.dispose();
    soilLayer = null;
  }
  function soil(cells) {
    dropSoil();
    if (!cells || !cells.length) return;
    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    soilLayer = new THREE.InstancedMesh(geo, mat, cells.length);
    soilLayer.name = "garden-soil";
    cells.forEach((c, i) => {
      place.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.turn || 0), scale.set(c.w, 1, c.d));
      soilLayer.setMatrixAt(i, place);
      soilLayer.setColorAt(i, tint.set(c.color));
    });
    soilLayer.instanceMatrix.needsUpdate = true;
    if (soilLayer.instanceColor) soilLayer.instanceColor.needsUpdate = true;
    soilLayer.receiveShadow = true;
    soilLayer.computeBoundingSphere();
    root.add(soilLayer);
  }

  // ----- Stage H: while you hold seeds from the hotbar, an outline on each empty plot of yours (where a tap plants):
  // cells [{ x, y, z, turn, w, d, plot }]; one layer, drawn over everything (one behind a tall crop shows too); lit (a
  // press, the mouse, on its way), a coral flash (can't plant there), a pulse (a tap just off the field). The caller
  // leaves out the flash and pulse with calm motion -----
  const RING = { base: new THREE.Color("#fff4d8"), lit: new THREE.Color("#ffd23f"), no: new THREE.Color("#ff6f59"), help: new THREE.Color("#b892ff") };
  const OPACITY = 0.8;
  let rings = null; // (the outlines' layer, or null)
  let ringCells = [];
  let ringLit = new Set();
  let ringFlash = null; // ({ plot, t })
  let ringPulse = -1; // (seconds into a pulse, or -1)
  function dropRings() {
    if (!rings) return;
    root.remove(rings);
    rings.geometry.dispose();
    /** @type {any} */ (rings.material).dispose();
    rings.dispose();
    rings = null;
  }
  function ringColours() {
    if (!rings) return;
    ringCells.forEach((c, i) => rings.setColorAt(i, ringFlash && ringFlash.plot === c.plot ? RING.no : ringLit.has(c.plot) ? RING.lit : c.help ? RING.help : RING.base));
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
  }
  function setRings(cells) {
    dropRings();
    ringCells = cells || [];
    ringFlash = null;
    ringPulse = -1;
    if (!ringCells.length) return;
    // (a square frame, a plot's size: its middle open)
    const shape = new THREE.Shape([new THREE.Vector2(-0.5, -0.5), new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.5, 0.5), new THREE.Vector2(-0.5, 0.5)]);
    shape.holes.push(new THREE.Path([new THREE.Vector2(-0.41, -0.41), new THREE.Vector2(-0.41, 0.41), new THREE.Vector2(0.41, 0.41), new THREE.Vector2(0.41, -0.41)]));
    const geo = new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: OPACITY, depthTest: false, depthWrite: false });
    rings = new THREE.InstancedMesh(geo, mat, ringCells.length);
    rings.name = "garden-outlines";
    rings.renderOrder = 10;
    ringCells.forEach((c, i) => {
      place.compose(at.set(c.x, c.y, c.z), turn.setFromAxisAngle(up, c.turn || 0), scale.set(c.w, 1, c.d));
      rings.setMatrixAt(i, place);
    });
    rings.instanceMatrix.needsUpdate = true;
    ringColours();
    rings.computeBoundingSphere();
    root.add(rings);
  }
  const outlines = {
    set: setRings,
    light(plots) {
      ringLit = new Set(plots || []);
      ringColours();
    },
    flash(plot) {
      ringFlash = { plot, t: 0 };
      ringColours();
    },
    pulse() {
      if (rings) ringPulse = 0;
    },
  };
  function tickRings(step) {
    if (!rings) return;
    if (ringFlash && (ringFlash.t += step) >= 0.6) (ringFlash = null), ringColours();
    if (ringPulse >= 0) {
      ringPulse += step;
      /** @type {any} */ (rings.material).opacity = ringPulse >= 0.7 ? OPACITY : OPACITY + Math.sin((ringPulse / 0.7) * Math.PI * 2) * 0.2;
      if (ringPulse >= 0.7) ringPulse = -1;
    }
  }
  // The first of the garden's plants under a point on the screen (-1 … 1): { plot, distance (from the camera) }, or null
  // (a crop, its mound, straw, a weed or a bug: its plot's)
  const picker = new THREE.Raycaster();
  const screenAt = new THREE.Vector2();
  function cropUnder(nx, ny) {
    if (!made.length) return null;
    picker.setFromCamera(screenAt.set(nx, ny), shown.view.camera);
    for (const hit of picker.intersectObjects(made, false)) {
      const id = (idsOf.get(hit.object) || [])[hit.instanceId];
      const m = id && /^(?:m:)?[pswb](\d+)/.exec(id);
      if (m) return { plot: Number(m[1]), distance: hit.distance };
    }
    return null;
  }

  // (a model's own mound's box (its soil parts), once)
  const soilBoxes = new Map();
  function soilBoxOf(id, t) {
    if (soilBoxes.has(id)) return soilBoxes.get(id);
    const box = new THREE.Box3();
    const b = new THREE.Box3();
    for (const part of t.parts.filter(isSoil)) {
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      box.union(b.copy(part.geometry.boundingBox).applyMatrix4(part.matrix));
    }
    soilBoxes.set(id, box);
    return box;
  }
  // (a model's box, as drawn (its parts placed), once)
  const boxes = new Map();
  function boxOf(id, t) {
    if (boxes.has(id)) return boxes.get(id);
    const box = new THREE.Box3();
    const b = new THREE.Box3();
    for (const part of t.parts) {
      if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
      box.union(b.copy(part.geometry.boundingBox).applyMatrix4(part.matrix));
    }
    boxes.set(id, box);
    return box;
  }
  // (the height of a plant's surface under (x, z): a ray down from above onto its model's triangles, as drawn (its place,
  // turn and size); null: none there. Only for what sits on it (a few bugs), when the plants are set)
  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  const from = new THREE.Vector3();
  function surfaceOf(host, t, x, z, top) {
    const meshes = t.parts.map((part) => {
      const mesh = new THREE.Mesh(part.geometry, part.material);
      mesh.matrixAutoUpdate = false;
      place.compose(at.set(host.x, host.y, host.z), turn.setFromAxisAngle(up, host.turn || 0), scale.setScalar(host.size || 1));
      mesh.matrixWorld.multiplyMatrices(place, part.matrix);
      return mesh;
    });
    ray.set(from.set(x, top, z), down);
    const hit = ray.intersectObjects(meshes, false)[0];
    return hit ? hit.point.y : null;
  }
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
    place.compose(at.set(p.x, p.y, p.z), turn, scale.set(k * (p.sx || 1), k * squash * (p.sy || 1), k * (p.sz || 1)));
    return matrix.multiplyMatrices(place, part.matrix);
  }

  async function set(plants) {
    const mine = ++wanted;
    // (each model's parts, once)
    // (stage 5b2: a plant may bring its own template, made by its feature (the paddock's room and decorations merged):
    // used as it is, never loaded)
    const ids = new Set();
    const own = new Map();
    for (const p of plants) {
      if (p.template) own.set(p.model, p.template);
      else ids.add(p.model).add(p.light || p.model);
    }
    ids.add(MOUND);
    const templates = new Map();
    await Promise.all([...ids].map((id) => assets.template(id).then((t) => templates.set(id, t), () => null)));
    for (const [id, t] of own) templates.set(id, t);
    if (mine !== wanted) return false; // (a newer set came while these loaded)
    // (a model that didn't load (a slow first connection): the plants that use it wait; "missing" tells the feature to
    // try again, never leaving the field empty till something else changes)
    const missing = [...ids].some((id) => !templates.has(id));
    // (the ones sitting on another plant: put on it, by its model's size as drawn)
    const byId = new Map(plants.map((p) => [p.id, p]));
    plants = plants.map((p) => {
      const host = p.on && byId.get(p.on);
      const t = host && templates.get(host.model);
      if (!t) return p;
      const b = boxOf(host.model, t);
      const k = host.size || 1;
      const ax = (p.across || 0) * Math.max(Math.abs(b.min.x), b.max.x) * k;
      const az = (p.along || 0) * Math.max(Math.abs(b.min.z), b.max.z) * k;
      const r = host.turn || 0;
      for (const near of [1, 0.6, 0.3, 0]) {
        const x = host.x + (ax * Math.cos(r) + az * Math.sin(r)) * near;
        const z = host.z + (-ax * Math.sin(r) + az * Math.cos(r)) * near;
        const y = surfaceOf(host, t, x, z, host.y + b.max.y * k + 1);
        if (y !== null) return Object.assign({}, p, { x, y, z });
      }
      return Object.assign({}, p, { y: host.y + b.max.y * k * (p.up === undefined ? 1 : p.up) });
    });
    // (the new layers where they're given: any shift (a drag) is over)
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    // (the shared mound: one instance under each crop, sized to the crop's own mound (or the shared one's own size))
    const moundT = templates.get(MOUND);
    const mounds = [];
    if (moundT) {
      const mb = boxOf(MOUND, moundT);
      for (const p of plants) {
        const t = templates.get(p.model);
        if (!t || p.model === SEED_SPOT || p.on) continue;
        const soilParts = t.parts.filter(isSoil);
        if (!soilParts.length && !p.mound) continue;
        let sx = 1, sy = 1, sz = 1, ox = 0, oz = 0;
        if (soilParts.length) {
          const sb = soilBoxOf(p.model, t);
          sx = (sb.max.x - sb.min.x) / Math.max(1e-6, mb.max.x - mb.min.x);
          sy = (sb.max.y - Math.max(0, sb.min.y)) / Math.max(1e-6, mb.max.y);
          sz = (sb.max.z - sb.min.z) / Math.max(1e-6, mb.max.z - mb.min.z);
          ox = (sb.max.x + sb.min.x) / 2;
          oz = (sb.max.z + sb.min.z) / 2;
        }
        const k = p.size || 1;
        const r = p.turn || 0;
        mounds.push({ id: "m:" + p.id, model: MOUND, mound: true, x: p.x + (ox * Math.cos(r) + oz * Math.sin(r)) * k, y: p.y, z: p.z + (-ox * Math.sin(r) + oz * Math.cos(r)) * k, turn: r, size: k, sx, sy, sz });
      }
    }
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
      // (grows in when it's new or a stage on; not for a small step in size (a giant's 2% a day: stage 4e); still: no
      // growing in (calm motion))
      const before = was.get(p.id);
      const step = before && before.split("|")[0] === p.model && Math.abs(Number(before.split("|")[1]) - (p.size || 1)) < 0.1;
      if (!first && before !== what && !step && !p.still) moving.set(p.id, { kind: "grow", t: 0 });
    }
    for (const id of moving.keys()) if (!now.has(id)) moving.delete(id);
    was = now;
    clear();
    where = new Map();
    idsOf = new Map();
    // (the mounds: one layer for them all)
    if (mounds.length) byModel.set(MOUND + "|mounds", { id: MOUND, far: false, list: mounds });
    moundOf = mounds.map((m) => m.id.slice(2));
    for (const { id, far, list } of byModel.values()) {
      const t = templates.get(id);
      if (!t) continue;
      for (const part of t.parts) {
        // (a crop's own mound: drawn by the shared layer instead (not the seed spot's, nor the shared mound's own))
        if (isSoil(part) && id !== MOUND && id !== SEED_SPOT && moundT) continue;
        const layer = new THREE.InstancedMesh(part.geometry, part.material, list.length);
        // (stand-ins: no shadows; nor low plants (under 30 cm: their shadow on the dark soil hardly shows) nor the shared
        // mound: each shadow is a draw call more, and a field of 22 different crops keeps a phone's 150 (stage 4b))
        layer.castShadow = !far && boxOf(id, t).max.y >= SHADOW_FROM;
        layer.receiveShadow = true;
        if (moving.size) layer.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        idsOf.set(layer, list.map((p) => p.id));
        // (its bounds from each plant at full size, so a tap finds a crop still growing in (stage H's cropUnder))
        list.forEach((p, i) => layer.setMatrixAt(i, matrixFor(p, part, null)));
        layer.computeBoundingSphere();
        list.forEach(function (p, i) {
          layer.setMatrixAt(i, matrixFor(p, part, moving.get(p.id)));
          layer.setColorAt(i, p.model === MOUND ? WELL : tintOf(p));
          if (!where.has(p.id)) where.set(p.id, []);
          where.get(p.id).push({ layer, i, p, part });
        });
        layer.instanceMatrix.needsUpdate = true;
        if (layer.instanceColor) layer.instanceColor.needsUpdate = true;
        root.add(layer);
        made.push(layer);
      }
    }
    glowNow(); // (stage S3: a lantern tree just drawn glows as the time of day says)
    return missing ? "missing" : true; // (stage 5b2: drawn (false: a newer set won; "missing": drawn without a model that didn't load)
  }
  // ----- Stage S3: the lantern tree's lanterns glow more at night (as World's warm windows): its material's own glow by
  // day, stronger at night; no light, no draw call -----
  const NIGHT_GLOW = { lantern_tree_own: 4, field_deco_glow: 3 }; // (stage 7b2: the field's lanterns too)
  let nightNow = false;
  function glowNow() {
    for (const layer of made) {
      const m = /** @type {any} */ (layer.material);
      const k = m && NIGHT_GLOW[m.name];
      if (!k || !m.emissive) continue;
      if (!m.userData.ownGlow) m.userData.ownGlow = m.emissiveIntensity;
      m.emissiveIntensity = nightNow ? m.userData.ownGlow * k : m.userData.ownGlow;
    }
  }
  function night(on) {
    if (Boolean(on) === nightNow) return;
    nightNow = Boolean(on);
    glowNow();
  }
  // ----- Stage S2: bees about each ripe honey bush (a small fixed count each), one layer, moved each frame by matrices
  // made into the same objects (nothing new each frame); calm motion: still -----
  const BEES_EACH = 3;
  let beeLayer = null;
  let beeSpots = [];
  let beeStill = false;
  let beeT = 0;
  function dropBees() {
    if (!beeLayer) return;
    root.remove(beeLayer);
    beeLayer.geometry.dispose();
    /** @type {any} */ (beeLayer.material).dispose();
    beeLayer.dispose();
    beeLayer = null;
  }
  function bees(spots, still) {
    beeStill = Boolean(still);
    spots = spots || [];
    const same = beeLayer && spots.length === beeSpots.length && spots.every((p, i) => p.x === beeSpots[i].x && p.y === beeSpots[i].y && p.z === beeSpots[i].z);
    beeSpots = spots.slice();
    if (same) return void placeBees();
    dropBees();
    if (!beeSpots.length) return;
    // (a bee: a little gold body with a dark band, about 3 cm: SIZES.md (beside a 0.45 m bush))
    const geo = new THREE.SphereGeometry(0.018, 6, 4);
    geo.scale(1.4, 1, 1);
    const colours = [];
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const band = Math.abs(pos.getX(i)) < 0.008;
      colours.push(...(band ? [0.18, 0.13, 0.08] : [0.98, 0.76, 0.2]));
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    beeLayer = new THREE.InstancedMesh(geo, mat, beeSpots.length * BEES_EACH);
    beeLayer.name = "garden-bees";
    beeLayer.frustumCulled = false; // (they move: never left out by a stale bound)
    root.add(beeLayer);
    placeBees();
  }
  function placeBees() {
    if (!beeLayer) return;
    for (let k = 0; k < beeSpots.length; k++) {
      const p = beeSpots[k];
      for (let b = 0; b < BEES_EACH; b++) {
        const a = (beeStill ? 0 : beeT * (1.6 + 0.3 * b)) + b * 2.1 + k;
        const r = 0.22 + 0.06 * b;
        at.set(p.x + Math.cos(a) * r, p.y + 0.38 + 0.06 * Math.sin(a * 2.3 + b), p.z + Math.sin(a) * r);
        turn.setFromAxisAngle(up, -a);
        place.compose(at, turn, scale.set(1, 1, 1));
        beeLayer.setMatrixAt(k * BEES_EACH + b, place);
      }
    }
    beeLayer.instanceMatrix.needsUpdate = true;
  }
  // ----- Stage S3: sparkles over each ripe clover patch (World's own, never the model's): a few small gold-white points
  // twinkling (slower than 3 a second: WCAG 2.3.1), unlit so they show at night, one layer; calm motion: steady -----
  const SPARKLES_EACH = 5;
  let sparkLayer = null;
  let sparkSpots = [];
  let sparkStill = false;
  let sparkT = 0;
  function dropSparkles() {
    if (!sparkLayer) return;
    root.remove(sparkLayer);
    sparkLayer.geometry.dispose();
    /** @type {any} */ (sparkLayer.material).dispose();
    sparkLayer.dispose();
    sparkLayer = null;
  }
  function sparkles(spots, still) {
    sparkStill = Boolean(still);
    spots = spots || [];
    const same = sparkLayer && spots.length === sparkSpots.length && spots.every((p, i) => p.x === sparkSpots[i].x && p.y === sparkSpots[i].y && p.z === sparkSpots[i].z);
    sparkSpots = spots.slice();
    if (same) return void placeSparkles();
    dropSparkles();
    if (!sparkSpots.length) return;
    const geo = new THREE.OctahedronGeometry(0.014, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.9, depthWrite: false });
    sparkLayer = new THREE.InstancedMesh(geo, mat, sparkSpots.length * SPARKLES_EACH);
    sparkLayer.name = "garden-sparkles";
    sparkLayer.frustumCulled = false;
    root.add(sparkLayer);
    placeSparkles();
  }
  function placeSparkles() {
    if (!sparkLayer) return;
    for (let k = 0; k < sparkSpots.length; k++) {
      const p = sparkSpots[k];
      for (let b = 0; b < SPARKLES_EACH; b++) {
        const a = b * 2.4 + k;
        const r = 0.06 + 0.035 * b;
        // (each twinkles at its own pace, 0.5 to 0.9 a second; steady with calm motion)
        const tw = sparkStill ? 0.8 : 0.35 + 0.65 * Math.abs(Math.sin(sparkT * Math.PI * (0.5 + 0.1 * b) + b));
        at.set(p.x + Math.cos(a) * r, p.y + 0.17 + 0.025 * (b % 3), p.z + Math.sin(a) * r); // (just over the clover's 0.15 m)
        turn.setFromAxisAngle(up, a + sparkT * 0.3);
        place.compose(at, turn, scale.set(tw, tw, tw));
        sparkLayer.setMatrixAt(k * SPARKLES_EACH + b, place);
      }
    }
    sparkLayer.instanceMatrix.needsUpdate = true;
  }
  // Each frame: the plants that are moving (only those)
  function tick(dt) {
    const step = Math.min(dt || 0, 0.1);
    tickRings(step);
    if (beeLayer) {
      // (far away (over 30 m): not drawn: too small to see)
      const cam = shown.view.camera.position;
      const p = beeSpots[0];
      beeLayer.visible = (cam.x - p.x) * (cam.x - p.x) + (cam.z - p.z) * (cam.z - p.z) < 900;
      if (beeLayer.visible && !beeStill) (beeT += step), placeBees();
    }
    if (sparkLayer) {
      const cam = shown.view.camera.position;
      const p = sparkSpots[0];
      sparkLayer.visible = (cam.x - p.x) * (cam.x - p.x) + (cam.z - p.z) * (cam.z - p.z) < 900;
      if (sparkLayer.visible && !sparkStill) (sparkT += step), placeSparkles();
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
    soil,
    tick,
    cropUnder,
    outlines,
    bees,
    sparkles,
    night,
    // (stage S3: the sparkles drawn, and the lantern tree's glow now: the tests)
    get sparkleCount() {
      return sparkLayer ? sparkLayer.count : 0;
    },
    get sparkleLayers() {
      return root.children.filter((o) => o.name === "garden-sparkles").length;
    },
    get lanternGlow() {
      const layer = made.find((l) => /** @type {any} */ (l.material) && /** @type {any} */ (l.material).name === "lantern_tree_own");
      return layer ? /** @type {any} */ (layer.material).emissiveIntensity : null;
    },
    // (stage S2: the bees drawn: how many, and the layers so named: the tests)
    get beeCount() {
      return beeLayer ? beeLayer.count : 0;
    },
    get beeLayers() {
      return root.children.filter((o) => o.name === "garden-bees").length;
    },
    wiggle(id) {
      if (where.has(id)) moving.set(id, { kind: "wiggle", t: 0 });
    },
    // All the plants moved and turned together, as drawn (the field dragged in Build: no new layers each frame);
    // null: back where they were set; the next set puts them where it's given
    shift(t) {
      root.position.set(t ? t.x : 0, t ? t.y : 0, t ? t.z : 0);
      root.rotation.set(0, t ? t.r : 0, 0);
    },
    remove() {
      wanted++;
      nightNow = false; // (the shared material back to its own glow: never left bright after leaving at night)
      glowNow();
      clear();
      dropSoil();
      dropRings();
      dropBees();
      dropSparkles();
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
    // (the plants on the shared mound: the tests)
    get mounds() {
      return moundOf.slice();
    },
    // (the soil layer's cells and their colours: the tests)
    get soilCells() {
      if (!soilLayer) return [];
      return Array.from({ length: soilLayer.count }, (_, i) => (soilLayer.getColorAt(i, tint), "#" + tint.getHexString()));
    },
    get moving() {
      return moving.size;
    },
    // (stage H: the outlines drawn: their plots and colours, the layers so named, and the pulse's opacity: the tests)
    get outlineCells() {
      if (!rings) return [];
      return ringCells.map((c, i) => (rings.getColorAt(i, tint), { plot: c.plot, color: "#" + tint.getHexString() }));
    },
    get outlineLayers() {
      return root.children.filter((o) => o.name === "garden-outlines").length;
    },
    get outlineMoving() {
      return Boolean(ringFlash) || ringPulse >= 0;
    },
  };
}
