// Sunrise World: the Farm's stage 5b3b (the rare looks: docs/design/GARDEN_FARM_TASKS.md), on a phone's size: the
// Merchant tab's look (its own picture, its acorns and its kind's gold, asked first, where it went said), the turn with the
// looks after the things; bought: a young animal of its kind with its look, its card's own picture and words; again: its
// own words; outside the 30 animals; a tester gives one (twice: one); 36 cards on a phone; 3D: each kind's layer with its
// looks, a black sheep darker than a sheep, the ranch's draw calls with a look of each kind (14, as before).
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
    // (Alex: a friend with a ranch of their own, a ginger cow in it)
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
    const heads = () => [...panel().querySelectorAll("h4")].map((h) => h.textContent);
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

    // ----- the draw calls round the field before the paddock (the same camera after) -----
    check(await open(), "the farm opens");
    const me = FB.farms[sam.id];
    await close();
    const v = worldShown.view;
    const fieldOf = () => worldShown.entries.find((e) => e && e.a === "garden.farm_field" && e.ref === "f");
    check(await until(() => fieldOf(), 20000), "your field beside the cottage");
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

    // ----- the merchant brings the speckled hen: its card, the turn -----
    me.level = 40;
    me.wallet.gold = 90000000;
    S().rows = await Server.farmRows();
    await Server.farmBuyPaddock(null);
    for (let i = 0; i < 3; i++) await Server.farmBuyAnimal("chicken", null);
    await open();
    await close();
    await worldGame.ask("build").enter();
    await worldGame.ask("build").leave();
    check(await until(() => R() && R().entry, 20000), "the paddock put down beside the field");
    FAKE_FARM.pay(me, "acorns", 1000, "test");
    me.merchant = { days: 0, day: null, visit: null, crop: null, next: null };
    await open();
    me.merchant.ware = "speckled_hen";
    await open();
    await shopTab("merchant");
    const chickenPrice = Number(FAKE_FARM.kindOf("chicken").price);
    const priceWords = "100 acorns and " + chickenPrice.toLocaleString("en-AU") + " farm gold";
    const lookCard = () => panel().querySelector('.farmMerchantLook[data-item="ware:speckled_hen"]');
    check(await until(() => lookCard()) && /Speckled hen/.test(lookCard().textContent) && lookCard().textContent.includes(priceWords) && /a rare chicken: its own colouring/.test(lookCard().textContent) && /beyond your 30 animals/.test(lookCard().textContent), "here: the speckled hen, a rare chicken, for " + priceWords + " (" + (lookCard() ? lookCard().textContent : "") + ")");
    check(await until(() => lookCard().querySelector('.farmPic[data-sprite="animal.chicken~speckled_hen"]')), "its own picture (the sheet's speckled hen)");
    const turn = () => [...panel().querySelectorAll(".farmWareTurnItem")];
    check(turn().length === 12 && heads().includes("Things for your island and rare animals it brings in turn") && /^Speckled hen \(a rare chicken\) · Here now/.test(turn()[6].textContent) && /^Farm sign · Its next visit brings it/.test(turn()[1].textContent) && /^Chocolate alpaca \(a rare alpaca\)/.test(turn()[11].textContent), "the turn: the six things, then the six looks (" + turn().map((t) => t.textContent).join("; ") + "; " + heads().join(", ") + ")");
    check(await until(() => turn()[11].querySelector('.farmPic[data-sprite="animal.alpaca~chocolate_alpaca"]')), "a look's picture in the turn (" + turn()[11].innerHTML.slice(0, 200) + ")");
    const askLook = () => panel().querySelector('.farmWareTurnItem[data-item="turn:black_sheep"] .farmWareAsk');
    check(await until(() => askLook()) && askLook().getAttribute("aria-label") === "Ask for the black sheep next", "Ask for the black sheep next");

    // ----- bought: asked first, a young chicken with its look, where it went said -----
    asked.length = 0;
    const acorns0 = me.wallet.acorns;
    const gold0 = me.wallet.gold;
    const eggs0 = me.items["goods.egg"] || 0;
    lookCard().querySelector(".farmMerchantBuy").click();
    check(await until(() => me.ranch.animals.some((a) => a.look === "speckled_hen")) && (asked[0] || "").startsWith("Buy the speckled hen for " + priceWords + "?") && /A young chicken, grown in 3 days: in your paddock if there's room, else the meadow\./.test(asked[0] || ""), "bought, asked first (" + (asked[0] || "") + ")");
    const hen = me.ranch.animals.find((a) => a.look === "speckled_hen");
    check(await until(() => said().includes(hen.name + " the speckled hen is yours, in the paddock: grown in 3 days.")), "said: \"" + said() + "\"");
    check(me.wallet.acorns === acorns0 - 100 && me.wallet.gold === gold0 - chickenPrice && (me.items["goods.egg"] || 0) === eggs0 && hen.kind === "chicken" && hen.place === "paddock" && hen.grown_at > sec() + 2.9 * 86400, "its price taken (100 acorns and the chicken's gold, no eggs); a young chicken in the paddock");
    check(/^You have the speckled hen already\.$/.test(await Server.farmMerchantBuy("ware:speckled_hen", null).then(() => "", (e) => e.message)), "bought again: \"You have the speckled hen already.\"");
    check(await until(() => !lookCard() && turn().length === 11), "out of the stock and the turn");

    // ----- the Ranch view: its card -----
    check(await showRanch(), "the Ranch view");
    const card = (id) => view().querySelector('[data-rcard="' + id + '"]');
    check(await until(() => card(hen.id)) && card(hen.id).classList.contains("rare") && card(hen.id).getAttribute("aria-label").startsWith(hen.name + " the speckled hen (rare)") && card(hen.id).querySelector(".farmAnimalKind").textContent === "Speckled hen · rare" && card(hen.id).querySelector('.farmPic[data-sprite="animal.chicken~speckled_hen"]'), "its card: its own picture and words (" + (card(hen.id) ? card(hen.id).getAttribute("aria-label") : "") + ")");
    const plain = me.ranch.animals.find((a) => !a.look);
    check(card(plain.id) && card(plain.id).querySelector('.farmPic[data-sprite="animal.chicken"]') && card(plain.id).querySelector(".farmAnimalKind").textContent === "Chicken", "a chicken's card as before");

    // ----- outside the 30 -----
    let n = 500;
    const ordinary = () => me.ranch.animals.filter((a) => !a.look).length;
    while (ordinary() < 30) me.ranch.animals.push({ id: n++, kind: "duck", name: "Pebble", favourite: false, grown_at: sec() - 10, place: "meadow", progress: 0, goods: 0 });
    check(/all the animals it can: 30/.test(await Server.farmBuyAnimal("chicken", null).then(() => "", (e) => e.message)), "30 ordinary and the hen: a 31st ordinary refused");
    me.ranch.animals.splice(me.ranch.animals.findIndex((a) => a.id >= 500), 1);
    check(await Server.farmBuyAnimal("chicken", null).then(() => true, () => false) && ordinary() === 30 && me.ranch.animals.length === 31, "29 ordinary and the hen: the 30th bought");

    // ----- a tester gives a blue duck (twice: one) -----
    FB.me.username = "test1";
    await open();
    place("testing").click();
    const sel = () => /** @type {HTMLSelectElement} */ (panel().querySelector('.farmTesterRow[data-item="ware"] select'));
    check(await until(() => sel()) && [...sel().options].some((o) => o.value === "blue_duck" && o.textContent === "Blue duck (a rare animal)"), "the testers' give: a rare animal too");
    sel().value = "blue_duck";
    panel().querySelector('.farmTesterRow[data-item="ware"] .farmTesterGo').click();
    check(await until(() => me.ranch.animals.some((a) => a.look === "blue_duck") && said().includes("Blue duck is yours: in your paddock, or the meadow if it's full.")), "a tester gives themselves a blue duck: \"" + said() + "\"");
    await Server.farmTester("give", { ware: "blue_duck" }, null);
    check(me.ranch.animals.filter((a) => a.look === "blue_duck").length === 1, "given twice: one blue duck");
    FB.me.username = "sam";

    // ----- 36 on a phone: every card, nothing wider than the window, every button 44 px -----
    for (const id of ["black_sheep", "ginger_cow", "spotted_pig", "chocolate_alpaca"]) FAKE_FARM.wareGive(id, "farm_testing");
    check(me.ranch.animals.length === 36 && me.ranch.animals.filter((a) => a.look).length === 6, "36 animals: 30 and a look of each kind");
    check(await showRanch(), "the Ranch view again");
    check(await until(() => view().querySelectorAll(".farmAnimalCard").length === 36), "36 cards (" + view().querySelectorAll(".farmAnimalCard").length + ")");
    const box = farmWin().getBoundingClientRect();
    const wide = [...view().querySelectorAll(".farmAnimalCard")].filter((c) => { const r = c.getBoundingClientRect(); return r.left < box.left - 1 || r.right > box.right + 1; });
    const small = [...view().querySelectorAll(".farmAnimalCard button")].filter((b) => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; });
    check(innerWidth < 600 && box.right <= innerWidth && !wide.length && view().scrollWidth <= view().clientWidth + 1 && !small.length, "a phone (" + innerWidth + " px; the test browser goes no narrower): every card inside the window, every button at least 44 px (" + wide.length + " wide, " + small.length + " small)");
    check(["black_sheep", "ginger_cow", "spotted_pig", "chocolate_alpaca", "blue_duck"].every((id) => { const a = me.ranch.animals.find((x) => x.look === id); const p = card(a.id) && card(a.id).querySelector(".farmPic"); return p && p.dataset.sprite === "animal." + a.kind + "~" + id; }), "each look's card its own picture");
    await close();

    // ----- a friend's look: their ginger cow's card -----
    FB.farms[alex.id].ranch = { paddock: FAKE_FARM.now(), trough: 30 * 60000, settled_at: sec(), trough_out: null, animals: [{ id: 1, kind: "cow", name: "Lark", favourite: true, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0, look: "ginger_cow" }] };
    await open();
    place("friends").click();
    const friendRow = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    await until(() => friendRow());
    friendRow().querySelector(".farmVisit").click();
    check(await until(() => /Alex's farm/.test(farmWin().querySelector(".farmTitle").textContent) && ranchTab()), "Alex's farm: their Ranch");
    ranchTab().click();
    check(await until(() => view() && !view().hidden && card(1)) && card(1).querySelector('.farmPic[data-sprite="animal.cow~ginger_cow"]') && card(1).querySelector(".farmAnimalKind").textContent === "Ginger cow · rare" && /^Lark the ginger cow \(rare\)/.test(card(1).getAttribute("aria-label")), "a friend's ginger cow: its own picture and words (" + (card(1) ? card(1).getAttribute("aria-label") : "") + ")");
    farmWin().querySelector(".farmBack").click();
    await until(() => !/Alex's/.test(farmWin().querySelector(".farmTitle").textContent));
    await close();

    // ----- 3D: a look of each kind on its kind's layer; a black sheep darker than a sheep; the draw calls -----
    me.ranch.room = 3;
    const plainOf = (kind, id) => ({ id, kind, name: "Maple", favourite: false, grown_at: sec() - 10, place: "paddock", progress: 0, goods: 0 }); // (no goods yet: nothing over their backs for the colour's check)
    me.ranch.animals = me.ranch.animals.filter((a) => a.look).map((a) => Object.assign(a, { place: "paddock", grown_at: sec() - 10, progress: 0, goods: 0 })).concat(["chicken", "duck", "sheep", "pig"].map((k, i) => plainOf(k, 701 + i)));
    Object.assign(me.ranch, { trough: 30 * 60000, settled_at: sec(), trough_out: null });
    await open();
    await close();
    check(await until(() => R().kinds.includes("alpaca") && R().looks.length === 6, 15000) && ["chicken", "duck", "sheep", "pig"].every((k) => R().looks.some((s) => s.startsWith(k + ":") && /0/.test(s) && /2/.test(s))) && ["cow", "alpaca"].every((k) => R().looks.includes(k + ":2")), "3D: each kind's layer with its look (" + R().looks.join(", ") + ")"); // (the farm rework's stage 4b: every kind has its own material now, for its legs: no count of them)
    document.documentElement.classList.add("calmMotion");
    {
      const sheepOf = (look) => me.ranch.animals.find((a) => a.kind === "sheep" && Boolean(a.look) === look);
      const lum = (a) => {
        const at = R().animals.find((x) => x.id === a.id);
        const pf = worldShown.footOf(R().entry);
        const x = pf.x + at.u * Math.cos(pf.r) + at.v * Math.sin(pf.r);
        const z = pf.z - at.u * Math.sin(pf.r) + at.v * Math.cos(pf.r);
        // (its own small picture, from straight above, close: the middle of its back)
        const T = v.THREE;
        const cam = new T.PerspectiveCamera(20, 1, 0.1, 10);
        cam.position.set(x, pf.y0 + 1.6, z + 0.001);
        cam.lookAt(x, pf.y0, z);
        cam.updateMatrixWorld();
        const rt = new T.WebGLRenderTarget(32, 32);
        const was = v.renderer.getRenderTarget();
        v.renderer.setRenderTarget(rt);
        v.renderer.render(v.scene, cam);
        const px = new Uint8Array(4 * 32 * 32);
        v.renderer.readRenderTargetPixels(rt, 0, 0, 32, 32, px);
        v.renderer.setRenderTarget(was);
        rt.dispose();
        let t = 0;
        let k = 0;
        for (let yy = 12; yy < 20; yy++) for (let xx = 12; xx < 20; xx++, k++) { const i = 4 * (yy * 32 + xx); t += 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; }
        log("info", "the " + (a.look || a.kind) + " at " + x.toFixed(2) + ", " + z.toFixed(2) + ": the middle " + [px[4 * (16 * 32 + 16)], px[4 * (16 * 32 + 16) + 1], px[4 * (16 * 32 + 16) + 2]].join(","));
        return t / k;
      };
      worldWalk.avatar().root.visible = false;
      await wait(500);
      const light = lum(sheepOf(false));
      const dark = lum(sheepOf(true));
      worldWalk.avatar().root.visible = true;
      log("info", "a sheep's wool from above: " + light.toFixed(0) + "; the black sheep's: " + dark.toFixed(0));
      // (the picture in linear light, as the renderer works: a sheep's cream wool about 120 of 255 by day, about 33 late at
      // night (World's own sky): the black sheep's always well under it)
      check(light > 15 && dark < 0.6 * light, "the black sheep drawn with its own colouring: darker than a sheep (" + dark.toFixed(0) + " to " + light.toFixed(0) + ")");
    }
    {
      for (const a of me.ranch.animals) a.goods = 1;
      await open();
      await close();
      await until(() => R().bubbles === 10);
      worldWalk.avatar().root.visible = false;
      aim();
      await wait(1500);
      const after = v.stats();
      worldWalk.avatar().root.visible = true;
      const calls = after.calls - before.calls;
      log("info", "the ranch (paddock, hay, room, six kinds with a look of each, ten bubbles): " + calls + " draws and " + (after.triangles - before.triangles) + " triangles more");
      check(calls <= 14, "the ranch's draw calls with a look of each kind: " + calls + " (14, as before)");
    }
    document.documentElement.classList.remove("calmMotion");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
