// Sunrise: the Farm's stage 7g2 (Mid-Autumn's free side: update 86), on a phone's size, from the Dashboard's farm window:
// Mid-Autumn 2027 on (8 to 22 September): its jade banner and line, moon lanterns, its two crops (pomelos, osmanthus),
// step 10's osmanthus border and jade rabbit lantern; a pomelo harvest's moon lanterns; the stall's moon lantern post
// (asked first); step 10 claimed: the border in the Field tab (the border's fifth style, shown on the field) and the
// rabbit lantern in Build; a year on (2028, silver): 2027's jade rabbit lantern at the stall, never 2028's own; before
// update 86 nothing of it; every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const at = (iso) => Date.parse(iso) - Date.now();
const H = 3600000;
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q) => (asked.push(q), true);
    const kim = addUser("kim", "kim@drawlab.invalid", "password1");
    kim.display_name = "Kim";
    FB.me = kim;
    FB.farmShift = at("2027-09-10T02:00:00Z");
    FB.farmMidAutumnOff = true;
    await Server.farmGet();
    const me = FB.farms[kim.id];
    me.level = 20;
    me.wallet.gold = 50000000;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const step = (n) => panel() && panel().querySelector('.farmEventStep[data-item="step:' + n + '"]');
    const ware = (id) => panel() && panel().querySelector('.farmEventWare[data-item="ware:' + id + '"]');
    const tab = (k) => panel() && panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const eventPlace = async () => {
      place("event").click();
      return until(() => panel() && panel().querySelector(".farmEventName"));
    };
    // ----- before update 86: nothing of Mid-Autumn -----
    check(await open() && !place("event"), "before update 86: no Event place in September");
    // ----- update 86: Mid-Autumn on -----
    FB.farmMidAutumnOff = false;
    check(await open() && await eventPlace() && /^Mid-Autumn: /.test(panel().querySelector(".farmEventName").textContent), "Mid-Autumn on: its Event place");
    check(/event_midautumn_jade\.webp/.test(panel().querySelector(".farmEventBanner").src) && panel().querySelector(".farmEventYear").textContent === "Mid-Autumn is on 15 September. This year's rabbit lantern is jade.", "its jade banner and line (" + panel().querySelector(".farmEventYear").textContent + ")");
    check(/^Moon lanterns: 0 earned in all/.test(panel().querySelector(".farmEventLanterns").textContent) && /Pomelos · once a day · 4 moon lanterns a crop/.test(panel().textContent) && /Osmanthus · back in a couple of hours · 1 moon lantern a crop/.test(panel().textContent), "its two crops, moon lanterns a harvest");
    check(/the osmanthus border for your field and the jade rabbit lantern for Build/.test(step(10).textContent), "step 10: the osmanthus border and the jade rabbit lantern (" + step(10).textContent + ")");
    // ----- a pomelo harvest: moon lanterns -----
    me.items["seed.fruit.pomelo"] = 1;
    await Server.farmAct([0], "plant", "fruit.pomelo", "m1");
    FB.farmShift += 22 * H;
    const a = await Server.farmAct([0], "harvest", null, "m2");
    check(a.done[0].lanterns === 4 && me.wallet.moon_lanterns === 4 && me.ledger.some((l) => l.money === "moon_lanterns" && l.reason === "Moon lanterns from your crops"), "a pomelo harvest: 4 moon lanterns");
    // ----- the stall: the moon lantern post -----
    me.wallet.moon_lanterns = 300;
    await open();
    await eventPlace();
    check(ware("post") && /^A moon lantern post for Build · 150 moon lanterns · once$/.test(ware("post").querySelector(".farmItemAbout").textContent), "the stall: a moon lantern post for Build, 150 moon lanterns, once");
    ware("post").querySelector(".farmEventBuy").click();
    check(await until(() => /^The moon lantern post is yours: it's in Build\./.test(said())) && FAKE_FARM.hasThing("garden.event_moon_post") && /^Buy a moon lantern post for Build for 150 moon lanterns\?/.test(asked[asked.length - 1]), "bought, asked first: \"" + said() + "\"");
    // ----- step 10 claimed: the border in the Field tab, the rabbit lantern in Build -----
    me.totals["event:midautumn_2027"] = 200;
    await open();
    await eventPlace();
    step(10).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 10: the osmanthus border for your field and the jade rabbit lantern for Build\./.test(said())) && (me.fieldDecos || []).includes("border_osmanthus") && FAKE_FARM.hasThing("garden.event_rabbit_jade"), "step 10 claimed: \"" + said() + "\"");
    place("shop").click();
    await until(() => tab("seeds"));
    tab("field").click();
    const style = () => panel().querySelector('.farmFieldStyle[data-item="deco:border_osmanthus"]');
    check(await until(() => style()) && /Osmanthus border/.test(style().textContent), "the Field tab: the osmanthus border, the border's fifth style");
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    // ----- a year on (2028, silver): 2027's jade at the stall, never 2028's own -----
    FB.earned = (FB.earned || []).filter((r) => r.item !== "garden.event_rabbit_jade");
    FB.farmShift = at("2028-09-28T02:00:00Z");
    me.wallet.moon_lanterns = 200;
    await open();
    await eventPlace();
    check(panel().querySelector(".farmEventYear").textContent === "Mid-Autumn is on 3 October. This year's rabbit lantern is silver." && /event_midautumn_silver\.webp/.test(panel().querySelector(".farmEventBanner").src), "2028: the silver banner and line");
    check(ware("zodiac:midautumn_2027") && /^The jade rabbit lantern · from 2027 · 150 moon lanterns · once$/.test(ware("zodiac:midautumn_2027").querySelector(".farmItemAbout").textContent) && !ware("zodiac:midautumn_2028"), "the stall: 2027's jade rabbit lantern, never 2028's own");
    ware("zodiac:midautumn_2027").querySelector(".farmEventBuy").click();
    check(await until(() => /^The jade rabbit lantern is yours: it's in Build\./.test(said())) && FAKE_FARM.hasThing("garden.event_rabbit_jade") && me.wallet.moon_lanterns === 50, "bought: \"" + said() + "\"");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
