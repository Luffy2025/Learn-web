// Sunrise World: Model Maker's Edit Mode (docs/design/CORE_MODEL_EDIT_MODE_PRD.md, stages 1 to 3): one part's shape edited
// the way Blender's Edit Mode does it: its points, edges and faces drawn on top; pick them (tap, add, box, a loop, all,
// grow, shrink, invert); move, turn and size what's picked with Model Maker's handles or typed numbers; its own undo
// and redo; a button with words for every tool (phones and tablets), Blender's keys on a computer. Stage 2: extrude,
// inset, delete, merge and fill along the bottom, and after extrude or inset a card to adjust it (Blender's "adjust
// last operation"). Stage 3a: loop cut (Ctrl+R) and subdivide, the card holding several numbers; moves stepping 5 cm
// with Model Maker's snapping on. Stage 3b: bevel (Ctrl+B; Shift+Ctrl+B the picked points' corners). The mesh itself is mesh.js's (plain data); this file only shows it and turns taps
// and keys into its tools.
//   openEditMode(ctx) → { close() }
//   ctx: { THREE, scene, camera, canvas, controls, gizmo, stage (the view's box), part (the clean part: its place and
//     turn), mesh (to start from), geometryFor(mesh) → a BufferGeometry (modelmaker.js's), material, otherPoints (the
//     model's other edited parts' points), otherTriangles (theirs), snap() (Model Maker's snapping on), onDone(mesh, changed) }
import * as M from "./mesh.js";

const PICK_PX = 24; // (a point or an edge this near the finger or the pointer is picked)
const UNDO_BYTES = 8e6; // (Edit Mode's undo: about this much at most (a phone), fewer steps for a big mesh)
const COLOURS = { point: 0x4a3566, picked: 0xff8a3d, edge: 0x4a3566, face: 0xff8a3d };

export function openEditMode(ctx) {
  const { THREE, scene, camera, canvas, controls, gizmo } = ctx;
  let mesh = M.fromFaces(ctx.mesh.points, ctx.mesh.faces);
  let sel = { mode: "face", items: new Set() };
  let tool = "move";
  let add = false; // (touch: "Add" on: each tap adds to what's picked)
  let boxOn = false;
  let lastEdge = null; // (for Loop: the edge picked last)
  let changed = false;
  let note = ""; // (what the last tool did, or why it couldn't: said until the next step)
  let card = null; // (the adjust card's tool: { tool, before, amount, each, faces })
  const undo = [];
  const redo = [];

  // ----- What's drawn: the faces (the part's own look), its edges, its points, the picked faces; in the part's place
  const holder = new THREE.Group();
  holder.position.fromArray(ctx.part.p);
  holder.rotation.set(...ctx.part.r.map((d) => (d * Math.PI) / 180));
  scene.add(holder);
  const faceMaterial = ctx.material.clone();
  Object.assign(faceMaterial, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const faces = new THREE.Mesh(new THREE.BufferGeometry(), faceMaterial);
  const edges = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }));
  const points = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, vertexColors: true }));
  const pickedFaces = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: COLOURS.face, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  holder.add(faces, pickedFaces, edges, points);
  const pivot = new THREE.Object3D(); // (the handles sit on this, at the picked things' middle)
  holder.add(pivot);
  let triFace = []; // (each drawn triangle's face)
  let edgeList = [];

  function draw() {
    const pts = M.pointsOf(mesh, sel);
    // (the faces: the part's look; triangles in face order, each face's corners less two)
    const old = faces.geometry;
    faces.geometry = ctx.geometryFor(mesh);
    if (old !== faces.geometry && !old.userData.shared) old.dispose(); // (modelmaker.js keeps the drawn ones: never given back here)
    triFace = [];
    const perFace = faces.geometry.userData.faceTris; // (stage 3: as drawn: fewer where corners lie in a line)
    mesh.faces.forEach((f, i) => {
      const n = perFace ? perFace[i] : f.length - 2;
      for (let t = 0; t < n; t++) triFace.push(i);
    });
    // (the edges, darker; the picked ones orange)
    edgeList = M.edgesOf(mesh);
    const ep = [];
    const ec = [];
    const pickedEdge = sel.mode === "edge" ? (a, b) => sel.items.has(M.edgeKey(a, b)) : (a, b) => pts.has(a) && pts.has(b);
    const c0 = new THREE.Color(COLOURS.edge);
    const c1 = new THREE.Color(COLOURS.picked);
    for (const [a, b] of edgeList) {
      ep.push(...mesh.points[a], ...mesh.points[b]);
      const c = pickedEdge(a, b) ? c1 : c0;
      ec.push(c.r, c.g, c.b, c.r, c.g, c.b);
    }
    setGeometry(edges, ep, ec);
    // (the points: shown in points mode, picked ones orange)
    const pp = [];
    const pc = [];
    mesh.points.forEach((p, i) => {
      pp.push(...p);
      const c = pts.has(i) ? c1 : c0;
      pc.push(c.r, c.g, c.b);
    });
    setGeometry(points, pp, pc);
    points.visible = sel.mode === "point";
    // (the picked faces, a see-through orange over them)
    // (from the drawn triangles themselves: a many-cornered face with a dent is covered exactly, never spilled over)
    const fp = [];
    const pickedSet = (pickedNow = M.convert(mesh, sel, "face").items);
    const drawn = faces.geometry.attributes.position.array;
    triFace.forEach((f, t) => {
      if (pickedSet.has(f)) for (let k = 0; k < 9; k++) fp.push(drawn[t * 9 + k]);
    });
    setGeometry(pickedFaces, fp, null);
    // (the handles: on the picked things' middle)
    if (pts.size) {
      pivot.position.fromArray(M.middle(mesh, pts));
      pivot.rotation.set(0, 0, 0);
      pivot.scale.set(1, 1, 1);
      gizmo.attach(pivot);
      gizmo.setMode(tool === "turn" ? "rotate" : tool === "size" ? "scale" : "translate");
    } else gizmo.detach();
    words();
  }
  // (the final review: while a drag or the card's slider moves points but keeps every face, the drawn shape, its edges,
  // points and the picked faces are moved in place (no new geometry each frame); draw() makes them whole again after)
  let pickedNow = new Set();
  function moveOnly() {
    const src = faces.geometry.userData.src;
    const fa = faces.geometry.attributes.position;
    if (!src || !fa || fa.count !== src.length) return draw();
    const put = (attr, i, p) => attr.setXYZ(i, p[0], p[1], p[2]);
    for (let i = 0; i < src.length; i++) put(fa, i, mesh.points[src[i]]);
    fa.needsUpdate = true;
    const ea = edges.geometry.attributes.position;
    if (ea && ea.count === edgeList.length * 2) {
      edgeList.forEach(([a, b], k) => (put(ea, 2 * k, mesh.points[a]), put(ea, 2 * k + 1, mesh.points[b])));
      ea.needsUpdate = true;
    }
    const pa = points.geometry.attributes.position;
    if (pa && pa.count === mesh.points.length) {
      mesh.points.forEach((p, i) => put(pa, i, p));
      pa.needsUpdate = true;
    }
    const pf = pickedFaces.geometry.attributes.position;
    if (pf) {
      let k = 0;
      triFace.forEach((f, t) => {
        if (pickedNow.has(f)) for (let c = 0; c < 3 && k < pf.count; c++) put(pf, k++, mesh.points[src[t * 3 + c]]);
      });
      pf.needsUpdate = true;
    }
    for (const o of [faces, edges, points, pickedFaces]) o.geometry.computeBoundingSphere();
  }
  const sameFaces = (a, b) => a.length === b.length && a.every((f, i) => f.length === b[i].length && f.every((v, c) => v === b[i][c]));
  function setGeometry(object, positions, colours) {
    object.geometry.dispose();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    if (colours) g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    object.geometry = g;
  }

  // ----- Undo: copies of the mesh and what was picked, within UNDO_BYTES -----
  const bytes = (m) => m.points.length * 90 + m.faces.reduce((n, f) => n + 48 + f.length * 8, 0); // (what a browser really keeps for each)
  const snapshot = () => ({ mesh, sel: { mode: sel.mode, items: new Set(sel.items) } });
  function remember() {
    closeCard();
    note = "";
    undo.push(snapshot());
    redo.length = 0;
    let total = undo.reduce((n, s) => n + bytes(s.mesh), 0);
    while (undo.length > 1 && total > UNDO_BYTES) total -= bytes(undo.shift().mesh);
    changed = true;
  }
  function back(from, to) {
    if (!from.length) return;
    closeCard();
    note = "";
    lastEdge = null; // (the shape's points may be numbered differently now)
    to.push(snapshot());
    const s = from.pop();
    mesh = s.mesh;
    sel = s.sel;
    changed = true;
    draw();
    panel();
  }

  // ----- The panel: what you pick (points, edges, faces), how, the handles, undo, Done; and what to do next, in words
  const bar = document.createElement("div");
  bar.className = "mmEdit";
  bar.setAttribute("role", "toolbar");
  bar.setAttribute("aria-label", "Edit shape");
  const say = document.createElement("p");
  say.className = "mmEditSay";
  say.setAttribute("aria-live", "polite");
  const numbers = document.createElement("div");
  numbers.className = "mmEditNumbers";
  const tools = document.createElement("div"); // (stage 2: the shaping tools, one row along the bottom)
  tools.className = "mmEditTools";
  tools.setAttribute("role", "toolbar");
  tools.setAttribute("aria-label", "Shape tools");
  const cardBox = document.createElement("div");
  cardBox.className = "mmEditCard";
  cardBox.hidden = true;
  const bottom = document.createElement("div"); // (stage 2: the panels at the foot of the view, stacked so none covers another)
  bottom.className = "mmEditBottom";
  bottom.append(numbers, cardBox, tools, say);
  ctx.stage.append(bar, bottom);
  // (a screen under 500 px high (a phone on its side): the shape tools go in the top bar's row, so the view keeps room)
  const short = window.matchMedia("(max-height: 500px)");
  const placeTools = () => (short.matches ? bar.appendChild(tools) : bottom.insertBefore(tools, say));
  placeTools();
  short.addEventListener("change", placeTools);
  const button = (id, icon, words, fn, pressable) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.edit = id;
    b.title = words;
    b.setAttribute("aria-label", words.split(" (")[0]);
    if (pressable) b.setAttribute("aria-pressed", "false");
    if (window.iconElement) b.appendChild(window.iconElement(icon));
    const span = document.createElement("span");
    span.textContent = words.split(" (")[0];
    b.appendChild(span);
    b.addEventListener("click", fn);
    return b;
  };
  const group = (...buttons) => {
    const g = document.createElement("span");
    g.className = "mmEditGroup";
    g.append(...buttons);
    bar.appendChild(g);
  };
  group(
    button("point", "circle-dot", "Points (1)", () => setMode("point"), true),
    button("edge", "slash", "Edges (2)", () => setMode("edge"), true),
    button("face", "square", "Faces (3)", () => setMode("face"), true),
  );
  group(
    button("add", "copy-plus", "Add (shift)", () => ((add = !add), panel()), true),
    button("box", "lasso-select", "Box (B)", () => ((boxOn = !boxOn), panel()), true),
    button("all", "copy-check", "All (A)", () => pickAll()),
    button("loop", "route", "Loop (alt-click)", () => pickLoop()),
    button("grow", "plus", "Grow (Ctrl +)", () => setSel(M.grow(mesh, sel))),
    button("shrink", "minus", "Shrink (Ctrl −)", () => setSel(M.shrink(mesh, sel))),
    button("invert", "contrast", "Invert (Ctrl+I)", () => setSel(M.invert(mesh, sel))),
  );
  group(
    button("move", "move", "Move (G)", () => setTool("move"), true),
    button("turn", "rotate-cw", "Turn (R)", () => setTool("turn"), true),
    button("size", "maximize-2", "Size (S)", () => setTool("size"), true),
  );
  group(
    button("undo", "undo-2", "Undo (Ctrl+Z)", () => back(undo, redo)),
    button("redo", "redo-2", "Redo (Ctrl+Shift+Z)", () => back(redo, undo)),
    button("done", "check", "Done (Tab)", () => close()),
  );
  bar.querySelector('[data-edit="done"]').classList.add("primary");
  tools.append(
    button("extrude", "arrow-up", "Extrude (E)", () => runTool("extrude")),
    button("inset", "frame", "Inset (I)", () => runTool("inset")),
    button("delete", "trash-2", "Delete (X)", () => runTool("remove")),
    button("merge", "minimize-2", "Merge (M)", () => runTool("merge")),
    button("fill", "paint-bucket", "Fill (F)", () => runTool("fill")),
    button("loopcut", "ruler", "Loop cut (Ctrl+R)", () => runTool("loopCut")),
    button("subdivide", "grid-3x3", "Subdivide", () => runTool("subdivide")),
    button("bevel", "spline", "Bevel (Ctrl+B)", () => runTool("bevel")),
  );
  // (typed numbers: the picked things' middle, where to move it; how much to turn it; how much bigger)
  numbers.innerHTML =
    '<label><span>Middle</span><input data-num="x" inputmode="decimal" aria-label="The picked things\' middle: across (m)" /><input data-num="y" inputmode="decimal" aria-label="up (m)" /><input data-num="z" inputmode="decimal" aria-label="forward (m)" /></label>' +
    '<label><span>Turn °</span><input data-num="tx" inputmode="decimal" aria-label="Turn round across (degrees)" value="0" /><input data-num="ty" inputmode="decimal" aria-label="Turn round up (degrees)" value="0" /><input data-num="tz" inputmode="decimal" aria-label="Turn round forward (degrees)" value="0" /></label>' +
    '<label><span>Size %</span><input data-num="s" inputmode="decimal" aria-label="Size of the picked things (per cent)" value="100" /></label>';
  numbers.querySelectorAll("input").forEach((input) => input.addEventListener("change", () => typed(/** @type {HTMLInputElement} */ (input))));

  const btn = (id) => /** @type {HTMLButtonElement} */ (ctx.stage.querySelector('[data-edit="' + id + '"]'));
  const field = (id) => /** @type {HTMLInputElement} */ (numbers.querySelector('[data-num="' + id + '"]'));
  function panel() {
    bar.querySelectorAll("[data-edit]").forEach(function (b) {
      const id = b.dataset.edit;
      if (b.hasAttribute("aria-pressed")) b.setAttribute("aria-pressed", String(id === sel.mode || id === tool || (id === "add" && add) || (id === "box" && boxOn)));
    });
    btn("undo").disabled = !undo.length;
    btn("redo").disabled = !redo.length;
    btn("loop").disabled = sel.mode === "face" || !lastEdge;
    const pts = M.pointsOf(mesh, sel);
    const mid = M.middle(mesh, pts);
    numbers.hidden = !pts.size || Boolean(card); // (the adjust card takes its place while it's open)
    ["x", "y", "z"].forEach((k, i) => {
      const input = field(k);
      if (document.activeElement !== input) input.value = String(Math.round(mid[i] * 1000) / 1000);
    });
    words();
  }
  function words() {
    const n = sel.items.size;
    const kind = { point: ["point", "points"], edge: ["edge", "edges"], face: ["face", "faces"] }[sel.mode];
    const used = ctx.otherPoints + mesh.points.length;
    const next = boxOn ? "Drag a box over what to pick" : n ? (tool === "move" ? "Drag the arrows to move them" : tool === "turn" ? "Drag the rings to turn them" : "Drag the handles to size them") + " · or type numbers" : "Tap " + (sel.mode === "point" ? "a point" : sel.mode === "edge" ? "an edge" : "a face") + " to pick it" + (add ? " (adding)" : "");
    const text = (note || (n ? n + " " + kind[n === 1 ? 0 : 1] + " picked" : "Nothing picked") + " · " + next) + " · " + used.toLocaleString() + " of " + M.MOST_POINTS.toLocaleString() + " points · " + ((ctx.otherTriangles || 0) + M.count(mesh).triangles).toLocaleString() + " of " + M.MOST_TRIANGLES.toLocaleString() + " triangles";
    if (say.textContent !== text) say.textContent = text; // (a screen reader hears it once, not every frame)
  }

  // ----- Picking -----
  function setSel(next) {
    closeCard();
    note = "";
    sel = next;
    draw();
    panel();
  }
  function setMode(mode) {
    setSel(M.convert(mesh, sel, mode));
  }
  function setTool(id) {
    tool = id;
    draw();
    panel();
  }
  function pickAll() {
    // (all, or none if all are picked already: Blender's A)
    const all = M.invert(mesh, { mode: sel.mode, items: new Set() });
    setSel(sel.items.size === all.items.size ? { mode: sel.mode, items: new Set() } : all);
  }
  function pickLoop() {
    if (!lastEdge || sel.mode === "face") return;
    if (!M.edgesOf(mesh).some(([a, b]) => a === Math.min(...lastEdge) && b === Math.max(...lastEdge))) return (lastEdge = null), panel(); // (gone since)
    const loop = M.edgeLoop(mesh, lastEdge[0], lastEdge[1]);
    const items = new Set(add ? sel.items : []);
    if (sel.mode === "edge") loop.edges.forEach((e) => items.add(e));
    else loop.points.forEach((v) => items.add(v));
    setSel({ mode: sel.mode, items });
  }
  let box = null; // (the view's place on the page: asked once a tap or a box, not once a point)
  const toScreen = function (p) {
    const v = new THREE.Vector3(...p).applyMatrix4(holder.matrixWorld);
    const d = v.distanceTo(camera.position);
    v.project(camera);
    const r = box || canvas.getBoundingClientRect();
    return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height, d, front: v.z < 1 };
  };
  // (what's under the finger: the face hit, and the nearest point or edge on the near side of it)
  function under(x, y) {
    const r = (box = canvas.getBoundingClientRect());
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
    holder.updateMatrixWorld(true);
    const hit = ray.intersectObject(faces, false)[0];
    const reach = hit ? hit.distance + 0.02 : Infinity;
    if (sel.mode === "face") return hit ? triFace[hit.faceIndex] : null;
    let best = null;
    let bestPx = PICK_PX;
    if (sel.mode === "point")
      mesh.points.forEach((p, i) => {
        const s = toScreen(p);
        const px = Math.hypot(s.x - x, s.y - y);
        if (s.front && s.d <= reach && px < bestPx) (bestPx = px), (best = i);
      });
    else
      for (const [a, b] of edgeList) {
        const s1 = toScreen(mesh.points[a]);
        const s2 = toScreen(mesh.points[b]);
        const dx = s2.x - s1.x;
        const dy = s2.y - s1.y;
        const t = Math.max(0, Math.min(1, ((x - s1.x) * dx + (y - s1.y) * dy) / (dx * dx + dy * dy || 1)));
        const px = Math.hypot(s1.x + dx * t - x, s1.y + dy * t - y);
        if (s1.front && s2.front && Math.min(s1.d, s2.d) <= reach && px < bestPx) (bestPx = px), (best = M.edgeKey(a, b));
      }
    return best;
  }
  function tap(x, y, more, loop) {
    const got = under(x, y);
    if (sel.mode === "edge" && got) lastEdge = got.split(",").map(Number);
    if (loop && got !== null && sel.mode === "edge") return pickLoop();
    const items = new Set(more ? sel.items : []);
    if (got !== null) more && sel.items.has(got) ? items.delete(got) : items.add(got);
    // (two points next to each other picked: their edge is the one Loop goes round)
    if (sel.mode === "point" && items.size >= 2) {
      const last = [...items].slice(-2);
      if (M.edgesOf(mesh).some(([a, b]) => (a === last[0] && b === last[1]) || (a === last[1] && b === last[0]))) lastEdge = last;
    }
    setSel({ mode: sel.mode, items });
  }
  function boxPick(x0, y0, x1, y1, more) {
    box = canvas.getBoundingClientRect();
    const [l, r, t, b] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1)];
    const inside = (p) => {
      const s = toScreen(p);
      return s.front && s.x >= l && s.x <= r && s.y >= t && s.y <= b;
    };
    const items = new Set(more ? sel.items : []);
    // (everything in the box, the hidden side too: Blender's X-ray box select)
    if (sel.mode === "point") mesh.points.forEach((p, i) => inside(p) && items.add(i));
    else if (sel.mode === "edge") edgeList.forEach(([a, b]) => inside(mesh.points[a]) && inside(mesh.points[b]) && items.add(M.edgeKey(a, b)));
    else mesh.faces.forEach((f, i) => inside(M.middle(mesh, new Set(f))) && items.add(i));
    boxOn = false;
    setSel({ mode: sel.mode, items });
  }
  // (one finger: a tap picks, a drag turns the view, or draws the box; two fingers only ever turn and zoom the view)
  const fingers = new Map();
  let start = null;
  let twoFingers = false;
  const rect = document.createElement("div");
  rect.className = "mmEditBox";
  rect.hidden = true;
  ctx.stage.appendChild(rect);
  const onDown = function (e) {
    fingers.set(e.pointerId, e);
    if (fingers.size > 1) {
      twoFingers = true;
      rect.hidden = true;
      start = null;
      return;
    }
    twoFingers = false;
    start = { x: e.clientX, y: e.clientY, box: boxOn && !gizmo.axis };
    if (start.box) controls.enabled = false;
  };
  const onMove = function (e) {
    if (!start || !start.box || twoFingers) return;
    const r = ctx.stage.getBoundingClientRect();
    rect.hidden = false;
    rect.style.left = Math.min(start.x, e.clientX) - r.left + "px";
    rect.style.top = Math.min(start.y, e.clientY) - r.top + "px";
    rect.style.width = Math.abs(e.clientX - start.x) + "px";
    rect.style.height = Math.abs(e.clientY - start.y) + "px";
  };
  const onUp = function (e) {
    fingers.delete(e.pointerId);
    const was = start;
    if (fingers.size === 0) start = null;
    if (!was || twoFingers) return;
    if (was.box) {
      controls.enabled = true;
      rect.hidden = true;
      if (Math.hypot(e.clientX - was.x, e.clientY - was.y) > 6) return boxPick(was.x, was.y, e.clientX, e.clientY, add || e.shiftKey);
    }
    if (Math.hypot(e.clientX - was.x, e.clientY - was.y) > 6 || gizmo.dragging || gizmo.axis) return;
    tap(e.clientX, e.clientY, add || e.shiftKey, e.altKey);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);

  // ----- Moving, turning, sizing what's picked: the handles on the pivot; the points follow it -----
  let drag = null;
  const onDragging = function (e) {
    if (e.value) {
      const pts = M.pointsOf(mesh, sel);
      if (!pts.size) return;
      remember();
      pivot.updateMatrix();
      drag = { from: mesh, pts, inverse: pivot.matrix.clone().invert(), start: pivot.position.clone() };
    } else if (drag) {
      // (the final review: a move past 16 m from the part's middle, or to no number at all, is undone in words (saving
      // would squash it); a drag that moved nothing leaves no undo step)
      const from = drag.from;
      drag = null;
      const bad = mesh.points.some((p) => p.some((x) => !Number.isFinite(x) || Math.abs(x) > 16));
      if (bad) {
        mesh = from;
        undo.pop();
        note = "That goes too far from the part's middle.";
      } else if (mesh === from || mesh.points.every((p, i) => p === from.points[i] || (p[0] === from.points[i][0] && p[1] === from.points[i][1] && p[2] === from.points[i][2]))) undo.pop();
      draw();
      panel();
    }
  };
  let waiting = false;
  const onChange = function () {
    if (!drag) return;
    // (sizing never goes through nothing to minus: that would turn the picked faces inside out)
    if (gizmo.mode === "scale") pivot.scale.set(Math.max(0.01, pivot.scale.x), Math.max(0.01, pivot.scale.y), Math.max(0.01, pivot.scale.z));
    // (stage 3: snapping on, a move goes in 5 cm steps from where the drag started, along the arrows (the world's, or the
    // part's own when the handles are set to it); turning and sizing already step from the start)
    if (ctx.snap && ctx.snap() && gizmo.mode === "translate") {
      const step = 0.05;
      const snapTo = (d) => d.set(Math.round(d.x / step) * step, Math.round(d.y / step) * step, Math.round(d.z / step) * step);
      if (gizmo.space === "local") {
        const d = snapTo(pivot.position.clone().sub(drag.start)); // (measured before the position is set back)
        pivot.position.copy(drag.start).add(d);
      }
      else {
        holder.updateMatrixWorld(true);
        const w0 = holder.localToWorld(drag.start.clone());
        const d = snapTo(holder.localToWorld(pivot.position.clone()).sub(w0));
        pivot.position.copy(holder.worldToLocal(w0.add(d)));
      }
    }
    pivot.updateMatrix();
    const m = pivot.matrix.clone().multiply(drag.inverse);
    const v = new THREE.Vector3();
    mesh = { points: drag.from.points.map((p, i) => (drag.pts.has(i) ? v.set(p[0], p[1], p[2]).applyMatrix4(m).toArray() : p)), faces: drag.from.faces };
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(function () {
        waiting = false;
        if (drag) moveOnly(); // (the handles stay where they are; draw() at the drag's end)
      });
    }
  };
  gizmo.addEventListener("dragging-changed", onDragging);
  gizmo.addEventListener("objectChange", onChange);
  function typed(input) {
    const pts = M.pointsOf(mesh, sel);
    const value = Number(input.value);
    if (!pts.size || !Number.isFinite(value)) return panel();
    const mid = new THREE.Vector3(...M.middle(mesh, pts));
    const m = new THREE.Matrix4();
    const k = input.dataset.num;
    if (k === "x" || k === "y" || k === "z") {
      const to = mid.clone();
      to[k] = value;
      m.makeTranslation(to.x - mid.x, to.y - mid.y, to.z - mid.z);
    } else if (k === "s") {
      const f = value / 100;
      if (f <= 0) return panel();
      m.makeTranslation(mid.x, mid.y, mid.z).multiply(new THREE.Matrix4().makeScale(f, f, f)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
      input.value = "100";
    } else {
      const axis = { tx: new THREE.Vector3(1, 0, 0), ty: new THREE.Vector3(0, 1, 0), tz: new THREE.Vector3(0, 0, 1) }[k];
      m.makeTranslation(mid.x, mid.y, mid.z).multiply(new THREE.Matrix4().makeRotationAxis(axis, (value * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-mid.x, -mid.y, -mid.z));
      input.value = "0";
    }
    const v = new THREE.Vector3();
    const moved = { points: mesh.points.map((p, i) => (pts.has(i) ? v.set(p[0], p[1], p[2]).applyMatrix4(m).toArray() : p)), faces: mesh.faces };
    if (moved.points.some((p) => p.some((x) => !Number.isFinite(x) || Math.abs(x) > 16))) {
      note = "That goes too far from the part's middle.";
      return panel();
    }
    remember();
    mesh = moved;
    draw();
    panel();
  }

  // ----- Stages 2 and 3: the shaping tools; after extrude, inset, loop cut, subdivide or bevel, the adjust card (redoing the
  // tool from the shape before it). Each tool's numbers: [key, words, low, high, step, whole number] -----
  const room = () => ({ points: M.MOST_POINTS - (ctx.otherPoints || 0), triangles: M.MOST_TRIANGLES - (ctx.otherTriangles || 0) });
  const WHAT = { extrude: "Pulled out", inset: "Inset", remove: "Deleted", merge: "Merged", fill: "Filled", loopCut: "Cut round", subdivide: "Cut smaller", bevel: "Bevelled" };
  const NUMBERS = {
    extrude: (v) => [["distance", "Distance (m)", -Math.max(0.05, v.distance * 10), Math.max(0.05, v.distance * 10), 0.001, false]],
    inset: (v) => [["thickness", "Thickness (m)", 0, Math.max(0.05, v.thickness * 10), 0.001, false]],
    loopCut: () => [["cuts", "Cuts", 1, 10, 1, true], ["slide", "Slide", -0.9, 0.9, 0.05, false]],
    subdivide: () => [["cuts", "Cuts", 1, 6, 1, true]],
    bevel: (v) => [["width", "Width (m)", 0.001, Math.max(0.05, v.width * 10), 0.001, false]].concat(v.points ? [] : [["steps", "Steps", 1, 6, 1, true]]),
  };
  const NEXT = { extrude: " · change the distance, or drag the arrows (that ends this card)", inset: " · change the thickness", loopCut: " · change the cuts or slide them", subdivide: " · change the cuts", bevel: " · change the width or the steps" };
  const metres = (x) => Math.round(x * 1000) / 1000 + " m";
  const told = (tool, v) => (tool === "bevel" && v.points ? WHAT.bevel + " " + metres(v.width) + " · change the width" : "") || WHAT[tool] + (tool === "extrude" ? " " + metres(v.distance) : tool === "inset" ? " " + metres(v.thickness) : tool === "bevel" ? " " + metres(v.width) + (v.points ? "" : ", " + v.steps + (v.steps === 1 ? " step" : " steps")) : v.cuts ? " (" + v.cuts + (v.cuts === 1 ? " cut)" : " cuts)") : "") + (NEXT[tool] || "");
  function apply(tool, from, values, each) {
    try {
      return M[tool](from.mesh, from.sel, Object.assign({ room: room(), each }, values));
    } catch (e) {
      return { why: "That can't be done here." }; // (never a broken shape, and always words)
    }
  }
  function startValues(tool, pick) {
    const sel = pick; // (what the tool works on)
    if (tool === "extrude") return { distance: M.startAmount(mesh, sel, "extrude") };
    if (tool === "inset") return { thickness: M.startAmount(mesh, sel, "inset") };
    // (loop cut: the one picked edge, or in edges mode the edge picked last (never an old one from another mode))
    if (tool === "loopCut") return { cuts: 1, slide: 0, edge: sel.mode === "edge" && sel.items.size !== 1 && lastEdge && (!sel.items.size || sel.items.has(M.edgeKey(lastEdge[0], lastEdge[1]))) ? lastEdge : undefined };
    if (tool === "subdivide") return { cuts: 1 };
    if (tool === "bevel") return { width: M.startAmount(mesh, sel, "bevel"), steps: 1, points: sel.mode === "point" };
    return {};
  }
  function runTool(tool, pointsOnly) {
    // (Shift+Ctrl+B: the picked points' corners: the pick as points for the tool only; undo comes back to the pick as it was)
    const pickNow = pointsOnly && sel.mode !== "point" ? M.convert(mesh, sel, "point") : sel;
    const before = { mesh, sel: { mode: pickNow.mode, items: new Set(pickNow.items) } };
    const values = startValues(tool, pickNow);
    const got = apply(tool, before, values, false);
    if (got.why) {
      closeCard();
      note = got.why;
      return panel(); // (the typed numbers back if the card was open)
    }
    remember(); // (one undo step: the shape before the tool)
    lastEdge = null; // (tools renumber the points)
    mesh = got.mesh;
    sel = got.sel;
    note = told(tool, values);
    if (NUMBERS[tool]) openCard(tool, before, values, (tool === "extrude" || tool === "inset") && (before.sel.mode === "face" || M.convert(before.mesh, before.sel, "face").items.size > 0));
    draw();
    panel();
  }
  function openCard(tool, before, values, faces) {
    card = { tool, before, values: Object.assign({}, values), each: false, faces };
    cardBox.setAttribute("role", "group");
    cardBox.setAttribute("aria-label", "Adjust " + { extrude: "extrude", inset: "inset", loopCut: "loop cut", subdivide: "subdivide", bevel: "bevel" }[tool]);
    cardBox.textContent = "";
    const mine = card;
    NUMBERS[tool](values).forEach(([key, words, lo, hi, step, whole], i) => {
      const label = document.createElement("label");
      const name = document.createElement("span");
      name.textContent = words;
      const slider = document.createElement("input");
      Object.assign(slider, { type: "range", min: String(lo), max: String(hi), step: String(step), value: String(values[key]) });
      slider.dataset.card = i ? "slider-" + key : "slider";
      slider.dataset.key = key;
      slider.setAttribute("aria-label", words + " (slider)");
      const number = document.createElement("input");
      Object.assign(number, { inputMode: whole ? "numeric" : "decimal", value: String(values[key]) });
      number.dataset.card = i ? "number-" + key : "number";
      number.dataset.key = key;
      number.setAttribute("aria-label", words + ", typed");
      label.append(name, slider, number);
      cardBox.append(label);
      let pending = null;
      slider.addEventListener("input", () => {
        // (one redo a frame while the slider moves; the words not read out at every step, only when it's let go)
        say.setAttribute("aria-live", "off");
        sliding = true;
        if (pending === null) requestAnimationFrame(() => { const v = pending; pending = null; if (card === mine) adjust(key, v, card.each); });
        pending = Number(slider.value);
      });
      slider.addEventListener("change", () => {
        say.setAttribute("aria-live", "polite");
        sliding = false;
        if (card === mine) (draw(), panel()); // (let go: the shape drawn whole, its shading made again)
      });
      number.addEventListener("change", () => card === mine && adjust(key, Number(number.value), card.each));
    });
    if (faces) cardBox.append(button("each", "ungroup", "Each on its own", () => adjust(null, 0, !card.each), true));
    cardBox.hidden = false;
    syncCard();
  }
  function syncCard(force) {
    if (!card) return;
    cardBox.querySelectorAll("input[data-key]").forEach((input) => {
      if (force || document.activeElement !== input) /** @type {HTMLInputElement} */ (input).value = String(card.values[/** @type {HTMLInputElement} */ (input).dataset.key]);
    });
    const each = cardBox.querySelector('[data-edit="each"]');
    if (each) each.setAttribute("aria-pressed", String(card.each));
  }
  function adjust(key, value, each) {
    if (!card || (key && !Number.isFinite(value))) return syncCard(true);
    const values = Object.assign({}, card.values);
    if (key) {
      const spec = NUMBERS[card.tool](card.values).find((x) => x[0] === key);
      values[key] = spec[5] ? Math.round(value) : value;
      if (card.tool === "inset") values.thickness = Math.max(0, values.thickness);
      if (card.tool === "extrude") values.distance = Math.max(-16, Math.min(16, values.distance));
      if (card.tool === "bevel") values.width = Math.max(0.001, Math.min(16, values.width));
      if (spec[5] || key === "slide") values[key] = Math.max(spec[2], Math.min(spec[3], values[key]));
    }
    const got = apply(card.tool, card.before, values, each);
    if (got.why) {
      // (too thick, too far, too many corners: the card stays at the numbers that last worked, put back there)
      note = got.why;
      syncCard(true);
      return words();
    }
    const moving = sameFaces(mesh.faces, got.mesh.faces) && sel.mode === got.sel.mode;
    mesh = got.mesh; // (the last undo step is still the shape before the tool: no new step)
    sel = got.sel;
    card.values = values;
    card.each = each;
    note = told(card.tool, values);
    syncCard();
    if (moving && sliding) {
      moveOnly(); // (the same faces, points moved: in place while the slider runs; whole again when it's let go)
      words();
    } else {
      draw();
      panel();
    }
  }
  let sliding = false;
  function closeCard() {
    if (!card) return;
    card = null;
    cardBox.hidden = true;
    cardBox.textContent = "";
  }
  // (stage 3: while Edit Mode is open, Ctrl+R (reload: unsaved work lost), Ctrl+B and Shift+Ctrl+B never reach the
  // browser, wherever the focus is; the tools themselves run only from the view)
  const guard = function (e) {
    const k = (e.key || "").toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (k === "r" || k === "b")) e.preventDefault();
  };
  document.addEventListener("keydown", guard, true);

  // ----- Keys (only while the view has them: not while typing) -----
  const keys = function (e) {
    const t = e.target;
    if (e.key === "Escape" && card && t && cardBox.contains(t)) return (e.preventDefault(), e.stopImmediatePropagation(), closeCard(), panel(), canvas.focus && canvas.focus()); // (Escape in the card: it closes)
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    // (only for the view: the pointer over it, or nothing else has the keys; never under an open dialog)
    if (document.querySelector("dialog[open]") || !(t === document.body || t === canvas || canvas.matches(":hover"))) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    const hit = (fn) => (e.preventDefault(), e.stopImmediatePropagation(), fn());
    if (ctrl && k === "z") return hit(() => (e.shiftKey ? back(redo, undo) : back(undo, redo)));
    if (ctrl && k === "y") return hit(() => back(redo, undo));
    if (ctrl && k === "i") return hit(() => setSel(M.invert(mesh, sel)));
    if (ctrl && (k === "+" || k === "=")) return hit(() => setSel(M.grow(mesh, sel)));
    if (ctrl && k === "-") return hit(() => setSel(M.shrink(mesh, sel)));
    if (ctrl && k === "r" && !e.shiftKey) return hit(() => (e.repeat ? null : runTool("loopCut")));
    if (ctrl && k === "b") return hit(() => (e.repeat ? null : runTool("bevel", e.shiftKey)));
    if (ctrl) return;
    if (e.key === "Tab") {
      // (Tab is Done only from the view itself (never Shift+Tab, never from a button: keyboard users move between the
      // buttons); the adjust card open: Tab goes into it)
      const typedBox = card && /** @type {HTMLInputElement} */ (cardBox.querySelector('[data-card="number"]'));
      if (typedBox) return hit(() => typedBox.focus());
      if (e.shiftKey || !(t === canvas || (t === document.body && canvas.matches(":hover")))) return;
      return hit(close);
    }
    if (k === "1" || k === "2" || k === "3") return hit(() => setMode(["point", "edge", "face"][Number(k) - 1]));
    if (k === "a") return hit(pickAll);
    if (k === "b") return hit(() => ((boxOn = !boxOn), panel()));
    if (k === "g") return hit(() => setTool("move"));
    if (k === "r") return hit(() => setTool("turn"));
    if (k === "s") return hit(() => setTool("size"));
    if (e.repeat && "eixmf".includes(k)) return hit(() => {}); // (a held key runs a tool once)
    if (e.repeat && (e.key === "Delete" || e.key === "Backspace")) return hit(() => {});
    if (k === "e") return hit(() => runTool("extrude"));
    if (k === "i") return hit(() => runTool("inset"));
    if (k === "x" || e.key === "Delete" || e.key === "Backspace") return hit(() => runTool("remove"));
    if (k === "m") return hit(() => runTool("merge"));
    if (k === "f") return hit(() => runTool("fill"));
    if (e.key === "Escape") return hit(() => setSel({ mode: sel.mode, items: new Set() }));
  };
  document.addEventListener("keydown", keys, true);

  // ----- Done: the shape back to Model Maker (one step in its undo) -----
  let open = true;
  function close() {
    if (!open) return;
    open = false;
    document.removeEventListener("keydown", keys, true);
    document.removeEventListener("keydown", guard, true);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    gizmo.removeEventListener("dragging-changed", onDragging);
    gizmo.removeEventListener("objectChange", onChange);
    gizmo.detach();
    controls.enabled = true;
    closeCard();
    scene.remove(holder);
    for (const o of [faces, edges, points, pickedFaces]) {
      if (!o.geometry.userData.shared) o.geometry.dispose();
      o.material.dispose();
    }
    short.removeEventListener("change", placeTools);
    bar.remove();
    bottom.remove();
    rect.remove();
    ctx.onDone(mesh, changed);
  }

  setMode("face");
  panel();
  btn("face").focus({ preventScroll: true }); // (the keyboard starts on the bar, not lost on the page)
  return { close, get mesh() { return mesh; }, get selection() { return sel; }, tap, boxPick, runTool, adjust, get drawnFaces() { return faces; }, get card() { return card && { tool: card.tool, amount: Object.values(card.values).find((x) => typeof x === "number"), values: Object.assign({}, card.values), each: card.each }; } };
}
