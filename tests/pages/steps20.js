// Drives two Drawlab windows: A (sam) and B (alex)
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
    // Both open Draw & Guess and pick their chat
    for (const w of [A, B]) {
      await w.eval("openApp")("games"); await wait(100);
      w.document.getElementById("game-guess").click(); await wait(100);
      w.document.querySelector(".guessChat").click(); await wait(300);
    }
    check(await until(() => $(A, "guessPlayers").querySelectorAll(".guessPlayer").length === 2 && $(B, "guessPlayers").querySelectorAll(".guessPlayer").length === 2), "both are in the room");
    await guessIt(B, "hello everyone");
    check(await until(() => /Alex: hello everyone/.test(feed(A))), "you can chat before it starts");
    [...$(A, "gamesBody").querySelectorAll(".choiceRow button")].find((b) => b.textContent === "1").click();
    $(A, "guessStart").click();
    check(await until(() => B.eval("guess.game") && /Sam started a game: 1 round/.test(feed(B))), "Sam starts: 1 round, both see it");
    const drawerId = ev(A, "guess.turn.drawer");
    const D = drawerId === ev(A, "currentUser.id") ? A : B;
    const G = D === A ? B : A;
    check(await until(() => D.document.querySelectorAll(".wordPicks button").length === 3), "the drawer gets 3 words to pick from");
    check(/is choosing a word/.test($(G, "guessWord").textContent), "the other one waits");
    D.document.querySelector(".wordPicks button").click(); await wait(400);
    const word = D.eval("guess.turn.word");
    check(new RegExp("Draw: " + word.toUpperCase()).test($(D, "guessWord").textContent), "the drawer sees the word (" + word + ")");
    check(await until(() => /_/.test($(G, "guessWord").textContent) && $(G, "guessWord").textContent.includes("(" + word.length + " letters)")), "the guesser sees blanks: " + $(G, "guessWord").textContent);
    check(!G.eval("JSON.stringify(guess.turn)").includes(word), "the word isn't sent to the guesser");
    drawOn(D, [[200, 200], [400, 300], [600, 200]]);
    check(await until(() => inkAt(G, 400, 300)), "the guesser sees the drawing live");
    drawOn(G, [[100, 500], [200, 550]]);
    check(!inkAt(G, 150, 525), "the guesser can't draw");
    await guessIt(D, "it is a " + word);
    check(/Don't give the word away/.test(feed(D)) && !feed(G).includes(word), "the drawer can't type the word");
    await guessIt(G, "zzzzz");
    check(await until(() => /: zzzzz/.test(feed(D))), "a wrong guess: everyone sees it");
    await guessIt(G, word.toUpperCase() + "!");
    check(await until(() => /guessed it/.test(feed(D)) && /guessed it/.test(feed(G))), "the right guess (any capitals): 'guessed it!'");
    check(!feed(D).includes(": " + word.toUpperCase()) && !new RegExp(": " + word + "\b", "i").test(feed(D)), "...and the word isn't shown to the others");
    const scores = A.eval("JSON.stringify(guess.game.scores)");
    check(G.eval("guess.game.scores[currentUser.id]") >= 50 && D.eval("guess.game.scores[currentUser.id]") === 25 && scores === B.eval("JSON.stringify(guess.game.scores)"), "points: guesser " + G.eval("guess.game.scores[currentUser.id]") + ", drawer 25, the same on both");
    check(await until(() => /The word was/.test($(G, "guessWord").textContent)), "everyone got it: the word is shown");
    // Turn 2: the other one draws
    check(await until(() => G.document.querySelectorAll(".wordPicks button").length === 3, 7000), "next turn: the other one draws");
    G.document.querySelector(".wordPicks button").click(); await wait(400);
    const word2 = G.eval("guess.turn.word");
    await until(() => D.eval("guess.turn && guess.turn.len") === word2.length);
    await guessIt(D, word2);
    check(await until(() => /Game over/.test($(A, "guessWord").textContent) && /Game over/.test($(B, "guessWord").textContent), 8000), "after everyone has drawn: Game over");
    check(/Game over/.test(feed(A)) && $(A, "guessStart") && /Play again/.test($(A, "guessStart").textContent), "the winner and Play again");
    const rematch = B.document.querySelector(".guessWinners .rematchButton");
    check(rematch && rematch.offsetWidth > 0 && A.document.querySelector(".guessWinners .rematchButton"), "the winner card has Rematch (for everyone)");
    check((S.gameLog || []).filter((g) => g.game === "guess").length === 2, "the game is counted for both players (profiles and the leaderboard)");
    // A new game, with Rematch: the drawer leaves in the middle
    rematch.click();
    check(await until(() => A.eval("Boolean(guess && guess.game)")), "Rematch: a new game starts for everyone");
    await until(() => B.eval("guess && guess.turn && guess.turn.drawer"));
    const d2 = ev(A, "guess.turn.drawer") === ev(A, "currentUser.id") ? A : B;
    const g2 = d2 === A ? B : A;
    await until(() => d2.document.querySelectorAll(".wordPicks button").length === 3);
    d2.document.querySelector(".wordPicks button").click(); await wait(300);
    d2.eval("showGameMenu()");
    check(await until(() => /left/.test(feed(g2))), "the drawer leaves: the other is told");
    check(await until(() => /Game over/.test($(g2, "guessWord").textContent), 8000), "...and the game ends (not enough people)");
    // A full room: 10 players at most (the last one to come is told)
    const room = g2.eval("guess.chatId"); // (from the one who stayed: the drawer left)
    for (const w of [A, B]) w.eval("showGameMenu()");
    await wait(200);
    for (let i = 0; i < 8; i++) S.gameRooms[room].push({ userId: "00000000-0000-4000-8000-99999999990" + i, name: "Friend " + i, at: 1 + i, handlers: { people() {}, news() {} } });
    A.eval("joinGuessRoom")(room); await wait(300);
    check(await until(() => A.eval("guess && guess.here.length") === 9 && !A.eval("guess.full")), "9 people in the room: fine");
    B.eval("joinGuessRoom")(room); await wait(300);
    check(await until(() => A.eval("guess.here.length") === 10 && !B.eval("guess.full")), "the 10th player gets in");
    S.gameRooms[room].push({ userId: "00000000-0000-4000-8000-999999999999", name: "Early", at: 0.5, handlers: { people() {}, news() {} } });
    S.gameRooms[room][0].handlers.people(); // (tell everyone)
    A.eval("joinGuessRoom")(room); await wait(300);
    check(await until(() => A.eval("guess.full") === true && /already has 10 players/.test(feed(A))), "an 11th: 'Sorry, this game already has 10 players'");
    check(A.eval("guess.link") === null && !S.gameRooms[room].some((x) => x.userId === A.eval("currentUser.id")), "...and they leave the room");
    log("DONE");
  } catch (e) { log("ERROR", e.stack); }
})();
