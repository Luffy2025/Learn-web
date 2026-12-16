// Sunrise World: the island's look, pets and vehicles, your home and its rooms, home comfort.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Bigger (phase 9): the island's look, pets, vehicles, more land -----
let worldLookTimer = null;
// The island's theme, time of day and weather, as it should look right now
async function worldLookNow() {
  const s = (worldNow && worldNow.settings) || {};
  let engine = null;
  try {
    engine = await worldModule("engine3d.js");
  } catch (problem) {
    return {};
  }
  const time = s.time === "real" ? engine.timeNow() : engine.times[s.time] ? s.time : "day";
  // (changing weather: a new one every ten minutes, the same for everyone there)
  const changing = ["sunny", "sunny", "cloudy", "rainy", "sunny", "cloudy"];
  const weather = s.weather === "changing" ? changing[Math.floor(Date.now() / 600000) % changing.length] : ["sunny", "cloudy", "rainy", "snowy"].includes(s.weather) ? s.weather : "sunny";
  // (My Land's colour and light: B, warm storybook sunlight, chosen by the
  // product owner (docs/design/MY_LAND_PART2_PRD.md), in place of the Meadow
  // look; this device can pick A, C or Classic instead. Other themes (autumn,
  // snow, tropical, the seasons) stay as they are)
  const stored = localStorage.getItem("sunrise-world-preset");
  const preset = ["a", "b", "c", "classic"].includes(stored || "") ? stored : "b"; // (anything else: B, as the menu says)
  const myLand = worldNow && !worldNow.shared && !worldNow.bench && !worldNow.inside && !worldNow.visiting; // (your own land: a friend's island in their own look)
  const meadow = !s.theme || s.theme === "meadow";
  if (myLand && meadow && ["a", "b", "c"].includes(preset)) return { theme: "preset_" + preset, time, weather };
  return { theme: s.theme || "meadow", time, weather };
}
async function worldApplyLook() {
  if (!worldShown) return;
  const look = await worldLookNow();
  if (worldShown) worldShown.setLook(look);
  // (the real time, or changing weather: looked at again every minute)
  clearInterval(worldLookTimer);
  const s = (worldNow && worldNow.settings) || {};
  if (s.time === "real" || s.weather === "changing") worldLookTimer = setInterval(worldApplyLook, 60000);
}
// The island's look: theme, weather, time (your island's ⋮)
function worldOpenIslandLook() {
  if (!worldNow || worldNow.visiting) return;
  const s = worldNow.settings || {};
  const dialog = document.createElement("dialog");
  dialog.id = "worldIslandLookDialog";
  const h = document.createElement("h3");
  h.textContent = "Island look";
  dialog.append(h);
  const group = function (title, key, choices, now) {
    const b = document.createElement("b");
    b.className = "worldIslandLookTitle";
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    for (const [value, words] of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset[key] = value;
      button.textContent = words;
      button.setAttribute("aria-pressed", String(value === now));
      button.addEventListener("click", async function () {
        list.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === button)));
        worldNow.settings = Object.assign({}, worldNow.settings, { [key]: value });
        try {
          await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
        } catch (problem) {
          worldSays("Not saved: " + friendlyError(problem), false, true);
        }
        // (a new theme: the whole island is drawn again; time and weather: straight away)
        if (key === "theme") {
          worldStopKeepChunks = false;
          await worldShow();
        } else worldApplyLook();
      });
      list.appendChild(button);
    }
    dialog.append(b, list);
  };
  group("Theme", "theme", [["meadow", "Meadow"], ["autumn", "Autumn"], ["snow", "Snow"], ["tropical", "Tropical"], ["seasons", "Follow the seasons"]], s.theme || "meadow");
  group("Time of day", "time", [["day", "Day"], ["sunset", "Sunset"], ["night", "Night"], ["real", "The real time"]], s.time || "day");
  group("Weather", "weather", [["sunny", "Sunny"], ["cloudy", "Cloudy"], ["rainy", "Rain"], ["snowy", "Snow"], ["changing", "It changes"]], s.weather || "sunny");
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// Your pet: follows you about
let worldPet = null;
async function worldPetStart(kind) {
  worldPetStop();
  if (!worldShown || !worldWalk) return;
  const want = kind === undefined ? worldWalk.avatar().look().pet : kind;
  if (!want) return;
  const pets = await worldModule("pets.js").catch(() => null);
  const shown = worldShown;
  if (!pets || !worldWalk || shown !== worldShown || worldPet) return;
  worldPet = pets.makePet(want);
  shown.view.scene.add(worldPet.object);
  const pet = worldPet;
  shown.view.onTick(function (t, dt) {
    if (worldPet !== pet || !worldWalk) return;
    const s = worldWalk.spot();
    pet.tick(dt || 0, { x: s.x, y: s.y, z: s.z, face: s.face, sitting: s.mode !== "move" }, shown.groundAt);
  });
}
function worldPetStop() {
  if (worldPet) worldPet.stop();
  worldPet = null;
}
// You got out of a boat or a go-kart: where you left it is saved (on your island)
function worldVehicleLeft(e, from) {
  if (!worldShown) return;
  if (worldNow.visiting && !worldNow.canBuild) return worldShown.bumpsChanged(); // (a visitor: it goes back next time)
  worldShown.commit(e, from);
  worldSaveSoon();
}
// ----- Your home inside the cottage (js/world/home.js) -----
let worldComing = false; // (coming in or out: start by the door)
let worldComingFrom = null; // (from another room of your home: by the doorway from it)
// Build at home: furniture and the like (no trees or cars), floors and wallpaper (no height)
function worldBuildForPlace() {
  const inside = Boolean(worldNow && worldNow.inside);
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => (b.hidden = inside && ["nature", "outdoors", "animals"].includes(b.dataset.cat)));
  document.querySelector('#worldBuildPanel [data-tool="height"]').hidden = inside;
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach(function (b) {
    const p = b.dataset.paint;
    b.hidden = inside ? !["f", "k", "c", "."].includes(p) : p === "c";
    b.querySelector("span:last-child").textContent = p === "." ? (inside ? "No floor" : "Water") : b.querySelector("span:last-child").textContent;
  });
  document.querySelectorAll("#worldWallpapers [data-wallpaper]").forEach((b) => b.setAttribute("aria-pressed", String(Boolean(worldShown && worldShown.home && worldShown.wallpaper() === b.dataset.wallpaper))));
}
// A moment of dark between the island and your home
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
async function worldGoInside() {
  if (!worldNow || worldNow.inside || worldOpening) return;
  if (worldNow.bench) return worldSays("This cottage is just to look at (the nature preview)", false); // (no rooms here: they'd need saving)
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop(); // (the island: where you were, kept)
  try {
    if (!worldNow.chunks.some((c) => c.cx === 16 && c.cz === 16)) {
      // (the first time: a cosy starter room; saved if it's yours to build on)
      const home = await worldModule("home.js");
      const room = { cx: 16, cz: 16, data: home.starterHome() };
      if (!worldNow.visiting || worldNow.canBuild) {
        // (if it can't be saved, you don't go in: a room only on this device would lose your changes)
        await Server.addChunks(worldNow.id, [room]);
        const fresh = await Server.worldChunks(worldNow.id);
        worldNow.chunks = worldNow.visiting ? (await worldCleanForVisitor(fresh, worldNow.settings)).chunks : fresh;
      } else worldNow.chunks = worldNow.chunks.concat([room]);
    }
    worldNow.inside = true;
    worldNow.room = 16; // (in through the front door: the living room)
    worldComing = true;
    worldStopKeepChunks = true;
    await worldShow();
  } catch (problem) {
    worldSays("Couldn't go in: " + friendlyError(problem), false, true);
    if (!worldShown) {
      // (back out on the island, as it was)
      worldNow.inside = false;
      worldStopKeepChunks = true;
      await worldShow();
    }
  }
  worldOpening = false;
  worldFade(false);
}
async function worldGoOutside() {
  if (!worldNow || !worldNow.inside || worldOpening) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop();
  worldNow.inside = false;
  worldComing = true;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
// The camera: swings round behind you, or stays where you put it (kept on this device)
function worldToggleFollow() {
  const off = localStorage.getItem("sunrise-world-follow") === "off";
  try {
    localStorage.setItem("sunrise-world-follow", off ? "on" : "off");
  } catch (problem) {
    // (private browsing)
  }
  if (worldWalk) worldWalk.followCamera(off);
  worldSays(off ? "The camera follows you now (it swings round behind you as you walk)." : "The camera stays where you put it now (drag to turn it).");
  setTimeout(() => worldSays(""), 3500);
}

// ----- The rooms of your home: walk through a doorway, or tap one in "My home" -----
const worldRoomChunks = () => (worldNow ? worldNow.chunks.filter((c) => c.cz === 16 && c.cx >= 16 && c.cx <= 19).sort((a, b) => a.cx - b.cx) : []);
const worldRoomName = (c) => (c && c.data && c.data.room && c.data.room.name) || (c && c.cx === 16 ? "Living room" : "Room");
async function worldGoRoom(cx) {
  if (!worldNow || !worldNow.inside || worldOpening || cx === worldNow.room) return;
  if (!worldNow.chunks.some((c) => c.cx === cx && c.cz === 16)) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  const from = worldNow.room || 16;
  worldStop();
  worldNow.room = cx;
  worldComing = true;
  worldComingFrom = from;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
function worldRoomsShow() {
  const nav = document.getElementById("worldRooms");
  if (!nav) return;
  nav.hidden = !worldNow || !worldNow.inside || !worldShown || worldMode === "build";
  if (nav.hidden) return;
  nav.textContent = "";
  const title = document.createElement("b");
  title.className = "worldRoomsTitle";
  title.append(iconElement("house"), document.createTextNode(" My home"));
  nav.appendChild(title);
  // (how cosy it is: a level and a bar; tap for what would make it cosier)
  const c = worldComfort();
  const comfort = document.createElement("button");
  comfort.type = "button";
  comfort.id = "worldComfort";
  comfort.className = "worldComfort";
  comfort.title = "Home comfort: what makes it cosier";
  const top = document.createElement("span");
  top.className = "worldComfortTop";
  top.append(iconElement("heart"), document.createTextNode(" Comfort Lv " + c.level));
  const bar = document.createElement("span");
  bar.className = "worldComfortBar";
  bar.setAttribute("aria-label", c.points + " of " + c.next + " comfort points");
  const fill = document.createElement("span");
  fill.style.setProperty("--done", Math.round(c.part * 100) + "%");
  bar.appendChild(fill);
  const count = document.createElement("small");
  count.textContent = c.level >= 10 ? c.points + " (the cosiest!)" : c.points + " / " + c.next;
  comfort.append(top, bar, count);
  comfort.addEventListener("click", worldComfortTips);
  nav.appendChild(comfort);
  // (a new level: hooray)
  const key = "sunrise-world-comfort-" + worldNow.id;
  const was = Number(localStorage.getItem(key) || 0);
  if (!worldNow.visiting && c.level !== was) {
    try {
      localStorage.setItem(key, String(c.level));
    } catch (problem) {
      // (private browsing)
    }
    if (was && c.level > was) worldBanner("🏡 Home comfort level " + c.level + "!");
  }
  const rooms = worldRoomChunks();
  for (const c of rooms) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.room = String(c.cx);
    b.textContent = worldRoomName(c);
    if (c.cx === (worldNow.room || 16)) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => worldGoRoom(c.cx));
    nav.appendChild(b);
  }
  if (rooms.length < 4 && (!worldNow.visiting || worldNow.canBuild)) {
    const add = document.createElement("button");
    add.type = "button";
    add.id = "worldAddRoom";
    add.className = "worldRoomAdd";
    add.append(iconElement("plus"), document.createTextNode(" Add a room"));
    add.addEventListener("click", worldPickRoom);
    nav.appendChild(add);
  }
}
// Which kind of room? (each starts with its own wallpaper, floor and free things)
async function worldPickRoom() {
  const home = await worldModule("home.js");
  let dialog = document.getElementById("worldRoomDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldRoomDialog";
  const h = document.createElement("h3");
  h.textContent = "Add a room";
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = "A doorway in your living room will lead to it. You can change everything in it after, in Build.";
  const list = document.createElement("div");
  list.className = "worldRoomKinds";
  for (const k of home.roomKinds) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.kind = k.id;
    b.textContent = k.name;
    b.addEventListener("click", function () {
      dialog.close();
      dialog.remove();
      worldAddRoom(k.id);
    });
    list.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "primary";
  cancel.textContent = "Not now";
  cancel.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.appendChild(cancel);
  dialog.append(h, note, list, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
// A new room: its own piece, and a doorway to it in the living room (both saved, carefully)
async function worldAddRoom(kindId) {
  if (!worldNow || !worldNow.inside || worldOpening) return;
  const home = await worldModule("home.js");
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop();
  try {
    const living = worldNow.chunks.find((c) => c.cx === 16 && c.cz === 16);
    const used = new Set(worldRoomChunks().map((c) => c.cx));
    const cx = [17, 18, 19].find((x) => !used.has(x));
    const doors = Object.assign({}, (living && living.data && living.data.doors) || {});
    const slot = home.doorSlots.find((s) => !(s.living.join(",") in doors));
    if (!living || !cx || !slot) throw new Error("Your home has as many rooms as it can (4)");
    await Server.addChunks(worldNow.id, [{ cx, cz: 16, data: home.starterRoom(kindId, slot) }]);
    // (the doorway in the living room)
    const data = JSON.parse(JSON.stringify(living.data));
    const n = slot.living[1] * 16 + slot.living[0];
    data.tiles = data.tiles.slice(0, n) + "o" + data.tiles.slice(n + 1);
    data.doors = Object.assign(doors, { [slot.living.join(",")]: cx });
    const done = await Server.saveChunk(worldNow.id, 16, 16, data, living.updated_at);
    if (!done || !done.ok) throw new Error("Your living room was changed somewhere else; try again");
    worldNow.chunks = await Server.worldChunks(worldNow.id);
    worldNow.room = cx;
    worldComingFrom = 16;
  } catch (problem) {
    worldSays("Couldn't add a room: " + friendlyError(problem), false, true);
    try {
      worldNow.chunks = await Server.worldChunks(worldNow.id);
    } catch (again) {
      // (as it was)
    }
  }
  worldComing = true;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
// Take a room away (not the living room): its things go with it
async function worldRemoveRoom() {
  if (!worldNow || !worldNow.inside || !worldNow.room || worldNow.room === 16 || worldOpening) return;
  const room = worldNow.chunks.find((c) => c.cx === worldNow.room && c.cz === 16);
  if (!(await askYesNo("Remove the " + worldRoomName(room).toLowerCase() + "?", { words: "It goes, with everything in it, and its doorway in the living room is closed up.", yes: "Remove it" }))) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  const gone = worldNow.room;
  worldStop();
  try {
    await Server.removeChunk(worldNow.id, gone, 16);
    const living = worldNow.chunks.find((c) => c.cx === 16 && c.cz === 16);
    const data = JSON.parse(JSON.stringify(living.data));
    for (const [key, to] of Object.entries(data.doors || {})) {
      if (to !== gone) continue;
      const [i, j] = key.split(",").map(Number);
      const n = j * 16 + i;
      data.tiles = data.tiles.slice(0, n) + "." + data.tiles.slice(n + 1);
      delete data.doors[key];
    }
    await Server.saveChunk(worldNow.id, 16, 16, data, living.updated_at);
  } catch (problem) {
    worldSays("Couldn't remove it: " + friendlyError(problem), false, true);
  }
  try {
    worldNow.chunks = await Server.worldChunks(worldNow.id);
  } catch (problem) {
    // (as it was)
  }
  worldNow.room = 16;
  worldComing = true;
  worldComingFrom = gone; // (no doorway from it now: by the front door)
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}

// ----- Home comfort: how cosy your home is (all its rooms), a level from 1 to 10 -----
const worldComfortLevels = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
const worldComfortKinds = [
  ["seat", "Somewhere to sit", 40, /chair|couch|armchair|stool|bench|pillow/],
  ["table", "A table", 30, /table/],
  ["bed", "A bed", 40, /bed_/],
  ["light", "A lamp or a lantern", 40, /lamp|lantern/],
  ["plant", "A plant", 30, /cactus|plant|flower|bed_tulips|bed_lavender|hydrangea/],
  ["rug", "A rug", 30, /rug/],
  ["picture", "A picture, poster or photo frame", 40, /picture|painting|poster|photo|frame/],
  ["books", "Books or a shelf", 30, /book|shelf/],
];
function worldComfort() {
  const rooms = worldRoomChunks().map(function (c) {
    // (the room you're in: as it is now, with changes not saved yet)
    if (worldShown && worldShown.home && worldShown.room === c.cx) return worldShown.allChunks().find((x) => x.cx === c.cx) || c;
    return c;
  });
  let points = 0;
  const tips = [];
  for (const c of rooms) {
    const things = (c.data && c.data.objects) || [];
    const name = worldRoomName(c);
    points += Math.min(things.length, 40) * 10; // (each thing)
    points += new Set(things.map((o) => o.a)).size * 15; // (each different kind)
    for (const [, words, worth, re] of worldComfortKinds) {
      if (things.some((o) => re.test(o.a))) points += worth;
      else tips.push(words + " in the " + name.toLowerCase());
    }
    if (c.data && c.data.wall && c.data.wall !== "cream") points += 30;
    else tips.push("Wallpaper (Build → Paint) in the " + name.toLowerCase());
    if (c.data && /c/.test(c.data.tiles || "")) points += 20;
  }
  points += Math.max(0, rooms.length - 1) * 150; // (more rooms)
  if (rooms.length < 4) tips.push("Another room (Add a room)");
  let level = 1;
  for (let n = 0; n < worldComfortLevels.length; n++) if (points >= worldComfortLevels[n]) level = n + 1;
  const from = worldComfortLevels[level - 1];
  const next = level >= 10 ? points : worldComfortLevels[level];
  return { points, level, next, part: level >= 10 ? 1 : (points - from) / Math.max(1, next - from), tips };
}
function worldComfortTips() {
  const c = worldComfort();
  let dialog = document.getElementById("worldComfortDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldComfortDialog";
  const h = document.createElement("h3");
  h.textContent = "Home comfort: level " + c.level;
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = c.level >= 10 ? "Your home is as cosy as it gets. Lovely!" : c.points + " comfort points; " + (c.next - c.points) + " more for level " + (c.level + 1) + ". Every thing in your home adds some, different kinds add more, and so does having these in each room:";
  const ul = document.createElement("ul");
  ul.className = "worldComfortTips";
  for (const t of c.tips.slice(0, 8)) {
    const li = document.createElement("li");
    li.append(iconElement("sparkle"), document.createTextNode(" " + t));
    ul.appendChild(li);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const ok = document.createElement("button");
  ok.type = "button";
  ok.className = "primary";
  ok.textContent = "OK";
  ok.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.appendChild(ok);
  dialog.append(h, p, ul, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
