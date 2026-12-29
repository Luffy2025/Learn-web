// Sunrise World: rare seeds, golden crops, the crop book, collections (docs/design/GARDEN_FARM_PRD.md, stage 4c), on a
// computer: before update 44 nothing new; the rare seed gift (shown with its odds, opened with its gems gift, waiting 4
// weeks); rare seeds in the seed picker (after the others); a rare crop's shimmer and words; golden (rolled when planted,
// shown once ripe, in the window and 3D); its harvest's card and the golden beans in the warehouse (what they're for);
// digging a rare crop asks first; the Crop book (tiles, a grown crop's page with only its luck found, "How luck works"
// with the promise, the collections: a completed one said at harvest, claimed once)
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
    askYesNo = async (title, d) => (asked.push(String(title) + (d && d.words ? " " + d.words : "")), true);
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
    const plantEl = (n) => farmWin().querySelector('.farmPlant[data-plot="' + n + '"]');
    const toastText = () => (farmWin().querySelector(".farmToast") || {}).textContent || "";
    const open = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };

    // ----- before update 44: nothing new -----
    FB.farmRareOff = true;
    check(await open(), "the farm opens (before update 44)");
    const me = FB.farms[FB.me.id];
    check(!place("book"), "before update 44: no Crop book");
    FB.farmRareOff = false;

    // ----- the rare seed gift: each gems day's; opened with its gems gift; its odds said -----
    me.made_day = FAKE_FARM.G.addDays(FAKE_FARM.day(), -10);
    me.level = 3;
    await open();
    check(place("book") && place("book").getAttribute("aria-label") === "Crop book", "the Crop book: a seventh place");
    place("tasks").click();
    const rareRow = () => panel().querySelector(".farmRareGift");
    const gemsRow = () => [...panel().querySelectorAll(".farmGift")].find((r) => /10 gems, and a rare/.test(r.textContent));
    check(await until(() => rareRow() || gemsRow()), "the Tasks place: a rare seed gift waiting (with its gems gift, or on its own)");
    const g = rareRow() || gemsRow();
    check(/rare (potato|sunflowers) seed/.test(g.textContent) && /About 1 rare crop in 100 turns golden, and every 20th without one always does/.test(g.textContent) && !/✨/.test(panel().textContent), "…its crop and its odds, said where it's opened; no emoji (" + g.textContent + ")");
    const ahead = panel().querySelector(".farmAhead").textContent;
    check(!/10 gems/.test(ahead) || /10 gems and a rare (potato|sunflowers) seed/.test(ahead), "the week ahead names a coming gems day's rare seed (" + ahead + ")");
    g.querySelector(".farmOpenGift").click();
    check(await until(() => Object.keys(me.items).some((k) => /~rare$/.test(k) && me.items[k] > 0)), "opened: a rare seed in your seed bag");
    const rareSeed = Object.keys(me.items).find((k) => /~rare$/.test(k));
    const rareCrop = rareSeed.slice(5, -5);
    me.items["seed." + rareCrop + "~rare"] = 3;
    me.items["seed." + rareCrop] = 2;

    // ----- the seed picker: rare seeds after the others; planted rare; its shimmer and words -----
    place("field").click();
    await open();
    plotEl(0).click();
    const picker = () => farmWin().querySelector(".farmPicker");
    await until(() => !picker().hidden && picker().querySelector(".farmSeed"));
    const seedBtns = [...picker().querySelectorAll(".farmSeed")];
    const rareBtn = seedBtns.find((b) => b.classList.contains("rare"));
    check(rareBtn && seedBtns.indexOf(rareBtn) > seedBtns.findIndex((b) => !b.classList.contains("rare")) && /Rare .+ × 3/.test(rareBtn.textContent) && rareBtn.querySelector(".ic"), "the seed picker: the rare seeds after the others, named rare");
    FB.farmGolden = 0; // (golden at planting: shown once ripe)
    rareBtn.click();
    check(await until(() => me.plotRows[0].rare === true && me.plotRows[0].golden === true), "planted from a rare seed: the plot's crop rare (its golden roll made, hidden)");
    FB.farmGolden = undefined;
    check(await until(() => plantEl(0) && plantEl(0).classList.contains("rare") && !plantEl(0).classList.contains("golden") && /, rare/.test(plotEl(0).getAttribute("aria-label"))), "…a still shimmer while it grows, \"rare\" in its name; not golden yet (hidden till ripe)");
    // (ripe: golden in the window and in 3D)
    me.plotRows[0].started = FAKE_FARM.now() - 22 * 3 * H;
    me.plotRows[0].problems = [];
    await open();
    check(await until(() => plantEl(0).classList.contains("golden") && /, golden/.test(plotEl(0).getAttribute("aria-label"))), "ripe: golden in the window, and in its name");
    check(await until(() => (garden().drawn.list.find((p) => p.id === "p0") || {}).golden === true, 15000), "…and in 3D (its plant's golden colour)");
    // (its harvest: the card, 2 golden beans, a collection completed)
    plotEl(0).click();
    check(await until(() => /Golden .+! 2 golden beans/.test(said())), "its harvest: said (" + said() + ")");
    check(/Golden .+! 2 golden beans/.test(toastText()) && /Blue and Purple crystal soil/.test(toastText()), "…a gold card saying what the beans are for (" + toastText() + ")");
    check(/A rare harvest is complete: claim it in the Crop book/.test(said()), "…and the collection it completed said (no badge)");
    check(me.items["bean.golden"] === 2, "2 golden beans in the warehouse");
    place("warehouse").click();
    check(await until(() => /Golden beans: 2 \(for Blue and Purple crystal soil, from level 70(, and precious seeds)?; never sold\)/.test(panel().textContent)) && panel().querySelector('[data-item$="~rare"]'), "the warehouse: the golden beans and what they're for; the rare fruit listed");

    // ----- digging a growing rare crop asks first -----
    place("field").click();
    Object.assign(me.plotRows[1], { crop: rareCrop, cycle: 0, started: FAKE_FARM.now() - 5 * H, skip: 0, fed: 0, picked: 0, rare: true, golden: false, problems: [] });
    await open();
    asked.length = 0;
    farmWin().querySelector('[data-tool="dig"]').click();
    plotEl(1).click();
    check(await until(() => asked.some((q) => /A rare crop dug up is lost/.test(q))) && await until(() => !me.plotRows[1].crop), "digging a growing rare crop: asked first, saying it's lost (" + asked.join(" | ") + ")");
    farmWin().querySelector('[data-tool="dig"]').click();

    // ----- the Crop book -----
    place("book").click();
    const tile = (id) => panel().querySelector('.farmBookTile[data-crop="' + id + '"]');
    check(await until(() => tile(rareCrop) && tile(rareCrop).getAttribute("aria-disabled") !== "true" && tile("veg.corn") && tile("veg.corn").getAttribute("aria-disabled") === "true" && /From level 11/.test(tile("veg.corn").textContent)), "the Crop book: tiles; a grown crop opens; corn dim, \"From level 11\"");
    // (stage S1: the tiles take the arrows (one Tab stop); one not grown yet is focusable, and a tap says why)
    const bookTiles = [...panel().querySelectorAll(".farmBookTiles")[0].querySelectorAll(".farmBookTile")];
    bookTiles[0].focus();
    bookTiles[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    check(document.activeElement === bookTiles[1] && bookTiles.filter((x) => x.tabIndex === 0).length === 1, "the Crop book's tiles: an arrow moves to the next tile; one Tab stop");
    tile("veg.corn").click();
    check(await until(() => /Corn: from level 11, not grown yet/.test(farmWin().querySelector(".farmSaid").textContent)), "…a tile not grown yet: a tap says why");
    const onSale = S().rows.crops.filter((c) => c.for_sale).length; // (stage 5d: counted from the rows the page has)
    check(new RegExp("Crops grown: 1 of " + onSale + "\\.").test(panel().textContent) && /Your finest finds/.test(panel().textContent), "…how many grown (1 of " + onSale + "); the shelf of finest finds (the golden one)");
    const how = panel().querySelector(".farmBookHow");
    how.open = true;
    check(/About 1 in 12 harvests is lucky/.test(how.textContent) && /every 20th without one always does \(golden for sure within 20 more rare harvests\)/.test(how.textContent), "\"How luck works\": every chance once, and the promise with how near it is (" + how.textContent.slice(0, 160) + ")");
    tile(rareCrop).click();
    check(await until(() => panel().querySelector(".farmBookStages") && /Found on it/.test(panel().textContent) && /Golden ★/.test(panel().textContent) && /Rare \(its fruit sells/.test(panel().textContent) && !/Plump/.test(panel().textContent)), "a crop's page: its stages, and only the luck found on it (rare, golden; no empty slots)");
    panel().querySelector(".farmBookBack").click();
    const colRow = () => panel().querySelector('[data-item="collection:8"]');
    await until(() => colRow());
    const gems0 = me.wallet.gems || 0;
    colRow().querySelector(".farmClaimCollection").click();
    check(await until(() => me.wallet.gems === gems0 + 10 && /Claimed/.test(colRow().textContent)), "a collection claimed: its reward (10 gems), then \"Claimed\"");
    check(panel().querySelector('[data-item="collection:2"] .farmClaimCollection').disabled, "one not done yet: its Claim waits");
    // (stage 5d: grade 4's two collections, and before update 62 neither, nor its crops)
    const col = (n) => panel().querySelector('[data-item="collection:' + n + '"]');
    S().rows = await Server.farmRows(); // (the rows read again: the page keeps its first)
    await open();
    place("book").click();
    await until(() => col(11));
    check(S().rows.crops.some((c) => c.stage === "5") && col(10) && /Warm fields/.test(col(10).textContent) && /20 gems/.test(col(10).textContent) && col(11) && /Market stall/.test(col(11).textContent) && /golden bean/.test(col(11).textContent) && col(11).querySelector(".farmClaimCollection").disabled, "grade 4's collections: Warm fields (20 gems), Market stall (a golden bean), not done yet (" + (col(10) ? col(10).textContent : "none") + " | " + (col(11) ? col(11).textContent : "none") + ")");
    const g4 = S().rows.crops.filter((c) => c.stage === "5" && c.for_sale).length;
    FB.farmGrade4Off = true;
    S().rows = await Server.farmRows();
    await open();
    place("book").click();
    check(await until(() => tile(rareCrop) && col(9)) && !col(10) && !col(11) && !tile("veg.rice") && g4 === 8 && new RegExp("Crops grown: \\d+ of " + (S().rows.crops.filter((c) => c.for_sale).length) + "\\.").test(panel().textContent) && !S().rows.crops.some((c) => c.stage === "5"), "before update 62: no grade 4 crops or collections in the Crop book");
    FB.farmGrade4Off = false;
    S().rows = await Server.farmRows();
    // (stage 6b2: the travel crops' row (their seeds only from trips) and the twelfth collection; before update 66 neither)
    await open();
    place("book").click();
    await until(() => col(12));
    const travelTiles = () => [...panel().querySelectorAll(".farmBookTile")].filter((x) => /^(veg\.sea_kale|fruit\.cloudberry|flower\.bluebell|fruit\.cape_gooseberry|veg\.wasabi|flower\.flax|fruit\.passion_fruit|fruit\.prickly_pear)$/.test(x.dataset.crop));
    check(col(12) && /Travellers' garden/.test(col(12).textContent) && /golden bean/.test(col(12).textContent) && /Travel crops/.test(panel().textContent) && travelTiles().length === 8 && travelTiles().every((x) => /From trips/.test(x.textContent) && /from your pet's trips/.test(x.getAttribute("aria-label"))), "update 66: the Crop book's Travel crops (eight, \"From trips\") and the twelfth collection, Travellers' garden (a golden bean)");
    FB.farmTravelOff = true;
    S().rows = await Server.farmRows();
    await open();
    place("book").click();
    check(await until(() => col(11)) && !col(12) && !travelTiles().length && !/Travel crops/.test(panel().textContent), "before update 66: neither");
    FB.farmTravelOff = false;
    S().rows = await Server.farmRows();
    // (stage 6d: grade 5's two collections; before update 72 neither, nor its crops)
    await open();
    place("book").click();
    await until(() => col(14));
    check(col(13) && /Orchard/.test(col(13).textContent) && /20 gems/.test(col(13).textContent) && col(14) && /Sunny garden/.test(col(14).textContent) && /golden bean/.test(col(14).textContent) && S().rows.crops.filter((c) => c.stage === "6" && c.for_sale).length === 9, "grade 5's two collections in the Crop book: Orchard (20 gems), Sunny garden (a golden bean)");
    FB.farmGrade5Off = true;
    S().rows = await Server.farmRows();
    await open();
    place("book").click();
    check(await until(() => col(12)) && !col(13) && !col(14) && !S().rows.crops.some((c) => c.stage === "6"), "before update 72: neither, nor grade 5's crops");
    FB.farmGrade5Off = false;
    S().rows = await Server.farmRows();
    // (stage 7d: grade 6's two collections; before update 80 neither, nor its crops)
    await open();
    place("book").click();
    check(await until(() => col(16)) && /Tropics/.test(col(15).textContent) && /20 gems/.test(col(15).textContent) && /Garden pond/.test(col(16).textContent) && /golden bean/.test(col(16).textContent) && S().rows.crops.filter((c) => c.stage === "7d" && c.for_sale).length === 9, "grade 6's two collections in the Crop book: Tropics (20 gems), Garden pond (a golden bean)");
    // (stage 7e: grade 7's two; before update 81 neither, nor its crops)
    check(await until(() => col(18)) && /Spice market/.test(col(17).textContent) && /20 gems/.test(col(17).textContent) && /Last harvest/.test(col(18).textContent) && /golden bean/.test(col(18).textContent) && S().rows.crops.filter((c) => c.stage === "7e" && c.for_sale).length === 10, "grade 7's two collections: Spice market (20 gems), Last harvest (a golden bean)");
    FB.farmGrade7Off = true;
    S().rows = await Server.farmRows();
    await open();
    place("book").click();
    check(await until(() => col(16)) && !col(17) && !col(18) && !S().rows.crops.some((c) => c.stage === "7e"), "before update 81: neither, nor grade 7's crops");
    FB.farmGrade7Off = false;
    S().rows = await Server.farmRows();
    FB.farmGrade6Off = true;
    S().rows = await Server.farmRows();
    await open();
    place("book").click();
    check(await until(() => col(14)) && !col(15) && !col(16) && !S().rows.crops.some((c) => c.stage === "7d"), "before update 80: neither, nor grade 6's crops");
    FB.farmGrade6Off = false;
    S().rows = await Server.farmRows();
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
