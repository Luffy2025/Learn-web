// Sunrise World, phase 4: coins (the pill), quests (claim once), the shop (too few coins: no; changing the app's number: nothing changes; buy), shop things in the tray (locked, then yours), shop colours for your avatar, saved outfits, the history
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const tab = (name) => document.querySelector('#worldCoinsDialog [data-tab="' + name + '"]').click();
(async () => {
  try {
    window.confirm = () => true;
    const told = [];
    tellUser = async (title, o) => told.push(title + ": " + ((o && o.words) || "")); // (fake.js keeps messages quiet: kept here instead)
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off"); // (the camera stays put: these tests walk in set directions)
    localStorage.removeItem("sunrise-world-camera");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldCoins, 90000), "World opens, with coins");
    document.getElementById("worldApp").scrollIntoView();

    // ----- The coins pill -----
    check(!$("worldCoins").hidden && $("worldCoins").querySelector(".worldCoinsNumber").textContent === "0", "the coin button: 0 coins to start");
    check(await until(() => !$("worldCoins").querySelector(".worldCoinsDot").hidden), "…and a dot: a quest is ready (your own island)");

    // ----- Quests -----
    $("worldCoins").click();
    check(await until(() => $("worldCoinsDialog") && $("worldCoinsDialog").open && document.querySelectorAll("#worldCoinsDialog [data-quest]").length === 15), "the coin button: Quests (15: today, this week, once)");
    const islandRow = () => document.querySelector('#worldCoinsDialog [data-quest="q.island"]');
    check(islandRow().classList.contains("ready") && /Get 25/.test(islandRow().textContent), "Your own island: done, Get 25");
    check(!document.querySelector('#worldCoinsDialog [data-quest="q.five_drawings"] .worldClaim') && /0 \/ 5/.test(document.querySelector('#worldCoinsDialog [data-quest="q.five_drawings"]').textContent), "Five drawings: not yet (0 / 5), no button");
    islandRow().querySelector(".worldClaim").click();
    check(await until(() => worldCoins.coins === 25 && islandRow() && islandRow().classList.contains("got")), "Get 25: 25 coins (it says Got 25)");
    check($("worldCoins").querySelector(".worldCoinsNumber").textContent === "25" && /25 coins/.test(document.querySelector(".worldCoinsTitle").textContent), "…the pill and the window say 25");
    let again = "";
    try { await Server.claimQuest("q.island"); } catch (e) { again = e.message; }
    check(/already/.test(again) && (FB.ledger || []).filter((r) => r.ref === "q.island").length === 1, "claim it again (even straight to the server): no, one reward");
    $("worldCoinsDialog").querySelector(".primary").click();
    // name your island: another quest
    $("worldName").value = "Sunny Island"; $("worldName").dispatchEvent(new Event("change"));
    await until(() => FB.worlds[0].name === "Sunny Island");
    $("worldCoins").click();
    check(await until(() => document.querySelector('#worldCoinsDialog [data-quest="q.name_island"]') && document.querySelector('#worldCoinsDialog [data-quest="q.name_island"]').classList.contains("ready")), "name your island: that quest is ready (worked out by the server)");

    check(!document.querySelector('#worldCoinsDialog [data-tab="seeds"]') && document.querySelectorAll("#worldCoinsDialog [data-tab]").length === 3, "the coins window: Quests, Shop, History (the farm has its own Shop: no Seeds tab)");
    // ----- The shop -----
    tab("shop");
    check(await until(() => document.querySelectorAll("#worldCoinsDialog [data-shop]").length === 24), "Shop: things for your island and for your avatar (24)");
    const buyButton = (id) => document.querySelector('#worldCoinsDialog [data-shop="' + id + '"] button');
    check(/40/.test(buyButton("furniture.armchair").textContent), "the armchair: 40 coins (the price from the server)");
    buyButton("furniture.armchair").click();
    check(await until(() => told.some((t) => /^Not enough coins yet: Armchair costs 40 coins, and you have 25/.test(t))), "25 coins: not enough (it says so)");
    // changing the app's number doesn't help: the server counts
    worldCoins.coins = 9999;
    await until(() => buyButton("furniture.armchair"));
    buyButton("furniture.armchair").click();
    check(await until(() => told.some((t) => /^Couldn't buy it: Not enough coins/.test(t))), "the app's coins changed to 9999: the server still says no");
    check(await until(() => worldCoins.coins === 25) && !(FB.inventory || []).length, "…and the app shows the real 25 again; nothing bought");
    // earn some more (as if from quests)
    FB.ledger.push({ user: FB.me.id, amount: 100, reason: "Quest", ref: "q.test", at: new Date().toISOString() });
    await worldLoadCoins();
    tab("shop");
    await until(() => buyButton("furniture.armchair"));
    buyButton("furniture.armchair").click();
    check(await until(() => worldCoins.coins === 85 && worldCoins.owned.has("furniture.armchair")), "125 coins: buy the armchair (85 left)");
    check(await until(() => buyButton("furniture.armchair") && buyButton("furniture.armchair").disabled && /Yours/.test(buyButton("furniture.armchair").textContent)), "…it says Yours");
    tab("history");
    check(await until(() => document.querySelectorAll("#worldCoinsDialog .worldHistory li").length === 3 && /Bought: Armchair/.test(document.querySelector("#worldCoinsDialog .worldHistory").textContent) && /−40/.test(document.querySelector("#worldCoinsDialog .worldHistory").textContent)), "History: +25, +100, −40 (Bought: Armchair)");
    $("worldCoinsDialog").querySelector(".primary").click();

    // ----- Shop things in the tray -----
    $("worldBuildButton").click();
    await until(() => worldBuilder);
    await worldShowTray("furniture");
    const trayItem = (id) => document.querySelector('#worldTray [data-item="' + id + '"]');
    check(await until(() => trayItem("furniture.couch") && trayItem("furniture.couch").classList.contains("locked") && /60/.test(trayItem("furniture.couch").textContent)), "the tray: the sofa is locked (60 coins)");
    check(!trayItem("furniture.armchair").classList.contains("locked"), "…the armchair isn't (it's yours)");
    check(!trayItem("furniture.chair_A_wood").classList.contains("locked"), "…free things aren't");
    trayItem("furniture.couch").click();
    check(await until(() => $("worldCoinsDialog") && $("worldCoinsDialog").open && document.querySelector('#worldCoinsDialog [data-shop="furniture.couch"].focus')) && !worldBuilder.state().picked, "tap the sofa: the shop, at the sofa (not placed)");
    $("worldCoinsDialog").querySelector(".primary").click();
    await until(() => !$("worldCoinsDialog"));
    trayItem("furniture.armchair").click();
    await worldBuilder.tapTile(18.5, 20.5);
    check(worldBuilder.selected() && worldBuilder.selected().a === "furniture.armchair", "the armchair: placed on your island");
    check(await until(() => FB.chunks.some((c) => c.data.objects.some((o) => o.a === "furniture.armchair")), 6000), "…and saved (the server lets it: it's yours)");
    let refused = "";
    try { const c = FB.chunks[0]; await Server.saveChunk(c.world, c.cx, c.cz, Object.assign({}, c.data, { objects: c.data.objects.concat([{ a: "city.car_taxi", x: 1, z: 1, r: 0, w: 1 }]) }), c.updated_at); } catch (e) { refused = e.message; }
    check(/buy it first/.test(refused), "a taxi you haven't bought, straight to the server: no");
    $("worldBuildButton").click();

    // ----- Shop colours for your avatar, and saved outfits -----
    $("worldLook").click();
    await until(() => $("worldLookDialog") && $("worldLookDialog").open);
    document.querySelector('#worldLookDialog [data-look="knight"]').click();
    check(await until(() => worldWalk.avatar().look().c === "knight", 20000), "Your look: the Knight");
    const gold = document.querySelector('#worldLookDialog [data-hatcolour="hat.gold"]');
    check(gold && gold.classList.contains("locked") && /40 coins/.test(gold.title), "Hat colour: Gold (locked, 40 coins)");
    check(document.querySelector('#worldLookDialog [data-colour="cape.rainbow"]').classList.contains("locked"), "Cape colour: the rainbow cape is in the shop too");
    gold.click();
    check(await until(() => worldCoins.owned.has("hat.gold") && worldCoins.coins === 45 && !gold.classList.contains("locked")), "tap it: buy it (asks first): 45 coins left, it's yours");
    check(await until(() => worldWalk.avatar().look().hatColour === "hat.gold"), "…and you're wearing it");
    let yellowHat = false;
    worldWalk.avatar().body.getObjectByName("Knight_Helmet").traverse((o) => { if (o.isMesh && o.material.color && o.material.color.getHexString() === "f2b705") yellowHat = true; });
    check(yellowHat, "…a gold helmet");
    window.prompt = () => "Party";
    $("worldOutfitSave").click();
    check(await until(() => Array.from(document.querySelectorAll("#worldLookDialog .worldOutfitWear")).some((b) => b.textContent === "Party")), "Save this outfit: Party");
    document.querySelector('#worldLookDialog [data-look="rogue"]').click();
    await until(() => worldWalk.avatar().look().c === "rogue", 20000);
    Array.from(document.querySelectorAll("#worldLookDialog .worldOutfitWear")).find((b) => b.textContent === "Party").click();
    check(await until(() => worldWalk.avatar().look().c === "knight" && worldWalk.avatar().look().hatColour === "hat.gold", 20000), "wear Party: the gold Knight again");
    check(document.querySelector('#worldLookDialog [data-look="knight"]').getAttribute("aria-pressed") === "true", "…the choices show it");
    document.querySelector("#worldLookDialog .primary").click();
    check(await until(() => { const s = FB.worlds[0].settings; return s.avatar && s.avatar.hatColour === "hat.gold" && s.outfits && s.outfits.length === 1 && s.outfits[0].n === "Party"; }), "Done: your look and outfit saved with your island");
    // a colour you haven't bought, straight to the server: no
    refused = "";
    try { await Server.saveWorld(FB.worlds[0].id, { settings: Object.assign({}, FB.worlds[0].settings, { avatar: { c: "knight", colour: "cape.rainbow" } }) }); } catch (e) { refused = e.message; }
    check(/buy it first/.test(refused), "a rainbow cape you haven't bought, straight to the server: no");

    // ----- Coming back -----
    $("worldBack").click();
    await until(() => !worldShown);
    $("worldCard").click();
    check(await until(() => worldWalk && worldCoins && worldCoins.coins === 45 && worldCoins.owned.has("furniture.armchair") && worldWalk.avatar().look().hatColour === "hat.gold", 90000), "open it again: 45 coins, your things, your gold hat");
    $("worldBack").click(); await wait(200);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
