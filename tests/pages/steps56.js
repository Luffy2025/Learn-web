// Maker M4: sharing a game with a friend (Sam shares, Alex plays, hearts, comments, remixes; send to a chat; update; stop sharing)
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
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const menuItem = (w, re) => [...w.document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent));
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
}
(async () => {
  try {
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light");
      const server = ev(w, "Server");
      server.myFunStats = async () => [{ messages_sent: 0, friends: 1, days: [], badges: [] }];
      server.earnBadge = async () => {};
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");

    // ----- Sam makes a game and shares it -----
    await A.eval("openApp")("games"); await wait(100);
    await A.eval("showMakerHome")(); await wait(200);
    await A.eval("makerNewGame")("jump"); await wait(300);
    ev(A, "maker.title = 'Star Jumper'; makerShowAll(); makerChanged()");
    A.eval("makerAddThing")(A.eval("makerWordsPicture")({ kind: "text", words: "Hello poopyhead", size: "medium", colour: "#212529" }), "Hello poopyhead", 4000, false, { kind: "text", words: "Hello poopyhead", size: "medium", colour: "#212529" });
    await wait(200);
    check($(A, "makerShareButton") && /Share/.test(text(A, "makerShareButton")), "the editor: Share");
    $(A, "makerShareButton").click();
    check(await until(() => $(A, "makerShareDialog") && /Not shared yet/.test(text(A, "makerShareStatus"))), "Share: not shared yet (only you can see it)");
    $(A, "makerShareRemix").click();
    $(A, "makerShareGo").click();
    check(await until(() => S.shared && Object.keys(S.shared).length === 1 && /Shared!/.test(text(A, "makerShareStatus"))), "Share with my friends: shared");
    const gameId = Object.keys(S.shared)[0];
    check(S.shared[gameId].allow_remix && S.shared[gameId].title === "Star Jumper", "(remixing allowed)");
    check(!JSON.stringify(S.shared[gameId].state).includes("poopyhead") && JSON.stringify(S.shared[gameId].state).includes("*********"), "the shared version: rude words starred out");
    $(A, "makerShareDialog").close();

    // ----- Not friends yet: Alex can't see it -----
    await B.eval("openApp")("games"); await wait(100);
    await B.eval("showMakerHome")();
    check(await until(() => $(B, "makerFriendGames")) && !$(B, "makerFriendGames").children.length && /No games from your friends yet/.test(text(B, "makerHome")), "Alex isn't Sam's friend yet: no games");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();

    // ----- Alex plays it -----
    // (the browser pauses games in frames off the screen: Alex's window is on the right, so bring it into view)
    document.getElementById("b").scrollIntoView();
    await B.eval("showMakerHome")();
    check(await until(() => $(B, "makerFriendGames") && $(B, "makerFriendGames").children.length === 1 && /Star Jumper/.test(text(B, "makerFriendGames")) && /by Sam/.test(text(B, "makerFriendGames"))), "friends now: Maker → Friends' games: Star Jumper by Sam");
    $(B, "makerFriendGames").querySelector(".makerGameOpen").click();
    check(await until(async () => { const s = await B.eval("makerPlayState")(); return s && s.ticks > 3; }, 8000), "tap it: it plays");
    check(!$(B, "makerPlayExtras").hidden && /by Sam/.test(text(B, "makerPlayBy")) && /^\s*0$/.test(text(B, "makerHeart")), "(by Sam, a heart, comments)");
    check(S.gamePlays && S.gamePlays.some((p) => p.user === alexId && p.game === gameId), "(it's in Alex's Recently played)");
    $(B, "makerHeart").click();
    check(await until(() => (S.gameHearts || []).length === 1 && /1/.test(text(B, "makerHeart")) && $(B, "makerHeart").classList.contains("on")), "❤: a heart");
    $(B, "makerTalk").click();
    check(await until(() => $(B, "makerCommentsDialog") && /No comments yet/.test(text(B, "makerCommentList"))), "comments: none yet");
    fill(B, "makerCommentBox", "Cool game poopyhead");
    $(B, "makerCommentSend").click();
    check(await until(() => /Cool game \*+/.test(text(B, "makerCommentList")) && /Alex/.test(text(B, "makerCommentList"))), "comment: sent (rude words starred out)");
    $(B, "makerCommentsDialog").close();
    // Remix
    $(B, "makerPlayMore").click(); await wait(30);
    check(menuItem(B, /Remix/) && menuItem(B, /Report/), "⋮: Remix, Report");
    menuItem(B, /Remix/).click();
    check(await until(() => ev(B, "currentScreen") === "maker" && ev(B, "maker && maker.title") === "Remix of Star Jumper"), "Remix: Alex's own copy, open to change");
    check(/Remixed from “Star Jumper” by Sam/.test(text(B, "makerCredit")) && !$(B, "makerCredit").hidden, "it says where it came from");
    const copy = Object.values(S.drawings).find((d) => d.owner === alexId && d.kind === "maker");
    check(copy && copy.remixed_from === gameId && copy.remixed_from_owner === samId, "(kept with the game)");
    await B.eval("closeMaker")(); await wait(200);
    check(await until(() => $(B, "makerPlayed") && /Star Jumper/.test(text(B, "makerPlayed"))), "Maker: Recently played");

    // ----- Sam sees it, updates it, sends it to a chat -----
    $(A, "makerShareButton").click();
    check(await until(() => /❤ 1 · 1 comment/.test(text(A, "makerShareStatus"))), "Sam: Shared · ❤ 1 · 1 comment");
    $(A, "makerShareDialog").close();
    ev(A, "maker.title = 'Star Jumper 2'; makerShowAll(); makerChanged()");
    $(A, "makerShareButton").click(); await until(() => $(A, "makerShareGo") && /Update/.test(text(A, "makerShareGo")));
    $(A, "makerShareGo").click();
    check(await until(() => S.shared[gameId].title === "Star Jumper 2" && /Updated!/.test(text(A, "makerShareStatus"))), "change it, Update the shared version: friends get the new one");
    const chatId = await A.eval("Server.startDirectChat")(alexId);
    await A.eval("refreshChats")(); await wait(100);
    $(A, "makerShareSend").click(); await wait(50);
    A.document.querySelector('#makerSendDialog [data-chat="' + chatId + '"]').click();
    check(await until(() => S.messages.some((m) => m.chat_id === chatId && m.body === "🎮 Play my game: Star Jumper 2")), "Send it to a chat: a message");
    $(A, "makerShareDialog").close();
    await B.eval("refreshChats")(); await B.eval("openApp")("chat"); await B.eval("openChat")(chatId); await wait(400);
    const play = B.document.querySelector("#messageList .makerChatPlay");
    check(play && /Play my game: Star Jumper 2/.test(play.parentElement.textContent), "Alex: the message has a Play button");
    play.click();
    check(await until(() => ev(B, "makerViewing && makerViewing.game") === gameId && !$(B, "makerPlayView").hidden), "Play: Sam's game");
    $(B, "makerStop").click(); await wait(200);

    // ----- No remixing; stop sharing -----
    $(A, "makerShareButton").click(); await until(() => $(A, "makerShareRemix") && $(A, "makerShareGo"));
    $(A, "makerShareRemix").click();
    check(await until(() => S.shared[gameId] && !S.shared[gameId].allow_remix), "untick remixing: friends can't remix it now");
    await B.eval("makerPlayShared")(gameId); await wait(300);
    $(B, "makerPlayMore").click(); await wait(30);
    check(!menuItem(B, /Remix/) && menuItem(B, /Report/), "(Alex's ⋮: only Report)");
    B.document.body.click(); await wait(20);
    $(B, "makerStop").click(); await wait(200);
    $(A, "makerShareStop").click();
    check(await until(() => !S.shared[gameId]), "Stop sharing (asks first)");
    await B.eval("showMakerHome")();
    check(await until(() => $(B, "makerFriendGames") && !$(B, "makerFriendGames").children.length), "Alex: it's gone from Friends' games");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
