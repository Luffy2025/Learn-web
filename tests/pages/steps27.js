// Reporting and the weekly challenge (A sam, B alex)
const out = document.getElementById("out");
const log = (...a) => (out.textContent += a.join(" ") + "\n");
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const A = document.getElementById("a").contentWindow;
const B = document.getElementById("b").contentWindow;
const ev = (w, code) => w.eval(code);
const $ = (w, id) => w.document.getElementById(id);
const fill = (w, id, v) => ($(w, id).value = v);
const submit = (w, id) => $(w, id).requestSubmit();
const text = (w, id) => $(w, id).textContent;
async function menu(w, container, label, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return false;
  dots.click(); await wait(50);
  const item = [...w.document.querySelectorAll(".popMenu button")].find((b) => b.textContent.includes(label));
  if (!item) { w.eval("closeMenu()"); return false; }
  item.click(); await wait(400); return true;
}
function menuLabels(w, container, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return "";
  dots.click();
  const l = [...w.document.querySelectorAll(".popMenu button")].map((b) => b.textContent).join("|");
  w.eval("closeMenu()");
  return l;
}
const lastMeta = (w) => { const m = [...w.document.querySelectorAll("#messageList [data-mine='1'] .metaLine")]; return m.length ? m[m.length - 1].textContent : ""; };
const buttonIn = (w, el, label) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(label));

async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}

const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const PEw = (w, type, x, y) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
function drawOn(w, points) {
  const ink = w.document.querySelector(".padInk"); const r = ink.getBoundingClientRect();
  const at = ([x, y]) => [r.left + (x * r.width) / 800, r.top + (y * r.height) / 600];
  ink.dispatchEvent(PEw(w, "pointerdown", ...at(points[0])));
  for (const p of points.slice(1)) ink.dispatchEvent(PEw(w, "pointermove", ...at(p)));
  ink.dispatchEvent(PEw(w, "pointerup", ...at(points[points.length - 1])));
}
const inkAt = (w, x, y) => w.document.querySelector(".padInk").getContext("2d").getImageData(x, y, 1, 1).data[3] > 0;
const feed = (w) => $(w, "guessFeed").textContent;
async function guessIt(w, words) { $(w, "guessInput").value = words; $(w, "guessInput").form.requestSubmit(); await wait(300); }
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message"); await wait(300);
    await B.eval("refreshChats")();
    S.thisWeek = ev(A, "weekStart()");
    // ===== Weekly challenge =====
    check(ev(A, "weeklyTheme(weekStart())") === ev(B, "weeklyTheme(weekStart())") && /\d{4}-\d\d-\d\d/.test(S.thisWeek), "everyone gets the same theme this week (" + ev(A, "weeklyTheme(weekStart())") + ")");
    check(/^\d{4}-\d\d-\d\d$/.test(ev(A, "weekStart()")) && new Date(ev(A, "weekStart()") + "T00:00:00Z").getUTCDay() === 1, "the week starts on Monday");
    const card = ev(A, "weeklyCard()");
    check(/WEEKLY CHALLENGE/.test(card.textContent) && /days? left|Last day/.test(card.textContent), "the home page card: theme and days left");
    // Alex (on the home page) opens it: no entries yet
    await ev(B, "openWeekly('this')"); await wait(200);
    check($(B, "weeklyDialog").open && /No drawings yet/.test(text(B, "weeklyNote")) && $(B, "weeklyDraw"), "no drawings yet; 'Start a drawing for it'");
    // Sam draws and posts from the editor
    await ev(A, "startFromTemplate(templates[0], { w: 800, h: 600 })"); await wait(400);
    ev(A, "pen.fillStyle = '#e03131'; pen.fillRect(100, 100, 300, 200); saveState()");
    await ev(A, "openWeekly('this')"); await wait(200);
    check($(A, "weeklyPost") && /Post the drawing you're on/.test(text(A, "weeklyMine")), "in a drawing: 'Post this drawing'");
    $(A, "weeklyPost").click();
    check(await until(() => (S.entries || []).length === 1 && /Posted!/.test(text(A, "weeklyNote"))), "posted");
    check(S.entries[0].picture.length <= 80000 && /^data:image\/(webp|jpeg)/.test(S.entries[0].picture), "a small picture (" + S.entries[0].picture.length + " characters)");
    check(A.document.querySelectorAll("#weeklyEntries .weeklyEntry.mine").length === 1 && !A.document.querySelector("#weeklyEntries .weeklyVote"), "your own: no Vote button");
    // Alex sees it and votes
    await ev(B, "showWeekly()"); await wait(200);
    check(B.document.querySelectorAll("#weeklyEntries .weeklyEntry").length === 1 && /Sam/.test(text(B, "weeklyEntries")), "Alex sees Sam's drawing");
    B.document.querySelector("#weeklyEntries .weeklyVote").click();
    check(await until(() => S.votes.length === 1 && /Your favourite/.test(text(B, "weeklyEntries")) && /1 vote/.test(text(B, "weeklyEntries"))), "Alex votes: 1 vote, 'Your favourite'");
    B.document.querySelector("#weeklyEntries .weeklyVote").click();
    check(await until(() => S.votes.length === 0 && /0 votes/.test(text(B, "weeklyEntries"))), "press again: the vote is taken back");
    B.document.querySelector("#weeklyEntries .weeklyVote").click(); await until(() => S.votes.length === 1);
    // Alex starts a drawing for it from the home page, and posts it
    await until(() => $(B, "weeklyDraw"));
    $(B, "weeklyDraw").click();
    check(await until(() => ev(B, "currentScreen") === "editor" && ev(B, "currentDrawing.title") === "Weekly: " + ev(B, "weeklyTheme(weekStart())")), "Start a drawing for it: a new drawing named after the theme");
    ev(B, "pen.fillStyle = '#1c7ed6'; pen.fillRect(50, 50, 200, 200); saveState()");
    await ev(B, "openWeekly('this')"); await wait(200);
    $(B, "weeklyPost").click();
    check(await until(() => S.entries.length === 2), "Alex posts too");
    await ev(A, "showWeekly()"); await wait(200);
    check(A.document.querySelectorAll("#weeklyEntries .weeklyEntry").length === 2, "Sam sees both");
    // Take it out
    A.realAsk && (A.askYesNo = async () => true);
    [...A.document.querySelectorAll("#weeklyMine button")].find((b) => /Take it out/.test(b.textContent)).click();
    check(await until(() => S.entries.length === 1 && S.votes.length === 0), "Sam takes theirs out (its votes go too)");
    await until(() => $(A, "weeklyPost")); $(A, "weeklyPost").click(); await until(() => S.entries.length === 2);
    await ev(B, "showWeekly()"); await wait(200);
    B.document.querySelector("#weeklyEntries .weeklyVote").click(); await until(() => S.votes.length === 1); await wait(200);
    // Last week's results: the winner
    for (const e of S.entries) e.week = ev(A, "lastWeekStart()");
    let earned = null;
    ev(A, "funWorks = true; Server.earnBadge = async (id) => { window.earnedBadge = id; }");
    await ev(A, "openWeekly('last')"); await wait(300);
    const first = A.document.querySelector("#weeklyEntries .weeklyEntry");
    check(first && first.classList.contains("winner") && first.querySelector(".weeklyCrown") && /You/.test(first.textContent), "last week: the one with the most votes is first, with a crown");
    check(!A.document.querySelector("#weeklyEntries .weeklyVote") && !A.document.querySelector("#weeklyMine .weeklyEnter"), "no voting or posting on last week's");
    check(await until(() => A.earnedBadge === "weekly-winner"), "the winner gets the 'Weekly winner' badge");
    check(ev(A, "badgeList.some((b) => b.id === 'weekly-winner' && b.icon === 'crown')"), "(a new badge)");
    $(A, "weeklyDialog").close(); $(B, "weeklyDialog").close();
    // ===== Report =====
    await ev(A, "goHome()"); await wait(200); await ev(B, "goHome()"); await wait(200);
    ev(B, "openChat")(ev(B, "chats[0].id")); await wait(200);
    fill(B, "messageInput", "you are mean"); submit(B, "messageForm"); await wait(400);
    ev(A, "openChat")(ev(A, "chats[0].id")); await wait(400);
    const bubble = [...$(A, "messageList").querySelectorAll(".bubble")].find((b) => /you are mean/.test(b.textContent));
    bubble.dispatchEvent(new A.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    const pop = A.document.querySelector(".popMenu");
    check(pop && /Report/.test(pop.textContent), "someone else's message: Report");
    [...pop.querySelectorAll("button")].find((b) => /Report/.test(b.textContent)).click(); await wait(100);
    check($(A, "reportDialog").open && /Report Alex/.test(text(A, "reportTitle")) && /you are mean/.test(text(A, "reportQuote")), "the Report window: who, and the message");
    check(A.document.querySelectorAll('#reportReasons input[type="radio"]').length === 5, "5 reasons to pick from");
    $(A, "reportSend").click(); await wait(100);
    check(/Pick what's wrong/.test(text(A, "reportMessage")) && !(S.reports || []).length, "a reason is needed");
    A.document.querySelector('#reportReasons input[value="bullying"]').click();
    $(A, "reportDetails").value = "they keep saying this";
    $(A, "reportAlsoBlock").checked = true;
    $(A, "reportSend").click();
    check(await until(() => (S.reports || []).length === 1 && !$(A, "reportDialog").open), "sent");
    const r = S.reports[0];
    check(r.reported_user === ev(B, "currentUser.id") && r.reason === "bullying" && r.message_text === "you are mean" && r.details === "they keep saying this", "the report has who, why, the message and the words");
    check(await until(() => S.blocks.some((b) => b.blocker === ev(A, "currentUser.id"))), "'Also block them': blocked");
    // Again: already reported
    ev(A, "openReport")(ev(B, "currentUser.id"), { id: r.message_id, body: "you are mean" }); await wait(50);
    A.document.querySelector('#reportReasons input[value="spam"]').click();
    $(A, "reportSend").click();
    check(await until(() => /already reported/.test(text(A, "reportMessage"))), "the same message twice: 'already reported'");
    $(A, "reportCancel").click();
    // Your own message: no Report
    fill(A, "messageInput", "hello"); submit(A, "messageForm"); await wait(300);
    const mineBubble = [...$(A, "messageList").querySelectorAll("[data-mine='1'] .bubble")].pop();
    if (mineBubble) { mineBubble.dispatchEvent(new A.MouseEvent("contextmenu", { bubbles: true, cancelable: true })); }
    const pop2 = A.document.querySelector(".popMenu");
    check(!mineBubble || (pop2 && !/Report/.test(pop2.textContent)), "your own message: no Report");
    ev(A, "closeMenu()");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
