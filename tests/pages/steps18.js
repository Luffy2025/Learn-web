// Steps 4 and 5: custom hotkeys; daily challenge, streaks, badges
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
const key = (k, extra) => document.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, extra || {})));
const cap = (id) => document.querySelector('#shortcutList [data-hotkey="' + id + '"]');
const note = () => $("hotkeyNote").textContent;
// A pretend server for streaks and badges
FB.days = []; FB.badges = []; let funBroken = false;
Object.assign(Server, {
  async iDrewToday(day, challenge) { if (funBroken) throw new Error("Could not find the function"); const d = FB.days.find((d) => d.day === day); if (d) d.challenge = d.challenge || challenge; else FB.days.push({ day, challenge }); },
  async myFunStats() { if (funBroken) throw new Error("Could not find the function public.my_fun_stats"); return [{ messages_sent: FB.sent || 0, friends: FB.friendCount || 0, days: JSON.parse(JSON.stringify(FB.days)), badges: FB.badges.map((b) => ({ ...b })) }]; },
  async earnBadge(badge) { if (!FB.badges.some((b) => b.badge === badge)) FB.badges.push({ badge, earned_at: new Date().toISOString() }); },
  async myChats() { return []; }, async myFriends() { return []; }, async myBlocked() { return []; },
});
const has = (id) => FB.badges.some((b) => b.badge === id);
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw"); await wait(200);
    // ===== Daily challenge, streak, badges on the home page =====
    check(/Draw /.test($("funBar").textContent) && $("funBar").textContent.includes(todaysChallenge()), "home: today's challenge (" + todaysChallenge() + ")");
    check(/0 days/.test($("funBar").textContent) && /0 of 16 badges/.test($("funBar").textContent), "home: streak 0 days, 0 of 16 badges");
    check(todaysChallenge() === todaysChallenge() && (challengePrompts.includes(todaysChallenge()) || Boolean(seasonNow() && seasonNow().words.includes(todaysChallenge()))), "everyone gets the same challenge today");
    $("challengeButton").click(); await wait(500);
    check(currentScreen === "editor" && currentDrawing.title === "Challenge: " + todaysChallenge() && $("drawingTitle").value === currentDrawing.title, "Start drawing: a new drawing called 'Challenge: …'");
    check(FB.days.length === 0, "just opening it doesn't count");
    setTool("brush"); paintLine(100, 100, 200, 150); await wait(400);
    check(FB.days.length === 1 && FB.days[0].day === dayKey() && FB.days[0].challenge === true, "drawing in it: today counts, as the challenge");
    check(has("first-drawing") && has("challenge-1"), "badges: First drawing, Challenge accepted");
    check(document.querySelector(".badgeToast") && /New badge/.test(document.querySelector(".badgeToast").textContent), "a 'New badge!' pops up");
    paintLine(100, 200, 200, 250); await wait(300);
    check(FB.days.length === 1, "more lines the same day: still one day");
    // Animation and drawing together
    toggleAnimBar(); addFrame(false); await wait(300); paintLine(50, 50, 80, 80); await wait(300);
    check(has("animator"), "an animation with 2 frames: Animator badge");
    // Streak: drew yesterday and the day before too
    const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dayKey(d); };
    FB.days.push({ day: ago(1), challenge: false }, { day: ago(2), challenge: false }, { day: ago(5), challenge: false });
    FB.sent = 120; FB.friendCount = 5;
    await goHome(); await wait(400);
    check($("streakCount").textContent === "3 days" && /Best: 3/.test($("funBar").textContent), "streak: 3 days in a row (best 3)");
    check(has("streak-3") && !has("streak-7"), "badge: On fire (3 days), not yet a week");
    check(has("chatty") && has("friendly"), "badges: Chatty (100 messages), Friendly (5 friends)");
    check(/Done! Draw another/.test($("challengeButton").textContent), "challenge done today: it says so");
    FB.days = FB.days.filter((d) => d.day !== dayKey()); await checkBadges(false);
    check($("streakCount").textContent === "2 days" && /keep it going/.test($("funBar").textContent), "not drawn yet today: the streak waits for you");
    $("badgeButton").click(); await wait(100);
    const tiles = document.querySelectorAll("#badgeList .badgeTile:not(.rewardTile)");
    check($("badgeDialog").open && tiles.length === 16 && document.querySelectorAll("#badgeList .badgeTile.earned:not(.rewardTile)").length === FB.badges.length, "Badges window: 16, the earned ones in colour (" + FB.badges.length + ")");
    check(/Draw 7 days in a row/.test($("badgeList").textContent) && /Earned/.test($("badgeList").textContent), "...how to earn the others, and when you got yours");
    $("badgeDialog").close();
    // A server without update 10: just the challenge
    funBroken = true; await checkBadges(false);
    check($("funBar").querySelectorAll(".funCard").length === 1 && /Draw /.test($("funBar").textContent), "old server: just the challenge shows");
    funBroken = false; await checkBadges(false);

    // ===== Custom hotkeys =====
    await startFromTemplate(templates[0], { w: 600, h: 400 }); await wait(300);
    key("e"); check(tool === "eraser", "E: eraser"); key("b"); check(tool === "brush", "B: brush");
    openShortcuts(); await wait(50);
    check(document.querySelectorAll("#shortcutList .keycap").length === hotkeyActions.length && cap("brush").textContent === "B", "the shortcuts window lists the keys you can change");
    cap("brush").click(); check(/Press a key/.test(cap("brush").textContent), "click a key: 'Press a key…'");
    key("k");
    check(cap("brush").textContent === "K" && /Brush is K now/.test(note()) && $("shortcutDialog").open, "press K: Brush is K now");
    $("shortcutDialog").close(); setTool("eraser");
    key("b"); check(tool === "eraser", "B doesn't do Brush any more");
    key("k"); check(tool === "brush", "K does");
    check(/\(K\)/.test($("brushTool").title), "the Brush button's tip says (K)");
    openShortcuts(); cap("eraser").click(); key("k");
    check(cap("eraser").textContent === "K" && /Brush has no key now/.test(note()) && cap("brush").textContent === "none", "give K to the Eraser: Brush loses it (and it says so)");
    check(/\(no key\)/.test($("brushTool").title), "...its tip says (no key)");
    cap("smudge").click(); key("?");
    check(/can't be used/.test(note()) && cap("smudge").textContent === "S", "? can't be used (help)");
    cap("smudge").click(); key("Escape");
    check(cap("smudge").textContent === "S" && $("shortcutDialog").open, "Esc: no change (and the window stays open)");
    cap("smudge").click(); key("Backspace");
    check(cap("smudge").textContent === "none", "Backspace: no key");
    check(JSON.parse(localStorage.getItem("sunrise-hotkeys")).brush === "", "kept on this device");
    [...$("shortcutDialog").querySelectorAll("button")].find((b) => /Reset keys/.test(b.textContent)).click(); await wait(50);
    check(cap("brush").textContent === "B" && cap("smudge").textContent === "S" && !localStorage.getItem("sunrise-hotkeys") && /usual keys/.test(note()), "Reset keys: back to normal");
    $("shortcutDialog").close();
    setTool("eraser"); key("b"); check(tool === "brush" && /\(B\)/.test($("brushTool").title), "B is Brush again");
    setBrushSize(10); key("]"); check(Number($("brushSize").value) === 12, "] bigger brush (10 → 12)");
    key("["); key("["); check(Number($("brushSize").value) === 8, "[ smaller brush (12 → 10 → 8)");
    key("r"); check(viewAngle === 15, "R still turns the view"); key("0"); check(viewAngle === 0, "0 straightens it");
    $("drawingTitle").focus(); key("e"); check(tool === "brush", "typing in a box: keys don't change tools"); $("drawingTitle").blur();
    log("DONE");
  } catch (e) { log("ERROR " + e.stack); }
})();
