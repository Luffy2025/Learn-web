// Sunrise World: Model Maker's Edit Mode, stage 2, on a phone on its side (844 × 390; docs/design/CORE_MODEL_EDIT_MODE_PRD.md,
// "The contract: stage 2"): every Edit Mode button reachable and 44 px (the shape tools in their sideways row); Extrude
// and its card on the screen; the view left uncovered between the top bar and the bottom panels, at least a third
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
    worldGame.ask("model-maker").openModelMaker();
    await until(() => document.querySelector('#worldTemplateDialog [data-template="empty"]'));
    document.querySelector('#worldTemplateDialog [data-template="empty"]').click();
    check(await until(() => mm() && mm().model().parts.length === 1), "Model Maker: a cube");
    mm().pick(0);
    const ed = mm().edit();
    check(ed && mm().editing(), "Edit Mode");
    const onScreen = (b) => { const r = b.getBoundingClientRect(); return r.width >= 44 && r.height >= 44 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; };
    const buttons = [...document.querySelectorAll("#worldModelMaker [data-edit]")];
    const off = buttons.filter((b) => (b.scrollIntoView({ block: "nearest", inline: "nearest" }), !onScreen(b)));
    check(buttons.length >= 21 && !off.length, buttons.length + " buttons, each reachable on the screen, 44 px" + (off.length ? " (not: " + off.map((b) => b.dataset.edit).join(", ") + ")" : ""));
    const top = ed.mesh.faces.findIndex((f) => f.every((v) => ed.mesh.points[v][1] > 0.2));
    const r = mm().canvas.getBoundingClientRect();
    const mid = [0, 1, 2].map((k) => ed.mesh.faces[top].reduce((t, v) => t + ed.mesh.points[v][k], 0) / 4);
    const part = mm().model().parts[0];
    const V = mm().camera.position.constructor;
    const sp = new V(mid[0] + part.p[0], mid[1] + part.p[1], mid[2] + part.p[2]).project(mm().camera);
    ed.tap(r.left + ((sp.x + 1) / 2) * r.width, r.top + ((1 - sp.y) / 2) * r.height, false, false);
    const uncovered = () => {
      const barBottom = document.querySelector("#worldModelMaker .mmEdit").getBoundingClientRect().bottom;
      const lowTop = Math.min(...[...document.querySelectorAll("#worldModelMaker .mmEditBottom > *")].filter((x) => !x.hidden).map((x) => x.getBoundingClientRect().top));
      return Math.round(lowTop - barBottom);
    };
    const sizes = () => [".mmEdit", ".mmEditNumbers", ".mmEditCard", ".mmEditTools", ".mmEditSay", ".mmStage"].map((q) => { const e = document.querySelector("#worldModelMaker " + q); const b = e && e.getBoundingClientRect(); return q + " " + (e && !e.hidden ? Math.round(b.left) + "," + Math.round(b.top) + " " + Math.round(b.width) + "×" + Math.round(b.height) : "hidden"); }).join("; ");
    log("info", "window " + innerWidth + " × " + innerHeight + "; the panels: " + sizes());
    check(ed.selection.items.size === 1 && uncovered() >= innerHeight / 3, "a face picked (the typed numbers showing): " + uncovered() + " px of " + innerHeight + " uncovered (at least a third)");
    document.querySelector('#worldModelMaker [data-edit="extrude"]').click();
    const card = document.querySelector("#worldModelMaker .mmEditCard");
    check(ed.mesh.faces.length === 10 && !card.hidden && onScreen(card) && uncovered() >= innerHeight / 3, "Extrude: its card on the screen, " + uncovered() + " px uncovered");
    // (stage 3a: the loop cut card, with its two numbers in one row, still leaving a third of the view)
    document.querySelector('#worldModelMaker [data-edit="undo"]').click();
    document.querySelector('#worldModelMaker [data-edit="edge"]').click();
    const e = ed.mesh.faces[top].slice(0, 2);
    const em = [0, 1, 2].map((k) => (ed.mesh.points[e[0]][k] + ed.mesh.points[e[1]][k]) / 2);
    const ep = new V(em[0] + part.p[0], em[1] + part.p[1], em[2] + part.p[2]).project(mm().camera);
    ed.tap(r.left + ((ep.x + 1) / 2) * r.width, r.top + ((1 - ep.y) / 2) * r.height, false, false);
    document.querySelector('#worldModelMaker [data-edit="loopcut"]').click();
    check(ed.card && ed.card.tool === "loopCut" && !card.hidden && onScreen(card) && uncovered() >= innerHeight / 3, "Loop cut: its card (cuts and slide) on the screen, " + uncovered() + " px uncovered");
    document.querySelector('#worldModelMaker [data-edit="done"]').click();
    check(await until(() => !mm().editing() && mm().model().parts[0].s === "mesh"), "Done: the cut cube kept");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
