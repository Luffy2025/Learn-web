// Stick Brawl: stick people fight on floating islands. Knock your
// friends off the edge! (2 to 4 players from one of your chats, live, or
// practice on your own against Sunrise's stick person.)
//
// How it works: everyone runs their own stick person on their own
// device and sends where it is about 12 times a second, through the same
// private game channel as Draw & Guess (game:<chat id>). When your punch
// or kick touches someone, you send them a "hit" and they fly. Each hit
// adds damage (%): the more damage, the further you fly.
//
// A match is made of rounds. In each round everyone has 1 life: fall off
// the island and you're out until the next round. The last one standing
// wins the round (or, when the round clock runs out, the one with the
// least damage). The first to win 3 rounds wins the match.
//
// So that every device agrees on who won a round, one player decides:
// the "host" (the one who pressed Start, or the next player still here
// if they leave). The host sends { t: "round" } and the others follow.
// Every message here has k: "stick", so the games never mix.

const stickW = 960; // the arena, in "game pixels"
const stickH = 540;
const stickLives = 1; // lives in each round
const stickWinsNeeded = 3; // round wins to win the match
const stickRoundTime = 90; // seconds; then the least damage wins the round
const mostStickPlayers = 4;
const stickColours = ["#7b5cf0", "#f2697a", "#4d9ef0", "#efad1f"];
const stickStep = 1000 / 60; // the game moves in steps of 1/60 of a second
const stickSendEvery = 5; // steps between "where I am" messages (12 a second)

// The islands. Each platform: x, y (its top), w (width), and thin ones you
// can jump up through and drop down through (press down).
// "look" is the colours: the sky, the clouds, and the rocks (light → dark)
const stickStages = [
  {
    name: "Sky Island",
    look: { sky: ["#e9e3ff", "#f8f6ff"], bank: ["#e2dafa", "#eee9fd"], cloud: ["#ffffff", "#e3dbfa"], top: "#f5f2ff", rim: "#d8cffa", rock: ["#d3c9f7", "#8473d6"] },
    platforms: [
      { x: 170, y: 420, w: 620, thick: true },
      { x: 250, y: 305, w: 150 },
      { x: 560, y: 305, w: 150 },
      { x: 405, y: 195, w: 150 },
    ],
    spawns: [250, 710, 400, 560],
  },
  {
    name: "Twin Peaks",
    look: { sky: ["#ffe4ea", "#fff6f0"], bank: ["#f9dbe2", "#fde9ea"], cloud: ["#fffafa", "#f5d9e1"], top: "#fff4f6", rim: "#f5d0da", rock: ["#f4c9d6", "#bd7a9c"] },
    platforms: [
      { x: 110, y: 430, w: 300, thick: true },
      { x: 550, y: 430, w: 300, thick: true },
      { x: 410, y: 330, w: 140 },
      { x: 170, y: 255, w: 140 },
      { x: 650, y: 255, w: 140 },
    ],
    spawns: [200, 760, 330, 630],
  },
  {
    name: "Night Bridge",
    look: { sky: ["#bdb5ee", "#e5dffd"], bank: ["#cbc2f2", "#d8d1f7"], cloud: ["#efebff", "#c9c0ef"], top: "#eef0ff", rim: "#c6ccf4", rock: ["#b6bdf0", "#5c63b5"], stars: true },
    platforms: [
      { x: 140, y: 400, w: 680, thick: true },
      { x: 200, y: 280, w: 120 },
      { x: 420, y: 230, w: 120 },
      { x: 640, y: 280, w: 120 },
    ],
    spawns: [230, 730, 380, 580],
  },
];

// The moves: how long they take (in steps), when they can hit, how hard
const stickMoves = {
  punch: { time: 18, from: 4, to: 9, reach: 34, height: 52, power: 7, knock: 5, rest: 6 },
  kick: { time: 28, from: 9, to: 15, reach: 40, height: 26, power: 12, knock: 8, rest: 10 },
  sword: { time: 20, from: 4, to: 11, reach: 56, height: 50, power: 10, knock: 7.5, rest: 6 }, // (punching with a drawn sword)
  // Drawn things (stickdraw.js): only how hard they hit
  zap: { power: 9, knock: 8 },
  bomb: { power: 15, knock: 9.5 },
  block: { power: 12, knock: 6 },
};

let stick = null; // the Stick Brawl game you're in

function openStickLobby() {
  const screen = openChatPicker("Stick Brawl", [
    "Pick one of your chats. Everyone in it who opens Stick Brawl and picks the same chat joins in (2 to 4 players).",
    // (a touch screen: the buttons under the arena first; a keyboard: the keys)
    ...(window.matchMedia("(pointer: coarse)").matches
      ? [
          "Use the buttons under the arena: the arrows on the left move, jump (tap again in the air to jump twice) and drop through a thin platform. On the right: Punch (quick) and Kick (slower, but much stronger).",
          "With a keyboard: A and D move, W jumps, S drops down, J punches and K kicks.",
        ]
      : [
          "Move: A and D (or the arrow keys). Jump: W, Up or Space (jump again in the air!). Drop through a thin platform: S or Down.",
          "Punch: J (quick). Kick: K (slower, but much stronger). On a phone or tablet, use the buttons under the arena.",
        ]),
    "Each hit adds damage: the more damage, the further you fly. In each round everyone has 1 life: knock the others off the island! The last one standing wins the round. First to 3 round wins wins the match.",
    "Draw on the arena (when your ink bar is full): a straight line gives you a sword, a zigzag lightning, a circle a bomb. Then punch to use it. Draw a box in the sky and a block falls down!",
  ], (chatId) => joinStickRoom(chatId));
  // Or practise on your own first
  const practice = document.createElement("button");
  practice.className = "gameGo stickPractice";
  setIconLabel(practice, "person-standing", "Practise against Sunrise");
  practice.addEventListener("click", () => startStickPractice());
  screen.left.insertBefore(practice, screen.left.children[1] || null);
}

// ----- The screen (the same for a live game and practice) -----
// On the left, one big card: the title and chips, the arena, the buttons.
// On the right, three cards: Players, Controls, Game status.
function stickScreen(title, where) {
  const screen = gameScreen(title);
  screen.bar.classList.add("stickTopBar");
  screen.left.classList.add("stickLeft");
  const make = function (tag, className, words) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (words) el.textContent = words;
    return el;
  };
  const card = make("div", "stickCard");
  // The header: a little picture, the name, and the chips on the right
  const head = make("div", "stickHead");
  const titles = make("div", "stickTitles");
  const name = make("h2", "", "Stick Brawl");
  if (where) name.appendChild(make("span", "stickWhere", where));
  titles.append(name, make("p", "", "Knock your friends off the floating islands!"));
  const chips = make("div", "stickChips");
  const goal = make("span", "stickChip stickGoal");
  setIconLabel(goal, "trophy", "First to " + stickWinsNeeded + " wins");
  const roundChip = make("span", "stickChip stickRoundChip", "Round 1");
  const clock = screen.clock; // (the game screen's clock, moved into a chip)
  clock.classList.add("stickChip", "stickClock");
  setIconLabel(clock, "timer", stickClockWords(stickRoundTime));
  chips.append(goal, roundChip, clock);
  head.append(stickLogo(), titles, chips);
  // The arena: the canvas, the score chips (bottom left), and the cover
  // (for "3, 2, 1", round results and the winner card)
  const box = make("div", "stickBox");
  const canvas = make("canvas", "stickCanvas");
  canvas.width = stickW;
  canvas.height = stickH;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Stick Brawl arena");
  const scores = make("div", "stickScores");
  const cover = make("div", "padCover stickCover");
  box.append(canvas, scores, cover);
  // Buttons for touch screens (they also work with a mouse)
  const pads = make("div", "stickPads");
  const left = make("div", "stickPadGroup");
  const right = make("div", "stickPadGroup");
  const pad = function (group, key, iconName, label) {
    const b = make("button", "stickPad");
    b.title = label;
    b.setAttribute("aria-label", label);
    b.dataset.key = key;
    if (iconName) b.appendChild(iconElement(iconName));
    else b.textContent = label;
    group.appendChild(b);
  };
  pad(left, "left", "chevron-left", "Left");
  pad(left, "down", "chevron-down", "Drop down");
  pad(left, "right", "chevron-right", "Right");
  pad(right, "kick", null, "Kick");
  pad(right, "punch", null, "Punch");
  pad(right, "jump", "chevron-up", "Jump");
  pads.append(left, right);
  // The bar under the arena: Practice solo, Invite friends, Start
  const controls = make("div", "stickBottom");
  card.append(head, box, pads, controls);
  screen.left.appendChild(card);
  // The cards on the right
  const side = screen.side;
  side.classList.add("stickSide");
  const panel = function (words, iconEl) {
    const p = make("section", "stickPanel");
    const h = make("h3");
    h.append(iconEl, document.createTextNode(" " + words));
    p.appendChild(h);
    side.appendChild(p);
    return { p, h };
  };
  const who = panel("Players", iconElement("users"));
  const players = make("div", "stickPlayerList");
  players.id = "stickPlayers";
  who.p.appendChild(players);
  side.appendChild(stickKeysBar()); // (the Controls card: stickdraw.js)
  const state = panel("Game status", stickBarsIcon());
  const status = make("div", "stickStatus");
  status.id = "stickStatus";
  const islands = make("div", "stickIslands");
  const feed = make("div", "stickFeed");
  feed.id = "stickFeed";
  state.p.append(status, islands, feed);
  return { screen, canvas, ctx: canvas.getContext("2d"), cover, pads, players, playersTitle: who.h, controls, feed, status, islands, scores, roundChip };
}
// The little picture in the header: two stick people having a go
function stickLogo() {
  const holder = document.createElement("span");
  holder.className = "stickLogo";
  holder.innerHTML =
    '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
    '<g fill="none" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
    '<g stroke="#7b5cf0"><circle cx="21" cy="15" r="5.2" fill="#fff"/>' +
    '<path d="M20 20.5 17.5 33 M17.5 33 11 39.5 7.5 47 M17.5 33 24 38.5 22.5 47 M19.5 24.5 12.5 27 8.5 22.5 M19.5 24.5 27 25.5 32.5 22"/></g>' +
    '<g stroke="#f2697a"><circle cx="45" cy="19" r="5.2" fill="#fff"/>' +
    '<path d="M44 24.5 45.5 36 M45.5 36 40 41.5 37 48.5 M45.5 36 50.5 42 52.5 48.5 M44.5 28 37.5 30 34 26.5 M44.5 28 50.5 31.5 55 28.5"/></g>' +
    '<path d="M33.5 13.5 35 9 M37.5 15.5 41 12.5 M31 17.5 31.5 13" stroke="#ff922b"/>' +
    "</g></svg>";
  return holder;
}
// A small bar-chart icon for the Game status card (not in icons.js)
function stickBarsIcon() {
  const holder = document.createElement("template");
  holder.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 20v-5M10 20V10M15 20V6M20 20v-8"/></svg>';
  return holder.content.firstChild;
}
// 90 → "1:30"
function stickClockWords(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function newStickGame(practice) {
  return {
    practice,
    chatId: null,
    chat: null,
    link: null,
    here: [], // who's in the room: [{ id, name }]
    game: null, // { id, order, stage, by }
    fighters: {}, // id → fighter (yours, the others', the practice one)
    keys: {}, // keys held down: left, right, jump, down, punch, kick
    pressed: {}, // keys pressed since the last step (jump, punch, kick)
    timers: [],
    raf: 0,
    steps: 0,
    acc: 0,
    last: 0,
    startedAt: 0, // (when the first round's fight began)
    round: 0, // which round it is (1, 2, 3…)
    wins: {}, // id → rounds won
    roundOver: false, // (between rounds)
    roundStartedAt: 0, // (when this round's fight began: for the clock)
    waitingFor: 0, // (the round we're waiting for the host to decide)
    over: false,
    lastSent: "",
    lastSentAt: 0,
    hitCount: 0,
  };
}

// ----- Practice: you against Sunrise's stick person -----
function startStickPractice() {
  leaveGame();
  const ui = stickScreen("Stick Brawl · Practice", "Practice");
  const s = newStickGame(true);
  Object.assign(s, ui);
  stick = s;
  gameNow = { kind: "stick", stop: () => stopStick(s) };
  s.here = [
    { id: currentUser.id, name: currentUser.displayName },
    { id: "bot", name: "Sunrise" },
  ];
  listenStickKeys(s);
  stickSay("Practice: knock Sunrise's stick person off the island. First to 3 round wins!");
  beginStickGame({ id: "practice-" + Date.now().toString(36), order: [currentUser.id, "bot"], stage: Math.floor(Math.random() * stickStages.length), by: currentUser.id });
}

// ----- A live game in one of your chats -----
function joinStickRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const ui = stickScreen("Stick Brawl · " + chatTitle(chat), chatTitle(chat));
  const s = newStickGame(false);
  Object.assign(s, ui, { chatId, chat });
  stick = s;
  gameNow = {
    kind: "stick",
    withFriends: true, // (leaving asks first: games.js. Practice doesn't)
    stop() {
      if (stick === s) endGameInvite(s.chatId, "Stick Brawl"); // (you left: your invite stops)
      stopStick(s);
    },
  };
  listenStickKeys(s);
  try {
    s.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "stick" }, {
      news: (news) => onStickNews(s, news),
      people: function (list) {
        if (stick !== s) return;
        list = list.filter((p) => p.kind === "stick");
        const inOrder = list.slice().sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
        s.here = inOrder.slice(0, mostStickPlayers);
        if (!s.here.some((p) => p.id === currentUser.id)) s.here.push({ id: currentUser.id, name: currentUser.displayName });
        showStickPlayers(s);
        if (s.game && !s.over) checkStickWinner(s); // (someone left: maybe the round is over, or you're the host now)
      },
      status: function (status) {
        if (stick !== s) return;
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          stickSay("Can't join the game. (The server may need update 11: see docs/SETUP-ONLINE.md.)", "bad");
      },
    });
  } catch (problem) {
    stickSay(friendlyError(problem), "bad");
  }
  s.here = [{ id: currentUser.id, name: currentUser.displayName }];
  stickSay("You joined. Waiting for friends from " + chatTitle(chat) + "…");
  showStickPlayers(s);
  showStickLobby(s);
  drawStickArena(s, stickStages[0]);
  stickCover(s, "Waiting for players…");
}

function stopStick(s) {
  cancelAnimationFrame(s.raf);
  for (const t of s.timers) clearTimeout(t);
  s.timers = [];
  if (s.unlisten) s.unlisten();
  if (s.link) s.link.stop();
  s.link = null;
  if (stick === s) stick = null;
}

function stickSend(s, payload) {
  if (!s.link) return;
  payload.k = "stick";
  payload.g = s.game ? s.game.id : null;
  payload.r = s.round; // (which round: old news from an earlier round is ignored)
  s.link.send(payload);
}
function stickSay(text, kind, iconName) {
  const s = stick;
  if (!s) return;
  const line = document.createElement("div");
  line.className = "feedLine " + (kind || "");
  setIconLabel(line, iconName, text);
  s.feed.appendChild(line);
  s.feed.scrollTop = s.feed.scrollHeight;
}
function stickCover(s, words, iconName) {
  setIconLabel(s.cover, words ? iconName : null, words || "");
  s.cover.style.display = words ? "flex" : "none";
}
// A small card on the arena: "Sam wins round 1!"
function stickRoundCard(s, colour, big, small) {
  s.cover.textContent = "";
  const card = document.createElement("div");
  card.className = "stickRoundCard";
  const badge = document.createElement("span");
  badge.className = "stickRoundBadge";
  badge.style.setProperty("--c", colour || "var(--sr-deep)");
  badge.appendChild(iconElement(colour ? "crown" : "flag"));
  const title = document.createElement("b");
  title.textContent = big;
  const words = document.createElement("small");
  words.textContent = small;
  card.append(badge, title, words);
  s.cover.appendChild(card);
  s.cover.style.display = "flex";
}
function nameInStick(s, id) {
  if (id === "bot") return "Sunrise";
  if (id === currentUser.id) return "You";
  const here = s.here.find((p) => p.id === id);
  return nameOf(id, here && here.name);
}
function stickColourOf(s, id, i) {
  const f = s.fighters[id];
  return f ? f.colour : stickColours[i % stickColours.length];
}
// The one with the most round wins (null when nobody has won yet, or a tie)
function stickLeader(s) {
  let best = null;
  let most = 0;
  let tie = false;
  for (const [id, n] of Object.entries(s.wins || {})) {
    if (n > most) {
      best = id;
      most = n;
      tie = false;
    } else if (n === most && n > 0) tie = true;
  }
  return tie ? null : best;
}

// The players: the Players card, the Game status card, the score chips
// on the arena and the Round chip (all of them, every time)
function showStickPlayers(s) {
  const ids = s.game ? s.game.order : s.here.map((p) => p.id);
  const leader = stickLeader(s);
  const playing = s.game && !s.over;
  const face = function (id, i) {
    const el = document.createElement("span");
    el.className = "stickFace";
    el.style.setProperty("--c", stickColourOf(s, id, i));
    el.appendChild(iconElement(id === "bot" ? "sparkles" : "user"));
    return el;
  };
  // Players (N)
  s.playersTitle.lastChild.textContent = " Players (" + ids.length + ")";
  s.players.textContent = "";
  ids.forEach(function (id, i) {
    const f = s.fighters[id];
    const wins = (s.wins && s.wins[id]) || 0;
    const row = document.createElement("div");
    row.className = "stickPlayer";
    if (id === currentUser.id) row.classList.add("me");
    if (id !== "bot" && !s.here.some((p) => p.id === id)) row.classList.add("gone");
    if (playing && f && f.lives <= 0) row.classList.add("out");
    const name = document.createElement("span");
    name.className = "stickName";
    name.textContent = nameInStick(s, id);
    row.append(face(id, i), name);
    if (playing && f) {
      const dmg = document.createElement("small");
      dmg.className = "stickDmg";
      dmg.textContent = f.lives > 0 ? Math.round(f.dmg) + "%" : "out";
      row.appendChild(dmg);
    }
    const count = document.createElement("span");
    count.className = id === leader ? "stickWins stickLeadPill" : "stickWins";
    setIconLabel(count, id === leader ? "crown" : null, wins + (wins === 1 ? " win" : " wins"));
    row.appendChild(count);
    s.players.appendChild(row);
  });
  // Game status: the round, and 3 dots each (filled = rounds won)
  s.status.textContent = "";
  const box = document.createElement("div");
  box.className = "stickRoundBox";
  const big = document.createElement("b");
  big.textContent = s.game ? "Round " + Math.max(1, s.round) : "Ready?";
  const small = document.createElement("small");
  small.textContent = "First to " + stickWinsNeeded + " wins";
  box.append(big, small);
  const dots = document.createElement("div");
  dots.className = "stickWinRows";
  ids.forEach(function (id, i) {
    const col = document.createElement("div");
    col.className = "stickWinCol";
    col.title = nameInStick(s, id);
    const row = document.createElement("span");
    row.className = "stickWinDots";
    const wins = (s.wins && s.wins[id]) || 0;
    for (let n = 0; n < stickWinsNeeded; n++) {
      const dot = document.createElement("i");
      dot.className = "stickWinDot" + (n < wins ? " won" : "");
      dot.style.setProperty("--c", stickColourOf(s, id, i));
      row.appendChild(dot);
    }
    col.append(face(id, i), row);
    dots.appendChild(col);
  });
  s.status.append(box, dots);
  // The score chips on the arena (only in a game)
  s.scores.textContent = "";
  if (s.game)
    ids.forEach(function (id, i) {
      const chip = document.createElement("span");
      chip.className = "stickScore";
      const dot = document.createElement("i");
      dot.style.background = stickColourOf(s, id, i);
      chip.appendChild(dot);
      if (id === leader) chip.appendChild(iconElement("crown"));
      const n = document.createElement("b");
      n.textContent = String((s.wins && s.wins[id]) || 0);
      chip.appendChild(n);
      s.scores.appendChild(chip);
    });
  s.roundChip.textContent = "Round " + Math.max(1, s.round);
}

// The bar under the arena (Practice solo, Invite friends, Start or Play
// again), and the island to play on (before a live game)
function showStickLobby(s) {
  s.controls.textContent = "";
  const playing = s.game && !s.over;
  const solo = document.createElement("button");
  solo.className = "stickOutline";
  setIconLabel(solo, "user", "Practice solo");
  solo.addEventListener("click", () => startStickPractice());
  const invite = document.createElement("button");
  invite.className = "stickOutline";
  setIconLabel(invite, "users", "Invite friends");
  invite.addEventListener("click", async function () {
    if (s.practice) {
      openStickLobby(); // (pick a chat to play in)
      return;
    }
    invite.disabled = true;
    try {
      await sendGameInvite(s.chatId, "Stick Brawl"); // (invites.js)
      stickSay("Invite sent to " + chatTitle(s.chat) + ".");
    } catch (problem) {
      stickSay(friendlyError(problem), "bad");
      invite.disabled = false;
    }
  });
  const gap = document.createElement("span");
  gap.className = "stickGap";
  const start = document.createElement("button");
  start.className = "gameGo stickGo";
  start.id = "stickStart";
  if (s.practice) {
    setIconLabel(start, "rotate-ccw", playing ? "Start again" : "Play again");
    start.addEventListener("click", () => startStickPractice());
  } else if (playing) {
    setIconLabel(start, "swords", "Playing…");
    start.disabled = true;
  } else {
    setIconLabel(start, s.over ? "rotate-ccw" : "play", s.over ? "Play again" : "Start");
    start.addEventListener("click", function () {
      if (s.here.length < 2) {
        stickSay("You need at least 2 players. Invite friends, or practise against Sunrise!", "bad");
        return;
      }
      const game = {
        id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        order: s.here.map((p) => p.id).slice(0, mostStickPlayers),
        stage: s.stagePick || 0,
        by: currentUser.id,
      };
      stickSend(s, { t: "start", game });
      beginStickGame(game);
    });
  }
  s.controls.append(solo, invite, gap, start);
  // Which island (live games, between matches)
  s.islands.textContent = "";
  if (s.practice || playing) return;
  const label = document.createElement("small");
  label.textContent = "Island:";
  const row = document.createElement("div");
  row.className = "choiceRow";
  stickStages.forEach(function (st, n) {
    const b = document.createElement("button");
    b.textContent = st.name;
    b.classList.toggle("on", n === (s.stagePick || 0));
    b.addEventListener("click", function () {
      s.stagePick = n;
      for (const x of row.children) x.classList.toggle("on", x === b);
      if (!s.game || s.over) drawStickArena(s, stickStages[n]);
    });
    row.appendChild(b);
  });
  s.islands.append(label, row);
}

// ----- Starting -----
function makeFighter(id, i, stage) {
  const f = {
    id,
    colour: stickColours[i % stickColours.length],
    kos: 0,
  };
  resetStickFighter(f, i, stage);
  return f;
}
// Back to the start of a round: in the sky over your spot, no damage
function resetStickFighter(f, i, stage) {
  const x = stage.spawns[i % stage.spawns.length];
  Object.assign(f, {
    x,
    y: 80,
    vx: 0,
    vy: 0,
    face: x < stickW / 2 ? 1 : -1,
    ground: false,
    jumps: 0,
    dmg: 0,
    lives: stickLives,
    move: null, // "punch", "kick" or "sword"
    moveT: 0,
    rest: 0, // (steps before the next move)
    hurt: 0, // (steps you can't move after a hit)
    safe: 90, // (steps nobody can hit you: just appeared)
    hitIds: new Set(), // (who this move already hit)
    lastHitBy: null,
    lastHitAt: 0,
    outSince: 0,
    flash: 0,
    weapon: null,
    weaponPts: null,
    // (others: where their device last said they were)
    target: null,
    // (only for drawing: how the body moves)
    pose: null,
    spin: 0,
  });
}
function beginStickGame(game) {
  const s = stick;
  if (!s) return;
  for (const t of s.timers) clearTimeout(t); // (an old game's countdown)
  s.timers = [];
  const stage = stickStages[game.stage] || stickStages[0];
  s.game = { ...game, stage: stickStages.indexOf(stage) };
  s.stage = stage;
  s.over = false;
  s.fighters = {};
  game.order.forEach((id, i) => (s.fighters[id] = makeFighter(id, i, stage)));
  s.wins = {};
  for (const id of game.order) s.wins[id] = 0;
  s.round = 0;
  s.startedAt = 0;
  s.me = s.fighters[currentUser.id] || null; // (null: you're watching)
  if (game.order.includes("bot")) s.bot = { think: 0, plan: 0 };
  if (!s.practice) stickSay(nameInStick(s, game.by) + " started a game on " + stage.name + ".", "big", "swords");
  showStickLobby(s);
  startStickRound(s, 1);
  cancelAnimationFrame(s.raf);
  s.last = performance.now();
  s.acc = 0;
  s.raf = requestAnimationFrame((t) => stickFrame(s, t));
  s.canvas.focus({ preventScroll: true });
}
// A new round: everyone back in the sky, no damage, the arena cleared
function startStickRound(s, n) {
  const gameId = s.game.id;
  s.round = n;
  s.roundOver = false;
  s.roundStartedAt = 0;
  s.waitingFor = 0;
  s.game.order.forEach((id, i) => resetStickFighter(s.fighters[id], i, s.stage));
  // Drawn things (stickdraw.js): gone, and the ink is full again
  Object.assign(s, { blocks: [], bombs: [], booms: [], zaps: [], sparks: [], ink: 1, inkShake: 0, note: null, drawing: null, thingCount: s.thingCount || 0 });
  s.clockWords = "";
  setIconLabel(s.screen.clock, "timer", stickClockWords(stickRoundTime));
  s.screen.clock.classList.remove("hurry");
  showStickPlayers(s);
  if (n > 1) stickSay("Round " + n + "!", "big", "flag");
  // 3, 2, 1, Fight! (the first round), or "Round 2", Fight!
  s.frozen = true;
  const steps = n === 1 ? ["3", "2", "1"] : ["Round " + n];
  const count = function () {
    if (stick !== s || !s.game || s.game.id !== gameId || s.round !== n || s.over) return;
    if (steps.length) {
      stickCover(s, steps.shift());
      s.timers.push(setTimeout(count, n === 1 ? 700 : 900));
    } else {
      stickCover(s, "Fight!");
      s.frozen = false;
      s.roundStartedAt = Date.now();
      if (!s.startedAt) s.startedAt = s.roundStartedAt;
      s.timers.push(setTimeout(() => stick === s && s.round === n && !s.roundOver && !s.over && stickCover(s, ""), 600));
    }
  };
  count();
}

// ----- Keys and buttons -----
const stickKeyNames = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  ArrowDown: "down",
  KeyS: "down",
  KeyJ: "punch",
  KeyF: "punch",
  KeyK: "kick",
  KeyG: "kick",
};
function listenStickKeys(s) {
  const typing = (e) => e.target && e.target.closest && e.target.closest("input, textarea, [contenteditable], dialog");
  const down = function (e) {
    const key = stickKeyNames[e.code];
    if (!key || typing(e) || stick !== s) return;
    e.preventDefault();
    if (!s.keys[key]) s.pressed[key] = true;
    s.keys[key] = true;
  };
  const up = function (e) {
    const key = stickKeyNames[e.code];
    if (key) s.keys[key] = false;
  };
  const blur = () => (s.keys = {});
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", blur);
  // The on-screen buttons: held down = key held down
  const held = new Map(); // pointer id → key
  const press = function (e) {
    const b = e.target.closest(".stickPad");
    if (!b) return;
    e.preventDefault();
    const key = b.dataset.key;
    held.set(e.pointerId, key);
    if (!s.keys[key]) s.pressed[key] = true;
    s.keys[key] = true;
    b.classList.add("down");
    try {
      b.releasePointerCapture(e.pointerId);
    } catch (problem) {
      // (fine)
    }
  };
  const release = function (e) {
    const key = held.get(e.pointerId);
    if (!key) return;
    held.delete(e.pointerId);
    if (![...held.values()].includes(key)) {
      s.keys[key] = false;
      const b = s.pads.querySelector('[data-key="' + key + '"]');
      if (b) b.classList.remove("down");
    }
  };
  s.pads.addEventListener("pointerdown", press);
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  s.pads.addEventListener("contextmenu", (e) => e.preventDefault());
  listenStickDrawing(s); // (drawing on the arena: stickdraw.js)
  s.unlisten = function () {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", blur);
    window.removeEventListener("pointerup", release);
    window.removeEventListener("pointercancel", release);
  };
}

// ----- Each frame -----
function stickFrame(s, now) {
  if (stick !== s) return;
  s.acc += Math.min(200, now - s.last);
  s.last = now;
  let steps = 0;
  while (s.acc >= stickStep && steps < 12) {
    stickTick(s);
    s.acc -= stickStep;
    steps++;
  }
  if (steps === 12) s.acc = 0; // (the tab was asleep: don't rush to catch up)
  drawStick(s);
  s.raf = requestAnimationFrame((t) => stickFrame(s, t));
}

function stickTick(s) {
  s.steps++;
  if (!s.game) return;
  const me = s.me;
  if (!s.frozen && !s.over) {
    if (me && me.lives > 0) {
      moveFighter(s, me, s.keys, s.pressed);
      checkMyHits(s, me);
      checkFall(s, me);
    }
    if (s.bot && s.fighters.bot && s.fighters.bot.lives > 0 && !s.frozen) {
      const bot = s.fighters.bot;
      const wants = botKeys(s, bot);
      moveFighter(s, bot, wants.keys, wants.pressed);
      checkBotHits(s, bot);
      checkFall(s, bot);
    }
    checkStickClock(s);
    if (!s.frozen) tickStickThings(s); // (ink, blocks, bombs: stickdraw.js)
  }
  s.pressed = {};
  // The others: slide smoothly to where their device says they are
  for (const f of Object.values(s.fighters)) if (f !== me && f.id !== "bot") followFighter(f);
  // Tell the others where you are
  if (me && s.link && s.steps % stickSendEvery === 0) sendMyFighter(s, me);
}

// Running, jumping, landing, moves
function moveFighter(s, f, keys, pressed) {
  if (f.safe > 0) f.safe--;
  if (f.rest > 0) f.rest--;
  if (f.flash > 0) f.flash--;
  const free = f.hurt <= 0;
  if (f.hurt > 0) f.hurt--;
  // Left and right
  const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  const busy = f.move && f.ground; // (standing still while punching on the ground)
  if (free && dir && !busy) {
    f.vx += dir * (f.ground ? 1.1 : 0.6);
    const top = 5.6;
    if (Math.abs(f.vx) > top && Math.sign(f.vx) === dir) f.vx = dir * Math.max(top, Math.abs(f.vx) * 0.92);
    if (!f.move) f.face = dir;
  } else if (f.ground) f.vx *= free ? 0.72 : 0.9;
  else f.vx *= 0.985;
  // Jump (and once more in the air)
  if (free && pressed.jump && f.jumps < 2) {
    f.vy = f.jumps === 0 ? -12.5 : -11;
    f.jumps++;
    f.ground = false;
    f.dropUntil = 0;
  }
  // Drop through a thin platform
  if (free && pressed.down && f.ground && !f.onThick) f.dropUntil = s.steps + 12;
  if (!f.ground && keys.down && f.vy > 0) f.vy = Math.min(f.vy + 0.6, 16); // (fall faster)
  // Moves
  if (free && !f.move && f.rest <= 0 && pressed.punch && useStickWeapon(s, f)) pressed = {}; // (threw a bomb or zapped)
  if (free && !f.move && f.rest <= 0 && (pressed.punch || pressed.kick)) {
    f.move = pressed.kick ? "kick" : f.weapon === "sword" ? "sword" : "punch";
    f.moveT = 0;
    f.hitIds = new Set();
    if (dir) f.face = dir;
  }
  if (f.move) {
    f.moveT++;
    const m = stickMoves[f.move];
    if (f.moveT >= m.time) {
      f.rest = m.rest;
      f.move = null;
    }
  }
  // Falling, and landing on platforms (only from above)
  const wasY = f.y;
  f.vy = Math.min(f.vy + 0.62, 15);
  f.x += f.vx;
  f.y += f.vy;
  f.ground = false;
  f.onThick = false;
  if (f.vy >= 0) {
    for (const p of stickPlatforms(s)) {
      if (f.x < p.x - 6 || f.x > p.x + p.w + 6) continue;
      if (!p.thick && f.dropUntil && s.steps < f.dropUntil) continue;
      if (wasY <= p.y + 1 && f.y >= p.y) {
        f.y = p.y;
        f.vy = 0;
        f.ground = true;
        f.onThick = Boolean(p.thick);
        f.jumps = 0;
        break;
      }
    }
  }
}

// Where the punch or kick lands (or null when it can't hit right now)
function hitSpot(f) {
  if (!f.move) return null;
  const m = stickMoves[f.move];
  if (f.moveT < m.from || f.moveT > m.to) return null;
  return { x: f.x + f.face * m.reach, y: f.y - m.height, r: f.move === "kick" ? 24 : f.move === "sword" ? 28 : 20, m };
}
function touches(spot, f) {
  // (a stick person is about 24 wide and 70 tall)
  const nx = Math.max(f.x - 12, Math.min(spot.x, f.x + 12));
  const ny = Math.max(f.y - 70, Math.min(spot.y, f.y));
  return (spot.x - nx) ** 2 + (spot.y - ny) ** 2 <= spot.r * spot.r;
}
// Your move touched someone: tell them (they fly on their own device)
function checkMyHits(s, me) {
  const spot = hitSpot(me);
  if (!spot) return;
  for (const f of Object.values(s.fighters)) {
    if (f === me || f.lives <= 0 || f.safe > 0 || me.hitIds.has(f.id) || !touches(spot, f)) continue;
    me.hitIds.add(f.id);
    const hit = { dir: me.face, power: spot.m.power, knock: spot.m.knock, move: me.move };
    if (f.id === "bot") getHit(s, f, me.id, hit);
    else {
      stickSend(s, { t: "hit", to: f.id, from: me.id, n: ++s.hitCount, ...hit });
      f.flash = 8; // (a little flash straight away)
    }
    stickSpark(s, spot.x, spot.y, me.colour);
  }
}
function checkBotHits(s, bot) {
  const spot = hitSpot(bot);
  const me = s.me;
  if (!spot || !me || me.lives <= 0 || me.safe > 0 || bot.hitIds.has(me.id) || !touches(spot, me)) return;
  bot.hitIds.add(me.id);
  getHit(s, me, "bot", { dir: bot.face, power: spot.m.power, knock: spot.m.knock, move: bot.move });
  stickSpark(s, spot.x, spot.y, bot.colour);
}
// You were hit: more damage, and fly (further when you have more damage)
function getHit(s, f, by, hit) {
  if (f.lives <= 0 || f.safe > 0) return;
  const move = stickMoves[hit.move] || stickMoves.punch;
  f.dmg = Math.min(999, f.dmg + move.power);
  const fly = move.knock + f.dmg * ({ kick: 0.11, bomb: 0.12, sword: 0.09, zap: 0.09, block: 0.08 }[hit.move] || 0.075);
  f.vx = (hit.dir >= 0 ? 1 : -1) * fly;
  f.vy = -Math.min(18, 3.5 + fly * 0.55);
  f.ground = false;
  f.hurt = Math.min(40, 8 + Math.round(f.dmg / 12));
  f.move = null;
  f.lastHitBy = by;
  f.lastHitAt = Date.now();
  f.flash = 8;
  if (f === s.me || f.id === "bot") showStickPlayers(s);
}

// Off the island: out until the next round (you only have 1 life)
function checkFall(s, f) {
  if (f.y < stickH + 140 && f.x > -180 && f.x < stickW + 180 && f.y > -500) return;
  f.lives = 0;
  const by = f.lastHitBy && Date.now() - f.lastHitAt < 6000 ? f.lastHitBy : null;
  if (by && s.fighters[by]) s.fighters[by].kos++;
  if (s.link) stickSend(s, { t: "ko", id: f.id, by, l: f.lives });
  sayKnockOut(s, f.id, by);
  respawn(s, f);
  showStickPlayers(s);
  checkStickWinner(s);
}
function sayKnockOut(s, id, by) {
  const who = nameInStick(s, id);
  const words = by ? nameInStick(s, by) + " knocked " + (id === currentUser.id ? "you" : who) + " off!" : who + " fell off!";
  stickSay(words, "", "swords");
}
// Out of the round: off the screen until the next one
function respawn(s, f) {
  f.weapon = f.weaponPts = null; // (you lose what you drew)
  f.move = null;
  f.lastHitBy = null;
  if (f.lives <= 0) {
    f.y = stickH + 400;
    f.vx = f.vy = 0;
    return;
  }
  const i = s.game.order.indexOf(f.id);
  f.x = s.stage.spawns[i % s.stage.spawns.length];
  f.y = 40;
  f.vx = f.vy = 0;
  f.dmg = 0;
  f.hurt = 0;
  f.safe = 120;
}

// ----- Sending and hearing -----
function sendMyFighter(s, me) {
  const state = [Math.round(me.x), Math.round(me.y), +me.vx.toFixed(1), +me.vy.toFixed(1), me.face, me.move || "", me.moveT, Math.round(me.dmg), me.lives, me.hurt > 0 ? 1 : 0, me.safe > 0 ? 1 : 0, me.weapon || "", me.ground ? 1 : 0];
  const words = JSON.stringify(state);
  // (standing still: only once a second)
  if (words === s.lastSent && Date.now() - s.lastSentAt < 1000) return;
  s.lastSent = words;
  s.lastSentAt = Date.now();
  // (a broadcast doesn't say who sent it: "by" does)
  stickSend(s, { t: "p", by: me.id, s: state });
}
function num(value, low, high) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(low, Math.min(high, n)) : low;
}
function onStickNews(s, news) {
  if (stick !== s || !news || typeof news !== "object" || news.k !== "stick") return;
  if (news.t === "start" && news.game && Array.isArray(news.game.order)) {
    beginStickGame({
      id: String(news.game.id),
      order: news.game.order.map(String).slice(0, mostStickPlayers),
      stage: num(news.game.stage, 0, stickStages.length - 1) | 0,
      by: String(news.game.by),
    });
    return;
  }
  if (!s.game || news.g !== s.game.id) return;
  if (news.t === "round") {
    onStickRoundNews(s, news);
    return;
  }
  if (news.r !== undefined && news.r !== s.round) return; // (from another round)
  if (news.t === "p" && Array.isArray(news.s) && typeof news.by === "string") {
    const f = s.fighters[news.by];
    if (!f || f === s.me) return;
    const st = news.s;
    f.target = {
      x: num(st[0], -600, stickW + 600),
      y: num(st[1], -900, stickH + 900),
      vx: num(st[2], -40, 40),
      vy: num(st[3], -40, 40),
      at: performance.now(),
    };
    f.vx = f.target.vx; // (for drawing: running, flying)
    f.vy = f.target.vy;
    f.face = st[4] === -1 ? -1 : 1;
    const move = stickMoves[st[5]] ? st[5] : null;
    if (move !== f.move) f.hitIds = new Set();
    f.move = move;
    f.moveT = num(st[6], 0, 60);
    const dmg = num(st[7], 0, 999);
    const changed = Math.round(f.dmg) !== dmg;
    if (f.lives > 0) f.dmg = dmg;
    // (they say they're out, but their "ko" never came: after a moment,
    // count them out anyway, so the round can't get stuck)
    const lives = num(st[8], 0, stickLives) | 0;
    if (lives > 0 || f.lives <= 0) f.outSince = 0;
    else if (!f.outSince) f.outSince = Date.now();
    else if (Date.now() - f.outSince > 1500) stickOut(s, f, null);
    f.hurt = st[9] ? 2 : 0;
    f.safe = st[10] ? 2 : 0;
    f.ground = Boolean(st[12]);
    // What they hold (what they drew: the drawing itself came with "arm")
    const weapon = ["sword", "zap", "bomb"].includes(st[11]) ? st[11] : null;
    if (weapon !== f.weapon) {
      f.weapon = weapon;
      if (!weapon) f.weaponPts = null;
    }
    if (changed) showStickPlayers(s);
    return;
  }
  if (news.t === "hit" && news.to === currentUser.id && s.me) {
    getHit(s, s.me, String(news.from), { dir: num(news.dir, -1, 1), move: ["kick", "sword"].includes(news.move) ? news.move : "punch" });
    return;
  }
  if (["arm", "block", "bomb", "zap"].includes(news.t)) {
    onStickDrawNews(s, news); // (stickdraw.js)
    return;
  }
  if (news.t === "ko" && typeof news.id === "string" && s.fighters[news.id] && news.id !== currentUser.id) {
    const by = typeof news.by === "string" && s.fighters[news.by] ? news.by : null;
    stickOut(s, s.fighters[news.id], by);
  }
}
// Someone else fell off (their device said so): out of this round
function stickOut(s, f, by) {
  if (f.lives <= 0) return; // (already out)
  f.lives = 0;
  f.outSince = 0;
  f.weapon = f.weaponPts = null;
  if (by) s.fighters[by].kos++;
  sayKnockOut(s, f.id, by);
  f.target = { x: f.x, y: stickH + 400, vx: 0, vy: 0, at: performance.now() };
  showStickPlayers(s);
  checkStickWinner(s);
}

// Slide towards where they are (guessing ahead a little from their speed)
function followFighter(f) {
  const t = f.target;
  if (f.flash) f.flash--;
  if (!t) return;
  const ahead = Math.min(150, performance.now() - t.at) / stickStep;
  const x = t.x + t.vx * ahead;
  const y = t.y + Math.min(t.vy * ahead, 60);
  if (Math.abs(x - f.x) > 160 || Math.abs(y - f.y) > 160) {
    f.x = x;
    f.y = y;
  } else {
    f.x += (x - f.x) * 0.35;
    f.y += (y - f.y) * 0.35;
  }
  if (f.move) f.moveT++;
}

// ----- Sunrise's stick person (practice) -----
function botKeys(s, bot) {
  const me = s.me;
  const keys = {};
  const pressed = {};
  const b = s.bot;
  if (!me || me.lives <= 0 || bot.hurt > 0) return { keys, pressed };
  const stage = s.stage;
  const main = stage.platforms.filter((p) => p.thick);
  const onMain = main.find((p) => bot.x > p.x && bot.x < p.x + p.w);
  // Off the island? Head back and jump
  if (!onMain && bot.y > stage.platforms[0].y - 10) {
    const centre = stickW / 2;
    keys[bot.x < centre ? "right" : "left"] = true;
    if (bot.vy > 0 && bot.jumps < 2) pressed.jump = true;
    return { keys, pressed };
  }
  const dx = me.x - bot.x;
  const dy = me.y - bot.y;
  b.think--;
  if (Math.abs(dx) > 34) keys[dx > 0 ? "right" : "left"] = true;
  // Don't walk off the edge after you
  const ahead = bot.x + Math.sign(dx) * 40;
  if (bot.ground && !stage.platforms.some((p) => ahead > p.x && ahead < p.x + p.w && Math.abs(p.y - bot.y) < 4) && me.y >= bot.y - 4) {
    keys.left = keys.right = false;
  }
  if (dy < -60 && bot.ground && Math.abs(dx) < 160 && Math.random() < 0.08) pressed.jump = true;
  if (dy > 40 && bot.ground && Math.abs(dx) < 90 && Math.random() < 0.05) pressed.down = true;
  if (Math.abs(dx) < 52 && Math.abs(dy) < 50 && b.think <= 0 && me.safe <= 0) {
    if (dx) bot.face = dx > 0 ? 1 : -1;
    pressed[Math.random() < 0.3 ? "kick" : "punch"] = true;
    b.think = 22 + Math.floor(Math.random() * 30); // (not too fast: it's practice)
  }
  return { keys, pressed };
}

// ----- Rounds and the end -----
// Who decides when a round ends: the one who pressed Start, or (if they
// left) the next player in the game who's still here
function stickHost(s) {
  if (!s.game || s.practice) return currentUser.id;
  const ids = [s.game.by, ...s.game.order];
  return ids.find((id) => s.here.some((p) => p.id === id)) || currentUser.id;
}
// The players still in the game (in the room), and the ones still in the round
function stickPresent(s) {
  return s.game.order.filter((id) => s.fighters[id] && (id === "bot" || s.here.some((p) => p.id === id)));
}
function stickAlive(s) {
  return stickPresent(s).filter((id) => s.fighters[id].lives > 0);
}
// Is the round (or the match) over? (after a fall, or when someone leaves)
function checkStickWinner(s) {
  if (!s.game || s.over) return;
  const present = stickPresent(s);
  if (present.length < 2) {
    // Everyone else left: the match is over
    endStickGame(s, present);
    return;
  }
  if (s.roundOver) return;
  const alive = stickAlive(s);
  if (alive.length > 1) return;
  const winner = alive[0] || null;
  if (stickHost(s) === currentUser.id) {
    decideStickRound(s, s.round, winner, false);
    return;
  }
  // Not the host: wait for the host's word, but don't get stuck if it
  // never comes (then decide here)
  if (s.waitingFor === s.round) return;
  const n = s.round;
  const gameId = s.game.id;
  s.waitingFor = n;
  s.timers.push(
    setTimeout(function () {
      if (stick !== s || !s.game || s.game.id !== gameId || s.round !== n || s.roundOver || s.over) return;
      const still = stickAlive(s);
      if (still.length > 1) {
        s.waitingFor = 0;
        return;
      }
      decideStickRound(s, n, still[0] || null, false);
    }, 2500),
  );
}
// The round clock: when it runs out, the least damage wins the round
function checkStickClock(s) {
  if (!s.roundStartedAt || s.roundOver || s.over) return;
  const late = Date.now() - s.roundStartedAt - stickRoundTime * 1000;
  if (late < 0) return;
  // (the host decides; the others only if the host's word doesn't come)
  if (stickHost(s) !== currentUser.id && late < 2500) return;
  const alive = stickAlive(s).map((id) => s.fighters[id]);
  alive.sort((a, b) => a.dmg - b.dmg);
  const tie = alive.length > 1 && Math.round(alive[0].dmg) === Math.round(alive[1].dmg);
  decideStickRound(s, s.round, alive.length && !tie ? alive[0].id : null, true);
}
// Decide round n: tell everyone (with everyone's wins), then show it
function decideStickRound(s, n, winner, timeUp) {
  if (s.over || s.roundOver || n !== s.round) return;
  const wins = { ...s.wins };
  if (winner) wins[winner] = (wins[winner] || 0) + 1;
  stickSend(s, { t: "round", n, w: winner || "", wins, up: timeUp ? 1 : 0 });
  applyStickRound(s, n, winner, wins, timeUp);
}
// The host said who won a round
function onStickRoundNews(s, news) {
  const n = num(news.n, 1, 999) | 0;
  if (s.over || n < s.round) return;
  const wins = {};
  for (const id of s.game.order) wins[id] = num(news.wins && news.wins[id], 0, stickWinsNeeded) | 0;
  const winner = typeof news.w === "string" && s.fighters[news.w] ? news.w : null;
  if (n === s.round && s.roundOver) {
    // (we'd already decided it here: the host's wins count)
    s.wins = wins;
    showStickPlayers(s);
    const champ = s.game.order.find((id) => wins[id] >= stickWinsNeeded);
    if (champ) endStickGame(s, [champ]);
    return;
  }
  applyStickRound(s, n, winner, wins, Boolean(news.up));
}
function applyStickRound(s, n, winner, wins, timeUp) {
  const gameId = s.game.id;
  s.round = n;
  s.roundOver = true;
  s.frozen = true;
  s.drawing = null;
  s.wins = wins;
  if (timeUp) stickSay("Time's up!", "big", "timer");
  const words = winner ? (winner === currentUser.id ? "You win" : nameInStick(s, winner) + " wins") + " round " + n + "!" : "Nobody wins round " + n + ".";
  stickSay(words, winner ? "good" : "", "crown");
  showStickPlayers(s);
  // Someone has 3 wins: the match is over
  const champ = s.game.order.find((id) => (wins[id] || 0) >= stickWinsNeeded);
  if (champ) {
    endStickGame(s, [champ]);
    return;
  }
  const f = winner && s.fighters[winner];
  stickRoundCard(s, f && f.colour, words, timeUp ? "Time's up! Next round in a moment…" : "Next round in a moment…");
  s.timers.push(
    setTimeout(function () {
      if (stick !== s || !s.game || s.game.id !== gameId || s.round !== n || s.over) return;
      startStickRound(s, n + 1);
    }, 2300),
  );
}
// The match is over: the winner card
function endStickGame(s, winners) {
  if (s.over) return;
  s.over = true;
  s.frozen = true;
  s.roundOver = true;
  if (!s.practice) endGameInvite(s.chatId, "Stick Brawl");
  const card = document.createElement("div");
  card.className = "guessWinners stickWinnerCard";
  const cup = document.createElement("div");
  cup.className = "winnerCup";
  cup.appendChild(iconElement("trophy"));
  const title = document.createElement("h3");
  const iWon = winners.includes(currentUser.id);
  title.textContent =
    winners.length === 0
      ? "Nobody's left!"
      : winners.length > 1
        ? "It's a tie!"
        : iWon
          ? "You win!"
          : nameInStick(s, winners[0]) + " wins!";
  const list = document.createElement("ol");
  list.className = "winnerList";
  const winsOf = (f) => (s.wins && s.wins[f.id]) || 0;
  const ranked = s.game.order
    .map((id) => s.fighters[id])
    .filter(Boolean)
    .sort((a, b) => (winners.includes(b.id) ? 1 : 0) - (winners.includes(a.id) ? 1 : 0) || winsOf(b) - winsOf(a) || b.kos - a.kos);
  for (const f of ranked) {
    const row = document.createElement("li");
    if (f.id === currentUser.id) row.className = "me";
    const dot = document.createElement("span");
    dot.className = "stickDot";
    dot.style.background = f.colour;
    const name = document.createElement("span");
    name.className = "winnerName";
    name.textContent = nameInStick(s, f.id);
    const wins = document.createElement("small");
    wins.className = "stickCardWins";
    wins.textContent = winsOf(f) + (winsOf(f) === 1 ? " win" : " wins");
    const kos = document.createElement("b");
    kos.textContent = f.kos + " KO";
    row.append(dot, name, wins, kos);
    list.appendChild(row);
  }
  card.append(cup, title, list);
  if (!s.practice) card.appendChild(rematchButton("stickStart")); // (games.js)
  s.cover.textContent = "";
  s.cover.appendChild(card);
  s.cover.style.display = "flex";
  stickSay(title.textContent, "big", "trophy");
  if (iWon && winners.length === 1) {
    const wins = (gameBests()["stick-best"] || 0) + 1;
    keepBest("stick-best", wins);
  }
  if (!s.practice && s.fighters[currentUser.id]) recordGame("stick", iWon && winners.length === 1); // (your profile: games.js)
  showStickPlayers(s);
  showStickLobby(s);
}

// ----- Drawing the arena -----
// The sky, clouds and islands never move, so they're painted once into a
// hidden canvas, then copied onto the arena each frame (much faster)
function drawStickArena(s, stage) {
  if (!s.arena || s.arena.stage !== stage) {
    const canvas = document.createElement("canvas");
    canvas.width = stickW;
    canvas.height = stickH;
    paintStickArena(canvas.getContext("2d"), stage);
    s.arena = { stage, canvas };
  }
  s.ctx.drawImage(s.arena.canvas, 0, 0);
}
function paintStickArena(c, stage) {
  const look = stage.look;
  const sky = c.createLinearGradient(0, 0, 0, stickH);
  sky.addColorStop(0, look.sky[0]);
  sky.addColorStop(1, look.sky[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, stickW, stickH);
  // Little stars (Night Bridge)
  if (look.stars) {
    c.fillStyle = "rgba(255, 255, 255, 0.85)";
    for (let i = 0; i < 40; i++) {
      const x = (i * 241) % stickW;
      const y = (i * 97) % 260;
      c.beginPath();
      c.arc(x, y, i % 3 === 0 ? 1.8 : 1.1, 0, Math.PI * 2);
      c.fill();
    }
  }
  // Big soft cloud banks along the bottom (two layers)
  for (const [colour, y, step, size] of [
    [look.bank[0], 470, 150, 95],
    [look.bank[1], 515, 120, 70],
  ]) {
    c.fillStyle = colour;
    for (let x = -40, i = 0; x < stickW + 100; x += step, i++) {
      c.beginPath();
      c.arc(x, y + (i % 2) * 18, size + (i % 3) * 14, 0, Math.PI * 2);
      c.fill();
    }
  }
  // Soft clouds in the sky
  for (const [x, y, size] of [
    [130, 95, 34],
    [770, 85, 42],
    [600, 175, 20],
    [330, 150, 16],
    [880, 230, 22],
  ])
    stickCloud(c, x, y, size, look.cloud);
  // The islands
  for (const p of stage.platforms) stickIsland(c, p, look);
}
// A puffy cloud with a flat bottom (a shade underneath, then the cloud)
function stickCloud(c, x, y, size, colours) {
  for (const [colour, dy] of [
    [colours[1], 5],
    [colours[0], 0],
  ]) {
    c.fillStyle = colour;
    c.beginPath();
    c.arc(x - size * 0.9, y + dy, size * 0.5, 0, Math.PI * 2);
    c.arc(x - size * 0.25, y - size * 0.3 + dy, size * 0.72, 0, Math.PI * 2);
    c.arc(x + size * 0.55, y - size * 0.12 + dy, size * 0.58, 0, Math.PI * 2);
    c.arc(x + size * 1.15, y + dy, size * 0.42, 0, Math.PI * 2);
    c.fill();
    roundBox(c, x - size * 1.4, y + dy - size * 0.1, size * 3, size * 0.55, size * 0.27);
    c.fill();
  }
}
// One floating island: a flat, light top, and a rock underneath made of
// many flat faces (lighter on the left, darker on the right and lower down)
function stickIsland(c, p, look) {
  const thick = p.thick;
  const lid = thick ? 16 : 12; // (how thick the flat top looks)
  const depth = thick ? Math.min(150, p.w * 0.3) : Math.min(72, p.w * 0.45);
  const top = p.y + lid * 0.4;
  const n = thick ? 8 : 4;
  const left = p.x - 4;
  const width = p.w + 8;
  // A number from 0 to 1 that's always the same for the same spot (so
  // the rock looks bumpy, but the same every time)
  const bump = (a, b) => {
    const v = Math.sin(a * 12.9898 + b * 78.233 + p.x * 0.37) * 43758.5453;
    return v - Math.floor(v);
  };
  const deepAt = (k) => {
    const u = k / n;
    const shape = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))), 0.9);
    return k === 0 || k === n ? 0 : depth * shape * (0.82 + 0.25 * bump(k, 1));
  };
  // Three rows of points: the top edge, a ridge in the middle, the bottom
  const rows = [[], [], []];
  for (let k = 0; k <= n; k++) {
    const x = left + (width * k) / n;
    const d = deepAt(k);
    const wobble = k === 0 || k === n ? 0 : (bump(k, 2) - 0.5) * (width / n) * 0.5;
    rows[0].push([x, top]);
    rows[1].push([x + wobble, top + d * (0.38 + 0.15 * bump(k, 3))]);
    rows[2].push([x - wobble * 0.5, top + d]);
  }
  const face = function (a, b, d, t) {
    const colour = mixStickColour(look.rock[0], look.rock[1], Math.max(0, Math.min(1, t)));
    c.fillStyle = colour;
    c.strokeStyle = colour; // (a thin line the same colour hides gaps)
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(a[0], a[1]);
    c.lineTo(b[0], b[1]);
    c.lineTo(d[0], d[1]);
    c.closePath();
    c.fill();
    c.stroke();
  };
  for (let row = 0; row < 2; row++)
    for (let k = 0; k < n; k++) {
      const a = rows[row][k];
      const b = rows[row][k + 1];
      const d = rows[row + 1][k + 1];
      const e = rows[row + 1][k];
      const shade = 0.12 + row * 0.3 + (k / n) * 0.38 + bump(k, row + 5) * 0.14;
      face(a, b, e, shade);
      face(b, d, e, shade + 0.1);
    }
  // The flat top: a darker rim, then the light top on it, and a shine
  c.fillStyle = look.rim;
  roundBox(c, p.x - 6, p.y - lid * 0.5 + 4, p.w + 12, lid, lid / 2);
  c.fill();
  c.fillStyle = look.top;
  roundBox(c, p.x - 6, p.y - lid * 0.5, p.w + 12, lid, lid / 2);
  c.fill();
  c.strokeStyle = "rgba(255, 255, 255, 0.8)";
  c.lineWidth = 2;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(p.x + 10, p.y - lid * 0.5 + 3);
  c.lineTo(p.x + p.w - 10, p.y - lid * 0.5 + 3);
  c.stroke();
}
// Between two colours: t = 0 is the first, 1 the second
function mixStickColour(a, b, t) {
  const read = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const x = read(a);
  const y = read(b);
  return "rgb(" + x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",") + ")";
}
function roundBox(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function stickSpark(s, x, y, colour) {
  s.sparks = s.sparks || [];
  s.sparks.push({ x, y, colour, t: 0, turn: Math.random() });
}

// ----- Drawing everything, each frame -----
function drawStick(s) {
  if (!s.stage) return;
  const c = s.ctx;
  drawStickArena(s, s.stage);
  const order = s.game.order.map((id) => s.fighters[id]).filter((f) => f && f.lives > 0);
  for (const f of order) drawStickShadow(c, s, f);
  for (const f of order) drawFighter(c, s, f);
  drawStickThings(s); // (blocks, bombs, lightning, ink: stickdraw.js)
  // Hit sparks: orange dashes flying out, and a white pop
  s.sparks = (s.sparks || []).filter((p) => p.t < 14);
  c.lineCap = "round";
  for (const p of s.sparks) {
    p.t++;
    const life = p.t / 14;
    if (p.t < 5) {
      c.fillStyle = "rgba(255, 255, 255, " + (0.9 - p.t * 0.18) + ")";
      c.beginPath();
      c.arc(p.x, p.y, 14 - p.t * 2, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1 - life * 0.8;
    for (let a = 0; a < 7; a++) {
      const angle = (a / 7) * Math.PI * 2 + p.turn;
      const r1 = 9 + p.t * 2.2;
      const r2 = r1 + (a % 2 ? 9 : 14) * (1 - life * 0.5);
      c.strokeStyle = a % 2 ? "#ffa94d" : "#ff7a1a";
      c.lineWidth = 4.5 - life * 3;
      c.beginPath();
      c.moveTo(p.x + Math.cos(angle) * r1, p.y + Math.sin(angle) * r1);
      c.lineTo(p.x + Math.cos(angle) * r2, p.y + Math.sin(angle) * r2);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  // Off the screen: a dot at the edge showing where they are
  for (const f of order) {
    if (f.y < -10 || f.x < 0 || f.x > stickW) {
      const x = Math.max(16, Math.min(stickW - 16, f.x));
      const y = Math.max(16, Math.min(stickH - 16, f.y - 35));
      c.fillStyle = "white";
      c.beginPath();
      c.arc(x, y, 13, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = f.colour;
      c.beginPath();
      c.arc(x, y, 9, 0, Math.PI * 2);
      c.fill();
    }
  }
  // The round clock (in the chip at the top)
  if (s.roundStartedAt && !s.roundOver && !s.over) {
    const left = Math.max(0, stickRoundTime - Math.floor((Date.now() - s.roundStartedAt) / 1000));
    const words = stickClockWords(left);
    if (s.clockWords !== words) {
      s.clockWords = words;
      setIconLabel(s.screen.clock, "timer", words);
      s.screen.clock.classList.toggle("hurry", left <= 15);
    }
  }
}
// A soft shadow on the platform under a stick person (smaller and
// fainter the higher they are)
function drawStickShadow(c, s, f) {
  let top = null;
  for (const p of stickPlatforms(s)) if (f.x >= p.x - 4 && f.x <= p.x + p.w + 4 && p.y >= f.y - 3 && (top === null || p.y < top)) top = p.y;
  if (top === null) return;
  const near = Math.max(0, 1 - (top - f.y) / 240);
  if (near <= 0) return;
  c.fillStyle = "rgba(76, 56, 150, " + 0.2 * near + ")";
  c.beginPath();
  c.ellipse(f.x, top + 1, 24 * (0.45 + 0.55 * near), 5 * (0.45 + 0.55 * near), 0, 0, Math.PI * 2);
  c.fill();
}

// ----- The stick person -----
// A pose: how each part of the body is turned (angles in radians). For
// legs and arms, 0 = straight down and more = swung forwards (the way
// they face); a bit more than 3 is straight up. Knees bend backwards and
// elbows forwards. lean: the body tips forwards; tilt: the head.
// fl/bl: front and back leg (thigh, then knee). fa/ba: front and back arm
// (shoulder, then elbow). hipX: the body moves forwards (a lunge).
// Everything comes from the fighter's state (where, how fast, which move),
// so the others' stick people move just like on their own device.
function stickPose(s, f) {
  const breath = Math.sin(s.steps * 0.06 + f.id.length);
  const speed = Math.min(1, Math.abs(f.vx) / 5.6);
  const forwards = Math.sign(f.vx * f.face) || 1; // (running forwards, or backing off)
  let p;
  if (f.hurt > 0) {
    // Knocked flying: arms and legs flung out, head back
    p = { lean: -0.4, tilt: -0.3, hipX: 0, fl1: 0.9, fl2: 1.0, bl1: -0.5, bl2: 1.2, fa1: 2.4, fa2: 0.5, ba1: -2.3, ba2: 0.6 };
  } else if (!f.ground) {
    // In the air: tucked up going up, arms out coming down
    const up = { lean: 0.15, tilt: 0.05, hipX: 0, fl1: 1.15, fl2: 1.55, bl1: 0.25, bl2: 1.3, fa1: 2.6, fa2: 0.35, ba1: -2.2, ba2: 0.5 };
    const down = { lean: 0.02, tilt: -0.05, hipX: 0, fl1: 0.45, fl2: 0.55, bl1: -0.3, bl2: 0.75, fa1: 1.95, fa2: 0.6, ba1: -1.7, ba2: 0.7 };
    p = blendStickPose(up, down, Math.max(0, Math.min(1, (f.vy + 5) / 10)));
    // (flail a little while falling)
    const flail = Math.sin(s.steps * 0.35 + f.x * 0.01) * 0.25 * Math.max(0, Math.min(1, f.vy / 8));
    p.fa1 += flail;
    p.ba1 -= flail;
    p.lean += 0.12 * Math.sign(f.vx * f.face) * Math.min(1, Math.abs(f.vx) / 5);
  } else {
    // Standing (a fighting stance, breathing) or running (legs and arms
    // swinging in turn, leaning into it)
    const stand = { lean: 0.04 + breath * 0.015, tilt: 0, hipX: 0, fl1: 0.22, fl2: 0.25, bl1: -0.2, bl2: 0.15, fa1: 0.55 + breath * 0.04, fa2: 1.75, ba1: 0.15 - breath * 0.04, ba2: 1.8 };
    const t = f.runPhase || 0;
    const sin = Math.sin(t);
    const run = {
      lean: forwards > 0 ? 0.3 : -0.08,
      tilt: forwards > 0 ? -0.1 : 0.05,
      hipX: 0,
      fl1: 0.15 + 0.8 * sin,
      fl2: 0.25 + 1.35 * Math.max(0, Math.cos(t)),
      bl1: 0.15 - 0.8 * sin,
      bl2: 0.25 + 1.35 * Math.max(0, -Math.cos(t)),
      fa1: 0.15 - 0.95 * sin,
      fa2: 1.35,
      ba1: 0.15 + 0.95 * sin,
      ba2: 1.35,
    };
    p = blendStickPose(stand, run, speed);
  }
  // Moves (they take over the arms, and for a kick the legs too)
  const m = f.move && stickMoves[f.move];
  if (m && f.hurt <= 0) {
    const winding = f.moveT < m.from;
    const striking = f.moveT >= m.from && f.moveT <= m.to + 3;
    if (f.move === "kick") {
      if (winding) Object.assign(p, { lean: -0.2, tilt: 0.1, fl1: 1.35, fl2: 1.95, bl1: -0.1, bl2: 0.2, fa1: 0.8, fa2: 1.5, ba1: -0.9, ba2: 0.8 });
      else if (striking) Object.assign(p, { lean: -0.5, tilt: 0.25, hipX: 3, fl1: 1.7, fl2: 0.05, bl1: -0.25, bl2: 0.1, fa1: -0.35, fa2: 1.1, ba1: -1.9, ba2: 0.5 });
    } else if (f.move === "sword") {
      // (the sword comes down over the head)
      const swing = Math.max(0, Math.min(1, (f.moveT - m.from) / (m.to - m.from)));
      if (winding) Object.assign(p, { lean: -0.1, fa1: 2.9, fa2: 0.35, ba1: -0.4, ba2: 1.4 });
      else if (striking) Object.assign(p, { lean: 0.28, hipX: 5, fa1: 2.5 - swing * 1.5, fa2: 0.1, ba1: -0.6, ba2: 1.4 });
      if (f.ground && (winding || striking)) Object.assign(p, { fl1: 0.6, fl2: 0.45, bl1: -0.6, bl2: 0.1 });
    } else {
      // A punch: pull back, then the whole arm shoots out (a lunge)
      if (winding) Object.assign(p, { lean: -0.08, fa1: 0.35, fa2: 2.3, ba1: 0.7, ba2: 1.7 });
      else if (striking) Object.assign(p, { lean: 0.28, tilt: 0.05, hipX: 6, fa1: 1.55, fa2: 0.03, ba1: -0.55, ba2: 1.5 });
      if (f.ground && striking) Object.assign(p, { fl1: 0.62, fl2: 0.5, bl1: -0.68, bl2: 0.1 });
    }
  }
  // Just landed: knees bend for a moment
  if (f.landT > 0) {
    const k = f.landT / 8;
    p.fl1 += 0.35 * k;
    p.fl2 += 0.8 * k;
    p.bl1 += 0.2 * k;
    p.bl2 += 0.8 * k;
    p.lean += 0.15 * k;
  }
  return p;
}
function blendStickPose(a, b, t) {
  const out = {};
  for (const k in a) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
function drawFighter(c, s, f) {
  const face = f.face;
  // How the body moves, worked out from the state (also for the others).
  // ticks: game steps since we last drew them (so a fast screen doesn't
  // make them run faster)
  const ticks = f.drawnAt === undefined ? 1 : Math.max(0, Math.min(4, s.steps - f.drawnAt));
  f.drawnAt = s.steps;
  if (f.ground && !f.wasGround) f.landT = 8;
  else if (f.landT > 0) f.landT = Math.max(0, f.landT - ticks);
  f.wasGround = f.ground;
  f.runPhase = (f.runPhase || 0) + (f.ground ? Math.min(0.42, Math.abs(f.vx) * 0.075) * ticks : 0);
  // Tumbling after a big hit; back upright afterwards
  const speed = Math.hypot(f.vx, f.vy);
  if (f.hurt > 0 && !f.ground && speed > 7) f.spin += 0.022 * f.vx * face * ticks;
  else if (ticks) {
    f.spin = Math.atan2(Math.sin(f.spin), Math.cos(f.spin)); // (between -π and π)
    f.spin *= f.ground ? 0.55 : 0.8;
  }
  // Blend smoothly towards the new pose (quickly for moves)
  const target = stickPose(s, f);
  if (!f.pose) f.pose = target;
  else {
    const quick = f.move || f.hurt > 0 ? 0.55 : 0.3;
    for (const k in target) f.pose[k] += (target[k] - f.pose[k]) * quick;
  }
  const p = f.pose;
  // Sizes
  const thigh = 17;
  const shin = 17;
  const body = 25;
  const upper = 14;
  const fore = 14;
  const headR = 10.5;
  // The joints, with the hip at (0, 0), facing right
  const limb = function (from, a1, bend, l1, l2, knee) {
    const joint = { x: from.x + Math.sin(a1) * l1, y: from.y + Math.cos(a1) * l1 };
    const a2 = knee ? a1 - bend : a1 + bend;
    return [joint, { x: joint.x + Math.sin(a2) * l2, y: joint.y + Math.cos(a2) * l2 }];
  };
  const hip0 = { x: p.hipX, y: 0 };
  const legF = limb(hip0, p.fl1, p.fl2, thigh, shin, true);
  const legB = limb(hip0, p.bl1, p.bl2, thigh, shin, true);
  // On the ground the lower foot touches the ground; in the air the hip
  // hangs a little higher
  const lowest = Math.max(legF[1].y, legB[1].y);
  const hipY = f.ground ? -lowest : -36;
  f.hipY = f.hipY === undefined ? hipY : f.hipY + (hipY - f.hipY) * 0.5;
  const shift = (pt) => ({ x: pt.x, y: pt.y + f.hipY });
  const hip = shift(hip0);
  const neck = { x: hip.x + Math.sin(p.lean) * body, y: hip.y - Math.cos(p.lean) * body };
  const shoulder = { x: hip.x + Math.sin(p.lean) * (body - 3), y: hip.y - Math.cos(p.lean) * (body - 3) };
  const head = { x: hip.x + Math.sin(p.lean + p.tilt) * (body + headR + 2), y: hip.y - Math.cos(p.lean + p.tilt) * (body + headR + 2) };
  const armF = limb(shoulder, p.fa1, p.fa2, upper, fore, false);
  const armB = limb(shoulder, p.ba1, p.ba2, upper, fore, false);
  // Into the arena: turn round when facing left, and tumble around the middle
  const pivotY = f.hipY - 10;
  const cos = Math.cos(f.spin);
  const sin = Math.sin(f.spin);
  const world = function (pt) {
    const dx = pt.x;
    const dy = pt.y - pivotY;
    return { x: f.x + face * (dx * cos - dy * sin), y: f.y + pivotY + dx * sin + dy * cos };
  };
  const centre = world({ x: 0, y: pivotY });
  // Motion lines behind: when attacking, or flying fast
  const m = f.move && stickMoves[f.move];
  if (m && f.moveT >= m.from - 1 && f.moveT <= m.to + 3) drawStickTrail(c, centre.x, centre.y - 6, face, 0, f.colour, 1);
  else if (speed > 6.5) drawStickTrail(c, centre.x, centre.y, f.vx, f.vy, f.colour, Math.min(1.4, speed / 10));
  // The lines of the body
  if (f.safe > 0 && Math.floor(s.steps / 5) % 2 === 0) c.globalAlpha = 0.45; // (blinking: can't be hit yet)
  const flash = f.flash > 0;
  const colour = flash ? mixStickColour(f.colour, "#ffffff", 0.6) : f.colour;
  const back = flash ? colour : mixStickColour(f.colour, "#2a2140", 0.2);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.lineWidth = 7.5;
  const line = function (points, ink) {
    c.strokeStyle = ink;
    c.beginPath();
    points.forEach((pt, i) => {
      const w = world(pt);
      if (i) c.lineTo(w.x, w.y);
      else c.moveTo(w.x, w.y);
    });
    c.stroke();
  };
  line([hip, shift(legB[0]), shift(legB[1])], back); // (the back leg and arm, a bit darker)
  line([shoulder, armB[0], armB[1]], back);
  line([hip, neck], colour);
  line([hip, shift(legF[0]), shift(legF[1])], colour);
  // The head: a thick ring, light inside
  const h = world(head);
  c.fillStyle = mixStickColour(f.colour, "#ffffff", 0.86);
  c.strokeStyle = colour;
  c.lineWidth = 6.5;
  c.beginPath();
  c.arc(h.x, h.y, headR, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.lineWidth = 7.5;
  line([shoulder, armF[0], armF[1]], colour);
  drawHeldWeapon(c, s, f, world(armF[1])); // (what they drew, in the front hand: stickdraw.js)
  c.globalAlpha = 1;
  // Name and damage above
  c.textAlign = "center";
  c.font = "bold 13px system-ui, sans-serif";
  c.fillStyle = "#4a3f7acc";
  const name = nameInStick(s, f.id);
  const top = Math.min(f.y - 96, h.y - 26);
  c.fillText(name.length > 12 ? name.slice(0, 11) + "…" : name, f.x, top);
  const d = Math.round(f.dmg);
  c.font = "bold 16px system-ui, sans-serif";
  c.fillStyle = d < 40 ? "#2f9e6b" : d < 90 ? "#e8590c" : "#e03131";
  c.fillText(d + "%", f.x, top - 15);
}
// Curved motion lines behind something moving (dx, dy: which way)
function drawStickTrail(c, x, y, dx, dy, colour, power) {
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const sx = -dy; // (sideways)
  const sy = dx;
  c.save();
  c.strokeStyle = colour;
  c.lineCap = "round";
  c.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const side = (i - 1) * 13;
    const edge = Math.abs(i - 1);
    const from = 24 + edge * 6;
    const to = from + 20 + 18 * power - edge * 8;
    const ax = x - dx * from + sx * side;
    const ay = y - dy * from + sy * side;
    const bx = x - dx * to + sx * side * 1.5;
    const by = y - dy * to + sy * side * 1.5;
    const bend = 7 + edge * 3;
    c.globalAlpha = (0.5 - edge * 0.15) * Math.min(1, power);
    c.beginPath();
    c.moveTo(ax, ay);
    c.quadraticCurveTo((ax + bx) / 2 + sx * bend, (ay + by) / 2 + sy * bend, bx, by);
    c.stroke();
  }
  c.restore();
}
