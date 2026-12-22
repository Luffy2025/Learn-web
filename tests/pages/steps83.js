// Sunrise World: the farm (docs/design/GARDEN_FARM_PRD.md, stage 2a), on a computer, at home: the Garden button on your
// home island opens the farm screen (its ✕; World's 3D paused while it's open, going again after); before update 38 is
// on the server it says so kindly; your first farm (6 plots, 6,000 farm gold, the starter seeds); the field (a grid of
// 24 plots, labelled, plots for sale, one Tab stop, arrow keys); the top bar; tapping (the seed picker, tending,
// harvesting, how it's doing), quick taps sent together, what happened said in the live region; the tools (tap then
// tap, or drag), Tend all, Harvest all (the server's skips said), digging (asked when sprouted), fertiliser, T and H;
// the warehouse (selling), the Shop (seeds, land), Sunrise coins (the room); tasks (the main task in order, daily tasks
// waiting a week, counted since their day), the day's gift, a level up's card
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
const frames = () => worldShown.view.renderer.info.render.frame;
// (World's 3D is going when its frames count up, paused when they don't)
const going = async () => { const a = frames(); await wait(400); return frames() > a; };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.ledger = [{ user: FB.me.id, amount: 100, reason: "test", at: new Date().toISOString() }];
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens");

    // ----- the Garden button: on your home island -----
    check(await until(() => garden().home === FB.worlds[0].id && button() && !button().hidden, 20000), "the Garden button shows on your home island (your first)");
    check(button().getAttribute("aria-label") === "Garden" && /farm/i.test(button().title), "…its spoken name is the word it shows (\"Garden\"); its tip says it's your farm");

    // ----- before update 38: said kindly -----
    FB.farmOff = true;
    button().click();
    check(await until(() => farmWin() && farmWin().open && /isn't ready on the server/.test(farmWin().textContent)), "before update 38: the farm window says the farm isn't ready on the server yet");
    check(farmWin().querySelector(".dialogX"), "…the window has its ✕");
    farmWin().querySelector(".dialogX").click();
    check(await until(() => !farmWin()), "the ✕ closes it");
    check(await going(), "…and World's 3D goes on");
    FB.farmOff = false;

    // ----- your first farm -----
    button().click();
    check(await until(() => S() && S().ready, 15000), "the farm opens (update 38)");
    const d = S().data;
    check(d.plots.length === 6 && d.plots.every((p) => p.crop === null), "your first farm: 6 empty plots");
    check(d.wallet.gold === 6000 && d.items["seed.veg.potato"] === 6 && d.items["seed.veg.radish"] === 12, "…6,000 farm gold, 6 potato and 12 radish seeds");
    check(S().rows && S().rows.crops.length >= 9 && S().rows.levels.length === 100, "…and the farm's tables (crops, levels)");
    check(farmWin().querySelector(".farmGold .farmHidden").textContent === "6,000 farm gold" && /6,000/.test(farmWin().querySelector(".farmGold").textContent), "the window shows your farm gold (read in full)");
    check(!(await going()), "World's 3D is paused while the farm is open");

    // ----- the field: 24 plots, labelled; one Tab stop; arrow keys between plots -----
    const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
    check(farmWin().querySelector('.farmField[role="grid"]') && farmWin().querySelectorAll(".farmPlot").length === 24 && farmWin().querySelectorAll('[role="row"]').length === 6, "the field: a grid of 24 plots, 6 rows of 4");
    check(plotEl(0).getAttribute("aria-label") === "Plot 1: empty", "plot 1's label: \"Plot 1: empty\"");
    check(/For sale: 14,000 farm gold, from level 3/.test(plotEl(6).getAttribute("aria-label")) && plotEl(6).classList.contains("sale"), "the 7th plot: for sale, 14,000 farm gold, from level 3");
    check(/From level 5/.test(plotEl(7).getAttribute("aria-label")) && plotEl(7).classList.contains("locked"), "the 8th: from level 5");
    check(farmWin().querySelectorAll('.farmPlot[tabindex="0"]').length === 1, "one Tab stop in the field");
    const key = (k) => document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    plotEl(0).focus();
    key("ArrowRight");
    check(document.activeElement === plotEl(1), "→ moves to the next plot (plot 2)");
    key("ArrowDown");
    check(document.activeElement === plotEl(3), "↓ moves down the bed (plot 4)");
    key("ArrowRight"); key("ArrowRight");
    check(document.activeElement === plotEl(9), "→ → crosses the path into the next bed (plot 10)");
    check(farmWin().querySelectorAll('.farmPlot[tabindex="0"]').length === 1 && plotEl(9).tabIndex === 0, "…the Tab stop moves with you");
    check(/farm gold/.test(farmWin().querySelector(".farmGold .farmHidden").textContent) && /Level 1/.test(farmWin().querySelector(".farmLevel").textContent) && farmWin().querySelector('.farmXp[role="progressbar"]'), "the top bar: level, an XP bar, farm gold (read in full), gems");
    // (a potato planted (the server's call): its label says what it is, its stage, when it's ready)
    await worldGame.app.Server.farmAct([0], "plant", "veg.potato", "steps83-plant-1");
    farmWin().close();
    await until(() => !farmWin());
    button().click();
    check(await until(() => S() && S().ready && plotEl(0) && /potato/.test(plotEl(0).getAttribute("aria-label")), 15000), "a potato planted shows in plot 1");
    check(/^Plot 1: potato, seed, ready at .+, in 21 h$/.test(plotEl(0).getAttribute("aria-label")), "…its label: potato, seed, ready at (a time), in 21 h (" + plotEl(0).getAttribute("aria-label") + ")");
    check(plotEl(0).querySelector(".farmPic").dataset.sprite === "mound" && /farm_sprites\.png/.test(plotEl(0).querySelector(".farmPic").style.backgroundImage), "…its picture: the seed mound, from the farm's sprite sheet");

    // ----- tapping does the obvious thing; quick taps go together; what happened is said -----
    const H = 3600 * 1000;
    const said = () => farmWin().querySelector(".farmSaid").textContent;
    const picker = () => farmWin().querySelector(".farmPicker");
    const seedButton = (id) => picker().querySelector('[data-seed="' + id + '"]');
    const reopen = async () => { farmWin().close(); await until(() => !farmWin()); button().click(); return until(() => S() && S().ready && plotEl(0), 15000); };
    const calls = [];
    const realAct = worldGame.app.Server.farmAct.bind(worldGame.app.Server);
    worldGame.app.Server.farmAct = (...a) => (calls.push(a), realAct(...a));
    plotEl(1).click();
    check(await until(() => !picker().hidden && seedButton("veg.potato") && seedButton("veg.radish")), "tap an empty plot: the seed picker, from your seed bag (potato, radish)");
    check(/5 seeds/.test(seedButton("veg.potato").getAttribute("aria-label")), "…how many seeds you have (5 potato)");
    seedButton("veg.potato").click();
    check(document.activeElement === plotEl(1), "…focus back on the plot (keys and screen readers aren't lost)");
    check(await until(() => S().data.plots[1].crop === "veg.potato" && S().data.items["seed.veg.potato"] === 4), "pick potato: planted in plot 2 (4 seeds left)");
    check(await until(() => /Planted 1 × Potato/.test(said())), "…said: \"Planted 1 × Potato.\"");
    FB.farmShift = 11 * H;
    await reopen();
    check(/(weeds|bugs|dry)/.test(plotEl(0).getAttribute("aria-label")) && plotEl(0).querySelector(".farmNeed"), "11 hours on: the first potato needs tending (a picture and a word: " + plotEl(0).getAttribute("aria-label").split(", ").slice(-2).join(", ") + ")");
    plotEl(0).click();
    check(await until(() => !plotEl(0).querySelector(".farmNeed") && S().data.plots[0].problems.every((x) => x.fixed)), "tap it: tended");
    check(await until(() => /Tended 1 plot/.test(said())), "…said: \"Tended 1 plot.\"");
    FB.farmShift = 22 * H;
    await reopen();
    check(plotEl(0).classList.contains("ripe") && /ripe/.test(plotEl(0).getAttribute("aria-label")), "22 hours on: ripe");
    plotEl(0).click();
    check(await until(() => S().data.items["veg.potato"] === 20 && S().data.plots[0].crop === null), "tap it: harvested, 20 potatoes in the warehouse (tended: nothing lost)");
    check(await until(() => /Harvested 20 × Potato \(\+72 XP\)/.test(said()) && /Level 3!/.test(said())), "…said: harvested, +72 XP, and the levels reached (" + said() + ")");
    check(S().data.farm.level === 3, "…level 3");
    // (5 quick taps: one call to the server)
    const before = calls.length;
    for (const n of [0, 2, 3, 4, 5]) {
      plotEl(n).click();
      seedButton("veg.radish").click();
    }
    check(await until(() => S().data.plots.filter((x) => x.crop === "veg.radish").length === 5), "5 quick taps: 5 radishes planted");
    check(calls.length === before + 1 && calls[calls.length - 1][0].length === 5, "…in one call to the server");
    FB.farmShift = 22 * H + 2 * 60000;
    await reopen();
    for (const n of [0, 2, 3, 4, 5]) plotEl(n).click();
    check(await until(() => S().data.items["veg.radish"] === 10 && /Harvested 10 × Radish/.test(said())), "2 minutes on: 5 radishes harvested with 5 taps (10 radishes), said");
    plotEl(1).click();
    check(await until(() => /Harvested 18 × Potato/.test(said()) && /2 lost to weeds, bugs or dry soil/.test(said())), "the second potato, never tended: 18 (2 lost), said kindly with what to do");
    plotEl(0).click();
    seedButton("veg.potato").click();
    await until(() => S().data.plots[0].crop === "veg.potato" && !plotEl(0).classList.contains("busy"));
    plotEl(0).click();
    check(await until(() => /^Potato: seed, ready at .+\.$/.test(said())), "tap a growing crop: how it's doing (" + said() + ")");

    // ----- tools: tap the tool, then tap plots; or drag across them; Tend all, Harvest all; T and H -----
    const tool = (k) => farmWin().querySelector('[data-tool="' + k + '"]');
    const center = (e) => { e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }; };
    const drag = async (plots) => {
      const field = farmWin().querySelector(".farmField");
      plotEl(plots[0]).dispatchEvent(new PointerEvent("pointerdown", Object.assign({ pointerId: 7, bubbles: true }, center(plotEl(plots[0])))));
      for (const n of plots.slice(1)) field.dispatchEvent(new PointerEvent("pointermove", Object.assign({ pointerId: 7, bubbles: true }, center(plotEl(n)))));
      field.dispatchEvent(new PointerEvent("pointerup", Object.assign({ pointerId: 7, bubbles: true }, center(plotEl(plots[plots.length - 1])))));
    };
    tool("plant").click();
    check(await until(() => !picker().hidden && /Hold seeds/.test(picker().textContent) && seedButton("veg.radish")), "the Seeds tool: choose the seeds to hold");
    seedButton("veg.radish").click();
    check(await until(() => tool("plant").getAttribute("aria-pressed") === "true" && /Radish seeds/.test(tool("plant").textContent)), "…holding radish seeds (the tool pressed)");
    let n0 = calls.length;
    for (const n of [1, 2, 3]) plotEl(n).click();
    check(await until(() => [1, 2, 3].every((n) => S().data.plots[n].crop === "veg.radish")) && calls.length === n0 + 1, "tap the tool, then tap 3 plots: 3 radishes, one call");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
    n0 = calls.length;
    await drag([4, 5]);
    check(await until(() => [4, 5].every((n) => S().data.plots[n].crop === "veg.radish")) && calls.length === n0 + 1, "drag the seeds across 2 plots: planted, one call");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
    tool("dig").click();
    check(tool("dig").getAttribute("aria-pressed") === "true" && tool("plant").getAttribute("aria-pressed") === "false", "the trowel: held instead");
    const seedsBefore = S().data.items["seed.veg.radish"];
    await drag([1, 2, 3]);
    check(await until(() => [1, 2, 3].every((n) => S().data.plots[n].crop === null) && S().data.items["seed.veg.radish"] === seedsBefore + 3), "drag the trowel across 3 new radishes: dug up, their seeds back");
    tool("dig").click();
    check(tool("dig").getAttribute("aria-pressed") === "false", "tap the tool again: put down");
    FB.farmShift = 33 * H;
    await reopen();
    tool("tendAll").click();
    check(await until(() => S().data.plots[0].problems.every((x) => x.fixed) && /Tended 1 plot/.test(said())), "Tend all: the potato's problems fixed (" + said() + ")");
    // (the page thinks plot 1's potato is ripe, the server doesn't: Harvest all does the rest and says so)
    S().data.plots[0].skip = 999999;
    tool("harvestAll").click();
    check(await until(() => S().data.plots[4].crop === null && S().data.plots[5].crop === null && /Plot 1: not ripe yet/.test(said())), "Harvest all: the ripe radishes harvested; the potato not ripe by the server's clock, said (" + said() + ")");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
    tool("dig").click();
    plotEl(0).click();
    check(await until(() => S().data.plots[0].crop === null && /Dug up\./.test(said())), "the trowel on a sprouted potato: asked first, then dug up (no seed back)");
    tool("dig").click();
    FB.farms[FB.me.id].items.fertiliser = 2;
    await reopen();
    check(/Fertiliser × 2/.test(tool("feed").textContent), "the fertiliser tool: 2 bags");
    plotEl(0).click();
    seedButton("veg.potato").click();
    await until(() => S().data.plots[0].crop === "veg.potato" && !plotEl(0).classList.contains("busy"));
    tool("feed").click();
    plotEl(0).click();
    check(await until(() => S().data.plots[0].skip === 7560 && /Fertilised: 2 h 6 min sooner/.test(said()) && /Fertiliser × 1/.test(tool("feed").textContent)), "fertiliser on a new potato: its seed stage's rest (2 h 6 min) sooner; 1 bag left");
    tool("feed").click();
    const dkey = (k) => farmWin().dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
    dkey("t");
    check(await until(() => /Nothing needs tending/.test(said())), "T: Tend all (\"Nothing needs tending.\")");
    dkey("h");
    check(await until(() => /Nothing's ripe yet/.test(said())), "H: Harvest all (\"Nothing's ripe yet.\")");
    const at0 = worldGame.me.spot();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "w", code: "KeyW", bubbles: true }));
    await wait(500);
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "w", code: "KeyW", bubbles: true }));
    const at1 = worldGame.me.spot();
    check(Math.hypot(at1.x - at0.x, at1.z - at0.z) < 0.01, "World doesn't walk while the farm is open");
    worldGame.app.Server.farmAct = realAct;

    // ----- the warehouse, the Shop, land, Sunrise coins -----
    const place = (k) => farmWin().querySelector('[data-place="' + k + '"]');
    const panelEl = () => farmWin().querySelector(".farmPanel");
    const gold = () => S().data.wallet.gold;
    plotEl(6).click();
    check(await until(() => !panelEl().hidden && place("shop").getAttribute("aria-pressed") === "true" && farmWin().querySelector(".farmField").hidden), "tap the plot for sale: the Shop (the field hidden)");
    place("warehouse").click();
    const potatoRow = () => panelEl().querySelector('.farmRowItem[data-item="veg.potato"]');
    check(await until(() => potatoRow() && /Potato × 38/.test(potatoRow().textContent)), "the warehouse: 38 potatoes (with their price)");
    let g0 = gold();
    potatoRow().querySelector(".farmSellKind").click();
    check(await until(() => gold() === g0 + 38 * 800 && !potatoRow() && /Sold 38 × Potato for 30,400 farm gold/.test(said())), "Sell all 38: 30,400 farm gold, said");
    place("shop").click();
    const seedRow = (id) => panelEl().querySelector('.farmRowItem[data-seed="' + id + '"]');
    check(await until(() => seedRow("veg.carrot") && /back in an hour/.test(seedRow("veg.carrot").textContent) && seedRow("veg.cabbage").classList.contains("locked") && /From level 4/.test(seedRow("veg.cabbage").textContent)), "the Shop: seeds with their labels; cabbage locked till level 4");
    g0 = gold();
    seedRow("veg.carrot").querySelector('.farmBuy[data-n="5"]').click();
    seedRow("veg.carrot").querySelector('.farmBuy[data-n="5"]').click(); // (a double tap: bought once)
    check(await until(() => S().data.items["seed.veg.carrot"] === 5 && gold() === g0 - 330), "Buy 5 carrot seeds (tapped twice): 5 bought, 330 farm gold, into the seed bag");
    await wait(300);
    check(S().data.items["seed.veg.carrot"] === 5 && document.activeElement && document.activeElement.matches('.farmPanel .farmBuy[data-n="5"]') && document.activeElement.closest('[data-seed="veg.carrot"]'), "…once only; focus back on the same Buy 5");
    g0 = gold();
    panelEl().querySelector(".farmBuyPlot").click();
    check(await until(() => S().data.farm.plots === 7 && gold() === g0 - 14000 && /Plot 7 is yours/.test(said())), "buy the 7th plot: 14,000 farm gold");
    check(panelEl().querySelector(".farmBuyPlot").disabled && /At level 5/.test(panelEl().querySelector(".farmLand").textContent), "…the 8th waits for level 5");
    place("coins").click();
    const coinsShown = () => Number(document.querySelector("#worldCoins .worldCoinsNumber").textContent);
    const c0 = coinsShown();
    check(await until(() => /You can change up to \d+ Sunrise coins now \(1 for 1,000 farm gold\)/.test(panelEl().textContent)), "Sunrise coins: how many you can change now, and for what");
    panelEl().querySelector(".farmExchangeN").value = "5";
    g0 = gold();
    panelEl().querySelector(".farmExchangeGo").click();
    check(await until(() => coinsShown() === c0 + 5 && gold() === g0 - 5000 && /into 5 Sunrise coins/.test(said())), "change 5: 5,000 farm gold, the coin button up by 5");
    panelEl().querySelector(".farmExchangeN").value = "500";
    panelEl().querySelector(".farmExchangeGo").click();
    check(await until(() => /You can change up to/.test(said()) && coinsShown() === c0 + 5), "past the room: refused, said kindly");
    place("field").click();
    check(await until(() => !farmWin().querySelector(".farmField").hidden && plotEl(6).classList.contains("empty")), "back to the field: the 7th plot is yours (empty)");
    // ----- tasks, the day's gift, level ups -----
    const taskRow = (day, n) => panelEl().querySelector('.farmTask[data-task="' + day + ":" + n + '"]');
    place("tasks").click();
    check(await until(() => !panelEl().hidden && /Main task/.test(panelEl().textContent) && /Tasks wait a week/.test(panelEl().textContent)), "Tasks: the main task, the day's gift, the daily tasks (they wait a week)");
    check(place("tasks").querySelector(".farmDot") && /to claim/.test(place("tasks").getAttribute("aria-label")), "…a dot on Tasks: something to claim (inside the farm)");
    const gifts0 = S().data.gifts.length;
    check(gifts0 >= 1 && /Coming: /.test(panelEl().querySelector(".farmAhead").textContent), "gifts waiting (" + gifts0 + "), and the week ahead shown");
    panelEl().querySelector(".farmGift .farmOpenGift").click();
    check(await until(() => S().data.gifts.length === gifts0 - 1 && /Opened .+'s gift/.test(said())), "a gift opened (" + said() + ")");
    const gems0 = S().data.wallet.gems;
    const pot0 = S().data.items["seed.veg.potato"] || 0;
    check(S().data.main.n === 1 && !panelEl().querySelector(".farmClaimMain").disabled, "the main task: \"Plant your first seed\", done");
    panelEl().querySelector(".farmClaimMain").click();
    check(await until(() => S().data.main.n === 2 && S().data.wallet.gems === gems0 + 10 && S().data.items["seed.veg.potato"] === pot0 + 6), "claimed: 10 gems and 6 potato seeds; the next one (\"Harvest a crop\") now");
    await worldGame.app.Server.farmBuy("veg.radish", 10, "steps83-buy-radish");
    await worldGame.app.Server.farmAct([1, 2, 3, 4, 5, 6], "plant", "veg.radish", "steps83-plant-6");
    await reopen();
    place("tasks").click();
    const today = S().data.day;
    await until(() => taskRow(today, 2));
    let g1 = gold();
    taskRow(today, 2).querySelector(".farmClaimTask").click();
    check(await until(() => !taskRow(today, 2) && gold() > g1 && /Task done/.test(said())), "today's \"Plant some seeds\" task done (6 radishes): claimed (" + said() + ")");
    FB.farmShift += 48 * H;
    await reopen();
    tool("harvestAll").click();
    await until(() => S().data.plots.slice(1, 7).every((x) => x.crop === null));
    place("tasks").click();
    check(await until(() => taskRow(today, 1) && /Harvest/.test(taskRow(today, 1).textContent)), "2 days later: that day's \"Harvest some crops\" task still waiting");
    g1 = gold();
    taskRow(today, 1).querySelector(".farmClaimTask").click();
    check(await until(() => !taskRow(today, 1) && gold() > g1), "…done by today's harvest (counted since its day): claimed");
    // (a level up: its card says the gold, gems and the new seeds)
    const next = S().rows.levels.find((l) => l.level === FB.farms[FB.me.id].level + 1);
    FB.farms[FB.me.id].xp = next.total - 1;
    const fresh = S().rows.crops.filter((c) => c.for_sale && c.level === next.level).map((c) => c.name);
    const doneTask = S().data.tasks.find((t) => t.done >= t.target);
    await reopen();
    place("tasks").click();
    await until(() => taskRow(doneTask.day, doneTask.n));
    taskRow(doneTask.day, doneTask.n).querySelector(".farmClaimTask").click();
    const card = () => farmWin().querySelector(".farmLevelUp");
    const debug = () => JSON.stringify({ doneTask, said: said(), level: FB.farms[FB.me.id].level, xp: FB.farms[FB.me.id].xp, next: next.total });
    check(await until(() => card() && card().textContent.includes("Level " + next.level + "!") && /farm gold, \+\d+ gems/.test(card().textContent) && fresh.every((n) => card().textContent.includes(n))), "a level up: its card (" + (card() ? card().textContent : debug()) + ")");
    card().querySelector(".farmLevelOk").click();
    check(!card() && farmWin().querySelector(".farmGems .farmHidden").textContent === S().data.wallet.gems + " gems", "the card closes; gems in the top bar");

    farmWin().close();
    check(await until(() => !farmWin()) && (await going()), "closed: World's 3D goes again");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
