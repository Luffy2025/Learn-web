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
    check(d && d.open && /Share Sunrise/.test(d.textContent) && d.textContent.includes(sunriseHome.replace("https://", "")) && /^data:image\/svg\+xml,/.test(d.querySelector(".shareSiteQr").src), "Share Sunrise: the address from config.js, and a QR code made from it");
    const img = d.querySelector(".shareSiteQr");
    check(img.complete && img.naturalWidth > 0, "…and the QR code picture shows (" + img.naturalWidth + " px)");
    check(sunriseHome === "https://sunriseonline.pages.dev/hello" && JSON.stringify(shareSiteSquares(sunriseHome)) !== JSON.stringify(shareSiteSquares("https://luffy2025.github.io/Learn-web/")), "(the QR code is for the new home, not the old address)");
    let poster = null, posterName = "";
    const realDownload = downloadFile; downloadFile = (file, name) => { poster = file; posterName = name; };
    d.querySelector(".shareSitePoster").click(); await wait(500);
    downloadFile = realDownload;
    const posterShown = poster && (await new Promise((done) => { const pic = new Image(); pic.onload = () => done(pic.width + "x" + pic.height); pic.onerror = () => done(""); pic.src = URL.createObjectURL(poster); }));
    check(posterName === "sunrise-qr-poster.png" && poster.type === "image/png" && posterShown === "1240x1754", "Poster to print: an A4 picture, made on the spot (" + posterShown + ")");
    d.close();
    check(!!$("loginShareButton"), "the login page has one too (for people who aren't logged in)");
    // ----- "Sunrise has a new home": only on the old address (GitHub Pages) -----
    $("accountDialog").close(); await wait(100);
    localStorage.removeItem("sunrise-new-home-later");
    await maybeShowNewHome("sunriseonline.pages.dev");
    check(!$("newHomeNote"), "the new home (Cloudflare): no note");
    await maybeShowNewHome("localhost");
    check(!$("newHomeNote"), "(any other address: no note)");
    await maybeShowNewHome("luffy2025.github.io");
    const home = $("newHomeNote");
    check(home && /Sunrise has a new home/.test(home.textContent) && /sunriseonline\.pages\.dev/.test(home.textContent), "the old address (GitHub): Sunrise has a new home");
    check(home && home.querySelector(".newHomeGo").href === "https://sunriseonline.pages.dev/hello" && home.querySelector(".newHomeGo").target === "_blank", "…Open the new home goes to sunriseonline.pages.dev/hello");
    check(home && /already received stay on this website/.test(home.textContent), "…and says photos you've received stay here");
    check(home && !$("newHomeQuiet"), "(notifications aren't on here: no Turn off notifications button)");
    [...home.querySelectorAll("button")].find((b) => b.textContent === "Not now").click(); await wait(50);
    check(!$("newHomeNote"), "Not now: it goes");
    await maybeShowNewHome("luffy2025.github.io");
    check(!$("newHomeNote"), "…and doesn't come back for a week");
    localStorage.removeItem("sunrise-new-home-later");
    notificationsOn = async () => true;
    await maybeShowNewHome("luffy2025.github.io");
    check($("newHomeQuiet") && /Turn off notifications here/.test($("newHomeQuiet").textContent), "notifications on in this browser: Turn off notifications here");
    $("newHomeNote").remove();
    openAccountDialog(); await wait(100);
    await maybeShowNewHome("luffy2025.github.io");
    check(!$("newHomeNote"), "(never over an open window)");
    $("accountDialog").close();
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
