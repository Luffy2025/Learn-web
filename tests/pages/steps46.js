// Contests with friends, and Your month (A sam, B alex)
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
const shows = (w, id) => $(w, id) && !$(w, id).hidden && $(w, id).offsetHeight > 0;
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
const button = (w, words) => [...w.document.querySelectorAll("#contestDialog button")].find((b) => b.textContent.includes(words));
(async () => {
  try {
    S.badges = [];
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light");
      // (badges and streaks: this pretend server doesn't keep them, so the test does)
      const server = ev(w, "Server");
      server.myFunStats = async () => [{ messages_sent: 0, friends: 1, days: [{ day: ev(w, "dayKey()"), challenge: true }], badges: S.badges.filter((b) => b.user === ev(w, "currentUser.id")).map((b) => ({ badge: b.badge, earned_at: b.at })) }];
      server.earnBadge = async (badge) => { S.badges.push({ user: ev(w, "currentUser.id"), badge, at: new Date().toISOString() }); };
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const pic = (colour) => { const c = A.document.createElement("canvas"); c.width = 60; c.height = 40; const g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, 60, 40); g.fillStyle = colour; g.fillRect(5, 5, 50, 30); return c.toDataURL("image/png"); };
    S.drawings["00000000-0000-4000-8000-00000000c0a1"] = { id: "00000000-0000-4000-8000-00000000c0a1", owner: samId, title: "Sam dragon", thumbnail: pic("#1c7ed6"), state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    S.drawings["00000000-0000-4000-8000-00000000c0a2"] = { id: "00000000-0000-4000-8000-00000000c0a2", owner: alexId, title: "Alex dragon", thumbnail: pic("#e03131"), state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    for (const w of [A, B]) { await w.eval("checkBadges")(false); await w.eval("openApp")("dashboard"); }
    await wait(500);

    // ----- Contests with friends -----
    check(shows(A, "contestButton") && /CONTESTS WITH FRIENDS/.test(text(A, "contestButton")) && /Start a contest/.test(text(A, "contestButton")), "Dashboard: Contests with friends (Start a contest)");
    $(A, "contestButton").click();
    check(await until(() => $(A, "contestDialog").open && $(A, "contestStart")), "it opens the Contests window");
    check(/No contests yet/.test(text(A, "contestBody")), "none yet");
    check(Math.round($(A, "contestDialog").getBoundingClientRect().width) === 900, "(a large window)");
    $(A, "contestStart").click(); await wait(100);
    check($(A, "contestTheme") && A.document.querySelectorAll(".contestDays button").length === 3 && A.document.querySelector(".contestDays .on").textContent === "2 days", "Start a contest: a theme, 1/2/3 days (2 to start with)");
    const friendBox = [...A.document.querySelectorAll(".contestFriend")].find((l) => /Alex/.test(l.textContent));
    check(friendBox, "…and your friends to pick");
    submit(A, "contestForm"); await wait(100);
    check(/theme first/.test(text(A, "contestNote")), "no theme: says so");
    $(A, "contestIdea").click();
    check($(A, "contestTheme").value.length > 0, "Give me an idea: fills one in");
    fill(A, "contestTheme", "Dragons");
    submit(A, "contestForm"); await wait(100);
    check(/at least one friend/.test(text(A, "contestNote")), "no friends picked: says so");
    friendBox.querySelector("input").click();
    A.document.querySelector('.contestDays [data-days="1"]').click();
    submit(A, "contestForm");
    check(await until(() => (S.contests || []).length === 1), "Start it: started");
    check(S.contests[0].prompt === "Dragons" && S.contests[0].days === 1 && S.contests[0].people.includes(alexId), "…Dragons, 1 day, with Alex");
    check(await until(() => /Dragons/.test(text(A, "contestTitle")) && /Started!/.test(text(A, "contestNote"))), "it opens: Dragons");
    check(/No drawings yet/.test(text(A, "contestBody")) && $(A, "contestPost") && $(A, "contestDraw") && $(A, "contestDelete"), "no drawings yet; Post a drawing, Start a drawing for it, Delete it (you started it)");
    // Alex sees it on their Home page
    await B.eval("loadContests")(); await wait(200);
    check(/1 contest going/.test(text(B, "contestButton")), "Alex's Home: 1 contest going");
    $(B, "contestButton").click();
    check(await until(() => B.document.querySelector(".contestRow")), "Alex: the contest in the list");
    check(/Dragons/.test(B.document.querySelector(".contestRow").textContent) && /Sam started it/.test(B.document.querySelector(".contestRow").textContent), "…Dragons, Sam started it");
    B.document.querySelector(".contestRow").click();
    check(await until(() => $(B, "contestPost")), "open it");
    check(!$(B, "contestDelete"), "(only Sam can delete it)");
    $(B, "contestPost").click(); await wait(200);
    const choice = [...B.document.querySelectorAll("#contestPick .profileArtChoice")].find((c) => /Alex dragon/.test(c.textContent));
    check(choice, "Post a drawing: pick one of yours");
    choice.click();
    check(await until(() => (S.contestEntries || []).length === 1 && S.contestEntries[0].author === alexId && S.contestEntries[0].picture.startsWith("data:image/")), "posted (a small picture)");
    check(await until(() => /Posted!/.test(text(B, "contestNote")) && B.document.querySelectorAll("#contestEntries .contestEntry").length === 1), "…shows in the contest");
    check(!B.document.querySelector("#contestEntries .contestVote"), "(no voting for your own)");
    // Sam posts too, and votes for Alex's
    await A.eval("allDrawings").length;
    $(A, "contestPost").click(); await wait(200);
    [...A.document.querySelectorAll("#contestPick .profileArtChoice")].find((c) => /Sam dragon/.test(c.textContent)).click();
    check(await until(() => S.contestEntries.length === 2 && A.document.querySelectorAll("#contestEntries .contestEntry").length === 2), "Sam posts one too: both show");
    A.document.querySelector("#contestEntries .contestVote").click();
    check(await until(() => (S.contestVotes || []).length === 1 && S.contestVotes[0].voter === samId), "Sam votes for Alex's");
    check(await until(() => A.document.querySelector("#contestEntries .contestVote.on")), "…shows as Your favourite");
    // It ends: Alex wins (and gets a badge)
    S.contests[0].ends_at = new Date(Date.now() - 1000).toISOString();
    await B.eval("openContests")(); await wait(300);
    check(/You won!/.test(B.document.querySelector(".contestRow").textContent), "it ended: Alex's list says You won!");
    check(await until(() => S.badges.some((b) => b.user === alexId && b.badge === "contest-winner")), "…and Alex gets the Contest winner badge");
    B.document.querySelector(".contestRow").click();
    check(await until(() => B.document.querySelector("#contestEntries .contestEntry.winner")), "the winner has a crown");
    check(!B.document.querySelector("#contestEntries .contestVote") && !$(B, "contestPost"), "no more voting or posting");
    // A drawing for it, then delete it
    S.contests[0].ends_at = new Date(Date.now() + 864e5).toISOString();
    await A.eval("openContest")(S.contests[0].id); await wait(300);
    $(A, "contestDraw").click(); await wait(1500);
    check(ev(A, "currentScreen") === "editor" && $(A, "drawingTitle").value === "Contest: Dragons" && !$(A, "contestDialog").open, "Start a drawing for it: a new drawing, Contest: Dragons");
    await A.eval("goHome")(); await wait(400);
    await A.eval("openContest")(S.contests[0].id); await wait(300);
    $(A, "contestDelete").click();
    check(await until(() => S.contests.length === 0), "Delete it: gone");
    check(await until(() => /No contests yet/.test(text(A, "contestBody"))), "…from the list too");
    $(A, "contestDialog").close();

    // ----- Your month -----
    S.month = { drawings: 3, games: 5, wins: 2, posts: 1, hearts: 4 };
    await A.eval("openApp")("dashboard"); await wait(300);
    check(shows(A, "recapButton") && /YOUR MONTH/.test(text(A, "recapButton")), "Dashboard: Your month");
    await A.eval("openRecap")("this");
    check(await until(() => $(A, "recapImage").src.startsWith("data:image/png")), "Your month: a picture");
    const list = text(A, "recapList");
    check(/1 day you drew/.test(list) && /Best streak: 1 day/.test(list) && /1 daily challenge/.test(list), "…days drawn, best streak, challenges (" + list + ")");
    check(/3 new drawings/.test(list) && /5 games, 2 wins/.test(list) && /4 hearts/.test(list), "…drawings, games, wins and hearts from the server");
    check(/Your colour: Blue/.test(list), "…and your colour (Sam's drawing is blue)");
    const month = new Date(); const from = month.getFullYear() + "-" + String(month.getMonth() + 1).padStart(2, "0") + "-01";
    check(S.monthAsked && S.monthAsked.from === from, "asks the server for this month (" + (S.monthAsked && S.monthAsked.from) + ")");
    let saved = null; A.downloadFile = (file, name) => { saved = { file, name }; };
    $(A, "recapSave").click();
    check(await until(() => saved && /^sunrise-\d{4}-\d{2}\.png$/.test(saved.name) && saved.file.type === "image/png"), "Save picture: a PNG");
    A.document.querySelector('.recapTabs [data-month="last"]').click();
    check(await until(() => S.monthAsked.from !== from), "Last month: asks for last month");
    check(Math.round($(A, "recapDialog").getBoundingClientRect().width) === 620, "(a medium window)");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
