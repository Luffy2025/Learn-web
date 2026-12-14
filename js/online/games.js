// The Games app: small drawing games on a canvas.
//   Draw & Guess  (with friends, live, in one of your chats)
//   Speed Sketch  (draw a prompt before the time runs out)
//   Trace It      (trace a faint shape: how close did you get?)
//   Memory Draw   (a picture shows for a few seconds: draw it from memory)
//   Finish the Drawing (turn a random squiggle into something)
//   Pass the Picture   (with friends: write, draw, guess, pass it on; pass.js)
//   Stick Brawl        (stick people knock each other off an island; stickman.js)
//   Draw Battle        (with friends: everyone draws the same word, then votes; battle.js)
//   Spot the Difference (with friends: one draws and changes it, the others find; spotdiff.js)

// ===== The Games app =====
function showGamesApp() {
  setAppMode("games");
  document.getElementById("gamesAppUserName").textContent = currentUser.displayName;
  showMyAvatar();
  showScreen("games");
  showGameMenu();
}

// What's playing now (or null). Each game has a stop() for leaving it
let gameNow = null;
// (full screen stays: starting the next game, like Play again, keeps it.
// It ends when you go back to the Games list or somewhere else: endGameFull)
function leaveGame() {
  if (gameNow && gameNow.stop) gameNow.stop();
  gameNow = null;
}
function endGameFull() {
  if (document.body.classList.contains("gameFull")) setGameFull(false);
}

// ===== Full screen (phones and tablets) =====
// The button next to "← Games" in every game. The game fills the screen:
// no top bar, no menu, and the phone's own bars hidden too where the
// browser can (iPhones can't: there it still hides Sunrise's bars).
// Leaving the game, the button again, or the phone's Back ends it
function gameFullButton() {
  const button = document.createElement("button");
  button.className = "gameFullButton";
  showGameFullButton(button);
  button.addEventListener("click", function () {
    setGameFull(!document.body.classList.contains("gameFull"));
  });
  return button;
}
function showGameFullButton(button) {
  const on = document.body.classList.contains("gameFull");
  const words = on ? "Exit full screen" : "Full screen";
  // (the words too, so it's easy to find: "Full screen" / "Exit full screen")
  setIconLabel(button, on ? "minimize-2" : "maximize-2", words);
  button.title = on ? "Exit full screen: show Sunrise's top bar and menu again" : "Full screen: the game fills the whole screen";
  button.setAttribute("aria-label", words);
  button.setAttribute("aria-pressed", String(on));
}
function setGameFull(on) {
  document.body.classList.toggle("gameFull", on);
  // (the menu goes while it's full screen, and comes back after)
  if (on) document.body.classList.remove("navOn");
  else if (currentScreen === "games") showNavFor("games");
  const app = document.getElementById("gamesApp");
  const fullNow = document.fullscreenElement || document.webkitFullscreenElement;
  try {
    if (on && !fullNow) {
      const ask = app.requestFullscreen || app.webkitRequestFullscreen;
      const asked = ask ? ask.call(app, { navigationUI: "hide" }) : null;
      if (asked && asked.catch) asked.catch(function () {}); // (not allowed: Sunrise's bars are still hidden)
    } else if (!on && fullNow) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      const done = exit ? exit.call(document) : null;
      if (done && done.catch) done.catch(function () {});
    }
  } catch (problem) {
    // (this browser can't: Sunrise's bars are still hidden)
  }
  placeFullControls(on);
  for (const button of document.querySelectorAll(".gameFullButton")) showGameFullButton(button);
  window.dispatchEvent(new Event("resize")); // (games that measure the screen)
}
// Full screen shows only the part you play with (css/games.css); a game
// with friends keeps its Start / Next buttons, so they come under the board
function placeFullControls(on) {
  for (const controls of document.querySelectorAll("#gamesBody .gameSide .guessControls, #gamesBody .gameLeft .guessControls")) {
    if (on && controls.closest(".gameSide")) {
      controls.fullHome = { parent: controls.parentElement, next: controls.nextSibling };
      controls.closest(".gameMain").querySelector(".gameLeft").appendChild(controls);
    } else if (!on && controls.fullHome) {
      const home = controls.fullHome;
      if (home.parent.isConnected) home.parent.insertBefore(controls, home.next && home.next.parentElement === home.parent ? home.next : null);
      delete controls.fullHome;
    }
  }
}
// The phone's Back (or Esc) ended the browser's full screen: end ours too
for (const what of ["fullscreenchange", "webkitfullscreenchange"])
  document.addEventListener(what, function () {
    if (!document.fullscreenElement && !document.webkitFullscreenElement && document.body.classList.contains("gameFull")) setGameFull(false);
  });

const gameList = [
  { id: "guess", icon: "palette", name: "Draw & Guess", with: "friends", about: "Take turns: one draws a secret word, the others guess it. With friends, live.", start: openGuessLobby },
  { id: "speed", icon: "timer", name: "Speed Sketch", with: "solo", about: "Draw the prompt before the time runs out.", start: openSpeedSketch },
  { id: "trace", icon: "star", name: "Trace It", with: "solo", about: "Trace the faint shape. How close can you get?", start: openTraceIt },
  { id: "memory", icon: "image", name: "Memory Draw", with: "solo", about: "A picture shows for a few seconds. Draw it from memory!", start: openMemoryDraw },
  { id: "finish", icon: "spline", name: "Finish the Drawing", with: "solo", about: "You get a random squiggle. Turn it into something!", start: openFinishDrawing },
  { id: "pass", icon: "shuffle", name: "Pass the Picture", with: "friends", about: "With friends: write something, the next one draws it, the next guesses it… See how it changes!", start: () => openPassLobby() },
  { id: "stick", icon: "swords", name: "Stick Brawl", with: "friends", about: "Stick people fight on floating islands: knock your friends off the edge! 2 to 4 players, or practise on your own.", start: () => openStickLobby() },
  { id: "spot", icon: "search", name: "Spot the Difference", with: "friends", isNew: true, about: "One friend draws a picture, then changes a few things. Everyone else races to find the differences!", start: () => openSpotLobby() },
  { id: "battle", icon: "zap", name: "Draw Battle", with: "friends", about: "Everyone draws the same word in 60 seconds, then votes for the best one. With friends, live.", start: () => openBattleLobby() },
];

function gamesBody() {
  return document.getElementById("gamesBody");
}
function showGameMenu() {
  leaveGame();
  endGameFull(); // (back to the list: full screen ends)
  setGamesTitle("Games");
  setGameSave(null);
  const body = gamesBody();
  body.textContent = "";
  const page = document.createElement("div");
  page.className = "gameMenuPage";
  const main = document.createElement("div");
  main.className = "gameMenuMain";
  // The banner at the top
  const top = document.createElement("div");
  top.className = "gameMenuTop gameHero";
  const words = document.createElement("div");
  const title = document.createElement("h2");
  title.textContent = "Pick a game";
  const about = document.createElement("p");
  about.textContent = "Quick drawing games. Play on your own, or with your friends.";
  words.append(title, about);
  top.append(words, gameArt("sunrise"));
  main.appendChild(top);
  // Make your own game (Maker: js/maker/maker.js)
  if (typeof makerGamesCard === "function") main.appendChild(makerGamesCard());
  // The cards
  const grid = document.createElement("div");
  grid.className = "gameCards";
  const best = gameBests();
  const favourites = favouriteGames();
  for (const game of gameList) {
    const card = document.createElement("button");
    card.className = "gameCard";
    card.id = "game-" + game.id;
    card.dataset.find = (game.name + " " + game.about).toLowerCase();
    // Little labels: who it's for, your best, new
    const tags = document.createElement("div");
    tags.className = "gameTags";
    const record = best[game.id + "-best"];
    if (game.isNew) tags.appendChild(gameTag("sparkles", "New", "newTag"));
    if (record !== undefined) {
      const tag = gameTag("trophy", (game.id === "finish" ? "Finished: " : game.id === "stick" || game.id === "battle" || game.id === "spot" ? "Wins: " : "Best: ") + record, "gameBest");
      tags.appendChild(tag);
    }
    tags.appendChild(game.with === "friends" ? gameTag("users", "With friends") : gameTag("user", "Solo"));
    const art = gameArt(game.id);
    const name = document.createElement("b");
    name.textContent = game.name;
    const text = document.createElement("small");
    text.textContent = game.about;
    const play = document.createElement("span");
    play.className = "gamePlay";
    play.append(document.createTextNode("Play "), iconElement("play"));
    // A star: one of your favourites
    const star = document.createElement("span");
    star.className = "gameStar" + (favourites.includes(game.id) ? " on" : "");
    star.setAttribute("role", "button");
    star.title = favourites.includes(game.id) ? "Take out of your favourites" : "Add to your favourites";
    star.appendChild(iconElement("star"));
    star.addEventListener("click", function (event) {
      event.stopPropagation();
      toggleFavouriteGame(game.id);
      showGameMenu();
    });
    card.append(tags, star, art, name, text, play);
    card.addEventListener("click", function () {
      leaveGame();
      countGamePlayed();
      if (game.with === "solo") recordGame(game.id, false);
      game.start();
    });
    grid.appendChild(card);
  }
  const none = document.createElement("p");
  none.className = "gameNone";
  none.id = "gameNone";
  none.hidden = true;
  main.append(grid, none);
  page.append(main, myGamesPanel(best));
  body.appendChild(page);
  filterGameCards();
}
// The picture on each game's card (simple drawings in the main colour,
// so they follow Account → Settings)
const gameArtPictures = {
  sunrise:
    '<g class="artSun"><circle cx="80" cy="50" r="14" class="artFillWarm"/>' +
    '<path d="M80 22v10M80 68v10M52 50h10M98 50h10M60 30l7 7M93 63l7 7M100 30l-7 7M67 63l-7 7" class="artWarm"/></g>',
  guess:
    '<rect x="44" y="20" width="72" height="56" rx="14" class="artSoft"/>' +
    '<path d="M50 70c8-18 18-24 26-14s16 4 22-12" class="artLine"/>' +
    '<path d="M96 22l18-14 8 8-18 16z" class="artFill"/><path d="M96 22l-4 12 12-4" class="artLine thin"/>',
  speed:
    '<circle cx="92" cy="54" r="30" class="artSoft"/><circle cx="92" cy="54" r="30" class="artLine"/>' +
    '<path d="M92 54V36M92 54l12 8" class="artLine"/><rect x="86" y="14" width="12" height="8" rx="3" class="artFill"/>' +
    '<path d="M30 44h20M24 56h24M34 68h16" class="artLine soft"/>',
  trace:
    '<path d="M80 14l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" class="artLine dashed"/>',
  memory:
    '<rect x="50" y="18" width="70" height="54" rx="8" class="artSoft"/><rect x="40" y="26" width="70" height="54" rx="8" class="artCard"/>' +
    '<path d="M46 74l20-22 14 14 10-10 16 18z" class="artFill"/><circle cx="94" cy="40" r="7" class="artFillWarm"/>',
  finish:
    '<path d="M36 70c10-40 30-46 38-26s8 34 26 24 16-38 30-44" class="artLine thick"/>',
  pass:
    '<rect x="22" y="34" width="32" height="32" rx="8" class="artSoft"/><path d="M30 44h16M30 50h16M30 56h10" class="artLine thin"/>' +
    '<path d="M60 50h10M66 45l5 5-5 5" class="artLine thin"/>' +
    '<rect x="76" y="34" width="32" height="32" rx="8" class="artSoft"/><path d="M84 60l14-14 4 4-14 14h-4z" class="artFill"/>' +
    '<path d="M112 50h10M118 45l5 5-5 5" class="artLine thin"/>' +
    '<rect x="128" y="34" width="28" height="32" rx="8" class="artSoft"/><path d="M137 45a5 5 0 1 1 6 5v3M142 60v1" class="artLine thin"/>',
  spot:
    '<rect x="20" y="22" width="56" height="50" rx="8" class="artSoft"/><circle cx="40" cy="44" r="9" class="artFill"/><path d="M28 64h36" class="artLine thin"/>' +
    '<rect x="84" y="22" width="56" height="50" rx="8" class="artSoft"/><circle cx="104" cy="44" r="9" class="artFill"/><path d="M118 34l8 8M126 34l-8 8" class="artLine warm"/>' +
    '<circle cx="122" cy="38" r="12" class="artLine thin"/>',
  battle:
    '<rect x="22" y="24" width="50" height="46" rx="10" class="artSoft"/><path d="M30 60c8-14 14-18 20-10s10 2 14-8" class="artLine"/>' +
    '<rect x="88" y="24" width="50" height="46" rx="10" class="artSoft"/><path d="M96 58l10-20 10 20M100 50h12" class="artLine warm"/>' +
    '<path d="M76 30l8 10-8 10" class="artWarm"/><path d="M60 82h40" class="artLine thin"/>',
  stick:
    '<path d="M28 78h44l-8 12H36z" class="artSoft"/><path d="M90 74h44l-8 12H98z" class="artSoft"/>' +
    '<circle cx="50" cy="30" r="7" class="artLine"/><path d="M50 37v18M50 55l-9 16M50 55l10 15M50 43l-12 6M50 43l16-4" class="artLine"/>' +
    '<circle cx="112" cy="30" r="7" class="artLine warm"/><path d="M112 37v18M112 55l-10 15M112 55l9 16M112 43l-14 2M112 43l12 8" class="artLine warm"/>' +
    '<path d="M76 30l4-6M80 38h7M76 46l5 4" class="artWarm"/>',
};
function gameArt(id) {
  const holder = document.createElement("template");
  holder.innerHTML =
    '<svg class="gameArt" viewBox="0 0 160 96" aria-hidden="true" focusable="false">' + (gameArtPictures[id] || gameArtPictures.sunrise) + "</svg>";
  return holder.content.firstChild;
}

// A label on a game card
function gameTag(iconName, words, className) {
  const tag = document.createElement("span");
  tag.className = "gameTag " + (className || "");
  setIconLabel(tag, iconName, words);
  return tag;
}

// ----- "My Games" (beside the games): wins, games played, friends,
// your best scores, and your favourite games. Kept on this device -----
function gameStats() {
  try {
    const saved = JSON.parse(localStorage.getItem("sunrise-game-stats") || "{}");
    return { played: Number(saved.played) || 0, wins: Number(saved.wins) || 0 };
  } catch (problem) {
    return { played: 0, wins: 0 };
  }
}
function saveGameStats(stats) {
  try {
    localStorage.setItem("sunrise-game-stats", JSON.stringify(stats));
  } catch (problem) {
    // (fine)
  }
}
function countGamePlayed() {
  const stats = gameStats();
  stats.played++;
  saveGameStats(stats);
}
function countGameWin() {
  const stats = gameStats();
  stats.wins++;
  saveGameStats(stats);
}
// Games played and won on your account, for your profile (update 18).
// A solo game counts when you start it; a game with friends when it ends
async function recordGame(gameId, won) {
  if (!currentUser || !Server.countGame) return;
  let wins;
  try {
    wins = await Server.countGame(gameId, won);
  } catch (problem) {
    return; // (no update 18 on the server yet: fine)
  }
  if (wins >= 1) earnBadge("first-win"); // (fun.js)
  if (wins >= 10) earnBadge("wins-10");
}
function favouriteGames() {
  try {
    const list = JSON.parse(localStorage.getItem("sunrise-game-favourites") || "[]");
    return Array.isArray(list) ? list.filter((id) => gameList.some((g) => g.id === id)) : [];
  } catch (problem) {
    return [];
  }
}
function toggleFavouriteGame(id) {
  const list = favouriteGames();
  const next = list.includes(id) ? list.filter((x) => x !== id) : list.concat(id);
  try {
    localStorage.setItem("sunrise-game-favourites", JSON.stringify(next));
  } catch (problem) {
    // (fine)
  }
}
function myGamesPanel(best) {
  const panel = document.createElement("aside");
  panel.className = "myGames";
  panel.id = "myGames";
  const head = document.createElement("div");
  head.className = "myGamesHead";
  const logo = document.createElement("span");
  logo.className = "myGamesLogo";
  logo.appendChild(iconElement("sun"));
  const who = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = "My Games";
  const small = document.createElement("small");
  small.textContent = currentUser ? currentUser.displayName : "Player";
  who.append(b, small);
  head.append(logo, who);
  const stats = gameStats();
  const tiles = document.createElement("div");
  tiles.className = "myGamesTiles";
  const friendCount = typeof friends !== "undefined" ? friends.filter((f) => f.state === "friends").length : 0;
  for (const [iconName, number, words] of [
    ["trophy", stats.wins + (best["stick-best"] || 0), "Total wins"],
    ["gamepad-2", stats.played, "Games played"],
    ["users", friendCount, "Friends"],
  ]) {
    const tile = document.createElement("div");
    tile.className = "myGamesTile";
    const n = document.createElement("b");
    n.textContent = String(number);
    const w = document.createElement("small");
    w.textContent = words;
    tile.append(iconElement(iconName), n, w);
    tiles.appendChild(tile);
  }
  panel.append(head, tiles);
  // Your best scores
  const scores = [
    ["trace", "Trace It", best["trace-best"], "Best: " + best["trace-best"]],
    ["memory", "Memory Draw", best["memory-best"], "Best: " + best["memory-best"]],
    ["guess", "Draw & Guess", best["guess-best"], "Best: " + best["guess-best"] + " pts"],
    ["stick", "Stick Brawl", best["stick-best"], (best["stick-best"] || 0) + " wins"],
    ["battle", "Draw Battle", best["battle-best"], (best["battle-best"] || 0) + " wins"],
    ["spot", "Spot the Difference", best["spot-best"], (best["spot-best"] || 0) + " wins"],
    ["finish", "Finish the Drawing", best["finish-best"], "Finished: " + best["finish-best"]],
    ["speed", "Speed Sketch", best["speed-best"], "Sketches: " + best["speed-best"]],
  ].filter((r) => r[2] !== undefined);
  const scoreTitle = document.createElement("div");
  scoreTitle.className = "myGamesTitle";
  const st = document.createElement("b");
  st.textContent = "Recent scores";
  scoreTitle.appendChild(st);
  const list = document.createElement("div");
  list.className = "myGamesList";
  const showScores = function (all) {
    list.textContent = "";
    if (scores.length === 0) {
      const none = document.createElement("small");
      none.textContent = "Play a game and your scores show here.";
      list.appendChild(none);
    }
    for (const [id, name, , words] of all ? scores : scores.slice(0, 3)) list.appendChild(myGamesRow(id, name, words));
  };
  if (scores.length > 3) {
    const all = document.createElement("button");
    all.className = "linkButton";
    all.append(document.createTextNode("View all "), iconElement("chevron-right"));
    all.addEventListener("click", function () {
      showScores(true);
      all.remove();
    });
    scoreTitle.appendChild(all);
  }
  showScores(false);
  panel.append(scoreTitle, list);
  // Favourites
  const favTitle = document.createElement("div");
  favTitle.className = "myGamesTitle";
  const ft = document.createElement("b");
  ft.textContent = "Favourite games";
  favTitle.appendChild(ft);
  const favs = document.createElement("div");
  favs.className = "myGamesList";
  const chosen = favouriteGames();
  if (chosen.length === 0) {
    const none = document.createElement("small");
    none.textContent = "Press the star on a game to put it here.";
    favs.appendChild(none);
  }
  for (const id of chosen) {
    const game = gameList.find((g) => g.id === id);
    const row = myGamesRow(id, game.name, "");
    const star = iconElement("star");
    star.classList.add("favStar");
    row.appendChild(star);
    row.classList.add("clickable");
    row.addEventListener("click", function () {
      leaveGame();
      countGamePlayed();
      if (game.with === "solo") recordGame(game.id, false);
      game.start();
    });
    favs.appendChild(row);
  }
  panel.append(favTitle, favs);
  // Friends this week: who won the most (update 19; filled in when it loads)
  const boardTitle = document.createElement("div");
  boardTitle.className = "myGamesTitle";
  boardTitle.id = "friendBoardTitle";
  boardTitle.hidden = true;
  const bt = document.createElement("b");
  bt.textContent = "Friends this week";
  boardTitle.appendChild(bt);
  const board = document.createElement("div");
  board.className = "myGamesList friendBoard";
  board.id = "friendBoard";
  board.hidden = true;
  panel.append(boardTitle, board);
  loadFriendBoard();
  return panel;
}
// Wins this week (from Monday), you and your friends, most first
async function loadFriendBoard() {
  if (!currentUser || !Server.friendLeaderboard) return;
  let rows;
  try {
    rows = await Server.friendLeaderboard();
  } catch (problem) {
    return; // (no update 19 yet: no leaderboard)
  }
  const board = document.getElementById("friendBoard");
  const title = document.getElementById("friendBoardTitle");
  if (!board || !title) return; // (left the Games page)
  rows = rows.filter((r) => Number(r.played) > 0 || r.id === currentUser.id);
  await learnPeople(rows.map((r) => r.id));
  board.textContent = "";
  rows.slice(0, 8).forEach(function (r, i) {
    const row = document.createElement("div");
    row.className = "myGamesRow friendBoardRow" + (r.id === currentUser.id ? " me" : "");
    const place = document.createElement("span");
    place.className = "friendBoardPlace";
    place.textContent = Number(r.wins) > 0 ? String(i + 1) : "–";
    const name = document.createElement("span");
    name.className = "friendBoardName";
    name.textContent = r.id === currentUser.id ? "You" : nameOf(r.id);
    const wins = document.createElement("small");
    const w = Number(r.wins) || 0;
    wins.textContent = w + (w === 1 ? " win" : " wins");
    row.append(place, avatarElement(r.id, 28), name, wins);
    board.appendChild(row);
  });
  if (rows.length <= 1 && !rows.some((r) => Number(r.played) > 0)) {
    const none = document.createElement("small");
    none.textContent = "Play a game with friends this week and you'll show up here.";
    board.appendChild(none);
  }
  board.hidden = title.hidden = false;
}
function myGamesRow(id, name, words) {
  const row = document.createElement("div");
  row.className = "myGamesRow";
  const game = gameList.find((g) => g.id === id);
  const tile = document.createElement("span");
  tile.className = "myGamesIcon";
  tile.appendChild(iconElement(game ? game.icon : "gamepad-2"));
  const n = document.createElement("span");
  n.className = "myGamesName";
  n.textContent = name;
  row.append(tile, n);
  if (words) {
    const w = document.createElement("small");
    w.textContent = words;
    row.appendChild(w);
  }
  return row;
}

// ----- The top bar -----
// Which game you're in (next to the logo)
function setGamesTitle(words) {
  const title = document.getElementById("gamesTopTitle");
  if (title) title.textContent = words;
}
// "Save Picture" in the top bar: shows while there's a drawing to save
let gameToSave = null; // { pad, title } or null
function setGameSave(pad, title) {
  gameToSave = pad ? { pad, title } : null;
  const button = document.getElementById("gamesSaveButton");
  if (button) button.hidden = !pad;
}
function saveGameFromTop() {
  if (!gameToSave) return;
  if (gameToSave.pad.strokes.length === 0) {
    gameToSave.pad.say("Draw something first!");
    setTimeout(() => gameToSave && gameToSave.pad.say(""), 1200);
    return;
  }
  saveGameDrawing(gameToSave.pad, typeof gameToSave.title === "function" ? gameToSave.title() : gameToSave.title);
}
// Search: the games list shows only games that match. Enter with no game
// matching looks for a friend instead (in Chat)
function filterGameCards() {
  const box = document.getElementById("gamesSearch");
  const find = box ? box.value.trim().toLowerCase() : "";
  let shown = 0;
  for (const card of document.querySelectorAll("#gamesBody .gameCard")) {
    const match = !find || card.dataset.find.includes(find);
    card.hidden = !match;
    if (match) shown++;
  }
  const none = document.getElementById("gameNone");
  if (none) {
    none.hidden = shown > 0;
    none.textContent = 'No games called "' + find + '". Press Enter to look for a friend called that.';
  }
}
async function openFriendsFromGames(find) {
  leaveGame();
  await openApp("chat");
  showChatTab("friends");
  const filter = document.getElementById("friendFilter");
  if (filter && find) {
    filter.value = find;
    filter.dispatchEvent(new Event("input", { bubbles: true }));
  }
}
document.getElementById("gamesSearch").addEventListener("input", function () {
  if (!document.getElementById("gameNone")) return; // (in a game: Enter goes back to the list)
  filterGameCards();
});
document.getElementById("gamesSearch").addEventListener("keydown", function (event) {
  if (event.key !== "Enter") return;
  event.preventDefault();
  const find = this.value.trim();
  if (!document.getElementById("gameNone")) {
    if (inGameWithFriends()) {
      askToLeaveGame().then((yes) => yes && showGameMenu());
      return;
    }
    showGameMenu();
    return;
  }
  const shown = [...document.querySelectorAll("#gamesBody .gameCard")].filter((c) => !c.hidden);
  if (shown.length === 1) shown[0].click();
  else if (shown.length === 0 && find) openFriendsFromGames(find);
});
// ===== Leaving a game with friends: "Are you sure?" =====
// Only in a game with friends (Draw & Guess, Pass the Picture, Stick Brawl
// with friends: gameNow.withFriends), not on your own. Leaving there ends
// your place in it, so anything that takes you away asks first: "Games",
// the menu, the top bar's Home/Games/Friends, the logo, Log out, Enter in
// the search box, and closing or reloading Sunrise (the browser asks)
function inGameWithFriends() {
  return Boolean(gameNow && gameNow.withFriends && currentScreen === "games");
}
function askToLeaveGame() {
  return askYesNo("Leave this game?", {
    words: "Your friends will carry on without you. You can join again from the chat.",
    yes: "Leave",
    no: "Stay",
    danger: true,
  });
}
const leaveGameButtons = "#appNav [data-app], .gamesTop a.studio-brand, .gamesHomePill, .gamesNav button, .gamesLogOut, .gameBack";
let leavingGameOk = false; // (said yes: this click goes ahead)
document.addEventListener(
  "click",
  async function (event) {
    if (leavingGameOk || !inGameWithFriends()) return;
    const button = event.target.closest && event.target.closest(leaveGameButtons);
    if (!button) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!(await askToLeaveGame())) return;
    leavingGameOk = true;
    try {
      button.click(); // (now it does what it does)
    } finally {
      leavingGameOk = false;
    }
  },
  true,
);
window.addEventListener("beforeunload", function (event) {
  if (!inGameWithFriends()) return;
  event.preventDefault();
  event.returnValue = ""; // (the browser's own "Leave site?")
});

// Your best scores (on this device)
function gameBests() {
  try {
    return JSON.parse(localStorage.getItem("sunrise-game-best") || "{}");
  } catch (problem) {
    return {};
  }
}
// Keep a score if it's your best. Gives back true for a new best
function keepBest(key, score) {
  const best = gameBests();
  if (best[key] !== undefined && best[key] >= score) return false;
  best[key] = score;
  localStorage.setItem("sunrise-game-best", JSON.stringify(best));
  return true;
}

// A game's screen: a header card (← Games, the game's picture, its name
// and a line about it, then chips like the timer), the board's card on the
// left, and cards on the right. opts: { about, icon } (from gameList if
// left out)
function gameScreen(title, opts) {
  const body = gamesBody();
  body.textContent = "";
  const game = gameList.find((g) => title.split(" · ")[0] === g.name) || {};
  opts = opts || {};
  setGamesTitle(title.split(" · ")[0]);
  setGameSave(null);
  const bar = document.createElement("div");
  bar.className = "gameBar";
  const back = document.createElement("button");
  back.className = "gameBack";
  setIconLabel(back, "arrow-left", "Games");
  back.addEventListener("click", showGameMenu);
  const head = document.createElement("div");
  head.className = "gameHead";
  const tile = document.createElement("span");
  tile.className = "gameHeadIcon";
  tile.appendChild(iconElement(opts.icon || game.icon || "gamepad-2"));
  const words = document.createElement("div");
  words.className = "gameHeadWords";
  const name = document.createElement("b");
  name.className = "gameTitle";
  name.textContent = title;
  const about = document.createElement("small");
  about.className = "gameAbout";
  about.textContent = opts.about !== undefined ? opts.about : game.about || "";
  words.append(name, about);
  head.append(tile, words);
  const info = document.createElement("div");
  info.className = "gameInfo";
  const clock = document.createElement("span");
  clock.className = "gameClock gameChip";
  info.appendChild(clock);
  bar.append(back, gameFullButton(), head, info); // (full screen: phones and tablets only, css/games.css)
  const main = document.createElement("div");
  main.className = "gameMain";
  const left = document.createElement("div");
  left.className = "gameLeft";
  const side = document.createElement("div");
  side.className = "gameSide";
  main.append(left, side);
  body.append(bar, main);
  // Still full screen (Play again, the next game): once the game has put
  // its buttons in, move them under the board again
  if (document.body.classList.contains("gameFull"))
    setTimeout(function () {
      placeFullControls(true);
      window.dispatchEvent(new Event("resize"));
    }, 0);
  return { bar, head, info, clock, left, side, about };
}
// A chip in a game's header (like "Round 2 of 3"). Gives back the chip
function gameChip(screen, iconName, words, className) {
  const chip = document.createElement("span");
  chip.className = "gameChip " + (className || "");
  setIconLabel(chip, iconName, words);
  screen.info.insertBefore(chip, screen.clock);
  return chip;
}
// A card in the side panel (the side becomes a column of cards)
function sideCard(side, className) {
  side.classList.add("cardsSide");
  const card = document.createElement("div");
  card.className = "sideCard " + (className || "");
  side.appendChild(card);
  return card;
}
// Two numbers side by side (like Accuracy and Coverage)
function statCards(holder, stats) {
  const row = document.createElement("div");
  row.className = "statCards";
  for (const [iconName, words, value, id] of stats) {
    const card = document.createElement("div");
    card.className = "statCard";
    if (id) card.id = id;
    const icon = document.createElement("span");
    icon.className = "statIcon";
    icon.appendChild(iconElement(iconName));
    const w = document.createElement("small");
    w.textContent = words;
    const v = document.createElement("b");
    v.textContent = value;
    card.append(icon, w, v);
    row.appendChild(card);
  }
  holder.appendChild(row);
  return row;
}

// ===== The drawing board =====
// 800 × 600 "game pixels", made to fit the screen. A faint "guide" layer
// under the ink (for shapes to trace and answers)
const padW = 800;
const padH = 600;
function makePad(holder) {
  const box = document.createElement("div");
  box.className = "padBox";
  const guide = document.createElement("canvas");
  const ink = document.createElement("canvas");
  for (const c of [guide, ink]) {
    c.width = padW;
    c.height = padH;
  }
  guide.className = "padGuide";
  ink.className = "padInk";
  const cover = document.createElement("div"); // (words on top: "3, 2, 1…")
  cover.className = "padCover";
  box.append(guide, ink, cover);
  holder.appendChild(box);
  const p = ink.getContext("2d");
  const pad = {
    box,
    guide,
    ink,
    cover,
    strokes: [],
    undone: [], // (strokes taken back with Undo, for Redo)
    erasing: false, // (the rubber: draws white)
    colour: "#26273d",
    size: 6,
    locked: false,
    onPoints: null, // (stroke, newPoints, done): for sending live
    clear() {
      pad.strokes = [];
      pad.undone = [];
      p.clearRect(0, 0, padW, padH);
    },
    undo() {
      const last = pad.strokes.pop();
      if (last) pad.undone.push(last);
      pad.redraw();
    },
    redo() {
      const back = pad.undone.pop();
      if (back) pad.strokes.push(back);
      pad.redraw();
    },
    redraw() {
      p.clearRect(0, 0, padW, padH);
      for (const s of pad.strokes) drawStroke(p, s, 0);
    },
    // A picture of what's drawn, on white (for saving)
    picture() {
      const out = document.createElement("canvas");
      out.width = padW;
      out.height = padH;
      const o = out.getContext("2d");
      o.fillStyle = "white";
      o.fillRect(0, 0, padW, padH);
      if (pad.guideInPicture) o.drawImage(guide, 0, 0); // (Finish the Drawing: the squiggle is part of it)
      o.drawImage(ink, 0, 0);
      return out;
    },
    say(words, iconName) {
      setIconLabel(cover, words ? iconName : null, words || "");
      cover.style.display = words ? "flex" : "none";
    },
    // A stroke someone else is drawing (Draw & Guess)
    addRemote(id, colour, size, points, isNew) {
      let s = pad.strokes.find((x) => x.id === id);
      if (!s || isNew) {
        s = { id, c: colour, w: size, pts: [] };
        pad.strokes.push(s);
        pad.undone = [];
      }
      const from = s.pts.length;
      s.pts.push(...points);
      drawStroke(p, s, Math.max(0, from - 1));
    },
  };
  pad.say("");
  const spot = function (event) {
    const r = ink.getBoundingClientRect();
    return [
      Math.round(((event.clientX - r.left) * padW) / r.width * 10) / 10,
      Math.round(((event.clientY - r.top) * padH) / r.height * 10) / 10,
    ];
  };
  let stroke = null;
  let sentUpTo = 0;
  let sendTimer = null;
  const sendNew = function (done) {
    if (!stroke || !pad.onPoints) return;
    const fresh = stroke.pts.slice(sentUpTo);
    if (fresh.length || done) pad.onPoints(stroke, fresh, sentUpTo === 0, done);
    sentUpTo = stroke.pts.length;
  };
  ink.addEventListener("pointerdown", function (event) {
    if (pad.locked || event.button > 0) return;
    event.preventDefault();
    ink.setPointerCapture(event.pointerId);
    stroke = { id: Math.random().toString(36).slice(2, 9), c: pad.erasing ? "#ffffff" : pad.colour, w: pad.erasing ? Math.max(pad.size, 14) : pad.size, pts: [spot(event)] };
    pad.strokes.push(stroke);
    pad.undone = []; // (a new line: Redo has nothing to bring back)
    sentUpTo = 0;
    drawStroke(p, stroke, 0);
    clearInterval(sendTimer);
    sendTimer = setInterval(function () {
      sendNew(false);
    }, 150);
  });
  ink.addEventListener("pointermove", function (event) {
    if (!stroke) return;
    const events = event.getCoalescedEvents ? event.getCoalescedEvents() : [event];
    const from = stroke.pts.length - 1;
    for (const e of events.length ? events : [event]) {
      const point = spot(e);
      const last = stroke.pts[stroke.pts.length - 1];
      if (Math.hypot(point[0] - last[0], point[1] - last[1]) >= 1.5) stroke.pts.push(point);
    }
    drawStroke(p, stroke, from);
  });
  const finish = function () {
    if (!stroke) return;
    clearInterval(sendTimer);
    sendNew(true);
    stroke = null;
  };
  ink.addEventListener("pointerup", finish);
  ink.addEventListener("pointercancel", finish);
  return pad;
}
// Draw a stroke from point number "from" on (so live drawing only adds
// the new bit). One point = a dot
function drawStroke(p, s, from) {
  p.strokeStyle = s.c;
  p.fillStyle = s.c;
  p.lineWidth = s.w;
  p.lineCap = "round";
  p.lineJoin = "round";
  if (s.pts.length === 1) {
    p.beginPath();
    p.arc(s.pts[0][0], s.pts[0][1], s.w / 2, 0, Math.PI * 2);
    p.fill();
    return;
  }
  p.beginPath();
  p.moveTo(s.pts[from][0], s.pts[from][1]);
  for (let i = from + 1; i < s.pts.length; i++) p.lineTo(s.pts[i][0], s.pts[i][1]);
  p.stroke();
}

// The tools for a board: pen and rubber, sizes, colours, undo, redo and
// clear. opts.place: "top" or "bottom" (a bar), or "rail" (pen, rubber,
// undo, redo, clear in a column at opts.rail; colours and sizes in a bar
// under the board). Gives back the bar (and bar.rail for a rail)
const padColours = ["#26273d", "#7048e8", "#e64980", "#e03131", "#f08c00", "#fcc419", "#2f9e44", "#1c7ed6", "#8d5a3b", "#ffffff"];
function padTools(pad, holder, onClear, onUndo, opts) {
  opts = opts || {};
  const tools = document.createElement("div");
  tools.className = "padTools " + (opts.place === "top" ? "atTop" : "atBottom");
  const rail = opts.place === "rail" ? opts.rail : null;
  const iconButton = function (iconName, label, action, into) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "padTool";
    b.title = label;
    b.setAttribute("aria-label", label);
    b.appendChild(iconElement(iconName));
    b.addEventListener("click", action);
    (into || tools).appendChild(b);
    return b;
  };
  const group = function (into) {
    const g = document.createElement("div");
    g.className = "padGroup";
    (into || tools).appendChild(g);
    return g;
  };
  // Pen and rubber
  const kinds = group(rail);
  const pen = iconButton("pencil", "Pen", () => pick(false), kinds);
  const rubber = iconButton("eraser", "Rubber", () => pick(true), kinds);
  const pick = function (erasing) {
    pad.erasing = erasing;
    pen.classList.toggle("on", !erasing);
    rubber.classList.toggle("on", erasing);
  };
  pick(false);
  // Sizes
  const sizes = group();
  sizes.classList.add("padSizes");
  for (const [size, label] of [
    [3, "Thin"],
    [6, "Medium"],
    [14, "Thick"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "padSize" + (size === pad.size ? " on" : "");
    button.title = label;
    button.setAttribute("aria-label", label);
    const dot = document.createElement("span");
    dot.style.width = dot.style.height = Math.max(4, Math.min(12, size)) + "px";
    button.appendChild(dot);
    button.addEventListener("click", function () {
      pad.size = size;
      for (const s of sizes.querySelectorAll(".padSize")) s.classList.toggle("on", s === button);
    });
    sizes.appendChild(button);
  }
  // Colours (the rubber is the white one)
  const colours = group();
  colours.classList.add("padColours");
  for (const colour of padColours) {
    if (colour === "#ffffff") continue;
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.className = "padSwatch" + (colour === pad.colour ? " on" : "");
    swatch.style.background = colour;
    swatch.title = "Colour";
    swatch.setAttribute("aria-label", "Colour");
    swatch.addEventListener("click", function () {
      pad.colour = colour;
      pick(false);
      for (const s of colours.querySelectorAll(".padSwatch")) s.classList.toggle("on", s === swatch);
    });
    colours.appendChild(swatch);
  }
  // Undo, redo, clear
  const history = group(rail);
  history.classList.add("padHistory");
  iconButton("undo-2", "Undo", function () {
    if (pad.locked) return;
    pad.undo();
    if (onUndo) onUndo();
  }, history);
  iconButton("redo-2", "Redo", function () {
    if (pad.locked) return;
    pad.redo();
    if (opts.onRedo) opts.onRedo();
  }, history);
  iconButton("trash-2", "Clear", function () {
    if (pad.locked) return;
    pad.clear();
    if (onClear) onClear();
  }, history);
  if (opts.place === "top") holder.insertBefore(tools, pad.box);
  else holder.appendChild(tools);
  tools.rail = rail;
  return tools;
}

// A countdown: shows the seconds left in "clock", calls done() at 0.
// Gives back a stop()
function countdown(seconds, clock, done) {
  const end = Date.now() + seconds * 1000;
  const tick = function () {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    setIconLabel(clock, "timer", Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"));
    clock.classList.toggle("hurry", left <= 10);
    if (left <= 0) {
      clearInterval(timer);
      done();
    }
  };
  const timer = setInterval(tick, 250);
  tick();
  return function () {
    clearInterval(timer);
  };
}
// "3, 2, 1, Go!" on the board, then go()
function readySetGo(pad, go) {
  let n = 3;
  pad.locked = true;
  pad.say(String(n));
  const timer = setInterval(function () {
    n--;
    if (n > 0) pad.say(String(n));
    else {
      clearInterval(timer);
      pad.say("Go!");
      setTimeout(function () {
        pad.say("");
      }, 500);
      pad.locked = false;
      go();
    }
  }, 700);
  return function () {
    clearInterval(timer);
  };
}

// (iconName: an icon before the words)
function sideTitle(side, text, iconName) {
  const h = document.createElement("h3");
  setIconLabel(h, iconName, text);
  side.appendChild(h);
  return h;
}
function sideText(side, text, className, iconName) {
  const p = document.createElement("p");
  setIconLabel(p, iconName, text);
  if (className) p.className = className;
  side.appendChild(p);
  return p;
}
function sideButton(side, iconName, label, action, main) {
  const button = document.createElement("button");
  setIconLabel(button, iconName, label);
  if (main) button.className = "gameGo";
  button.addEventListener("click", action);
  side.appendChild(button);
  return button;
}

// ===== Speed Sketch =====
function openSpeedSketch() {
  const screen = gameScreen("Speed Sketch", { about: "Draw the prompt before the time runs out." });
  const sketches = gameBests()["speed-best"];
  const bestChip = gameChip(screen, "trophy", "Sketches: " + (sketches || 0), "bestChip");
  const banner = document.createElement("div");
  banner.className = "gameBanner";
  banner.append(iconElement("zap"));
  const bannerWords = document.createElement("span");
  bannerWords.innerHTML = "<b>Quick!</b> Draw it before the time runs out.";
  banner.appendChild(bannerWords);
  screen.left.appendChild(banner);
  const pad = makePad(screen.left);
  padTools(pad, screen.left, null, null, { place: "bottom" });
  pad.locked = true;
  let seconds = 60;
  let prompt = "";
  let stops = [];
  const stopAll = function () {
    for (const stop of stops) stop();
    stops = [];
  };
  gameNow = { kind: "speed", pad, stop: stopAll };
  setGameSave(pad, () => "Speed sketch: " + prompt);
  const side = screen.side;
  // The prompt
  const promptCard = sideCard(side, "promptCard");
  const promptIcon = document.createElement("span");
  promptIcon.className = "cardIcon";
  promptIcon.appendChild(iconElement("image"));
  const promptWords = document.createElement("div");
  const drawLabel = document.createElement("small");
  drawLabel.textContent = "Draw…";
  const promptText = document.createElement("div");
  promptText.className = "bigPrompt";
  promptWords.append(drawLabel, promptText);
  promptCard.append(promptIcon, promptWords);
  // How long, and the buttons
  const timeCard = sideCard(side, "buttonsCard");
  const timeTitle = document.createElement("b");
  timeTitle.textContent = "Time limit";
  const times = document.createElement("div");
  times.className = "choiceRow bigChoices";
  for (const t of [30, 60, 90]) {
    const b = document.createElement("button");
    b.textContent = t + " s";
    b.classList.toggle("on", t === seconds);
    b.addEventListener("click", function () {
      if (startButton.disabled) return; // (not while drawing)
      seconds = t;
      for (const x of times.children) x.classList.toggle("on", x === b);
    });
    times.appendChild(b);
  }
  timeCard.append(timeTitle, times);
  const startButton = sideButton(timeCard, "play", "Start", () => start(), true);
  startButton.id = "speedStart";
  const anotherButton = sideButton(timeCard, "rotate-ccw", "Another prompt", () => ready());
  const doneButton = sideButton(timeCard, "check", "I'm done", () => timeUp());
  doneButton.id = "speedDone";
  const saveButton = sideButton(timeCard, "download", "Save to my drawings", () => saveGameDrawing(pad, "Speed sketch: " + prompt));
  saveButton.id = "speedSave";
  const status = sideText(timeCard, "", "small cardStatus");
  const ready = function () {
    stopAll();
    pad.clear();
    pad.locked = true;
    prompt = challengePrompts[Math.floor(Math.random() * challengePrompts.length)];
    promptText.textContent = prompt;
    screen.clock.textContent = "";
    // The prompt and Start on the board too (on phones and tablets the cards
    // with them are under the board, so you might not see them)
    pad.say("");
    const words = document.createElement("div");
    words.className = "padPrompt";
    const lead = document.createElement("small");
    lead.textContent = "Draw…";
    const what = document.createElement("b");
    what.textContent = prompt;
    words.append(lead, what);
    const go = document.createElement("button");
    go.className = "gameGo padStart";
    go.id = "speedStartOnBoard";
    setIconLabel(go, "play", "Start");
    go.addEventListener("click", () => start());
    pad.cover.append(words, go);
    pad.cover.style.display = "flex";
    startButton.disabled = false;
    anotherButton.disabled = false;
    doneButton.disabled = true;
    saveButton.disabled = true;
    setIconLabel(startButton, "play", "Start");
    status.textContent = "";
  };
  const start = function () {
    if (startButton.dataset.again === "yes") {
      startButton.dataset.again = "";
      ready();
      return;
    }
    startButton.disabled = true;
    anotherButton.disabled = true;
    doneButton.disabled = false;
    saveButton.disabled = true;
    status.textContent = "";
    stops.push(
      readySetGo(pad, function () {
        stops.push(countdown(seconds, screen.clock, timeUp));
      }),
    );
  };
  const timeUp = function () {
    stopAll();
    pad.locked = true;
    pad.say("");
    screen.clock.textContent = "Time's up!";
    doneButton.disabled = true;
    saveButton.disabled = pad.strokes.length === 0;
    startButton.disabled = false;
    anotherButton.disabled = false;
    startButton.dataset.again = "yes";
    setIconLabel(startButton, "rotate-ccw", "Play again");
    if (pad.strokes.length) {
      keepBest("speed-best", (gameBests()["speed-best"] || 0) + 1); // (how many you've done)
      setIconLabel(bestChip, "trophy", "Sketches: " + gameBests()["speed-best"]);
    }
    setIconLabel(status, pad.strokes.length ? "party-popper" : "timer", pad.strokes.length ? "Nice! You drew " + prompt + "." : "Time's up!");
  };
  ready();
}

// Put a game picture in a new drawing (and open it in Draw)
async function saveGameDrawing(pad, title) {
  const picture = pad.picture();
  const before = currentDrawing;
  leaveGame();
  setAppMode("draw");
  await startFromTemplate(templates[0], { w: padW, h: padH });
  if (!currentDrawing || currentDrawing === before) {
    if (currentScreen !== "editor") await showHome();
    return;
  }
  currentDrawing.title = title.slice(0, 60);
  document.getElementById("drawingTitle").value = currentDrawing.title;
  pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
  saveState(); // (one Undo step, saved, and it counts for your streak)
}

// ===== Shapes, for Trace It and Memory Draw =====
// Each one is some lines (lists of points) on the 800 × 600 board
function circlePoints(cx, cy, rx, ry, from, to, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return pts;
}
const TAU = Math.PI * 2;
const gameShapes = [
  { id: "circle", name: "Circle", icon: "circle", lines: () => [circlePoints(400, 300, 190, 190, 0, TAU, 80)] },
  {
    id: "star",
    name: "Star",
    icon: "star",
    lines: () => {
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const r = i % 2 ? 90 : 215;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        pts.push([400 + r * Math.cos(a), 315 + r * Math.sin(a)]);
      }
      return [pts];
    },
  },
  {
    id: "heart",
    name: "Heart",
    icon: "heart",
    lines: () => {
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * TAU;
        pts.push([400 + 13 * Math.pow(Math.sin(t), 3) * 14, 290 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 14]);
      }
      return [pts];
    },
  },
  {
    id: "spiral",
    name: "Spiral",
    icon: "shell",
    lines: () => {
      const pts = [];
      for (let i = 0; i <= 160; i++) {
        const a = (i / 160) * 3 * TAU;
        const r = 12 + (i / 160) * 200;
        pts.push([400 + r * Math.cos(a), 300 + r * Math.sin(a)]);
      }
      return [pts];
    },
  },
  {
    id: "house",
    name: "House",
    icon: "house",
    lines: () => [
      [[250, 300], [250, 500], [550, 500], [550, 300], [250, 300]],
      [[220, 310], [400, 140], [580, 310]],
      [[370, 500], [370, 410], [430, 410], [430, 500]],
    ],
  },
  { id: "lightning", name: "Lightning", icon: "zap", lines: () => [[[450, 80], [300, 320], [410, 320], [340, 520], [520, 250], [410, 250], [480, 80], [450, 80]]] },
  {
    id: "wave",
    name: "Wave",
    icon: "waves",
    lines: () => {
      const pts = [];
      for (let x = 100; x <= 700; x += 8) pts.push([x, 300 + 110 * Math.sin(((x - 100) / 600) * 2 * TAU)]);
      return [pts];
    },
  },
  {
    id: "fish",
    name: "Fish",
    icon: "fish",
    lines: () => [circlePoints(370, 300, 190, 110, 0, TAU, 70), [[555, 300], [680, 200], [680, 400], [555, 300]], circlePoints(270, 280, 14, 14, 0, TAU, 16)],
  },
  {
    id: "tree",
    name: "Tree",
    icon: "tree-pine",
    lines: () => [
      [[400, 90], [240, 380], [560, 380], [400, 90]],
      [[370, 380], [370, 510], [430, 510], [430, 380]],
    ],
  },
  {
    id: "sun",
    name: "Sun",
    icon: "sun",
    lines: () => {
      const lines = [circlePoints(400, 300, 95, 95, 0, TAU, 50)];
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8;
        lines.push([
          [400 + 130 * Math.cos(a), 300 + 130 * Math.sin(a)],
          [400 + 200 * Math.cos(a), 300 + 200 * Math.sin(a)],
        ]);
      }
      return lines;
    },
  },
  {
    id: "smiley",
    name: "Smiley",
    icon: "smile",
    lines: () => [
      circlePoints(400, 300, 190, 190, 0, TAU, 80),
      circlePoints(335, 250, 22, 22, 0, TAU, 16),
      circlePoints(465, 250, 22, 22, 0, TAU, 16),
      circlePoints(400, 320, 110, 80, 0.15 * Math.PI, 0.85 * Math.PI, 30),
    ],
  },
  {
    id: "flower",
    name: "Flower",
    icon: "flower",
    lines: () => {
      const lines = [circlePoints(400, 260, 45, 45, 0, TAU, 30)];
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        lines.push(circlePoints(400 + 95 * Math.cos(a), 260 + 95 * Math.sin(a), 48, 48, 0, TAU, 30));
      }
      lines.push([[400, 410], [400, 560]]);
      return lines;
    },
  },
];

// ===== How close is a drawing to a shape? (0 to 100) =====
// "Accuracy": how much of your ink is near the shape's lines.
// "Coverage": how much of the shape's lines you went over.
// fit = first stretch your drawing to the shape's size and place
// (Memory Draw: nobody remembers exactly where it was)
function spaced(lines, gap) {
  const out = [];
  for (const line of lines) {
    if (line.length === 1) out.push(line[0]);
    for (let i = 1; i < line.length; i++) {
      const [x0, y0] = line[i - 1];
      const [x1, y1] = line[i];
      const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / gap));
      for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
    }
    if (line.length > 1) out.push(line[line.length - 1]);
  }
  return out;
}
function boxOf(points) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
}
function bandMask(lines, width) {
  const c = document.createElement("canvas");
  c.width = padW;
  c.height = padH;
  const p = c.getContext("2d");
  p.strokeStyle = "black";
  p.fillStyle = "black";
  p.lineWidth = width;
  p.lineCap = "round";
  p.lineJoin = "round";
  for (const line of lines) {
    p.beginPath();
    p.moveTo(line[0][0], line[0][1]);
    for (const [x, y] of line.slice(1)) p.lineTo(x, y);
    if (line.length === 1) p.lineTo(line[0][0] + 0.1, line[0][1]);
    p.stroke();
  }
  const data = p.getImageData(0, 0, padW, padH).data;
  return function (x, y) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= padW || iy >= padH) return false;
    return data[(iy * padW + ix) * 4 + 3] > 0;
  };
}
function scoreDrawing(shapeLines, strokes, tolerance, fit) {
  let ink = strokes.filter((s) => s.c !== "#ffffff").map((s) => s.pts);
  if (ink.length === 0) return { score: 0, ink: [] };
  if (fit) {
    const target = boxOf(spaced(shapeLines, 6));
    const mine = boxOf(spaced(ink, 6));
    // (not stretched more than 2× or less than ½: a dot isn't a circle)
    const sx = Math.min(2, Math.max(0.5, target.w / mine.w));
    const sy = Math.min(2, Math.max(0.5, target.h / mine.h));
    ink = ink.map((line) =>
      line.map(([x, y]) => [target.x0 + (target.w - mine.w * sx) / 2 + (x - mine.x0) * sx, target.y0 + (target.h - mine.h * sy) / 2 + (y - mine.y0) * sy]),
    );
  }
  const nearShape = bandMask(shapeLines, tolerance * 2);
  const nearInk = bandMask(ink, tolerance * 2);
  const inkPoints = spaced(ink, 4);
  const shapePoints = spaced(shapeLines, 4);
  const accuracy = inkPoints.filter(([x, y]) => nearShape(x, y)).length / inkPoints.length;
  const coverage = shapePoints.filter(([x, y]) => nearInk(x, y)).length / shapePoints.length;
  return { score: Math.round(100 * (0.55 * coverage + 0.45 * accuracy)), accuracy, coverage, ink };
}
// How many stars (0 to 3)
function starsFor(score) {
  return score >= 85 ? 3 : score >= 65 ? 2 : score >= 40 ? 1 : 0;
}
// Draw a shape's lines on a board's guide layer
function drawShape(canvas, lines, colour, width, dashed) {
  const p = canvas.getContext("2d");
  p.strokeStyle = colour;
  p.lineWidth = width;
  p.lineCap = "round";
  p.lineJoin = "round";
  p.setLineDash(dashed ? [2, 16] : []);
  for (const line of lines) {
    p.beginPath();
    p.moveTo(line[0][0], line[0][1]);
    for (const [x, y] of line.slice(1)) p.lineTo(x, y);
    p.stroke();
  }
  p.setLineDash([]);
}
function clearGuide(pad) {
  pad.guide.getContext("2d").clearRect(0, 0, padW, padH);
}
function pickShape(not) {
  const choices = gameShapes.filter((s) => s.id !== not);
  return choices[Math.floor(Math.random() * choices.length)];
}

// The result: your score, stars, a new best? (into a card)
function showScore(side, result, bestKey, again, next) {
  side.textContent = "";
  const big = document.createElement("div");
  big.className = "scoreBig";
  big.id = "gameScore";
  big.textContent = result.score;
  side.appendChild(big);
  const stars = sideText(side, starsFor(result.score) ? "" : "Keep practising!", "stars");
  stars.dataset.stars = starsFor(result.score);
  for (let i = 0; i < starsFor(result.score); i++) stars.appendChild(iconElement("star"));
  const newBest = keepBest(bestKey, result.score);
  const best = gameBests()[bestKey];
  sideText(side, newBest ? "Your best yet!" : "Your best: " + best, "small", newBest ? "party-popper" : null);
  if (again) sideButton(side, "rotate-ccw", "Try again", again, true);
  if (next) sideButton(side, "chevron-right", "Next shape", next);
  return { newBest, best };
}
function percent(n) {
  return Math.round((n || 0) * 100) + "%";
}

// ===== Trace It =====
function openTraceIt(shapeId) {
  const shape = gameShapes.find((s) => s.id === shapeId) || pickShape();
  const screen = gameScreen("Trace It", { about: "Trace the faint shape. How close can you get?", icon: shape.icon });
  const pad = makePad(screen.left);
  padTools(pad, screen.left, null, null, { place: "bottom" });
  gameNow = { kind: "trace", pad, shape, stop() {} };
  setGameSave(pad, "Trace It: " + shape.name);
  drawShape(pad.guide, shape.lines(), "rgba(120, 96, 216, 0.28)", 16, false);
  const side = screen.side;
  // The shape you're tracing, and your best for it
  const shapeCard = sideCard(side, "shapeCard");
  const tile = document.createElement("span");
  tile.className = "cardIcon big";
  tile.appendChild(iconElement(shape.icon));
  const words = document.createElement("div");
  const name = document.createElement("b");
  name.className = "shapeName";
  name.textContent = shape.name;
  const what = document.createElement("small");
  what.textContent = "Current shape";
  words.append(name, what);
  shapeCard.append(tile, words);
  const best = gameBests()["trace-" + shape.id];
  if (best !== undefined) shapeCard.appendChild(gameTag("trophy", "Best: " + best + "%", "bestPill"));
  // Accuracy and coverage (filled in after Done)
  const stats = statCards(sideCard(side, "statsCard"), [
    ["crosshair", "Accuracy", "–", "traceAccuracy"],
    ["layers", "Coverage", "–", "traceCoverage"],
  ]);
  // The buttons (and the score, after Done)
  const buttons = sideCard(side, "buttonsCard");
  sideText(buttons, "Trace over the faint shape as neatly as you can. Then press Done.", "small");
  sideButton(buttons, "check", "Done", function () {
    pad.locked = true;
    const result = scoreDrawing(shape.lines(), pad.strokes, 14, false);
    drawShape(pad.guide, shape.lines(), "rgba(47, 158, 68, 0.75)", 3, false);
    keepBest("trace-best", result.score);
    stats.querySelector("#traceAccuracy b").textContent = percent(result.accuracy);
    stats.querySelector("#traceCoverage b").textContent = percent(result.coverage);
    showScore(buttons, result, "trace-" + shape.id, () => openTraceIt(shape.id), () => openTraceIt(pickShape(shape.id).id));
    sideButton(buttons, "download", "Save to my drawings", () => saveGameDrawing(pad, "Trace It: " + shape.name));
  }, true).id = "traceDone";
  const choose = sideButton(buttons, "shapes", "Choose shape", function () {
    picker.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
  choose.classList.add("chooseShape");
  // Pick another shape
  const picker = sideCard(side, "shapePickCard");
  const pickTitle = document.createElement("b");
  pickTitle.textContent = "Choose a shape";
  const others = document.createElement("div");
  others.className = "shapePicks";
  for (const s of gameShapes) {
    const b = document.createElement("button");
    b.className = "shapeTile";
    b.appendChild(iconElement(s.icon));
    const label = document.createElement("small");
    label.textContent = s.name;
    b.appendChild(label);
    b.title = s.name;
    b.classList.toggle("on", s === shape);
    b.addEventListener("click", () => openTraceIt(s.id));
    others.appendChild(b);
  }
  picker.append(pickTitle, others);
}

// ===== Memory Draw =====
function openMemoryDraw(level) {
  const seconds = level === "hard" ? 3 : 5;
  const screen = gameScreen("Memory Draw", { about: "Look closely for " + seconds + " seconds, then draw it from memory!" });
  // The steps along the top: 1 Memorize → 2 Draw
  const steps = document.createElement("div");
  steps.className = "memorySteps";
  const stepOne = memoryStep("eye", "Memorize", seconds + " seconds");
  const line = document.createElement("div");
  line.className = "memoryLine";
  const fill = document.createElement("span");
  line.appendChild(fill);
  const stepTwo = memoryStep("pencil", "Draw", "Now!");
  steps.append(stepOne, line, stepTwo);
  screen.left.appendChild(steps);
  const pad = makePad(screen.left);
  padTools(pad, screen.left, null, null, { place: "top" });
  pad.locked = true;
  const shape = pickShape();
  let stops = [];
  gameNow = {
    kind: "memory",
    pad,
    shape,
    stop() {
      for (const s of stops) s();
    },
  };
  setGameSave(pad, () => "Memory Draw: " + shape.name);
  const side = screen.side;
  // How long: Easy (5 s) or Hard (3 s)
  const levelCard = sideCard(side, "levelCard");
  const levels = document.createElement("div");
  levels.className = "choiceRow";
  for (const [id, label] of [
    ["easy", "Easy (5 s)"],
    ["hard", "Hard (3 s)"],
  ]) {
    const b = document.createElement("button");
    b.textContent = label;
    b.classList.toggle("on", (level || "easy") === id);
    b.addEventListener("click", () => openMemoryDraw(id));
    levels.appendChild(b);
  }
  levelCard.appendChild(levels);
  // The picture to remember (here too), and the seconds left
  const previewCard = sideCard(side, "previewCard");
  const preview = document.createElement("canvas");
  preview.width = padW;
  preview.height = padH;
  preview.className = "memoryPreview";
  const previewSide = document.createElement("div");
  previewSide.className = "previewSide";
  const pill = gameTag("eye", "Memorize", "memorizePill");
  const big = document.createElement("div");
  big.className = "previewSeconds";
  big.textContent = seconds + "s";
  previewSide.append(pill, big);
  previewCard.append(preview, previewSide);
  const hidden = function () {
    const p = preview.getContext("2d");
    p.clearRect(0, 0, padW, padH);
    p.fillStyle = "rgba(120, 96, 216, 0.12)";
    p.font = "bold 220px system-ui, sans-serif";
    p.textAlign = "center";
    p.textBaseline = "middle";
    p.fillText("?", padW / 2, padH / 2);
  };
  hidden();
  // Similarity and your best
  const best = gameBests()["memory-best"];
  const stats = statCards(sideCard(side, "statsCard"), [
    ["target", "Similarity", "–", "memorySimilarity"],
    ["trophy", "Best", best !== undefined ? best + "%" : "–", "memoryBest"],
  ]);
  // The buttons
  const buttons = sideCard(side, "buttonsCard");
  const showButton = sideButton(buttons, "eye", "Show me", function () {
    this.disabled = true;
    drawShape(pad.guide, shape.lines(), "#26273d", 7, false);
    drawShape(preview, shape.lines(), "#26273d", 9, false);
    stepOne.classList.add("now");
    fill.style.transition = "width " + seconds + "s linear";
    requestAnimationFrame(() => (fill.style.width = "100%"));
    stops.push(
      countdown(seconds, screen.clock, function () {
        clearGuide(pad);
        hidden();
        big.textContent = "Go!";
        setIconLabel(pill, "pencil", "Draw now");
        stepOne.classList.remove("now");
        stepOne.classList.add("done");
        stepTwo.classList.add("now");
        screen.clock.textContent = "Now draw it!";
        pad.locked = false;
        checkButton.disabled = false;
      }),
    );
    const left = Date.now() + seconds * 1000;
    const tick = setInterval(function () {
      const n = Math.max(0, Math.ceil((left - Date.now()) / 1000));
      if (big.textContent !== "Go!") big.textContent = n + "s";
      if (n <= 0) clearInterval(tick);
    }, 200);
    stops.push(() => clearInterval(tick));
  }, true);
  showButton.id = "memoryShow";
  const checkButton = sideButton(buttons, "check", "Check my drawing", function () {
    checkButton.disabled = true;
    pad.locked = true;
    const result = scoreDrawing(shape.lines(), pad.strokes, 24, true);
    drawShape(pad.guide, shape.lines(), "rgba(47, 158, 68, 0.6)", 5, false);
    drawShape(preview, shape.lines(), "#2f9e44", 9, false);
    big.textContent = "";
    setIconLabel(pill, shape.icon, "It was: " + shape.name);
    stepTwo.classList.remove("now");
    stepTwo.classList.add("done");
    const score = document.createElement("div");
    buttons.insertBefore(score, buttons.firstChild);
    const { best } = showScore(score, result, "memory-best", null, null);
    sideText(score, "It was: " + shape.name, null, shape.icon);
    stats.querySelector("#memorySimilarity b").textContent = result.score + "%";
    stats.querySelector("#memoryBest b").textContent = best + "%";
  });
  checkButton.id = "memoryDone";
  checkButton.disabled = true;
  checkButton.classList.add("gameGo");
  sideButton(buttons, "rotate-ccw", "Show another", () => openMemoryDraw(level));
  sideButton(buttons, "bookmark", "Save to my drawings", () => saveGameDrawing(pad, "Memory Draw: " + shape.name));
}
function memoryStep(iconName, title, words) {
  const step = document.createElement("div");
  step.className = "memoryStep";
  const circle = document.createElement("span");
  circle.className = "stepCircle";
  circle.appendChild(iconElement(iconName));
  const text = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = title;
  const small = document.createElement("small");
  small.textContent = words;
  text.append(b, small);
  step.append(circle, text);
  return step;
}

// ===== Finish the Drawing =====
// A random squiggle appears. Turn it into something: a face, an animal,
// a car… There's no score: just fun (and you can save it)
function randomSquiggle() {
  const n = 4 + Math.floor(Math.random() * 3);
  const points = [];
  for (let i = 0; i < n; i++) points.push([180 + Math.random() * 440, 130 + Math.random() * 340]);
  const closed = Math.random() < 0.35;
  if (closed) points.push(points[0]);
  // A smooth curve through the middles of the points
  const line = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, ay] = i === 1 ? points[0] : [(points[i - 1][0] + points[i][0]) / 2, (points[i - 1][1] + points[i][1]) / 2];
    const [cx, cy] = points[i];
    const [bx, by] = i === points.length - 2 ? points[i + 1] : [(points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2];
    for (let k = 1; k <= 16; k++) {
      const t = k / 16;
      line.push([(1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by]);
    }
  }
  return line;
}
function openFinishDrawing() {
  const screen = gameScreen("Finish the Drawing", { about: "You get a random squiggle. Turn it into something!" });
  const pad = makePad(screen.left);
  padTools(pad, screen.left, null, null, { place: "top" });
  pad.guideInPicture = true;
  gameNow = { kind: "finish", pad, stop() {} };
  let name = "My squiggle";
  setGameSave(pad, () => "Squiggle: " + name);
  const side = screen.side;
  // What to do
  const intro = sideCard(side, "finishIntro");
  const tile = document.createElement("span");
  tile.className = "cardIcon big";
  tile.appendChild(iconElement("spline"));
  const title = document.createElement("h3");
  title.textContent = "Turn this random squiggle into something!";
  intro.append(tile, title);
  sideText(intro, "Use your imagination to finish the drawing. It can be anything: a face, an animal, a monster, a car…", "small");
  // How many you've finished
  const progress = document.createElement("div");
  progress.className = "finishProgress";
  intro.appendChild(progress);
  const showProgress = function () {
    const done = gameBests()["finish-best"] || 0;
    progress.textContent = "";
    const top = document.createElement("div");
    top.className = "progressTop";
    const b = document.createElement("b");
    b.textContent = "Progress";
    const count = document.createElement("small");
    count.innerHTML = "Finished: <b></b>";
    count.querySelector("b").textContent = String(done);
    top.append(b, count);
    const dots = document.createElement("div");
    dots.className = "progressDots";
    const filled = done % 13 || (done ? 13 : 0);
    for (let i = 0; i < 13; i++) {
      const dot = document.createElement("span");
      dot.className = "progressDot" + (i < filled ? " on" : "");
      if (i < filled) dot.appendChild(iconElement("check"));
      dots.appendChild(dot);
    }
    progress.append(top, dots);
  };
  showProgress();
  const row = document.createElement("div");
  row.className = "buttonPair";
  intro.appendChild(row);
  const fresh = function () {
    pad.clear();
    pad.locked = false;
    const squiggle = randomSquiggle();
    pad.squiggle = squiggle;
    clearGuide(pad);
    drawShape(pad.guide, [squiggle], "#26273d", 6, false);
    status.textContent = "Stuck? Try turning your head sideways.";
    saveButton.disabled = true;
    doneButton.disabled = false;
  };
  const newButton = sideButton(row, "rotate-ccw", "New squiggle", () => fresh());
  newButton.id = "finishNew";
  const doneButton = sideButton(row, "check", "I'm done", () => done(), true);
  doneButton.id = "finishDone";
  const saveButton = sideButton(intro, "image", "Save to my drawings", () => saveGameDrawing(pad, "Squiggle: " + name));
  saveButton.id = "finishSave";
  saveButton.classList.add("softButton");
  const status = sideText(intro, "", "small cardStatus");
  // Ideas
  const ideas = sideCard(side, "ideasCard");
  const ideasTitle = document.createElement("h3");
  ideasTitle.textContent = "Need inspiration?";
  ideas.appendChild(ideasTitle);
  sideText(ideas, "Squiggles other people turned into something:", "small");
  const pics = document.createElement("div");
  pics.className = "ideaPics";
  for (const id of ["whale", "dragon", "cloud"]) pics.appendChild(squiggleIdea(id));
  ideas.appendChild(pics);
  const done = async function () {
    if (pad.strokes.length === 0) {
      pad.say("Draw something first!");
      setTimeout(() => pad.say(""), 1200);
      return;
    }
    pad.locked = true;
    doneButton.disabled = true;
    const what = await askText("What did you draw?", { placeholder: "A grumpy cat", most: 40, yes: "OK", allowEmpty: true });
    if (gameNow === null || gameNow.pad !== pad) return; // (left the game)
    name = what || "My squiggle";
    keepBest("finish-best", (gameBests()["finish-best"] || 0) + 1); // (how many you've finished)
    showProgress();
    setIconLabel(status, "party-popper", "Lovely! \"" + name + "\". You've finished " + gameBests()["finish-best"] + (gameBests()["finish-best"] === 1 ? " squiggle." : " squiggles."));
    status.classList.add("bigPrompt");
    saveButton.disabled = false;
    saveButton.classList.add("gameGo");
  };
  fresh();
}
// Little drawings for "Need inspiration?" (a squiggle that became something)
const squiggleIdeas = {
  whale:
    '<path d="M18 58c6-20 34-26 52-16s30 8 40-6c2 12-4 22-14 26-8 4-26 8-44 6S16 66 18 58z" class="artLine"/>' +
    '<path d="M110 36l10-10M110 36l12 2" class="artLine"/><circle cx="40" cy="50" r="2" class="artFill"/>' +
    '<path d="M58 22c0-6 4-10 4-10s4 4 4 10M50 28c-2-4 0-8 0-8M74 28c2-4 0-8 0-8" class="artLine thin"/>',
  dragon:
    '<path d="M20 64c16-6 22-22 38-22s18 16 34 14 18-18 26-24" class="artLine"/>' +
    '<path d="M46 44l8-22 10 18M70 46l12-20 4 22" class="artLine thin"/><circle cx="114" cy="34" r="2" class="artFill"/>' +
    '<path d="M118 36l8 4-6 4" class="artLine thin"/>',
  cloud:
    '<path d="M34 62h66a14 14 0 0 0 0-28 20 20 0 0 0-38-6 16 16 0 0 0-28 10A12 12 0 0 0 34 62z" class="artLine"/>' +
    '<path d="M56 46a3 3 0 0 0 6 0M76 46a3 3 0 0 0 6 0M62 52c4 4 10 4 14 0" class="artLine thin"/>' +
    '<path d="M116 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" class="artFill"/>',
};
function squiggleIdea(id) {
  const holder = document.createElement("template");
  holder.innerHTML = '<div class="ideaPic"><svg class="gameArt" viewBox="0 0 140 84" aria-hidden="true">' + squiggleIdeas[id] + "</svg></div>";
  return holder.content.firstChild;
}

// ===== Draw & Guess (with friends) =====
// Played in a chat's game channel. Everyone takes turns to draw. The one
// drawing picks a secret word; the others type guesses. A right guess
// isn't shown to the others (it would give it away): it just says who
// got it. Points for guessing fast; the drawer gets points for each
// person who guesses.
const guessWords = (
  "apple banana cake cat dog fish bird horse cow pig sheep duck frog snake spider bee butterfly snail whale shark octopus crab " +
  "lion tiger elephant giraffe monkey zebra panda penguin owl rabbit mouse bear fox turtle dinosaur dragon unicorn robot ghost " +
  "pirate king queen princess wizard witch alien astronaut ninja clown chef doctor teacher farmer " +
  "house castle tent igloo bridge tower lighthouse church school shop hospital " +
  "car bus train plane boat rocket bicycle tractor helicopter submarine skateboard " +
  "sun moon star cloud rain snow rainbow lightning volcano mountain island beach river desert forest " +
  "tree flower cactus mushroom leaf pumpkin carrot pizza burger sandwich cookie donut icecream popcorn cheese egg " +
  "ball kite balloon present candle crown glasses hat shoe sock umbrella key clock phone computer guitar drum piano " +
  "camera book pencil scissors ladder hammer bucket chair bed lamp door window toothbrush"
).split(" ");
// Harder words: worth more points (medium x1.5, hard x2)
const guessWordsMedium = (
  "waterfall snowman scarecrow sandcastle skeleton mermaid vampire superhero detective firefighter " +
  "treasure compass telescope microscope backpack sunglasses headphones keyboard television fireworks " +
  "windmill campfire hammock fountain rollercoaster carousel trampoline aquarium spaceship parachute " +
  "jellyfish seahorse peacock flamingo hedgehog kangaroo squirrel caterpillar ladybug starfish"
).split(" ");
const guessWordsHard = (
  "gravity echo shadow reflection earthquake tornado eclipse avalanche magnet electricity " +
  "birthday homework vacation traffic sleepwalking hiccups sneeze yawn tickle nightmare " +
  "library museum airport stadium restaurant laboratory orchestra graveyard jungle canyon " +
  "invisible upside wifi password selfie recycling teamwork balance freedom"
).split(" ");
// Each word's category (shown to the guessers as a hint)
const guessCategories = {
  Animal: "cat dog fish bird horse cow pig sheep duck frog snake spider bee butterfly snail whale shark octopus crab lion tiger elephant giraffe monkey zebra panda penguin owl rabbit mouse bear fox turtle dinosaur dragon unicorn jellyfish seahorse peacock flamingo hedgehog kangaroo squirrel caterpillar ladybug starfish",
  Person: "robot ghost pirate king queen princess wizard witch alien astronaut ninja clown chef doctor teacher farmer skeleton mermaid vampire superhero detective firefighter scarecrow snowman",
  Place: "house castle tent igloo bridge tower lighthouse church school shop hospital library museum airport stadium restaurant laboratory graveyard jungle canyon windmill aquarium fountain sandcastle",
  Vehicle: "car bus train plane boat rocket bicycle tractor helicopter submarine skateboard spaceship parachute",
  Nature: "sun moon star cloud rain snow rainbow lightning volcano mountain island beach river desert forest tree flower cactus mushroom leaf waterfall earthquake tornado eclipse avalanche campfire",
  Food: "apple banana cake pumpkin carrot pizza burger sandwich cookie donut icecream popcorn cheese egg",
  Idea: "gravity echo shadow reflection magnet electricity birthday homework vacation traffic sleepwalking hiccups sneeze yawn tickle nightmare invisible upside wifi password selfie recycling teamwork balance freedom orchestra",
};
function wordCategory(word) {
  for (const [name, words] of Object.entries(guessCategories)) if (words.split(" ").includes(word)) return name;
  return "Thing";
}
const guessLevels = [
  { name: "Easy", words: guessWords, times: 1 },
  { name: "Medium", words: guessWordsMedium, times: 1.5 },
  { name: "Hard", words: guessWordsHard, times: 2 },
];
const guessTurnTime = 80;
const guessChances = 3; // wrong guesses allowed in each turn
const mostGuessRounds = 5;
// Up to 10 people in a game. (Everyone's drawing is sent to everyone else
// about 7 times a second: 10 players stays well inside the free plan's
// 100 live messages a second)
const mostGuessPlayers = 10;
let guess = null; // the Draw & Guess game you're in

function openGuessLobby() {
  openChatPicker("Draw & Guess", [
    "Pick one of your chats. Everyone in it who opens Draw & Guess and picks the same chat joins in.",
    "Take turns: the one drawing picks a secret word (Easy, Medium or Hard: harder words are worth more). Everyone else types guesses.",
    "You have " + guessChances + " guesses each turn, so think first! Guess fast for more points. Up to " + mostGuessRounds + " rounds: the most points wins.",
  ], joinGuessRoom);
}
// "Who do you want to play with?": pick one of your chats (games with friends)
function openChatPicker(gameName, howTo, join) {
  const screen = gameScreen(gameName);
  screen.left.classList.add("lobby");
  const side = screen.side;
  const left = screen.left;
  gameNow = { kind: "lobby", stop() {} };
  const title = document.createElement("h3");
  title.textContent = "Who do you want to play with?";
  left.appendChild(title);
  sideTitle(side, "How to play");
  for (const words of howTo) sideText(side, words, "small");
  const list = document.createElement("div");
  list.className = "guessChats";
  if (chats.length === 0) sideText(left, "You don't have any chats yet. Add a friend in the Chat app first.", "small");
  for (const chat of chats) {
    const b = document.createElement("button");
    b.className = "guessChat";
    b.appendChild(chatAvatar(chat, 40));
    const words = document.createElement("span");
    const name = document.createElement("b");
    name.textContent = chatTitle(chat);
    const who = document.createElement("small");
    who.textContent = chat.is_group ? chat.members.length + " people" : "1-to-1";
    words.append(name, who);
    b.appendChild(words);
    b.addEventListener("click", () => join(chat.id));
    list.appendChild(b);
  }
  left.appendChild(list);
  return screen;
}

function joinGuessRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const screen = gameScreen("Draw & Guess · " + chatTitle(chat));
  setGamesTitle("Draw & Guess");
  const roundChip = gameChip(screen, null, "", "roundChip");
  const playersChip = gameChip(screen, "users", "1 player", "playersChip");
  // The word banner above the board: the blanks (or your word), and its category
  const banner = document.createElement("div");
  banner.className = "guessBanner";
  banner.appendChild(iconElement("sparkle"));
  const wordLine = document.createElement("div");
  wordLine.className = "guessWord";
  wordLine.id = "guessWord";
  const category = document.createElement("span");
  category.className = "guessCategory";
  category.id = "guessCategory";
  banner.append(wordLine, category);
  screen.left.appendChild(banner);
  // The board, with the tools in a column beside it and the colours under it
  const stage = document.createElement("div");
  stage.className = "guessStage";
  const rail = document.createElement("div");
  rail.className = "padRail";
  const boardColumn = document.createElement("div");
  boardColumn.className = "guessBoard";
  stage.append(rail, boardColumn);
  screen.left.appendChild(stage);
  const pad = makePad(boardColumn);
  const tools = padTools(
    pad,
    boardColumn,
    () => guessSend({ t: "clear" }),
    () => guessSend({ t: "undo" }),
    { place: "rail", rail, onRedo: () => guessSend({ t: "redo" }) },
  );
  pad.locked = true;
  // Your guess (right under the board)
  const form = document.createElement("form");
  form.className = "guessForm";
  const input = document.createElement("input");
  input.id = "guessInput";
  input.placeholder = "Type your guess…";
  input.maxLength = 40;
  input.autocomplete = "off";
  const send = document.createElement("button");
  send.type = "submit";
  send.className = "gameGo";
  setIconLabel(send, null, "Guess");
  const chances = document.createElement("div");
  chances.className = "guessChances";
  chances.id = "guessChances";
  const inputBox = document.createElement("label");
  inputBox.className = "guessInputBox";
  inputBox.append(iconElement("message-circle"), input);
  form.append(inputBox, send, chances);
  screen.left.appendChild(form);
  // Beside: what's happening, the players, the chat, and the buttons
  const side = screen.side;
  side.classList.add("guessSide");
  const statusCard = sideCard(side, "guessStatusCard");
  statusCard.id = "guessStatus";
  const playersCard = sideCard(side, "guessPlayersCard");
  const playersTitle = document.createElement("div");
  playersTitle.className = "cardTitle";
  const playersCount = document.createElement("b");
  const playersNote = document.createElement("small");
  playersNote.textContent = "Score";
  playersTitle.append(playersCount, playersNote);
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "guessPlayers";
  playersCard.append(playersTitle, players);
  const chatCard = sideCard(side, "guessChatCard");
  const tabs = document.createElement("div");
  tabs.className = "cardTabs";
  const feed = document.createElement("div");
  feed.className = "guessFeed";
  feed.id = "guessFeed";
  const info = document.createElement("div");
  info.className = "guessInfo";
  info.id = "guessInfo";
  info.hidden = true;
  for (const [iconName, words, show] of [
    ["message-circle", "Chat", feed],
    ["bar-chart-3", "Round info", info],
  ]) {
    const tab = document.createElement("button");
    tab.type = "button";
    setIconLabel(tab, iconName, words);
    tab.classList.toggle("on", show === feed);
    tab.addEventListener("click", function () {
      for (const t of tabs.children) t.classList.toggle("on", t === tab);
      feed.hidden = show !== feed;
      info.hidden = show !== info;
      if (show === info) showGuessInfo();
    });
    tabs.appendChild(tab);
  }
  chatCard.append(tabs, feed, info);
  const controls = document.createElement("div");
  controls.className = "guessControls";
  side.appendChild(controls);

  guess = {
    chatId,
    chat,
    screen,
    pad,
    tools,
    rail,
    category,
    roundChip,
    playersChip,
    playersCount,
    statusCard,
    info,
    wordLine,
    players,
    feed,
    input,
    chances,
    controls,
    here: [], // who's in the room: [{ id, name }]
    game: null, // the game being played: { id, order, rounds, time, scores, turn }
    turn: null, // this turn: { n, drawer, len, hash, endsAt, hints, right: Set, word (the drawer's) }
    link: null,
    timers: [],
  };
  const me = guess;
  gameNow = {
    kind: "guess",
    withFriends: true, // (leaving asks first)
    stop() {
      if (guess === me) {
        clearGuessTimers();
        endGameInvite(me.chatId, "Draw & Guess"); // (you left: your invite stops)
        if (me.link) me.link.stop();
        guess = null;
      }
    },
  };
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    makeGuess(input.value);
    input.value = "";
  });
  try {
    const joinedAt = Date.now();
    me.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: joinedAt, kind: "guess" }, {
      news: onGuessNews,
      people: function (list) {
        if (guess !== me) return;
        // The first 10 to come are in. Anyone after that: it's full
        list = list.filter((p) => !p.kind || p.kind === "guess"); // (not people playing another game in this chat)
        const inOrder = list.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
        if (inOrder.findIndex((p) => p.id === currentUser.id) >= mostGuessPlayers) {
          gameIsFull(me);
          return;
        }
        me.here = inOrder.slice(0, mostGuessPlayers);
        showGuessPlayers();
        if (me.turn && !me.here.some((p) => p.id === me.turn.drawer)) drawerLeft();
      },
      status: function (status) {
        if (guess !== me) return;
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          guessSay("Can't join the game. (The server may need update 11: see docs/SETUP-ONLINE.md.)", "bad");
      },
    });
  } catch (problem) {
    guessSay(friendlyError(problem), "bad");
  }
  me.here = [{ id: currentUser.id, name: currentUser.displayName }];
  guessSay("You joined. Waiting for friends from " + chatTitle(chat) + "…");
  showGuessPlayers();
  showGuessLobbyControls();
  wordLine.textContent = "Waiting to start";
  pad.say("Waiting to start");
}

// More than 10 here, and you came last: leave (and say why)
function gameIsFull(me) {
  me.full = true;
  clearGuessTimers();
  if (me.link) me.link.stop();
  me.link = null;
  me.pad.locked = true;
  me.pad.say("This game is full");
  me.wordLine.textContent = "Full: " + mostGuessPlayers + " players at most";
  me.controls.textContent = "";
  guessSay("Sorry, this game already has " + mostGuessPlayers + " players. Try again when someone leaves.", "bad");
  const again = document.createElement("button");
  setIconLabel(again, "rotate-ccw", "Try again");
  again.addEventListener("click", () => joinGuessRoom(me.chatId));
  me.controls.appendChild(again);
}

// The drawing tools only show for the one drawing
function showGuessTools(g, on) {
  g.tools.style.visibility = on ? "" : "hidden";
  g.rail.style.visibility = on ? "" : "hidden";
}
function guessSend(payload) {
  if (!guess || !guess.link) return;
  payload.g = guess.game ? guess.game.id : null;
  guess.link.send(payload);
}
function clearGuessTimers() {
  if (!guess) return;
  for (const t of guess.timers) {
    clearTimeout(t);
    clearInterval(t);
  }
  guess.timers = [];
}
// A line in the chat. by = who said it (their picture, name and the time
// show); no by = Sunrise saying what's happening
function guessSay(text, kind, iconName, by) {
  if (!guess) return;
  const line = document.createElement("div");
  line.className = "feedLine " + (kind || "") + (by ? " said" : "");
  if (by) {
    line.appendChild(avatarElement(by, 26));
    const name = document.createElement("b");
    name.className = "feedName";
    name.textContent = nameInGame(by);
    const gap = document.createElement("span");
    gap.className = "feedGap";
    gap.textContent = ": ";
    const words = document.createElement("span");
    words.className = "feedWords";
    words.textContent = text;
    line.append(name, gap, words);
    if (kind === "good") {
      const badge = document.createElement("span");
      badge.className = "correctBadge";
      setIconLabel(badge, "circle-check", "Correct!");
      line.appendChild(badge);
    }
    const time = document.createElement("small");
    time.className = "feedTime";
    time.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    line.appendChild(time);
  } else setIconLabel(line, iconName, text);
  guess.feed.appendChild(line);
  guess.feed.scrollTop = guess.feed.scrollHeight;
}
// "Round info": the game so far
function showGuessInfo() {
  const g = guess;
  if (!g) return;
  g.info.textContent = "";
  const rows = g.game
    ? [
        ["Round", Math.min(g.game.rounds, Math.floor(((g.turn && g.turn.n) || 0) / g.game.order.length) + 1) + " of " + g.game.rounds],
        ["Turns", g.game.order.length * g.game.rounds + " (everyone draws once a round)"],
        ["This word", g.turn && g.turn.len ? (g.turn.times === 2 ? "Hard (×2 points)" : g.turn.times === 1.5 ? "Medium (×1.5 points)" : "Easy") : "–"],
      ]
    : [["Game", "Not started yet"]];
  rows.push(["Guesses", guessChances + " each turn"], ["Time", guessTurnTime + " seconds to draw"], ["Points", "Up to 150 for guessing fast (more for harder words). The drawer gets 25 for each right guess."]);
  for (const [name, value] of rows) {
    const row = document.createElement("div");
    row.className = "infoRow";
    const b = document.createElement("b");
    b.textContent = name;
    const span = document.createElement("span");
    span.textContent = value;
    row.append(b, span);
    g.info.appendChild(row);
  }
}
// The card at the top of the side: whose turn, and what to do
function showGuessStatus() {
  const g = guess;
  if (!g) return;
  const t = g.turn;
  const card = g.statusCard;
  card.textContent = "";
  let iconName = "users";
  let title = "Waiting for players";
  let words = "Invite the chat, then press Start. 2 to " + mostGuessPlayers + " players.";
  if (g.game && t) {
    if (t.drawer === currentUser.id) {
      iconName = "pencil";
      title = "It's your turn to draw!";
      words = t.word ? "Draw the word for the others to guess." : "Pick a word to draw.";
    } else if (t.right.has(currentUser.id)) {
      iconName = "circle-check";
      title = "You got it!";
      words = "Wait for the others to guess.";
    } else {
      iconName = "message-circle";
      title = "Guess the word!";
      words = nameInGame(t.drawer) + (t.len ? " is drawing. Type your guess under the board." : " is choosing a word…");
    }
  } else if (g.game === null && g.endedOnce) {
    iconName = "trophy";
    title = "Game over!";
    words = "Press Play again for another game.";
  }
  const icon = document.createElement("span");
  icon.className = "cardIcon";
  icon.appendChild(iconElement(iconName));
  const text = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = title;
  const small = document.createElement("small");
  small.textContent = words;
  text.append(b, small);
  card.append(icon, text);
  // The chips in the header
  const round = g.game && t ? Math.min(g.game.rounds, Math.floor(t.n / g.game.order.length) + 1) : 0;
  g.roundChip.textContent = round ? "Round " + round + " of " + g.game.rounds : "";
  g.roundChip.hidden = !round;
  const count = g.here.length;
  setIconLabel(g.playersChip, "users", count + (count === 1 ? " player" : " players"));
  g.playersCount.textContent = "Players (" + count + ")";
}
function nameInGame(id) {
  if (id === currentUser.id) return "You";
  const here = guess && guess.here.find((p) => p.id === id);
  return nameOf(id, here && here.name);
}

// The list of players: name, score, ✏️ drawing, ✅ guessed
function showGuessPlayers() {
  const g = guess;
  if (!g) return;
  g.players.textContent = "";
  const ids = new Set(g.here.map((p) => p.id));
  if (g.game) for (const id of Object.keys(g.game.scores)) ids.add(id);
  const list = [...ids].sort((a, b) => ((g.game && g.game.scores[b]) || 0) - ((g.game && g.game.scores[a]) || 0));
  for (const id of list) {
    const row = document.createElement("div");
    row.className = "guessPlayer";
    if (!g.here.some((p) => p.id === id)) row.classList.add("gone");
    row.appendChild(avatarElement(id, 30));
    const name = document.createElement("span");
    name.className = "guessName";
    name.textContent = nameInGame(id);
    const marks = document.createElement("span");
    marks.className = "marks";
    if (g.turn && g.turn.drawer === id) marks.append(iconElement("pencil")), (marks.title = "Drawing");
    else if (g.turn && g.turn.right.has(id)) marks.append(iconElement("circle-check")), (marks.title = "Guessed it");
    else if (g.turn && g.turn.out && g.turn.out.has(id)) marks.append(iconElement("circle-x")), (marks.title = "No guesses left");
    const points = document.createElement("b");
    points.textContent = g.game ? (g.game.scores[id] || 0) + " pts" : "";
    row.append(name, marks, points);
    g.players.appendChild(row);
  }
  showGuessStatus();
  showGuessCategory();
}

// Before a game: rounds, Invite, Start
function showGuessLobbyControls() {
  const g = guess;
  if (!g) return;
  g.controls.textContent = "";
  if (g.game) return;
  let rounds = 3;
  const row = document.createElement("div");
  row.className = "choiceRow";
  for (let n = 1; n <= mostGuessRounds; n++) {
    const b = document.createElement("button");
    b.textContent = String(n);
    b.title = n + (n === 1 ? " round" : " rounds");
    b.classList.toggle("on", n === rounds);
    b.addEventListener("click", function () {
      rounds = n;
      for (const x of row.children) x.classList.toggle("on", x === b);
    });
    row.appendChild(b);
  }
  const roundsLabel = document.createElement("small");
  roundsLabel.textContent = "Rounds:";
  g.controls.append(roundsLabel, row);
  const invite = document.createElement("button");
  setIconLabel(invite, "user-plus", "Invite friends");
  invite.addEventListener("click", async function () {
    invite.disabled = true;
    try {
      await sendGameInvite(g.chatId, "Draw & Guess"); // (invites.js)
      guessSay("Invite sent to " + chatTitle(g.chat) + ".");
    } catch (problem) {
      guessSay(friendlyError(problem), "bad");
      invite.disabled = false;
    }
  });
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "guessStart";
  setIconLabel(start, "play", "Start");
  start.addEventListener("click", function () {
    if (g.here.length < 2) {
      guessSay("You need at least 2 players. Invite the chat!", "bad");
      return;
    }
    const game = {
      id: "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      order: g.here.map((p) => p.id).sort(() => Math.random() - 0.5).slice(0, mostGuessPlayers),
      rounds,
      time: guessTurnTime,
      by: currentUser.id,
    };
    guess.game = null;
    guessSend({ t: "start", game });
    startGuessGame(game);
  });
  g.controls.append(invite, start);
}

function startGuessGame(game) {
  const g = guess;
  if (!g) return;
  clearGuessTimers();
  g.game = { ...game, scores: {} };
  for (const id of game.order) g.game.scores[id] = 0;
  g.turn = null;
  g.controls.textContent = "";
  guessSay(nameInGame(game.by) + " started a game: " + game.rounds + (game.rounds === 1 ? " round." : " rounds."), "big", "gamepad-2");
  beginTurn(0);
}

// Turn number n: whose turn is it? (skipping people who left)
function drawerOf(n) {
  const g = guess;
  const order = g.game.order;
  for (let k = n; k < order.length * g.game.rounds; k++) {
    const id = order[k % order.length];
    if (g.here.some((p) => p.id === id)) return { n: k, drawer: id };
  }
  return null; // (the game is over)
}
function beginTurn(n) {
  const g = guess;
  if (!g || !g.game) return;
  clearGuessTimers();
  const next = drawerOf(n);
  if (!next || g.here.length < 2) {
    if (next) guessSay("Not enough players left.", "bad");
    endGuessGame();
    return;
  }
  g.turn = { n: next.n, drawer: next.drawer, right: new Set(), out: new Set(), misses: 0, hints: {}, len: 0, hash: "", endsAt: 0, times: 1 };
  g.pad.clear();
  showChances();
  g.pad.locked = true;
  g.pad.onPoints = null;
  showGuessPlayers();
  const round = Math.floor(next.n / g.game.order.length) + 1;
  g.screen.clock.textContent = "";
  void round;
  if (next.drawer === currentUser.id) chooseWord();
  else {
    g.wordLine.textContent = nameInGame(next.drawer) + " is choosing a word…";
    g.pad.say(nameInGame(next.drawer) + " is choosing a word…");
    showGuessTools(g, false);
    // If they don't start within 25 seconds, skip them
    g.timers.push(
      setTimeout(function () {
        if (guess === g && g.turn && g.turn.n === next.n && !g.turn.len) {
          guessSay(nameInGame(next.drawer) + " didn't start. Skipping.", "bad");
          beginTurn(next.n + 1);
        }
      }, 25000),
    );
  }
}
// Your turn: pick one of 3 words
function chooseWord() {
  const g = guess;
  const picks = guessLevels.map((level) => ({ ...level, word: level.words[Math.floor(Math.random() * level.words.length)] }));
  g.pad.say("");
  g.wordLine.textContent = "Your turn! Pick a word to draw:";
  const row = document.createElement("div");
  row.className = "wordPicks";
  for (const pick of picks) {
    const b = document.createElement("button");
    b.className = "level" + pick.name;
    const word = document.createElement("b");
    word.textContent = pick.word;
    const level = document.createElement("small");
    level.textContent = pick.name + (pick.times > 1 ? " · ×" + pick.times + " points" : "");
    b.append(word, level);
    b.addEventListener("click", () => drawWord(pick.word, pick.times));
    row.appendChild(b);
  }
  g.pad.cover.textContent = "";
  g.pad.cover.appendChild(row);
  g.pad.cover.style.display = "flex";
  // (no choice in 15 seconds: the first one)
  g.timers.push(setTimeout(() => guess === g && !g.turn.word && drawWord(picks[0].word, 1), 15000));
}
async function wordHash(gameId, n, word) {
  const bytes = new TextEncoder().encode(gameId + ":" + n + ":" + cleanGuess(word));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}
function cleanGuess(text) {
  return String(text).toLowerCase().replace(/[^a-z]/g, "");
}
async function drawWord(word, times) {
  const g = guess;
  if (!g || !g.turn || g.turn.word) return;
  g.turn.word = word;
  g.turn.times = times || 1;
  clearGuessTimers();
  g.pad.say("");
  g.pad.locked = false;
  showGuessTools(g, true);
  g.pad.onPoints = function (stroke, points, isNew) {
    guessSend({ t: "ink", n: g.turn.n, s: stroke.id, c: stroke.c, w: stroke.w, p: points, fresh: isNew });
  };
  const hash = await wordHash(g.game.id, g.turn.n, word);
  const endsAt = Date.now() + g.game.time * 1000;
  Object.assign(g.turn, { len: word.length, hash, endsAt });
  g.turn.category = wordCategory(word);
  showGuessCategory();
  showGuessStatus();
  guessSend({ t: "word", n: g.turn.n, drawer: currentUser.id, len: word.length, hash, left: g.game.time, x: g.turn.times, cat: g.turn.category, game: guessGameSummary() });
  g.wordLine.textContent = "Draw: " + word.toUpperCase() + (g.turn.times > 1 ? "  (×" + g.turn.times + ")" : "");
  runTurnClock();
  // Halfway: give a letter away
  g.timers.push(
    setTimeout(function () {
      if (guess !== g || !g.turn || g.turn.word !== word) return;
      const i = Math.floor(Math.random() * word.length);
      g.turn.hints[i] = word[i];
      guessSend({ t: "hint", n: g.turn.n, i, ch: word[i] });
    }, (g.game.time * 1000) / 2),
  );
}
// (sent with each turn, so someone who joined late can follow along)
function guessGameSummary() {
  const g = guess.game;
  return { id: g.id, order: g.order, rounds: g.rounds, time: g.time, by: g.by, scores: g.scores };
}
function runTurnClock() {
  const g = guess;
  const turn = g.turn;
  const tick = function () {
    if (guess !== g || g.turn !== turn) return;
    const left = Math.max(0, Math.ceil((turn.endsAt - Date.now()) / 1000));
    setIconLabel(g.screen.clock, "timer", left + " s");
    g.screen.clock.classList.toggle("hurry", left <= 10);
    if (left <= 0 && turn.drawer === currentUser.id) revealWord("Time's up!");
  };
  tick();
  g.timers.push(setInterval(tick, 250));
}
// "Category: Animal" beside the word
function showGuessCategory() {
  const g = guess;
  if (!g) return;
  const t = g.turn;
  g.category.textContent = "";
  if (!t || !t.category || t.done) return;
  g.category.append(document.createTextNode("Category: "));
  const b = document.createElement("b");
  b.textContent = t.category;
  g.category.appendChild(b);
}
function showBlanks() {
  const g = guess;
  const t = g.turn;
  let blanks = "";
  for (let i = 0; i < t.len; i++) blanks += (t.hints[i] ? t.hints[i].toUpperCase() : "_") + " ";
  const gotIt = t.right.has(currentUser.id);
  const extra = t.times > 1 ? ", ×" + t.times + " points" : "";
  setIconLabel(g.wordLine, gotIt ? "circle-check" : null, (gotIt ? "You got it! " : "Guess: ") + blanks.trim() + "  (" + t.len + " letters" + extra + ")");
  showChances();
  showGuessStatus();
  showGuessCategory();
}
// Your guesses left this turn (shown as 3 dots under the guess box)
function showChances() {
  const g = guess;
  if (!g) return;
  const t = g.turn;
  const box = g.chances;
  box.textContent = "";
  g.input.placeholder = "Type your guess…";
  g.input.closest("form").classList.remove("noChances", "canGuess");
  if (!t || !t.len || t.done || t.drawer === currentUser.id) {
    if (t && t.drawer === currentUser.id) g.input.placeholder = "Chat (don't say the word!)";
    return;
  }
  if (t.right.has(currentUser.id)) {
    g.input.placeholder = "You got it! Chat while the others guess";
    return;
  }
  const left = guessChances - t.misses;
  if (left <= 0) {
    g.input.placeholder = "No guesses left: wait for the next word";
    g.input.closest("form").classList.add("noChances");
    box.textContent = "No guesses left this turn";
    return;
  }
  g.input.closest("form").classList.add("canGuess");
  for (let i = 0; i < guessChances; i++) {
    const dot = document.createElement("span");
    dot.className = "chanceDot" + (i < left ? " on" : "");
    box.appendChild(dot);
  }
  box.appendChild(document.createTextNode(left + (left === 1 ? " guess left" : " guesses left")));
}

// Your guess
async function makeGuess(text) {
  const g = guess;
  const words = String(text).trim().slice(0, 40);
  if (!g || !words) return;
  const t = g.turn;
  const canGuess =
    t && t.len && !t.done && t.drawer !== currentUser.id && !t.right.has(currentUser.id) && t.misses < guessChances && Date.now() < t.endsAt;
  if (canGuess && (await wordHash(g.game.id, t.n, words)) === t.hash) {
    const left = Math.max(0, Math.round((t.endsAt - Date.now()) / 1000));
    t.myWord = cleanGuess(words);
    guessSend({ t: "right", n: t.n, by: currentUser.id, left });
    onRight(currentUser.id, left);
    return;
  }
  // You already got it: don't tell the others the word
  if (t && t.myWord && !t.done && cleanGuess(words).includes(t.myWord)) {
    guessSay("Shh! Don't give the word away.", "bad");
    return;
  }
  // A wrong guess: one chance gone
  if (canGuess) {
    t.misses++;
    const out = t.misses >= guessChances;
    guessSend({ t: "say", n: t.n, by: currentUser.id, text: words, miss: true, out });
    guessSay(words, "miss", null, currentUser.id);
    if (out) {
      t.out.add(currentUser.id);
      guessSay("That was your last guess this turn.", "bad");
      showGuessPlayers();
    }
    showChances();
    return;
  }
  // The one drawing can chat, but not say the word
  if (t && t.word && !t.done && t.drawer === currentUser.id && cleanGuess(words).includes(cleanGuess(t.word))) {
    guessSay("Shh! Don't give the word away.", "bad");
    return;
  }
  // A wrong guess (or just chatting): everyone sees it
  guessSend({ t: "say", n: t ? t.n : -1, by: currentUser.id, text: words });
  guessSay(words, "", null, currentUser.id);
}
function onRight(by, left) {
  const g = guess;
  const t = g.turn;
  if (!t || t.right.has(by) || by === t.drawer) return;
  t.right.add(by);
  const times = t.times || 1;
  const points = Math.round((50 + (100 * Math.min(left, g.game.time)) / g.game.time) * times);
  g.game.scores[by] = (g.game.scores[by] || 0) + points;
  g.game.scores[t.drawer] = (g.game.scores[t.drawer] || 0) + Math.round(25 * times);
  guessSay("guessed it! (+" + points + ")", "good", null, by);
  if (by === currentUser.id) showBlanks();
  showGuessPlayers();
  checkTurnOver();
}
// The drawer ends the turn early when every guesser got it or has no guesses left
function checkTurnOver() {
  const g = guess;
  const t = g.turn;
  if (!t || t.done || t.drawer !== currentUser.id) return;
  const guessers = g.here.filter((p) => p.id !== t.drawer);
  if (guessers.length === 0 || !guessers.every((p) => t.right.has(p.id) || t.out.has(p.id))) return;
  revealWord(guessers.every((p) => t.right.has(p.id)) ? "Everyone got it!" : t.right.size ? "Everyone's done!" : "Nobody got it!");
}
// The drawer ends the turn and says the word
function revealWord(why) {
  const g = guess;
  const t = g.turn;
  if (!t || t.done) return;
  t.done = true;
  guessSend({ t: "reveal", n: t.n, word: t.word || "", why });
  showReveal(t.word || "", why);
}
function showReveal(word, why) {
  const g = guess;
  const t = g.turn;
  clearGuessTimers();
  t.done = true;
  g.pad.locked = true;
  g.pad.onPoints = null;
  showGuessTools(g, false);
  g.screen.clock.classList.remove("hurry");
  showChances();
  g.wordLine.textContent = word ? "The word was: " + word.toUpperCase() : "Turn over";
  g.pad.say((why ? why + " " : "") + (word ? "It was " + word.toUpperCase() + "!" : ""));
  guessSay((why ? why + " " : "") + (word ? "The word was " + word.toUpperCase() + "." : ""), "big");
  showGuessPlayers();
  const n = t.n;
  g.timers.push(setTimeout(() => guess === g && g.turn && g.turn.n === n && beginTurn(n + 1), 4000));
}
// The drawer left in the middle of their turn: move on
function drawerLeft() {
  const g = guess;
  if (!g.turn || g.turn.done) return;
  guessSay(nameInGame(g.turn.drawer) + " left.", "bad");
  showReveal("", "");
}
function endGuessGame() {
  const g = guess;
  g.endedOnce = true;
  const top = Math.max(...Object.values(g.game.scores));
  if (g.game.scores[currentUser.id] === top && top > 0) countGameWin(); // (My Games: your wins)
  if (g.game.scores[currentUser.id] !== undefined) recordGame("guess", g.game.scores[currentUser.id] === top && top > 0); // (your profile)
  endGameInvite(g.chatId, "Draw & Guess"); // (the invite's Join button stops, invites.js)
  clearGuessTimers();
  g.turn = null;
  g.pad.locked = true;
  showGuessTools(g, false);
  const ranked = Object.entries(g.game.scores).sort((a, b) => b[1] - a[1]);
  g.wordLine.textContent = "Game over!";
  g.screen.clock.textContent = "";
  g.chances.textContent = "";
  showGuessWinners(ranked);
  guessSay("Game over! " + ranked.map(([id, s], i) => i + 1 + ". " + nameInGame(id) + " " + s).join(", "), "big", "trophy");
  if (g.game.scores[currentUser.id] !== undefined) keepBest("guess-best", g.game.scores[currentUser.id]);
  showGuessPlayers();
  g.game = null;
  showGuessLobbyControls();
  const again = g.controls.querySelector("#guessStart");
  if (again) setIconLabel(again, "rotate-ccw", "Play again");
}

// The end: the winner (or winners, when it's a tie) and everyone's points
function showGuessWinners(ranked) {
  const g = guess;
  const cover = g.pad.cover;
  cover.textContent = "";
  cover.style.display = "flex";
  const card = document.createElement("div");
  card.className = "guessWinners";
  if (!ranked.length) {
    card.textContent = "Game over!";
    cover.appendChild(card);
    return;
  }
  const top = ranked[0][1];
  const winners = ranked.filter((r) => r[1] === top).map((r) => r[0]);
  const cup = document.createElement("div");
  cup.className = "winnerCup";
  cup.appendChild(iconElement("trophy"));
  const faces = document.createElement("div");
  faces.className = "winnerFaces";
  for (const id of winners) faces.appendChild(avatarElement(id, 64));
  const title = document.createElement("h3");
  title.textContent =
    winners.length > 1
      ? "It's a tie! " + winners.map(nameInGame).join(" & ")
      : winners[0] === currentUser.id
        ? "You win!"
        : nameInGame(winners[0]) + " wins!";
  const points = document.createElement("div");
  points.className = "winnerPoints";
  points.textContent = top + " points";
  const list = document.createElement("ol");
  list.className = "winnerList";
  for (const [id, score] of ranked) {
    const row = document.createElement("li");
    if (id === currentUser.id) row.className = "me";
    row.appendChild(avatarElement(id, 24));
    const name = document.createElement("span");
    name.className = "winnerName";
    name.textContent = nameInGame(id);
    const pts = document.createElement("b");
    pts.textContent = String(score);
    row.append(name, pts);
    list.appendChild(row);
  }
  card.append(cup, faces, title, points, list, rematchButton("guessStart"));
  cover.appendChild(card);
}
// Rematch, on a winner card: the same as the game's own Play again (it
// starts a new game for everyone still in the room, no invites needed)
function rematchButton(startId) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "rematchButton";
  setIconLabel(b, "rotate-ccw", "Rematch");
  b.title = "Play again with the same people";
  b.addEventListener("click", function () {
    const start = document.getElementById(startId);
    if (start && !start.disabled) start.click();
  });
  return b;
}

// News from the others
async function onGuessNews(news) {
  const g = guess;
  if (!g || !news || typeof news !== "object" || news.k) return; // (the other games' news has a k: it's for pass.js, stickman.js and battle.js)
  // Wrong guesses and chatting (also before a game starts)
  if (news.t === "say") {
    const by = String(news.by);
    const t = g.turn;
    const miss = news.miss && g.game && news.g === g.game.id && t && news.n === t.n;
    guessSay(String(news.text || "").slice(0, 40), miss ? "miss" : "", null, by);
    if (miss && news.out) {
      t.out.add(by);
      guessSay(nameInGame(by) + " has no guesses left.", "bad");
      showGuessPlayers();
      checkTurnOver();
    }
    return;
  }
  if (news.t === "start" && news.game && Array.isArray(news.game.order)) {
    startGuessGame({
      id: String(news.game.id),
      order: news.game.order.map(String).slice(0, mostGuessPlayers),
      rounds: Math.max(1, Math.min(mostGuessRounds, Number(news.game.rounds) || 1)),
      time: guessTurnTime,
      by: String(news.game.by),
    });
    return;
  }
  // A turn started (someone joined late: they catch up from here)
  if (news.t === "word") {
    if (!g.game && news.game) {
      g.game = { id: String(news.game.id), order: (news.game.order || []).map(String), rounds: Math.max(1, Math.min(mostGuessRounds, Number(news.game.rounds) || 1)), time: guessTurnTime, by: String(news.game.by), scores: { ...(news.game.scores || {}) } };
      g.controls.textContent = "";
    }
    if (!g.game || news.g !== g.game.id) return;
    if (!g.turn || g.turn.n !== news.n) {
      clearGuessTimers();
      g.turn = { n: Number(news.n), drawer: String(news.drawer), right: new Set(), out: new Set(), misses: 0, hints: {} };
      g.pad.clear();
    }
    Object.assign(g.turn, {
      len: Math.min(30, Number(news.len) || 0),
      hash: String(news.hash || ""),
      endsAt: Date.now() + Math.min(guessTurnTime, Number(news.left) || guessTurnTime) * 1000,
      times: [1, 1.5, 2].includes(Number(news.x)) ? Number(news.x) : 1,
      category: Object.prototype.hasOwnProperty.call(guessCategories, news.cat) || news.cat === "Thing" ? news.cat : "",
    });
    g.pad.say("");
    showGuessTools(g, false);
    showBlanks();
    showGuessPlayers();
    runTurnClock();
    if (!touchScreen) g.input.focus();
    return;
  }
  if (!g.game || news.g !== g.game.id || !g.turn) return;
  const t = g.turn;
  if (news.n !== undefined && news.n !== t.n) return;
  if (news.t === "ink" && Array.isArray(news.p)) {
    const points = news.p.filter((pt) => Array.isArray(pt) && pt.length === 2).map(([x, y]) => [Number(x) || 0, Number(y) || 0]).slice(0, 2000);
    const colour = padColours.includes(news.c) ? news.c : "#26273d";
    g.pad.addRemote(String(news.s), colour, Math.max(1, Math.min(30, Number(news.w) || 6)), points, Boolean(news.fresh));
  } else if (news.t === "clear") {
    g.pad.clear();
  } else if (news.t === "redo") {
    g.pad.redo();
  } else if (news.t === "undo") {
    g.pad.undo();
  } else if (news.t === "hint") {
    if (Number(news.i) >= 0 && Number(news.i) < t.len) t.hints[Number(news.i)] = String(news.ch).slice(0, 1);
    if (t.drawer !== currentUser.id) showBlanks();
  } else if (news.t === "right") {
    onRight(String(news.by), Number(news.left) || 0);
  } else if (news.t === "reveal") {
    if (t.drawer === currentUser.id) return;
    showReveal(cleanGuess(news.word).slice(0, 30), String(news.why || "").slice(0, 40));
  }
}
