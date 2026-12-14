// Sunrise Maker: make your own game (docs/MAKER-PLAN.md)
//
// Games → Make your own → Maker: your games, and Create a game. A game is
// kept like a drawing (update 27: kind "maker"), so it's only yours, saves
// by itself and has its own limit of 20.
//
// The editor (#makerApp, its own screen with no menu, like a drawing):
//   the stage (960 × 540) with the things on it: tap one to pick it, drag
//   to move it, the corner to make it bigger or smaller
//   Things: what's in the game (+ Add a thing: draw it, one of your
//   drawings, a shape, Sunrise's things, or a picture)
//   Blocks: the picked thing's blocks (blocks.js)
// ▶ Play runs it in the player: engine.js, in a locked-down frame (a
// sandboxed iframe that can't reach Sunrise's page, your account or the
// server). It's handed the game as data, never code.
//
// A game's data (drawings.state):
//   { v: 1, stage: "wide", scenes: [{ id, name, bg, things: [thing] }] }
//   thing = { id, name, pic, x, y, w, h, falls, solid, stay, stacks: [blocks.js stacks] }
//   (falls: gravity; solid: others stand on it and can't go through it;
//   stay: it can't leave the stage)
//   (x, y = its middle, on the 960 × 540 stage)
// Its pictures (drawings.pictures): { pic id: "data:image/png…" }

const makerW = 960;
const makerH = 540;
const makerMostThings = 60;
const makerMostPictures = 40;
const makerBackgrounds = {
  sky: { name: "Sky", colours: ["#a5d8ff", "#e7f5ff"] },
  grass: { name: "Meadow", colours: ["#b2f2bb", "#ebfbee"] },
  sunset: { name: "Sunset", colours: ["#ffc078", "#fcc2d7"] },
  night: { name: "Night", colours: ["#1b1840", "#3d2a6d"] },
  space: { name: "Space", colours: ["#0b0b1a", "#1c1c3c"] },
  sea: { name: "Under the sea", colours: ["#66d9e8", "#1864ab"] },
  white: { name: "White", colours: ["#ffffff", "#ffffff"] },
};

let maker = null; // the game open now: { id, title, state, pictures, onServer, picturesChanged }
let makerPicked = null; // the thing picked (its id)
let makerUndo = [];
let makerRedo = [];
let makerSaveTimer = null;
let makerSaving = null; // (a save going now)
let makerBlocksEd = null;
let makerTab = "things"; // phones: "things" or "blocks"

function makerScene() {
  return maker.state.scenes[0];
}
function makerThing(id) {
  return makerScene().things.find((t) => t.id === id) || null;
}

// ===== Games → Make your own =====
// The card at the top of the Games page (games.js showGameMenu)
function makerGamesCard() {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "makerCard";
  card.id = "makerCard";
  const icon = document.createElement("span");
  icon.className = "makerCardIcon";
  icon.appendChild(iconElement("shapes"));
  const words = document.createElement("span");
  words.className = "makerCardWords";
  const title = document.createElement("b");
  title.textContent = "Make your own game";
  const about = document.createElement("small");
  about.textContent = "Draw your characters, snap blocks together, and build a game of your own.";
  words.append(title, about);
  const go = document.createElement("span");
  go.className = "gamePlay";
  go.append(document.createTextNode("Maker "), iconElement("chevron-right"));
  card.append(icon, words, go);
  card.addEventListener("click", showMakerHome);
  return card;
}

// ===== The Maker page: your games =====
async function showMakerHome() {
  if (typeof leaveGame === "function") leaveGame();
  setGamesTitle("Maker");
  const body = gamesBody();
  body.textContent = "";
  const page = document.createElement("div");
  page.className = "makerHome";
  page.id = "makerHome";
  const top = document.createElement("div");
  top.className = "makerHero";
  const words = document.createElement("div");
  const h = document.createElement("h2");
  h.textContent = "Maker";
  const p = document.createElement("p");
  p.textContent = "Draw it. Bring it to life. Play it. Share it.";
  words.append(h, p);
  const create = document.createElement("button");
  create.type = "button";
  create.id = "makerCreate";
  create.className = "makerCreate";
  setIconLabel(create, "plus", "Create a game");
  create.addEventListener("click", makerNewGame);
  top.append(words, create);
  const back = document.createElement("button");
  back.type = "button";
  back.className = "linkButton makerBackToGames";
  setIconLabel(back, "arrow-left", "All games");
  back.addEventListener("click", showGameMenu);
  const heading = document.createElement("h3");
  heading.textContent = "My games";
  const list = document.createElement("div");
  list.className = "makerList";
  list.id = "makerList";
  const note = document.createElement("p");
  note.className = "makerHomeNote";
  note.id = "makerHomeNote";
  note.setAttribute("role", "status");
  note.textContent = "Loading…";
  page.append(back, top, heading, note, list);
  body.appendChild(page);
  let games = [];
  try {
    games = await Server.listCreations();
  } catch (problem) {
    if (!document.getElementById("makerHome")) return;
    note.textContent = makerWorks ? friendlyError(problem) : "Maker needs the server's update 27 first (supabase/updates/update-27-maker.sql).";
    create.disabled = !makerWorks ? true : create.disabled;
    return;
  }
  if (!document.getElementById("makerHome")) return;
  note.textContent = games.length ? "" : "No games yet. Press Create a game: you'll add a character (draw it, or use one of your drawings) and give it blocks.";
  list.textContent = "";
  for (const game of games) list.appendChild(makerGameCard(game));
}
function makerGameCard(game) {
  const card = document.createElement("div");
  card.className = "makerGame";
  card.dataset.id = game.id;
  const open = document.createElement("button");
  open.type = "button";
  open.className = "makerGameOpen";
  open.title = "Edit " + game.title;
  const picture = document.createElement("span");
  picture.className = "makerGamePicture";
  if (typeof game.thumbnail === "string" && game.thumbnail.startsWith("data:image/")) {
    const img = document.createElement("img");
    img.src = game.thumbnail;
    img.alt = "";
    picture.appendChild(img);
  } else picture.appendChild(iconElement("shapes"));
  const name = document.createElement("b");
  name.textContent = game.title;
  const when = document.createElement("small");
  when.textContent = "Draft · changed " + makerWhen(game.updated_at);
  open.append(picture, name, when);
  open.addEventListener("click", () => openMakerGame(game.id));
  const edit = document.createElement("span");
  edit.className = "makerGameEdit";
  setIconLabel(edit, "pencil", "Edit");
  open.appendChild(edit);
  const more = dotsButton(() => [
    { icon: "pencil", label: "Rename", action: () => makerRenameGame(game) },
    { icon: "trash-2", label: "Delete", red: true, action: () => makerDeleteGame(game) },
  ]);
  more.title = "More for " + game.title;
  card.append(open, more);
  return card;
}
function makerWhen(time) {
  const ms = Date.now() - Date.parse(time);
  if (!Number.isFinite(ms) || ms < 60000) return "just now";
  if (ms < 3600000) return Math.round(ms / 60000) + " min ago";
  if (ms < 86400000) return Math.round(ms / 3600000) + " h ago";
  return new Date(time).toLocaleDateString([], { day: "numeric", month: "short" });
}
async function makerRenameGame(game) {
  const name = await askText("Rename your game", { value: game.title, most: 60, yes: "Rename" });
  if (!name || !name.trim()) return;
  try {
    await Server.renameDrawing(game.id, name.trim().slice(0, 60));
  } catch (problem) {
    tellUser("Couldn't rename it", { words: friendlyError(problem) });
    return;
  }
  showMakerHome();
}
async function makerDeleteGame(game) {
  const sure = await askYesNo("Delete “" + game.title + "”?", { words: "It's deleted for good (games don't go to Recently deleted yet).", yes: "Delete", no: "Keep it", danger: true });
  if (!sure) return;
  try {
    await Server.deleteDrawing(game.id);
  } catch (problem) {
    tellUser("Couldn't delete it", { words: friendlyError(problem) });
    return;
  }
  showMakerHome();
}

// ===== Making a game, opening one =====
function makerEmptyState() {
  return { v: 1, stage: "wide", scenes: [{ id: "s1", name: "Scene 1", bg: "sky", things: [] }] };
}
// Only what makes sense (it comes from the server)
function makerCleanState(raw, pictures) {
  const state = makerEmptyState();
  const scene = raw && Array.isArray(raw.scenes) && raw.scenes[0];
  if (!scene) return state;
  const s = state.scenes[0];
  if (makerBackgrounds[scene.bg]) s.bg = scene.bg;
  const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
  s.things = (Array.isArray(scene.things) ? scene.things : [])
    .filter((t) => t && typeof t.pic === "string" && pictures[t.pic])
    .slice(0, makerMostThings)
    .map((t) => ({
      id: typeof t.id === "string" ? t.id.slice(0, 12) : makerId(),
      name: String(t.name || "Thing").slice(0, 30),
      pic: t.pic,
      x: num(t.x, -200, makerW + 200, makerW / 2),
      y: num(t.y, -200, makerH + 200, makerH / 2),
      w: num(t.w, 8, 960, 100),
      h: num(t.h, 8, 960, 100),
      falls: t.falls === true,
      solid: t.solid === true,
      stay: t.stay !== false,
      stacks: makerCleanStacks(t.stacks),
    }));
  return state;
}
async function makerNewGame() {
  const create = document.getElementById("makerCreate");
  if (create) create.disabled = true;
  let count = 0;
  try {
    count = (await Server.listCreations()).length;
  } catch (problem) {
    // (the server says no below, if it's that)
  }
  const game = {
    id: crypto.randomUUID(),
    title: "My game " + (count + 1),
    state: makerEmptyState(),
    pictures: {},
  };
  try {
    await Server.addCreation({ id: game.id, title: game.title, state: game.state, pictures: {}, thumbnail: makerThumbnail(game.state, {}) });
  } catch (problem) {
    if (create) create.disabled = false;
    const note = document.getElementById("makerHomeNote");
    const words = /up to 20 games/.test(String(problem && problem.message)) ? "You can have up to 20 games. Delete one to make a new one." : /kind/.test(String(problem && problem.message)) ? "Maker needs the server's update 27 first." : friendlyError(problem);
    if (note) note.textContent = words;
    return;
  }
  makerStart(Object.assign(game, { onServer: true }));
  makerOpenAdd(true); // (straight away: the first thing)
}
async function openMakerGame(id) {
  let row;
  try {
    row = await Server.getDrawing(id);
  } catch (problem) {
    tellUser("Couldn't open it", { words: friendlyError(problem) });
    return;
  }
  if (!row) {
    tellUser("That game isn't there any more");
    showMakerHome();
    return;
  }
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  makerStart({ id: row.id, title: row.title, state: makerCleanState(row.state, pictures), pictures, onServer: true });
}
function makerStart(game) {
  maker = Object.assign({ picturesChanged: false }, game);
  for (const src of Object.values(maker.pictures)) makerImage(src); // (ready for the small picture)
  makerUndo = [];
  makerRedo = [];
  makerPicked = makerScene().things.length ? makerScene().things[makerScene().things.length - 1].id : null;
  makerTab = makerPicked ? "blocks" : "things";
  makerBuild();
  showScreen("maker");
  makerShowAll();
}
// Back to the Maker page (saving first)
async function closeMaker() {
  makerStopPlaying();
  await makerSaveNow();
  maker = null;
  if (typeof showGamesApp === "function") showGamesApp();
  setAppMode("games");
  showMakerHome();
}

// ===== The editor =====
function makerBuild() {
  const app = document.getElementById("makerApp");
  if (app.dataset.built) return;
  app.dataset.built = "yes";
  app.innerHTML =
    '<div class="makerTop">' +
    '<button type="button" id="makerBack" class="roundButton" title="Back to Maker (it saves)" aria-label="Back to Maker"></button>' +
    '<input id="makerTitle" class="makerTitle" maxlength="60" aria-label="The game\'s name" autocomplete="off" />' +
    '<button type="button" id="makerPlayButton" class="makerPlayButton" title="Play your game"></button>' +
    '<button type="button" id="makerUndoButton" class="roundButton" title="Undo (Ctrl+Z)" aria-label="Undo"></button>' +
    '<button type="button" id="makerRedoButton" class="roundButton" title="Redo (Ctrl+Y)" aria-label="Redo"></button>' +
    '<span id="makerSaved" class="makerSaved" role="status"></span>' +
    "</div>" +
    '<div class="makerBody">' +
    '<section class="makerStagePart" aria-label="The stage">' +
    '<div class="makerStageBox"><div id="makerStage" class="makerStage"></div></div>' +
    '<div class="makerStageBar"><label class="makerBgPick">Background <select id="makerBg"></select></label></div>' +
    "</section>" +
    '<div class="makerTabs" role="tablist" aria-label="Things and blocks">' +
    '<button type="button" id="makerTabThings" role="tab"></button>' +
    '<button type="button" id="makerTabBlocks" role="tab"></button>' +
    "</div>" +
    '<section id="makerThingsPart" class="makerThingsPart" aria-label="Things in the game">' +
    '<div class="makerPartTop"><b>Things</b><button type="button" id="makerAddThing" class="makerAddThing"></button></div>' +
    '<div id="makerProps" class="makerProps"></div>' +
    '<div id="makerThings" class="makerThings"></div>' +
    "</section>" +
    '<section id="makerBlocksPart" class="makerBlocksPart" aria-label="Blocks">' +
    '<div class="makerPartTop"><b id="makerBlocksFor">Blocks</b></div>' +
    '<div id="makerBlocks"></div>' +
    "</section>" +
    "</div>" +
    '<div id="makerPlayView" class="makerPlayView" hidden>' +
    '<div class="makerPlayTop">' +
    '<button type="button" id="makerStop" class="makerStop"></button>' +
    '<b id="makerPlayTitle" class="makerPlayTitle"></b>' +
    '<button type="button" id="makerPause" class="roundButton" title="Pause" aria-label="Pause"></button>' +
    '<button type="button" id="makerRestart" class="roundButton" title="Start again" aria-label="Start again"></button>' +
    "</div>" +
    '<div id="makerPlayBox" class="makerPlayBox"></div>' +
    "</div>";
  setIconLabel(document.getElementById("makerBack"), "arrow-left");
  setIconLabel(document.getElementById("makerPlayButton"), "play", "Play");
  setIconLabel(document.getElementById("makerStop"), "square", "Stop");
  setIconLabel(document.getElementById("makerPause"), "pause");
  setIconLabel(document.getElementById("makerRestart"), "rotate-ccw");
  document.getElementById("makerPlayButton").addEventListener("click", makerPlay);
  document.getElementById("makerStop").addEventListener("click", makerStopPlaying);
  document.getElementById("makerRestart").addEventListener("click", () => makerTellPlayer({ t: "restart" }));
  document.getElementById("makerPause").addEventListener("click", makerTogglePause);
  setIconLabel(document.getElementById("makerUndoButton"), "undo-2");
  setIconLabel(document.getElementById("makerRedoButton"), "redo-2");
  setIconLabel(document.getElementById("makerTabThings"), "shapes", "Things");
  setIconLabel(document.getElementById("makerTabBlocks"), "layers", "Blocks");
  setIconLabel(document.getElementById("makerAddThing"), "plus", "Add a thing");
  fillIcons(app);
  document.getElementById("makerBack").addEventListener("click", closeMaker);
  document.getElementById("makerUndoButton").addEventListener("click", makerUndoNow);
  document.getElementById("makerRedoButton").addEventListener("click", makerRedoNow);
  document.getElementById("makerAddThing").addEventListener("click", () => makerOpenAdd(false));
  document.getElementById("makerTabThings").addEventListener("click", () => makerShowTab("things"));
  document.getElementById("makerTabBlocks").addEventListener("click", () => makerShowTab("blocks"));
  const title = document.getElementById("makerTitle");
  title.addEventListener("change", function () {
    const name = title.value.trim().slice(0, 60) || "My game";
    title.value = name;
    if (name === maker.title) return;
    maker.title = name;
    makerChanged();
  });
  const bg = document.getElementById("makerBg");
  for (const [id, b] of Object.entries(makerBackgrounds)) {
    const o = document.createElement("option");
    o.value = id;
    o.textContent = b.name;
    bg.appendChild(o);
  }
  bg.addEventListener("change", function () {
    makerBefore();
    makerScene().bg = bg.value;
    makerShowStage();
    makerChanged();
  });
  // The stage keeps its shape on any screen
  if (window.ResizeObserver) new ResizeObserver(() => maker && makerShowStage()).observe(document.getElementById("makerStage"));
  // Keys: Undo, Redo, Delete the picked thing
  // (while playing, keys pressed out here go to the game)
  const playKeys = { " ": "space", ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Enter: "enter", w: "w", a: "a", s: "s", d: "d", W: "w", A: "a", S: "s", D: "d" };
  for (const kind of ["keydown", "keyup"])
    document.addEventListener(kind, function (event) {
      if (!makerPlaying || currentScreen !== "maker") return;
      if (event.key === "Escape" && kind === "keydown") return makerStopPlaying();
      const key = playKeys[event.key];
      if (!key || (event.target.closest && event.target.closest("input, select, textarea"))) return;
      event.preventDefault();
      makerTellPlayer({ t: "key", key, down: kind === "keydown" });
    });
  document.addEventListener("keydown", function (event) {
    if (currentScreen !== "maker" || !maker || makerPlaying) return;
    if (event.target.closest && event.target.closest("input, select, textarea, dialog")) return;
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && key === "z" && !event.shiftKey) {
      event.preventDefault();
      makerUndoNow();
    } else if ((event.ctrlKey || event.metaKey) && (key === "y" || (key === "z" && event.shiftKey))) {
      event.preventDefault();
      makerRedoNow();
    } else if ((key === "delete" || key === "backspace") && makerPicked && !(event.target.closest && event.target.closest(".mkBlocks"))) {
      event.preventDefault();
      makerDeleteThing(makerPicked);
    }
  });
}
function makerShowAll() {
  document.getElementById("makerTitle").value = maker.title;
  document.getElementById("makerBg").value = makerScene().bg;
  makerShowStage();
  makerShowThings();
  makerShowProps();
  makerShowBlocks();
  makerShowTab(makerTab);
  makerShowUndo();
  makerShowSaved();
}
// Phones: Things or Blocks under the stage (bigger screens show both)
function makerShowTab(name) {
  makerTab = name;
  const app = document.getElementById("makerApp");
  app.dataset.tab = name;
  for (const [id, tab] of [["makerTabThings", "things"], ["makerTabBlocks", "blocks"]]) {
    const b = document.getElementById(id);
    b.classList.toggle("on", tab === name);
    b.setAttribute("aria-selected", String(tab === name));
  }
  // (the blocks are laid out again now they can be measured)
  if (name === "blocks" && makerBlocksEd) makerBlocksEd.show();
}

// ----- The stage -----
function makerShowStage() {
  const stage = document.getElementById("makerStage");
  if (!stage || !maker) return;
  const scene = makerScene();
  const [a, b] = makerBackgrounds[scene.bg].colours;
  stage.style.background = "linear-gradient(180deg, " + a + ", " + b + ")";
  const k = stage.clientWidth / makerW || 1;
  stage.textContent = "";
  if (!scene.things.length) {
    const empty = document.createElement("button");
    empty.type = "button";
    empty.className = "makerStageEmpty";
    setIconLabel(empty, "plus", "Add your first thing: a character to play with");
    empty.addEventListener("click", () => makerOpenAdd(true));
    stage.appendChild(empty);
    return;
  }
  for (const t of scene.things) {
    const img = document.createElement("img");
    img.src = maker.pictures[t.pic];
    img.alt = t.name;
    img.className = "makerThingOnStage" + (t.id === makerPicked ? " picked" : "");
    img.dataset.id = t.id;
    img.draggable = false;
    img.style.left = (t.x - t.w / 2) * k + "px";
    img.style.top = (t.y - t.h / 2) * k + "px";
    img.style.width = t.w * k + "px";
    img.style.height = t.h * k + "px";
    img.addEventListener("pointerdown", (event) => makerDragThing(event, t, "move"));
    stage.appendChild(img);
    if (t.id === makerPicked) {
      const handle = document.createElement("span");
      handle.className = "makerHandle";
      handle.title = "Drag to make it bigger or smaller";
      handle.style.left = (t.x + t.w / 2) * k + "px";
      handle.style.top = (t.y + t.h / 2) * k + "px";
      handle.addEventListener("pointerdown", (event) => makerDragThing(event, t, "size"));
      stage.appendChild(handle);
    }
  }
}
// Moving a thing, or making it bigger or smaller
function makerDragThing(event, thing, how) {
  if (event.button > 0) return;
  event.preventDefault();
  event.stopPropagation();
  if (makerPicked !== thing.id) makerPick(thing.id);
  const stage = document.getElementById("makerStage");
  const k = stage.clientWidth / makerW || 1;
  const start = { x: event.clientX, y: event.clientY, tx: thing.x, ty: thing.y, w: thing.w, h: thing.h };
  let moved = false;
  const move = function (e) {
    const dx = (e.clientX - start.x) / k;
    const dy = (e.clientY - start.y) / k;
    if (!moved && Math.hypot(dx * k, dy * k) < 3) return;
    if (!moved) makerBefore();
    moved = true;
    if (how === "move") {
      thing.x = Math.round(Math.min(makerW, Math.max(0, start.tx + dx)));
      thing.y = Math.round(Math.min(makerH, Math.max(0, start.ty + dy)));
    } else {
      // (bigger or smaller, keeping its shape)
      const grow = Math.max((start.w / 2 + dx) / (start.w / 2), (start.h / 2 + dy) / (start.h / 2));
      const scale = Math.min(960 / Math.max(start.w, start.h), Math.max(12 / Math.min(start.w, start.h), grow));
      thing.w = Math.round(start.w * scale);
      thing.h = Math.round(start.h * scale);
    }
    makerShowStage();
    makerShowProps();
  };
  const up = function () {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    if (moved) makerChanged();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}
function makerPick(id) {
  makerPicked = id;
  makerShowStage();
  makerShowThings();
  makerShowProps();
  makerShowBlocks();
}

// ----- How the picked thing behaves: falls, solid, stays on the stage -----
function makerShowProps() {
  const box = document.getElementById("makerProps");
  if (!box || !maker) return;
  box.textContent = "";
  const t = makerPicked && makerThing(makerPicked);
  if (!t) return;
  const top = document.createElement("div");
  top.className = "makerPropsTop";
  const name = document.createElement("b");
  name.textContent = t.name;
  const where = document.createElement("small");
  where.id = "makerWhere";
  where.textContent = "x " + Math.round(t.x) + ", y " + Math.round(t.y) + " (for “go to”)";
  top.append(name, where);
  box.appendChild(top);
  for (const [field, label, about] of [
    ["falls", "Falls down", "Gravity pulls it down. (A thing that jumps always falls back.)"],
    ["solid", "Solid", "Others stand on it and can't go through it: the ground, walls, platforms."],
    ["stay", "Stays on the stage", "It can't go off the edges."],
  ]) {
    const line = document.createElement("label");
    line.className = "makerProp";
    line.title = about;
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = Boolean(t[field]);
    input.dataset.prop = field;
    input.addEventListener("change", function () {
      makerBefore();
      t[field] = input.checked;
      if (field === "solid" && input.checked) t.falls = false; // (solid things stay put)
      if (field === "falls" && input.checked) t.solid = false;
      makerShowProps();
      makerChanged();
    });
    const words = document.createElement("span");
    words.textContent = label;
    line.append(input, words);
    box.appendChild(line);
  }
}

// ----- Things -----
function makerShowThings() {
  const list = document.getElementById("makerThings");
  list.textContent = "";
  const things = makerScene().things;
  if (!things.length) {
    const p = document.createElement("p");
    p.className = "makerEmptyNote";
    p.textContent = "Nothing yet. Add a thing: a character, a star to collect, the ground…";
    list.appendChild(p);
  }
  for (const t of things.slice().reverse()) {
    const row = document.createElement("div");
    row.className = "makerThingRow" + (t.id === makerPicked ? " picked" : "");
    row.dataset.id = t.id;
    const pick = document.createElement("button");
    pick.type = "button";
    pick.className = "makerThingPick";
    pick.setAttribute("aria-pressed", String(t.id === makerPicked));
    const img = document.createElement("img");
    img.src = maker.pictures[t.pic];
    img.alt = "";
    const name = document.createElement("span");
    name.textContent = t.name;
    const count = document.createElement("small");
    const n = makerCount(t.stacks.flatMap((s) => s.blocks));
    count.textContent = n ? n + (n === 1 ? " block" : " blocks") : "no blocks yet";
    const words = document.createElement("span");
    words.className = "makerThingWords";
    words.append(name, count);
    pick.append(img, words);
    pick.addEventListener("click", function () {
      makerPick(t.id);
      if (window.matchMedia("(max-width: 1023px)").matches) makerShowTab("blocks");
    });
    const more = dotsButton(() => [
      { icon: "pencil", label: "Rename", action: () => makerRenameThing(t) },
      { icon: "copy", label: "Make a copy", action: () => makerCopyThing(t) },
      { icon: "bring-to-front", label: "Bring to the front", action: () => makerToFront(t) },
      { icon: "trash-2", label: "Delete", red: true, action: () => makerDeleteThing(t.id) },
    ]);
    more.title = "More for " + t.name;
    row.append(pick, more);
    list.appendChild(row);
  }
  document.getElementById("makerAddThing").disabled = things.length >= makerMostThings;
}
async function makerRenameThing(t) {
  const name = await askText("Rename it", { value: t.name, most: 30, yes: "Rename" });
  if (!name || !name.trim() || !maker) return;
  makerBefore();
  t.name = name.trim().slice(0, 30);
  makerShowThings();
  makerShowBlocks();
  makerChanged();
}
function makerCopyThing(t) {
  if (makerScene().things.length >= makerMostThings) return;
  makerBefore();
  const copy = JSON.parse(JSON.stringify(t));
  copy.id = makerId();
  copy.name = (t.name + " 2").slice(0, 30);
  copy.x = Math.min(makerW, t.x + 30);
  copy.y = Math.min(makerH, t.y + 20);
  // (new ids for its blocks too)
  const renew = (list) => list.forEach((b) => ((b.id = makerId()), b.cond && (b.cond.id = makerId()), renew(b.body || []), renew(b.body2 || [])));
  for (const s of copy.stacks) {
    s.id = makerId();
    renew(s.blocks);
  }
  makerScene().things.push(copy);
  makerPick(copy.id);
  makerChanged();
}
function makerToFront(t) {
  makerBefore();
  const things = makerScene().things;
  things.splice(things.indexOf(t), 1);
  things.push(t);
  makerShowStage();
  makerShowThings();
  makerChanged();
}
function makerDeleteThing(id) {
  const t = makerThing(id);
  if (!t) return;
  makerBefore();
  makerScene().things = makerScene().things.filter((x) => x.id !== id);
  // (its picture goes too, if nothing else uses it)
  if (!makerScene().things.some((x) => x.pic === t.pic)) {
    delete maker.pictures[t.pic];
    maker.picturesChanged = true;
  }
  makerPicked = makerScene().things.length ? makerScene().things[makerScene().things.length - 1].id : null;
  makerShowStage();
  makerShowThings();
  makerShowBlocks();
  makerChanged();
  makerSays("Deleted " + t.name + ". Undo brings it back.");
}
// A new thing, from a picture (data: URL, see-through PNG). most = how
// big it starts (drawings and pictures: 140; shapes keep their own size).
// solid: the ground, platforms, blocks
function makerAddThing(picture, name, most, solid) {
  if (!maker) return;
  if (makerScene().things.length >= makerMostThings) return makerSays("That's the most things a game can have.");
  if (Object.keys(maker.pictures).length >= makerMostPictures) return makerSays("That's the most pictures a game can have. Delete a thing to add another.");
  const img = new Image();
  img.onload = function () {
    makerBefore();
    makerImage(picture);
    const pic = makerId();
    maker.pictures[pic] = picture;
    maker.picturesChanged = true;
    const k = Math.min(1, (most || 140) / Math.max(img.width, img.height));
    const n = makerScene().things.length;
    const thing = {
      id: makerId(),
      name: (name || "Thing").slice(0, 30),
      pic,
      x: Math.round(makerW / 2 + ((n % 5) - 2) * 60),
      y: Math.round(makerH / 2 + ((n % 3) - 1) * 40),
      w: Math.max(12, Math.round(img.width * k)),
      h: Math.max(12, Math.round(img.height * k)),
      falls: false,
      solid: Boolean(solid),
      stay: true,
      stacks: [],
    };
    // (the ground goes along the bottom)
    if (name === "Ground") {
      thing.x = makerW / 2;
      thing.y = makerH - thing.h / 2;
    }
    makerScene().things.push(thing);
    makerPick(thing.id);
    makerChanged();
    makerSays("Added " + thing.name + ". Now give it blocks: what does it do?");
  };
  img.src = picture;
}

// ----- Blocks (blocks.js) -----
function makerShowBlocks() {
  const holder = document.getElementById("makerBlocks");
  const label = document.getElementById("makerBlocksFor");
  const t = makerPicked && makerThing(makerPicked);
  label.textContent = t ? "Blocks for " + t.name : "Blocks";
  if (!t) {
    makerBlocksEd = null;
    holder.textContent = "";
    holder.className = "";
    const p = document.createElement("p");
    p.className = "makerEmptyNote";
    p.textContent = "Pick a thing (or add one) to give it blocks.";
    holder.appendChild(p);
    return;
  }
  const kind = makerBlocksEd ? makerBlocksEd.kind : "when";
  makerBlocksEd = makerBlocksEditor(holder, {
    stacks: t.stacks,
    things: () => makerScene().things.filter((x) => x.id !== t.id).map((x) => [x.id, x.name]),
    before: makerBefore,
    changed: function () {
      makerChanged();
      makerShowThings(); // (the number of blocks)
    },
    setStacks: (stacks) => (t.stacks = stacks),
  });
  if (kind !== "when") {
    makerBlocksEd.kind = kind;
    const tab = holder.querySelector('.mkKind.mk-' + kind);
    if (tab) tab.click();
  }
}

// ----- Undo, saving -----
function makerSnapshot() {
  return JSON.stringify({ title: maker.title, state: maker.state, pictures: maker.pictures, picked: makerPicked });
}
function makerBefore() {
  makerUndo.push(makerSnapshot());
  if (makerUndo.length > 60) makerUndo.shift();
  makerRedo = [];
  makerShowUndo();
}
function makerRestore(snapshot) {
  const s = JSON.parse(snapshot);
  maker.title = s.title;
  maker.state = s.state;
  maker.pictures = s.pictures;
  maker.picturesChanged = true;
  makerPicked = s.picked && s.state.scenes[0].things.some((t) => t.id === s.picked) ? s.picked : null;
  makerShowAll();
  makerChanged();
}
function makerUndoNow() {
  if (!maker || !makerUndo.length) return;
  makerRedo.push(makerSnapshot());
  makerRestore(makerUndo.pop());
  makerShowUndo();
}
function makerRedoNow() {
  if (!maker || !makerRedo.length) return;
  makerUndo.push(makerSnapshot());
  makerRestore(makerRedo.pop());
  makerShowUndo();
}
function makerShowUndo() {
  const u = document.getElementById("makerUndoButton");
  const r = document.getElementById("makerRedoButton");
  if (u) u.disabled = !makerUndo.length;
  if (r) r.disabled = !makerRedo.length;
}
function makerSays(words) {
  const saved = document.getElementById("makerSaved");
  if (makerBlocksEd) makerBlocksEd.say(words);
  else if (saved) saved.textContent = words;
}
function makerChanged() {
  if (!maker) return;
  maker.unsaved = true;
  makerShowSaved();
  clearTimeout(makerSaveTimer);
  makerSaveTimer = setTimeout(makerSaveNow, 1500);
}
function makerShowSaved() {
  const saved = document.getElementById("makerSaved");
  if (!saved || !maker) return;
  saved.textContent = maker.saveProblem ? maker.saveProblem : maker.unsaved ? "Saving…" : "Saved";
  saved.classList.toggle("problem", Boolean(maker.saveProblem));
}
async function makerSaveNow() {
  clearTimeout(makerSaveTimer);
  if (makerSaving) await makerSaving;
  if (!maker || !maker.unsaved) return;
  const game = maker;
  game.unsaved = false;
  const changes = { title: game.title, state: game.state, thumbnail: makerThumbnail(game.state, game.pictures) };
  if (game.picturesChanged) changes.pictures = game.pictures;
  game.picturesChanged = false;
  makerSaving = (async function () {
    try {
      const ok = await Server.updateDrawing(game.id, changes);
      game.saveProblem = ok ? null : "This game isn't there any more";
    } catch (problem) {
      game.unsaved = true;
      if (changes.pictures) game.picturesChanged = true;
      game.saveProblem = "Not saved: " + friendlyError(problem);
      clearTimeout(makerSaveTimer);
      makerSaveTimer = setTimeout(makerSaveNow, 8000); // (try again)
    }
  })();
  await makerSaving;
  makerSaving = null;
  if (maker === game) makerShowSaved();
}
window.addEventListener("pagehide", () => maker && maker.unsaved && makerSaveNow());
// The small picture for My games (320 × 180)
const makerPictureCache = {};
function makerImage(src) {
  const key = src.length + ":" + src.slice(-40);
  if (!makerPictureCache[key]) {
    const img = new Image();
    img.src = src;
    makerPictureCache[key] = img;
  }
  return makerPictureCache[key];
}
function makerThumbnail(state, pictures) {
  const c = document.createElement("canvas");
  c.width = 320;
  c.height = 180;
  const p = c.getContext("2d");
  const scene = state.scenes[0];
  const [a, b] = makerBackgrounds[scene.bg].colours;
  const g = p.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  p.fillStyle = g;
  p.fillRect(0, 0, 320, 180);
  const k = 320 / makerW;
  for (const t of scene.things) {
    const src = pictures[t.pic];
    if (!src) continue;
    const img = makerImage(src);
    if (img.complete && img.naturalWidth) p.drawImage(img, (t.x - t.w / 2) * k, (t.y - t.h / 2) * k, t.w * k, t.h * k);
  }
  const webp = c.toDataURL("image/webp", 0.75);
  return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.8);
}

// ===== Add a thing =====
function makerOpenAdd(first) {
  let dialog = document.getElementById("makerAddDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerAddDialog";
  dialog.setAttribute("aria-labelledby", "makerAddTitle");
  const title = document.createElement("h3");
  title.id = "makerAddTitle";
  setIconLabel(title, "plus", first ? "Add your first thing" : "Add a thing");
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = first ? "Start with a character: the one you'll move in your game. Draw one, or use one of your drawings." : "A character, something to collect, the ground, a wall…";
  const ways = document.createElement("div");
  ways.className = "makerAddWays";
  const way = function (icon, name, words, go) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerAddWay";
    const i = document.createElement("span");
    i.className = "makerAddIcon";
    i.appendChild(iconElement(icon));
    const t = document.createElement("b");
    t.textContent = name;
    const s = document.createElement("small");
    s.textContent = words;
    b.append(i, t, s);
    b.addEventListener("click", go);
    ways.appendChild(b);
    return b;
  };
  const more = document.createElement("div");
  more.className = "makerAddMore";
  more.id = "makerAddMore";
  const note = document.createElement("p");
  note.className = "makerAddNote";
  note.id = "makerAddNote";
  note.setAttribute("role", "status");
  way("pencil", "Draw it now", "Draw it here (the white round it disappears)", async function () {
    dialog.close();
    const picture = await drawInWindow({ title: "Draw your thing", words: "Draw it in the middle. The white round it won't show in your game.", send: "Add to my game", icon: "pencil", raw: true });
    if (!picture) return;
    try {
      makerAddThing(await makerCutOut(picture, true), "My drawing");
    } catch (problem) {
      makerSays(problem.message);
    }
  }).id = "makerAddDraw";
  way("image", "One of my drawings", "Pick a drawing you've made", () => makerAddFromDrawings(more, note)).id = "makerAddMine";
  way("shapes", "A shape", "A box, a ball or a triangle (good for the ground and walls)", () => makerAddShape(more, note)).id = "makerAddShape";
  way("star", "Sunrise's things", "A star, a coin, a platform, a key…", () => makerAddLibrary(more, note)).id = "makerAddLibrary";
  way("cloud-upload", "A picture", "A picture from this device", function () {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/png,image/jpeg,image/webp,image/gif";
    input.addEventListener("change", async function () {
      const file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) return (note.textContent = "That picture is too big (8 MB at most).");
      note.textContent = "Getting it ready…";
      try {
        const url = await new Promise((done, fail) => {
          const r = new FileReader();
          r.onload = () => done(r.result);
          r.onerror = () => fail(new Error("Couldn't read that picture."));
          r.readAsDataURL(file);
        });
        makerAddThing(await makerCutOut(url, false), file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 30) || "Picture");
        dialog.close();
      } catch (problem) {
        note.textContent = problem.message;
      }
    });
    input.click();
  }).id = "makerAddUpload";
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(title, about, ways, more, note, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// One of my drawings
async function makerAddFromDrawings(more, note) {
  more.textContent = "";
  note.textContent = "Loading your drawings…";
  let drawings = typeof allDrawings !== "undefined" ? allDrawings.filter((d) => d.owner === currentUser.id && d.picture && !d.deleted_at) : [];
  if (!drawings.length) {
    try {
      drawings = (await thumbnailAddresses(null, await Server.listDrawings())).filter((d) => d.owner === currentUser.id && d.picture && !d.deleted_at);
    } catch (problem) {
      note.textContent = friendlyError(problem);
      return;
    }
  }
  note.textContent = drawings.length ? "Pick one. The white round it disappears." : "You haven't any drawings yet. Draw one now instead.";
  const grid = document.createElement("div");
  grid.className = "makerPickGrid";
  for (const d of drawings.slice(0, 40)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerPickDrawing";
    const img = document.createElement("img");
    img.src = d.picture;
    img.alt = "";
    img.crossOrigin = "anonymous";
    const name = document.createElement("small");
    name.textContent = d.title;
    b.append(img, name);
    b.addEventListener("click", async function () {
      note.textContent = "Getting it ready…";
      try {
        makerAddThing(await makerCutOut(d.picture, true), d.title);
        document.getElementById("makerAddDialog").close();
      } catch (problem) {
        note.textContent = problem.message;
      }
    });
    grid.appendChild(b);
  }
  more.appendChild(grid);
}
// A shape in a colour
const makerColours = ["#e03131", "#f08c00", "#fcc419", "#2f9e44", "#1c7ed6", "#7048e8", "#e64980", "#495057", "#8d5524"];
function makerAddShape(more, note) {
  more.textContent = "";
  note.textContent = "Pick a colour, then a shape.";
  let colour = makerColours[3];
  const colours = document.createElement("div");
  colours.className = "makerColours";
  for (const c of makerColours) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (c === colour ? " on" : "");
    b.style.background = c;
    b.setAttribute("aria-label", "Colour " + c);
    b.addEventListener("click", function () {
      colour = c;
      for (const x of colours.children) x.classList.toggle("on", x === b);
    });
    colours.appendChild(b);
  }
  const shapes = document.createElement("div");
  shapes.className = "makerShapes";
  for (const [id, name, w, h] of [["box", "A box", 120, 120], ["ground", "The ground (long)", 480, 60], ["ball", "A ball", 100, 100], ["triangle", "A triangle", 120, 100]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.shape = id;
    b.textContent = name;
    b.addEventListener("click", function () {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const p = c.getContext("2d");
      p.fillStyle = colour;
      if (id === "ball") {
        p.beginPath();
        p.arc(w / 2, h / 2, w / 2 - 1, 0, Math.PI * 2);
        p.fill();
      } else if (id === "triangle") {
        p.beginPath();
        p.moveTo(w / 2, 1);
        p.lineTo(w - 1, h - 1);
        p.lineTo(1, h - 1);
        p.closePath();
        p.fill();
      } else p.fillRect(0, 0, w, h);
      makerAddThing(c.toDataURL("image/png"), id === "ground" ? "Ground" : name.replace(/^A /, "").replace(/^./, (x) => x.toUpperCase()), 480, id !== "ball");
      document.getElementById("makerAddDialog").close();
    });
    shapes.appendChild(b);
  }
  more.append(colours, shapes);
}
// Sunrise's own things, drawn here (no files needed)
const makerLibrary = [
  ["star", "Star", 100, 100, function (p) {
    p.fillStyle = "#fcc419";
    p.strokeStyle = "#e67700";
    p.lineWidth = 5;
    p.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 20 : 46;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      p.lineTo(50 + r * Math.cos(a), 52 + r * Math.sin(a));
    }
    p.closePath();
    p.fill();
    p.stroke();
  }],
  ["coin", "Coin", 80, 80, function (p) {
    p.fillStyle = "#fab005";
    p.strokeStyle = "#e67700";
    p.lineWidth = 6;
    p.beginPath();
    p.arc(40, 40, 34, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    p.fillStyle = "#fff3bf";
    p.fillRect(35, 20, 10, 40);
  }],
  ["platform", "Platform", 300, 50, function (p) {
    p.fillStyle = "#8d5524";
    p.fillRect(0, 14, 300, 36);
    p.fillStyle = "#40c057";
    p.fillRect(0, 0, 300, 16);
  }],
  ["block", "Block", 80, 80, function (p) {
    p.fillStyle = "#d9480f";
    p.fillRect(0, 0, 80, 80);
    p.strokeStyle = "#fff4e6";
    p.lineWidth = 3;
    for (const y of [26, 53]) {
      p.beginPath();
      p.moveTo(0, y);
      p.lineTo(80, y);
      p.stroke();
    }
    for (const [x, y0, y1] of [[40, 0, 26], [20, 26, 53], [60, 26, 53], [40, 53, 80]]) {
      p.beginPath();
      p.moveTo(x, y0);
      p.lineTo(x, y1);
      p.stroke();
    }
  }],
  ["heart", "Heart", 90, 80, function (p) {
    p.fillStyle = "#f03e3e";
    p.beginPath();
    p.moveTo(45, 76);
    p.bezierCurveTo(-20, 30, 15, -15, 45, 20);
    p.bezierCurveTo(75, -15, 110, 30, 45, 76);
    p.fill();
  }],
  ["key", "Key", 100, 50, function (p) {
    p.strokeStyle = "#f59f00";
    p.lineWidth = 9;
    p.beginPath();
    p.arc(22, 25, 15, 0, Math.PI * 2);
    p.moveTo(37, 25);
    p.lineTo(95, 25);
    p.moveTo(80, 25);
    p.lineTo(80, 42);
    p.moveTo(92, 25);
    p.lineTo(92, 40);
    p.stroke();
  }],
  ["door", "Door", 80, 120, function (p) {
    p.fillStyle = "#845ef7";
    p.fillRect(4, 4, 72, 116);
    p.fillStyle = "#e5dbff";
    p.fillRect(12, 12, 56, 46);
    p.fillStyle = "#fcc419";
    p.beginPath();
    p.arc(62, 70, 5, 0, Math.PI * 2);
    p.fill();
  }],
  ["cloud", "Cloud", 160, 90, function (p) {
    p.fillStyle = "#ffffff";
    p.strokeStyle = "#adb5bd";
    p.lineWidth = 3;
    p.beginPath();
    p.arc(50, 55, 30, Math.PI * 0.5, Math.PI * 1.5);
    p.arc(85, 35, 32, Math.PI, Math.PI * 2);
    p.arc(118, 55, 30, Math.PI * 1.5, Math.PI * 0.5);
    p.closePath();
    p.fill();
    p.stroke();
  }],
];
function makerAddLibrary(more, note) {
  more.textContent = "";
  note.textContent = "";
  const grid = document.createElement("div");
  grid.className = "makerPickGrid";
  for (const [id, name, w, h, draw] of makerLibrary) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"));
    const picture = c.toDataURL("image/png");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "makerPickDrawing";
    b.dataset.thing = id;
    const img = document.createElement("img");
    img.src = picture;
    img.alt = "";
    const label = document.createElement("small");
    label.textContent = name;
    b.append(img, label);
    b.addEventListener("click", function () {
      makerAddThing(picture, name, 300, id === "platform" || id === "block");
      document.getElementById("makerAddDialog").close();
    });
    grid.appendChild(b);
  }
  more.appendChild(grid);
}

// A picture made ready for a game: the white round it see-through (only
// the white touching the edges, so white eyes stay white), the empty
// space cut off, at most 400 pixels. Gives back a PNG
async function makerCutOut(source, whiteAway) {
  const img = await new Promise(function (done, fail) {
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => done(i);
    i.onerror = () => fail(new Error("Couldn't use that picture."));
    i.src = source;
  });
  const k0 = Math.min(1, 900 / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * k0));
  const h = Math.max(1, Math.round(img.height * k0));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const p = c.getContext("2d", { willReadFrequently: true });
  p.drawImage(img, 0, 0, w, h);
  const image = p.getImageData(0, 0, w, h);
  const d = image.data;
  if (whiteAway) {
    // (fill in from the edges, through white and nearly white)
    const seen = new Uint8Array(w * h);
    const stack = [];
    const whiteish = (i) => d[i * 4 + 3] < 30 || (d[i * 4] > 225 && d[i * 4 + 1] > 225 && d[i * 4 + 2] > 225);
    for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
    while (stack.length) {
      const i = stack.pop();
      if (seen[i] || !whiteish(i)) continue;
      seen[i] = 1;
      d[i * 4 + 3] = 0;
      const x = i % w;
      if (x > 0) stack.push(i - 1);
      if (x < w - 1) stack.push(i + 1);
      if (i >= w) stack.push(i - w);
      if (i < w * (h - 1)) stack.push(i + w);
    }
    p.putImageData(image, 0, 0);
  }
  let left = w, top = h, right = -1, bottom = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 20) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  if (right < 0) throw new Error("There's nothing there to use. Draw something first!");
  const cw = right - left + 1;
  const ch = bottom - top + 1;
  for (const most of [400, 300, 200]) {
    const k = Math.min(1, most / Math.max(cw, ch));
    const out = document.createElement("canvas");
    out.width = Math.max(1, Math.round(cw * k));
    out.height = Math.max(1, Math.round(ch * k));
    out.getContext("2d").drawImage(c, left, top, cw, ch, 0, 0, out.width, out.height);
    const png = out.toDataURL("image/png");
    if (png.length < 350000) return png;
  }
  throw new Error("That picture is too detailed. Try a simpler one.");
}

// ===== ▶ Play: the player (engine.js, in a locked-down frame) =====
let makerPlaying = false;
let makerFrame = null;
let makerEngineText = null;
let makerPaused = false;
const makerAsks = {}; // (the tests ask the player where everything is)
// The engine's code, fetched once (the frame gets it written into it, so it
// works offline too, and the frame needs nothing from Sunrise's server)
async function makerEngine() {
  if (makerEngineText) return makerEngineText;
  const me = document.querySelector('script[src*="js/maker/maker.js"]');
  const address = me ? me.getAttribute("src").replace("maker.js", "engine.js") : "js/maker/engine.js";
  const response = await fetch(address);
  if (!response.ok) throw new Error("Couldn't load the player.");
  makerEngineText = await response.text();
  return makerEngineText;
}
function makerPlayerPage(engine) {
  return (
    "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style>" +
    "html,body{margin:0;height:100%;background:#15141d;overflow:hidden;font-family:system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none}" +
    "body{display:grid;place-items:center}" +
    "#stage{display:block;width:min(100vw,calc(100vh*16/9));aspect-ratio:16/9;border-radius:6px}" +
    "#pads{position:fixed;inset:auto 0 10px 0;display:none;justify-content:space-between;align-items:flex-end;gap:8px;padding:0 12px;pointer-events:none}" +
    "@media (pointer:coarse){#pads{display:flex}}" +
    ".pad{pointer-events:auto;min-width:64px;min-height:64px;border:2px solid rgba(255,255,255,.6);border-radius:18px;background:rgba(0,0,0,.35);color:white;font:700 20px system-ui,sans-serif}" +
    ".pad-space,.pad-enter{min-width:96px;margin-left:auto}" +
    "#end{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:rgba(0,0,0,.45)}" +
    "#end[hidden]{display:none}" +
    "#endWords{color:white;font-size:clamp(36px,9vw,72px);text-shadow:0 4px 18px rgba(0,0,0,.5)}" +
    "#end.win #endWords{color:#ffe066}" +
    "#again{min-height:52px;padding:0 26px;border:none;border-radius:16px;background:#ffd43b;color:#3d2c00;font:700 20px system-ui,sans-serif}" +
    "#turn{position:fixed;top:12px;left:0;right:0;margin:0;color:#d0cfe6;font-size:15px;text-align:center;display:none}" +
    "@media (orientation:portrait) and (max-width:599px){#turn{display:block}}" +
    "</style></head><body><p id=\"turn\">↻ Turn your phone sideways for a bigger game</p><canvas id=\"stage\" aria-label=\"The game\"></canvas><div id=\"pads\"></div>" +
    "<div id=\"end\" hidden><b id=\"endWords\"></b><button type=\"button\" id=\"again\">Play again</button></div>" +
    "<script>" + engine + "</" + "script></body></html>"
  );
}
// What the player gets: only the game (things, blocks, pictures, colours)
function makerGameForPlayer() {
  const scene = makerScene();
  const pictures = {};
  for (const t of scene.things) pictures[t.pic] = maker.pictures[t.pic];
  return {
    bg: makerBackgrounds[scene.bg].colours,
    things: JSON.parse(JSON.stringify(scene.things)),
    pictures,
  };
}
async function makerPlay() {
  if (!maker || makerPlaying) return;
  let engine;
  try {
    engine = await makerEngine();
  } catch (problem) {
    makerSays(friendlyError(problem));
    return;
  }
  makerPlaying = true;
  makerPaused = false;
  const view = document.getElementById("makerPlayView");
  document.getElementById("makerPlayTitle").textContent = maker.title;
  setIconLabel(document.getElementById("makerPause"), "pause");
  view.hidden = false;
  const box = document.getElementById("makerPlayBox");
  box.textContent = "";
  makerFrame = document.createElement("iframe");
  makerFrame.id = "makerPlayer";
  makerFrame.title = "Your game: " + maker.title;
  // (scripts only: no Sunrise page, no accounts, no storage, no pop-ups, no forms)
  makerFrame.setAttribute("sandbox", "allow-scripts");
  makerFrame.setAttribute("allow", "autoplay");
  makerFrame.srcdoc = makerPlayerPage(engine);
  box.appendChild(makerFrame);
  makerSaveNow(); // (it's saved while you play)
}
function makerTellPlayer(message) {
  if (makerFrame && makerFrame.contentWindow) makerFrame.contentWindow.postMessage(message, "*");
}
function makerTogglePause() {
  makerPaused = !makerPaused;
  makerTellPlayer({ t: "pause", on: makerPaused });
  const b = document.getElementById("makerPause");
  setIconLabel(b, makerPaused ? "play" : "pause");
  b.title = makerPaused ? "Carry on" : "Pause";
  b.setAttribute("aria-label", b.title);
  if (makerFrame) makerFrame.focus();
}
function makerStopPlaying() {
  if (!makerPlaying) return;
  makerPlaying = false;
  if (makerFrame) makerFrame.remove();
  makerFrame = null;
  document.getElementById("makerPlayView").hidden = true;
  const play = document.getElementById("makerPlayButton");
  if (play) play.focus();
}
// Where everything is in the game now (for the tests)
function makerPlayState() {
  return new Promise(function (done) {
    const id = makerId();
    makerAsks[id] = done;
    makerTellPlayer({ t: "state", id });
    setTimeout(() => makerAsks[id] && (delete makerAsks[id], done(null)), 2000);
  });
}
window.addEventListener("message", function (event) {
  if (!makerFrame || event.source !== makerFrame.contentWindow) return; // (only our player)
  const m = event.data || {};
  if (m.t === "ready") {
    makerTellPlayer({ t: "load", game: makerGameForPlayer() });
    makerFrame.focus();
  } else if (m.t === "escape") makerStopPlaying();
  else if (m.t === "state" && makerAsks[m.id]) {
    makerAsks[m.id](m.state);
    delete makerAsks[m.id];
  }
});
