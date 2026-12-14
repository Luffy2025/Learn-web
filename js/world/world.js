// Sunrise World: the World screen (docs/WORLD-PLAN.md, phases 1 and 2)
//
// Dashboard → My World: your own island, in 3D. The first time, Sunrise
// makes you a starter island (sand, grass, a path, a cottage, trees, a
// dock) and saves it (update 30: worlds, world_chunks), so it's the same
// on every device. Drag to look around, pinch or scroll to zoom.
// Phase 2: you're there too, as your avatar (js/world/avatar.js): walk,
// run, jump and sit (js/world/walk.js), with the keys on a computer or the
// stick and buttons on a phone. The person button: your look (who you are,
// hat, cape and its colour), saved with your island (worlds.settings.avatar).
// ⋮: the picture quality (Low, Medium, High: kept on this device), and who
// made the models.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

let worldNow = null; // { id, name, settings, chunks }
let worldShown = null; // the 3D view (js/world/view.js showWorld)
let worldWalk = null; // you, walking (js/world/walk.js startWalking)
let worldParts = null; // the modules: { avatar, walk }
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
  if (worldWalk) worldWalk.stop();
  worldWalk = null;
  if (worldShown) worldShown.stop();
  worldShown = null;
}
// Show it in 3D (again, after the quality changes)
async function worldShow() {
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
    worldParts = { avatar, walk, assetsBase };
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
    document.getElementById("worldPlay").hidden = false;
    document.getElementById("worldHint").hidden = false;
  } catch (problem) {
    worldSays("Couldn't show your island: " + (problem && problem.message ? problem.message : "something went wrong") + ".", false, true);
  }
}
function closeWorld() {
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
    '<p id="worldNote" class="worldNote" role="status" hidden></p>' +
    '<p id="worldHint" class="worldHint" hidden></p>';
  setIconLabel(document.getElementById("worldBack"), "arrow-left");
  setIconLabel(document.getElementById("worldMore"), "ellipsis-vertical");
  setIconLabel(document.getElementById("worldLook"), "person-standing");
  document.getElementById("worldJump").prepend(iconElement("arrow-up"));
  document.getElementById("worldSit").prepend(iconElement("armchair"));
  document.getElementById("worldLook").addEventListener("click", worldPickLook);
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
