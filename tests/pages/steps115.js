// Sunrise: the Farm's stage 7c2a (Lunar New Year's premium side), on a phone's size, from the Dashboard's farm window:
// before update 78 nothing of it; before every row's there, "isn't ready yet"; its line and price, its
// rewards in words on each step; short of gems; bought (asked first: what's new, what's left; gems never buy steps); the
// free side claimed first, then step 2's premium reward still claimed; the lunar dragon fruit tree's seeds with the crops; every
// step: the moon gate, the lion, the coat; the coat put on a sheep in the ranch and taken off; every button 44 px.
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
    FB.farmShift = at("2027-02-08T02:00:00Z");
    await Server.farmGet();
    const me = FB.farms[kim.id];
    me.level = 30;
    me.wallet.gold = 50000000;
    me.wallet.gems = 180;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const step = (n) => panel() && panel().querySelector('.farmEventStep[data-item="step:' + n + '"]');
    const line = () => panel() && panel().querySelector('.farmEventPremiumLine');
    const getIt = () => line() && line().querySelector(".farmEventPremiumBuy");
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

    // ----- before update 78: nothing of it -----
    FB.farmPremiumOff = true;
    check(await open() && await eventPlace() && !line() && !panel().querySelector(".farmEventPremium"), "before update 78: no premium side in the Event place");
    // ----- update 78, before every row's there (update 79): it comes before the event -----
    FB.farmPremiumOff = false;
    FB.farmPremium2Off = true; // (update 78 alone: update 79's lanterns are steps116's)
    check(await open() && await eventPlace() && /The premium side isn't ready yet: it comes before the event\./.test(line().textContent) && !getIt(), "before every row's there: \"The premium side isn't ready yet\"");
    check(/Premium: the lunar dragon fruit tree/.test(step(2).textContent) && /Premium: a lion dance lion for Build and the New Year coat for a sheep/.test(step(10).textContent) && !step(1).querySelector(".farmEventPremium"), "each step's premium reward in words (step 10: two); none on step 1");
    // ----- ready: short of gems, then bought (the free side claimed first) -----
    FB.farmPremiumReady = true;
    me.totals["event:lunar_2027"] = 50;
    check(await open() && await eventPlace() && /300 gems for 5 more things on steps 2 to 10, reached by the same red lanterns\. Gems never buy steps\. You have 180 gems; it's 300\./.test(line().textContent) && getIt().disabled, "short of gems: \"You have 180 gems; it's 300.\", Get greyed (no route to buy, no nag)");
    panel().querySelector(".farmEventClaimAll").click();
    check(await until(() => /^Steps 1, 2 and 3:/.test(said())) && ["1", "2", "3"].every((n) => me.claims.has("event:lunar_2027:" + n)), "the free side's steps 1 to 3 claimed first");
    me.wallet.gems = 400;
    await open();
    await eventPlace();
    getIt().click();
    check(await until(() => /The premium side is yours/.test(said())) && me.wallet.gems === 100 && me.claims.has("event_premium:lunar_2027"), "bought: 300 gems (" + said() + ")");
    check(asked.some((q) => /^Get Lunar New Year's premium side for 300 gems\? \| You'll get 5 new things\. You'll have 100 gems left\. Gems never buy steps/.test(q)), "asked first: what's new, what's left, gems never buy steps");
    check(await until(() => /The premium side is yours this year/.test(line().textContent) && step(2).querySelector(".farmEventClaim")) && !step(1).querySelector(".farmEventClaim") && /1/.test((place("event").querySelector(".farmDot") || {}).textContent || ""), "bought after the free side: step 2's premium reward waits to be claimed (the dot says 1)");
    step(2).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 2: premium: the lunar dragon fruit tree\. Its seeds are with the event's crops here\./.test(said())) && (me.unlocks || []).includes("fruit.dragon_fruit"), "step 2: the lunar dragon fruit tree unlocked (" + said() + ")");
    const crop = (id) => panel() && panel().querySelector('.farmEventCrop[data-crop="' + id + '"]');
    check(await until(() => crop("fruit.dragon_fruit") && crop("fruit.dragon_fruit").querySelector(".farmEventSeed")) && !crop("flower.moon_cake_blossom"), "its seeds with the event's crops (moon cake blossom not yet)");
    crop("fruit.dragon_fruit").querySelector('.farmEventSeed[data-n="1"]').click();
    check(await until(() => /Bought 1 dragon fruit seed/.test(said())) && me.items["seed.fruit.dragon_fruit"] === 1, "a dragon fruit seed bought with farm gold (" + said() + ")");
    // ----- every step: the gate, the lion, the coat -----
    me.totals["event:lunar_2027"] = 200;
    await open();
    await eventPlace();
    panel().querySelector(".farmEventClaimAll").click();
    check(await until(() => /premium: the red moon gate for your field/.test(said()) && /premium: a lion dance lion for Build, premium: the New Year coat for a sheep/.test(said())), "every step: the moon gate, the lion, the coat (" + said() + ")");
    check(me.fieldDecos.includes("arch_moongate") && (FB.earned || []).some((r) => r.user === kim.id && r.item === "garden.event_lion" && r.source === "farm_event_premium") && me.unlocks.includes("new_year_coat") && me.unlocks.includes("flower.moon_cake_blossom"), "the gate yours, the lion earned by the premium side, the coat and moon cake blossom unlocked");
    // ----- the coat on a sheep in the ranch, and off -----
    await Server.farmBuyPaddock(null);
    await Server.farmBuyAnimal("sheep", null);
    await open();
    const ranchTab = () => farmWin().querySelector('.farmBedTab[data-view="ranch"]');
    check(await until(() => ranchTab()), "the ranch's view");
    ranchTab().click();
    const coatBtn = () => farmWin().querySelector(".farmCoat");
    check(await until(() => coatBtn()) && /Put on the New Year coat/.test(coatBtn().textContent), "a sheep's card: Put on the New Year coat");
    coatBtn().click();
    const sheep = me.ranch.animals.find((a) => a.kind === "sheep");
    check(await until(() => /is wearing the New Year coat now: red wool with gold dots and gold hooves\./.test(said())) && sheep.coat === "new_year_coat" && await until(() => /New Year coat/.test(farmWin().querySelector(".farmAnimalKind").textContent) && /Take off the coat/.test(coatBtn().textContent)), "the coat on: said, on its card (" + said() + ")");
    const small = [...farmWin().querySelectorAll(".farmCoat")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "the coat's button at least 44 px");
    coatBtn().click();
    check(await until(() => /coat is off/.test(said())) && !sheep.coat, "taken off again");
    // ----- the phone: every button in the Event place 44 px -----
    place("event").click();
    await until(() => panel() && panel().querySelector(".farmEventName"));
    const smallE = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!smallE.length, "every button in the Event place at least 44 px (" + smallE.map((b) => b.textContent).join(", ") + ")");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
