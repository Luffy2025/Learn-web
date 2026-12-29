// Sunrise: the Farm's stage 7g1 (events of more than one kind: update 85), on a phone's size, from the Dashboard's farm
// window, with a pretend second kind on now ("Trial Festival": moon lanterns, 100 gems): the Event place in its own
// token's words and price; Lunar New Year's step still to claim as its own line (Claim from it, the dot counts it); a
// harvest's moon lanterns (never red ones), in the ledger in their words; two kinds ended at once, each said on its own;
// every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const at = (iso) => Date.parse(iso) - Date.now();
const H = 3600000;
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    const kim = addUser("kim", "kim@drawlab.invalid", "password1");
    kim.display_name = "Kim";
    FB.me = kim;
    FB.farmShift = at("2027-05-10T02:00:00Z");
    await FAKE_FARM.load();
    // (the pretend second kind, on now: its token, its crop (as the mandarins, 3 a harvest), steps, stall and premium row)
    const R = FAKE_FARM.rows;
    const day = FAKE_FARM.day();
    R.eventKinds.push({ kind: "trial", money: "moon_lanterns", token_one: "moon lantern", token_many: "moon lanterns", gold_crop: "fruit.trialfruit", premium_rows: 1, premium_gems: 100, sort: 2 });
    R.events.push({ id: "trial_2027", kind: "trial", name: "Trial Festival", year: 2027, first: FAKE_FARM.G.addDays(day, -3), last: FAKE_FARM.G.addDays(day, 11), level: 5, sort: 50 });
    R.eventCrops.push(Object.assign({}, R.eventCrops.find((c) => c.id === "fruit.mandarin"), { id: "fruit.trialfruit", name: "Trial fruit", event: "trial", lanterns: 3, sort: 9 }));
    R.eventPrices.push(...R.eventPrices.filter((p) => p.crop === "fruit.mandarin").map((p) => Object.assign({}, p, { crop: "fruit.trialfruit" })));
    R.eventSteps.push(...R.eventSteps.filter((x) => x.kind === "lunar" && x.what !== "deco").map((x) => Object.assign({}, x, { kind: "trial" })));
    R.eventWares.push(Object.assign({}, R.eventWares.find((w) => w.ware === "bags"), { kind: "trial" }));
    R.eventPremiumSteps.push({ kind: "trial", step: 2, what: "crop", item: "fruit.trialfruit", sort: 9 });
    await Server.farmGet();
    const me = FB.farms[kim.id];
    me.level = 20;
    me.wallet.gold = 50000000;
    me.wallet.gems = 50;
    me.wallet.red_lanterns = 0;
    me.totals["event:lunar_2027"] = 30; // (Lunar New Year 2027: steps 1 and 2 reached, never claimed)
    me.claims.add("event_end:lunar_2027"); // (its end already settled)
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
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
    // ----- its own token's words and price; Lunar New Year's step still to claim, its own line -----
    check(await open() && await eventPlace() && /^Trial Festival/.test(panel().querySelector(".farmEventName").textContent), "the second kind on: its Event place");
    check(/^Moon lanterns: 0 earned in all · 0 to spend at the stall\./.test(panel().querySelector(".farmEventLanterns").textContent) && /each harvest gives moon lanterns/.test(panel().textContent) && /3 moon lanterns a crop/.test(panel().textContent) && !/red lantern/i.test(panel().querySelector(".farmEventLanterns").textContent), "its token's words: moon lanterns, never red");
    check(/The premium side: 100 gems for 1 more thing/.test(panel().textContent) && /You have 50/.test(panel().textContent), "its premium side at its kind's price (100 gems)");
    const other = () => panel().querySelector('.farmEventOther[data-item="other:lunar_2027"]');
    check(other() && /^Lunar New Year 2027: 2 steps still to claim\./.test(other().textContent) && other().querySelector(".farmEventOtherClaim"), "Lunar New Year's steps still to claim: its own line, counted (update 88), with Claim (" + (other() || {}).textContent + ")");
    check(other().querySelector(".farmEventOtherClaim").getBoundingClientRect().height >= 43.5, "its Claim button 44 px tall at least (the full review: " + other().querySelector(".farmEventOtherClaim").getBoundingClientRect().height + " px)");
    check(/2/.test((place("event").querySelector(".farmDot") || {}).textContent || "") === false && Number((place("event").querySelector(".farmDot") || {}).textContent) === 1, "the dot counts it (" + ((place("event").querySelector(".farmDot") || {}).textContent || "none") + ")");
    other().querySelector(".farmEventOtherClaim").click();
    check(await until(() => /^Steps 1 and 2: /.test(said()) && !other()) && me.claims.has("event:lunar_2027:2"), "claimed from its line: \"" + said() + "\", the line gone");
    // ----- a harvest: moon lanterns, in their own words -----
    me.items["seed.fruit.trialfruit"] = 1;
    let a = await Server.farmAct([0], "plant", "fruit.trialfruit", "t1");
    FB.farmShift += 22 * H;
    a = await Server.farmAct([0], "harvest", null, "t2");
    check(a.done[0].lanterns === 3 && me.wallet.moon_lanterns === 3 && !me.wallet.red_lanterns && me.totals["event:trial_2027"] === 3 && me.ledger.some((l) => l.money === "moon_lanterns" && l.reason === "Moon lanterns from your crops"), "a harvest: 3 moon lanterns (never red), in the ledger in their words");
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    // ----- two kinds ended at once (a player away): each said on its own -----
    await close();
    const pip = addUser("pip", "pip@drawlab.invalid", "password1");
    FB.me = pip;
    await Server.farmGet();
    const pf = FB.farms[pip.id];
    pf.level = 20;
    pf.totals["event:lunar_2027"] = 5;
    pf.totals["event:trial_2027"] = 5;
    pf.wallet.red_lanterns = 10;
    pf.wallet.moon_lanterns = 20;
    FB.farmShift = at("2027-08-01T02:00:00Z");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    await open();
    const end = () => farmWin().querySelector(".farmEventEnd");
    check(await until(() => end() && /Trial Festival is over for this year: 20 moon lanterns turned into/.test(end().textContent) && /Lunar New Year is over for this year: 10 red lanterns turned into/.test(end().textContent)), "two endings at once: each kind's said on its own (" + (end() ? end().textContent : "none") + ")");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
