// Draw & Guess (3 guesses, harder words, winner), Stick Brawl, message alerts, shared drawings open, calls (A sam, B alex)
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
const sfeed = (w) => $(w, "stickFeed").textContent;
const key = (w, code, down) => w.dispatchEvent(new w.KeyboardEvent(down ? "keydown" : "keyup", { code, bubbles: true }));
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
    const chatId = ev(A, "openChatId");
    const aId = ev(A, "currentUser.id"), bId = ev(B, "currentUser.id");

    // ===== Draw & Guess: 3 guesses, harder words, the winner =====
    for (const w of [A, B]) { await w.eval("openApp")("games"); ev(w, "joinGuessRoom")(chatId); }
    check(await until(() => ev(A, "guess.here.length") === 2 && ev(B, "guess.here.length") === 2), "both in the Draw & Guess room");
    const roundButtons = [...A.document.querySelectorAll(".guessControls .choiceRow button")];
    check(roundButtons.map((b) => b.textContent).join(",") === "1,2,3,4,5" && roundButtons[2].classList.contains("on"), "rounds: 1 to 5 (3 picked)");
    roundButtons[0].click();
    $(A, "guessStart").click();
    const drawerWin = async () => { let d = null; await until(() => { for (const w of [A, B]) if (w.document.querySelector(".wordPicks")) d = w; return d; }); return d; };
    let D = await drawerWin(); let G = D === A ? B : A;
    const picks = [...D.document.querySelectorAll(".wordPicks button")];
    check(picks.length === 3 && picks[0].className === "levelEasy" && picks[1].className === "levelMedium" && picks[2].className === "levelHard" && /×2 points/.test(picks[2].textContent), "the drawer picks: Easy, Medium (×1.5) or Hard (×2)");
    picks[0].click();
    check(await until(() => G.eval("guess.turn && guess.turn.len > 0")), "the guesser gets the word's blanks");
    check(G.document.querySelectorAll("#guessChances .chanceDot.on").length === 3 && /3 guesses left/.test(text(G, "guessChances")), "3 guesses (3 green dots)");
    await guessIt(G, "zzzz");
    check(G.document.querySelectorAll("#guessChances .chanceDot.on").length === 2 && /2 guesses left/.test(text(G, "guessChances")), "a wrong guess: 2 left");
    await guessIt(G, "qqqq");
    await guessIt(G, "xxxx");
    check(G.eval("guess.turn.misses") === 3 && /That was your last guess/.test(feed(G)), "3 wrong: no guesses left this turn");
    await guessIt(G, D.eval("guess.turn.word"));
    check(G.eval("!guess.turn.right.size"), "…even the right word doesn't count now");
    check(await until(() => /has no guesses left/.test(feed(D)) && /Nobody got it/.test(feed(D))), "everyone out of guesses: the turn ends ('Nobody got it!')");
    // Turn 2: the other one draws a Hard word
    check(await until(() => G.document.querySelector(".wordPicks"), 9000), "next turn: the other one draws");
    [D, G] = [G, D];
    D.document.querySelectorAll(".wordPicks button")[2].click();
    check(await until(() => G.eval("guess.turn && guess.turn.len > 0 && guess.turn.times === 2")), "a Hard word: worth ×2 (the guesser sees it)");
    check(/×2 points/.test(text(G, "guessWord")), "…shown on the word line");
    const before = G.eval("guess.game.scores[currentUser.id]");
    await guessIt(G, D.eval("guess.turn.word"));
    const got = G.eval("guess.game.scores[currentUser.id]") - before;
    check(got >= 250, "guessed it fast: about double points (+" + got + ")");
    check(await until(() => A.document.querySelector(".guessWinners") && B.document.querySelector(".guessWinners"), 9000), "1 round over: the winner screen for both");
    const gw = G.document.querySelector(".guessWinners").textContent;
    check(/You win!/.test(gw) && /points/.test(gw) && G.document.querySelectorAll(".winnerList li").length === 2, "…the winner, their points, and everyone's scores");
    check(/Sam wins!|Alex wins!/.test(D.document.querySelector(".guessWinners").textContent), "…the other one sees who won");

    // ===== Stick Brawl, 2 players =====
    for (const w of [A, B]) ev(w, "joinStickRoom")(chatId);
    check(await until(() => ev(A, "stick.here.length") === 2 && ev(B, "stick.here.length") === 2), "both in the Stick Brawl room");
    check(A.document.querySelectorAll(".stickSide .choiceRow button").length === 3, "3 islands to pick from");
    $(A, "stickStart").click();
    check(await until(() => ev(A, "stick.game") && ev(B, "stick.game") && ev(B, "stick.game.id") === ev(A, "stick.game.id")), "Start: the game starts for both");
    check(await until(() => !ev(A, "stick.frozen") && !ev(B, "stick.frozen"), 5000), "after 3, 2, 1: Fight!");
    await until(() => ev(A, "stick.me.ground") && ev(B, "stick.me.ground"), 3000);
    const ax0 = ev(B, "stick.fighters")[aId].x;
    key(A, "ArrowRight", true); await wait(450); key(A, "ArrowRight", false);
    check(await until(() => Math.abs(ev(B, "stick.fighters")[aId].x - ev(A, "stick.me.x")) < 20 && Math.abs(ev(B, "stick.fighters")[aId].x - ax0) > 30, 2000), "Sam runs: Alex sees Sam move");
    // Sam punches Alex
    await wait(300);
    ev(A, "(() => { const b = stick.fighters['" + bId + "']; stick.me.x = b.x - 26; stick.me.y = b.y; stick.me.face = 1; stick.me.rest = 0; stick.me.move = null; })()");
    ev(B, "stick.me.safe = 0"); ev(A, "stick.fighters['" + bId + "'].safe = 0");
    key(A, "KeyJ", true); key(A, "KeyJ", false);
    check(await until(() => ev(B, "stick.me.dmg") === 7, 2000), "a punch: Alex takes 7% and flies");
    check(await until(() => ev(A, "Math.round(stick.fighters['" + bId + "'].dmg)") === 7, 2000), "…Sam sees Alex's damage");
    // Sam draws a sword, then a block in the sky: Alex sees both
    const drawOn = (w, pts) => { const c = w.eval("stick.canvas"); const r = c.getBoundingClientRect(); const at = ([x, y]) => ({ clientX: r.left + (x / 960) * r.width, clientY: r.top + (y / 540) * r.height });
      const pe = (type, p) => new w.PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 9, button: 0, buttons: type === "pointerup" ? 0 : 1, ...at(p) });
      c.dispatchEvent(pe("pointerdown", pts[0])); for (const q of pts.slice(1)) c.dispatchEvent(pe("pointermove", q)); c.dispatchEvent(pe("pointerup", pts[pts.length - 1])); };
    const seg = (x0, y0, x1, y1) => Array.from({ length: 11 }, (_, i) => [x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10]);
    drawOn(A, seg(300, 300, 420, 200));
    check(ev(A, "stick.me.weapon") === "sword", "Sam draws a line: a sword");
    check(await until(() => ev(B, "stick.fighters")[aId].weapon === "sword" && (ev(B, "stick.fighters")[aId].weaponPts || []).length > 2, 3000), "…Alex sees Sam holding it (Sam's drawing)");
    ev(A, "stick.ink = 1");
    drawOn(A, [...seg(500, 40, 580, 40), ...seg(580, 40, 580, 90).slice(1), ...seg(580, 90, 500, 90).slice(1), ...seg(500, 90, 500, 40).slice(1)]);
    check(await until(() => ev(B, "stick.blocks.length") === 1, 3000), "Sam draws a box in the sky: the block falls for Alex too");
    // Rounds (1 life each): Alex falls off, Sam (the host: he pressed Start) wins the round for both
    ev(B, "stick.me.y = 3000");
    const winsOf = (w, id) => ev(w, "stick.wins['" + id + "'] || 0");
    check(await until(() => winsOf(A, aId) === 1 && /You knocked Alex off/.test(sfeed(A))), "Alex falls off (1 life): Sam wins round 1; 'You knocked Alex off!'");
    check(/Sam knocked you off/.test(sfeed(B)), "…Alex reads 'Sam knocked you off!'");
    check(await until(() => winsOf(B, aId) === 1 && winsOf(B, bId) === 0 && /Sam wins round 1/.test(ev(B, "stick.cover.textContent"))), "…Alex's screen agrees: 'Sam wins round 1!'");
    check(await until(() => ev(A, "stick.round") === 2 && ev(B, "stick.round") === 2 && !ev(A, "stick.frozen") && !ev(B, "stick.frozen"), 6000), "round 2 starts by itself for both");
    check(ev(B, "stick.me.lives") === 1 && ev(B, "stick.me.dmg") === 0 && ev(A, "stick.blocks.length") === 0, "…everyone back with 1 life, no damage, the arena cleared");
    for (let n = 2; n <= 3; n++) {
      await until(() => ev(A, "stick.round") === n && ev(B, "stick.round") === n && !ev(A, "stick.frozen") && !ev(B, "stick.frozen"), 6000);
      ev(B, "stick.me.safe = 0; stick.me.y = 3000");
      check(await until(() => winsOf(A, aId) === n && winsOf(B, aId) === n, 4000), "Alex falls off again: Sam wins round " + n + " (on both screens)");
    }
    check(await until(() => ev(A, "stick.over") && ev(B, "stick.over")), "first to 3 round wins: the match ends for both");
    check(/You win!/.test(ev(A, "stick.cover.textContent")) && /Sam wins!/.test(ev(B, "stick.cover.textContent")), "Sam: You win! Alex: Sam wins!");
    check(/Play again/.test(text(A, "stickStart")), "Play again");
    check(ev(A, "S.gameSent") < 400, "not too many messages (" + ev(A, "S.gameSent") + ")");

    // ===== A message while you're elsewhere in Sunrise =====
    ev(A, "showGameMenu()");
    await B.eval("openApp")("chat"); await ev(B, "openChat")(chatId); await wait(200);
    fill(B, "messageInput", "want to play again?"); submit(B, "messageForm");
    check(await until(() => $(A, "messageToast") && $(A, "messageToast").classList.contains("show")), "Sam (in Games) gets a note at the top");
    check(/Alex/.test(text(A, "messageToast")) && /want to play again/.test(text(A, "messageToast")), "…who, and what they said");
    check(await until(() => A.document.querySelector("#gamesApp .appUnread").textContent === "1"), "…and the Apps button says 1 unread");
    A.document.querySelector("#messageToast .toastOpen").click();
    check(await until(() => ev(A, "currentScreen") === "chat" && ev(A, "openChatId") === chatId), "tapping the note opens the chat");
    check(await until(() => A.document.querySelector("#gamesApp .appUnread").textContent === ""), "…read: the number goes");
    fill(B, "messageInput", "here?"); submit(B, "messageForm"); await wait(600);
    check(!$(A, "messageToast").classList.contains("show"), "in the Chat app: no note (the chat list shows it)");
    // Away from Sunrise (phone locked): messages that came meanwhile get a note when you're back
    await A.eval("openApp")("games"); await wait(200);
    ev(A, "Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange'))");
    fill(B, "messageInput", "still there?"); submit(B, "messageForm"); await wait(700);
    ev(A, "hideMessageToast()"); await wait(400);
    ev(A, "Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange'))");
    check(await until(() => $(A, "messageToast").classList.contains("show") && /still there/.test(text(A, "messageToast"))), "back in Sunrise: a note for the message that came while you were away");

    // ===== Accepting a shared drawing opens it =====
    await ev(B, "openApp")("draw"); await wait(200);
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(300);
    const drawingId = ev(A, "currentDrawing").id;
    await ev(A, "openShareDialog")(drawingId); await wait(200);
    $(A, "shareFriends").querySelector("input").checked = true;
    submit(A, "shareForm"); await wait(400);
    $(A, "shareDialog").close();
    check(await until(() => $(B, "noticeToast")), "Alex gets a pop-up: Sam shared a drawing");
    [...$(B, "noticeToast").querySelectorAll("button")].find((x) => /Accept/.test(x.textContent)).click();
    check(await until(() => ev(B, "currentScreen") === "editor" && ev(B, "currentDrawing && currentDrawing.id") === drawingId), "Accept: the drawing opens straight away");
    await ev(A, "goHome")(); await ev(B, "goHome")(); await wait(200);

    // ===== Calls: the incoming screen, a call from a notification, the window =====
    await A.eval("openApp")("chat"); await ev(A, "openChat")(chatId);
    await B.eval("openApp")("chat"); await wait(200);
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => $(B, "callBox") && $(B, "callBox").classList.contains("incoming")), "a call: a bar comes down for Alex");
    const r = $(B, "callBox").getBoundingClientRect();
    check(r.width <= 640 && r.height < 110 && r.top < 30, "…a slim bar across the top, not the whole screen (" + Math.round(r.width) + "×" + Math.round(r.height) + ")");
    check($(B, "callBox").querySelector(".callTop .callName") && /Sam/.test($(B, "callBox").querySelector(".callName").textContent) && $(B, "callBox").querySelector(".callTop > :first-child"), "…with Sam's picture and name");
    const ra = $(A, "callBox").getBoundingClientRect();
    check($(A, "callBox").classList.contains("barCall") && Math.abs(ra.width - r.width) < 2 && ra.height < 110 && /Calling/.test(text(A, "callBox")) && /Alex/.test(text(A, "callBox")), "Sam (calling) sees the same slim bar: Alex's picture and name, 'Calling…'");
    check([...A.document.querySelectorAll("#callBox button")].some((b) => b.title === "Hang up") && !$(A, "callBox").querySelector(".callBar"), "…with Hang up (no window to drag while it's ringing)");
    check(/Sunrise voice call/.test(text(B, "callBox")) && [...B.document.querySelectorAll("#callBox .callAction span")].map((s) => s.textContent).join(",") === "Decline,Accept", "…'Sunrise voice call', Decline and Accept");
    [...B.document.querySelectorAll("#callBox button")].find((b) => b.title === "Decline").click();
    check(await until(() => !ev(A, "call")), "Decline: the call ends");
    // Notifications: the missed call is kept there
    check(await until(() => ev(B, "noticeItems").some((i) => /Missed voice call from Sam/.test(i.title)), 4000), "Alex's Notifications: 'Missed voice call from Sam'");
    check(await until(() => ev(A, "noticeItems").some((i) => /You called Alex: no answer/.test(i.title))), "…and Sam's: 'You called Alex: no answer'");
    B.document.querySelector("#chatApp .noticeButton").click(); await wait(300);
    check($(B, "noticePanel") && [...$(B, "noticePanel").querySelectorAll("button")].some((b) => /Call back/.test(b.textContent)) && /stay here for 3 days/.test(text(B, "noticePanel")), "the panel: Call back, kept for 3 days");
    check(!/want to play again|still there/.test(text(B, "noticePanel")), "…normal messages aren't in it");
    ev(B, "closeNotices()");
    // Muting someone's calls
    const muteItem = () => { ev(B, "openChat")(chatId); B.document.querySelector("#chatHeader .dotsButton").click(); const it = [...B.document.querySelectorAll(".popMenu button")].find((b) => /Mute calls|Unmute calls/.test(b.textContent)); return it; };
    await wait(300);
    const mi = muteItem();
    check(mi && /Mute calls/.test(mi.textContent), "the chat's ⋮ menu: Mute calls");
    mi.click(); await wait(300);
    check(ev(B, "callsMutedFrom")(aId) && ev(B, "lookNow().mutedCalls").includes(aId), "Sam's calls are muted for Alex (kept with Alex's settings)");
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => ev(A, "call && call.state") === "ringing"), "Sam calls");
    await wait(1200);
    check(!ev(B, "call") && !($(B, "callBox") && $(B, "callBox").classList.contains("incoming")), "…it doesn't ring for Alex (muted)");
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    check(await until(() => ev(B, "noticeItems").some((i) => /Missed voice call from Sam \(muted\)/.test(i.title)), 5000), "…it's in Alex's Notifications: 'Missed voice call from Sam (muted)'");
    const ui = muteItem();
    check(ui && /Unmute calls/.test(ui.textContent), "the menu now says Unmute calls");
    ui.click(); await wait(300);
    check(!ev(B, "callsMutedFrom")(aId), "unmuted");
    // …or from the call bar itself
    await wait(800);
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => $(B, "callBox") && $(B, "callBox").classList.contains("incoming") && $(B, "callBox").querySelector(".callMute")), "the call bar has a 'mute calls from Sam' button");
    $(B, "callBox").querySelector(".callMute").click(); await wait(200);
    check(!ev(B, "call") && ev(B, "callsMutedFrom")(aId) && /calls are muted/.test(text(B, "callBox")), "press it: the ringing stops, Sam's calls are muted, and a note says how to unmute");
    const note = $(B, "callBox").getBoundingClientRect();
    check(Math.abs(note.left + note.width / 2 - B.innerWidth / 2) < 4 && note.top < 30, "the note is at the top middle, like every pop-up");
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    await until(() => !ev(A, "call"));
    ev(B, "setCallsMuted")(aId, false); await wait(1500);
    await wait(300);
    // The link in a call notification survives the address being tidied
    check(JSON.stringify(ev(B, "callLinkFrom")("?app=chat&chat=x&call=call-abc12345&answer=1")) === '{"id":"call-abc12345","answer":true}' && ev(B, "callLinkFrom")("?app=chat") === null, "the notification's link: which call, and Answer");
    check(ev(B, "typeof callFromAlert") !== "undefined", "…read before Sunrise tidies the address");
    // A call you declined doesn't come back when you open Sunrise again
    await ev(B, "checkForRingingCall")(); await wait(300);
    check(!ev(B, "call"), "declined: opening Sunrise again doesn't bring it back");
    // Sunrise closed while a call rings; you open it yourself: the call shows
    ev(B, "stopCallListening()");
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => ev(A, "call && call.state") === "ringing"), "Sam calls (Alex's Sunrise is closed)");
    await wait(400);
    check(!ev(B, "call"), "…Alex hears nothing yet");
    ev(B, "startCallListening()");
    await ev(B, "checkForRingingCall")();
    check(await until(() => $(B, "callBox") && $(B, "callBox").classList.contains("incoming")), "Alex opens Sunrise: the call is there, ringing");
    [...B.document.querySelectorAll("#callBox button")].find((b) => b.title === "Accept").click();
    check(await until(() => ev(A, "call && call.state") === "connected" && ev(B, "call && call.state") === "connected", 12000), "Accept: connected");
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    await until(() => !ev(A, "call") && !ev(B, "call")); await wait(400);
    // Tapping the call's notification (not Answer) just as Sunrise opens:
    // the friends list hasn't arrived yet. (It used to ignore the call:
    // the chat opened, with no way to answer)
    ev(B, "stopCallListening()");
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => ev(A, "call && call.state") === "ringing"), "Sam calls (Alex's Sunrise is 'closed')");
    await wait(600);
    ev(B, "startCallListening()");
    ev(B, "friends = []"); // (like a Sunrise that has only just started)
    await ev(B, "pickUpCallFromAlert")(ev(A, "call.id"), false);
    const callButtons = [...B.document.querySelectorAll("#callBox .callAction span")].map((s) => s.textContent).join(",");
    check(ev(B, "call && call.state") === "incoming" && callButtons === "Decline,Accept", "tapping the call's notification as Sunrise opens: the call shows, with Accept (" + callButtons + ")");
    [...B.document.querySelectorAll("#callBox .callAction")].find((b) => /Decline/.test(b.textContent)).querySelector("button").click();
    await until(() => !ev(A, "call") && !ev(B, "call")); await wait(400);
    // Alex's Sunrise wasn't listening (closed): the notification's Answer
    ev(B, "stopCallListening()");
    ev(A, "startCall")(chatId, bId, false);
    check(await until(() => ev(A, "call && call.state") === "ringing"), "Sam calls again (Alex's Sunrise is 'closed')");
    await wait(600);
    ev(B, "startCallListening()");
    await ev(B, "pickUpCallFromAlert")(ev(A, "call.id"), true);
    check(await until(() => ev(A, "call && call.state") === "connected" && ev(B, "call && call.state") === "connected", 12000), "Answer on the notification: Sunrise opens and the call connects");
    // Lock screen / home screen: the call keeps going
    check(ev(A, "navigator.mediaSession.playbackState") === "playing" && /Voice call with Alex/.test(ev(A, "navigator.mediaSession.metadata && navigator.mediaSession.metadata.title")), "the phone is told a call is playing ('Voice call with Alex': lock screen controls)");
    const oldMic = ev(A, "call.local.getAudioTracks()[0]");
    oldMic.stop(); // (as if the phone paused the microphone while locked)
    A.document.dispatchEvent(new A.Event("visibilitychange"));
    check(await until(() => { const t = ev(A, "call.local.getAudioTracks()[0]"); return t && t !== oldMic && t.readyState === "live"; }, 5000), "back from the lock screen: the microphone starts again by itself");
    check(await until(() => ev(A, "call.pc.getSenders().some((x) => x.track && x.track.kind === 'audio' && x.track.readyState === 'live')")), "…and Alex hears the new one (it's swapped into the call)");
    check(ev(A, "call.state") === "connected", "…still connected, not muted");
    check($(A, "callBox").querySelector("audio") && $(A, "callBox").querySelector("audio").srcObject, "Alex's voice plays in its own sound player (phones keep sound going in the background)");
    const theirVoice = ev(A, "call.remote.getAudioTracks()[0]");
    theirVoice.dispatchEvent(new A.Event("mute"));
    check(/Alex's microphone is paused/.test(text(A, "callBox")), "Alex's phone pauses his microphone: Sam is told why it's quiet");
    theirVoice.dispatchEvent(new A.Event("unmute"));
    check(!/microphone is paused/.test(text(A, "callBox")), "…and it goes when his voice is back");
    // Move, resize and shrink the window
    const box = $(A, "callBox");
    check(box.querySelector(".callBar") && box.querySelector(".callShrink") && box.querySelector(".callResize"), "the call window: a bar to drag, a shrink button, a corner to resize");
    const bar = box.querySelector(".callBar").getBoundingClientRect();
    const PE = (type, x, y) => new A.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 3, button: 0, buttons: type === "pointerup" ? 0 : 1 });
    const from = box.getBoundingClientRect();
    box.querySelector(".callBar").dispatchEvent(PE("pointerdown", bar.left + 20, bar.top + 10));
    A.dispatchEvent(PE("pointermove", bar.left - 380, bar.top + 210));
    A.dispatchEvent(PE("pointerup", bar.left - 380, bar.top + 210));
    const moved = $(A, "callBox").getBoundingClientRect();
    check(Math.abs(moved.left - (from.left - 400)) < 4 && Math.abs(moved.top - (from.top + 200)) < 4, "drag the bar: it moves");
    const corner = $(A, "callBox").querySelector(".callResize").getBoundingClientRect();
    $(A, "callBox").querySelector(".callResize").dispatchEvent(PE("pointerdown", corner.left + 5, corner.top + 5));
    A.dispatchEvent(PE("pointermove", corner.left + 125, corner.top + 5));
    A.dispatchEvent(PE("pointerup", corner.left + 125, corner.top + 5));
    check($(A, "callBox").getBoundingClientRect().width > moved.width + 100, "drag the corner: bigger");
    $(A, "callBox").querySelector(".callShrink").click(); await wait(50);
    const small = $(A, "callBox").getBoundingClientRect();
    check($(A, "callBox").classList.contains("small") && small.height < 70, "shrink: one small line (" + Math.round(small.height) + "px high)");
    check([...$(A, "callBox").querySelectorAll("button")].some((b) => b.title === "Hang up"), "…still with Hang up");
    check(JSON.parse(A.localStorage.getItem("sunrise-call-window")).small === true, "remembered on this device");
    $(A, "callBox").querySelector(".callShrink").click(); await wait(50);
    check(!$(A, "callBox").classList.contains("small"), "…and big again");
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    check(await until(() => !ev(A, "call") && !ev(B, "call")), "hang up: over for both");
    check(ev(A, "navigator.mediaSession.playbackState") === "none", "…and the lock screen controls go");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
