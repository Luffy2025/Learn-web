// Draw Battle: everyone draws the same word, then votes (A sam, B alex)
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
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); w.localStorage.removeItem("sunrise-game-best"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const chatId = await A.eval("Server.startDirectChat")(alexId);
    for (const w of [A, B]) { await w.eval("refreshChats")(); await w.eval("openApp")("games"); }
    await wait(400);
    const card = $(A, "game-battle");
    check(card && /Draw Battle/.test(card.textContent) && /With friends/.test(card.textContent) && /New/.test(card.textContent), "Games: Draw Battle (with friends, new)");
    card.click(); await wait(300);
    const pick = [...A.document.querySelectorAll(".guessChat")].find((b) => /Alex/.test(b.textContent));
    check(pick && /Who do you want to play with/.test(A.document.querySelector("#gamesBody").textContent), "pick a chat to play with");
    pick.click(); await wait(300);
    ev(B, "joinBattleRoom")(chatId);
    check(await until(() => ev(A, "battle.here.length") === 2 && ev(B, "battle.here.length") === 2), "both in the Draw Battle room");
    check(/Waiting to start/.test(text(A, "battleWord")) && $(A, "battleStart") && /2 players/.test(text(A, "battlePlayers").replace(/\s+/g, " ") + A.document.querySelector(".playersChip").textContent), "waiting to start: Start, 2 players");
    // Start: the same word for both
    $(A, "battleStart").click();
    check(await until(() => /^Draw .+!$/.test(text(B, "battleWord"))), "Start: Alex gets a word too");
    const word = text(A, "battleWord");
    check(word === text(B, "battleWord") && /^Draw /.test(word), "…the same word for both (" + word + ")");
    check(!ev(A, "battle.pad.locked") && !ev(B, "battle.pad.locked"), "both can draw");
    check(await until(() => /\d+s/.test(A.document.querySelector(".gameClock").textContent)), "a clock counts down");
    // Each draws something different
    ev(A, "battle.pad").addRemote("a1", "#e03131", 30, [[100, 100], [700, 500]], true);
    ev(B, "battle.pad").addRemote("b1", "#1c7ed6", 30, [[700, 100], [100, 500]], true);
    // Time's up (instead of waiting a minute)
    for (const w of [A, B]) ev(w, "finishBattleDrawing()");
    check(ev(A, "battle.pad.locked") && /Time's up/.test(text(A, "battleStatus")), "time's up: no more drawing");
    check(await until(() => A.document.querySelectorAll("#battleGrid .battleCard").length === 2 && B.document.querySelectorAll("#battleGrid .battleCard").length === 2), "vote: everyone's drawings show, for both");
    const cards = (w) => [...w.document.querySelectorAll("#battleGrid .battleCard")];
    check(cards(A).find((c) => c.dataset.author === samId).disabled && !cards(A).find((c) => c.dataset.author === alexId).disabled, "you can't vote for your own");
    check(/Vote for the best/.test(text(A, "battleWord")) && /Vote: \d+s/.test(A.document.querySelector(".gameClock").textContent), "Vote for the best one (with its own clock)");
    const theirs = cards(A).find((c) => c.dataset.author === alexId).querySelector("img").src;
    check(theirs.startsWith("data:image/"), "(Alex's drawing came as a small picture)");
    cards(A).find((c) => c.dataset.author === alexId).click();
    check(await until(() => ev(B, "battle.round.votes")[samId] === alexId), "Sam votes for Alex's; Alex's side knows");
    check(cards(A).find((c) => c.dataset.author === alexId).classList.contains("picked"), "…ticked for Sam");
    // The vote time runs out (Alex didn't vote)
    for (const w of [A, B]) ev(w, "endBattleRound()");
    check(/Alex wins!/.test(text(A, "battleWord")) && /You win!/.test(text(B, "battleWord")), "Alex wins (Sam: Alex wins!, Alex: You win!)");
    check(A.document.querySelector(".battleWinners") && /1 vote/.test(A.document.querySelector(".battleWinners").textContent) && A.document.querySelector(".battleWinnerPictures img"), "a winner card with the winning drawing and the votes");
    check(A.document.querySelector(".battleWinners .rematchButton") && /Play again/.test(text(A, "battleStart")), "Rematch, and Play again");
    check(/1 win/.test(text(B, "battlePlayers")), "the players list counts wins");
    check(JSON.parse(B.localStorage.getItem("sunrise-game-best") || "{}")["battle-best"] === 1, "Alex's wins are kept (My Games)");
    // Play again: a new word
    A.document.querySelector(".battleWinners .rematchButton").click();
    check(await until(() => /^Draw .+!$/.test(text(B, "battleWord")) && !ev(B, "battle.pad.locked")), "Rematch: a new round for both");
    // ----- Teams -----
    for (const w of [A, B]) { ev(w, "battle.round.phase = 'vote'"); ev(w, "endBattleRound()"); } // (end the rematch)
    const teamsChoice = A.document.querySelector('.battleModes [data-teams="1"]');
    check(teamsChoice && A.document.querySelector('.battleModes [data-teams="0"]').classList.contains("on"), "before Start: Everyone or Teams");
    teamsChoice.click(); await wait(50);
    check(A.document.querySelector('.battleModes [data-teams="1"]').classList.contains("on"), "pick Teams");
    $(A, "battleStart").click();
    check(await until(() => ev(B, "battle.round && battle.round.teams") && /Team (Red|Blue): draw/.test(text(B, "battleWord"))), "Start: Alex is in a team too");
    const teamA = ev(A, "myBattleTeam()"), teamB = ev(B, "myBattleTeam()");
    check(teamA !== teamB && [0, 1].includes(teamA) && [0, 1].includes(teamB), "two players: one in each team");
    check(/You're in Team (Red|Blue)/.test(text(A, "battleStatus")), "it says which team you're in");
    // A teammate's line comes to your board (here: pretend Alex is on Sam's team)
    ev(A, "battle.round.teams")[alexId] = teamA;
    ev(A, "onBattleNews")({ k: "battle", t: "ink", id: ev(A, "battle.round.id"), team: teamA, from: alexId, s: "x1", c: "#1c7ed6", w: 20, p: [[100, 300], [700, 300]], fresh: true });
    check(ev(A, "battle.pad.strokes.length") === 1, "a teammate's line shows on your team's board, live");
    ev(A, "onBattleNews")({ k: "battle", t: "clear", id: ev(A, "battle.round.id"), team: 1 - teamA, from: alexId });
    check(ev(A, "battle.pad.strokes.length") === 1, "(the other team can't touch your board)");
    ev(A, "battle.round.teams")[alexId] = teamB;
    for (const w of [A, B]) ev(w, "finishBattleDrawing()");
    check(await until(() => A.document.querySelectorAll("#battleGrid .battleTeamCard").length === 2 && B.document.querySelectorAll("#battleGrid .battleTeamCard").length === 2), "both teams' drawings show");
    check(A.document.querySelectorAll("#battleGrid .battleStar").length === 5 && /Stars for Team/.test(text(A, "battleGrid")), "5 stars to give the other team");
    check(A.document.querySelector("#battleGrid .battleStar").getBoundingClientRect().width >= 44, "(big enough to tap)");
    A.document.querySelectorAll("#battleGrid .battleStar")[3].click();
    B.document.querySelectorAll("#battleGrid .battleStar")[1].click();
    check(await until(() => /wins!/.test(text(A, "battleWord")) && /wins!/.test(text(B, "battleWord"))), "everyone gave stars: it ends straight away");
    check(/Your team wins!/.test(text(B, "battleWord")) && A.document.querySelectorAll(".battleTeamResult").length === 2 && /4 stars/.test(A.document.querySelector(".battleWinners").textContent), "Alex's team got 4 stars, Sam's 2: Alex's team wins");
    // Invites
    check(ev(A, "liveInviteGame")("🎮 Come and play Draw Battle with me! Open Games → Draw Battle → Alex.") === "Draw Battle", "an invite message for Draw Battle has a Join button");
    // Leaving
    await B.eval("showGameMenu")(); await wait(300);
    check(await until(() => ev(A, "battle.here.length") === 1), "Alex leaves: Sam sees 1 player");
    check(ev(B, "battle") === null, "(Alex's game stopped)");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
