// Sunrise World: the farm on a phone held sideways (844 × 390; docs/design/GARDEN_FARM_PRD.md R1): before update 38 is
// on the server the farm says so kindly; then the farm screen fits (every button 44 px or more and on the screen,
// nothing wider than the screen, the field reached by scrolling the window); with Sunrise's coins failing, changing farm
// gold into them says so kindly and takes nothing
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
    const small = () => [...farmWin().querySelectorAll("button")].filter((b) => b.offsetParent !== null).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < -0.5 || r.right > innerWidth + 0.5; }).map((b) => (b.dataset.place || b.dataset.tool || b.dataset.plot || b.className || b.textContent).toString().slice(0, 20));
    const w = farmWin().getBoundingClientRect();
    check(w.top >= -0.5 && w.bottom <= innerHeight + 0.5 && w.left >= -0.5 && w.right <= innerWidth + 0.5, "the farm window is on the screen (" + [w.left, w.top, w.right, w.bottom].map(Math.round).join(", ") + ")");
    check(small().length === 0 && fits(), "every button 44 px or more, on the screen; nothing wider than it (" + small().join(", ") + ")");
    const last = farmWin().querySelector('.farmPlot[data-plot="23"]');
    last.scrollIntoView({ block: "nearest" });
    await wait(200);
    const lr = last.getBoundingClientRect();
    check(lr.top >= 0 && lr.bottom <= innerHeight + 0.5, "the last plot is reached by scrolling the window");
    for (const place of ["warehouse", "shop", "coins", "tasks"]) {
      farmWin().querySelector('[data-place="' + place + '"]').click();
      await until(() => !farmWin().querySelector(".farmPanel").hidden && farmWin().querySelector(".farmPanel").childElementCount > 0);
      check(small().length === 0 && fits(), "the " + place + " panel fits (" + small().join(", ") + ")");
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
