// Sunrise: the Farm's stage 7c2b (the premium side's paddock lanterns), on a phone's size, from the Dashboard's farm
// window: with update 79 every premium row's there, so a player can buy it (6 new things); step 8's red paper lanterns
// wait without the paddock ("Ready once you have the paddock": no Claim, no dot), the rest of the steps still claimed;
// with the paddock, claimed and in the paddock's decorations; the merchant never brings them; every button 44 px.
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
    const lou = addUser("lou", "lou@drawlab.invalid", "password1");
    lou.display_name = "Lou";
    FB.me = lou;
    FB.farmShift = at("2027-02-08T02:00:00Z");
    await Server.farmGet();
    const me = FB.farms[lou.id];
    me.level = 30;
    me.wallet.gold = 50000000;
    me.wallet.gems = 400;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const step = (n) => panel() && panel().querySelector('.farmEventStep[data-item="step:' + n + '"]');
    const line = () => panel() && panel().querySelector(".farmEventPremiumLine");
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

    // ----- update 79: every row there, a player buys it -----
    check(await open() && await eventPlace() && /300 gems for 6 more things on steps 2 to 10/.test(line().textContent) && /Premium: red paper lanterns|Premium: the red paper lanterns for your paddock/.test(step(8).textContent), "every premium row there: 6 more things; step 8's lanterns for the paddock");
    line().querySelector(".farmEventPremiumBuy").click();
    check(await until(() => /The premium side is yours/.test(said())) && me.claims.has("event_premium:lunar_2027"), "a player buys it now (" + said() + ")");
    // ----- no paddock: step 8's lanterns wait; the rest claimed -----
    me.totals["event:lunar_2027"] = 200;
    await open();
    await eventPlace();
    check(/Ready once you have the paddock/.test(step(8).textContent), "step 8 without the paddock: \"Ready once you have the paddock\"");
    panel().querySelector(".farmEventClaimAll").click();
    check(await until(() => /premium: the lunar dragon fruit tree/.test(said())) && !me.claims.has("event:lunar_2027:8:p") && me.claims.has("event:lunar_2027:10:p"), "Claim all: every step but the lanterns (" + said() + ")");
    check(await until(() => !step(8).querySelector(".farmEventClaim") && !panel().querySelector(".farmEventClaimAll")) && !place("event").querySelector(".farmDot"), "the waiting lanterns: no Claim, no dot");
    // ----- the paddock: the lanterns claimed, in the paddock -----
    await Server.farmBuyPaddock(null);
    await open();
    await eventPlace();
    check(await until(() => step(8).querySelector(".farmEventClaim")) && /1/.test((place("event").querySelector(".farmDot") || {}).textContent || ""), "with the paddock: step 8's Claim, the dot");
    step(8).querySelector(".farmEventClaim").click();
    check(await until(() => /^Step 8: premium: the red paper lanterns for your paddock/.test(said())) && (me.decos || []).includes("lanterns_red"), "the lanterns claimed: in the paddock's decorations (" + said() + ")");
    // ----- the merchant never brings them -----
    const pick = FAKE_FARM.decoAfter(me, null, null);
    check(pick !== "lanterns_red", "the merchant's decoration turn never the lanterns (" + pick + ")");
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
