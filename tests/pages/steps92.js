// Sunrise World: precious crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 4d and 4e", stage 4d), on a
// computer: before update 45 nothing new; the Shop's Precious part (locked below its level, its price in golden beans,
// asked first honestly), bought; the warehouse's words; the seed picker (precious after the ordinary seeds), planted, its
// mark and words; drawn in 3D when ripe; the dig question naming the beans; level 40's card; a friend's pick and trick
// refused, their help welcome; harvested: the keepsake on the Crop book's shelf, the Precious row, collection 9 claimed;
// the hotbar by the field: precious seeds last, with the star.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    const asked = [];
    let answer = true;
    window.confirm = () => true;
    FB.farmPickAllOff = true; // (stage P: this stage's own picking rules, from before update 60 (steps106 checks after it))
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), answer);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-hotbar");
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    // (✕: the seed picker shuts first, then what you hold goes down, then the window closes)
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const heads = () => [...panel().querySelectorAll("h4")].map((h) => h.textContent);
    // (stage S1: the Shop's tabs: precious seeds are in Rare)
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => t.getAttribute("aria-pressed") === "true");
    };

    // ----- before update 45: nothing new -----
    FB.farmPreciousOff = true;
    check(await open(), "the farm opens (before update 45)");
    const me = FB.farms[sam.id];
    me.level = 40;
    me.items["bean.golden"] = 3;
    await open();
    await shopTab("seeds");
    check(await until(() => panel() && heads().includes("Seeds")) && !panel().querySelector('.farmShopTab[data-tab="rare"]') && !heads().includes("Precious"), "before update 45: no Rare tab (its Precious part) in the Shop");
    place("book").click();
    check(await until(() => panel().querySelector(".farmCollection")) && !heads().includes("Precious") && panel().querySelectorAll(".farmCollection").length === 8, "…nor in the Crop book (8 collections)");

    // ----- the Shop's Precious part -----
    // (update 45 run: the farm's rows read again (as a page opened after it would))
    FB.farmPreciousOff = false;
    S().rows = await Server.farmRows();
    me.level = 39;
    await open();
    await shopTab("rare");
    const rows = () => [...panel().querySelectorAll(".farmPreciousItem")];
    check(await until(() => rows().length === 3) && rows().every((r) => r.classList.contains("locked")) && /From level 40/.test(rows()[0].textContent), "level 39: the Precious part, its three crops locked (Dusk melon from level 40)");
    me.level = 40;
    me.items["bean.golden"] = 0;
    await open();
    await shopTab("rare");
    const buyDusk = () => panel().querySelector('.farmPreciousItem[data-seed="fruit.dusk_melon"] .farmBuyPrecious');
    check(await until(() => buyDusk()) && buyDusk().disabled, "no golden beans: its Buy can't be pressed");
    me.items["bean.golden"] = 3;
    await open();
    await shopTab("rare");
    await until(() => buyDusk());
    check(/You have 3 golden beans/.test(panel().textContent) && /1 golden bean a seed/.test(rows()[0].textContent) && !buyDusk().disabled, "…its price in golden beans, and how many you have");
    asked.length = 0;
    buyDusk().click();
    check(await until(() => (me.items["seed.fruit.dusk_melon"] || 0) === 1), "bought: a Dusk melon seed");
    check(asked[0] === "Spend 1 golden bean on Dusk melon seeds?|You'll have 2 left. Golden beans also make Blue and Purple crystal soil, from level 70.", "asked first, honestly (" + asked[0] + ")");
    check(me.items["bean.golden"] === 2 && (await until(() => /Bought 1 × Dusk melon seeds/.test(said()))), "…2 beans left; said");
    place("warehouse").click();
    check(await until(() => /and precious seeds/.test(panel().textContent)) && /Dusk melon seeds × 1/.test(panel().textContent) && /Precious ·/.test(panel().textContent), "the warehouse: golden beans are for precious seeds too; the seed bag's Dusk melon seeds");

    // ----- planting: the picker, its mark and words -----
    place("field").click();
    const free = me.plotRows.find((r) => !r.crop).plot;
    await until(() => plotEl(free));
    plotEl(free).click();
    const seedsListed = () => [...farmWin().querySelectorAll(".farmPicker [data-seed]")].map((b) => b.dataset.seed);
    check(await until(() => seedsListed().includes("fruit.dusk_melon")) && seedsListed().indexOf("fruit.dusk_melon") > seedsListed().indexOf("veg.radish"), "the seed picker: Dusk melon, after the ordinary seeds (" + seedsListed().join(", ") + ")");
    farmWin().querySelector('.farmPicker [data-seed="fruit.dusk_melon"]').click();
    check(await until(() => (me.plotRows.find((r) => r.plot === free) || {}).crop === "fruit.dusk_melon"), "planted (from the picker)");
    await open();
    check(await until(() => /, precious/.test(plotEl(free).getAttribute("aria-label")) && farmWin().querySelector(".farmMark.precious .ic")), "its plot says precious, its mark with the star");
    // (sprouted: digging it asks first, naming the bean lost; kept)
    const row = me.plotRows.find((r) => r.plot === free);
    row.started = FAKE_FARM.now() - 0.5 * FAKE_FARM.crop("fruit.dusk_melon").grow * 1000;
    row.problems = [];
    await open();
    farmWin().querySelector('[data-tool="dig"]').click();
    answer = false;
    asked.length = 0;
    plotEl(free).click();
    check(await until(() => asked.length) && /Your Dusk melon will be lost \(1 golden bean\)/.test(asked[0]) && row.crop === "fruit.dusk_melon", "digging it up once sprouted asks first, naming the bean lost (kept: " + asked[0] + ")");
    answer = true;
    // (level 40's card names it)
    const farmMod = await import("./js/world/features/garden/farm.js");
    farmMod.levelUp([{ level: 40, gold: "0", gems: "0" }]);
    check(/Dusk melon \(precious\)/.test((farmWin().querySelector(".farmLevelUp") || {}).textContent || ""), "level 40's card names Dusk melon (precious)");

    // ----- a friend: their pick and trick refused, their help welcome -----
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    me.totals.days = 5;
    FB.me = alex;
    await Server.farmGet();
    FB.farms[alex.id].totals.days = 5;
    row.started = FAKE_FARM.now() - 1.1 * FAKE_FARM.crop("fruit.dusk_melon").grow * 1000;
    const pk = await Server.farmPick(sam.id, [free], "req-92-pick");
    check(pk.done.length === 0 && pk.skipped[0] && pk.skipped[0].why === "precious", "a friend's pick: refused (precious)");
    row.started = FAKE_FARM.now() - 0.1 * FAKE_FARM.crop("fruit.dusk_melon").grow * 1000;
    let err = "";
    try { await Server.farmTrick(sam.id, free, "weeds", "req-92-trick"); } catch (e) { err = e.message; }
    check(/Precious crops are only their owner/.test(err), "a friend's trick: refused (" + err + ")");
    row.problems = [{ at: 0.01, kind: "weeds", fixed: false }];
    const hp = await Server.farmHelp(sam.id, [free], "req-92-help");
    check(hp.done && hp.done.length === 1, "a friend's help: welcome");
    FB.me = sam;

    // ----- harvested: the keepsake, the Precious row, collection 9 -----
    row.started = FAKE_FARM.now() - 1.1 * FAKE_FARM.crop("fruit.dusk_melon").grow * 1000;
    row.problems = [];
    await Server.farmAct([free], "harvest", null, "req-92-harvest");
    me.totals["kind:flower.glass_rose"] = 1;
    me.totals["kind:fruit.wishing_berry"] = 1;
    await open();
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookShelf")) && /Your first dusk melon/.test(panel().querySelector(".farmBookShelf").textContent), "harvested: its keepsake on the Crop book's shelf");
    const tiles = [...panel().querySelectorAll(".farmBookTile")].filter((t) => ["fruit.dusk_melon", "flower.glass_rose", "fruit.wishing_berry"].includes(t.dataset.crop));
    check(heads().includes("Precious") && tiles.length === 3 && tiles[0].getAttribute("aria-disabled") !== "true", "the Precious row: three tiles, Dusk melon's open");
    const beans0 = me.items["bean.golden"];
    const claim9 = () => panel().querySelector('.farmCollection[data-item="collection:9"] .farmClaimCollection');
    check(await until(() => claim9() && !claim9().disabled), "collection 9 (Precious): ready");
    claim9().click();
    check(await until(() => me.items["bean.golden"] === beans0 + 2) && (await until(() => /Claimed/.test(panel().querySelector('.farmCollection[data-item="collection:9"]').textContent))), "…claimed once: 2 golden beans back");
    await close();

    // ----- 3D: a ripe precious crop drawn as itself -----
    me.items["seed.fruit.dusk_melon"] = 1;
    await Server.farmAct([free], "plant", "fruit.dusk_melon", "req-92-plant2");
    row.started = FAKE_FARM.now() - 1.1 * FAKE_FARM.crop("fruit.dusk_melon").grow * 1000;
    row.problems = [];
    await open();
    await close();
    check(await until(() => garden().drawn.list.some((p) => p.id === "p" + free && p.model === "garden.crop_dusk_melon"), 15000), "in 3D: the ripe Dusk melon drawn as itself");

    // ----- the hotbar by your field: precious seeds last, with the star -----
    me.items["seed.fruit.dusk_melon"] = 2;
    me.items["seed.fruit.wishing_berry"] = 2;
    me.level = 60;
    await open();
    await close();
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    const f = worldShown.footOf(fieldOf());
    const home = worldShown.footOf(worldShown.entries.find((e) => e.a === "sunrise.cottage"));
    const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const lx = a * (f.hx + 1), lz = b * (f.hz + 1); return { x: f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), z: f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r) }; });
    sides.sort((p, q) => Math.hypot(q.x - home.x, q.z - home.z) - Math.hypot(p.x - home.x, p.z - home.z));
    sides.find((p) => worldWalk.goTo(p.x, p.z, 0));
    for (let i = 0; i < 3; i++) garden().tick(worldGame, 0.6);
    const slots = () => [...document.querySelectorAll("#worldHotbar .worldSlot")];
    check(await until(() => garden().planting.near && slots().length > 1), "by the field: the hotbar is your seeds");
    const items = slots().map((b) => b.dataset.item);
    const wish = slots().find((b) => b.dataset.item === "seed.fruit.wishing_berry");
    check(items.slice(-2).join() === "seed.fruit.dusk_melon,seed.fruit.wishing_berry" && wish.querySelector(".worldSlotMark") && /^Wishing berry seeds: 2 /.test(wish.getAttribute("aria-label")), "…the precious seeds last, each with the star (\"Wishing berry seeds: 2\"; " + items.join(", ") + ")");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
