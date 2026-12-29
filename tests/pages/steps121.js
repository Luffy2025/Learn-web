// Sunrise: the Farm's stage 7g3 (Mid-Autumn's premium side: update 87), on a phone's size, from the Dashboard's farm
// window: before update 87 no premium side for Mid-Autumn; then its line (300 gems for 6 more things) and each step's
// premium reward in words (the moonlit pomelo tree, the moon palace osmanthus, the jade rabbit caps, the paper moons, a jade
// rabbit with its mortar, the moonlight coat for an alpaca); bought (asked first); Claim all: everything but the paper
// moons (waiting for the paddock: "Ready once you have the paddock"); the moonlit pomelo's seeds with the event's crops;
// every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
const at = (iso) => Date.parse(iso) - Date.now();
(async () => {
  try {
    window.confirm = () => true;
    const asked = [];
    askYesNo = async (q) => (asked.push(q), true);
    const mia = addUser("mia", "mia@drawlab.invalid", "password1");
    mia.display_name = "Mia";
    FB.me = mia;
    FB.farmShift = at("2027-09-10T02:00:00Z");
    FB.farmMidPremiumOff = true;
    await Server.farmGet();
    const me = FB.farms[mia.id];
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
    // ----- before update 87: Mid-Autumn's free side only -----
    check(await open() && await eventPlace() && /^Mid-Autumn/.test(panel().querySelector(".farmEventName").textContent) && !line() && !/Premium/.test(step(2).textContent), "before update 87: Mid-Autumn without a premium side");
    // ----- update 87: its line and each step's reward -----
    FB.farmMidPremiumOff = false;
    check(await open() && await eventPlace() && line() && /300 gems for 6 more things on steps 2 to 10, reached by the same moon lanterns/.test(line().textContent), "its premium line: 300 gems for 6 more things, the same moon lanterns (" + (line() ? line().textContent : "none") + ")");
    check(/Premium: the moonlit pomelo tree/.test(step(2).textContent) && /Premium: the moon palace osmanthus/.test(step(4).textContent) && /Premium: the jade rabbit caps for your field/.test(step(6).textContent) && /Premium: the paper moons for your paddock/.test(step(8).textContent), "steps 2, 4, 6 and 8: the two plants, the rabbit caps, the paper moons");
    check(/Premium: a jade rabbit with its mortar for Build and the moonlight coat for an alpaca/.test(step(10).textContent), "step 10: a jade rabbit with its mortar and the moonlight coat for an alpaca (" + step(10).textContent + ")");
    // ----- bought, asked first -----
    line().querySelector(".farmEventPremiumBuy").click();
    check(await until(() => /The premium side is yours/.test(said())) && me.claims.has("event_premium:midautumn_2027") && me.wallet.gems === 100 && /^Get Mid-Autumn's premium side for 300 gems\?/.test(asked[asked.length - 1]), "bought for 300 gems, asked first");
    // ----- Claim all: everything but the paper moons, waiting for the paddock -----
    me.totals["event:midautumn_2027"] = 200;
    await open();
    await eventPlace();
    check(/Ready once you have the paddock/.test(step(8).textContent), "step 8 without the paddock: \"Ready once you have the paddock\"");
    panel().querySelector(".farmEventClaimAll").click();
    check(await until(() => /premium: the moonlit pomelo tree/.test(said())) && /It goes on an alpaca: alpacas come at level 32\./.test(said()) && /The jade rabbit with its mortar is in Build now\./.test(said()) && (me.unlocks || []).includes("fruit.moonlit_pomelo") && (me.unlocks || []).includes("moonlight_coat") && (me.fieldDecos || []).includes("caps_rabbit") && FAKE_FARM.hasThing("garden.event_mortar_rabbit") && !(me.decos || []).includes("paper_moons"), "Claim all: the plants, coat, caps and mortar rabbit; the paper moons wait (" + said() + ")");
    await open();
    await eventPlace();
    check(panel().querySelector('.farmEventCrop[data-crop="fruit.moonlit_pomelo"]') && /Moonlit pomelo tree/.test(panel().textContent), "the moonlit pomelo tree's seeds with the event's crops");
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
