// Draw Battle (with friends, live, in one of your chats)
//
// Everyone in the room gets the same word and 60 seconds to draw it, each
// on their own board. Then everyone sees all the drawings and votes for
// the best one (not their own). The most votes wins.
//
// Like the other games with friends, it uses the chat's game channel
// (Server.joinGame). Every message here has k: "battle", so the games
// never mix. The one who presses Start picks the word; after that each
// player's own clock runs the round, so it carries on if they leave.
// The drawings are sent as small pictures when the time is up.
//
// Teams (the Teams choice before Start): the players are split into Team
// Red and Team Blue. Each team draws together on one board (each line is
// sent live to your team only), then everyone gives the other team's
// drawing 1 to 5 stars. The team with the most stars (on average) wins.

const battleDrawTime = 60; // seconds to draw
const battleVoteTime = 25; // seconds to vote
const mostBattlePlayers = 8;
const battleTeamNames = ["Team Red", "Team Blue"];
const battleWords = [
  "a dragon", "a robot", "a pizza", "a castle", "a rocket", "a cat in a hat", "a snowman", "a pirate ship",
  "a monster", "a treehouse", "a unicorn", "a dinosaur", "a superhero", "an alien", "a cupcake", "a shark",
  "a haunted house", "a race car", "a jellyfish", "a wizard", "an octopus", "a volcano", "a butterfly", "a submarine",
  "a sandcastle", "a penguin", "a magic potion", "a hot air balloon", "a lighthouse", "a giraffe", "a train", "a mermaid",
];
let battle = null; // the room you're in (or null)

function openBattleLobby() {
  openChatPicker("Draw Battle", [
    "Pick one of your chats. Everyone in it who opens Draw Battle and picks the same chat joins in.",
    "Everyone gets the same word and " + battleDrawTime + " seconds to draw it.",
    "Then everyone votes for the best drawing (not their own). The most votes wins!",
  ], joinBattleRoom);
}

function joinBattleRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const screen = gameScreen("Draw Battle · " + chatTitle(chat));
  setGamesTitle("Draw Battle");
  const playersChip = gameChip(screen, "users", "1 player", "playersChip");
  // The word, above the board
  const banner = document.createElement("div");
  banner.className = "guessBanner";
  banner.appendChild(iconElement("zap"));
  const wordLine = document.createElement("div");
  wordLine.className = "guessWord";
  wordLine.id = "battleWord";
  banner.appendChild(wordLine);
  screen.left.appendChild(banner);
  // Your board, with the tools beside it (your own: nobody sees it until the end)
  const stage = document.createElement("div");
  stage.className = "guessStage";
  const rail = document.createElement("div");
  rail.className = "padRail";
  const boardColumn = document.createElement("div");
  boardColumn.className = "guessBoard";
  stage.append(rail, boardColumn);
  screen.left.appendChild(stage);
  const pad = makePad(boardColumn);
  // (Teams: clearing, undoing and redoing happen on your team's board too)
  const tools = padTools(pad, boardColumn, () => battleTeamSend({ t: "clear" }), () => battleTeamSend({ t: "undo" }), {
    place: "rail",
    rail,
    onRedo: () => battleTeamSend({ t: "redo" }),
  });
  pad.locked = true;
  // Beside: what's happening, who's playing, and the buttons
  const side = screen.side;
  side.classList.add("guessSide");
  const statusCard = sideCard(side, "guessStatusCard");
  statusCard.id = "battleStatus";
  const playersCard = sideCard(side, "guessPlayersCard");
  const playersTitle = document.createElement("div");
  playersTitle.className = "cardTitle";
  const playersCount = document.createElement("b");
  playersTitle.appendChild(playersCount);
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "battlePlayers";
  playersCard.append(playersTitle, players);
  const controls = document.createElement("div");
  controls.className = "guessControls";
  side.appendChild(controls);

  battle = {
    chatId,
    chat,
    screen,
    pad,
    tools,
    rail,
    wordLine,
    statusCard,
    playersChip,
    playersCount,
    players,
    controls,
    here: [], // who's in the room: [{ id, name, at }]
    round: null, // { id, word, players, by, phase: "draw" | "vote" | "done", endsAt, pictures, votes }
    wins: {}, // wins in this room, by person
    teamMode: false, // Teams chosen (for the next round)
    timers: [],
    link: null,
  };
  const me = battle;
  gameNow = {
    kind: "battle",
    withFriends: true, // (leaving asks first)
    stop() {
      if (battle === me) {
        clearBattleTimers();
        endGameInvite(me.chatId, "Draw Battle"); // (you left: your invite stops)
        if (me.link) me.link.stop();
        battle = null;
      }
    },
  };
  try {
    me.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "battle" }, {
      news: onBattleNews,
      people: function (list) {
        if (battle !== me) return;
        list = list.filter((p) => p.kind === "battle"); // (not people playing another game in this chat)
        me.here = list.sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
        showBattlePlayers();
      },
      status: function (status) {
        if (battle !== me) return;
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") battleStatus("Can't join the game. (The server may need update 11: see docs/SETUP-ONLINE.md.)", "triangle-alert");
      },
    });
  } catch (problem) {
    battleStatus(friendlyError(problem), "triangle-alert");
  }
  me.here = [{ id: currentUser.id, name: currentUser.displayName }];
  showBattlePlayers();
  showBattleLobby();
}

function clearBattleTimers() {
  if (!battle) return;
  for (const t of battle.timers) {
    clearTimeout(t);
    clearInterval(t);
  }
  battle.timers = [];
}
function battleSend(payload) {
  if (!battle || !battle.link) return;
  payload.k = "battle";
  battle.link.send(payload);
}
function battleStatus(words, iconName) {
  if (!battle) return;
  setIconLabel(battle.statusCard, iconName || "info", words);
}
function battleName(id) {
  if (id === currentUser.id) return "You";
  const here = battle && battle.here.find((p) => p.id === id);
  return nameOf(id, here ? here.name : "Someone");
}

function showBattlePlayers() {
  const b = battle;
  if (!b) return;
  const n = b.here.length;
  setIconLabel(b.playersChip, "users", n === 1 ? "1 player" : n + " players");
  b.playersCount.textContent = n === 1 ? "1 player" : n + " players";
  b.players.textContent = "";
  for (const p of b.here) {
    const row = document.createElement("div");
    row.className = "guessPlayer" + (p.id === currentUser.id ? " me" : "");
    row.appendChild(avatarElement(p.id, 28));
    const name = document.createElement("span");
    name.className = "guessPlayerName";
    name.textContent = battleName(p.id);
    const score = document.createElement("b");
    const wins = b.wins[p.id] || 0;
    score.textContent = wins === 1 ? "1 win" : wins + " wins";
    row.append(name, score);
    // (in a round: whether they've sent their drawing, or voted)
    const r = b.round;
    if (r && r.players.includes(p.id)) {
      const done = r.phase === "vote" ? r.votes[p.id] !== undefined : r.phase === "draw" ? false : true;
      if (done && r.phase !== "done") row.appendChild(iconElement("check"));
    }
    b.players.appendChild(row);
  }
}

// Before a round: Invite and Start
function showBattleLobby() {
  const b = battle;
  if (!b) return;
  b.controls.textContent = "";
  const invite = document.createElement("button");
  setIconLabel(invite, "user-plus", "Invite friends");
  invite.addEventListener("click", async function () {
    invite.disabled = true;
    try {
      await sendGameInvite(b.chatId, "Draw Battle"); // (invites.js)
      battleStatus("Invite sent to " + chatTitle(b.chat) + ".", "send");
    } catch (problem) {
      battleStatus(friendlyError(problem), "triangle-alert");
      invite.disabled = false;
    }
  });
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "battleStart";
  setIconLabel(start, b.round ? "rotate-ccw" : "play", b.round ? "Play again" : "Start");
  start.addEventListener("click", function () {
    if (b.here.length < 2) {
      battleStatus("You need at least 2 players. Invite the chat!", "users");
      return;
    }
    const last = b.round ? b.round.word : null;
    const words = battleWords.filter((w) => w !== last);
    const round = {
      id: "b" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      word: words[Math.floor(Math.random() * words.length)],
      players: b.here.map((p) => p.id).slice(0, mostBattlePlayers),
      by: currentUser.id,
    };
    // Teams: shuffled, then every other one in each team
    if (b.teamMode) {
      round.teams = {};
      round.players
        .slice()
        .sort(() => Math.random() - 0.5)
        .forEach((id, i) => (round.teams[id] = i % 2));
    }
    battleSend({ t: "start", round, left: battleDrawTime });
    beginBattleRound(round, battleDrawTime);
  });
  // Everyone for themselves, or teams
  const modes = document.createElement("div");
  modes.className = "choiceRow battleModes";
  modes.setAttribute("role", "radiogroup");
  modes.setAttribute("aria-label", "How to play");
  for (const [team, words] of [[false, "Everyone"], [true, "Teams"]]) {
    const m = document.createElement("button");
    m.type = "button";
    m.dataset.teams = team ? "1" : "0";
    m.textContent = words;
    m.title = team ? "Two teams, each drawing together on one board" : "Everyone draws on their own board";
    m.setAttribute("role", "radio");
    m.setAttribute("aria-checked", String(b.teamMode === team));
    m.classList.toggle("on", b.teamMode === team);
    m.addEventListener("click", function () {
      b.teamMode = team;
      showBattleLobby();
    });
    modes.appendChild(m);
  }
  b.controls.append(modes, invite, start);
  if (!b.round) {
    b.wordLine.textContent = "Waiting to start";
    b.pad.say("Waiting to start");
    battleStatus("Waiting for friends from " + chatTitle(b.chat) + "… Press Start when everyone's here.", "hourglass");
  }
}

// ----- A round: draw -----
function beginBattleRound(round, left) {
  const b = battle;
  if (!b) return;
  clearBattleTimers();
  b.round = { ...round, phase: "draw", endsAt: Date.now() + left * 1000, pictures: {}, votes: {} };
  b.controls.textContent = "";
  b.pad.clear();
  b.pad.say("");
  const playing = round.players.includes(currentUser.id);
  b.pad.locked = !playing;
  b.tools.style.visibility = playing ? "" : "hidden";
  b.rail.style.visibility = playing ? "" : "hidden";
  b.wordLine.textContent = "Draw " + round.word + "!";
  battleStatus(playing ? (round.by === currentUser.id ? "You" : battleName(round.by)) + " started a battle. Draw " + round.word + " before the time runs out!" : "This round started before you came. You can play the next one.", "zap");
  // Teams: your lines go to your team (live), and the words say which team
  const team = myBattleTeam();
  b.pad.onPoints =
    team === null
      ? null
      : function (stroke, points, fresh) {
          battleTeamSend({ t: "ink", s: stroke.id, c: stroke.c, w: stroke.w, p: points, fresh });
        };
  if (team !== null) {
    const mates = round.players.filter((id) => id !== currentUser.id && round.teams[id] === team);
    b.wordLine.textContent = battleTeamNames[team] + ": draw " + round.word + "!";
    battleStatus("You're in " + battleTeamNames[team] + (mates.length ? " with " + mates.map(battleName).join(", ") : "") + ". Draw " + round.word + " together on one board!", "users");
  }
  if (!playing) b.pad.say("Watching this round", "eye");
  showBattlePlayers();
  runBattleClock();
  b.timers.push(setTimeout(finishBattleDrawing, Math.max(0, b.round.endsAt - Date.now())));
}
function runBattleClock() {
  const b = battle;
  const tick = function () {
    if (!b.round || b.round.phase === "done") return;
    const left = Math.max(0, Math.ceil((b.round.endsAt - Date.now()) / 1000));
    b.screen.clock.textContent = (b.round.phase === "vote" ? "Vote: " : "") + left + "s";
  };
  tick();
  b.timers.push(setInterval(tick, 250));
}
// Time's up: send your drawing (a small picture), then vote
function finishBattleDrawing() {
  const b = battle;
  if (!b || !b.round || b.round.phase !== "draw") return;
  const r = b.round;
  b.pad.locked = true;
  b.tools.style.visibility = "hidden";
  b.rail.style.visibility = "hidden";
  if (r.players.includes(currentUser.id)) {
    const picture = battlePicture(b.pad);
    // (teams: one picture for the team, which every player in it has)
    const key = r.teams ? "team" + r.teams[currentUser.id] : currentUser.id;
    r.pictures[key] = picture;
    battleSend({ t: "pic", id: r.id, pic: picture, from: currentUser.id });
  }
  b.pad.say("Time's up!", "hourglass");
  battleStatus("Time's up! Getting everyone's drawings…", "hourglass");
  // (a moment for everyone's pictures to arrive, then vote)
  b.timers.push(setTimeout(startBattleVote, 2000));
}
// The board as a small picture (to send)
function battlePicture(pad) {
  const big = pad.picture();
  const small = document.createElement("canvas");
  small.width = 400;
  small.height = 300;
  small.getContext("2d").drawImage(big, 0, 0, 400, 300);
  for (const quality of [0.7, 0.5, 0.35]) {
    let data = small.toDataURL("image/webp", quality);
    if (!data.startsWith("data:image/webp")) data = small.toDataURL("image/jpeg", quality);
    if (data.length < 60000) return data;
  }
  return small.toDataURL("image/jpeg", 0.2);
}

// ----- Vote -----
function startBattleVote() {
  const b = battle;
  if (!b || !b.round || b.round.phase !== "draw") return;
  b.round.phase = "vote";
  b.round.endsAt = Date.now() + battleVoteTime * 1000;
  b.screen.clock.textContent = "Vote: " + battleVoteTime + "s"; // (straight away, not at the clock's next tick)
  b.wordLine.textContent = "Vote for the best " + b.round.word.replace(/^an? /, "") + "!";
  battleStatus("Tap the drawing you like best (not your own).", "heart");
  if (b.round.teams) {
    b.wordLine.textContent = "Give the other team's drawing stars!";
    battleStatus("1 star (OK) to 5 stars (amazing). You can't give your own team stars.", "star");
  }
  showBattleVote();
  showBattlePlayers();
  b.timers.push(setTimeout(endBattleRound, battleVoteTime * 1000));
}
function showBattleVote() {
  const b = battle;
  const r = b.round;
  if (r.teams) return showTeamVote();
  const cover = b.pad.cover;
  cover.textContent = "";
  cover.style.display = "flex";
  const grid = document.createElement("div");
  grid.className = "battleGrid";
  grid.id = "battleGrid";
  const authors = r.players.filter((id) => r.pictures[id]);
  if (!authors.length) {
    grid.textContent = "Nobody drew anything!";
  }
  const mine = r.votes[currentUser.id];
  for (const id of authors) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "battleCard" + (mine === id ? " picked" : "");
    card.dataset.author = id;
    const img = document.createElement("img");
    img.src = r.pictures[id];
    img.alt = "Drawing by " + battleName(id);
    const name = document.createElement("span");
    name.textContent = battleName(id);
    card.append(img, name);
    const own = id === currentUser.id;
    const voting = r.players.includes(currentUser.id);
    card.disabled = own || !voting;
    card.title = own ? "Your drawing" : voting ? "Vote for this one" : "Only the players vote";
    if (mine === id) card.appendChild(iconElement("heart"));
    card.addEventListener("click", function () {
      if (own || !voting || r.phase !== "vote") return;
      r.votes[currentUser.id] = id;
      battleSend({ t: "vote", id: r.id, from: currentUser.id, for: id });
      showBattleVote();
      showBattlePlayers();
      checkBattleVotesIn();
    });
    grid.appendChild(card);
  }
  cover.appendChild(grid);
}
// Everyone who drew has voted? Then it's over (no need to wait)
function checkBattleVotesIn() {
  const b = battle;
  const r = b && b.round;
  if (!r || r.phase !== "vote") return;
  // (teams: everyone still here gives stars; otherwise everyone who drew votes)
  const voters = r.players.filter((id) => (r.teams || r.pictures[id]) && b.here.some((p) => p.id === id));
  if (voters.length && voters.every((id) => r.votes[id] !== undefined)) endBattleRound();
}

// ----- Teams -----
function myBattleTeam() {
  const r = battle && battle.round;
  return r && r.teams && r.teams[currentUser.id] !== undefined ? r.teams[currentUser.id] : null;
}
// Send something to your team (only in a team round, while drawing)
function battleTeamSend(payload) {
  const b = battle;
  const team = myBattleTeam();
  if (!b || team === null || b.round.phase !== "draw") return;
  battleSend({ ...payload, id: b.round.id, team, from: currentUser.id });
}
function teamMembers(r, team) {
  return r.players.filter((id) => r.teams[id] === team);
}
// Both teams' drawings; stars for the other one
function showTeamVote() {
  const b = battle;
  const r = b.round;
  const cover = b.pad.cover;
  cover.textContent = "";
  cover.style.display = "flex";
  const grid = document.createElement("div");
  grid.className = "battleGrid battleTeams";
  grid.id = "battleGrid";
  const mine = myBattleTeam();
  let starRow = null; // (under both drawings: big enough to tap on phones)
  for (const team of [0, 1]) {
    const card = document.createElement("div");
    card.className = "battleCard battleTeamCard team" + team;
    card.dataset.team = team;
    const name = document.createElement("b");
    name.textContent = battleTeamNames[team];
    const img = document.createElement("img");
    img.src = r.pictures["team" + team] || "";
    img.alt = battleTeamNames[team] + "'s drawing";
    const who = document.createElement("small");
    who.textContent = teamMembers(r, team).map(battleName).join(", ") + (team === mine ? " · your team" : "");
    card.append(name, img, who);
    if (mine !== null && team !== mine) {
      const stars = document.createElement("div");
      stars.className = "battleStars";
      const label = document.createElement("small");
      label.textContent = "Stars for " + battleTeamNames[team] + ":";
      stars.appendChild(label);
      stars.setAttribute("role", "radiogroup");
      stars.setAttribute("aria-label", "Stars for " + battleTeamNames[team]);
      for (let n = 1; n <= 5; n++) {
        const star = document.createElement("button");
        star.type = "button";
        star.className = "battleStar" + ((r.votes[currentUser.id] || 0) >= n ? " on" : "");
        star.title = n + (n === 1 ? " star" : " stars");
        star.setAttribute("aria-label", star.title);
        star.setAttribute("role", "radio");
        star.setAttribute("aria-checked", String(r.votes[currentUser.id] === n));
        star.appendChild(iconElement("star"));
        star.addEventListener("click", function () {
          if (r.phase !== "vote") return;
          r.votes[currentUser.id] = n;
          battleSend({ t: "stars", id: r.id, from: currentUser.id, stars: n });
          showTeamVote();
          showBattlePlayers();
          checkBattleVotesIn();
        });
        stars.appendChild(star);
      }
      starRow = stars;
    }
    grid.appendChild(card);
  }
  if (starRow) grid.appendChild(starRow);
  cover.appendChild(grid);
}
// The stars each team got: { team: average } (from the other team's players)
function teamScores(r) {
  const scores = {};
  for (const team of [0, 1]) {
    const given = Object.entries(r.votes)
      .filter(([voter, stars]) => r.players.includes(voter) && r.teams[voter] !== team && stars >= 1 && stars <= 5)
      .map(([, stars]) => stars);
    scores[team] = given.length ? given.reduce((a, c) => a + c, 0) / given.length : 0;
  }
  return scores;
}
function endTeamRound() {
  const b = battle;
  const r = b.round;
  const scores = teamScores(r);
  const top = Math.max(scores[0], scores[1]);
  const winners = top > 0 && scores[0] !== scores[1] ? [scores[0] > scores[1] ? 0 : 1] : [];
  const tie = top > 0 && scores[0] === scores[1];
  const mine = myBattleTeam();
  for (const team of winners) for (const id of teamMembers(r, team)) b.wins[id] = (b.wins[id] || 0) + 1;
  if (mine !== null) {
    const won = winners.includes(mine);
    recordGame("battle", won);
    if (won) {
      countGameWin();
      keepBest("battle-best", (gameBests()["battle-best"] || 0) + 1);
    }
  }
  endGameInvite(b.chatId, "Draw Battle");
  const cover = b.pad.cover;
  cover.textContent = "";
  cover.style.display = "flex";
  const card = document.createElement("div");
  card.className = "guessWinners battleWinners";
  const cup = document.createElement("div");
  cup.className = "winnerCup";
  cup.appendChild(iconElement("trophy"));
  const title = document.createElement("h3");
  title.textContent = winners.length ? battleTeamNames[winners[0]] + " wins!" : tie ? "It's a tie!" : "No stars this time!";
  card.append(cup, title);
  const row = document.createElement("div");
  row.className = "battleWinnerPictures";
  for (const team of [0, 1]) {
    const box = document.createElement("figure");
    box.className = "battleTeamResult" + (winners.includes(team) ? " won" : "");
    const img = document.createElement("img");
    img.src = r.pictures["team" + team] || "";
    img.alt = battleTeamNames[team] + "'s drawing";
    const caption = document.createElement("figcaption");
    caption.textContent = battleTeamNames[team] + ": " + (scores[team] ? Math.round(scores[team] * 10) / 10 + (scores[team] === 1 ? " star" : " stars") : "no stars");
    box.append(img, caption);
    row.appendChild(box);
  }
  card.append(row, rematchButton("battleStart"));
  cover.appendChild(card);
  b.wordLine.textContent = winners.length ? (winners[0] === mine ? "Your team wins!" : battleTeamNames[winners[0]] + " wins!") : title.textContent;
  battleStatus(winners.length ? battleTeamNames[winners[0]] + " got the most stars." : "Nobody won this time.", "trophy");
  showBattlePlayers();
  showBattleLobby();
}

// ----- The end: who won -----
function endBattleRound() {
  const b = battle;
  if (!b || !b.round || b.round.phase !== "vote") return;
  const r = b.round;
  r.phase = "done";
  clearBattleTimers();
  b.screen.clock.textContent = "";
  b.pad.onPoints = null;
  if (r.teams) return endTeamRound();
  const count = {};
  for (const [voter, author] of Object.entries(r.votes)) {
    if (voter === author || !r.pictures[author] || !r.players.includes(voter)) continue;
    count[author] = (count[author] || 0) + 1;
  }
  const top = Math.max(0, ...Object.values(count));
  const winners = top > 0 ? Object.keys(count).filter((id) => count[id] === top) : [];
  for (const id of winners) b.wins[id] = (b.wins[id] || 0) + 1;
  const playing = r.players.includes(currentUser.id);
  const won = winners.includes(currentUser.id);
  if (playing) {
    recordGame("battle", won); // (your profile: games.js)
    if (won) {
      countGameWin();
      keepBest("battle-best", (gameBests()["battle-best"] || 0) + 1);
    }
  }
  endGameInvite(b.chatId, "Draw Battle");
  showBattleWinners(r, winners, count, top);
  b.wordLine.textContent = winners.length ? (won && winners.length === 1 ? "You win!" : winners.map(battleName).join(" & ") + (winners.length === 1 && winners[0] !== currentUser.id ? " wins!" : " win!")) : "No votes this time!";
  battleStatus(winners.length ? "The most votes: " + top + (top === 1 ? " vote." : " votes.") : "Nobody got any votes.", "trophy");
  showBattlePlayers();
  showBattleLobby();
}
function showBattleWinners(r, winners, count, top) {
  const b = battle;
  const cover = b.pad.cover;
  cover.textContent = "";
  cover.style.display = "flex";
  const card = document.createElement("div");
  card.className = "guessWinners battleWinners";
  const cup = document.createElement("div");
  cup.className = "winnerCup";
  cup.appendChild(iconElement("trophy"));
  const title = document.createElement("h3");
  title.textContent = !winners.length
    ? "No votes this time!"
    : winners.length > 1
      ? "It's a tie! " + winners.map(battleName).join(" & ")
      : winners[0] === currentUser.id
        ? "You win!"
        : battleName(winners[0]) + " wins!";
  card.append(cup, title);
  // The winning drawing(s)
  if (winners.length) {
    const row = document.createElement("div");
    row.className = "battleWinnerPictures";
    for (const id of winners) {
      const img = document.createElement("img");
      img.src = r.pictures[id];
      img.alt = "The winning drawing, by " + battleName(id);
      row.appendChild(img);
    }
    card.appendChild(row);
  }
  const list = document.createElement("ol");
  list.className = "winnerList";
  const ranked = r.players.filter((id) => r.pictures[id]).sort((a, c) => (count[c] || 0) - (count[a] || 0));
  for (const id of ranked) {
    const li = document.createElement("li");
    if (id === currentUser.id) li.className = "me";
    li.appendChild(avatarElement(id, 24));
    const name = document.createElement("span");
    name.className = "winnerName";
    name.textContent = battleName(id);
    const votes = document.createElement("b");
    votes.textContent = (count[id] || 0) === 1 ? "1 vote" : (count[id] || 0) + " votes";
    li.append(name, votes);
    list.appendChild(li);
  }
  card.append(list, rematchButton("battleStart"));
  cover.appendChild(card);
}

// ----- News from the others -----
function onBattleNews(news) {
  const b = battle;
  if (!b || !news || typeof news !== "object" || news.k !== "battle") return;
  if (news.t === "start" && news.round && typeof news.round.word === "string" && Array.isArray(news.round.players)) {
    const round = {
      id: String(news.round.id).slice(0, 40),
      word: battleWords.includes(news.round.word) ? news.round.word : "something",
      players: news.round.players.map(String).slice(0, mostBattlePlayers),
      by: String(news.round.by),
    };
    if (news.round.teams && typeof news.round.teams === "object") {
      round.teams = {};
      for (const id of round.players) round.teams[id] = news.round.teams[id] === 1 ? 1 : 0;
    }
    beginBattleRound(round, Math.max(5, Math.min(battleDrawTime, Number(news.left) || battleDrawTime)));
    return;
  }
  const r = b.round;
  if (!r || news.id !== r.id) return;
  const from = String(news.from);
  if (!r.players.includes(from)) return;
  if (news.t === "pic") {
    const pic = String(news.pic || "");
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(pic) || pic.length > 80000) return;
    const key = r.teams ? "team" + r.teams[from] : from;
    if (r.teams && r.pictures[key]) return; // (teams: one picture each is enough)
    r.pictures[key] = pic;
    if (r.phase === "vote") showBattleVote();
  } else if (r.teams && ["ink", "clear", "undo", "redo"].includes(news.t)) {
    // A teammate drawing on your team's board
    if (from === currentUser.id || news.team !== myBattleTeam() || r.teams[from] !== news.team || r.phase !== "draw") return;
    if (news.t === "ink" && Array.isArray(news.p)) {
      const points = news.p.filter((pt) => Array.isArray(pt) && pt.length === 2).map(([x, y]) => [Number(x) || 0, Number(y) || 0]).slice(0, 2000);
      const colour = padColours.includes(news.c) ? news.c : "#26273d";
      b.pad.addRemote(String(news.s).slice(0, 20), colour, Math.max(1, Math.min(40, Number(news.w) || 6)), points, Boolean(news.fresh));
    } else if (news.t === "clear") b.pad.clear();
    else if (news.t === "undo") b.pad.undo();
    else if (news.t === "redo") b.pad.redo();
  } else if (news.t === "stars" && r.teams) {
    const stars = Number(news.stars);
    if (!(stars >= 1 && stars <= 5) || !Number.isInteger(stars)) return;
    r.votes[from] = stars;
    showBattlePlayers();
    checkBattleVotesIn();
  } else if (news.t === "vote") {
    const pick = String(news.for);
    if (pick === from || !r.players.includes(pick)) return;
    r.votes[from] = pick;
    showBattlePlayers();
    checkBattleVotesIn();
  }
}
