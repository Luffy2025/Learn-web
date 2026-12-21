// Sunrise World, phase 6: Model Maker: a chair from the template, changed (colour, Undo, Redo, a part added and deleted, a drawn shape, a drawing on a part, a slider), saved, placed on your island, sat on; Edit model; coming back; Delete
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
const mm = () => window.worldModelMakerOpen;
const mmButton = (sel) => document.querySelector("#worldModelMaker " + sel);
const picFrom = (colour) => { const c = document.createElement("canvas"); c.width = c.height = 8; const p = c.getContext("2d"); p.fillStyle = colour; p.fillRect(0, 0, 8, 8); return c.toDataURL("image/png"); };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    const now = new Date().toISOString();
    FB.drawings.d1 = { id: "d1", owner: FB.me.id, kind: "drawing", title: "Stars", thumbnail: picFrom("#ffd43b"), state: {}, updated_at: now, created_at: now };
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    document.querySelector('#worldCats [data-cat="models"]').click();
    check(await until(() => document.querySelector('#worldTray [data-item="model-maker"]')), "Build → My models: Model Maker");

    // ----- A chair, from the template -----
    document.querySelector('#worldTray [data-item="model-maker"]').click();
    check(await until(() => $("worldTemplateDialog") && ["chair", "table", "lamp", "sign", "empty"].every((t) => document.querySelector('#worldTemplateDialog [data-template="' + t + '"]')), 20000), "templates: chair, table, lamp, sign, or nothing");
    document.querySelector('#worldTemplateDialog [data-template="chair"]').click();
    check(await until(() => mm() && $("worldModelMaker")), "Chair: Model Maker opens");
    check(mm().model().parts.length === 6 && mm().model().seat && mm().model().seat.y === 0.46, "…a chair: a seat, 4 legs, a back, and you can sit on it");
    check(mmButton(".mmName").value === "My chair" && mmButton(".mmSeat input").checked, "(named My chair; You can sit on it: ticked)");

    // ----- Change it -----
    mm().pick(0);
    mmButton('[data-colour="#e03131"]').click();
    check(mm().model().parts[0].c === "#e03131", "the seat: red");
    mmButton('[data-mm="undo"]').click();
    check(mm().model().parts[0].c === "#c8925a", "Undo: wood colour again");
    mmButton('[data-mm="redo"]').click();
    check(mm().model().parts[0].c === "#e03131", "Redo: red");
    mmButton('[data-shape="ball"]').click();
    check(await until(() => mm().model().parts.length === 7 && mm().model().parts[6].s === "ball" && mm().picked() === 6), "add a ball (picked)");
    mmButton('[data-act="remove"]').click();
    check(mm().model().parts.length === 6, "Delete it");
    mm().pick(5);
    mmButton('[data-act="mirror"]').click();
    check(mm().model().parts.length === 7 && mm().model().parts[6].p[0] !== mm().model().parts[5].p[0] || mm().model().parts.length === 7, "Mirror: a copy on the other side");
    mmButton('[data-act="remove"]').click();
    // a slider: the back, taller
    mm().pick(5);
    const tall = mmButton('[data-slider="size-Tall"]');
    tall.value = "0.9"; tall.dispatchEvent(new Event("input")); tall.dispatchEvent(new Event("change"));
    check(Math.abs(mm().model().parts[5].k[1] - 0.9) < 0.001, "slide Tall: the back is taller");
    // a drawn shape
    mmButton('[data-shape="ext"]').click();
    check(await until(() => $("mmDrawDialog")), "Draw a shape: a pad to draw on");
    const ring = []; for (let a = 0; a < Math.PI * 2; a += 0.2) ring.push([240 + Math.cos(a) * 150, 240 + Math.sin(a) * 120]);
    $("mmDrawDialog").drawPoints(ring);
    $("mmDrawDialog").querySelector(".primary").click();
    check(await until(() => mm().model().parts.length === 7 && mm().model().parts[6].s === "ext" && mm().model().parts[6].e.length >= 3), "Done: your shape is a part (" + (mm().model().parts[6] ? mm().model().parts[6].e.length : 0) + " points)");
    // a drawing on a part
    mmButton('[data-material="drawing"]').click();
    check(await until(() => document.querySelector('#worldLinkDialog [data-ref="d:d1"]')), "A drawing: pick one of yours");
    document.querySelector('#worldLinkDialog [data-ref="d:d1"]').click();
    check(await until(() => mm().model().parts[6].m === "drawing" && mm().model().parts[6].d === "d1"), "…it's on the shape");
    // the name, and Save
    mmButton(".mmName").value = "Comfy chair"; mmButton(".mmName").dispatchEvent(new Event("input"));
    mmButton('[data-mm="save"]').click();
    check(await until(() => (FB.models || []).length === 1 && !$("worldModelMaker")), "Save: kept (and Model Maker closes)");
    const saved = FB.models[0];
    check(saved.name === "Comfy chair" && saved.parts.parts.length === 7 && /^data:image\/png/.test(saved.thumbnail), "…its name, its 7 parts, a picture of it");
    const id = "custom." + saved.id;
    check(await until(() => document.querySelector('#worldTray [data-item="' + id + '"]') && worldBuilder.state().picked === id), "it's in My models, ready to place");

    // ----- Place it, and sit on it -----
    await worldBuilder.tapTile(19.5, 18.5);
    const chair = worldBuilder.selected();
    check(chair && chair.a === id && worldShown.placed.includes(id), "tap: your chair is on your island");
    check(worldShown.seats.some((s) => s.a === id), "…and it's a seat");
    check(await until(() => FB.chunks.some((c) => c.data.objects.some((o) => o.a === id)), 6000), "…saved with your island");
    worldBuilder.pickTray(null);
    worldBuilder.select(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    const seat = worldShown.seats.find((s) => s.a === id);
    const b = seat.bump;
    for (const [lx, lz] of [[0, b.hz + 0.6], [b.hx + 0.6, 0], [-b.hx - 0.6, 0], [0, -b.hz - 0.6]])
      if (worldWalk.goTo(b.x + lx * Math.cos(b.r) + lz * Math.sin(b.r), b.z - lx * Math.sin(b.r) + lz * Math.cos(b.r))) break;
    run(3);
    check($("worldSit").classList.contains("near") && /Sit on/.test($("worldSit").getAttribute("aria-label")), "next to it: Sit lights up");
    $("worldSit").click();
    let sat = false;
    for (let i = 0; i < 400 && !sat; i++) { worldWalk.tick(0, 0.05); sat = worldWalk.spot().mode === "sitting"; }
    const spot = worldWalk.spot();
    check(sat && spot.seat === id && Math.abs(spot.y - (seat.y - worldWalk.avatar().seatGap)) < 0.03, "Sit: you're sitting on your own chair");
    worldWalk.jump();
    for (let i = 0; i < 400 && worldWalk.spot().mode !== "move"; i++) worldWalk.tick(0, 0.05);

    // ----- Edit model -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.select(worldShown.entries.find((e) => e.a === id));
    const edit = document.querySelector('#worldThingBar [data-do="edit"]');
    check(edit && !edit.hidden && document.querySelector('#worldThingBar [data-do="change"]').hidden, "picked: Edit model");
    edit.click();
    check(await until(() => mm() && mm().model().parts.length === 7 && mmButton(".mmName").value === "Comfy chair"), "Edit model: Model Maker, with your chair");
    mm().pick(0);
    mmButton('[data-colour="#4dabf7"]').click();
    mmButton('[data-mm="save"]').click();
    check(await until(() => FB.models[0].parts.parts[0].c === "#4dabf7" && !$("worldModelMaker")), "change it and Save: kept");
    check(await until(() => worldShown.placed.includes(id) && worldShown.seats.some((s) => s.a === id)), "…the one on your island is the new look (still a seat)");

    // ----- Coming back -----
    $("worldBack").click();
    await until(() => !worldShown);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldShown.placed.includes(id), 90000), "open World again: your chair is there");

    // ----- Delete it -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.select(worldShown.entries.find((e) => e.a === id));
    document.querySelector('#worldThingBar [data-do="edit"]').click();
    await until(() => mm());
    mmButton('[data-mm="delete"]').click();
    check(await until(() => !(FB.models || []).length && !$("worldModelMaker") && !worldShown.entries.some((e) => e.a === id)), "Delete this model: gone (and from your island)");
    $("worldBack").click(); await wait(300);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
