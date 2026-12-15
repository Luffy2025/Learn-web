// Learn to draw, seasonal themes, the take-a-break reminder, Make a book, rewards
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
(async () => {
  try {
    window.confirm = () => true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(400);

    // ----- Learn to draw -----
    const lessonsShown = [...$("learnList").querySelectorAll(".learnCard")];
    check(lessonsShown.length === 5 && /Cat/.test(lessonsShown[0].textContent) && /6 steps/.test(lessonsShown[0].textContent) && $("learnHeading").offsetHeight > 0, "Home: Learn to draw, 5 lessons (Cat: 6 steps)");
    let dark = 0; const prev = lessonsShown[0].querySelector("canvas").getContext("2d").getImageData(0, 0, 220, 150).data;
    for (let i = 0; i < prev.length; i += 4) if (prev[i] < 100) dark++;
    check(dark > 200, "each card shows the finished drawing");
    lessonsShown[0].click();
    check(await until(() => currentScreen === "editor" && $("learnPanel")), "a lesson: a new drawing, and the steps window");
    check($("drawingTitle").value === "Learn: Cat" && /step 1 of 6/.test($("learnPanel").textContent) && /big circle/.test($("learnWords").textContent), "Learn: Cat · step 1 of 6: a big circle");
    const guide = $("learnGuide");
    const W = areaSize().w, H = areaSize().h, side = Math.min(W, H) * 0.9, k = side / 100, left = (W - side) / 2, top = (H - side) / 2;
    const at = (x, y) => [Math.round(left + x * k), Math.round(top + y * k)];
    const lineNear = (canvas, x, y) => { const p = canvas.getContext("2d"); for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (p.getImageData(at(x, y)[0] + dx, at(x, y)[1] + dy, 1, 1).data[3] > 0) return true; return false; };
    check(guide && getComputedStyle(guide).pointerEvents === "none" && lineNear(guide, 72, 42), "faint lines show where to draw (you can draw through them)");
    check(!lineNear(canvas, 72, 42), "(they're not on the drawing itself)");
    check($("learnBack").disabled, "Back is off on the first step");
    $("learnNext").click(); await wait(50);
    check(/step 2 of 6/.test($("learnPanel").textContent) && /ears/.test($("learnWords").textContent) && $("learnPanel").querySelectorAll(".learnDots .done").length === 1, "Next step: 2 of 6, the ears (one dot done)");
    check(lineNear(guide, 72, 42) && lineNear(guide, 30, 10), "the step before stays (fainter), and the new lines show");
    $("learnBack").click(); await wait(50);
    check(/step 1 of 6/.test($("learnPanel").textContent), "Back");
    for (let i = 0; i < 5; i++) { $("learnNext").click(); await wait(30); }
    check(/Finished/.test($("learnNext").textContent), "the last step: Finished!");
    let told = null; const realTell = tellUser; tellUser = async (t, o) => { told = t + " " + (o && o.words); };
    $("learnNext").click(); await wait(100);
    tellUser = realTell;
    check(!$("learnPanel") && !$("learnGuide") && tool === "fill" && /Well done/.test(told || ""), "Finished: the lines go, Well done!, and the paint bucket is ready");
    $("learnList"); // (and leaving the drawing in the middle of one)
    await goHome(); await wait(300);
    $("learnList").querySelectorAll(".learnCard")[1].click();
    await until(() => $("learnPanel"));
    await goHome(); await wait(300);
    check(!$("learnPanel") && !document.getElementById("learnGuide") && learning === null, "leaving the drawing stops the lesson");

    // ----- Seasonal themes -----
    check(seasonNow(new Date(2026, 11, 20)).id === "christmas" && seasonNow(new Date(2026, 9, 31)).id === "halloween" && seasonNow(new Date(2027, 1, 14)).id === "valentines" && seasonNow(new Date(2027, 0, 1)).id === "newyear", "seasons: Christmas, Halloween, Valentine's Day, New Year");
    check(seasonNow(new Date(2026, 5, 15)) === null && seasonNow(new Date(2026, 9, 14)) === null && seasonNow(new Date(2027, 1, 15)) === null, "…and none the rest of the year");
    const season = seasonNow();
    if (season) {
      await showHome(); await wait(300);
      check($("seasonBanner") && new RegExp(season.name).test($("seasonBanner").textContent), "in a season: a note on the Home page (" + season.name + ")");
      check($("colouringList").firstElementChild.classList.contains("seasonPage") && season.words.includes(todaysChallenge()), "…its colouring pages first, and its challenge ideas");
      check($("stickerList").firstElementChild.classList.contains("seasonSticker") && $("stickerList").firstElementChild.textContent === season.stickers[0], "…and its stickers first");
    } else {
      check(!$("seasonBanner") && !document.querySelector(".seasonPage"), "not in a season: nothing extra");
    }

    // ----- Take a break -----
    openAccountDialog(); showAccountTab("Settings"); await wait(300);
    const choices = [...$("setting-breakAfter").querySelectorAll("button")];
    check(choices.length === 4 && choices.find((b) => b.classList.contains("on")).textContent === "1 hour", "Settings: Take-a-break reminder (1 hour to start with)");
    choices.find((b) => b.textContent === "30 min").click(); await wait(100);
    check(lookNow().breakAfter === 30 && $("setting-breakAfter").querySelector(".on").textContent === "30 min", "pick 30 min");
    $("accountDialog").close();
    breakUsed = 29 * 60000; breakTick = Date.now(); maybeShowBreakNote(); await wait(50);
    check(!$("breakNote"), "29 minutes: no note yet");
    breakUsed = 31 * 60000; maybeShowBreakNote(); await wait(50);
    check($("breakNote") && /Time for a break/.test($("breakNote").textContent) && /31 minutes/.test($("breakNote").textContent), "after 30 minutes: Time for a break? (you've been on 31 minutes)");
    const r = $("breakNote").getBoundingClientRect();
    check(r.top >= 0 && r.left >= 0 && r.right <= innerWidth, "(at the top, on the screen)");
    $("breakLater").click(); await wait(50);
    maybeShowBreakNote();
    check(!$("breakNote"), "5 more minutes: it goes…");
    breakUsed += 6 * 60000; maybeShowBreakNote(); await wait(50);
    check($("breakNote"), "…and comes back 5 minutes later");
    $("breakOk").click(); await wait(50);
    check(!$("breakNote") && breakUsed === 0, "OK, I'll take a break: the count starts again");
    changeLook("breakAfter", 0); $("accountDialog").close();
    breakUsed = 500 * 60000; maybeShowBreakNote(); await wait(50);
    check(!$("breakNote"), "Off: never");
    restartBreakCount();

    // ----- Make a book -----
    const mk = (hue) => { const c = document.createElement("canvas"); c.width = 400; c.height = 300; const g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, 400, 300); g.fillStyle = "hsl(" + hue + ",70%,50%)"; g.fillRect(100, 50, 200, 200); return c.toDataURL("image/png"); };
    for (const [i, t] of ["Cat", "Dragon"].entries()) { const id = "00000000-0000-4000-8000-0000000b00" + (10 + i); FB.drawings[id] = { id, owner: FB.me.id, title: t, thumbnail: mk(i * 120), state: { image: mk(i * 120), items: "[]", lineEnds: "[]" }, pictures: {}, updated_at: new Date().toISOString() }; }
    await showHome(); await wait(400);
    check(!$("artBookButton").hidden && /Make a book/.test($("artBookButton").textContent), "Home: Make a book (next to Save all)");
    $("artBookButton").click(); await wait(100);
    const picks = [...document.querySelectorAll("#artBookList .artBookChoice")];
    check($("artBookDialog").open && picks.length === allDrawings.filter((d) => d.owner === currentUser.id).length && picks.every((p) => p.classList.contains("picked")), "it lists your drawings, all picked");
    check(/Make the book \(\d+ pages\)/.test($("artBookMake").textContent), "Make the book (N pages)");
    $("artBookAll").click(); await wait(30);
    check($("artBookMake").disabled && /Pick some/.test($("artBookMake").textContent), "All or none: none picked, nothing to make");
    picks.filter((p) => ["Cat", "Dragon"].includes(p.querySelector("span").textContent)).forEach((p) => p.click());
    fill("artBookName", "Sam's best");
    let saved = null; const realDownload = downloadFile; downloadFile = (file, name) => { saved = { file, name }; };
    $("artBookMake").click();
    check(await until(() => saved, 15000), "Make the book: a file");
    downloadFile = realDownload;
    const bytes = new TextDecoder("latin1").decode(new Uint8Array(await saved.file.arrayBuffer()));
    check(saved.name === "Sam's best.pdf" && saved.file.type === "application/pdf" && bytes.startsWith("%PDF-1.4") && bytes.trimEnd().endsWith("%%EOF"), "a PDF: Sam's best.pdf");
    check((bytes.match(/\/Type \/Page /g) || []).length === 3 && /\/Count 3/.test(bytes), "3 pages: the cover and the 2 drawings");
    check(currentScreen === "home" && /Your book is ready/.test($("homeMessage").textContent), "back on the Home page: Your book is ready");

    // ----- Rewards -----
    funStats = { days: [], challenges: 0, streak: { now: 0, best: 0, drewToday: false, freezes: 0, freezesUsed: [] }, messagesSent: 0, friends: 0, earned: {} };
    refreshUnlocks(false);
    const gold = $("brushType").querySelector('option[value="gold"]');
    check(gold.disabled && /locked/.test(gold.textContent) && !isUnlocked("brush", "gold") && isUnlocked("brush", "pen"), "the Gold brush is locked at first (other brushes aren't)");
    localStorage.setItem("sunrise-unlocked-" + currentUser.id, "[]");
    for (const b of ["first-drawing", "streak-3", "team", "caller", "chatty"]) funStats.earned[b] = new Date().toISOString();
    let toast = null; const realBody = document.body.appendChild.bind(document.body);
    refreshUnlocks(true); await wait(50);
    check(!gold.disabled && gold.textContent === "Gold" && document.querySelector(".unlockToast") && /Gold brush/.test(document.querySelector(".unlockToast").textContent), "5 badges: the Gold brush unlocks (Unlocked!)");
    openBadges(); await wait(100);
    const rewards = [...document.querySelectorAll("#badgeList .rewardTile")];
    check(rewards.length === 12 && rewards.filter((t) => t.classList.contains("earned")).length === 1 && /Draw 7 days in a row/.test($("badgeList").textContent), "Badges: 5 rewards, which are yours, and how to get the others");
    $("badgeDialog").close();
    const box = document.createElement("div"); box.innerHTML = '<button data-value="galaxy">Galaxy</button><button data-value="ocean">Ocean</button>';
    lockChoices(box, "background");
    check(box.children[0].disabled && /Win a game/.test(box.children[0].title) && !box.children[1].disabled, "a locked profile background can't be picked (it says how to get it)");
    // Draw with the reward brushes
    await startFromTemplate(templates[0]); await wait(400);
    clearDrawing(); $("brushType").value = "gold"; setBrushSize(20); setTool("brush");
    const P = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
    const st = stage, rr = st.getBoundingClientRect();
    st.dispatchEvent(P("pointerdown", rr.left + 60 * zoom, rr.top + 100 * zoom));
    for (let i = 1; i <= 8; i++) st.dispatchEvent(P("pointermove", rr.left + (60 + i * 30) * zoom, rr.top + 100 * zoom));
    st.dispatchEvent(P("pointerup", rr.left + 300 * zoom, rr.top + 100 * zoom));
    const px = Array.from(pen.getImageData(180, 100, 1, 1).data);
    check(px[3] === 255 && px[0] > 200 && px[1] > 150 && px[2] < 200, "the Gold brush draws gold (" + px.join(",") + ")");
    await goHome();

    // ----- Streak freezes -----
    const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); };
    const daysOf = (list) => list.map((n) => ({ day: ago(n), challenge: false }));
    let sk = streaks(daysOf([3, 2, 1, 0]));
    check(sk.now === 4, "4 days in a row: a streak of 4");
    // a full week of drawing (earns a freeze), then a missed day, then today
    const monday = (() => { const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
    const back = Math.round((new Date() - monday) / 864e5);
    const week = [back + 7, back + 6, back + 5, back + 4, back + 3]; // (last week: 5 days drawn)
    const missedYesterday = daysOf([...week, ...Array.from({ length: back + 2 }, (_, i) => back + 2 - i).filter((n) => n !== 1), 0]);
    sk = streaks(missedYesterday);
    check(sk.freezesUsed.includes(ago(1)) && sk.now > 5, "missed yesterday: a freeze (earned by drawing 3 days in a week) saved the streak (" + sk.now + ")");
    sk = streaks(daysOf([5, 4, 2, 1, 0]));
    check(sk.now === 3 && sk.freezesUsed.length === 0, "no freezes yet: a missed day ends the streak");
    funWorks = true; // (the streak card needs badges working)
    funStats.streak = streaks(missedYesterday); showFunBar();
    check($("streakFreeze") && /A freeze saved your streak/.test($("streakFreeze").textContent), "the streak card says a freeze saved it");
    funStats.streak = { now: 2, best: 2, drewToday: true, freezes: 1, freezesUsed: [] }; showFunBar();
    check(/1 streak freeze/.test($("streakFreeze").textContent), "…or how many you have");

    // ----- Read aloud -----
    let said = null; const realRead = readAloud; readAloud = (w) => (said = w);
    window.sunriseNoTour = true; startTour("welcome"); await wait(100);
    check($("tourRead") && /Read it to me/.test($("tourRead").title), "the tutorial's bubble: a speaker (Read it to me)");
    $("tourRead").click(); await wait(50);
    check(/Welcome to Sunrise/.test(said || ""), "…it reads the step out");
    endTour(true, true);
    readAloud = realRead;
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
