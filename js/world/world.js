// Sunrise World: the World screen (docs/WORLD-ARCHITECTURE.md).
//
// Dashboard → My World: your own land in 3D (your island; your home inside
// the cottage; Explore, the big world; the previews in ⋮), with you there as
// your avatar, Build, the map, coins and quests, your things, visiting
// friends. The first time, Sunrise makes you a starter island and saves it
// (update 30: worlds, world_chunks), so it's the same on every device.
//
// Being rearranged into a core and features that plug into it
// (docs/design/WORLD_REDESIGN_TASKS.md): until that's done, this file and the
// world-*.js next to it are the old layout.
//
// World's screen is in parts (ordinary scripts sharing their names, loaded
// in this order by hello.html): this file (opening, the screen, the starter
// world), world-look.js (your look, photos), world-build.js (Play and Build,
// saving), world-map.js (the maps), world-coins.js (coins, quests, the
// hotbar), world-things.js (your things, models, rules), world-together.js
// (friends), world-home.js (look, pets, your home, rooms, comfort). Code
// that runs as a file loads mustn't use a later file's names.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

// (worldNow, worldShown, worldWalk, worldParts, worldMode, worldBuilder,
// worldOpening, worldCoins and worldStopKeepChunks are World's state:
// js/world/core/compat.js, loaded first)
let worldGame = null; // the game (js/world/main.js): made the first time World opens (worldStartGame)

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
}
showWorldCard();

// ----- Where you are: the maps (js/world/maps/, the map manager: core/maps.js) -----
// Your land (an island of 128 × 128 m, yours to change), your home, the big
// world (1 × 1 km, the same for everyone, to explore and meet people in) and
// the previews. Which one is open, and as whom you're there, is the core's:
// game.map, game.session, game.canBuild (no flags on worldNow).
const worldMap = () => (worldGame && worldGame.map) || {};
const worldAt = (id) => worldMap().id === id;
const worldVisiting = () => Boolean(worldGame && worldGame.map && worldGame.session !== "own"); // (not your own: a friend's island, the big world, a preview)
// The open map's land (plain data from land/: made once, kept while it's the same)
function worldLand() {
  return worldGame.maps.land();
}
// The big world: no one's, the same for everyone; you're there as yourself, to look round
function worldGoBig() {
  if (!currentUser || !worldNow || worldMap().big) return;
  return worldGame.go("bigWorld", { world: worldGame.maps.get("bigWorld").world(), session: "visiting", canBuild: false, say: "Off to the big world…" });
}
// The nature preview (docs/SUNRISE_NATURE_ART.md, section 17): a little place
// laid out by hand, to walk round and try things in (Build works; nothing is
// saved, it's the same fresh place each time; in My Land's own look, B)
function worldGoBench() {
  if (!currentUser || !worldNow) return;
  return worldGame.go("naturePreview", { world: worldGame.maps.get("naturePreview").world(), session: "preview", canBuild: true, say: "Off to the nature preview…" });
}
// Back to your own land, from anywhere (the big world, a friend's island)
async function worldGoHome() {
  await worldFade(true);
  await openWorld();
  worldFade(false);
}
// How far you see (pieces of 16 tiles each way): by picture quality, nearer or further (kept on this device)
function worldDistance() {
  const base = { low: 3, medium: 4, high: 5 }[worldQuality()] || 4;
  const pick = localStorage.getItem("sunrise-world-distance");
  return pick === "near" ? base - 1 : pick === "far" ? Math.min(8, base + 2) : base;
}
// ----- Opening World -----
function worldQuality() {
  const saved = localStorage.getItem("sunrise-world-quality");
  if (["low", "medium", "high"].includes(saved)) return saved;
  // (phones: low, so it stays smooth; big tablets: a little lighter; computers: the best)
  if (window.matchMedia("(pointer: coarse) and (max-width: 1023px), (pointer: coarse) and (max-height: 560px)").matches) return "low";
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high";
}
function worldHas3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch (problem) {
    return false;
  }
}
async function openWorld() {
  if (worldOpening || !currentUser) return;
  if (worldShown) {
    // (from a friend's island: back to yours)
    await worldSaveNow();
    worldStop();
  }
  worldOpening = true;
  worldBuild();
  showScreen("world");
  worldSays("Getting your island ready…", true);
  const game = worldGameReady(); // (loading while the island loads)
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
    const inside = worldWasInside(w.id) && chunks.some((c) => c.cx === 16 && c.cz === 16);
    // (the room you were in, if it's still there)
    const was = worldWasInside(w.id, true);
    world.room = inside && chunks.some((c) => c.cx === was && c.cz === 16) ? was : 16;
    worldMyLook = (w.settings || {}).avatar || null;
    await game;
    worldGame.maps.enter(inside ? "home" : "myLand", { world, session: "own" });
    document.getElementById("worldName").value = w.name;
    await worldShow();
  } catch (problem) {
    const words = /worlds|relation|schema cache/.test(String(problem && problem.message)) ? "World needs the server's update 30 first (supabase/updates/update-30-world.sql)." : friendlyError(problem);
    worldSays(words, false, true);
  }
  worldOpening = false;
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
            savedSays: worldSavedSays,
            problemSays: (words) => worldSays(words, false, true),
            showNewest: worldShowNewest,
            // (going somewhere, game.go: what the screen does)
            fade: worldFade,
            stop: worldStop,
            show: () => ((document.getElementById("worldName").value = worldNow.name), worldShow()),
            busy: (words) => worldSays(words, true),
            takeNewest: worldTakeNewest,
            newestSays: worldNewestSays,
          },
          localStorage,
        );
        worldOldFeatures();
        return worldGame;
      })
      .catch((problem) => {
        worldStartGame.made = null; // (try again next time)
        throw problem;
      });
  return worldStartGame.made;
}
// The game, and the screen's buttons from it, once the screen is there
// (the screen shows first, with its busy note, so a slow network still answers the tap)
function worldGameReady() {
  const ready = worldStartGame().then(() => worldFillSlots());
  ready.catch(() => {}); // (it's awaited later; a failure says so there)
  return ready;
}
// The parts still in the old screen files, as features of the game (their
// open and close: what worldShow and worldStop did by name). Each one leaves
// this list when it moves into js/world/features/ (docs/design/WORLD_REDESIGN_TASKS.md).
function worldOldFeatures() {
  // (not a feature: building can finish a quest even when your avatar couldn't load and nothing opened)
  worldGame.on("world:saved", () => worldRefreshQuests());
  worldGame.addFeature({ name: "island-look", open: () => worldApplyLook(), close: () => clearInterval(worldLookTimer) }); // (lamps on at night…)
  worldGame.addFeature({ name: "adventures", open: () => worldStartAdventure(), close: () => worldStopAdventure() });
  worldGame.addFeature({ name: "together", open: (game) => (game.on("world:saved", () => worldChannel && worldChannel.changed()), worldJoin()), close: () => worldLeave() }); // (anyone else here: see each other, and the new island when it's saved)
}
// A World module (an ES module, next to this file, the same version)
function worldModule(name) {
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const version = (base.split("?")[1] || "").replace(/^v=/, "");
  return import(new URL(name + (version ? "?v=" + version : ""), base).href);
}
// Where you were (your spot and the camera), kept on this device for next time
// (inside your home and out on the island: each its own "where you were")
const worldPlaceKey = () => worldNow.id + (worldMap().indoor ? ":home" + (worldNow.room && worldNow.room !== 16 ? ":" + worldNow.room : "") : "");
function worldPlace() {
  try {
    const place = (JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {})[worldPlaceKey()];
    return place && place.spot ? place : null; // (phase 1 only kept the camera: start fresh)
  } catch (problem) {
    return null;
  }
}
function worldWasInside(id, room) {
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
    return room ? Number(all[id + ":room"]) || 16 : Boolean(all[id + ":in"]);
  } catch (problem) {
    return room ? 16 : false;
  }
}
function worldKeepPlace() {
  if (!worldShown || !worldWalk || !worldNow) return;
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
    const spot = worldWalk.spot();
    all[worldPlaceKey()] = Object.assign(worldShown.camera(), { spot: { x: spot.x, z: spot.z, face: spot.face } });
    all[worldNow.id + ":in"] = Boolean(worldMap().indoor); // (left from inside your home: you come back there)
    all[worldNow.id + ":room"] = worldNow.room || 16; // (…in the same room)
    localStorage.setItem("sunrise-world-camera", JSON.stringify(all));
  } catch (problem) {
    // (private browsing)
  }
}
// The nature preview: how fast it draws (frames a second, draw calls, triangles), once a second
let worldStatsTimer = 0;
function worldShowStats() {
  clearInterval(worldStatsTimer);
  const line = document.getElementById("worldStats");
  line.hidden = !(worldNow && (worldMap().preview || localStorage.getItem("sunrise-world-stats") === "on"));
  if (line.hidden) return;
  worldStatsTimer = setInterval(function () {
    if (!worldShown) return;
    const s = worldShown.view.stats();
    // (frame time, the budget's measure (docs/PERFORMANCE.md): the worst frame in the last second, hitches over 50 ms, the slowest job)
    line.textContent = s.fps + " fps · worst " + s.worst + " ms · " + s.hitches + " hitches · " + s.calls + " draw calls · " + Math.round(s.triangles / 1000) + "k triangles" + (s.lighter ? " · lighter " + s.lighter + "×" : "") + (s.job && s.job.ms > 16 ? " · slow: " + s.job.name + " " + s.job.ms + " ms" : "");
  }, 1000);
}
function worldStop() {
  clearInterval(worldStatsTimer);
  document.getElementById("worldStats").hidden = true;
  worldKeepPlace();
  if (worldGame) worldGame.close(); // (the features, last opened first)
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  worldModeShown("play");
  // (with your changes: the island's pieces, or your home's, and the others as they were)
  if (worldGame) worldGame.save.keep();
  if (worldWalk) worldWalk.stop();
  worldWalk = null;
  if (worldShown) worldShown.stop();
  worldShown = null;
  worldMiniShow(); // (no little map while there's no island)
  worldHotbarShow.made = "";
  worldHotbarShow();
}
// Show it in 3D (again, after the quality changes)
async function worldShow() {
  await worldSaveNow();
  worldStop();
  const holder = document.getElementById("worldView");
  holder.textContent = "";
  if (!worldHas3D()) {
    worldSays("This device can't show 3D worlds (its browser has 3D graphics, called WebGL, turned off or missing). Try another device, or a newer browser.", false, true);
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.id = "worldCanvas";
  canvas.setAttribute("aria-label", "Your island, in 3D. Drag to look around, pinch or scroll to zoom.");
  holder.appendChild(canvas);
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const assetsBase = new URL("../../assets/world/", base).href;
  try {
    const [view, avatar, walk] = await Promise.all([worldModule("view.js"), worldModule("avatar.js"), worldModule("walk.js"), worldGameReady()]);
    worldParts = { avatar, walk, view, assetsBase };
    // (coming in or out of your home: by the door; otherwise where you were)
    let place = worldComing ? null : worldPlace();
    worldLinkData = null; // (your drawings, games… fetched again: the newest)
    worldModelList = null; // (your models: fetched again)
    worldVisitModels = null;
    // (the big world: the land near where you'll be is made first)
    const land = worldMap().indoor ? null : await worldLand();
    // (where you were is past the edge of this land (from when your land was 16 km): start by your cottage, camera and all)
    if (place && place.spot && land) {
      const [i, j] = [place.spot.x + 16, place.spot.z + 16];
      const [a, b, c, d] = land.bounds.map((v) => v * 16);
      if (!(i >= a + 1 && j >= b + 1 && i < c - 1 && j < d - 1)) place = null;
    }
    const near = worldComing ? { x: 16, z: 13.5 } : place && place.spot ? { x: place.spot.x + 16, z: place.spot.z + 16 } : null;
    const shown = await view.showWorld(canvas, Object.assign({ chunks: worldNow.chunks, quality: worldQuality(), assetsBase, links: worldLink, customModel: worldModelData, home: worldMap().indoor ? worldNow.room || 16 : false, land, near, distance: worldDistance(), readOnly: Boolean(worldMap().readOnly) }, await worldLookNow()));
    if (!holder.contains(canvas)) {
      shown.stop(); // (closed, or shown again, while it was loading)
      return;
    }
    worldShown = shown;
    worldShowStats();
    worldLoadCoins();
    worldSays("Getting your avatar ready…", true);
    let me;
    try {
      me = await avatar.makeAvatar(assetsBase, worldVisiting() ? worldMyLook : worldNow.settings.avatar);
    } catch (problem) {
      // (the island without you: you can still look around it)
      worldSays("Couldn't load your avatar (" + (problem && problem.message ? problem.message : "something went wrong") + "). Try again later; you can still look around.", false, true);
      document.getElementById("worldHint").hidden = false;
      return;
    }
    if (worldShown !== shown) return;
    worldWalk = walk.startWalking(shown, me, {
      start: worldComing ? shown.comeIn(worldComingFrom) : place && place.spot,
      camera: worldComing ? null : place,
      indoor: Boolean(worldMap().indoor),
      followCamera: localStorage.getItem("sunrise-world-follow") !== "off",
      onLeave: worldGoOutside,
      onRoom: worldGoRoom,
      stick: document.getElementById("worldStick"),
      jump: document.getElementById("worldJump"),
      sit: document.getElementById("worldSit"),
      onNear: worldSeatChanged,
      onUse: (u) => worldUseThing(u),
      onVehicle: worldVehicleLeft,
    });
    worldComing = false;
    worldComingFrom = null;
    worldSays("");
    worldModeShown("play");
    document.getElementById("worldHint").hidden = false;
    worldGame.watchFrames(shown.view);
    worldGame.open(); // (the features: island look, your pet, adventures, everyone else here…)
  } catch (problem) {
    worldSays("Couldn't show your island: " + (problem && problem.message ? problem.message : "something went wrong") + ".", false, true);
  }
}
async function closeWorld() {
  await worldSaveNow(); // (your last changes first)
  worldStop(); // (where you were, kept for next time, on this device)
  const holder = document.getElementById("worldView");
  if (holder) holder.textContent = "";
  const play = document.getElementById("worldPlay");
  if (play) play.hidden = true;
  openApp("dashboard");
}
// The Sit button: Sit (on a seat when one's close), or Stand up
function worldSeatChanged(what) {
  const button = document.getElementById("worldSit");
  if (!button) return;
  // (an arcade machine close by: Play)
  worldUseNow = what.use || null;
  const use = document.getElementById("worldUse");
  use.hidden = !worldUseNow;
  if (worldUseNow) {
    const verb = worldUseNow.verb
      ? { talk: ["Talk", "message-circle"], open: ["Open", "lock-open"], use: ["Use", "hand"], read: ["Read", "file-text"], push: ["Push", "hand"], ride: ["Get in", worldUseNow.vehicle === "boat" ? "sailboat" : "car"], getout: ["Get out", "log-out"], enter: ["Go in", "house"] }[worldUseNow.verb] || ["Use", "hand"]
      : ["Play", "gamepad-2"];
    use.textContent = "";
    use.append(iconElement(verb[1]));
    const words = document.createElement("span");
    words.textContent = verb[0];
    use.append(words);
    use.title = verb[0] + " (F)";
    use.setAttribute("aria-label", verb[0] + (worldUseNow.e && worldUseNow.e.n ? ": " + worldUseNow.e.n : ""));
  }
  const names = { "city.bench": "the bench", "kit.bench": "the bench", "furniture.couch": "the sofa", "furniture.couch_pillows": "the sofa", "furniture.armchair": "the armchair", "furniture.armchair_pillows": "the armchair" };
  const where = what.seat ? names[what.seat] || (/stool/.test(what.seat) ? "the stool" : "the chair") : "";
  const words = what.sitting ? "Stand up" : where ? "Sit on " + where : "Sit down";
  button.querySelector("span").textContent = what.sitting ? "Stand" : "Sit";
  button.title = words + " (E)";
  button.setAttribute("aria-label", words);
  button.classList.toggle("near", Boolean(where) && !what.sitting);
  // (with a keyboard: little key labels next to you, "E Sit on the bench", "F Open")
  const prompts = [];
  if (where && !what.sitting) prompts.push(["E", words]);
  if (what.sitting) prompts.push(["E", "Stand up"]);
  if (worldUseNow) prompts.push(["F", use.title.replace(" (F)", "")]);
  worldPromptsShow(prompts);
}
function worldPromptsShow(list) {
  let box = document.getElementById("worldPrompts");
  if (!box) {
    box = document.createElement("div");
    box.id = "worldPrompts";
    box.className = "worldPrompts";
    box.setAttribute("aria-hidden", "true"); // (the buttons say the same, for everyone)
    document.getElementById("worldApp").appendChild(box);
  }
  const keys = !window.matchMedia("(pointer: coarse)").matches;
  box.textContent = "";
  box.hidden = !keys || !list.length;
  for (const [key, words] of list) {
    const pill = document.createElement("span");
    pill.className = "worldPrompt";
    const k = document.createElement("kbd");
    k.textContent = key;
    pill.append(k, document.createTextNode(words));
    box.appendChild(pill);
  }
  if (!box.hidden && !worldPromptsShow.moving) {
    // (follow you on the screen: beside your head)
    worldPromptsShow.moving = true;
    const v = { x: 0, y: 0, z: 0 };
    const move = function () {
      const b = document.getElementById("worldPrompts");
      if (!b || b.hidden || !worldShown || !worldWalk) {
        worldPromptsShow.moving = false;
        return;
      }
      const root = worldWalk.avatar().root;
      const p = root.position.clone();
      p.y += 1.3;
      p.project(worldShown.view.camera);
      const rect = document.getElementById("worldView").getBoundingClientRect();
      v.x = ((p.x + 1) / 2) * rect.width + 46;
      v.y = ((1 - p.y) / 2) * rect.height;
      b.style.setProperty("--prompt-x", Math.round(v.x) + "px");
      b.style.setProperty("--prompt-y", Math.round(v.y) + "px");
      b.classList.toggle("off", worldMode !== "play" || !document.getElementById("worldTalk").hidden);
      requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  }
}
function worldSays(words, busy, problem) {
  const note = document.getElementById("worldNote");
  if (!note) return;
  note.hidden = !words;
  note.textContent = words || "";
  note.classList.toggle("busy", Boolean(busy));
  note.classList.toggle("problem", Boolean(problem));
}

// ----- The screen -----
// The screen's buttons and the ⋮ menu, as slot entries (js/world/core/ui.js).
// Each part's entries move into its feature as it moves (docs/design/WORLD_REDESIGN_TASKS.md);
// whether a side button shows is still worked out in worldModeShown until then.
function worldScreenSlots() {
  const ui = worldGame.ui;
  const side = (id, label, title, icon, run, more) => ui.sideButton(Object.assign({ id, label, title, ariaLabel: title, className: "worldSideButton", icon, run }, more));
  side("worldBuildButton", "Build", "Build", "hammer", () => (worldMode === "build" ? worldLeaveBuild() : worldEnterBuild()), { className: "worldSideButton worldModeButton", order: 10 });
  side("worldTravel", "Explore", "Explore the big world", null, () => (worldMap().big ? worldGoHome() : worldGoBig()), { order: 20 }); // (its icon and words: worldModeShown)
  side("worldMap", "Map", "Map", "map", worldOpenMap, { order: 30 });
  side("worldLook", "Avatar", "Your look", "person-standing", worldPickLook, { order: 40 });
  side("worldShop", "Shop", "Shop", "store", () => worldOpenCoins("shop"), { order: 50, hidden: true });
  side("worldPhoto", "Photo", "Take a photo (R)", "camera", worldTakePhoto, { ariaLabel: "Take a photo", order: 60 });
  const play = (id, label, title, ariaLabel, className, icon, run, more) => ui.playButton(Object.assign({ id, label, title, ariaLabel, className, icon, run }, more));
  play("worldGesture", "Hi!", "A gesture: wave, cheer…", "A gesture", "worldAction", "smile", worldPickGesture, { order: 10 });
  play("worldUse", "Play", "Play (F)", "Play", "worldAction worldUse", "gamepad-2", () => worldUseNow && worldUseThing(worldUseNow), { order: 20, hidden: true });
  play("worldSit", "Sit", "Sit down (E)", "Sit down", "worldAction", "armchair", null, { order: 30 }); // (walking listens to it: walk.js)
  play("worldJump", "Jump", "Jump (Space)", "Jump", "worldAction worldJump", "arrow-up", null, { order: 40 }); // (walking listens to it: walk.js)
  // ⋮
  const visiting = () => worldVisiting();
  const menu = (order, icon, label, when, run) => ui.menuItem({ order, icon, label, when, run });
  menu(10, "house", "Back to my island", visiting, () => openWorld());
  menu(20, "flower", "Nature preview (try the new look)", () => !(worldMap().preview || worldMap().indoor), worldGoBench);
  menu(30, "flower-2", "Add the example garden", () => worldCanGarden(), worldAddGarden);
  menu(40, "layers", "Island report (checks and maps)", () => worldIslePlan(), worldIsleReport);
  menu(50, "shuffle", "Another island", () => worldIslePlan(), () => worldGoIsleTry(worldNewIsleSeed()));
  menu(60, "map", "New island preview (for review)", () => !(worldAt("islandPreview") || worldMap().indoor), () => worldGoIsleTry());
  menu(70, "map", "New Explore world preview (for review)", () => !(worldAt("explorePreview") || worldMap().indoor), worldGoExploreTry);
  menu(80, "users", "Visit a friend's island", null, worldPickFriendWorld);
  menu(90, "user-plus", "Visitors and builders", () => !visiting(), worldOpenVisitors);
  menu(100, "sun-moon", "Island look: theme, weather, time", () => !(visiting() || worldMap().indoor), worldOpenIslandLook);
  menu(110, "trash-2", "Remove this room", () => worldMap().indoor && worldNow.room && worldNow.room !== 16 && (!visiting() || worldGame.canBuild), worldRemoveRoom);
  menu(120, "camera", () => "Camera: " + (localStorage.getItem("sunrise-world-follow") === "off" ? "stays where you put it" : "follows you") + " (change)", () => !worldMap().indoor, worldToggleFollow);
  menu(130, "sliders-horizontal", () => "Picture quality: " + { low: "Low", medium: "Medium", high: "High" }[worldQuality()] + " (change)", null, worldPickQuality);
  menu(140, "sun-moon", () => "Colour and light: " + worldPresetName() + " (change)", () => !(worldMap().indoor || worldMap().big || worldMap().preview || worldVisiting() || (worldNow.settings && worldNow.settings.theme && worldNow.settings.theme !== "meadow")), worldPickPreset);
  menu(150, "eye", () => "How far you see: " + ({ near: "Near", far: "Far" }[localStorage.getItem("sunrise-world-distance")] || "Normal") + " (change)", () => !worldMap().indoor, worldPickDistance);
  menu(160, "timer", () => (localStorage.getItem("sunrise-world-stats") === "on" ? "Hide" : "Show") + " speed (frames a second)", null, () => (localStorage.setItem("sunrise-world-stats", localStorage.getItem("sunrise-world-stats") === "on" ? "off" : "on"), worldShowStats()));
  menu(170, "info", "Who made the models", null, worldCredits);
}
// The side and play buttons: once the game is there (worldGameReady)
function worldFillSlots() {
  const app = document.getElementById("worldApp");
  if (app.dataset.slots) return;
  app.dataset.slots = "yes";
  worldScreenSlots();
  worldGame.ui.fill("side", app.querySelector(".worldSideButtons"), worldGame);
  worldGame.ui.fill("play", document.getElementById("worldPlay"), worldGame);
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
    '<div id="worldCats" class="worldCats" role="group" aria-label="Kinds of things"></div>' +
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
  document.getElementById("worldMiniMap").addEventListener("click", worldOpenMap);
  document.getElementById("worldMiniIn").addEventListener("click", () => worldMiniZoom(-1));
  document.getElementById("worldMiniOut").addEventListener("click", () => worldMiniZoom(1));
  document.getElementById("worldCoins").prepend(iconElement("coins"));
  document.getElementById("worldCoins").addEventListener("click", () => worldOpenCoins("quests"));
  worldBuildPanelSetUp();
  const touch = window.matchMedia("(pointer: coarse)").matches;
  document.getElementById("worldHint").textContent = touch ? "Move with the stick · drag to look around · pinch to zoom" : "Walk: arrow keys or WASD · Space: jump · E: sit · drag to look around";
  app.querySelector(".worldLogo").appendChild(iconElement("sun"));
  document.getElementById("worldBack").addEventListener("click", closeWorld);
  document.getElementById("worldMore").addEventListener("click", (event) => worldGame && showMenu(event.currentTarget, worldGame.ui.menu(worldGame)));
  const name = document.getElementById("worldName");
  name.addEventListener("change", async function () {
    const value = name.value.trim().slice(0, 40) || "My island";
    name.value = value;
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
