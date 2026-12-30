// Sunrise World: the paddock's decorations (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5b", 5b2's contract), on
// a computer: before update 52 nothing new; the merchant's decoration (its card: its picture, acorns and eggs, what you
// have; the turn's words; the next visit's); refused without its goods (nothing taken); bought, asked first; the Ranch
// view's picture and list; a friend's; 3D: merged with the room into one shape, a ground one kept out of; all six with
// the full room and six kinds within the ranch's draw calls (14).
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
    window.confirm = () => true;
    askYesNo = async (title, d) => (asked.push(String(title) + "|" + ((d && d.words) || "")), true);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (Alex: a friend with a paddock and a scarecrow)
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

    // ----- the draw calls before the paddock (as steps97) -----
    check(await open(), "the farm opens");
    await close();
    const v = worldShown.view;
    const fieldOf = () => worldShown.entries.find((e) => e && e.a === "garden.farm_field" && e.ref === "f");
    check(await until(() => fieldOf(), 20000), "your field beside the cottage");
    // (the field's straw and soil drawn too: they're the field's draw calls, never counted as the paddock's)
    check(await until(() => garden().drawn && garden().drawn.list.some((p) => p.id === "s23") && garden().drawn.setting, 20000) && (await garden().drawn.setting) === true, "…its plots drawn");
    const ff = worldShown.footOf(fieldOf());
    const aim = () => {
      v.controls.target.set(ff.x, ff.y0, ff.z);
      v.camera.position.set(ff.x + 2, ff.y0 + 30, ff.z + 6);
      v.controls.update();
    };
    document.documentElement.classList.add("calmMotion");
    worldWalk.avatar().root.visible = false;
    aim();
    await wait(1500);
    const before = v.stats();
    worldWalk.avatar().root.visible = true;
    document.documentElement.classList.remove("calmMotion");

    // ----- before update 52: nothing new -----
    FB.farmDecosOff = true;
    await open();
    const me = FB.farms[sam.id];
    me.level = 40;
    me.wallet.gold = 90000000;
    S().rows = await Server.farmRows();
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 4; i++) await Server.farmBuyAnimal("chicken", null);
    await open();
    await close();
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    check(await until(() => R() && R().entry, 20000), "the paddock put down beside the field");
    const today = FAKE_FARM.day();
    me.merchant = { days: 4, day: today, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    check(await until(() => /Here today/.test(panel().textContent)) && !panel().querySelector(".farmMerchantDeco") && !panel().querySelector(".farmDecoTurn") && !("decorations" in S().data.ranch) && !(S().rows.decorations || []).length, "before update 52: the merchant brings no decorations");

    // ----- update 52: the merchant's decoration -----
    FB.farmDecosOff = false;
    S().rows = await Server.farmRows();
    me.merchant = { days: 4, day: today, visit: null, crop: null, next: null };
    await open();
    await shopTab("merchant");
    const deco = (id) => panel().querySelector('.farmMerchantDeco[data-item="deco:' + id + '"]');
    const lists = () => [...panel().querySelectorAll(".farmList:not(.farmWareTurn)")]; // (stage 5b3a: the wares' turn a list of its own)
    check(await until(() => deco("flower_box")) && /Flower box/.test(deco("flower_box").textContent) && /60 acorns and 12 eggs/.test(deco("flower_box").textContent) && /url\(/.test(deco("flower_box").querySelector(".farmDecoPic").style.backgroundImage), "here: the flower box, with its picture, for 60 acorns and 12 eggs");
    const buyDeco = () => deco("flower_box") && deco("flower_box").querySelector(".farmMerchantBuy");
    check(buyDeco() && buyDeco().disabled && /You have 0 acorns and 0 eggs\./.test(deco("flower_box").textContent) && buyDeco().getAttribute("aria-label") === "Buy the flower box for 60 acorns and 12 eggs", "Buy waits for its acorns (\"You have 0 acorns and 0 eggs.\"), its spoken name");
    check(lists().length === 2 && lists()[1].querySelector('.farmMerchantDeco[data-item="deco:water_tub"]') && !lists()[1].querySelector(".farmMerchantBuy"), "the next visit brings the water tub (nothing to buy yet)");
    check(/It brings a decoration for your paddock each visit\. Each decoration comes round in turn: back within 6 visits\./.test(panel().querySelector(".farmDecoTurn").textContent), "the turn in words: back within 6 visits");
    FAKE_FARM.pay(me, "acorns", 200, "test");
    me.items["goods.egg"] = 5;
    me.items["goods.egg~giant"] = 20;
    await open();
    await shopTab("merchant");
    check(await until(() => buyDeco() && buyDeco().disabled && /You have 200 acorns and 5 eggs\./.test(deco("flower_box").textContent)), "acorns enough, eggs short: Buy waits (\"You have 200 acorns and 5 eggs.\")");
    const refused = await Server.farmMerchantBuy("deco:flower_box", null).then(() => "", (e) => e.message);
    check(refused === "You need 12 eggs for that: you have 5." && me.wallet.acorns === 200 && me.items["goods.egg"] === 5 && me.items["goods.egg~giant"] === 20 && !(me.decos || []).length, "the server refuses it without the eggs (\"" + refused + "\"): nothing taken, the giant eggs never");
    me.items["goods.egg"] = 30;
    await open();
    await shopTab("merchant");
    await until(() => buyDeco() && !buyDeco().disabled);
    asked.length = 0;
    buyDeco().click();
    check(await until(() => (me.decos || []).includes("flower_box")) && /^Buy the flower box for 60 acorns and 12 eggs\?\|You'll have 140 acorns and 18 eggs left\. It goes in your paddock\./.test(asked[0] || "") && me.wallet.acorns === 140 && me.items["goods.egg"] === 18 && me.items["goods.egg~giant"] === 20, "bought, asked first: 60 acorns and 12 eggs (" + asked[0] + ")");
    check(await until(() => /Flower box bought: it's in your paddock\./.test(said())) && !deco("flower_box") && /back within 5 visits/.test(panel().textContent), "said; out of the stock; 5 left");

    // ----- the Ranch view: its picture laid over the paddock's, the list -----
    await showRanch();
    check(await until(() => view().querySelector('.farmPaddockDeco[data-deco="flower_box"]')) && /Decorations: a flower box\./.test(view().querySelector(".farmDecoList").textContent), "the Ranch view: the flower box laid over the paddock's picture; \"Decorations: a flower box.\"");

    // ----- 3D: merged with the room into one shape; a ground one kept out of -----
    await close();
    check(await until(() => R().decorations.includes("flower_box") && R().merged && R().merged.parts === 1 && /deco_flower_box/.test(R().merged.sig), 15000), "3D: the flower box drawn, merged into one shape (" + JSON.stringify(R().merged) + ")");
    const out0 = R().keepOut;
    me.decos = me.decos.concat("bench");
    await open();
    await close();
    check(await until(() => R().decorations.includes("bench") && R().keepOut === out0 + 1, 15000), "the bench (on the ground): one more place the animals keep out of (" + out0 + " → " + R().keepOut + ")");

    // ----- all six, the full room, six kinds: the ranch's draw calls -----
    for (let i = 0; i < 3; i++) await Server.farmBuyRoom(null);
    for (const k of ["chicken", "duck", "sheep", "cow", "pig", "alpaca"]) await Server.farmBuyAnimal(k, null);
    me.decos = ["flower_box", "water_tub", "bench", "bunting", "scarecrow", "weathervane"];
    for (const a of me.ranch.animals) Object.assign(a, { grown_at: sec() - 10, goods: a.place === "paddock" ? 1 : 0 });
    await open();
    await close();
    document.documentElement.classList.add("calmMotion");
    check(await until(() => R().roomStep === 3 && R().decorations.length === 6 && R().merged && R().merged.parts === 1 && /farm_paddock_shelter2/.test(R().merged.sig) && R().bubbles === 10, 20000), "3D: the full room and all six decorations one shape; ten bubbles (" + JSON.stringify(R().merged) + ", " + R().bubbles + ")");
    worldWalk.avatar().root.visible = false;
    aim();
    await wait(1500);
    const after = v.stats();
    worldWalk.avatar().root.visible = true;
    document.documentElement.classList.remove("calmMotion");
    const calls = after.calls - before.calls;
    log("info", "the ranch (paddock, hay, full room, six decorations, six kinds, ten bubbles): " + calls + " draws and " + (after.triangles - before.triangles) + " triangles more");
    check(calls <= 14, "the ranch's draw calls with all six decorations, the full room and six kinds: " + calls + " (14)");
    await showRanch();
    check(view().querySelectorAll(".farmPaddockDeco").length === 6 && /^Decorations: a flower box, a water tub for the ducks, a bench, bunting, a scarecrow and a weathervane\.$/.test(view().querySelector(".farmDecoList").textContent), "the Ranch view: all six laid over, listed in order (" + view().querySelector(".farmDecoList").textContent + ")");
    await shopTab("merchant");
    check(await until(() => /You have every decoration for your paddock\./.test(panel().textContent)) && !panel().querySelector(".farmMerchantDeco"), "all had: \"You have every decoration for your paddock.\"");

    // ----- a friend's: Alex's scarecrow -----
    FB.farms[alex.id].ranch = { paddock: FAKE_FARM.now(), trough: 30 * U, settled_at: sec(), trough_out: null, animals: [{ id: 1, kind: "chicken", name: "Lark", favourite: true, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 }] };
    FB.farms[alex.id].decos = ["scarecrow"];
    await open();
    place("friends").click();
    const row = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    await until(() => row());
    row().querySelector(".farmVisit").click();
    check(await until(() => /Alex's farm/.test(farmWin().querySelector(".farmTitle").textContent) && ranchTab()), "Alex's farm: their Ranch");
    ranchTab().click();
    check(await until(() => view() && !view().hidden && view().querySelector('.farmPaddockDeco[data-deco="scarecrow"]')) && /Decorations: a scarecrow\./.test(view().querySelector(".farmDecoList").textContent) && view().querySelectorAll(".farmPaddockDeco").length === 1, "a friend's Ranch view shows their scarecrow");
    farmWin().querySelector(".farmBack").click();
    await until(() => !/Alex's/.test(farmWin().querySelector(".farmTitle").textContent));
    check(!/hungry|children/i.test(document.body.textContent), "never \"hungry\", never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
