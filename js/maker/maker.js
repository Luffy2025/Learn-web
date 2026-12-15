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
//   (x, y = its middle, on the stage: wide 960 × 540, or tall 540 × 960)
//   words = { kind: "text" | "button", words, size, colour } for words
//   and buttons (their picture is made from these)
// Several scenes (up to 20): the game starts in the first one.
// Its pictures (drawings.pictures): { pic id: "data:image/png…" }

const makerShapes = { wide: [960, 540], tall: [540, 960] };
let makerW = 960; // (the open game's stage: makerUseShape)
let makerH = 540;
function makerUseShape(shape) {
  [makerW, makerH] = makerShapes[shape] || makerShapes.wide;
}
const makerMostScenes = 20;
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

// The scene being made now
function makerScene() {
  return maker.state.scenes[Math.min(maker.sceneAt || 0, maker.state.scenes.length - 1)];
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
  create.addEventListener("click", makerPickStarter); // (starters.js)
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
  const learn = document.createElement("h3");
  learn.textContent = "Learn to build";
  page.append(back, top, learn, makerLessonCards(), heading, note, list); // (makerLessonCards: starters.js)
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
  await learnPeople([...new Set(games.map((g) => g.owner).filter(Boolean))]).catch(function () {}); // ("With Sam": games you build together)
  if (!document.getElementById("makerHome")) return;
  for (const game of games) list.appendChild(makerGameCard(game));
  makerShowFriendGames(page); // (Shared, Friends' games, Recently played: share.js)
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
  const theirs = game.owner && currentUser && game.owner !== currentUser.id;
  when.textContent = (theirs ? "With " + nameOf(game.owner) : "Draft") + " · changed " + makerWhen(game.updated_at);
  open.append(picture, name, when);
  open.addEventListener("click", () => openMakerGame(game.id));
  const edit = document.createElement("span");
  edit.className = "makerGameEdit";
  setIconLabel(edit, "pencil", "Edit");
  open.appendChild(edit);
  const more = dotsButton(() =>
    theirs
      ? [{ icon: "log-out", label: "Leave this game", red: true, action: () => makerLeaveGame(game) }]
      : [
          { icon: "pencil", label: "Rename", action: () => makerRenameGame(game) },
          { icon: "trash-2", label: "Delete", red: true, action: () => makerDeleteGame(game) },
        ],
  );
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
// A game a friend is building with you: stop building it (it stays theirs)
async function makerLeaveGame(game) {
  const sure = await askYesNo("Leave “" + game.title + "”?", { words: "You won't be able to open it any more. It stays " + nameOf(game.owner) + "'s game.", yes: "Leave", no: "Stay" });
  if (!sure) return;
  try {
    await Server.removeDrawingMember(game.id, currentUser.id);
  } catch (problem) {
    tellUser("Couldn't leave it", { words: friendlyError(problem) });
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
function makerEmptyState(shape) {
  return { v: 1, stage: shape === "tall" ? "tall" : "wide", boxes: [], scenes: [{ id: "s1", name: "Scene 1", bg: "sky", things: [] }] };
}
// Your own boxes (like "food"): letters, numbers and spaces, up to 16 letters, up to 10 of them
function makerCleanBoxes(list) {
  const out = [];
  for (const raw of Array.isArray(list) ? list : []) {
    const name = String(raw || "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 16);
    if (/^[a-z0-9 ]+$/.test(name) && name !== "points" && name !== "lives" && !out.includes(name)) out.push(name);
  }
  return out.slice(0, 10);
}
const makerWordColours = ["#212529", "#ffffff", "#e03131", "#f08c00", "#2f9e44", "#1c7ed6", "#7048e8", "#e64980"];
const makerWordSizes = { small: 24, medium: 36, big: 56 };
// Only what makes sense (it comes from the server)
function makerCleanState(raw, pictures) {
  const state = makerEmptyState(raw && raw.stage);
  const [sw, sh] = makerShapes[state.stage];
  const scenes = raw && Array.isArray(raw.scenes) ? raw.scenes.slice(0, makerMostScenes) : [];
  state.boxes = makerCleanBoxes(raw && raw.boxes);
  if (!scenes.length) return state;
  const num = (v, lo, hi, d) => (Number.isFinite(Number(v)) ? Math.min(hi, Math.max(lo, Number(v))) : d);
  state.scenes = scenes.map((scene, i) => ({
    id: typeof scene.id === "string" && /^[a-z0-9]{1,12}$/.test(scene.id) ? scene.id : "s" + (i + 1),
    name: String((scene && scene.name) || "Scene " + (i + 1)).slice(0, 30),
    bg: makerBackgrounds[scene && scene.bg] ? scene.bg : "sky",
    things: (scene && Array.isArray(scene.things) ? scene.things : [])
    .filter((t) => t && typeof t.pic === "string" && pictures[t.pic])
    .slice(0, makerMostThings)
    .map((t) => ({
      id: typeof t.id === "string" ? t.id.slice(0, 12) : makerId(),
      name: String(t.name || "Thing").slice(0, 30),
      pic: t.pic,
      x: num(t.x, -200, sw + 200, sw / 2),
      y: num(t.y, -200, sh + 200, sh / 2),
      w: num(t.w, 8, 960, 100),
      h: num(t.h, 8, 960, 100),
      falls: t.falls === true,
      solid: t.solid === true,
      stay: t.stay !== false,
      player: t.player === true,
      words: makerCleanWords(t.words),
      costumes: [t.pic].concat((Array.isArray(t.costumes) ? t.costumes : []).filter((p) => p !== t.pic && typeof p === "string" && pictures[p])).slice(0, 20),
      stacks: makerCleanStacks(t.stacks),
    })),
  }));
  return state;
}
function makerCleanWords(w) {
  if (!w || (w.kind !== "text" && w.kind !== "button")) return null;
  return {
    kind: w.kind,
    words: String(w.words || "").slice(0, w.kind === "button" ? 30 : 200),
    size: makerWordSizes[w.size] ? w.size : "medium",
    colour: makerWordColours.includes(w.colour) ? w.colour : w.kind === "button" ? "#2f9e44" : "#212529",
  };
}
// starter: a starting point (starters.js), or preset: { title, state,
// pictures } (a lesson). Gives back true if it's made and open
async function makerNewGame(starter, preset) {
  const create = document.getElementById("makerCreate");
  if (create) create.disabled = true;
  let count = 0;
  try {
    count = (await Server.listCreations()).length;
  } catch (problem) {
    // (the server says no below, if it's that)
  }
  const from = preset || (starter && starter !== "blank" ? makerStarter(starter) : null);
  const starterName = starter && starter !== "blank" ? (makerStarters.find((s) => s.id === starter) || {}).name : null;
  const game = {
    id: crypto.randomUUID(),
    title: (preset && preset.title) || (starterName ? "My " + starterName.toLowerCase() : "My game " + (count + 1)),
    state: from ? from.state : makerEmptyState(),
    pictures: from ? from.pictures : {},
  };
  for (const src of Object.values(game.pictures)) makerImage(src);
  try {
    await Server.addCreation({ id: game.id, title: game.title, state: game.state, pictures: game.pictures, thumbnail: makerThumbnail(game.state, game.pictures) });
  } catch (problem) {
    if (create) create.disabled = false;
    const note = document.getElementById("makerHomeNote");
    const words = /up to 20 games/.test(String(problem && problem.message)) ? "You can have up to 20 games. Delete one to make a new one." : /kind/.test(String(problem && problem.message)) ? "Maker needs the server's update 27 first." : friendlyError(problem);
    if (note) note.textContent = words;
    else tellUser("Couldn't make it", { words });
    return false;
  }
  makerLesson = null;
  makerStart(Object.assign(game, { onServer: true, owner: currentUser.id }));
  if (!from) makerOpenAdd(true); // (an empty stage: the first thing, straight away)
  else if (!(preset && preset.quiet)) makerSays("This game works already: press ▶ Play to try it. Then make it your own: change the pictures (⋮ → Change its picture), move things, change the blocks.");
  // (the small picture again, once its pictures have loaded)
  setTimeout(() => maker && maker.id === game.id && (maker.unsaved = true) && makerSaveNow(), 1200);
  return true;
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
  const remix = row.remixed_from_title ? { title: row.remixed_from_title, owner: row.remixed_from_owner } : null;
  await learnPeople([remix && remix.owner, row.owner].filter(Boolean)).catch(function () {});
  makerStart({ id: row.id, title: row.title, state: makerCleanState(row.state, pictures), pictures, onServer: true, remix, owner: row.owner, loadedAt: row.updated_at });
}
function makerStart(game) {
  maker = Object.assign({ picturesChanged: false, sceneAt: 0 }, game);
  makerTrace = null;
  makerShowTraceBar();
  makerUseShape(maker.state.stage);
  for (const src of Object.values(maker.pictures)) makerImage(src); // (ready for the small picture)
  makerUndo = [];
  makerRedo = [];
  makerPicked = makerScene().things.length ? makerScene().things[makerScene().things.length - 1].id : null;
  makerTab = makerPicked ? "blocks" : "things";
  makerBuild();
  showScreen("maker");
  makerShowAll();
  makerJoinTogether(); // (someone else building it with you? together.js)
}
// Back to the Maker page (saving first)
async function closeMaker() {
  makerStopPlaying();
  makerLeaveTogether(); // (together.js)
  makerLesson = null;
  makerShowLesson();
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
    '<button type="button" id="makerShareButton" class="makerShareButton" title="Share it with your friends"></button>' +
    '<button type="button" id="makerUndoButton" class="roundButton" title="Undo (Ctrl+Z)" aria-label="Undo"></button>' +
    '<button type="button" id="makerRedoButton" class="roundButton" title="Redo (Ctrl+Y)" aria-label="Redo"></button>' +
    '<span id="makerSaved" class="makerSaved" role="status"></span>' +
    "</div>" +
    '<div class="makerBody">' +
    '<section class="makerStagePart" aria-label="The stage">' +
    '<div class="makerStageBox"><div id="makerStage" class="makerStage"></div></div>' +
    '<div class="makerStageBar">' +
    '<span class="makerScenes"><label class="makerBgPick">Scene <select id="makerScenePick"></select></label>' +
    '<button type="button" id="makerSceneAdd" class="makerSmallButton" title="Add a scene"></button>' +
    '<button type="button" id="makerSceneMore" class="dotsButton" title="More for this scene"></button></span>' +
    '<label class="makerBgPick">Background <select id="makerBg"></select></label>' +
    '<small id="makerCredit" class="makerCredit" hidden></small></div>' +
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
    '<div class="makerPartTop"><b id="makerBlocksFor">Blocks</b><button type="button" id="makerReadyMade" class="makerReadyMade" title="Give it blocks that are ready to use"></button></div>' +
    '<div id="makerBlocks"></div>' +
    "</section>" +
    "</div>" +
    '<div id="makerPlayView" class="makerPlayView" hidden>' +
    '<div class="makerPlayTop">' +
    '<button type="button" id="makerStop" class="makerStop"></button>' +
    '<b id="makerPlayTitle" class="makerPlayTitle"></b>' +
    '<span id="makerPlayExtras" class="makerPlayExtras" hidden></span>' +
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
  setIconLabel(document.getElementById("makerShareButton"), "share-2", "Share");
  document.getElementById("makerShareButton").addEventListener("click", makerOpenShare); // (share.js)
  setIconLabel(document.getElementById("makerSceneAdd"), "plus", "Scene");
  setIconLabel(document.getElementById("makerSceneMore"), "ellipsis-vertical");
  document.getElementById("makerSceneAdd").addEventListener("click", makerAddScene);
  document.getElementById("makerScenePick").addEventListener("change", (event) => makerOpenScene(Number(event.target.value)));
  document.getElementById("makerSceneMore").addEventListener("click", function (event) {
    const last = maker.state.scenes.length === 1;
    showMenu(event.currentTarget, [
      ...(maker.sceneAt ? [{ icon: "play", label: "Play from this scene", action: () => makerPlay(true) }] : []),
      { icon: "pencil", label: "Rename this scene", action: makerRenameScene },
      { icon: "copy", label: "Make a copy of this scene", action: makerCopyScene },
      { icon: "monitor-smartphone", label: maker.state.stage === "tall" ? "Make the game wide" : "Make the game tall (for phones)", action: makerSwapShape },
    ].concat(last ? [] : [{ icon: "trash-2", label: "Delete this scene", red: true, action: makerDeleteScene }]));
  });
  document.getElementById("makerStop").addEventListener("click", makerStopPlaying);
  document.getElementById("makerRestart").addEventListener("click", () => makerTellPlayer({ t: "restart" }));
  document.getElementById("makerPause").addEventListener("click", makerTogglePause);
  setIconLabel(document.getElementById("makerUndoButton"), "undo-2");
  setIconLabel(document.getElementById("makerRedoButton"), "redo-2");
  setIconLabel(document.getElementById("makerTabThings"), "shapes", "Things");
  setIconLabel(document.getElementById("makerTabBlocks"), "layers", "Blocks");
  setIconLabel(document.getElementById("makerAddThing"), "plus", "Add a thing");
  setIconLabel(document.getElementById("makerReadyMade"), "sparkles", "Ready-made");
  document.getElementById("makerReadyMade").addEventListener("click", (event) => makerBehaviourMenu(event.currentTarget)); // (starters.js)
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
    if (makerTogether && makerTogether.watching) return; // (watching someone else change it)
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
  makerShowScenes();
  // (a remix: where it came from, for good)
  const credit = document.getElementById("makerCredit");
  credit.hidden = !maker.remix;
  credit.textContent = maker.remix ? "Remixed from “" + maker.remix.title + "” by " + nameOf(maker.remix.owner) : "";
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
  stage.classList.toggle("tall", maker.state.stage === "tall");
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
  makerLessonCheck(); // (starters.js)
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
    const costumes = (t.costumes || []).length;
    count.textContent = (n ? n + (n === 1 ? " block" : " blocks") : "no blocks yet") + (costumes > 1 ? " · " + costumes + " costumes" : "");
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
      t.words ? { icon: "type", label: t.words.kind === "button" ? "Change the button" : "Change the words", action: () => makerOpenAdd(false, t.id, t.words.kind) } : { icon: "image", label: "Change its picture", action: () => makerOpenAdd(false, t.id) },
      ...(t.words ? [] : [{ icon: "plus", label: "Add a costume (another picture)", action: () => makerOpenAdd(false, null, null, t.id) }]),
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
  // (its pictures go too, if nothing else uses them)
  const used = new Set(maker.state.scenes.flatMap((s) => s.things.flatMap((x) => x.costumes || [x.pic])));
  for (const p of t.costumes || [t.pic])
    if (!used.has(p)) {
      delete maker.pictures[p];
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
// solid: the ground, platforms, blocks. words: for words and buttons (makerCleanWords)
function makerAddThing(picture, name, most, solid, words) {
  if (!maker) return;
  if (makerScene().things.length >= makerMostThings) return makerSays("That's the most things a game can have.");
  if (Object.keys(maker.pictures).length >= makerMostPictures) return makerSays("That's the most pictures a game can have. Delete a thing to add another.");
  const img = new Image();
  const swap = makerReplacing && makerThing(makerReplacing);
  const dress = makerCostumeFor && makerThing(makerCostumeFor);
  img.onload = function () {
    makerBefore();
    makerImage(picture);
    if (dress) {
      // Another costume for a thing (the same size as its first)
      const pic = makerId();
      maker.pictures[pic] = picture;
      dress.costumes = (dress.costumes && dress.costumes.length ? dress.costumes : [dress.pic]).concat([pic]).slice(0, 20);
      maker.picturesChanged = true;
      makerCostumeFor = null;
      makerPick(dress.id);
      makerChanged();
      makerSays(dress.name + " has " + dress.costumes.length + " costumes now. Looks → “next costume” switches to the next one.");
      return;
    }
    if (swap) {
      // A new picture for a thing (its blocks and place stay; about the same size)
      const old = swap.pic;
      const pic = makerId();
      maker.pictures[pic] = picture;
      swap.pic = pic;
      swap.costumes = [pic].concat((swap.costumes || []).slice(1)); // (it's the first costume)
      // (new words: their own size; a new picture: about the same size as before)
      const k = words ? 1 : Math.max(swap.w, swap.h) / Math.max(img.width, img.height);
      swap.w = Math.max(12, Math.round(img.width * k));
      swap.h = Math.max(12, Math.round(img.height * k));
      if (words) {
        const autoName = swap.words ? (swap.words.kind === "button" ? "Button: " + swap.words.words : swap.words.words.split("\n")[0]).slice(0, 30) : null;
        if (swap.name === autoName) swap.name = name;
        swap.words = words;
      }
      if (!maker.state.scenes.some((s) => s.things.some((x) => (x.costumes || [x.pic]).includes(old)))) delete maker.pictures[old];
      maker.picturesChanged = true;
      makerReplacing = null;
      makerPick(swap.id);
      makerChanged();
      makerSays(swap.name + " has a new picture. Its blocks are the same.");
      return;
    }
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
      words: words || null,
      costumes: [pic],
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
  document.getElementById("makerReadyMade").hidden = !t;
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
    scenes: () => maker.state.scenes.map((s) => [s.id, s.name]),
    boxes: () => [["points", "points"], ["lives", "lives"]].concat((maker.state.boxes || []).map((b) => [b, b])),
    addBox: makerAddBox,
    ran: () => makerTrace, // (after playing: how many times each block happened)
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
  return JSON.stringify({ title: maker.title, state: maker.state, pictures: maker.pictures, picked: makerPicked, sceneAt: maker.sceneAt || 0 });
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
  maker.sceneAt = Math.min(s.sceneAt || 0, s.state.scenes.length - 1);
  makerUseShape(maker.state.stage);
  makerPicked = s.picked && makerScene().things.some((t) => t.id === s.picked) ? s.picked : null;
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
  if (makerTrace) makerClearTrace(); // (what happened is out of date now)
  makerLessonCheck(); // (a lesson's step done? starters.js)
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
  if (makerTogether && makerTogether.watching) return; // (someone else is changing it: together.js)
  const game = maker;
  game.unsaved = false;
  const changes = { title: game.title, state: game.state, thumbnail: makerThumbnail(game.state, game.pictures) };
  if (game.picturesChanged) changes.pictures = game.pictures;
  game.picturesChanged = false;
  makerSaving = (async function () {
    try {
      if (Server.saveGame) {
        // (only if nobody else saved it since we got it: building together)
        const result = await Server.saveGame(game.id, changes, game.loadedAt || null);
        if (result.ok) {
          game.loadedAt = result.updated_at;
          game.saveProblem = null;
          makerTellSaved(); // (together.js)
        } else if (game.loadedAt && (await Server.getDrawing(game.id))) {
          game.unsaved = true;
          if (changes.pictures) game.picturesChanged = true;
          game.saveProblem = "Not saved: someone else changed it";
          setTimeout(() => makerSaveClash(game), 0);
        } else game.saveProblem = "This game isn't there any more";
        return;
      }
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
  const [sw, sh] = makerShapes[state.stage] || makerShapes.wide;
  const k = Math.min(320 / sw, 180 / sh);
  const ox = (320 - sw * k) / 2; // (a tall game: in the middle, with a band each side)
  p.fillStyle = "#e9e6f5";
  p.fillRect(0, 0, 320, 180);
  const [a, b] = makerBackgrounds[scene.bg].colours;
  const g = p.createLinearGradient(0, 0, 0, 180);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  p.fillStyle = g;
  p.fillRect(ox, 0, sw * k, sh * k);
  for (const t of scene.things) {
    const src = pictures[t.pic];
    if (!src) continue;
    const img = makerImage(src);
    if (img.complete && img.naturalWidth) p.drawImage(img, ox + (t.x - t.w / 2) * k, (t.y - t.h / 2) * k, t.w * k, t.h * k);
  }
  const webp = c.toDataURL("image/webp", 0.75);
  return webp.startsWith("data:image/webp") ? webp : c.toDataURL("image/jpeg", 0.8);
}

// ===== Add a thing =====
// replacing: a thing's id (⋮ → Change its picture: it keeps its blocks)
let makerReplacing = null;
// wordsKind: open straight at the words form ("text" or "button": ⋮ → Change the words)
// costumeFor: a thing's id (⋮ → Add a costume: another picture for it)
let makerCostumeFor = null;
function makerOpenAdd(first, replacing, wordsKind, costumeFor) {
  makerReplacing = replacing || null;
  makerCostumeFor = costumeFor || null;
  let dialog = document.getElementById("makerAddDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "makerAddDialog";
  dialog.setAttribute("aria-labelledby", "makerAddTitle");
  const title = document.createElement("h3");
  title.id = "makerAddTitle";
  const swapping = makerReplacing && makerThing(makerReplacing);
  const dressing = makerCostumeFor && makerThing(makerCostumeFor);
  setIconLabel(title, swapping ? "image" : "plus", swapping ? "A new picture for " + swapping.name : dressing ? "Another costume for " + dressing.name : first ? "Add your first thing" : "Add a thing");
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = dressing ? "A costume is another picture for it: “next costume” switches between them (like a film's frames)." : swapping ? "It keeps its blocks, and stays where it is." : first ? "Start with a character: the one you'll move in your game. Draw one, or use one of your drawings." : "A character, something to collect, the ground, a wall…";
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
    b.addEventListener("click", function () {
      go();
      // (a phone: the form it opens is below the choices, so show it)
      setTimeout(() => more.firstChild && more.scrollIntoView && more.scrollIntoView({ block: "nearest" }), 60);
    });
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
  if (!swapping && !dressing) {
    way("type", "Words", "A story's words, a title, a sign", () => makerWordsForm(more, note, "text")).id = "makerAddWords";
    way("circle-dot", "A button", "Something to tap: “Open the door”, “Play again”", () => makerWordsForm(more, note, "button")).id = "makerAddButton";
  }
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
  if (wordsKind) {
    ways.hidden = true;
    makerWordsForm(more, note, wordsKind, swapping && swapping.words);
  }
  // (makerReplacing stays set after it closes: Draw it now closes it first,
  // then draws. Opening it again, or the new picture arriving, resets it)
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
    "@media (orientation:portrait) and (max-width:599px){body:not(.tall) #turn{display:block}}" +
    "#ask{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);width:min(520px,calc(100vw - 24px));box-sizing:border-box;padding:14px;border-radius:18px;background:white;box-shadow:0 8px 30px rgba(0,0,0,.4)}" +
    "#ask[hidden]{display:none}" +
    "#askWords{margin:0 0 10px;color:#212529;font:700 18px system-ui,sans-serif}" +
    "#askForm{display:flex;gap:8px}" +
    "#askInput{flex:1;min-width:0;min-height:44px;padding:0 12px;border:2px solid #ced4da;border-radius:12px;font:16px system-ui,sans-serif}" +
    "#askForm button{min-height:44px;padding:0 18px;border:none;border-radius:12px;background:#2f9e44;color:white;font:700 16px system-ui,sans-serif}" +
    "</style></head><body><p id=\"turn\">↻ Turn your phone sideways for a bigger game</p><canvas id=\"stage\" aria-label=\"The game\"></canvas><div id=\"pads\"></div>" +
    "<div id=\"end\" hidden><b id=\"endWords\"></b><button type=\"button\" id=\"again\">Play again</button></div>" +
    "<div id=\"ask\" hidden><p id=\"askWords\"></p><form id=\"askForm\"><input id=\"askInput\" maxlength=\"60\" autocomplete=\"off\" aria-label=\"Your answer\"><button>OK</button></form></div>" +
    "<script>" + engine + "</" + "script></body></html>"
  );
}
// What the player gets: only the game (things, blocks, pictures, colours)
// (start: which scene it starts in: the first, or "Play from this scene")
let makerPlayFrom = 0;
let makerPlaySource = null; // what's playing: the game being made, or a friend's (share.js)
function makerGameForPlayer() {
  const game = makerPlaySource || maker;
  const pictures = {};
  for (const scene of game.state.scenes) for (const t of scene.things) for (const p of t.costumes || [t.pic]) pictures[p] = game.pictures[p];
  return {
    size: makerShapes[game.state.stage] || makerShapes.wide,
    boxes: game.state.boxes || [],
    start: Math.min(makerPlayFrom, game.state.scenes.length - 1),
    scenes: game.state.scenes.map((scene) => ({ id: scene.id, bg: makerBackgrounds[scene.bg].colours, things: JSON.parse(JSON.stringify(scene.things)) })),
    pictures,
  };
}
// source: a friend's game ({ title, state, pictures }: share.js), or the one being made
async function makerPlay(fromThisScene, source) {
  if ((!maker && !source) || makerPlaying) return;
  makerPlaySource = source || null;
  makerPlayFrom = fromThisScene === true && maker ? maker.sceneAt || 0 : 0;
  let engine;
  try {
    engine = await makerEngine();
  } catch (problem) {
    makerSays(friendlyError(problem));
    return;
  }
  makerPlaying = true;
  makerPaused = false;
  if (makerLesson) makerLessonPlayed = true; // (a lesson's "press Play" step: starters.js)
  const view = document.getElementById("makerPlayView");
  const title = (source || maker).title;
  document.getElementById("makerPlayTitle").textContent = title;
  makerShowViewing(); // (a friend's game: who made it, ❤️, comments: share.js)
  setIconLabel(document.getElementById("makerPause"), "pause");
  view.hidden = false;
  const box = document.getElementById("makerPlayBox");
  box.textContent = "";
  makerFrame = document.createElement("iframe");
  makerFrame.id = "makerPlayer";
  makerFrame.title = (source ? "" : "Your game: ") + title;
  // (scripts only: no Sunrise page, no accounts, no storage, no pop-ups, no forms)
  makerFrame.setAttribute("sandbox", "allow-scripts");
  makerFrame.setAttribute("allow", "autoplay");
  makerFrame.srcdoc = makerPlayerPage(engine);
  box.appendChild(makerFrame);
  if (!source) makerSaveNow(); // (it's saved while you play)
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
// (a game played from somewhere else, like an arcade machine in World:
// where to go back to when it stops)
let makerAfterPlay = null;
function makerStopPlaying() {
  if (!makerPlaying) return;
  makerPlaying = false;
  const frame = makerFrame;
  makerFrame = null;
  document.getElementById("makerPlayView").hidden = true;
  // Your own game: ask the player what happened (each block's count), then
  // it goes (the "what went wrong" helper: the blocks show it)
  if (frame && !makerViewing && !makerPlaySource && maker) {
    const game = maker;
    makerAskTrace(frame).then(function (ran) {
      frame.remove();
      if (ran && maker === game && !makerPlaying) makerShowTrace(ran);
    });
  } else if (frame) frame.remove();
  makerPlaySource = null;
  if (makerAfterPlay) {
    const back = makerAfterPlay;
    makerAfterPlay = null;
    makerViewing = null;
    back();
    return;
  }
  // (a friend's game: back to the Maker page)
  if (makerViewing) {
    makerViewing = null;
    if (!maker) {
      if (typeof showGamesApp === "function") showGamesApp();
      showMakerHome();
      return;
    }
  }
  const play = document.getElementById("makerPlayButton");
  if (play) play.focus();
  makerLessonCheck();
}
// ----- What happened (the "what went wrong" helper) -----
// After playing your game, each block says how many times it happened
// (×3), and the ones that never happened are grey: that's usually where
// a game goes wrong (the wrong When, a check that's never true…)
let makerTrace = null;
const makerTraceAsks = {};
function makerAskTrace(frame) {
  return new Promise(function (done) {
    const id = makerId();
    makerTraceAsks[id] = { done, from: frame.contentWindow };
    frame.contentWindow.postMessage({ t: "trace", id }, "*");
    setTimeout(() => makerTraceAsks[id] && (delete makerTraceAsks[id], done(null)), 400);
  });
}
function makerShowTrace(ran) {
  makerTrace = ran;
  makerShowBlocks();
  makerShowTraceBar();
}
function makerClearTrace() {
  makerTrace = null;
  makerShowTraceBar();
  if (makerBlocksEd) makerBlocksEd.show();
}
function makerShowTraceBar() {
  let bar = document.getElementById("makerTraceBar");
  if (!makerTrace) {
    if (bar) bar.remove();
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "makerTraceBar";
    bar.className = "makerTraceBar";
    const part = document.getElementById("makerBlocksPart");
    part.insertBefore(bar, document.getElementById("makerBlocks"));
  }
  bar.textContent = "";
  const words = document.createElement("span");
  words.textContent = "What happened when you played: ×3 = it happened 3 times. Grey = it never happened (is its When right? is its check ever true?).";
  const hide = document.createElement("button");
  hide.type = "button";
  hide.id = "makerTraceHide";
  hide.textContent = "Hide";
  hide.addEventListener("click", makerClearTrace);
  bar.append(iconElement("search"), words, hide);
}
// Make a box (Points: a box keeps a number, like food or coins)
async function makerAddBox() {
  if (!maker) return false;
  const boxes = maker.state.boxes || (maker.state.boxes = []);
  if (boxes.length >= 10) {
    makerSays("That's 10 boxes: the most a game can have.");
    return false;
  }
  const name = await askText("Make a box", { words: "A box keeps a number while the game plays, like food, coins or speed. What's it called?", most: 16, yes: "Make it" });
  if (!name || !maker) return false;
  const clean = makerCleanBoxes([name])[0];
  if (!clean) {
    makerSays("Use letters and numbers for its name (not points or lives: they're there already).");
    return false;
  }
  if (boxes.includes(clean)) {
    makerSays("There's a box called " + clean + " already.");
    return false;
  }
  makerBefore();
  boxes.push(clean);
  makerChanged();
  makerSays("A box called " + clean + ": find it in the Points blocks. It starts at 0, and shows in the corner while you play.");
  return true;
}
// Where everything is in the game now (for the tests)
function makerPlayState() {
  return new Promise(function (done) {
    if (!makerFrame) return done(null); // (not playing)
    const id = makerId();
    makerAsks[id] = done;
    makerTellPlayer({ t: "state", id });
    setTimeout(() => makerAsks[id] && (delete makerAsks[id], done(null)), 500); // (still loading)
  });
}
window.addEventListener("message", function (event) {
  const m0 = event.data || {};
  if (m0.t === "trace" && makerTraceAsks[m0.id] && makerTraceAsks[m0.id].from === event.source) {
    makerTraceAsks[m0.id].done(m0.ran && typeof m0.ran === "object" ? m0.ran : null);
    delete makerTraceAsks[m0.id];
    return;
  }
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

// ===== Scenes =====
// A game can have several scenes (a story's pages, a game's levels). Each
// has its own background and things. "open scene" (a Control block) goes
// to another one while playing.
function makerShowScenes() {
  const pick = document.getElementById("makerScenePick");
  if (!pick || !maker) return;
  pick.textContent = "";
  maker.state.scenes.forEach(function (s, i) {
    const o = document.createElement("option");
    o.value = String(i);
    o.textContent = i + 1 + ". " + s.name;
    pick.appendChild(o);
  });
  pick.value = String(maker.sceneAt || 0);
  document.getElementById("makerSceneAdd").disabled = maker.state.scenes.length >= makerMostScenes;
}
function makerOpenScene(i) {
  maker.sceneAt = Math.max(0, Math.min(maker.state.scenes.length - 1, i));
  const things = makerScene().things;
  makerPicked = things.length ? things[things.length - 1].id : null;
  makerShowAll();
  makerLessonCheck();
}
function makerAddScene() {
  if (maker.state.scenes.length >= makerMostScenes) return;
  makerBefore();
  const n = maker.state.scenes.length + 1;
  let id = "s" + n;
  while (maker.state.scenes.some((s) => s.id === id)) id = "s" + makerId().slice(0, 5);
  maker.state.scenes.push({ id, name: "Scene " + n, bg: makerScene().bg, things: [] });
  makerOpenScene(maker.state.scenes.length - 1);
  makerChanged();
  makerSays("A new scene. To go to it while playing: Control → “open scene”.");
}
async function makerRenameScene() {
  const scene = makerScene();
  const name = await askText("Rename this scene", { value: scene.name, most: 30, yes: "Rename" });
  if (!name || !name.trim() || !maker) return;
  makerBefore();
  scene.name = name.trim().slice(0, 30);
  makerShowAll();
  makerChanged();
}
function makerCopyScene() {
  if (maker.state.scenes.length >= makerMostScenes) return;
  makerBefore();
  const scene = makerScene();
  const copy = JSON.parse(JSON.stringify(scene));
  copy.id = "s" + makerId().slice(0, 5);
  copy.name = (scene.name + " 2").slice(0, 30);
  // (new ids for its things, and blocks that point at them point at the copies)
  const ids = {};
  for (const t of copy.things) ids[t.id] = makerId();
  const renew = (list) =>
    list.forEach(function (b) {
      b.id = makerId();
      for (const k of Object.keys(b.f || {})) if (ids[b.f[k]]) b.f[k] = ids[b.f[k]];
      if (b.cond) renew([b.cond]);
      renew(b.body || []);
      renew(b.body2 || []);
    });
  for (const t of copy.things) {
    t.id = ids[t.id];
    for (const s of t.stacks) {
      s.id = makerId();
      renew(s.blocks);
    }
  }
  maker.state.scenes.splice((maker.sceneAt || 0) + 1, 0, copy);
  makerOpenScene((maker.sceneAt || 0) + 1);
  makerChanged();
}
async function makerDeleteScene() {
  if (maker.state.scenes.length < 2) return;
  const scene = makerScene();
  const sure = await askYesNo("Delete “" + scene.name + "”?", { words: "Its things and their blocks go too. (Undo brings it back.)", yes: "Delete", no: "Keep it", danger: true });
  if (!sure || !maker) return;
  makerBefore();
  const i = maker.sceneAt || 0;
  maker.state.scenes.splice(i, 1);
  // (pictures nothing uses any more go too)
  const used = new Set(maker.state.scenes.flatMap((s) => s.things.flatMap((t) => t.costumes || [t.pic])));
  for (const pic of Object.keys(maker.pictures)) if (!used.has(pic)) delete maker.pictures[pic];
  maker.picturesChanged = true;
  makerOpenScene(Math.max(0, i - 1));
  makerChanged();
}
// Wide (960 × 540) or tall (540 × 960, for phones): things keep their places, moved in to fit
function makerSwapShape() {
  makerBefore();
  maker.state.stage = maker.state.stage === "tall" ? "wide" : "tall";
  makerUseShape(maker.state.stage);
  for (const s of maker.state.scenes)
    for (const t of s.things) {
      t.x = Math.min(makerW - Math.min(t.w, makerW) / 2, Math.max(Math.min(t.w, makerW) / 2, t.x));
      t.y = Math.min(makerH - Math.min(t.h, makerH) / 2, Math.max(Math.min(t.h, makerH) / 2, t.y));
    }
  makerShowAll();
  makerChanged();
  makerSays(maker.state.stage === "tall" ? "Tall now: good for phones, cards and stories." : "Wide now.");
}

// ===== Words and buttons =====
// Their picture is made from their words (so it can be changed any time)
function makerWordsPicture(w) {
  const c = document.createElement("canvas");
  const p = c.getContext("2d");
  const size = w.kind === "button" ? 30 : makerWordSizes[w.size] || 36;
  const font = "bold " + size + "px system-ui, -apple-system, 'Segoe UI', sans-serif";
  p.font = font;
  const most = w.kind === "button" ? 420 : Math.round(makerW * 0.8);
  // (words that don't fit go on the next line)
  const lines = [];
  for (const para of String(w.words || " ").split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const tryLine = line ? line + " " + word : word;
      if (p.measureText(tryLine).width > most && line) {
        lines.push(line);
        line = word;
      } else line = tryLine;
    }
    lines.push(line);
  }
  const lineH = Math.round(size * 1.25);
  const textW = Math.max(...lines.map((l) => p.measureText(l).width), 10);
  const padX = w.kind === "button" ? 30 : 6;
  const padY = w.kind === "button" ? 16 : 4;
  c.width = Math.ceil(textW + padX * 2);
  c.height = Math.ceil(lines.length * lineH + padY * 2);
  p.font = font;
  p.textBaseline = "middle";
  p.textAlign = "center";
  if (w.kind === "button") {
    p.fillStyle = w.colour;
    p.beginPath();
    if (p.roundRect) p.roundRect(2, 2, c.width - 4, c.height - 4, 18);
    else p.rect(2, 2, c.width - 4, c.height - 4);
    p.fill();
    p.fillStyle = "rgba(0,0,0,0.18)";
    p.fillRect(2, c.height - 8, c.width - 4, 6);
    p.fillStyle = ["#ffffff", "#fcc419"].includes(w.colour) ? "#212529" : "#ffffff";
  } else {
    p.fillStyle = w.colour;
    // (white words get a dark edge, so they show on light backgrounds too)
    if (w.colour === "#ffffff") {
      p.strokeStyle = "rgba(0,0,0,0.55)";
      p.lineWidth = Math.max(3, size / 9);
      lines.forEach((l, i) => p.strokeText(l, c.width / 2, padY + lineH * i + lineH / 2));
    }
  }
  lines.forEach((l, i) => p.fillText(l, c.width / 2, padY + lineH * i + lineH / 2));
  return c.toDataURL("image/png");
}
// The form for words or a button (in the Add a thing window, or ⋮ → Change the words)
function makerWordsForm(more, note, kind, was) {
  more.textContent = "";
  note.textContent = kind === "button" ? "A button to tap: give it blocks with “when this is tapped” (like “open scene”)." : "Words on the stage: a story's words, a title, a sign…";
  const w = Object.assign({ kind, words: "", size: "medium", colour: kind === "button" ? "#2f9e44" : "#212529" }, was || {});
  const box = document.createElement(kind === "button" ? "input" : "textarea");
  box.id = "makerWordsBox";
  box.className = "makerWordsBox";
  box.maxLength = kind === "button" ? 30 : 200;
  box.value = w.words;
  box.placeholder = kind === "button" ? "Open the door" : "Once upon a time…";
  box.setAttribute("aria-label", kind === "button" ? "The button's words" : "The words");
  if (kind !== "button") box.rows = 3;
  more.appendChild(box);
  if (kind !== "button") {
    const sizes = document.createElement("div");
    sizes.className = "makerShapes";
    for (const [id, label] of [["small", "Small"], ["medium", "Medium"], ["big", "Big"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.size = id;
      b.textContent = label;
      b.classList.toggle("on", w.size === id);
      b.setAttribute("aria-pressed", String(w.size === id));
      b.addEventListener("click", function () {
        w.size = id;
        for (const x of sizes.children) {
          x.classList.toggle("on", x === b);
          x.setAttribute("aria-pressed", String(x === b));
        }
      });
      sizes.appendChild(b);
    }
    more.appendChild(sizes);
  }
  const colours = document.createElement("div");
  colours.className = "makerColours";
  for (const c of makerWordColours) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch" + (c === w.colour ? " on" : "");
    b.style.background = c;
    b.setAttribute("aria-label", "Colour " + c);
    b.addEventListener("click", function () {
      w.colour = c;
      for (const x of colours.children) x.classList.toggle("on", x === b);
    });
    colours.appendChild(b);
  }
  more.appendChild(colours);
  const add = document.createElement("button");
  add.type = "button";
  add.id = "makerWordsAdd";
  add.className = "makerAddThing";
  setIconLabel(add, "check", was ? "Change it" : kind === "button" ? "Add the button" : "Add the words");
  add.addEventListener("click", function () {
    w.words = box.value.trim();
    if (!w.words) {
      note.textContent = "Type something first!";
      box.focus();
      return;
    }
    const name = kind === "button" ? "Button: " + w.words : w.words.split("\n")[0];
    makerAddThing(makerWordsPicture(w), name.slice(0, 30), 4000, false, makerCleanWords(w));
    document.getElementById("makerAddDialog").close();
  });
  more.appendChild(add);
  setTimeout(() => box.focus(), 50);
}
