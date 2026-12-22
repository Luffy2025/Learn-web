// Sunrise World: the farm on a phone held upright (390 × 844; docs/design/GARDEN_FARM_PRD.md R1): the farm screen as a
// sheet; holding a tool and dragging it across plots plants them without scrolling or closing the sheet; every button
// 44 px or more and on the screen, nothing wider than the screen, in the field and every panel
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
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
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
    check(farmWin() && farmWin().open && farmWin().scrollTop === top, "…the sheet neither scrolled nor closed");
    check(getComputedStyle(field).touchAction === "none" && field.classList.contains("noSheetPull"), "…holding a tool, the field doesn't pan or pull the sheet");

    // ----- everything fits a phone: buttons 44 px and on the screen, nothing wider than it, in every place -----
    farmWin().querySelector('[data-tool="plant"]').click(); // (put the seeds down)
    const fits = () => farmWin().scrollWidth <= farmWin().clientWidth + 1;
    const small = () => [...farmWin().querySelectorAll("button")].filter((b) => b.offsetParent !== null).filter((b) => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44 || r.left < -0.5 || r.right > innerWidth + 0.5; }).map((b) => (b.dataset.place || b.dataset.tool || b.dataset.plot || b.className || b.textContent).toString().slice(0, 20));
    check(small().length === 0, "the field: every button 44 px or more, on the screen (" + small().join(", ") + ")");
    check(fits(), "…nothing wider than the screen");
    for (const place of ["warehouse", "shop", "coins", "tasks"]) {
      farmWin().querySelector('[data-place="' + place + '"]').click();
      await until(() => !farmWin().querySelector(".farmPanel").hidden && farmWin().querySelector(".farmPanel").childElementCount > 0);
      check(small().length === 0 && fits(), "the " + place + " panel fits: buttons 44 px or more, nothing wider than the screen (" + small().join(", ") + ")");
    }
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
