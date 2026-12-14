// Offline saving; Finish the Drawing; welcome tour; What's new
// Wait until something is true (checking every 50ms), or the time limit
// passes: much quicker than always waiting the longest time. (Only used
// before checks that something DOES happen; a check that something does
// NOT happen keeps its full wait)
const waitFor = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return; } catch (e) {} await new Promise((r) => setTimeout(r, 50)); } };
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
function drawOnPad(points) {
  const ink = document.querySelector(".padInk"); const r = ink.getBoundingClientRect();
  const p = ([x, y]) => [r.left + (x * r.width) / 800, r.top + (y * r.height) / 600];
  ink.dispatchEvent(PE("pointerdown", ...p(points[0]))); for (const q of points.slice(1)) ink.dispatchEvent(PE("pointermove", ...p(q))); ink.dispatchEvent(PE("pointerup", ...p(points[points.length - 1])));
}
let online = true;
Object.defineProperty(navigator, "onLine", { configurable: true, get: () => online });
const realUpdate = Server.updateDrawing.bind(Server);
const realAdd = Server.addDrawing ? Server.addDrawing.bind(Server) : null;
Server.updateDrawing = async function (...a) { if (!online) throw new TypeError("Failed to fetch"); return realUpdate(...a); };
if (realAdd) Server.addDrawing = async function (...a) { if (!online) throw new TypeError("Failed to fetch"); return realAdd(...a); };
askText = realAsk.askText; // (the real panel: Finish the Drawing asks for a name)
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    // ----- The tutorial: offered the first time -----
    window.sunriseNoTour = false;
    localStorage.removeItem("sunrise-news-seen");
    await afterLogIn(); await waitFor(() => $("tutorialOffer"), 3000);
    check(currentScreen === "home" && $("tutorialOffer") && !$("tourBubble"), "first time: Home, and a card offers the tutorial (no tour by itself)");
    check(/Would you like the tutorial/.test($("tutorialOffer").textContent) && /9 short chapters/.test($("tutorialOffer").textContent) && $("tutorialStart") && $("tutorialLater"), "…9 short chapters: Start the tutorial, or Later");
    const card = $("tutorialOffer").getBoundingClientRect();
    check(card.left >= 0 && card.right <= innerWidth && card.top >= 0 && card.bottom <= innerHeight, "(the card is on the screen)");
    $("tutorialStart").click();
    check(await waitFor(() => $("tourBubble"), 2000) === undefined && $("tourBubble") && /Welcome to Sunrise/.test($("tourBubble").textContent) && /Chapter 1 of 9: Welcome to Sunrise · 1 of 7/.test($("tourBubble").textContent), "Start: chapter 1 of 9, step 1 of 7");
    check(!$("tutorialOffer"), "(the card goes)");
    $("tourBubble").querySelector(".tourNext").click(); await wait(400);
    const spot = $("tourSpot").getBoundingClientRect(), navHome = document.querySelector('#appNav [data-app="draw"]').getBoundingClientRect();
    check(/Home/.test($("tourBubble").textContent) && Math.abs(spot.left - (navHome.left - 6)) < 2 && Math.abs(spot.width - (navHome.width + 12)) < 2, "step 2: the spotlight is round the menu's Home");
    const b = $("tourBubble").getBoundingClientRect();
    check(b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, "the bubble is on the screen");
    $("tourBubble").querySelector(".tourButtons button:nth-child(2)").click(); await wait(50);
    check(/1 of 7/.test($("tourBubble").textContent), "Back");
    const lastButton = () => [...$("tourBubble").querySelectorAll("button")].pop();
    for (let i = 0; i < 6; i++) { lastButton().click(); await wait(30); }
    check(/Next chapter/.test(lastButton().textContent) && /Help is always here/.test($("tourBubble").textContent), "the end of chapter 1: Next chapter");
    lastButton().click();
    check(await waitFor(() => $("tourBubble") && /Chapter 2 of 9: Your account/.test($("tourBubble").textContent), 2000) === undefined && /Chapter 2 of 9: Your account/.test($("tourBubble").textContent), "…which goes straight on to chapter 2: Your account");
    check(/Stop the tutorial/.test($("tourBubble").querySelector(".tourSkip").textContent), "Stop the tutorial");
    $("tourBubble").querySelector(".tourSkip").click(); await wait(50);
    check(!$("tourBubble") && !$("tourSpot") && tutorialRun === null, "Stop: it all stops");
    check(!$("newsDialog") || !$("newsDialog").open, "brand new: no What's new as well");
    showApps(); await wait(900);
    check(!$("tutorialOffer") && !$("tourBubble"), "coming back again: no card, no tour");
    // ----- It follows your account -----
    await waitFor(() => FB.settings && FB.settings[FB.me.id] && FB.settings[FB.me.id].tours && FB.settings[FB.me.id].tours.includes("welcome"), 3000);
    const kept = (FB.settings[FB.me.id] || {}).tours || [];
    check(kept.includes("offer") && kept.includes("welcome"), "what you've seen is kept with your account (" + kept.join(", ") + ")");
    // Another device: nothing on it, but your account knows
    for (const k of Object.keys(localStorage)) if (k.startsWith("sunrise-tour-") || k === "sunrise-look") localStorage.removeItem(k);
    await loadAccountLook();
    showApps(); await wait(900);
    check(!$("tutorialOffer"), "another device: not offered again (your account says so)");
    // Someone else on this device still gets theirs
    const me = FB.me;
    FB.me = addUser("newbie", "newbie@drawlab.invalid", "password1");
    await afterLogIn(); await waitFor(() => $("tutorialOffer"), 3000);
    check($("tutorialOffer"), "someone else logging in here: the card for them too");
    $("tutorialLater").click(); await wait(50);
    check(!$("tutorialOffer") && !$("tourBubble"), "Later: the card goes");
    showApps(); await wait(900);
    check(!$("tutorialOffer"), "…and isn't shown again (it's in Help)");
    // Someone who was here before the tutorial: What's new, not the card
    FB.me = addUser("oldtimer", "old@drawlab.invalid", "password1");
    await afterLogIn(); await wait(100);
    markTourSeen("apps"); // (saw the old welcome tour)
    localStorage.setItem("sunrise-news-seen", "2020-01-01");
    showApps(); await waitFor(() => $("newsDialog") && $("newsDialog").open, 3200);
    check($("newsDialog") && $("newsDialog").open && !$("tutorialOffer") && /tutorial/.test($("newsDialog").textContent), "here before: What's new (which says where the tutorial is), not the card");
    $("newsDialog").querySelector(".newsOk").click();
    FB.me = me; await afterLogIn(); await wait(1000);
    if ($("tourBubble")) endTour(true, true);
    // What's new: after an update (seen an older one)
    localStorage.setItem("sunrise-news-seen", "2020-01-01");
    showApps(); await waitFor(() => $("newsDialog") && $("newsDialog").open && $("newsDialog").querySelectorAll(".newsList li").length >= 5 && $("newsDialog").querySelectorAll(".newsList .ic").length >= 5, 3200);
    check($("newsDialog") && $("newsDialog").open && $("newsDialog").querySelectorAll(".newsList li").length >= 5 && $("newsDialog").querySelectorAll(".newsList .ic").length >= 5, "after an update: What's new, with icons");
    $("newsDialog").querySelector(".newsOk").click();
    showApps(); await wait(800);
    check(!$("newsDialog").open, "only once");
    // Account → Show me around: the chapter for where you are
    openAccountDialog(); await wait(50);
    $("replayTourButton").click(); await waitFor(() => $("tourBubble") && !$("accountDialog").open, 2000);
    check($("tourBubble") && !$("accountDialog").open && /Welcome to Sunrise/.test($("tourBubble").textContent), "Account → Show me around: the chapter for where you are");
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await wait(30);
    check(!$("tourBubble"), "Escape stops it");
    // No tour by itself when you open a drawing any more
    await openApp("draw"); await wait(300);
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(1200);
    check(!$("tourBubble"), "opening a drawing: no tour by itself");
    // The drawing chapter (from Help): every step
    await goHome(); await wait(300);
    const drawingChapter = lessons.find((l) => l.tour === "drawing");
    tutorialRun = null; startLesson(drawingChapter);
    check(await waitFor(() => $("tourBubble") && /How to draw/.test($("tourBubble").textContent), 4000) === undefined && currentScreen === "editor" && $("drawingTitle").value === "Tutorial drawing", "the drawing chapter: a new drawing to practise on, Tutorial drawing");
    const wanted = tours.drawing.filter((s) => (!s.media || matchMedia(s.media).matches) && (!s.target || visibleTarget(s))).length;
    let steps = 0; while ($("tourBubble") && steps < 30) { [...$("tourBubble").querySelectorAll("button")].pop().click(); await wait(30); steps++; }
    check(steps === wanted && wanted >= 8, wanted + " steps in How to draw (" + steps + ")");
    window.sunriseNoTour = true;
    // ----- Offline saving -----
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; setBrushSize(12);
    paintLine(100, 100, 300, 300);
    await saveNow(); await wait(100);
    const id = currentDrawing.id;
    check(FB.drawings[id] && $("saveStatus").textContent === "Saved", "saved while online");
    online = false; window.dispatchEvent(new Event("offline")); await wait(20);
    check($("offlineNote") && /offline/.test($("offlineNote").textContent), "offline: a note says so");
    paintLine(400, 100, 600, 300);
    await saveNow(); await waitFor(() => /Offline: kept on this device/.test($("saveStatus").textContent), 2000);
    check(/Offline: kept on this device/.test($("saveStatus").textContent), "saving offline: 'kept on this device'");
    const drafts = await myDrafts();
    check(drafts.length === 1 && drafts[0].drawingId === id && drafts[0].state.layers.length === 1, "the drawing is kept on this device (IndexedDB)");
    const serverBefore = JSON.stringify(FB.drawings[id].state);
    // A brand-new drawing made offline, then you go home
    await goHome(); await wait(200);
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(300);
    const newId = currentDrawing.id;
    paintLine(100, 500, 500, 500);
    await saveNow(); await wait(200);
    check(!FB.drawings[newId] && (await myDrafts()).length === 2, "a new drawing made offline is kept too");
    await goHome(); await wait(200);
    // Back online: everything is saved
    online = true; window.dispatchEvent(new Event("online"));
    check(await (async () => { for (let i = 0; i < 40; i++) { if ((await myDrafts()).length === 0) return true; await wait(100); } return false; })(), "back online: the drafts are saved and taken off the device");
    check(FB.drawings[newId] && FB.drawings[id] && JSON.stringify(FB.drawings[id].state) !== serverBefore, "both drawings are in your account, with the offline changes");
    check(!$("offlineNote"), "the offline note goes away");
    // Closed while offline: saved at the next log in
    await openSavedDrawing(id); await wait(400);
    online = false; paintLine(100, 600, 300, 700); await saveNow(); await wait(100);
    check((await myDrafts()).length === 1, "kept on the device again");
    const before2 = JSON.stringify(FB.drawings[id].state);
    currentDrawing = null; online = true; // (as if the page closed; then it opens again online)
    await uploadDrafts(); await wait(100);
    check((await myDrafts()).length === 0 && JSON.stringify(FB.drawings[id].state) !== before2, "the next time (online), it's saved");
    // ----- Finish the Drawing -----
    await openApp("games"); await wait(100);
    $("game-finish").click(); await wait(100);
    const guide = document.querySelector(".padGuide").getContext("2d").getImageData(0, 0, 800, 600).data;
    let dark = 0; for (let i = 3; i < guide.length; i += 4) if (guide[i] > 200) dark++;
    check(dark > 500, "a squiggle to finish (" + dark + " pixels)");
    const s1 = JSON.stringify(gameNow.pad.squiggle);
    $("finishNew").click(); await wait(30);
    check(JSON.stringify(gameNow.pad.squiggle) !== s1, "Another squiggle: a different one");
    $("finishDone").click(); await wait(50);
    check(/Draw something first/.test(document.querySelector(".padCover").textContent), "Done with nothing drawn: 'Draw something first!'");
    drawOnPad([[100, 100], [200, 150], [150, 250]]);
    $("finishDone").click(); await wait(100);
    check($("askDialog") && $("askDialog").open && /What did you draw/.test($("askTitle").textContent), "Done: 'What did you draw?'");
    $("askInput").value = "a snail"; $("askInput").dispatchEvent(new Event("input")); $("askYes").click(); await wait(100);
    check(/a snail/.test($("gamesBody").textContent) && /finished 1 squiggle/.test($("gamesBody").textContent), "it says what you drew, and how many you've finished");
    const pic = gameNow.pad.picture().getContext("2d");
    const sq = gameNow.pad.squiggle[5];
    check(pic.getImageData(Math.round(sq[0]), Math.round(sq[1]), 1, 1).data[0] < 100, "the squiggle is in the saved picture");
    $("finishSave").click(); await waitFor(() => currentScreen === "editor" && currentDrawing.title === "Squiggle: a snail", 3200);
    check(currentScreen === "editor" && currentDrawing.title === "Squiggle: a snail", "Save: a new drawing called 'Squiggle: a snail'");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
