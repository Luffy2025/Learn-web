// Sunrise World: the World screen's page (docs/WORLD-ARCHITECTURE.md).
//
// Dashboard → My World: your own land in 3D (your island; your home inside
// the cottage; Explore, the big world; the previews in ⋮), with you there as
// your avatar, Build, the map, coins and quests, your things, visiting
// friends. The first time, Sunrise makes you a starter island and saves it
// (update 30: worlds, world_chunks), so it's the same on every device.
//
// This file is what has to work before World's game has loaded: the
// Dashboard card, opening and closing World, the screen's bare page (so it
// shows at once, with its note, on a slow network), and loading the game
// (main.js). The rest is the core (js/world/core/: the screen is
// core/screen.js) and the features (js/world/features/). The old names the
// tests and the previews' screen still use: world-names.js.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

// (worldNow, worldShown, worldWalk, worldMode, worldBuilder and worldCoins are
// World's state by the names the tests read; the rest: worldState:
// js/world/core/compat.js, loaded first)
let worldGame = null; // the game (js/world/main.js): made the first time World opens (worldStartGame)
let worldMyLook = null; // (your look: from your own island, wherever you are)

// ----- Dashboard: the My World card -----
function worldCard() {
  const card = document.createElement("button");
  card.type = "button";
  card.id = "worldCard";
  card.className = "worldCard";
  const picture = document.createElement("span");
  picture.className = "worldCardPicture";
  picture.setAttribute("aria-hidden", "true");
  const words = document.createElement("span");
  words.className = "worldCardWords";
  const title = document.createElement("b");
  title.textContent = "My World";
  const about = document.createElement("small");
  about.textContent = "Your own island in 3D: walk around it as your avatar, build on it, and do quests for coins to spend in the shop.";
  words.append(title, about);
  const go = document.createElement("span");
  go.className = "gamePlay";
  go.append(document.createTextNode("Open "), iconElement("chevron-right"));
  card.append(picture, words, go);
  card.addEventListener("click", openWorld);
  return card;
}
function showWorldCard() {
  const page = document.getElementById("dashboardPage");
  if (!page || document.getElementById("worldCard")) return;
  const hero = page.querySelector(".dashboardHero");
  if (hero) hero.after(worldCard());
  else page.prepend(worldCard());
  document.getElementById("worldCard").after(farmCard());
}
// ----- Dashboard: the Farm card: the farm window outside World (features/garden/outside.js, loaded on a tap; no 3D,
// nothing of World made). No counts or badges (nothing to pull a child back) -----
function farmCard() {
  const card = /** @type {HTMLElement} */ (worldCard().cloneNode(true)); // (My World's card's shape, without its opening)
  card.id = "farmCard";
  card.classList.add("farmCard");
  card.querySelector(".worldCardPicture").classList.add("farmCardPicture");
  card.querySelector(".worldCardWords b").textContent = "Farm";
  card.querySelector(".worldCardWords small").textContent = "Your farm: plant crops, watch them grow, harvest and sell them, and help on your friends' farms.";
  // (a tap: the window outside World, from Sunrise's own services)
  card.addEventListener("click", () => {
    if (!currentUser) return;
    const base = /** @type {HTMLScriptElement} */ (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    const services = () => ({ Server, iconElement, askYesNo, friendlyError, openReport, assetsBase: new URL("../../assets/world/", base).href });
    worldModule("features/garden/outside.js")
      .then((m) => m.openFarmOutside(services))
      .catch((problem) => tellUser("The farm didn't open", { words: friendlyError(problem) }));
  });
  return card;
}
showWorldCard();

// ----- Opening World -----
function worldHas3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch (problem) {
    return false;
  }
}
async function openWorld() {
  return worldOpenTo(null);
}
// (your world ready (made the first time, brought up to date, your look), then the map: yours, or target's
// ({ id, options } for maps.enter: a development link's map), in one show)
async function worldOpenTo(target) {
  if (worldState.opening || !currentUser) return;
  if (worldShown) {
    // (from a friend's island: back to yours)
    await worldGame.save.now();
    worldGame.screen.stop();
  }
  worldBuild();
  showScreen("world");
  if (!worldHas3D()) {
    // (before loading anything: a device without 3D needn't download the 3D part)
    worldSays("This device can't show 3D worlds (its browser has 3D graphics, called WebGL, turned off or missing). Try another device, or a newer browser.", false, true);
    return;
  }
  worldState.opening = true;
  worldSays("Getting your island ready…", true);
  const game = worldGameReady(); // (loading while the island loads)
  const tapped = performance.now();
  game.then(() => worldGame.screen.prepare(tapped)).catch(() => {}); // (and the 3D files with it: World opens sooner)
  try {
    let worlds = await Server.myWorlds();
    if (!worlds.length) {
      // The first time: a starter island, saved straight away
      worldSays("Making your island…", true);
      await game;
      await Server.createWorld("My island", worldGame.maps.get("myLand").starter());
      worlds = await Server.myWorlds();
    }
    const w = worlds[0];
    let chunks = await Server.worldChunks(w.id);
    // (a world made before the big world: the causeways out to the open land, once)
    if (!(w.settings && w.settings.big >= 2)) {
      await game;
      chunks = await worldGame.maps.get("myLand").upgrade(w.id, chunks, Server);
      w.settings = Object.assign({}, w.settings, { big: 2 });
      try {
        await Server.saveWorld(w.id, { settings: w.settings });
      } catch (problem) {
        // (next time, then)
      }
    }
    const world = { id: w.id, name: w.name, settings: w.settings || {}, chunks, owner: currentUser.id, visitors: w.visitors || "friends" };
    await game;
    const inside = worldGame.screen.wasInside(w.id) && chunks.some((c) => c.cx === 16 && c.cz === 16);
    // (the room you were in, if it's still there)
    const was = worldGame.screen.wasInside(w.id, true);
    world.room = inside && chunks.some((c) => c.cx === was && c.cz === 16) ? was : 16;
    worldMyLook = (w.settings || {}).avatar || null;
    await game;
    // (a link to your land: your land, even if you were last in your home)
    if (target && target.id === "myLand") worldGame.maps.enter("myLand", { world, session: "own" });
    else if (target) worldGame.maps.enter(target.id, target.options);
    else worldGame.maps.enter(inside ? "home" : "myLand", { world, session: "own" });
    /** @type {HTMLInputElement} */ (document.getElementById("worldName")).value = worldNow.name;
    await worldGame.screen.show();
  } catch (problem) {
    const words = /worlds|relation|schema cache/.test(String(problem && problem.message)) ? "World needs the server's update 30 first (supabase/updates/update-30-world.sql)." : friendlyError(problem);
    worldSays(words, false, true);
  }
  worldState.opening = false;
}
// A development link (js/online/worldlink.js, docs/design/CORE_DEV_TOOLS_PRD.md R1): World's normal opening (your
// island made or brought up to date, your look, 3D checked), straight to the link's map in one show, standing where it
// says (core/screen.js: game.arriveAt). Anything not right: the dashboard and a plain message, never the link's words.
// The address keeps the link while you're on its map (a refresh opens it again); leaving it, the link goes
/** @param {{ world: string, x: number|null, z: number|null, face: number|null, template: string|null, seed: number|null, problem: string }} link */
async function openWorldLink(link) {
  const tell = (/** @type {string} */ words) => {
    worldLinkDone();
    // (once the dashboard has shown: its own loading would close a message shown before it)
    Promise.resolve(showHome("dashboard")).then(() => tellUser("That World link didn't work", { words }));
  };
  if (link.problem) return tell(link.problem);
  worldLinkToOpen = link;
  setAppMode(appMode); // (the address holds the link while you're there: a refresh opens it again)
  try {
    // (something shows at once, while the game loads)
    worldBuild();
    showScreen("world");
    worldSays("Getting your island ready…", true);
    await worldStartGame(); // (the game only: its buttons are filled in worldOpenTo)
    const game = worldGame;
    const target = link.world === "myLand" ? { id: "myLand" } : link.world === "bigWorld" ? worldBigTarget() : game.ask("previews").target(link.world, link.template, link.seed);
    if (!target) return tell("World couldn't open that map.");
    if (link.x !== null) game.arriveAt = { x: link.x, z: link.z, face: link.face };
    await worldOpenTo(target);
    game.arriveAt = null;
    if (!worldShown) return worldLinkDone(); // (it said why: no 3D, or the server)
    // (leaving the link's map, or World: the link's done (core/events.js: map:closing))
    const off = game.on("map:closing", () => {
      off();
      worldLinkDone();
    });
  } catch (problem) {
    if (worldGame) worldGame.arriveAt = null;
    tell("World couldn't open that map.");
  }
}
// (the link's done: out of the address)
function worldLinkDone() {
  if (!worldLinkToOpen) return;
  worldLinkToOpen = null;
  setAppMode(appMode);
}
// The game (js/world/main.js, js/world/core/game.js): made once, before anything else, on every
// way into World (opening it, visiting, and worldShow for everything else)
function worldStartGame() {
  if (!worldStartGame.made)
    worldStartGame.made = worldModule("main.js")
      .then((main) => {
        worldGame = main.startWorld(
          worldState,
          {
            Server,
            showMenu,
            iconElement,
            friendlyError,
            savedSays: (words) => worldGame.screen.savedSays(words),
            problemSays: (words) => worldSays(words, false, true),
            showNewest: () => worldGame.screen.showNewest(),
            // (going somewhere, game.go: what the screen does)
            fade: worldFade,
            stop: () => worldGame.screen.stop(),
            show: () => ((/** @type {HTMLInputElement} */ (document.getElementById("worldName")).value = worldNow.name), worldGame.screen.show()),
            busy: (words) => worldSays(words, true),
            takeNewest: () => worldGame.screen.takeNewest(),
            newestSays: () => worldGame.screen.newestSays(),
            // (Sunrise's screen and services the core and the features use)
            say: worldSays,
            has3D: () => worldHas3D(), // (looked up each time: a test can take 3D away)
            ready: () => worldGameReady(),
            buildPage: worldBuild,
            myLook: () => worldMyLook,
            closeWorld,
            startFromTemplate,
            tellUser,
            askYesNo,
            openReport, // (Sunrise's Report window: the farm's log and friends (stage 3b))
            askText,
            nameOf,
            quality: () => worldGame.device.quality(),
            showStats: () => worldGame.screen.showStats(),
            module: worldModule,
            setMyLook: (look) => (worldMyLook = look),
          },
          localStorage,
        );
        return worldGame;
      })
      .catch((problem) => {
        worldStartGame.made = null; // (try again next time)
        throw problem;
      });
  return worldStartGame.made;
}
worldStartGame.made = null; // (the game, loading or made: once)
// The game, and the screen's buttons from it, once the screen is there
// (the screen shows first, with its busy note, so a slow network still answers the tap)
function worldGameReady() {
  const ready = worldStartGame().then(() => worldFillSlots());
  ready.catch(() => {}); // (it's awaited later; a failure says so there)
  return ready;
}
// A World module (an ES module, next to this file, the same version)
function worldModule(name) {
  const base = /** @type {HTMLScriptElement} */ (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const version = (base.split("?")[1] || "").replace(/^v=/, "");
  return import(new URL(name + (version ? "?v=" + version : ""), base).href);
}
async function closeWorld() {
  if (worldGame) {
    await worldGame.save.now(); // (your last changes first)
    worldGame.screen.stop(); // (where you were, kept for next time, on this device)
  }
  const holder = document.getElementById("worldView");
  if (holder) holder.textContent = "";
  const play = document.getElementById("worldPlay");
  if (play) play.hidden = true;
  openApp("dashboard");
}
function worldSays(words, busy, problem) {
  const note = document.getElementById("worldNote");
  if (!note) return;
  note.hidden = !words;
  note.textContent = words || "";
  note.classList.toggle("busy", Boolean(busy));
  note.classList.toggle("problem", Boolean(problem));
}

// A moment of dark between one place and the next
function worldFade(on) {
  let f = document.getElementById("worldFade");
  if (!f) {
    f = document.createElement("div");
    f.id = "worldFade";
    f.className = "worldFade";
    document.getElementById("worldApp").appendChild(f);
  }
  f.classList.toggle("on", Boolean(on));
  return new Promise((done) => setTimeout(done, on ? 260 : 0));
}

// ----- The screen -----
// The screen's buttons and the ⋮ menu, as slot entries (js/world/core/ui.js).
// Each part's entries move into its feature as it moves (docs/design/WORLD_REDESIGN_TASKS.md);
// whether a side button shows: its when(game), checked again by the core's redraw.
function worldScreenSlots() {
  const ui = worldGame.ui;
  const side = (id, label, title, icon, run, more) => ui.sideButton(Object.assign({ id, label, title, ariaLabel: title, className: "worldSideButton", icon, run }, more));
  side("worldBuildButton", "Build", "Build", "hammer", () => (worldMode === "build" ? worldLeaveBuild() : worldEnterBuild()), { className: "worldSideButton worldModeButton", order: 10, when: (g) => !(g.map && g.session !== "own") || g.canBuild });
  side("worldTravel", "Explore", "Explore the big world", null, () => (worldMap().big ? worldGoHome() : worldGoBig()), { order: 20, when: (g) => g.mode !== "build" && !(g.map || {}).indoor }); // (its icon and words: the screen's page step, core/screen.js)
  const play = (id, label, title, ariaLabel, className, icon, run, more) => ui.playButton(Object.assign({ id, label, title, ariaLabel, className, icon, run }, more));
  play("worldGesture", "Hi!", "A gesture: wave, cheer…", "A gesture", "worldAction", "smile", worldPickGesture, { order: 10 });
  play("worldUse", "Play", "Play (F)", "Play", "worldAction worldUse", "gamepad-2", () => worldGame.screen.useNow && worldGame.emit("thing:used", { use: worldGame.screen.useNow }), { order: 20, hidden: true });
  play("worldSit", "Sit", "Sit down (E)", "Sit down", "worldAction", "armchair", null, { order: 30 }); // (walking listens to it: walk.js)
  play("worldJump", "Jump", "Jump (Space)", "Jump", "worldAction worldJump", "arrow-up", null, { order: 40 }); // (walking listens to it: walk.js)
  // ⋮
  const visiting = () => worldVisiting();
  const menu = (order, icon, label, when, run) => ui.menuItem({ order, icon, label, when, run });
  menu(10, "house", "Back to my island", visiting, () => openWorld());
  menu(30, "flower-2", "Add the example garden", () => worldCanGarden(), worldAddGarden);
  menu(80, "users", "Visit a friend's island", null, worldPickFriendWorld);
  menu(90, "user-plus", "Visitors and builders", () => !visiting(), worldOpenVisitors);
  menu(110, "trash-2", "Remove this room", () => worldMap().indoor && worldNow.room && worldNow.room !== 16 && (!visiting() || worldGame.canBuild), worldRemoveRoom);
}
// The side and play buttons: once the game is there (worldGameReady)
function worldFillSlots() {
  const app = document.getElementById("worldApp");
  if (app.dataset.slots) return;
  app.dataset.slots = "yes";
  worldScreenSlots();
  worldGame.ui.fill("side", app.querySelector(".worldSideButtons"), worldGame);
  worldGame.ui.fill("play", document.getElementById("worldPlay"), worldGame);
  worldBuildPanelSetUp(); // (the build panel: Build's, once the game is there)
}
function worldBuild() {
  const app = document.getElementById("worldApp");
  if (app.dataset.built) return;
  app.dataset.built = "yes";
  app.innerHTML =
    '<div class="worldTop">' +
    '<button type="button" id="worldBack" class="worldRound" title="Back to the Dashboard" aria-label="Back to the Dashboard"></button>' +
    '<span class="worldNameCard"><span class="worldLogo" aria-hidden="true"></span><span class="worldNameWords"><input id="worldName" class="worldName" maxlength="40" aria-label="Your world\'s name" autocomplete="off" /><small id="worldWhose" class="worldWhose" hidden></small></span></span>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldMore" class="worldRound" title="More" aria-label="More"></button>' +
    "</div>" +
    // (down the right: big lavender buttons with their names)
    '<div class="worldSide">' +
    '<div class="worldSideButtons"></div>' + // (the side buttons: from the screen's slots, worldScreenSlots)
    '<p id="worldPeople" class="worldPeople" hidden></p>' +
    // (in your home: its rooms; tap one to go there)
    '<nav id="worldRooms" class="worldRooms" aria-label="Rooms" hidden></nav>' +
    "</div>" +
    // (top left, under the coins: a little round map, north up, you in the middle)
    '<div id="worldMini" class="worldMini" hidden>' +
    '<button type="button" id="worldMiniMap" class="worldMiniMap" title="Open the map" aria-label="Open the map"><canvas id="worldMiniCanvas" class="worldMiniCanvas"></canvas><span class="worldMiniNorth" aria-hidden="true">N</span></button>' +
    '<span class="worldMiniZoom"><button type="button" id="worldMiniIn" class="worldRound" title="Closer" aria-label="Map closer"></button><button type="button" id="worldMiniOut" class="worldRound" title="Further" aria-label="Map further"></button></span>' +
    "</div>" +
    '<button type="button" id="worldCoins" class="worldCoins" title="Coins: quests and the shop" hidden><span class="worldCoinsNumber">0</span><span class="worldCoinsDot" hidden></span></button>' +
    '<div id="worldView" class="worldView"></div>' +
    '<div id="worldPlay" class="worldPlay" hidden>' +
    '<div id="worldStick" class="worldStick" aria-hidden="true"><span class="worldKnob"></span></div>' +
    '<span class="worldSpacer"></span>' +
    "</div>" + // (the play buttons go after the spacer: from the screen's slots)
    // (your things, ready to put down: tap one, or press 1 to 9)
    '<div id="worldHotbar" class="worldHotbar" role="toolbar" aria-label="Things to put down" hidden></div>' +
    '<div id="worldBuildPanel" class="worldBuildPanel" hidden>' +
    '<p id="worldBuildHint" class="worldBuildHint" role="status"></p>' +
    '<div id="worldThingBar" class="worldThingBar" hidden>' +
    '<button type="button" data-do="change" title="Change what it shows" hidden><span>Change</span></button>' +
    '<button type="button" data-do="edit" title="Change it in Model Maker" hidden><span>Edit model</span></button>' +
    '<button type="button" data-do="rules" title="Its name, and what it does"><span>Rules</span></button>' +
    '<button type="button" data-do="turn" title="Turn (R)"><span>Turn</span></button>' +
    '<button type="button" data-do="copy" title="Copy"><span>Copy</span></button>' +
    '<button type="button" data-do="delete" title="Delete (Delete key)"><span>Delete</span></button>' +
    '<button type="button" data-do="done" title="Done (Esc)"><span>Done</span></button>' +
    "</div>" +
    '<div class="worldBuildCard">' +
    '<div class="worldBuildHead">' +
    '<div class="worldTools" role="group" aria-label="Build tools">' +
    '<button type="button" data-tool="things" aria-pressed="true"><span>Things</span></button>' +
    '<button type="button" data-tool="paint" aria-pressed="false"><span>Paint</span></button>' +
    '<button type="button" data-tool="height" aria-pressed="false"><span>Height</span></button>' +
    "</div>" +
    '<span id="worldSaved" class="worldSaved" role="status"></span>' +
    '<button type="button" id="worldUndo" class="worldSmall" title="Undo (Ctrl+Z)" aria-label="Undo" disabled></button>' +
    '<button type="button" id="worldRedo" class="worldSmall" title="Redo (Ctrl+Y)" aria-label="Redo" disabled></button>' +
    "</div>" +
    '<div id="worldThingsPart" class="worldBuildPart">' +
    '<label class="worldFind"><span class="worldFindIcon"></span><input id="worldFind" type="search" placeholder="Search things" aria-label="Search things" autocomplete="off" enterkeyhint="search"></label>' +
    '<div id="worldCats" class="worldCats" role="group" aria-label="Kinds of things"></div>' +
    '<div id="worldGroups" class="worldGroups" role="group" aria-label="Groups" hidden></div>' +
    '<div id="worldTray" class="worldTray"></div>' +
    "</div>" +
    '<div id="worldPaintPart" class="worldBuildPart worldPaints" hidden></div>' +
    '<div id="worldHeightPart" class="worldBuildPart worldHeights" hidden>' +
    '<button type="button" data-height="1" aria-pressed="true"><span>Raise</span></button>' +
    '<button type="button" data-height="-1" aria-pressed="false"><span>Lower</span></button>' +
    "</div>" +
    '<div id="worldBrushPart" class="worldBuildPart worldHeights" role="group" aria-label="Brush" hidden>' +
    '<button type="button" data-brush="1" aria-pressed="true"><span>Small brush</span></button>' +
    '<button type="button" data-brush="3" aria-pressed="false"><span>Medium</span></button>' +
    '<button type="button" data-brush="5" aria-pressed="false"><span>Big</span></button>' +
    '<button type="button" data-strength="0.5" aria-pressed="false"><span>Light</span></button>' +
    '<button type="button" data-strength="1" aria-pressed="true"><span>Full</span></button>' +
    "</div>" +
    "</div>" +
    "</div>" +
    '<div id="worldQuests" class="worldQuestList" hidden><button type="button" id="worldQuestsHead" class="worldQuestsHead" aria-expanded="true"><span class="worldQuestsTitle">Quests</span></button><div id="worldQuestsBody" class="worldQuestsBody"><ul class="worldQuestIsland"></ul><ul class="worldQuestCoins"></ul></div></div>' +
    '<div id="worldTalk" class="worldTalk" hidden role="dialog" aria-modal="false" aria-labelledby="worldTalkName"><b id="worldTalkName" class="worldTalkName"></b><p id="worldTalkWords" class="worldTalkWords" aria-live="polite"></p><div id="worldTalkButtons" class="worldTalkButtons"></div></div>' +
    '<p id="worldBanner" class="worldBanner" role="status" hidden></p>' +
    '<p id="worldNote" class="worldNote" role="status" hidden></p>' +
    '<p id="worldHint" class="worldHint" hidden></p>' +
    '<p id="worldStats" class="worldStats" role="status" hidden></p>';
  setIconLabel(document.getElementById("worldBack"), "arrow-left");
  setIconLabel(document.getElementById("worldMore"), "ellipsis-vertical");
  setIconLabel(document.getElementById("worldMiniIn"), "plus");
  setIconLabel(document.getElementById("worldMiniOut"), "minus");
  document.getElementById("worldMiniMap").addEventListener("click", () => worldGame && worldGame.ask("map").openMap()); // (features/map)
  document.getElementById("worldMiniIn").addEventListener("click", () => worldGame && worldGame.ask("map").zoom(-1));
  document.getElementById("worldMiniOut").addEventListener("click", () => worldGame && worldGame.ask("map").zoom(1));
  document.getElementById("worldCoins").prepend(iconElement("coins"));
  document.getElementById("worldCoins").addEventListener("click", () => worldOpenCoins("quests"));
  const touch = window.matchMedia("(pointer: coarse)").matches;
  document.getElementById("worldHint").textContent = touch ? "Move with the stick · drag to look around · pinch to zoom" : "Walk: arrow keys or WASD · Space: jump · E: sit · drag to look around";
  app.querySelector(".worldLogo").appendChild(iconElement("sun"));
  document.getElementById("worldBack").addEventListener("click", closeWorld);
  document.getElementById("worldMore").addEventListener("click", (event) => worldGame && showMenu(/** @type {Element} */ (event.currentTarget), worldGame.ui.menu(worldGame)));
  const name = document.getElementById("worldName");
  name.addEventListener("change", async function () {
    const value = /** @type {HTMLInputElement} */ (name).value.trim().slice(0, 40) || "My island";
    /** @type {HTMLInputElement} */ (name).value = value;
    if (!worldNow || value === worldNow.name) return;
    worldNow.name = value;
    try {
      await Server.saveWorld(worldNow.id, { name: value });
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  });
  // (the hint goes once you've moved: the camera or you)
  const hide = () => (document.getElementById("worldHint").hidden = true);
  document.getElementById("worldView").addEventListener("pointerdown", hide);
  document.getElementById("worldStick").addEventListener("pointerdown", hide);
  document.addEventListener("keydown", (e) => currentScreen === "world" && /^(Arrow|Key[WASD])/.test(e.code) && hide());
}
