// Sunrise World, phase 3: Build mode: the tray, placing (and not on the sea), Turn, Copy, Delete, moving, Undo and Redo, the grid and Free, Paint (and more land), Height, saving each piece, walls stop you, a doorway doesn't, raised ground and stairs, roofs see-through, the map and named places, coming back to it all, another device changed it
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n, each) => { for (let i = 0; i < n; i++) { worldWalk.tick(0, 0.05); if (each) each(worldWalk.spot()); } return worldWalk.spot(); };
const chunkOf = (cx, cz) => FB.chunks.find((c) => c.cx === cx && c.cz === cz);
const savedThings = () => FB.chunks.flatMap((c) => c.data.objects.map((o) => Object.assign({}, o, { x: o.x + c.cx * 16, z: o.z + c.cz * 16 })));
const tileSaved = (i, j) => chunkOf(Math.floor(i / 16), Math.floor(j / 16)).data.tiles[(j % 16) * 16 + (i % 16)];
const levelSaved = (i, j) => { const h = chunkOf(Math.floor(i / 16), Math.floor(j / 16)).data.heights; return h ? Number(h[(j % 16) * 16 + (i % 16)]) : 0; };
const near = (a, b) => Math.abs(a - b) < 0.01;
// pick a thing in the tray (picking the picked one again stops placing, like tapping it twice)
const choose = (id) => worldBuilder.state().picked !== id && worldBuilder.pickTray({ id, w: 1 });
// walk straight that way on the island (dx, dz), whichever way the camera looks
const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions) // (quicker on the test computer: it draws 3D without a graphics card)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    const things = () => worldShown.entries.filter((e) => e.x >= 0 && e.x < 32 && e.z >= 0 && e.z < 32).length; // (on your island: the land round it comes and goes as you move)
    const start = things();

    // ----- Into Build mode -----
    check($("worldBuildButton") && /Build/.test($("worldBuildButton").textContent) && $("worldMap"), "the top bar: Map and Build");
    $("worldBuildButton").click();
    check(await until(() => worldBuilder && worldMode === "build", 30000), "Build: Build mode");
    check(!$("worldBuildPanel").hidden && $("worldPlay").classList.contains("building") && getComputedStyle($("worldJump")).display === "none" && getComputedStyle($("worldSit")).display === "none" && $("worldLook").hidden && /Play/.test($("worldBuildButton").textContent), "the build panel (no Jump or Sit, just the stick on touch screens; the button says Play)");
    const still = worldWalk.spot();
    worldWalk.press(0, 1);
    const went = run(10);
    worldWalk.press(0, 0);
    check(Math.hypot(went.x - still.x, went.z - still.z) > 1, "you can walk about while building");
    const groundY = worldWalk.spot().y;
    worldWalk.jump();
    check(Math.abs(run(3).y - groundY) < 0.01, "…but not jump");
    worldWalk.goTo(still.x, still.z, still.face);
    worldWalk.press(0, 0);
    check(document.querySelectorAll("#worldCats [data-cat]").length >= 8 && $("worldGrid"), "the kinds of things (Nature, Build, Furniture, Decorations, Outdoors, Mine, My models, Adventure), and Grid");
    check(await until(() => document.querySelector('#worldTray [data-item="nature.tree"]'), 15000), "Nature: trees, flowers…"); // (75 things in the tray now: a few seconds in the test browser)
    document.querySelector('#worldCats [data-cat="furniture"]').click();
    check(await until(() => document.querySelector('#worldTray [data-item="furniture.chair_A_wood"]') && document.querySelector('#worldTray [data-item="furniture.chair_A_wood"]').title === "Wood chair"), "Furniture: with friendly names (Wood chair)");
    check(!document.querySelector('#worldTray [data-item^="city.building"]'), "(the modern city buildings aren't offered)");
    // ----- Groups inside a kind, and the search box -----
    const groupButton = (g) => document.querySelector('#worldGroups [data-group="' + g + '"]');
    check(!$("worldGroups").hidden && ["all", "seats", "beds", "tables", "lights"].every(groupButton) && groupButton("all").getAttribute("aria-pressed") === "true", "Furniture has groups: All, Seats, Beds, Tables & desks, Lights…");
    groupButton("beds").click();
    check(await until(() => groupButton("beds") && groupButton("beds").getAttribute("aria-pressed") === "true") && [...document.querySelectorAll("#worldTray [data-item]")].every((b) => /bed|nightstand/.test(b.dataset.item)) && document.querySelector('#worldTray [data-item="furniture.cosy_bed"]'), "…Beds shows only beds");
    const typeFind = (words) => {
      $("worldFind").value = words;
      $("worldFind").dispatchEvent(new Event("input"));
    };
    typeFind("jacaranda");
    check(await until(() => document.querySelector('#worldTray [data-item="nature.tree@jacaranda"]') && document.querySelectorAll("#worldTray [data-item]").length < 4, 15000) && $("worldGroups").hidden && !document.querySelector('#worldCats [data-cat][aria-pressed="true"]'), "search: jacaranda finds the jacaranda (from Nature, while Furniture was picked)");
    typeFind("lamps");
    check(await until(() => document.querySelector('#worldTray [data-item="furniture.lamp_standing"]') && document.querySelector('#worldTray [data-item="furniture.lamp_table"]'), 15000), "…lamps finds the lamps");
    typeFind("zzqq");
    check(await until(() => document.querySelector("#worldTray .worldTrayEmpty") && !document.querySelector("#worldTray [data-item]")), "…nothing found: it says so");
    document.querySelector('#worldCats [data-cat="nature"]').click();
    check(await until(() => $("worldFind").value === "" && document.querySelector('#worldTray [data-item="nature.tree"]') && groupButton("trees"), 15000), "tapping a kind empties the search: Nature again, with its groups");
    groupButton("trees").click();
    check(await until(() => groupButton("trees").getAttribute("aria-pressed") === "true") && [...document.querySelectorAll("#worldTray [data-item]")].every((b) => /tree|pine|wisteria|palm/.test(b.dataset.item)), "…Trees shows only trees");
    document.querySelector('#worldCats [data-cat="build"]').click();
    check(await until(() => ["kit.wall", "kit.wall_window", "kit.wall_door", "kit.roof_slope", "kit.stairs", "kit.fence", "kit.gate"].every((id) => document.querySelector('#worldTray [data-item="' + id + '"]'))), "Build: walls, windows, a doorway, roofs, stairs, fences, gates");

    // ----- Place a wall -----
    document.querySelector('#worldTray [data-item="kit.wall"]').click();
    check(worldBuilder.state().picked === "kit.wall" && document.querySelector('#worldTray [data-item="kit.wall"]').getAttribute("aria-pressed") === "true" && /Tap the ground to put Wall there/.test($("worldBuildHint").textContent), "pick Wall: the hint says tap the ground");
    await worldBuilder.tapTile(20.3, 22.8);
    let wall = worldBuilder.selected();
    check(things() === start + 1 && wall && wall.a === "kit.wall" && wall.x === 20.5 && wall.z === 22.5, "tap: a wall, in the middle of the tile");
    check(!$("worldThingBar").hidden && !$("worldUndo").disabled, "…picked (Turn, Copy, Delete, Done), and Undo is on");
    worldShown.setTiles([{ i: 0, j: 0, kind: "." }]); // (a bit of water: your island is on the land now)
    await worldBuilder.tapTile(0.5, 0.5);
    check(things() === start + 1 && /Things go on land/.test($("worldBuildHint").textContent), "on the sea: no (things go on land)");
    document.querySelector('#worldTray [data-item="kit.wall"]').click();
    check(!worldBuilder.state().picked, "tap Wall again: stop placing");
    check(await until(() => savedThings().some((o) => o.a === "kit.wall" && o.x === 20.5 && o.z === 22.5), 6000) && /Saved/.test($("worldSaved").textContent), "saved a moment later (that piece of the island)");

    // ----- Turn, Copy, Delete, Undo, Redo, moving -----
    worldBuilder.select(wall);
    check(await until(() => /^Wall \u00b7 kit\.wall\./.test($("worldBuildHint").textContent), 8000), "selected: the hint starts with its name and id (" + $("worldBuildHint").textContent + ")");
    document.querySelector('#worldThingBar [data-do="turn"]').click();
    check(near(wall.r, Math.PI / 2), "Turn: a quarter turn");
    document.querySelector('#worldThingBar [data-do="copy"]').click();
    check(await until(() => things() === start + 2 && worldBuilder.selected() !== wall && worldBuilder.selected().x === 21.5 && near(worldBuilder.selected().r, Math.PI / 2)), "Copy: another, next to it, turned the same");
    const copy = worldBuilder.selected();
    document.querySelector('#worldThingBar [data-do="delete"]').click();
    check(things() === start + 1 && !worldShown.entries.includes(copy) && $("worldThingBar").hidden, "Delete: gone");
    $("worldUndo").click();
    check(things() === start + 2 && worldShown.entries.includes(copy), "Undo: it's back");
    $("worldRedo").click();
    check(things() === start + 1, "Redo: gone again");
    $("worldUndo").click(); $("worldUndo").click();
    check(things() === start + 1 && near(copy.r, Math.PI / 2) && !worldShown.entries.includes(copy) && near(wall.r, Math.PI / 2), "Undo twice: the copy goes (back to one turned wall)");
    $("worldUndo").click();
    check(near(wall.r, 0), "…and Undo again: not turned");
    worldBuilder.select(wall);
    worldBuilder.dragTo(18.2, 21.7);
    check(wall.x === 18.5 && wall.z === 21.5, "drag it: it moves (to the middle of a tile)");
    $("worldUndo").click();
    check(wall.x === 20.5 && wall.z === 22.5, "Undo: back where it was");
    // keys, on a computer
    worldBuilder.select(wall);
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true }));
    check(near(wall.r, Math.PI / 2), "R: turn");
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    check(near(wall.r, 0), "Ctrl+Z: undo");
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check(!worldBuilder.selected(), "Esc: done");

    // ----- Free (off the grid) -----
    $("worldGrid").click();
    check(worldBuilder.state().grid === false && $("worldGrid").getAttribute("aria-pressed") === "false", "Grid off: Free");
    choose("nature.flowers");
    await worldBuilder.tapTile(10.37, 21.12);
    const flowers = worldBuilder.selected();
    check(flowers && near(flowers.x, 10.35) && near(flowers.z, 21.1), "Free: anywhere (" + flowers.x + ", " + flowers.z + ")");
    worldBuilder.turn();
    check(near(flowers.r, Math.PI / 4), "…and eighth turns");
    worldBuilder.pickTray(null);
    $("worldGrid").click();

    // ----- Paint -----
    document.querySelector('#worldBuildPanel [data-tool="paint"]').click();
    check(!$("worldPaintPart").hidden && $("worldThingsPart").hidden && [...document.querySelectorAll("#worldPaintPart [data-paint]")].filter((b) => !b.hidden).length === 7, "Paint: 7 paints (grass, sand, path, soil, stone, wood floor, water)");
    document.querySelector('#worldPaintPart [data-paint="d"]').click();
    check(/paint it soil/.test($("worldBuildHint").textContent), "…the hint says drag to paint");
    worldBuilder.strokeTiles([[9, 22], [10, 22], [11, 22]]);
    check(["d", "d", "d"].join() === [9, 10, 11].map((i) => worldShown.tileAt(i, 22).kind).join(), "drag: soil (a garden bed)");
    worldBuilder.paint("s");
    check(worldShown.tileAt(2, 6).kind === "g", "(grass at the edge: your island is on the land, no sea round it)");
    worldBuilder.strokeTiles([[2, 6], [3, 6]]);
    check(worldShown.tileAt(2, 6).kind === "s" && worldShown.groundAt(...worldShown.toScene(2.5, 6.5)) !== null, "paint sand on the grass");
    $("worldUndo").click();
    check(worldShown.tileAt(2, 6).kind === "g" && worldShown.tileAt(9, 22).kind === "d", "Undo: the whole stroke goes back at once");
    worldBuilder.paint("f");
    worldBuilder.strokeTiles([[20, 22], [21, 22], [20, 23], [21, 23]]);
    check(await until(() => tileSaved(9, 22) === "d" && tileSaved(20, 22) === "f", 6000), "saved: the soil and a wood floor");

    // ----- Height -----
    document.querySelector('#worldBuildPanel [data-tool="height"]').click();
    check(!$("worldHeightPart").hidden && /raise it a step/.test($("worldBuildHint").textContent), "Height: raise");
    const strip = [];
    for (let i = 12; i <= 20; i++) for (const j of [20, 21]) strip.push([i, j]);
    worldBuilder.strokeTiles(strip);
    check(worldShown.tileAt(16, 20).level === 1 && near(worldShown.groundAt(...worldShown.toScene(16.5, 20.5)), 0.43 + 0.35), "drag: a raised strip, a step up");
    document.querySelector('#worldHeightPart [data-height="-1"]').click();
    worldBuilder.strokeTiles([[12, 20]]);
    check(worldShown.tileAt(12, 20).level === 0, "Lower: down again");
    worldBuilder.height(1);
    worldBuilder.strokeTiles([[12, 20]]);
    check(await until(() => levelSaved(16, 20) === 1 && levelSaved(12, 21) === 1, 6000), "saved: the heights");

    // ----- A wall across the path, with a doorway; a roof -----
    document.querySelector('#worldBuildPanel [data-tool="things"]').click();
    for (const [id, x] of [["kit.wall", 14.5], ["kit.wall", 15.5], ["kit.wall_door", 16.5], ["kit.wall", 17.5], ["kit.wall", 18.5]]) {
      choose(id);
      await worldBuilder.tapTile(x, 17.5);
      worldShown.change(worldBuilder.selected(), { r: 0 }); // (across the path: new walls turn like the last one you turned)
    }
    choose("kit.roof_flat");
    await worldBuilder.tapTile(16.5, 24.5);
    worldBuilder.pickTray(null);
    worldBuilder.select(null);

    // ----- Back to Play: walls stop you, the doorway doesn't -----
    $("worldBuildButton").click();
    check(worldMode === "play" && !worldBuilder && !$("worldPlay").hidden && $("worldBuildPanel").hidden, "Play: back to walking");
    await wait(400);
    const st = worldShown.view.stats();
    check(st.calls > 0 && st.calls < 150, "with the new walls and things: still within the phone budget (" + st.calls + " draw calls, " + things() + " things)");
    worldWalk.goTo(...worldShown.toScene(15.5, 18.6), 0);
    toward(0, -1);
    let through = false;
    run(150, (p) => { const [x, z] = worldShown.toTiles(p.x, p.z); if (x > 14 && x < 16 && z < 16.9) through = true; });
    worldWalk.press(0, 0);
    check(!through, "a wall: it stops you");
    worldWalk.goTo(...worldShown.toScene(16.5, 18.6), 0);
    toward(0, -1);
    let inDoor = false;
    run(20, (p) => { const z = worldShown.toTiles(p.x, p.z)[1]; if (z < 16.6) inDoor = true; });
    worldWalk.press(0, 0);
    check(inDoor, "the doorway: you walk through");

    // ----- Raised ground: too high to walk up; jump, or stairs -----
    worldWalk.goTo(...worldShown.toScene(16.5, 23.2), 0);
    worldWalk.follow();
    toward(0, -1);
    let up = false;
    run(80, (p) => { if (p.y > 0.7) up = true; });
    worldWalk.press(0, 0);
    check(!up && worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z)[1] > 21.9, "a step up: you can't just walk up it");
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    choose("kit.stairs");
    await worldBuilder.tapTile(16.5, 22.5);
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    worldWalk.goTo(...worldShown.toScene(16.5, 23.6), 0);
    worldWalk.follow();
    toward(0, -1);
    for (let i = 0; i < 80 && !up; i++) { worldWalk.tick(0, 0.05); if (worldWalk.spot().y > 0.75) up = true; } // (up: stop, not on to the cottage door)
    worldWalk.press(0, 0);
    check(up, "Stairs: up you go");

    // ----- Roofs: see-through when you're under one -----
    worldWalk.goTo(...worldShown.toScene(16.5, 24.5), 0);
    run(3);
    check(worldShown.roofsSeeThrough() === true, "under a roof: it's see-through (so you can see yourself)");
    worldWalk.goTo(...worldShown.toScene(16.5, 26.5), 0);
    run(3);
    check(worldShown.roofsSeeThrough() === false, "out from under it: a normal roof");

    // ----- The map -----
    $("worldMap").click();
    check(await until(() => $("worldMapDialog") && $("worldMapDialog").open && $("worldMapCanvas").width > 0), "Map: your island from above");
    check($("worldMapGo").disabled && $("worldMapName").disabled, "(Go here and Name this place: after you tap a spot)");
    const r = $("worldMapCanvas").getBoundingClientRect();
    // (the map shows the whole world: from bounds.minI to bounds.maxI)
    const mb = worldShown.bounds;
    const span = Math.max(mb.maxI - mb.minI, mb.maxJ - mb.minJ);
    $("worldMapCanvas").dispatchEvent(new MouseEvent("click", { clientX: r.left + r.width * ((10 - mb.minI) / span), clientY: r.top + r.height * ((21 - mb.minJ) / span), bubbles: true }));
    check(!$("worldMapGo").disabled && !$("worldMapName").disabled, "tap a spot: Go here, Name this place");
    window.prompt = () => "Garden"; // (fake.js asks with the browser's prompt: answered here)
    $("worldMapName").click();
    check(await until(() => (FB.worlds[0].settings.places || []).length === 1 && FB.worlds[0].settings.places[0].n === "Garden" && document.querySelectorAll(".worldPlaces li").length === 1), "name it Garden: saved, in the list");
    document.querySelector(".worldPlaces li button").click();
    const there = worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z);
    check((await until(() => !$("worldMapDialog"))) && Math.hypot(there[0] - 10, there[1] - 21) < 2, "Go: you're in the garden (" + there.map((v) => Math.round(v * 10) / 10) + ")");

    // ----- Leave, and come back: it's all there -----
    const count = things();
    $("worldBack").click();
    check(await until(() => currentScreen === "home" && !worldShown), "back to the Dashboard (saved first)");
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "open it again");
    check(things() === count && worldShown.entries.some((e) => e.a === "kit.wall_door") && worldShown.entries.some((e) => e.a === "kit.stairs"), "…the walls, doorway, stairs and roof are there (" + count + " things)");
    check(worldShown.tileAt(20, 22).kind === "f" && worldShown.tileAt(16, 20).level === 1, "…the wood floor and the raised strip too");

    // ----- Another device changed the island meanwhile -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    const piece = chunkOf(1, 1);
    piece.data.objects.push({ a: "nature.rock", x: 2.5, z: 2.5, r: 0, w: 1 });
    piece.updated_at = new Date(Date.now() + 60000).toISOString(); // (saved somewhere else)
    choose("nature.tree");
    await worldBuilder.tapTile(24.5, 22.5);
    check(await until(() => /changed somewhere else/.test($("worldNote").textContent), 20000), "your next save: it says the island changed somewhere else (" + $("worldNote").textContent + " / " + $("worldSaved").textContent + ")");
    check(await until(() => worldShown && worldShown.entries.some((e) => e.a === "nature.rock" && e.x === 18.5 && e.z === 18.5), 20000), "…and shows the newest (with the other device's rock)");
    check(await until(() => worldBuilder && worldMode === "build"), "…still in Build mode");
    $("worldBack").click(); await wait(300);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
