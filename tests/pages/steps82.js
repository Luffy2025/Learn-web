// Sunrise World: Model Maker's Edit Mode on a phone (390 × 844; docs/design/CORE_MODEL_EDIT_MODE_PRD.md, R9): every
// tool's button on the screen, 44 px and more, with its words; pressing each one works; what's picked in words;
// Done gives the shape back. Stage 2: the shape tools along the bottom (a sideways row: each reachable, 44 px, with
// words), each one works, the adjust card; the view left uncovered between the top bar and the bottom panels
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const mm = () => window.worldModelMakerOpen;
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    // (the final review: wait for the card itself, and press it again if World hasn't started after 30 s: a busy test
    // machine could lose the first press)
    await until(() => $("worldCard") && $("worldCard").offsetParent !== null, 20000);
    $("worldCard").click();
    if (!(await until(() => worldShown && worldWalk, 30000)) && !worldShown) $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens (shown " + Boolean(window.worldShown) + ", walking " + Boolean(window.worldWalk) + "; " + innerWidth + " × " + innerHeight + ")");
    worldGame.ask("model-maker").openModelMaker(); // (not waited for: it waits for the template you pick)
    await until(() => document.querySelector('#worldTemplateDialog [data-template="empty"]'));
    document.querySelector('#worldTemplateDialog [data-template="empty"]').click();
    check(await until(() => mm() && mm().model().parts.length === 1), "Model Maker: a cube");
    mm().pick(0);
    const go = document.querySelector('#worldModelMaker [data-tool="editshape"]');
    const r0 = go && go.getBoundingClientRect();
    check(go && r0.width >= 44 && r0.height >= 44 && r0.right <= innerWidth && r0.bottom <= innerHeight, "the Edit shape button: on the screen, 44 px");
    go.click();
    check(await until(() => mm().editing()), "tap it: Edit Mode");
    const sb = document.querySelector("#worldModelMaker .mmStage").getBoundingClientRect();
    check(sb.width > innerWidth * 0.85 && sb.height > innerHeight * 0.6, "the view fills the phone while editing (" + Math.round(sb.width) + " × " + Math.round(sb.height) + ")");
    const buttons = [...document.querySelectorAll("#worldModelMaker [data-edit]")];
    const onScreen = (b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; };
    const inRow = (b) => b.closest(".mmEditTools");
    // (stage 2: the top bar and the shape tools are rows that scroll sideways on a phone: each button scrolled to)
    const off = buttons.filter((b) => (b.scrollIntoView({ block: "nearest", inline: "nearest" }), !onScreen(b)));
    check(buttons.length >= 21 && !off.length, buttons.length + " tool buttons, each reachable on the screen and 44 px or more" + (off.length ? " (not: " + off.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const topRows = Math.round(document.querySelector("#worldModelMaker .mmEdit").getBoundingClientRect().height);
    check(topRows <= 70, "the top bar one row (" + topRows + " px high)");
    const row = buttons.filter(inRow);
    const unreachable = row.filter((b) => (b.scrollIntoView({ block: "nearest", inline: "nearest" }), !onScreen(b)));
    check(row.length === 8 && !unreachable.length, "the eight shape tools in their sideways row, each reachable on the screen, 44 px" + (unreachable.length ? " (not: " + unreachable.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const wordless = buttons.filter((b) => !b.textContent.trim() || !b.getAttribute("aria-label"));
    check(!wordless.length, "…each with its words" + (wordless.length ? " (not: " + wordless.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const small = buttons.filter((b) => parseFloat(getComputedStyle(b).fontSize) < 13);
    check(!small.length, "…words 13 px or bigger");
    const say = document.querySelector("#worldModelMaker .mmEditSay");
    const sr = say.getBoundingClientRect();
    check(sr.bottom <= innerHeight && sr.top >= 0 && /Nothing picked/.test(say.textContent), "what to do next, in words, on the screen: \"" + say.textContent + "\"");
    const ed = mm().editing();
    for (const id of ["all", "point", "edge", "face", "grow", "shrink", "invert", "all", "move", "turn", "size", "add", "box"]) document.querySelector('#worldModelMaker [data-edit="' + id + '"]').click();
    check(ed.selection.mode === "face" && ed.selection.items.size === 6, "pressing every picking and handle button works (all 6 faces picked at the end)");
    check(document.querySelector('#worldModelMaker [data-edit="box"]').getAttribute("aria-pressed") === "true" && document.querySelector('#worldModelMaker [data-edit="add"]').getAttribute("aria-pressed") === "true", "Add and Box show they're on");
    const nums = document.querySelector("#worldModelMaker .mmEditNumbers").getBoundingClientRect();
    check(nums.right <= innerWidth + 1 && nums.bottom <= innerHeight, "the typed numbers on the screen");
    // (stage 2: each shape tool pressed on the cube's top face; the card; the view left uncovered)
    for (const id of ["add", "box"]) document.querySelector('#worldModelMaker [data-edit="' + id + '"]').click(); // (both off again)
    document.querySelector('#worldModelMaker [data-edit="all"]').click(); // (all were picked: now none)
    const topFace = ed.mesh.faces.findIndex((f) => f.every((v) => ed.mesh.points[v][1] > 0.2));
    const r = mm().canvas.getBoundingClientRect();
    const mid = [0, 1, 2].map((k) => ed.mesh.faces[topFace].reduce((t, v) => t + ed.mesh.points[v][k], 0) / 4);
    const part = mm().model().parts[0];
    const V = mm().camera.position.constructor;
    const sp = new V(mid[0] + part.p[0], mid[1] + part.p[1], mid[2] + part.p[2]).project(mm().camera);
    ed.tap(r.left + ((sp.x + 1) / 2) * r.width, r.top + ((1 - sp.y) / 2) * r.height, false, false);
    check(ed.selection.items.size === 1, "the top face picked by a tap");
    const press = (id) => document.querySelector('#worldModelMaker [data-edit="' + id + '"]').click();
    press("extrude");
    const cardBox = document.querySelector("#worldModelMaker .mmEditCard");
    const cr = cardBox.getBoundingClientRect();
    check(ed.mesh.faces.length === 10 && !cardBox.hidden && cr.left >= 0 && cr.right <= innerWidth + 1 && cr.bottom <= innerHeight && [...cardBox.querySelectorAll("input, button")].every((x) => x.getBoundingClientRect().height >= 44), "Extrude: pulled out, its card on the screen (its slider, number and button 44 px high)");
    const barBottom = document.querySelector("#worldModelMaker .mmEdit").getBoundingClientRect().bottom;
    const lowTop = Math.min(...[...document.querySelectorAll("#worldModelMaker .mmEditBottom > *")].filter((x) => !x.hidden).map((x) => x.getBoundingClientRect().top));
    check(lowTop - barBottom >= innerHeight / 3, "the view left uncovered between the top bar and the bottom panels, with the card open: " + Math.round(lowTop - barBottom) + " px of " + innerHeight + " (at least a third)");
    press("inset");
    check(ed.mesh.faces.length === 14 && ed.card && ed.card.tool === "inset", "Inset: a smaller face ringed by four");
    press("delete");
    check(ed.mesh.faces.length === 13, "Delete: the picked face gone");
    press("edge"); press("all");
    press("fill");
    check(ed.mesh.faces.length === 14, "Fill: the hole closed");
    press("point"); press("all");
    const said = () => document.querySelector("#worldModelMaker .mmEditSay").textContent;
    press("merge");
    check(/whole shape/.test(said()), "Merge on every point: refused in words (" + said() + ")");
    // (the final review: stage 3's buttons pressed on a phone; two fingers moving never change the shape)
    for (let k = 0; k < 30 && !document.querySelector('#worldModelMaker [data-edit="undo"]').disabled; k++) press("undo");
    const tapAt = (p) => { const s2 = new V(p[0] + part.p[0], p[1] + part.p[1], p[2] + part.p[2]).project(mm().camera); ed.tap(r.left + ((s2.x + 1) / 2) * r.width, r.top + ((1 - s2.y) / 2) * r.height, false, false); };
    const topNow = () => ed.mesh.faces.findIndex((f) => f.every((v) => ed.mesh.points[v][1] > 0.2));
    press("edge");
    const e2 = ed.mesh.faces[topNow()].slice(0, 2);
    tapAt([0, 1, 2].map((k) => (ed.mesh.points[e2[0]][k] + ed.mesh.points[e2[1]][k]) / 2));
    press("loopcut");
    check(ed.mesh.faces.length === 10 && ed.card && ed.card.tool === "loopCut", "Loop cut by its button: a ring round the cube (10 faces)");
    press("undo");
    press("face");
    tapAt([0, 1, 2].map((k) => ed.mesh.faces[topNow()].reduce((t, v) => t + ed.mesh.points[v][k], 0) / 4));
    press("subdivide");
    check(ed.mesh.faces.length === 9, "Subdivide by its button: the top in four (9 faces)");
    press("undo");
    press("edge");
    tapAt([0, 1, 2].map((k) => (ed.mesh.points[e2[0]][k] + ed.mesh.points[e2[1]][k]) / 2));
    press("bevel");
    check(ed.mesh.faces.length === 7 && ed.card && ed.card.tool === "bevel", "Bevel by its button: the edge bevelled (7 faces)");
    press("undo");
    const c2 = mm().canvas;
    const before2 = JSON.stringify(ed.mesh);
    const pe = (type, id, x, y) => c2.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: x, clientY: y, bubbles: true, pointerType: "touch", isPrimary: id === 21 }));
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    pe("pointerdown", 21, cx - 30, cy); pe("pointerdown", 22, cx + 30, cy);
    for (let k = 1; k <= 5; k++) { pe("pointermove", 21, cx - 30 - k * 8, cy + k * 3); pe("pointermove", 22, cx + 30 + k * 8, cy - k * 3); }
    pe("pointerup", 22, cx + 70, cy - 15); pe("pointerup", 21, cx - 70, cy + 15);
    check(JSON.stringify(ed.mesh) === before2, "two fingers moving on the phone: the shape unchanged");
    for (let k = 0; k < 30 && !document.querySelector('#worldModelMaker [data-edit="undo"]').disabled; k++) press("undo");
    press("face");
    document.querySelector('#worldModelMaker [data-edit="done"]').click();
    check(await until(() => !mm().editing() && mm().model().parts[0].s === "mesh"), "Done: the cube, a mesh part");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
