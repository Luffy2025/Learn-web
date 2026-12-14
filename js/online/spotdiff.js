// Spot the Difference (with friends, live, in one of your chats)
//
// One player is the artist: they draw a picture (60 seconds), then change
// a few things in it (40 seconds: add something, rub something out). The
// others see the two pictures side by side and tap the differences, as
// fast as they can (60 seconds). The most found (then the fastest) wins.
// Play again: the next person is the artist.
//
// It uses the chat's game channel like the other games with friends
// (k: "spot", so the games never mix). Sunrise finds the differences by
// comparing the two pictures (where enough of the colours changed).

const spotDrawTime = 60;
const spotChangeTime = 40;
const spotFindTime = 60;
const mostSpotPlayers = 8;
let spot = null; // the room you're in (or null)

function openSpotLobby() {
  openChatPicker("Spot the Difference", [
    "Pick one of your chats. Everyone in it who opens Spot the Difference and picks the same chat joins in.",
    "The artist draws a picture, then changes a few things in it.",
    "Everyone else taps the differences, as fast as they can. The most found wins!",
  ], joinSpotRoom);
}

function joinSpotRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const screen = gameScreen("Spot the Difference · " + chatTitle(chat));
  setGamesTitle("Spot the Difference");
  const playersChip = gameChip(screen, "users", "1 player", "playersChip");
  const banner = document.createElement("div");
  banner.className = "guessBanner";
  banner.appendChild(iconElement("search"));
  const wordLine = document.createElement("div");
  wordLine.className = "guessWord";
  wordLine.id = "spotWord";
  banner.appendChild(wordLine);
  screen.left.appendChild(banner);
  // The board (the artist's), and where the two pictures go
  const stage = document.createElement("div");
  stage.className = "guessStage";
  const rail = document.createElement("div");
  rail.className = "padRail";
  const boardColumn = document.createElement("div");
  boardColumn.className = "guessBoard";
  stage.append(rail, boardColumn);
  const pair = document.createElement("div");
  pair.className = "spotPair";
  pair.id = "spotPair";
  pair.hidden = true;
  screen.left.append(stage, pair);
  const pad = makePad(boardColumn);
  const tools = padTools(pad, boardColumn, () => {}, () => {}, { place: "rail", rail });
  pad.locked = true;
  const side = screen.side;
  side.classList.add("guessSide");
  const statusCard = sideCard(side, "guessStatusCard");
  statusCard.id = "spotStatus";
  const playersCard = sideCard(side, "guessPlayersCard");
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "spotPlayers";
  playersCard.appendChild(players);
  const controls = document.createElement("div");
  controls.className = "guessControls";
  side.appendChild(controls);
  spot = { chatId, chat, screen, pad, tools, rail, stage, pair, wordLine, statusCard, playersChip, players, controls, here: [], round: null, lastArtist: null, timers: [], link: null };
  const me = spot;
  gameNow = {
    kind: "spot",
    withFriends: true,
    stop() {
      if (spot === me) {
        clearSpotTimers();
        endGameInvite(me.chatId, "Spot the Difference");
        if (me.link) me.link.stop();
        spot = null;
      }
    },
  };
  try {
    me.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "spot" }, {
      news: onSpotNews,
      people: function (list) {
        if (spot !== me) return;
        me.here = list.filter((p) => p.kind === "spot").sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
        showSpotPlayers();
      },
      status: function (status) {
        if (spot === me && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) spotSays("Can't join the game. (The server may need update 11: see docs/SETUP-ONLINE.md.)", "triangle-alert");
      },
    });
  } catch (problem) {
    spotSays(friendlyError(problem), "triangle-alert");
  }
  me.here = [{ id: currentUser.id, name: currentUser.displayName }];
  showSpotPlayers();
  showSpotLobby();
}

function clearSpotTimers() {
  if (!spot) return;
  for (const t of spot.timers) {
    clearTimeout(t);
    clearInterval(t);
  }
  spot.timers = [];
}
function spotSend(payload) {
  if (!spot || !spot.link) return;
  payload.k = "spot";
  spot.link.send(payload);
}
function spotSays(words, iconName) {
  if (spot) setIconLabel(spot.statusCard, iconName || "info", words);
}
function spotName(id) {
  if (id === currentUser.id) return "You";
  const here = spot && spot.here.find((p) => p.id === id);
  return nameOf(id, here ? here.name : "Someone");
}
function showSpotPlayers() {
  const s = spot;
  if (!s) return;
  const n = s.here.length;
  setIconLabel(s.playersChip, "users", n === 1 ? "1 player" : n + " players");
  s.players.textContent = "";
  for (const p of s.here) {
    const row = document.createElement("div");
    row.className = "guessPlayer" + (p.id === currentUser.id ? " me" : "");
    row.appendChild(avatarElement(p.id, 28));
    const name = document.createElement("span");
    name.className = "guessPlayerName";
    name.textContent = spotName(p.id) + (s.round && s.round.artist === p.id ? " (artist)" : "");
    const score = document.createElement("b");
    const r = s.round;
    if (r && r.found && r.found[p.id] !== undefined) score.textContent = r.found[p.id].n + " found";
    row.append(name, score);
    s.players.appendChild(row);
  }
}
function showSpotLobby() {
  const s = spot;
  if (!s) return;
  s.controls.textContent = "";
  const invite = document.createElement("button");
  setIconLabel(invite, "user-plus", "Invite friends");
  invite.addEventListener("click", async function () {
    invite.disabled = true;
    try {
      await sendGameInvite(s.chatId, "Spot the Difference"); // (invites.js)
      spotSays("Invite sent to " + chatTitle(s.chat) + ".", "send");
    } catch (problem) {
      spotSays(friendlyError(problem), "triangle-alert");
      invite.disabled = false;
    }
  });
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "spotStart";
  setIconLabel(start, s.round ? "rotate-ccw" : "play", s.round ? "Play again" : "Start");
  start.addEventListener("click", function () {
    if (s.here.length < 2) {
      spotSays("You need at least 2 players. Invite the chat!", "users");
      return;
    }
    // (the artist: the next one after last time's)
    const ids = s.here.map((p) => p.id).slice(0, mostSpotPlayers);
    const after = s.lastArtist ? ids.indexOf(s.lastArtist) : -1;
    const round = { id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), artist: ids[(after + 1) % ids.length], players: ids };
    spotSend({ t: "start", round });
    beginSpotRound(round);
  });
  s.controls.append(invite, start);
  if (!s.round) {
    s.wordLine.textContent = "Waiting to start";
    s.pad.say("Waiting to start");
    spotSays("Waiting for friends from " + chatTitle(s.chat) + "… Press Start when everyone's here.", "hourglass");
  }
}

// ----- The artist draws, then changes it -----
function beginSpotRound(round) {
  const s = spot;
  if (!s) return;
  clearSpotTimers();
  s.round = { ...round, phase: "draw", found: {}, before: null, after: null, regions: [] };
  s.lastArtist = round.artist;
  s.controls.textContent = "";
  s.stage.hidden = false;
  s.pair.hidden = true;
  s.pad.clear();
  const artist = round.artist === currentUser.id;
  s.pad.locked = !artist;
  s.tools.style.visibility = artist ? "" : "hidden";
  s.rail.style.visibility = artist ? "" : "hidden";
  s.pad.say(artist ? "" : spotName(round.artist) + " is drawing…", artist ? null : "pencil");
  s.wordLine.textContent = artist ? "Draw a picture!" : spotName(round.artist) + " is drawing a picture";
  spotSays(artist ? "You're the artist: draw a picture with lots of things in it. Then you'll change a few of them." : "Get ready: next, find what " + spotName(round.artist) + " changes!", "pencil");
  showSpotPlayers();
  if (artist) spotPhaseButton("Done drawing", spotDrawTime, finishSpotDrawing);
}
// The artist's Done button, and their clock
function spotPhaseButton(words, seconds, done) {
  const s = spot;
  s.controls.textContent = "";
  const b = document.createElement("button");
  b.className = "gameGo";
  b.id = "spotDone";
  setIconLabel(b, "check", words);
  b.addEventListener("click", done);
  s.controls.appendChild(b);
  const ends = Date.now() + seconds * 1000;
  const tick = () => (s.screen.clock.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + "s");
  tick();
  s.timers.push(setInterval(tick, 250), setTimeout(done, seconds * 1000));
}
function finishSpotDrawing() {
  const s = spot;
  if (!s || !s.round || s.round.phase !== "draw" || s.round.artist !== currentUser.id) return;
  if (!s.pad.strokes.length) {
    spotSays("Draw something first!", "pencil");
    clearSpotTimers();
    spotPhaseButton("Done drawing", 20, finishSpotDrawing); // (a little more time)
    return;
  }
  clearSpotTimers();
  s.round.phase = "change";
  s.round.before = s.pad.picture();
  s.wordLine.textContent = "Now change a few things!";
  spotSays("Add something, rub something out, change a colour… 3 to 5 changes is good. Small ones are harder to find!", "wand-sparkles");
  spotSend({ t: "changing", id: s.round.id });
  spotPhaseButton("Done changing", spotChangeTime, finishSpotChanging);
}
function finishSpotChanging() {
  const s = spot;
  if (!s || !s.round || s.round.phase !== "change") return;
  const after = s.pad.picture();
  const regions = spotDifferences(s.round.before, after);
  if (!regions.length) {
    spotSays("Change at least one thing first!", "wand-sparkles");
    clearSpotTimers();
    spotPhaseButton("Done changing", 15, finishSpotChanging); // (a little more time)
    return;
  }
  clearSpotTimers();
  const round = s.round;
  round.before = spotSmall(round.before);
  round.after = spotSmall(after);
  round.regions = regions;
  spotSend({ t: "pictures", id: round.id, before: round.before, after: round.after, regions });
  beginSpotFind();
}
function spotSmall(canvas) {
  const small = document.createElement("canvas");
  small.width = 400;
  small.height = 300;
  small.getContext("2d").drawImage(canvas, 0, 0, 400, 300);
  for (const q of [0.75, 0.55, 0.4]) {
    let data = small.toDataURL("image/webp", q);
    if (!data.startsWith("data:image/webp")) data = small.toDataURL("image/jpeg", q);
    if (data.length < 60000) return data;
  }
  return small.toDataURL("image/jpeg", 0.25);
}
// Where two pictures differ: boxes (0 to 1 across and down), at most 8,
// biggest first. Compared at 100 × 75, so tiny specks don't count
function spotDifferences(a, b) {
  const W = 100, H = 75;
  const read = (pic) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const p = c.getContext("2d", { willReadFrequently: true });
    p.drawImage(pic, 0, 0, W, H);
    return p.getImageData(0, 0, W, H).data;
  };
  const da = read(a), db = read(b);
  let diff = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const d = Math.abs(da[i * 4] - db[i * 4]) + Math.abs(da[i * 4 + 1] - db[i * 4 + 1]) + Math.abs(da[i * 4 + 2] - db[i * 4 + 2]);
    if (d > 60) diff[i] = 1;
  }
  // (joined up: changes close together are one difference)
  const grown = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!diff[y * W + x]) continue;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && xx < W && yy >= 0 && yy < H) grown[yy * W + xx] = 1;
        }
    }
  const seen = new Uint8Array(W * H);
  const boxes = [];
  for (let i = 0; i < W * H; i++) {
    if (!grown[i] || seen[i]) continue;
    let size = 0, minX = W, minY = H, maxX = 0, maxY = 0;
    const todo = [i];
    seen[i] = 1;
    while (todo.length) {
      const j = todo.pop();
      const x = j % W, y = (j - x) / W;
      size++;
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      for (const k of [j - 1, j + 1, j - W, j + W]) {
        if (k < 0 || k >= W * H || seen[k] || !grown[k]) continue;
        if ((k === j - 1 && x === 0) || (k === j + 1 && x === W - 1)) continue;
        seen[k] = 1;
        todo.push(k);
      }
    }
    if (size >= 12) boxes.push({ x: minX / W, y: minY / H, w: (maxX - minX + 1) / W, h: (maxY - minY + 1) / H, size });
  }
  return boxes.sort((p, q) => q.size - p.size).slice(0, 8).map(({ x, y, w, h }) => ({ x: +x.toFixed(3), y: +y.toFixed(3), w: +w.toFixed(3), h: +h.toFixed(3) }));
}

// ----- Everyone else finds them -----
function beginSpotFind() {
  const s = spot;
  const r = s.round;
  r.phase = "find";
  r.started = Date.now();
  r.mine = new Set(); // (the ones you've found)
  s.stage.hidden = true;
  s.pair.hidden = false;
  s.pair.textContent = "";
  const finding = r.artist !== currentUser.id && r.players.includes(currentUser.id);
  for (const [which, src] of [["Before", r.before], ["After", r.after]]) {
    const box = document.createElement("figure");
    box.className = "spotPicture";
    box.dataset.which = which;
    const img = document.createElement("img");
    img.src = src;
    img.alt = which === "Before" ? "The first picture" : "The changed picture";
    img.draggable = false;
    const marks = document.createElement("div");
    marks.className = "spotMarks";
    const caption = document.createElement("figcaption");
    caption.textContent = which === "Before" ? "Before" : "After: tap what's different";
    box.append(img, marks, caption);
    if (finding) box.addEventListener("click", (event) => spotTap(event, box));
    s.pair.appendChild(box);
  }
  s.wordLine.textContent = finding ? "Find " + r.regions.length + (r.regions.length === 1 ? " difference!" : " differences!") : r.artist === currentUser.id ? "They're looking for your " + r.regions.length + " changes" : "Watching this round";
  spotSays(finding ? "Tap the differences, on either picture. A wrong tap costs 2 seconds of waiting!" : "Everyone's looking…", "search");
  showSpotPlayers();
  showSpotMarks();
  const ends = Date.now() + spotFindTime * 1000;
  const tick = () => (s.screen.clock.textContent = Math.max(0, Math.ceil((ends - Date.now()) / 1000)) + "s");
  tick();
  s.timers.push(setInterval(tick, 250), setTimeout(endSpotRound, spotFindTime * 1000));
}
function spotTap(event, box) {
  const s = spot;
  const r = s && s.round;
  if (!r || r.phase !== "find" || (r.waitUntil && Date.now() < r.waitUntil)) return;
  const rect = box.querySelector("img").getBoundingClientRect();
  const x = (event.clientX - rect.left) / rect.width;
  const y = (event.clientY - rect.top) / rect.height;
  const pad = 0.04;
  const hit = r.regions.findIndex((g, i) => !r.mine.has(i) && x >= g.x - pad && x <= g.x + g.w + pad && y >= g.y - pad && y <= g.y + g.h + pad);
  if (hit < 0) {
    r.waitUntil = Date.now() + 2000;
    spotSays("Not there! Wait a moment…", "x");
    s.pair.classList.add("spotWrong");
    s.timers.push(setTimeout(() => s.pair.classList.remove("spotWrong"), 2000));
    return;
  }
  r.mine.add(hit);
  const n = r.mine.size;
  r.found[currentUser.id] = { n, at: Date.now() - r.started };
  spotSend({ t: "found", id: r.id, from: currentUser.id, n, at: Date.now() - r.started });
  spotSays(n === r.regions.length ? "You found them all!" : "Found one! " + (r.regions.length - n) + " to go.", "circle-check");
  showSpotMarks();
  showSpotPlayers();
  checkSpotDone();
}
// Circles round the ones you've found (and all of them, at the end)
function showSpotMarks() {
  const s = spot;
  const r = s.round;
  for (const marks of s.pair.querySelectorAll(".spotMarks")) {
    marks.textContent = "";
    r.regions.forEach(function (g, i) {
      const mine = r.mine && r.mine.has(i);
      if (!mine && r.phase !== "done" && r.artist !== currentUser.id) return;
      const ring = document.createElement("span");
      ring.className = "spotRing" + (mine ? " found" : "");
      ring.style.left = (g.x - 0.02) * 100 + "%"; // (where it is: from the two pictures)
      ring.style.top = (g.y - 0.02) * 100 + "%";
      ring.style.width = (g.w + 0.04) * 100 + "%";
      ring.style.height = (g.h + 0.04) * 100 + "%";
      marks.appendChild(ring);
    });
  }
}
// Everyone who's finding has found them all? Then it's over
function checkSpotDone() {
  const s = spot;
  const r = s && s.round;
  if (!r || r.phase !== "find") return;
  const finders = r.players.filter((id) => id !== r.artist && s.here.some((p) => p.id === id));
  if (finders.length && finders.every((id) => r.found[id] && r.found[id].n >= r.regions.length)) endSpotRound();
}
function endSpotRound() {
  const s = spot;
  if (!s || !s.round || s.round.phase !== "find") return;
  const r = s.round;
  r.phase = "done";
  clearSpotTimers();
  s.screen.clock.textContent = "";
  showSpotMarks();
  const ranked = r.players
    .filter((id) => id !== r.artist)
    .map((id) => ({ id, n: (r.found[id] && r.found[id].n) || 0, at: (r.found[id] && r.found[id].at) || Infinity }))
    .sort((a, b) => b.n - a.n || a.at - b.at);
  const top = ranked[0];
  const winner = top && top.n > 0 ? top.id : null;
  if (r.artist !== currentUser.id && r.players.includes(currentUser.id)) {
    const won = winner === currentUser.id;
    recordGame("spot", won); // (games.js)
    if (won) {
      countGameWin();
      keepBest("spot-best", (gameBests()["spot-best"] || 0) + 1);
    }
  }
  endGameInvite(s.chatId, "Spot the Difference");
  s.wordLine.textContent = winner ? (winner === currentUser.id ? "You win!" : spotName(winner) + " wins!") : "Nobody found any!";
  spotSays(
    ranked.map((p, i) => i + 1 + ". " + spotName(p.id) + ": " + p.n + " of " + r.regions.length + (p.at < Infinity ? " (" + Math.round(p.at / 1000) + "s)" : "")).join("  ") || "Nobody was finding.",
    "trophy",
  );
  showSpotPlayers();
  showSpotLobby();
}

// ----- News from the others -----
function onSpotNews(news) {
  const s = spot;
  if (!s || !news || typeof news !== "object" || news.k !== "spot") return;
  if (news.t === "start" && news.round && Array.isArray(news.round.players)) {
    beginSpotRound({ id: String(news.round.id).slice(0, 40), artist: String(news.round.artist), players: news.round.players.map(String).slice(0, mostSpotPlayers) });
    return;
  }
  const r = s.round;
  if (!r || news.id !== r.id) return;
  if (news.t === "changing" && r.artist !== currentUser.id) {
    s.pad.say(spotName(r.artist) + " is changing a few things…", "wand-sparkles");
    s.wordLine.textContent = spotName(r.artist) + " is changing things";
  } else if (news.t === "pictures" && r.phase !== "find" && r.phase !== "done") {
    const ok = (p) => typeof p === "string" && /^data:image\/(webp|jpeg|png);base64,/.test(p) && p.length < 80000;
    if (!ok(news.before) || !ok(news.after) || !Array.isArray(news.regions)) return;
    r.before = news.before;
    r.after = news.after;
    r.regions = news.regions.slice(0, 8).map((g) => ({ x: Number(g.x) || 0, y: Number(g.y) || 0, w: Number(g.w) || 0, h: Number(g.h) || 0 }));
    beginSpotFind();
  } else if (news.t === "found") {
    const from = String(news.from);
    if (!r.players.includes(from) || from === r.artist) return;
    r.found[from] = { n: Math.min(r.regions.length, Number(news.n) || 0), at: Number(news.at) || 0 };
    showSpotPlayers();
    checkSpotDone();
  }
}
