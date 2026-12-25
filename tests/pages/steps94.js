// Sunrise World: no daily limits, as many as you have (docs/design/GARDEN_FARM_PRD.md, stage L), on a computer: before
// update 47 the old server's words (3 fast bags a day, no Tricks part, the trick tools without counts); after it the
// Shop's Tricks part (its honest words; shut until you have a real friend; Buy 1 and Buy 5 at your level's price, the
// count held), the trick tools on a real friend's farm with their counts (× 4 becomes × 3 after a trick), "You have no
// weeds" with none (no pop-up), a trick on a lettuce refused (half an hour or more), the friend's log grouping a day's
// tricks on one line ("6 weeds, 6 bugs") with Block on it; fast fertiliser 4 times in a day, no "left today" words (a
// phone's size: steps84's every place, with a real friend, so the Tricks part too)
// (log and wait: fake.js's)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
const H = 3600 * 1000;
(async () => {
  try {
    const asked = [];
    window.confirm = (q) => (asked.push(String(q)), true);
    askYesNo = async (title, d) => (asked.push(String(title) + (d && d.words ? " " + d.words : "")), true);
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (Alex: a friend with a farm and an island of their own; Kim: a friend of a few hours, not a real friend yet)
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    FB.worlds = [{ id: "w-alex", owner: alex.id, name: "Alex's island", theme: "meadow", settings: {}, visitors: "friends", updated_at: new Date().toISOString() }];
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const panel = () => farmWin().querySelector(".farmPanel");
    const title = () => farmWin().querySelector(".farmTitle").textContent.trim();
    const tool = (k) => farmWin().querySelector('.farmTools [data-tool="' + k + '"]');
    const heads = () => [...panel().querySelectorAll("h4")].map((h) => h.textContent);
    // (stage S1: the Shop's tabs: the big bed, giant seeds and tricks are in Items)
    const shopTab = async (k) => {
      place("shop").click();
      await until(() => panel() && panel().querySelector('.farmShopTab[data-tab="seeds"]'));
      const t = panel().querySelector('.farmShopTab[data-tab="' + k + '"]');
      if (!t) return false;
      t.click();
      return until(() => t.getAttribute("aria-pressed") === "true");
    };
    const open = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      return until(() => S() && S().ready && farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const friendRow = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    const visitAlex = async () => {
      place("friends").click();
      await until(() => friendRow());
      friendRow().querySelector(".farmVisit").click();
      await until(() => title() === "Alex's farm");
      await wait(100);
    };
    const ago = (h) => FAKE_FARM.now() - h * H;
    const young = (p, crop) => Object.assign(p, { crop, cycle: 0, started: ago(0.2), skip: 0, fed: 0, picked: 0, start_tier: 0, tier: 0, fast: false, problems: [] });

    // ----- before update 47: the old server's words -----
    FB.farmTrickRewardsOff = true; // (stage 5c2: stage L's checks, before update 58 (a helper pulling their own weed, no XP for tricks))
    FB.farmLimitsOn = true;
    check(await open(), "the farm opens (before update 47)");
    const me = FB.farms[sam.id];
    me.level = 12;
    me.items["fertiliser.fast"] = 2;
    me.wallet.gold = 200000;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    me.totals.days = 5;
    FB.farms[alex.id].totals.days = 5; // (real friends: an old friendship, both farms played)
    const ar = FB.farms[alex.id].plotRows;
    young(ar[0], "veg.potato");
    young(ar[1], "veg.lettuce");
    ar[1].started = ago(1 / 60); // (a minute old: young, in its first half for 5 minutes)
    await open();
    await shopTab("items");
    check(await until(() => panel() && heads().includes("Gems")) && !heads().includes("Tricks") && /at most 3 a day/.test(panel().textContent), "before update 47: no Tricks part; fast fertiliser \"at most 3 a day\"");
    place("warehouse").click();
    check(await until(() => /3 a day/.test(panel().textContent)), "…the warehouse's bags say 3 a day");
    await visitAlex();
    check(tool("trickWeeds") && tool("trickWeeds").getAttribute("aria-label") === "Put a weed" && !tool("trickWeeds").querySelector(".farmCount"), "…on a real friend's farm the trick tools without counts");

    // ----- update 47 run: the farm's rows read again (as a page opened after it would) -----
    FB.farmLimitsOn = false;
    S().rows = await Server.farmRows();
    await open();
    await shopTab("items");
    check(await until(() => panel() && heads().includes("Tricks")), "after update 47: the Shop has a Tricks part");
    check(/A joke on a friend: they'll see it was you, and they lose a little of that crop if they don't pull it\./.test(panel().textContent), "…its honest words: they'll see it was you, they lose a little if they don't pull it");
    check(!/at most 3 a day/.test(panel().textContent), "…and fast fertiliser no longer says 3 a day");
    const trickRow = (item) => panel().querySelector('.farmTrickItem[data-item="' + item + '"]');
    const price = FAKE_FARM.G.trickPrice(FAKE_FARM.rows.levels, 12);
    check(trickRow("trick.weed") && trickRow("trick.bug") && new RegExp(FAKE_FARM.G.full(price) + " farm gold each").test(trickRow("trick.weed").textContent) && /you have 0/.test(trickRow("trick.weed").textContent), "…weeds and bugs at level 12's price (" + FAKE_FARM.G.full(price) + " farm gold each), you have 0");
    const gold0 = me.wallet.gold;
    trickRow("trick.weed").querySelector('.farmBuyTrick[data-n="5"]').click();
    check(await until(() => me.items["trick.weed"] === 5 && me.wallet.gold === gold0 - 5 * price), "Buy 5 weeds: 5 in the bag, 5 × the price paid");
    check(await until(() => trickRow("trick.weed") && /you have 5/.test(trickRow("trick.weed").textContent)) && /Bought 5 weeds/.test(said()), "…the Shop says you have 5; said (" + said() + ")");
    trickRow("trick.bug").querySelector('.farmBuyTrick[data-n="1"]').click();
    check(await until(() => me.items["trick.bug"] === 1), "Buy 1 bug");
    check(trickRow("trick.bug").querySelector('.farmBuyTrick[data-n="1"]').getAttribute("aria-label") === "Buy 1 bug for " + FAKE_FARM.G.full(price) + " farm gold", "…its button's name says what and for how much");
    check(!Object.keys(me.counts[FAKE_FARM.day()] || {}).includes("buy"), "…never counted as \"buy\" (the main task's seeds)");
    place("warehouse").click();
    check(await until(() => panel()) && !/weed|bug/i.test([...panel().querySelectorAll(".farmItemName")].map((x) => x.textContent).join(" ")), "the warehouse never lists weeds or bugs");

    // ----- on Alex's farm: the counts on the tools, a trick from the bag, none left said, a lettuce refused -----
    ar[1].started = FAKE_FARM.now() - 60 * 1000; // (Alex's lettuce a minute old: young, in its first half)
    await visitAlex();
    check(/Put a weed × 5/.test(tool("trickWeeds").getAttribute("aria-label")) && /× 5/.test(tool("trickWeeds").textContent) && /Put a bug × 1/.test(tool("trickBugs").getAttribute("aria-label")), "the trick tools show how many you have (× 5, × 1)");
    tool("trickWeeds").click();
    plotEl(0).click();
    check(await until(() => /You put a weed on Alex's potato/.test(said())) && me.items["trick.weed"] === 4, "a weed on Alex's young potato: one from the bag (" + said() + ")");
    check(await until(() => /Put a weed × 4/.test(tool("trickWeeds").getAttribute("aria-label"))), "…the tool says × 4 now");
    // (helping after update 47: no word about a day's helping XP)
    tool("helpAll").click();
    check(await until(() => /You helped Alex/.test(said())) && /friends' tricks give no XP/.test(said()) && !/today/.test(said()), "Help all pulls Sam's own weed: no XP, and no \"today\" (" + said() + ")");
    tool("trickWeeds").click(); // (let go)
    tool("trickBugs").click();
    plotEl(1).click();
    check(await until(() => /half an hour or more/.test(said())) && me.items["trick.bug"] === 1, "a bug on Alex's lettuce (10 minutes): refused, nothing used (" + said() + ")");
    plotEl(0).click();
    check(await until(() => /You put a bug on Alex's potato/.test(said())) && !me.items["trick.bug"], "a bug on the potato: the bag's last one");
    check(await until(() => !tool("trickBugs").getAttribute("aria-pressed") || tool("trickBugs").getAttribute("aria-pressed") === "false"), "…the bug tool let go: none left");
    asked.length = 0;
    tool("trickBugs").click();
    check(await until(() => /You have no bugs/.test(said())) && !asked.length && tool("trickBugs").getAttribute("aria-pressed") === "false", "with none: \"You have no bugs\", no question, nothing held");

    // ----- the log: each trick's kind kept; a friend's tricks on one day on one line, Block on it -----
    FB.me = alex;
    const alexLog = await Server.farmLog();
    FB.me = sam;
    check(alexLog.filter((x) => x.what === "trick" && x.who === sam.id).map((x) => x.kind).sort().join() === "bugs,weeds", "Alex's log knows each trick's kind (a weed, a bug)");
    farmWin().querySelector(".farmNav .farmBack").click();
    await until(() => title() !== "Alex's farm");
    // (Sam's own log: 6 weeds and 6 bugs from Alex today, and one from before update 47 (no kind))
    for (let i = 0; i < 6; i++) for (const k of ["weeds", "bugs"]) { FAKE_FARM.log(me, alex.id, "trick", 1); Object.assign(me.log[me.log.length - 1], { plot: 0, crop: "veg.potato", kind: k }); }
    FAKE_FARM.log(me, alex.id, "trick", 1);
    Object.assign(me.log[me.log.length - 1], { plot: 0, crop: "veg.potato", kind: null });
    await open();
    place("friends").click();
    const trickLines = () => [...panel().querySelectorAll(".farmLog")].filter((r) => /played tricks? on your/.test(r.textContent));
    check(await until(() => trickLines().length === 1) && /Alex played tricks on your crops: 6 weeds, 6 bugs, 1 trick/.test(trickLines()[0].textContent), "your log: Alex's 13 tricks today on one line, \"6 weeds, 6 bugs, 1 trick\" (" + (trickLines()[0] || {}).textContent + ")");
    const blockIt = trickLines()[0].querySelector(".farmBlockTricks");
    check(blockIt && blockIt.getAttribute("aria-label") === "Block Alex" && blockIt.getBoundingClientRect().height >= 44 - 0.5, "…with Block on the line itself (Block Alex, 44 px)");

    // ----- fast fertiliser: 4 in a day, no "left today" -----
    const mr = me.plotRows;
    Object.assign(mr[1], { crop: "veg.potato", cycle: 0, started: ago(1), skip: 0, fed: 0, picked: 0, start_tier: 0, fast: false, problems: [] });
    me.items["fertiliser.fast"] = 5;
    await open();
    check(tool("fast") && /Fast fertiliser × 5/.test(tool("fast").getAttribute("aria-label")), "the fast tool: × 5");
    tool("fast").click();
    for (let i = 1; i <= 4; i++) {
      asked.length = 0;
      plotEl(1).click();
      await until(() => mr[1].skip === i * 4 * 3600);
      if (i === 1) check(asked.some((q) => /friends can pick from then\. 4 left after this\./.test(q)) && !asked.some((q) => /today/.test(q)), "asked first: the bags left after this (4), never \"today\" (" + asked.join(" | ") + ")");
    }
    check(mr[1].skip === 16 * 3600 && me.items["fertiliser.fast"] === 1, "4 bags on one day: all used (16 hours off)");
    check(/Fast fertiliser: ready 4 h sooner\./.test(said()) && !/today/.test(said()), "…said without \"today\" (" + said() + ")");
    tool("fast").click();

    // ----- the Tricks part shut until a real friend (a phone's size: steps84, which has a real friend, checks every place) -----
    FB.friendships = FB.friendships.filter((x) => !(x.requester === sam.id && x.addressee === alex.id));
    await open();
    await shopTab("items");
    check(await until(() => panel() && heads().includes("Tricks")) && /Tricks open once you've been friends a day with someone who plays their farm\./.test(panel().textContent) && !panel().querySelector(".farmTrickItem"), "no real friend: the Tricks part says when it opens, nothing to buy");
    log("DONE");
  } catch (e) {
    log("FAIL", "steps94 threw: " + (e && e.stack ? e.stack : e));
    log("DONE");
  }
})();
