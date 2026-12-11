// Pass the Picture (with friends, live, in one of your chats)
//
// Everyone writes something funny. Then it's passed on: the next person
// draws it, the next one writes what they think the drawing is, the next
// draws that… At the end you see how each one changed along the way.
//
// It uses the chat's game channel (like Draw & Guess). Every message has
// k: "pass", so the two games never mix. The one who pressed Start is the
// "host": they move everyone on to the next step (if they leave, the next
// player in the order takes over).
//
// Messages:
//   { t: "start", game }                 a new game (id, order, by)
//   { t: "entry", r, chain, by, text }   someone's writing (or guess)
//   { t: "entry", r, chain, by, ink }    someone's drawing (its lines)
//   { t: "next", r, missing: [chain…] }  the host: on to step r
//
// Two looks:
//   - 3 or more players (and the waiting room before Start): the "new look",
//     with a big banner, a row of cards for each step of a chain
//     (Write → Draw → Guess → …) and a timeline in the side panel.
//   - Just 2 players (1 on 1): the "old look", exactly like it always was.
//   The styles for the new look are in css/pass.css.

const passTimes = { write: 45, draw: 90 }; // seconds for each step
const mostPassPlayers = 8;
const mostPassPoints = 6000; // (a drawing's lines are sent whole: keep them a sensible size)
let pass = null; // the game you're in

function openPassLobby() {
  openChatPicker("Pass the Picture", [
    "Pick one of your chats. Everyone in it who opens Pass the Picture and picks the same chat joins in (2 to 8 players).",
    "Just 2 of you? Sunrise picks a secret thing for each of you to draw, then you guess each other's.",
    "Everyone writes something. It's passed on: the next one draws it, the next one guesses what the drawing is, and so on.",
    "At the end, see how each one changed!",
  ], joinPassRoom);
}

function joinPassRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const screen = gameScreen("Pass the Picture · " + chatTitle(chat));
  screen.left.classList.add("passLeft");
  const side = screen.side;
  side.classList.add("guessSide", "passSide");
  // "Players (N)" and the timeline are only shown in the new look (css/pass.css hides them in the old one)
  const playersHead = document.createElement("h3");
  playersHead.className = "passSideHead";
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "passPlayers";
  const timeline = document.createElement("div");
  timeline.className = "passTimelineBox";
  timeline.id = "passTimeline";
  const controls = document.createElement("div");
  controls.className = "guessControls";
  const feed = document.createElement("div");
  feed.className = "guessFeed";
  feed.id = "passFeed";
  side.append(playersHead, players, timeline, controls, feed);
  pass = {
    chatId,
    chat,
    screen,
    playersHead,
    players,
    timeline,
    controls,
    feed,
    here: [], // [{ id, name }]
    game: null, // { id, order, by, steps, entries: { "r/chain": entry } }
    step: -1, // the step you're on
    done: {}, // steps you've handed in: { r: true }
    pad: null,
    link: null,
    timers: [],
    pairGame: false, // true: a 1-on-1 game (just 2 players), shown in the old look
    album: null, // at the end (new look): { game, chain } (the chain you're looking at)
    note: null, // the words under the cards (new look): { big, small }
    waiting: -1, // the step you've handed in and are waiting on (new look)
  };
  passSetLook(pass);
  const me = pass;
  gameNow = {
    kind: "pass",
    withFriends: true, // (leaving asks first: games.js)
    stop() {
      if (pass === me) {
        clearPassTimers();
        endGameInvite(me.chatId, "Pass the Picture"); // (you left: your invite stops)
        if (me.link) me.link.stop();
        pass = null;
      }
    },
  };
  try {
    me.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "pass" }, {
      news: onPassNews,
      people: function (list) {
        if (pass !== me) return;
        list = list.filter((p) => p.kind === "pass");
        const inOrder = list.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
        me.here = inOrder.slice(0, mostPassPlayers);
        if (!me.here.some((p) => p.id === currentUser.id)) me.here.push({ id: currentUser.id, name: currentUser.displayName });
        showPassPlayers();
        passCheckStep(); // (someone left: maybe everyone else is done)
      },
      status: function (status) {
        if (pass !== me) return;
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          passSay("Can't join the game. (The server may need update 11: see docs/SETUP-ONLINE.md.)", "bad");
      },
    });
  } catch (problem) {
    passSay(friendlyError(problem), "bad");
  }
  me.here = [{ id: currentUser.id, name: currentUser.displayName }];
  passSay("You joined. Waiting for friends from " + chatTitle(chat) + "…");
  showPassPlayers();
  showPassLobby();
}

function passSend(payload) {
  if (!pass || !pass.link) return;
  payload.k = "pass";
  payload.g = pass.game ? pass.game.id : null;
  pass.link.send(payload);
}
// Send something for a game that has just ended (p.game is already gone)
function passSendFor(gameId, payload) {
  if (!pass || !pass.link) return;
  pass.link.send({ k: "pass", g: gameId, t: payload.t, r: payload.r, missing: payload.missing });
}
function clearPassTimers() {
  if (!pass) return;
  for (const t of pass.timers) {
    if (typeof t === "function") t(); // (a countdown's stop)
    else {
      clearTimeout(t);
      clearInterval(t);
    }
  }
  pass.timers = [];
}
function passSay(text, kind, iconName) {
  if (!pass) return;
  const line = document.createElement("div");
  line.className = "feedLine " + (kind || "");
  setIconLabel(line, iconName, text);
  pass.feed.appendChild(line);
  pass.feed.scrollTop = pass.feed.scrollHeight;
}
function nameInPass(id) {
  if (id === "sunrise") return "Sunrise";
  if (currentUser && id === currentUser.id) return "You";
  const here = pass && pass.here.find((p) => p.id === id);
  return nameOf(id, here && here.name);
}
function showPassPlayers() {
  const p = pass;
  if (!p) return;
  p.players.textContent = "";
  const ids = p.game ? p.game.order : p.here.map((x) => x.id);
  if (passIsNew(p)) {
    showPassTiles(p, ids);
    return;
  }
  for (const id of ids) {
    const row = document.createElement("div");
    row.className = "guessPlayer";
    if (!p.here.some((x) => x.id === id)) row.classList.add("gone");
    row.appendChild(avatarElement(id, 30));
    const name = document.createElement("span");
    name.className = "guessName";
    name.textContent = nameInPass(id);
    const marks = document.createElement("span");
    marks.className = "marks";
    if (p.game && p.step >= 0 && p.step < p.game.steps) {
      const chain = passChainFor(p.game, id, p.step);
      if (p.game.entries[p.step + "/" + chain]) {
        marks.appendChild(iconElement("circle-check"));
        marks.title = "Done";
      }
    }
    row.append(name, marks);
    p.players.appendChild(row);
  }
}

// Before a game: Invite and Start
// "Invite the chat" (a Join button for them, and a pop-up in 1-to-1 chats: invites.js)
function passInviteButton(p) {
  const invite = document.createElement("button");
  setIconLabel(invite, "send", "Invite the chat");
  invite.addEventListener("click", async function () {
    invite.disabled = true;
    try {
      await sendGameInvite(p.chatId, "Pass the Picture");
      passSay("Invite sent to " + chatTitle(p.chat) + ".");
    } catch (problem) {
      passSay(friendlyError(problem), "bad");
      invite.disabled = false;
    }
  });
  return invite;
}
function showPassLobby() {
  const p = pass;
  if (!p) return;
  p.controls.textContent = "";
  if (passIsNew(p)) {
    showPassLobbyNew(p);
    return;
  }
  const left = p.screen.left;
  left.textContent = "";
  const card = document.createElement("div");
  card.className = "passCard";
  const h = document.createElement("h3");
  setIconLabel(h, "shuffle", "Pass the Picture");
  const words = document.createElement("p");
  words.textContent = "Wait for your friends to join, then press Start. You need at least 2 players (3 or more is the most fun).";
  card.append(h, words);
  left.appendChild(card);
  const invite = passInviteButton(p);
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "passStart";
  setIconLabel(start, "play", "Start");
  start.addEventListener("click", function () {
    if (p.here.length < 2) {
      passSay("You need at least 2 players. Invite the chat!", "bad");
      return;
    }
    const game = newPassGame(p);
    passSend({ t: "start", game });
    startPassGame(game);
  });
  p.controls.append(invite, start);
}
// The waiting room in the new look: the banner, how a chain goes, and the
// buttons (Start, Invite the chat, Play with friends) in the side panel
function showPassLobbyNew(p) {
  const left = p.screen.left;
  left.textContent = "";
  left.appendChild(passHero());
  const card = passMainCard(left, "Waiting for players", 0);
  const row = document.createElement("div");
  row.className = "passRow passHowRow";
  const how = [
    ["write", "Everyone writes something funny."],
    ["draw", "It's passed on: the next one draws it."],
    ["guess", "The next one guesses what the drawing is."],
    ["pass", "And so on! At the end, see how each one changed."],
  ];
  how.forEach(function ([kind, words], i) {
    if (i > 0) row.appendChild(passArrow());
    const step = document.createElement("div");
    step.className = "passStepCard passHow " + kind;
    const big = document.createElement("div");
    big.className = "passHowIcon";
    big.appendChild(iconElement(passKindIcon(kind)));
    const text = document.createElement("p");
    text.textContent = words;
    step.append(passPill(kind), big, text);
    row.appendChild(step);
  });
  card.appendChild(row);
  p.note = passNote(
    card,
    "Wait for your friends to join, then press Start.",
    "You need at least 2 players (3 or more is the most fun). Just 2 of you? Sunrise picks a secret thing for each of you to draw.",
  );
  passSideButtons(p, "play", "Start the game");
}
// The side panel's buttons, before and after a game: Start (or Start new
// round), Invite the chat, and Play with friends (back to picking a chat)
function passSideButtons(p, iconName, label) {
  p.controls.textContent = "";
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "passStart";
  setIconLabel(start, iconName, label);
  start.addEventListener("click", function () {
    if (p.here.length < 2) {
      passSay("You need at least 2 players. Invite the chat!", "bad");
      return;
    }
    const game = newPassGame(p);
    passSend({ t: "start", game });
    startPassGame(game);
  });
  const friends = document.createElement("button");
  friends.className = "passOutline";
  setIconLabel(friends, "users", "Play with friends");
  friends.addEventListener("click", function () {
    leaveGame();
    openPassLobby();
  });
  p.controls.append(start, passInviteButton(p), friends);
}

// ----- The game -----
// Steps: 0 = write, then draw, guess, draw, guess… (one step for each
// player, at least 3). Chain c starts with player c's writing; at step r
// player i works on chain (i - r), so everyone gets someone else's
function passSteps(order) {
  return Math.min(mostPassPlayers, Math.max(3, order.length));
}
function passKind(r) {
  return r === 0 ? "write" : r % 2 === 1 ? "draw" : "guess";
}
function passChainFor(game, id, r) {
  const n = game.order.length;
  const i = game.order.indexOf(id);
  return (((i - r) % n) + n) % n;
}
// A new game: who's playing (in a random order). With just 2 players,
// Sunrise also picks a secret thing for each to draw (see startPassGame)
function newPassGame(p) {
  const game = {
    id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    order: p.here.map((x) => x.id).sort(() => Math.random() - 0.5).slice(0, mostPassPlayers),
    by: currentUser.id,
  };
  if (game.order.length === 2) {
    const words = guessWords.slice().sort(() => Math.random() - 0.5);
    game.prompts = [words[0], words[1]];
  }
  return game;
}
function startPassGame(game) {
  const p = pass;
  if (!p) return;
  clearPassTimers();
  p.game = {
    id: String(game.id),
    order: game.order.map(String).slice(0, mostPassPlayers),
    by: String(game.by),
    entries: {},
  };
  p.game.steps = passSteps(p.game.order);
  // Just 2 players: if you wrote something, your partner would draw it and
  // then you'd be guessing a drawing of your own words. So Sunrise picks a
  // secret thing for each of you to draw instead: you each draw one, and
  // guess the other's
  const twoPlayers = p.game.order.length === 2;
  if (twoPlayers) {
    const prompts = Array.isArray(game.prompts) ? game.prompts : [];
    for (let chain = 0; chain < 2; chain++)
      p.game.entries["0/" + chain] = { by: "sunrise", text: String(prompts[chain] || guessWords[chain]).slice(0, 40) };
  }
  p.done = {};
  p.pairGame = twoPlayers; // (1 on 1: the old look, just like before)
  p.album = null;
  p.waiting = -1;
  passSetLook(p);
  p.controls.textContent = "";
  passSay(nameInPass(p.game.by) + " started a game with " + p.game.order.length + " players.", "big", "gamepad-2");
  if (!p.game.order.includes(currentUser.id)) {
    p.step = -1;
    showPassWatching();
    return;
  }
  if (twoPlayers) passSay("With 2 players, Sunrise picks a secret thing for each of you to draw. Then guess each other's!");
  beginPassStep(twoPlayers ? 1 : 0);
}
// (joined after it started: watch until the next one)
function showPassWatching() {
  const left = pass.screen.left;
  left.textContent = "";
  if (passIsNew(pass)) {
    left.appendChild(passHero());
    const card = passMainCard(left, "Watching", 0);
    pass.note = passNote(card, "A game is being played", "You can join the next one. Stay here!");
    passShowTimeline();
    return;
  }
  const card = document.createElement("div");
  card.className = "passCard";
  const h = document.createElement("h3");
  setIconLabel(h, "hourglass", "A game is being played");
  const words = document.createElement("p");
  words.textContent = "You can join the next one. Stay here!";
  card.append(h, words);
  left.appendChild(card);
}
// Who's in charge of moving on: the first player in the order who's still here
function passHost() {
  const p = pass;
  if (!p || !p.game) return null;
  return p.game.order.find((id) => p.here.some((x) => x.id === id)) || null;
}

function beginPassStep(r) {
  const p = pass;
  if (!p || !p.game) return;
  clearPassTimers();
  p.step = r;
  if (r >= p.game.steps) {
    showPassAlbum();
    return;
  }
  const kind = passKind(r);
  const chain = passChainFor(p.game, currentUser.id, r);
  const before = r > 0 ? p.game.entries[r - 1 + "/" + chain] : null;
  const left = p.screen.left;
  left.textContent = "";
  p.pad = null;
  p.waiting = -1;
  // New look: the row of cards, with your turn's card in the middle (the
  // task goes in it). Old look (1 on 1): the heading on top, as before
  const isNew = passIsNew(p);
  let box = left; // where the writing box or the drawing pad goes
  const what = document.createElement("b");
  if (isNew) box = passStepView(p, r, true);
  else {
    const head = document.createElement("div");
    head.className = "passHead";
    const stepWords = document.createElement("small");
    stepWords.textContent = "Step " + (r + 1) + " of " + p.game.steps;
    head.append(stepWords, what);
    left.appendChild(head);
  }
  let submit;
  if (kind === "draw") {
    if (!isNew) {
      setIconLabel(what, "pencil", "Draw this:");
      const prompt = document.createElement("div");
      prompt.className = "bigPrompt passPrompt";
      prompt.textContent = before && before.text ? before.text : "Anything you like! (Nothing was written.)";
      left.appendChild(prompt);
    }
    const pad = makePad(box);
    padTools(pad, box);
    p.pad = pad;
    submit = function () {
      const ink = [];
      let points = 0;
      for (const s of pad.strokes) {
        const pts = s.pts.map(([x, y]) => [Math.round(x), Math.round(y)]).slice(0, Math.max(1, mostPassPoints - points));
        points += pts.length;
        ink.push({ c: s.c, w: s.w, p: pts });
        if (points >= mostPassPoints) break;
      }
      handIn({ ink });
    };
  } else {
    if (kind === "write") setIconLabel(what, "pen-line", "Write something for someone to draw:");
    else setIconLabel(what, "message-circle", "What is this a drawing of?");
    // (new look: the drawing to guess is already in the card before yours)
    if (kind === "guess" && !isNew) {
      const holder = document.createElement("div");
      holder.className = "passShow";
      holder.appendChild(passPicture(before && before.ink));
      left.appendChild(holder);
    }
    const form = document.createElement("form");
    form.className = "passForm";
    const input = document.createElement("input");
    input.id = "passInput";
    input.maxLength = 80;
    input.autocomplete = "off";
    input.placeholder = kind === "write" ? "A cat riding a skateboard" : "I think it's…";
    const send = document.createElement("button");
    send.type = "submit";
    send.className = "gameGo";
    setIconLabel(send, "send", "Done");
    if (isNew) send.id = "passDone"; // (new look: this is the only Done button)
    form.append(input, send);
    box.appendChild(form);
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!input.value.trim()) {
        input.focus();
        return;
      }
      submit();
    });
    submit = function () {
      handIn({ text: input.value.trim().slice(0, 80) });
    };
    if (!touchScreen) input.focus();
  }
  // The Done button and the clock
  const side = p.screen.side;
  p.controls.textContent = "";
  const doneButton = document.createElement("button");
  doneButton.id = "passDone";
  doneButton.className = "gameGo";
  setIconLabel(doneButton, "check", kind === "draw" ? "I'm done drawing" : "Done");
  doneButton.addEventListener("click", function () {
    if (kind !== "draw") {
      const input = document.getElementById("passInput");
      if (input && !input.value.trim()) {
        input.focus();
        return;
      }
    }
    submit();
  });
  // Old look: in the side panel. New look: under the drawing pad (writing
  // and guessing already have the Done button next to the box)
  if (!isNew) p.controls.appendChild(doneButton);
  else if (kind === "draw") {
    doneButton.classList.add("passDrawDone");
    box.appendChild(doneButton);
  }
  const handIn = function (entry) {
    if (p.done[r] || pass !== p || p.step !== r) return;
    p.done[r] = true;
    const message = Object.assign({ t: "entry", r, chain, by: currentUser.id }, entry);
    p.game.entries[r + "/" + chain] = cleanPassEntry(message);
    passSend(message);
    showPassWaiting();
    showPassPlayers();
    passCheckStep();
    // Messages can get lost on the internet: until everyone moves on to
    // the next step, send yours again every 4 seconds (the others keep just
    // one copy). The one in charge answers a repeat with "move on" again
    // (see onPassNews), so nobody gets stuck waiting
    p.timers.push(
      setInterval(function () {
        if (pass === p && p.game && p.step === r) passSend(Object.assign({ again: true }, message));
      }, 4000),
    );
  };
  // When the time's up, whatever you have is handed in
  const seconds = kind === "draw" ? passTimes.draw : passTimes.write;
  p.timers.push(
    countdown(seconds, p.screen.clock, function () {
      if (p.done[r]) return;
      if (kind === "draw") submit();
      else {
        const input = document.getElementById("passInput");
        handIn({ text: input ? input.value.trim().slice(0, 80) : "" });
      }
    }),
  );
  p.deadline = Date.now() + seconds * 1000;
  // The host moves everyone on if some don't hand in (they left, or lost the connection)
  p.timers.push(setTimeout(() => passCheckStep(true), (seconds + 5) * 1000));
  showPassPlayers();
  side.scrollTop = 0;
}
// Handed in: wait for the others
function showPassWaiting() {
  const p = pass;
  if (passIsNew(p)) {
    // New look: the same row of cards, with what you handed in in your card
    passStepView(p, p.step, false);
    p.waiting = p.step;
    p.controls.textContent = "";
    passWaitNote(p);
    return;
  }
  const left = p.screen.left;
  left.textContent = "";
  const card = document.createElement("div");
  card.className = "passCard";
  const h = document.createElement("h3");
  setIconLabel(h, "circle-check", "Done!");
  const words = document.createElement("p");
  words.textContent = "Waiting for the others…";
  card.append(h, words);
  left.appendChild(card);
  p.controls.textContent = "";
}
// An entry, checked (it may come from someone else)
function cleanPassEntry(news) {
  const entry = { by: String(news.by) };
  if (typeof news.text === "string") entry.text = news.text.slice(0, 80);
  if (Array.isArray(news.ink)) {
    let points = 0;
    entry.ink = [];
    for (const s of news.ink.slice(0, 2000)) {
      if (!s || !Array.isArray(s.p)) continue;
      const pts = s.p
        .filter((pt) => Array.isArray(pt) && pt.length === 2)
        .slice(0, Math.max(0, mostPassPoints - points))
        .map(([x, y]) => [Math.max(0, Math.min(padW, Number(x) || 0)), Math.max(0, Math.min(padH, Number(y) || 0))]);
      points += pts.length;
      if (pts.length) entry.ink.push({ c: padColours.includes(s.c) ? s.c : "#26273d", w: Math.max(1, Math.min(30, Number(s.w) || 6)), pts });
    }
  }
  return entry;
}
// The host: is everyone done with this step? (or it's well past the time)
function passCheckStep(late) {
  const p = pass;
  if (!p || !p.game || p.step < 0 || p.step >= p.game.steps) return;
  if (passHost() !== currentUser.id) return;
  const r = p.step;
  const n = p.game.order.length;
  const missing = [];
  for (let chain = 0; chain < n; chain++) {
    if (p.game.entries[r + "/" + chain]) continue;
    // Whose is it? If they've left, don't wait for them
    const who = p.game.order[(chain + r) % n];
    const stillHere = p.here.some((x) => x.id === who);
    if (stillHere && !late) return; // (still waiting)
    missing.push(chain);
  }
  p.lastNext = { t: "next", r: r + 1, missing, game: p.game.id };
  passSend({ t: "next", r: r + 1, missing });
  goToPassStep(r + 1, missing);
}
function goToPassStep(r, missing) {
  const p = pass;
  if (!p || !p.game || r <= p.step) return;
  for (const chain of missing || []) {
    const key = r - 1 + "/" + chain;
    if (!p.game.entries[key]) p.game.entries[key] = { by: p.game.order[(chain + r - 1) % p.game.order.length], missing: true };
  }
  beginPassStep(r);
}

// A drawing from its lines
function passPicture(ink) {
  const c = document.createElement("canvas");
  c.width = padW;
  c.height = padH;
  c.className = "passPicture";
  const p = c.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, padW, padH);
  for (const s of ink || []) if (s.pts && s.pts.length) drawStroke(p, s, 0);
  return c;
}

// The end: every chain, from the first writing to the last guess
function showPassAlbum() {
  const p = pass;
  if (p.game && p.game.order.includes(currentUser.id)) recordGame("pass", false); // (your profile: games.js)
  endGameInvite(p.chatId, "Pass the Picture"); // (the game's over: the invite's Join button stops)
  clearPassTimers();
  p.screen.clock.textContent = "";
  if (passIsNew(p)) {
    showPassAlbumNew(p);
    return;
  }
  const left = p.screen.left;
  left.textContent = "";
  const title = document.createElement("h3");
  setIconLabel(title, "party-popper", "See how they changed!");
  left.appendChild(title);
  const album = document.createElement("div");
  album.className = "passAlbum";
  album.id = "passAlbum";
  const n = p.game.order.length;
  for (let chain = 0; chain < n; chain++) {
    const column = document.createElement("div");
    column.className = "passChain";
    for (let r = 0; r < p.game.steps; r++) {
      const entry = p.game.entries[r + "/" + chain] || { missing: true };
      const card = document.createElement("div");
      card.className = "passEntry " + passKind(r);
      const who = document.createElement("small");
      who.textContent = entry.by === "sunrise" ? "Sunrise picked (secret)" : (entry.by ? nameInPass(entry.by) : "Someone") + (r === 0 ? " wrote" : passKind(r) === "draw" ? " drew" : " guessed");
      card.appendChild(who);
      if (entry.missing || (passKind(r) !== "draw" && !entry.text) || (passKind(r) === "draw" && !(entry.ink && entry.ink.length))) {
        const none = document.createElement("i");
        none.textContent = "(nothing)";
        card.appendChild(none);
      } else if (passKind(r) === "draw") card.appendChild(passPicture(entry.ink));
      else {
        const words = document.createElement("b");
        words.textContent = entry.text;
        card.appendChild(words);
      }
      column.appendChild(card);
    }
    album.appendChild(column);
  }
  left.appendChild(album);
  passSay("Game over! Scroll through to see how each one changed.", "big", "trophy");
  earnBadge("team");
  // Play again (anyone can start the next one)
  p.endedGame = p.game.id; // (someone who missed the end can still be told)
  p.game = null;
  p.step = -1;
  p.controls.textContent = "";
  const again = document.createElement("button");
  again.className = "gameGo";
  again.id = "passStart";
  setIconLabel(again, "rotate-ccw", "Play again");
  again.addEventListener("click", function () {
    if (p.here.length < 2) {
      passSay("You need at least 2 players.", "bad");
      return;
    }
    const game = newPassGame(p);
    passSend({ t: "start", game });
    startPassGame(game);
  });
  p.controls.append(passInviteButton(p), again);
  showPassPlayers();
}

// Messages from the others
function onPassNews(news) {
  const p = pass;
  if (!p || !news || typeof news !== "object" || news.k !== "pass") return;
  if (news.t === "start" && news.game && Array.isArray(news.game.order)) {
    startPassGame(news.game);
    return;
  }
  if (!p.game) {
    // The game that just ended here: someone missed the end and is sending
    // their entry again. Tell them again (if it was us who moved everyone on)
    if (news.g && news.g === p.endedGame) {
      if (news.t === "entry" && news.again && p.lastNext && p.lastNext.game === news.g) passSendFor(news.g, p.lastNext);
      return;
    }
    // A game we don't know about (we came in late): watch
    if (news.t === "entry" || news.t === "next") {
      p.controls.textContent = "";
      showPassWatching();
    }
    return;
  }
  if (news.g !== p.game.id) return;
  if (news.t === "entry") {
    const r = Number(news.r);
    const chain = Number(news.chain);
    if (!(r >= 0 && r < p.game.steps && chain >= 0 && chain < p.game.order.length)) return;
    // Only the right person can hand in for a chain
    if (p.game.order[(chain + r) % p.game.order.length] !== String(news.by)) return;
    // A repeat for a step we've moved on from: they missed "move on". Say it again
    if (r < p.step) {
      const key = r + "/" + chain;
      if (!p.game.entries[key] || p.game.entries[key].missing) p.game.entries[key] = cleanPassEntry(news); // (late, but it goes in the album)
      if (p.lastNext && p.lastNext.game === p.game.id && p.lastNext.r === p.step) passSend({ t: "next", r: p.lastNext.r, missing: p.lastNext.missing });
      return;
    }
    p.game.entries[r + "/" + chain] = cleanPassEntry(news);
    showPassPlayers();
    passCheckStep();
  } else if (news.t === "next") {
    const r = Number(news.r);
    if (r > p.step && r <= p.game.steps) goToPassStep(r, (news.missing || []).map(Number).filter((c) => c >= 0 && c < p.game.order.length));
  }
}

// ===== The new look (3 or more players, and the waiting room) =====
// 1 on 1 games keep the old look: see passIsNew

// Which look? Everything except a 2-player game uses the new one
function passIsNew(p) {
  return !p.pairGame;
}
// Tell the page which look we're in (css/pass.css shows the right bits)
function passSetLook(p) {
  const isNew = passIsNew(p);
  p.screen.side.classList.toggle("passNew", isNew);
  p.screen.left.classList.toggle("passNewLeft", isNew);
  if (!isNew) {
    p.timeline.textContent = "";
    p.playersHead.textContent = "";
  }
}

// A small picture made of lines (for the few icons Sunrise doesn't have).
// The SVG is always written here in this file, never from someone's typing
function passSvg(paths) {
  const holder = document.createElement("template");
  holder.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + paths + "</svg>";
  return holder.content.firstChild;
}
// An arrow between two cards (→)
function passArrow() {
  const arrow = document.createElement("span");
  arrow.className = "passArrow";
  arrow.appendChild(passSvg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>'));
  return arrow;
}

// The big banner at the top: the name, what it is, and write → draw → picture → ?
function passHero() {
  const hero = document.createElement("div");
  hero.className = "passHero";
  const words = document.createElement("div");
  words.className = "passHeroWords";
  const h = document.createElement("h2");
  h.textContent = "Pass the Picture";
  const about = document.createElement("p");
  about.textContent = "A chain drawing game. One person writes, the next draws, the next guesses, and so on!";
  words.append(h, about);
  const flow = document.createElement("div");
  flow.className = "passFlow";
  const lines = passSvg('<path d="M4 6h16"/><path d="M4 12h11"/><path d="M4 18h14"/>');
  const question = document.createElement("b");
  question.textContent = "?";
  [lines, iconElement("pencil"), iconElement("image"), question].forEach(function (inside, i) {
    if (i > 0) flow.appendChild(passArrow());
    const tile = document.createElement("span");
    tile.className = "passFlowTile";
    tile.appendChild(inside);
    flow.appendChild(tile);
  });
  hero.append(words, flow);
  return hero;
}

// The big white card under the banner. On top: a label ("Step 2 of 4")
// and a bar in pieces (count pieces; isOn says which are coloured in).
// onPick: clicking a piece picks it (the album: pick a chain)
function passMainCard(left, label, count, isOn, onPick) {
  const card = document.createElement("div");
  card.className = "passMain";
  const head = document.createElement("div");
  head.className = "passMainHead";
  const tag = document.createElement("span");
  tag.className = "passCount";
  tag.textContent = label;
  head.appendChild(tag);
  if (count > 0) {
    const pieces = document.createElement("div");
    pieces.className = "passSegs";
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("span");
      piece.className = "passSeg";
      if (isOn && isOn(i)) piece.classList.add("on");
      if (onPick) {
        piece.classList.add("pick");
        piece.title = "Chain " + (i + 1);
        piece.setAttribute("role", "button");
        piece.tabIndex = 0;
        piece.addEventListener("click", () => onPick(i));
        piece.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onPick(i);
          }
        });
      }
      pieces.appendChild(piece);
    }
    head.appendChild(pieces);
  }
  card.appendChild(head);
  left.appendChild(card);
  return card;
}
// The words under the cards: a big line and a smaller one
function passNote(card, big, small) {
  const note = document.createElement("div");
  note.className = "passNote";
  const shine = document.createElement("span");
  shine.className = "passShine";
  shine.appendChild(iconElement("sparkles"));
  const b = document.createElement("b");
  b.textContent = big;
  const p = document.createElement("p");
  p.textContent = small;
  note.append(shine, b, p);
  card.appendChild(note);
  return { big: b, small: p };
}

// The little coloured label on each card: Write, Draw, Guess or Pass
function passKindIcon(kind) {
  return { write: "pen-line", draw: "pencil", guess: "circle-help", pass: "rotate-cw" }[kind] || "sparkle";
}
function passPill(kind) {
  const pill = document.createElement("span");
  pill.className = "passPill " + kind;
  const label = { write: "Write", draw: "Draw", guess: "Guess", pass: "Pass" }[kind] || kind;
  setIconLabel(pill, passKindIcon(kind), label);
  return pill;
}
// A round picture of someone (or a little sun picture for "Sunrise")
function passFace(id, size) {
  if (id !== "sunrise") return avatarElement(id, size);
  const sun = document.createElement("span");
  sun.className = "passSunFace";
  sun.style.width = size + "px";
  sun.style.height = size + "px";
  sun.appendChild(iconElement("sparkles"));
  return sun;
}
// Someone's picture, name and what they did ("drew the picture")
function passWho(id, verb) {
  const who = document.createElement("div");
  who.className = "passWho";
  const words = document.createElement("div");
  const name = document.createElement("b");
  name.textContent = id ? nameInPass(id) : "Someone";
  const did = document.createElement("small");
  did.textContent = verb;
  words.append(name, did);
  who.append(passFace(id, 40), words);
  return who;
}
function passVerb(kind, by) {
  if (by === "sunrise") return "picked a secret thing";
  return kind === "write" ? "wrote the prompt" : kind === "draw" ? "drew the picture" : "guessed";
}
// A green "Correct!", a "Changed!" or a "Handed in" badge
function passBadge(kind) {
  const badge = document.createElement("div");
  badge.className = "passBadge " + kind;
  if (kind === "good") setIconLabel(badge, "circle-check", "Correct!");
  else if (kind === "changed") setIconLabel(badge, "shuffle", "Changed!");
  else setIconLabel(badge, "check", "Handed in");
  return badge;
}

// One step of a chain (an empty one if nobody handed it in)
function passEntryOf(game, chain, k) {
  return game.entries[k + "/" + chain] || { missing: true, by: game.order[(chain + k) % game.order.length] };
}
// What's in a card: the words in a quote box, or the drawing
function passEntryBody(entry, kind) {
  const empty = entry.missing || (kind === "draw" ? !(entry.ink && entry.ink.length) : !entry.text);
  if (kind === "draw" && !empty) {
    const holder = document.createElement("div");
    holder.className = "passDrawing";
    holder.appendChild(passPicture(entry.ink));
    return holder;
  }
  const quote = document.createElement("div");
  quote.className = "passQuote";
  if (empty) {
    quote.classList.add("empty");
    quote.textContent = "(nothing)";
  } else quote.textContent = "\u201c" + entry.text + "\u201d"; // (in “quotes”)
  return quote;
}
// One card of the row: Write / Draw / Guess, who did it, and what they did
function passStepCard(game, chain, k, badge) {
  const entry = passEntryOf(game, chain, k);
  const kind = passKind(k);
  const card = document.createElement("div");
  card.className = "passStepCard " + kind;
  card.append(passPill(kind), passWho(entry.by, passVerb(kind, entry.by)), passEntryBody(entry, kind));
  if (badge) card.appendChild(passBadge(badge));
  return card;
}

// Is this guess the same as the first words? Small letters, no ".,!?",
// and "a", "an", "the" don't count ("A cat!" is the same as "cat")
function passPlainWords(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && w !== "a" && w !== "an" && w !== "the")
    .join(" ");
}
function passSameWords(a, b) {
  const plain = passPlainWords(a);
  return plain !== "" && plain === passPlainWords(b);
}
// The badge for each step of a chain: "good" on a guess that got the first
// words right, "changed" on the last guess if it didn't
function passChainBadges(game, chain) {
  const first = passEntryOf(game, chain, 0).text;
  let lastGuess = -1;
  for (let k = 1; k < game.steps; k++) if (passKind(k) === "guess") lastGuess = k;
  const badges = [];
  for (let k = 0; k < game.steps; k++) {
    let badge = "";
    if (passKind(k) === "guess") {
      if (passSameWords(passEntryOf(game, chain, k).text, first)) badge = "good";
      else if (k === lastGuess) badge = "changed";
    }
    badges.push(badge);
  }
  return badges;
}
// A whole chain as a row of cards: Write → Draw → Guess → …
function passChainRow(game, chain) {
  const row = document.createElement("div");
  row.className = "passRow passChainRow";
  const badges = passChainBadges(game, chain);
  for (let k = 0; k < game.steps; k++) {
    if (k > 0) row.appendChild(passArrow());
    row.appendChild(passStepCard(game, chain, k, badges[k]));
  }
  return row;
}
// The words under a finished chain: was it guessed right, or did it change?
function passChainSummary(game, chain) {
  const first = passEntryOf(game, chain, 0);
  let lastGuess = -1;
  for (let k = 1; k < game.steps; k++) if (passKind(k) === "guess") lastGuess = k;
  if (lastGuess < 0) return { big: "See how it went!", small: "" };
  const last = passEntryOf(game, chain, lastGuess);
  const name = (id) => (id === currentUser.id ? "you" : nameInPass(id));
  if (passSameWords(last.text, first.text))
    return { big: "The picture was guessed correctly!", small: "It went all the way from " + name(first.by) + " to " + name(last.by) + " without changing." };
  return {
    big: "It changed along the way!",
    small: "It started as \u201c" + (first.text || "nothing") + "\u201d and ended as \u201c" + (last.text || "nothing") + "\u201d.",
  };
}

// The "Next up" card at the end of the row while you're playing
function passNextCard(game, r) {
  const card = document.createElement("div");
  card.className = "passStepCard passNext pass";
  const big = document.createElement("div");
  big.className = "passHowIcon";
  const title = document.createElement("b");
  const words = document.createElement("p");
  if (r >= game.steps - 1) {
    big.appendChild(iconElement("trophy"));
    title.textContent = "Next up: the album";
    words.textContent = "Then everyone sees how each one changed!";
  } else {
    const i = game.order.indexOf(currentUser.id);
    const next = game.order[(i + 1) % game.order.length];
    big.appendChild(iconElement("users-round"));
    title.textContent = "Next up: " + nameInPass(next);
    const kind = passKind(r);
    words.textContent = kind === "write" ? "They'll draw your words." : kind === "draw" ? "They'll guess what your drawing is." : "They'll draw your guess.";
  }
  card.append(passPill("pass"), big, title, words);
  return card;
}
// Your turn (or you've handed in), in the new look: the banner, "Step N of
// M", the card before yours (the words to draw, or the drawing to guess),
// your card, and who's next. You only ever see the step just before yours:
// the rest stays secret until the end, like before.
// working: true = your card gets the task (returned: put the box or pad in it)
function passStepView(p, r, working) {
  const game = p.game;
  const kind = passKind(r);
  const chain = passChainFor(game, currentUser.id, r);
  const left = p.screen.left;
  left.textContent = "";
  left.appendChild(passHero());
  const card = passMainCard(left, "Step " + (r + 1) + " of " + game.steps, game.steps, (i) => i <= r);
  const row = document.createElement("div");
  row.className = "passRow passTaskRow " + kind;
  if (r > 0) row.append(passStepCard(game, chain, r - 1), passArrow());
  const mine = document.createElement("div");
  mine.className = "passStepCard passMine " + kind;
  const task = { write: "write something funny", draw: "draw it", guess: "what is this a drawing of?" }[kind];
  mine.append(passPill(kind), passWho(currentUser.id, working ? task : passVerb(kind, currentUser.id)));
  const holder = document.createElement("div");
  holder.className = "passTask";
  mine.appendChild(holder);
  if (!working) holder.append(passEntryBody(passEntryOf(game, chain, r), kind), passBadge("done"));
  const toNext = passArrow();
  toNext.classList.add("passToNext"); // (hidden on smaller screens, with the Next up card)
  row.append(mine, toNext, passNextCard(game, r));
  card.appendChild(row);
  // The words under the cards
  const last = r >= game.steps - 1;
  const next = nameInPass(game.order[(game.order.indexOf(currentUser.id) + 1) % game.order.length]);
  let big = "";
  let small = "";
  if (kind === "write") {
    big = "Your turn to write!";
    small = "Write something funny. " + next + " will draw it.";
  } else if (kind === "draw") {
    big = "Your turn to draw!";
    small = last ? "This is the last step: then everyone sees how each one changed!" : "Draw it as well as you can, so " + next + " can guess what it is.";
  } else {
    big = "What is this a drawing of?";
    small = last ? "This is the last step: then everyone sees how each one changed!" : "Type your guess. " + next + " will draw it.";
  }
  p.note = passNote(card, big, small);
  return holder;
}
// Handed in: "Waiting for the others… (2 of 4 handed in)"
function passWaitNote(p) {
  if (!p.note || !p.game || p.waiting < 0 || p.waiting !== p.step) return;
  let count = 0;
  for (let chain = 0; chain < p.game.order.length; chain++) if (p.game.entries[p.step + "/" + chain]) count++;
  p.note.big.textContent = "Done! Waiting for the others\u2026";
  p.note.small.textContent = count + " of " + p.game.order.length + " handed in.";
}

// The side panel's players: a row of pictures, a green dot for the ones
// still here, and a tick for the ones who've handed in this step
function showPassTiles(p, ids) {
  setIconLabel(p.playersHead, "users", "Players (" + ids.length + ")");
  for (const id of ids) {
    const tile = document.createElement("div");
    tile.className = "guessPlayer passTile";
    const here = p.here.some((x) => x.id === id);
    if (!here) tile.classList.add("gone");
    const face = document.createElement("span");
    face.className = "passFace";
    face.appendChild(avatarElement(id, 44));
    if (here) {
      const dot = document.createElement("span");
      dot.className = "passDot";
      dot.title = "Here";
      face.appendChild(dot);
    }
    const name = document.createElement("span");
    name.className = "guessName";
    name.textContent = nameInPass(id);
    const marks = document.createElement("span");
    marks.className = "marks";
    if (p.game && p.step >= 0 && p.step < p.game.steps) {
      const chain = passChainFor(p.game, id, p.step);
      if (p.game.entries[p.step + "/" + chain]) {
        marks.appendChild(iconElement("circle-check"));
        marks.title = "Done";
      }
    }
    face.appendChild(marks);
    tile.append(face, name);
    p.players.appendChild(tile);
  }
  passShowTimeline();
  passWaitNote(p);
}

// "Round progress" in the side panel: each step of one chain (while
// playing: the chain in your hands; at the end: the chain you're looking at)
function passShowTimeline() {
  const p = pass;
  if (!p || !passIsNew(p)) return;
  const box = p.timeline;
  box.textContent = "";
  let game, chain, step, right;
  if (p.album) {
    game = p.album.game;
    chain = p.album.chain;
    step = game.steps; // (all done: see everything)
    right = "Chain " + (chain + 1) + " of " + game.order.length;
  } else if (p.game && p.step >= 0 && p.step < p.game.steps && p.game.order.includes(currentUser.id)) {
    game = p.game;
    step = p.step;
    chain = passChainFor(game, currentUser.id, step);
    right = "Step " + (step + 1) + " of " + game.steps;
  } else return;
  const head = document.createElement("div");
  head.className = "passTimelineHead";
  const h = document.createElement("h3");
  h.textContent = "Round progress";
  const where = document.createElement("small");
  where.textContent = right;
  head.append(h, where);
  box.append(head, passTimelineList(game, chain, step));
}
// The timeline itself: a tick (done) or a ring (now / later) for each step,
// who, Write / Draw / Guess, and what they did (only if you may see it yet)
function passTimelineList(game, chain, step) {
  const list = document.createElement("ol");
  list.className = "passTimeline";
  const seeAll = step >= game.steps;
  for (let k = 0; k < game.steps; k++) {
    const entry = passEntryOf(game, chain, k);
    const handedIn = !!game.entries[k + "/" + chain];
    const kind = passKind(k);
    const item = document.createElement("li");
    item.className = handedIn || k < step ? "done" : k === step ? "now" : "later";
    if (k === step) item.classList.add("current");
    const mark = document.createElement("span");
    mark.className = "passMark";
    if (item.classList.contains("done")) mark.appendChild(iconElement("check"));
    const name = document.createElement("b");
    name.className = "passTlName";
    name.textContent = entry.by ? nameInPass(entry.by) : "Someone";
    const what = document.createElement("div");
    what.className = "passTlWhat";
    const canSee = seeAll || k === step - 1 || entry.by === currentUser.id;
    if (handedIn && canSee) {
      if (kind === "draw" && entry.ink && entry.ink.length) {
        const thumb = passPicture(entry.ink);
        thumb.classList.add("passThumb");
        what.appendChild(thumb);
      } else what.textContent = entry.text ? "\u201c" + entry.text + "\u201d" : "(nothing)";
    } else {
      what.classList.add("muted");
      if (item.classList.contains("done")) what.textContent = "Secret till the end";
      else if (k === step) what.textContent = entry.by === currentUser.id ? "Your turn" : "Working on it\u2026";
      else what.textContent = "Next player\u2026";
    }
    const face = document.createElement("span");
    face.className = "passTlFace";
    face.appendChild(passFace(entry.by, 28));
    item.append(mark, face, name, passPill(kind), what);
    list.appendChild(item);
  }
  return list;
}

// The end, in the new look: one chain at a time as a row of cards, with
// buttons to see the other chains (it starts with the one you began)
function showPassAlbumNew(p) {
  const game = p.game;
  const mine = game.order.indexOf(currentUser.id);
  passDrawAlbum(p, game, mine >= 0 ? mine : 0);
  passSay("Game over! See how each one changed.", "big", "trophy");
  earnBadge("team");
  // Play again (anyone can start the next one)
  p.game = null;
  p.step = -1;
  p.waiting = -1;
  passSideButtons(p, "play", "Start new round");
  showPassPlayers();
}
function passDrawAlbum(p, game, chain) {
  const n = game.order.length;
  chain = ((chain % n) + n) % n;
  p.album = { game, chain };
  const left = p.screen.left;
  left.textContent = "";
  left.appendChild(passHero());
  const card = passMainCard(left, "Chain " + (chain + 1) + " of " + n, n, (i) => i === chain, (i) => passDrawAlbum(p, game, i));
  card.id = "passAlbum";
  card.classList.add("passAlbumNew");
  // The ‹ › buttons, for the chain before and after
  const nav = document.createElement("div");
  nav.className = "passChainNav";
  const back = document.createElement("button");
  back.appendChild(iconElement("chevron-left"));
  back.title = "The chain before";
  back.setAttribute("aria-label", "The chain before");
  back.addEventListener("click", () => passDrawAlbum(p, game, chain - 1));
  const next = document.createElement("button");
  next.appendChild(iconElement("chevron-right"));
  next.title = "The next chain";
  next.setAttribute("aria-label", "The next chain");
  next.addEventListener("click", () => passDrawAlbum(p, game, chain + 1));
  nav.append(back, next);
  card.querySelector(".passMainHead").appendChild(nav);
  const title = document.createElement("h3");
  title.className = "passAlbumTitle";
  setIconLabel(title, "sparkles", "See how it changed!");
  card.append(title, passChainRow(game, chain));
  const sum = passChainSummary(game, chain);
  p.note = passNote(card, sum.big, sum.small);
  passShowTimeline();
}
