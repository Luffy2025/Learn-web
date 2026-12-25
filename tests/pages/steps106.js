// Sunrise: the Farm's stage P (picking every plant, and guard berries), from the Dashboard's farm window (no World):
// before update 60 a rare crop is its owner's; after it a friend picks a rare crop (its rare fruit) and a giant (its own
// fruit: giant pumpkins) with Pick all; the Guard tool (shown with berries), its "how many hours?" card (− and +), still
// held after; the owner's guard words; a friend sees only "Guarded" and can't pick it; a giant's harvest in its own
// fruit's words; the warehouse's guard berry line and the giant fruit's ring; the guard berry seed's card.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    const H = 3600000;
    const mk = async (name) => {
      const u = addUser(name, name + "@drawlab.invalid", "password1");
      u.display_name = name[0].toUpperCase() + name.slice(1);
      FB.me = u;
      await Server.farmGet();
      return u;
    };
    const olga = await mk("olga");
    const pete = await mk("pete");
    FB.friendships.push({ requester: olga.id, addressee: pete.id, status: "accepted" });
    const of = FB.farms[olga.id];
    const pf = FB.farms[pete.id];
    for (const f of [of, pf]) Object.assign(f, { level: 40 }), (f.totals.days = 5), (f.wallet.gold = 10000000);
    Object.assign(of.items, { "seed.veg.giant_pumpkin": 1, "seed.veg.potato~rare": 1, "seed.veg.carrot": 2, "fruit.guard_berry": 10 });
    FB.me = olga;
    await Server.farmBuyBigBed(null);
    await Server.farmAct([100], "plant", "veg.giant_pumpkin", null);
    await Server.farmAct([0], "plant", "veg.potato~rare", null);
    FB.farmShift = (FB.farmShift || 0) + 7 * 24 * H + H; // (both ripe)
    for (const p of of.plotRows) if (p.crop) p.problems = [];
    FB.me = pete;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const tool = (k) => farmWin().querySelector('.farmTools [data-tool="' + k + '"]');
    const title = () => farmWin().querySelector(".farmTitle").textContent.trim();
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const visitOlga = async () => {
      await open();
      place("friends").click();
      const row = () => panel().querySelector('.farmFriend[data-friend="' + olga.id + '"]');
      await until(() => row());
      row().querySelector(".farmVisit").click();
      return until(() => title() === "Olga's farm" && plotEl(0));
    };
    const label = (n) => plotEl(n).getAttribute("aria-label") || "";

    // ----- before update 60: a rare crop is its owner's -----
    FB.farmPickAllOff = true;
    check(await visitOlga(), "Olga's farm (before update 60)");
    check(/rare: only its owner picks it/.test(label(0)) && !/you can pick some/.test(label(0)), "before 60: her rare potato, only its owner picks it (" + label(0) + ")");
    // ----- update 60: every plant picked -----
    FB.farmPickAllOff = false;
    check(await visitOlga(), "Olga's farm (update 60)");
    check(/you can pick some/.test(label(0)) && !/only its owner/.test(label(0)), "her rare potato: you can pick some (" + label(0) + ")");
    tool("pickAll").click();
    check(await until(() => /You picked/.test(said())), "Pick all");
    check(/2 × rare potato/.test(said()) && /25 giant pumpkins/.test(said()) && pf.items["veg.potato~rare"] === 2 && pf.items["veg.giant_pumpkin"] === 25, "…picked a rare potato's rare fruit and the giant's own fruit (" + said() + ")");
    // ----- the Guard tool on your own farm -----
    await close();
    FB.me = olga;
    await Server.farmAct([1], "plant", "veg.carrot", null);
    of.plotRows.find((p) => p.plot === 1).problems = [];
    check(await open(), "your farm (Olga)");
    check(tool("guard") && /10/.test(tool("guard").textContent), "the Guard tool, with your 10 berries");
    tool("guard").click();
    check(await until(() => tool("guard").getAttribute("aria-pressed") === "true" && /Holding guard berries/.test(said())), "held: tap one of your crops");
    plotEl(1).click();
    const gcard = () => farmWin().querySelector(".farmGuardCard");
    check(await until(() => gcard() && /how many hours/.test(gcard().textContent) && /4 hours/.test(gcard().querySelector(".farmGuardCount").textContent)), "tapped the carrot: \"how many hours?\", 4 to start");
    gcard().querySelector(".farmGuardMore").click();
    check(/5 hours/.test(gcard().querySelector(".farmGuardCount").textContent) && gcard().querySelector(".farmGuardLess").getAttribute("aria-label") === "An hour less", "+: 5 hours (− and + labelled)");
    gcard().querySelector(".farmGuardGo").click();
    check(await until(() => /Guarded with 5 berries: friends can't pick the carrot for 5 hours once it's ripe\./.test(said())), "Guard: said (" + said() + ")");
    check(of.items["fruit.guard_berry"] === 5 && /Guarded: friends can't pick it for 5 hours once it's ripe/.test(label(1)) && tool("guard").getAttribute("aria-pressed") === "true", "…5 berries left; the plot says so; still holding them for the next crop");
    // (the warehouse's line; the giant fruit's ring; the Shop's seed card)
    place("warehouse").click();
    check(await until(() => panel().querySelector(".farmGuardBerries") && /Guard berries: 5/.test(panel().querySelector(".farmGuardBerries").textContent)), "the warehouse: Guard berries: 5 (what they're for, never sold)");
    // ----- a friend sees only "Guarded" -----
    FB.farmShift += H; // (the carrot ripe)
    await close();
    FB.me = pete;
    check(await visitOlga(), "Pete visits again");
    check(/Guarded: no picking/.test(label(1)) && !/you can pick some/.test(label(1)) && !/\d+ hours|till/.test(label(1).split("Guarded")[1] || ""), "her guarded carrot: only \"Guarded\" (never when it ends) (" + label(1) + ")");
    plotEl(1).click();
    check(await until(() => /guard berries keep friends from picking it/.test(said())), "tapped: nothing picked, said why (" + said() + ")");
    // ----- Olga's giant harvest: its own fruit -----
    await close();
    FB.me = olga;
    await open();
    const views = () => farmWin().querySelector('.farmBedTab[data-view="bed"]');
    if (views()) views().click();
    await until(() => farmWin().querySelector(".farmBedPlot"));
    farmWin().querySelector(".farmBedPlot").click();
    check(await until(() => /A giant pumpkin! 228 giant pumpkins/.test(said())) && of.items["veg.giant_pumpkin"] === 228, "harvested: \"A giant pumpkin! 228 giant pumpkins\" (its own fruit; Pete's 25 picked) (" + said() + ")");
    place("warehouse").click();
    const giantRow = () => panel().querySelector('.farmRowItem[data-item="veg.giant_pumpkin"]');
    check(await until(() => giantRow() && giantRow().classList.contains("giant") && /Giant pumpkin × 228/.test(giantRow().textContent) && /2,600 each/.test(giantRow().textContent)), "the warehouse: Giant pumpkin × 228 at a pumpkin's price, its gold ring");
    place("shop").click();
    await until(() => panel().querySelector('.farmShopTab[data-tab="rare"]'));
    check(!panel().querySelector('.farmSeedCard[data-seed="fruit.guard_berry"]'), "the Shop's Seeds: no guard berries (they're in the Rare tab)");
    panel().querySelector('.farmShopTab[data-tab="rare"]').click();
    const gItem = () => panel().querySelector('.farmGuardItem[data-seed="fruit.guard_berry"]');
    check(await until(() => gItem() && /4 berries a crop, 3 crops/.test(gItem().textContent) && /one seed a day/.test(gItem().textContent) && !/one bush at a time/.test(gItem().textContent) && /never sold/.test(gItem().textContent)), "the Rare tab: guard berries, 4 a crop, one seed a day, never sold");
    gItem().querySelector(".farmBuyGuard").click();
    check(await until(() => /Bought 1 guard berry seed/.test(said())) && of.items["seed.fruit.guard_berry"] === 1, "bought one");
    await until(() => gItem() && gItem().querySelector(".farmBuyGuard") && !gItem().querySelector(".farmBuyGuard").disabled);
    gItem().querySelector(".farmBuyGuard").click();
    check(await until(() => /today's guard berry seed: the next one tomorrow/.test(said())) && of.items["seed.fruit.guard_berry"] === 1, "a second today: refused, said");
    await close();
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
