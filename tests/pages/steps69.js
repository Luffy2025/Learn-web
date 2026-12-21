// Sunrise World: the quest list (this island's quests and your coin quests; opens and closes) and the hotbar (in Play your garden things; in Build your things, ready to put down: tap one or press 1 to 9; the last ones you picked)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.removeItem("sunrise-world-quests");
    localStorage.removeItem("sunrise-world-hotbar");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldCoins, 90000), "World opens");
    document.getElementById("worldApp").scrollIntoView();

    // ----- Quests -----
    check(await until(() => !$("worldQuests").hidden && document.querySelectorAll("#worldQuests .worldQuestCoins [data-quest]").length > 0), "the quest list: your coin quests, top left");
    check(/Quests \(\d+\)/.test($("worldQuestsHead").textContent) && document.querySelectorAll("#worldQuests .worldQuestCoins [data-quest]").length <= 3, "…Quests (" + $("worldQuestsHead").textContent.replace(/\D/g, "") + "), three at most");
    check(document.querySelector("#worldQuests .worldQuestCoins .ready"), "…the ones ready to collect first");
    $("worldQuestsHead").click();
    check($("worldQuestsBody").hidden && $("worldQuestsHead").getAttribute("aria-expanded") === "false" && localStorage.getItem("sunrise-world-quests") === "closed", "tap Quests: it closes (kept)");
    $("worldQuestsHead").click();
    check(!$("worldQuestsBody").hidden, "…and opens");
    document.querySelector("#worldQuests .worldQuestCoins [data-quest]").click();
    check(await until(() => $("worldCoinsDialog") && $("worldCoinsDialog").open), "tap a quest: the quests window");
    $("worldCoinsDialog").close(); $("worldCoinsDialog").remove();

    // ----- The hotbar: the garden's in Play (the product owner's choice: docs/design/CORE_GARDEN_PRD.md R12), props in Build -----
    check(await until(() => !$("worldHotbar").hidden && $("worldHotbar").classList.contains("garden") && $("worldHotbar").querySelector(".worldSlot").dataset.item === "tool.can"), "in Play: the hotbar is your garden things (1: the watering can)");
    check(!$("worldHotbar").querySelector('[data-item="nature.tree"]'), "…no props in it");
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit1", key: "1", bubbles: true }));
    check(await until(() => worldGame.ask("garden").held() === "tool.can" && $("worldHotbar").querySelector('[data-item="tool.can"]').getAttribute("aria-pressed") === "true"), "press 1: holding the watering can");
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit1", key: "1", bubbles: true }));
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    check(await until(() => !$("worldHotbar").hidden && !$("worldHotbar").classList.contains("garden") && $("worldHotbar").querySelectorAll(".worldSlot").length === 9), "in Build: the hotbar is your things, 9 of them");
    check($("worldHotbar").querySelector(".worldSlot").dataset.item === "nature.tree" && $("worldHotbar").querySelector(".worldSlotKey").textContent === "1", "…numbered (1: a tree)");
    check(await until(() => $("worldHotbar").querySelector(".worldSlot img[src]"), 15000), "…with their pictures");
    const n = worldShown.entries.length;
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit3", key: "3", bubbles: true }));
    check(await until(() => worldBuilder && worldBuilder.state().picked === "nature.bush"), "press 3: a bush picked");
    check(getComputedStyle($("worldHotbar")).display !== "none" && $("worldQuests").hidden, "(in Build on a computer: the hotbar stays, the quest list goes)");
    await worldBuilder.tapTile(12.5, 22.5);
    check(worldShown.entries.length === n + 1 && worldShown.entries.some((e) => e.a === "nature.bush" && e.x === 12.5), "tap the ground: a bush there");
    worldBuilder.pickTray(null);
    await worldShowTray("furniture");
    document.querySelector('#worldTray [data-item="furniture.table_small"]').click();
    check(worldBuilder.state().picked === "furniture.table_small", "pick a table in the tray");
    worldBuilder.pickTray(null);
    check(await until(() => $("worldHotbar").querySelector(".worldSlot").dataset.item === "furniture.table_small"), "the table is first in the hotbar now (the last you picked)");
    check($("worldHotbar").querySelectorAll(".worldSlot").length === 9, "…still 9");
    $("worldHotbar").querySelector('[data-item="furniture.table_small"]').click();
    check(await until(() => worldBuilder && worldBuilder.state().picked === "furniture.table_small"), "tap it: the table picked");
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    check(await until(() => $("worldHotbar").classList.contains("garden")), "back to Play: the garden's hotbar again");

    // ----- Lanterns, fences, flower beds -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    await worldShowTray("decorations");
    check(document.querySelector('#worldTray [data-item="sunrise.lantern"]') && document.querySelector('#worldTray [data-item="sunrise.lantern_ground"]'), "Build → Decorations: a garden lantern and a little lantern");
    await worldShowTray("build");
    check(["kit.fence", "kit.fence_wood", "kit.fence_stone", "kit.arch_roses"].every((id) => document.querySelector('#worldTray [data-item="' + id + '"]')), "Build → Build: fences (white picket, wooden, stone railing) and a rose arch");
    await worldShowTray("outdoors");
    check(document.querySelector('#worldTray [data-item="kit.bench"]') && !document.querySelector('#worldTray [data-item="city.bench"]'), "Build → Outdoors: the cosy bench (in the old bench's place)");
    await worldShowTray("nature");
    check(["kit.bed_tulips", "kit.bed_lavender", "kit.bed_sunflowers", "kit.bed_hydrangea"].every((id) => document.querySelector('#worldTray [data-item="' + id + '"]')), "Build → Nature: flower beds (tulips, lavender, sunflowers) and hydrangeas");
    const put = [["sunrise.lantern", 11.5, 19.5], ["sunrise.lantern_ground", 12.5, 19.5], ["kit.fence_wood", 13.5, 19.5], ["kit.fence_stone", 14.5, 19.5], ["kit.arch_roses", 11.5, 21.5], ["kit.bed_tulips", 9.5, 19.5], ["kit.bed_lavender", 9.5, 20.5], ["kit.bed_sunflowers", 9.5, 21.5], ["kit.bed_hydrangea", 9.5, 22.5], ["kit.bench", 14.5, 25.5]];
    for (const [id, x, z] of put) { worldBuilder.pickTray({ id, w: 1 }); await worldBuilder.tapTile(x, z); }
    worldBuilder.pickTray(null);
    check(put.every(([id, x, z]) => worldShown.entries.some((e) => e.a === id && e.x === x && e.z === z)), "all of them put down");
    check(await until(() => put.every(([id]) => FB.chunks.some((c) => c.data.objects.some((o) => o.a === id))), 6000), "…and saved");
    check(worldShown.seats.some((x) => x.a === "kit.bench") && worldShown.seats.some((x) => x.a === "city.bench"), "the cosy bench is a seat (and the island's old bench, now cosy too)");
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    // (the rose arch: you walk through it; a flower bed stops you)
    const toward = (dx, dz) => { const c = worldShown.view; const a = c.controls.target.clone().sub(c.camera.position).setY(0).normalize(); worldWalk.press(dx * -a.z + dz * a.x, dx * a.x + dz * a.z); };
    localStorage.setItem("sunrise-world-follow", "off");
    worldWalk.followCamera(false);
    worldWalk.goTo(...worldShown.toScene(11.5, 23), 0);
    toward(0, -1);
    let through = false;
    for (let i = 0; i < 80; i++) { worldWalk.tick(0, 0.05); if (worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z)[1] < 20.6) through = true; }
    worldWalk.press(0, 0);
    check(through, "the rose arch: you walk through it");
    worldWalk.goTo(...worldShown.toScene(7.5, 20.5), 0);
    toward(1, 0);
    let into = false;
    for (let i = 0; i < 40; i++) { worldWalk.tick(0, 0.05); const t = worldShown.toTiles(worldWalk.spot().x, worldWalk.spot().z); if (t[0] > 9.1 && t[0] < 9.9) into = true; }
    worldWalk.press(0, 0);
    check(!into, "a flower bed: you can't walk through it");
    // (night: the lanterns light up by themselves)
    const lantern = worldShown.entries.find((e) => e.a === "sunrise.lantern");
    const little = worldShown.entries.find((e) => e.a === "sunrise.lantern_ground");
    worldShown.setLook({ time: "night" });
    check(await until(() => worldShown.actor(lantern) && worldShown.actor(lantern).isLit && worldShown.actor(little).isLit), "night: the lanterns light up");
    worldShown.setLook({ time: "day" });
    check(await until(() => !worldShown.actor(lantern).isLit), "day: off again");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
