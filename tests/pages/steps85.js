// Sunrise World: the farm on a phone held sideways (844 × 390; docs/design/GARDEN_FARM_PRD.md R1): before update 38 is
// on the server the farm says so kindly; then the farm screen fits (every button 44 px or more and on the screen,
// nothing wider than the screen, the field reached by scrolling the window); with Sunrise's coins failing, changing farm
// gold into them says so kindly and takes nothing; stage 5a1: the Ranch view fits on its side
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const garden = () => worldGame.ask("garden");
const S = () => garden().state;
const button = () => document.getElementById("worldGarden");
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    localStorage.setItem("sunrise-world-quality", "low");
    localStorage.setItem("sunrise-world-follow", "off");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    FB.coinsBroken = true; // (coins failing to load: the exchange must say so)
    FB.farmOff = true; // (update 38 not run yet)
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(200);
    $("worldCard").click();
    check(await until(() => worldShown && worldWalk && worldGame, 90000), "World opens (" + innerWidth + " × " + innerHeight + ")");
    check(await until(() => button() && !button().hidden, 20000), "the Garden button");
    const r0 = button().getBoundingClientRect();
    check(r0.width >= 44 && r0.height >= 44 && r0.left >= 0 && r0.right <= innerWidth && r0.bottom <= innerHeight, "…44 px or more, on the screen");
    button().click();
    check(await until(() => farmWin() && /isn't ready on the server/.test(farmWin().textContent)), "update 38 not on the server: the farm says so kindly");
    farmWin().close();
    await until(() => !farmWin());
    FB.farmOff = false;
    button().click();
    check(await until(() => S() && S().ready && farmWin().querySelector(".farmPlot"), 15000), "…once it is: the farm opens");
    await wait(500); // (the window's slide)

    // ----- it fits a phone on its side -----
    const fits = () => farmWin().scrollWidth <= farmWin().clientWidth + 1;
    // (what sticks out past the window's right edge, when something does)
    const wider = () => { const w = farmWin(); const edge = w.getBoundingClientRect().left + w.clientLeft + w.clientWidth + 1; return w.scrollWidth + " > " + w.clientWidth + ": " + [...w.querySelectorAll("*")].filter((e) => e.getClientRects().length && e.getBoundingClientRect().right > edge).slice(0, 4).map((e) => (typeof e.className === "string" && e.className ? e.className : e.tagName) + " " + Math.round(e.getBoundingClientRect().right - edge)).join("; "); };
    // (the field's plots are UI.md's one exception to 44 px: checked for their own size below (T2c.4))
    const small = () => [...farmWin().querySelectorAll("button")].filter((b) => b.offsetParent !== null && !b.classList.contains("farmPlot")).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < -0.5 || r.right > innerWidth + 0.5; }).map((b) => (b.dataset.place || b.dataset.tool || b.dataset.plot || b.className || b.textContent).toString().slice(0, 20));
    const w = farmWin().getBoundingClientRect();
    check(w.top >= -0.5 && w.bottom <= innerHeight + 0.5 && w.left >= -0.5 && w.right <= innerWidth + 0.5, "the farm window is on the screen (" + [w.left, w.top, w.right, w.bottom].map(Math.round).join(", ") + ")");
    check(small().length === 0 && fits(), "every button 44 px or more, on the screen; nothing wider than it (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    // ----- the field beside the rest, sized to the height: all of it, and its line, on the screen without scrolling; every
    // plot's soil presses that plot; the seed picker beside it too (GARDEN_FARM_PRD.md R1a) -----
    const G = await import("./js/world/features/garden/grow.js");
    const slant = farmWin().querySelector(".farmSlant");
    const onScreen = (e) => { const r = e.getBoundingClientRect(); return r.top >= -0.5 && r.left >= -0.5 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5; };
    const noScroll = () => farmWin().scrollHeight <= farmWin().clientHeight + 1;
    const sr = slant.getBoundingClientRect();
    check(onScreen(slant) && onScreen(farmWin().querySelector(".farmOn")) && noScroll(), "the field (" + Math.round(sr.width) + " × " + Math.round(sr.height) + ") and its line on the screen, nothing to scroll (" + farmWin().scrollHeight + " / " + farmWin().clientHeight + ")");
    const bad = [];
    for (let p = 0; p < 24; p++) {
      const sp = G.spotOf(p);
      const a = G.slantAt(sp.x, sp.z, G.FIELD.soil);
      const under = document.elementFromPoint(sr.left + a.u * sr.width, sr.top + a.v * sr.height);
      const b = under && under.closest ? under.closest(".farmPlot") : null;
      if (!b || Number(b.dataset.plot) !== p) bad.push(p + 1);
    }
    check(!bad.length, "every plot's soil presses that plot" + (bad.length ? " (missed: " + bad.join(", ") + ")" : ""));
    farmWin().querySelector('.farmPlot[data-plot="1"]').click();
    await until(() => !farmWin().querySelector(".farmPicker").hidden);
    const rows = [...farmWin().children].filter((e) => e.getClientRects().length).map((e) => (e.className || e.tagName).toString().split(" ")[0] + " " + Math.round(e.getBoundingClientRect().height)).join(", ");
    check(onScreen(farmWin().querySelector(".farmPicker")) && onScreen(slant) && noScroll(), "the seed picker beside the field, still nothing to scroll (" + farmWin().scrollHeight + " / " + farmWin().clientHeight + ": " + rows + ")");
    farmWin().querySelector(".farmPicker").hidden = true;
    // (a small phone on its side (667 px wide, as an iPhone SE): the field narrower so the column beside it keeps its room;
    // the tools as just their pictures (their names kept); still all on the screen, each plot still holding a 24 px circle)
    farmWin().style.maxWidth = "667px";
    await wait(400);
    const sr2 = slant.getBoundingClientRect();
    const p0 = farmWin().querySelector('.farmPlot[data-plot="0"]').getBoundingClientRect();
    const circle = (2 * (p0.width / 2) * (p0.height / 2)) / Math.hypot(p0.width / 2, p0.height / 2);
    const feed = farmWin().querySelector('[data-tool="feed"]');
    check(onScreen(slant) && onScreen(farmWin().querySelector(".farmOn")) && noScroll() && fits() && circle >= 24, "667 px wide: the field " + Math.round(sr2.width) + " × " + Math.round(sr2.height) + ", a " + circle.toFixed(1) + " px circle in a plot, all on the screen, nothing to scroll (" + farmWin().scrollHeight + " / " + farmWin().clientHeight + ": " + [...farmWin().children].filter((e) => e.getClientRects().length).map((e) => (e.className || e.tagName).toString().split(" ")[0] + " " + Math.round(e.getBoundingClientRect().height)).join(", ") + "; places " + [...farmWin().querySelectorAll(".farmPlace")].map((b) => Math.round(b.getBoundingClientRect().width)).join("+") + " in " + Math.round(farmWin().querySelector(".farmNav").getBoundingClientRect().width) + ")" + (fits() ? "" : "; wider: " + wider()));
    check(getComputedStyle(feed.querySelector(".farmToolWord")).display === "none" && /× \d/.test(feed.textContent) && /^Fertiliser × \d+$/.test(feed.getAttribute("aria-label")) && small().length === 0, "…the tools as their pictures (the fertiliser's count still shown), their names kept, 44 px (" + small().join(", ") + ")");
    farmWin().style.maxWidth = "";
    for (const place of ["warehouse", "shop", "coins", "tasks"]) {
      farmWin().querySelector('[data-place="' + place + '"]').click();
      await until(() => !farmWin().querySelector(".farmPanel").hidden && farmWin().querySelector(".farmPanel").childElementCount > 0);
      check(small().length === 0 && fits(), "the " + place + " panel fits (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    // (stage S1: each Shop tab fits on its side; the tabs stay in view when the part scrolls to its end)
    farmWin().querySelector('[data-place="shop"]').click();
    const tabOf = (k) => farmWin().querySelector('.farmShopTab[data-tab="' + k + '"]');
    await until(() => tabOf("seeds"));
    for (const k of ["seeds", "pets", "items", "rare", "ranch"]) {
      if (!tabOf(k)) continue;
      tabOf(k).click();
      await until(() => tabOf(k).getAttribute("aria-pressed") === "true");
      await wait(100);
      check(small().length === 0 && fits(), "the Shop's " + k + " tab fits on its side (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    tabOf("seeds").click();
    await until(() => farmWin().querySelector(".farmSeedCard"));
    const scroller = (() => { let e = farmWin().querySelector(".farmPanel"); while (e && e !== farmWin() && !(e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e || farmWin(); })();
    scroller.scrollTop = scroller.scrollHeight;
    await wait(150);
    const tr = tabOf("seeds").getBoundingClientRect();
    const wr = farmWin().getBoundingClientRect();
    check(scroller.scrollTop > 0 && tr.top >= wr.top - 1 && tr.bottom <= wr.bottom + 1, "…the tabs still in view with the part scrolled to its end (scrolled " + Math.round(scroller.scrollTop) + " px; " + Math.round(tr.top) + " in " + Math.round(wr.top) + " to " + Math.round(wr.bottom) + ")");

    // ----- stage 5a1: the Ranch view on a phone (stage 5a2: six kinds, the paddock full, one in the meadow, the trough run out, a
    // card's names and Swap in's list open) -----
    {
      const f = FB.farms[FB.me.id];
      const now = Math.floor(FAKE_FARM.now() / 1000);
      f.level = Math.max(f.level, 40); // (stage 5a2: the Shop's Room row too)
      // (stage 5a2: all six kinds, the paddock full (10 places) and one in the meadow)
      const kinds6 = ["chicken", "duck", "sheep", "cow", "pig", "alpaca"];
      f.ranch = { paddock: FAKE_FARM.now(), room: 2, trough: 0, settled_at: now, trough_out: now - 3600, animals: FAKE_FARM.rows.ranch.names.slice(0, 11).map((name, i) => ({ id: i + 1, kind: kinds6[i % 6], name, favourite: i === 0, grown_at: i === 3 ? now + 86400 : now - 10, place: i < 8 ? "paddock" : "meadow", progress: 0, goods: i < 3 ? 2 : 0 })) };
      farmWin().close();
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
      check(small().length === 0 && fits(), "the Ranch view on its side: every button 44 px, nothing wider (" + small().join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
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
      check(smallM.length === 0 && fits() && farmWin().querySelector(".farmAcorns") && farmWin().querySelector(".farmMerchantDeco .farmMerchantBuy"), "the Merchant tab (its decoration's card too: stage 5b2) and the top bar's acorns on its side: 44 px, nothing wider (" + smallM.join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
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
      check(smallHere.length === 0 && fits(), "the Shop's Ranch tab with Room on its side: 44 px, nothing wider (" + smallHere.join(", ") + (fits() ? "" : "; wider: " + wider()) + ")");
    }
    // ----- Sunrise's coins failing: changing farm gold into them says so, and takes nothing -----
    FB.farmShift = 24 * 3600 * 1000; // (a day's room)
    farmWin().close();
    await until(() => !farmWin());
    button().click();
    await until(() => S() && S().ready && farmWin().querySelector('[data-place="coins"]'));
    farmWin().querySelector('[data-place="coins"]').click();
    await until(() => farmWin().querySelector(".farmExchangeGo"));
    const gold = S().data.wallet.gold;
    farmWin().querySelector(".farmExchangeN").value = "2";
    farmWin().querySelector(".farmExchangeGo").click();
    check(await until(() => farmWin().querySelector(".farmSaid").textContent.length > 0), "coins failing: changing farm gold says what went wrong (" + farmWin().querySelector(".farmSaid").textContent + ")");
    check(S().data.wallet.gold === gold && !(FB.ledger || []).some((x) => x.reason === "From your farm"), "…and takes no farm gold, gives no coins");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
