// Sunrise World: the Farm's stage 5c2 (weeds and bugs that reward both), on a computer: before update 58 the old words
// (no reward); a bug on a real friend's crop (your XP and gold, how long they have); a friend's weed on yours (its words:
// pull it by…), pulled in time (your reward said); a bug left past its quarter (its words: slowing the crop, ready later),
// pulled late (still the reward); helping a friend pull another friend's weed (a tenth, said); the Shop's words.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    FB.farmF2Off = true; // (stage F2: this stage's own rules, from before update 70; its own checks after them)
    window.confirm = () => true;
    askYesNo = async () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (Alex and Kim: real friends with farms of their own)
    const mk = async (name) => {
      const u = addUser(name, name + "@drawlab.invalid", "password1");
      u.display_name = name[0].toUpperCase() + name.slice(1);
      FB.me = u;
      await Server.farmGet();
      return u;
    };
    const alex = await mk("alex");
    const kim = await mk("kim");
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" }, { requester: kim.id, addressee: alex.id, status: "accepted" }, { requester: kim.id, addressee: sam.id, status: "accepted" });
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const tool = (k) => farmWin().querySelector('.farmTools [data-tool="' + k + '"]');
    const title = () => farmWin().querySelector(".farmTitle").textContent.trim();
    const open = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const home = async () => {
      if (farmWin() && farmWin().querySelector(".farmBack")) {
        farmWin().querySelector(".farmBack").click();
        await until(() => !/'s farm$/.test(title()));
      }
    };
    const visitAlex = async () => {
      await open();
      await home();
      place("friends").click();
      const row = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
      await until(() => row());
      row().querySelector(".farmVisit").click();
      return until(() => title() === "Alex's farm" && plotEl(0));
    };
    const H = 3600000;
    check(await open(), "the farm opens");
    const me = FB.farms[sam.id];
    const af = FB.farms[alex.id];
    for (const f of [me, af, FB.farms[kim.id]]) Object.assign(f, { level: 20 }), (f.totals.days = 5), Object.assign(f.items, { "trick.weed": 3, "trick.bug": 3, "seed.veg.potato": 10 });
    // (potatoes planted on Alex's and on yours)
    FB.me = alex;
    await Server.farmAct([0, 1], "plant", "veg.potato", null);
    FB.me = sam;
    await Server.farmAct([0, 1, 2], "plant", "veg.potato", null);
    for (const f of [me, af]) for (const p of f.plotRows) if (p.crop) p.problems = []; // (only the tricks)
    FB.farmShift = (FB.farmShift || 0) + 2.5 * H; // (sprouted: tricks once a crop has (update 58))

    // ----- before update 58: the old words, nothing for a trick -----
    FB.farmTrickRewardsOff = true;
    check(await visitAlex(), "Alex's farm (before update 58)");
    const g0 = me.wallet.gold;
    tool("trickWeeds").click();
    plotEl(0).click();
    check(await until(() => /^You put a weed on Alex's potato\.$/.test(said())) && me.wallet.gold === g0, "before update 58: a weed, nothing for it (" + said() + ")");
    FB.farmTrickRewardsOff = false;

    // ----- a bug on Alex's potato: your XP and gold, how long they have -----
    check(await visitAlex(), "Alex's farm");
    const g1 = me.wallet.gold;
    const x1 = me.xp;
    tool("trickBugs").click();
    plotEl(0).click();
    check(await until(() => /^You put a bug on Alex's potato\. \+[\d.]+ XP and [\d,]+ farm gold\. Alex has till .+ to pull it before it slows the crop\.$/.test(said())) && me.wallet.gold > g1 && me.xp > x1, "a bug down: your XP and gold, how long Alex has (" + said() + ")");
    tool("trickBugs").click(); // (let go)

    // ----- a friend's weed on yours: its words; pulled in time: your reward said -----
    FB.me = alex;
    await Server.farmTrick(sam.id, 0, "weeds", null);
    FB.me = sam;
    check((await open()) && (await home(), true), "your farm");
    // (a crop that needs tending is tended when tapped: its words are on the plot and in its spoken name)
    check(await until(() => /A weed from Alex: pulling it by .+ keeps this crop growing at full speed\. Pulling it gives you XP and farm gold\./.test(plotEl(0).getAttribute("aria-label") || "")), "your potato: \"A weed from Alex: pulling it by …\" in the plot's spoken name");
    const g2 = me.wallet.gold;
    plotEl(0).click();
    check(await until(() => /Pulling a friend's weed or bug: \+[\d.]+ XP and [\d,]+ farm gold\./.test(said())) && me.wallet.gold > g2, "tapped: pulled in time, your reward said (" + said() + ")");

    // ----- a bug left past its quarter: slowing the crop, ready later; pulled late: still the reward -----
    FB.me = alex;
    await Server.farmTrick(sam.id, 2, "bugs", null);
    FB.me = sam;
    FB.farmShift = (FB.farmShift || 0) + 7 * H; // (past a quarter of a potato's 21 hours)
    check((await open()) && (await home(), true), "your farm, 7 hours on");
    check(await until(() => /Alex's bug is slowing this crop to half speed: pull it to stop that \(you still get XP and farm gold\)\./.test(plotEl(2).getAttribute("aria-label") || "")), "the bug held: \"slowing this crop to half speed\"");
    const ready = (n) => FAKE_FARM.G.ripeAt(Object.assign({}, me.plotRows[n]), FAKE_FARM.crop("veg.potato"));
    check(ready(2) > ready(0) + 3 * H, "…ready later than the potato whose weed was pulled in time (" + Math.round((ready(2) - ready(0)) / 60000) + " minutes)");
    const g3 = me.wallet.gold;
    plotEl(2).click();
    check(await until(() => /Pulling a friend's weed or bug: \+[\d.]+ XP and [\d,]+ farm gold\./.test(said())) && me.wallet.gold > g3, "pulled late: still your reward (" + said() + ")");

    // ----- helping: Kim's weed on Alex's potato, pulled by you: a tenth, said -----
    FB.me = kim;
    await Server.farmTrick(alex.id, 1, "weeds", null);
    FB.me = sam;
    check(await visitAlex(), "Alex's farm again");
    const g4 = me.wallet.gold;
    tool("helpAll").click();
    check(await until(() => /You helped Alex/.test(said()) && /Pulling a friend's weed or bug: \+[\d.]+ XP and [\d,]+ farm gold\./.test(said())) && me.wallet.gold > g4, "you pull Kim's weed off Alex's potato: a tenth of Alex's reward, yours (" + said() + ")");
    check(af.plotRows[0].problems.some((x) => x.trick && !x.fixed), "…your own bug on Alex's other potato left (never your own)");

    // ----- the Shop's words -----
    farmWin().querySelector(".farmBack").click();
    await until(() => title() !== "Alex's farm");
    place("shop").click();
    await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="items"]'));
    panel().querySelector('.farmShopTab[data-tab="items"]').click();
    check(await until(() => /if they don't pull it within a quarter of the crop's growing time, it slows the crop for a while\. You both get a little for it\./.test(panel().textContent)), "the Shop's Tricks: the new words");
    // ----- stage F2 (update 70): a bug eats a little instead of slowing; whoever pulls it first; the Shop's words -----
    FB.farmF2Off = false;
    S().rows = await Server.farmRows(); // (the newest rows: grapes' power)
    await open();
    place("shop").click();
    await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="items"]'));
    panel().querySelector('.farmShopTab[data-tab="items"]').click();
    check(await until(() => panel().textContent.includes(FAKE_FARM.G.TRICK_SHOP_WORDS_70)) && /a weed slows the crop and a bug eats a little of its fruit/.test(panel().textContent) && /Whoever pulls it first, its owner or another friend/.test(panel().textContent), "update 70: the Shop's Tricks: a weed slows, a bug eats a little; whoever pulls it first");
    FAKE_FARM.empty(me.plotRows[3]);
    await Server.farmAct([3], "plant", "veg.potato", null);
    me.plotRows[3].problems = [];
    FB.farmShift = (FB.farmShift || 0) + 3 * H; // (sprouted)
    FB.me = alex;
    await Server.farmTrick(sam.id, 3, "bugs", null);
    FB.me = sam;
    check(me.plotRows[3].tricks.some((x) => x.kind === "bugs" && x.eats), "a bug put down from 70: it eats");
    check((await open()) && (await home(), true), "your farm");
    check(await until(() => /A bug from Alex: pulling it by .+ keeps it from eating this crop\. Whoever pulls it first gets XP and farm gold\./.test(plotEl(3).getAttribute("aria-label") || "")), "the bug's words: \"keeps it from eating this crop\"");
    FB.farmShift = (FB.farmShift || 0) + 7 * H; // (past its quarter)
    const before70 = FAKE_FARM.G.ripeAt(Object.assign({}, me.plotRows[3]), FAKE_FARM.crop("veg.potato"));
    check((await open()) && (await home(), true) && await until(() => /Alex's bug is eating some of this crop: pull it to stop that/.test(plotEl(3).getAttribute("aria-label") || "")) && Math.abs(before70 - (me.plotRows[3].started + FAKE_FARM.crop("veg.potato").grow * 1000)) < 2000, "left past its quarter: eating some of the crop, never slowing it");
    FB.farmShift = (FB.farmShift || 0) + 12 * H; // (ripe: the bug ate till then)
    await open();
    await home();
    const pot0 = me.items["veg.potato"] || 0;
    plotEl(3).click();
    check(await until(() => /Friends' bugs ate \d+: pull bugs early to save the rest\./.test(said())) && (me.items["veg.potato"] || 0) > pot0, "harvested: \"Friends' bugs ate N\" (" + said() + ")");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
