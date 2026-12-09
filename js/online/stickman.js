// Stick Brawl: stick people fight on floating islands. Knock your
// friends off the edge! (2 to 4 players from one of your chats, live, or
// practice on your own against Sunrise's stick person.)
//
// How it works: everyone runs their own stick person on their own
// device and sends where it is about 12 times a second, through the same
// private game channel as Draw & Guess (game:<chat id>). When your punch
// or kick touches someone, you send them a "hit" and they fly. Each hit
// adds damage (%): the more damage, the further you fly. Fall off the
// island and you lose one of your 3 lives. The last one standing wins.
// Every message here has k: "stick", so the games never mix.

const stickW = 960; // the arena, in "game pixels"
const stickH = 540;
const stickLives = 3;
const mostStickPlayers = 4;
const stickGameTime = 180; // seconds; then the most lives (and least damage) wins
const stickColours = ["#e03131", "#1c7ed6", "#2f9e44", "#f08c00"];
const stickStep = 1000 / 60; // the game moves in steps of 1/60 of a second
const stickSendEvery = 5; // steps between "where I am" messages (12 a second)

// The islands. Each platform: x, y (its top), w (width), and thin ones you
// can jump up through and drop down through (press down)
const stickStages = [
  {
    name: "Sky Island",
    sky: ["#a5d8ff", "#e7f5ff"],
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
    sky: ["#ffd8a8", "#fff4e6"],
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
    sky: ["#364fc7", "#9775fa"],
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
};

let stick = null; // the Stick Brawl game you're in

function openStickLobby() {
  const screen = openChatPicker("Stick Brawl", [
    "Pick one of your chats. Everyone in it who opens Stick Brawl and picks the same chat joins in (2 to 4 players).",
    "Move: A and D (or the arrow keys). Jump: W, Up or Space (jump again in the air!). Drop through a thin platform: S or Down.",
    "Punch: J (quick). Kick: K (slower, but much stronger). On a phone or tablet, use the buttons on the screen.",
    "Each hit adds damage: the more damage, the further you fly. Knock the others off the island! Everyone has 3 lives: the last one standing wins.",
  ], (chatId) => joinStickRoom(chatId));
  // Or practise on your own first
  const practice = document.createElement("button");
  practice.className = "gameGo stickPractice";
  setIconLabel(practice, "person-standing", "Practise against Sunrise");
  practice.addEventListener("click", () => startStickPractice());
  screen.left.insertBefore(practice, screen.left.children[1] || null);
}

// ----- The screen (the same for a live game and practice) -----
function stickScreen(title) {
  const screen = gameScreen(title);
  screen.left.classList.add("stickLeft");
  const box = document.createElement("div");
  box.className = "stickBox";
  const canvas = document.createElement("canvas");
  canvas.className = "stickCanvas";
  canvas.width = stickW;
  canvas.height = stickH;
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Stick Brawl arena");
  const cover = document.createElement("div");
  cover.className = "padCover stickCover";
  box.append(canvas, cover);
  screen.left.appendChild(box);
  // Buttons for touch screens (they also work with a mouse)
  const pads = document.createElement("div");
  pads.className = "stickPads";
  const left = document.createElement("div");
  left.className = "stickPadGroup";
  const right = document.createElement("div");
  right.className = "stickPadGroup";
  const pad = function (group, key, iconName, label) {
    const b = document.createElement("button");
    b.className = "stickPad";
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
  screen.left.appendChild(pads);
  const side = screen.side;
  side.classList.add("guessSide", "stickSide");
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "stickPlayers";
  const controls = document.createElement("div");
  controls.className = "guessControls";
  const feed = document.createElement("div");
  feed.className = "guessFeed";
  feed.id = "stickFeed";
  side.append(players, controls, feed);
  return { screen, canvas, ctx: canvas.getContext("2d"), cover, pads, players, controls, feed };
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
    startedAt: 0,
    over: false,
    lastSent: "",
    lastSentAt: 0,
    hitCount: 0,
  };
}

// ----- Practice: you against Sunrise's stick person -----
function startStickPractice() {
  leaveGame();
  const ui = stickScreen("Stick Brawl · Practice");
  const s = newStickGame(true);
  Object.assign(s, ui);
  stick = s;
  gameNow = { kind: "stick", stop: () => stopStick(s) };
  s.here = [
    { id: currentUser.id, name: currentUser.displayName },
    { id: "bot", name: "Sunrise" },
  ];
  listenStickKeys(s);
  showStickPracticeControls(s);
  stickSay("Practice: knock Sunrise's stick person off the island 3 times!");
  beginStickGame({ id: "practice-" + Date.now().toString(36), order: [currentUser.id, "bot"], stage: Math.floor(Math.random() * stickStages.length), by: currentUser.id });
}
function showStickPracticeControls(s) {
  s.controls.textContent = "";
  const again = document.createElement("button");
  setIconLabel(again, "rotate-ccw", "Start again");
  again.addEventListener("click", () => startStickPractice());
  const friends = document.createElement("button");
  setIconLabel(friends, "users-round", "Play with friends");
  friends.addEventListener("click", () => openStickLobby());
  s.controls.append(again, friends);
}

// ----- A live game in one of your chats -----
function joinStickRoom(chatId) {
  leaveGame();
  const chat = chats.find((c) => c.id === chatId);
  if (!chat) return;
  const ui = stickScreen("Stick Brawl · " + chatTitle(chat));
  const s = newStickGame(false);
  Object.assign(s, ui, { chatId, chat });
  stick = s;
  gameNow = {
    kind: "stick",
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
        if (s.game && !s.over) checkStickWinner(s);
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
function nameInStick(s, id) {
  if (id === "bot") return "Sunrise";
  if (id === currentUser.id) return "You";
  const here = s.here.find((p) => p.id === id);
  return nameOf(id, here && here.name);
}

// The players: colour, name, damage, lives
function showStickPlayers(s) {
  s.players.textContent = "";
  const ids = s.game ? s.game.order : s.here.map((p) => p.id);
  ids.forEach(function (id, i) {
    const f = s.fighters[id];
    const row = document.createElement("div");
    row.className = "guessPlayer";
    if (id !== "bot" && !s.here.some((p) => p.id === id)) row.classList.add("gone");
    if (f && f.lives <= 0) row.classList.add("gone");
    const dot = document.createElement("span");
    dot.className = "stickDot";
    dot.style.background = stickColours[i % stickColours.length];
    row.appendChild(dot);
    const name = document.createElement("span");
    name.className = "guessName";
    name.textContent = nameInStick(s, id);
    row.appendChild(name);
    if (f) {
      const hearts = document.createElement("span");
      hearts.className = "stickHearts";
      hearts.title = f.lives + (f.lives === 1 ? " life" : " lives") + " left";
      for (let n = 0; n < stickLives; n++) {
        const heart = iconElement("heart");
        if (n >= f.lives) heart.classList.add("lost");
        hearts.appendChild(heart);
      }
      const dmg = document.createElement("b");
      dmg.textContent = Math.round(f.dmg) + "%";
      row.append(hearts, dmg);
    }
    s.players.appendChild(row);
  });
}

// Before a game: the island, Invite, Start
function showStickLobby(s) {
  s.controls.textContent = "";
  if (s.game && !s.over) return;
  let stage = s.stagePick !== undefined ? s.stagePick : 0;
  const label = document.createElement("small");
  label.textContent = "Island:";
  const row = document.createElement("div");
  row.className = "choiceRow";
  stickStages.forEach(function (st, n) {
    const b = document.createElement("button");
    b.textContent = st.name;
    b.classList.toggle("on", n === stage);
    b.addEventListener("click", function () {
      stage = s.stagePick = n;
      for (const x of row.children) x.classList.toggle("on", x === b);
      if (!s.game || s.over) drawStickArena(s, stickStages[n]);
    });
    row.appendChild(b);
  });
  const invite = document.createElement("button");
  setIconLabel(invite, "send", "Invite the chat");
  invite.addEventListener("click", async function () {
    invite.disabled = true;
    try {
      await sendGameInvite(s.chatId, "Stick Brawl"); // (invites.js)
      stickSay("Invite sent to " + chatTitle(s.chat) + ".");
    } catch (problem) {
      stickSay(friendlyError(problem), "bad");
      invite.disabled = false;
    }
  });
  const start = document.createElement("button");
  start.className = "gameGo";
  start.id = "stickStart";
  setIconLabel(start, s.over ? "rotate-ccw" : "play", s.over ? "Play again" : "Start");
  start.addEventListener("click", function () {
    if (s.here.length < 2) {
      stickSay("You need at least 2 players. Invite the chat, or practise against Sunrise!", "bad");
      return;
    }
    const game = {
      id: "s" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      order: s.here.map((p) => p.id).slice(0, mostStickPlayers),
      stage,
      by: currentUser.id,
    };
    stickSend(s, { t: "start", game });
    beginStickGame(game);
  });
  s.controls.append(label, row, invite, start);
}

// ----- Starting -----
function makeFighter(id, i, stage) {
  const x = stage.spawns[i % stage.spawns.length];
  return {
    id,
    colour: stickColours[i % stickColours.length],
    x,
    y: 80,
    vx: 0,
    vy: 0,
    face: x < stickW / 2 ? 1 : -1,
    ground: false,
    jumps: 0,
    dmg: 0,
    lives: stickLives,
    move: null, // "punch" or "kick"
    moveT: 0,
    rest: 0, // (steps before the next move)
    hurt: 0, // (steps you can't move after a hit)
    safe: 90, // (steps nobody can hit you: just appeared)
    hitIds: new Set(), // (who this move already hit)
    lastHitBy: null,
    lastHitAt: 0,
    kos: 0,
    // (others: where their device last said they were)
    target: null,
  };
}
function beginStickGame(game) {
  const s = stick;
  if (!s) return;
  const stage = stickStages[game.stage] || stickStages[0];
  s.game = { ...game, stage: stickStages.indexOf(stage) };
  s.stage = stage;
  s.over = false;
  s.fighters = {};
  game.order.forEach((id, i) => (s.fighters[id] = makeFighter(id, i, stage)));
  s.me = s.fighters[currentUser.id] || null; // (null: you're watching)
  if (game.order.includes("bot")) s.bot = { think: 0, plan: 0 };
  s.controls.textContent = "";
  showStickPlayers(s);
  if (!s.practice) stickSay(nameInStick(s, game.by) + " started a game on " + stage.name + ".", "big", "swords");
  // 3, 2, 1, Fight!
  s.frozen = true;
  let n = 3;
  const count = function () {
    if (stick !== s) return;
    if (n > 0) {
      stickCover(s, String(n));
      n--;
      s.timers.push(setTimeout(count, 700));
    } else {
      stickCover(s, "Fight!");
      s.frozen = false;
      s.startedAt = Date.now();
      s.timers.push(setTimeout(() => stick === s && !s.over && stickCover(s, ""), 600));
    }
  };
  count();
  cancelAnimationFrame(s.raf);
  s.last = performance.now();
  s.acc = 0;
  s.raf = requestAnimationFrame((t) => stickFrame(s, t));
  s.canvas.focus({ preventScroll: true });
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
    if (s.bot && s.fighters.bot && s.fighters.bot.lives > 0) {
      const bot = s.fighters.bot;
      const wants = botKeys(s, bot);
      moveFighter(s, bot, wants.keys, wants.pressed);
      checkBotHits(s, bot);
      checkFall(s, bot);
    }
    if (stickGameTime && s.startedAt && Date.now() - s.startedAt > stickGameTime * 1000) timeUpStick(s);
  }
  s.pressed = {};
  // The others: slide smoothly to where their device says they are
  for (const f of Object.values(s.fighters)) if (f !== me && f.id !== "bot") followFighter(f);
  // Tell the others where you are
  if (me && s.link && s.steps % stickSendEvery === 0) sendMyFighter(s, me);
}

// Running, jumping, landing, moves
function moveFighter(s, f, keys, pressed) {
  const stage = s.stage;
  if (f.safe > 0) f.safe--;
  if (f.rest > 0) f.rest--;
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
  if (free && !f.move && f.rest <= 0 && (pressed.punch || pressed.kick)) {
    f.move = pressed.kick ? "kick" : "punch";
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
    for (const p of stage.platforms) {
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
  return { x: f.x + f.face * m.reach, y: f.y - m.height, r: f.move === "kick" ? 24 : 20, m };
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
  const fly = move.knock + f.dmg * (hit.move === "kick" ? 0.11 : 0.075);
  f.vx = (hit.dir >= 0 ? 1 : -1) * fly;
  f.vy = -Math.min(18, 3.5 + fly * 0.55);
  f.ground = false;
  f.hurt = Math.min(40, 8 + Math.round(f.dmg / 12));
  f.move = null;
  f.lastHitBy = by;
  f.lastHitAt = Date.now();
  f.flash = 8;
  if (f === s.me) showStickPlayers(s);
}

// Off the island: lose a life, then come back from the sky
function checkFall(s, f) {
  if (f.y < stickH + 140 && f.x > -180 && f.x < stickW + 180 && f.y > -500) return;
  f.lives--;
  const by = f.lastHitBy && Date.now() - f.lastHitAt < 6000 ? f.lastHitBy : null;
  if (by && s.fighters[by]) s.fighters[by].kos++;
  if (f !== s.me && f.id !== "bot") return;
  if (s.link) stickSend(s, { t: "ko", id: f.id, by, l: f.lives });
  sayKnockOut(s, f.id, by, f.lives);
  respawn(s, f);
  showStickPlayers(s);
  checkStickWinner(s);
}
function sayKnockOut(s, id, by, lives) {
  const who = nameInStick(s, id);
  const words = by ? nameInStick(s, by) + " knocked " + (id === currentUser.id ? "you" : who) + " off!" : who + " fell off!";
  stickSay(words + (lives > 0 ? " (" + lives + (lives === 1 ? " life" : " lives") + " left)" : " Out!"), lives > 0 ? "" : "bad", "swords");
}
function respawn(s, f) {
  if (f.lives <= 0) {
    f.y = stickH + 400; // (out: off the screen)
    f.vx = f.vy = 0;
    return;
  }
  const i = s.game.order.indexOf(f.id);
  f.x = s.stage.spawns[i % s.stage.spawns.length];
  f.y = 40;
  f.vx = f.vy = 0;
  f.dmg = 0;
  f.hurt = 0;
  f.move = null;
  f.safe = 120;
  f.lastHitBy = null;
}

// ----- Sending and hearing -----
function sendMyFighter(s, me) {
  const state = [Math.round(me.x), Math.round(me.y), +me.vx.toFixed(1), +me.vy.toFixed(1), me.face, me.move || "", me.moveT, Math.round(me.dmg), me.lives, me.hurt > 0 ? 1 : 0, me.safe > 0 ? 1 : 0];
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
    f.face = st[4] === -1 ? -1 : 1;
    const move = stickMoves[st[5]] ? st[5] : null;
    if (move !== f.move) f.hitIds = new Set();
    f.move = move;
    f.moveT = num(st[6], 0, 60);
    const dmg = num(st[7], 0, 999);
    const lives = num(st[8], 0, stickLives) | 0;
    const changed = Math.round(f.dmg) !== dmg || f.lives !== lives;
    f.dmg = dmg;
    f.lives = lives;
    f.hurt = st[9] ? 2 : 0;
    f.safe = st[10] ? 2 : 0;
    if (changed) showStickPlayers(s);
    return;
  }
  if (news.t === "hit" && news.to === currentUser.id && s.me) {
    getHit(s, s.me, String(news.from), { dir: num(news.dir, -1, 1), move: news.move === "kick" ? "kick" : "punch" });
    return;
  }
  if (news.t === "ko" && typeof news.id === "string" && s.fighters[news.id] && news.id !== currentUser.id) {
    const f = s.fighters[news.id];
    f.lives = num(news.l, 0, stickLives) | 0;
    f.dmg = 0;
    const by = typeof news.by === "string" && s.fighters[news.by] ? news.by : null;
    if (by) s.fighters[by].kos++;
    sayKnockOut(s, news.id, by, f.lives);
    if (f.lives <= 0) f.target = { x: f.x, y: stickH + 400, vx: 0, vy: 0, at: performance.now() };
    showStickPlayers(s);
    checkStickWinner(s);
  }
}

// Slide towards where they are (guessing ahead a little from their speed)
function followFighter(f) {
  const t = f.target;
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
  if (f.flash) f.flash--;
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

// ----- The end -----
function checkStickWinner(s) {
  if (!s.game || s.over) return;
  const alive = s.game.order.filter((id) => {
    const f = s.fighters[id];
    const here = id === "bot" || s.here.some((p) => p.id === id);
    return f && f.lives > 0 && here;
  });
  if (alive.length > 1) return;
  endStickGame(s, alive);
}
function timeUpStick(s) {
  const alive = s.game.order.map((id) => s.fighters[id]).filter((f) => f && f.lives > 0);
  alive.sort((a, b) => b.lives - a.lives || a.dmg - b.dmg);
  const best = alive.filter((f) => f.lives === alive[0].lives && Math.round(f.dmg) === Math.round(alive[0].dmg));
  stickSay("Time's up!", "big", "timer");
  endStickGame(s, best.map((f) => f.id));
}
function endStickGame(s, winners) {
  s.over = true;
  if (!s.practice) endGameInvite(s.chatId, "Stick Brawl");
  const card = document.createElement("div");
  card.className = "guessWinners";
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
  const ranked = s.game.order
    .map((id) => s.fighters[id])
    .filter(Boolean)
    .sort((a, b) => (winners.includes(b.id) ? 1 : 0) - (winners.includes(a.id) ? 1 : 0) || b.lives - a.lives || b.kos - a.kos);
  for (const f of ranked) {
    const row = document.createElement("li");
    if (f.id === currentUser.id) row.className = "me";
    const dot = document.createElement("span");
    dot.className = "stickDot";
    dot.style.background = f.colour;
    const name = document.createElement("span");
    name.className = "winnerName";
    name.textContent = nameInStick(s, f.id);
    const kos = document.createElement("b");
    kos.textContent = f.kos + " KO";
    row.append(dot, name, kos);
    list.appendChild(row);
  }
  card.append(cup, title, list);
  s.cover.textContent = "";
  s.cover.appendChild(card);
  s.cover.style.display = "flex";
  stickSay(title.textContent, "big", "trophy");
  if (iWon && winners.length === 1) {
    const wins = (gameBests()["stick-best"] || 0) + 1;
    keepBest("stick-best", wins);
  }
  if (s.practice) showStickPracticeControls(s);
  else showStickLobby(s);
}

// ----- Drawing -----
function drawStickArena(s, stage) {
  const c = s.ctx;
  const sky = c.createLinearGradient(0, 0, 0, stickH);
  sky.addColorStop(0, stage.sky[0]);
  sky.addColorStop(1, stage.sky[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, stickW, stickH);
  // Soft clouds
  c.fillStyle = "rgba(255,255,255,0.55)";
  for (const [x, y, r] of [
    [120, 90, 34],
    [160, 80, 44],
    [205, 95, 30],
    [760, 130, 30],
    [800, 118, 42],
    [845, 132, 28],
  ]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  for (const p of stage.platforms) {
    if (p.thick) {
      // An island: grass on top, rock underneath
      c.fillStyle = "#8d6e63";
      c.beginPath();
      c.moveTo(p.x, p.y + 10);
      c.lineTo(p.x + p.w, p.y + 10);
      c.lineTo(p.x + p.w - 40, p.y + 70);
      c.lineTo(p.x + p.w * 0.5, p.y + 110);
      c.lineTo(p.x + 40, p.y + 70);
      c.closePath();
      c.fill();
      c.fillStyle = "#51cf66";
      roundBox(c, p.x - 4, p.y, p.w + 8, 16, 8);
      c.fill();
    } else {
      c.fillStyle = "#ffffffcc";
      roundBox(c, p.x, p.y, p.w, 10, 5);
      c.fill();
      c.strokeStyle = "#00000022";
      c.lineWidth = 2;
      c.stroke();
    }
  }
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
  s.sparks.push({ x, y, colour, t: 0 });
}
function drawStick(s) {
  if (!s.stage) return;
  const c = s.ctx;
  drawStickArena(s, s.stage);
  s.game.order.forEach(function (id) {
    const f = s.fighters[id];
    if (f && f.lives > 0) drawFighter(c, s, f);
  });
  // Hit sparks
  s.sparks = (s.sparks || []).filter((p) => p.t < 12);
  for (const p of s.sparks) {
    p.t++;
    c.strokeStyle = p.colour;
    c.lineWidth = 3;
    for (let a = 0; a < 6; a++) {
      const angle = (a / 6) * Math.PI * 2;
      const r1 = 6 + p.t * 2;
      const r2 = r1 + 8;
      c.beginPath();
      c.moveTo(p.x + Math.cos(angle) * r1, p.y + Math.sin(angle) * r1);
      c.lineTo(p.x + Math.cos(angle) * r2, p.y + Math.sin(angle) * r2);
      c.stroke();
    }
  }
  // Off the screen: an arrow at the edge showing where they are
  for (const f of Object.values(s.fighters)) {
    if (f.lives <= 0) continue;
    if (f.y < -10 || f.x < 0 || f.x > stickW) {
      const x = Math.max(16, Math.min(stickW - 16, f.x));
      const y = Math.max(16, Math.min(stickH - 16, f.y - 35));
      c.fillStyle = f.colour;
      c.beginPath();
      c.arc(x, y, 10, 0, Math.PI * 2);
      c.fill();
    }
  }
  // The clock
  if (s.startedAt && !s.over) {
    const left = Math.max(0, stickGameTime - Math.floor((Date.now() - s.startedAt) / 1000));
    const words = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
    if (s.clockWords !== words) {
      s.clockWords = words;
      setIconLabel(s.screen.clock, "timer", words);
      s.screen.clock.classList.toggle("hurry", left <= 15);
    }
  }
}
function drawFighter(c, s, f) {
  if (f.safe > 0 && Math.floor(s.steps / 5) % 2 === 0) c.globalAlpha = 0.45; // (blinking: can't be hit yet)
  const x = f.x;
  const y = f.y;
  const face = f.face;
  const run = f.ground && Math.abs(f.vx) > 0.6 ? Math.sin(s.steps * 0.35 + x * 0.02) : 0;
  const lean = f.hurt > 0 ? -face * 0.35 : 0;
  c.save();
  c.translate(x, y);
  c.rotate(lean);
  c.strokeStyle = f.flash ? "#ffffff" : f.colour; // (just hit: a white flash)
  if (f.flash && (f === s.me || f.id === "bot")) f.flash--; // (the others' fades in followFighter)
  c.lineWidth = 6;
  c.lineCap = "round";
  c.lineJoin = "round";
  const hip = { x: 0, y: -30 };
  const neck = { x: 0, y: -58 };
  const line = function (a, b, cx, cy) {
    c.beginPath();
    c.moveTo(a.x, a.y);
    if (cx !== undefined) c.quadraticCurveTo(cx, cy, b.x, b.y);
    else c.lineTo(b.x, b.y);
    c.stroke();
  };
  // Legs
  let front = { x: face * (10 + run * 10), y: 0 };
  let back = { x: -face * (8 + run * 10), y: 0 };
  if (!f.ground) {
    front = { x: face * 12, y: -8 };
    back = { x: -face * 8, y: -4 };
  }
  if (f.move === "kick") {
    const m = stickMoves.kick;
    const out = f.moveT >= m.from - 3 && f.moveT <= m.to + 2;
    front = out ? { x: face * 38, y: -26 } : { x: face * 14, y: -14 };
  }
  line(hip, front, hip.x + face * 8, -14);
  line(hip, back, hip.x - face * 2, -14);
  // Body
  line(hip, neck);
  // Arms
  let armF = { x: face * 16, y: -38 + run * 4 };
  let armB = { x: -face * 14, y: -38 - run * 4 };
  if (f.move === "punch") {
    const m = stickMoves.punch;
    const out = f.moveT >= m.from - 2 && f.moveT <= m.to + 2;
    armF = out ? { x: face * 34, y: -52 } : { x: face * 10, y: -48 };
  }
  if (!f.ground && !f.move) {
    armF = { x: face * 18, y: -66 };
    armB = { x: -face * 16, y: -64 };
  }
  line({ x: 0, y: -54 }, armF, face * 10, -44);
  line({ x: 0, y: -54 }, armB, -face * 8, -46);
  // Head
  c.fillStyle = "white";
  c.beginPath();
  c.arc(face * 2, -71, 11, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  // Eyes
  c.fillStyle = "#26273d";
  c.beginPath();
  c.arc(face * 7, -73, 2, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.globalAlpha = 1;
  // Name and damage above
  c.font = "bold 13px system-ui, sans-serif";
  c.textAlign = "center";
  c.fillStyle = "#26273dcc";
  const name = f.id === currentUser.id ? "You" : f.id === "bot" ? "Sunrise" : nameInStick(s, f.id);
  c.fillText(name.length > 12 ? name.slice(0, 11) + "…" : name, x, y - 98);
  const d = Math.round(f.dmg);
  c.font = "bold 16px system-ui, sans-serif";
  c.fillStyle = d < 40 ? "#2b8a3e" : d < 90 ? "#e67700" : "#c92a2a";
  c.fillText(d + "%", x, y - 112);
}
