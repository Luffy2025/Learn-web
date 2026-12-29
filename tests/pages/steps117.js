// Sunrise: the Admin panel's "Start over" (update 82), on a phone's size, from the Dashboard's farm window: a tester's
// farm at a high level with farm gold, gems, seeds, a paddock and things earned for Build; asked first ("Keep my farm"
// keeps everything); "Start over" makes it new at level 1 with only a new farm's gold and seeds, the farm-earned things
// gone (other things kept), another player's farm untouched; a player who isn't a tester never sees it; every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    let answer = false;
    const asked = [];
    askYesNo = async (q, o) => (asked.push(q + " | " + ((o && o.yes) || "") + " | " + ((o && o.no) || "")), answer);
    // another player's farm, never touched
    const pat = addUser("pat", "pat@drawlab.invalid", "password1");
    FB.me = pat;
    await Server.farmGet();
    FB.farms[pat.id].level = 12;
    FB.farms[pat.id].wallet.gold = 9999;
    const owner = addUser("owner", "owner@drawlab.invalid", "password1");
    owner.display_name = "Owner";
    FB.me = owner;
    await Server.farmGet();
    const start = JSON.parse(JSON.stringify({ gold: FB.farms[owner.id].wallet.gold, items: FB.farms[owner.id].items }));
    const me = FB.farms[owner.id];
    me.level = 60;
    me.xp = FAKE_FARM.level(60).total;
    me.wallet.gold = 5000000;
    me.wallet.gems = 700;
    me.items["seed.veg.carrot"] = 40;
    FB.earned = [{ user: owner.id, item: "garden.event_lion", source: "farm_event" }, { user: owner.id, item: "garden.bench", source: "shop" }, { user: pat.id, item: "garden.event_lion", source: "farm_event" }];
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
    const admin = async () => { place("testing").click(); return until(() => panel() && panel().querySelector('.farmTesterRow[data-item="start_over"]')); };
    const go = () => panel().querySelector(".farmStartOver");
    check(await open() && await admin(), "a tester's Admin place: Start over");
    check(go() && go().textContent === "Start over", "its button: \"Start over\"");
    // ----- asked first: "Keep my farm" keeps everything -----
    go().click();
    await wait(400);
    check(asked.length === 1 && /^Start your farm over at level 1\? \| Start over \| Keep my farm$/.test(asked[0]), "asked first (" + asked[0] + ")");
    check(FB.farms[owner.id] === me && me.level === 60 && me.wallet.gold === 5000000, "\"Keep my farm\": nothing changed");
    // ----- yes: the farm made new at level 1 -----
    answer = true;
    go().click();
    check(await until(() => /Your farm has started over at level 1/.test(said())), "Start over: said (" + said() + ")");
    const nf = FB.farms[owner.id];
    check(nf !== me && nf.level === 1 && nf.xp === 0, "a new farm at level 1");
    check(nf.wallet.gold === start.gold && !nf.wallet.gems && JSON.stringify(nf.items) === JSON.stringify(start.items), "only a new farm's gold and seeds (" + nf.wallet.gold + ", " + JSON.stringify(nf.items) + ")");
    check(!FB.earned.some((r) => r.user === owner.id && r.source === "farm_event") && FB.earned.some((r) => r.user === owner.id && r.item === "garden.bench"), "the farm-earned things gone, others kept");
    check(FB.farms[pat.id].level === 12 && FB.farms[pat.id].wallet.gold === 9999 && FB.earned.some((r) => r.user === pat.id), "another player's farm untouched");
    check(await until(() => /\b1\b/.test((farmWin().querySelector(".farmLevel") || farmWin()).textContent)), "the window shows the new farm");
    const small = [...panel().querySelectorAll("button")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every button at least 44 px");
    // ----- a player who isn't a tester never sees it -----
    let threw = "";
    FB.me = pat;
    try { await Server.farmTester("start_over", {}, null); } catch (e) { threw = e.message; }
    check(/testers only/.test(threw) && FB.farms[pat.id].level === 12, "not a tester: refused, nothing changed");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
