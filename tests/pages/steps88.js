// Sunrise World: the farm's soil, luck and fast fertiliser (docs/design/GARDEN_FARM_PRD.md, stage 4a), on a computer:
// before update 42 nothing new; the Shop's Better soil (before level 20 it says when; at level 20 the next plot, why that
// one, how far along, what it gives; asked first; the plot's soil then shown on the field, in its words, and in 3D; the
// order: every plot to Rich soil first); a lucky harvest (the dice fixed): one calm card with its odds, said in the live
// region, its picture rising; the Plump fruit in the warehouse (its stars and price), sold at ×2; fast fertiliser (the
// Shop's Gems (in its Items tab): Buy 1, Buy 5 asked first; its own tool: one crop, asked first with its new ripe time and the bags left
// today; a drag never uses it; 3 a day: the server before update 47 (FB.farmLimitsOn)); calm motion still shows the rising
// picture, gone by itself
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
const H = 3600 * 1000;
(async () => {
  try {
    const asked = [];
    window.confirm = (q) => (asked.push(String(q)), true);
    // (the farm's questions with their words, as asked: yes to each)
    askYesNo = async (title, d) => (asked.push(String(title) + (d && d.words ? " " + d.words : "")), true);
    // (stage L: this page checks the server before update 47 (its 3 fast bags a day); steps94 checks update 47's)
    FB.farmLimitsOn = true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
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
    const soilCell = (n) => farmWin().querySelector('.farmSoilCell[data-plot="' + n + '"]');
    const toastText = () => (farmWin().querySelector(".farmToast") || {}).textContent || "";
    const tool = (k) => farmWin().querySelector('.farmTools [data-tool="' + k + '"]');
    const open = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    // (stage S1: the Shop's tabs: better soil, Gems and land are in Items, seeds in Seeds)
    const shop = async (tab = "items") => {
      place("shop").click();
      const t = () => panel() && panel().querySelector('.farmShopTab[data-tab="' + tab + '"]');
      await until(() => t());
      t().click();
      await until(() => t().getAttribute("aria-pressed") === "true" && panel().childElementCount > 1);
    };

    // ----- before update 42: nothing new -----
    FB.farmSoilOff = true;
    check(await open(), "the farm opens (before update 42)");
    const me = FB.farms[FB.me.id];
    me.items["fertiliser.fast"] = 2;
    await open();
    await shop();
    check(/Land/.test(panel().textContent) && !/Better soil|Gems/.test(panel().textContent) && !tool("fast") && !soilCell(0).className.includes(" t"), "before update 42: the Items tab has only Land: no Better soil, no Gems, no fast fertiliser tool, no soil drawn");
    FB.farmSoilOff = false;
    delete me.items["fertiliser.fast"];

    // ----- Better soil: before level 20 it says when -----
    await open();
    await shop();
    const offer = () => panel().querySelector(".farmSoilOffer");
    check(/Better soil/.test(panel().textContent) && offer() && /Plot 1: Rich soil/.test(offer().textContent) && /From level 20/.test(offer().textContent) && offer().querySelector(".farmGetSoil").disabled, "Better soil before level 20: plot 1's Rich soil, \"From level 20\", its button off");
    check(/×2 fruit at harvest/.test(offer().textContent) && /0 of 6 plots/.test(offer().textContent) && /keeps its time/.test(offer().textContent), "…what it gives in plain words, how far along (0 of 6), that a growing crop keeps its time");
    // ----- at level 20: asked first, then the field shows the plot's new soil -----
    me.level = 20;
    me.wallet.gold = 2000000;
    await open();
    await shop();
    check(!offer().querySelector(".farmGetSoil").disabled && /750,000 farm gold/.test(offer().textContent), "at level 20 with the gold: Get it, 750,000 farm gold");
    check(offer().querySelector(".farmGetSoil").getBoundingClientRect().height >= 43.5, "…its button a finger's size (44 px)");
    asked.length = 0;
    offer().querySelector(".farmGetSoil").click();
    check(await until(() => me.plotRows[0].tier === 1), "Get it: plot 1 has Rich soil (on the server)");
    check(asked.some((q) => /Give plot 1 Rich soil for 750,000 farm gold\?/.test(q)), "…asked first, with its price (" + asked.join(" | ") + ")");
    check(await until(() => soilCell(0) && soilCell(0).classList.contains("t1") && !panel().hidden === false), "…then the field: plot 1's soil tinted Rich soil's colour");
    check(/Rich soil/.test(plotEl(0).getAttribute("aria-label")) && /Plot 1 has Rich soil!/.test(toastText()), "…in its name, and a card says so (" + toastText() + ")");
    // (in 3D too: one tinted layer on the plot)
    check(await until(() => garden().drawn && garden().drawn.drawn.soilCells.length === 1 && garden().drawn.drawn.soilCells[0] === "#a8482a", 20000), "in 3D: plot 1's soil layer, Rich soil's colour (" + JSON.stringify(garden().drawn ? garden().drawn.drawn.soilCells : null) + ")");
    const soilMeshes = () => { let n = 0; worldShown.view.scene.traverse((o) => (n += o.name === "garden-soil" ? 1 : 0)); return n; };
    check(soilMeshes() === 1, "…one layer for every better soil (one draw call more)");
    // (refused by the server (here "Slow down."): nothing said to have changed, no card)
    const realSoil = Server.farmSoil;
    Server.farmSoil = async () => { throw new Error("Slow down: one thing at a time."); };
    await shop();
    farmWin().querySelectorAll(".farmToast").forEach((t) => t.remove());
    offer().querySelector(".farmGetSoil").click();
    check(await until(() => /Slow down/.test(said())) && me.plotRows[1].tier === 0 && !farmWin().querySelector(".farmToast") && !panel().hidden, "a refusal: said, the Shop stays, no card, no soil changed (" + said() + ")");
    Server.farmSoil = realSoil;
    // (the order: plot 2 next, 1 of 6 along)
    await shop();
    check(/Plot 2: Rich soil/.test(offer().textContent) && /1 of 6 plots/.test(offer().textContent), "the next offer: plot 2 (every plot gets Rich soil first), 1 of 6 along");

    // ----- a lucky harvest (the dice fixed): one calm card with its odds, the live region, the Plump fruit -----
    place("field").click();
    me.items["seed.veg.potato"] = 6;
    Object.assign(me.plotRows[0], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - 22 * H, skip: 0, fed: 0, picked: 0, start_tier: 1, fast: false, problems: [] });
    await open();
    FB.farmLuck = 0; // (Plump)
    plotEl(0).click();
    check(await until(() => /Lucky! Plump potato: sells for twice as much/.test(said())), "harvesting with luck: said in the live region (" + said() + ")");
    check(/Lucky! Plump potato/.test(toastText()) && /About 1 in 12 harvests is lucky/.test(toastText()) && /Plump 3 in 100, Glowing 1 in 100, double harvest 3 in 100, triple harvest 1 in 100/.test(toastText()) && /Plump/.test((farmWin().querySelector(".farmRise") || {}).textContent || ""), "…one card with its odds in words (any luck, and each), its picture rising (" + toastText() + ")");
    FB.farmLuck = undefined;
    check(me.items["veg.potato~plump"] === 40, "…40 Plump potatoes (Rich soil's ×2)");
    place("warehouse").click();
    const plumpRow = () => panel().querySelector('[data-item="veg.potato~plump"]');
    check(await until(() => plumpRow()) && /Plump potato × 40/.test(plumpRow().textContent) && /★/.test(plumpRow().textContent) && /1,600 each/.test(plumpRow().textContent) && plumpRow().querySelector(".farmPic.lucky"), "the warehouse: Plump potato × 40, a star, 1,600 each (×2), its picture glowing");
    const gold0 = me.wallet.gold;
    plumpRow().querySelector(".farmSellOne").click();
    check(await until(() => me.wallet.gold === gold0 + 1600), "sold one at ×2 (1,600 farm gold)");
    me.items["toy.ball"] = 3; // (an item the page doesn't know: skipped, never shown wrongly)
    await open();
    place("warehouse").click();
    check(await until(() => plumpRow()) && !/toy|NaN|undefined/i.test(panel().textContent), "an unknown item in the warehouse: skipped");
    delete me.items["toy.ball"];

    // ----- fast fertiliser: the Shop's Gems; its own tool, one crop, asked first; never by dragging; 3 a day -----
    me.wallet.gems = 30;
    await open();
    await shop();
    const buyFast = (n) => panel().querySelector('.farmBuyFast[data-n="' + n + '"]');
    check(/Gems/.test(panel().textContent) && /Fast fertiliser/.test(panel().textContent) && /5 gems a bag/.test(panel().textContent), "the Shop's Gems: fast fertiliser, 5 gems a bag");
    buyFast(1).click();
    check(await until(() => me.items["fertiliser.fast"] === 1 && me.wallet.gems === 25), "Buy 1: a bag for 5 gems");
    asked.length = 0;
    await until(() => buyFast(5) && !buyFast(5).disabled);
    buyFast(5).click();
    check(await until(() => me.items["fertiliser.fast"] === 6 && me.wallet.gems === 0) && asked.some((q) => /Buy 5 bags of fast fertiliser for 25 gems\?/.test(q)), "Buy 5: asked first (25 gems), then 5 more bags");
    place("field").click();
    Object.assign(me.plotRows[1], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - H, skip: 0, fed: 0, picked: 0, start_tier: 0, fast: false, problems: [] });
    Object.assign(me.plotRows[2], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - H, skip: 0, fed: 0, picked: 0, start_tier: 0, fast: false, problems: [] });
    await open();
    check(tool("fast") && /Fast fertiliser × 6/.test(tool("fast").getAttribute("aria-label")), "its own tool, with the bags you have (6)");
    tool("fast").click();
    check(/Holding fast fertiliser: tap one growing crop \(it asks first\)/.test(said()), "holding it: said");
    // (a drag across two plots never uses it)
    const at = (n) => { const r = plotEl(n).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const pe = (type, [x, y]) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 7, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
    asked.length = 0;
    plotEl(1).dispatchEvent(pe("pointerdown", at(1)));
    plotEl(2).dispatchEvent(pe("pointermove", at(2)));
    plotEl(2).dispatchEvent(pe("pointerup", at(2)));
    await wait(500);
    check(!asked.length && me.items["fertiliser.fast"] === 6 && !me.plotRows[1].skip && !me.plotRows[2].skip, "a drag across two crops: nothing used, nothing asked");
    // (a tap: asked first, with the new ripe time and the bags left today)
    plotEl(1).click();
    check(await until(() => me.plotRows[1].skip === 4 * 3600), "a tap on a growing potato: 4 hours off");
    check(asked.some((q) => /Use fast fertiliser on the potato on plot 2\?/.test(q)) && asked.some((q) => /Ripe at .+ instead of .+: friends can pick from then\. 2 more left today after this\./.test(q)), "…asked first: its new ripe time, that friends can pick from then, the bags left today (" + asked.join(" | ") + ")");
    check(await until(() => /Fast fertiliser: ready 4 h sooner \(2 more today\)/.test(said())), "…said (" + said() + ")");
    // (calm motion: the rising picture still shows, and goes by itself)
    document.documentElement.classList.add("calmMotion");
    plotEl(2).click();
    check(await until(() => me.plotRows[2].skip === 4 * 3600) && await until(() => farmWin().querySelector(".farmRise")), "calm motion: the rising picture still shows");
    check(await until(() => !farmWin().querySelector(".farmRise"), 4000), "…and goes by itself");
    document.documentElement.classList.remove("calmMotion");
    plotEl(1).click();
    check(await until(() => me.plotRows[1].skip === 8 * 3600), "a third bag today");
    asked.length = 0;
    plotEl(2).click();
    check(await until(() => /You've used 3 fast bags today/.test(said())) && !asked.length && me.items["fertiliser.fast"] === 3, "a 4th today: not asked, not used (" + said() + ")");
    tool("fast").click();

    // ----- a plant that crops again (stage 4b's grapes; here the potato made to crop 3 times): the plant stays standing
    // (young, its fruit growing back), the plot says which crop, the harvest says how many more; digging it says no seed -----
    const fp = FAKE_FARM.crop("veg.potato");
    const was = { harvests: fp.harvests, regrow: fp.regrow };
    Object.assign(fp, { harvests: 3, regrow: fp.grow });
    Object.assign(me.plotRows[3], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - 22 * H, skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });
    await open();
    Object.assign(S().rows.crops.find((c) => c.id === "veg.potato"), { harvests: 3, regrow: fp.grow });
    plotEl(3).click();
    check(await until(() => /Potato on plot 4: 2 more crops to come/.test(said())), "harvesting a plant that crops again: how many more crops (" + said() + ")");
    check(await until(() => me.plotRows[3].cycle === 1 && /potato, crop 2 of 3, young/.test(plotEl(3).getAttribute("aria-label")) && farmWin().querySelector('.farmPlant[data-plot="3"]').dataset.picture === "veg.potato"), "…the plant stays standing: young, drawn as the crop (not a seed mound), \"crop 2 of 3\" (" + plotEl(3).getAttribute("aria-label") + ")");
    check(await until(() => (garden().drawn.list.find((p) => p.id === "p3") || {}).model === "garden.crop_potato", 15000), "…in 3D too: the plant, not a seed mound");
    asked.length = 0;
    tool("dig").click();
    plotEl(3).click();
    check(await until(() => !me.plotRows[3].crop) && asked.some((q) => /It won't crop again, and no seed comes back/.test(q)), "digging it up: asked first, saying it won't crop again and no seed comes back (" + asked.join(" | ") + ")");
    tool("dig").click();
    Object.assign(fp, was);
    // (the farm rework, stage 3e1: the grapes' first crop, young: its young look, in 3D and in the window)
    Object.assign(me.plotRows[3], { crop: "fruit.grape", cycle: 0, started: FAKE_FARM.now() - 0.45 * FAKE_FARM.crop("fruit.grape").grow * 1000, skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });
    await open();
    check(await until(() => { const p = garden().drawn.list.find((x) => x.id === "p3"); return p && p.model === "garden.crop_grapes_leafy" && p.size < 1; }, 15000), "grapes' first crop, young: its young look, smaller, in 3D");
    check(farmWin().querySelector('.farmPlant[data-plot="3"]').dataset.picture === "fruit.grape:leafy", "…and in the window: its young picture (" + farmWin().querySelector('.farmPlant[data-plot="3"]').dataset.picture + ")");
    // (grapes between their crops: the vine alone, full size, in 3D and in the window, till the next crop's ripe)
    Object.assign(me.plotRows[3], { crop: "fruit.grape", cycle: 1, started: FAKE_FARM.now() - 2 * H, skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });
    await open();
    check(await until(() => { const p = garden().drawn.list.find((x) => x.id === "p3"); return p && p.model === "garden.crop_grapes_vine" && p.size === 1; }, 15000), "grapes between their crops: the vine alone, full size, in 3D");
    check(farmWin().querySelector('.farmPlant[data-plot="3"]').dataset.picture === "fruit.grape:vine" && /grapes, crop 2 of 4, young/.test(plotEl(3).getAttribute("aria-label")), "…and in the window: the vine's picture; \"grapes, crop 2 of 4\"");
    FAKE_FARM.empty(me.plotRows[3]);

    // ----- stage 4b: reaching level 11 opens corn: the level up's card names it; the Shop sells it -----
    const L11 = FAKE_FARM.rows.levels.find((l) => l.level === 11).total;
    me.level = 10;
    me.xp = L11 - 1;
    Object.assign(me.plotRows[4], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - 22 * H, skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });
    await open();
    plotEl(4).click();
    const card = () => farmWin().querySelector(".farmLevelUp");
    check(await until(() => card() && /Level 11/.test(card().textContent) && /Corn/.test(card().textContent)), "level 11: the level up's card names the new seeds (corn) (" + (card() ? card().textContent : "no card") + ")");
    await open();
    await shop("seeds");
    const cornRow = panel().querySelector('.farmSeedCard[data-seed="veg.corn"]');
    check(cornRow && !cornRow.classList.contains("locked") && cornRow.querySelector('[data-sprite="veg.corn"]'), "…corn in the Shop's Seeds, open, with its picture");

    // ----- stage 5d: at level 40 rice is among the next 4 locked; reaching 41 opens it: the card names it, the Shop sells it -----
    me.level = 40;
    me.xp = FAKE_FARM.rows.levels.find((l) => l.level === 40).total;
    FB.farmLimitsOn = false; // (the server of today: this page ran as one before update 47, which never has grade 4)
    S().rows = await Server.farmRows(); // (the rows read again: the page keeps its first)
    await open();
    await shop("seeds");
    const riceRow = () => panel().querySelector('.farmSeedCard[data-seed="veg.rice"]');
    check(await until(() => riceRow() && riceRow().classList.contains("locked") && /Level 41/.test(riceRow().textContent) && panel().querySelectorAll(".farmSeedCard.locked").length === 4), "level 40: rice among the next 4 locked seeds (from level 41)");
    const L41 = FAKE_FARM.rows.levels.find((l) => l.level === 41).total;
    me.xp = L41 - 1;
    Object.assign(me.plotRows[4], { crop: "veg.potato", cycle: 0, started: FAKE_FARM.now() - 22 * H, skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });
    await open();
    plotEl(4).click();
    check(await until(() => card() && /Level 41/.test(card().textContent) && /Rice/.test(card().textContent)), "level 41: the level up's card names rice (" + (card() ? card().textContent : "no card") + ")");
    await open();
    await shop("seeds");
    check(await until(() => riceRow() && !riceRow().classList.contains("locked") && riceRow().querySelector('[data-sprite="veg.rice"]') && /once a day/.test(riceRow().textContent)), "…rice in the Shop's Seeds, open, with its picture");

    // ----- stage 6d: at level 55 ginger is among the next 4 locked; at 56 the Shop sells it, its picture from the second sheet -----
    me.level = 55;
    me.xp = FAKE_FARM.rows.levels.find((l) => l.level === 55).total;
    await open();
    await shop("seeds");
    const gingerRow = () => panel().querySelector('.farmSeedCard[data-seed="veg.ginger"]');
    check(await until(() => gingerRow() && gingerRow().classList.contains("locked") && /Level 56/.test(gingerRow().textContent) && panel().querySelectorAll(".farmSeedCard.locked").length === 4), "level 55: ginger among the next 4 locked seeds (from level 56)");
    me.level = 56;
    me.xp = FAKE_FARM.rows.levels.find((l) => l.level === 56).total;
    await open();
    await shop("seeds");
    check(await until(() => gingerRow() && !gingerRow().classList.contains("locked") && gingerRow().querySelector('[data-sprite="veg.ginger"]') && /once a day/.test(gingerRow().textContent)), "level 56: ginger in the Shop's Seeds, open, with its picture");
    const pic = gingerRow().querySelector('[data-sprite="veg.ginger"]');
    check(/farm_sprites_2(_\d+)?\.(png|webp)/.test(pic.style.backgroundImage || getComputedStyle(pic).backgroundImage), "…its picture from the second sheet");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
