// Sunrise World, two layers: your own land (an island of 128 × 128 m, yours to change: only your house's pieces saved at the start; round it, worked out from the world's seed: coast, beaches, a hill, a river, woods, stones; a piece added when you change it) and the big world (the product owner's Sunrise World Map, 4 × 3 km, the same for everyone from one seed: the Town Plaza in the middle, look-only, the map's Near you / This area / Whole world and fast travel, a live channel for each square km, the people near you shown (within 60 tiles, the 20 nearest, never anyone you've blocked)); Explore and Home; how far you see; the graphics add-ons; phones: a finger on the stick never turns the camera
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
    check(shown.land.personal && shown.world.maxI - shown.world.minI === 128 && shown.world.maxJ - shown.world.minJ === 128, "your land is an island of 128 × 128 tiles (m)");
    const r = shown.distance();
    check(shown.pieceCount() === 64 && !shown.view.scene.getObjectByName("farLand"), "the whole island is shown (" + shown.pieceCount() + " pieces of 16 × 16; no far-off land needed; you see " + r + " pieces each way)");
    let dry = true;
    // (the coast is at least 32 m from the island's middle (16, 16) whatever its seed: out to 44, always land)
    for (let i = 28; i <= 44; i++) if (shown.groundAt(...shown.toScene(i + 0.5, 16)) === null) dry = false;
    check(dry, "dry land east from your house towards the coast");
    check(shown.tileAt(44, 16).kind !== "." && shown.tileAt(44, 16).smooth === true && shown.tileAt(16, 16).smooth === false, "round your island: land, joined on (smooth; your island still steps)");
    { // (an island: the sea all round its coast, beaches, a hill, a little pond (no river); stones)
      const land = shown.land;
      const round = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => land.look(16 + Math.cos(k * 0.785) * 63, 16 + Math.sin(k * 0.785) * 63).t);
      let beach = 0, water = 0, top = 0;
      for (let x = -40; x < 72; x += 2) for (let z = -40; z < 72; z += 2) { const l = land.look(x, z); if (l.t === "s") beach++; if (l.t === "." && Math.hypot(x - 16, z - 16) < 40) water++; top = Math.max(top, l.h); }
      check(round.every((t) => t === ".") && beach > 20 && water > 0 && water < 12 && top > 3, "…an island: sea all round, beaches, a little pond (" + water + " water), a hill (" + Math.round(top) + " m)");
      // (a piece saved before the island was reshaped: the old big pond's water there becomes land; water you painted stays)
      const oldPond = land.adopt(0, -1, { v: 2, smooth: 1, tiles: ".".repeat(256), objects: [] });
      const at = (i, j) => oldPond.tiles[(j + 16) * 16 + i];
      const kept = land.adopt(0, -1, { v: 2, smooth: 1, isle: 2, tiles: ".".repeat(256), objects: [] });
      check(at(6, -16) !== "." && at(14, -2) !== "." && kept.tiles[(14 + 0) + (-2 + 16) * 16] === ".", "…a piece saved before: its water is land now (" + at(6, -16) + at(14, -2) + "); in a piece saved since, water you paint stays");
      let stones = 0;
      for (let cx = -3; cx < 5; cx++) for (let cz = -3; cz < 5; cz++) if (!land.isHome(cx, cz)) stones += land.chunk(cx, cz).data.objects.filter((o) => o.a === "nature.rock").length;
      check(stones > 15, "…and stones about (" + stones + " in the pieces looked at)");
      const old = land.adopt(3, 3, { v: 1, tiles: ".".repeat(255) + "g", heights: "", objects: [{ a: "sunrise.lantern", x: 15.5, z: 15.5, r: 0, w: 1 }] });
      check(old.smooth === 1 && old.tiles[255] === "g" && old.tiles[0] === land.chunk(3, 3).data.tiles[0] && old.objects.some((o) => o.a === "sunrise.lantern"), "a piece saved before: what you changed kept, the rest the new land");
    }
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
      if (o.isInstancedMesh && o.geometry.type === "IcosahedronGeometry" && o.geometry.parameters.radius > 0.5 && o.count > 20) blobs = true; // (a blob tree's crown; far-off bushes are small balls on purpose)
    });
    check(cardsFar && !blobs, "trees: leafy near you, pictures of leafy trees further off, no blob trees");
    const s1 = shown.view.stats();
    check(s1.calls > 0 && s1.calls < budget()[0] && s1.triangles < budget()[1], "within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s1.calls + " draw calls, " + Math.round(s1.triangles / 1000) + "k triangles)");
    // (build out into the sea: that piece is added to your world)
    check(shown.setTiles([{ i: 70, j: 20, kind: "d" }, { i: 71, j: 20, kind: "d" }]) && shown.tileAt(70, 20).kind === "d", "paint the land round your house (soil: never there by itself, so it always changes)");
    await shown.ensure("sunrise.lantern");
    check(shown.add({ a: "sunrise.lantern", x: 70.5, z: 20.5, r: 0, w: 1 }), "…and put a lantern on it");
    worldSaveSoon();
    const piece = () => mine().find((c) => c.cx === 4 && c.cz === 1);
    check(await until(() => piece() && /Saved/.test($("worldSaved").textContent), 20000), "saved: that one piece is added (" + mine().length + " pieces: " + mine().map((c) => c.cx + "," + c.cz).join(" ") + "; " + $("worldSaved").textContent + ")");
    check(piece() && piece().data.tiles[4 * 16 + 6] === "d" && piece().data.smooth === 1 && piece().data.objects.some((o) => o.a === "sunrise.lantern"), "…with your land and your lantern");
    check(!shown.setTiles([{ i: 1100, j: 20, kind: "g" }]), "(past the edge of your land: nothing)");
    // (walking: a street lamp stops you at its post, not under its arm; the fountain is round)
    await shown.ensure("city.streetlight");
    check(shown.add({ a: "city.streetlight", x: 71.5, z: 20.5, r: 0, w: 1.5 }), "put a street lamp up");
    const [lx, lz] = shown.toScene(71.5, 20.5);
    const lamp = shown.bumps.filter((b) => Math.hypot(b.x - lx, b.z - lz) < 0.9 && !(b.e && b.e.a === "sunrise.lantern")); // (the lantern is 1 m away: its own post and basket aren't the lamp's)
    // (its shape is where it's solid (docs/COLLISION.md): asked by walking's own rule, at its post and under its arm)
    const { gap } = await worldModule("physics/shapes.js");
    const lampStops = (x, z) => lamp.length === 1 && gap(lamp[0], x, z) < 0.26;
    const arm = [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0.9]].filter(([dx, dz]) => !lampStops(lx + dx, lz + dz)).length;
    check(lamp.length === 1 && lampStops(lx, lz) && arm >= 3, "…it stops you only at its post, not under its arm (blocked at its post: " + lampStops(lx, lz) + "; free 0.9 m out: " + arm + " of 4 ways)");
    const fountain = await shown.ensure("kit.fountain");
    check(fountain.bumps.length === 1 && fountain.bumps[0].round > 0.9, "the fountain stops you at its round edge (no square corners)");
    // (the painted ground: grass, dirt and sand pictures on the ground; the sky's clouds)
    const painted = (key) => { const list = []; shown.view.scene.traverse((o) => o.isMesh && o.geometry.attributes.bare && list.push(o)); return list.filter((o) => o.material.customProgramCacheKey().split("|").includes(key)); };
    check(painted("paint").length > 0, "your land's ground is painted: brushy grass, sand with grit (" + painted("paint").length + " pieces)");
    const sky = []; shown.view.scene.traverse((o) => o.material && o.material.uniforms && o.material.uniforms.cover && sky.push(o));
    check(sky.length === 1 && /skyClouds/.test(sky[0].material.fragmentShader) && sky[0].material.uniforms.cover.value > 0, "the sky has its clouds and a glow round the sun (not drawn on this test computer: too slow in software)");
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
    // (the arrival's budget, below: how long from Explore to the big world's live channel)
    const exploreAt = performance.now();
    let joinedIn = 0;
    const joinWatch = setInterval(() => { if (!joinedIn && (FB.worldJoins || []).some((j) => j.id === "big:0:0")) joinedIn = performance.now() - exploreAt; }, 100);
    $("worldTravel").click();
    check(await until(() => worldNow && worldGame.map.big && worldShown && worldShown !== shown && worldWalk, 90000), "Explore: you're in the big world");
    check(await until(() => worldShown.settled(), 30000), "…and the land round you is ready");
    shown = worldShown;
    const land = shown.land;
    check(land.big && land.isle && land.bounds.join() === "-127,-95,129,97", "the product owner's Sunrise World Map, 4 × 3 km (docs/design/EXPLORE_WORLD_PRD.md), the same for everyone");
    check(/Home/.test($("worldTravel").textContent) && $("worldBuildButton").hidden && /Everyone's world/.test($("worldWhose").textContent), "Home to go back; no Build here (it's everyone's: to explore)");
    check(shown.entries.some((e) => e.a === "kit.fountain") && shown.entries.filter((e) => e.a === "kit.bench").length === 4 && shown.tileAt(16, 16).kind === "k" && shown.tileAt(16, 40).kind === "k" && shown.tileAt(16, 60).kind === "p", "the Town Plaza in the middle: a stone plaza with a fountain, benches, lanterns; roads out of it");
    { const list = []; shown.view.scene.traverse((o) => o.isMesh && o.geometry.attributes.bare && o.material.customProgramCacheKey().split("|").includes("paint-rock") && list.push(o)); check(list.length > 0, "the open land is painted too, with rock on its steep slopes (" + list.length + " pieces)"); }
    check(!shown.setTiles([{ i: 20, j: 20, kind: "g" }]) && !shown.add({ a: "kit.fountain", x: 20, z: 20, r: 0, w: 1 }), "(nothing in it can be changed)");
    check(Boolean(shown.view.scene.getObjectByName("farLand")), "…the far-off land out to the mist");
    // (the same seed, the same land: on every device)
    const terrain = await worldModule("land/terrain.js");
    const again = terrain.makeLand(terrain.seedOf("sunrise-big-world-1"), null, 4, { big: true, isle: (await worldModule("land/explore.js")).makeExplore() });
    check(JSON.stringify(land.chunk(12, -10).data) === JSON.stringify(again.chunk(12, -10).data) && land.corners(12, -10).join() === again.corners(12, -10).join(), "the same land for everyone (one seed: tiles, things, heights)");
    const seen = new Set();
    for (let k = 0; k < 4000; k++) seen.add(land.look(16 + Math.cos(k * 2.399) * k * 0.4, 16 + Math.sin(k * 2.399) * k * 0.4).t);
    check(["g", "s", "."].every((t) => seen.has(t)) && (seen.has("k") || seen.has("w")), "meadows, beaches, seas and lakes, rock or snow on the mountains (" + [...seen].join("") + ")");
    // (winding dirt trails across the open land, away from the town's roads; grass, flowers and bushes on the ground near you)
    let trails = 0;
    for (let cx = -14; cx < 14; cx += 2) for (let cz = -14; cz < 14; cz += 2) if (Math.hypot(cx * 16, cz * 16) > 120 && land.chunk(cx, cz).data.tiles.includes("p")) trails++;
    check(trails >= 3, "winding trails across the open land (in " + trails + " of the pieces looked at)");
    const extras = []; shown.view.scene.traverse((o) => o.userData && o.userData.counts && extras.push(o.userData.counts));
    check(extras.length === 1 && extras[0].grass > 500 && extras[0].flowers > 0, "on the ground near you: lots of grass and patches of flowers (" + JSON.stringify(extras[0]) + ")");
    check(await until(() => (FB.worldJoins || []).some((j) => j.id === "big:0:0"), 20000), "its live channel: the square km you're in (big:0:0)"); // (about 9 s in the test browser, which draws in software: the big world's first mini-map is drawn as you arrive)
    clearInterval(joinWatch);
    if (!joinedIn) joinedIn = performance.now() - exploreAt; // (the wait above saw it first: now, within a tenth of a second)
    check(joinedIn > 0 && joinedIn < 27300, "the arrival's budget: the big world's live channel within 27.3 s of Explore (" + Math.round(joinedIn) + " ms; measured with a probe in the test browser: median 24.8 s, + 10 %: docs/design/WORLD_STAGE6_TASKS.md, T6.1)");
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
    for (let k = 0; k < 8000 && !far; k++) { const x = 16 + Math.cos(k * 2.399) * (300 + k * 0.01), z = 16 + Math.sin(k * 2.399) * (300 + k * 0.01); const l = land.look(x, z); if (l.t === "g" && l.h > 1 && l.h < 12 && land.look(x + 6, z).t === "g" && land.look(x, z + 6).t === "g") far = [x, z]; }
    const rect = $("worldMapCanvas").getBoundingClientRect();
    const span = shown.world.maxI - shown.world.minI;
    $("worldMapCanvas").dispatchEvent(new MouseEvent("click", { bubbles: true, clientX: rect.left + ((far[0] - shown.world.minI) / span) * rect.width, clientY: rect.top + ((far[1] - shown.world.minJ) / span) * rect.height }));
    await wait(100);
    $("worldMapGo").click();
    check(await until(() => { const p = worldWalk.spot(); const [i, j] = shown.toTiles(p.x, p.z); return Math.hypot(i - far[0], j - far[1]) < 40; }, 20000), "tap a spot 300 m away, Go here: you're there");
    check(await until(() => shown.settled() && shown.tileAt(16, 16) === null, 60000), "…the land there comes, and the town is put away (" + shown.pieceCount() + " pieces; busy: " + shown.busy() + "; the plaza's tile: " + JSON.stringify(shown.tileAt(16, 16)) + ")");
    const landed = shown.toTiles(worldWalk.spot().x, worldWalk.spot().z); // (where you are: up to 40 tiles from the spot)
    const region = "big:" + Math.floor((landed[0] - 16 + 512) / 1024) + ":" + Math.floor((landed[1] - 16 + 512) / 1024); // (squares centred on the plaza)
    check(region === "big:0:0" || (await until(() => FB.worldJoins.some((j) => j.id === region), 5000)), "…and you've moved to that square km's live channel (" + region + ")");
    // ----- How far you see -----
    worldPickDistance(); await wait(100);
    document.querySelector('#worldDistanceDialog [data-distance="near"]').click();
    check(shown.distance() === r - 1 && localStorage.getItem("sunrise-world-distance") === "near", "How far you see: Near (one piece less each way)");
    check(await until(() => shown.settled() && shown.pieceCount() <= (2 * r + 1) * (2 * r + 1), 20000), "…fewer pieces shown (" + shown.pieceCount() + ")");
    localStorage.removeItem("sunrise-world-distance");
    check(shown.bumpsNear(worldWalk.spot().x, worldWalk.spot().z).length <= shown.bumps.length, "walking only checks the things near you (" + shown.bumpsNear(worldWalk.spot().x, worldWalk.spot().z).length + " of " + shown.bumps.length + ")");
    // ----- The picture's finish (graphics add-ons) -----
    const engine = await worldModule("render/engine3d.js");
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
    check(await until(() => worldNow && !worldGame.map.big && worldShown && worldShown.land.personal && worldWalk, 90000), "Home: back on your own land");
    check(await until(() => worldShown.settled() && worldShown.entries.some((e) => e.a === "sunrise.lantern" && e.x === 70.5), 30000) && worldShown.tileAt(70, 20).kind === "d", "…your soil and lantern are there");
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
    // ----- The example garden, as a starting layout round your cottage (docs/design/MY_LAND_PART1_PRD.md) -----
    const cot = worldShown.entries.find((e) => e.a === "sunrise.cottage");
    const garden = await worldModule("land/garden.js");
    const fountainAt = garden.gardenPlan({ x: cot.x, z: cot.z, r: cot.r }, () => "g").things.find((t) => t.a === "kit.fountain");
    // (something of yours where the fountain would go: it stays, and the fountain is left out)
    $("worldBuildButton").click();
    check(await until(() => worldBuilder, 30000), "(Build)");
    await worldShown.ensure("kit.bench");
    const myBench = { a: "kit.bench", x: fountainAt.x, z: fountainAt.z, r: 0, w: 1 };
    worldShown.add(myBench);
    worldShown.finishChange();
    $("worldBuildButton").click();
    await until(() => !worldBuilder);
    const thingsBefore = worldShown.entries.length;
    const courtTile = [Math.floor(fountainAt.x + 2), Math.floor(fountainAt.z)];
    const tileBefore = worldShown.tileAt(...courtTile).kind;
    $("worldMore").click();
    await until(() => document.querySelectorAll(".popMenu button").length);
    const gardenItem = [...document.querySelectorAll(".popMenu button")].find((b) => /Add the example garden/.test(b.textContent));
    check(Boolean(gardenItem), "⋮ has Add the example garden");
    const ownAsk = window.askYesNo;
    window.askYesNo = async () => true;
    const plantedFrom = Date.now();
    gardenItem.click();
    const has = (a) => worldShown.entries.some((e) => e.a === a);
    check(await until(() => worldBuilder && has("garden.pergola") && has("kit.arch_roses") && /garden is in/.test($("worldNote").textContent), 120000), "…it plants the garden round your cottage (in Build, " + Math.round((Date.now() - plantedFrom) / 1000) + " s): " + $("worldNote").textContent + " missing: " + garden.gardenPlan({ x: cot.x, z: cot.z, r: cot.r }, () => "g").things.filter((t) => !worldShown.entries.some((e) => e.a === t.a && Math.abs(e.x - t.x) < 0.6 && Math.abs(e.z - t.z) < 0.6)).map((t) => t.a + "@" + t.x + "," + t.z + " near " + worldShown.thingsNear(t.x, t.z, t.room).map((e) => e.a).join("+")).join("; "));
    window.askYesNo = ownAsk;
    check(worldShown.tileAt(...courtTile).kind === "p" && has("garden.table") && worldShown.entries.filter((e) => e.a === "garden.chair").length === 6, "…paved paths and courtyard, a dining table and six chairs");
    check(worldShown.entries.filter((e) => e.a === "garden.rose_trellis").length === 2 && worldShown.entries.filter((e) => e.a === "garden.planter").length >= 2, "…climbing roses and lavender pots by the cottage (the cottage itself isn't in the way)");
    check(worldShown.entries.includes(myBench) && !has("kit.fountain"), "…your bench is still where you put it; the fountain is left out there");
    worldBuilder.undo();
    check(await until(() => !has("garden.pergola")) && worldShown.entries.length === thingsBefore && worldShown.tileAt(...courtTile).kind === tileBefore, "Undo takes the whole garden away again (" + worldShown.entries.length + " things, " + thingsBefore + " before)");
    worldShown.remove(myBench);
    worldShown.finishChange();
    // (a path painted out on your land, past your house's square: natural stone paving, like the square's (the redesign brief, section 7))
    const pavingCount = () => { let n = 0; worldShown.view.scene.traverse((o) => o.isMesh && o.name === "paving" && n++); return n; };
    const pavedBefore = pavingCount();
    worldBuilder.tool("paint");
    document.querySelector('#worldBrushPart [data-brush="1"]').click();
    worldBuilder.paint("p");
    worldBuilder.strokeTiles([[40, 40], [41, 40], [42, 41]]);
    check(worldShown.tileAt(41, 40).kind === "p" && worldShown.land.paved(41.5, 40.5) && (await until(() => pavingCount() > pavedBefore, 20000)), "A path you paint out on your land is laid with stone paving (" + pavedBefore + " → " + pavingCount() + " paved pieces)");
    worldBuilder.undo();
    worldBuilder.tool("things");
    $("worldBuildButton").click();
    await until(() => !worldBuilder);
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
