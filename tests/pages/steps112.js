// Sunrise: the Farm's stage 7a (achievements), on a phone's size, from the Dashboard's farm window: before update 73 the
// Tasks place as it was (no tabs); after it, Today and Achievements, each with its count to claim; the stars and the
// three trophies; a row each (its stars in words, how far, the next star's reward, Claim named for its row); one not
// open yet; a claim's words and its gems; the bronze trophy at 10 stars (earned by achievements, said, shown); Today
// as before; every button 44 px.
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const card = () => document.getElementById("farmCard");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    const ada = addUser("ada", "ada@drawlab.invalid", "password1");
    ada.display_name = "Ada";
    FB.me = ada;
    await Server.farmGet();
    const me = FB.farms[ada.id];
    me.level = 9; // (under Farmer's first star, level 10)
    me.totals["kind:veg.potato"] = 1200; // (Harvester: two stars reached, none claimed)
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const panel = () => farmWin().querySelector(".farmPanel");
    const place = (key) => farmWin().querySelector('.farmPlace[data-place="' + key + '"]');
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    const tab = (k) => panel() && panel().querySelector('.farmTasksTabs [data-tab="' + k + '"]');
    const achRow = (n) => panel() && panel().querySelector('.farmAch[data-item="ach:' + n + '"]');
    const close = async () => { for (let i = 0; i < 3 && farmWin(); i++) { farmWin().querySelector(".dialogX").click(); await wait(50); } return until(() => !farmWin()); };
    const open = async () => {
      await close();
      card().click();
      return until(() => farmWin() && farmWin().open && plotEl(0), 15000);
    };
    const tasks = async () => {
      place("tasks").click();
      return until(() => panel() && panel().querySelector("h4, .farmTasksTabs"));
    };

    // ----- before update 73: the Tasks place as it was -----
    FB.farmAchOff = true;
    check(await open(), "the farm opens from the Dashboard");
    await tasks();
    check(!panel().querySelector(".farmTasksTabs") && /Main task/.test(panel().textContent) && !panel().querySelector(".farmAch"), "before update 73: no tabs, no achievements: the main task, the day's gift, daily tasks as before");

    // ----- update 73: Today and Achievements, each with its count to claim -----
    FB.farmAchOff = false;
    check(await open(), "opened again after update 73");
    check(/to claim/.test(place("tasks").getAttribute("aria-label") || ""), "the Tasks place says how many things there are to claim (" + place("tasks").getAttribute("aria-label") + ")");
    await tasks();
    check(await until(() => tab("today") && tab("achievements")), "two tabs: Today and Achievements");
    check(tab("today").getAttribute("aria-pressed") === "true" && /Main task/.test(panel().textContent), "Today first: the main task as before");
    check(tab("achievements").getAttribute("aria-label") === "Achievements: 1 to claim" && tab("achievements").querySelector(".farmDot"), "the Achievements tab counts its star ready (" + tab("achievements").getAttribute("aria-label") + ")");
    tab("achievements").click();
    check(await until(() => achRow(1)), "Achievements: a row each");
    check(/^0 of 72 stars$/.test(panel().querySelector(".farmAchCount").textContent) && panel().querySelectorAll(".farmTrophy").length === 3 && /At 10 stars/.test(panel().querySelector('.farmTrophy[data-item="garden.trophy_bronze"]').textContent), "0 of 72 stars; three trophies, the bronze at 10 stars");
    check([...panel().querySelectorAll("h4")].map((h) => h.textContent).join() === "Fields,Growing,Luck,Ranch,Trips,Friends" && panel().querySelectorAll(".farmAch").length === 24, "six groups, 24 achievements");
    const h = achRow(1);
    const claimB = h.querySelector(".farmClaimAch");
    check(h.querySelector(".farmAchStars").getAttribute("aria-label") === "0 of 3 stars" && /Harvester/.test(h.textContent) && /crops of half an hour or more harvested: 100 \/ 100/.test(h.textContent) && /next star: 3 gems and/.test(h.textContent), "Harvester: its stars in words, how far, the next star's reward (" + h.textContent + ")");
    check(claimB && claimB.getAttribute("aria-label") === "Claim Harvester, 2 stars" && claimB.textContent === "Claim", "its Claim, named for its row: \"Claim Harvester, 2 stars\"");
    check(/Opens at level 15/.test(achRow(13).textContent) && !achRow(13).querySelector("button"), "Rancher at level 9: \"Opens at level 15\", nothing to claim");
    // (claimed: both stars at once, its words and gems; the row then the next star's)
    const gems0 = Number(me.wallet.gems || 0);
    const tg = FAKE_FARM.level(9).task_gold;
    claimB.click();
    check(await until(() => /^Harvester, 2 stars: \+8 gems and [\d,]+ farm gold\.$/.test(said())), "claimed: \"Harvester, 2 stars: +8 gems and … farm gold.\" (" + said() + ")");
    check(Number(me.wallet.gems) === gems0 + 8 && said().includes((3 * tg).toLocaleString("en-AU")), "8 gems, and the level's task gold × (1 + 2)");
    check(await until(() => achRow(1) && achRow(1).querySelector(".farmAchStars").getAttribute("aria-label") === "2 of 3 stars" && !achRow(1).querySelector("button") && /1,200 \/ 10,000/.test(achRow(1).textContent)), "the row: 2 of 3 stars, 1,200 / 10,000 to the next, no Claim");
    check(!tab("achievements").querySelector(".farmDot") && tab("achievements").getAttribute("aria-label") === null, "nothing more to claim: the tab's count gone");
    // ----- the bronze trophy at 10 stars: earned by achievements, said, shown -----
    for (const n of [2, 3, 4, 5, 6, 7, 8]) me.claims.add("ach:" + n + ":1");
    me.totals["kind:veg.potato"] = 10000;
    await open();
    await tasks();
    await until(() => tab("achievements"));
    tab("achievements").click();
    await until(() => achRow(1) && achRow(1).querySelector(".farmClaimAch"));
    achRow(1).querySelector(".farmClaimAch").click();
    check(await until(() => /^Harvester, 1 star: \+10 gems and [\d,]+ farm gold\. You've earned the bronze trophy: it's in Build now\.$/.test(said())), "the tenth star: the bronze trophy, said (" + said() + ")");
    check((FB.earned || []).some((r) => r.user === ada.id && r.item === "garden.trophy_bronze" && r.source === "farm_achievement"), "the bronze trophy earned, by achievements");
    check(await until(() => panel().querySelector('.farmTrophy.farmTrophyGot[data-item="garden.trophy_bronze"]') && /Yours: it's in Build/.test(panel().querySelector('.farmTrophy[data-item="garden.trophy_bronze"]').textContent) && /^10 of 72 stars$/.test(panel().querySelector(".farmAchCount").textContent)), "shown: the bronze trophy yours, 10 of 72 stars");
    // ----- Today as before; every button 44 px -----
    const small = [...farmWin().querySelectorAll(".farmTasksTabs button, .farmClaimAch")].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 43.5);
    check(!small.length, "every tab and Claim at least 44 px (" + small.map((b) => b.textContent + " " + b.getBoundingClientRect().height).join(", ") + ")");
    tab("today").click();
    check(await until(() => tab("today").getAttribute("aria-pressed") === "true" && /Main task/.test(panel().textContent) && /Daily tasks/.test(panel().textContent)), "Today: the main task, the day's gift and daily tasks, as before");
    check(!/children/i.test(document.body.textContent), "never \"children\"");
    log("DONE");
  } catch (e) {
    log("ERROR " + (e && e.stack ? e.stack : e));
  }
})();
