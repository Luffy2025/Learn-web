// Things earned by play (decision 0012) and the Farm's stage 5b3a (the merchant's wares), on a computer: before update 55
// the six farm things locked in Build's Outdoors (a padlock, "To get", their spoken name), last in the tray; a tap opens
// your own farm (no paddock: the merchant's words), focus back on the tile after; with the paddock, the Merchant tab's
// ware and the whole turn, asked for next; bought: unlocked in Build without reloading and put down; a locked one refused;
// "Hide things to get"; a tester gives one.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70 (steps96 and steps104 check after it))
    const asked = [];
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), true);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-hide-to-get");
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    FB.farmWaresOff = true;
    FB.farmLooksOff = true; // (stage 5b3b: 5b3a's page checks, before update 56: things only; steps102 has the looks)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => panel().querySelector('.farmShopTab[data-tab="' + k + '"][aria-pressed="true"]'));
    };
    const tile = (id) => document.querySelector('#worldTray [data-item="' + id + '"]');
    const outdoors = async () => {
      document.querySelector('#worldCats [data-cat="outdoors"]').click();
      return until(() => tile("garden.farm_beehive") || document.querySelector("#worldTray [data-item]"), 15000);
    };
    const enterBuild = async () => {
      if (worldMode !== "build") $("worldBuildButton").click();
      return until(() => worldBuilder && worldMode === "build", 30000);
    };

    // ----- before update 55: the six locked, last in the tray, saying so -----
    check(await enterBuild(), "Build: Build mode");
    await outdoors();
    check(await until(() => tile("garden.farm_beehive") && tile("garden.farm_beehive").classList.contains("worldEarnedLocked")), "the straw beehive in Outdoors, locked");
    // (the farm's event things: their tray pictures made once, shown straight away, never their models loaded to draw them)
    const evImgs = [...document.querySelectorAll('#worldTray [data-item^="garden.event_"] img')];
    check(evImgs.length === 28 && evImgs.every((i) => /assets\/world\/sunrise\/tray\/event_[a-z_]+\.webp$/.test(i.getAttribute("src") || "")), "the 28 event things' tray pictures: the ready-made WebP ones, at once (" + evImgs.filter((i) => !/tray\//.test(i.getAttribute("src") || "")).length + " not)");
    const b = tile("garden.farm_beehive");
    check(b.getAttribute("aria-label") === "Straw beehive, locked: from the travelling merchant on your farm" && /To get/.test(b.querySelector(".worldEarnedFrom").textContent) && b.querySelector(".worldEarnedFrom svg"), "its padlock and words, its spoken name (" + b.getAttribute("aria-label") + ")");
    const tiles = [...document.querySelectorAll("#worldTray [data-item]")];
    const firstLocked = tiles.findIndex((t) => t.classList.contains("worldEarnedLocked"));
    check(firstLocked > 0 && tiles.slice(firstLocked).every((t) => t.classList.contains("worldEarnedLocked")) && tiles.filter((t) => t.classList.contains("worldEarnedLocked")).length === 45, "the forty-five locked ones last in the tray (the merchant's six, stage 6b1's eight souvenirs, stage 7a's three trophies, stage 7c1's lantern post, 7c2a's lion, 7f's twelve lanterns, 7g2's twelve rabbit lanterns and moon lantern post, 7g3's mortar rabbit) (" + tiles.filter((t) => t.classList.contains("worldEarnedLocked")).length + ")");
    // (tapped: your own farm, saying the merchant comes with the paddock; closed: focus back on the tile)
    b.click();
    check(await until(() => farmWin() && farmWin().open && /The travelling merchant comes once you have the paddock \(level 15\)\./.test(said()), 15000), "tapped: your farm's window, the merchant's words before the paddock");
    await close();
    check(await until(() => document.activeElement === tile("garden.farm_beehive")), "closed: focus back on the tile");
    worldBuilder.pickTray({ id: "garden.farm_wind_pump", w: 1.19, name: "Garden wind pump" });
    check(!worldBuilder.state().picked, "a locked one can't be picked to put down");
    // (stage 6b1: a souvenir decoration: locked, from its place's trips; tapped before update 65: said it comes with pet trips)
    const lh = tile("garden.trip_lighthouse");
    check(lh && lh.classList.contains("worldEarnedLocked") && lh.getAttribute("aria-label") === "Little lighthouse, locked: from your pet's trips to Pebble Bay", "a souvenir decoration in Outdoors, locked: from your pet's trips to Pebble Bay (" + (lh ? lh.getAttribute("aria-label") : "none") + ")");
    lh.click();
    check(await until(() => farmWin() && farmWin().open && /It comes with pet trips on your farm\./.test(said()), 15000), "tapped (a server before update 65): your farm's window, saying it comes with pet trips");
    await close();
    check(await until(() => document.activeElement === tile("garden.trip_lighthouse")), "closed: focus back on its tile");

    // ----- update 55: the Merchant tab's ware, the turn, asking -----
    FB.farmWaresOff = false;
    $("worldBuildButton").click();
    await until(() => worldMode !== "build", 15000);
    await open();
    const me = FB.farms[sam.id];
    me.level = 40;
    me.wallet.gold = 90000000;
    S().rows = await Server.farmRows();
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 4; i++) await Server.farmBuyAnimal("chicken", null);
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    FAKE_FARM.pay(me, "acorns", 500, "test");
    me.items["goods.egg"] = 40;
    me.merchant = { days: 0, day: null, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    const ware = (id) => panel().querySelector('.farmMerchantWare[data-item="ware:' + id + '"]');
    check(await until(() => ware("beehive")) && /Straw beehive/.test(ware("beehive").textContent) && /100 acorns and 15 eggs/.test(ware("beehive").textContent), "here: the straw beehive for 100 acorns and 15 eggs");
    const turn = () => [...panel().querySelectorAll(".farmWareTurnItem")];
    check(turn().length === 6 && /Wind pump|wind pump/i.test(turn()[5].textContent), "the whole turn: all six left, in order");
    const ask = () => panel().querySelector('.farmWareTurnItem[data-item="turn:stone_well"] .farmWareAsk');
    check(await until(() => ask()) && ask().getAttribute("aria-label") === "Ask for the stone well next", "Ask for the stone well next");
    ask().click();
    check(await until(() => /Asked: its next visit brings the stone well\./.test(said()) && panel().querySelector('.farmMerchantWare[data-item="ware:stone_well"]')), "asked: its next visit brings the stone well");
    check(await until(() => panel().querySelector(".farmWareAsk") && panel().querySelector(".farmWareAsk").disabled), "once a visit: the others wait");
    // (bought: unlocked in Build without reloading, and put down)
    asked.length = 0;
    await until(() => ware("beehive") && ware("beehive").querySelector(".farmMerchantBuy"));
    ware("beehive").querySelector(".farmMerchantBuy").click();
    check(await until(() => (FB.earned || []).some((r) => r.user === sam.id && r.item === "garden.farm_beehive")) && /^Buy the straw beehive for 100 acorns and 15 eggs\?/.test(asked[0] || "") && /Straw beehive bought: find it in Build, under Outdoors, then Garden, to put on your island\./.test(said()), "bought, asked first: yours (" + (asked[0] || "") + ")");
    await close();
    await enterBuild();
    await outdoors();
    check(await until(() => tile("garden.farm_beehive") && !tile("garden.farm_beehive").classList.contains("worldEarnedLocked")), "in Build: the beehive unlocked, without reloading");
    worldBuilder.pickTray({ id: "garden.farm_beehive", w: 0.54, name: "Straw beehive" });
    check(worldBuilder.state().picked === "garden.farm_beehive", "…and can be picked to put down (" + worldBuilder.state().picked + ")");
    worldBuilder.pickTray(null);
    // ("Hide things to get": a button beside the groups; the locked ones left out, the bought one kept)
    const hideButton = () => document.getElementById("worldHideToGet");
    check(await until(() => hideButton() && !hideButton().hidden && hideButton().getAttribute("aria-pressed") === "false"), "the Hide things to get button");
    hideButton().click();
    check(await until(() => tile("garden.farm_beehive") && !tile("garden.farm_wind_pump") && hideButton().getAttribute("aria-pressed") === "true" && worldGame.device.get("hideToGet") === "on"), "Hide things to get: the five still to get left out (a device choice)");
    hideButton().click();
    await until(() => tile("garden.farm_wind_pump"));
    // (a locked one tapped now: your farm says where it is in the turn)
    tile("garden.farm_wind_pump").click();
    check(await until(() => farmWin() && /Garden wind pump: (Comes round within \d+ visits?|Its next visit brings it|Here now)\./.test(said()), 15000), "tapped with the paddock: where the wind pump is in the turn (" + (farmWin() ? said() : "") + ")");
    await close();
    // (a tester gives one: unlocked too)
    $("worldBuildButton").click();
    await until(() => worldMode !== "build", 15000);
    FB.me.username = "test1";
    await open();
    place("testing").click();
    await until(() => panel().querySelector('.farmTesterRow[data-item="ware"]'));
    /** @type {HTMLSelectElement} */ (panel().querySelector('.farmTesterRow[data-item="ware"] select')).value = "wind_pump";
    panel().querySelector('.farmTesterRow[data-item="ware"] .farmTesterGo').click();
    check(await until(() => (FB.earned || []).some((r) => r.item === "garden.farm_wind_pump" && r.source === "farm_testing") && /Garden wind pump is yours in Build\./.test(said())), "a tester gives themselves the wind pump");
    await close();
    await enterBuild();
    await outdoors();
    check(await until(() => tile("garden.farm_wind_pump") && !tile("garden.farm_wind_pump").classList.contains("worldEarnedLocked")), "in Build: the wind pump unlocked too");
    // ----- stage 6b1 (update 65): the lighthouse tapped: the album at Pebble Bay; brought home: unlocked without reloading -----
    FB.farmLooksOff = false; // (every later update on: 56 to 65)
    $("worldBuildButton").click();
    await until(() => worldMode !== "build", 15000);
    const home = FB.worlds.find((x) => x.owner === sam.id);
    home.settings = Object.assign({}, home.settings, { avatar: Object.assign({}, (home.settings || {}).avatar, { pet: "cat" }) });
    FB.farmTripFoodOff = true; // (stage 6t: the souvenirs' way into Build checked by the old finds' rule: a server before update 68)
    me.level = 12; // (two places open: both finished below)
    me.postcards = {};
    for (const c of FAKE_FARM.rowsNow().postcards.filter((q) => ["pebble_bay", "snowcap"].includes(q.place))) me.postcards[c.id] = { card: c.id, n: 1, pet: "cat", first_at: new Date().toISOString() };
    me.souvenirs = {};
    for (const id of ["sea_glass", "painted_pebble", "ship_bottle"]) me.souvenirs[id] = { souvenir: id, pet: "cat", at: new Date().toISOString() };
    me.totals.trip_quiet = -100; // (a souvenir due at once)
    me.items["veg.potato"] = (me.items["veg.potato"] || 0) + 3000;
    S().rows = await Server.farmRows(); // (the farm's rows as a new visit to the island reads them: update 65's now)
    await enterBuild();
    await outdoors();
    tile("garden.trip_lighthouse").click();
    check(await until(() => farmWin() && /Little lighthouse: Your pet brings it home from Pebble Bay, once that place's postcards are all found\./.test(said()) && panel() && panel().querySelector('.farmAlbumPlace[data-place="pebble_bay"] .farmShelfTile[data-souvenir="lighthouse"]'), 15000), "tapped (update 65): your farm's album, at Pebble Bay's shelf, saying how it comes (" + (farmWin() ? said() : "") + ")");
    await close();
    $("worldBuildButton").click();
    await until(() => worldMode !== "build", 15000);
    await open();
    place("trips").click();
    await until(() => panel() && panel().querySelector(".farmTripGo") && !panel().querySelector(".farmTripGo").disabled, 15000);
    panel().querySelector(".farmTripGo").click();
    check(await until(() => me.trip && !me.trip.home && me.trip.cards.some((c) => c.souvenir === "lighthouse")), "sent: Pebble Bay's last souvenir due, the lighthouse rolled (" + JSON.stringify(me.trip && me.trip.cards) + ")");
    FB.farmShift = (FB.farmShift || 0) + 20.5 * 3600000;
    await open();
    check(await until(() => (FB.earned || []).some((r) => r.user === sam.id && r.item === "garden.trip_lighthouse" && r.source === "farm_trip") && farmWin().querySelector(".farmTripCard") && /a little lighthouse/.test(farmWin().querySelector(".farmTripCard").textContent), 15000), "home: it brought the little lighthouse, earned (farm_trip)");
    await close();
    await enterBuild();
    await outdoors();
    check(await until(() => tile("garden.trip_lighthouse") && !tile("garden.trip_lighthouse").classList.contains("worldEarnedLocked")), "in Build: the lighthouse unlocked, without reloading");
    // (stage 7a: a trophy: locked, from achievements on your farm; tapped before update 73: said so; after it: your farm's
    // Tasks at Achievements, its stars and yours)
    const tr = tile("garden.trophy_silver");
    check(tr && tr.classList.contains("worldEarnedLocked") && tr.getAttribute("aria-label") === "Silver trophy, locked: from achievements on your farm", "a trophy in Outdoors, locked: from achievements on your farm (" + (tr && tr.getAttribute("aria-label")) + ")");
    tr.click();
    check(await until(() => farmWin() && farmWin().open && /Trophies come from the farm's achievements\./.test(said()), 15000), "tapped (a server before update 73): your farm's window, saying trophies come from achievements");
    await close();
    FB.farmF2Off = false;
    FB.farmTripFoodOff = false; // (every update up to 73 there now: each older switch turns the later ones off)
    S().rows = await Server.farmRows(); // (a new visit's rows: update 73's achievements now)
    await enterBuild();
    await outdoors();
    tile("garden.trophy_silver").click();
    check(await until(() => farmWin() && /^Silver trophy: at 30 stars \(you have 0\)\./.test(said()) && panel() && panel().querySelector('.farmTasksTabs [data-tab="achievements"][aria-pressed="true"]') && panel().querySelector('.farmTrophy[data-item="garden.trophy_silver"]'), 15000), "tapped after update 73: the farm's Tasks at Achievements, the silver trophy's stars and yours (" + (farmWin() ? said() : "") + ")");
    await close();
    // (the full review: a Lunar New Year thing: never the merchant's: its step of the premium side said, and that the event
    // comes back every year when it isn't on)
    await enterBuild();
    await outdoors();
    const lion = tile("garden.event_lion");
    check(lion && lion.classList.contains("worldEarnedLocked"), "the lion dance lion in Outdoors, locked");
    lion.click();
    check(await until(() => farmWin() && /^From step 10 of the event's premium side\. Lunar New Year comes back every year\.$/.test(said()), 15000), "tapped: where it comes from (" + (farmWin() ? said() : "no window") + "), never the merchant");
    await close();
    // (stage 7f: a year's lantern, locked: its step 10 in the year of its animal, the next one said)
    await enterBuild();
    await outdoors();
    const monkey = tile("garden.event_zodiac_monkey");
    check(monkey && monkey.classList.contains("worldEarnedLocked") && monkey.getAttribute("aria-label") === "Monkey lantern, locked: from Lunar New Year in the year of the monkey on your farm", "the monkey lantern in Outdoors, locked (" + (monkey ? monkey.getAttribute("aria-label") : "none") + ")");
    monkey.click();
    check(await until(() => farmWin() && /^The monkey lantern: from step 10 of Lunar New Year in the year of the monkey \(next in 20\d\d\)\.$/.test(said()), 15000), "tapped: its step 10, the next year of the monkey (" + (farmWin() ? said() : "no window") + "), never the merchant");
    await close();
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
