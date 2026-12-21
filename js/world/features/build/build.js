// Sunrise World: Build mode (docs/WORLD-PLAN.md, phase 3)
//
// Three tools:
//   Things: pick something in the tray, then tap the ground to put it
//     there (again and again; tap it in the tray again to stop). Tap a
//     thing to pick it: drag it to move it; Turn, Copy, Delete.
//   Paint: drag over the ground: grass, sand, path, soil, stone, wood
//     floor, or water (it makes a pond, or the sea). Paint land onto the
//     sea to make the island bigger.
//   Height: drag over the ground to raise it (or lower it) a step.
// Everything snaps to the grid (things turn in quarter turns), or not
// (Free: anywhere, eighth turns). Undo and Redo go back and forth through
// every change. The camera: drag the empty ground (or the right mouse
// button) to look around, pinch or scroll to zoom.
//   const build = startBuilding(shown, { surface, onChange, onEdit })

import { hash01 } from "../../util/random.js";
import { THREE } from "../../render/engine3d.js";
import { animalOnWater } from "../../render/animals.js";

const HISTORY = 100;
// The tray's little pictures: one small 3D painter for the whole visit,
// kept (and the pictures with it), so opening Build again is quick
let painter = null;
const pictures = new Map();

export function startBuilding(shown, ui) {
  const controls = shown.view.controls;
  const canvas = shown.view.renderer.domElement;
  let tool = "things";
  let picked = null; // (a tray item: { id, w })
  let selected = null; // (a thing on the island)
  let paintWith = "g";
  let heightWay = 1;
  // (the brush, for painting and raising: how wide (tiles across), and how strong.
  // Its edge is soft: the tiles near the edge are only some of them done, so a
  // path or a patch has a natural, uneven edge, not a square one)
  let brushSize = 1;
  let brushStrength = 1;
  let grid = true;
  let message = "";
  const turns = {}; // (the last turn for each kind: fences keep going the same way)
  const undoList = [];
  const redoList = [];

  const tell = () => ui.onChange && ui.onChange(state());
  function state() {
    return { tool, picked: picked && picked.id, selected: selected && selected.a, paint: paintWith, height: heightWay, brush: brushSize, strength: brushStrength, grid, canUndo: undoList.length > 0, canRedo: redoList.length > 0, message };
  }
  function say(words) {
    message = words || "";
    tell();
  }
  function remember(step) {
    undoList.push(step);
    if (undoList.length > HISTORY) undoList.shift();
    redoList.length = 0;
    if (ui.onEdit) ui.onEdit();
    tell();
  }

  // ----- Picking and placing -----
  function select(e) {
    selected = e || null;
    shown.outline(selected);
    message = "";
    tell();
  }
  const snap = (v) => (grid ? Math.floor(v) + 0.5 : Math.round(v * 20) / 20);
  const turnStep = () => (grid ? Math.PI / 2 : Math.PI / 4);
  const tidyTurn = (r) => Math.round((((r % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * 1000) / 1000;
  // (plants growing here (the garden feature): the ground under them and what's on them stay as they are)
  const plantsAt = (x, z, r) => (ui.plantsAt ? ui.plantsAt(x, z, r) : 0);
  const BEDS = ["garden.bed_raised", "garden.planter"];
  let plantsSkipped = 0;
  async function place(id, x, z, w, r, ref) {
    if (plantsAt(snap(x), snap(z), (w || 1) * 0.6 + 0.2)) {
      say("There are plants growing there: dig them up first (hold the trowel).");
      return null;
    }
    await shown.ensure(id);
    const e = { a: id, x: snap(x), z: snap(z), r: r === undefined ? turns[id] || 0 : r, w: w || 1 };
    if (ref) e.ref = ref; // (phase 5: which drawing, game… it shows)
    if (!shown.add(e)) {
      say("Your island is full of things! Take some away first.");
      return null;
    }
    remember({ undo: () => (shown.remove(e), selected === e && select(null)), redo: () => shown.add(e) });
    select(e);
    return e;
  }
  // Tap the ground (tiles): put the picked thing there, or pick what's there
  async function tapGround(point, thing) {
    if (picked) {
      const sea = picked.id === "sunrise.dock" || picked.id === "sunrise.boat" || animalOnWater(picked.id); // (ducks, swans)
      if (!point || (!point.land && !sea)) return say("Things go on land (paint some land first, or pick the Dock: it goes on the sea).");
      return place(picked.id, point.x, point.z, picked.w, undefined, picked.ref);
    }
    select(thing);
  }
  function pickTray(item) {
    picked = item && (!picked || picked.id !== item.id) ? item : null;
    if (picked) select(null);
    shown.ghost(null);
    message = "";
    if (picked) shown.ensure(picked.id).catch(() => say("That one couldn't load. Try again later."));
    tell();
  }
  function turn() {
    if (!selected) return;
    const e = selected;
    const before = e.r;
    const after = tidyTurn(e.r + turnStep());
    shown.change(e, { r: after });
    turns[e.a] = after;
    shown.outline(e);
    remember({ undo: () => (shown.change(e, { r: before }), shown.outline(selected)), redo: () => (shown.change(e, { r: after }), shown.outline(selected)) });
  }
  async function copy() {
    if (!selected) return;
    const e = selected;
    if (ui.canUse && !ui.canUse(e.a)) return say("That's from the shop: buy it first (the coin button), then you can have more.");
    const c = await place(e.a, e.x + 1, e.z, e.w, e.r, e.ref);
    if (c && !grid) shown.change(c, { x: e.x + 1, z: e.z });
  }
  // What a thing shows (a painting's drawing, an arcade's game…)
  function setRef(e, ref) {
    const before = e.ref || null;
    if (!e || before === ref) return;
    shown.change(e, { ref });
    shown.outline(selected);
    remember({ undo: () => (shown.change(e, { ref: before }), shown.outline(selected)), redo: () => (shown.change(e, { ref }), shown.outline(selected)) });
  }
  // A thing's name and rules (phase 7): { n, b }
  function setRules(e, to) {
    const before = { n: e.n || "", b: e.b ? JSON.parse(JSON.stringify(e.b)) : [] };
    const after = { n: to.n || "", b: to.b || [] };
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    shown.change(e, after);
    remember({ undo: () => shown.change(e, before), redo: () => shown.change(e, after) });
  }
  function remove() {
    if (!selected) return;
    const e = selected;
    if (BEDS.includes(e.a) && plantsAt(e.x, e.z, (e.w || 1) * 0.45)) return say("There are plants growing in it: dig them up first (hold the trowel).");
    shown.remove(e);
    shown.finishChange();
    select(null);
    remember({ undo: () => shown.add(e), redo: () => (shown.remove(e), selected === e && select(null)) });
  }
  // ----- A whole layout in one go (the example garden: garden.js) -----
  // plan: { tiles: [{ i, j, kind }], things: [{ a, x, z, r, w, room }] }. Paths
  // painted; each thing put down unless something you built is in its way
  // (then it's left out: the layout goes round your things); trees, rocks
  // and flowers in its way move aside. One step: Undo takes it all away and
  // brings back what moved. Gives back { added, skipped }
  // (ignore: things that never count as in the way: the cottage the garden goes round)
  async function layout(plan, ignore = []) {
    select(null);
    const before = [];
    const after = [];
    for (const t of plan.tiles) {
      const was = shown.tileAt(t.i, t.j);
      if (!was || was.kind === t.kind || !["g", "s"].includes(was.kind)) continue; // (grass and sand only: not ground you painted)
      before.push({ i: t.i, j: t.j, kind: was.kind });
      after.push({ i: t.i, j: t.j, kind: t.kind });
    }
    const added = [];
    const moved = [];
    let skipped = 0;
    // (every model the layout needs, loaded together first: then it all goes in at once, not a model a frame)
    const ids = [...new Set(plan.things.map((t) => t.a))];
    const loaded = new Set();
    await Promise.all(ids.map((id) => shown.ensure(id).then(() => loaded.add(id), () => null)));
    shown.hold(true); // (all of it drawn once at the end: quick)
    try {
      if (after.length) {
        shown.setTiles(after);
        shown.finishTiles();
      }
      // (trees, rocks and flowers standing on the new paths move aside too)
      const paved = new Set(after.map((t) => t.i + "," + t.j));
      for (const e of [...shown.entries]) {
        if (!/^nature\./.test(e.a) || ignore.includes(e) || !paved.has(Math.floor(e.x) + "," + Math.floor(e.z))) continue;
        shown.remove(e);
        moved.push(e);
      }
      for (const t of plan.things) {
        if (ui.canUse && !ui.canUse(t.a)) {
          skipped++;
          continue;
        }
        // (what's there: the layout's own things never count, nor what it goes round)
        const near = shown.thingsNear(t.x, t.z, t.room || 0).filter((e) => !added.includes(e) && !moved.includes(e) && !ignore.includes(e));
        if (near.some((e) => !/^nature\./.test(e.a))) {
          skipped++;
          continue;
        }
        if (!loaded.has(t.a)) {
          skipped++; // (a model that won't load: the rest still goes in)
          continue;
        }
        // (what's in the way moves aside first, making room; if it still can't go in, they come back)
        for (const n of near) shown.remove(n);
        const e = { a: t.a, x: t.x, z: t.z, r: t.r || 0, w: t.w || 1 };
        if (!shown.add(e)) {
          for (const n of near) shown.add(n);
          skipped++; // (that piece of land is full)
          continue;
        }
        added.push(e);
        moved.push(...near);
      }
    } finally {
      shown.hold(false);
      shown.finishChange();
      // (one step, whatever happened: Undo takes all of it away)
      if (added.length || after.length || moved.length) remember({ undo: () => take(), redo: () => put() });
    }
    function take() {
      select(null);
      shown.hold(true);
      let lost = 0;
      try {
        for (const e of added) shown.remove(e);
        for (const e of moved) if (!shown.add(e)) lost++;
      } finally {
        shown.hold(false);
      }
      if (lost) say(lost + (lost === 1 ? " tree, rock or flower" : " trees, rocks or flowers") + " couldn't come back: something's there now.");
      if (before.length) (shown.setTiles(before), shown.finishTiles());
      shown.finishChange();
    }
    function put() {
      select(null);
      if (after.length) (shown.setTiles(after), shown.finishTiles());
      shown.hold(true);
      try {
        for (const e of moved) shown.remove(e);
        for (const e of added) shown.add(e);
      } finally {
        shown.hold(false);
      }
      shown.finishChange();
    }
    return { added: added.length, skipped };
  }
  function undo() {
    const step = undoList.pop();
    if (!step) return;
    step.undo();
    redoList.push(step);
    shown.finishChange();
    shown.outline(selected);
    if (ui.onEdit) ui.onEdit();
    tell();
  }
  function redo() {
    const step = redoList.pop();
    if (!step) return;
    step.redo();
    undoList.push(step);
    shown.finishChange();
    shown.outline(selected);
    if (ui.onEdit) ui.onEdit();
    tell();
  }

  // ----- Painting and raising: a stroke over many tiles is one step -----
  let stroke = null;
  function strokeStart() {
    stroke = { before: new Map(), after: new Map(), seed: Math.floor(Math.random() * 1e9) };
  }
  // (a tile's own number for this stroke, 0 … 1: the same each time the brush passes)
  const dice = (i, j) => hash01(i, j, stroke.seed);
  function strokeAt(point) {
    if (!stroke || !point) return;
    // (a wider brush: the tiles round the point, all of them in the middle, fewer towards the edge)
    if (brushSize > 1 && point.x !== undefined) {
      const r = brushSize / 2;
      for (let j = Math.floor(point.z - r); j <= Math.floor(point.z + r); j++)
        for (let i = Math.floor(point.x - r); i <= Math.floor(point.x + r); i++) {
          const d = Math.hypot(i + 0.5 - point.x, j + 0.5 - point.z);
          const weight = d < r * 0.45 ? 1 : Math.max(0, 1 - (d - r * 0.45) / (r * 0.55));
          if (dice(i, j) < weight * brushStrength) strokeOne({ i, j });
        }
      return;
    }
    if (brushStrength < 1 && dice(point.i, point.j) > brushStrength) return;
    strokeOne(point);
  }
  function strokeOne(point) {
    const key = point.i + "," + point.j;
    if (stroke.before.has(key)) return;
    const was = shown.tileAt(point.i, point.j);
    if (!was) return;
    if ((tool !== "paint" || paintWith !== "d") && plantsAt(point.i + 0.5, point.j + 0.5, 0.75)) {
      plantsSkipped++;
      return; // (a plant's soil: only soil may go there, at the same height)
    }
    let to;
    if (tool === "paint") to = { kind: paintWith, level: paintWith === "." ? 0 : was.level };
    else {
      if (was.kind === ".") return; // (the sea can't go up)
      to = { kind: was.kind, level: was.level + heightWay };
    }
    stroke.before.set(key, Object.assign({ i: point.i, j: point.j }, was));
    stroke.after.set(key, Object.assign({ i: point.i, j: point.j }, to));
    shown.setTiles([stroke.after.get(key)]);
  }
  function strokeEnd() {
    if (!stroke) return;
    const before = [...stroke.before.values()];
    const after = [...stroke.after.values()];
    stroke = null;
    shown.finishTiles();
    if (plantsSkipped) say("The ground under your plants stays as it is: dig them up first (hold the trowel).");
    plantsSkipped = 0;
    if (!before.length) return;
    remember({ undo: () => (shown.setTiles(before), shown.finishTiles()), redo: () => (shown.setTiles(after), shown.finishTiles()) });
  }

  // ----- Moving a thing by dragging it (anywhere, or along an arrow: axis "x" or "z") -----
  let moving = null;
  function moveStart(e, point, axis) {
    moving = { e, from: { x: e.x, z: e.z }, dx: e.x - point.x, dz: e.z - point.z, axis: axis || null };
  }
  function moveTo(point) {
    if (!moving || !point) return;
    const x = moving.axis === "z" ? moving.from.x : snap(point.x + moving.dx);
    const z = moving.axis === "x" ? moving.from.z : snap(point.z + moving.dz);
    if (x === moving.e.x && z === moving.e.z) return;
    shown.change(moving.e, { x, z }, true);
    shown.outline(moving.e);
  }
  function moveEnd() {
    if (!moving) return;
    const { e, from } = moving;
    moving = null;
    const ontoPlants = (e.x !== from.x || e.z !== from.z) && !BEDS.includes(e.a) && plantsAt(e.x, e.z, (e.w || 1) * 0.6 + 0.2) && !plantsAt(from.x, from.z, (e.w || 1) * 0.6 + 0.2);
    if (ontoPlants || (BEDS.includes(e.a) && (e.x !== from.x || e.z !== from.z) && plantsAt(from.x, from.z, (e.w || 1) * 0.45))) {
      shown.change(e, from);
      shown.finishChange();
      shown.outline(e);
      return say("There are plants growing in it: dig them up first (hold the trowel).");
    }
    shown.finishChange();
    if (e.x === from.x && e.z === from.z) return;
    const to = { x: e.x, z: e.z };
    remember({ undo: () => (shown.change(e, from), shown.outline(selected)), redo: () => (shown.change(e, to), shown.outline(selected)) });
  }

  // ----- Turning a thing by dragging round its ring -----
  let turning = null;
  const angleTo = (e, p) => Math.atan2(p.x - e.x, p.z - e.z);
  function turnStart(e, point) {
    turning = { e, from: e.r, start: angleTo(e, point) };
  }
  function turnTo(point) {
    if (!turning || !point) return;
    const step = grid ? Math.PI / 4 : Math.PI / 12;
    const r = tidyTurn(Math.round((turning.from + angleTo(turning.e, point) - turning.start) / step) * step);
    if (r === turning.e.r) return;
    shown.change(turning.e, { r }, true);
    shown.outline(turning.e);
  }
  function turnEnd() {
    if (!turning) return;
    const { e, from } = turning;
    turning = null;
    shown.finishChange();
    if (e.r === from) return;
    const to = e.r;
    turns[e.a] = to;
    remember({ undo: () => (shown.change(e, { r: from }), shown.outline(selected)), redo: () => (shown.change(e, { r: to }), shown.outline(selected)) });
  }

  // ----- The pointer (finger, mouse, pen) on the island -----
  const ndc = function (ev) {
    const r = canvas.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1];
  };
  const fingers = new Set();
  let busy = null; // "stroke" | "move" | null (the camera has it)
  let down = null; // (where and when a press started, to tell a tap from a drag)
  const finish = function () {
    if (busy === "stroke") strokeEnd();
    if (busy === "move") moveEnd();
    if (busy === "turn") turnEnd();
    busy = null;
    controls.enabled = true;
  };
  const onDown = function (ev) {
    if (!canvas.contains(ev.target) && ev.target !== canvas) return;
    fingers.add(ev.pointerId);
    if (fingers.size > 1) {
      // (two fingers: the camera, always)
      finish();
      down = null;
      return;
    }
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    const [nx, ny] = ndc(ev);
    down = { x: ev.clientX, y: ev.clientY, t: Date.now(), nx, ny };
    if (tool === "paint" || tool === "height") {
      busy = "stroke";
      controls.enabled = false;
      strokeStart();
      strokeAt(shown.pointOn(nx, ny));
      return;
    }
    if (selected && !picked) {
      // (an arrow: slide it that way; the ring: turn it)
      const handle = shown.handleAt ? shown.handleAt(nx, ny) : null;
      const p0 = shown.pointOn(nx, ny);
      if (handle && p0) {
        busy = handle === "turn" ? "turn" : "move";
        controls.enabled = false;
        if (handle === "turn") turnStart(selected, p0);
        else moveStart(selected, p0, handle);
        return;
      }
      const hit = shown.pick(nx, ny);
      if (hit === selected) {
        busy = "move";
        controls.enabled = false;
        const p = shown.pointOn(nx, ny);
        if (p) moveStart(selected, p);
      }
    }
  };
  const onMove = function (ev) {
    const [nx, ny] = ndc(ev);
    if (busy === "stroke") strokeAt(shown.pointOn(nx, ny));
    else if (busy === "move") moveTo(shown.pointOn(nx, ny));
    else if (busy === "turn") turnTo(shown.pointOn(nx, ny));
    else if (picked && ev.pointerType === "mouse" && !fingers.size && ev.target === canvas) {
      // (a mouse: the thing follows it, see-through, before you click)
      const p = shown.pointOn(nx, ny);
      if (p) shown.ghost(picked.id, { x: snap(p.x), z: snap(p.z), r: turns[picked.id] || 0, w: picked.w }, p.land || picked.id === "sunrise.dock");
    }
  };
  const onUp = function (ev) {
    fingers.delete(ev.pointerId);
    const wasBusy = busy;
    finish();
    if (wasBusy || !down) return;
    const far = Math.hypot(ev.clientX - down.x, ev.clientY - down.y);
    const tap = far < 8 && Date.now() - down.t < 700;
    const at = down;
    down = null;
    if (tap && tool === "things") tapGround(shown.pointOn(at.nx, at.ny), shown.pick(at.nx, at.ny));
  };
  const onCancel = function (ev) {
    fingers.delete(ev.pointerId);
    down = null;
    finish();
  };
  const onLeave = () => picked && shown.ghost(null);
  const surface = ui.surface || canvas.parentElement;
  surface.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  canvas.addEventListener("pointerleave", onLeave);
  controls.enablePan = true;
  controls.screenSpacePanning = false;
  shown.roofsClear(true);
  tell();

  // ----- The tray's little pictures (drawn once each) -----
  const picture = (id, w) => pictureOf(shown, id, w);

  return {
    state,
    tool(name) {
      tool = name;
      picked = null;
      shown.ghost(null);
      if (name !== "things") select(null);
      message = "";
      tell();
    },
    pickTray,
    paint(kind) {
      paintWith = kind;
      tell();
    },
    height(way) {
      heightWay = way > 0 ? 1 : -1;
      tell();
    },
    brush(size, strength) {
      if (size) brushSize = [1, 3, 5].includes(size) ? size : 1;
      if (strength) brushStrength = strength < 1 ? 0.5 : 1;
      tell();
    },
    grid(on) {
      grid = Boolean(on);
      tell();
    },
    select,
    selected: () => selected,
    turn,
    copy,
    remove,
    setRef,
    setRules,
    undo,
    redo,
    layout,
    picture,
    // (for tests: like tapping or dragging, but in tiles)
    tapTile: (x, z) => tapGround({ x, z, i: Math.floor(x), j: Math.floor(z), land: shown.kindAt(Math.floor(x), Math.floor(z)) !== null }, null),
    // (for tests: one dab of the brush at a point, in tiles)
    brushAt(x, z) {
      strokeStart();
      strokeAt({ x, z, i: Math.floor(x), j: Math.floor(z) });
      strokeEnd();
    },
    strokeTiles(list) {
      strokeStart();
      for (const [i, j] of list) strokeAt({ i, j });
      strokeEnd();
    },
    dragTo(x, z) {
      if (!selected) return;
      moveStart(selected, { x: selected.x, z: selected.z });
      moveTo({ x, z });
      moveEnd();
    },
    // (for tests: drag an arrow ("x" or "z") by so many tiles; or the ring round to a spot)
    dragHandle(handle, a, b) {
      if (!selected) return;
      const from = { x: selected.x, z: selected.z };
      if (handle === "turn") {
        turnStart(selected, { x: selected.x, z: selected.z + 1 });
        turnTo({ x: selected.x + a, z: selected.z + b });
        turnEnd();
        return;
      }
      moveStart(selected, from, handle);
      moveTo({ x: from.x + a, z: from.z + a });
      moveEnd();
    },
    stop() {
      finish();
      surface.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      window.removeEventListener("pointercancel", onCancel, true);
      canvas.removeEventListener("pointerleave", onLeave);
      shown.ghost(null);
      shown.outline(null);
      shown.roofsClear(false);
      controls.enablePan = false;
    },
  };
}

// A thing's little picture (the tray, the shop): drawn once, then kept
export async function pictureOf(shown, id, w) {
  if (pictures.has(id)) return pictures.get(id);
  const made = (async function () {
    await shown.ensure(id);
    if (!painter) {
      const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      r.setSize(96, 96, false);
      r.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0xd9c3a5, 2.2));
      const sun = new THREE.DirectionalLight(0xffffff, 1.6);
      sun.position.set(-3, 6, 4);
      scene.add(sun);
      painter = { r, scene, camera: new THREE.PerspectiveCamera(30, 1, 0.01, 200) };
    }
    const thing = shown.preview(id, w);
    if (!thing) return "";
    if (thing.userData.ready) await thing.userData.ready.catch(() => {});
    painter.scene.add(thing);
    const box = new THREE.Box3().setFromObject(thing);
    const middle = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.2, box.getSize(new THREE.Vector3()).length() / 2);
    const d = radius / Math.sin((painter.camera.fov * Math.PI) / 360);
    painter.camera.position.set(middle.x + d * 0.55, middle.y + d * 0.5, middle.z + d * 0.67);
    painter.camera.lookAt(middle);
    painter.r.render(painter.scene, painter.camera);
    const url = painter.r.domElement.toDataURL("image/png");
    painter.scene.remove(thing);
    return url;
  })().catch(() => "");
  pictures.set(id, made);
  made.then((url) => url || pictures.delete(id)); // (not drawn: try again next time)
  return made;
}
