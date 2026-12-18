// Sunrise World's feature: your home inside the cottage (its 3D part: home.js,
// drawn by view.js; its map: maps/home.js). Going in and out, the rooms
// (walk through a doorway or tap one in "My home"; add or take away a room),
// Build at home, and home comfort. (Sunrise's own names, like Server and the Maker's, are read directly:
// they're the app's, typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)
// (the world's pieces fresh from the server: a visitor's through the visitor's word filter, as when they came)
const worldFreshPieces = async () => {
  const fresh = await Server.worldChunks(game.world.id);
  return game.session === "own" ? fresh : (await game.ask("together").cleanForVisitor(fresh, game.world.settings)).chunks;
};

// ----- Your home inside the cottage (js/world/home.js) -----
// Build at home: furniture and the like (no trees or cars), floors and wallpaper (no height)
function worldBuildForPlace() {
  const inside = Boolean((game.map || {}).indoor);
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => (b.hidden = inside && ["nature", "outdoors", "animals"].includes(b.dataset.cat)));
  document.querySelector('#worldBuildPanel [data-tool="height"]').hidden = inside;
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach(function (b) {
    const p = b.dataset.paint;
    b.hidden = inside ? !["f", "k", "c", "."].includes(p) : p === "c";
    b.querySelector("span:last-child").textContent = p === "." ? (inside ? "No floor" : "Water") : b.querySelector("span:last-child").textContent;
  });
  document.querySelectorAll("#worldWallpapers [data-wallpaper]").forEach((b) => b.setAttribute("aria-pressed", String(Boolean(game.shown && game.shown.home && game.shown.wallpaper() === b.dataset.wallpaper))));
}
async function worldGoInside() {
  if (!game.world || (game.map || {}).indoor || game.opening) return;
  if ((game.map || {}).preview) return game.app.say("This cottage is just to look at (the nature preview)", false); // (no rooms here: they'd need saving)
  await game.go("home", {
    before: async () => {
      // (the island: where you were, kept)
      if (!game.world.chunks.some((c) => c.cx === 16 && c.cz === 16)) {
        // (the first time: a cosy starter room; saved if it's yours to build on)
        const home = await game.app.module("render/home.js");
        const room = { cx: 16, cz: 16, data: home.starterHome() };
        if (!(Boolean(game.map) && game.session !== "own") || game.canBuild) {
          // (if it can't be saved, you don't go in: a room only on this device would lose your changes)
          await Server.addChunks(game.world.id, [room]);
          const fresh = await Server.worldChunks(game.world.id);
          game.world.chunks = (Boolean(game.map) && game.session !== "own") ? (await game.ask("together").cleanForVisitor(fresh, game.world.settings)).chunks : fresh;
        } else game.world.chunks = game.world.chunks.concat([room]);
      }
      game.world.room = 16; // (in through the front door: the living room)
      game.screen.coming = true;
      game.showingNewest = true;
    },
    // (back out on the island, as it was: still dark, still going)
    failed: async (problem) => {
      game.app.say("Couldn't go in: " + friendlyError(problem), false, true);
      game.showingNewest = true;
      await game.screen.show();
    },
  });
}
async function worldGoOutside() {
  if (!game.world || !(game.map || {}).indoor || game.opening) return;
  await game.go("myLand", { before: () => ((game.screen.coming = true), (game.showingNewest = true)) });
}
// ----- The rooms of your home: walk through a doorway, or tap one in "My home" -----
const worldRoomChunks = () => (game.world ? game.world.chunks.filter((c) => c.cz === 16 && c.cx >= 16 && c.cx <= 19).sort((a, b) => a.cx - b.cx) : []);
const worldRoomName = (c) => (c && c.data && c.data.room && c.data.room.name) || (c && c.cx === 16 ? "Living room" : "Room");
async function worldGoRoom(cx) {
  if (!game.world || !(game.map || {}).indoor || game.opening || cx === game.world.room) return;
  if (!game.world.chunks.some((c) => c.cx === cx && c.cz === 16)) return;
  const from = game.world.room || 16;
  await game.go("home", {
    before: () => {
      // (the room again from the newest pieces: after a clash it may have gone, removed on another device: the living room then)
      game.world.room = game.world.chunks.some((c) => c.cx === cx && c.cz === 16) ? cx : 16;
      game.screen.coming = true;
      game.screen.comingFrom = from;
      game.showingNewest = true;
    },
  });
}
function worldRoomsShow() {
  const nav = document.getElementById("worldRooms");
  if (!nav) return;
  nav.hidden = !game.world || !(game.map || {}).indoor || !game.shown || game.mode === "build";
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
  const key = "sunrise-world-comfort-" + game.world.id;
  const was = Number(localStorage.getItem(key) || 0);
  if (!(Boolean(game.map) && game.session !== "own") && c.level !== was) {
    try {
      localStorage.setItem(key, String(c.level));
    } catch (problem) {
      // (private browsing)
    }
    if (was && c.level > was) game.ask("adventures").banner("🏡 Home comfort level " + c.level + "!");
  }
  const rooms = worldRoomChunks();
  for (const c of rooms) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.room = String(c.cx);
    b.textContent = worldRoomName(c);
    if (c.cx === (game.world.room || 16)) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => worldGoRoom(c.cx));
    nav.appendChild(b);
  }
  if (rooms.length < 4 && (!(Boolean(game.map) && game.session !== "own") || game.canBuild)) {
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
  const home = await game.app.module("render/home.js");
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
      /** @type {HTMLDialogElement} */ (dialog).close();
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
  cancel.addEventListener("click", () => (/** @type {HTMLDialogElement} */ (dialog).close(), dialog.remove()));
  buttons.appendChild(cancel);
  dialog.append(h, note, list, buttons);
  document.body.appendChild(dialog);
  /** @type {HTMLDialogElement} */ (dialog).showModal();
}
// A new room: its own piece, and a doorway to it in the living room (both saved, carefully)
async function worldAddRoom(kindId) {
  if (!game.world || !(game.map || {}).indoor || game.opening) return;
  const home = await game.app.module("render/home.js");
  await game.go("home", {
    before: async () => {
      try {
        const living = game.world.chunks.find((c) => c.cx === 16 && c.cz === 16);
        const used = new Set(worldRoomChunks().map((c) => c.cx));
        const cx = [17, 18, 19].find((x) => !used.has(x));
        const doors = Object.assign({}, (living && living.data && living.data.doors) || {});
        const slot = home.doorSlots.find((s) => !(s.living.join(",") in doors));
        if (!living || !cx || !slot) throw new Error("Your home has as many rooms as it can (4)");
        await Server.addChunks(game.world.id, [{ cx, cz: 16, data: home.starterRoom(kindId, slot) }]);
        // (the doorway in the living room)
        const data = JSON.parse(JSON.stringify(living.data));
        const n = slot.living[1] * 16 + slot.living[0];
        data.tiles = data.tiles.slice(0, n) + "o" + data.tiles.slice(n + 1);
        data.doors = Object.assign(doors, { [slot.living.join(",")]: cx });
        const done = await Server.saveChunk(game.world.id, 16, 16, data, living.updated_at);
        if (!done || !done.ok) throw new Error("Your living room was changed somewhere else; try again");
        game.world.chunks = await worldFreshPieces();
        game.world.room = cx;
        game.screen.comingFrom = 16;
      } catch (problem) {
        game.app.say("Couldn't add a room: " + friendlyError(problem), false, true);
        try {
          game.world.chunks = await worldFreshPieces();
        } catch (again) {
          // (as it was)
        }
      }
      game.screen.coming = true;
      game.showingNewest = true;
    },
  });
}
// Take a room away (not the living room): its things go with it
async function worldRemoveRoom() {
  if (!game.world || !(game.map || {}).indoor || !game.world.room || game.world.room === 16 || game.opening) return;
  const room = game.world.chunks.find((c) => c.cx === game.world.room && c.cz === 16);
  if (!(await askYesNo("Remove the " + worldRoomName(room).toLowerCase() + "?", { words: "It goes, with everything in it, and its doorway in the living room is closed up.", yes: "Remove it" }))) return;
  const gone = game.world.room;
  await game.go("home", {
    before: async () => {
      try {
        await Server.removeChunk(game.world.id, gone, 16);
        const living = game.world.chunks.find((c) => c.cx === 16 && c.cz === 16);
        const data = JSON.parse(JSON.stringify(living.data));
        for (const [key, to] of Object.entries(data.doors || {})) {
          if (to !== gone) continue;
          const [i, j] = key.split(",").map(Number);
          const n = j * 16 + i;
          data.tiles = data.tiles.slice(0, n) + "." + data.tiles.slice(n + 1);
          delete data.doors[key];
        }
        await Server.saveChunk(game.world.id, 16, 16, data, living.updated_at);
      } catch (problem) {
        game.app.say("Couldn't remove it: " + friendlyError(problem), false, true);
      }
      try {
        game.world.chunks = await worldFreshPieces();
      } catch (problem) {
        // (as it was)
      }
      game.world.room = 16;
      game.screen.coming = true;
      game.screen.comingFrom = gone; // (no doorway from it now: by the front door)
      game.showingNewest = true;
    },
  });
}

// ----- Home comfort: how cosy your home is (all its rooms), a level from 1 to 10 -----
const worldComfortLevels = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
/** @type {[string, string, number, RegExp][]} */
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
    if (game.shown && game.shown.home && game.shown.room === c.cx) return game.shown.allChunks().find((x) => x.cx === c.cx) || c;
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
  ok.addEventListener("click", () => (/** @type {HTMLDialogElement} */ (dialog).close(), dialog.remove()));
  buttons.appendChild(ok);
  dialog.append(h, p, ul, buttons);
  document.body.appendChild(dialog);
  /** @type {HTMLDialogElement} */ (dialog).showModal();
}

export default {
  name: "home",
  setup(g) {
    game = g;
  },
  // (what the old screen files and the tests still ask of it: world.js's old names)
  goInside: () => worldGoInside(),
  goOutside: () => worldGoOutside(),
  goRoom: (cx) => worldGoRoom(cx),
  roomsShow: () => worldRoomsShow(),
  addRoom: (kindId) => worldAddRoom(kindId),
  removeRoom: () => worldRemoveRoom(),
  buildForPlace: () => worldBuildForPlace(),
  comfort: () => worldComfort(),
};
