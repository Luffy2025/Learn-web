// Sunrise World: the farm's friends (docs/design/GARDEN_FARM_PRD.md, stage 3a), on a computer: the Friends place in the
// farm window (your friends who have a farm, a sign when theirs needs a hand; a friend whose island is set to Nobody
// can visit isn't there); visiting a friend's farm in the same window (their field, their name and level, nothing of
// their money; Back to my farm; Help all; tapping a crop that needs a hand helps it: your XP, their log); your farm's log
// (who visited and helped; a Thank you for help, not for a visit; once); in World, on a friend's home island, their
// field shows their plants (read without logging a visit), the Garden button opens their farm, and your own farm never
// shows on their field; stage 3b: picking, tricks, dogs; stage 3c: inviting a friend without a farm, who invited you, an
// invite's thanks, the welcome back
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
    window.confirm = () => true;
    FB.farmPickAllOff = true; // (stage P: this stage's own picking rules, from before update 60 (steps106 checks after it))
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (Alex: a friend with a farm (2 potatoes planted) and an island of their own)
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    alex.display_name = "Alex";
    FB.me = alex;
    await Server.farmGet();
    await Server.farmAct([0, 1], "plant", "veg.potato", null);
    FB.worlds = [{ id: "w-alex", owner: alex.id, name: "Alex's island", theme: "meadow", settings: {}, visitors: "friends", updated_at: new Date().toISOString() }];
    // (Sam: you, friends with Alex)
    const sam = addUser("sam", "sam@drawlab.invalid", "password1");
    sam.display_name = "Sam";
    FB.me = sam;
    FB.friendships.push({ requester: sam.id, addressee: alex.id, status: "accepted" });
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    FB.farmShift = 11 * H; // (half a potato's 21 hours: its problems have come)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button on your home island");
    button().click();
    check(await until(() => S() && S().ready && farmWin() && farmWin().open, 15000), "your farm opens");
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const title = () => farmWin().querySelector(".farmTitle").textContent.trim();
    const panel = () => farmWin().querySelector(".farmPanel");

    // ----- the Friends place (before update 39: said kindly) -----
    check(place("friends") && place("friends").getAttribute("aria-label") === "Friends", "a Friends place beside the warehouse, Shop, coins and tasks");
    FB.farmFriendsOff = true;
    place("friends").click();
    check(await until(() => /Friends' farms aren't ready on the server yet/.test(panel().textContent)), "before update 39: the Friends place says friends' farms aren't ready on the server yet");
    FB.farmFriendsOff = false;
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
    place("friends").click();
    const row = () => panel().querySelector('.farmFriend[data-friend="' + alex.id + '"]');
    check(await until(() => row()), "Friends: Alex is there (a friend with a farm)");
    check(/Alex/.test(row().textContent) && /level 1/.test(row().textContent) && /Needs a hand/.test(row().textContent), "…their name, level and a sign: their crops need a hand (" + row().textContent + ")");
    check(!/played|last|ago/i.test(row().textContent), "…not when they last played");
    check(/What you do there shows in their farm's log/.test(panel().textContent), "…and it says what you do there shows in their log");
    check(/Visit Alex's farm: it needs a hand/.test(row().querySelector(".farmVisit").getAttribute("aria-label")), "…its Visit button says whose farm, and the sign");

    // ----- visiting Alex's farm -----
    const xp0 = Number(S().data.farm.xp);
    row().querySelector(".farmVisit").click();
    check(await until(() => title() === "Alex's farm"), "Visit: the window shows Alex's farm (" + title() + ")");
    check(/You're visiting Alex's farm/.test(said()), "…said: you're visiting");
    check(farmWin().querySelector(".farmLevel").textContent === "Alex · level 1" && !farmWin().querySelector(".farmGold") && !farmWin().querySelector(".farmGems"), "…the top bar: their name and level, none of their farm gold or gems");
    check(farmWin().querySelectorAll(".farmNav button").length === 1 && farmWin().querySelector(".farmNav .farmBack").getAttribute("aria-label") === "Back to my farm", "…the places: just Back to my farm");
    check(farmWin().querySelectorAll(".farmTools button").length === 1 && farmWin().querySelector('.farmTools [data-tool="helpAll"]'), "…the tools: just Help all");
    check(/potato/.test(plotEl(0).getAttribute("aria-label")) && /not part of Alex's farm yet/.test(plotEl(23).getAttribute("aria-label")), "…their plots: plot 1 their potato; plot 24 not part of their farm yet");
    check(/^Alex's field/.test(farmWin().querySelector(".farmField").getAttribute("aria-label")), "…the field's name says whose it is");
    check((FB.farms[alex.id].log || []).filter((x) => x.what === "visit" && x.who === sam.id).length === 1, "Alex's log: Sam visited (once)");
    // (tapping a crop that needs a hand helps it)
    const come0 = FB.farms[alex.id].plotRows[0].problems.filter((x) => !x.fixed && x.at <= 11 / 21).length;
    plotEl(0).click();
    check(await until(() => /You helped Alex: \d+ problems? fixed \(\+\d+ XP\)\./.test(said())), "tapping their potato: helped (" + said() + ")");
    check(FB.farms[alex.id].plotRows[0].problems.every((x) => x.fixed || x.at > 11 / 21) && Number(S().data.farm.xp) === xp0 + come0, "…its problems that had come fixed on their farm; the XP yours (+" + come0 + ")");
    farmWin().querySelector('.farmTools [data-tool="helpAll"]').click();
    check(await until(() => /You helped Alex/.test(said()) && FB.farms[alex.id].plotRows[1].problems.every((x) => x.fixed || x.at > 11 / 21)), "Help all: their other potato helped too");
    await wait(200);
    farmWin().querySelector('.farmTools [data-tool="helpAll"]').click();
    check(await until(() => /Nothing on Alex's farm needs a hand right now/.test(said())), "Help all again: nothing needs a hand, said");
    // (the keys on a friend's farm: T is Help all; H harvests nothing; neither touches your own farm)
    const acts = [];
    const realAct = Server.farmAct;
    Server.farmAct = (...a) => (acts.push(a), realAct.apply(Server, a));
    farmWin().querySelector(".farmSaid").textContent = "";
    plotEl(0).dispatchEvent(new KeyboardEvent("keydown", { key: "h", bubbles: true }));
    plotEl(0).dispatchEvent(new KeyboardEvent("keydown", { key: "t", bubbles: true }));
    check(await until(() => /Nothing on Alex's farm needs a hand right now/.test(said())) && !acts.length, "on Alex's farm, T is Help all and H does nothing: your own farm untouched (" + acts.length + " calls on it)");
    Server.farmAct = realAct;
    check((FB.farms[alex.id].log || []).some((x) => x.what === "help" && x.who === sam.id), "Alex's log: Sam helped");
    // (back)
    farmWin().querySelector(".farmNav .farmBack").click();
    check(await until(() => title() === "Your farm" && place("friends") && place("friends").getAttribute("aria-pressed") === "true"), "Back to my farm: your farm again, on the Friends place");
    check(document.activeElement === place("friends") && /Back from Alex's farm/.test(said()), "…focus on Friends; said: back from Alex's farm");
    check(await until(() => row() && !/Needs a hand/.test(row().textContent)), "…Alex's sign gone: nothing of theirs needs a hand now");

    // ----- your farm's log: Thank you for help, not for a visit -----
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FAKE_FARM.log(FB.farms[sam.id], alex.id, "visit");
    FAKE_FARM.log(FB.farms[sam.id], alex.id, "help", 2);
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
    place("friends").click();
    const logRows = () => [...panel().querySelectorAll(".farmLog")];
    check(await until(() => logRows().length === 2), "your farm's log: Alex's visit and help");
    const helpRow = logRows().find((r) => /helped/.test(r.textContent));
    const visitRow = logRows().find((r) => /visited your farm/.test(r.textContent));
    check(helpRow && /Alex helped with your crops \(2 problems fixed\) · Today/.test(helpRow.textContent) && helpRow.querySelector(".farmThank"), "…\"Alex helped with your crops (2 problems fixed) · Today\", with a Thank you");
    check(visitRow && !visitRow.querySelector(".farmThank"), "…the visit has no Thank you (a thanks isn't a poke)");
    check(helpRow.querySelector(".farmThank").getAttribute("aria-label") === "Thank you, Alex, for helping", "…its Thank you says who for (its words first)");
    helpRow.querySelector(".farmThank").click();
    check(await until(() => /You thanked Alex\./.test(said())), "Thank you: said");
    check(await until(() => !panel().querySelector(".farmThank")) && (FB.farms[alex.id].log || []).some((x) => x.what === "thanks" && x.who === sam.id), "…in Alex's log; no Thank you left for today");

    // ----- a friend whose island is set to Nobody can visit: their farm is closed too -----
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FB.worlds.find((w) => w.id === "w-alex").visitors = "nobody";
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
    place("friends").click();
    check(await until(() => /None of your Sunrise friends has a farm yet/.test(panel().textContent)) && !row(), "Alex's island set to Nobody can visit: their farm isn't in your Friends place");
    FB.worlds.find((w) => w.id === "w-alex").visitors = "friends";
    // (restricted (reported 5 times): told, not "no friends")
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FB.restricted = [sam.id];
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
    place("friends").click();
    check(await until(() => /You can't visit friends' farms right now/.test(panel().textContent)), "restricted: the Friends place says you can't visit friends' farms right now");
    FB.restricted = [];
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());

    // ===== In World: Alex on Sam's home island (a friend's island, visiting) =====
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    // (the field drawn: its unbought plots' straw (plots 7 to 24), and any plants)
    const drawnField = () => garden().drawn && garden().drawn.field && garden().drawn.list.some((p) => p.id === "s23");
    check(await until(() => fieldOf() && drawnField(), 30000), "(Sam's field on Sam's island, drawn: field " + Boolean(fieldOf()) + ", 3D " + Boolean(garden().drawn) + ", " + (garden().drawn ? garden().drawn.list.length : "-") + " drawn, farm " + Boolean(S() && S().ready) + ")");
    // (Sam's farm: a radish on plot 3 only)
    await Server.farmGet();
    FAKE_FARM.give(FB.farms[sam.id], "seed.veg.radish", 1);
    // (update 47 (stage L): tricks come from your bag: Sam has 3 weeds and 3 bugs for the tricks below)
    FAKE_FARM.give(FB.farms[sam.id], "trick.weed", 3);
    FAKE_FARM.give(FB.farms[sam.id], "trick.bug", 3);
    await Server.farmAct([2], "plant", "veg.radish", null);
    const fields = worldShown.entries.filter((e) => e.a === "garden.farm_field").length;
    const g = worldGame;
    const was = g.session;
    FB.me = alex; // (the server answers as Alex now: Alex visiting Sam's island)
    const samLog = () => (FB.farms[sam.id].log || []).filter((x) => x.what === "visit" && x.who === alex.id).length;
    const visits0 = samLog();
    g.session = "visiting";
    garden().close();
    garden().open(g);
    check(await until(() => garden().friend && garden().friend.ready && drawnField() && garden().drawn.list.some((p) => p.id === "p2"), 20000), "Alex on Sam's home island: Sam's farm read, the field drawn");
    {
      // (stage H: by a friend's field the hotbar never turns into seeds: only your own field's are yours to plant)
      const f = worldShown.footOf(garden().drawn.field);
      worldWalk.goTo(f.x + (f.hz + 1) * Math.sin(f.r), f.z + (f.hz + 1) * Math.cos(f.r), 0);
      for (let i = 0; i < 3; i++) garden().tick(g, 0.6);
      check(garden().planting && !garden().planting.near && garden().planting.order === null, "stage H: by Sam's field, Alex's hotbar isn't seeds (only your own field's)");
    }
    const list = () => garden().drawn.list.map((p) => p.id);
    check(garden().friend.name === "Sam" && list().includes("p2") && !list().includes("p0") && !list().includes("p1"), "…Sam's plants on it (the radish on plot 3), not Alex's own (" + list().filter((x) => x[0] === "p").join() + ")");
    check(samLog() === visits0, "…just looked at: no visit in Sam's log for walking there");
    {
      // (stage 4a: a friend's better soil in 3D on their island: one tinted layer)
      FB.farms[sam.id].plotRows[2].tier = 1;
      garden().close();
      garden().open(g);
      check(await until(() => garden().friend && garden().friend.ready && garden().drawn && garden().drawn.drawn.soilCells.length === 1, 20000), "…Sam's Rich soil on plot 3: its tinted layer in 3D (" + JSON.stringify(garden().drawn ? garden().drawn.drawn.soilCells : null) + ")");
      FB.farms[sam.id].plotRows[2].tier = 0;
    }
    {
      // (the phone's budget on a friend's island, their field drawn (PERFORMANCE.md: Low, 150 draws, 300k triangles))
      await garden().drawn.setting;
      const fo = worldShown.footOf(fieldOf());
      worldWalk.goTo(fo.x, fo.z + fo.hz + 3, Math.PI);
      await wait(1500);
      const st = worldShown.view.stats();
      check(st.calls <= 150 && st.triangles <= 300000, "a friend's island with their field drawn: within the phone's budget (" + st.calls + " draws, " + Math.round(st.triangles / 1000) + "k triangles)");
    }
    check(await until(() => button() && !button().hidden), "…the Garden button shows there");
    button().click();
    check(await until(() => farmWin() && farmWin().open && title() === "Sam's farm", 15000), "Garden on Sam's island: Sam's farm opens in the window (" + (farmWin() ? title() : "") + ")");
    check(samLog() === visits0 + 1, "…that's a visit: in Sam's log");
    farmWin().querySelector(".farmNav .farmBack").click();
    check(await until(() => title() === "Your farm"), "Back to my farm: Alex's own farm in the window");
    await wait(300);
    check(list().includes("p2") && !list().includes("p0") && !list().includes("p1"), "…while the field in World still shows Sam's plants, never Alex's");
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    check(worldShown.entries.filter((e) => e.a === "garden.farm_field").length === fields, "no field of Alex's put down on Sam's island");
    // (back to Sam at home)
    FB.me = sam;
    g.session = was;
    garden().close();
    garden().open(g);
    check(await until(() => !garden().friend && S() && S().ready && drawnField() && garden().drawn.list.some((p) => p.id === "p2"), 20000), "Sam at home again: Sam's own farm drawn");
    // ===== Stage 3b: picking, tricks, guard dogs (the pretend server as update 40) =====
    FB.farms[sam.id].totals.days = 5;
    FB.farms[alex.id].totals.days = 5; // (real friends: an old friendship, both farms played)
    FB.farms[sam.id].level = 20; // (the day's picked worth at level 20: 17,000 farm gold)
    const ago = (h) => FAKE_FARM.now() - h * H;
    const potato = (p, hoursAgo) => Object.assign(p, { crop: "veg.potato", cycle: 0, started: ago(hoursAgo), skip: 0, fed: 0, picked: 0, problems: [] });
    const ar = FB.farms[alex.id].plotRows;
    potato(ar[0], 22); potato(ar[1], 22); potato(ar[2], 10); potato(ar[3], 22); potato(ar[4], 2.5); // (2.5 hours: sprouted, for tricks (update 58))
    const open = async () => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
      place("friends").click();
      await until(() => row());
    };
    const visitAlex = async () => {
      row().querySelector(".farmVisit").click();
      await until(() => title() === "Alex's farm");
      await wait(100);
    };
    // (before update 40: no picking, tricks or settings)
    FB.farmPickingOff = true;
    await open();
    check(!panel().querySelector(".farmDogsLine") && !/Something to pick/.test(row().textContent), "before update 40: no guard dogs' line, no pick sign");
    // (stage S1: and the Shop has no Pets tab)
    place("shop").click();
    check(await until(() => panel().querySelector('.farmShopTab[data-tab="seeds"]')) && !panel().querySelector('.farmShopTab[data-tab="pets"]'), "…and no Pets tab in the Shop");
    place("friends").click();
    await until(() => row());
    await visitAlex();
    check(farmWin().querySelectorAll(".farmTools button").length === 1, "…on Alex's farm just Help all");
    FB.farmPickingOff = false;
    await open();
    check(/Something to pick/.test(row().textContent) && /something to pick/.test(row().querySelector(".farmVisit").getAttribute("aria-label")), "Friends: Alex's farm has \"Something to pick\" (plain: no count)");
    await visitAlex();
    check(/a ripe one marked Pick to pick some/.test(said()) && farmWin().querySelector('.farmTools [data-tool="pickAll"]') && farmWin().querySelector('[data-tool="trickWeeds"]'), "visiting a real friend: Pick all and the tricks among the tools (tricks aren't a setting)");
    check(/you can pick some/.test(plotEl(0).getAttribute("aria-label")) && /Pick/.test(farmWin().querySelector('.farmMark[data-plot="0"]').textContent), "a ripe potato past its pick time: \"Pick\" on it, and in its name");
    plotEl(0).click();
    check(await until(() => /You picked 2 × Potato from Alex's farm/.test(said())), "tapping it picks it: \"You picked 2 × Potato from Alex's farm.\" (" + said() + ")");
    check(S().data.items["veg.potato"] >= 2 && (FB.farms[alex.id].log || []).some((x) => x.what === "pick" && x.who === sam.id && x.n === 2) && ar[0].picked === 2, "…into your warehouse; in Alex's log; 2 picked from the crop");
    check(!/you can pick some/.test(plotEl(0).getAttribute("aria-label")), "…picked once: not again");
    // (seen, not just said (the product owner): the crop rising from its plot with its count, a card over the field, and
    // the plot marked Picked)
    const toastText = () => (farmWin().querySelector(".farmToast") || {}).textContent || "";
    check(/You picked 2 × Potato!/.test(toastText()) && /\+2/.test((farmWin().querySelector(".farmRise") || {}).textContent || ""), "…seen: \"+2\" rising from the plot, and a card: \"You picked 2 × Potato!\" (" + toastText() + ")");
    check(/Picked/.test(farmWin().querySelector('.farmMark[data-plot="0"]').textContent) && farmWin().querySelector('.farmMark[data-plot="0"]').classList.contains("picked") && /you've picked some/.test(plotEl(0).getAttribute("aria-label")), "…and the plot marked Picked (in its name too)");
    check(!/you can pick some/.test(plotEl(2).getAttribute("aria-label")) && !/Pick/.test((farmWin().querySelector('.farmMark[data-plot="2"]') || {}).textContent || ""), "a growing potato: not marked Pick (as soon as it's ripe, it will be)");
    farmWin().querySelector('[data-tool="pickAll"]').click();
    check(await until(() => /You picked 4 × Potato/.test(said())), "Pick all: the other two (" + said() + ")");
    farmWin().querySelector('[data-tool="pickAll"]').click();
    check(await until(() => /Nothing picked\. Potato: you've picked it already\./.test(said())), "Pick all again: nothing picked, and why (" + said() + ")");
    // (a radish: too small ever to pick, said when tapped)
    Object.assign(ar[6] || (ar[6] = FAKE_FARM.empty({ plot: 6 })), { crop: "veg.radish", cycle: 0, started: ago(1), skip: 0, fed: 0, picked: 0, problems: [] });
    FB.farms[alex.id].plots = Math.max(FB.farms[alex.id].plots, 7);
    farmWin().querySelector(".farmNav .farmBack").click();
    await until(() => row());
    await visitAlex();
    plotEl(6).click();
    check(await until(() => /Nothing picked\. Radish: it's too small to pick: its owner keeps at least 70%/.test(said())), "a ripe radish: too small to pick, said why (" + said() + ")");
    // (a guard dog: said before you pick; catching you (its roll forced), said kindly)
    FB.farms[alex.id].dogs = [2];
    Object.assign(FAKE_FARM.settingsOf(alex.id), { dog: 2, food_until: FAKE_FARM.now() + 86400000 });
    potato(ar[5], 31);
    FB.farmRoll = 0;
    await open();
    await visitAlex();
    check(/A dog guards this farm/.test(farmWin().querySelector(".farmStats").textContent), "a guarded farm says \"A dog guards this farm\" before you pick");
    const goldBefore = Number(S().data.wallet.gold);
    plotEl(5).click();
    check(await until(() => /guard dog spotted you picking! The crop stays with them, and you gave them 160 farm gold/.test(said())), "spotted by the dog: said kindly (" + said() + ")");
    check(/Spotted by the guard dog!/.test(toastText()), "…and seen: a card with the dog (" + toastText() + ")");
    check(/Spotted/.test(farmWin().querySelector('.farmMark[data-plot="5"]').textContent) && !/Picked/.test(farmWin().querySelector('.farmMark[data-plot="5"]').textContent) && /guard dog spotted you here/.test(plotEl(5).getAttribute("aria-label")), "…the plot then says Spotted, not Picked (nothing was picked)");
    FB.farmRoll = undefined;
    // (tricks: every real friend may)
    check(farmWin().querySelector('[data-tool="trickWeeds"] .farmToolPic.sprite') && farmWin().querySelector('[data-tool="trickBugs"] .farmToolPic.sprite'), "the weed and bug tricks among the tools: their pictures on them");
    farmWin().querySelector('[data-tool="trickWeeds"]').click();
    check(/Holding a weed: tap one of Alex's young crops/.test(said()), "holding a weed: said");
    plotEl(4).click();
    const pests = (kind) => farmWin().querySelectorAll('.farmPest.' + kind + '[data-plot="4"]').length;
    check(await until(() => /You put a weed on Alex's potato/.test(said())), "a young potato: the weed put there (" + said() + ")");
    check(ar[4].problems.some((x) => x.trick && x.kind === "weeds") && (FB.farms[alex.id].log || []).some((x) => x.what === "trick" && x.who === sam.id), "…on Alex's crop, marked a trick; in Alex's log");
    check(pests("weed") === 1 && farmWin().querySelector(".farmPest.weed.pop") && /You put a weed/.test(toastText()), "…seen: a little weed drops onto the potato, and a card says so (" + toastText() + ")");
    farmWin().querySelector('[data-tool="trickBugs"]').click();
    plotEl(4).click();
    check(await until(() => /You put a bug on Alex's potato/.test(said())) && pests("bug") === 1 && pests("weed") === 1, "a bug on the same potato too (both on one plant: the product owner): a little bug on it (" + said() + ")");
    plotEl(4).click();
    check(await until(() => /You've put a bug on that crop already/.test(said())) && pests("bug") === 1, "a 2nd bug on it: no (once each a plant)");
    farmWin().querySelector('[data-tool="trickBugs"]').click();
    // (stage 4a: a friend's better soil shows on their field, and in its name)
    ar[0].tier = 2;
    await open();
    await visitAlex();
    check(await until(() => farmWin().querySelector('.farmSoilCell.t2[data-plot="0"]')) && /Dark loam/.test(plotEl(0).getAttribute("aria-label")), "a friend's Dark loam shows on their field, and in the plot's name");
    // (stage 4c: a friend's rare crop: only its owner picks it, said on the plot and when tapped)
    potato(ar[3], 22);
    ar[3].rare = true;
    await open();
    await visitAlex();
    check(/rare: only its owner picks it/.test(plotEl(3).getAttribute("aria-label")), "a friend's rare crop says only its owner picks it");
    plotEl(3).click();
    check(await until(() => /it's rare: only its owner picks it/.test(said())), "…tapped: not picked, and why (" + said() + ")");
    ar[3].rare = false;
    farmWin().querySelector(".farmNav .farmBack").click();
    await until(() => row());
    // (your settings: just your dogs: picking and tricks aren't settings (the product owner: a game feature nobody turns off))
    check(!panel().querySelector(".farmRestSwitch, .farmNoTricksRow, .farmTricks") && !/Rest switch|No more tricks|Nobody/.test(panel().textContent) && panel().querySelector(".farmDogsLine"), "your settings: no rest switch, no tricks choice, no \"no more tricks\": just your dogs");
    FB.farms[sam.id].dogs = [1];
    FAKE_FARM.settingsOf(sam.id).dog = 1;
    await open();
    // (stage S1: your guard dogs live in the Shop's Pets: the Friends place's line takes you there)
    check(/Your guard dogs: in the Shop's Pets/.test(panel().querySelector(".farmDogsLine").textContent), "the Friends place: a line saying your guard dogs are in the Shop's Pets");
    panel().querySelector(".farmToPets").click();
    check(await until(() => panel().querySelector('.farmShopTab[data-tab="pets"][aria-pressed="true"]') && panel().querySelector(".farmDog")), "…Open Pets: the Shop's Pets tab, your dog there");
    check(!/Biscuit/.test(farmWin().querySelector(".farmStats").textContent) && /not guarding: no food/.test(panel().querySelector(".farmDog").textContent), "your dog with no food: \"not guarding\" in your settings (plain words), nothing in the top bar (no standing nudge)");
    panel().querySelector('.farmDogFood[data-n="7"]').click();
    check(await until(() => /guarding, food till/.test(panel().querySelector(".farmDog").textContent) && /Biscuit: guarding/.test(farmWin().querySelector(".farmStats").textContent)), "7 days of food: Biscuit guards");
    // (the log's safety tools: Block and Report, Sunrise's own)
    FAKE_FARM.log(FB.farms[sam.id], alex.id, "trick", 1);
    Object.assign(FB.farms[sam.id].log[FB.farms[sam.id].log.length - 1], { plot: 0, crop: "veg.potato" });
    await open();
    const trickRow = () => [...panel().querySelectorAll(".farmLog")].find((r) => /played a trick on your potato/.test(r.textContent));
    check(await until(() => trickRow()), "your log: \"Alex played a trick on your potato\"");
    trickRow().querySelector(".farmSafety").open = true;
    check(!trickRow().querySelector(".farmNoTricks"), "More: no \"No more tricks from them\" (not a choice)");
    trickRow().querySelector(".farmSafety").open = true;
    trickRow().querySelector(".farmReport").click();
    check(await until(() => document.getElementById("reportDialog") && document.getElementById("reportDialog").open && /Report Alex/.test(document.getElementById("reportTitle").textContent)), "More → Report: Sunrise's own Report window, for Alex");
    document.getElementById("reportDialog").close();
    row().querySelector(".farmSafety").open = true;
    row().querySelector(".farmBlock").click();
    check(await until(() => (FB.blocks || []).some((b) => b.blocker === sam.id && b.blocked === alex.id) && !row()), "More → Block (asked first): Alex blocked, gone from your farm's friends (" + JSON.stringify(FB.blocks || []) + ", row " + Boolean(row()) + ", said: " + said() + ")");
    // ===== Stage 3c: inviting, the welcome back (the pretend server as update 41) =====
    const nina = addUser("nina", "nina@drawlab.invalid", "password1");
    nina.display_name = "Nina";
    FB.friendships.push({ requester: sam.id, addressee: nina.id, status: "accepted" });
    const reopen = async (friendsToo) => {
      if (farmWin()) { farmWin().querySelector(".dialogX").click(); await until(() => !farmWin()); }
      button().click();
      await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
      if (friendsToo) {
        place("friends").click();
        await until(() => panel().querySelector(".farmDogsLine"));
        await wait(300);
      }
    };
    const inviteRow = () => panel().querySelector('.farmInvitable[data-friend="' + nina.id + '"]');
    FB.farmInvitesOff = true;
    await reopen(true);
    check(!inviteRow() && !/Friends without a farm/.test(panel().textContent), "before update 41: no friends without a farm to invite");
    FB.farmInvitesOff = false;
    await reopen(true);
    check(await until(() => inviteRow()) && /Friends without a farm/.test(panel().textContent), "the Friends place: Nina (no farm yet) under \"Friends without a farm\", with Invite");
    check(!/\d/.test(panel().querySelector(".farmInvitable").closest(".farmList").previousElementSibling.textContent), "…no count in its heading");
    inviteRow().querySelector(".farmInvite").click();
    check(await until(() => /Invited: they'll see it when they open the farm/.test(inviteRow().textContent)) && /You invited Nina: they'll see it when they open the farm/.test(said()), "Invite: once, then \"Invited: they'll see it when they open the farm\"");
    check(!inviteRow().querySelector(".farmInvite") && !/\d/.test(inviteRow().textContent), "…no Invite again, and nothing of how they're getting on");
    // (Nina opens the farm: who invited her)
    FB.me = nina;
    await reopen(false);
    check(await until(() => /Sam invited you to the farm/.test(farmWin().querySelector(".farmNote").textContent)), "Nina opens the farm: \"Sam invited you to the farm.\"");
    FB.farms[nina.id].totals.days = 3;
    FB.me = sam;
    await reopen(false);
    check(await until(() => /Thanks for inviting Nina: 2 bags of fertiliser and 10 gems/.test(said())), "Nina's played on 3 days: Sam opens the farm: \"Thanks for inviting Nina: 2 bags of fertiliser and 10 gems.\"");
    await reopen(false);
    await wait(300);
    check(!/Thanks for inviting/.test(said()), "…said once");
    // (the welcome back: away 14 days)
    FB.farms[sam.id].played_day = FAKE_FARM.G.addDays(FAKE_FARM.day(), -14);
    await reopen(false);
    const welcome = () => farmWin().querySelector(".farmWelcome");
    check(await until(() => welcome()) && /Welcome back! A little gift: 6 × \w+ seeds and a bag of fertiliser/.test(welcome().textContent) && !/days?\b|away|missed/i.test(welcome().textContent), "away 14 days: a welcome back card (its words never name the days away or what was missed)");
    const bags = S().data.items.fertiliser || 0;
    welcome().querySelector(".farmWelcomeClaim").click();
    check(await until(() => !welcome() && /Claimed: 6 × \w+ seeds and a bag of fertiliser, in your warehouse/.test(said()) && (S().data.items.fertiliser || 0) === bags + 1), "Claim: in your warehouse; the card gone");
    await reopen(false);
    await wait(300);
    check(!welcome(), "…once a month");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
