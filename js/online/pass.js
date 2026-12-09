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
  side.classList.add("guessSide");
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "passPlayers";
  const controls = document.createElement("div");
  controls.className = "guessControls";
  const feed = document.createElement("div");
  feed.className = "guessFeed";
  feed.id = "passFeed";
  side.append(players, controls, feed);
  pass = {
    chatId,
    chat,
    screen,
    players,
    controls,
    feed,
    here: [], // [{ id, name }]
    game: null, // { id, order, by, steps, entries: { "r/chain": entry } }
    step: -1, // the step you're on
    done: {}, // steps you've handed in: { r: true }
    pad: null,
    link: null,
    timers: [],
  };
  const me = pass;
  gameNow = {
    kind: "pass",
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
function clearPassTimers() {
  if (!pass) return;
  for (const t of pass.timers) {
    if (typeof t === "function") t(); // (a countdown's stop)
    else clearTimeout(t);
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
  const head = document.createElement("div");
  head.className = "passHead";
  const stepWords = document.createElement("small");
  stepWords.textContent = "Step " + (r + 1) + " of " + p.game.steps;
  const what = document.createElement("b");
  head.append(stepWords, what);
  left.appendChild(head);
  let submit;
  if (kind === "draw") {
    setIconLabel(what, "pencil", "Draw this:");
    const prompt = document.createElement("div");
    prompt.className = "bigPrompt passPrompt";
    prompt.textContent = before && before.text ? before.text : "Anything you like! (Nothing was written.)";
    left.appendChild(prompt);
    const pad = makePad(left);
    padTools(pad, left);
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
    if (kind === "guess") {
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
    form.append(input, send);
    left.appendChild(form);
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
  p.controls.appendChild(doneButton);
  const handIn = function (entry) {
    if (p.done[r] || pass !== p || p.step !== r) return;
    p.done[r] = true;
    const message = Object.assign({ t: "entry", r, chain, by: currentUser.id }, entry);
    p.game.entries[r + "/" + chain] = cleanPassEntry(message);
    passSend(message);
    showPassWaiting();
    showPassPlayers();
    passCheckStep();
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
  endGameInvite(p.chatId, "Pass the Picture"); // (the game's over: the invite's Join button stops)
  clearPassTimers();
  p.screen.clock.textContent = "";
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
    p.game.entries[r + "/" + chain] = cleanPassEntry(news);
    showPassPlayers();
    passCheckStep();
  } else if (news.t === "next") {
    const r = Number(news.r);
    if (r > p.step && r <= p.game.steps) goToPassStep(r, (news.missing || []).map(Number).filter((c) => c >= 0 && c < p.game.order.length));
  }
}
