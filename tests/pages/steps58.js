// Maker M6: building a game together (invite, a game invite, taking turns, watching, saves arriving, a clash), games on profiles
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
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();

    // ----- Sam invites Alex to build a game together -----
    await A.eval("openApp")("games"); await wait(100);
    await A.eval("showMakerHome")(); await wait(150);
    await A.eval("makerNewGame")("jump"); await wait(300);
    const gameId = ev(A, "maker.id");
    await A.eval("makerSaveNow")();
    $(A, "makerShareButton").click();
    check(await until(() => $(A, "makerShareBuild")), "Share: Build it together");
    $(A, "makerShareBuild").click();
    check(await until(() => $(A, "shareDialog").open && /Build “My jump game” together/.test(text(A, "shareTitle")) && /take turns/.test(text(A, "shareIntro"))), "Build it together: pick friends (you take turns)");
    A.document.querySelector('#shareFriends input[value="' + alexId + '"]').click();
    $(A, "shareForm").requestSubmit();
    check(await until(() => S.members.some((m) => m.drawing_id === gameId && m.user_id === alexId && m.status === "pending")), "invited");
    check(await until(() => S.messages.some((m) => m.body === '🧩 Sam wants to build "My jump game" with you!')), "a chat message: “Sam wants to build … with you!”");
    $(A, "shareDialog").close();

    // ----- Alex: a game invite; yes opens Maker -----
    await B.eval("refreshInbox")(); await wait(200);
    const invite = ev(B, "shareInvites")[0];
    check(invite && invite.kind === "maker", "Alex's notifications: a game");
    const item = B.eval("buildNotices")().find((i) => i.kind === "share");
    check(item && /Sam wants to build “My jump game” with you/.test(item.title) && item.icon === "gamepad-2", "“Sam wants to build “My jump game” with you” (with a game icon)");
    document.getElementById("b").scrollIntoView();
    await B.eval("answerShareInvite")(invite, true);
    check(await until(() => ev(B, "currentScreen") === "maker" && ev(B, "maker && maker.id") === gameId), "Accept: it opens in Maker");

    // ----- Taking turns -----
    check(await until(() => $(B, "makerApp").classList.contains("makerWatching") && /Sam is changing it now/.test(text(B, "makerTogetherBar"))), "Sam opened it first: Alex watches (“Sam is changing it now”)");
    check(await until(() => /Alex is here too, watching/.test(text(A, "makerTogetherBar"))) && !$(A, "makerApp").classList.contains("makerWatching"), "Sam: “Alex is here too, watching”");
    check(getComputedStyle(B.document.querySelector("#makerApp .makerStage")).pointerEvents === "none" && $(B, "makerTitle").readOnly, "(watching: Alex can't change it)");
    ev(A, "maker.title = 'Our jump game'; makerShowAll(); makerChanged()");
    await A.eval("makerSaveNow")();
    check(await until(() => ev(B, "maker.title") === "Our jump game" && $(B, "makerTitle").value === "Our jump game"), "Sam changes it: Alex sees the change straight away");
    const saves = S.saves.length;
    ev(B, "maker.unsaved = true"); await B.eval("makerSaveNow")();
    check(S.saves.length === saves, "(Alex's copy doesn't save while watching)");
    // Sam leaves: Alex's turn
    await A.eval("closeMaker")(); await wait(300);
    check(await until(() => !$(B, "makerApp").classList.contains("makerWatching") && !$(B, "makerTitle").readOnly), "Sam closes it: Alex's turn");
    check(/your turn/.test(text(B, "mkNote") + text(B, "makerSaved")), "(it says so)");
    ev(B, "maker.title = 'Our jump game!'; makerShowAll(); makerChanged()");
    await B.eval("makerSaveNow")();
    check(S.drawings[gameId].title === "Our jump game!", "Alex changes it: saved");
    // A clash: someone saved it since Alex got it
    S.drawings[gameId].updated_at = new Date(Date.now() + 5000).toISOString();
    S.drawings[gameId].title = "Changed elsewhere";
    ev(B, "maker.title = 'Mine wins'; makerChanged()");
    await B.eval("makerSaveNow")(); await wait(300);
    check(await until(() => S.drawings[gameId].title === "Mine wins"), "a clash: asked (keep mine or load theirs): Keep mine saves it over");
    await B.eval("closeMaker")(); await wait(200);

    // ----- Alex's games: With Sam; Leave -----
    await B.eval("showMakerHome")();
    const card = await until(() => B.document.querySelector('#makerList .makerGame[data-id="' + gameId + '"]'));
    const theCard = B.document.querySelector('#makerList .makerGame[data-id="' + gameId + '"]');
    check(card && /With Sam/.test(theCard.textContent), "Alex's My games: “With Sam”");
    theCard.querySelector(".dotsButton").click(); await wait(20);
    check(menuItem(B, /Leave this game/) && !menuItem(B, /Delete/), "its ⋮: Leave this game (not Delete: it's Sam's)");
    B.document.body.click();

    // ----- Games on profiles -----
    await A.eval("openMakerGame")(gameId); await wait(200);
    await A.eval("Server.shareGame")(gameId, false);
    await A.eval("closeMaker")(); await wait(100);
    await B.eval("openApp")("chat"); await wait(100);
    await B.eval("openProfile")(samId);
    check(await until(() => $(B, "profileMakerGames") && /Mine wins/.test(text(B, "profileMakerGames")) && /Games they made/.test(text(B, "profileMakerGames"))), "Sam's profile: Games they made");
    B.document.querySelector("#profileMakerGames .profileMakerGame").click();
    check(await until(() => ev(B, "makerViewing && makerViewing.game") === gameId), "tap it: play it");
    $(B, "makerStop").click(); await wait(100);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
