// Sunrise World: the farm's Testing place (docs/design/GARDEN_FARM_PRD.md, "Stage M"), on a computer: never for a player
// (nor for a tester before update 53); for test1 beside the Crop book: set your level; give yourself farm gold, an item
// and a decoration; bring the merchant and send it away; move time on until every crop is ripe; the Sunrise coins place
// saying a tester's farm can't exchange; the server refusing a player.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    const tess = addUser("test1", "test1@drawlab.invalid", "password1");
    FB.me = tess;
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
    const row = (k) => panel().querySelector('.farmTesterRow[data-item="' + k + '"]');
    const go = (k, n = 0) => row(k).querySelectorAll(".farmTesterGo")[n];
    const testing = async () => {
      place("testing").click();
      return until(() => panel() && row("level"));
    };

    // ----- before update 53: no Testing place, even for test1 -----
    FB.farmClockOff = true;
    check(await open(), "the farm opens");
    check(!place("testing") && place("book"), "before update 53: no Testing place");
    // ----- update 53: test1 has it, beside the Crop book -----
    FB.farmClockOff = false;
    await open();
    const places = [...farmWin().querySelectorAll(".farmPlace")].map((b) => b.dataset.place);
    check(places.indexOf("testing") === places.indexOf("book") + 1 && place("testing").getAttribute("aria-label") === "Admin" && place("testing").querySelector("svg"), "test1: the Testing place (its word Admin, stage A) right after the Crop book, its picture and word");
    const me = FB.farms[tess.id];
    // (set your level)
    await testing();
    const level = /** @type {HTMLInputElement} */ (row("level").querySelector("input"));
    level.value = "30";
    go("level").click();
    check(await until(() => me.level === 30 && /You're level 30 now\./.test(said())) && me.xp === FAKE_FARM.level(30).total, "set your level to 30: its XP");
    // (give yourself farm gold, then an item)
    const g0 = me.wallet.gold;
    await until(() => row("money"));
    /** @type {HTMLInputElement} */ (row("money").querySelector("input")).value = "5000";
    go("money").click();
    check(await until(() => me.wallet.gold === g0 + 5000 && /Given: 5,000 farm gold\./.test(said())), "give yourself 5,000 farm gold");
    await until(() => row("item"));
    const sel = /** @type {HTMLSelectElement} */ (row("item").querySelector("select"));
    sel.value = "seed.veg.potato";
    /** @type {HTMLInputElement} */ (row("item").querySelector("input")).value = "7";
    const p0 = me.items["seed.veg.potato"] || 0;
    go("item").click();
    check(await until(() => (me.items["seed.veg.potato"] || 0) === p0 + 7), "give yourself 7 potato seeds (chosen from the list)");
    // (with the paddock: a decoration; the merchant here and away)
    me.wallet.gold = 5000000;
    await Server.farmBuyPaddock(null);
    await open();
    await testing();
    check(await until(() => row("deco") && row("merchant")), "with the paddock: a decoration and the merchant's tools");
    /** @type {HTMLSelectElement} */ (row("deco").querySelector("select")).value = "bench";
    go("deco").click();
    check(await until(() => (me.decos || []).includes("bench") && /Bench is in your paddock\./.test(said())), "give yourself the bench: in your paddock");
    await until(() => row("merchant"));
    go("merchant", 1).click();
    check(await until(() => S().data.merchant && !S().data.merchant.here && /The merchant has gone\./.test(said())), "send the merchant away");
    await until(() => row("merchant"));
    go("merchant", 0).click();
    check(await until(() => S().data.merchant && S().data.merchant.here && /The merchant is here now\./.test(said())), "bring it now");
    // (move time on until every crop's ripe)
    await Server.farmAct([0], "plant", "veg.potato", null);
    await open();
    await testing();
    await until(() => row("time"));
    go("time", 3).click();
    const p = () => me.plotRows.find((r) => r.plot === 0);
    check(await until(() => /every crop is ripe/.test(said())) && FAKE_FARM.G.progressAt(p(), FAKE_FARM.rows.crops.find((c) => c.id === "veg.potato"), FAKE_FARM.now()) >= 1, "move time on until every crop is ripe (" + said() + ")");
    // (update 54: grow every plant now, nothing else moved)
    await Server.farmAct([1], "plant", "veg.potato", null);
    const mFrom = me.merchant && me.merchant.from;
    await open();
    await testing();
    await until(() => row("grow"));
    go("grow").click();
    const p1 = () => me.plotRows.find((r) => r.plot === 1);
    check(await until(() => /Grown: 1 plant is ready now\./.test(said())) && FAKE_FARM.G.progressAt(p1(), FAKE_FARM.rows.crops.find((c) => c.id === "veg.potato"), FAKE_FARM.now()) >= 1 && (me.merchant && me.merchant.from) === mFrom, "grow every plant now: the new potato ripe, the merchant's time left as it was (" + said() + ")");
    await until(() => row("grow"));
    go("grow").click();
    check(await until(() => /Every plant is ready already\./.test(said())), "and again: every plant is ready already");
    // (a tester's farm can't exchange)
    place("coins").click();
    check(await until(() => /Testers' farms can't change gold into Sunrise coins/.test(panel().textContent)) && !panel().querySelector(".farmExchange"), "the Sunrise coins place: a tester's farm can't exchange");
    // ----- a player: no Testing place, the server refuses -----
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    await close();
    FB.me = sam;
    await afterLogIn(); await wait(300);
    check(!(await Server.farmIsTester()) && /That's for the farm's testers only\./.test(await Server.farmTester("level", { n: 30 }, null).then(() => "", (e) => e.message)), "a player: not a tester, the server refuses");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
