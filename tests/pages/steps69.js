// Sunrise World: the quest list (this island's quests and your coin quests; opens and closes) and the hotbar (your things, ready to put down: tap one or press 1 to 9; the last ones you picked)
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
    check(await until(() => worldShown && worldWalk && worldCoins, 30000), "World opens");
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

    // ----- The hotbar -----
    check(!$("worldHotbar").hidden && $("worldHotbar").querySelectorAll(".worldSlot").length === 9, "the hotbar: 9 things at the bottom");
    check($("worldHotbar").querySelector(".worldSlot").dataset.item === "nature.tree" && $("worldHotbar").querySelector(".worldSlotKey").textContent === "1", "…numbered (1: a tree)");
    check(await until(() => $("worldHotbar").querySelector(".worldSlot img[src]"), 15000), "…with their pictures");
    const n = worldShown.entries.length;
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Digit3", key: "3", bubbles: true }));
    check(await until(() => worldBuilder && worldBuilder.state().picked === "nature.bush"), "press 3: Build mode, a bush picked");
    check($("worldHotbar").hidden && $("worldQuests").hidden, "(in Build: no hotbar or quest list, the tray's there)");
    await worldBuilder.tapTile(12.5, 22.5);
    check(worldShown.entries.length === n + 1 && worldShown.entries.some((e) => e.a === "nature.bush" && e.x === 12.5), "tap the ground: a bush there");
    worldBuilder.pickTray(null);
    await worldShowTray("furniture");
    document.querySelector('#worldTray [data-item="furniture.table_small"]').click();
    check(worldBuilder.state().picked === "furniture.table_small", "pick a table in the tray");
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    check(await until(() => !$("worldHotbar").hidden && $("worldHotbar").querySelector(".worldSlot").dataset.item === "furniture.table_small"), "back to Play: the table is first in the hotbar now (the last you picked)");
    check($("worldHotbar").querySelectorAll(".worldSlot").length === 9, "…still 9");
    $("worldHotbar").querySelector('[data-item="furniture.table_small"]').click();
    check(await until(() => worldBuilder && worldBuilder.state().picked === "furniture.table_small"), "tap it: Build mode, the table picked");
    worldBuilder.pickTray(null);
    $("worldBuildButton").click();
    await until(() => worldMode === "play");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
