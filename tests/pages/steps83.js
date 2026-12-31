// Sunrise World: the farm (docs/design/GARDEN_FARM_PRD.md, stage 2a), on a computer, at home: the Garden button on your
// home island opens the farm screen (its ✕; World's 3D paused while it's open, going again after); before update 38 is
// on the server it says so kindly; your first farm (6 plots, 6,000 farm gold, the starter seeds); the field (a grid of
// 24 plots, labelled, plots for sale, one Tab stop, arrow keys); the top bar; tapping (the seed picker, tending,
// harvesting, how it's doing), quick taps sent together, what happened said in the live region; the tools (tap then
// tap, or drag), Tend all, Harvest all (the server's skips said), digging (asked when sprouted), fertiliser, T and H;
// the warehouse (selling), the Shop (seeds, land), Sunrise coins (the room); tasks (the main task in order, daily tasks
// waiting a week, counted since their day), the day's gift, a level up's card; the field in 3D (stage 2b): plants on the
// right plots by stage (places worked out by hand, also turned), straw on unbought plots, following the field; the field
// put down for you beside the cottage (level, its nature moved off it, saved), put back when it's gone, no room said;
// Build moves and turns it (its plants with it, Undo too), never copies or deletes it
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
    const plantEl = (n) => farmWin().querySelector('.farmPlant[data-plot="' + n + '"]');
    const markEl = (n) => farmWin().querySelector('.farmMark[data-plot="' + n + '"]');
    const landEl = () => farmWin().querySelector(".farmSlant");
    const shown = (e) => Boolean(e) && e.getClientRects().length > 0;
    const G = await import("./js/world/features/garden/grow.js");
    // (every plot's soil middle, on the screen: the plot the browser finds there (the soil you touch), or what's wrong)
    const soilMisses = () => {
      landEl().scrollIntoView({ block: "center" });
      const r = landEl().getBoundingClientRect();
      const bad = [];
      for (let p = 0; p < 24; p++) {
        const sp = G.spotOf(p);
        const a = G.slantAt(sp.x, sp.z, G.FIELD.soil);
        const under = document.elementFromPoint(r.left + a.u * r.width, r.top + a.v * r.height);
        const b = under && under.closest ? under.closest(".farmPlot") : null;
        if (!b || Number(b.dataset.plot) !== p) bad.push(p + 1 + (b ? "→" + (Number(b.dataset.plot) + 1) : "→" + (under ? under.className || under.tagName : "nothing")));
      }
      return bad;
    };
    check(farmWin().querySelector('.farmField[role="grid"]') && farmWin().querySelectorAll(".farmPlot").length === 24 && farmWin().querySelectorAll('[role="row"]').length === 6, "the field: a grid of 24 plots, 6 rows of 4");
    check(/4 plots across and 6 deep, seen slantwise: the arrow keys go along its rows \(down to the right\) and its columns \(down to the left\)/.test(farmWin().querySelector(".farmField").getAttribute("aria-label")), "…its label says how it's seen and how the arrow keys go");
    check(shown(landEl()) && /farm_field_slant\.(png|webp)\?v=[\w-]+$/.test(landEl().querySelector(".farmSlantPic").getAttribute("src")) && !landEl().classList.contains("plain"), "the slanted field: its picture, rendered from the field's model");
    check(/farm_sprites(_1_\d+\.webp|\.png)\?v=[\w-]+/.test(plantEl(6).style.backgroundImage), "…the pictures' addresses carry Sunrise's version (sw.js keeps a saved copy of each address for good)");
    {
      const misses = soilMisses();
      check(!misses.length, "every plot's soil middle presses that plot (an empty field" + (misses.length ? ": " + misses.join(", ") : "") + ")");
    }
    check(markEl(6) && markEl(6).querySelector('[data-icon="tag"], .ic') && /14k/.test(markEl(6).textContent) && markEl(7) && markEl(7).classList.contains("locked") && plantEl(6).dataset.picture === "straw", "the plot for sale: straw and a price tag (14k); the next one a padlock");
    check(markEl(6).closest("[aria-hidden]") && plantEl(6).closest("[aria-hidden]"), "…the marks and the plants hidden from screen readers (each plot's name says it)");
    // (the field's picture can't load: plain soil diamonds you can still use; the farm rework, stage 3a1: failed as a real
    // picture fails, keeping its own address, so a redraw of the window (which puts back a different address) leaves it
    // failed, as it does for real: the test had pointed it elsewhere and raced the redraw)
    {
      const pic = landEl().querySelector(".farmSlantPic");
      const real = pic.getAttribute("src");
      pic.getAttribute = (n) => (n === "src" ? real : Element.prototype.getAttribute.call(pic, n));
      pic.src = "assets/world/sunrise/no_such_field.png";
    }
    // (waited for as a whole: the diamonds' colour can take a moment to show)
    check(await until(() => landEl().classList.contains("plain") && getComputedStyle(plotEl(1)).backgroundColor !== "rgba(0, 0, 0, 0)" && !soilMisses().length), "the field's picture can't load: plain soil diamonds, every plot still pressed where it is");
    farmWin().close();
    await until(() => !farmWin());
    button().click();
    check(await until(() => S() && S().ready && plotEl(0) && landEl().querySelector(".farmSlantPic").complete && !landEl().classList.contains("plain")), "…opened again: the picture's back");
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
    // (the rework, stage 1: on a computer the places are a rail down the left, every place in it (More's sheet stands in it), More hidden)
    const railNav = farmWin().querySelector(".farmNav");
    check(getComputedStyle(railNav).flexDirection === "column" && farmWin().querySelector('[data-place="warehouse"]').offsetParent !== null && farmWin().querySelector(".farmMore").offsetParent === null && railNav.getBoundingClientRect().right <= farmWin().querySelector(".farmSlant").getBoundingClientRect().left, "on a computer: the places a rail down the left, Warehouse in it, no More");
    // (a potato planted (the server's call): its label says what it is, its stage, when it's ready)
    await worldGame.app.Server.farmAct([0], "plant", "veg.potato", "steps83-plant-1");
    farmWin().close();
    await until(() => !farmWin());
    button().click();
    check(await until(() => S() && S().ready && plotEl(0) && /potato/.test(plotEl(0).getAttribute("aria-label")), 15000), "a potato planted shows in plot 1");
    check(/^Plot 1: potato, seed, ready at .+, in 21 h$/.test(plotEl(0).getAttribute("aria-label")), "…its label: potato, seed, ready at (a time), in 21 h (" + plotEl(0).getAttribute("aria-label") + ")");
    check(plantEl(0) && plantEl(0).dataset.sprite === "mound" && /farm_sprites(_1_\d+\.webp|\.png)/.test(plantEl(0).style.backgroundImage), "…its picture: the seed mound, from the farm's sprite sheet, standing on plot 1");
    check(markEl(0) && /^21h$/.test(markEl(0).textContent.trim()), "…its time at a glance: 21h (" + (markEl(0) ? markEl(0).textContent : "none") + ")");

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
    // (the first potato's problems a weed and a bug (the pretend server picks their kinds at random): drawn on it, in the
    // window and in 3D)
    FB.farms[FB.me.id].plotRows[0].problems.forEach((x, i) => (x.kind = i ? "bugs" : "weeds"));
    await reopen();
    check(await until(() => farmWin().querySelectorAll('.farmPest.weed[data-plot="0"]').length === 1 && farmWin().querySelectorAll('.farmPest.bug[data-plot="0"]').length === 1), "11 hours on: a little weed and a little ladybird drawn on the first potato");
    check(/(weeds|bugs|dry)/.test(plotEl(0).getAttribute("aria-label")) && markEl(0).classList.contains("needs") && (markEl(0).querySelector(".ic") || farmWin().querySelector(".farmPest")), "11 hours on: the first potato needs tending (its badge (dry), or its weeds and bugs drawn on it; in words: " + plotEl(0).getAttribute("aria-label").split(", ").slice(-2).join(", ") + ")");
    {
      // (its weeds and bugs in 3D too: a little weed by it, a ladybird on it (above its foot))
      const kinds = S().data.plots[0].problems.filter((x) => !x.fixed).map((x) => x.kind);
      const g = () => garden().drawn;
      check(kinds.includes("weeds") && kinds.includes("bugs"), "…its weed and bug come (" + kinds.join(", ") + ")");
      if (kinds.includes("weeds")) check(await until(() => g() && g().list.some((p) => p.id === "w0_0" && p.model === "garden.farm_weed"), 15000), "…its weeds in 3D too: a little weed by the potato");
      if (kinds.includes("bugs")) {
        check(await until(() => g() && g().list.some((p) => p.id === "b0_0" && p.model === "garden.farm_bug"), 15000), "…its bugs in 3D too: a ladybird");
        await g().setting;
        check(g().drawn.yOf("b0_0") > g().drawn.yOf("p0") + 0.05, "…sitting on the plant (" + (g().drawn.yOf("b0_0") - g().drawn.yOf("p0")).toFixed(2) + " m up), not in the soil");
      }
    }
    plotEl(0).click();
    check(await until(() => !markEl(0).classList.contains("needs") && S().data.plots[0].problems.every((x) => x.fixed)), "tap it: tended");
    check(await until(() => /Tended 1 plot/.test(said())), "…said: \"Tended 1 plot.\"");
    FB.farmShift = 22 * H;
    await reopen();
    check(plotEl(0).classList.contains("ripe") && /ripe/.test(plotEl(0).getAttribute("aria-label")) && markEl(0).classList.contains("ripe") && /Ripe/.test(markEl(0).textContent), "22 hours on: ripe (its glow and its Ripe mark)");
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
    // (the product owner, 25 December 2026: a plot's seed stays in your hand: the Seeds tool pressed; tapped, put down)
    check(await until(() => tool("plant").getAttribute("aria-pressed") === "true" && /Potato seeds/.test(tool("plant").textContent)), "a plot's seed stays in your hand: holding potato seeds (the Seeds tool pressed)");
    tool("plant").click();
    check(await until(() => tool("plant").getAttribute("aria-pressed") === "false"), "…the Seeds tool tapped: put down");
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
    const asked = [];
    const realConfirm = window.confirm;
    window.confirm = (q) => (asked.push(String(q)), true);
    await drag([1, 2, 3]);
    check(await until(() => [1, 2, 3].every((n) => S().data.plots[n].crop === null) && S().data.items["seed.veg.radish"] === seedsBefore + 3), "drag the trowel across 3 new radishes: dug up, their seeds back");
    check(asked.some((q) => /Dig up 3 crops\?/.test(q)), "…asked first, though they were only seeds (the plots are small: " + asked.join(" | ") + ")");
    window.confirm = realConfirm;
    tool("dig").click();

    // (small plots: the safeguards (R1a). A held tool's first plot outlined and named at once, acted on when the finger
    // lifts there; lifted off the field: nothing; a drag taking a plot only in its middle part)
    const aboutLine = () => farmWin().querySelector(".farmOn").textContent;
    const fieldEl = () => farmWin().querySelector(".farmField");
    const pt = (n, dx = 0, dz = 0) => { const r = landEl().getBoundingClientRect(); const sp = G.spotOf(n); const a = G.slantAt(sp.x + dx, sp.z + dz, G.FIELD.soil); return { clientX: r.left + a.u * r.width, clientY: r.top + a.v * r.height }; };
    const ev = (type, at) => new PointerEvent(type, Object.assign({ pointerId: 9, pointerType: "touch", bubbles: true }, at));
    tool("plant").click();
    await until(() => !picker().hidden && seedButton("veg.radish"));
    seedButton("veg.radish").click();
    await until(() => tool("plant").getAttribute("aria-pressed") === "true");
    landEl().scrollIntoView({ block: "center" });
    n0 = calls.length;
    plotEl(1).dispatchEvent(ev("pointerdown", pt(1)));
    await wait(500);
    check(plotEl(1).classList.contains("on") && /^Plot 2: empty/.test(aboutLine()) && S().data.plots[1].crop === null && calls.length === n0, "seeds held, a finger down on plot 2: outlined and named under the field (" + aboutLine() + "), nothing planted yet");
    fieldEl().dispatchEvent(ev("pointerup", pt(1)));
    check(await until(() => S().data.plots[1].crop === "veg.radish"), "…lifted there: planted");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
    plotEl(2).dispatchEvent(ev("pointerdown", pt(2)));
    const off = landEl().getBoundingClientRect();
    fieldEl().dispatchEvent(ev("pointermove", { clientX: off.left - 30, clientY: off.top + 10 }));
    fieldEl().dispatchEvent(ev("pointerup", { clientX: off.left - 30, clientY: off.top + 10 }));
    await wait(700);
    check(S().data.plots[2].crop === null, "a finger down on plot 3, lifted off the field: nothing planted");
    n0 = calls.length;
    plotEl(2).dispatchEvent(ev("pointerdown", pt(2)));
    fieldEl().dispatchEvent(ev("pointermove", pt(3, -0.34, 0)));
    await wait(500);
    check(S().data.plots[2].crop === null && S().data.plots[3].crop === null && calls.length === n0, "…a drag into the edge of plot 4 (its outer part): neither taken yet");
    fieldEl().dispatchEvent(ev("pointermove", pt(3)));
    fieldEl().dispatchEvent(ev("pointerup", pt(3)));
    check(await until(() => S().data.plots[2].crop === "veg.radish" && S().data.plots[3].crop === "veg.radish"), "…on into plot 4's middle: both planted");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
    tool("plant").click();
    // (the line under the field: the plot in focus, the one pointed at, or what's next; never a live region)
    plotEl(3).focus();
    check(/^Plot 4: radish/.test(aboutLine()), "the line under the field names the plot in focus (" + aboutLine() + ")");
    fieldEl().dispatchEvent(new PointerEvent("pointermove", Object.assign({ pointerType: "mouse", bubbles: true }, pt(5))));
    check(/^Plot 6: radish/.test(aboutLine()), "…and the one the mouse points at (" + aboutLine() + ")");
    plotEl(3).blur();
    fieldEl().dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
    check(await until(() => /: ripe in |^Ripe now: /.test(aboutLine())), "…and with none, what's next (" + aboutLine() + ")");
    const line = farmWin().querySelector(".farmOn");
    check(!line.getAttribute("aria-live") && !line.getAttribute("role") && farmWin().querySelector(".farmSaid").getAttribute("aria-live") === "polite", "…not a live region (a focused plot's own name is said); what happened is still said in the live region");
    tool("dig").click();
    await drag([1, 2, 3]);
    await until(() => [1, 2, 3].every((n) => S().data.plots[n].crop === null));
    tool("dig").click();
    check(tool("dig").getAttribute("aria-pressed") === "false", "tap the tool again: put down");
    await until(() => !farmWin().querySelector(".farmPlot.busy"));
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
    const shopTabEl = (k) => panelEl().querySelector('.farmShopTab[data-tab="' + k + '"]');
    plotEl(6).click();
    check(await until(() => !panelEl().hidden && place("shop").getAttribute("aria-pressed") === "true" && !shown(landEl()) && shopTabEl("items") && shopTabEl("items").getAttribute("aria-pressed") === "true"), "tap the plot for sale: the Shop at its Items tab (the field hidden; stage S1)");
    check(document.activeElement === shopTabEl("items"), "…focus on the Items tab");
    check(!shown(landEl()) && !shown(farmWin().querySelector(".farmTools")) && !shown(farmWin().querySelector(".farmOn")), "…not shown at all: the field, its line and the tools (a stage 2a fault: hidden didn't hide them)");
    place("warehouse").click();
    const potatoRow = () => panelEl().querySelector('.farmRowItem[data-item="veg.potato"]');
    check(await until(() => potatoRow() && /Potato × 38/.test(potatoRow().textContent)), "the warehouse: 38 potatoes (with their price)");
    let g0 = gold();
    potatoRow().querySelector(".farmSellKind").click();
    check(await until(() => gold() === g0 + 38 * 800 && !potatoRow() && /Sold 38 × Potato for 30,400 farm gold/.test(said())), "Sell all 38: 30,400 farm gold, said");
    place("shop").click();
    check(await until(() => shopTabEl("items") && shopTabEl("items").getAttribute("aria-pressed") === "true"), "the Shop again from the places: the tab last chosen (Items)");
    shopTabEl("seeds").click();
    // (stage S1: the seed seedCards: your open crops, then the next 4 locked, then how many more)
    const seedCard = (id) => panelEl().querySelector('.farmSeedCard[data-seed="' + id + '"]');
    check(await until(() => seedCard("veg.carrot") && /back in an hour/.test(seedCard("veg.carrot").textContent) && /Grade 1/.test(seedCard("veg.carrot").textContent) && seedCard("veg.cabbage").classList.contains("locked") && /Level 4/.test(seedCard("veg.cabbage").textContent)), "the Seeds tab: crop seedCards with their grade and label; cabbage locked till level 4");
    check(seedCard("veg.cress") && seedCard("veg.spring_onion") && seedCard("veg.cress").querySelector('[data-sprite="veg.cress"]'), "…stage 2b's crops on sale (cress, spring onions), each with its picture");
    check(panelEl().querySelectorAll(".farmSeedCard.locked").length === 4 && !seedCard("veg.corn") && /\d+ more crops to come/.test(panelEl().textContent), "…and only the next 4 locked, then how many more are to come (not every crop at once)");
    check(seedCard("veg.cabbage").getAttribute("aria-disabled") === "true" && /Cabbage, locked: from level 4/.test(seedCard("veg.cabbage").getAttribute("aria-label")), "…a locked card says why in its name");
    seedCard("veg.cabbage").click();
    check(await until(() => /Cabbage: from level 4/.test(said())), "…a tap on it says from which level");
    // (the seedCards' keys: one Tab stop; the arrows across and down as laid out)
    const seedCards = [...panelEl().querySelectorAll(".farmSeedCard")];
    const seedCols = seedCards.filter((c) => c.offsetTop === seedCards[0].offsetTop).length;
    seedCards[0].focus();
    seedCards[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    const r1 = document.activeElement === seedCards[1];
    document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    check(r1 && document.activeElement === seedCards[1 + seedCols] && seedCards.filter((c) => c.tabIndex === 0).length === 1, "…arrows: right one card, down one row (" + seedCols + " across); one Tab stop");
    key("End");
    const atEnd = document.activeElement === seedCards[seedCards.length - 1];
    key("ArrowRight");
    const stays = document.activeElement === seedCards[seedCards.length - 1];
    key("Home");
    const atHome = document.activeElement === seedCards[0];
    key("ArrowUp");
    key("ArrowLeft");
    check(atEnd && stays && atHome && document.activeElement === seedCards[0], "…End, Home; past an edge (right from the last, up and left from the first) focus stays");
    seedCard("veg.carrot").click();
    const buy5 = () => panelEl().querySelector('.farmBuyCard[data-seed="veg.carrot"] .farmBuy[data-n="5"]');
    check(await until(() => buy5() && /Sells for/.test(panelEl().querySelector(".farmBuyCard").textContent) && panelEl().querySelector('.farmBuyCard .farmBuy[data-n="10"]')), "a card's buy card: what it gives, Buy 1, 5, 10");
    g0 = gold();
    buy5().click();
    buy5().click(); // (a double tap: bought once)
    check(await until(() => S().data.items["seed.veg.carrot"] === 5 && gold() === g0 - 330), "Buy 5 carrot seeds (tapped twice): 5 bought, 330 farm gold, into the seed bag");
    await wait(300);
    check(S().data.items["seed.veg.carrot"] === 5 && document.activeElement === buy5() && /you have 5/.test(panelEl().querySelector(".farmBuyCard").textContent), "…once only; the buy card stays, says you have 5, focus back on the same Buy 5");
    panelEl().querySelector(".farmBuyBack").click();
    check(await until(() => document.activeElement === seedCard("veg.carrot") && /You have 5/.test(seedCard("veg.carrot").textContent)), "Back to the seeds: focus on carrots' card, which says you have 5");
    shopTabEl("items").click();
    g0 = gold();
    await until(() => panelEl().querySelector(".farmBuyPlot"));
    panelEl().querySelector(".farmBuyPlot").click();
    check(await until(() => S().data.farm.plots === 7 && gold() === g0 - 14000 && /Plot 7 is yours/.test(said())), "buy the 7th plot (Items): 14,000 farm gold");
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
    check(await until(() => shown(landEl()) && plotEl(6).classList.contains("empty")), "back to the field: the 7th plot is yours (empty)");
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


    // ===== The field in 3D (stage 2b) =====
    const g3 = () => garden().drawn;
    const fieldOf = () => worldShown.entries.find((e) => e.a === "garden.farm_field" && e.ref === "f");
    const plant3 = (id) => g3() && g3().list.find((x) => x.id === id);
    const close3 = (p, x, z) => p && Math.abs(p.x - x) < 0.02 && Math.abs(p.z - z) < 0.02;
    farmWin().close();
    await until(() => !farmWin());
    check(g3() && g3().drawn, "the farm drawn in 3D on your home island (the window closed, the farm stays)");
    // (the field put down for you when your farm was made: beside the cottage, on level ground, the island's own nature
    // moved off it, saved with the island)
    const cot = worldShown.entries.find((e) => e.a === "sunrise.cottage");
    check(await until(() => fieldOf()), "a new farm's field put down for you on your home island");
    {
      const f = fieldOf();
      const b = worldShown.footOf(f);
      const hs = [];
      for (let u = -1; u <= 1; u += 0.25) for (let v = -1; v <= 1; v += 0.25) hs.push(worldShown.groundAt(b.x + u * b.hx * Math.cos(b.r) + v * b.hz * Math.sin(b.r), b.z - u * b.hx * Math.sin(b.r) + v * b.hz * Math.cos(b.r)));
      check(Math.hypot(f.x - cot.x, f.z - cot.z) < 12 && Math.abs(f.z - cot.z) < 4 && Math.abs(f.w - 5.92) < 0.01, "…beside the cottage (" + f.x + ", " + f.z + "), at its own size");
      check(hs.every((h) => h !== null) && Math.max(...hs) - Math.min(...hs) <= 0.1, "…on level ground (" + (Math.max(...hs) - Math.min(...hs)).toFixed(2) + " m from its lowest to its highest)");
      // (a tree's or a pine's leaves reach about two and a half times its trunk's footprint: none hanging over the beds)
      const onIt = worldShown.entries.filter((e) => {
        if (!/^nature\./.test(e.a)) return false;
        const [x, z] = worldShown.toScene(e.x, e.z);
        const dx = x - b.x;
        const dz = z - b.z;
        const reach = /^nature\.(tree|pine)/.test(e.a) ? worldShown.footOf(e).hx * 2.5 : 0;
        return Math.abs(dx * Math.cos(b.r) - dz * Math.sin(b.r)) < b.hx + reach && Math.abs(dx * Math.sin(b.r) + dz * Math.cos(b.r)) < b.hz + reach;
      });
      check(!onIt.length, "…no tree, rock or flower left standing on it, no tree's leaves over it" + (onIt.length ? " (" + onIt.map((e) => e.a).join(", ") + ")" : ""));
      check(await until(() => (FB.chunks || []).some((c) => c.world === worldGame.world.id && (c.data.objects || []).some((o) => o.a === "garden.farm_field" && o.ref === "f")), 8000), "…saved with your island");
    }
    const r0 = fieldOf().r;
    // (8 plots bought: plots 1 to 8)
    const ff = FB.farms[FB.me.id];
    while (ff.plots < 8) ff.plotRows.push({ plot: ff.plots++, crop: null, cycle: 0, started: null, skip: 0, fed: 0, problems: [] });
    for (const n of [0, 5, 7]) FAKE_FARM.empty(ff.plotRows[n]);
    ff.items["seed.veg.potato"] = 9;
    await worldGame.app.Server.farmAct([0, 5, 7], "plant", "veg.potato", "steps83-3d-plant");
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().querySelector(".farmPlot"));
    farmWin().close();
    await until(() => !farmWin());
    check(await until(() => plant3("p0") && plant3("p7") && plant3("p5"), 10000), "the planted plots drawn on the field");
    let f3 = worldShown.footOf(fieldOf());
    const k = f3.hx / 2.16;
    check(Math.abs(k - 1) < 0.02, "the field at its own size (4.32 × 5.92 m)");
    // (a spot on the field worked out by hand, (lx, lz) from its middle unturned, turned and placed with the field as it
    // was put down: x + lx·cos + lz·sin, z − lx·sin + lz·cos)
    const spotOn = (f, lx, lz) => ({ x: f.x + lx * k * Math.cos(f.r) + lz * k * Math.sin(f.r), z: f.z - lx * k * Math.sin(f.r) + lz * k * Math.cos(f.r) });
    const atSpot = (p, f, lx, lz) => close3(p, spotOn(f, lx, lz).x, spotOn(f, lx, lz).z);
    check(atSpot(plant3("p0"), f3, -1.68, -2.48), "plot 1: the back-left bed's back-left plot (-1.68, -2.48 from its middle)");
    check(atSpot(plant3("p7"), f3, 1.68, -2.48), "plot 8: the right-hand back bed's back-right plot (1.68, -2.48)");
    check(atSpot(plant3("p5"), f3, -0.88, -0.88), "plot 6: the back-left bed's front-right plot (-0.88, -0.88)");
    check(plant3("p0").model === "garden.plant_mound" && Math.abs(plant3("p0").y - (f3.y0 + (f3.y1 - f3.y0) * (0.18 / 0.27))) < 0.01, "a potato just planted: the seed mound, on the field's soil");
    check(atSpot(plant3("s23"), f3, 1.68, 2.48) && plant3("s23").model === "garden.plot_cover" && !plant3("s0") && g3().list.filter((x) => x.model === "garden.plot_cover").length === 16, "straw on the 16 plots not bought (plot 24 front right), none on a bought one");
    // (a quarter turn more: plots 1 and 8 where worked out by hand, turned with it; then moved 2 m)
    worldShown.change(fieldOf(), { r: r0 + Math.PI / 2 });
    const p1p8 = (f) => atSpot(plant3("p0"), f, -1.68, -2.48) && atSpot(plant3("p7"), f, 1.68, -2.48);
    await until(() => p1p8(worldShown.footOf(fieldOf())), 4000);
    f3 = worldShown.footOf(fieldOf());
    check(Math.abs(f3.r - r0 - Math.PI / 2) < 0.001 && p1p8(f3), "the field turned a quarter: the plants turn with it (plots 1 and 8 where worked out by hand)");
    worldShown.change(fieldOf(), { x: fieldOf().x + 2 });
    check(await until(() => { const f = worldShown.footOf(fieldOf()); return p1p8(f) && Math.abs(f.x - f3.x - 2) < 0.01; }, 8000), "the field moved 2 m: the plants follow");
    worldShown.change(fieldOf(), { x: fieldOf().x - 2, r: r0 });
    FB.farmShift = (FB.farmShift || 0) + 22 * 3600 * 1000;
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().querySelector(".farmPlot"));
    farmWin().close();
    await until(() => !farmWin());
    check(await until(() => plant3("p0") && plant3("p0").model === "garden.crop_potato" && plant3("p0").size === 1), "22 hours on: the potatoes ripe in 3D (the potato's model, full size)");
    // (the field gone (an older device's save, say), and nowhere for it: the farm window says what to do)
    const wasAt = worldShown.footOf(fieldOf());
    worldShown.remove(fieldOf());
    worldShown.finishChange();
    const realTile = worldShown.tileAt;
    worldShown.tileAt = () => ({ kind: ".", level: 0 });
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().querySelector(".farmPlot"));
    check(await until(() => /needs a level, clear space about 6 × 7 m near your cottage\. Make room in Build/.test(farmWin().querySelector(".farmNote").textContent)) && !fieldOf(), "no room for the field: the farm window says what to do");
    worldShown.tileAt = realTile;
    farmWin().close();
    check(await until(() => !farmWin()) && (await going()), "closed: World's 3D goes again");
    // (room made in Build: back to playing, it's put down; you standing where it will go)
    check(worldWalk.goTo(wasAt.x, wasAt.z, 0), "(you stand where the field was)");
    document.getElementById("worldBuildButton").click();
    await until(() => worldMode === "build", 30000);
    check(!fieldOf(), "never put down while you build");
    document.getElementById("worldBuildButton").click();
    check(await until(() => worldMode === "play" && fieldOf() && g3().list.some((x) => x.id === "p0")), "back to playing: the field put back, its plants on it");
    {
      const you = worldWalk.spot();
      const f = worldShown.footOf(fieldOf());
      const dx = you.x - f.x;
      const dz = you.z - f.z;
      check(Math.abs(dx * Math.cos(f.r) - dz * Math.sin(f.r)) > f.hx || Math.abs(dx * Math.sin(f.r) + dz * Math.cos(f.r)) > f.hz, "…you, standing where it went, moved out onto the path by your door");
    }
    {
      // (a field on a piece the view isn't showing (a big island shows the pieces round you): not put down again)
      const f0 = fieldOf();
      worldShown.remove(f0);
      worldShown.finishChange();
      const realAll = worldShown.allChunks;
      worldShown.allChunks = () => realAll().concat([{ cx: 9, cz: 9, data: { objects: [{ a: "garden.farm_field", x: 3, z: 3, r: 0, w: 5.92, ref: "f" }] } }]);
      await garden().ensureField();
      check(!fieldOf(), "a field on a far piece, not shown: not put down a second time");
      worldShown.allChunks = realAll;
      worldShown.add(f0);
      worldShown.finishChange();
      await until(() => g3().list.length >= 8, 4000);
    }

    // ===== Build's rules for the field: moved and turned (its plants with it), never copied or deleted =====
    document.getElementById("worldBuildButton").click();
    await until(() => worldMode === "build" && worldBuilder, 30000);
    const fields = () => worldShown.entries.filter((e) => e.a === "garden.farm_field").length;
    const hint = () => document.getElementById("worldBuildHint").textContent;
    const bar = document.getElementById("worldThingBar");
    // (plot 1's place on the field as it stands: its spot (-1.68, -2.48) turned and moved with it)
    const plot1At = () => { const f = worldShown.footOf(fieldOf()); return { x: f.x - 1.68 * k * Math.cos(f.r) - 2.48 * k * Math.sin(f.r), z: f.z + 1.68 * k * Math.sin(f.r) - 2.48 * k * Math.cos(f.r) }; };
    const plot1Right = () => close3(plant3("p0"), plot1At().x, plot1At().z);
    worldBuilder.select(fieldOf());
    check(await until(() => !bar.hidden && bar.querySelector('[data-do="delete"]').hidden && bar.querySelector('[data-do="copy"]').hidden && !bar.querySelector('[data-do="turn"]').hidden), "Build: the field selected: Turn, but no Copy or Delete");
    check(await until(() => /^Farm field · garden\.farm_field\. .*It's your farm's: it can't be copied or deleted\./.test(hint())), "…the hint names it (Farm field) and says it stays");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
    check(await until(() => hint() === "This is part of your farm: it stays. You can move it.") && fieldOf() && fields() === 1, "the Delete key: refused, and said why");
    worldBuilder.remove();
    await worldBuilder.copy();
    check(fieldOf() && fields() === 1, "Delete and Copy, however asked: refused");
    const turnedFrom = fieldOf().r;
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true }));
    check(await until(() => Math.abs(fieldOf().r - turnedFrom) > 0.1 && plot1Right(), 4000), "R turns the field: its plants turn with it");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    check(await until(() => Math.abs(fieldOf().r - turnedFrom) < 0.001 && plot1Right(), 4000), "Undo: turned back, its plants with it");
    worldBuilder.select(null);
    document.getElementById("worldBuildButton").click();
    await until(() => worldMode === "play");

    // ===== The field's budget (PERFORMANCE.md): its worst cases against the same view with the field hidden and its
    // plants taken away, seen close on Low: at most 35 more draw calls (every kind at every stage: the most layers) and
    // 80,000 more triangles (24 ripe tomatoes on their frames: the heaviest crop) =====
    {
      const ff2 = FB.farms[FB.me.id];
      // (22 different kinds (24 plots: and the seed mound and the sprout), the costliest by their triangles and parts: all
      // 9 of grade 5 (stage 6d), all 8 of grade 4 (stage 5d) and grade 6's five costliest (stage 7d: macadamia, lychee,
      // tea, peonies, papaya), on Low (the phone's: no shadows): the shared mound keeps this within the allowance
      // (stage 4b))
      const sale = FAKE_FARM.liveCrops().filter((c) => c.for_sale && !c.special);
      const kinds = sale.filter((c) => c.stage === "6").concat(sale.filter((c) => c.stage === "5"), sale.filter((c) => ["fruit.macadamia", "fruit.lychee", "veg.tea", "flower.peony", "fruit.papaya"].includes(c.id))); // (stage 7d: grade 6's five costliest in place of the tomato, carrots, corn, sugar cane and sunflowers)
      const tomato = FAKE_FARM.liveCrops().find((c) => c.id === "fruit.tomato");
      while (ff2.plots < 24) ff2.plotRows.push(FAKE_FARM.empty({ plot: ff2.plots++ }));
      const fill = async (pick) => {
        const now = FAKE_FARM.now();
        ff2.plotRows.forEach((row, n) => {
          const [c, share] = pick(n);
          Object.assign(FAKE_FARM.empty(row), { crop: c.id, started: now - share * c.grow * 1000 });
        });
        button().click();
        await until(() => S() && S().ready && farmWin() && farmWin().querySelector(".farmPlot"));
        farmWin().close();
        await until(() => !farmWin());
      };
      const v = worldShown.view;
      // (the island's wandering animals kept out of the shot while it's measured: whether one walks into view changed the
      // view's count by up to 20 draw calls between runs; the farm's own numbers are what's checked)
      const wanderers = () => worldShown.entries.filter((e) => /^animal\./.test(e.a));
      const look = async () => {
        for (const e of wanderers()) worldShown.setHidden(e, true);
        await g3().setting; // (the plants as planted drawn: their models loaded (cress and the rest, the first time))
        const f = worldShown.footOf(fieldOf());
        worldWalk.goTo(f.x, f.z + f.hz + 3, Math.PI);
        v.controls.target.set(f.x, f.y0, f.z);
        v.camera.position.set(f.x + 3, f.y0 + 6, f.z + f.hz + 7);
        v.controls.update();
        await wait(1500);
        const withIt = v.stats();
        // (the field hidden and its plants taken away, the island otherwise just as it was: the grass round it the same)
        const field = fieldOf();
        const kept = g3().list;
        worldShown.setHidden(field, true);
        await g3().drawn.set([]);
        await wait(1500);
        const without = v.stats();
        worldShown.setHidden(field, false);
        await g3().drawn.set(kept);
        await wait(1000);
        for (const e of wanderers()) worldShown.setHidden(e, false);
        return { withIt, more: { calls: withIt.calls - without.calls, triangles: withIt.triangles - without.triangles } };
      };
      // (one of each kind ripe; then the seed mound and the sprout; the rest tomatoes, young, growing and ripe)
      await fill((n) => (n < kinds.length ? [kinds[n], 1.1] : n === kinds.length ? [tomato, 0.05] : n === kinds.length + 1 ? [tomato, 0.2] : [tomato, [0.45, 0.8, 1.1][n % 3]]));
      check(await until(() => g3().list.filter((x) => /^p/.test(x.id)).length === 24 && new Set(g3().list.map((x) => x.model)).size >= kinds.length + 2 && new Set(g3().list.map((x) => x.model)).size <= kinds.length + 4, 8000), "24 plots planted: every kind, the seed mound and the sprout, the young and growing tomatoes' own looks (the farm rework, stage 3a1); no straw left (" + new Set(g3().list.map((x) => x.model)).size + " models)");
      const every = await look();
      // (stage 4b: every crop on the shared mound (those with their own mound before, and grades 2 and 3's); not the
      // seed spot, which is its own mound)
      {
        const on = new Set(g3().drawn.mounds);
        const crops = g3().list.filter((x) => /^p/.test(x.id));
        const want = crops.filter((x) => /crop_(corn|roses|watermelon|squash|onion|blueberries|beans|peas|grapes|garlic|potato|radish|sunflower|pumpkin|cress|spring_onion|strawberry|sugar_cane|rice|cotton|pineapple|avocado|eggplant|lavender|leeks|asparagus|macadamia|lychee|tea|peonies|papaya|coconut|bamboo|artichoke|lotus|coffee|vanilla|ginseng|yam|cocoa|cherry_blossom|saffron|starfruit|olives|moonflowers|ginger|peaches|pomegranate|figs|kiwi|cherries|orchids|taro|mango)|plant_tulip|plant_sprout|farm_(cabbage|tomato_tripod|carrots|lettuce)/.test(x.model)); // (stage 3a1: the farm's own copies of Lantern Cove's crops too)
        check(want.length >= 18 && crops.filter((x) => /crop_(rice|cotton|pineapple|avocado|eggplant|lavender|leeks|asparagus)$/.test(x.model)).length === 8 && crops.filter((x) => /crop_(ginger|peaches|pomegranate|figs|kiwi|cherries|orchids|taro|mango)$/.test(x.model)).length === 9 && want.every((x) => on.has(x.id)) && !crops.some((x) => x.model === "garden.plant_mound" && on.has(x.id)), "the shared mound under every crop that stands on one (" + want.length + ": grade 4's 8 and grade 5's 9 among them), not under the seed spot");
      }
      log("info", "every kind and stage: " + every.more.calls + " draws and " + every.more.triangles + " triangles more (the view " + every.withIt.calls + ", " + every.withIt.triangles + ")");
      check(every.more.calls <= 35 && every.more.triangles <= 80000, "every kind at every stage: " + every.more.calls + " more draw calls (35), " + Math.round(every.more.triangles / 1000) + "k more triangles (80k)");
      // (stage 7b1: all four of the field's decorations shown: one shape (one material), so one draw call more at most
      // (two with its shadow), and every vertex of them where the Node check says)
      {
        for (const e of wanderers()) worldShown.setHidden(e, true); // (the island's animals out of the shot, as look()'s)
        await wait(1000);
        const before = v.stats();
        const st = garden().state;
        st.data = Object.assign({}, st.data, { field_decos: { have: ["path_gravel", "arch_wood", "caps_acorn", "border_marigold"], shown: { path: "path_gravel", arch: "arch_wood", caps: "caps_acorn", border: "border_marigold" } } });
        g3().sig = "";
        check(await until(() => g3().list.some((x) => x.id === "fielddeco"), 20000), "the field's four decorations drawn on it in 3D");
        await g3().setting;
        await wait(1500);
        const after = v.stats();
        log("info", "the field's four decorations: " + (after.calls - before.calls) + " draws and " + (after.triangles - before.triangles) + " triangles more");
        check(after.calls - before.calls <= 2 && after.triangles - before.triangles <= 6000, "all four decorations: " + (after.calls - before.calls) + " more draw calls (one shape: at most 2 with its shadow), " + (after.triangles - before.triangles) + " triangles more");
        // (stage 7b2: the lantern arch and lantern caps: their glow merged on its own, one draw call more)
        st.data = Object.assign({}, st.data, { field_decos: { have: [], shown: { path: "path_brick", arch: "arch_lantern", caps: "caps_lantern", border: "border_tulip" } } });
        g3().sig = "";
        check(await until(() => g3().list.some((x) => x.id === "fielddeco" && /arch_lantern/.test(x.model)), 20000), "the lantern styles drawn on the field");
        await g3().setting;
        await wait(1500);
        const lit = v.stats();
        log("info", "the lantern styles: " + (lit.calls - before.calls) + " draws more than none");
        check(lit.calls - before.calls <= 3, "the brick path, lantern arch, lantern caps and tulips: " + (lit.calls - before.calls) + " more draw calls (two shapes, the glow its own: at most 3)");
        for (const e of wanderers()) worldShown.setHidden(e, false);
      }
      // (stage 6b2: a travel crop: drawn in 3D by its own model; in the window its picture from the second sheet, and the
      // mouse on its solid picture over another plot's soil names its own plot (the second sheet's see-through-ness read))
      const kale = FAKE_FARM.rowsNow().crops.find((c) => c.id === "veg.sea_kale");
      check(Boolean(kale), "the travel crops in the rows (update 66)");
      if (kale) {
        await fill((n) => (n === 22 ? [kale, 1.1] : [tomato, 0.05]));
        check(await until(() => g3().list.some((x) => x.id === "p22" && x.model === "garden.crop_sea_kale"), 8000), "a travel crop (sea kale) drawn in 3D by its own model");
        button().click();
        await until(() => S() && S().ready && farmWin() && plantEl(22));
        const kp = plantEl(22);
        check(await until(() => /farm_sprites_2(_\d+)?\.(png|webp)/.test(kp.style.backgroundImage)), "…in the window, its picture from the second sheet (" + kp.style.backgroundImage.slice(0, 80) + ")");
        const sheetJ = await (await fetch("assets/world/sunrise/farm_sprites.json")).json();
        const img2 = new Image();
        img2.src = kp.style.backgroundImage.replace(/^url\("?|"?\)$/g, "");
        await img2.decode();
        const cv2 = document.createElement("canvas");
        cv2.width = img2.naturalWidth;
        cv2.height = img2.naturalHeight;
        const g2b = cv2.getContext("2d");
        g2b.drawImage(img2, 0, 0);
        const s2 = sheetJ.sheet2;
        const rows2 = Math.ceil(Object.keys(s2.cells).length / s2.cols);
        const ci = s2.cells["veg.sea_kale"];
        const alpha2 = (x, y) => {
          const b = kp.getBoundingClientRect();
          const cw = cv2.width / s2.cols;
          const ch = cv2.height / rows2;
          return g2b.getImageData(Math.floor((ci % s2.cols) * cw + ((x - b.left) / b.width) * cw), Math.floor(Math.floor(ci / s2.cols) * ch + ((y - b.top) / b.height) * ch), 1, 1).data[3];
        };
        let hit = null;
        const kb = kp.getBoundingClientRect();
        for (let fy = 0.05; fy < 0.75 && !hit; fy += 0.01)
          for (let fx = 0.15; fx < 0.85 && !hit; fx += 0.02) {
            const x = kb.left + fx * kb.width;
            const y = kb.top + fy * kb.height;
            const under = document.elementFromPoint(x, y);
            const soil = under && under.closest ? under.closest(".farmPlot") : null;
            if (!soil || Number(soil.dataset.plot) === 22) continue;
            // (the sea kale in front there: no other plant drawn over it at that point)
            const over = (q) => { const r = q.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom; };
            if ([...farmWin().querySelectorAll(".farmPlant")].some((q) => q !== kp && over(q) && Number(q.style.zIndex) > Number(kp.style.zIndex))) continue;
            if (alpha2(x, y) > 220) hit = { x, y, soil: Number(soil.dataset.plot) };
          }
        check(Boolean(hit), "found a point on plot 23's sea kale over another plot's soil (" + JSON.stringify(hit) + ")");
        if (hit) {
          landEl().querySelector(".farmField").dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true, clientX: hit.x, clientY: hit.y }));
          const on = () => farmWin().querySelector(".farmOn").textContent;
          check(await until(() => /^Plot 23:/.test(on()), 3000), "the mouse on the sea kale (over plot " + (hit.soil + 1) + "'s soil): plot 23 (" + on() + ")");
        }
        farmWin().close();
        await until(() => !farmWin());
      }
      // (stage 6t: travel berries: drawn in 3D by their own model)
      const berryC = FAKE_FARM.rowsNow().crops.find((c) => c.id === "fruit.travel_berry");
      check(Boolean(berryC), "travel berries in the rows (update 68)");
      if (berryC) {
        await fill((n) => (n === 21 ? [berryC, 1.1] : [tomato, 0.05]));
        check(await until(() => g3().list.some((x) => x.id === "p21" && x.model === "garden.crop_travel_berry"), 8000), "travel berries drawn in 3D by their own model");
      }
      await fill(() => [tomato, 1.1]);
      check(await until(() => g3().list.length === 24 && g3().list.every((x) => x.model === "garden.farm_tomato_tripod" && x.size === 1), 8000), "24 ripe tomatoes on their frames");
      // (the farm window over a field of the tallest crop: the soil you touch is still the plot you press, at two widths;
      // each plant standing on its plot; front ones over back ones; the plots' outlines above them)
      button().click();
      await until(() => S() && S().ready && farmWin() && plantEl(23));
      for (const width of ["1100px", "520px"]) {
        farmWin().style.maxWidth = width;
        await wait(300);
        const misses = soilMisses();
        check(!misses.length, "a tall tomato on every plot, the window " + width + " wide: every plot's soil middle still presses that plot" + (misses.length ? " (" + misses.join(", ") + ")" : ""));
      }
      farmWin().style.maxWidth = "";
      await wait(300);
      {
        const r = landEl().getBoundingClientRect();
        const sheet = await (await fetch("assets/world/sunrise/farm_sprites.json")).json();
        const off = [];
        for (let p = 0; p < 24; p++) {
          const sp = G.spotOf(p);
          const a = G.slantAt(sp.x, sp.z, G.FIELD.soil);
          const b = plantEl(p).getBoundingClientRect();
          const [fx, fy] = sheet.feet["fruit.tomato"];
          if (Math.abs(b.left + fx * b.width - (r.left + a.u * r.width)) > 1 || Math.abs(b.top + fy * b.height - (r.top + a.v * r.height)) > 1) off.push(p + 1);
        }
        check(!off.length, "each plant's foot on its plot's middle, within a pixel" + (off.length ? " (not: " + off.join(", ") + ")" : ""));
        const z = (e) => Number(getComputedStyle(e).zIndex);
        const byDepth = [...Array(24).keys()].sort((a, b) => G.slantAt(G.spotOf(a).x, G.spotOf(a).z).v - G.slantAt(G.spotOf(b).x, G.spotOf(b).z).v);
        check(byDepth.every((p, i) => i === 0 || z(plantEl(p)) >= z(plantEl(byDepth[i - 1]))) && z(plantEl(23)) > z(plantEl(0)), "front plants drawn over back ones (by their foot's height on the screen)");
        check(z(landEl().querySelector(".farmField")) > z(landEl().querySelector(".farmPlants")) && z(landEl().querySelector(".farmMarks")) > z(landEl().querySelector(".farmField")), "the plots' outlines above the plants, the marks above both");
        // (picking by what you see: over a tomato's solid picture, its own plot; over a gap in it, the soil's plot)
        const sheetImg = new Image();
        sheetImg.src = plantEl(23).style.backgroundImage.replace(/^url\("?|"?\)$/g, "");
        await sheetImg.decode();
        const cv = document.createElement("canvas");
        cv.width = sheetImg.naturalWidth;
        cv.height = sheetImg.naturalHeight;
        const g2 = cv.getContext("2d");
        g2.drawImage(sheetImg, 0, 0);
        const alphaAt = (plant, x, y) => {
          const b = plant.getBoundingClientRect();
          const cols = sheet.cols;
          const rows = Math.ceil(Object.keys(sheet.cells).length / cols);
          const i = sheet.cells["fruit.tomato"];
          const cw = cv.width / cols;
          const ch = cv.height / rows;
          return g2.getImageData(Math.floor((i % cols) * cw + ((x - b.left) / b.width) * cw), Math.floor(Math.floor(i / cols) * ch + ((y - b.top) / b.height) * ch), 1, 1).data[3];
        };
        const fieldNow = landEl().querySelector(".farmField");
        const line2 = () => farmWin().querySelector(".farmOn").textContent;
        let solid = null;
        let gap = null;
        const pb = plantEl(23).getBoundingClientRect();
        for (let fy = 0.1; fy < 0.75 && !(solid && gap); fy += 0.01)
          for (let fx = 0.2; fx < 0.8 && !(solid && gap); fx += 0.02) {
            const x = pb.left + fx * pb.width;
            const y = pb.top + fy * pb.height;
            const under = document.elementFromPoint(x, y);
            const soil = under && under.closest ? under.closest(".farmPlot") : null;
            if (!soil || Number(soil.dataset.plot) === 23) continue;
            // (plot 24's picture in front there (no plant in front of it over the point); for the gap, no other plant
            // behind it there either, so the soil is what shows through)
            const over = (q) => { const r = q.getBoundingClientRect(); return x >= r.left && x < r.right && y >= r.top && y < r.bottom; };
            const others = [...farmWin().querySelectorAll(".farmPlant")].filter((q) => q !== plantEl(23) && over(q));
            if (others.some((q) => Number(q.style.zIndex) > Number(plantEl(23).style.zIndex))) continue;
            const a = alphaAt(plantEl(23), x, y);
            if (!solid && a > 220) solid = { x, y, soil: Number(soil.dataset.plot) };
            if (!gap && a < 5 && others.every((q) => alphaAt(q, x, y) < 5)) gap = { x, y, soil: Number(soil.dataset.plot) };
          }
        check(solid && gap, "found a point on plot 24's tomato over another plot's soil, and a gap in it (" + JSON.stringify([solid, gap]) + ")");
        if (solid && gap) {
          fieldNow.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true, clientX: solid.x, clientY: solid.y }));
          await until(() => /^Plot 24:/.test(line2()), 3000);
          check(/^Plot 24:/.test(line2()), "the mouse on plot 24's tomato (over plot " + (solid.soil + 1) + "'s soil): plot 24 (" + line2() + ")");
          fieldNow.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse", bubbles: true, clientX: gap.x, clientY: gap.y }));
          check(new RegExp("^Plot " + (gap.soil + 1) + ":").test(line2()), "…through a gap in it: the soil's plot, " + (gap.soil + 1) + " (" + line2() + ")");
        }
        plotEl(0).focus();
        const o = getComputedStyle(plotEl(0));
        check(document.activeElement === plotEl(0) && o.outlineStyle !== "none" && parseFloat(o.outlineWidth) >= 2 && /rgb\(255, 250, 243\)/.test(o.outlineColor) && /inset/.test(o.boxShadow), "plot 1 in focus behind the tomato on plot 3: its two-tone outline drawn (cream " + o.outlineWidth + ", lavender inside)");
      }
      farmWin().close();
      await until(() => !farmWin());
      const heavy = await look();
      log("info", "24 ripe tomatoes: " + heavy.more.calls + " draws and " + heavy.more.triangles + " triangles more (the view " + heavy.withIt.calls + ", " + heavy.withIt.triangles + ")");
      check(heavy.more.calls <= 35 && heavy.more.triangles <= 80000, "the heaviest crop on all 24 plots: " + heavy.more.calls + " more draw calls (35), " + Math.round(heavy.more.triangles / 1000) + "k more triangles (80k)");
      check(every.withIt.calls <= 150 && every.withIt.triangles <= 300000 && heavy.withIt.calls <= 150 && heavy.withIt.triangles <= 300000, "…and the whole view within the phone's budget both times: " + Math.max(every.withIt.calls, heavy.withIt.calls) + " draws (150), " + Math.round(Math.max(every.withIt.triangles, heavy.withIt.triangles) / 1000) + "k triangles (300k)");
      // (the full review: the whole view as a player sees it, the island's wandering animals shown too, at the heaviest crop)
      {
        for (const e of wanderers()) worldShown.setHidden(e, false);
        await wait(2500);
        const seen = v.stats();
        log("info", "the heaviest view with the island's animals shown: " + seen.calls + " draws, " + seen.triangles + " triangles");
        check(seen.calls <= 150 && seen.triangles <= 300000, "…with the island's wandering animals shown: " + seen.calls + " draws (150), " + Math.round(seen.triangles / 1000) + "k triangles (300k)");
      }
    }

    // ===== An island saved with stage 1's raised bed by the house (no mark): an ordinary bed you can delete; the field
    // goes round it =====
    {
      const was = { x: fieldOf().x, z: fieldOf().z };
      worldShown.remove(fieldOf());
      await worldShown.ensure("garden.bed_raised");
      const old = { a: "garden.bed_raised", x: was.x, z: was.z, r: 0, w: 3.51 };
      worldShown.add(old);
      worldShown.finishChange();
      await garden().ensureField();
      check(fieldOf() && worldShown.entries.includes(old) && Math.hypot(fieldOf().x - was.x, fieldOf().z - was.z) > 2 && !garden().isFarmBed(old), "stage 1's raised bed kept where it was; the field put down round it (" + fieldOf().x + ", " + fieldOf().z + ")");
      document.getElementById("worldBuildButton").click();
      await until(() => worldMode === "build" && worldBuilder, 30000);
      worldBuilder.select(old);
      check(await until(() => !bar.hidden && !bar.querySelector('[data-do="delete"]').hidden), "…in Build it's an ordinary bed: Delete there");
      bar.querySelector('[data-do="delete"]').click();
      check(await until(() => !worldShown.entries.includes(old)) && fieldOf(), "…and deleted; the field stays");
      document.getElementById("worldBuildButton").click();
      await until(() => worldMode === "play");
    }

    // ===== Before update 38 (or the server's farm away): World opens, no field, nothing said; the next visit, the
    // field's back =====
    {
      worldShown.remove(fieldOf());
      worldShown.finishChange();
      await worldGame.save.now();
      check(!(FB.chunks || []).some((c) => c.world === worldGame.world.id && (c.data.objects || []).some((o) => o.a === "garden.farm_field")), "(the field gone from the saved island)");
      $("worldBack").click();
      await until(() => currentScreen === "home" && !worldShown, 15000);
      FB.farmOff = true;
      $("worldCard").click();
      check(await until(() => worldShown && worldWalk && garden().home === FB.worlds[0].id, 90000), "World opens again, the farm away on the server");
      await wait(2500);
      const note = document.getElementById("worldNote");
      check(!fieldOf() && !S() && !(note && /farm/i.test(note.textContent)), "…no field, no farm, nothing said");
      FB.farmOff = false;
      $("worldBack").click();
      await until(() => currentScreen === "home" && !worldShown, 15000);
      $("worldCard").click();
      check(await until(() => worldShown && worldWalk && fieldOf() && g3() && g3().list.length === 24, 90000), "the next visit: your field's back, its 24 plots drawn");
    }
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
