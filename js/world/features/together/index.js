// Sunrise World's feature: together. Everyone else here (together.js draws
// them: names, moves, gestures, pets), each island's live channel, the big
// world's people near you, visiting a friend's island, visitors and
// builders, building in turns. (Sunrise's own names, like Server and the Maker's, are read directly:
// they're the app's, typed in js/types/globals.d.ts. Other features: game.ask.)

let game = null; // (the game: set up once)
// (what these functions keep on themselves between calls)
worldPickNear.key = undefined;
worldSomeoneChanged.timer = undefined;

// ----- Together: visiting friends, seeing each other, building in turns (phase 8) -----
let worldChannel = null; // (the island's live channel: Server.joinWorld)
let worldTogether = null; // (everyone else here: js/world/together.js)
let worldPeopleNow = []; // (who's here: [{ id, name, look, at, building }])
let worldJoinedAt = 0;
// (stage 6a1: your look as the others here see it: no pet while yours is away on a trip (the pets feature knows))
let worldPetAway = false;
function worldMyLook() {
  const look = game.me.avatar().look();
  const petsNow = game.ask("pets");
  worldPetAway = Boolean(petsNow && typeof petsNow.away === "function" && petsNow.away().away);
  return worldPetAway ? Object.assign({}, look, { pet: null }) : look;
}
const worldMyName = () => (currentUser && (currentUser.displayName || currentUser.display_name || currentUser.username)) || "Me";
async function worldJoin() {
  worldLeave();
  if (!game.shown || !game.me || !game.world || (game.map || {}).preview || typeof Server.joinWorld !== "function") return; // (the nature preview: just you)
  const shown = game.shown;
  let together;
  try {
    together = await import("./together.js");
  } catch (problem) {
    return;
  }
  if (shown !== game.shown || !game.me || worldChannel) return;
  const pets = await import("../../people/pet-model.js").catch(() => null);
  if (shown !== game.shown || worldTogether) return;
  worldTogether = together.startTogether(shown, { assetsBase: game.parts.assetsBase, makeAvatar: game.parts.avatar.makeAvatar, makePet: pets && pets.makePet, inside: () => ((game.map || {}).indoor ? game.world.room || 16 : 0) });
  worldJoinedAt = Date.now();
  try {
    const s = game.me.spot();
    // (the big world: the live channel for the square km you're in)
    if ((game.map || {}).big) worldRegion = worldRegionKey();
    worldChannel = Server.joinWorld((game.map || {}).big ? worldRegion : game.world.id, { id: currentUser.id, name: worldMyName(), look: worldMyLook(), at: worldJoinedAt, spot: { x: s.x, y: s.y, z: s.z, f: s.face, in: (game.map || {}).indoor ? game.world.room || 16 : 0 } }, {
      people(list) {
        if ((game.map || {}).big) return worldEveryoneHere(list); // (the big world: only the ones near you are shown)
        // (up to 8 others: if it's full, the newest one waits)
        if (list.filter((p) => (p.at || 0) < worldJoinedAt).length >= together.MOST_PEOPLE) {
          worldLeave();
          game.app.say("This island is full (" + together.MOST_PEOPLE + " people are here). Try again in a little while.", false, true);
          return;
        }
        worldPeopleNow = list;
        if (worldTogether) worldTogether.people(list);
        worldShowPeople();
      },
      move: (p) => ((game.map || {}).big ? worldEveryoneMoved(p) : worldTogether && worldTogether.moved(p)),
      gesture: (p) => worldTogether && worldTogether.gesture(p),
      changed: worldSomeoneChanged,
      status(status, problem) {
        // (couldn't connect: say so, and try again in a little while)
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          game.app.say("Couldn't connect to see who else is here" + (problem && problem.message ? " (" + problem.message + ")" : "") + ". Trying again…", false, true);
          if (shown === game.shown) setTimeout(() => shown === game.shown && worldJoin(), 6000);
        } else if (status === "SUBSCRIBED") {
          worldSendWhereIAm(true);
        }
      },
    });
  } catch (problem) {
    worldChannel = null;
  }
  // Where you are, a few times a second when you move (and every 2 seconds anyway, for anyone who's just come)
  if (!shown.togetherTick) {
    shown.togetherTick = true;
    shown.view.onTick(function (t, dt) {
      if (game.shown !== shown) return;
      worldSendWhereIAm(false, dt || 0);
      if ((game.map || {}).big) worldBigTick(dt || 0);
    });
  }
}
// (where you are and what you're doing: to everyone here; force: now)
let worldSentSince = 0;
let worldSentLast = "";
function worldSendWhereIAm(force, dt) {
  if (!worldChannel || !game.me) return;
  worldSentSince += dt || 0;
  const s = game.me.spot();
  const a = game.me.avatar().playing();
  const key = [s.x, s.y, s.z, s.face, a].join();
  if (force || (key !== worldSentLast && worldSentSince > 0.12) || worldSentSince > 2) {
    worldSentSince = 0;
    worldSentLast = key;
    worldChannel.move({ x: s.x, y: s.y, z: s.z, f: s.face, a, in: (game.map || {}).indoor ? game.world.room || 16 : 0 }); // (in: which room of the home, 0 the island)
  }
}
// ----- The big world: everyone near you can see you, and you them -----
// Within 60 tiles, the 20 nearest; never anyone you've blocked. One live
// channel for each square km (you move to the next one as you go), so
// nobody gets the whole world's comings and goings. Only gestures, no
// typing (and names over heads), as on friends' islands.
const WORLD_NEAR = 60;
const WORLD_MOST_NEAR = 20;
const WORLD_REGION = 1024;
let worldEveryone = new Map(); // id → { p (who), at: { x, z } (the scene), last (their last move) }
let worldRegion = "";
let worldBigWait = 0;
function worldRegionKey() {
  const s = game.me.spot();
  const [i, j] = game.shown.toTiles(s.x, s.z);
  // (squares centred on the Town Plaza's fountain, tile 16, 16: no border runs through the plaza, where everyone meets)
  return "big:" + Math.floor((i - 16 + WORLD_REGION / 2) / WORLD_REGION) + ":" + Math.floor((j - 16 + WORLD_REGION / 2) / WORLD_REGION);
}
function worldEveryoneHere(list) {
  const ids = new Set(list.map((p) => p.id));
  for (const id of [...worldEveryone.keys()]) if (!ids.has(id)) worldEveryone.delete(id);
  for (const p of list) {
    const was = worldEveryone.get(p.id);
    worldEveryone.set(p.id, { p, at: was ? was.at : p.spot ? { x: p.spot.x, z: p.spot.z } : null, last: was ? was.last : null });
  }
  worldPickNear();
}
function worldEveryoneMoved(m) {
  const e = worldEveryone.get(m.id);
  if (!e || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return;
  e.at = { x: m.x, z: m.z };
  e.last = m;
  if (worldTogether && worldPeopleNow.some((p) => p.id === m.id)) worldTogether.moved(m);
}
// (who's shown: the nearest, within reach; checked every second)
function worldPickNear() {
  if (!worldTogether || !game.me) return;
  const me = game.me.spot();
  const hidden = new Set((typeof blocked !== "undefined" && Array.isArray(blocked) ? blocked : []).map((b) => b.id));
  const near = [...worldEveryone.values()]
    .filter((e) => e.at && !hidden.has(e.p.id))
    .map((e) => ({ e, d: Math.hypot(e.at.x - me.x, e.at.z - me.z) }))
    .filter((x) => x.d < WORLD_NEAR)
    .sort((a, b) => a.d - b.d)
    .slice(0, WORLD_MOST_NEAR)
    .map((x) => x.e);
  const key = near.map((e) => e.p.id).join();
  if (key === worldPickNear.key) return;
  worldPickNear.key = key;
  worldPeopleNow = near.map((e) => e.p);
  worldTogether.people(worldPeopleNow);
  for (const e of near) {
    const s = e.p.spot || {};
    worldTogether.moved(e.last || { id: e.p.id, x: e.at.x, y: Number(s.y) || 0, z: e.at.z, f: Number(s.f) || 0, a: "Idle" });
  }
  worldShowPeople();
}
function worldBigTick(dt) {
  worldBigWait += dt;
  if (worldBigWait < 1) return;
  worldBigWait = 0;
  if (worldChannel && worldRegionKey() !== worldRegion) return worldJoin(); // (into the next square km)
  worldPickNear();
}
function worldLeave() {
  worldEveryone = new Map();
  worldPickNear.key = "";
  if (worldChannel) worldChannel.stop();
  worldChannel = null;
  if (worldTogether) worldTogether.stop();
  worldTogether = null;
  worldPeopleNow = [];
  worldShowPeople();
}
// Who's here (top right), and whose turn it is to build
function worldShowPeople() {
  const pill = document.getElementById("worldPeople");
  if (!pill) return;
  pill.hidden = !worldPeopleNow.length;
  pill.textContent = "";
  if (worldPeopleNow.length && (game.map || {}).big) {
    // (the big world: how many, and the nearest few)
    const names = worldPeopleNow.slice(0, 3).map((p) => p.name || "Someone").join(", ");
    pill.append(iconElement("users"), document.createTextNode(" Near you: " + names + (worldPeopleNow.length > 3 ? " +" + (worldPeopleNow.length - 3) : "")));
    pill.title = pill.textContent;
  } else if (worldPeopleNow.length) {
    pill.append(iconElement("users"), document.createTextNode(" Here: " + worldPeopleNow.map((p) => p.name || "Someone").join(", ")));
    pill.title = pill.textContent;
  }
  game.emit("people:changed", { people: worldPeopleNow }); // (who's here: Build shows if someone else is building)
}
// Someone saved a change to the island: show the new one (unless you're building)
function worldSomeoneChanged() {
  if (game.mode === "build") return;
  clearTimeout(worldSomeoneChanged.timer);
  worldSomeoneChanged.timer = setTimeout(worldReloadIsland, 700);
}
async function worldReloadIsland() {
  if (!game.world || !game.shown || game.mode === "build" || (game.map || {}).preview) return;
  try {
    let chunks = await Server.worldChunks(game.world.id);
    if ((Boolean(game.map) && game.session !== "own")) chunks = (await worldCleanForVisitor(chunks, game.world.settings)).chunks;
    game.world.chunks = chunks;
    game.showingNewest = true;
    await game.screen.show();
  } catch (problem) {
    // (next time)
  }
}
// Gestures: a move and a little picture over your head (everyone here sees it)
async function worldPickGesture(event) {
  let together;
  try {
    together = await import("./together.js");
  } catch (problem) {
    return;
  }
  // (a little panel of emotes, bottom right: tap one; tap Hi! again or × to close)
  let panel = document.getElementById("worldEmotes");
  if (panel) return panel.remove();
  panel = document.createElement("div");
  panel.id = "worldEmotes";
  panel.className = "worldEmotes";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Emotes");
  const head = document.createElement("div");
  head.className = "worldEmotesHead";
  const title = document.createElement("b");
  title.append(iconElement("smile"), document.createTextNode(" Emotes"));
  const x = document.createElement("button");
  x.type = "button";
  x.className = "worldRound";
  x.title = "Close";
  x.setAttribute("aria-label", "Close emotes");
  x.append(iconElement("x"));
  x.addEventListener("click", () => panel.remove());
  head.append(title, x);
  const grid = document.createElement("div");
  grid.className = "worldEmotesGrid";
  for (const g of together.gestures) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.gesture = g.id;
    b.title = g.words;
    const big = document.createElement("span");
    big.className = "worldEmoji";
    big.textContent = g.emoji;
    const words = document.createElement("small");
    words.textContent = g.words;
    b.append(big, words);
    b.addEventListener("click", () => worldGesture(g.id));
    grid.appendChild(b);
  }
  panel.append(head, grid);
  document.getElementById("worldApp").appendChild(panel);
  void event;
}
async function worldGesture(id) {
  if (!game.me) return;
  const together = await import("./together.js");
  const g = together.gestures.find((x) => x.id === id);
  if (!g || !game.me.gesture(g.move)) return;
  together.bubble(game.me.avatar().root, id);
  if (worldChannel) worldChannel.gesture(id);
}
// Words on a friend's island (signs, names, what people say, places) through the filter first
async function worldCleanForVisitor(chunks, settings) {
  const texts = new Set();
  const fields = ["text", "a", "b"];
  const walk = function (blocks, fn) {
    for (const b of Array.isArray(blocks) ? blocks : []) {
      if (!b || typeof b !== "object") continue;
      if (b.f) for (const k of fields) if (typeof b.f[k] === "string") b.f[k] = fn(b.f[k]);
      if (b.cond) walk([b.cond], fn);
      walk(b.body, fn);
      walk(b.body2, fn);
    }
  };
  const each = function (fn) {
    for (const c of chunks)
      for (const o of (c.data && c.data.objects) || []) {
        if (typeof o.n === "string") o.n = fn(o.n);
        if (typeof o.ref === "string" && o.ref.startsWith("w:")) o.ref = "w:" + fn(o.ref.slice(2));
        for (const s of Array.isArray(o.b) ? o.b : []) if (s) walk(s.blocks, fn);
      }
    for (const p of Array.isArray(settings.places) ? settings.places : []) if (p && typeof p.n === "string") p.n = fn(p.n);
  };
  chunks = JSON.parse(JSON.stringify(chunks));
  settings = JSON.parse(JSON.stringify(settings || {}));
  each((t) => (texts.add(t), t));
  const list = [...texts].slice(0, 500);
  if (list.length) {
    let clean = list;
    try {
      clean = await Server.cleanTexts(list);
    } catch (problem) {
      // (the server can't: no words at all rather than unfiltered ones)
      clean = list.map(() => "…");
    }
    const map = new Map(list.map((t, n) => [t, clean[n] === undefined ? "…" : clean[n]]));
    each((t) => (map.has(t) ? map.get(t) : "…"));
  }
  return { chunks, settings };
}
// Visit a friend's island
async function worldVisit(info) {
  if (game.opening || !currentUser) return;
  if (game.shown) {
    // (saved first, before opening: a clash shows the newest of your island, as opening World does)
    await game.save.now();
    game.screen.stop();
  }
  game.opening = true;
  game.app.buildPage();
  showScreen("world");
  game.app.say("Going to " + nameOf(info.owner) + "'s island…", true);
  const ready = game.app.ready(); // (loading while the island loads)
  try {
    const [row, chunks] = await Promise.all([Server.worldInfo(info.id), Server.worldChunks(info.id)]);
    if (!row || !chunks.length) throw new Error("You can't visit that island now (it might be closed to visitors).");
    if (!game.app.myLook()) {
      const mine = await Server.myWorlds().catch(() => []);
      game.app.setMyLook(mine[0] && mine[0].settings ? mine[0].settings.avatar || null : null);
    }
    const clean = await worldCleanForVisitor(chunks, row.settings || {});
    const world = { id: row.id, name: row.name, settings: clean.settings, chunks: clean.chunks, owner: row.owner, room: 16 };
    await ready;
    game.maps.enter("myLand", { world, session: "visiting", canBuild: Boolean(info.can_build) });
    /** @type {HTMLInputElement} */ (document.getElementById("worldName")).value = row.name;
    await game.screen.show();
  } catch (problem) {
    game.app.say(friendlyError(problem), false, true);
  }
  game.opening = false;
}
// Which friend's island? (the ⋮ menu)
async function worldPickFriendWorld() {
  let list = [];
  try {
    list = await Server.friendWorlds();
  } catch (problem) {
    return tellUser("Couldn't find your friends' islands", { words: friendlyError(problem) });
  }
  await learnPeople(list.map((w) => w.owner)).catch(() => {});
  const dialog = document.createElement("dialog");
  dialog.id = "worldVisitDialog";
  const h = document.createElement("h3");
  h.textContent = "Visit a friend's island";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = list.length ? "Walk about, play its adventures, wave to whoever's there. (You can't change anything, unless they've made you a builder.)" : "None of your friends has an island yet (or they've closed theirs to visitors).";
  const ul = document.createElement("div");
  ul.className = "worldLinks worldVisitList";
  for (const w of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldLink worldVisitIsland";
    b.dataset.world = w.id;
    const pic = document.createElement("span");
    pic.className = "worldCardPicture";
    const words = document.createElement("span");
    words.textContent = w.name + " · " + nameOf(w.owner) + (w.can_build ? " (you can build)" : "");
    b.append(pic, words);
    b.addEventListener("click", () => (dialog.close(), worldVisit(w)));
    ul.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Close";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, ul, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// Your island: who can visit, and which friends can build
async function worldOpenVisitors() {
  if (!game.world || (Boolean(game.map) && game.session !== "own")) return;
  let friendsList = [];
  let builders = [];
  try {
    [friendsList, builders] = await Promise.all([Server.myFriends(), Server.worldBuilders(game.world.id)]);
  } catch (problem) {
    return tellUser("Couldn't open it", { words: friendlyError(problem) });
  }
  friendsList = (friendsList || []).filter((f) => f.state === "friends");
  const dialog = document.createElement("dialog");
  dialog.id = "worldVisitorsDialog";
  const h = document.createElement("h3");
  h.textContent = "Visitors and builders";
  const p1 = document.createElement("b");
  p1.textContent = "Who can visit your island";
  const who = document.createElement("div");
  who.className = "worldChoices worldLookChoices";
  for (const [value, words] of [["friends", "My friends"], ["nobody", "Nobody"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.visitors = value;
    b.textContent = words;
    b.setAttribute("aria-pressed", String((game.world.visitors || "friends") === value));
    b.addEventListener("click", async function () {
      try {
        await Server.saveWorld(game.world.id, { visitors: value });
        game.world.visitors = value;
        who.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      } catch (problem) {
        tellUser("Not saved", { words: friendlyError(problem) });
      }
    });
    who.appendChild(b);
  }
  const p2 = document.createElement("b");
  p2.textContent = "Builders: friends who can build here too";
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "They build one at a time (whoever's in Build mode first), like building a game together. They can't rename your island or change your look.";
  const list = document.createElement("div");
  list.className = "worldChoices worldLookChoices";
  for (const f of friendsList) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.builder = f.id;
    b.textContent = f.display_name || f.username;
    b.setAttribute("aria-pressed", String(builders.includes(f.id)));
    b.addEventListener("click", async function () {
      const on = b.getAttribute("aria-pressed") !== "true";
      try {
        if (on) await Server.addBuilder(game.world.id, f.id);
        else await Server.removeBuilder(game.world.id, f.id);
        b.setAttribute("aria-pressed", String(on));
      } catch (problem) {
        tellUser("Not saved", { words: friendlyError(problem) });
      }
    });
    list.appendChild(b);
  }
  if (!friendsList.length) {
    const none = document.createElement("p");
    none.className = "makerAddAbout";
    none.textContent = "Add friends first (in Chat), then they can visit and build.";
    list.appendChild(none);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, p1, who, p2, about, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}

export default {
  name: "together",
  setup(g) {
    game = g;
  },
  open(g) {
    g.on("world:saved", () => worldChannel && worldChannel.changed()); // (the others here: the new island)
    g.on("look:saved", () => worldJoin()); // (Look: the others here see your new look)
    g.on("trip:changed", (news) => Boolean(news && news.away) !== worldPetAway && worldJoin()); // (stage 6a1: your pet away or home: the others see it so)
    worldJoin();
  },
  close() {
    worldLeave();
  },
  // (what the old screen files and the tests still ask of it: world.js's old names, compat.js)
  // (asks: methods only, so a Together that's left out is skipped safely)
  peopleHere: () => worldPeopleNow, // who's here now
  builder: () => worldPeopleNow.find((p) => p.building) || null, // the one building now, if anyone
  setBuilding: (on) => worldChannel && worldChannel.setBuilding(on), // tell the others you're building (or not)
  othersHere: () => (worldTogether ? worldTogether.list() : []), // everyone else here, where they are (the map's dots)
  // (read by the tests' old names, through core/compat.js: worldPeopleNow, worldTogether)
  get people() {
    return worldPeopleNow;
  },
  get others() {
    return worldTogether;
  },
  join: () => worldJoin(),
  sendWhereIAm: (force, dt) => worldSendWhereIAm(force, dt),
  everyoneHere: (list) => worldEveryoneHere(list),
  everyoneMoved: (m) => worldEveryoneMoved(m),
  pickNear: () => worldPickNear(),
  pickGesture: (event) => worldPickGesture(event),
  gesture: (id) => worldGesture(id),
  cleanForVisitor: (chunks, settings) => worldCleanForVisitor(chunks, settings),
  visit: (info) => worldVisit(info),
  pickFriendWorld: () => worldPickFriendWorld(),
  openVisitors: () => worldOpenVisitors(),
};
