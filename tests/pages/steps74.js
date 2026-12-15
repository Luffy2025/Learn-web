// Sunrise World, two layers: your own land (256 × 256 tiles, yours to change: only your island saved at the start, sea round the mainland to build out into, a piece added when you change it) and the big world (8 × 8 km, the same for everyone from one seed: a town in the middle, look-only, the map's Near you / This area / Whole world and fast travel, a live channel for each square km, the people near you shown (within 60 tiles, the 20 nearest, never anyone you've blocked)); Explore and Home; how far you see; the graphics add-ons; phones: a finger on the stick never turns the camera
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const budget = () => ({ low: [150, 150000, "phone"], medium: [250, 400000, "tablet"], high: [400, 1000000, "computer"] })[worldQuality()]; // (docs/WORLD-ASSETS.md section 6)
const mine = () => FB.chunks.filter((c) => c.world === FB.worlds[0].id);
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-world-quality");
    localStorage.removeItem("sunrise-world-distance");
    localStorage.removeItem("sunrise-world-effects");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens: your own land");
    check(await until(() => worldShown.settled(), 30000), "…and the land round you is ready");
    // ----- Your own land -----
    let shown = worldShown;
    check(mine().length === 4 && mine().every((c) => c.cx >= 0 && c.cx <= 1 && c.cz >= 0 && c.cz <= 1), "a new world saves only your island (4 pieces; the mainland and the sea round it are worked out)");
    check(await until(() => FB.worlds[0].settings.big === 2), "…marked (so the causeways aren't added again)");
    check(shown.land.personal && shown.world.maxI - shown.world.minI === 256 && shown.world.maxJ - shown.world.minJ === 256, "your land is 256 × 256 tiles (about 250 m)");
    const r = shown.distance();
    check(shown.pieceCount() === (2 * r + 1) * (2 * r + 1) && !shown.view.scene.getObjectByName("farLand"), "the land near you is shown (" + shown.pieceCount() + " pieces; no far-off land at home)");
    let dry = true;
    for (let i = 28; i <= 50; i++) if (shown.groundAt(...shown.toScene(i + 0.5, 16)) === null) dry = false;
    check(dry, "a causeway east from your island to the mainland");
    check(shown.tileAt(100, 16).kind === "." && shown.tileAt(100, 16).smooth === false, "past the mainland: sea, to build out into");
    // (the potted bushes by the cottage: a round shrub in a terracotta pot now; the house plants)
    const potted = await shown.ensure("city.bush");
    check(shown.entries.some((e) => e.a === "city.bush") && potted.parts.length >= 3 && potted.box.max.y > 0.6, "the potted bushes: a round shrub in a terracotta pot (" + potted.parts.length + " parts)");
    const plants = await Promise.all(["plants.monstera", "plants.succulent", "plants.pothos"].map((id) => shown.ensure(id)));
    check(plants.every((p) => p && p.parts && p.parts.length), "new house plants to put down: a monstera, a succulent bowl, a pothos");
    // (no blob trees: near you the leafy trees, further off pictures of them on crossed cards)
    let cardsFar = false;
    let blobs = false;
    shown.view.scene.traverse((o) => {
      if (o.isInstancedMesh && o.material.isMeshLambertMaterial && o.material.map && o.material.map.isRenderTargetTexture) cardsFar = true;
      if (o.isInstancedMesh && o.geometry.type === "IcosahedronGeometry" && o.count > 20) blobs = true;
    });
    check(cardsFar && !blobs, "trees: leafy near you, pictures of leafy trees further off, no blob trees");
    const s1 = shown.view.stats();
    check(s1.calls > 0 && s1.calls < budget()[0] && s1.triangles < budget()[1], "within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s1.calls + " draw calls, " + Math.round(s1.triangles / 1000) + "k triangles)");
    // (build out into the sea: that piece is added to your world)
    check(shown.setTiles([{ i: 70, j: 20, kind: "g" }, { i: 71, j: 20, kind: "g" }]) && shown.tileAt(70, 20).kind === "g", "paint land out in the sea");
    await shown.ensure("sunrise.lantern");
    check(shown.add({ a: "sunrise.lantern", x: 70.5, z: 20.5, r: 0, w: 1 }), "…and put a lantern on it");
    worldSaveSoon();
    const piece = () => mine().find((c) => c.cx === 4 && c.cz === 1);
    check(await until(() => piece() && /Saved/.test($("worldSaved").textContent), 8000), "saved: that one piece is added (" + mine().length + " pieces)");
    check(piece() && piece().data.tiles[4 * 16 + 6] === "g" && piece().data.objects.some((o) => o.a === "sunrise.lantern"), "…with your land and your lantern");
    check(!shown.setTiles([{ i: 200, j: 20, kind: "g" }]), "(past the edge of your land: nothing)");
    // ----- Phones: a finger on the stick never turns the camera -----
    const c = shown.view.controls;
    c._pointers.length = 0; c._pointers.push(1); c._pointerPositions[1] = { x: 100, y: 100 };
    c._onPointerMove({ pointerId: 2, pointerType: "touch", pageX: 700, pageY: 500, clientX: 700, clientY: 500 });
    check(c._pointerPositions[2] === undefined, "the camera ignores a second finger that didn't start on the picture (the stick)");
    c._onPointerUp({ pointerId: 2, pointerType: "touch" });
    check(c._pointers.length === 1 && c._pointers[0] === 1, "…and letting go of the stick doesn't let go of the camera finger");
    c._pointers.length = 0; delete c._pointerPositions[1];
    // ----- Explore: the big world -----
    check(!$("worldTravel").hidden && /Explore/.test($("worldTravel").textContent), "Explore (down the right)");
    $("worldTravel").click();
    check(await until(() => worldNow && worldNow.shared && worldShown && worldShown !== shown && worldWalk, 90000), "Explore: you're in the big world");
    check(await until(() => worldShown.settled(), 30000), "…and the land round you is ready");
    shown = worldShown;
    const land = shown.land;
    check(land.big && shown.world.maxI - shown.world.minI === 8192, "8 × 8 km (8 192 tiles), the same for everyone");
    check(/Home/.test($("worldTravel").textContent) && $("worldBuildButton").hidden && /Everyone's world/.test($("worldWhose").textContent), "Home to go back; no Build here (it's everyone's: to explore)");
    check(shown.entries.some((e) => e.a === "kit.fountain") && shown.entries.filter((e) => e.a === "kit.bench").length === 4 && shown.tileAt(16, 16).kind === "p", "a town in the middle: a plaza with a fountain, benches, lanterns");
    check(!shown.setTiles([{ i: 20, j: 20, kind: "g" }]) && !shown.add({ a: "kit.fountain", x: 20, z: 20, r: 0, w: 1 }), "(nothing in it can be changed)");
    check(Boolean(shown.view.scene.getObjectByName("farLand")), "…the far-off land out to the mist");
    // (the same seed, the same land: on every device)
    const terrain = await worldModule("terrain.js");
    const again = terrain.makeLand(terrain.seedOf("sunrise-big-world-1"), null, 8, { big: true });
    check(JSON.stringify(land.chunk(40, -30).data) === JSON.stringify(again.chunk(40, -30).data) && land.corners(40, -30).join() === again.corners(40, -30).join(), "the same land for everyone (one seed: tiles, things, heights)");
    const seen = new Set();
    for (let k = 0; k < 4000; k++) seen.add(land.look(16 + Math.cos(k * 2.399) * k, 16 + Math.sin(k * 2.399) * k).t);
    check(["g", "s", "."].every((t) => seen.has(t)) && (seen.has("k") || seen.has("w")), "meadows, beaches, seas and lakes, rock or snow on the mountains (" + [...seen].join("") + ")");
    check(await until(() => (FB.worldJoins || []).some((j) => j.id === "big:0:0")), "its live channel: the square km you're in (big:0:0)");
    // ----- Everyone near you -----
    const me = worldWalk.spot();
    const look = { c: "mage", colour: 4 };
    const old = typeof blocked !== "undefined" ? blocked.slice() : [];
    blocked.length = 0; blocked.push({ id: "p3" });
    worldEveryoneHere([
      { id: "p1", name: "Alex", look, at: 1, spot: { x: me.x + 2, y: me.y, z: me.z, f: 0 } },
      { id: "p2", name: "Robin", look, at: 1, spot: { x: me.x + 400, y: me.y, z: me.z, f: 0 } },
      { id: "p3", name: "Blocked", look, at: 1, spot: { x: me.x - 2, y: me.y, z: me.z, f: 0 } },
    ]);
    check(worldPeopleNow.map((p) => p.id).join() === "p1" && worldTogether.list().map((p) => p.id).join() === "p1", "you see the people near you (Alex), not the ones far off (Robin), never anyone you've blocked");
    check(/Near you: Alex/.test($("worldPeople").textContent), "…\"Near you: Alex\"");
    worldEveryoneMoved({ id: "p2", x: me.x + 5, y: me.y, z: me.z + 1, f: 0, a: "Walk" });
    worldPickNear();
    check(worldPeopleNow.map((p) => p.id).sort().join() === "p1,p2", "Robin walks up: now you see them too");
    blocked.length = 0; for (const b of old) blocked.push(b);
    worldEveryoneHere([]);
    // ----- Fast travel: the map -----
    $("worldMap").click(); await wait(300);
    check(document.querySelectorAll(".worldMapZooms [data-zoom]").length === 3 && /Go to the town/.test($("worldMapHome").textContent), "Map: Near you, This area, Whole world; Go to the town");
    document.querySelector('[data-zoom="world"]').click(); await wait(400);
    let far = null;
    for (let k = 0; k < 8000 && !far; k++) { const x = 16 + Math.cos(k * 2.399) * (1500 + k * 0.2), z = 16 + Math.sin(k * 2.399) * (1500 + k * 0.2); const l = land.look(x, z); if (l.t === "g" && l.h > 1 && l.h < 12 && land.look(x + 6, z).t === "g" && land.look(x, z + 6).t === "g") far = [x, z]; }
    const rect = $("worldMapCanvas").getBoundingClientRect();
    const span = shown.world.maxI - shown.world.minI;
    $("worldMapCanvas").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: rect.left + ((far[0] - shown.world.minI) / span) * rect.width, clientY: rect.top + ((far[1] - shown.world.minJ) / span) * rect.height }));
    await wait(100);
    $("worldMapGo").click();
    check(await until(() => { const p = worldWalk.spot(); const [i, j] = shown.toTiles(p.x, p.z); return Math.hypot(i - far[0], j - far[1]) < 40; }, 20000), "tap a spot 1.5 km away, Go here: you're there");
    check(await until(() => shown.settled() && shown.tileAt(16, 16) === null, 30000), "…the land there comes, and the town is put away (" + shown.pieceCount() + " pieces)");
    const region = "big:" + Math.floor(far[0] / 1024) + ":" + Math.floor(far[1] / 1024);
    check(region === "big:0:0" || (await until(() => FB.worldJoins.some((j) => j.id === region), 5000)), "…and you've moved to that square km's live channel (" + region + ")");
    // ----- How far you see -----
    worldPickDistance(); await wait(100);
    document.querySelector('#worldDistanceDialog [data-distance="near"]').click();
    check(shown.distance() === r - 1 && localStorage.getItem("sunrise-world-distance") === "near", "How far you see: Near (one piece less each way)");
    check(await until(() => shown.settled() && shown.pieceCount() <= (2 * r + 1) * (2 * r + 1), 20000), "…fewer pieces shown (" + shown.pieceCount() + ")");
    localStorage.removeItem("sunrise-world-distance");
    check(shown.bumpsNear(worldWalk.spot().x, worldWalk.spot().z).length <= shown.bumps.length, "walking only checks the things near you (" + shown.bumpsNear(worldWalk.spot().x, worldWalk.spot().z).length + " of " + shown.bumps.length + ")");
    // ----- The picture's finish (graphics add-ons) -----
    const engine = await worldModule("engine3d.js");
    const w0 = engine.wind.value;
    await wait(300);
    check(engine.wind.value > w0, "grass and leaves sway (the wind's clock runs)");
    check(shown.view.scene.environment && shown.view.effects() === null, "soft room lighting on; the effects off here (this test computer draws in software: they'd make it crawl)");
    localStorage.setItem("sunrise-world-effects", "on");
    await worldShow();
    check(await until(() => worldShown && worldWalk, 90000) && worldShown.view.effects() && ["RenderPass", "GTAOPass", "OutputPass"].every((p) => worldShown.view.effects().passes.includes(p)), "with the effects on: soft corner shadows and the finish (" + (worldShown.view.effects() || { passes: [] }).passes.join(", ") + ")");
    const fx = worldShown.view.stats();
    check(fx.calls > 0 && fx.calls < budget()[0] && fx.triangles < budget()[1], "…still within the " + budget()[2] + " budget, effects and all (" + fx.calls + " draw calls)");
    localStorage.removeItem("sunrise-world-effects");
    // ----- Home -----
    $("worldTravel").click();
    check(await until(() => worldNow && !worldNow.shared && worldShown && worldShown.land.personal && worldWalk, 90000), "Home: back on your own land");
    check(await until(() => worldShown.settled() && worldShown.entries.some((e) => e.a === "sunrise.lantern" && e.x === 70.5), 30000) && worldShown.tileAt(70, 20).kind === "g", "…your land and lantern out in the sea are there");
    // ----- Where you were, from when your land was 16 km: far past its edge now -----
    $("worldBack").click(); await wait(400);
    const places = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}");
    places[FB.worlds[0].id] = { spot: { x: 1480, y: 3, z: -1210, face: 0 }, p: [1490, 12, -1200], t: [1480, 3, -1210] };
    localStorage.setItem("sunrise-world-camera", JSON.stringify(places));
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldShown.settled(), 90000), "open World again, with where you were far past your land's edge");
    const back = worldWalk.spot();
    const camT = worldShown.view.controls.target;
    check(Math.abs(back.x) < 4 && Math.abs(back.z - 2.5) < 4 && worldShown.groundAt(back.x, back.z) !== null && Math.abs(camT.x - back.x) < 3 && Math.abs(camT.z - back.z) < 3, "…you start by your cottage, the camera with you (not out at sea)");
    check(worldShown.tileAt(16, 16) && worldShown.entries.some((e) => e.a === "sunrise.cottage"), "…and your island is there round you");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
