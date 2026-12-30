// The farm's rework, stage 1 (docs/design/GARDEN_FARM_REWORK_PRD.md): the farm window on a phone (the window narrowed in
// the page to 390 and 320 px, as steps84: the test browser opens wider than asked). The dock (Field, Shop, Friends, Tasks,
// More) at the bottom; More's sheet with the rest and the times switch; a place in it pressed through More; the slim top
// bar (the level's badge, "Level N" still said) in one row at 320 px; the field (all its plots), its tools and the dock on
// the screen without scrolling; quiet plots (a growing plot's time only on the plot you're on, or every plot by the
// switch, kept on the device; ripe a sparkle, its word kept for the screen reader)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const farmWin = () => document.getElementById("worldFarm");
(async () => {
  try {
    window.confirm = () => true;
    askYesNo = async () => true;
    localStorage.removeItem("sunrise-farm-times");
    const fay = addUser("fay", "fay@drawlab.invalid", "password1");
    fay.display_name = "Fay";
    FB.me = fay;
    await Server.farmGet();
    const me = FB.farms[fay.id];
    me.level = 12;
    me.wallet.gold = 5000000;
    me.plots = 24;
    me.plotRows = Array.from({ length: 24 }, (_, plot) => FAKE_FARM.empty({ plot }));
    // (radishes ripe on plots 1 and 2; cabbages growing on 3 and 4 (days to go))
    await Server.farmBuy("veg.radish", 2);
    FB.farmShift = -3 * 24 * 3600 * 1000;
    await Server.farmAct([0, 1], "plant", "veg.radish");
    FB.farmShift = 0;
    await Server.farmBuy("veg.cabbage", 2);
    await Server.farmAct([2, 3], "plant", "veg.cabbage");
    await afterLogIn(); await wait(300);
    await openApp("dashboard"); await wait(300);
    document.getElementById("farmCard").click();
    check(await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000), "the farm opens from the Dashboard");
    farmWin().style.maxWidth = "390px";
    await wait(400);
    const w = farmWin();
    const box = (e) => e.getBoundingClientRect();
    const shown = (e) => e && e.offsetParent !== null && getComputedStyle(e).display !== "none";

    // ----- the dock -----
    const dock = [...w.querySelectorAll(".farmNav > .farmPlace")].filter(shown);
    const ids = dock.map((b) => b.dataset.place || (b.classList.contains("farmMore") ? "more" : "?"));
    check(ids.join() === "field,shop,friends,tasks,more", "the dock: Field, Shop, Friends, Tasks, More (" + ids.join() + ")");
    check(dock.every((b) => box(b).height >= 44 && box(b).width >= 44 && b.textContent.trim()), "…each 44 px or more, with its word");
    check(Math.abs(box(w.querySelector(".farmNav")).bottom - box(w).bottom) < 4, "…at the window's foot");
    check(!shown(w.querySelector('[data-place="warehouse"]')), "the rest not in the dock: Warehouse in More's sheet");
    // (the stage review's: the keyboard reaches the dock after the content above it; a swipe on the dock never pulls the sheet)
    const body = w.querySelector(".farmBody");
    check(body.lastElementChild === w.querySelector(".farmNav") && w.querySelector(".farmNav").classList.contains("noSheetPull"), "the dock after the content in the keyboard's order, and a swipe on it never pulls the sheet shut");

    // ----- the top bar, the field, its tools and the dock all on the screen without scrolling -----
    const top = box(w.querySelector(".farmTop"));
    check(top.height < 70 && w.querySelector(".farmTitle").textContent.trim() === "Your farm" && w.querySelector(".farmWhere").textContent === "Field" && /^Level \d+$/.test(w.querySelector(".farmLevel").textContent), "the top bar in one row (" + Math.round(top.height) + " px): \"Your farm\", the place \"Field\" under it, \"" + w.querySelector(".farmLevel").textContent + "\" in its badge");
    w.scrollTop = 0;
    await wait(100);
    const plots = [...w.querySelectorAll(".farmPlot")].filter((b) => Number(b.dataset.plot) < 24);
    const inView = (r) => r.top >= box(w).top - 1 && r.bottom <= box(w).bottom + 1;
    check(plots.length === 24 && plots.every((b) => inView(box(b))) && inView(box(w.querySelector(".farmTools"))) && inView(box(w.querySelector(".farmNav"))), "on a phone the field (all 24 plots), its tools and the dock fit without scrolling");

    // ----- More's sheet -----
    const More = () => w.querySelector(".farmMore");
    const more = { click: () => More().click(), getAttribute: (k) => More().getAttribute(k) };
    more.click();
    await wait(200);
    let sheet = w.querySelector(".farmMoreSheet");
    const inSheet = [...sheet.querySelectorAll(".farmPlace")].filter(shown).map((b) => b.dataset.place);
    check(shown(sheet) && more.getAttribute("aria-expanded") === "true" && ["warehouse", "coins", "book"].every((k) => inSheet.includes(k)) && shown(sheet.querySelector(".farmTimesSwitch")), "More: its sheet (" + inSheet.join(", ") + ") and the times switch");
    sheet.querySelector('[data-place="warehouse"]').click();
    check(await until(() => !w.querySelector(".farmPanel").hidden), "Warehouse from More's sheet opens it");
    const more2 = w.querySelector(".farmMore");
    check(!shown(w.querySelector(".farmMoreSheet")) && more2.getAttribute("aria-pressed") === "true" && w.querySelector(".farmWhere").textContent === "Warehouse", "…the sheet closes, More shows pressed, the heading says Warehouse (sheet " + shown(w.querySelector(".farmMoreSheet")) + ", pressed " + more2.getAttribute("aria-pressed") + ", heading " + w.querySelector(".farmWhere").textContent + ")");
    more.click();
    await wait(100);
    w.dispatchEvent(new Event("cancel", { cancelable: true }));
    await wait(100);
    check(!shown(sheet) && w.open, "Escape closes More's sheet first (the window stays)");
    w.querySelector('[data-place="field"]').click();
    await until(() => w.querySelector(".farmPanel").hidden);

    // ----- quiet plots -----
    const mark = (n) => w.querySelector('.farmMark[data-plot="' + n + '"]');
    const timeShown = (n) => { const t = mark(n) && mark(n).querySelector(".farmMarkWords.time"); return Boolean(t && t.offsetParent !== null); };
    check(mark(2) && /\d/.test(mark(2).textContent) && !timeShown(2) && !timeShown(3), "a growing plot's time isn't shown on the field (the cabbages), though it's still in its mark");
    w.querySelector('.farmPlot[data-plot="2"]').focus();
    await wait(100);
    check(timeShown(2) && !timeShown(3), "…on the plot you're on, its time shows");
    const ripe = mark(0);
    const word = ripe && ripe.querySelector(".farmMarkWords");
    check(ripe && ripe.classList.contains("plainRipe") && /Ripe/.test(ripe.textContent) && word && getComputedStyle(word).clipPath !== "none" && ripe.querySelector("svg"), "ripe: a sparkle, its word \"Ripe\" kept for the screen reader");
    more.click();
    await wait(100);
    sheet = w.querySelector(".farmMoreSheet");
    const sw = () => /** @type {HTMLInputElement} */ (w.querySelector(".farmTimesSwitch input"));
    sw().click();
    await wait(100);
    check(sw().checked && timeShown(3) && localStorage.getItem("sunrise-farm-times") === "on", "\"Show times on plots\": every plot's time shows, kept on this device (checked " + sw().checked + ", shown " + timeShown(3) + ", kept " + localStorage.getItem("sunrise-farm-times") + ", mark " + (mark(3) && mark(3).className) + ")");
    sw().click();
    await wait(100);
    check(!timeShown(3) && localStorage.getItem("sunrise-farm-times") === "off", "…off again (" + timeShown(3) + ", " + localStorage.getItem("sunrise-farm-times") + ")");
    w.dispatchEvent(new Event("cancel", { cancelable: true }));

    // (More's sheet left open, the window closed and opened again: it's closed)
    more.click();
    await wait(100);
    w.querySelector(".dialogX").click();
    await until(() => !farmWin());
    document.getElementById("farmCard").click();
    await until(() => farmWin() && farmWin().open && farmWin().querySelector('.farmPlot[data-plot="0"]'), 15000);
    farmWin().style.maxWidth = "390px";
    await wait(300);
    check(!shown(farmWin().querySelector(".farmMoreSheet")) && farmWin().querySelector(".farmMore").getAttribute("aria-expanded") === "false", "More's sheet left open, the window closed and opened again: the sheet closed");
    // ----- 320 px: nothing wider than the window, the top bar still one row -----
    const w2 = farmWin();
    w2.style.maxWidth = "320px";
    await wait(400);
    check(w2.scrollWidth <= w2.clientWidth + 1 && box(w2.querySelector(".farmTop")).height < 70, "at 320 px: nothing wider than the window, the top bar one row (" + Math.round(box(w2.querySelector(".farmTop")).height) + " px)");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
