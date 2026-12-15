// Sunrise World, phase 5: your Sunrise things on your island: the Mine tray, a painting of your drawing (saved with which one), Change (and Undo), a deleted drawing shows a blank frame, a TV playing an animation, a sign (words, a sticker), a trophy (a badge you've earned), an arcade machine (walk up, Play your game, back to your island), coming back
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const run = (n) => { for (let i = 0; i < n; i++) worldWalk.tick(0, 0.05); return worldWalk.spot(); };
// two tiny pictures (a red and a blue dot)
const dotPicture = (colour) => { const c = document.createElement("canvas"); c.width = c.height = 8; const p = c.getContext("2d"); p.fillStyle = colour; p.fillRect(0, 0, 8, 8); return c.toDataURL("image/png"); };
const pickIn = async (ref) => { if (!(await until(() => document.querySelector('#worldLinkDialog [data-ref="' + ref + '"]')))) return false; document.querySelector('#worldLinkDialog [data-ref="' + ref + '"]').click(); return until(() => !$("worldLinkDialog")); };
const thingAt = (a) => worldShown.entries.filter((e) => e.a === a);
const savedRefs = () => FB.chunks.flatMap((c) => c.data.objects.filter((o) => o.ref).map((o) => o.a + "=" + o.ref));
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    const red = dotPicture("#e03131");
    const blue = dotPicture("#1c7ed6");
    const now = new Date().toISOString();
    FB.drawings.d1 = { id: "d1", owner: FB.me.id, kind: "drawing", title: "Red dot", thumbnail: red, state: {}, updated_at: now, created_at: now };
    FB.drawings.d2 = { id: "d2", owner: FB.me.id, kind: "drawing", title: "Blue dot", thumbnail: blue, state: {}, updated_at: now, created_at: now };
    FB.drawings.anim = { id: "anim", owner: FB.me.id, kind: "drawing", title: "Blink", thumbnail: red, state: { layers: [{ id: "l1", name: "Layer 1", image: red }], frames: [null, { l1: blue }], frameAt: 0, fps: 4, paper: "white" }, updated_at: now, created_at: now };
    FB.drawings.game1 = { id: "game1", owner: FB.me.id, kind: "maker", title: "Star Jumper", thumbnail: blue, state: {}, pictures: {}, updated_at: now, created_at: now };
    FB.stickers = [{ id: 7, owner: FB.me.id, picture: red }];
    FB.badges = [{ user: FB.me.id, badge: "first-drawing" }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 30000), "World opens");
    document.getElementById("worldApp").scrollIntoView();

    // ----- The Mine tray -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    document.querySelector('#worldCats [data-cat="mine"]').click();
    const mine = ["sunrise.painting", "sunrise.poster", "sunrise.easel", "sunrise.photo", "sunrise.sign", "sunrise.trophy", "sunrise.arcade", "sunrise.tv"];
    check(await until(() => mine.every((id) => document.querySelector('#worldTray [data-item="' + id + '"]'))), "Build → Mine: painting, poster, easel, photo frame, sign, trophy, arcade machine, TV");

    // ----- A painting of your drawing -----
    document.querySelector('#worldTray [data-item="sunrise.easel"]').click();
    check(await until(() => $("worldLinkDialog") && $("worldLinkDialog").open && document.querySelectorAll("#worldLinkDialog [data-ref]").length === 3), "Easel: which drawing? (your 3)");
    await pickIn("d:d1");
    check(worldBuilder.state().picked === "sunrise.easel", "pick the red one: ready to place");
    await worldBuilder.tapTile(19.5, 19.5);
    const easel = worldBuilder.selected();
    check(easel && easel.a === "sunrise.easel" && easel.ref === "d:d1", "tap the ground: the easel, showing it");
    const shows = await worldShown.linkShows(easel);
    check(shows && shows.frames.length === 1 && shows.frames[0].image && shows.frames[0].image.width > 0, "…its picture is on the easel");
    check(await until(() => savedRefs().includes("sunrise.easel=d:d1"), 6000), "saved with your island (which drawing: d:d1)");
    worldBuilder.pickTray(null);
    // Change (and Undo)
    worldBuilder.select(easel);
    const change = document.querySelector('#worldThingBar [data-do="change"]');
    check(change && !change.hidden, "picked: a Change button (only for your Sunrise things)");
    change.click();
    await pickIn("d:d2");
    check(easel.ref === "d:d2", "Change: the blue one");
    $("worldUndo").click();
    check(easel.ref === "d:d1", "Undo: the red one again");
    worldBuilder.select(thingAt("city.bench")[0]);
    check(document.querySelector('#worldThingBar [data-do="change"]').hidden, "(a bench: no Change)");

    // ----- A TV: an animation plays -----
    document.querySelector('#worldTray [data-item="sunrise.tv"]').click();
    await pickIn("d:anim");
    await worldBuilder.tapTile(20.5, 19.5);
    const tv = worldBuilder.selected();
    const tvShows = await worldShown.linkShows(tv);
    check(tvShows && tvShows.frames.length === 2 && tvShows.fps === 4, "TV: the animation's 2 frames, 4 a second");
    worldBuilder.pickTray(null);

    // ----- A sign: words, and a sticker -----
    document.querySelector('#worldTray [data-item="sunrise.sign"]').click();
    await until(() => $("worldLinkDialog"));
    window.prompt = () => "Welcome!";
    document.querySelector("#worldLinkDialog .worldLinkWords").click();
    await until(() => !$("worldLinkDialog"));
    await worldBuilder.tapTile(16.5, 20.5);
    const sign = worldBuilder.selected();
    check(sign && sign.ref === "w:Welcome!" && (await worldShown.linkShows(sign)), "Sign: Words… Welcome!");
    worldBuilder.pickTray(null);
    document.querySelector('#worldTray [data-item="sunrise.sign"]').click();
    await pickIn("s:7");
    await worldBuilder.tapTile(17.5, 20.5);
    check(worldBuilder.selected().ref === "s:7" && (await worldShown.linkShows(worldBuilder.selected())), "Sign: one of your stickers");
    worldBuilder.pickTray(null);

    // ----- A trophy: a badge you've earned -----
    document.querySelector('#worldTray [data-item="sunrise.trophy"]').click();
    check(await until(() => $("worldLinkDialog") && document.querySelectorAll("#worldLinkDialog [data-ref]").length === 1 && document.querySelector('#worldLinkDialog [data-ref="b:first-drawing"]')), "Trophy: only badges you've earned (First drawing)");
    await pickIn("b:first-drawing");
    await worldBuilder.tapTile(21.5, 19.5);
    check(worldBuilder.selected().ref === "b:first-drawing" && (await worldShown.linkShows(worldBuilder.selected())), "…a trophy with that badge");
    worldBuilder.pickTray(null);

    // ----- An arcade machine: play your game -----
    document.querySelector('#worldTray [data-item="sunrise.arcade"]').click();
    await pickIn("g:game1");
    await worldBuilder.tapTile(18.5, 21.5);
    const arcade = worldBuilder.selected();
    check(arcade && arcade.ref === "g:game1", "Arcade machine: your game");
    worldBuilder.pickTray(null);
    worldBuilder.select(null);
    $("worldBuildButton").click();
    check(await until(() => worldMode === "play"), "back to Play");
    check($("worldUse").hidden, "(far from it: no Play button)");
    worldWalk.goTo(...worldShown.toScene(18.5, 22.6), Math.PI);
    run(3);
    check(await until(() => !$("worldUse").hidden), "walk up to it: Play");
    $("worldUse").click();
    check(await until(() => currentScreen === "maker" && makerPlaying), "Play: your game, in Maker's player");
    makerStopPlaying();
    check(await until(() => currentScreen === "world" && !$("worldApp").hidden), "stop: back on your island");
    const before = worldWalk.spot();
    worldWalk.press(0, -1);
    const after = run(5);
    worldWalk.press(0, 0);
    check(Math.hypot(after.x - before.x, after.z - before.z) > 0.1, "…and you can walk again");

    // ----- A deleted drawing: a blank frame -----
    FB.drawings.d1.deleted_at = new Date().toISOString();
    $("worldBack").click();
    await until(() => !worldShown);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 30000), "open World again");
    check(["sunrise.easel=d:d1", "sunrise.tv=d:anim", "sunrise.sign=w:Welcome!", "sunrise.sign=s:7", "sunrise.trophy=b:first-drawing", "sunrise.arcade=g:game1"].every((r) => worldShown.entries.some((e) => e.a + "=" + e.ref === r)), "your Sunrise things are all there");
    check((await worldShown.linkShows(thingAt("sunrise.easel")[0])) === null, "the deleted drawing: a blank frame (not an error)");
    check((await worldShown.linkShows(thingAt("sunrise.tv")[0])).frames.length === 2, "the TV still plays");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
