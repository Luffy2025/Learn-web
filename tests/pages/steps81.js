// Sunrise World: Model Maker's Edit Mode, stage 1 (docs/design/CORE_MODEL_EDIT_MODE_PRD.md): every shape into Edit
// Mode and back looking the same; picking faces, a box, points, all, invert, grow, a loop; moving by typed numbers,
// undo, redo; two fingers never change the mesh; Model Maker's own tools on a mesh part (mirror, its name, locked);
// saved, opened again, in Build (its kind and tags), placed; seen by a visitor; the out-of-date page guard; the draw
// calls and triangles while editing a big mesh
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const mm = () => window.worldModelMakerOpen;
const mmButton = (sel) => document.querySelector("#worldModelMaker " + sel);
const editButton = (id) => document.querySelector('#worldModelMaker [data-edit="' + id + '"]');
const frames = (n) => new Promise((done) => { let k = 0; const f = () => (++k >= n ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); });
// (the view as a picture, shrunk to 160 × 100: how different two are, 0 to 255 per channel on average)
const shot = async () => { await frames(4); const c = document.createElement("canvas"); c.width = 160; c.height = 100; c.getContext("2d").drawImage(mm().canvas, 0, 0, 160, 100); return c.getContext("2d").getImageData(0, 0, 160, 100).data; };
const diff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i += 4) d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return d / (a.length / 4) / 3; };
// (a point of the edited part on the screen: its place in the part, the part's place in the model)
const onScreen = (p, part) => { const V = mm().camera.position.constructor; const v = new V(p[0] + part.p[0], p[1] + part.p[1], p[2] + part.p[2]).project(mm().camera); const r = mm().canvas.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; };
// (the final review: leaving Edit Mode without a change keeps a shape the shape it was (R1): a no-change step (all
// picked, sized 100 %) makes it a mesh part where a check needs one)
const touch = () => { editButton("all").click(); const k = document.querySelector('#worldModelMaker [data-num="s"]'); k.value = "100"; k.dispatchEvent(new Event("change")); };
const middleOf = (mesh, f) => [0, 1, 2].map((k) => f.reduce((s, v) => s + mesh.points[v][k], 0) / f.length);
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    // (the final review: wait for the card itself, and press it again if World hasn't started after 30 s: a busy test
    // machine could lose the first press)
    await until(() => $("worldCard") && $("worldCard").offsetParent !== null, 20000);
    $("worldCard").click();
    if (!(await until(() => worldShown && worldWalk, 30000)) && !worldShown) $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens (shown " + Boolean(window.worldShown) + ", walking " + Boolean(window.worldWalk) + "; " + innerWidth + " × " + innerHeight + ")");
    document.getElementById("worldApp").scrollIntoView();
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    document.querySelector('#worldCats [data-cat="models"]').click();
    await until(() => document.querySelector('#worldTray [data-item="model-maker"]'));
    document.querySelector('#worldTray [data-item="model-maker"]').click();
    await until(() => document.querySelector('#worldTemplateDialog [data-template="empty"]'));
    document.querySelector('#worldTemplateDialog [data-template="empty"]').click();
    check(await until(() => mm() && mm().model().parts.length === 1), "Model Maker: start from nothing (a cube)");
    check(mmButton('[data-tool="editshape"]'), "an Edit shape button over the view");

    // ----- Every shape: Edit shape, then Done: it's a mesh part now, looking the same -----
    const ids = [...document.querySelectorAll("#worldModelMaker [data-shape]")].map((b) => b.dataset.shape).filter((s, i, all) => s !== "ext" && all.indexOf(s) === i);
    await shot(); // (the view drawn once before the first picture)
    let worst = 0;
    const bad = [];
    for (const s of ids) {
      mmButton('[data-shape="' + s + '"]').click();
      await until(() => mm().model().parts.length === 2 && mm().picked() === 1);
      mm().set((q) => { q.m = "plain"; q.c = "#a5d8ff"; delete q.t; });
      const before = await shot();
      const ed = mm().edit();
      if (!ed) { bad.push(s + " (no Edit Mode)"); continue; }
      touch();
      ed.close();
      await until(() => !mm().editing());
      const part = mm().model().parts[1];
      const after = await shot();
      const d = diff(before, after);
      worst = Math.max(worst, d);
      if (!part || part.s !== "mesh" || d > 1.5) bad.push(s + " (" + (part ? part.s : "gone") + ", " + d.toFixed(2) + ")");
      mmButton('[data-act="remove"]').click();
      await until(() => mm().model().parts.length === 1);
    }
    check(!bad.length, "every shape (" + ids.length + "): Edit shape then Done: a mesh part, looking the same (the most different: " + worst.toFixed(2) + " of 255)" + (bad.length ? ": " + bad.join(", ") : ""));

    // ----- Picking on the cube -----
    mm().pick(0);
    let ed = mm().edit();
    check(ed && document.querySelector("#worldModelMaker.mmEditing") && editButton("face").getAttribute("aria-pressed") === "true", "the cube in Edit Mode: faces picked by default; the other panels out of the way");
    const cubePart = mm().model().parts[0];
    // (the final review: the keyboard starts on the bar; Tab from a button moves on, never Done; Tab from the view is Done)
    check(document.activeElement === editButton("face"), "the keyboard starts on the Faces button");
    editButton("face").dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true }));
    check(mm().editing() === ed, "Tab from a button doesn't close Edit Mode");
    const top = ed.mesh.faces.findIndex((f) => f.every((v) => ed.mesh.points[v][1] > 0.2));
    ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false);
    check(ed.selection.mode === "face" && ed.selection.items.size === 1 && ed.selection.items.has(top), "tap the top face: it's picked");
    check(/1 face picked/.test(document.querySelector("#worldModelMaker .mmEditSay").textContent), "…\"1 face picked\" in words");
    const r = mm().canvas.getBoundingClientRect();
    ed.boxPick(r.left + 2, r.top + 2, r.right - 2, r.bottom - 2, false);
    check(ed.selection.items.size === 6, "a box round it all: its 6 faces");
    editButton("point").click();
    check(ed.selection.mode === "point" && ed.selection.items.size === 8, "Points: the same, as its 8 points");
    editButton("invert").click();
    check(ed.selection.items.size === 0, "Invert: none");
    editButton("all").click();
    check(ed.selection.items.size === 8, "All: all 8");
    editButton("all").click();
    check(ed.selection.items.size === 0, "All again: none (as Blender's A)");
    editButton("face").click();
    ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false);
    editButton("grow").click();
    check(ed.selection.items.size === 5, "Grow from the top face: it and the 4 round it");
    editButton("shrink").click();
    check(ed.selection.items.size === 1 && ed.selection.items.has(top), "Shrink: the top face again");

    // ----- Moving by typed numbers, undo, redo -----
    const ys = () => ed.mesh.faces[top].map((v) => ed.mesh.points[v][1]);
    const was = ys();
    const y = document.querySelector('#worldModelMaker [data-num="y"]');
    y.value = String(Math.round((was[0] + 0.2) * 1000) / 1000);
    y.dispatchEvent(new Event("change"));
    check(ys().every((v, i) => Math.abs(v - was[i] - 0.2) < 1e-6), "type a new middle: the top face 20 cm higher");
    editButton("undo").click();
    check(ys().every((v, i) => Math.abs(v - was[i]) < 1e-6), "Undo: back down");
    editButton("redo").click();
    check(ys().every((v, i) => Math.abs(v - was[i] - 0.2) < 1e-6), "Redo: up again");
    const size = document.querySelector('#worldModelMaker [data-num="s"]');
    size.value = "50";
    size.dispatchEvent(new Event("change"));
    const pts = ed.mesh.faces[top].map((v) => ed.mesh.points[v]);
    check(Math.abs(Math.abs(pts[0][0]) - 0.125) < 1e-6, "Size 50 %: the top face half as wide (round its middle)");
    editButton("undo").click();

    // ----- Two fingers only turn the view: never pick -----
    const before2 = [...ed.selection.items].join();
    const [fx, fy] = onScreen(middleOf(ed.mesh, ed.mesh.faces[(top + 1) % 6]), cubePart);
    const c = mm().canvas;
    const pe = (type, id, x, yy) => c.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: yy, bubbles: true, pointerType: "touch", isPrimary: id === 11 }));
    const shape2 = JSON.stringify(ed.mesh);
    pe("pointerdown", 11, fx, fy); pe("pointerdown", 12, fx + 40, fy);
    for (let k = 1; k <= 5; k++) { pe("pointermove", 11, fx - k * 6, fy + k * 4); pe("pointermove", 12, fx + 40 + k * 6, fy - k * 4); }
    pe("pointerup", 12, fx + 70, fy - 20); pe("pointerup", 11, fx - 30, fy + 20);
    check([...ed.selection.items].join() === before2 && JSON.stringify(ed.mesh) === shape2, "two fingers moving on the view: nothing picked, the shape unchanged");

    // ----- Stage 2: the shaping tools by their keys; the adjust card; undo after adjusting; the card ends with a drag -----
    {
      const start2 = JSON.stringify(ed.mesh);
      const key = (k) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      const card = () => document.querySelector("#worldModelMaker .mmEditCard");
      editButton("face").click();
      ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false);
      const before = JSON.stringify(ed.mesh);
      const topY = () => Math.max(...ed.mesh.points.map((p) => p[1]));
      const y0 = topY();
      key("e");
      check(ed.mesh.faces.length === 10 && ed.card && ed.card.tool === "extrude" && !card().hidden && document.querySelector("#worldModelMaker .mmEditNumbers").hidden && /Pulled out/.test(document.querySelector("#worldModelMaker .mmEditSay").textContent), "E: the top pulled out (10 faces), the adjust card in the typed numbers' place, said in words");
      const first = ed.card.amount;
      const num = card().querySelector('[data-card="number"]');
      num.value = "0.3";
      num.dispatchEvent(new Event("change"));
      check(Math.abs(topY() - (y0 + 0.3)) < 1e-6 && ed.mesh.faces.length === 10, "the card's distance changed to 0.3: the top 0.3 m up (was " + first + "), still one extrude");
      // (the final review: the slider moves the drawn shape in place while it runs, and draws it whole when let go)
      const slider = card().querySelector('[data-card="slider"]');
      slider.value = "0.2";
      slider.dispatchEvent(new Event("input"));
      await frames(3);
      const facesMesh = ed.drawnFaces;
      const ys = facesMesh ? [...Array(facesMesh.geometry.attributes.position.count).keys()].map((i) => facesMesh.geometry.attributes.position.getY(i)) : [];
      check(Math.abs(topY() - (y0 + 0.2)) < 1e-6 && ys.length && Math.abs(Math.max(...ys) - (y0 + 0.2)) < 1e-4, "the slider at 0.2: the shape and its drawing 0.2 m up while it moves (moved in place)");
      slider.dispatchEvent(new Event("change"));
      await frames(2);
      check(Math.abs(topY() - (y0 + 0.2)) < 1e-6 && ed.card.values.distance === 0.2, "let go: the same shape drawn whole, the card at 0.2");
      editButton("undo").click();
      check(JSON.stringify(ed.mesh) === before && !ed.card && card().hidden, "one Undo after adjusting: the shape from before the extrude, the card gone");
      editButton("redo").click();
      check(Math.abs(topY() - (y0 + 0.2)) < 1e-6, "Redo: the extrude as last adjusted (0.2 m) back");
      key("e");
      check(ed.card && !card().hidden, "E again: a new card");
      mm().gizmo().dispatchEvent({ type: "dragging-changed", value: true });
      mm().gizmo().dispatchEvent({ type: "dragging-changed", value: false });
      check(!ed.card && card().hidden, "a drag of the handles ends the card");
      key("i");
      check(ed.card && ed.card.tool === "inset" && ed.mesh.faces.length === 18, "I: the top inset, ringed by four (18 faces), its card");
      const thick = card().querySelector('[data-card="number"]');
      thick.value = "5";
      thick.dispatchEvent(new Event("change"));
      check(/Too thick/.test(document.querySelector("#worldModelMaker .mmEditSay").textContent) && ed.mesh.faces.length === 18 && thick.value === String(ed.card.amount), "a thickness too big: \"Too thick\", the card back at the last that worked");
      key("x");
      check(ed.mesh.faces.length === 17 && !ed.card, "X: the inset face deleted (17 faces), the card gone");
      editButton("edge").click();
      editButton("all").click();
      const h = (m) => { const set = new Set(m.faces.flatMap((f) => f.map((v, c) => v + ">" + f[(c + 1) % f.length]))); return [...set].filter((k) => !set.has(k.split(">").reverse().join(">"))); };
      check(h(ed.mesh).length === 4, "a hole of four open edges where the face was");
      key("f");
      check(ed.mesh.faces.length === 18 && h(ed.mesh).length === 0, "F with all the edges picked: the hole filled (18 faces, none open)");
      editButton("point").click();
      editButton("all").click();
      editButton("all").click();
      const two = ed.mesh.faces[0].slice(0, 2);
      ed.tap(...onScreen(ed.mesh.points[two[0]], cubePart), false, false);
      ed.tap(...onScreen(ed.mesh.points[two[1]], cubePart), true, false);
      const pts = ed.mesh.points.length;
      key("m");
      check(ed.mesh.points.length === pts - 1 && ed.selection.items.size === 1, "M: two points next to each other merged into one (" + pts + " to " + ed.mesh.points.length + ")");
      const refused = JSON.stringify(ed.mesh);
      editButton("all").click();
      key("x");
      check(JSON.stringify(ed.mesh) === refused && /whole shape/.test(document.querySelector("#worldModelMaker .mmEditSay").textContent), "X on every point: refused (\"the whole shape\"), nothing changed");
      for (const id of ["extrude", "inset", "delete", "merge", "fill"]) check(editButton(id), "a " + id + " button");
      // (stage 3a: loop cut by Ctrl+R and its card; Ctrl+R in the card's box never reloads; subdivide; the moves' 5 cm steps)
      for (let k = 0; k < 40 && JSON.stringify(ed.mesh) !== start2 && !editButton("undo").disabled; k++) editButton("undo").click();
      editButton("edge").click();
      const e01 = ed.mesh.faces[top].slice(0, 2);
      const mid01 = [0, 1, 2].map((k) => (ed.mesh.points[e01[0]][k] + ed.mesh.points[e01[1]][k]) / 2);
      ed.tap(...onScreen(mid01, cubePart), false, false);
      check(ed.selection.items.size === 1, "an edge of the top picked");
      const ctrlR = new KeyboardEvent("keydown", { key: "r", ctrlKey: true, bubbles: true, cancelable: true });
      document.body.dispatchEvent(ctrlR);
      check(ctrlR.defaultPrevented && ed.mesh.faces.length === 10 && ed.card && ed.card.tool === "loopCut" && ed.selection.items.size === 4, "Ctrl+R: a loop cut round the cube (10 faces), its card, the new ring picked");
      const cutsBox = card().querySelector('[data-card="number"]');
      cutsBox.value = "3";
      cutsBox.dispatchEvent(new Event("change"));
      check(ed.mesh.faces.length === 18 && ed.card.values.cuts === 3 && card().querySelector('[data-card="slider-slide"]'), "the card's cuts to 3: 18 faces; its slide there too");
      const inBox = new KeyboardEvent("keydown", { key: "r", ctrlKey: true, bubbles: true, cancelable: true });
      cutsBox.focus();
      cutsBox.dispatchEvent(inBox);
      check(inBox.defaultPrevented && ed.mesh.faces.length === 18, "Ctrl+R typed in the card's box: never reaches the browser (no reload), nothing else done");
      editButton("undo").click();
      check(JSON.stringify(ed.mesh) === start2, "one Undo: the cube before the loop cut");
      editButton("face").click();
      ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false);
      editButton("subdivide").click();
      check(ed.mesh.faces.length === 9 && ed.card && ed.card.tool === "subdivide" && ed.selection.items.size === 4, "Subdivide the top: 4 faces (9 in all), its card");
      editButton("undo").click();
      ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false);
      const g = mm().gizmo();
      const yTop = () => ed.mesh.faces[top].map((v) => ed.mesh.points[v][1]);
      const nudge = () => { g.dispatchEvent({ type: "dragging-changed", value: true }); g.object.position.y += 0.07; g.dispatchEvent({ type: "objectChange" }); g.dispatchEvent({ type: "dragging-changed", value: false }); };
      const y1 = yTop();
      nudge();
      const stepOn = yTop().map((v, i) => v - y1[i]);
      mmButton('[data-tool="snap"]').click();
      const y2 = yTop();
      nudge();
      const stepOff = yTop().map((v, i) => v - y2[i]);
      mmButton('[data-tool="snap"]').click();
      g.setSpace("local");
      const y3 = yTop();
      nudge();
      const stepLocal = yTop().map((v, i) => v - y3[i]);
      g.setSpace("world");
      check(stepLocal.every((d) => Math.abs(d - 0.05) < 1e-6), "…with the handles set to the part's own directions too (" + stepLocal[0].toFixed(3) + ")");
      check(stepOn.every((d) => Math.abs(d - 0.05) < 1e-6) && stepOff.every((d) => Math.abs(d - 0.07) < 1e-6), "snapping on: a 7 cm drag moves the points 5 cm (" + stepOn[0].toFixed(3) + "); off: 7 cm (" + stepOff[0].toFixed(3) + ")");
      // (stage 3b: Ctrl+B bevels the picked edge, its width and steps on the card; Shift+Ctrl+B a picked point's corner)
      for (let k = 0; k < 40 && JSON.stringify(ed.mesh) !== start2 && !editButton("undo").disabled; k++) editButton("undo").click();
      editButton("edge").click();
      const eb = ed.mesh.faces[top].slice(0, 2);
      ed.tap(...onScreen([0, 1, 2].map((k) => (ed.mesh.points[eb[0]][k] + ed.mesh.points[eb[1]][k]) / 2), cubePart), false, false);
      const ctrlB = new KeyboardEvent("keydown", { key: "b", ctrlKey: true, bubbles: true, cancelable: true });
      document.body.dispatchEvent(ctrlB);
      check(ctrlB.defaultPrevented && ed.mesh.faces.length === 7 && ed.card && ed.card.tool === "bevel" && card().querySelector('[data-card="number-steps"]'), "Ctrl+B: the edge bevelled (7 faces), its card with width and steps");
      const stepsBox = card().querySelector('[data-card="number-steps"]');
      stepsBox.value = "3";
      stepsBox.dispatchEvent(new Event("change"));
      check(ed.mesh.faces.length === 9 && ed.card.values.steps === 3, "steps to 3: a rounded strip (9 faces)");
      const widthBox = card().querySelector('[data-card="number"]');
      widthBox.value = "5";
      widthBox.dispatchEvent(new Event("change"));
      check(/Too wide/.test(document.querySelector("#worldModelMaker .mmEditSay").textContent) && ed.mesh.faces.length === 9, "a width too big: \"Too wide\", the bevel kept as it was");
      editButton("undo").click();
      editButton("point").click();
      ed.tap(...onScreen(ed.mesh.points[ed.mesh.faces[top][0]], cubePart), false, false);
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "B", ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
      check(ed.mesh.faces.length === 7 && ed.card && ed.card.tool === "bevel" && !card().querySelector('[data-card="number-steps"]'), "Shift+Ctrl+B: the point's corner cut off (7 faces), its card with the width only");
      // (the final review: one Undo after each tool, pressed by its button, gives back exactly the shape before it)
      const toStart = () => { for (let k = 0; k < 40 && JSON.stringify(ed.mesh) !== start2 && !editButton("undo").disabled; k++) editButton("undo").click(); };
      const pickTop = () => (editButton("face").click(), ed.tap(...onScreen(middleOf(ed.mesh, ed.mesh.faces[top]), cubePart), false, false));
      const pickEdge = () => { editButton("edge").click(); const q = ed.mesh.faces[top].slice(0, 2); ed.tap(...onScreen([0, 1, 2].map((k) => (ed.mesh.points[q[0]][k] + ed.mesh.points[q[1]][k]) / 2), cubePart), false, false); };
      const pickTwo = () => { editButton("point").click(); const q = ed.mesh.faces[top].slice(0, 2); ed.tap(...onScreen(ed.mesh.points[q[0]], cubePart), false, false); ed.tap(...onScreen(ed.mesh.points[q[1]], cubePart), true, false); };
      const undoBad = [];
      for (const [id, pick] of [["extrude", pickTop], ["inset", pickTop], ["delete", pickTop], ["subdivide", pickTop], ["loopcut", pickEdge], ["bevel", pickEdge], ["merge", pickTwo]]) {
        toStart();
        pick();
        const was = JSON.stringify(ed.mesh);
        editButton(id).click();
        const changedIt = JSON.stringify(ed.mesh) !== was;
        editButton("undo").click();
        if (!changedIt || JSON.stringify(ed.mesh) !== was) undoBad.push(id + (changedIt ? "" : " (did nothing)"));
      }
      toStart();
      pickTop();
      editButton("delete").click();
      editButton("edge").click();
      editButton("all").click();
      const holed = JSON.stringify(ed.mesh);
      editButton("fill").click();
      const filled = JSON.stringify(ed.mesh) !== holed;
      editButton("undo").click();
      if (!filled || JSON.stringify(ed.mesh) !== holed) undoBad.push("fill");
      check(!undoBad.length, "each tool by its button (extrude, inset, delete, subdivide, loop cut, bevel, merge, fill), then one Undo: exactly the shape before" + (undoBad.length ? " (not: " + undoBad.join(", ") + ")" : ""));
      toStart();
      check(JSON.stringify(ed.mesh) === start2, "undo all the way: the cube as it was before the tools");
      editButton("face").click();
    }

    // ----- A loop round a cylinder -----
    editButton("done").click();
    check(await until(() => !mm().editing() && !document.querySelector("#worldModelMaker.mmEditing") && mm().model().parts[0].s === "mesh"), "Done: the cube's a mesh part, the panels back");
    check(mm().model().parts[0].k.join() === "1,1,1", "…its size folded into its points");
    // (stage 3a: the smooth angle: an edited part's own slider, saved; hidden for a part that isn't a mesh; Model Maker's
    // own move snapping back after Done)
    const smooth = mmButton('[data-slider="look-Smooth angle"]');
    check(smooth && !smooth.closest(".mmSlider").hidden && mm().gizmo().translationSnap === 0.05, "a mesh part has a Smooth angle slider; Model Maker's move snapping back on after Done");
    smooth.value = "0";
    smooth.dispatchEvent(new Event("input"));
    smooth.dispatchEvent(new Event("change"));
    check(mm().model().parts[0].ma === 0, "Smooth angle 0: saved on the part");
    mmButton('[data-shape]').click();
    await until(() => mm().model().parts.length === 2);
    check(smooth.closest(".mmSlider").hidden, "…hidden for a part that isn't a mesh");
    mmButton('[data-act="remove"]').click();
    await until(() => mm().model().parts.length === 1);
    mm().pick(0);
    // (the review's fixes: a mesh part sized after editing keeps its size when edited again; the panels that could change
    // the model are out of the way; Close counts what you did in Edit Mode)
    mm().pick(0);
    mm().set((q) => (q.k = [2, 2, 2]));
    ed = mm().edit();
    const reach = Math.max(...ed.mesh.points.map((p) => Math.abs(p[0])));
    check(Math.abs(reach - 0.5) < 0.002, "a mesh part sized ×2 after editing: Edit Mode shows it at its new size (" + reach.toFixed(3) + " m from the middle)");
    const hiddenWhileEditing = [".mmRail", ".mmLayers", '[data-mm="undo"]', '[data-mm="more"]'].every((q) => getComputedStyle(mmButton(q)).display === "none");
    check(hiddenWhileEditing, "while editing: the rail, Layers, the model's Undo and More are out of the way");
    const stageBox = document.querySelector("#worldModelMaker .mmStage").getBoundingClientRect();
    const whole = document.querySelector("#worldModelMaker .mmBody").getBoundingClientRect();
    check(stageBox.width > whole.width * 0.9 && stageBox.height > whole.height * 0.85, "…and the view fills the window (" + Math.round(stageBox.width) + " × " + Math.round(stageBox.height) + " of " + Math.round(whole.width) + " × " + Math.round(whole.height) + ")");
    editButton("all").click();
    const yField = document.querySelector('#worldModelMaker [data-num="y"]');
    yField.value = String(Number(yField.value) + 0.1);
    yField.dispatchEvent(new Event("change"));
    let asked = null;
    const realAsk = window.askYesNo;
    window.askYesNo = async (t) => ((asked = t), false);
    mmButton('[data-mm="close"]').click();
    check(await until(() => asked === "Close without saving?") && mm() && $("worldModelMaker") && !mm().editing() && mm().model().parts[0].k.join() === "1,1,1", "Close after editing: asked \"Close without saving?\" (staying: the edit kept, its size folded in)");
    window.askYesNo = realAsk;
    mmButton('[data-shape="cyl"]').click();
    await until(() => mm().model().parts.length === 2);
    ed = mm().edit();
    const cyl = mm().model().parts[1];
    editButton("edge").click();
    const bottom = ed.mesh.points.map((p, i) => [p, i]).filter(([p]) => p[1] < -0.2).map(([, i]) => i);
    const a = bottom[0];
    const b = bottom.slice(1).sort((m, n) => Math.hypot(ed.mesh.points[m][0] - ed.mesh.points[a][0], ed.mesh.points[m][2] - ed.mesh.points[a][2]) - Math.hypot(ed.mesh.points[n][0] - ed.mesh.points[a][0], ed.mesh.points[n][2] - ed.mesh.points[a][2]))[0];
    const mid = [0, 1, 2].map((k) => (ed.mesh.points[a][k] + ed.mesh.points[b][k]) / 2);
    ed.tap(...onScreen(mid, cyl), false, false);
    const pickedEdge = [...ed.selection.items][0];
    editButton("loop").click();
    check(pickedEdge && ed.selection.items.size >= 20, "pick an edge round the cylinder's foot, then Loop: the whole ring (" + ed.selection.items.size + " edges)");
    ed.close();
    await until(() => !mm().editing());
    mmButton('[data-act="remove"]').click();
    await until(() => mm().model().parts.length === 1);

    // ----- Model Maker's own tools on a mesh part -----
    mm().pick(0);
    mmButton('[data-act="mirror"]').click();
    const m2 = mm().model();
    check(m2.parts.length === 2 && m2.parts[1].s === "mesh" && m2.parts[1].mv !== m2.parts[0].mv, "Mirror a mesh part: a mirrored mesh copy");
    mm().set((q) => delete q.n);
    check(await until(() => /Mesh/.test(document.querySelector("#worldModelMaker .mmTree").textContent)), "the parts list calls an edited part with no name of its own \"Mesh\"");
    mmButton('[data-act="remove"]').click();
    mm().pick(0);
    mm().set((q) => (q.l = true));
    check(mm().edit() === null && !mm().editing(), "a locked part: no Edit Mode");
    mm().set((q) => delete q.l);

    // ----- The draw calls and triangles while editing a big mesh (two pillows and the cube: about 3,400 points) -----
    for (let k = 0; k < 2; k++) { mmButton('[data-shape="pillow"]').click(); await until(() => mm().model().parts.length === 2 + k); mm().edit(); touch(); mm().editing().close(); await until(() => !mm().editing()); }
    mm().pick(2);
    ed = mm().edit();
    await frames(3);
    const info = mm().renderer.info.render;
    const sayNow = document.querySelector("#worldModelMaker .mmEditSay").textContent;
    log("info", "editing a pillow (" + ed.mesh.points.length + " points; " + sayNow.split(" · ").pop() + "): " + info.calls + " draw calls, " + info.triangles.toLocaleString() + " triangles a frame");
    check(info.calls < 60 && info.triangles < 300000, "…within the budget (PERFORMANCE.md: under 300 draw calls, 300,000 triangles)");
    check(/\d,?\d{3} of 4,?000 points/.test(sayNow), "…how many of the 4,000 points are used, shown: \"" + sayNow + "\"");
    ed.close();
    await until(() => !mm().editing());
    mmButton('[data-act="remove"]').click(); mm().pick(1); mmButton('[data-act="remove"]').click();
    await until(() => mm().model().parts.length === 1);

    // ----- Saved, in Build by its kind and tags, placed, opened again -----
    mm().set((q, m) => { m.cat = "furniture"; m.tags = ["mesh"]; });
    mmButton(".mmName").value = "Edited cube"; mmButton(".mmName").dispatchEvent(new Event("input"));
    mmButton('[data-mm="save"]').click();
    check(await until(() => (FB.models || []).length === 1 && !$("worldModelMaker")), "Save: kept");
    const saved = FB.models[0];
    check(saved.parts.parts[0].s === "mesh" && saved.parts.parts[0].mv && saved.parts.parts[0].mf, "…its mesh part saved (its points and faces)");
    const list = await worldGame.ask("model-maker").models();
    check(list.length === 1 && list[0].cat === "furniture" && list[0].tags.join() === "mesh" && !("parts" in list[0]), "My models lists its name, kind and tags, not its parts");
    const id = "custom." + saved.id;
    check(await until(() => document.querySelector('#worldTray [data-item="' + id + '"]')), "…it's in Build's My models");
    await worldBuilder.tapTile(19.5, 18.5);
    check(worldShown.placed.includes(id), "placed on your island");
    FB.modelPartsCalls = [];
    worldGame.ask("model-maker").reset();
    await worldShown.forget(id);
    check(await until(() => worldShown.placed.includes(id) && FB.modelPartsCalls.length >= 1), "the island asks for its parts (" + FB.modelPartsCalls.length + " request(s))");
    worldBuilder.select(worldShown.entries.find((e) => e.a === id));
    document.querySelector('#worldThingBar [data-do="edit"]').click();
    check(await until(() => mm() && mm().model().parts[0].s === "mesh" && mm().model().parts[0].mv === saved.parts.parts[0].mv), "Edit model: it opens again, its mesh the same");
    mmButton('[data-mm="close"]').click();
    await until(() => !$("worldModelMaker"));

    // ----- A visitor sees it -----
    const g = worldGame;
    const session = g.session;
    FB.worldModels = { [g.world.id]: [{ id: saved.id, name: saved.name, parts: saved.parts, thumbnail: null }] };
    g.session = "visiting";
    g.ask("model-maker").reset();
    const built = await g.ask("model-maker").modelBuilt(saved.id);
    g.session = session;
    g.ask("model-maker").reset();
    check(built && built.model.children.length === 1 && built.model.children[0].geometry.attributes.position.count > 0, "a visitor's page builds it from the island's list");

    // ----- The out-of-date page guard -----
    const maker = await import("./js/world/features/model-maker/modelmaker.js");
    const old = new Blob(['"./js/world/features/model-maker/modelmaker.js?v=1999-01-01"'], { type: "text/html" });
    check((await maker.newerSunrise(URL.createObjectURL(old))) === true, "a newer Sunrise is noticed (its page asked again)");
    FB.models[0].parts.parts.push({ s: "future", p: [0, 0, 0] });
    const realFetch = window.fetch;
    window.fetch = (url, o) => (String(url).split("#")[0] === location.href.split("#")[0] ? Promise.resolve(new Response('"./js/world/features/model-maker/modelmaker.js?v=2999-01-01"')) : realFetch(url, o));
    worldGame.ask("model-maker").reset(); // (read from the server again: as a page opened later would)
    await worldGame.ask("model-maker").openModelMaker(saved.id);
    await until(() => mm());
    const parts = JSON.stringify(FB.models[0].parts);
    const told = [];
    const realTell = window.tellUser;
    window.tellUser = (t, o) => (told.push(t), realTell(t, o));
    mmButton('[data-mm="save"]').click();
    check(await until(() => told.includes("Reload to save")) && JSON.stringify(FB.models[0].parts) === parts, "a model with parts this page can't read, and a newer Sunrise: \"Reload to save\", nothing lost (told: " + JSON.stringify(told) + "; parts kept: " + (JSON.stringify(FB.models[0].parts) === parts) + "; parts the page has: " + mm().model().parts.length + ")");
    window.tellUser = realTell;
    window.fetch = realFetch;
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
