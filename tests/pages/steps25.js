// Pass the Picture with two players (A sam, B alex)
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
    const pf = (w) => $(w, "passFeed").textContent;
    for (const w of [A, B]) {
      await w.eval("openApp")("games"); await wait(100);
      check(!!w.document.getElementById("game-pass") && !!w.document.getElementById("game-finish"), "the games list has Pass the Picture and Finish the Drawing");
      w.document.getElementById("game-pass").click(); await wait(100);
      w.document.querySelector(".guessChat").click(); await wait(300);
    }
    check(await until(() => $(A, "passPlayers").querySelectorAll(".guessPlayer").length === 2 && $(B, "passPlayers").querySelectorAll(".guessPlayer").length === 2), "both are in the room");
    check(A.document.querySelector("#gamesBody .passHero") && A.document.querySelector("#gamesBody .passSide.passNew"), "the waiting room has the new look (banner, players in a row)");
    $(A, "passStart").click();
    check(await until(() => B.eval("pass.game") && /Sam started a game with 2 players/.test(pf(B))), "Sam starts; Alex sees it");
    check(B.eval("pass.game.steps") === 3 && A.eval("pass.step") === 1 && B.eval("pass.step") === 1, "2 players: straight to drawing (no writing step)");
    check(!A.document.querySelector("#gamesBody .passHero") && !A.document.querySelector("#gamesBody .passNew") && A.document.querySelector("#passPlayers .guessPlayer:not(.passTile)"), "1 on 1: the game keeps the old look");
    check(/Sunrise picks a secret thing/.test(pf(A)), "it says Sunrise picks secret things to draw");
    const promptA = A.document.querySelector(".passPrompt").textContent, promptB = B.document.querySelector(".passPrompt").textContent;
    check(/Draw this/.test(text(A, "gamesBody")) && promptA && promptB && promptA !== promptB, "each draws a different secret thing (" + promptA + " / " + promptB + ")");
    check(!/Write something/.test(text(A, "gamesBody")), "nobody writes what their partner draws");
    drawOn(A, [[100, 100], [300, 300], [500, 100]]);
    drawOn(B, [[400, 300], [600, 500]]);
    $(A, "passDone").click();
    check(/Waiting for the others/.test(text(A, "gamesBody")), "handed in: wait for the others");
    check(await until(() => $(B, "passPlayers").querySelector(".marks .ic")), "Alex sees Sam is done (a tick)");
    $(B, "passDone").click();
    check(await until(() => A.eval("pass.step") === 2 && B.eval("pass.step") === 2), "on to guessing");
    await until(() => /What is this a drawing of/.test(text(A, "gamesBody"))); // (the screen, a moment after the step)
    check(/What is this a drawing of/.test(text(A, "gamesBody")) && !text(A, "gamesBody").includes(promptB), "Sam guesses Alex's drawing, without seeing what it was");
    const shown = A.document.querySelector(".passShow canvas");
    check(shown && shown.getContext("2d").getImageData(500, 400, 1, 1).data[0] < 100, "Sam sees Alex's drawing");
    $(A, "passInput").value = "a slide"; $(A, "passDone").click();
    $(B, "passInput").value = "a bird"; $(B, "passDone").click();
    check(await until(() => $(A, "passAlbum") && $(B, "passAlbum")), "the end: everyone sees the album");
    const chains = A.document.querySelectorAll("#passAlbum .passChain");
    check(chains.length === 2 && [...chains].every((c) => c.querySelectorAll(".passEntry").length === 3), "2 chains of 3");
    const all = text(A, "passAlbum");
    check(all.includes(promptA) && all.includes(promptB) && /a slide/.test(all) && /a bird/.test(all), "the secret things, and the guesses");
    check(/Sunrise picked \(secret\)/.test(all) && /Alex drew/.test(all) && /guessed/.test(all), "who did what");
    check(/Game over/.test(pf(B)) && $(B, "passStart") && /Play again/.test($(B, "passStart").textContent), "Play again");
    // ----- Invites -----
    ev(B, "showGameMenu()"); // (Alex goes back to the games list)
    await until(() => A.eval("pass.here.length") === 1);
    [...$(A, "gamesBody").querySelectorAll("button")].find((b) => /Invite the chat/.test(b.textContent)).click();
    check(await until(() => $(B, "invitePopup")), "1-to-1: an invite pops up for Alex");
    check(/Sam wants to play/.test(text(B, "invitePopup")) && /Pass the Picture/.test(text(B, "invitePopup")), "'Sam wants to play Pass the Picture'");
    const invite = S.messages[S.messages.length - 1];
    check(/^🎮 Come and play Pass the Picture/u.test(invite.body), "the invite is in the chat too");
    check(await until(() => B.eval("noticeItems").some((i) => /Sam invited you to play Pass the Picture/.test(i.title) && i.actions.some((a) => a[1] === "Join"))), "Alex's Notifications: 'Sam invited you to play Pass the Picture', with Join");
    $(B, "inviteJoinButton").click();
    check(await until(() => B.eval("pass && pass.chatId") === invite.chat_id && B.eval("currentScreen") === "games" && !$(B, "invitePopup")), "Join: Alex goes straight into the game");
    check(await until(() => A.eval("pass.here.length") === 2), "both are in the room again");
    // The chat shows a Join button on the invite
    await B.eval("openApp")("chat"); await B.eval("openChat")(invite.chat_id); await wait(300);
    const join = B.document.querySelector("#messageList .inviteJoin");
    check(join && /Join Pass the Picture/.test(join.textContent), "in the chat, the invite has a Join button");
    join.click();
    check(await until(() => B.eval("currentScreen") === "games" && B.eval("pass && pass.chatId") === invite.chat_id), "…which takes you into the game");
    await until(() => A.eval("pass.here.length") === 2);
    // Play the game: when it ends, the invite stops
    $(A, "passStart").click();
    await until(() => A.eval("pass.step") === 1 && B.eval("pass.step") === 1);
    $(A, "passDone").click(); $(B, "passDone").click();
    await until(() => A.eval("pass.step") === 2 && B.eval("pass.step") === 2);
    $(A, "passInput").value = "x"; $(A, "passDone").click(); $(B, "passInput").value = "y"; $(B, "passDone").click();
    check(await until(() => $(A, "passAlbum")), "a game played to the end");
    check(await until(() => /The Pass the Picture game has ended/.test(S.messages.find((m) => m.id === invite.id).body)), "the game ended: the invite says so");
    await B.eval("openApp")("chat"); await B.eval("openChat")(invite.chat_id); await wait(300);
    check(!B.document.querySelector("#messageList .inviteJoin") && /game has ended/.test(text(B, "messageList")), "…and its Join button is gone");
    // No pop-up for old invites or your own
    ev(B, "maybeShowInvitePopup")({ id: 9999, chat_id: invite.chat_id, sender: ev(A, "currentUser.id"), body: invite.body.replace("has ended", ""), created_at: new Date(Date.now() - 3600000).toISOString() });
    check(!$(B, "invitePopup"), "an old invite doesn't pop up");
    await B.eval("openApp")("games"); await wait(100);
    B.document.getElementById("game-pass").click(); await wait(100);
    B.document.querySelector(".guessChat").click(); await wait(300);
    await until(() => A.eval("pass.here.length") === 2);
    // ----- Lost messages (the internet isn't perfect): the game still moves on -----
    const roomOf = (w) => S.gameRooms[ev(w, "pass.chatId")].find((c) => c.userId === ev(w, "currentUser.id"));
    const loseNext = (w, kind) => { const c = roomOf(w); const real = c.handlers.news; let lost = 0; c.handlers.news = (n) => { if (n && n.k === "pass" && n.t === kind && lost < 1) { lost++; return; } return real(n); }; };
    $(B, "passStart").click();
    check(await until(() => A.eval("pass.game") && A.eval("pass.step") === 1 && B.eval("pass.step") === 1), "lost messages: a new 1-on-1 game");
    for (const w of [A, B]) { loseNext(w, "entry"); loseNext(w, "next"); } // (each loses the other's drawing, and "move on")
    drawOn(A, [[100, 100], [300, 300]]); drawOn(B, [[400, 300], [600, 500]]);
    $(A, "passDone").click(); $(B, "passDone").click();
    check(await until(() => A.eval("pass.step") === 2 && B.eval("pass.step") === 2, 14000), "the drawings are sent again: both move on to guessing");
    check(A.document.querySelector(".passShow canvas") && B.document.querySelector(".passShow canvas"), "…and both see the other's drawing");
    for (const w of [A, B]) loseNext(w, "next"); // (now "move on to the album" gets lost)
    $(A, "passInput").value = "a hat"; $(A, "passDone").click();
    $(B, "passInput").value = "a cat"; $(B, "passDone").click();
    check(await until(() => $(A, "passAlbum") && $(B, "passAlbum"), 14000), "…and both still get to the album");
    // ----- Someone leaves in the middle: the game goes on -----
    $(B, "passStart").click();
    check(await until(() => A.eval("pass.game") && A.eval("pass.step") === 1), "a new game");
    ev(B, "showGameMenu()"); // Alex leaves
    check(await until(() => A.eval("pass.here.length") === 1), "Alex left");
    drawOn(A, [[100, 100], [200, 200]]); $(A, "passDone").click();
    check(await until(() => A.eval("pass.step") === 2), "Sam isn't stuck waiting for Alex");
    // ----- Draw & Guess players in the same chat aren't counted -----
    await B.eval("openApp")("games"); await wait(100);
    B.document.getElementById("game-guess").click(); await wait(100);
    B.document.querySelector(".guessChat").click(); await wait(500);
    check(A.eval("pass.here.length") === 1, "someone playing Draw & Guess in the same chat isn't in Pass the Picture");
    check(await until(() => $(B, "guessPlayers").querySelectorAll(".guessPlayer").length === 1), "…and Sam isn't in their Draw & Guess");
    // ----- The new look (3 or more players): chain cards, the timeline, "Correct!" (made-up game) -----
    const me = ev(A, "currentUser.id");
    const ink = [{ c: "#26273d", w: 6, pts: [[10, 10], [200, 200]] }];
    const fake = { id: "t1", order: [me, "x2", "x3"], by: me, steps: 3, entries: {
      "0/0": { by: me, text: "A cat eating pizza" }, "1/0": { by: "x2", ink }, "2/0": { by: "x3", text: "a cat eating pizza!" },
      "0/1": { by: "x2", text: "a dog" }, "1/1": { by: "x3", ink: [] }, "2/1": { by: me, text: "a horse" } } };
    const row = ev(A, "passChainRow")(fake, 0);
    check(row.querySelectorAll(".passStepCard").length === 3 && row.querySelectorAll(".passArrow").length === 2 && row.querySelector(".passStepCard.draw canvas"), "new look: a chain is a row of cards (Write, Draw, Guess) joined by arrows");
    check(/Correct!/.test(row.querySelector(".passStepCard.guess").textContent) && /wrote the prompt/.test(row.textContent) && /drew the picture/.test(row.textContent), "…a guess that matches the first words says Correct!");
    const row2 = ev(A, "passChainRow")(fake, 1);
    check(/Changed!/.test(row2.textContent) && !/Correct!/.test(row2.textContent) && /\(nothing\)/.test(row2.textContent), "…one that changed says Changed! (an empty drawing: nothing)");
    check(ev(A, "passSameWords")("The Cat!", "cat") && !ev(A, "passSameWords")("cat", "dog"), "'The Cat!' counts as 'cat'");
    const atEnd = ev(A, "passTimelineList")(fake, 0, 3);
    check(atEnd.querySelectorAll("li").length === 3 && atEnd.querySelectorAll("li.done").length === 3 && atEnd.querySelector(".passThumb") && /A cat eating pizza/.test(atEnd.textContent), "the timeline at the end shows every step of a chain");
    const playing = JSON.parse(JSON.stringify(fake)); delete playing.entries["2/1"];
    const now = ev(A, "passTimelineList")(playing, 1, 2);
    check(!/a dog/.test(now.textContent) && /Secret till the end/.test(now.textContent) && now.querySelectorAll("li.current").length === 1 && /Your turn/.test(now.querySelector("li.current").textContent), "while playing, the timeline keeps earlier steps secret");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
