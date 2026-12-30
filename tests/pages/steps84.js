// Sunrise World: the farm on a phone held upright (390 × 844; docs/design/GARDEN_FARM_PRD.md R1): the farm screen as a
// sheet; holding a tool and dragging it across plots plants them without scrolling or closing the sheet; every button
// 44 px or more and on the screen, nothing wider than the screen, in the field and every panel (stage 5a1: and the Ranch view)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
const plotEl = (n) => farmWin().querySelector('.farmPlot[data-plot="' + n + '"]');
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    // (a real friend with a farm: the Friends place and a friend's farm on a phone (stage 3))
    const alex = addUser("alex", "alex@drawlab.invalid", "password1");
    FB.me = alex;
    await Server.farmGet();
    FB.farms[alex.id].totals.days = 5;
    FB.farms[alex.id].settings = { dog: 0, food_until: null };
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.friendships.push({ requester: FB.me.id, addressee: alex.id, status: "accepted" });
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens (" + innerWidth + " × " + innerHeight + ")");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button");
    button().click();
    check(await until(() => S() && S().ready && plotEl(0), 15000), "the farm opens");
    await wait(500); // (the sheet slides up)
    const r = farmWin().getBoundingClientRect();
    check(r.left >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5 && r.width >= innerWidth - 1, "…as a sheet, on the screen (" + [r.left, r.top, r.right, r.bottom].map(Math.round).join(", ") + ")");

    // ----- dragging the seeds across plots, in the sheet -----
    farmWin().querySelector('[data-tool="plant"]').click();
    await until(() => farmWin().querySelector('.farmPicker [data-seed="veg.radish"]'));
    farmWin().querySelector('.farmPicker [data-seed="veg.radish"]').click();
    const field = farmWin().querySelector(".farmField");
    plotEl(0).scrollIntoView({ block: "center" });
    const top = farmWin().scrollTop;
    const at = (n) => { const b = plotEl(n).getBoundingClientRect(); return { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2, pointerId: 3, pointerType: "touch", bubbles: true }; };
    plotEl(0).dispatchEvent(new PointerEvent("pointerdown", at(0)));
    field.dispatchEvent(new PointerEvent("pointermove", at(2)));
    field.dispatchEvent(new PointerEvent("pointermove", at(4)));
    field.dispatchEvent(new PointerEvent("pointerup", at(4)));
    check(await until(() => [0, 2, 4].every((n) => S().data.plots[n].crop === "veg.radish")), "a drag down the bed: 3 radishes planted");
    check(farmWin() && farmWin().open && farmWin().scrollTop === top, "…the sheet neither scrolled nor closed (" + top + " → " + (farmWin() && farmWin().scrollTop) + ")");
    check(getComputedStyle(field).touchAction === "none" && field.closest(".farmSlant").classList.contains("noSheetPull"), "…holding a tool, the field doesn't pan or pull the sheet");

    // ----- everything fits a phone: buttons 44 px and on the screen, nothing wider than it, in every place -----
    farmWin().querySelector('[data-tool="plant"]').click(); // (put the seeds down)
    const fits = () => farmWin().scrollWidth <= farmWin().clientWidth + 1;
    // (what sticks out past the window's right edge, when something does)
    const wider = () => { const w = farmWin(); const edge = w.getBoundingClientRect().left + w.clientLeft + w.clientWidth + 1; return w.scrollWidth + " > " + w.clientWidth + ": " + [...w.querySelectorAll("*")].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > edge).slice(0, 4).map((e) => (typeof e.className === "string" && e.className ? e.className : e.tagName) + " " + Math.round(e.getBoundingClientRect().right - edge)).join("; "); };
    // (the field's plots are UI.md's one exception to 44 px: checked for their own size below (T2c.4))
    // (buttons you can see: not inside a closed More (its content isn't shown, though it keeps a box))
    const small = () => [...farmWin().querySelectorAll("button")].filter((b) => b.offsetParent !== null && !b.classList.contains("farmPlot") && !b.closest("details:not([open])")).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5 || r.left < -0.5 || r.right > innerWidth + 0.5; }) /* (half a pixel: layout's sub-pixel rounding) */.map((b) => { const r = b.getBoundingClientRect(); return (b.dataset.place || b.dataset.tool || b.dataset.plot || b.className || b.textContent).toString().slice(0, 20) + "@" + [r.left, r.right, r.width, r.height].map(Math.round).join("/") + "<" + innerWidth; });
    check(small().length === 0, "the field: every button 44 px or more, on the screen (" + small().join(", ") + ")");
    check(fits(), "…nothing wider than the screen");
    // ----- the field's plots (UI.md's one exception to 44 px: GARDEN_FARM_PRD.md R1a): at 390 and 360 px wide, the field
    // edge to edge; every plot's soil presses that plot; a 24 px circle fits in every plot (WCAG 2.5.8) -----
    const G = await import("./js/world/features/garden/grow.js");
    const slant = () => farmWin().querySelector(".farmSlant");
    const misses = () => {
      slant().scrollIntoView({ block: "center" });
      const r = slant().getBoundingClientRect();
      const bad = [];
      for (let p = 0; p < 24; p++) {
        const sp = G.spotOf(p);
        const a = G.slantAt(sp.x, sp.z, G.FIELD.soil);
        const under = document.elementFromPoint(r.left + a.u * r.width, r.top + a.v * r.height);
        const b = under && under.closest ? under.closest(".farmPlot") : null;
        if (!b || Number(b.dataset.plot) !== p) bad.push(p + 1);
      }
      return bad;
    };
    for (const wide of [390, 360, 320]) { // (320: the rework, stage 1)
      farmWin().style.maxWidth = wide + "px";
      await wait(400);
      const plot = plotEl(0).getBoundingClientRect(); // (a turned square's box: its diamond's two diagonals)
      const a = plot.width / 2;
      const b = plot.height / 2;
      const circle = (2 * a * b) / Math.hypot(a, b);
      const m = misses();
      const sw = slant().getBoundingClientRect().width;
      check(Math.abs(sw - farmWin().clientWidth) < 2 && fits(), "a phone " + wide + " px wide: the field edge to edge (" + Math.round(sw) + " of " + farmWin().clientWidth + "), nothing wider than the screen" + (fits() ? "" : " (wider: " + wider() + ")"));
      check(!m.length && circle >= 24, "…every plot's soil presses it, each plot " + Math.round(plot.width) + " × " + Math.round(plot.height) + " px with a " + circle.toFixed(1) + " px circle inside (24: WCAG 2.5.8)" + (m.length ? "; missed: " + m.join(", ") : ""));
    }
    farmWin().style.maxWidth = "";
    document.documentElement.dataset.theme = "dark";
    await wait(200);
    check(getComputedStyle(plotEl(0)).backgroundColor === "rgba(0, 0, 0, 0)" && !misses().length, "the dark theme: the plots still see-through (only the field's picture shows), still pressed where they are");
    delete document.documentElement.dataset.theme;

    for (const place of ["warehouse", "shop", "coins", "tasks", "book"]) {
      farmWin().querySelector('[data-place="' + place + '"]').click();
      await until(() => !farmWin().querySelector(".farmPanel").hidden && farmWin().querySelector(".farmPanel").childElementCount > 0);
      check(small().length === 0 && fits(), "the " + place + " panel fits: buttons 44 px or more, nothing wider than the screen (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    // (the Friends place: the friend's row, every More open, your dogs (with food buttons))
    FB.farms[FB.me.id].totals.days = 5;
    FB.farms[FB.me.id].dogs = [1];
    FB.farms[FB.me.id].settings = { dog: 1, food_until: null };
    // (stage L: Alex's tricks today in your log: one line with Block on it)
    for (const k of ["weeds", "bugs", "weeds"]) {
      FAKE_FARM.log(FB.farms[FB.me.id], alex.id, "trick", 1);
      Object.assign(FB.farms[FB.me.id].log[FB.farms[FB.me.id].log.length - 1], { plot: 0, crop: "veg.potato", kind: k });
    }
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    button().click();
    await until(() => S() && S().ready && farmWin() && farmWin().open, 15000);
    // (stage S1: every tab of the Shop fits a phone: the seed cards and a buy card, Pets (your dog and its food), Items
    // (with stage L's Tricks part: a real friend), Rare when there's something in it)
    farmWin().querySelector('[data-place="shop"]').click();
    const tabOf = (k) => farmWin().querySelector('.farmShopTab[data-tab="' + k + '"]');
    await until(() => tabOf("seeds"));
    check(["seeds", "pets", "items", "rare"].every((k) => tabOf(k)), "the Shop's four tabs: Seeds, Pets, Items, Rare (every update there)");
    for (const k of ["seeds", "pets", "items", "rare"]) {
      if (!tabOf(k)) continue;
      tabOf(k).click();
      await until(() => tabOf(k).getAttribute("aria-pressed") === "true" && farmWin().querySelector(".farmPanel").childElementCount > 1);
      if (k === "items") await until(() => farmWin().querySelector(".farmTrickItem"));
      if (k === "pets") await until(() => farmWin().querySelector(".farmDog"));
      check(small().length === 0 && fits(), "the Shop's " + k + " tab fits: buttons 44 px or more, nothing wider than the screen (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    tabOf("seeds").click();
    await until(() => farmWin().querySelector(".farmSeedCard:not(.locked)"));
    const cardsRow = [...farmWin().querySelectorAll(".farmSeedCard")];
    const across = cardsRow.filter((c) => c.offsetTop === cardsRow[0].offsetTop).length;
    // (as many columns as fit, each at least 96 px with 8 px gaps: 3 at a 375 px phone's 343 px; Edge's narrowest window,
    // 476 px, gives the test a wider grid)
    const gridW = farmWin().querySelector(".farmSeedCards").getBoundingClientRect().width;
    check(across === Math.floor((gridW + 8) / 104) && across >= 3, "…the seed cards as many across as fit, 96 px or more each (" + across + " across, the grid " + Math.round(gridW) + " px wide)");
    farmWin().querySelector(".farmSeedCard:not(.locked)").click();
    check(await until(() => farmWin().querySelector(".farmBuyCard")) && small().length === 0 && fits(), "…a seed's buy card fits: 44 px, nothing wider (" + small().join(", ") + ")");
    farmWin().querySelector('[data-place="friends"]').click();
    await until(() => farmWin().querySelector('.farmPanel [data-friend="' + alex.id + '"] .farmVisit') && farmWin().querySelector(".farmDogsLine"));
    farmWin().querySelectorAll(".farmSafety").forEach((d) => (d.open = true));
    await wait(100);
    const summaries = [...farmWin().querySelectorAll(".farmSafety summary")].filter((x) => { const r = x.getBoundingClientRect(); return r.width < 44 || r.height < 44; });
    check([...farmWin().querySelectorAll(".farmLog")].some((r) => /played tricks on your crops: 2 weeds, 1 bug/.test(r.textContent) && r.querySelector(".farmBlockTricks")), "your log: Alex's tricks on one line, with Block on it");
    check(small().length === 0 && !summaries.length && fits(), "the Friends place fits: the friend, More (Block, Report), the trick line's Block, the line to your dogs (in Pets): 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    // (a friend's farm: Help all, Pick all and the trick tools)
    farmWin().querySelector('.farmPanel [data-friend="' + alex.id + '"] .farmVisit').click();
    await until(() => /Alex's farm|alex's farm/.test(farmWin().querySelector(".farmTitle").textContent) && farmWin().querySelector('[data-tool="trickBugs"]'));
    check(farmWin().querySelectorAll(".farmTools button").length === 4 && small().length === 0 && fits(), "a friend's farm on a phone: Help all, Pick all, Weeds and Bugs tricks, 44 px, nothing wider (" + small().join(", ") + ")");
    // ----- stage 5a1: the Ranch view on a phone (stage 5a2: six kinds, the paddock full, one in the meadow, the trough run out, a
    // card's names and Swap in's list open) -----
    {
      const f = FB.farms[FB.me.id];
      const now = Math.floor(FAKE_FARM.now() / 1000);
      f.level = Math.max(f.level, 40); // (stage 5a2: the Shop's Room row too)
      // (stage 5a2: all six kinds, the paddock full (10 places) and one in the meadow)
      const kinds6 = ["chicken", "duck", "sheep", "cow", "pig", "alpaca"];
      f.ranch = { paddock: FAKE_FARM.now(), room: 2, trough: 0, settled_at: now, trough_out: now - 3600, animals: FAKE_FARM.rows.ranch.names.slice(0, 11).map((name, i) => ({ id: i + 1, kind: kinds6[i % 6], name, favourite: i === 0, grown_at: i === 3 ? now + 86400 : now - 10, place: i < 8 ? "paddock" : "meadow", progress: 0, goods: i < 3 ? 2 : 0 })) };
      farmWin().querySelector(".dialogX").click();
      await until(() => !farmWin());
      button().click();
      await until(() => S() && S().ready && farmWin() && farmWin().querySelector('.farmBedTab[data-view="ranch"]'), 15000);
      farmWin().querySelector('.farmBedTab[data-view="ranch"]').click();
      await until(() => farmWin().querySelector(".farmRanch .farmAnimalCard"));
      farmWin().querySelector(".farmRanch .farmNameIt").click();
      await until(() => farmWin().querySelector(".farmRanch .farmNameChoice"));
      farmWin().querySelector(".farmRanch .farmSwapIn").click();
      await until(() => farmWin().querySelector(".farmRanch .farmSwapPick .farmSwap"));
      await wait(150);
      check(small().length === 0 && fits(), "the Ranch view on a phone: every button 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
      // (stage 5b1: the Merchant tab here, and the top bar with a big number of acorns too)
      f.merchant = { days: 1, day: FAKE_FARM.day(), visit: null, crop: null, next: null };
      f.wallet.acorns = 12345;
      farmWin().querySelector(".dialogX").click();
      await until(() => !farmWin());
      button().click();
      await until(() => S() && S().ready && farmWin() && farmWin().querySelector('[data-place="shop"]'), 15000);
      farmWin().querySelector('[data-place="shop"]').click();
      await until(() => farmWin().querySelector('.farmShopTab[data-tab="merchant"]'));
      farmWin().querySelector('.farmShopTab[data-tab="merchant"]').click();
      await until(() => farmWin().querySelector(".farmMerchantBuy"));
      await wait(100);
      const smallM = small().filter((x) => { const m = /^farmShopTab@-?[\d.]+\/-?[\d.]+\/([\d.]+)\/([\d.]+)</.exec(String(x)); return !(m && Number(m[1]) >= 44 && Number(m[2]) >= 44); });
      check(smallM.length === 0 && fits() && farmWin().querySelector(".farmAcorns") && farmWin().querySelector(".farmMerchantDeco .farmMerchantBuy"), "the Merchant tab (its decoration's card too: stage 5b2) and the top bar's acorns on a phone: 44 px, nothing wider (" + smallM.join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
      farmWin().querySelector('[data-place="shop"]').click();
      await until(() => farmWin().querySelector('.farmShopTab[data-tab="ranch"]'));
      farmWin().querySelector('.farmShopTab[data-tab="ranch"]').click();
      await until(() => farmWin().querySelector(".farmRoomItem .farmBuyRoom"));
      await wait(100);
      // (the Shop's tabs are a row that scrolls sideways (UI.md): one scrolled out of view isn't off the screen)
      const smallHere = small().filter((x) => {
        const m = /^farmShopTab@-?[\d.]+\/-?[\d.]+\/([\d.]+)\/([\d.]+)</.exec(String(x));
        return !(m && Number(m[1]) >= 44 && Number(m[2]) >= 44); // (a tab of 44 px or more, only scrolled aside: fine)
      });
      check(smallHere.length === 0 && fits(), "the Shop's Ranch tab with Room on a phone: 44 px, nothing wider (" + smallHere.join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    // (stage 3c on a phone: the welcome back card, a friend without a farm (Invite), the window from the Dashboard)
    const nina = addUser("nina", "nina@drawlab.invalid", "password1");
    FB.friendships.push({ requester: FB.me.id, addressee: nina.id, status: "accepted" });
    FB.farms[FB.me.id].played_day = FAKE_FARM.G.addDays(FAKE_FARM.day(), -14);
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    button().click();
    check(await until(() => farmWin() && farmWin().querySelector(".farmWelcome"), 15000) && small().length === 0 && fits(), "the welcome back card on a phone: 44 px, nothing wider (" + small().join(", ") + ")");
    farmWin().querySelector('[data-place="friends"]').click();
    check(await until(() => farmWin().querySelector('.farmInvitable[data-friend="' + nina.id + '"] .farmInvite')) && small().length === 0 && fits(), "a friend without a farm (Invite) on a phone: 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    $("worldBack").click();
    await until(() => currentScreen === "home" && !worldShown, 15000);
    document.getElementById("farmCard").click();
    check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000), "the Dashboard's Farm card on a phone: the farm window");
    await wait(500);
    const r2 = farmWin().getBoundingClientRect();
    check(r2.left >= 0 && r2.right <= innerWidth + 0.5 && small().length === 0 && fits(), "…as a sheet, buttons 44 px, nothing wider (" + small().join(", ") + ")");
    // (stage M: a tester's eight places and the Testing place on a phone, in the Dashboard's window too)
    farmWin().querySelector(".dialogX").click();
    await until(() => !farmWin());
    FB.me.username = "owner"; // (stage A: the admin: the row, the big message box and what you've sent too)
    document.getElementById("farmCard").click();
    check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlace[data-place="testing"]'), 15000) && small().length === 0 && fits(), "a tester on a phone: eight places, 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    farmWin().querySelector('.farmPlace[data-place="testing"]').click();
    await until(() => farmWin().querySelector('.farmTesterRow[data-item="time"]') && farmWin().querySelector(".farmAdminWho"));
    await wait(100);
    const choice = () => [...farmWin().querySelectorAll(".farmAdminChoice")].filter((c) => { const r = c.getBoundingClientRect(); return r.height < 43.5 || r.right > innerWidth + 0.5; }).length;
    check(small().length === 0 && fits() && farmWin().querySelectorAll(".farmAdminChoice").length === 3 && choice() === 0, "the Admin panel on a phone (the admin: Me | Username | Everyone, every tool): every button and choice 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    farmWin().querySelector('.farmAdminWho input[value="everyone"]').click();
    await until(() => !farmWin().querySelector('.farmTesterRow[data-item="time"]'));
    await wait(100);
    check(small().length === 0 && fits(), "…for everyone (only what adds): 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
