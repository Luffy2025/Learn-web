// Pick several on the canvas (and delete them); Share Sunrise (QR code)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "touch", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
async function tap(el) { const m = mid(el); el.dispatchEvent(PE("pointerdown", ...m)); await frame(); el.dispatchEvent(PE("pointerup", ...m)); await frame(); }
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn();
    // ----- Share Sunrise -----
    openAccountDialog(); await wait(100); // (Share Sunrise is in Me → the Account window now)
    const shareButton = $("accountDialog").querySelector('button[onclick^="openShareSite"]');
    check(shareButton && /Share Sunrise/.test(shareButton.textContent), "Me (the Account window) has a Share Sunrise button");
    shareButton.click(); await wait(300);
    const d = $("shareSiteDialog");
    check(d && d.open && /Share Sunrise/.test(d.textContent) && /luffy2025\.github\.io\/Learn-web/.test(d.textContent), "Share Sunrise: the link");
    const img = d.querySelector(".shareSiteQr");
    check(img.complete && img.naturalWidth > 0 && /sunrise-qr\.svg$/.test(img.src), "…and the QR code picture loads (" + img.naturalWidth + " px)");
    check(/sunrise-qr-poster\.png$/.test(d.querySelector(".shareSitePoster").href), "…and a poster to download");
    d.close();
    check(!!$("loginShareButton"), "the login page has one too (for people who aren't logged in)");
    // ----- Pick several on the canvas -----
    await openApp("draw");
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    makeShape("rectangle", 100, 100); const a = selectedItem;
    makeShape("circle", 400, 100); const b = selectedItem;
    makeShape("star", 700, 100); const c = selectedItem;
    selectItem(null);
    $("pickSeveralButton").click();
    check(pickSeveral && $("pickSeveralButton").classList.contains("on") && tool === "cursor", "Pick several: on");
    await tap(a); await tap(b);
    check(selectedSet.size === 2 && selectedSet.has(a) && selectedSet.has(b), "tap, tap: both picked (no Shift needed)");
    check(/Delete 2/.test($("deleteButton").textContent), "Delete says how many (" + $("deleteButton").textContent.trim() + ")");
    await tap(b);
    check(selectedSet.size === 1 && !selectedSet.has(b), "tap a picked one again: un-picked");
    await tap(b); await tap(c);
    check(selectedSet.size === 3, "three picked");
    // Drag one: they all move
    const before = [a, b, c].map((el) => parseFloat(el.style.left));
    const m = mid(a);
    a.dispatchEvent(PE("pointerdown", ...m));
    for (let i = 1; i <= 5; i++) { a.dispatchEvent(PE("pointermove", m[0], m[1] + i * 10)); await frame(); }
    a.dispatchEvent(PE("pointerup", m[0], m[1] + 50)); await frame();
    check(selectedSet.size === 3 && [a, b, c].every((el) => parseFloat(el.style.top) > 100), "drag one: they all move (and stay picked)");
    $("deleteButton").click(); await wait(50);
    check(document.querySelectorAll(".canvasItem").length === 0, "Delete: all three gone");
    undo(); await wait(200);
    check(document.querySelectorAll(".canvasItem").length === 3, "Undo brings them back");
    $("selectAllButton").click();
    check(selectedSet.size === 3, "All: everything picked");
    setTool("brush");
    check(!pickSeveral, "another tool: Pick several turns off");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
