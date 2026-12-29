// Sunrise: the Farm's stage 7f (the year's animal: update 83), on a phone's size, from the Dashboard's farm window:
// before update 83 the first banner and no line; coming in 2028, "The year of the monkey starts on 26 January."; on,
// the monkey's banner and "2028 is the year of the monkey."; step 10's words with the monkey lantern; the stall's earlier
// lantern (2027's goat: asked first, bought, in Build, gone from the stall); step 10 claimed with the border had: "(yours
// already)" and the lantern; a banner that won't load: the first one; a tester picks a year (2030, the dog); every
// button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const at = (iso) => Date.parse(iso) - Date.now();
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.words) || "")), true);
    const kim = addUser("kim", "kim@drawlab.invalid", "password1");
    kim.display_name = "Kim";
    FB.me = kim;
    FB.farmShift = at("2028-01-15T02:00:00Z");
    FB.farmYearOff = true;
    await Server.farmGet();
    const me = FB.farms[kim.id];
    me.level = 30;
    me.wallet.gold = 50000000;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const step = (n) => panel() && panel().querySelector('.farmEventStep[data-item="step:' + n + '"]');
    const banner = () => panel() && panel().querySelector(".farmEventBanner");
    const yearLine = () => panel() && panel().querySelector(".farmEventYear");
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
    // ----- before update 83: the first banner, no line, no lantern -----
    check(await open() && await eventPlace() && /event_lunar\.webp/.test(banner().src) && !yearLine() && !/lantern for Build/.test(step(10).textContent), "before update 83: the first banner, no line, no lantern on step 10");
    // ----- update 83, coming: the year's animal starts on its day -----
    FB.farmYearOff = false;
    check(await open() && await eventPlace() && /event_lunar_monkey\.webp/.test(banner().src) && yearLine().textContent === "The year of the monkey starts on 26 January.", "coming: the monkey's banner, \"" + (yearLine() ? yearLine().textContent : "") + "\"");
    // ----- on: its line; step 10 with the monkey lantern; the stall's earlier lantern -----
    FB.farmShift = at("2028-01-27T02:00:00Z");
    me.wallet.red_lanterns = 400;
    me.totals["event:lunar_2028"] = 200;
    check(await open() && await eventPlace() && yearLine().textContent === "2028 is the year of the monkey." && /event_lunar_monkey\.webp/.test(banner().src), "on: \"2028 is the year of the monkey.\" and its banner");
    check(/the red lantern border for your field and the monkey lantern for Build/.test(step(10).textContent), "step 10: the border and the monkey lantern for Build (" + step(10).textContent + ")");
    const goatRow = () => panel().querySelector('.farmEventWare[data-item="ware:zodiac:lunar_2027"]');
    check(goatRow() && /^The goat lantern · from 2027 · 150 red lanterns · once$/.test(goatRow().querySelector(".farmItemAbout").textContent) && !panel().querySelector('.farmEventWare[data-item="ware:zodiac"]'), "the stall: 2027's goat lantern, 150 red lanterns, once (" + (goatRow() ? goatRow().textContent : "none") + ")");
    goatRow().querySelector(".farmEventBuy").click();
    check(await until(() => /^The goat lantern is yours: it's in Build\./.test(said())) && FAKE_FARM.hasThing("garden.event_zodiac_goat") && me.wallet.red_lanterns === 250, "bought: asked first (" + asked[asked.length - 1] + "), in Build (" + said() + ")");
    check(!goatRow() && /^Buy the goat lantern for 150 red lanterns\?/.test(asked[asked.length - 1]), "gone from the stall once yours");
    // ----- step 10 claimed with the border had: "(yours already)" and the lantern -----
    me.fieldDecos = ["border_redlantern"];
    step(10).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 10: the red lantern border for your field \(yours already\) and the monkey lantern for Build\. The lantern's in Build now\./.test(said())) && FAKE_FARM.hasThing("garden.event_zodiac_monkey"), "step 10 claimed: the border had, the monkey lantern for Build (" + said() + ")");
    check(await until(() => step(10).classList.contains("farmEventStepGot") && / · Claimed/.test(step(10).textContent) && !/yours already/.test(step(10).textContent)), "step 10: claimed");
    // ----- a banner that won't load: the first one -----
    const row = FAKE_FARM.rows.events.find((x) => x.id === "lunar_2028");
    row.animal = "nosuch";
    await open();
    await eventPlace();
    check(await until(() => /event_lunar\.webp(\?|$)/.test(banner().src)), "a banner that won't load: the first one instead (" + banner().src.split("/").pop() + ")");
    row.animal = "monkey";
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    // ----- a tester picks a year: 2030, the dog -----
    await close();
    const owner = addUser("owner", "owner@drawlab.invalid", "password1");
    FB.farmShift = at("2026-11-02T02:00:00Z");
    FB.me = owner;
    await Server.farmGet();
    FB.farms[owner.id].level = 20;
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    await open();
    place("testing").click();
    check(await until(() => panel() && panel().querySelector('.farmTesterRow[data-item="event"] select')), "the Admin place's Events: a year to pick");
    const pick = panel().querySelector('.farmTesterRow[data-item="event"] select');
    check([...pick.options].length === 20 && pick.value === "lunar_2027" && /Lunar New Year 2030 \(the dog\)/.test(pick.textContent) && /Mid-Autumn 2027 \(jade\)/.test(pick.textContent), "its years: both events, 2027 to 2036, the next first (" + pick.value + ")");
    pick.value = "lunar_2030";
    [...panel().querySelectorAll('.farmTesterRow[data-item="event"] button')].find((b) => b.textContent === "Start it now").click();
    check(await until(() => /^Lunar New Year 2030 is on for your farm now, for its days\./.test(said()) && place("event")), "Start it now: 2030 on for their farm (" + said() + ")");
    await eventPlace();
    check(/event_lunar_dog\.webp/.test(banner().src) && yearLine().textContent === "2030 is the year of the dog." && /the dog lantern for Build/.test(step(10).textContent), "2030's Event place: the dog's banner, line and lantern");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
