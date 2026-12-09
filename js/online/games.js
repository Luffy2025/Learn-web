// The Games app: small drawing games on a canvas.
//   Draw & Guess  (with friends, live, in one of your chats)
//   Speed Sketch  (draw a prompt before the time runs out)
//   Trace It      (trace a faint shape: how close did you get?)
//   Memory Draw   (a picture shows for a few seconds: draw it from memory)
//   Finish the Drawing (turn a random squiggle into something)
//   Pass the Picture   (with friends: write, draw, guess, pass it on; pass.js)
//   Stick Brawl        (stick people knock each other off an island; stickman.js)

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
function leaveGame() {
  if (gameNow && gameNow.stop) gameNow.stop();
  gameNow = null;
}

const gameList = [
  { id: "guess", icon: "palette", name: "Draw & Guess", about: "Take turns: one draws a secret word, the others guess it. With friends, live.", start: openGuessLobby },
  { id: "speed", icon: "timer", name: "Speed Sketch", about: "Draw the prompt before the time runs out.", start: openSpeedSketch },
  { id: "trace", icon: "pencil", name: "Trace It", about: "Trace the faint shape. How close can you get?", start: openTraceIt },
  { id: "memory", icon: "brain", name: "Memory Draw", about: "A picture shows for a few seconds. Draw it from memory!", start: openMemoryDraw },
  { id: "finish", icon: "spline", name: "Finish the Drawing", about: "You get a random squiggle. Turn it into something!", start: openFinishDrawing },
  { id: "pass", icon: "shuffle", name: "Pass the Picture", about: "With friends: write something, the next one draws it, the next guesses it… See how it changes!", start: () => openPassLobby() },
  { id: "stick", icon: "swords", name: "Stick Brawl", about: "Stick people fight on floating islands: knock your friends off the edge! 2 to 4 players, or practise on your own.", start: () => openStickLobby() },
];

function gamesBody() {
  return document.getElementById("gamesBody");
}
function showGameMenu() {
  leaveGame();
  const body = gamesBody();
  body.textContent = "";
  const top = document.createElement("div");
  top.className = "gameMenuTop";
  const title = document.createElement("h2");
  title.textContent = "Pick a game";
  const about = document.createElement("p");
  about.textContent = "Quick drawing games. Play on your own, or with your friends.";
  top.append(title, about);
  body.appendChild(top);
  const grid = document.createElement("div");
  grid.className = "gameCards";
  const best = gameBests();
  for (const game of gameList) {
    const card = document.createElement("button");
    card.className = "gameCard";
    card.id = "game-" + game.id;
    const icon = document.createElement("span");
    icon.className = "gameIcon";
    icon.appendChild(iconElement(game.icon));
    const name = document.createElement("b");
    name.textContent = game.name;
    const words = document.createElement("small");
    words.textContent = game.about;
    card.append(icon, name, words);
    const record = best[game.id + "-best"];
    if (record !== undefined) {
      const tag = document.createElement("span");
      tag.className = "gameBest";
      tag.textContent = (game.id === "finish" ? "Finished: " : game.id === "stick" ? "Wins: " : "Best: ") + record;
      card.appendChild(tag);
    }
    card.addEventListener("click", function () {
      leaveGame();
      game.start();
    });
    grid.appendChild(card);
  }
  body.appendChild(grid);
}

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

// A game's screen: ← Games, its name, a row for the timer and score, the
// drawing board on the left and a side panel on the right
function gameScreen(title) {
  const body = gamesBody();
  body.textContent = "";
  const bar = document.createElement("div");
  bar.className = "gameBar";
  const back = document.createElement("button");
  setIconLabel(back, "chevron-left", "Games");
  back.addEventListener("click", showGameMenu);
  const name = document.createElement("b");
  name.className = "gameTitle";
  name.textContent = title;
  const info = document.createElement("div");
  info.className = "gameInfo";
  const clock = document.createElement("span");
  clock.className = "gameClock";
  info.appendChild(clock);
  bar.append(back, name, info);
  const main = document.createElement("div");
  main.className = "gameMain";
  const left = document.createElement("div");
  left.className = "gameLeft";
  const side = document.createElement("div");
  side.className = "gameSide";
  main.append(left, side);
  body.append(bar, main);
  return { bar, info, clock, left, side };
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
    colour: "#26273d",
    size: 6,
    locked: false,
    onPoints: null, // (stroke, newPoints, done): for sending live
    clear() {
      pad.strokes = [];
      p.clearRect(0, 0, padW, padH);
    },
    undo() {
      pad.strokes.pop();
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
    stroke = { id: Math.random().toString(36).slice(2, 9), c: pad.colour, w: pad.size, pts: [spot(event)] };
    pad.strokes.push(stroke);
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

// Colours, sizes, undo and clear for a board
const padColours = ["#26273d", "#e03131", "#f08c00", "#fcc419", "#2f9e44", "#1c7ed6", "#7048e8", "#e64980", "#8d5a3b", "#ffffff"];
function padTools(pad, holder, onClear, onUndo) {
  const tools = document.createElement("div");
  tools.className = "padTools";
  for (const colour of padColours) {
    const swatch = document.createElement("button");
    swatch.className = "padSwatch" + (colour === pad.colour ? " on" : "");
    swatch.style.background = colour;
    swatch.title = colour === "#ffffff" ? "White (rubber)" : "Colour";
    swatch.setAttribute("aria-label", swatch.title);
    swatch.addEventListener("click", function () {
      pad.colour = colour;
      for (const s of tools.querySelectorAll(".padSwatch")) s.classList.toggle("on", s === swatch);
    });
    tools.appendChild(swatch);
  }
  for (const [size, label] of [
    [3, "Thin"],
    [6, "Medium"],
    [14, "Thick"],
  ]) {
    const button = document.createElement("button");
    button.className = "padSize" + (size === pad.size ? " on" : "");
    button.title = label;
    button.setAttribute("aria-label", label);
    const dot = document.createElement("span");
    dot.style.width = dot.style.height = Math.max(4, size) + "px";
    button.appendChild(dot);
    button.addEventListener("click", function () {
      pad.size = size;
      for (const s of tools.querySelectorAll(".padSize")) s.classList.toggle("on", s === button);
    });
    tools.appendChild(button);
  }
  const undo = document.createElement("button");
  setIconLabel(undo, "undo-2", "Undo");
  undo.addEventListener("click", function () {
    if (pad.locked) return;
    pad.undo();
    if (onUndo) onUndo();
  });
  const clear = document.createElement("button");
  setIconLabel(clear, "trash-2", "Clear");
  clear.addEventListener("click", function () {
    if (pad.locked) return;
    pad.clear();
    if (onClear) onClear();
  });
  tools.append(undo, clear);
  holder.appendChild(tools);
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
  const screen = gameScreen("Speed Sketch");
  const pad = makePad(screen.left);
  padTools(pad, screen.left);
  pad.locked = true;
  let seconds = 60;
  let prompt = "";
  let stops = [];
  const stopAll = function () {
    for (const stop of stops) stop();
    stops = [];
  };
  gameNow = { kind: "speed", pad, stop: stopAll };
  const ready = function () {
    stopAll();
    pad.clear();
    pad.locked = true;
    prompt = challengePrompts[Math.floor(Math.random() * challengePrompts.length)];
    screen.clock.textContent = "";
    pad.say("Press Start!");
    const side = screen.side;
    side.textContent = "";
    sideTitle(side, "Draw…");
    sideText(side, prompt, "bigPrompt");
    sideText(side, "How long?", "small");
    const times = document.createElement("div");
    times.className = "choiceRow";
    for (const s of [30, 60, 90]) {
      const b = document.createElement("button");
      b.textContent = s + " s";
      b.classList.toggle("on", s === seconds);
      b.addEventListener("click", function () {
        seconds = s;
        for (const x of times.children) x.classList.toggle("on", x === b);
      });
      times.appendChild(b);
    }
    side.appendChild(times);
    sideButton(side, "play", "Start", start, true).id = "speedStart";
    sideButton(side, "rotate-ccw", "Another prompt", ready);
  };
  const start = function () {
    const side = screen.side;
    side.textContent = "";
    sideTitle(side, "Draw…");
    sideText(side, prompt, "bigPrompt");
    sideText(side, "Quick! Draw it before the time runs out.", "small");
    sideButton(side, "check", "I'm done", timeUp).id = "speedDone";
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
    const side = screen.side;
    side.textContent = "";
    sideTitle(side, pad.strokes.length ? "Nice!" : "Time's up!", pad.strokes.length ? "party-popper" : "timer");
    sideText(side, "You drew: " + prompt, "small");
    const save = sideButton(side, "save", "Save to my drawings", function () {
      saveGameDrawing(pad, "Speed sketch: " + prompt);
    }, true);
    save.id = "speedSave";
    save.disabled = pad.strokes.length === 0;
    sideButton(side, "rotate-ccw", "Play again", ready);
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

// The result: your score, stars, a new best?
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
  sideText(side, "You covered " + Math.round((result.coverage || 0) * 100) + "% of the lines, and " + Math.round((result.accuracy || 0) * 100) + "% of your lines were on them.", "small");
  sideButton(side, "rotate-ccw", "Try again", again);
  sideButton(side, "chevron-right", "Next shape", next, true);
}

// ===== Trace It =====
function openTraceIt(shapeId) {
  const screen = gameScreen("Trace It");
  const pad = makePad(screen.left);
  padTools(pad, screen.left);
  const shape = gameShapes.find((s) => s.id === shapeId) || pickShape();
  gameNow = { kind: "trace", pad, shape, stop() {} };
  drawShape(pad.guide, shape.lines(), "rgba(120, 96, 216, 0.28)", 16, false);
  const side = screen.side;
  sideTitle(side, shape.name, shape.icon);
  sideText(side, "Trace over the faint shape as neatly as you can. Then press Done.", "small");
  const best = gameBests()["trace-" + shape.id];
  if (best !== undefined) sideText(side, "Your best: " + best, "small");
  sideButton(side, "check", "Done", function () {
    pad.locked = true;
    const result = scoreDrawing(shape.lines(), pad.strokes, 14, false);
    drawShape(pad.guide, shape.lines(), "rgba(47, 158, 68, 0.75)", 3, false);
    keepBest("trace-best", result.score);
    showScore(side, result, "trace-" + shape.id, () => openTraceIt(shape.id), () => openTraceIt(pickShape(shape.id).id));
  }, true).id = "traceDone";
  // Pick another shape
  const others = document.createElement("div");
  others.className = "shapePicks";
  for (const s of gameShapes) {
    const b = document.createElement("button");
    b.appendChild(iconElement(s.icon));
    b.title = s.name;
    b.classList.toggle("on", s === shape);
    b.addEventListener("click", () => openTraceIt(s.id));
    others.appendChild(b);
  }
  sideText(side, "Or pick a shape:", "small");
  side.appendChild(others);
}

// ===== Memory Draw =====
function openMemoryDraw(level) {
  const screen = gameScreen("Memory Draw");
  const pad = makePad(screen.left);
  padTools(pad, screen.left);
  pad.locked = true;
  const seconds = level === "hard" ? 3 : 5;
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
  const side = screen.side;
  sideTitle(side, "Remember it!");
  sideText(side, "A picture shows for " + seconds + " seconds. Then draw it from memory: the same shape, about the same size.", "small");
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
  side.appendChild(levels);
  sideButton(side, "eye", "Show me", function () {
    this.disabled = true;
    drawShape(pad.guide, shape.lines(), "#26273d", 7, false);
    stops.push(
      countdown(seconds, screen.clock, function () {
        clearGuide(pad);
        screen.clock.textContent = "Now draw it!";
        pad.locked = false;
        side.textContent = "";
        sideTitle(side, "Draw it from memory");
        sideText(side, "Press Done when you've finished.", "small");
        sideButton(side, "check", "Done", function () {
          pad.locked = true;
          const result = scoreDrawing(shape.lines(), pad.strokes, 24, true);
          drawShape(pad.guide, shape.lines(), "rgba(47, 158, 68, 0.6)", 5, false);
          sideText(side, "It was: " + shape.name, null, shape.icon);
          const words = side.lastChild;
          showScore(side, result, "memory-best", () => openMemoryDraw(level), () => openMemoryDraw(level));
          side.insertBefore(words, side.children[2]);
        }, true).id = "memoryDone";
      }),
    );
  }, true).id = "memoryShow";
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
  const screen = gameScreen("Finish the Drawing");
  const pad = makePad(screen.left);
  padTools(pad, screen.left);
  pad.guideInPicture = true;
  gameNow = { kind: "finish", pad, stop() {} };
  const fresh = function () {
    pad.clear();
    pad.locked = false;
    const squiggle = randomSquiggle();
    pad.squiggle = squiggle;
    clearGuide(pad);
    drawShape(pad.guide, [squiggle], "#26273d", 6, false);
    const side = screen.side;
    side.textContent = "";
    sideTitle(side, "What could it be?", "spline");
    sideText(side, "Turn this squiggle into a drawing: a face, an animal, a monster, a car… anything you like!", "small");
    sideText(side, "Stuck? Try turning your head sideways.", "small");
    sideButton(side, "check", "I'm done", done, true).id = "finishDone";
    sideButton(side, "shuffle", "Another squiggle", fresh).id = "finishNew";
  };
  const done = async function () {
    if (pad.strokes.length === 0) {
      pad.say("Draw something first!");
      setTimeout(() => pad.say(""), 1200);
      return;
    }
    pad.locked = true;
    const side = screen.side;
    side.textContent = "";
    sideTitle(side, "Lovely!", "party-popper");
    const what = await askText("What did you draw?", { placeholder: "A grumpy cat", most: 40, yes: "OK", allowEmpty: true });
    if (gameNow === null || gameNow.pad !== pad) return; // (left the game)
    const name = what || "My squiggle";
    sideText(side, name, "bigPrompt");
    keepBest("finish-best", (gameBests()["finish-best"] || 0) + 1); // (how many you've finished)
    sideText(side, "You've finished " + gameBests()["finish-best"] + (gameBests()["finish-best"] === 1 ? " squiggle." : " squiggles."), "small");
    sideButton(side, "save", "Save to my drawings", function () {
      saveGameDrawing(pad, "Squiggle: " + name);
    }, true).id = "finishSave";
    sideButton(side, "shuffle", "Another squiggle", fresh);
  };
  fresh();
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
  const pad = makePad(screen.left);
  const tools = padTools(
    pad,
    screen.left,
    () => guessSend({ t: "clear" }),
    () => guessSend({ t: "undo" }),
  );
  pad.locked = true;
  // The word line above the board
  const wordLine = document.createElement("div");
  wordLine.className = "guessWord";
  wordLine.id = "guessWord";
  screen.left.insertBefore(wordLine, screen.left.firstChild);
  // Side: players and scores, then what's been said, then your guess
  const side = screen.side;
  side.classList.add("guessSide");
  const players = document.createElement("div");
  players.className = "guessPlayers";
  players.id = "guessPlayers";
  const feed = document.createElement("div");
  feed.className = "guessFeed";
  feed.id = "guessFeed";
  const form = document.createElement("form");
  form.className = "guessForm";
  const input = document.createElement("input");
  input.id = "guessInput";
  input.placeholder = "Type your guess…";
  input.maxLength = 40;
  input.autocomplete = "off";
  const send = document.createElement("button");
  send.type = "submit";
  setIconLabel(send, "send", "Guess");
  const chances = document.createElement("div");
  chances.className = "guessChances";
  chances.id = "guessChances";
  form.append(input, send, chances);
  const controls = document.createElement("div");
  controls.className = "guessControls";
  side.append(players, controls, feed, form);

  guess = {
    chatId,
    chat,
    screen,
    pad,
    tools,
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
function guessSay(text, kind, iconName) {
  if (!guess) return;
  const line = document.createElement("div");
  line.className = "feedLine " + (kind || "");
  setIconLabel(line, iconName, text);
  guess.feed.appendChild(line);
  guess.feed.scrollTop = guess.feed.scrollHeight;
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
  setIconLabel(invite, "send", "Invite the chat");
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
  g.screen.clock.textContent = "Round " + round + " of " + g.game.rounds;
  if (next.drawer === currentUser.id) chooseWord();
  else {
    g.wordLine.textContent = nameInGame(next.drawer) + " is choosing a word…";
    g.pad.say(nameInGame(next.drawer) + " is choosing a word…");
    g.tools.style.visibility = "hidden";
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
  g.tools.style.visibility = "";
  g.pad.onPoints = function (stroke, points, isNew) {
    guessSend({ t: "ink", n: g.turn.n, s: stroke.id, c: stroke.c, w: stroke.w, p: points, fresh: isNew });
  };
  const hash = await wordHash(g.game.id, g.turn.n, word);
  const endsAt = Date.now() + g.game.time * 1000;
  Object.assign(g.turn, { len: word.length, hash, endsAt });
  guessSend({ t: "word", n: g.turn.n, drawer: currentUser.id, len: word.length, hash, left: g.game.time, x: g.turn.times, game: guessGameSummary() });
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
function showBlanks() {
  const g = guess;
  const t = g.turn;
  let blanks = "";
  for (let i = 0; i < t.len; i++) blanks += (t.hints[i] ? t.hints[i].toUpperCase() : "_") + " ";
  const gotIt = t.right.has(currentUser.id);
  const extra = t.times > 1 ? ", ×" + t.times + " points" : "";
  setIconLabel(g.wordLine, gotIt ? "circle-check" : null, (gotIt ? "You got it! " : "Guess: ") + blanks.trim() + "  (" + t.len + " letters" + extra + ")");
  showChances();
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
    guessSay(nameInGame(currentUser.id) + ": " + words, "miss", "x");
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
  guessSay(nameInGame(currentUser.id) + ": " + words);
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
  guessSay(nameInGame(by) + " guessed it! (+" + points + ")", "good", "circle-check");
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
  g.tools.style.visibility = "hidden";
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
  endGameInvite(g.chatId, "Draw & Guess"); // (the invite's Join button stops, invites.js)
  clearGuessTimers();
  g.turn = null;
  g.pad.locked = true;
  g.tools.style.visibility = "hidden";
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
  card.append(cup, faces, title, points, list);
  cover.appendChild(card);
}

// News from the others
async function onGuessNews(news) {
  const g = guess;
  if (!g || !news || typeof news !== "object" || news.k === "pass" || news.k === "stick") return; // (the other games' news is for pass.js and stickman.js)
  // Wrong guesses and chatting (also before a game starts)
  if (news.t === "say") {
    const by = String(news.by);
    const t = g.turn;
    const miss = news.miss && g.game && news.g === g.game.id && t && news.n === t.n;
    guessSay(nameInGame(by) + ": " + String(news.text || "").slice(0, 40), miss ? "miss" : "", miss ? "x" : null);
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
    });
    g.pad.say("");
    g.tools.style.visibility = "hidden";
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
