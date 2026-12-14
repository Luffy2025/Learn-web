// Friend suggestions, drawing requests, comics with friends (A sam, B alex)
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
const text = (w, id) => ($(w, id) ? $(w, id).textContent : "");
const shows = (w, id) => $(w, id) && !$(w, id).hidden && $(w, id).offsetHeight > 0;
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
// Draw something in the drawing window, then send it
async function drawAndSend(w) {
  await until(() => $(w, "padDialog") && $(w, "padDialog").open);
  $(w, "padDialog").pad.addRemote("t" + Math.random(), "#e03131", 20, [[100, 100], [600, 400]], true);
  $(w, "padSend").click();
  await until(() => !$(w, "padDialog"));
}
(async () => {
  try {
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light");
      // (badges: this pretend server doesn't keep them, so the test does; the Home cards need them)
      const server = ev(w, "Server");
      server.myFunStats = async () => [{ messages_sent: 0, friends: 1, days: [], badges: [] }];
      server.earnBadge = async () => {};
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    // Cat is Alex's friend, not Sam's
    const cat = { id: "00000000-0000-4000-8000-0000000ca700", username: "cat", display_name: "Cat", email: "cat@x.invalid", pw: "p", avatar: null };
    S.users.push(cat);
    S.friendships.push({ requester: alexId, addressee: cat.id, status: "accepted" });
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();

    // ----- People you might know -----
    await A.eval("openApp")("chat"); await wait(200);
    ev(A, "showChatTab('friends')"); await A.eval("loadSuggestions")(true); await wait(200);
    check(shows(A, "friendSuggestions") && /People you might know/.test(text(A, "friendSuggestions")), "Friends: People you might know");
    const row = A.document.querySelector("#friendSuggestions .suggestionRow");
    check(row && /Cat/.test(row.textContent) && /1 friend in common/.test(row.textContent), "…Cat, 1 friend in common");
    check(!/Alex/.test(text(A, "friendSuggestions")), "(not your friends)");
    row.querySelector(".suggestionAdd").click();
    check(await until(() => S.friendships.some((f) => f.requester === samId && f.addressee === cat.id && f.status === "pending")), "Add: a friend request to Cat");
    check(await until(() => !/Cat/.test(text(A, "friendSuggestions"))), "…and Cat isn't suggested any more");

    // ----- Drawing requests -----
    await A.eval("openApp")("draw"); await A.eval("showHome")(); await wait(300);
    await A.eval("openRequests")(); await wait(200);
    check($(A, "requestDialog").open && /No requests yet/.test(text(A, "requestLists")) && $(A, "requestFriend").options.length === 1, "Drawing requests: your friends to ask, none yet");
    submit(A, "requestForm"); await wait(100);
    check(/Say what/.test(text(A, "requestNote")), "nothing typed: says so");
    fill(A, "requestWhat", "Draw me a dragon!"); submit(A, "requestForm");
    check(await until(() => (S.requests || []).length === 1 && S.requests[0].artist === alexId && S.requests[0].prompt === "Draw me a dragon!"), "Ask: sent to Alex");
    check(await until(() => /Waiting for Alex/.test(text(A, "requestLists"))), "…Waiting for Alex to draw it");
    $(A, "requestDialog").close();
    await B.eval("openApp")("draw"); await B.eval("showHome")(); await B.eval("loadRequests")(); await wait(200);
    check(/1 drawing to do for a friend/.test(text(B, "requestButton")) && $(B, "requestButton").classList.contains("yourTurn"), "Alex's Home: 1 drawing to do for a friend");
    $(B, "requestButton").click();
    check(await until(() => B.document.querySelector(".requestDraw")), "Alex: For you to draw, with Draw it");
    check(/Sam asked you/.test(text(B, "requestLists")) && /Draw me a dragon/.test(text(B, "requestLists")), "…what Sam asked");
    B.document.querySelector(".requestDraw").click();
    await until(() => $(B, "padDialog") && $(B, "padDialog").open);
    check($(B, "padDialog") && /Sam asked/.test(text(B, "padTitle")) && B.document.querySelector("#padDialog .padBox"), "Draw it: a window to draw in");
    $(B, "padSend").click(); await wait(100);
    check(/Draw something first/.test(B.document.querySelector(".padNote").textContent), "(nothing drawn: says so)");
    await drawAndSend(B);
    check(await until(() => S.requests[0].picture && S.requests[0].picture.startsWith("data:image/")), "Send: the drawing goes to Sam");
    check(await until(() => /You drew/.test(text(B, "requestLists"))), "…Alex's list: You drew");
    $(B, "requestDialog").close();
    await A.eval("loadRequests")(); await wait(100);
    check(/A friend drew you something/.test(text(A, "requestButton")), "Sam's Home: A friend drew you something!");
    await A.eval("openRequests")(); await wait(300);
    check(A.document.querySelector(".requestPicture") && /Drawn for you/.test(text(A, "requestLists")), "Sam sees the drawing");
    A.document.querySelector(".requestKeep").click();
    check(await until(() => ev(A, "currentScreen") === "editor" && $(A, "drawingTitle").value === "From Alex: Draw me a dragon!", 4000), "Keep it: one of Sam's drawings now");
    await A.eval("goHome")(); await wait(400);

    // ----- Comics with friends -----
    await A.eval("openComics")(); await wait(200);
    check($(A, "comicDialog").open && $(A, "comicStart") && /No comics yet/.test(text(A, "comicBody")), "Comics: none yet, Start a comic");
    $(A, "comicStart").click(); await wait(100);
    $(A, "comicIdea").click();
    check($(A, "comicName").value.length > 0, "Give me an idea: a title");
    fill(A, "comicName", "Space cats");
    A.document.querySelector('.comicPanels [data-panels="3"]').click();
    [...A.document.querySelectorAll(".contestFriend")].find((l) => /Alex/.test(l.textContent)).querySelector("input").click();
    submit(A, "comicForm");
    check(await until(() => (S.comics || []).length === 1), "Start it: started");
    const comic = S.comics[0];
    check(comic.panels.length === 3 && comic.panels[0].artist === samId && comic.panels[1].artist === alexId && comic.panels[2].artist === samId, "3 panels: Sam, Alex, Sam");
    check(await until(() => $(A, "comicDraw") && A.document.querySelectorAll("#comicStrip .comicPanel").length === 3), "it opens: 3 panels, and Draw panel 1");
    $(A, "comicDraw").click();
    await until(() => $(A, "padDialog"));
    check(!A.document.querySelector("#padDialog .padBefore"), "the first panel: nothing before it");
    await drawAndSend(A);
    check(await until(() => comic.panels[0].picture), "panel 1 drawn");
    check(await until(() => /Waiting for Alex/.test(text(A, "comicStrip")) && !$(A, "comicDraw")), "…then it's Alex's turn");
    $(A, "comicDialog").close();
    await B.eval("loadComics")(); await wait(100);
    check(/Your turn in 1 comic/.test(text(B, "comicButton")), "Alex's Home: Your turn in 1 comic!");
    $(B, "comicButton").click();
    check(await until(() => B.document.querySelector(".comicRow.yourTurn")), "…the comic in the list (your turn)");
    B.document.querySelector(".comicRow").click();
    check(await until(() => $(B, "comicDraw")) && !$(B, "comicDelete"), "Alex: Draw panel 2 (and no Delete: Sam started it)");
    $(B, "comicDraw").click();
    await until(() => $(B, "padDialog"));
    check(B.document.querySelector("#padDialog .padBefore img") && B.document.querySelector("#padDialog .padBefore img").src.startsWith("data:image/"), "Alex sees the panel before theirs");
    await drawAndSend(B);
    check(await until(() => comic.panels[1].picture), "panel 2 drawn");
    $(B, "comicDialog").close();
    await A.eval("openComics")(); await A.eval("openComic")(comic.id);
    check(await until(() => $(A, "comicDraw")), "Sam's turn again");
    $(A, "comicDraw").click();
    await drawAndSend(A);
    check(await until(() => /Finished/.test(text(A, "comicNote")) && A.document.querySelectorAll("#comicStrip .comicPanel img").length === 3), "the last panel: Finished! The whole comic");
    $(A, "comicDelete").click();
    check(await until(() => S.comics.length === 0), "Delete it: gone");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
