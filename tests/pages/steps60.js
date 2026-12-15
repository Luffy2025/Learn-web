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
    check(await until(() => worldShown && worldWalk, 30000), "World opens with you in it");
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

    // ----- The sea stops you; the dock doesn't -----
    worldWalk.goTo(0, 2.5, 0);
    let wet = false;
    worldWalk.press(0.2, -1);
    run(300, (p) => { if (shown.groundAt(p.x, p.z) === null) wet = true; });
    const end = worldWalk.spot();
    run(20);
    check(!wet && worldWalk.spot().z === end.z && worldWalk.spot().x === end.x, "towards the sea: you stop at the edge, never in it (" + end.x + ", " + end.z + ")");
    worldWalk.press(0, 0);
    check(worldWalk.goTo(0, 11.5, 0), "the dock: you can stand on it");
    spot = run(5);
    check(Math.abs(spot.y - 0.38) < 0.03, "…on its boards (" + spot.y + ")");
    worldWalk.press(0, -1);
    run(200, (p) => { if (shown.groundAt(p.x, p.z) === null) wet = true; });
    worldWalk.press(0, 0);
    spot = worldWalk.spot();
    check(!wet && spot.z > 15 && spot.z < 16.6, "walk to the end of the dock, and not off it (" + spot.z + ")");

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
    check(document.querySelectorAll("#worldLookDialog [data-look]").length === 5 && document.querySelector('[data-look="rogue"]').getAttribute("aria-pressed") === "true", "5 people to be (the Explorer picked)");
    const hatPart = document.querySelector('#worldLookDialog [data-hat]').closest(".worldLookPart");
    check(hatPart.hidden, "(the Explorer has no hat: no hat choice)");
    document.querySelector('[data-look="knight"]').click();
    check(await until(() => worldWalk.avatar().look().c === "knight", 20000), "Knight: you change straight away");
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
    check(await until(() => worldWalk && worldWalk.avatar().look().c === "knight", 30000), "open it again: still the Knight (no hat, a yellow cape)");
    check(worldWalk.avatar().body.getObjectByName("Knight_Helmet").visible === false, "(the hat still off)");
    spot = worldWalk.spot();
    check(Math.abs(spot.x - last.x) < 0.01 && Math.abs(spot.z - last.z) < 0.01, "…standing where you left");

    // ----- Picture quality: you stay where you are -----
    worldWalk.goTo(2, 4, 1);
    localStorage.setItem("sunrise-world-quality", "low");
    await worldShow();
    check(await until(() => worldWalk && Math.abs(worldWalk.spot().x - 2) < 0.01 && Math.abs(worldWalk.spot().z - 4) < 0.01, 30000), "a new picture quality: you're still where you were");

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
