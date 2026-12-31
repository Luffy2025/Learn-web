// Sunrise World: long grass, giant goods, acorns and the travelling merchant's rare seed (docs/design/GARDEN_FARM_PRD.md,
// "The contract: stage 5b", stage 5b1), on a computer: before update 51 nothing new (no long grass, no acorns, no
// Merchant tab); long grass's seeds, planted, cut, its grass in the trough (the card and Feed counting both grasses), never
// sold, no fast fertiliser on it; a giant good (the roll fixed): the collect's words with its acorns and the odds, the top
// bar's acorns, the warehouse's giant eggs (a gold ring, 2 × the price), the Crop book's first giant; each kind's count in
// the Ranch view; "How luck works"; the Merchant tab away and here (the next visit's stock, a rare seed bought for acorns,
// asked first, one held at a time), the Ranch view's line; 3D: a tap's giant burst.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const R = () => garden().ranch;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70 (steps96 and steps104 check after it))
    const asked = [];
    let answer = true;
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), answer);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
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
    const view = () => farmWin().querySelector(".farmRanch");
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
    const ranchTab = () => farmWin().querySelector('.farmBedTab[data-view="ranch"]');
    const showRanch = async () => {
      await open();
      if (!(await until(() => ranchTab()))) return false;
      ranchTab().click();
      return until(() => view() && !view().hidden && view().childElementCount);
    };
    const sec = () => Math.floor(FAKE_FARM.now() / 1000);
    const U = 60000;

    // ----- before update 51: nothing new -----
    FB.farmBrushOff = true; // (stage 5c1: 5b1's checks before update 57: the giant odds' words as they were)
    FB.farmAcornsOff = true;
    check(await open(), "the farm opens");
    const me = FB.farms[sam.id];
    me.level = 40;
    me.wallet.gold = 50000000;
    S().rows = await Server.farmRows();
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 4; i++) await Server.farmBuyAnimal("chicken", null);
    await open();
    await close();
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    // (the farm rework's stage 2c2: the big paddock's search for room on this crowded island takes about 25 s here)
    check(await until(() => R() && R().entry, 60000), "the paddock put down beside the field");
    await open();
    await shopTab("ranch");
    check(await until(() => panel().querySelector(".farmGrassItem")) && !panel().querySelector('.farmGrassItem[data-seed="veg.long_grass"]') && !panel().querySelector('.farmShopTab[data-tab="merchant"]') && !farmWin().querySelector(".farmAcorns") && S().data.merchant === undefined && !("acorns" in S().rows.kinds[0]), "before update 51: no long grass, no Merchant tab, no acorns");

    // ----- update 51: long grass -----
    FB.farmAcornsOff = false;
    S().rows = await Server.farmRows();
    await open();
    await shopTab("ranch");
    const longRow = () => panel().querySelector('.farmGrassItem[data-seed="veg.long_grass"]');
    check(await until(() => longRow()) && /ready in a week, cut 3 times, about 84 grass a cut/.test(longRow().textContent), "the Ranch tab: long grass seeds (" + (longRow() ? longRow().querySelector(".farmItemAbout").textContent : "") + ")");
    longRow().querySelector(".farmBuyGrass").click();
    check(await until(() => (me.items["seed.veg.long_grass"] || 0) === 1) && /Bought 1 × long grass seeds/.test(said()), "bought: \"" + said() + "\"");
    const free = me.plotRows.find((r) => r.plot < 24 && !r.crop).plot;
    await Server.farmAct([free], "plant", "veg.long_grass", null);
    const lg = FAKE_FARM.crop("veg.long_grass");
    // (fast fertiliser never on it)
    me.items["fertiliser.fast"] = 1;
    const ff = await Server.farmAct([free], "feed_fast", null, null);
    check(ff.skipped && ff.skipped[0].why === "grass" && (me.items["fertiliser.fast"] || 0) === 1, "fast fertiliser on long grass: refused (\"grass\"), the bag kept");
    Object.assign(me.plotRows.find((r) => r.plot === free), { started: FAKE_FARM.now() - 1.05 * lg.grow * 1000, problems: [] });
    await open();
    farmWin().querySelector('[data-tool="harvestAll"]').click();
    const card = () => farmWin().querySelector(".farmTroughCard");
    check(await until(() => (me.items["veg.long_grass"] || 0) === lg.fruit) && await until(() => card()) && new RegExp(lg.fruit + " grass in your warehouse").test(card().textContent), "long grass cut: " + lg.fruit + " in the warehouse, the card counting it (" + (card() ? card().textContent : "") + ")");
    me.items["veg.grass"] = 4;
    await open();
    place("warehouse").click();
    const grassLine = () => panel().querySelector(".farmGrass");
    check(await until(() => grassLine()) && /Grass: 4, long grass: 84 \(for your paddock's trough; never sold\)/.test(grassLine().textContent), "the warehouse: both grasses on one line, never sold (" + grassLine().textContent + ")");
    me.items["veg.potato"] = 2;
    me.items["veg.radish"] = 2;
    me.items["goods.egg"] = 3;
    await open();
    place("warehouse").click();
    await until(() => panel().querySelector(".farmSellAll"));
    asked.length = 0;
    panel().querySelector(".farmSellAll").click();
    check(await until(() => !me.items["veg.potato"] && !me.items["veg.radish"]) && me.items["goods.egg"] === 3 && me.items["veg.long_grass"] === 84 && me.items["veg.grass"] === 4 && /^Sell 4 crops for [\d,]+ farm gold\?/.test(asked[0] || ""), "Sell all crops, asked first (" + asked[0] + "): the crops only, the eggs and either grass kept");
    Object.assign(me.ranch, { trough: 0, settled_at: sec(), trough_out: null });
    await showRanch();
    check(/Feed 88 grass/.test(view().querySelector(".farmFeed").textContent), "Feed counts both grasses (" + view().querySelector(".farmFeed").textContent + ")");
    view().querySelector(".farmFeed").click();
    check(await until(() => !me.items["veg.grass"] && !me.items["veg.long_grass"] && Math.abs(me.ranch.trough - 88 * U) < 20 * 60) && /^88 grass in the trough\.$/.test(said()), "fed: 4 grass and 84 long grass, all in the trough");

    // ----- giant goods (the roll fixed: always giant) -----
    FB.farmGiantRoll = 0;
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: 0 });
    const hen = me.ranch.animals[0];
    hen.goods = 2;
    await showRanch();
    view().querySelector('[data-rcard="' + hen.id + '"] .farmCollect').click();
    check(await until(() => (me.items["goods.egg~giant"] || 0) === 2) && await until(() => /2 giant eggs from \w+! \+2 acorns\. Your first giant: kept on the Crop book's shelf\. \(Each good 1 in 50\. On average about 1 in 39: the 74th of a kind without one always is\.\)$/.test(said())), "a giant: \"" + said() + "\"");
    check(await until(() => farmWin().querySelector(".farmRanch .farmToast")) && /^2 giant eggs! \+2 acorns/.test(farmWin().querySelector(".farmRanch .farmToast").textContent), "one calm card naming the giants (" + (farmWin().querySelector(".farmRanch .farmToast") || { textContent: "" }).textContent + ")");
    check(await until(() => farmWin().querySelector(".farmAcorns")) && /2 acorns/.test(farmWin().querySelector(".farmAcorns").textContent), "the top bar's acorns (" + farmWin().querySelector(".farmAcorns").textContent.trim() + ")");
    place("warehouse").click();
    const giantRow = () => panel().querySelector('.farmRowItem[data-item="goods.egg~giant"]');
    check(await until(() => giantRow()) && /Giant eggs × 2/.test(giantRow().textContent) && giantRow().querySelector(".farmPic.giantGood") && /1,500 each/.test(giantRow().textContent), "the warehouse: giant eggs, a gold ring, 2 × an egg's price (" + giantRow().textContent + ")");
    const g0 = me.wallet.gold;
    giantRow().querySelector(".farmSellKind").click();
    check(await until(() => !me.items["goods.egg~giant"] && me.wallet.gold === g0 + 2 * 1500), "giant eggs sold at 1,500 each");
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookShelf")) && /Your first giant egg/.test(panel().querySelector(".farmBookShelf").textContent), "the Crop book: your first giant egg on the shelf");
    const how = panel().querySelector(".farmBookHow");
    check(how && /Giant goods: each good 1 in 50/.test(how.textContent) && /for acorns from the travelling merchant \(never for farm gold or gems\)/.test(how.textContent), "How luck works: the giant odds, rare seeds for acorns");
    // (the counts: never giant now; 62 since the last: within 12 more)
    FB.farmGiantRoll = 1;
    me.giantSince = { chicken: 62 };
    await showRanch();
    check(/Chickens: a giant egg for sure within 12 more\./.test(view().textContent), "the Ranch view: each kind's sure giant, plainly");

    // ----- the merchant (5b1's days: before update 53's clock) -----
    FB.farmClockOff = true;
    const today = FAKE_FARM.day();
    me.merchant = { days: 3, day: today, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    check(await until(() => /Away today: back the next day you play\./.test(panel().textContent)) && /Next time it brings/.test(panel().textContent) && !panel().querySelector(".farmMerchantBuy"), "away: \"Away today: back the next day you play\", what it brings next, nothing to buy");
    me.merchant = { days: 4, day: today, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    const buy = () => panel().querySelector(".farmMerchantBuy");
    check(await until(() => buy()) && /Here today and the next day you play\./.test(panel().textContent) && /90 acorns/.test(panel().textContent) && buy().disabled && /You have 2 acorns/.test(panel().textContent), "here: its rare seed for 90 acorns; Buy waits for acorns (2)");
    FAKE_FARM.pay(me, "acorns", 200, "test");
    await open();
    await shopTab("merchant");
    await until(() => buy() && !buy().disabled);
    asked.length = 0;
    buy().click();
    const crop = S().data.merchant.stock[0].crop;
    check(await until(() => (me.items["seed." + crop + "~rare"] || 0) === 1) && /^Buy a rare .* seed for 90 acorns\?\|You'll have 112 acorns left\./.test(asked[0] || "") && me.wallet.acorns === 112, "bought, asked first (" + asked[0] + ")");
    check(await until(() => buy() && buy().disabled && /You have a rare seed: plant it first\./.test(panel().textContent)), "one held at a time: Buy waits (\"You have a rare seed: plant it first.\")");
    await showRanch();
    check(/The travelling merchant is here: in the Shop's Merchant tab\./.test(view().textContent), "the Ranch view's line while it's here");
    // ----- stage M: the merchant by the clock (update 53): its words; gone once its two days are over -----
    FB.farmClockOff = false;
    me.merchant = { days: 0, day: null, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    check(await until(() => /Here now\. Each visit lasts two days\./.test(panel().textContent)) && !/2 of every 3 days|Here today/.test(panel().textContent) && S().data.merchant.until, "by the clock: \"Here now. Each visit lasts two days.\" (no days' words)");
    // ----- stage 6t (update 68): the travel berry seed: one each visit, for farm gold, asked first -----
    const berryBuy = () => panel().querySelector(".farmMerchantBerryBuy");
    const brushWas = FB.farmBrushOff;
    FB.farmBrushOff = false; // (5b1's words above as before update 57; the newest server for this part)
    me.wallet.gold = Math.max(me.wallet.gold || 0, 1000000);
    await open();
    await shopTab("merchant");
    check(await until(() => berryBuy() && !berryBuy().disabled) && /Travel berry seed/.test(panel().textContent) && /One this visit\./.test(panel().textContent), "the merchant's travel berry seed: one each visit, for farm gold");
    const tb0 = me.items["seed.fruit.travel_berry"] || 0;
    asked.length = 0;
    berryBuy().click();
    check(await until(() => (me.items["seed.fruit.travel_berry"] || 0) === tb0 + 1) && /^Buy a travel berry seed for [\d,]+ farm gold\?/.test(asked[0] || ""), "bought, asked first (" + asked[0] + ")");
    check(await until(() => berryBuy() && berryBuy().disabled && /You've had this visit's seed\./.test(panel().textContent)), "this visit's had: Buy waits (\"You've had this visit's seed.\")");
    // ----- stage F1 (update 69): a second rare seed while one's held: as many as you like -----
    const rareCrop = S().data.merchant.stock.find((x) => x.crop).crop;
    me.items["seed." + rareCrop + "~rare"] = 1;
    me.wallet.acorns = Math.max(me.wallet.acorns || 0, 200);
    await open();
    await shopTab("merchant");
    check(await until(() => buy() && !buy().disabled) && !/plant it first|one held at a time/.test(panel().textContent), "one rare seed held: Buy still open, no \"plant it first\"");
    asked.length = 0;
    buy().click();
    check(await until(() => (me.items["seed." + rareCrop + "~rare"] || 0) === 2) && !/one rare seed held at a time/.test(asked[0] || ""), "a second rare seed bought (" + asked[0] + ")");
    FB.farmBrushOff = brushWas;
    me.merchant.until = FAKE_FARM.now() - 3600000;
    me.merchant.from = me.merchant.until - 48 * 3600000;
    FB.merchantGap = () => 30;
    await open();
    await shopTab("merchant");
    check(await until(() => /Away for now: it comes back at a random time, usually within about 3 days, never straight after a visit\. Everything it sells comes round again\./.test(panel().textContent)) && !panel().querySelector(".farmMerchantBuy") && S().data.merchant.until === null, "an hour after it went: \"Away for now: it comes back at a random time…\", nothing to buy, no time sent");
    FB.merchantGap = undefined;

    // ----- 3D: a tap's giant burst -----
    FB.farmGiantRoll = 0;
    for (const a of me.ranch.animals) a.goods = 1;
    await open();
    await close();
    document.documentElement.classList.add("calmMotion");
    check(await until(() => R().bubbles === 4, 15000), "the herd's bubbles");
    {
      const pf = worldShown.footOf(R().entry);
      const a = R().animals[0];
      const x = pf.x + a.u * Math.cos(pf.r) + a.v * Math.sin(pf.r);
      const z = pf.z - a.u * Math.sin(pf.r) + a.v * Math.cos(pf.r);
      const v = worldShown.view;
      v.controls.target.set(x, pf.y0, z);
      v.camera.position.set(x + 1.5, pf.y0 + 2.5, z + 2);
      v.controls.update();
      v.camera.updateMatrixWorld();
      const q = new v.THREE.Vector3(x, pf.y0 + 0.2, z).project(v.camera);
      const r = document.getElementById("worldCanvas").getBoundingClientRect();
      const pt = { clientX: r.left + ((q.x + 1) / 2) * r.width, clientY: r.top + ((1 - q.y) / 2) * r.height };
      const ev = (type) => document.getElementById("worldCanvas").dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 45, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt)));
      const e0 = me.items["goods.egg~giant"] || 0;
      ev("pointerdown");
      ev("pointerup");
      check(await until(() => (me.items["goods.egg~giant"] || 0) === e0 + 1, 8000) && await until(() => R().pops >= 1), "a tap on a chicken: a giant egg collected, its gold burst shown (still with calm motion)");
    }
    document.documentElement.classList.remove("calmMotion");
    FB.farmGiantRoll = undefined;
    check(!/hungry/i.test(document.body.textContent), "never \"hungry\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
