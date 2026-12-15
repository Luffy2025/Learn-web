// Sunrise World, from the pictures: the avatar screen (a 3D you on a stage, tabs, Randomize), the emotes panel, key labels next to you, Take a photo (Draw on it: a new drawing), a fountain, a gazebo you walk into and a windmill whose sails turn
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();

    // ----- The avatar screen -----
    $("worldLook").click();
    check(await until(() => $("worldLookDialog") && $("worldLookDialog").open && $("worldLookDialog").classList.contains("worldAvatarScreen")), "Avatar: the avatar screen");
    check(document.querySelector("#worldLookDialog .worldLookCanvas") && await until(() => document.querySelector("#worldLookDialog .worldLookCanvas").width > 0, 15000), "…you, in 3D, on a stage");
    const tabs = [...document.querySelectorAll("#worldLookDialog [data-tab]")].filter((b) => b.getAttribute("role") === "tab").map((b) => b.dataset.tab);
    check(tabs.join() === "who,hat,cape,pet,outfits", "…tabs: Who, Hat, Cape, Pet, Outfits");
    const shown = () => [...document.querySelectorAll("#worldLookDialog .worldLookPart")].filter((b) => getComputedStyle(b).display !== "none").map((b) => b.querySelector("b").textContent);
    check(shown().join() === "Who", "…Who to start");
    document.querySelector('#worldLookDialog [role="tab"][data-tab="pet"]').click();
    check(shown().join() === "Pet", "tap Pet: the pets");
    document.querySelector('#worldLookDialog [role="tab"][data-tab="cape"]').click();
    check(shown().join() === "Cape,Cape colour", "tap Cape: the cape and its colours");
    // (like the pictures: cards with badges and prices, filters, the picked one big, Buy)
    check(document.querySelector('#worldLookDialog [data-look="knight"] .worldCardBadge') && document.querySelector('#worldLookDialog .worldLookDetail h4'), "cards with a Default badge; the picked one big on the right");
    const filt = document.querySelector("#worldLookDialog .worldLookFilters");
    check(filt && !filt.hidden && ["all", "free", "shop"].every((f) => filt.querySelector('[data-filter="' + f + '"]')) && filt.querySelector(".worldLookSort"), "Outfit: filters (All, Free, Shop) and Sort");
    const rainbow = document.querySelector('#worldLookDialog [data-colour="cape.rainbow"]');
    check(rainbow && rainbow.querySelector(".worldCardBadge.price"), "a shop cape: its price on its card");
    rainbow.click();
    await wait(300);
    check(!$("worldLookBuy").hidden && /Buy \(/.test($("worldLookBuy").textContent) && /Rainbow/i.test(document.querySelector(".worldLookDetail").textContent), "tap it: big on the right, with Buy (its price)");
    document.querySelector('#worldLookDialog [data-filter="free"]').click();
    check(getComputedStyle(rainbow).display === "none", "Free: only the free ones");
    document.querySelector('#worldLookDialog [data-filter="all"]').click();
    check($("worldLookKeep"), "Save Outfit, along the bottom");
    const before = JSON.stringify(worldWalk.avatar().look());
    let changed = false;
    for (let i = 0; i < 6 && !changed; i++) { $("worldLookShuffle").click(); changed = await until(() => JSON.stringify(worldWalk.avatar().look()) !== before, 4000); }
    check(changed, "Randomize: a new look, straight away");
    document.querySelector("#worldLookDialog .primary").click();
    check(await until(() => !$("worldLookDialog") && FB.worlds[0].settings.avatar), "Done: saved");
    await until(() => worldWalk.avatar().look().c === FB.worlds[0].settings.avatar.c, 20000); // (the new you, loaded)
    await wait(300);

    // ----- Emotes -----
    $("worldGesture").click();
    check(await until(() => $("worldEmotes") && $("worldEmotes").querySelectorAll("[data-gesture]").length === 6), "Hi!: the emotes panel (6)");
    $("worldEmotes").querySelector('[data-gesture="love"]').click();
    check(await until(() => worldWalk.avatar().root.getObjectByName("gestureBubble")), "❤️: over your head");
    $("worldGesture").click();
    check(await until(() => !$("worldEmotes")), "Hi! again: it closes");

    // ----- Key labels next to you -----
    const bench = worldShown.seats.find((s) => s.a === "city.bench");
    worldWalk.goTo(bench.x + Math.sin(bench.r) * 0.7, bench.z + Math.cos(bench.r) * 0.7, bench.r + Math.PI);
    run(3);
    check(await until(() => $("worldPrompts") && !$("worldPrompts").hidden && /E\s*Sit on the bench/.test($("worldPrompts").textContent)), "next to the bench: E Sit on the bench, next to you");
    worldWalk.goTo(...worldShown.toScene(12.5, 22.5), 0);
    run(3);
    check(await until(() => $("worldPrompts").hidden), "…and gone when you walk away");

    // ----- Take a photo -----
    $("worldPhoto").click();
    check(await until(() => $("worldPhotoDialog") && $("worldPhotoDialog").open && /^data:image\/jpeg/.test($("worldPhotoDialog").querySelector("img").src)), "Photo: the island as you see it");
    check($("worldPhotoDialog").querySelector("a[download]"), "…Download");
    $("worldPhotoDialog").querySelector(".primary").click();
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyR", key: "r", bubbles: true }));
    check(await until(() => $("worldPhotoDialog") && $("worldPhotoDialog").open), "R: a photo too");
    const n = Object.keys(FB.drawings).length;
    $("worldPhotoKeep").click();
    check(await until(() => Object.keys(FB.drawings).length === n + 1 && Object.values(FB.drawings).some((d) => /^Photo of /.test(d.title)), 15000), "Draw on it: a new drawing, Photo of …");
    check(await until(() => currentScreen !== "world"), "…open to draw on");

    // ----- A fountain, a gazebo, a windmill -----
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "back in World");
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    await worldShowTray("outdoors");
    check(["kit.fountain", "kit.gazebo", "sunrise.windmill"].every((id) => document.querySelector('#worldTray [data-item="' + id + '"]')), "Build → Outdoors: a fountain, a gazebo, a windmill");
    for (const [id, x, z] of [["kit.fountain", 11.5, 19.5], ["kit.gazebo", 14.5, 20.5], ["sunrise.windmill", 21.5, 21.5]]) { worldBuilder.pickTray({ id, w: 1 }); await worldBuilder.tapTile(x, z); }
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    check(await until(() => ["kit.fountain", "kit.gazebo", "sunrise.windmill"].every((id) => FB.chunks.some((c) => c.data.objects.some((o) => o.a === id))), 6000), "all three put down and saved");
    const blenderWater = () => { let found = false; worldShown.view.scene.traverse((o) => { if (o.isMesh && o.material && o.material.name === "waterfall") found = true; }); return found; };
    check(await until(blenderWater, 10000), "the fountain is the model made in Blender (assets/world/sunrise/fountain.glb: its falling water is there)");
    const fxOn = (fx) => { let found = false; worldShown.view.scene.traverse((o) => { if (o.isMesh && o.material && o.material.userData.fx === fx && o.material.userData.fxOn) found = true; }); return found; };
    check(fxOn("stream") && fxOn("pool") && fxOn("droplets") && fxOn("foam"), "…and its water moves (waterfx.js: streams, pools, foam and droplets)");
    const mill = worldShown.entries.find((e) => e.a === "sunrise.windmill" && e.x === 21.5 && e.z === 21.5); // (yours: there's one on the farm too)
    const sails = () => worldShown.actor(mill) && worldShown.actor(mill).object.children[0].children.find((c) => c.isGroup);
    await until(() => sails());
    const r0 = sails().rotation.z;
    await wait(600);
    check(sails().rotation.z !== r0, "the windmill's sails turn");
    // (the gazebo: step up onto its floor, through the front)
    worldWalk.goTo(...worldShown.toScene(14.5, 23.3), 0);
    let up = false;
    for (let i = 0; i < 60 && !up; i++) { toward(0, -1); worldWalk.tick(0, 0.05); if (worldWalk.spot().y > 0.55 && Math.abs(worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z)[1] - 20.5) < 0.8) up = true; }
    worldWalk.press(0, 0);
    check(up, "the gazebo: you walk in, up onto its floor");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
