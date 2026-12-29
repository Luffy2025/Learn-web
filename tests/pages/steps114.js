// Sunrise: the Farm's stage 7c1 (events: Lunar New Year, the free side), on a phone's size, from the Dashboard's farm
// window: before update 76 no Event place; two weeks before, "coming" (its dates, back every year, its crops without a
// buy); under level 5 only "from level 5"; while it's on: its seeds bought by your level, a harvest's red lanterns (fast
// fertiliser refused), the steps claimed all at once and one by one (spending never takes a step back), the stall (asked
// first; the post once, in Build), the border in the Field tab once it's yours; after it: the change into farm gold said
// once, a step still claimed, a late harvest's red lanterns paid in farm gold; the testers' start, end and reset on their
// own farm; every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const H = 3600000;
const at = (iso) => Date.parse(iso) - Date.now(); // (the pretend clock at a moment: FB.farmShift)
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.words) || "")), true);
    const fay = addUser("fay", "fay@drawlab.invalid", "password1");
    fay.display_name = "Fay";
    FB.me = fay;
    await Server.farmGet();
    const me = FB.farms[fay.id];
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
    const ware = (w) => panel() && panel().querySelector('.farmEventWare[data-item="ware:' + w + '"]');
    const crop = (id) => panel() && panel().querySelector('.farmEventCrop[data-crop="' + id + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const eventPlace = async () => {
      if (!place("event")) return false;
      place("event").click();
      return until(() => panel() && panel().querySelector(".farmEventName"));
    };
    const rows = await Server.farmRows();
    const price30 = (id) => rows.eventPrices.find((r) => r.crop === id && r.level === 30);

    // ----- before update 76: no Event place -----
    FB.farmEventOff = true;
    FB.farmShift = at("2027-02-08T02:00:00Z");
    check(await open(), "the farm opens from the Dashboard");
    check(!place("event"), "before update 76: no Event place, even on its days");

    // ----- two weeks before: coming -----
    FB.farmEventOff = false;
    FB.farmShift = at("2027-01-30T02:00:00Z");
    check(await open() && await eventPlace(), "update 76, 7 days before: the Event place, named for it");
    check(place("event").textContent.includes("Lunar New Year") && panel().querySelector(".farmEventName").textContent === "Lunar New Year: 6 to 20 February" && /^Coming soon\. Back every year\.$/.test(panel().querySelector(".farmEventWhen").textContent), "coming: \"Lunar New Year: 6 to 20 February\", \"Coming soon. Back every year.\"");
    check(panel().querySelectorAll(".farmEventCrop").length === 2 && !panel().querySelector(".farmEventSeed") && !panel().querySelector(".farmEventStall") && /Their seeds come on 6 February/.test(panel().textContent) && panel().querySelector(".farmEventBanner"), "its two crops shown, no buy yet, no stall; its banner");
    check(!/\b(days?|hours?) left\b|countdown/i.test(panel().textContent), "never a countdown");
    me.level = 3;
    check(await open() && await eventPlace() && /Lunar New Year: from level 5\./.test(panel().textContent) && !panel().querySelector(".farmEventCrop") && !panel().querySelector(".farmEventStep"), "under level 5: \"Lunar New Year: from level 5.\", nothing else");
    me.level = 30;

    // ----- on: seeds by your level, a harvest's red lanterns -----
    FB.farmShift = at("2027-02-08T02:00:00Z");
    check(await open() && await eventPlace() && /^On now, till 20 February\. Back every year\.$/.test(panel().querySelector(".farmEventWhen").textContent), "on: \"On now, till 20 February. Back every year.\"");
    const p30 = price30("fruit.mandarin");
    check(new RegExp("sells for " + p30.sell.toLocaleString("en-AU") + " each · " + p30.seed.toLocaleString("en-AU") + " farm gold a seed").test(crop("fruit.mandarin").textContent) && /4 red lanterns a crop/.test(crop("fruit.mandarin").textContent) && /1 red lantern a crop/.test(crop("flower.plum_blossom").textContent), "its crops priced by your level (level 30's), their red lanterns a crop");
    crop("fruit.mandarin").querySelector('.farmEventSeed[data-n="5"]').click();
    check(await until(() => /Bought 5 mandarin seeds: they're with your seeds\./.test(said())) && me.items["seed.fruit.mandarin"] === 5 && me.wallet.gold === 50000000 - 5 * p30.seed, "Buy 5: \"Bought 5 mandarin seeds\", paid at level 30's price (" + said() + ")");
    let a = await Server.farmAct([0], "plant", "fruit.mandarin", "e1");
    check(a.done.length === 1, "a mandarin planted while it's on");
    FB.farmShift += 22 * H;
    a = await Server.farmAct([0], "harvest", null, "e2");
    check(a.done[0].lanterns === 4 && me.totals["event:lunar_2027"] === 4 && me.wallet.red_lanterns === 4 && me.ledger.some((l) => l.money === "red_lanterns" && l.reason === "Red lanterns from your crops"), "its harvest: 4 red lanterns, earned and held, one ledger line");
    await Server.farmAct([1], "plant", "fruit.mandarin", "e3");
    me.items["fertiliser.fast"] = 2;
    a = await Server.farmAct([1], "feed_fast", null, "e4");
    check(!a.done.length && a.skipped[0].why === "event" && me.items["fertiliser.fast"] === 2, "fast fertiliser refused on an event's crop (nothing bought with gems speeds red lanterns)");

    // ----- the steps: all at once, then one; the stall -----
    me.totals["event:lunar_2027"] = 50;
    me.wallet.red_lanterns = 160;
    check(await open() && /3/.test((place("event").querySelector(".farmDot") || {}).textContent || "") && /3 steps to claim/.test(place("event").getAttribute("aria-label")), "three steps reached: the place's dot, in words");
    await eventPlace();
    check(/Red lanterns: 50 earned in all · 160 to spend at the stall\./.test(panel().textContent) && step(3).querySelector(".farmEventClaim") && !step(4).querySelector(".farmEventClaim") && /Next: step 4, 20 more red lanterns\./.test(panel().textContent), "50 earned, 160 held; steps 1 to 3 to claim; the next step's red lanterns");
    panel().querySelector(".farmEventClaimAll").click();
    check(await until(() => /^Steps 1, 2 and 3: 6 \w[\w ]* seeds, 3 bags of fertiliser and [\d,]+ farm gold\./.test(said())) && ["1", "2", "3"].every((n) => me.claims.has("event:lunar_2027:" + n)), "Claim all: \"Steps 1, 2 and 3: …\" (" + said() + ")");
    check(await until(() => /Claimed/.test(step(1).textContent) && !step(1).querySelector("button")) && !place("event").querySelector(".farmDot"), "claimed: said in the row, its button gone, no dot");
    ware("seeds").querySelector(".farmEventBuy").click();
    check(await until(() => /^Bought: 5 mandarin seeds\./.test(said())) && me.wallet.red_lanterns === 135 && me.items["seed.fruit.mandarin"] === 8, "the stall: 5 mandarin seeds for 25 red lanterns (" + said() + ")");
    me.wallet.red_lanterns = 160;
    await open();
    await eventPlace();
    ware("post").querySelector(".farmEventBuy").click();
    check(await until(() => /The red lantern post is yours: it's in Build\./.test(said())), "the stall: the post bought (" + said() + ")");
    check(asked.some((q) => /^Buy a red lantern post for Build for 150 red lanterns\? \| You'll have 10 red lanterns left to spend\. Your steps stay as they are\./.test(q)) && me.wallet.red_lanterns === 10 && me.totals["event:lunar_2027"] === 50 && (FB.earned || []).some((r) => r.user === fay.id && r.item === "garden.event_lantern_post" && r.source === "farm_event"), "asked first; 150 spent, steps not taken back; earned for Build by the event");
    check(await until(() => /Yours: it's in Build/.test(ware("post").textContent) && !ware("post").querySelector("button")) && ware("bags").querySelector(".farmEventBuy").disabled && ware("acorns").querySelector(".farmEventBuy").disabled && /20 red lanterns/.test(ware("bags").textContent), "the post: Yours; the rest by what you have (10 left: the bags' 20 too many)");
    // (the last step: the border, in the Field tab once it's yours, never sold)
    const fieldRow = () => panel() && panel().querySelector('.farmFieldStyle[data-item="deco:border_redlantern"]');
    place("shop").click();
    await until(() => panel().querySelector('.farmShopTab[data-tab="field"]'));
    panel().querySelector('.farmShopTab[data-tab="field"]').click();
    check(await until(() => panel().querySelector(".farmFieldSpot")) && !fieldRow(), "the Field tab: the red lantern border not there before it's yours");
    me.totals["event:lunar_2027"] = 200;
    await open();
    await eventPlace();
    step(10).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 10: the red lantern border for your field and the goat lantern for Build\. It's in the Shop's Field tab: choose it there to show it\. The lantern's in Build now\./.test(said())) && me.fieldDecos.includes("border_redlantern") && FAKE_FARM.hasThing("garden.event_zodiac_goat"), "step 10: the red lantern border and 2027's goat lantern for Build (update 83) (" + said() + ")");
    place("shop").click();
    await until(() => panel().querySelector('.farmShopTab[data-tab="field"]'));
    panel().querySelector('.farmShopTab[data-tab="field"]').click();
    check(await until(() => fieldRow()) && /Yours: from Lunar New Year/.test(fieldRow().textContent) && !fieldRow().querySelector(".farmFieldBuy") && panel().querySelector('input[name="farm-field-border"][value="border_redlantern"]'), "then in the Field tab: Yours, from Lunar New Year; its choice");
    let refused = "";
    try { await Server.farmFieldDecoBuy("border_redlantern", "e5"); } catch (e) { refused = e.message; }
    check(/comes from its event, never for farm gold/.test(refused), "never bought with farm gold (" + refused + ")");
    // ----- the phone: every button 44 px -----
    await eventPlace();
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length && panel().querySelector(".farmEventBanner").getBoundingClientRect().width <= panel().getBoundingClientRect().width + 1, "every button at least 44 px; the banner within the window (" + small.map((b) => b.textContent + " " + b.getBoundingClientRect().height).join(", ") + ")");

    // ----- after it: the change said once, a step still claimed, a late harvest in farm gold -----
    me.items["seed.fruit.mandarin"] = 3;
    FB.farmShift = at("2027-02-22T02:00:00Z");
    const goldBefore = me.wallet.gold;
    check(await open() && await until(() => farmWin().querySelector(".farmEventEnd")), "after it: the end's card");
    const lg = rows.eventPrices.find((r) => r.crop === "fruit.mandarin" && r.level === 30);
    const endWords = farmWin().querySelector(".farmEventEnd").textContent;
    const lan = Math.round(lg.sell / 4); // (a red lantern: a quarter of a mandarin's sale)
    // (update 88: the stall's seeds bought earlier paid at their tokens' gold: the end gives back no more than that)
    const sp = Math.min(me.paid && me.paid["seed.fruit.mandarin"] !== undefined ? me.paid["seed.fruit.mandarin"] : lg.seed, lg.seed);
    check(endWords.includes("Lunar New Year is over for this year: 10 red lanterns turned into " + (10 * lan).toLocaleString("en-AU") + " farm gold; 3 mandarin seeds into " + (3 * sp).toLocaleString("en-AU") + " farm gold. It's back next year.") && sp < lg.seed && me.wallet.gold === goldBefore + 10 * lan + 3 * sp && !me.wallet.red_lanterns && !me.items["seed.fruit.mandarin"], "its words: red lanterns into farm gold at your level's price, the stall's seeds back at what their red lanterns were worth (" + endWords + ")");
    farmWin().querySelector(".farmEventEnd .farmGiftClose").click();
    check(await open() && !(await until(() => farmWin().querySelector(".farmEventEnd"), 1500)), "said once: not again when opened again");
    check(await eventPlace() && /^Over for this year: the steps you reached are still yours to claim\. Back every year\.$/.test(panel().querySelector(".farmEventWhen").textContent) && !panel().querySelector(".farmEventCrop") && !panel().querySelector(".farmEventStall"), "ended, steps waiting: the place stays, its crops and stall gone");
    step(4).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 4: 10 gems\./.test(said())), "a step claimed after the end (" + said() + ")");
    a = await Server.farmAct([1], "harvest", null, "e6");
    check(a.done.length === 1 && a.done[0].lanterns === 0 && me.ledger.some((l) => l.reason === "Red lanterns after the event" && l.change === 4 * lan), "a crop still growing at the end: its red lanterns paid in farm gold");
    me.items["seed.flower.plum_blossom"] = 1;
    a = await Server.farmAct([2], "plant", "flower.plum_blossom", "e7");
    check(!a.done.length && a.skipped[0].why === "the event is over" && me.items["seed.flower.plum_blossom"] === 1, "its seeds never planted after it: \"the event is over\"");

    // ----- the testers: start, end and reset on their own farm -----
    const owner = addUser("owner", "owner@drawlab.invalid", "password1");
    FB.farmShift = at("2026-11-02T02:00:00Z"); // (the full review: a fixed date, before 2027's event is coming or on, so the run's own date never matters)
    FB.me = owner;
    await Server.farmGet();
    const of = FB.farms[owner.id];
    of.level = 20;
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const admin = async () => { place("testing").click(); return until(() => panel() && panel().querySelector('.farmTesterRow[data-item="event"]')); };
    const tool = (w) => [...panel().querySelectorAll('.farmTesterRow[data-item="event"] button')].find((b) => b.textContent === w);
    check(await open() && await admin(), "a tester's Admin place: Events");
    tool("Start it now").click();
    check(await until(() => /^Lunar New Year 2027 is on for your farm now, for its days\./.test(said()) && place("event")), "Start it now: on for their farm (" + said() + ")");
    check(await eventPlace() && /^On now/.test(panel().querySelector(".farmEventWhen").textContent), "the Event place: on now, on their own dates");
    of.totals["event:lunar_2027"] = 12;
    of.wallet.red_lanterns = 12;
    await admin();
    tool("End it now").click();
    check(await until(() => farmWin().querySelector(".farmEventEnd") && /12 red lanterns turned into/.test(farmWin().querySelector(".farmEventEnd").textContent)), "End it now: the end's change, said");
    await admin();
    tool("Reset").click();
    check(await until(() => /The event's reset for your farm/.test(said()) && !place("event")) && !of.eventDays && !of.totals["event:lunar_2027"], "Reset: its red lanterns, steps and dates gone");
    check(!(FB.farms[fay.id].eventDays), "another player's farm untouched");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
