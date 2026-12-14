// The friends' feed, the friends leaderboard, challenge streaks with friends (A sam, B alex)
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
const shows = (w, id) => !$(w, id).hidden && $(w, id).offsetHeight > 0;
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const pic = (() => { const c = A.document.createElement("canvas"); c.width = 60; c.height = 40; const g = c.getContext("2d"); g.fillStyle = "white"; g.fillRect(0, 0, 60, 40); g.fillStyle = "#e64980"; g.fillRect(10, 10, 30, 20); return c.toDataURL("image/png"); })();
    const cat = "00000000-0000-4000-8000-0000000fee01";
    S.drawings[cat] = { id: cat, owner: samId, title: "My cat", thumbnail: pic, state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };
    await A.eval("openApp")("dashboard"); await wait(500);
    // ----- The feed (on the Dashboard) -----
    check(shows(A, "feedSection") && /From your friends/.test(text(A, "feedSection")) && /Nothing here yet/.test(text(A, "feedList")), "Dashboard: From your friends (empty at first)");
    $(A, "feedPostButton").click(); await wait(200);
    const choice = A.document.querySelector("#feedPickList .profileArtChoice");
    check($(A, "feedPickDialog").open && choice && /My cat/.test(choice.textContent), "Post a drawing: pick one of yours");
    choice.click();
    check(await until(() => (S.posts || []).length === 1), "posted");
    check(S.posts[0].author === samId && S.posts[0].title === "My cat" && S.posts[0].picture.startsWith("data:image/"), "…as a small picture, with its name");
    await wait(300);
    check(!$(A, "feedPickDialog").open && /Posted!/.test(text(A, "homeMessage")) && A.document.querySelectorAll("#feedList .feedCard").length === 1 && /You/.test(text(A, "feedList")), "it shows in your feed too");
    await B.eval("openApp")("dashboard"); await B.eval("refreshFeed")(); await wait(200);
    const card = B.document.querySelector("#feedList .feedCard");
    check(shows(B, "feedSection") && card && /Sam/.test(card.textContent), "a friend sees it on their Dashboard");
    card.click(); await wait(300);
    check($(B, "feedPostDialog").open && text(B, "feedPostTitle") === "My cat" && /By Sam/.test(text(B, "feedPostBy")) && /No comments yet/.test(text(B, "feedComments")), "tap it: big, with who drew it");
    check(Math.round($(B, "feedPostDialog").getBoundingClientRect().width) === 620, "(a medium window)");
    check($(B, "feedPostRemove").hidden && !$(B, "feedPostReport").hidden, "someone else's: Report, not Take it down");
    check(!$(B, "feedPostRemix").hidden, "…and Remix");
    $(B, "feedPostLike").click();
    check(await until(() => (S.postLikes || []).length === 1), "a heart");
    await wait(200);
    check($(B, "feedPostLike").classList.contains("on") && /1/.test(text(B, "feedPostLike")), "…shows as given, 1");
    fill(B, "feedCommentInput", "Love the colours!"); submit(B, "feedCommentForm");
    check(await until(() => (S.postComments || []).length === 1 && /Love the colours!/.test(text(B, "feedComments"))), "a comment");
    check($(B, "feedCommentInput").value === "", "(the box empties)");
    check(B.document.querySelectorAll("#feedComments .feedCommentRemove").length === 1, "you can delete your own comment");
    $(B, "feedPostClose").click(); await wait(100);
    check(/1/.test(B.document.querySelector("#feedList .feedCard .feedCardCounts").textContent) && B.document.querySelector("#feedList .feedCardCounts .liked"), "the card shows the heart and the comment");
    // Remix: Alex draws on their own copy, which says it was Sam's
    B.document.querySelector("#feedList .feedCard").click(); await wait(300);
    $(B, "feedPostRemix").click(); await wait(1500);
    check(ev(B, "currentScreen") === "editor" && $(B, "drawingTitle").value === "Remix of Sam's My cat" && !$(B, "feedPostDialog").open, "Remix: a new drawing, Remix of Sam's My cat");
    { const W = ev(B, "areaSize()").w, H = ev(B, "areaSize()").h; const px = Array.from(ev(B, "pen").getImageData(Math.round(W / 2), Math.round(H / 2), 1, 1).data);
      check(px[3] === 255 && px[0] > 200 && px[1] < 120, "…with Sam's picture on it (" + px.join(",") + ")"); }
    check(Object.values(S.drawings).some((d) => d.owner === alexId && d.title === "Remix of Sam's My cat"), "…saved as Alex's own drawing");
    await B.eval("goHome")(); await wait(400);
    await A.eval("refreshFeed")(); await wait(200);
    A.document.querySelector("#feedList .feedCard").click(); await wait(300);
    check(/Love the colours!/.test(text(A, "feedComments")) && !$(A, "feedPostRemove").hidden && $(A, "feedPostReport").hidden, "the poster sees the comment, and Take it down");
    check($(A, "feedPostRemix").hidden, "(no Remix on your own post)");
    A.document.querySelector("#feedComments .feedCommentRemove").click();
    check(await until(() => S.postComments.length === 0), "the poster can delete a comment on their post");
    $(A, "feedPostRemove").click();
    check(await until(() => S.posts.length === 0), "Take it down: gone");
    await wait(300);
    check(!$(A, "feedPostDialog").open && /Nothing here yet/.test(text(A, "feedList")), "…from the feed too");
    // From a drawing's card: Post
    const post = [...A.document.querySelectorAll("#drawingList button")].find((b) => /Post/.test(b.textContent));
    check(post, "a drawing's card has Post");
    post.click();
    check(await until(() => S.posts.length === 1), "…which posts it (after asking)");
    // Up to 5 a day
    for (let i = 0; i < 4; i++) S.posts.push({ id: 900 + i, author: samId, title: "x", picture: pic, created_at: new Date().toISOString() });
    await A.eval("postDrawing")(A.eval("allDrawings").find((d) => d.id === cat)); await wait(300);
    check(/up to 5 drawings a day/.test(text(A, "homeMessage")), "a 6th in a day: says up to 5 a day");
    // ----- Friends this week -----
    S.gameLog = [{ user: alexId, game: "guess", won: true }, { user: alexId, game: "stick", won: true }, { user: samId, game: "guess", won: true }, { user: samId, game: "speed", won: false }];
    await A.eval("openApp")("games"); await wait(800);
    check(await until(() => shows(A, "friendBoard")), "Games: Friends this week");
    const rows = [...A.document.querySelectorAll("#friendBoard .friendBoardRow")].map((r) => r.textContent);
    check(rows.length === 2 && /Alex.*2 wins/.test(rows[0]) && /You.*1 win/.test(rows[1]), "most wins first: Alex 2, You 1 (" + rows.join(" | ") + ")");
    check(A.document.querySelector("#friendBoard .friendBoardRow.me"), "(you're picked out)");
    // ----- Challenge streaks with friends -----
    const today = ev(A, "dayKey()");
    S.streaks = [{ me: samId, id: alexId, streak: 3, last_both: today, their_last: today }];
    await A.eval("openApp")("draw"); await A.eval("showHome")(); await wait(600);
    check(await until(() => $(A, "friendStreaks") && /With friends:/.test(text(A, "friendStreaks")) && /Alex/.test(text(A, "friendStreaks")) && /3/.test(text(A, "friendStreaks"))), "today's challenge card: With friends: Alex 3");
    check(/Alex drew today's challenge\. Your turn!/.test(text(A, "friendStreaks")), "…and Alex drew today's: Your turn!");
    S.streaks = [];
    await A.eval("loadFriendStreaks")(); await wait(100);
    check(!$(A, "friendStreaks"), "no streaks: nothing extra on the card");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
