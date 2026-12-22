// Sunrise World: the farm's friends (docs/design/GARDEN_FARM_PRD.md, stage 3a), on a computer: the Friends place in the
// farm window (your friends who have a farm, a sign when theirs needs a hand; a friend whose island is set to Nobody
// can visit isn't there); visiting a friend's farm in the same window (their field, their name and level, nothing of
// their money; Back to my farm; Help all; tapping a crop that needs a hand helps it: your XP, their log); your farm's log
// (who visited and helped; a Thank you for help, not for a visit; once); in World, on a friend's home island, their
// field shows their plants (read without logging a visit), the Garden button opens their farm, and your own farm never
// shows on their field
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
    const row = () => panel().querySelector('[data-friend="' + alex.id + '"]');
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
    check(helpRow.querySelector(".farmThank").getAttribute("aria-label") === "Thank Alex for helping", "…its Thank you says who for");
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
    const list = () => garden().drawn.list.map((p) => p.id);
    check(garden().friend.name === "Sam" && list().includes("p2") && !list().includes("p0") && !list().includes("p1"), "…Sam's plants on it (the radish on plot 3), not Alex's own (" + list().filter((x) => x[0] === "p").join() + ")");
    check(samLog() === visits0, "…just looked at: no visit in Sam's log for walking there");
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
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
