// Sunrise World: the World screen (docs/WORLD-PLAN.md, phases 1 to 3)
//
// Dashboard → My World: your own island, in 3D. The first time, Sunrise
// makes you a starter island (sand, grass, a path, a cottage, trees, a
// dock) and saves it (update 30: worlds, world_chunks), so it's the same
// on every device. Drag to look around, pinch or scroll to zoom.
// Phase 2: you're there too, as your avatar (js/world/avatar.js): walk,
// run, jump and sit (js/world/walk.js), with the keys on a computer or the
// stick and buttons on a phone. The person button: your look (who you are,
// hat, cape and its colour), saved with your island (worlds.settings.avatar).
// Phase 3: Build (the hammer button): the tray of things (Nature, Build,
// Furniture, Decorations, Outdoors), Paint, Height, Undo and Redo
// (js/world/build.js); every change is saved a moment later, piece by
// piece, carefully (if another device changed a piece, you get the newest).
// The map button: your island from above, your named places, go there.
// ⋮: the picture quality (Low, Medium, High: kept on this device), and who
// made the models.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

let worldNow = null; // { id, name, settings, chunks }
let worldShown = null; // the 3D view (js/world/view.js showWorld)
let worldWalk = null; // you, walking (js/world/walk.js startWalking)
let worldParts = null; // the modules: { avatar, walk, view, assetsBase }
let worldMode = "play"; // play | build
let worldBuilder = null; // Build mode (js/world/build.js startBuilding)
let worldSaveTimer = null;
let worldSaving = null; // (a save going on: a Promise)
let worldOpening = false;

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
  about.textContent = "Your own island in 3D. Walk around it as your avatar; building and more are on the way.";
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

// ----- The starter island (made once, then saved) -----
function worldStarter() {
  const N = 32; // (2 × 2 chunks)
  const tiles = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(i + 0.5 - 16, (j + 0.5 - 16) * 1.12);
      let t = ".";
      if (d < 12.6) t = "s";
      if (d < 10.4) t = "g";
      // a path from the cottage's door down to the dock
      if (t !== "." && (i === 15 || i === 16) && j >= 13 && j <= 27) t = d < 10.4 ? "p" : "s";
      tiles.push(t);
    }
  const objects = [];
  const thing = (a, x, z, r, w) => objects.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round((r || 0) * 100) / 100, w: w || 1 });
  thing("sunrise.cottage", 16, 10.4, 0, 1);
  thing("sunrise.dock", 16, 29.6, 0, 6);
  thing("city.bench", 19.4, 16.2, -Math.PI / 2, 1.6);
  thing("city.streetlight", 14, 18, 0, 0.5);
  thing("city.streetlight", 14, 24, 0, 0.5);
  thing("furniture.table_small", 11.2, 15.6, 0, 0.9);
  thing("furniture.chair_A_wood", 10.2, 15.4, Math.PI / 2, 0.7);
  thing("furniture.chair_A_wood", 12.2, 15.8, -Math.PI / 2, 0.7);
  thing("city.bush", 12.4, 11.6, 0, 1.1);
  thing("city.bush", 19.6, 11.4, 0.5, 1.0);
  thing("city.bush", 21.2, 20.2, 1, 1.1);
  // trees, pines and rocks, kept off the cottage, the path and the dock
  let seed = 20261227;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const free = (x, z, gap) => {
    if (x > 12.5 && x < 19.5 && z > 7.5 && z < 13.8) return false; // (the cottage)
    if (x > 14 && x < 18 && z > 12.5) return false; // (the path)
    if (x > 9 && x < 13.5 && z > 14 && z < 17.5) return false; // (the table)
    return !objects.some((o) => Math.hypot(o.x - x, o.z - z) < gap);
  };
  const scatter = (a, n, onSand, gap, sizes) => {
    for (let tries = 0, made = 0; made < n && tries < 400; tries++) {
      const x = 4 + rand() * 24;
      const z = 4 + rand() * 24;
      const t = tiles[Math.floor(z) * N + Math.floor(x)];
      if (!(onSand ? t === "s" || t === "g" : t === "g") || !free(x, z, gap)) continue;
      thing(a, x, z, rand() * 6.28, sizes[0] + rand() * (sizes[1] - sizes[0]));
      made++;
    }
  };
  scatter("nature.tree", 13, false, 1.8, [0.85, 1.25]);
  scatter("nature.pine", 8, false, 1.6, [0.9, 1.3]);
  scatter("nature.rock", 9, true, 1.2, [0.6, 1.3]);
  // Into 4 chunks of 16 × 16
  const chunks = [];
  for (let cz = 0; cz < 2; cz++)
    for (let cx = 0; cx < 2; cx++) {
      let t = "";
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) t += tiles[(cz * 16 + j) * N + cx * 16 + i];
      const mine = objects
        .filter((o) => Math.floor(o.x / 16) === cx && Math.floor(o.z / 16) === cz)
        .map((o) => Object.assign({}, o, { x: Math.round((o.x - cx * 16) * 100) / 100, z: Math.round((o.z - cz * 16) * 100) / 100 }));
      chunks.push({ cx, cz, data: { v: 1, tiles: t, objects: mine } });
    }
  return chunks;
}

// ----- Opening World -----
function worldQuality() {
  const saved = localStorage.getItem("sunrise-world-quality");
  if (["low", "medium", "high"].includes(saved)) return saved;
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high"; // (phones and tablets: a little lighter)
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
  worldOpening = true;
  worldBuild();
  showScreen("world");
  worldSays("Getting your island ready…", true);
  try {
    let worlds = await Server.myWorlds();
    if (!worlds.length) {
      // The first time: a starter island, saved straight away
      worldSays("Making your island…", true);
      await Server.createWorld("My island", worldStarter());
      worlds = await Server.myWorlds();
    }
    const w = worlds[0];
    const chunks = await Server.worldChunks(w.id);
    worldNow = { id: w.id, name: w.name, settings: w.settings || {}, chunks };
    document.getElementById("worldName").value = w.name;
    await worldShow();
  } catch (problem) {
    const words = /worlds|relation|schema cache/.test(String(problem && problem.message)) ? "World needs the server's update 30 first (supabase/updates/update-30-world.sql)." : friendlyError(problem);
    worldSays(words, false, true);
  }
  worldOpening = false;
}
// A World module (an ES module, next to this file, the same version)
function worldModule(name) {
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const version = (base.split("?")[1] || "").replace(/^v=/, "");
  return import(new URL(name + (version ? "?v=" + version : ""), base).href);
}
// Where you were (your spot and the camera), kept on this device for next time
function worldPlace() {
  try {
    const place = (JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {})[worldNow.id];
    return place && place.spot ? place : null; // (phase 1 only kept the camera: start fresh)
  } catch (problem) {
    return null;
  }
}
function worldKeepPlace() {
  if (!worldShown || !worldWalk || !worldNow) return;
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
    const spot = worldWalk.spot();
    all[worldNow.id] = Object.assign(worldShown.camera(), { spot: { x: spot.x, z: spot.z, face: spot.face } });
    localStorage.setItem("sunrise-world-camera", JSON.stringify(all));
  } catch (problem) {
    // (private browsing)
  }
}
function worldStop() {
  worldKeepPlace();
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  worldModeShown("play");
  if (worldShown && worldNow && !worldStopKeepChunks) worldNow.chunks = worldShown.allChunks(); // (with your changes)
  worldStopKeepChunks = false;
  if (worldWalk) worldWalk.stop();
  worldWalk = null;
  if (worldShown) worldShown.stop();
  worldShown = null;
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
    const [view, avatar, walk] = await Promise.all([worldModule("view.js"), worldModule("avatar.js"), worldModule("walk.js")]);
    worldParts = { avatar, walk, view, assetsBase };
    const place = worldPlace();
    const shown = await view.showWorld(canvas, { chunks: worldNow.chunks, quality: worldQuality(), assetsBase });
    if (!holder.contains(canvas)) {
      shown.stop(); // (closed, or shown again, while it was loading)
      return;
    }
    worldShown = shown;
    worldSays("Getting your avatar ready…", true);
    let me;
    try {
      me = await avatar.makeAvatar(assetsBase, worldNow.settings.avatar);
    } catch (problem) {
      // (the island without you: you can still look around it)
      worldSays("Couldn't load your avatar (" + (problem && problem.message ? problem.message : "something went wrong") + "). Try again later; you can still look around.", false, true);
      document.getElementById("worldHint").hidden = false;
      return;
    }
    if (worldShown !== shown) return;
    worldWalk = walk.startWalking(shown, me, {
      start: place && place.spot,
      camera: place,
      stick: document.getElementById("worldStick"),
      jump: document.getElementById("worldJump"),
      sit: document.getElementById("worldSit"),
      onNear: worldSeatChanged,
    });
    worldSays("");
    worldModeShown("play");
    document.getElementById("worldHint").hidden = false;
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
  const names = { "city.bench": "the bench", "furniture.couch": "the sofa", "furniture.couch_pillows": "the sofa", "furniture.armchair": "the armchair", "furniture.armchair_pillows": "the armchair" };
  const where = what.seat ? names[what.seat] || (/stool/.test(what.seat) ? "the stool" : "the chair") : "";
  const words = what.sitting ? "Stand up" : where ? "Sit on " + where : "Sit down";
  button.querySelector("span").textContent = what.sitting ? "Stand" : "Sit";
  button.title = words + " (E)";
  button.setAttribute("aria-label", words);
  button.classList.toggle("near", Boolean(where) && !what.sitting);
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
function worldBuild() {
  const app = document.getElementById("worldApp");
  if (app.dataset.built) return;
  app.dataset.built = "yes";
  app.innerHTML =
    '<div class="worldTop">' +
    '<button type="button" id="worldBack" class="worldRound" title="Back to the Dashboard" aria-label="Back to the Dashboard"></button>' +
    '<span class="worldNameCard"><span class="worldLogo" aria-hidden="true"></span><input id="worldName" class="worldName" maxlength="40" aria-label="Your world\'s name" autocomplete="off" /></span>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldMap" class="worldRound" title="Map" aria-label="Map"></button>' +
    '<button type="button" id="worldBuildButton" class="worldRound worldModeButton" title="Build" aria-label="Build"><span>Build</span></button>' +
    '<button type="button" id="worldLook" class="worldRound" title="Your look" aria-label="Your look"></button>' +
    '<button type="button" id="worldMore" class="worldRound" title="More" aria-label="More"></button>' +
    "</div>" +
    '<div id="worldView" class="worldView"></div>' +
    '<div id="worldPlay" class="worldPlay" hidden>' +
    '<div id="worldStick" class="worldStick" aria-hidden="true"><span class="worldKnob"></span></div>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldSit" class="worldAction" title="Sit down (E)" aria-label="Sit down"><span>Sit</span></button>' +
    '<button type="button" id="worldJump" class="worldAction worldJump" title="Jump (Space)" aria-label="Jump"><span>Jump</span></button>' +
    "</div>" +
    '<div id="worldBuildPanel" class="worldBuildPanel" hidden>' +
    '<p id="worldBuildHint" class="worldBuildHint" role="status"></p>' +
    '<div id="worldThingBar" class="worldThingBar" hidden>' +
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
    "</div>" +
    "</div>" +
    '<p id="worldNote" class="worldNote" role="status" hidden></p>' +
    '<p id="worldHint" class="worldHint" hidden></p>';
  setIconLabel(document.getElementById("worldBack"), "arrow-left");
  setIconLabel(document.getElementById("worldMore"), "ellipsis-vertical");
  setIconLabel(document.getElementById("worldLook"), "person-standing");
  document.getElementById("worldJump").prepend(iconElement("arrow-up"));
  document.getElementById("worldSit").prepend(iconElement("armchair"));
  document.getElementById("worldLook").addEventListener("click", worldPickLook);
  setIconLabel(document.getElementById("worldMap"), "map");
  document.getElementById("worldBuildButton").prepend(iconElement("hammer"));
  document.getElementById("worldMap").addEventListener("click", worldOpenMap);
  document.getElementById("worldBuildButton").addEventListener("click", () => (worldMode === "build" ? worldLeaveBuild() : worldEnterBuild()));
  worldBuildPanelSetUp();
  const touch = window.matchMedia("(pointer: coarse)").matches;
  document.getElementById("worldHint").textContent = touch ? "Move with the stick · drag to look around · pinch to zoom" : "Walk: arrow keys or WASD · Space: jump · E: sit · drag to look around";
  app.querySelector(".worldLogo").appendChild(iconElement("sun"));
  document.getElementById("worldBack").addEventListener("click", closeWorld);
  document.getElementById("worldMore").addEventListener("click", function (event) {
    const q = worldQuality();
    const label = { low: "Low", medium: "Medium", high: "High" };
    showMenu(event.currentTarget, [
      { icon: "sliders-horizontal", label: "Picture quality: " + label[q] + " (change)", action: worldPickQuality },
      { icon: "info", label: "Who made the models", action: worldCredits },
    ]);
  });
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
// ----- Your look: who you are, hat, cape, its colour (shown straight away) -----
function worldPickLook() {
  if (!worldWalk || !worldParts) return;
  const parts = worldParts.avatar;
  const before = parts.cleanLook(worldNow.settings.avatar);
  let look = Object.assign({}, before);
  let dialog = document.getElementById("worldLookDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldLookDialog";
  const h = document.createElement("h3");
  h.textContent = "Your look";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Who you are on your island. It changes straight away, and it's saved with your island.";
  const section = function (title) {
    const box = document.createElement("div");
    box.className = "worldLookPart";
    const b = document.createElement("b");
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    box.append(b, list);
    dialog.append(box);
    return { box, list };
  };
  const pick = (list, button) => list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  dialog.append(h, p);
  const who = section("Who");
  const hat = section("Hat");
  const cape = section("Cape");
  const colour = section("Cape colour");
  let changing = 0;
  async function change(to) {
    look = parts.cleanLook(Object.assign({}, look, to));
    const kind = parts.looks.find((k) => k.id === look.c);
    hat.box.hidden = !kind.hat;
    colour.box.hidden = !look.cape;
    const me = worldWalk.avatar();
    if (me.look().c === look.c) return me.dress(look);
    // (someone else: their file is loaded, then swapped in where you stand)
    const ticket = ++changing;
    try {
      const next = await parts.makeAvatar(worldParts.assetsBase, look);
      if (ticket !== changing || !worldWalk) return next.stop();
      worldWalk.swap(next);
      next.dress(look);
    } catch (problem) {
      worldSays("Couldn't change your look: " + friendlyError(problem), false, true);
    }
  }
  for (const k of parts.looks) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.look = k.id;
    b.textContent = k.name;
    b.setAttribute("aria-pressed", String(k.id === look.c));
    b.addEventListener("click", () => (pick(who.list, b), change({ c: k.id })));
    who.list.appendChild(b);
  }
  for (const [list, key] of [[hat.list, "hat"], [cape.list, "cape"]])
    for (const [value, words] of [[true, "On"], [false, "Off"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset[key] = String(value);
      b.textContent = words;
      b.setAttribute("aria-pressed", String(look[key] === value));
      b.addEventListener("click", () => (pick(list, b), change({ [key]: value })));
      list.appendChild(b);
    }
  colour.list.classList.add("worldSwatches");
  parts.capeColours.forEach(function (c, i) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.colour = String(i);
    b.className = "worldSwatch";
    const dot = document.createElement("span");
    dot.className = "worldSwatchDot" + (c.hex ? "" : " plain");
    if (c.hex) dot.style.setProperty("--swatch", c.hex);
    b.appendChild(dot);
    b.title = c.name;
    b.setAttribute("aria-label", c.name);
    b.setAttribute("aria-pressed", String(look.colour === i));
    b.addEventListener("click", () => (pick(colour.list, b), change({ colour: i })));
    colour.list.appendChild(b);
  });
  const kind = parts.looks.find((k) => k.id === look.c);
  hat.box.hidden = !kind.hat;
  colour.box.hidden = !look.cape;
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", async function () {
    dialog.remove();
    if (JSON.stringify(look) === JSON.stringify(before) || !worldNow) return;
    worldNow.settings = Object.assign({}, worldNow.settings, { avatar: look });
    try {
      await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
    } catch (problem) {
      worldSays("Your look isn't saved: " + friendlyError(problem), false, true);
    }
  });
  document.body.appendChild(dialog);
  dialog.showModal();
}

async function worldPickQuality() {
  const now = worldQuality();
  const choices = [["low", "Low: fastest (no real shadows)"], ["medium", "Medium"], ["high", "High: the most detail"]];
  let dialog = document.getElementById("worldQualityDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldQualityDialog";
  const h = document.createElement("h3");
  h.textContent = "Picture quality";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Lower is faster on older phones. It looks the same style either way. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quality = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quality", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value !== now && worldNow) worldShow();
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
async function worldCredits() {
  let packs = [];
  try {
    const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    const response = await fetch(new URL("../../assets/world/registry.json", base).href);
    packs = (await response.json()).packs || [];
  } catch (problem) {
    // (offline: still say the main thing)
  }
  const words = packs.length ? packs.map((p) => p.name + ": " + p.author + " (" + p.licence + ")").join(" · ") : "Models by Kay Lousberg (KayKit, CC0) and made in Sunrise.";
  tellUser("Who made the models", { words: words + ". The 3D is drawn with Three.js (MIT licence)." });
}

// ----- Play and Build -----
function worldModeShown(mode) {
  worldMode = mode;
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  const building = mode === "build";
  $id("worldBuildPanel").hidden = !building;
  $id("worldPlay").hidden = building || !worldWalk;
  $id("worldLook").hidden = building;
  if (building) $id("worldHint").hidden = true;
  const button = $id("worldBuildButton");
  button.textContent = "";
  button.append(iconElement(building ? "person-standing" : "hammer"));
  const words = document.createElement("span");
  words.textContent = building ? "Play" : "Build";
  button.append(words);
  button.title = building ? "Back to playing" : "Build";
  button.setAttribute("aria-label", button.title);
  button.classList.toggle("on", building);
}
async function worldEnterBuild() {
  if (!worldShown || worldMode === "build") return;
  let build;
  try {
    build = await worldModule("build.js");
  } catch (problem) {
    return worldSays("Couldn't open Build mode: " + friendlyError(problem), false, true);
  }
  if (!worldShown || worldMode === "build") return;
  if (worldWalk) worldWalk.pause(true);
  worldModeShown("build");
  worldBuilder = build.startBuilding(worldShown, { surface: document.getElementById("worldView"), onChange: worldBuildChanged, onEdit: worldSaveSoon });
  worldShowTray(worldShowTray.now || "nature");
  worldBuildChanged(worldBuilder.state());
}
function worldLeaveBuild() {
  if (worldMode !== "build") return;
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  if (worldWalk) {
    worldWalk.pause(false);
    worldWalk.follow();
  }
  worldModeShown("play");
  worldSaveNow();
}
// The kinds of things in the tray, and which registry kinds go in each
const worldCategories = [
  { id: "nature", name: "Nature", icon: "tree-pine", from: ["plants"] },
  { id: "build", name: "Build", icon: "house", from: [] },
  { id: "furniture", name: "Furniture", icon: "armchair", from: ["furniture", "lights"] },
  { id: "decorations", name: "Decorations", icon: "sparkles", from: ["decorations"] },
  { id: "outdoors", name: "Outdoors", icon: "flower-2", from: ["outdoors", "vehicles"] },
];
async function worldTrayItems(cat) {
  const kind = worldCategories.find((c) => c.id === cat);
  const made = worldParts.view.madeItems.filter((i) => i.category === cat);
  let registry = { items: [] };
  try {
    registry = await (await worldModule("assets.js")).loadRegistry(worldParts.assetsBase);
  } catch (problem) {
    // (offline: the things made in code still show)
  }
  const seen = {};
  return made.concat(registry.items.filter((i) => i.tray !== false && kind.from.includes(i.category)).map((i) => ({ id: i.id, name: worldNiceName(i.name, seen), w: i.w })));
}
// "Chair A wood" → "Wood chair"; "Bed double B" → "Double bed 2" (the models' names are for makers)
function worldNiceName(name, seen) {
  let words = name.replace(/\b[A-H]\b/g, "").replace(/pictureframe/i, "picture frame").replace(/\s+/g, " ").trim().toLowerCase().split(" ");
  const before = ["wood", "double", "single", "small", "medium", "large", "big", "low", "long", "standing", "oval", "rectangle", "stripes", "decorated"];
  if (words.includes("lamp")) before.push("table");
  const back = words.filter((w) => !before.includes(w));
  const front = words.filter((w) => before.includes(w));
  words = front.concat(back);
  let nice = words.join(" ");
  nice = nice.charAt(0).toUpperCase() + nice.slice(1);
  seen[nice] = (seen[nice] || 0) + 1;
  return seen[nice] > 1 ? nice + " " + seen[nice] : nice;
}
async function worldShowTray(cat) {
  worldShowTray.now = cat;
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
  const tray = document.getElementById("worldTray");
  const ticket = (worldShowTray.ticket = (worldShowTray.ticket || 0) + 1);
  const items = await worldTrayItems(cat);
  if (ticket !== worldShowTray.ticket) return;
  tray.textContent = "";
  tray.scrollLeft = 0;
  let pictures = Promise.resolve();
  for (const item of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldItem";
    b.dataset.item = item.id;
    b.title = item.name;
    b.setAttribute("aria-pressed", "false");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 56;
    img.height = 56;
    const name = document.createElement("span");
    name.textContent = item.name;
    b.append(img, name);
    b.addEventListener("click", () => worldBuilder && worldBuilder.pickTray({ id: item.id, w: item.w, name: item.name }));
    tray.appendChild(b);
    // (the little pictures: one after another, so the screen stays smooth)
    pictures = pictures.then(async function () {
      if (ticket !== worldShowTray.ticket || !worldBuilder) return;
      const url = await worldBuilder.picture(item.id, item.w);
      if (url) img.src = url;
    });
  }
  if (worldBuilder) worldBuildChanged(worldBuilder.state());
}
function worldBuildPanelSetUp() {
  const panel = document.getElementById("worldBuildPanel");
  const icons = { things: "shapes", paint: "paint-roller", height: "mountain", turn: "rotate-cw", copy: "copy", delete: "trash-2", done: "check" };
  panel.querySelectorAll("[data-tool]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.tool]));
    b.addEventListener("click", () => worldBuilder && worldBuilder.tool(b.dataset.tool));
  });
  panel.querySelectorAll("[data-do]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.do]));
    b.addEventListener("click", function () {
      if (!worldBuilder) return;
      if (b.dataset.do === "turn") worldBuilder.turn();
      if (b.dataset.do === "copy") worldBuilder.copy();
      if (b.dataset.do === "delete") worldBuilder.remove();
      if (b.dataset.do === "done") worldBuilder.select(null);
    });
  });
  setIconLabel(document.getElementById("worldUndo"), "undo-2");
  setIconLabel(document.getElementById("worldRedo"), "redo-2");
  document.getElementById("worldUndo").addEventListener("click", () => worldBuilder && worldBuilder.undo());
  document.getElementById("worldRedo").addEventListener("click", () => worldBuilder && worldBuilder.redo());
  const cats = document.getElementById("worldCats");
  for (const c of worldCategories) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.cat = c.id;
    b.setAttribute("aria-pressed", "false");
    b.append(iconElement(c.icon));
    const words = document.createElement("span");
    words.textContent = c.name;
    b.append(words);
    b.addEventListener("click", () => worldShowTray(c.id));
    cats.appendChild(b);
  }
  const grid = document.createElement("button");
  grid.type = "button";
  grid.id = "worldGrid";
  grid.className = "worldGrid";
  grid.title = "On the grid: things go in the middle of a tile and turn in quarter turns. Off: anywhere.";
  grid.append(iconElement("grid-3x3"));
  const gridWords = document.createElement("span");
  gridWords.textContent = "Grid";
  grid.append(gridWords);
  grid.addEventListener("click", () => worldBuilder && worldBuilder.grid(!worldBuilder.state().grid));
  cats.appendChild(grid);
  const paintsPart = document.getElementById("worldPaintPart");
  for (const p of [
    { id: "g", name: "Grass", colour: "#8ed46b" },
    { id: "s", name: "Sand", colour: "#f4dca6" },
    { id: "p", name: "Path", colour: "#e3c193" },
    { id: "d", name: "Soil", colour: "#9c6b45" },
    { id: "k", name: "Stone", colour: "#c4beb7" },
    { id: "f", name: "Wood floor", colour: "#d9a066" },
    { id: ".", name: "Water", colour: "#4fc0e0" },
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.paint = p.id;
    b.setAttribute("aria-pressed", "false");
    const dot = document.createElement("span");
    dot.className = "worldPaintDot";
    dot.style.setProperty("--swatch", p.colour);
    const words = document.createElement("span");
    words.textContent = p.name;
    b.append(dot, words);
    b.addEventListener("click", () => worldBuilder && worldBuilder.paint(p.id));
    paintsPart.appendChild(b);
  }
  document.querySelector('#worldHeightPart [data-height="1"]').prepend(iconElement("arrow-up"));
  document.querySelector('#worldHeightPart [data-height="-1"]').prepend(iconElement("arrow-down"));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.addEventListener("click", () => worldBuilder && worldBuilder.height(Number(b.dataset.height))));
  // Keys, on a computer
  document.addEventListener("keydown", function (e) {
    if (currentScreen !== "world" || worldMode !== "build" || !worldBuilder) return;
    const t = e.target;
    if ((t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) || document.querySelector("dialog[open]")) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (ctrl && key === "z" && !e.shiftKey) worldBuilder.undo();
    else if (ctrl && (key === "y" || (key === "z" && e.shiftKey))) worldBuilder.redo();
    else if (!ctrl && (e.key === "Delete" || e.key === "Backspace")) worldBuilder.remove();
    else if (!ctrl && key === "r") worldBuilder.turn();
    else if (e.key === "Escape") {
      if (worldBuilder.state().picked) worldBuilder.pickTray(null);
      else worldBuilder.select(null);
    } else return;
    e.preventDefault();
  });
}
// What Build mode is doing → the panel and the hint
function worldBuildChanged(s) {
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  document.querySelectorAll("#worldBuildPanel [data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === s.tool)));
  $id("worldThingsPart").hidden = s.tool !== "things";
  $id("worldPaintPart").hidden = s.tool !== "paint";
  $id("worldHeightPart").hidden = s.tool !== "height";
  document.querySelectorAll("#worldTray [data-item]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.item === s.picked)));
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.paint === s.paint)));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.height) === s.height)));
  $id("worldGrid").setAttribute("aria-pressed", String(s.grid));
  $id("worldThingBar").hidden = !s.selected || s.tool !== "things";
  $id("worldUndo").disabled = !s.canUndo;
  $id("worldRedo").disabled = !s.canRedo;
  const nameOf = (id) => {
    const b = document.querySelector('#worldTray [data-item="' + id + '"]');
    return b ? b.title : "it";
  };
  const paintName = { g: "grass", s: "sand", p: "path", d: "soil", k: "stone", f: "wood floor", ".": "water" }[s.paint];
  let words = s.message;
  if (!words && s.tool === "things") words = s.picked ? "Tap the ground to put " + nameOf(s.picked) + " there. Tap it below again to stop." : s.selected ? "Drag it to move it. Or Turn, Copy, Delete." : "Pick something below, then tap the ground. Tap a thing on your island to change it.";
  if (!words && s.tool === "paint") words = "Drag over the ground to paint it " + paintName + (s.paint === "." ? " (a pond, or more sea)." : ". Paint on the sea to make more land.");
  if (!words && s.tool === "height") words = "Drag over the ground to " + (s.height > 0 ? "raise it a step. Jump up, or put Stairs." : "lower it a step.");
  $id("worldBuildHint").textContent = words;
}

// ----- Saving your changes (a moment after you make them) -----
function worldSaveSoon() {
  worldSavedSays("Not saved yet…");
  clearTimeout(worldSaveTimer);
  worldSaveTimer = setTimeout(worldSaveNow, 1200);
}
function worldSavedSays(words) {
  const s = document.getElementById("worldSaved");
  if (s) s.textContent = words;
}
// Save the pieces that changed (one at a time; careful: if another device
// changed a piece since, you get the newest island instead)
async function worldSaveNow() {
  clearTimeout(worldSaveTimer);
  if (worldSaving) await worldSaving;
  if (!worldShown || !worldNow || !worldShown.changed()) return;
  const shown = worldShown;
  const id = worldNow.id;
  worldSaving = (async function () {
    worldSavedSays("Saving…");
    let clash = false;
    let failed = false;
    for (const c of shown.takeChanges()) {
      try {
        const done = await Server.saveChunk(id, c.cx, c.cz, c.data, c.since);
        if (done && done.ok) shown.saved(c.cx, c.cz, done.updated_at);
        else clash = true;
      } catch (problem) {
        failed = true;
        shown.unsaved(c.cx, c.cz);
      }
    }
    if (failed) {
      worldSavedSays("Not saved: trying again soon");
      clearTimeout(worldSaveTimer);
      worldSaveTimer = setTimeout(worldSaveNow, 5000);
    } else worldSavedSays("Saved");
    return clash;
  })();
  const clash = await worldSaving;
  worldSaving = null;
  if (clash && worldShown === shown) {
    // (another device changed it: show the newest)
    try {
      worldNow.chunks = await Server.worldChunks(id);
      const wasBuilding = worldMode === "build";
      if (worldShown) worldShown.changed = () => false;
      worldStopKeepChunks = true;
      await worldShow();
      if (wasBuilding) await worldEnterBuild();
      worldSays("Your island was changed somewhere else (another device?), so this is the newest. Your last change might need doing again.", false, true);
      setTimeout(() => worldSays(""), 6000);
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  }
}
let worldStopKeepChunks = false; // (showing the newest from the server: don't keep this device's)
window.addEventListener("pagehide", () => worldSaveNow());
document.addEventListener("visibilitychange", () => document.hidden && worldSaveNow());

// ----- The map: your island from above, your named places -----
function worldOpenMap() {
  if (!worldShown || !worldNow) return;
  const shown = worldShown;
  let dialog = document.getElementById("worldMapDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldMapDialog";
  const h = document.createElement("h3");
  h.textContent = "Map of " + (worldNow.name || "your island");
  const canvas = document.createElement("canvas");
  canvas.id = "worldMapCanvas";
  canvas.className = "worldMapCanvas";
  canvas.setAttribute("aria-label", "A map of your island. Tap a spot to go there or to name it.");
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = worldMode === "build" ? "Tap a spot: Look here, or name it." : "Tap a spot: go there, or name it (a garden, a house…).";
  const buttons = document.createElement("div");
  buttons.className = "worldMapButtons";
  const go = document.createElement("button");
  go.type = "button";
  go.id = "worldMapGo";
  go.disabled = true;
  go.append(iconElement(worldMode === "build" ? "eye" : "person-standing"), document.createTextNode(worldMode === "build" ? " Look here" : " Go here"));
  const name = document.createElement("button");
  name.type = "button";
  name.id = "worldMapName";
  name.disabled = true;
  name.append(iconElement("map-pin"), document.createTextNode(" Name this place"));
  buttons.append(go, name);
  const list = document.createElement("ul");
  list.className = "worldPlaces";
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, canvas, note, buttons, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();

  let spot = null; // (tiles)
  const places = () => (Array.isArray(worldNow.settings.places) ? worldNow.settings.places : []);
  const draw = () => worldDrawMap(canvas, shown, places(), spot);
  const goTo = function (x, z) {
    dialog.close();
    const [sx, sz] = shown.toScene(x, z);
    if (worldMode === "build" || !worldWalk) {
      // (Build mode: the camera looks there)
      const c = shown.view.controls;
      const offset = shown.view.camera.position.clone().sub(c.target);
      c.target.set(sx, 0.5, sz);
      shown.view.camera.position.copy(c.target).add(offset);
      c.update();
    } else if (!worldWalk.goNear(sx, sz)) worldSays("You can't stand there (the sea?). Try another spot.", false, true);
  };
  const savePlaces = async function (list) {
    worldNow.settings = Object.assign({}, worldNow.settings, { places: list });
    try {
      await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  };
  const showPlaces = function () {
    list.textContent = "";
    for (const p of places()) {
      const li = document.createElement("li");
      li.append(iconElement("map-pin"));
      const words = document.createElement("span");
      words.textContent = p.n;
      const g = document.createElement("button");
      g.type = "button";
      g.textContent = worldMode === "build" ? "Look" : "Go";
      g.setAttribute("aria-label", (worldMode === "build" ? "Look at " : "Go to ") + p.n);
      g.addEventListener("click", () => goTo(p.x, p.z));
      const x = document.createElement("button");
      x.type = "button";
      x.className = "worldPlaceRemove";
      x.setAttribute("aria-label", "Take away " + p.n);
      x.title = "Take away";
      x.append(iconElement("x"));
      x.addEventListener("click", async function () {
        await savePlaces(places().filter((q) => q !== p));
        showPlaces();
        draw();
      });
      li.append(words, g, x);
      list.appendChild(li);
    }
  };
  canvas.addEventListener("click", function (e) {
    const r = canvas.getBoundingClientRect();
    spot = { x: ((e.clientX - r.left) / r.width) * shown.size, z: ((e.clientY - r.top) / r.height) * shown.size };
    go.disabled = false;
    name.disabled = places().length >= 20;
    draw();
  });
  go.addEventListener("click", () => spot && goTo(spot.x, spot.z));
  name.addEventListener("click", async function () {
    if (!spot) return;
    const here = spot;
    const words = await askText("Name this place", { placeholder: "My garden", most: 24, yes: "Add it" });
    if (!words) return;
    await savePlaces(places().concat([{ n: words.slice(0, 24), x: Math.round(here.x * 10) / 10, z: Math.round(here.z * 10) / 10 }]));
    showPlaces();
    draw();
  });
  showPlaces();
  draw();
}
// Draw the island from above: the ground, the things, your places, you
function worldDrawMap(canvas, shown, places, spot) {
  const size = shown.size;
  const css = canvas.clientWidth || 320;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(css * ratio);
  const p = canvas.getContext("2d");
  const cell = canvas.width / size;
  p.fillStyle = "#4fc0e0";
  p.fillRect(0, 0, canvas.width, canvas.height);
  const colours = { g: "#8ed46b", s: "#f4dca6", p: "#e3c193", d: "#9c6b45", k: "#c4beb7", f: "#d9a066" };
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const t = shown.tileAt(i, j);
      if (!t || !colours[t.kind]) continue;
      p.fillStyle = colours[t.kind];
      p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      if (t.level) {
        p.fillStyle = "rgba(60, 40, 20, " + t.level * 0.08 + ")";
        p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      }
    }
  // the things (their footprints)
  for (const e of shown.entries) {
    const f = shown.footOf(e);
    const [x, z] = shown.toTiles(f.x, f.z);
    p.save();
    p.translate(x * cell, z * cell);
    p.rotate(-f.r);
    p.fillStyle = /^nature\.(tree|pine|bush)|kit\.hedge/.test(e.a) ? "rgba(40, 110, 60, 0.8)" : /^kit\.roof/.test(e.a) ? "rgba(196, 85, 63, 0.55)" : "rgba(70, 50, 40, 0.6)";
    if (f.round) {
      p.beginPath();
      p.arc(0, 0, Math.max(2, f.hx * cell), 0, Math.PI * 2);
      p.fill();
    } else p.fillRect(-f.hx * cell, -f.hz * cell, Math.max(2, f.hx * 2 * cell), Math.max(2, f.hz * 2 * cell));
    p.restore();
  }
  const pin = function (x, z, colour, label) {
    p.fillStyle = colour;
    p.strokeStyle = "white";
    p.lineWidth = 2 * ratio;
    p.beginPath();
    p.arc(x * cell, z * cell, 6 * ratio, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    if (!label) return;
    p.font = "700 " + 13 * ratio + "px system-ui, sans-serif";
    p.textAlign = "center";
    p.lineWidth = 4 * ratio;
    p.strokeStyle = "rgba(255, 255, 255, 0.95)";
    p.strokeText(label, x * cell, z * cell - 10 * ratio);
    p.fillStyle = "#3b2a26";
    p.fillText(label, x * cell, z * cell - 10 * ratio);
  };
  for (const pl of places) pin(pl.x, pl.z, "#7048e8", pl.n);
  if (worldWalk && worldMode !== "build") {
    const me = worldWalk.spot();
    const [x, z] = shown.toTiles(me.x, me.z);
    pin(x, z, "#ff7e5f", "You");
  }
  if (spot) pin(spot.x, spot.z, "#3b2a26", "");
}
