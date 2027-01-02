// Sunrise World: the ranch (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5", stage 5a1), on a computer: before
// update 49 nothing new; the Shop's Ranch tab (locked below level 15; the paddock offered with room beside the field,
// asked first); bought: put down beside the field in 3D, saved, Build's (moved, never deleted), put back if gone, whoever
// stands there moved out, a tray animal's home moved (never removed), nobody walks into it; the animals (bought, named
// from the list, the first the favourite, the fifth to the meadow); Field / Ranch; the Ranch view (the paddock's picture
// by its hay, the trough's words, Feed, the cards, Collect, Collect all, Pet, Name, Favourite, Swap; 44 px; never
// "hungry"); the trough running out and filled (hearts in 3D); a grass harvest's "Put it in the trough"; the warehouse
// (goods sold, grass never), the Crop book's Ranch row and keepsake; level 15's and 17's cards; the hotbar (grass seeds,
// never goods); a resent request; a friend's ranch (Pet only); 3D: the herd, a tap collects then pets, calm motion still,
// the ranch's draw calls.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const R = () => garden().ranch;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70; its own checks after them)
    const asked = [];
    let answer = true;
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), answer);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    localStorage.removeItem("sunrise-world-hotbar");
    // (Alex: a friend with a ranch of their own)
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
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
    const heads = (box) => [...(box || panel()).querySelectorAll("h4")].map((h) => h.textContent);
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => panel().querySelector('.farmShopTab[data-tab="' + k + '"][aria-pressed="true"]')); // (drawn again: found again)
    };
    const tabs = () => [...farmWin().querySelectorAll(".farmBedTab")];
    const ranchTab = () => tabs().find((b) => b.dataset.view === "ranch");
    const showRanch = async () => {
      await open();
      if (!(await until(() => ranchTab()))) return false;
      ranchTab().click();
      return until(() => view() && !view().hidden && view().childElementCount);
    };
    const cards = () => [...view().querySelectorAll(".farmAnimalCard")];
    const U = 60000;
    const sec = () => Math.floor(FAKE_FARM.now() / 1000);

    // ----- before update 49: nothing new -----
    FB.farmRanchOff = true;
    check(await open(), "the farm opens (before update 49)");
    const me = FB.farms[sam.id];
    me.level = 15;
    me.wallet.gold = 9000000;
    await open();
    await shopTab("seeds");
    check(await until(() => panel().querySelector('.farmShopTab[data-tab="items"]')) && !panel().querySelector('.farmShopTab[data-tab="ranch"]') && !S().rows.crops.some((c) => c.special === "feed") && !tabs().length, "before update 49: no Ranch tab, no grass, no Ranch view");

    // ----- update 49: the Shop's Ranch tab -----
    FB.farmRanchOff = false;
    S().rows = await Server.farmRows();
    me.level = 14;
    await open();
    check(await shopTab("ranch"), "update 49: the Shop's Ranch tab");
    const padRow = () => panel().querySelector('.farmRowItem[data-item="paddock"]');
    const animalRow = (k) => panel().querySelector('.farmRowItem[data-item="animal.' + k + '"]');
    check(await until(() => padRow()) && padRow().classList.contains("locked") && /From level 15/.test(padRow().textContent) && /chickens and ducks/.test(padRow().textContent) && animalRow("chicken") && /From level 15/.test(animalRow("chicken").textContent) && !heads().includes("Grass"), "level 14: the paddock and the chicken locked (from level 15); no grass seeds");
    // (the draw calls round the field before the paddock: the same camera after)
    me.level = 15;
    await close();
    const v = worldShown.view;
    check(await until(() => worldShown.entries.some((e) => e && e.a === "garden.farm_field" && e.ref === "f"), 20000), "your field beside the cottage");
    // (the field's straw and soil drawn too: they're the field's draw calls, never counted as the paddock's)
    check(await until(() => garden().drawn && garden().drawn.list.some((p) => p.id === "s23") && garden().drawn.setting, 20000) && (await garden().drawn.setting) === true, "…its plots drawn");
    const fieldEntry = worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    const ff = worldShown.footOf(fieldEntry);
    const aim = () => {
      v.controls.target.set(ff.x, ff.y0, ff.z);
      v.camera.position.set(ff.x + 2, ff.y0 + 30, ff.z + 6);
      v.controls.update();
    };
    document.documentElement.classList.add("calmMotion");
    worldWalk.avatar().root.visible = false; // (you hidden for both: only the ranch differs)
    aim();
    await wait(1500);
    const before = v.stats();
    worldWalk.avatar().root.visible = true;
    document.documentElement.classList.remove("calmMotion");
    await open();
    await shopTab("ranch");
    const buyPad = () => padRow() && padRow().querySelector(".farmBuyPaddock");
    check(await until(() => buyPad() && !buyPad().disabled, 20000), "level 15, room found beside the field: Buy it (" + (padRow() ? padRow().textContent : "") + ")");
    check(animalRow("chicken").querySelector(".farmBuyAnimal").disabled && /Get the paddock first/.test(animalRow("chicken").textContent) && /24 eggs a day/.test(animalRow("chicken").textContent), "…the chicken waits for the paddock; what it lays said");
    asked.length = 0;
    buyPad().click();
    check(await until(() => me.ranch) && /^Buy the paddock for 720,000 farm gold\?\|It goes beside your field, with 30 grass/.test(asked[0] || ""), "bought, asked first (" + asked[0] + ")");
    check(await until(() => R().entry, 20000), "…put down on your island");
    let pf = worldShown.footOf(R().entry);
    check(Math.hypot(pf.x - ff.x, pf.z - ff.z) < 15, "…beside the field (" + Math.hypot(pf.x - ff.x, pf.z - ff.z).toFixed(1) + " m from it)");
    check(await until(() => (FB.chunks || []).some((c) => c.world === worldGame.world.id && (c.data.objects || []).some((o) => o.a === "garden.farm_paddock_big" && o.ref === "r" && o.w === 9.6)), 8000), "…saved with your island (ref r): the big one (9.6 m: the farm rework's stage 2c2, room for it here)");
    check(await until(() => R().size === "big" && me.ranch.big === true && (FB.calls || []).some((c) => c[0] === "farmPaddockSize" && c[1] === true), 8000), "…the farm told it's the big one (update 90), drawn big (" + R().size + ")");
    // (the farm rework, stage 2c2: a paddock from before (today's size) grows where it stands when the big one fits there)
    {
      const sh = worldShown;
      const big = R().entry;
      const at = { x: big.x, z: big.z, r: big.r || 0 };
      sh.remove(big);
      sh.add({ a: "garden.farm_paddock", x: at.x, z: at.z, r: at.r, w: 4.8, ref: "r" });
      sh.finishChange();
      me.ranch.big = false;
      check(await until(() => R().entry && R().entry.a === "garden.farm_paddock"), "a paddock from before: today's size");
      R().ensure();
      check(await until(() => R().entry && R().entry.a === "garden.farm_paddock_big" && Math.abs(R().entry.x - at.x) < 1e-6 && Math.abs(R().entry.z - at.z) < 1e-6, 10000) && await until(() => me.ranch.big === true), "…grown where it stands: the big one, the same middle (" + JSON.stringify(R().entry && [R().entry.a, R().entry.x, R().entry.z]) + "), the farm told");
      // (where it stands the big one doesn't fit (a bench put down beside it): asked before it's moved)
      const now = R().entry;
      await sh.ensure("garden.bench");
      sh.remove(now);
      sh.add({ a: "garden.farm_paddock", x: at.x, z: at.z, r: at.r, w: 4.8, ref: "r" });
      sh.add({ a: "garden.bench", x: at.x + Math.cos(at.r) * 3.6, z: at.z - Math.sin(at.r) * 3.6, r: at.r });
      sh.finishChange();
      check((sh.entries || []).some((e) => e.a === "garden.bench"), "…a bench put down beside it");
      for (const k of Object.keys(localStorage)) if (k.startsWith("sunrise-paddock-keep") || k.startsWith("sunrise-paddock-noroom")) localStorage.removeItem(k); // (the final review: kept for the island)
      R().ensure();
      check(await until(() => R().bigger === "offer", 10000), "…no room where it stands (a bench beside it): it fits elsewhere, so it's offered, not moved (" + R().bigger + ")");
      check(R().entry.a === "garden.farm_paddock" && Math.abs(R().entry.x - at.x) < 1e-6, "…nothing moved without asking");
      check(await showRanch(), "the Ranch view");
      const ask = () => farmWin().querySelector(".farmPaddockBigger");
      check(await until(() => ask()) && /twice as big beside your field: move it there\?/.test(ask().textContent) && ask().querySelector(".farmPaddockMove") && ask().querySelector(".farmPaddockKeep"), "the Ranch view asks: \"" + (ask() ? ask().querySelector("p").textContent : "") + "\"");
      ask().querySelector(".farmPaddockKeep").click();
      check(await until(() => !ask() && farmWin().querySelector(".farmPaddockAsk")) && Object.keys(localStorage).some((k) => k.startsWith("sunrise-paddock-keep:") && localStorage.getItem(k) === "1") && R().entry.a === "garden.farm_paddock", "Keep it here: kept on this device, the paddock where it was; Make it twice as big offered");
      farmWin().querySelector(".farmPaddockAsk").click();
      check(await until(() => ask(), 10000), "Make it twice as big: asked again");
      ask().querySelector(".farmPaddockMove").click();
      check(await until(() => R().entry && R().entry.a === "garden.farm_paddock_big" && (Math.abs(R().entry.x - at.x) > 0.5 || Math.abs(R().entry.z - at.z) > 0.5), 10000) && (sh.entries || []).some((e) => e.a === "garden.bench") && (sh.entries || []).filter((e) => /^garden\.farm_paddock(_big)?$/.test(e.a) && e.ref === "r").length === 1, "Move it: the big one beside the field, somewhere else; the bench kept; one paddock");
      await shopTab("ranch");
    }
    check(garden().isFarmBed(R().entry), "Build: it's your farm's (moved and turned, never copied or deleted)");
    check(await until(() => heads().includes("Grass") && panel().querySelector(".farmGrassItem") && panel().querySelector(".farmBaleItem")), "the Ranch tab now: grass seeds and a bale");
    {
      // (at the ground, inside each side: not free (its collision from the ground to above a jump)); stage 2c2: where it
      // is now (moved to make it bigger above)
      pf = worldShown.footOf(R().entry);
      await until(() => !worldWalk.free(pf.x, pf.z), 5000);
      const inside = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const lu = a * (pf.hx - 0.3), lv = b * (pf.hz - 0.3); return { x: pf.x + lu * Math.cos(pf.r) + lv * Math.sin(pf.r), z: pf.z - lu * Math.sin(pf.r) + lv * Math.cos(pf.r) }; });
      check(!worldWalk.free(pf.x, pf.z) && inside.every((p) => !worldWalk.free(p.x, p.z)), "nobody walks into it, from any side");
    }
    {
      // (gone (another device, an old save): put back; someone standing there moved out; a tray animal's home moved, not removed)
      await close();
      const at = { x: R().entry.x, z: R().entry.z };
      worldShown.remove(R().entry);
      worldShown.finishChange();
      await worldShown.ensure("animal.sheep");
      check(worldShown.add({ a: "animal.sheep", x: at.x, z: at.z, r: 0, w: 1 }), "(a sheep's home where the paddock was)");
      worldShown.finishChange();
      worldWalk.goTo(pf.x, pf.z, 0);
      await worldGame.ask("build").enter();
      await worldGame.ask("build").leave();
      check(await until(() => R().entry, 20000), "gone: put back beside the field");
      pf = worldShown.footOf(R().entry);
      const into = (x, z) => { const dx = x - pf.x, dz = z - pf.z; return { u: Math.abs(dx * Math.cos(pf.r) - dz * Math.sin(pf.r)), v: Math.abs(dx * Math.sin(pf.r) + dz * Math.cos(pf.r)) }; };
      const you = worldWalk.spot();
      const yu = into(you.x, you.z);
      check(yu.u > pf.hx || yu.v > pf.hz, "…you were standing there: moved out (" + yu.u.toFixed(1) + ", " + yu.v.toFixed(1) + ")");
      const sheep = worldShown.entries.find((e) => e.a === "animal.sheep");
      const sf = sheep && worldShown.footOf(sheep);
      const su = sf && into(sf.x, sf.z);
      check(sheep && (su.u > pf.hx || su.v > pf.hz), "…the sheep's home moved clear of it, never removed");
      if (sheep) (worldShown.remove(sheep), worldShown.finishChange());
    }

    // ----- the animals; Field / Ranch -----
    await open();
    await shopTab("ranch");
    animalRow("chicken").querySelector(".farmBuyAnimal").click();
    check(await until(() => me.ranch.animals.length === 1) && me.ranch.animals[0].favourite && await until(() => /^\w+ the chicken is yours, in the paddock: grown in 3 days\.$/.test(said())), "a chicken bought: the first is the favourite (\"" + said() + "\")");
    check(!animalRow("duck") || animalRow("duck").classList.contains("locked"), "the duck from level 17");
    me.level = 17;
    for (const k of ["duck", "chicken", "chicken"]) await Server.farmBuyAnimal(k, null);
    await open();
    await shopTab("ranch");
    check(/4 of 4 places taken/.test(panel().textContent) && /it'll live in the meadow/.test(animalRow("duck").querySelector(".farmBuyAnimal").getAttribute("aria-label")), "4 of 4: a new one would live in the meadow (said on its button)");
    animalRow("duck").querySelector(".farmBuyAnimal").click();
    check(await until(() => me.ranch.animals.length === 5) && me.ranch.animals[4].place === "meadow" && await until(() => /the paddock's full, so \w+ lives in the meadow/.test(said())), "the fifth to the meadow (\"" + said() + "\")");
    const names = new Set(me.ranch.animals.map((a) => a.name));
    check(names.size === 5 && [...names].every((n) => S().rows.names.includes(n)), "each a name from the list (" + [...names].join(", ") + ")");
    {
      // (a resent request: answered again, never a second animal)
      const n0 = me.ranch.animals.length;
      const a1 = await Server.farmBuyAnimal("chicken", "req-96-twice");
      const a2 = await Server.farmBuyAnimal("chicken", "req-96-twice");
      check(me.ranch.animals.length === n0 + 1 && a1.animal.id === a2.animal.id, "a resent request: one animal");
      me.ranch.animals.pop();
    }
    // (grown, with goods; the trough full)
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: a.place === "paddock" ? 2 : 0 });
    Object.assign(me.ranch, { trough: 30 * U, settled_at: sec(), trough_out: null });
    check(await showRanch(), "Field / Ranch: the Ranch view (" + tabs().map((t) => t.textContent).join(" / ") + ")");
    check(/Ranch: 8 ready/.test(ranchTab().textContent) && farmWin().querySelector(".farmSlant").hidden && farmWin().querySelector(".farmTools").hidden, "…\"Ranch: 8 ready\"; the field and its tools hidden");
    const pic = () => view().querySelector(".farmPaddockPic");
    check(pic() && /farm_paddock_big_(full|half)\.webp/.test(pic().src), "the paddock's picture with its hay (" + (pic() ? pic().dataset.hay : "") + ")");
    check(/^Grass for about (\d+ (hours|days)|a day)\.$/.test(view().querySelector(".farmTroughWords").textContent), "the trough's words (" + view().querySelector(".farmTroughWords").textContent + ")");
    check(cards().length === 5 && heads(view()).includes("In the paddock: 4 of 4") && heads(view()).includes("In the meadow: 1"), "a card for each: 4 in the paddock, 1 in the meadow");
    const first = cards()[0];
    check(first.classList.contains("favourite") && first.querySelector(".farmStar svg") && /, the favourite: 2 eggs ready/.test(first.getAttribute("aria-label")), "the favourite first, its star; its name for a screen reader (" + first.getAttribute("aria-label") + ")");
    check(/Collect all \(8\)/.test(view().textContent) && cards().slice(0, 4).every((c) => c.querySelector(".farmCollect")), "Collect all (8); each card's Collect");
    check([...view().querySelectorAll("button")].every((b) => b.getBoundingClientRect().height >= 43.5), "every button at least 44 px tall");
    check(!/hungry/i.test(farmWin().textContent), "never \"hungry\"");
    const meadowCard = cards()[4];
    check(meadowCard.querySelector(".farmSwapIn") && !meadowCard.querySelector(".farmSwap"), "the meadow's card: Swap in (stage 5a2: who goes out chosen from a list)");
    // (Collect: its eggs, the first a keepsake; focus kept in the view)
    const eggs0 = me.items["goods.egg"] || 0;
    FB.farmGiantRoll = 1; // (never a giant here (the final review): steps98 checks giants with the roll fixed)
    first.querySelector(".farmCollect").click();
    check(await until(() => (me.items["goods.egg"] || 0) === eggs0 + 2) && await until(() => /^Collected: 2 eggs from \w+\. They're in your warehouse\. Your first egg: kept on the Crop book's shelf\.$/.test(said())), "Collect: 2 eggs (\"" + said() + "\")");
    delete FB.farmGiantRoll;
    check(view().contains(document.activeElement), "…focus stays in the Ranch view");
    view().querySelector(".farmCollectAll").click();
    check(await until(() => me.ranch.animals.every((a) => !a.goods)) && /^Collected: /.test(said()) && !/Your first egg/.test(said()), "Collect all: the rest (\"" + said() + "\")");
    // (Pet; Name from the list; Favourite)
    cards()[1].querySelector(".farmPet").click();
    check(/ is happy to see you\.$/.test(said()), "Pet: \"" + said() + "\"");
    const id1 = Number(cards()[1].dataset.rcard);
    cards()[1].querySelector(".farmNameIt").click();
    const choices = () => [...view().querySelectorAll('[data-rcard="' + id1 + '"] .farmNameChoice')].map((b) => b.textContent);
    check(await until(() => choices().length === 4) && document.activeElement.classList.contains("farmNameChoice"), "Name: four names from the list, focus on the first (" + choices().join(", ") + ")");
    const page1 = choices().join();
    view().querySelector('[data-rcard="' + id1 + '"] .farmNameMore').click();
    check(await until(() => choices().length && choices().join() !== page1), "More names: four others (" + choices().join(", ") + ")");
    const pick = choices()[0];
    view().querySelector('[data-rcard="' + id1 + '"] .farmNameChoice').click();
    check(await until(() => me.ranch.animals.find((a) => a.id === id1).name === pick) && new RegExp(" is called " + pick + " now\\.$").test(said()), "a name chosen: \"" + said() + "\"");
    view().querySelector('[data-rcard="' + id1 + '"] .farmFavourite').click();
    check(await until(() => me.ranch.animals.find((a) => a.id === id1).favourite && me.ranch.animals.filter((a) => a.favourite).length === 1), "Favourite: one favourite, now " + pick);
    // (Swap: the meadow's one in, the other out)
    const inId = me.ranch.animals.find((a) => a.place === "meadow").id;
    view().querySelector('[data-rcard="' + inId + '"] .farmSwapIn').click();
    await until(() => view().querySelector('[data-rcard="' + inId + '"] .farmSwapPick .farmSwap'));
    const outBtn = view().querySelector('[data-rcard="' + inId + '"] .farmSwapPick .farmSwap');
    const outName = outBtn.textContent.replace(/ \(\w+\)$/, ""); // (stage 5a2: "Daisy (chicken)")
    outBtn.click();
    check(await until(() => me.ranch.animals.find((a) => a.id === inId).place === "paddock" && me.ranch.animals.find((a) => a.name === outName).place === "meadow"), "Swap: " + outName + " to the meadow (\"" + said() + "\")");

    {
      // (the window's timer draws the view again when what it shows changes: focus stays on the button you're on)
      const id = Number(cards()[1].dataset.rcard);
      const pet = () => view().querySelector('[data-rkey="pet:' + id + '"]');
      const status = () => view().querySelector('[data-rcard="' + id + '"] .farmAnimalStatus').textContent;
      pet().focus();
      const was = status();
      const row = S().data.ranch.animals.find((a) => a.id === id);
      row.goods = Number(row.goods) + 3;
      check(await until(() => status() !== was, 20000) && document.activeElement === pet(), "the timer's redraw (\"" + was + "\" to \"" + status() + "\"): focus stays on Pet");
    }

    // ----- the trough: run out, then fed (the fill moment in 3D) -----
    Object.assign(me.ranch, { trough: 0, settled_at: sec(), trough_out: sec() - 86400 });
    me.items["veg.grass"] = 0;
    await showRanch();
    check(view().querySelector(".farmTroughWords").textContent === "Trough empty: grow grass to fill it." && /^The trough ran out on \w+day\.$/.test(view().querySelector(".farmTroughOut").textContent) && pic().dataset.hay === "none", "empty: \"" + view().querySelector(".farmTroughWords").textContent + "\" (" + view().querySelector(".farmTroughOut").textContent + "); no hay");
    check(view().querySelector(".farmFeed").disabled && /grow grass on your field/.test(view().querySelector(".farmFeed").getAttribute("aria-label")), "Feed waits for grass");
    me.items["veg.grass"] = 12;
    await showRanch();
    view().querySelector(".farmFeed").click();
    check(await until(() => Math.abs(me.ranch.trough - 12 * U) < 17 * 60) && await until(() => said() === "12 grass in the trough.") && !view().querySelector(".farmTroughOut"), "Feed 12 grass: in the trough; when it ran out no longer said");
    check(await until(() => R().hearts > 0), "…the fill moment in 3D: hearts");
    view().querySelector(".farmToBale").click();
    check(await until(() => panel() && !panel().hidden && panel().querySelector(".farmBaleItem")), "A bale in the Shop: the Ranch tab");
    panel().querySelector(".farmBuyBale").click();
    check(await until(() => me.ranch.trough > 20 * U), "a bale: 12 grass more");

    // ----- grass on the field: Put it in the trough -----
    me.items["seed.veg.grass"] = 1;
    const free = me.plotRows.find((r) => r.plot < 24 && !r.crop).plot;
    await Server.farmAct([free], "plant", "veg.grass", null);
    const grass = FAKE_FARM.crop("veg.grass");
    Object.assign(me.plotRows.find((r) => r.plot === free), { started: FAKE_FARM.now() - 1.05 * grass.grow * 1000, problems: [] });
    await open();
    farmWin().querySelector('[data-tool="harvestAll"]').click();
    const card = () => farmWin().querySelector(".farmTroughCard");
    check(await until(() => card()) && /\d+ grass in your warehouse/.test(card().textContent), "a grass harvest: \"" + (card() ? card().textContent : "") + "\"");
    const t0 = me.ranch.trough;
    card().querySelector(".farmTroughPut").click();
    check(await until(() => me.ranch.trough > t0 && !card()), "Put it in the trough: done, the card gone");

    // ----- the warehouse, the Crop book, the cards -----
    me.items["goods.egg"] = 5;
    me.items["veg.grass"] = 3;
    me.items["veg.potato"] = 2;
    await open();
    place("warehouse").click();
    const eggRow = () => panel().querySelector('.farmRowItem[data-item="goods.egg"]');
    check(await until(() => eggRow()) && /Eggs × 5/.test(eggRow().textContent) && eggRow().querySelector(".farmPic"), "the warehouse: eggs, with a picture");
    const grassLine = panel().querySelector(".farmGrass");
    check(grassLine && /Grass: 3 \(for your paddock's trough; never sold\)/.test(grassLine.textContent) && !grassLine.querySelector(".farmSellOne"), "grass shown, never sold");
    // (stage F1: Sell all: crops only, asked first; the eggs on their own row)
    me.items["veg.radish"] = 4;
    await open();
    place("warehouse").click();
    await until(() => panel().querySelector(".farmSellAll"));
    const gold0 = me.wallet.gold;
    panel().querySelector(".farmSellAll").click();
    check(await until(() => !me.items["veg.radish"] && !me.items["veg.potato"]) && me.items["goods.egg"] === 5 && me.items["veg.grass"] === 3 && me.wallet.gold > gold0, "Sell all crops (asked first): the crops only, the eggs and the grass kept");
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookShelf")) && /Your first egg/.test(panel().querySelector(".farmBookShelf").textContent) && heads().includes("Ranch") && /Eggs × \d+/.test(panel().querySelector('.farmBookTile[data-crop="goods.egg"]').textContent), "the Crop book: the Ranch row and the first egg's keepsake");
    const farmMod = await import("./js/world/features/garden/farm.js");
    farmMod.levelUp([{ level: 15, gold: "0", gems: "0" }]);
    check(/New in the Shop's Ranch tab: the paddock, grass seeds, long grass seeds and chickens\./.test(farmWin().querySelector(".farmLevelUp").textContent) && !/New seeds in the Shop: .*Grass/.test(farmWin().querySelector(".farmLevelUp").textContent), "level 15's card: the paddock, grass seeds, long grass seeds (stage 5b1) and chickens");
    farmMod.levelUp([{ level: 17, gold: "0", gems: "0" }]);
    check(/New in the Shop's Ranch tab: ducks\./.test(farmWin().querySelector(".farmLevelUp").textContent), "level 17's card: ducks");

    // ----- a friend's ranch: Pet only -----
    FB.farms[alex.id].ranch = { paddock: FAKE_FARM.now(), trough: 30 * U, settled_at: sec(), trough_out: null, animals: [{ id: 1, kind: "chicken", name: "Lark", favourite: true, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 2 }] };
    place("friends").click();
    const row = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    await until(() => row());
    row().querySelector(".farmVisit").click();
    check(await until(() => /Alex's farm/.test(farmWin().querySelector(".farmTitle").textContent) && ranchTab()), "Alex's farm: their Ranch");
    ranchTab().click();
    check(await until(() => view() && !view().hidden && cards().length === 1) && !view().querySelector(".farmCollect, .farmFeed, .farmNameIt, .farmCollectAll") && cards()[0].querySelector(".farmPet") && /^Alex's trough: grass for/.test(view().querySelector(".farmTroughWords").textContent), "a friend's ranch: Pet only (" + view().querySelector(".farmTroughWords").textContent + ")");
    farmWin().querySelector(".farmBack").click();
    await until(() => !/Alex's/.test(farmWin().querySelector(".farmTitle").textContent));

    // ----- the hotbar: grass seeds, never goods -----
    me.items["seed.veg.grass"] = 2;
    me.items["goods.egg"] = 2;
    await open(); // (read again: the seeds and eggs given)
    await close();
    const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const lx = a * (ff.hx + 1), lz = b * (ff.hz + 1); return { x: ff.x + lx * Math.cos(ff.r) + lz * Math.sin(ff.r), z: ff.z - lx * Math.sin(ff.r) + lz * Math.cos(ff.r) }; });
    sides.find((p) => worldWalk.goTo(p.x, p.z, 0));
    for (let i = 0; i < 3; i++) garden().tick(worldGame, 0.6);
    const slots = () => [...document.querySelectorAll("#worldHotbar .worldSlot")].map((b) => b.dataset.item);
    check(await until(() => garden().planting.near && slots().includes("seed.veg.grass")) && !slots().some((s) => /goods/.test(s)), "the hotbar by the field: grass seeds, never goods (" + slots().join(", ") + ")");

    // ----- 3D: the herd, calm motion, a tap collects then pets, the draw calls -----
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, progress: 0, goods: a.place === "paddock" ? 1 : 0 });
    await open();
    await close();
    check(await until(() => R().animals.length === 4, 15000) && R().layers >= 2, "the herd in 3D: the paddock's 4 (" + R().layers + " layers)");
    check(await until(() => R().animals.every((a) => a.goods === 1)), "…each with its egg shown");
    const pos = () => R().animals.map((a) => a.u.toFixed(3) + "," + a.v.toFixed(3)).join("|");
    const p0 = pos();
    for (let i = 0; i < 20; i++) garden().tick(worldGame, 0.1);
    const moved = pos() !== p0;
    document.documentElement.classList.add("calmMotion");
    const p1 = pos();
    for (let i = 0; i < 20; i++) garden().tick(worldGame, 0.1);
    check(moved && pos() === p1, "they wander; with calm motion they stay still");
    {
      // (a tap on one: its egg collected, then a pet (hearts: none with calm motion))
      pf = worldShown.footOf(R().entry);
      const a = R().animals.find((x) => x.kind === "chicken");
      const x = pf.x + a.u * Math.cos(pf.r) + a.v * Math.sin(pf.r);
      const z = pf.z - a.u * Math.sin(pf.r) + a.v * Math.cos(pf.r);
      v.controls.target.set(x, pf.y0, z);
      v.camera.position.set(x + 1.5, pf.y0 + 2.5, z + 2);
      v.controls.update();
      v.camera.updateMatrixWorld();
      const q = new v.THREE.Vector3(x, pf.y0 + 0.2, z).project(v.camera);
      const r = document.getElementById("worldCanvas").getBoundingClientRect();
      const pt = { clientX: r.left + ((q.x + 1) / 2) * r.width, clientY: r.top + ((1 - q.y) / 2) * r.height };
      const ev = (type) => document.getElementById("worldCanvas").dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 42, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt)));
      const e0 = me.items["goods.egg"] || 0;
      const planted = () => me.plotRows.filter((p) => p.crop).length;
      const n0 = planted();
      ev("pointerdown");
      ev("pointerup");
      check(await until(() => (me.items["goods.egg"] || 0) === e0 + 1, 8000), "a tap on a chicken with an egg: collected");
      await wait(500);
      check(planted() === n0, "…nothing planted by it");
      for (let i = 0; i < 15; i++) garden().tick(worldGame, 0.1);
      const h0 = R().hearts;
      ev("pointerdown");
      ev("pointerup");
      check(await until(() => R().hearts > h0) && (me.items["goods.egg"] || 0) === e0 + 1, "tapped again (nothing to collect): petted, hearts shown (still, with calm motion)");
      // (they wander off; a tap where the chicken is now still finds it: the layers' sphere is the paddock's)
      document.documentElement.classList.remove("calmMotion");
      const from = R().animals.find((x) => x.id === a.id);
      const u0 = from.u, v0 = from.v;
      for (let i = 0; i < 100; i++) garden().tick(worldGame, 0.1);
      document.documentElement.classList.add("calmMotion");
      for (let i = 0; i < 15; i++) garden().tick(worldGame, 0.1); // (the hearts gone)
      const b = R().animals.find((x) => x.id === a.id);
      const x2 = pf.x + b.u * Math.cos(pf.r) + b.v * Math.sin(pf.r);
      const z2 = pf.z - b.u * Math.sin(pf.r) + b.v * Math.cos(pf.r);
      v.controls.target.set(x2, pf.y0, z2);
      v.camera.position.set(x2 + 1.5, pf.y0 + 2.5, z2 + 2);
      v.controls.update();
      v.camera.updateMatrixWorld();
      const q2 = new v.THREE.Vector3(x2, pf.y0 + 0.2, z2).project(v.camera);
      const pt2 = { clientX: r.left + ((q2.x + 1) / 2) * r.width, clientY: r.top + ((1 - q2.y) / 2) * r.height };
      const ev2 = (type) => document.getElementById("worldCanvas").dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 43, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt2)));
      const h1 = R().hearts;
      ev2("pointerdown");
      ev2("pointerup");
      check(Math.hypot(b.u - u0, b.v - v0) > 0.3 && await until(() => R().hearts > h1), "after it wandered " + Math.hypot(b.u - u0, b.v - v0).toFixed(1) + " m: a tap where it is now still pets it");
    }
    {
      // (the ranch's draw calls: the paddock, its hay, the animals and their goods: about 14 at most)
      for (const a of me.ranch.animals) a.goods = a.place === "paddock" ? 1 : 0;
      FAKE_FARM.empty(me.plotRows.find((r) => r.plot === free)); // (the field as it was before: only the ranch differs)
      await open();
      await close();
      await until(() => R().animals.every((a) => a.goods === 1));
      worldWalk.avatar().root.visible = false;
      aim();
      await wait(1500);
      const after = v.stats();
      worldWalk.avatar().root.visible = true;
      const calls = after.calls - before.calls;
      log("info", "the ranch (paddock, hay, 4 animals with goods): " + calls + " draws and " + (after.triangles - before.triangles) + " triangles more");
      check(calls <= 14, "the ranch's draw calls: " + calls + " (14)");
    }
    // ----- stage F2 (update 70): buying needs room in the paddock (asked first); Let go, asked first -----
    FB.farmF2Off = false;
    S().rows = await Server.farmRows(); // (the newest rows: grapes' power)
    me.wallet.gold = 9000000;
    while (me.ranch.animals.filter((a) => a.place === "paddock").length < FAKE_FARM.placesOf(me)) await Server.farmBuyAnimal("chicken", null);
    await open();
    await shopTab("ranch");
    check(await until(() => animalRow("chicken") && animalRow("chicken").querySelector(".farmBuyAnimal").disabled) && /Your paddock's full: let an animal go or buy more room\./.test(animalRow("chicken").textContent) && /your paddock's full$/.test(animalRow("chicken").querySelector(".farmBuyAnimal").getAttribute("aria-label")) && /it's full: to buy another, let an animal go/.test(panel().textContent), "update 70: the paddock full: Buy waits, and says why (let one go or buy more room)");
    const n0 = me.ranch.animals.length;
    const goer = me.ranch.animals.find((a) => a.place === "paddock" && !a.favourite);
    goer.goods = 2;
    const eggsOf = () => (me.items["goods.egg"] || 0) + (me.items["goods.egg~giant"] || 0);
    const eggsGo = eggsOf();
    check(await showRanch(), "the Ranch view");
    const goBtn = () => view().querySelector('[data-rkey="go:' + goer.id + '"]');
    check(await until(() => goBtn()), "each animal has Let go");
    asked.length = 0;
    answer = false;
    goBtn().click();
    check(await until(() => asked.length) && me.ranch.animals.length === n0 && new RegExp("^Let " + goer.name + " the chicken go\\?\\|Its goods are collected first\\. " + goer.name + " leaves your ranch for good").test(asked[0] || ""), "Let go asked first; No keeps it (" + asked[0] + ")");
    answer = true;
    asked.length = 0;
    goBtn().click();
    check(await until(() => me.ranch.animals.length === n0 - 1) && eggsOf() >= eggsGo + 2 && await until(() => new RegExp("^" + goer.name + " the chicken has gone to a new home\\. Its goods are in your warehouse\\.$").test(said())), "let go: its goods collected first, its place free (\"" + said() + "\")");
    await open();
    await shopTab("ranch");
    check(await until(() => animalRow("chicken") && !animalRow("chicken").querySelector(".farmBuyAnimal").disabled), "a place free: Buy open again");
    asked.length = 0;
    animalRow("chicken").querySelector(".farmBuyAnimal").click();
    check(await until(() => me.ranch.animals.length === n0) && /^Buy a chicken for [\d,]+ farm gold\?\|It lives in your paddock, grown in 3 days\.$/.test(asked[0] || "") && await until(() => /is yours, in the paddock/.test(said())), "Buy asked first: into the paddock (" + asked[0] + ")");
    document.documentElement.classList.remove("calmMotion");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
