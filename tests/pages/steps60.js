// Sunrise World, phase 2: your avatar on your island: walking (keys, the stick), the cottage and the sea stop you, the dock doesn't, jumping, sitting (bench, chair, the ground), your look (saved), coming back where you were, an avatar that can't load
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
// time goes on by hand (a twentieth of a second each), the same on a slow test computer
const run = (n, each) => { for (let i = 0; i < n; i++) { worldWalk.tick(0, 0.05); if (each) each(worldWalk.spot()); } return worldWalk.spot(); };
const runUntil = (fn, n = 400) => { for (let i = 0; i < n; i++) { worldWalk.tick(0, 0.05); if (fn(worldWalk.spot())) return true; } return false; };
const budget = () => ({ low: [150, 150000, "phone"], medium: [250, 400000, "tablet"], high: [400, 1000000, "computer"] })[worldQuality()]; // (docs/WORLD-ASSETS.md section 6)
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-world-quality");
    localStorage.removeItem("sunrise-world-camera");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: this test walks in set directions)
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    check(/walk around it as your avatar/.test($("worldCard").textContent), "Dashboard: My World (walk around it as your avatar)");
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens with you in it");
    document.getElementById("worldApp").scrollIntoView();
    const shown = worldShown;
    let spot = worldWalk.spot();
    check(spot.x === 0 && spot.z === 2.5 && Math.abs(spot.y - 0.43) < 0.03 && spot.mode === "move", "you start on the path, in front of the cottage (" + JSON.stringify(spot) + ")");
    check(worldWalk.avatar().look().c === "rogue" && worldWalk.avatar().root.parent === shown.view.scene, "…as the Explorer (the first look)");
    check(!$("worldPlay").hidden && $("worldJump").offsetParent && $("worldSit").offsetParent && $("worldStick"), "Jump and Sit buttons (and the stick, for phones)");
    check(/arrow keys or WASD/.test($("worldHint").textContent), "the hint: arrow keys or WASD, Space, E");
    check(shown.seats.filter((s) => s.a === "city.bench").length === 1 && shown.seats.filter((s) => /chair/.test(s.a)).length === 2, "the bench and the two chairs are seats");
    const s = shown.view.stats();
    check(s.calls < budget()[0] && s.triangles < budget()[1], "with you there, still within the " + budget()[2] + " budget at " + worldQuality() + " quality (" + s.calls + " draw calls, " + Math.round(s.triangles / 1000) + "k triangles)");

    // ----- Walk to the cottage: it stops you (you slide along it, never into it) -----
    let inside = false;
    worldWalk.press(0, 1);
    spot = run(12);
    check(spot.z < 2.2, "forward (away from the camera): you walk (" + spot.z + ")");
    check(/Running|Walking/.test(worldWalk.avatar().playing()), "…running (" + worldWalk.avatar().playing() + ")");
    run(200, (p) => { if (Math.abs(p.x) < 1.9 && p.z < -3.65 && p.z > -7.1) inside = true; });
    check(!inside, "the cottage stops you: never inside it, after 10 seconds of pushing");
    worldWalk.press(0, 0);
    run(10);
    check(worldWalk.avatar().playing() === "Idle", "let go: you stand still");

    // ----- Water: you wade into it (shallow); the dock: you walk on it -----
    // (your island is on the land now, no sea round it: a pond painted south of it, and the dock put in it)
    const pond = [];
    for (let i = -40; i < 72; i++) for (let j = 27; j < 40; j++) pond.push({ i, j, kind: "." });
    await shown.ensure("sunrise.dock");
    check(shown.setTiles(pond) && shown.add({ a: "sunrise.dock", x: 16, z: 29.6, r: 0, w: 6 }), "(a pond south of your island, with the dock)");
    worldWalk.goTo(0, 2.5, 0);
    let waded = false;
    worldWalk.press(0.2, -1);
    run(300, (p) => { if (shown.groundAt(p.x, p.z) === null && p.y < -0.05) waded = true; });
    worldWalk.press(0, 0);
    check(waded, "into the pond: you wade in, your feet under the water");
    check(worldWalk.goTo(0, 11.5, 0), "the dock: you can stand on it");
    spot = run(5);
    check(Math.abs(spot.y - 0.38) < 0.03, "…on its boards (" + spot.y + ")");
    worldWalk.press(0, -1);
    run(40);
    worldWalk.press(0, 0);
    spot = worldWalk.spot();
    check(spot.z > 13, "walk along the dock and off its end, into the water (" + spot.z + ", " + spot.y + ")");

    // ----- Jump -----
    worldWalk.goTo(0, 2.5, 0);
    run(5);
    const ground = worldWalk.spot().y;
    worldWalk.jump();
    spot = run(5);
    check(spot.y > ground + 0.4, "Jump: up you go (" + spot.y + ")");
    check(worldWalk.avatar().playing() === "Jump_Idle", "…in the jump move");
    spot = run(40);
    check(Math.abs(spot.y - ground) < 0.02 && spot.mode === "move", "…and back down on the ground");
    $("worldJump").click();
    check(run(5).y > ground + 0.4, "the Jump button jumps too");
    run(40);

    // ----- Sit on the bench -----
    const bench = shown.seats.find((x) => x.a === "city.bench");
    const b = bench.bump;
    for (const [lx, lz] of [[0, b.hz + 0.6], [b.hx + 0.6, 0], [-b.hx - 0.6, 0], [0, -b.hz - 0.6]])
      if (worldWalk.goTo(b.x + lx * Math.cos(b.r) + lz * Math.sin(b.r), b.z - lx * Math.sin(b.r) + lz * Math.cos(b.r))) break;
    spot = run(3);
    check(spot.near === "city.bench" && $("worldSit").classList.contains("near") && $("worldSit").getAttribute("aria-label") === "Sit on the bench", "next to the bench: Sit lights up (Sit on the bench)");
    const before = { x: spot.x, z: spot.z };
    $("worldSit").click();
    check(runUntil((p) => p.mode === "sitting"), "Sit: you sit down…");
    spot = worldWalk.spot();
    check(Math.hypot(spot.x - bench.x, spot.z - bench.z) < 0.05 && Math.abs(spot.face - bench.r) < 0.05 && spot.seat === "city.bench", "…on the bench, facing out");
    check(worldWalk.avatar().playing() === "Sit_Chair_Idle" && $("worldSit").getAttribute("aria-label") === "Stand up", "…sitting (the button says Stand up)");
    worldWalk.press(0, 1);
    check(runUntil((p) => p.mode === "move"), "move the stick: you stand up");
    worldWalk.press(0, 0);
    spot = worldWalk.spot();
    check(Math.abs(spot.x - before.x) < 0.3 && Math.abs(spot.z - before.z) < 0.3, "…where you were before you sat");

    // ----- A chair (by the table), and the ground -----
    const chair = shown.seats.find((x) => /chair/.test(x.a));
    const c = chair.bump;
    for (const [lx, lz] of [[c.hx + 0.6, 0], [-c.hx - 0.6, 0], [0, -c.hz - 0.6], [0, c.hz + 0.6]])
      if (worldWalk.goTo(c.x + lx * Math.cos(c.r) + lz * Math.sin(c.r), c.z - lx * Math.sin(c.r) + lz * Math.cos(c.r))) break;
    run(3);
    check($("worldSit").getAttribute("aria-label") === "Sit on the chair", "next to a chair: Sit on the chair");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE", key: "e" }));
    check(runUntil((p) => p.mode === "sitting") && worldWalk.spot().seat === chair.a, "E: you sit on the chair");
    check(Math.abs(worldWalk.spot().y - (chair.y - worldWalk.avatar().seatGap)) < 0.03, "…at the chair's height");
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE", key: "e" }));
    check(runUntil((p) => p.mode === "move"), "E again: you stand up");
    worldWalk.goTo(0, 2.5, 0);
    run(3);
    check($("worldSit").getAttribute("aria-label") === "Sit down" && !$("worldSit").classList.contains("near"), "no seat close: Sit down (on the ground)");
    worldWalk.sit();
    check(runUntil((p) => p.mode === "sitting") && worldWalk.spot().seat === "floor" && worldWalk.avatar().playing() === "Sit_Floor_Idle", "…you sit on the ground");
    worldWalk.jump();
    check(runUntil((p) => p.mode === "move"), "Jump: you get up");

    // ----- The keys, and the stick -----
    worldWalk.goTo(0, 2.5, 0);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w" }));
    spot = run(10);
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW", key: "w" }));
    check(spot.z < 2, "W: forward (" + spot.z + ")");
    const z1 = run(10).z;
    check(Math.abs(run(5).z - z1) < 0.001, "let go of W: you stop");
    $("worldName").focus();
    $("worldName").dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW", key: "w", bubbles: true }));
    check(Math.abs(run(10).z - z1) < 0.001, "typing your island's name doesn't walk you");
    $("worldName").dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW", key: "w", bubbles: true }));
    $("worldName").blur();
    const stick = $("worldStick");
    stick.style.display = "block"; // (it only shows on touch screens)
    const r = stick.getBoundingClientRect();
    stick.dispatchEvent(new PointerEvent("pointerdown", { pointerId: 5, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, bubbles: true }));
    stick.dispatchEvent(new PointerEvent("pointermove", { pointerId: 5, clientX: r.left + r.width / 2, clientY: r.top, bubbles: true }));
    spot = run(10);
    check(spot.z < z1 - 0.3 && stick.classList.contains("on"), "the stick, pushed up: forward (" + spot.z + ")");
    stick.dispatchEvent(new PointerEvent("pointerup", { pointerId: 5, bubbles: true }));
    const z2 = run(3).z;
    check(Math.abs(run(5).z - z2) < 0.001 && !stick.classList.contains("on"), "let go of the stick: you stop");
    stick.style.display = "";

    // ----- Your look -----
    $("worldLook").click();
    check(await until(() => $("worldLookDialog") && $("worldLookDialog").open), "the person button: Your look");
    check(document.querySelectorAll("#worldLookDialog [data-look]").length === 6 && document.querySelector('[data-look="rogue"]').getAttribute("aria-pressed") === "true", "6 people to be (the Explorer picked)");
    const hatPart = document.querySelector('#worldLookDialog [data-hat]').closest(".worldLookPart");
    check(hatPart.hidden, "(the Explorer has no hat: no hat choice)");
    document.querySelector('[data-look="knight"]').click();
    check(await until(() => worldWalk.avatar().look().c === "knight", 45000), "Knight: you change straight away");
    check(!hatPart.hidden && worldWalk.avatar().root.parent === shown.view.scene, "…with a hat choice");
    const where = worldWalk.spot();
    check(Math.abs(where.x - spot.x) < 0.5 && Math.abs(where.z - spot.z) < 0.5, "…in the same place");
    document.querySelector('[data-hat="false"]').click();
    check(worldWalk.avatar().body.getObjectByName("Knight_Helmet").visible === false, "Hat: off");
    document.querySelector('[data-colour="2"]').click();
    const cape = worldWalk.avatar().body.getObjectByName("Knight_Cape");
    let yellow = false;
    cape.traverse((o) => { if (o.isMesh && o.material.color.getHexString() === "ffd43b") yellow = true; });
    check(yellow, "Cape colour: Sunshine yellow");
    document.querySelector('[data-cape="false"]').click();
    check(cape.visible === false && document.querySelector('[data-colour]').closest(".worldLookPart").hidden, "Cape: off (no colour choice then)");
    // (Pastel: Sunrise's own, made in Blender on the same skeleton: the same moves; her hat is a bow, her cape a skirt)
    document.querySelector('[data-look="pastel"]').click();
    check(await until(() => worldWalk.avatar().look().c === "pastel", 45000), "Pastel (made in Blender): you change straight away");
    const pastel = worldWalk.avatar();
    check(pastel.body.getObjectByName("Bow") && pastel.body.getObjectByName("Skirt") && hatPart.querySelector("b").textContent === "Bow" && document.querySelector('[data-cape]').closest(".worldLookPart").querySelector("b").textContent === "Skirt", "…her hat is a bow and her cape a skirt (the choices say so)");
    document.querySelector('[data-cape="true"]').click();
    document.querySelector('[data-colour="4"]').click();
    let sky = false;
    pastel.body.getObjectByName("Skirt").traverse((o) => { if (o.isMesh && o.material.color.getHexString() === "4dabf7") sky = true; });
    check(sky, "Skirt colour: Sky blue");
    // (her clothes and hair colour)
    check(document.querySelectorAll("#worldLookDialog [data-outfit]").length === 4 && !document.querySelector("[data-outfit]").closest(".worldLookPart").hidden && document.querySelector('[data-cape]').closest(".worldLookPart").hidden, "Clothes: 4 outfits (her skirt is always worn: no on and off)");
    document.querySelector('[data-outfit="hoodie"]').click();
    const visible = (name) => { const o = pastel.body.getObjectByName(name); return Boolean(o && o.visible); };
    check(await until(() => visible("Hoodie") && visible("Outfit_hoodie") && !visible("Skirt") && !visible("Outfit_sailor")), "the cosy hoodie: only its pieces show");
    check(document.querySelector('[data-colour]').closest(".worldLookPart").querySelector("b").textContent === "Hoodie colour", "…and the colour choice is for the hoodie");
    document.querySelector('[data-hair="1"]').click();
    let pinkHair = false;
    pastel.body.traverse((o) => { if (o.isMesh && /^hair/.test(o.material.name) && o.material.color.getHexString() === "f4a7c3") pinkHair = true; });
    check(pinkHair && worldWalk.avatar().look().hair === 1 && worldWalk.avatar().look().outfit === "hoodie", "Hair colour: candy pink");
    let leg = null; // (the loader drops the dot from bone names: "upperleg.l" is "upperlegl")
    pastel.body.traverse((o) => { if (!leg && o.isBone && /^upperleg/.test(o.name)) leg = o; });
    const still = leg.quaternion.clone();
    pastel.play("Running_A", { fade: 0 });
    pastel.update(0.25);
    check(leg.quaternion.angleTo(still) > 0.05, "…and she runs with the same moves as everyone (her legs move)");
    pastel.play("Idle", { fade: 0 });
    document.querySelector('[data-look="knight"]').click();
    check(await until(() => worldWalk.avatar().look().c === "knight", 45000), "back to the Knight");
    document.querySelector('[data-hat="false"]').click();
    document.querySelector('[data-colour="2"]').click();
    document.querySelector('[data-cape="true"]').click();
    document.querySelector("#worldLookDialog .primary").click();
    check(await until(() => { const a = FB.worlds[0].settings.avatar; return a && a.c === "knight" && a.hat === false && a.cape === true && a.colour === 2; }), "Done: saved with your island");

    // ----- Back, and again: the same you, where you were -----
    const last = worldWalk.spot();
    $("worldBack").click();
    check(await until(() => currentScreen === "home" && !worldWalk), "back: the Dashboard");
    const kept = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}")[FB.worlds[0].id];
    check(kept && kept.spot && kept.spot.x === last.x && kept.spot.z === last.z, "(where you were, kept on this device)");
    $("worldCard").click();
    check(await until(() => worldWalk && worldWalk.avatar().look().c === "knight", 90000), "open it again: still the Knight (no hat, a yellow cape)");
    check(worldWalk.avatar().body.getObjectByName("Knight_Helmet").visible === false, "(the hat still off)");
    spot = worldWalk.spot();
    check(Math.abs(spot.x - last.x) < 0.01 && Math.abs(spot.z - last.z) < 0.01, "…standing where you left");

    // ----- Picture quality: you stay where you are (a spot you can stand on, near 2, 4: goTo only checks for room
    // high up, and a low thing stands at 2.2, 3.8) -----
    let [qx, qz] = [2, 4];
    for (let n = 0; n < 40; n++) {
      const [x, z] = [2 + (n % 5) * 0.5, 4 + Math.floor(n / 5) * 0.5];
      worldWalk.goTo(x, z, 1);
      if (worldWalk.free(x, z)) {
        [qx, qz] = [x, z];
        break;
      }
    }
    localStorage.setItem("sunrise-world-quality", "low");
    await worldShow();
    check(await until(() => worldWalk && Math.abs(worldWalk.spot().x - qx) < 0.01 && Math.abs(worldWalk.spot().z - qz) < 0.01, 90000), "a new picture quality: you're still where you were (at " + qx + "," + qz + "; " + JSON.stringify(worldWalk && worldWalk.spot()) + "; free there: " + (worldWalk && worldWalk.free(2, 4)) + "; moved because: " + (worldWalk && worldWalk.startMoved && worldWalk.startMoved()) + ")");

    // ----- An avatar that can't load: the island still shows -----
    const realFetch = window.fetch;
    window.fetch = (u, o) => (/barbarian/.test(String((u && u.url) || u)) ? Promise.reject(new TypeError("Failed to fetch")) : realFetch(u, o));
    worldNow.settings = Object.assign({}, worldNow.settings, { avatar: { c: "barbarian" } });
    await worldShow();
    check(await until(() => /Couldn't load your avatar/.test($("worldNote").textContent) && worldShown && !worldWalk), "an avatar that can't load: it says so, and you can still look at your island");
    window.fetch = realFetch;
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
