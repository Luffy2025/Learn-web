// Sunrise World, phase 9: bigger: the island's look (themes, follow the seasons, time of day, night lamps, the real time, weather), a pet that follows you, a boat on the sea and a go-kart on land, a bigger island (a ring of sea, painted), the ground built a piece at a time, the map
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
const menu = async (re) => { $("worldMore").click(); await until(() => [...document.querySelectorAll(".popMenu button")].some((b) => re.test(b.textContent))); [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent)).click(); };
const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
const budget = () => ({ low: [150, 150000, "phone"], medium: [250, 400000, "tablet"], high: [400, 1000000, "computer"] })[worldQuality()]; // (docs/WORLD-ASSETS.md section 6)
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    // (an island made before the big world: just the starter island, 4 pieces, like the ones people have)
    await Server.createWorld("My island", (await worldModule("land/starter.js")).starterIsland()); // (moved out of world.js in stage 2)
    // (stage 6a1: a pet trip already out when World opens: the pets feature's own read (the server's answer pretended, so
    // this player has no farm on their island: the budget below as before))
    const realTripNow = Server.farmTripNow;
    Server.farmTripNow = async () => ({ away: true, back_at: new Date(Date.now() + 600000).toISOString(), pet: "cat", now: new Date().toISOString() });
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    check(await until(() => worldGame.ask("pets").away().away), "a trip already out: the pets feature read it itself (away)");
    document.getElementById("worldApp").scrollIntoView();
    const engine = await worldModule("render/engine3d.js");

    // ----- A lamp (for the night) -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.pickTray({ id: "sunrise.lamp", w: 1 });
    await worldBuilder.tapTile(17.5, 19.5);
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");

    // ----- The island's look -----
    await menu(/Island look/);
    check(await until(() => $("worldIslandLookDialog") && ["meadow", "autumn", "snow", "tropical", "seasons"].every((t) => document.querySelector('#worldIslandLookDialog [data-theme="' + t + '"]'))), "⋮ Island look: themes (meadow, autumn, snow, tropical, follow the seasons)");
    document.querySelector('#worldIslandLookDialog [data-theme="autumn"]').click();
    check(await until(() => worldShown && worldShown.theme === "autumn" && FB.worlds[0].settings.theme === "autumn" && worldWalk, 90000), "Autumn: the island's drawn again in autumn colours (saved)");
    document.querySelector('#worldIslandLookDialog [data-time="night"]').click();
    check(await until(() => worldShown.view.look.time === "night" && worldShown.view.stars.visible && FB.worlds[0].settings.time === "night"), "Night: a dark sky with stars");
    const lamp = worldShown.entries.find((e) => e.a === "sunrise.lamp");
    check(await until(() => worldShown.actor(lamp) && worldShown.actor(lamp).isLit), "…the lamp lights up by itself");
    document.querySelector('#worldIslandLookDialog [data-weather="rainy"]').click();
    check(await until(() => worldShown.view.weather.kind() === "rainy" && FB.worlds[0].settings.weather === "rainy"), "Rain: it rains");
    document.querySelector('#worldIslandLookDialog [data-weather="snowy"]').click();
    check(await until(() => worldShown.view.weather.kind() === "snowy"), "Snow: it snows");
    document.querySelector('#worldIslandLookDialog [data-time="real"]').click();
    check(await until(() => worldShown.view.look.time === engine.timeNow() && worldLookTimer), "The real time: it looks like outside (" + engine.timeNow() + "), checked every minute");
    document.querySelector('#worldIslandLookDialog [data-theme="seasons"]').click();
    check(await until(() => worldShown && worldShown.theme === engine.seasonTheme() && worldWalk, 90000), "Follow the seasons: " + engine.seasonTheme() + " now");
    document.querySelector('#worldIslandLookDialog [data-time="day"]').click();
    document.querySelector('#worldIslandLookDialog [data-weather="sunny"]').click();
    $("worldIslandLookDialog").querySelector(".primary").click();
    // (the island may have been drawn again for the season's theme: the lamp that's there now)
    const lampNow = () => worldShown.entries.find((e) => e.a === "sunrise.lamp");
    check(await until(() => worldShown.view.look.time === "day" && worldShown.view.weather.kind() === "sunny" && lampNow() && worldShown.actor(lampNow()) && !worldShown.actor(lampNow()).isLit), "Day and sunny again (the lamp off)");
    check(engine.seasonTheme(new Date(2027, 0, 5)) === "tropical" && engine.seasonTheme(new Date(2027, 6, 5)) === "snow" && engine.seasonTheme(new Date(2027, 3, 5)) === "autumn", "(seasons: January summer, July snow, April autumn)");
    check(engine.timeNow(new Date(2027, 0, 5, 12)) === "day" && engine.timeNow(new Date(2027, 0, 5, 18)) === "sunset" && engine.timeNow(new Date(2027, 0, 5, 22)) === "night", "(the real time: noon day, 6pm sunset, 10pm night)");

    // ----- A pet -----
    // (the trip brought home, as the farm's homecoming tells World; its own timer is checked at the end)
    Server.farmTripNow = realTripNow;
    worldGame.emit("trip:changed", { away: false, back: null });
    check(await until(() => !worldGame.ask("pets").away().away), "…home: the farm's news heard");
    $("worldLook").click();
    await until(() => $("worldLookDialog"));
    check(["", "cat", "dog", "bunny"].every((p) => document.querySelector('#worldLookDialog [data-pet="' + p + '"]')), "Your look: a pet (cat, dog, bunny)");
    document.querySelector('#worldLookDialog [data-pet="cat"]').click();
    check(await until(() => worldPet && worldPet.kind === "cat"), "a cat");
    document.querySelector("#worldLookDialog .primary").click();
    check(await until(() => FB.worlds[0].settings.avatar && FB.worlds[0].settings.avatar.pet === "cat"), "…saved with your look");
    worldWalk.goTo(...worldShown.toScene(16.5, 21.5), 0);
    toward(0, 1);
    for (let i = 0; i < 30; i++) { worldWalk.tick(0, 0.05); worldPet.tick(0.05, Object.assign(worldWalk.spot(), { sitting: false }), worldShown.groundAt); }
    worldWalk.press(0, 0);
    for (let i = 0; i < 40; i++) { worldWalk.tick(0, 0.05); worldPet.tick(0.05, Object.assign(worldWalk.spot(), { sitting: false }), worldShown.groundAt); }
    const me = worldWalk.spot();
    const cat = worldPet.at();
    check(Math.hypot(cat.x - me.x, cat.z - me.z) < 1.5, "walk: the cat follows you (" + Math.round(Math.hypot(cat.x - me.x, cat.z - me.z) * 10) / 10 + " away)");
    // (stage 6a1: your pet away on a trip: no pet out; Your look's pet choice kept and said; the others here see none;
    // home at its back time: it follows you again)
    const joined = [];
    const realJoin = Server.joinWorld;
    Server.joinWorld = (id, me, h) => (joined.push(me && me.look), realJoin.call(Server, id, me, h));
    const back = new Date(Date.now() + 600000).toISOString(); // (ten minutes: ended by the farm's news below, no waiting)
    worldGame.emit("trip:changed", { away: true, back, now: new Date().toISOString() });
    check(await until(() => !worldPet && worldGame.ask("pets").away().away && /^Away on a trip: back about \d/.test(worldGame.ask("pets").away().words)), "your pet away on a trip: none follows you (" + worldGame.ask("pets").away().words + ")");
    check(await until(() => joined.length && joined[joined.length - 1] && joined[joined.length - 1].pet === null), "…the others here see none (Together's look without it)");
    $("worldLook").click();
    await until(() => $("worldLookDialog"));
    check(document.querySelector('#worldLookDialog [data-pet="dog"]').disabled && /Away on a trip: back about .+Your pet stays the same till it's home/.test(document.querySelector("#worldLookDialog .worldLookAway").textContent), "…Your look: its pet choice kept, and said");
    document.querySelector('#worldLookDialog [data-pet="dog"]').click();
    for (let i = 0; i < 4; i++) $("worldLookShuffle").click(); // (Randomize: never a new pet while it's away)
    await wait(300);
    document.querySelector("#worldLookDialog .primary").click();
    await until(() => !$("worldLookDialog"));
    check(await until(() => FB.worlds[0].settings.avatar.pet === "cat"), "…a new pet can't be picked while it's away (nor by Randomize)");
    worldGame.emit("trip:changed", { away: false, back: null }); // (the farm's homecoming)
    check(await until(() => worldPet && worldPet.kind === "cat" && !worldGame.ask("pets").away().away), "home again: following you again");
    // (your pet's back time: the pets feature's own timer brings it home)
    worldGame.emit("trip:changed", { away: true, back: new Date(Date.now() + 3000).toISOString(), now: new Date().toISOString() });
    check(await until(() => !worldPet && worldGame.ask("pets").away().away), "away for a few seconds: no pet");
    check(await until(() => !worldGame.ask("pets").away().away, 20000), "…its back time: home by the pets feature's own timer");
    Server.joinWorld = realJoin;

    // ----- A boat (on a pond painted south of your island: it's on the land now, no sea round it) -----
    const pond = [];
    for (let i = 6; i < 32; i++) for (let j = 27; j < 32; j++) pond.push({ i, j, kind: "." });
    await worldShown.ensure("sunrise.dock");
    check(worldShown.setTiles(pond) && worldShown.tileAt(17, 30).kind === "." && worldShown.add({ a: "sunrise.dock", x: 16, z: 29.6, r: 0, w: 6 }), "paint a pond south of your island, and put a dock in it");
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.pickTray({ id: "sunrise.boat", w: 1 });
    await worldBuilder.tapTile(17.5, 30.5);
    const boat = worldBuilder.selected();
    check(boat && boat.a === "sunrise.boat" && boat.y === 0, "Build → Adventure: a boat, on the sea");
    worldBuilder.pickTray({ id: "sunrise.kart", w: 1 });
    await worldBuilder.tapTile(16.5, 20.5);
    const kart = worldBuilder.selected();
    worldBuilder.pickTray(null);
    worldBuilder.select(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    worldWalk.goTo(...worldShown.toScene(16.4, 30.5), 0);
    run(3);
    check(await until(() => !$("worldUse").hidden && /Get in/.test($("worldUse").textContent)), "on the dock, next to it: Get in");
    $("worldUse").click();
    check(worldWalk.riding() === "boat" && /Get out/.test($("worldUse").textContent), "Get in: you're in the boat (the button says Get out)");
    const b0 = { x: boat.x, z: boat.z };
    toward(1, 0);
    run(12);
    worldWalk.press(0, 0);
    check(boat.x > b0.x + 1 && worldShown.groundAt(...worldShown.toScene(boat.x, boat.z)) === null, "sail: the boat goes over the sea (" + Math.round(boat.x * 10) / 10 + ")");
    toward(0, -1);
    run(200);
    worldWalk.press(0, 0);
    check(worldShown.groundAt(...worldShown.toScene(boat.x, boat.z)) === null, "…it can't sail onto land");
    $("worldUse").click();
    check(!worldWalk.riding() && worldShown.groundAt(worldWalk.spot().x, worldWalk.spot().z) !== null, "at the shore, Get out: you're out, standing on land");
    check(await until(() => FB.chunks.some((c) => c.data.objects.some((o) => o.a === "sunrise.boat" && Math.abs(o.x + c.cx * 16 - boat.x) < 0.02)), 6000), "the boat stays where you left it (saved)");

    // ----- A go-kart -----
    worldWalk.goTo(...worldShown.toScene(15.5, 20.5), 0);
    run(3);
    check(await until(() => !$("worldUse").hidden && /Get in/.test($("worldUse").textContent)), "next to the go-kart: Get in");
    $("worldUse").click();
    check(worldWalk.riding() === "kart", "you're in the go-kart");
    const k0 = { x: kart.x, z: kart.z };
    toward(0, -1);
    run(10);
    worldWalk.press(0, 0);
    const kartWent = Math.hypot(kart.x - k0.x, kart.z - k0.z);
    check(kartWent > 2.5, "drive: faster than running (" + Math.round(kartWent * 10) / 10 + " tiles in half a second)");
    toward(0, -1);
    run(200);
    worldWalk.press(0, 0);
    check(kart.z > 12, "…it stops at the cottage (not through it: " + Math.round(kart.z * 10) / 10 + ")");
    $("worldUse").click();
    check(!worldWalk.riding(), "Get out");

    // ----- The ground: built a piece at a time -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.tool("paint");
    worldBuilder.paint("d");
    const before = worldShown.groundBuilds();
    worldBuilder.strokeTiles([[5, 5]]);
    check(worldShown.groundBuilds() === before + 1, "paint a tile in the middle of a piece: only that piece is built again");
    worldBuilder.strokeTiles([[15, 6]]);
    check(worldShown.groundBuilds() === before + 3, "a tile on the edge: that piece and the one next to it");
    worldBuilder.tool("things");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");

    // ----- Your island: 128 × 128 m round your house (worked out, not saved) -----
    check(FB.chunks.filter((c) => c.world === FB.worlds[0].id).length === 4 && FB.worlds[0].settings.big === 2 && worldShown.size === 96, "an island from before (4 pieces) is in the big world now: nothing more saved, only your island");
    check(worldShown.land && worldShown.land.personal && worldShown.world.maxI - worldShown.world.minI === 128 && worldShown.bounds.minI <= -32 && worldShown.bounds.maxI >= 64, "…your own land: an island 128 m across, shown round you (" + worldShown.bounds.minI + " to " + worldShown.bounds.maxI + ")");
    check(worldShown.entries.some((e) => e.a === "sunrise.cottage" && e.x === 16 && e.z === 10.4), "…everything on your island where it was (the cottage)");
    check(worldShown.tileAt(30, 16).kind === "p" && worldShown.tileAt(1, 16).kind === "p" && worldShown.tileAt(40, 16).kind !== ".", "…causeways east and west, from your beach over the lagoon to the land");
    let peak = 0;
    for (let x = -40; x < 72; x += 2) for (let z = -40; z < 72; z += 2) peak = Math.max(peak, worldShown.land.height(x, z));
    check(peak > 3 && peak < 20, "…gentle hills, one higher (" + Math.round(peak) + " m)");
    check(worldShown.entries.filter((e) => e.a === "nature.tree" || e.a === "nature.pine").length > 10, "…open ground round your house, woods further out (" + worldShown.entries.filter((e) => e.a === "nature.tree" || e.a === "nature.pine").length + ")");
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.tool("paint");
    worldBuilder.paint("s");
    worldBuilder.strokeTiles([[-30, -30], [-29, -30]]);
    check(worldShown.tileAt(-30, -30).kind === "s", "paint the land round your island (sand)");
    check(await until(() => { const c = FB.chunks.find((x) => x.world === FB.worlds[0].id && x.cx === -2 && x.cz === -2); return c && c.data.tiles[2 * 16 + 2] === "s"; }, 6000), "…saved (its piece at -2, -2 is added: the first change there)");
    worldBuilder.tool("things");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    $("worldMap").click();
    check(await until(() => $("worldMapDialog") && $("worldMapCanvas").width > 0), "the map shows the big world");
    $("worldMapDialog").querySelector(".primary").click();
    $("worldMore").click();
    await until(() => document.querySelectorAll(".popMenu button").length);
    check(![...document.querySelectorAll(".popMenu button")].some((b) => /bigger/.test(b.textContent)) && [...document.querySelectorAll(".popMenu button")].some((b) => /How far you see/.test(b.textContent)), "(no Make the world bigger any more: it's big from the start; How far you see instead)");
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    document.querySelector(".popMenu") && document.querySelector(".popMenu").remove();
    await wait(100);
    check(FB.chunks.filter((c) => c.world === FB.worlds[0].id).length === 5, "(5 pieces saved: your island and the one you painted)");
    const s = worldShown.view.stats();
    // (what the draw calls are, in view: for when it's over)
    const T = worldShown.view.THREE; const cam = worldShown.view.camera; const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const by = {}; worldShown.view.scene.traverse((m) => { if (!m.isMesh || !m.visible) return; let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; if (!vis) return; if (m.frustumCulled && m.geometry.boundingSphere === null) m.geometry.computeBoundingSphere(); if (m.frustumCulled && !m.isInstancedMesh && !fr.intersectsObject(m)) return; let o = m, key = "other"; while (o) { if (o.userData && o.userData.id) { key = o.userData.id; break; } if (o.userData && o.userData.counts) { key = "extras"; break; } if (o.name) key = o.name; o = o.parent; } by[key] = (by[key] || 0) + 1; });
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + " " + v).join(", ");
    check(s.calls > 0 && s.calls < budget()[0] && s.triangles < budget()[1], "a big world, still within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s.calls + " draw calls, " + Math.round(s.triangles / 1000) + "k triangles; " + top + ")");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
