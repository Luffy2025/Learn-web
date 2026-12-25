// Sunrise World: the big bed and giant crops (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 4d and 4e", stage 4e),
// on a computer: before update 46 nothing new; the Shop's Big bed (locked below level 30; offered with room beside the
// field; asked first), bought: put down beside the field in 3D, saved, never deleted in Build, nobody walks onto it;
// Field / Big bed; giant seeds (one held), only on the big bed's picker (never the field's or the hotbar); planted, drawn
// growing; harvested in the window (its base fruit, the card, See it, the pile in 3D, the keepsake); a tap on a ripe giant
// in 3D harvests it; the Crop book's Giants row; level 30's card.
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
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const heads = () => [...panel().querySelectorAll("h4")].map((h) => h.textContent);
    // (stage S1: the Shop's tabs: the big bed, giant seeds and tricks are in Items)
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => t.getAttribute("aria-pressed") === "true");
    };

    // ----- before update 46: nothing new -----
    FB.farmGiantsOff = true;
    check(await open(), "the farm opens (before update 46)");
    const me = FB.farms[sam.id];
    me.level = 30;
    FAKE_FARM.pay(me, "gold", 9000000, "test");
    await open();
    await shopTab("items");
    check(await until(() => panel() && heads().includes("Land")) && !heads().includes("Big bed"), "before update 46: no Big bed in the Shop's Items");
    await close();

    // ----- update 46: the Shop's big bed -----
    FB.farmGiantsOff = false;
    S().rows = await Server.farmRows();
    me.level = 29;
    await open();
    await shopTab("items");
    const bedRow = () => panel().querySelector('.farmRowItem[data-item="bigbed"]');
    check(await until(() => bedRow()) && bedRow().classList.contains("locked") && /From level 30/.test(bedRow().textContent) && /giant pumpkin \(from level 30\)/.test(bedRow().textContent), "level 29: the Big bed offer, locked, saying the giants it grows");
    me.level = 30;
    await open();
    await shopTab("items");
    const buyBed = () => bedRow() && bedRow().querySelector(".farmBuyBigBed");
    // (the Shop open while room's still being looked for: drawn again once it's found)
    check(await until(() => buyBed() && !buyBed().disabled, 20000), "level 30, room found beside the field: the open Shop's Buy it (" + (bedRow() ? bedRow().textContent : "") + ")");
    asked.length = 0;
    buyBed().click();
    check(await until(() => me.bigbed) && /^Buy the big bed for 3,300,000 farm gold\?/.test(asked[0] || ""), "bought, asked first (" + asked[0] + ")");
    check(await until(() => garden().bigbed.entry, 20000), "…put down on your island");
    const field = worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    const ff = worldShown.footOf(field);
    const bf = worldShown.footOf(garden().bigbed.entry);
    check(Math.hypot(bf.x - ff.x, bf.z - ff.z) < 10, "…beside the field (" + Math.hypot(bf.x - ff.x, bf.z - ff.z).toFixed(1) + " m from it)");
    check(await until(() => (FB.chunks || []).some((c) => c.world === worldGame.world.id && (c.data.objects || []).some((o) => o.a === "garden.farm_bigbed" && o.ref === "b")), 8000), "…saved with your island");
    check(garden().isFarmBed(garden().bigbed.entry), "Build: it's your farm's (moved and turned, never copied or deleted)");
    {
      // (gone (another device, an old save): put back beside the field, back to play from Build)
      worldShown.remove(garden().bigbed.entry);
      worldShown.finishChange();
      await worldGame.ask("build").enter();
      await worldGame.ask("build").leave();
      check(await until(() => garden().bigbed.entry, 20000), "gone: put back beside the field");
    }
    // (at the ground: its middle and near its corner aren't free to walk; it's head high, so a jump (about 0.9 m) never lands on it)
    check(!worldWalk.free(bf.x, bf.z) && !worldWalk.free(bf.x + 1.4, bf.z + 1.4), "nobody walks onto it (its collision from the ground to head height)");

    // ----- Field / Big bed; giant seeds -----
    await open();
    const tabs = () => [...farmWin().querySelectorAll(".farmBedTab")];
    check(await until(() => tabs().length === 2) && tabs()[0].getAttribute("aria-pressed") === "true" && /Big bed: empty/.test(tabs()[1].textContent), "Field / Big bed (\"Big bed: empty\")");
    await shopTab("items");
    const giantRow = (id) => panel().querySelector('.farmGiantItem[data-seed="' + id + '"]');
    check(await until(() => giantRow("veg.giant_pumpkin")) && /a week on the big bed · about \d+ × pumpkin/.test(giantRow("veg.giant_pumpkin").textContent) && /From level 36/.test(giantRow("fruit.giant_watermelon").textContent), "the Shop's Giant seeds: what each gives; the watermelon from level 36");
    giantRow("veg.giant_pumpkin").querySelector(".farmBuyGiant").click();
    check(await until(() => (me.items["seed.veg.giant_pumpkin"] || 0) === 1) && (await until(() => giantRow("veg.giant_pumpkin").querySelector(".farmBuyGiant").disabled && /You have one/.test(giantRow("veg.giant_pumpkin").textContent))), "a giant pumpkin seed bought: one held at a time");
    place("field").click();
    await until(() => plotEl(0));
    const free = me.plotRows.find((r) => r.plot < 24 && !r.crop).plot;
    plotEl(free).click();
    const listed = () => [...farmWin().querySelectorAll(".farmPicker [data-seed]")].map((b) => b.dataset.seed);
    check(await until(() => listed().length) && !listed().includes("veg.giant_pumpkin"), "the field's seed picker: no giant seeds (" + listed().join(", ") + ")");
    farmWin().querySelector(".farmPicker").hidden = true;
    tabs()[1].click();
    check(await until(() => !farmWin().querySelector(".farmBigBed").hidden && farmWin().querySelector(".farmSlant").hidden), "Big bed: its own view");
    farmWin().querySelector(".farmBedPlot").click();
    check(await until(() => listed().length === 1 && listed()[0] === "veg.giant_pumpkin"), "the big bed's picker: giants only");
    farmWin().querySelector('.farmPicker [data-seed="veg.giant_pumpkin"]').click();
    const bedRowData = () => me.plotRows.find((r) => r.plot === 100);
    check(await until(() => bedRowData().crop === "veg.giant_pumpkin"), "the giant pumpkin planted on the big bed");
    check(await until(() => /mound/.test(garden().bigbed.sig)), "…its mound drawn on the big bed in 3D");
    // (three days on: growing, its size and day said, drawn smaller than full)
    const g = FAKE_FARM.crop("veg.giant_pumpkin");
    bedRowData().started = FAKE_FARM.now() - 0.45 * g.grow * 1000;
    bedRowData().problems = [];
    await open();
    tabs()[1].click();
    const words = () => farmWin().querySelector(".farmBedWords").textContent;
    check(await until(() => /Giant pumpkin: \d\.\d m across, ripe \w+/.test(words())), "its words: \"" + words() + "\"");
    check(await until(() => /garden\.crop_giant_pumpkin:0\.\d/.test(garden().bigbed.sig)), "in 3D: the giant pumpkin, smaller than full (" + garden().bigbed.sig.split("|")[1] + ")");
    {
      // (the trowel on a sprouted giant: asked first, saying it's lost; kept)
      farmWin().querySelector('[data-tool="dig"]').click();
      answer = false;
      asked.length = 0;
      farmWin().querySelector(".farmBedPlot").click();
      check(await until(() => asked.length) && /Your giant pumpkin will be lost\./.test(asked[0]) && bedRowData().crop === "veg.giant_pumpkin", "digging it up asks first, saying it's lost (" + asked[0] + ")");
      answer = true;
      farmWin().querySelector('[data-tool="dig"]').click();
    }
    {
      // (a friend: their pick refused ("giant"), their help welcome)
      const alex = addUser("alex", "alex@drawlab.invalid", "password1");
      FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
      me.totals.days = 5;
      FB.me = alex;
      await Server.farmGet();
      FB.farms[alex.id].totals.days = 5;
      bedRowData().problems = [{ at: 0.01, kind: "weeds", fixed: false }];
      const hp = await Server.farmHelp(sam.id, [100], "req-93-help");
      const keep = bedRowData().started;
      bedRowData().started = FAKE_FARM.now() - 1.05 * g.grow * 1000;
      const pk = await Server.farmPick(sam.id, [100], "req-93-pick");
      bedRowData().started = keep;
      FB.me = sam;
      check(hp.done && hp.done.length === 1 && pk.done.length === 0 && pk.skipped[0].why === "giant", "a friend: their help on the giant welcome, their pick refused (giant)");
      bedRowData().problems = [];
    }
    // (a giant seed in the bag never reaches the hotbar)
    me.items["seed.veg.giant_pumpkin"] = 1;
    await close();
    const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { const lx = a * (ff.hx + 1), lz = b * (ff.hz + 1); return { x: ff.x + lx * Math.cos(ff.r) + lz * Math.sin(ff.r), z: ff.z - lx * Math.sin(ff.r) + lz * Math.cos(ff.r) }; });
    sides.find((p) => worldWalk.goTo(p.x, p.z, 0));
    for (let i = 0; i < 3; i++) garden().tick(worldGame, 0.6);
    const slots = () => [...document.querySelectorAll("#worldHotbar .worldSlot")].map((b) => b.dataset.item);
    check(await until(() => garden().planting.near && slots().length) && !slots().includes("seed.veg.giant_pumpkin"), "the hotbar by the field: no giant seeds (" + slots().join(", ") + ")");

    // ----- harvested in the window: its base fruit, the card, See it, the pile, the keepsake -----
    bedRowData().started = FAKE_FARM.now() - 1.05 * g.grow * 1000;
    bedRowData().problems = [];
    const pumpkins0 = me.items["veg.pumpkin"] || 0;
    await open();
    tabs()[1].click();
    check(await until(() => /Big bed: ripe/.test(tabs()[1].textContent)), "Big bed: ripe");
    farmWin().querySelector('[data-tool="harvestAll"]').click();
    check(await until(() => (me.items["veg.pumpkin"] || 0) === pumpkins0 + g.fruit), "Harvest all: the big bed's " + g.fruit + " pumpkins");
    check(await until(() => /A giant pumpkin! \d+ × pumpkin/.test(said())), "…said: \"" + said() + "\"");
    check(await until(() => garden().bigbed.pile === "veg.giant_pumpkin" && /pile_pumpkins/.test(garden().bigbed.sig)), "…the moment: a pile of pumpkins on the big bed in 3D");
    const seeIt = () => farmWin() && farmWin().querySelector(".farmSeeIt");
    check(await until(() => seeIt()), "…See it offered");
    seeIt().click();
    check(await until(() => !farmWin()), "See it: the window closes (the pile's on your island)");
    await open();
    place("book").click();
    check(await until(() => panel().querySelector(".farmBookShelf")) && /Your first giant pumpkin/.test(panel().querySelector(".farmBookShelf").textContent) && heads().includes("Giants"), "the Crop book: the Giants row and its keepsake");
    const farmMod = await import("./js/world/features/garden/farm.js");
    farmMod.levelUp([{ level: 30, gold: "0", gems: "0" }]);
    check(/Giant pumpkin \(for the big bed\)/.test((farmWin().querySelector(".farmLevelUp") || {}).textContent || ""), "level 30's card names the giant pumpkin (for the big bed)");
    await close();

    // ----- a tap on your own ripe giant in 3D harvests it -----
    me.items["seed.veg.giant_pumpkin"] = 1;
    await Server.farmAct([100], "plant", "veg.giant_pumpkin", "req-93-plant2");
    bedRowData().started = FAKE_FARM.now() - 1.05 * g.grow * 1000;
    bedRowData().problems = [];
    await open();
    await close();
    check(await until(() => /garden\.crop_giant_pumpkin:1\b/.test(garden().bigbed.sig)), "ripe: the giant drawn at full size");
    const v = worldShown.view;
    const b2 = worldShown.footOf(garden().bigbed.entry);
    v.controls.target.set(b2.x, b2.y0, b2.z);
    v.camera.position.set(b2.x + 3, b2.y0 + 5, b2.z + 4);
    v.controls.update();
    v.camera.updateMatrixWorld();
    const q = new v.THREE.Vector3(b2.x, b2.y0 + 0.8, b2.z).project(v.camera);
    const r = document.getElementById("worldCanvas").getBoundingClientRect();
    const pt = { clientX: r.left + ((q.x + 1) / 2) * r.width, clientY: r.top + ((1 - q.y) / 2) * r.height };
    const pumpkins1 = me.items["veg.pumpkin"] || 0;
    const ev = (type) => document.getElementById("worldCanvas").dispatchEvent(new PointerEvent(type, Object.assign({ pointerId: 41, bubbles: true, cancelable: true, pointerType: "touch", isPrimary: true, button: 0 }, pt)));
    ev("pointerdown");
    ev("pointerup");
    check(await until(() => (me.items["veg.pumpkin"] || 0) === pumpkins1 + g.fruit, 10000), "a tap on the ripe giant in 3D: harvested (" + g.fruit + " pumpkins)");
    check(await until(() => garden().bigbed.pile === "veg.giant_pumpkin"), "…its pile shown");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
