// Sunrise World: special plants and the plant of the day (docs/design/GARDEN_FARM_PRD.md, "The contract: stage S", stage
// S2), on a computer: before update 48 nothing new (grapes an ordinary crop); the Rare tab's Special plants (locked by
// level, then by their challenge with its progress; open: a buy card, bought); the plant of the day on the Seeds tab (half
// price, bought at it); the seed picker (special seeds last, marked); one planted at a time; the honey bush's outline on
// the plots it helps; a crop planted beside it boosted, its harvest's extra said; grapes' 4 crops then the plot empty;
// digging asks, naming the crops lost; no fast fertiliser on it; a friend's visit: the gift sign, taken once, the log's
// line; picks and tricks refused; level 10's and 20's cards; the Crop book's Special plants row and its keepsake; the
// hotbar (special seeds last, marked; an emptied special slot opens Rare); 3D: the honey bush ripe and between crops, its
// bees (one layer, still with calm motion, none at Low), the outline in 3D, the field's budget with them.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const g3 = () => garden().drawn;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
// (contrast of two "rgb(…)" colours (WCAG))
const lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => Number(x) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const seedName = (c) => (c.one || c.name) + " seeds";
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70; its own checks after them)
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
    const label = (n) => plotEl(n).getAttribute("aria-label");
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const heads = () => [...panel().querySelectorAll("h4")].map((h) => h.textContent);
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => t.getAttribute("aria-pressed") === "true");
    };
    const card = (id) => panel().querySelector('.farmSpecialCard[data-seed="' + id + '"]');
    const H = 3600 * 1000;
    const rowOf = (n) => me.plotRows.find((r) => r.plot === n);
    // (a plot's crop set as if it had started `share` of its growing ago (its next crop if cycle > 0))
    const setCrop = (n, id, share, more) => Object.assign(FAKE_FARM.empty(rowOf(n)), { crop: id, cycle: 0, started: FAKE_FARM.now() - share * FAKE_FARM.crop(id).grow * 1000, planted_day: FAKE_FARM.day(), problems: [], boosts: [] }, more || {});

    // ----- before update 48: nothing new; grapes an ordinary crop -----
    FB.farmSpecialOff = true;
    check(await open(), "the farm opens (before update 48)");
    const me = FB.farms[sam.id];
    me.level = 25;
    me.wallet.gold = 5000000;
    await open();
    await shopTab("seeds");
    check(await until(() => panel().querySelector('.farmSeedCard[data-seed="fruit.grape"]')) && !panel().querySelector(".farmPlantOfDay"), "before update 48: grapes in the Seeds tab (an ordinary crop), no plant of the day");
    await shopTab("rare");
    check(await until(() => heads().includes("Precious")) && !heads().includes("Special plants"), "…and no Special plants in the Rare tab");

    // ----- update 48: the Rare tab's special plants -----
    FB.farmSpecialOff = false;
    S().rows = await Server.farmRows();
    me.level = 9;
    await open();
    await shopTab("seeds");
    check(await until(() => panel().querySelector(".farmSeedCard")) && !panel().querySelector('.farmSeedCard[data-seed="fruit.grape"]'), "update 48: grapes leave the Seeds tab");
    await shopTab("rare");
    const five = ["fruit.grape", "flower.honey_bush", "flower.marigold", "flower.clover", "fruit.lantern_tree"];
    check(await until(() => five.every((id) => card(id))) && heads().includes("Special plants") && [...panel().querySelectorAll(".farmSpecialCard")].map((c) => c.dataset.seed).join() === five.join(), "the Rare tab's Special plants: all five, in order (stage S3)");
    check(/Grow 6 kinds of crop from level 35: 0 of 6/.test(card("flower.marigold").textContent) && /Have 5 lucky harvests from level 50: 0 of 5/.test(card("flower.clover").textContent) && /Harvest 200 crops from level 65: 0 of 200/.test(card("fruit.lantern_tree").textContent) && card("fruit.lantern_tree").querySelector(".farmPic.sprite"), "…marigolds', the clover's and the lantern tree's challenges said (their pictures from the sheet)");
    check(card("fruit.grape").classList.contains("locked") && card("fruit.grape").getAttribute("aria-disabled") === "true" && /Harvest 20 crops from level 10: 0 of 20/.test(card("fruit.grape").textContent) && /Level 10/.test(card("fruit.grape").querySelector(".farmCardLock").textContent) && /locked: Harvest 20 crops from level 10/.test(card("fruit.grape").getAttribute("aria-label")), "level 9: grapes locked, its level and challenge shown (\"Harvest 20 crops from level 10: 0 of 20\", the padlock with \"Level 10\")");
    me.level = 20;
    FAKE_FARM.challenge(me, "flower.honey_bush").n = 41;
    await open();
    await shopTab("rare");
    await until(() => card("flower.honey_bush"));
    check(/Harvest 60 crops from level 20: 41 of 60/.test(card("flower.honey_bush").textContent) && /41 of 60/.test(card("flower.honey_bush").querySelector(".farmCardLock").textContent), "the honey bush at level 20: its challenge and how far along (\"Harvest 60 crops from level 20: 41 of 60\")");
    {
      const ch = card("flower.honey_bush").querySelector(".farmCardChallenge");
      const bg = getComputedStyle(card("flower.honey_bush")).backgroundColor;
      const c = contrast(getComputedStyle(ch).color, bg === "rgba(0, 0, 0, 0)" ? "rgb(243, 239, 250)" : bg);
      check(c >= 4.5, "a locked card's words at full contrast (" + c.toFixed(1) + ":1)");
    }
    card("flower.honey_bush").click();
    check(await until(() => /Honey bush: Harvest 60 crops from level 20/.test(said())), "a tap on a locked one says why");
    // (grapes' challenge done: open, always on sale)
    FAKE_FARM.challenge(me, "fruit.grape").done = true;
    FAKE_FARM.challenge(me, "flower.honey_bush").done = true;
    await open();
    await shopTab("rare");
    await until(() => card("fruit.grape") && !card("fruit.grape").classList.contains("locked"));
    const grape = FAKE_FARM.crop("fruit.grape");
    const honey = FAKE_FARM.crop("flower.honey_bush");
    check(/its fruit sells for more/.test(card("fruit.grape").textContent) && /10% more fruit/.test(card("flower.honey_bush").textContent) && new RegExp("Grapes, special plant: its fruit sells for more, 4 crops, " + grape.seed.toLocaleString("en-AU") + " farm gold a seed").test(card("fruit.grape").getAttribute("aria-label")), "open: each card says its power, harvests and price (" + card("fruit.grape").getAttribute("aria-label") + ")");
    card("flower.honey_bush").click();
    const buy1 = () => panel().querySelector(".farmSpecialBuy .farmBuySpecial");
    check(await until(() => buy1()) && document.activeElement === buy1() && /crops you plant beside it .* get 10% more fruit/.test(panel().querySelector(".farmSpecialBuy").textContent) && /Best if you come once a day/.test(panel().textContent) && /never comes back if you dig it up/.test(panel().textContent), "its buy card: its power in full, once a day, its seed never back; focus on Buy 1");
    const g0 = me.wallet.gold;
    buy1().click();
    check(await until(() => (me.items["seed.flower.honey_bush"] || 0) === 1) && me.wallet.gold === g0 - honey.seed && (await until(() => /you have 1/.test(panel().querySelector(".farmSpecialBuy .farmBuyHave").textContent))), "Buy 1: a honey bush seed for " + honey.seed + " farm gold; \"you have 1\"");
    panel().querySelector(".farmBuyBack").click();
    check(await until(() => document.activeElement === card("flower.honey_bush")), "Back: focus on its card again");
    me.items["seed.fruit.grape"] = 2;

    // ----- the plant of the day: the Seeds tab's line, the card's half price, bought at it -----
    FB.farmPlantOfDay = "veg.carrot";
    await open();
    await shopTab("seeds");
    const carrot = FAKE_FARM.crop("veg.carrot");
    const half = Math.ceil(carrot.seed / 2);
    check(await until(() => panel().querySelector(".farmPlantOfDay")) && panel().querySelector(".farmPlantOfDay").textContent === "Plant of the day: Carrot seeds, half price (" + half.toLocaleString("en-AU") + " farm gold a seed)." && panel().querySelector(".farmPlantOfDay svg"), "the plant of the day said plainly, with its icon (" + panel().querySelector(".farmPlantOfDay").textContent + ")");
    const cc = () => panel().querySelector('.farmSeedCard[data-seed="veg.carrot"]');
    check(/half price/.test(cc().textContent) && /the plant of the day: half price/.test(cc().getAttribute("aria-label")), "its card says half price, in its spoken name too");
    cc().click();
    await until(() => panel().querySelector('.farmBuyCard .farmBuy[data-n="5"]'));
    const g1 = me.wallet.gold;
    panel().querySelector('.farmBuyCard .farmBuy[data-n="5"]').click();
    check(await until(() => me.wallet.gold === g1 - 5 * half), "5 carrot seeds bought at half price (" + (g1 - me.wallet.gold) + ")");
    FB.farmPlantOfDay = null;

    // ----- planting: the picker (special seeds last, marked); one at a time -----
    place("field").click();
    for (const n of [0, 1, 2, 3, 4, 5]) FAKE_FARM.empty(rowOf(n));
    await open();
    plotEl(2).click();
    const seedsListed = () => [...farmWin().querySelectorAll(".farmPicker [data-seed]")].map((b) => b.dataset.seed);
    check(await until(() => seedsListed().includes("flower.honey_bush")) && seedsListed().slice(-2).sort().join() === "flower.honey_bush,fruit.grape" && farmWin().querySelector('.farmPicker [data-seed="flower.honey_bush"] svg'), "the seed picker: special seeds last, with their mark (" + seedsListed().join(", ") + ")");
    asked.length = 0;
    farmWin().querySelector('.farmPicker [data-seed="flower.honey_bush"]').click();
    check(await until(() => rowOf(2).crop === "flower.honey_bush"), "the honey bush planted on plot 3 (from the picker)");
    check(asked[0] === "Plant the honey bush on plot 3?|Helps the 3 plots beside it (plot 1, plot 4, plot 5): 10% more fruit. 6 crops, each a day apart, then it's done. Its seed never comes back if you dig it up.", "…asked first, naming the plots it will help (" + asked[0] + ")");
    await until(() => /special plant/.test(label(2)));
    check(/^Plot 3: honey bush, crop 1 of 6, .*, special plant\. Helps the 3 plots beside it$/.test(label(2)) && farmWin().querySelector('.farmMark.special[data-plot="2"] svg') && farmWin().querySelector('.farmPlant.special[data-plot="2"]'), "its plot: a special plant that helps the 3 plots beside it; its mark and edge (" + label(2) + ")");
    plotEl(2).focus();
    const helped = () => [...farmWin().querySelectorAll(".farmPlot.helped")].map((b) => Number(b.dataset.plot)).sort((a, b) => a - b);
    check(await until(() => helped().join() === "0,3,4"), "on it: the plots it helps outlined (plots 1, 4 and 5: " + helped().join() + ")");
    {
      const st = getComputedStyle(plotEl(3));
      check(/dashed/.test(st.outlineStyle) && contrast(st.outlineColor, "rgb(90, 60, 40)") >= 3, "…a lavender frame at 3:1 or more on the soil (" + st.outlineColor + ")");
    }
    plotEl(5).focus();
    check(await until(() => !helped().length), "…gone on another plot");
    // (a second honey bush: "one at a time", its seed kept)
    me.items["seed.flower.honey_bush"] = 1;
    await open();
    plotEl(1).click();
    await until(() => farmWin().querySelector('.farmPicker [data-seed="flower.honey_bush"]'));
    farmWin().querySelector('.farmPicker [data-seed="flower.honey_bush"]').click();
    check(await until(() => /one of each special plant at a time/.test(said())) && !rowOf(1).crop && me.items["seed.flower.honey_bush"] === 1, "a second honey bush: refused, one at a time (its seed kept: " + said() + ")");

    // ----- powers: a crop planted beside it boosted; its harvest's extra said -----
    me.items["seed.veg.potato"] = 5;
    await Server.farmAct([3], "plant", "veg.potato", "req-95-p3");
    await open();
    check(/Honey bush: 10% more fruit/.test(label(3)), "a potato planted beside it: \"Honey bush: 10% more fruit\" in its words");
    rowOf(3).started = FAKE_FARM.now() - 1.1 * FAKE_FARM.crop("veg.potato").grow * 1000;
    rowOf(3).problems = [];
    await open();
    plotEl(3).click();
    check(await until(() => /\+2 from the honey bush/.test(said())) && (me.items["veg.potato"] || 0) >= 22, "its harvest: 22 potatoes, \"+2 from the honey bush\" said (" + said() + ")");

    // ----- grapes: one a day, 4 crops, then the plot empty; no fast fertiliser; the dig question -----
    setCrop(0, "fruit.grape", 1.1);
    me.items["fertiliser.fast"] = 2;
    await open();
    plotEl(0).click();
    check(await until(() => /Kept on the Crop book's shelf: your first Grapes/.test(said())) && /3 more crops to come/.test(said()), "grapes' first harvest: its keepsake, 3 more crops to come (" + said() + ")");
    for (let k = 1; k < 4; k++) {
      rowOf(0).started = FAKE_FARM.now() - 1.1 * grape.grow * 1000;
      rowOf(0).problems = [];
      await Server.farmAct([0], "harvest", null, "req-95-g" + k);
    }
    check(!rowOf(0).crop, "…its 4th: the plot empty");
    setCrop(0, "fruit.grape", 0.3);
    await open();
    farmWin().querySelector('[data-tool="fast"]').click();
    plotEl(0).click();
    check(await until(() => /no fast fertiliser on special plants/.test(said())) && me.items["fertiliser.fast"] === 2, "fast fertiliser on grapes: refused, said; the bag kept");
    farmWin().querySelector('[data-tool="fast"]').click();
    farmWin().querySelector('[data-tool="dig"]').click();
    answer = false;
    asked.length = 0;
    plotEl(0).click();
    check(await until(() => asked.length) && /A special plant's seed never comes back: its 4 crops to come are lost\./.test(asked[0]) && !/Seeds come back/.test(asked[0]) && rowOf(0).crop === "fruit.grape", "digging it up asks, naming the crops lost (kept: " + asked[0] + ")");
    // (ripe on its 3rd crop of 4: 2 to come, the ripe one among them)
    setCrop(0, "fruit.grape", 1.1, { cycle: 2 });
    await open();
    farmWin().querySelector('[data-tool="dig"]').click();
    asked.length = 0;
    plotEl(0).click();
    check(await until(() => asked.length) && /its 2 crops to come are lost\./.test(asked[0]) && rowOf(0).crop === "fruit.grape", "ripe on its 3rd crop of 4: \"its 2 crops to come are lost\" (" + asked[0] + ")");
    answer = true;
    farmWin().querySelector('[data-tool="dig"]').click();
    setCrop(0, "fruit.grape", 0.3);

    // ----- the level-up cards at 10 and 20 -----
    const farmMod = await import("./js/world/features/garden/farm.js");
    farmMod.levelUp([{ level: 10, gold: "0", gems: "0" }]);
    check(/Grapes: harvest 20 crops from level 10, then buy its seed in the Shop's Rare tab/.test((farmWin().querySelector(".farmLevelUp") || {}).textContent || ""), "level 10's card names grapes' challenge");
    farmMod.levelUp([{ level: 20, gold: "0", gems: "0" }]);
    check(/Honey bush: harvest 60 crops from level 20/.test((farmWin().querySelector(".farmLevelUp") || {}).textContent || ""), "level 20's: the honey bush's");

    // ----- the Crop book: the Special plants row, grapes' keepsake -----
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookShelf")) && /Your first grapes/.test(panel().querySelector(".farmBookShelf").textContent), "the Crop book's shelf: your first grapes");
    const sp = [...panel().querySelectorAll(".farmBookTile")].filter((t) => five.includes(t.dataset.crop));
    check(heads().includes("Special plants") && sp.length === 5 && sp[0].getAttribute("aria-disabled") !== "true" && sp.slice(1).every((t) => t.getAttribute("aria-disabled") === "true") && sp.every((t) => t.querySelector(".farmPic").dataset.sprite === t.dataset.crop), "the Special plants row: five tiles with their pictures, grapes grown (opens), the rest not yet");
    sp[0].click();
    check(await until(() => /Its challenge: harvest 20 crops from level 10/.test(panel().textContent)), "grapes' page: its power and challenge");
    await close();

    // ----- a friend's visit: the gift sign, taken once; the log's line; picks and tricks refused -----
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    me.totals.days = 5;
    rowOf(2).started = FAKE_FARM.now() - 1.1 * honey.grow * 1000; // (the honey bush ripe)
    rowOf(2).problems = [];
    FB.me = alex;
    await Server.farmGet();
    const al = FB.farms[alex.id];
    al.totals.days = 5;
    al.level = 12;
    const pk = await Server.farmPick(sam.id, [2], "req-95-pick");
    check(pk.done.length === 0 && pk.skipped[0].why === "plant", "Alex's pick on the honey bush: refused (\"plant\")");
    let err = "";
    rowOf(2).started = FAKE_FARM.now() - 0.1 * honey.grow * 1000;
    try { await Server.farmTrick(sam.id, 2, "weeds", "req-95-trick"); } catch (e) { err = e.message; }
    check(/Special plants are only their owner's/.test(err), "…a trick: refused (" + err + ")");
    await open();
    farmWin().querySelector('.farmPlace[data-place="friends"]').click();
    const visitBtn = () => farmWin().querySelector('[data-friend="' + sam.id + '"] .farmVisit');
    check(await until(() => visitBtn()), "Alex's Friends: Sam's farm to visit");
    visitBtn().click();
    check(await until(() => /You're visiting/.test(said()) && farmWin().querySelector('.farmMark.gift[data-plot="2"] svg')) && /a gift for you to take/.test(label(2)) && !farmWin().querySelector('.farmMark.gift[data-plot="3"]'), "visiting: the gift sign on Sam's honey bush only (its words say so)");
    const daySeed = FAKE_FARM.daySeed(12);
    const s0 = al.items["seed." + daySeed.id] || 0;
    plotEl(2).click();
    check(await until(() => /A gift from sam's honey bush: 1 .* seed/i.test(said())) && al.items["seed." + daySeed.id] === s0 + 1, "a tap takes its gift: 1 " + daySeed.name.toLowerCase() + " seed (" + said() + ")");
    check(await until(() => !farmWin().querySelector('.farmMark.gift[data-plot="2"]')) && /you've taken its gift/.test(label(2)), "…the sign gone; its words say you've taken it");
    plotEl(2).click();
    await wait(800);
    check(al.items["seed." + daySeed.id] === s0 + 1 && !/A gift from/.test(said()), "a second tap: nothing more (" + said() + ")");
    await close();
    FB.me = sam;
    await open();
    farmWin().querySelector('.farmPlace[data-place="friends"]').click();
    check(await until(() => /took a gift from your honey bush/.test(panel().textContent)), "Sam's log: Alex took a gift from the honey bush");
    await close();

    // ----- the hotbar by your field: special seeds last, marked; an emptied one opens Rare -----
    me.items["seed.veg.potato"] = 3;
    me.items["seed.fruit.grape"] = 1;
    FAKE_FARM.empty(rowOf(0));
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
    const gs = slots().find((b) => b.dataset.item === "seed.fruit.grape");
    const hs = slots().find((b) => b.dataset.item === "seed.flower.honey_bush");
    check(items.slice(-2).join() === "seed.fruit.grape,seed.flower.honey_bush" && gs.querySelector(".worldSlotMark") && hs.querySelector(".worldSlotMark"), "…the special plants' seeds last (grapes, then the honey bush), each with its mark (" + items.join(", ") + ")");
    // (holding grape seeds: grapes have no power on their neighbours: no lavender outline)
    gs.click();
    check(await until(() => g3().drawn.outlineCells.length > 0) && !g3().drawn.outlineCells.some((c) => c.color === "#b892ff"), "holding grape seeds in 3D: the empty plots outlined, none lavender (grapes help none)");
    gs.click();
    // (holding the honey bush's seed, the mouse over empty plot 1: the plots it would help there (2 and 3) in lavender)
    {
      const G = await import("./js/world/features/garden/grow.js");
      const v = worldShown.view;
      const ft = worldShown.footOf(fieldOf());
      const at = (n) => { const sp = G.spotOf(n); const lx = (sp.x / (G.FIELD.width / 2)) * ft.hx; const lz = (sp.z / (G.FIELD.depth / 2)) * ft.hz; return new v.THREE.Vector3(ft.x + lx * Math.cos(ft.r) + lz * Math.sin(ft.r), ft.y0 + (ft.y1 - ft.y0) * (G.FIELD.soil / G.FIELD.height), ft.z - lx * Math.sin(ft.r) + lz * Math.cos(ft.r)); };
      v.controls.target.set(ft.x, ft.y0, ft.z);
      v.camera.position.set(ft.x, ft.y0 + 9, ft.z + 0.01);
      v.controls.update();
      v.camera.updateMatrixWorld();
      hs.click();
      const q = at(0).project(v.camera);
      const r = document.getElementById("worldCanvas").getBoundingClientRect();
      document.getElementById("worldCanvas").dispatchEvent(new PointerEvent("pointermove", { pointerId: 1, clientX: r.left + ((q.x + 1) / 2) * r.width, clientY: r.top + ((1 - q.y) / 2) * r.height, bubbles: true, pointerType: "mouse", isPrimary: true }));
      const lav = () => g3().drawn.outlineCells.filter((c) => c.color === "#b892ff").map((c) => c.plot).sort((a, b) => a - b).join();
      check(await until(() => lav() === "1,2"), "holding the honey bush's seed in 3D over plot 1: the plots it would help there outlined in lavender (" + lav() + ")");
      hs.click();
      check(await until(() => !g3().drawn.outlineCells.length), "…let go: no outlines");
    }
    me.items["seed.fruit.grape"] = 0;
    garden().tick(worldGame, 0.6);
    me.items["seed.fruit.grape"] = 1;
    await open();
    await close();
    for (let i = 0; i < 3; i++) garden().tick(worldGame, 0.6);
    await until(() => slots().some((b) => b.dataset.item === "seed.fruit.grape"));
    me.items["seed.fruit.grape"] = 0; // (run out while it's on the bar: the slot stays, empty)
    S().data.items["seed.fruit.grape"] = 0;
    garden().tick(worldGame, 0.6);
    const empty = slots().find((b) => b.dataset.item === "seed.fruit.grape");
    if (empty) empty.click();
    check(empty && (await until(() => farmWin() && panel() && panel().querySelector('.farmShopTab[data-tab="rare"][aria-pressed="true"]'))), "an emptied grape slot opens the Shop's Rare tab");
    await close();

    // ----- stage S3: marigolds' XP, the clover's luck, the lantern tree's seeds; their level-up cards -----
    {
      me.level = 70;
      for (const id of five) FAKE_FARM.challenge(me, id).done = true;
      for (const n of [0, 1, 2, 3, 4, 5]) FAKE_FARM.empty(rowOf(n));
      for (const id of ["flower.marigold", "flower.clover", "fruit.lantern_tree", "veg.potato"]) me.items["seed." + id] = 2;
      // (marigolds on 6 (beside 4 and 5), the clover on 2 (beside 1 and 4), the lantern tree on 3; then potatoes on 1 and 5)
      await Server.farmAct([5], "plant", "flower.marigold", "req-95-s3a");
      await Server.farmAct([1], "plant", "flower.clover", "req-95-s3b");
      await Server.farmAct([2], "plant", "fruit.lantern_tree", "req-95-s3c");
      await Server.farmAct([0, 4], "plant", "veg.potato", "req-95-s3d");
      check(JSON.stringify(rowOf(4).boosts) === JSON.stringify(["flower.marigold"]) && JSON.stringify(rowOf(0).boosts) === JSON.stringify(["flower.clover"]), "potatoes planted beside marigolds and the clover: each its power");
      const potato = FAKE_FARM.crop("veg.potato");
      for (const n of [0, 2, 4]) (rowOf(n).started = FAKE_FARM.now() - 1.1 * FAKE_FARM.crop(rowOf(n).crop).grow * 1000), (rowOf(n).problems = []);
      await open();
      check(/Marigolds: 20% more XP/.test(label(4)) && /Clover patch: lucky harvests 1\.5 times as often/.test(label(0)), "their words on the plots beside them");
      FB.farmLuck = 0.1; // (lucky only with the clover's × 1.5: about 0.08 without, 0.12 with)
      plotEl(4).click();
      check(await until(() => /Potato on plot 5: \+14\.4 XP from the marigolds/.test(said())) && /\(\+86\.4 XP\)/.test(said()) && !/Lucky/.test(said()), "beside the marigolds: 86.4 XP (\"+14.4 XP from the marigolds\"); the same roll not lucky away from the clover (" + said() + ")");
      const pot0 = me.items["veg.potato"] || 0;
      plotEl(0).click();
      check(await until(() => /Lucky!/.test(said()) && /Luckier beside the clover patch/.test(said())) && me.items["veg.potato"] === pot0 + 40, "beside the clover the same roll is lucky: a double harvest (+40 potatoes), said (" + said() + ")");
      check(/About 1 in 8 harvests is lucky beside the clover patch \(one roll a crop\): Plump 4\.5 in 100/.test((farmWin().querySelector(".farmToast") || {}).textContent || ""), "…its card's odds beside the clover, exact (" + ((farmWin().querySelector(".farmToast") || {}).textContent || "") + ")");
      FB.farmLuck = undefined;
      const daySeed = FAKE_FARM.daySeed(70);
      const s0 = me.items["seed." + daySeed.id] || 0;
      plotEl(2).click();
      check(await until(() => /The lantern tree gave 3 .* seeds too/.test(said())) && me.items["seed." + daySeed.id] === s0 + 3 && /Harvested 20 × Lantern fruit/.test(said()), "the lantern tree's harvest: 20 lantern fruit and 3 " + daySeed.name.toLowerCase() + " seeds (" + said() + ")");
      place("warehouse").click();
      check(await until(() => panel() && /Lantern fruit × 20/.test(panel().textContent) && new RegExp(seedName(daySeed) + " × " + (s0 + 3)).test(panel().textContent)), "…in the warehouse: Lantern fruit × 20, the seeds");
      const farmMod2 = await import("./js/world/features/garden/farm.js");
      farmMod2.levelUp([{ level: 35, gold: "0", gems: "0" }]);
      const lu = () => (farmWin().querySelector(".farmLevelUp") || {}).textContent || "";
      check(/Marigolds: grow 6 kinds of crop from level 35/.test(lu()), "level 35's card: marigolds' challenge");
      farmMod2.levelUp([{ level: 50, gold: "0", gems: "0" }]);
      check(/Clover patch: have 5 lucky harvests from level 50/.test(lu()), "level 50's: the clover's");
      farmMod2.levelUp([{ level: 65, gold: "0", gems: "0" }]);
      check(/Lantern tree: harvest 200 crops from level 65/.test(lu()), "level 65's: the lantern tree's");
      // (3D: each drawn as itself, ripe; a young one its young look (stage 3e1); the clover's sparkles; the lantern tree's glow at night)
      setCrop(5, "flower.marigold", 1.1);
      setCrop(1, "flower.clover", 1.1);
      setCrop(2, "fruit.lantern_tree", 1.1);
      setCrop(3, "fruit.lantern_tree", 0.45);
      await open();
      await close();
      const modelOf = (n) => (g3().list.find((p) => p.id === "p" + n) || {}).model;
      check(await until(() => modelOf(5) === "garden.crop_marigolds" && modelOf(1) === "garden.crop_clover" && modelOf(2) === "garden.crop_lantern_tree", 15000), "in 3D: marigolds, the clover patch and the lantern tree drawn as themselves, ripe");
      check(modelOf(3) === "garden.crop_lantern_tree_leafy" && (g3().list.find((p) => p.id === "p3") || {}).size < 1, "a young lantern tree: its young look (the farm rework's stage 3e1; no lanterns yet), smaller");
      await open();
      check(farmWin().querySelector('.farmPlant[data-plot="3"]').dataset.picture === "fruit.lantern_tree:leafy" && /scale\(0\.\d+\)/.test(farmWin().querySelector('.farmPlant[data-plot="3"]').style.transform), "…in the window too: its young look, smaller");
      // (planting the lantern tree asks first, naming the seeds it gives)
      FAKE_FARM.empty(rowOf(4));
      me.items["seed.fruit.lantern_tree"] = 1;
      FAKE_FARM.empty(rowOf(2));
      FAKE_FARM.empty(rowOf(3));
      await open();
      plotEl(4).click();
      await until(() => farmWin().querySelector('.farmPicker [data-seed="fruit.lantern_tree"]'));
      asked.length = 0;
      farmWin().querySelector('.farmPicker [data-seed="fruit.lantern_tree"]').click();
      check(await until(() => asked.length) && new RegExp("Plant the lantern tree on plot 5\\?\\|Each harvest also gives 3 " + seedName(FAKE_FARM.daySeed(70)).toLowerCase()).test(asked[0]), "planting the lantern tree asks first, naming its seeds (" + asked[0] + ")");
      await until(() => rowOf(4).crop === "fruit.lantern_tree");
      setCrop(2, "fruit.lantern_tree", 1.1);
      setCrop(3, "fruit.lantern_tree", 0.45);
      await close();
      check(g3().drawn.sparkleCount === 0, "at Low quality: no sparkles");
      localStorage.setItem("sunrise-world-quality", "medium");
      await open();
      await close();
      check(await until(() => g3().drawn.sparkleCount === 5 && g3().drawn.sparkleLayers === 1), "at Medium: 5 sparkles over the clover, one layer");
      document.documentElement.classList.add("calmMotion");
      await open();
      await close();
      await wait(300);
      const sp0 = worldShown.view.scene.getObjectByName("garden-sparkles").instanceMatrix.array.slice(0, 16).join();
      await wait(500);
      check(worldShown.view.scene.getObjectByName("garden-sparkles").instanceMatrix.array.slice(0, 16).join() === sp0, "with calm motion: the sparkles steady (still shown)");
      document.documentElement.classList.remove("calmMotion");
      localStorage.setItem("sunrise-world-quality", "low");
      const look0 = Object.assign({}, worldShown.view.look);
      const day = g3().drawn.lanternGlow;
      worldShown.setLook(Object.assign({}, look0, { time: "night" }));
      await open();
      await close();
      check(await until(() => g3().drawn.lanternGlow > day && day !== null), "the lantern tree's lanterns glow more at night (" + day + " by day, " + g3().drawn.lanternGlow + " at night)");
      worldShown.setLook(look0);
      await open();
      await close();
      check(await until(() => g3().drawn.lanternGlow === day), "…their own glow by day again");
    }

    // ----- 3D: the honey bush ripe and between its crops; its bees; the field's budget -----
    setCrop(2, "flower.honey_bush", 1.1);
    await open();
    await close();
    check(await until(() => g3().list.some((p) => p.id === "p2" && p.model === "garden.crop_honey_bush"), 15000) && g3().drawn.mounds.includes("p2"), "in 3D: the ripe honey bush drawn as itself, on the shared mound");
    check(g3().drawn.beeCount === 0, "at Low quality: no bees");
    localStorage.setItem("sunrise-world-quality", "medium");
    await open();
    await close();
    check(await until(() => g3().drawn.beeCount === 3 && g3().drawn.beeLayers === 1), "at Medium: 3 bees about it, one layer for them all");
    document.documentElement.classList.add("calmMotion");
    await open();
    await close();
    await wait(300);
    const pos0 = worldShown.view.scene.getObjectByName("garden-bees").instanceMatrix.array.slice(0, 16).join();
    await wait(500);
    check(worldShown.view.scene.getObjectByName("garden-bees").instanceMatrix.array.slice(0, 16).join() === pos0, "with calm motion: the bees hover still");
    document.documentElement.classList.remove("calmMotion");
    await open(); // (drawn again: the bees told calm motion's off)
    await close();
    await wait(300);
    const pos1 = worldShown.view.scene.getObjectByName("garden-bees").instanceMatrix.array.slice(0, 16).join();
    await wait(400);
    check(worldShown.view.scene.getObjectByName("garden-bees").instanceMatrix.array.slice(0, 16).join() !== pos1, "…and without it they fly round");
    localStorage.setItem("sunrise-world-quality", "low");
    setCrop(2, "flower.honey_bush", 0.4, { cycle: 1 });
    await open();
    await close();
    check(await until(() => g3().list.some((p) => p.id === "p2" && p.model === "garden.crop_honey_bush_bare" && p.size === 1), 15000) && g3().drawn.beeCount === 0, "between its crops: the bush alone, full size, no bees");
    {
      // (the worst case: 22 kinds ripe, the honey bush ripe (its bees at Medium) and grapes, the seed mound and the
      // sprout; the outline shown: against the same view with the field hidden: steps83's allowance)
      localStorage.setItem("sunrise-world-quality", "medium");
      while (me.plots < 24) me.plotRows.push(FAKE_FARM.empty({ plot: me.plots++ }));
      const kinds = FAKE_FARM.rows.crops.filter((c) => c.for_sale).slice(0, 17);
      const specials = five.map((id) => FAKE_FARM.crop(id));
      const now = FAKE_FARM.now();
      me.plotRows.forEach((row, n) => {
        // (17 kinds ripe, all five special plants ripe (bees and sparkles at Medium), the seed mound and the sprout)
        const pick = n < 17 ? [kinds[n], 1.1] : n < 22 ? [specials[n - 17], 1.1] : [kinds[0], n === 22 ? 0.05 : 0.2];
        Object.assign(FAKE_FARM.empty(row), { crop: pick[0].id, started: now - pick[1] * pick[0].grow * 1000, problems: [] });
      });
      await open();
      await close();
      await g3().setting;
      const v = worldShown.view;
      const f2 = worldShown.footOf(fieldOf());
      worldWalk.goTo(f2.x, f2.z + f2.hz + 3, Math.PI);
      v.controls.target.set(f2.x, f2.y0, f2.z);
      v.camera.position.set(f2.x + 3, f2.y0 + 6, f2.z + f2.hz + 7);
      v.controls.update();
      await wait(1500);
      const withIt = v.stats();
      const kept = g3().list;
      worldShown.setHidden(fieldOf(), true);
      await g3().drawn.set([]);
      g3().drawn.bees([]);
      g3().drawn.sparkles([]);
      await wait(1500);
      const without = v.stats();
      worldShown.setHidden(fieldOf(), false);
      await g3().drawn.set(kept);
      const calls = withIt.calls - without.calls;
      const tris = withIt.triangles - without.triangles;
      log("info", "with all five special plants (bees and sparkles): " + calls + " draws and " + tris + " triangles more");
      check(calls <= 35 && tris <= 80000, "the field with all five special plants ripe (the bees, the sparkles): " + calls + " more draw calls (35), " + Math.round(tris / 1000) + "k more triangles (80k)");
      localStorage.setItem("sunrise-world-quality", "low");
    }
    // ----- stage F2 (update 70): grapes' power, said on their card -----
    FB.farmF2Off = false;
    FB.farmPickAllOff = false; // (and update 60 on: the newest server)
    S().rows = await Server.farmRows(); // (the newest rows: grapes' power)
    await open();
    await shopTab("rare");
    check(await until(() => card("fruit.grape") && /10% more farm gold when harvested/.test(card("fruit.grape").textContent)), "update 70: grapes' card: \"10% more farm gold when harvested\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
