// Sunrise World: the camera follows you (it swings round behind you as you walk), and your home: walk in through the cottage door to your own room (no island round it), decorate it (furniture, floors, wallpaper), walk out over the doormat
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
const menu = async (re) => { $("worldMore").click(); await until(() => [...document.querySelectorAll(".popMenu button")].some((b) => re.test(b.textContent))); [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent)).click(); };
const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
const camAngle = () => { const c = worldShown.view; return Math.atan2(c.camera.position.x - c.controls.target.x, c.camera.position.z - c.controls.target.z); };
const near = (a, b, d = 0.35) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < d;
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.removeItem("sunrise-world-camera");
    localStorage.removeItem("sunrise-world-follow");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    const id = FB.worlds[0].id;

    // ----- Build, Map, Avatar, Shop down the right; the little round map -----
    check(["worldBuildButton", "worldMap", "worldLook", "worldShop"].every((b) => $(b).closest(".worldSideButtons")) && /Avatar/.test($("worldLook").textContent), "down the right: Build, Map, Avatar, Shop (with their names)");
    check(await until(() => !$("worldShop").hidden), "Shop shows (with the coins)");
    $("worldShop").click();
    check(await until(() => $("worldCoinsDialog") && $("worldCoinsDialog").querySelector("[data-shop]")), "Shop: opens the shop");
    $("worldCoinsDialog").close(); $("worldCoinsDialog").remove();
    check(!$("worldMini").hidden && $("worldMiniCanvas").width > 0, "a little round map, top left");
    $("worldMiniIn").click(); $("worldMiniIn").click();
    check($("worldMiniIn").disabled && !$("worldMiniOut").disabled, "+: closer (as close as it goes)");
    $("worldMiniMap").click();
    check(await until(() => $("worldMapDialog") && $("worldMapDialog").open), "tap it: the big map");
    $("worldMapDialog").querySelector(".primary").click();

    // ----- The camera follows you -----
    worldWalk.goTo(...worldShown.toScene(12.5, 20.5), 0);
    run(2);
    const a0 = camAngle();
    // (walk to the right of the screen: the camera swings round behind you)
    toward(1, 0);
    run(1);
    const gap0 = Math.abs(Math.atan2(Math.sin(a0 - worldWalk.spot().face - Math.PI), Math.cos(a0 - worldWalk.spot().face - Math.PI)));
    run(20);
    worldWalk.press(0, 0);
    const face = worldWalk.spot().face;
    const gap1 = Math.abs(Math.atan2(Math.sin(camAngle() - face - Math.PI), Math.cos(camAngle() - face - Math.PI)));
    check(!near(camAngle(), a0, 0.2) && gap1 < gap0 - 0.3, "walk sideways: the camera swings round behind you (it looks where you look)");
    // (running back towards the camera: it stays put; before, you span round and round)
    worldWalk.goTo(...worldShown.toScene(12.5, 18.5), 0);
    run(2);
    const a2 = camAngle();
    worldWalk.press(0, -1); // (the stick pulled back, or S: backwards)
    run(6); // (you turn round to face the camera first)
    const f0 = worldWalk.spot().face;
    let most = 0;
    for (let i = 0; i < 60; i++) { run(1); most = Math.max(most, Math.abs(Math.atan2(Math.sin(worldWalk.spot().face - f0), Math.cos(worldWalk.spot().face - f0)))); }
    worldWalk.press(0, 0);
    check(near(camAngle(), a2, 0.1) && most < 0.3, "run backwards: you run towards the camera, no spinning (the camera stays put)");
    // (the beach: up onto the grass without jumping)
    // (the island is made from the world's seed, so find a bit of beach with grass just north of it and nothing in the way)
    const kind = (i, j) => (worldShown.tileAt(i, j) || {}).kind;
    const clear = (i, j) => !worldShown.entries.some((e) => Math.abs(e.x - i - 0.5) < 3 && e.z <= j + 1 && e.z >= j - 4);
    const spots = [];
    for (let i = -48; i < 80; i++) for (let j = -48; j < 80; j++) if (kind(i, j) === "s" && kind(i, j - 1) === "g" && kind(i, j - 2) === "g" && kind(i, j - 3) === "g") spots.push([i, j]);
    spots.sort((p, q) => Math.hypot(p[0] - 16, p[1] - 16) - Math.hypot(q[0] - 16, q[1] - 16)); // (the nearest to your house first)
    const sand = spots.find(([i, j]) => clear(i, j)) || null;
    check(Boolean(sand), "a beach with grass behind it (" + sand + ")");
    if (sand) {
    const beach = worldShown.toScene(sand[0] + 0.5, sand[1] + 0.6);
    worldWalk.goTo(beach[0], beach[1], 0);
    run(2);
    check(kind(...worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z).map(Math.floor)) === "s", "(on the sand)");
    const sandY = worldWalk.spot().y;
    let onGrass = false;
    for (let i = 0; i < 40 && !onGrass; i++) {
      toward(0, -1); // (north, whichever way the camera looks)
      run(1);
      const [ti, tj] = worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z);
      if (tj < sand[1] - 0.3 && kind(Math.floor(ti), Math.floor(tj)) === "g" && worldWalk.spot().y > sandY) onGrass = true;
    }
    worldWalk.press(0, 0);
    check(onGrass, "the beach: you walk up onto the grass (no jump)");
    }
    await menu(/camera/i);
    check(localStorage.getItem("sunrise-world-follow") === "off", "⋮ The camera stays put (kept on this device)");
    const a1 = camAngle();
    toward(1, 0);
    run(60);
    worldWalk.press(0, 0);
    check(near(camAngle(), a1, 0.05), "…then it doesn't swing round");
    await menu(/camera/i);
    check(localStorage.getItem("sunrise-world-follow") === "on", "…and on again");

    // ----- Walk in through the cottage door -----
    const cottage = worldShown.entries.find((e) => e.a === "sunrise.cottage");
    check(cottage, "the cottage (" + cottage.x + ", " + cottage.z + ")");
    const door = worldShown.comeIn();
    worldWalk.goTo(door.x, door.z, door.face + Math.PI);
    run(2);
    check(await until(() => !$("worldUse").hidden && /Go in/.test($("worldUse").textContent)), "at the cottage door: Go in");
    for (let i = 0; i < 60 && !worldGame.map.indoor; i++) { if (worldWalk) { toward(0, -1); worldWalk.tick(0, 0.05); } await wait(20); }
    worldWalk && worldWalk.press(0, 0);
    check(await until(() => worldGame.map.indoor && worldShown && worldShown.home && worldWalk, 90000), "walk into the door: you're inside");
    check(worldShown.view.look.theme === "home" && !worldShown.view.stars.parent && worldShown.view.scene.fog === null, "…your own room: no island, no sea, no sky round it");
    check(await until(() => FB.chunks.some((c) => c.world === id && c.cx === 16 && c.cz === 16), 6000), "…your home is saved (a piece of its own)");
    const b = worldShown.bounds;
    check(b.maxI - b.minI === 16 && b.minI === 256, "…shown on its own (" + b.minI + " to " + b.maxI + ")");
    check(["bed_single_B", "table_small", "chair_C"].every((a) => worldShown.entries.some((e) => e.a === a || (e.a || "").endsWith(a))), "…a cosy starter room (a bed, a table, a chair…)");
    check(!worldShown.entries.some((e) => FAKE_COINS.refs({ a: e.a })[e.a]), "…only free things in it (shop things couldn't be saved)");
    check(worldShown.wallpaper() === "cream", "…cream wallpaper");
    const me = worldWalk.spot();
    check(worldShown.tileAt(Math.floor(me.x + b.minI + 8), Math.floor(me.z + b.minI + 8)).kind === "f", "you're standing just inside the door (on the floor)");
    check($("worldMap").hidden && $("worldMini").hidden, "(no map inside, and no little map)");

    // ----- Decorate -----
    $("worldBuildButton").click();
    check(await until(() => worldBuilder), "Build at home");
    worldBuilder.tool("paint");
    check(!$("worldWallpapers").hidden && document.querySelectorAll("#worldWallpapers [data-wallpaper]").length >= 6, "Paint: wallpapers");
    check(!document.querySelector('#worldPaintPart [data-paint="c"]').hidden && document.querySelector('#worldPaintPart [data-paint="g"]').hidden, "…floors (carpet), not grass");
    document.querySelector('#worldWallpapers [data-wallpaper="mint"]').click();
    check(worldShown.wallpaper() === "mint", "mint wallpaper");
    worldBuilder.paint("c");
    worldBuilder.strokeTiles([[260, 260], [261, 260]]);
    check(worldShown.tileAt(260, 260).kind === "c", "a carpet");
    check(await until(() => { const c = FB.chunks.find((x) => x.world === id && x.cx === 16 && x.cz === 16); return c && c.data.wall === "mint" && c.data.tiles[4 * 16 + 4] === "c"; }, 6000), "…saved (wallpaper and carpet)");
    worldBuilder.tool("things");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");

    // ----- Walk out over the doormat -----
    worldWalk.goTo(...worldShown.toScene(264, 265.6), 0);
    toward(0, 1);
    for (let i = 0; i < 60 && worldGame.map.indoor; i++) { if (worldWalk) worldWalk.tick(0, 0.05); await wait(20); }
    worldWalk && worldWalk.press(0, 0);
    check(await until(() => !worldGame.map.indoor && worldShown && !worldShown.home && worldWalk, 90000), "walk onto the doormat: you're back outside");
    const out = worldWalk.spot();
    const front = worldShown.comeIn();
    check(Math.hypot(out.x - front.x, out.z - front.z) < 0.5 && worldShown.view.look.theme !== "home", "…in front of the cottage door");
    check(worldShown.entries.some((e) => e.a === "sunrise.cottage") && !worldShown.entries.some((e) => e.a === "bed_single_B"), "…the island again (your room's things stay inside)");

    // ----- And back in: the room as you left it -----
    $("worldUse").click();
    check(await until(() => worldGame.map.indoor && worldShown && worldShown.home && worldWalk, 90000), "Go in (the button) again");
    check(worldShown.wallpaper() === "mint" && worldShown.tileAt(260, 260).kind === "c", "…your room as you left it");
    $("worldBack").click(); await wait(400);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000) && worldShown.home, "come back later: you're still at home");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
