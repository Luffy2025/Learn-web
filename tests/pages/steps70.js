// Sunrise World: rooms in your home: "My home" (the living room, Add a room), add a bedroom (its own piece, a doorway in the living room), walk through the doorways between them, tap a room to go there, things saved in their own room, a second room, remove a room
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
const walkUntil = async (dx, dz, done, n = 80) => { for (let i = 0; i < n && !done(); i++) { if (worldWalk && worldShown) { toward(dx, dz); worldWalk.tick(0, 0.05); } await wait(15); } if (worldWalk) worldWalk.press(0, 0); };
const chunk = (cx) => FB.chunks.find((c) => c.world === FB.worlds[0].id && c.cx === cx && c.cz === 16);
const tile = (c, i, j) => c.data.tiles[j * 16 + i];
const roomNames = () => [...document.querySelectorAll("#worldRooms [data-room]")].map((b) => b.textContent);
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();
    check($("worldRooms").hidden, "(on the island: no rooms list)");
    await worldGoInside();
    check(await until(() => worldGame.map.indoor && worldShown && worldShown.home && worldWalk, 90000), "inside: the living room");
    check(await until(() => !$("worldRooms").hidden) && roomNames().join() === "Living room" && $("worldAddRoom"), "My home: Living room, and Add a room");
    check(chunk(16).data.room && chunk(16).data.room.name === "Living room", "(the living room knows its name)");
    check($("worldComfort") && /Comfort Lv \d+/.test($("worldComfort").textContent), "Home comfort: a level and a bar (" + $("worldComfort").textContent.trim() + ")");
    const comfortBefore = worldComfort();
    $("worldComfort").click();
    check(await until(() => $("worldComfortDialog") && $("worldComfortDialog").querySelectorAll("li").length > 0), "tap it: what would make it cosier");
    $("worldComfortDialog").querySelector(".primary").click();

    // ----- Add a bedroom -----
    $("worldAddRoom").click();
    check(await until(() => $("worldRoomDialog") && ["bedroom", "dining", "study", "playroom", "empty"].every((k) => document.querySelector('#worldRoomDialog [data-kind="' + k + '"]'))), "Add a room: a bedroom, a dining room, a study, a playroom or an empty room");
    document.querySelector('#worldRoomDialog [data-kind="bedroom"]').click();
    check(await until(() => worldShown && worldShown.home && worldShown.room === 17 && worldWalk, 90000), "a bedroom: you're in it");
    check(worldShown.roomName() === "Bedroom" && worldShown.wallpaper() === "lilac" && worldShown.entries.some((e) => e.a === "furniture.bed_double_B"), "…lilac walls, a double bed");
    check(chunk(17) && chunk(17).data.room.name === "Bedroom" && chunk(17).data.doors["3,7"] === 16, "…saved as its own piece, with a doorway back to the living room");
    check(tile(chunk(16), 13, 7) === "o" && chunk(16).data.doors["13,7"] === 17, "…and a doorway to it in the living room's right wall");
    check(await until(() => roomNames().join() === "Living room,Bedroom") && document.querySelector('#worldRooms [aria-current="true"]').textContent === "Bedroom", "My home: Living room, Bedroom (you're in the bedroom)");
    check(worldComfort().points > comfortBefore.points + 150 && worldComfort().level > comfortBefore.level, "…a bedroom makes it cosier (level " + comfortBefore.level + " → " + worldComfort().level + ")");
    const me = worldWalk.spot();
    const [mi, mj] = worldShown.toTiles(me.x, me.z);
    check(Math.floor(mi) === 17 * 16 + 4 && Math.floor(mj) === 256 + 7, "you came in by its doorway");
    check(!FAKE_COINS.refs(chunk(17).data)["x"] && Object.keys(FAKE_COINS.refs(chunk(17).data)).length === 0, "(only free things in it)");

    // ----- Decorate it: saved in the bedroom -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    worldBuilder.pickTray({ id: "furniture.cactus_small_B", w: 0.42 });
    await worldBuilder.tapTile(17 * 16 + 10.5, 256 + 9.5);
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    check(await until(() => chunk(17).data.objects.some((o) => o.a === "furniture.cactus_small_B") && !chunk(16).data.objects.some((o) => o.a === "furniture.cactus_small_B"), 6000), "a cactus in the bedroom: saved in the bedroom");

    // ----- Through the doorways -----
    await walkUntil(-1, 0, () => worldShown && worldShown.room === 16);
    check(await until(() => worldShown && worldShown.room === 16 && worldWalk, 90000), "walk into the bedroom's doorway: the living room");
    const back = worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z);
    check(Math.floor(back[0]) === 256 + 12 && Math.floor(back[1]) === 256 + 7, "…just inside its doorway to the bedroom (" + back.map((v) => (v - 256).toFixed(1)) + ")");
    check(worldShown.entries.some((e) => e.a === "furniture.bed_single_B") && !worldShown.entries.some((e) => e.a === "furniture.bed_double_B"), "…only the living room's things");
    await walkUntil(1, 0, () => worldShown && worldShown.room === 17);
    check(await until(() => worldShown && worldShown.room === 17 && worldWalk, 90000), "into its doorway again: the bedroom");
    document.querySelector('#worldRooms [data-room="16"]').click();
    check(await until(() => worldShown && worldShown.room === 16 && worldWalk, 90000), "tap Living room: there");

    // ----- A second room, then take it away -----
    $("worldAddRoom").click();
    await until(() => $("worldRoomDialog"));
    document.querySelector('#worldRoomDialog [data-kind="study"]').click();
    check(await until(() => worldShown && worldShown.room === 18 && worldWalk, 90000) && worldShown.roomName() === "Study", "add a study: there");
    check(tile(chunk(16), 2, 7) === "o" && chunk(16).data.doors["2,7"] === 18 && chunk(18).data.doors["12,7"] === 16, "…its doorway in the living room's left wall");
    await menu(/Remove this room/);
    check(await until(() => worldShown && worldShown.room === 16 && worldWalk, 90000), "⋮ Remove this room: back in the living room");
    check(!chunk(18) && tile(chunk(16), 2, 7) === "." && !("2,7" in chunk(16).data.doors) && chunk(16).data.doors["13,7"] === 17, "…the study's gone, its doorway closed up (the bedroom's still there)");
    check(roomNames().join() === "Living room,Bedroom", "My home: Living room, Bedroom");

    // ----- Leave from the bedroom, come back: still there -----
    document.querySelector('#worldRooms [data-room="17"]').click();
    await until(() => worldShown && worldShown.room === 17 && worldWalk, 90000);
    $("worldBack").click(); await wait(400);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk, 90000) && worldShown.home && worldShown.room === 17, "leave from the bedroom and come back: in the bedroom");
    check(!$("worldMap").hidden === false && $("worldMini").hidden, "(no map in your home)");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
async function menu(re) { $("worldMore").click(); await until(() => [...document.querySelectorAll(".popMenu button")].some((b) => re.test(b.textContent))); [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent)).click(); }
