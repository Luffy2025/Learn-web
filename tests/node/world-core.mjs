// Node checks of Sunrise World's core (docs/WORLD-ARCHITECTURE.md → Checks):
// plain logic, no browser, under a second. Part of `npm run check`.
//   node tests/node/world-core.mjs
import { createEvents, EVENTS } from "../../js/world/core/events.js";
import { createGame } from "../../js/world/core/game.js";
import { createDevice, DEVICE_KEYS } from "../../js/world/core/settings.js";
import { createOwned } from "../../js/world/core/owned.js";
import fs from "fs";
import { createUI } from "../../js/world/core/ui.js";
import { createSave } from "../../js/world/core/save.js";

let failed = 0;
let passed = 0;
const check = (ok, name) => (ok ? passed++ : (failed++, console.error("FAIL " + name)));
const throws = (fn) => {
  try {
    fn();
    return false;
  } catch (e) {
    return true;
  }
};

// ----- Events (T1.6) -----
{
  const ev = createEvents();
  const heard = [];
  ev.on("map:opened", (d) => heard.push("a:" + d.map), "pets");
  const offB = ev.on("map:opened", (d) => heard.push("b:" + d.map), "home");
  ev.emit("map:opened", { map: "myLand" });
  check(heard.join() === "a:myLand,b:myLand", "events: everyone listening hears it, with its data");
  offB();
  ev.emit("map:opened", { map: "home" });
  check(heard.join() === "a:myLand,b:myLand,a:home", "events: off() stops one listener");
  ev.on("mode:changed", () => heard.push("pets mode"), "pets");
  ev.on("look:changed", () => heard.push("home look"), "home");
  ev.offOwner("pets");
  check(ev.count("map:opened") === 0 && ev.count("mode:changed") === 0 && ev.count("look:changed") === 1, "events: offOwner takes away all of one feature's listeners, nobody else's");
  check(throws(() => ev.on("map:opend", () => {})), "events: a misspelt event name is an error (listening)");
  check(throws(() => ev.emit("nothing", {})), "events: a misspelt event name is an error (telling)");
  check(throws(() => ev.on("map:opened", "not a function")), "events: a listener must be a function");
  const quiet = console.error;
  console.error = () => {};
  const after = [];
  ev.on("world:saved", () => {
    throw new Error("broken listener");
  }, "broken");
  ev.on("world:saved", () => after.push("still heard"), "fine");
  ev.emit("world:saved", {});
  console.error = quiet;
  check(after.length === 1, "events: one listener going wrong doesn't stop the others");
  const order = [];
  ev.on("owned:changed", () => {
    order.push(1);
    ev.on("owned:changed", () => order.push("new"), "late");
  }, "x");
  ev.emit("owned:changed", { cx: 0, cz: 0 });
  check(order.join() === "1", "events: a listener added while telling isn't told this time");
  check(Object.isFrozen(EVENTS) && EVENTS.length === 13, "events: the list of events is fixed (13: stage 6a1's trip:changed)");
}

// (a pretend localStorage)
function memoryStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), map: m };
}

// ----- This device's choices (T1.8) -----
{
  const store = memoryStorage();
  const device = createDevice(store);
  device.set("quality", "low");
  check(store.map.get("sunrise-world-quality") === "low" && device.get("quality") === "low", "device: kept under the same names as always (sunrise-world-quality)");
  device.setJSON("hotbar", ["a", "b"]);
  check(store.map.get("sunrise-world-hotbar") === '["a","b"]' && device.getJSON("hotbar", []).length === 2, "device: JSON choices (the hotbar)");
  store.setItem("sunrise-world-camera", "{not json");
  check(device.getJSON("camera", {}) && Object.keys(device.getJSON("camera", {})).length === 0, "device: a choice that can't be read counts as none");
  device.set("comfort", "3", "16");
  check(store.map.get("sunrise-world-comfort-16") === "3", "device: a name with more after it (a room's comfort)");
  check(throws(() => device.get("qualty")) && throws(() => device.set("quality", "x", "16")), "device: a misspelt name is an error");
  device.remove("quality");
  check(device.get("quality") === null, "device: remove");
  check(Object.values(DEVICE_KEYS).every((k) => k.startsWith("sunrise-")), "device: every name is Sunrise's own");
}

// ----- Coins and what you own (T1.9) -----
{
  const state = { owned: null };
  const server = { myCoins: async () => 40, myInventory: async () => ["hat_gold"], shopItems: async () => [{ id: "hat_gold", price: 30 }, { id: "armchair", price: 20 }], questBoard: async () => [{ progress: 3, goal: 3, claimed: false }, { progress: 1, goal: 3, claimed: false }] };
  const owned = createOwned(state, server);
  check(owned.owns("armchair") && owned.item("armchair") === null && owned.questsReady() === 0, "owned: before the server says anything, everything is free");
  await owned.load();
  check(state.owned.coins === 40 && owned.data === state.owned, "owned: load keeps the server's numbers in World's state (what worldCoins reads)");
  check(owned.owns("hat_gold") && !owned.owns("armchair") && owned.owns("bench"), "owned: bought, not bought, and not for sale");
  check(owned.item("armchair").price === 20 && owned.questsReady() === 1, "owned: the shop's prices, and quests ready to collect");
  server.questBoard = async () => [];
  check((await owned.refreshQuests()) && owned.questsReady() === 0, "owned: the quests again");
  server.myCoins = async () => {
    throw new Error("update 31 isn't on the server");
  };
  await owned.load();
  check(state.owned === null && owned.owns("armchair"), "owned: no update 31: nothing, and everything free");
}

// ----- The screen's slots (T1.10, T1.11) -----
{
  const ui = createUI();
  const game = { world: { visiting: false } };
  ui.menuItem({ order: 30, icon: "c", label: "Third", run: () => "c" });
  ui.menuItem({ order: 10, icon: "a", label: (g) => "First " + (g.world.visiting ? "(visiting)" : "(home)"), run: () => "a" });
  ui.menuItem({ order: 20, icon: "b", label: "Only at home", when: (g) => !g.world.visiting, run: () => "b" });
  ui.menuItem({ order: 30, icon: "d", label: "Fourth (same order: added later)", run: () => "d" });
  check(ui.menu(game).map((m) => m.icon).join("") === "abcd", "slots: in order (smaller first; the same order: added first)");
  check(ui.menu(game)[0].label === "First (home)" && ui.menu(game)[0].action() === "a", "slots: a label can be worked out when the menu opens; its action is the entry's run");
  game.world.visiting = true;
  check(ui.menu(game).map((m) => m.icon).join("") === "acd" && ui.menu(game)[0].label === "First (visiting)", "slots: when() decides if it shows now");
  ui.sideButton({ id: "b2", label: "Two", order: 2 });
  ui.sideButton({ id: "b1", label: "One", order: 1 });
  check(ui.entries("side", game).map((e) => e.id).join() === "b1,b2" && ui.entries("play", game).length === 0, "slots: each kind is its own list");
  check(throws(() => ui.menuItem({ icon: "x" })) && throws(() => ui.entries("top", game)), "slots: an entry needs a label; there's no slot called top");
}

// ----- The game holds World's state, shared with the old names (T1.7) -----
{
  const state = { world: null, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false };
  const game = createGame(state, { Server: "server" }, memoryStorage());
  game.world = { id: "w1" };
  game.mode = "build";
  check(state.world && state.world.id === "w1" && state.mode === "build", "game: changing game.world and game.mode changes the shared state (what worldNow and worldMode read)");
  state.shown = "view";
  state.me = "you";
  check(game.shown === "view" && game.me === "you", "game: a change made by the old names shows in game.shown and game.me");
  check(game.app.Server === "server", "game: Sunrise's services are in game.app");
  game.device.set("stats", "on");
  check(game.device.get("stats") === "on", "game: this device's choices are game.device");
  let heard = 0;
  game.on("mode:changed", () => heard++, "x");
  game.emit("mode:changed", { mode: "play" });
  check(heard === 1 && game.events.count() === 1, "game: game.on and game.emit are World's events");
}

// ----- The lifecycle (T1.12) -----
{
  const state = { world: { visiting: false }, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null };
  const game = createGame(state, {}, memoryStorage());
  const log = [];
  const feature = (name, more) => Object.assign({ name, open: () => log.push("open " + name), close: () => log.push("close " + name) }, more);
  game.addFeature(feature("island-look"));
  game.addFeature(feature("pets", { mode: (g, m) => log.push("pets " + m), tick: () => log.push("pets tick") }));
  game.addFeature(feature("adventures", { when: (g) => !g.world.visiting }));
  game.addFeature(feature("together", { open: (g) => { log.push("open together"); g.on("look:changed", () => log.push("heard")); } }));
  game.addFeature(feature("explore-only", { maps: ["bigWorld"] }));
  check(throws(() => game.addFeature({ name: "pets" })) && throws(() => game.addFeature({})), "lifecycle: every feature has its own name");
  game.open();
  check(log.join() === "open island-look,open pets,open adventures,open together", "lifecycle: features open in order (today's: island look, pets, adventures, together)");
  check(game.openFeatures.join() === "island-look,pets,adventures,together", "lifecycle: a feature for another map stays closed");
  log.length = 0;
  game.tick(0.016, 1);
  check(log.join() === "pets tick" && typeof game.tickTimes.pets === "number", "lifecycle: each frame, the open features' ticks, timed (for Show speed)");
  log.length = 0;
  game.setMode("build");
  game.setMode("build");
  check(log.join() === "pets build" && state.mode === "build", "lifecycle: a new mode is told once (only when it changes)");
  log.length = 0;
  game.emit("look:changed", {});
  game.close();
  check(log.join() === "heard,close together,close adventures,close pets,close island-look", "lifecycle: close: last opened first");
  log.length = 0;
  game.emit("look:changed", {});
  check(log.length === 0 && game.events.count() === 0 && game.openFeatures.length === 0, "lifecycle: a closed feature's listeners are gone");
  state.world.visiting = true;
  game.map = undefined;
  game.open();
  check(game.openFeatures.join() === "island-look,pets,together", "lifecycle: when() decides (no adventures when visiting)");
  game.open();
  check(game.openFeatures.join() === "island-look,pets,together", "lifecycle: opening again closes what was open first");
  game.close();
  {
    // (a feature can't change the game by writing to its own copy: it fails loudly; the shared state still works)
    const g3 = createGame(state, {}, memoryStorage());
    let wrote = null;
    g3.addFeature({ name: "writer", setup: (g) => { try { g.map = { id: "x" }; wrote = "no error"; } catch (problem) { wrote = "error"; } g.mode = "build"; } });
    check(wrote === "error" && g3.map === null && state.mode === "build", "lifecycle: a feature writing to the game fails loudly; shared state still set");
    state.mode = "play";
  }
  const quiet = console.error;
  console.error = () => {};
  log.length = 0;
  const g2 = createGame(state, {}, memoryStorage());
  g2.addFeature({ name: "broken", open: () => { throw new Error("x"); }, close: () => { throw new Error("y"); } });
  g2.addFeature(feature("fine"));
  g2.open();
  g2.close();
  console.error = quiet;
  check(log.join() === "open fine,close fine", "lifecycle: one feature going wrong doesn't stop the others");
}

// ----- Saving (T1.13) -----
{
  const said = [];
  const problems = [];
  const sent = [];
  const view = (changes) => {
    const v = { marks: [], changed: () => changes.length > 0, takeChanges: () => changes.splice(0), saved: (cx, cz) => v.marks.push("saved " + cx), unsaved: (cx, cz) => v.marks.push("unsaved " + cx), allChunks: () => [{ cx: 1, cz: 0, data: "new" }] };
    return v;
  };
  let answer = () => ({ ok: true, updated_at: "t" });
  const server = { saveChunk: async (id, cx) => (sent.push(id + ":" + cx), answer(cx)), addChunk: async (id, cx) => (sent.push("add " + id + ":" + cx), answer(cx)) };
  const heard = [];
  const game = { world: { id: "w1", chunks: [{ cx: 0, cz: 0, data: "a" }, { cx: 1, cz: 0, data: "old" }] }, shown: null, showingNewest: false, emit: (e) => heard.push(e) };
  const save = createSave(game, server, { status: (w) => said.push(w), problem: (w) => problems.push(w), friendly: (p) => p.message });
  check((await save.now()).clash === false && sent.length === 0, "save: nothing on screen or nothing changed: nothing sent");
  game.shown = view([{ cx: 1, cz: 0, data: "x" }, { cx: 2, cz: 0, data: "y", fresh: true }]);
  let r = await save.now();
  check(sent.join() === "w1:1,add w1:2" && game.shown.marks.join() === "saved 1,saved 2" && r.clash === false, "save: each changed piece sent (a new piece of land added)");
  check(said.join() === "Saving…,Saved" && heard.join() === "world:saved", "save: Saving… Saved, and the event world:saved");
  answer = () => ({ ok: false });
  game.shown = view([{ cx: 1, cz: 0 }]);
  r = await save.now();
  check(r.clash === true && r.shown === game.shown, "save: another device changed it: a clash (the newest is shown)");
  said.length = 0;
  heard.length = 0;
  answer = () => {
    throw new Error("Failed to fetch");
  };
  game.shown = view([{ cx: 1, cz: 0 }]);
  await save.now();
  check(said.join() === "Saving…,Not saved: trying again soon" && game.shown.marks.join() === "unsaved 1" && heard.length === 0, "save: can't reach the server: not saved, kept to try again");
  answer = () => {
    throw new Error("buy it first");
  };
  said.length = 0;
  game.shown = view([{ cx: 1, cz: 0 }]);
  await save.now();
  check(said.join() === "Saving…,Not saved" && /buy it first Undo it, or buy it/.test(problems.join()), "save: refused (a shop thing that isn't yours): says why, doesn't try again");
  said.length = 0;
  sent.length = 0;
  game.map = { id: "naturePreview", preview: true };
  game.shown = view([{ cx: 1, cz: 0 }]);
  await save.now();
  check(sent.length === 0 && said.join() === "Not saved (preview)" && !game.shown.changed(), "save: the Nature preview is never saved");
  game.map = null;
  save.keep();
  check(game.world.chunks.map((c) => c.cx + ":" + c.data).join() === "0:a,1:new", "save: leaving: the pieces on screen (with your changes) kept");
  game.world.chunks = [{ cx: 1, cz: 0, data: "server" }];
  game.showingNewest = true;
  save.keep();
  check(game.world.chunks[0].data === "server" && game.showingNewest === false, "save: leaving to show the newest from the server: this device's not kept (once)");
  save.soon();
  check(said[said.length - 1] === "Not saved yet…", "save: soon says Not saved yet…");
  await save.now(); // (and stops the timer)
  // (a clash, however the save started: the moment after a change too, not only save.now)
  const newest = [];
  answer = () => ({ ok: false });
  const save2 = createSave(game, server, { clash: async (id) => newest.push(id) });
  game.shown = view([{ cx: 1, cz: 0 }]);
  save2.soon();
  await new Promise((done) => setTimeout(done, 1400));
  check(newest.join() === "w1", "save: a clash shows the newest, also when the save started by itself a moment after a change");
  game.shown = view([{ cx: 1, cz: 0 }]);
  const was = game.shown;
  const save3 = createSave(game, { saveChunk: async () => ((game.shown = view([])), { ok: false }) }, { clash: async (id) => newest.push("again") });
  await save3.now();
  check(newest.length === 1 && was !== game.shown, "save: no newest shown if another world is on screen by then");
}

// ----- The maps (T2.1, T2.7, T2.9): which map, whose, as whom; going somewhere in order -----
{
  const state = { world: null, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null, showingNewest: false };
  const steps = [];
  const made = [];
  const list = [
    { id: "a", land: async (g) => (made.push("a:" + g.world.id), { of: "a" }), key: (g) => g.world.id, slot: "land" },
    { id: "b", land: async () => (made.push("b"), { of: "b" }), slot: "land" },
    { id: "c" },
  ];
  let clash = false;
  const app = {
    Server: { saveChunk: async () => ({ ok: !clash }), addChunk: async () => ({ ok: true }) },
    fade: (on) => steps.push("fade " + on),
    stop: () => steps.push("stop"),
    show: () => steps.push("show " + game.map.id + " " + game.session),
    busy: (w) => steps.push("say " + w),
    takeNewest: () => steps.push("newest"),
    newestSays: () => steps.push("newest said"),
  };
  const game = createGame(state, app, memoryStorage(), list);
  check(throws(() => createGame(state, app, memoryStorage(), [{ id: "x" }, { id: "x" }])) && throws(() => game.maps.get("nowhere")), "maps: two with one id, or an unknown one: an error");
  game.maps.enter("a", { world: { id: "w1", chunks: [] }, session: "own" });
  check(game.map.id === "a" && state.world.id === "w1" && game.session === "own" && game.canBuild === true, "maps: enter: the map, the world, yours (you can build)");
  game.maps.enter("c", { world: { id: "w2", chunks: [] }, session: "visiting", canBuild: false });
  check(game.session === "visiting" && game.canBuild === false, "maps: visiting: not yours, no building unless made a builder");
  game.maps.enter("a");
  check(game.session === "visiting" && state.world.id === "w2", "maps: enter with no world or session keeps them (in and out of a home)");
  const l1 = await game.maps.land();
  const l2 = await game.maps.land();
  check(l1 === l2 && made.join() === "a:w2", "maps: the land is made once while it's the same");
  game.maps.enter("b");
  await game.maps.land();
  game.maps.enter("a");
  await game.maps.land();
  check(made.join() === "a:w2,b,a:w2", "maps: maps sharing a slot make it again after the other (as worldLandNow did)");
  game.maps.enter("c");
  check((await game.maps.land()) === null, "maps: a map with no land (your home): none");
  state.shown = { changed: () => true, takeChanges: () => [{ cx: 0, cz: 0, data: {} }], saved: () => {}, unsaved: () => {}, allChunks: () => [] };
  state.world = { id: "w3", chunks: [] };
  game.maps.enter("c", { session: "own" });
  steps.length = 0;
  const went = await game.go("a", { world: { id: "w4", chunks: [] }, session: "preview", canBuild: true, say: "Off…", before: () => steps.push("before " + game.map.id) });
  check(went && steps.join() === "fade true,stop,before c,say Off…,show a preview,fade false", "go: darken, save, stop, the caller's step, the new map, say, show, light again (" + steps.join() + ")");
  check(game.opening === false && game.canBuild === true, "go: done: not opening any more");
  game.opening = true;
  check((await game.go("b")) === false, "go: one at a time (a second go while going: no)");
  game.opening = false;
  state.shown = { changed: () => true, takeChanges: () => [{ cx: 0, cz: 0, data: {} }], saved: () => {}, unsaved: () => {}, allChunks: () => [] };
  clash = true;
  steps.length = 0;
  await game.go("b", { fade: false });
  check(steps.join() === "stop,newest,show b preview,newest said", "go: a save that clashed: the newest taken before showing, said after; no second show (" + steps.join() + ")");
  state.shown = { changed: () => true, takeChanges: () => [{ cx: 0, cz: 0, data: {} }], saved: () => {}, unsaved: () => {}, allChunks: () => [] };
  steps.length = 0;
  await game.go("c", { fade: false, world: { id: "elsewhere", chunks: [] } });
  check(steps.join() === "stop,show c preview", "go: a clash on the way to another world: nothing taken or said (" + steps.join() + ")");
  state.shown = { changed: () => true, takeChanges: () => [{ cx: 0, cz: 0, data: {} }], saved: () => {}, unsaved: () => {}, allChunks: () => [] };
  app.takeNewest = () => (steps.push("newest failed"), false);
  const g2 = createGame(state, app, memoryStorage(), list);
  g2.maps.enter("c", { session: "own" });
  steps.length = 0;
  await g2.go("b", { fade: false });
  check(/^stop,newest failed,show [a-z]+ [a-z]+$/.test(steps.join()), "go: the newest couldn't be fetched: not said to be the newest (" + steps.join() + ")");
  clash = false;
  steps.length = 0;
  const put = await game.go("a", { fade: false, before: () => Promise.reject(new Error("no")), failed: async () => steps.push("failed, opening " + game.opening) });
  check(put === false && steps.join() === "stop,failed, opening true" && game.opening === false, "go: the caller's step failed: its failed() runs while still going (" + steps.join() + ")");
  app.takeNewest = () => (steps.push("newest"), true);
  const g3 = createGame(state, app, memoryStorage(), list);
  g3.maps.enter("c", { session: "own" });
  state.shown = { changed: () => true, takeChanges: () => [{ cx: 0, cz: 0, data: {} }], saved: () => {}, unsaved: () => {}, allChunks: () => [] };
  clash = true;
  steps.length = 0;
  await g3.go("a", { fade: false, before: () => Promise.reject(new Error("no")), failed: async () => steps.push("failed") });
  check(steps.join() === "stop,newest,failed,newest said", "go: a clash, then the trip failed: where you were again, and it says it's the newest (" + steps.join() + ")");
  clash = false;
  let failedGo = false;
  try {
    await game.go("c", { before: () => Promise.reject(new Error("no")) });
  } catch (problem) {
    failedGo = true;
  }
  check(failedGo && game.opening === false && game.map.id === "c", "go: if the caller's step fails: still where you were, not stuck opening");
}
// (the real maps: each has its rules doc, and the right land for each kind of world)
{
  const { MAPS } = await import("../../js/world/main.js");
  const { existsSync } = await import("node:fs");
  const ids = MAPS.map((m) => m.id).join();
  check(ids === "myLand,home,bigWorld,naturePreview,islandPreview,explorePreview", "maps: the six maps (" + ids + ")");
  const root = new URL("../../", import.meta.url);
  check(MAPS.every((m) => m.rules === null || existsSync(new URL(m.rules, root))), "maps: every map's rules doc is there");
  const byId = Object.fromEntries(MAPS.map((m) => [m.id, m]));
  check(byId.myLand.rules === "docs/SUNRISE_MY_LAND_GENERATION_RULES.md" && byId.bigWorld.rules === "docs/design/EXPLORE_WORLD_PRD.md" && byId.bigWorld.rules !== byId.myLand.rules, "maps: My Land and the big world keep their own rules (never mixed; the big world's: the Explore world's plan, decision 0007)");
  check(byId.myLand.saved && !byId.bigWorld.saved && byId.home.indoor && byId.bigWorld.big && byId.explorePreview.big && byId.naturePreview.preview && byId.islandPreview.preview && byId.explorePreview.preview && !byId.myLand.preview, "maps: what each map is (saved, indoors, big, a preview)");
  const g = (world, options) => ({ world, mapOptions: options || {} });
  const fresh = await byId.myLand.land(g({ id: "w-new", settings: {}, chunks: byId.myLand.starter() }));
  const made = await byId.myLand.land(g({ id: "w-isle", settings: { isle: { t: "meadow", v: null } }, chunks: [] }));
  const preview = await byId.islandPreview.land(g(byId.islandPreview.world(), { seed: 77 }));
  check(fresh.personal && !fresh.isle && made.isle && preview.isle && byId.home.land === undefined, "maps: a new world: the island the old way; an island-maker world and the island preview: the maker's plan; home: no land");
  check(byId.myLand.key(g({ id: "w1", settings: {} })) !== byId.myLand.key(g({ id: "w1", settings: { isle: { t: "meadow", v: 1 } } })), "maps: My Land's land is made again when the world changes how it's made");
}

// ----- A feature's part of the world's saved settings (T4.3) -----
{
  const state = { world: { id: "w1", settings: { theme: "autumn", avatar: { c: 1 } } }, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null, showingNewest: false };
  const saved = [];
  const game = createGame(state, { Server: { saveWorld: async (id, row) => saved.push(id + ":" + JSON.stringify(row.settings)) } }, memoryStorage(), []);
  game.addFeature({ name: "look", owns: ["theme", "time"] });
  game.addFeature({ name: "other" });
  const mine = game.settings.of("look");
  check(mine.get("theme") === "autumn" && mine.get("time") === undefined, "settings.of: reads its own keys");
  await mine.set("time", "night");
  check(state.world.settings.time === "night" && state.world.settings.avatar.c === 1 && saved.join() === 'w1:{"theme":"autumn","avatar":{"c":1},"time":"night"}', "settings.of: saves its key with the world, the others kept");
  check(throws(() => mine.get("avatar")) && throws(() => game.settings.of("other").get("theme")), "settings.of: a key it doesn't own is an error (two features never share one)");
  saved.length = 0;
  await mine.setMany({ theme: "snow", time: "day" });
  check(saved.length === 1 && state.world.settings.theme === "snow" && state.world.settings.time === "day" && state.world.settings.avatar.c === 1, "settings.of: setMany saves its keys together, in one save");
  let refused = false;
  try {
    await mine.setMany({ theme: "x", avatar: 1 });
  } catch (problem) {
    refused = true;
  }
  check(refused && state.world.settings.theme === "snow" && saved.length === 1, "settings.of: setMany with a key it doesn't own: nothing changed, nothing saved");
}
// ----- Picture quality and how far you see (T4.5) -----
{
  const phone = (q) => ({ matches: /max-width: 1023px/.test(q) || /pointer: coarse/.test(q) });
  const tablet = (q) => ({ matches: q === "(pointer: coarse)" });
  const computer = () => ({ matches: false });
  const store = memoryStorage();
  check(createDevice(store, phone).quality() === "low" && createDevice(store, tablet).quality() === "medium" && createDevice(store, computer).quality() === "high", "device: quality worked out: phones low, tablets medium, computers high");
  const d = createDevice(store, phone);
  d.set("quality", "high");
  check(d.quality() === "high" && d.distance() === 5, "device: quality as chosen; how far you see follows it");
  d.set("distance", "near");
  check(d.distance() === 4, "device: near: one piece less");
  d.set("distance", "far");
  d.set("quality", "low");
  check(d.distance() === 5 && (d.set("quality", "high"), d.distance()) === 7, "device: far: two more, never past 8");
}
// ----- Asking a feature that isn't there (game.ask) -----
{
  const state = { world: null, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null, showingNewest: false };
  const game = createGame(state, {}, memoryStorage(), []);
  game.addFeature({ name: "here", hello: () => "hi" });
  check(game.ask("here").hello() === "hi" && game.ask("gone").anything() === undefined && game.feature("gone") === null, "ask: a feature that's there answers; one left out of main.js is skipped, never an error");
}
// ----- The events catalogue: tracing (T6.7) -----
{
  const ev = createEvents();
  const logged = [];
  const log = console.log;
  console.log = (...a) => logged.push(a.join(" "));
  ev.on("owned:changed", () => {}, "coins");
  ev.emit("owned:changed", {});
  ev.trace = true;
  ev.emit("owned:changed", {});
  console.log = log;
  check(logged.length === 1 && /owned:changed/.test(logged[0]) && /1 heard it \(coins\)/.test(logged[0]), "events: tracing logs each event and who heard it, only when it's on");
  check(EVENTS.includes("owned:changed") && !EVENTS.includes("piece:changed"), "events: the catalogue: owned:changed in, piece:changed (never sent) out");
}
// ----- Asks are methods only (T6.8): every ask in World's code names a method of that feature -----
{
  const { FEATURES } = await import("../../js/world/main.js");
  const { readFileSync, readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const root = fileURLToPath(new URL("../../js/world/", import.meta.url));
  const byName = Object.fromEntries(FEATURES.map((f) => [f.name, f]));
  const files = (dir) => readdirSync(dir).flatMap((n) => (statSync(join(dir, n)).isDirectory() ? files(join(dir, n)) : n.endsWith(".js") ? [join(dir, n)] : []));
  const stand = { worldBuildFeature: "build", worldCoinsFeature: "coins", worldTogetherFeature: "together", worldHomeFeature: "home", worldThingsFeature: "things", worldModelsFeature: "model-maker", worldAdventuresFeature: "adventures" }; // (world-names.js's and world-things.js's helpers)
  const bad = [];
  let asks = 0;
  for (const f of files(root)) {
    const text = readFileSync(f, "utf8");
    const found = [...text.matchAll(/(?:ask|feature)\("([a-z-]+)"\)\.([A-Za-z]+)/g)].map((m) => [m[1], m[2]]).concat([...text.matchAll(new RegExp("(" + Object.keys(stand).join("|") + ")\\(\\)\\.([A-Za-z]+)", "g"))].map((m) => [stand[m[1]], m[2]]));
    // (an ask held in a name: const models = game.ask("model-maker"); … models.modelBuilt)
    for (const m of text.matchAll(/(?:const|let) ([A-Za-z]+) = (?:[a-z]+\.ask|feature)\("([a-z-]+)"\);/g)) for (const u of text.matchAll(new RegExp("\\b" + m[1] + "\\.([A-Za-z]+)", "g"))) found.push([m[2], u[1]]);
    for (const [name, key] of found) {
      asks++;
      const d = byName[name] && Object.getOwnPropertyDescriptor(byName[name], key);
      if (!d || typeof d.value !== "function") bad.push(f.split(/[\\/]js[\\/]world[\\/]/)[1] + ": " + name + "." + key + (d ? " (a value, not a method)" : " (no such method)"));
    }
  }
  check(asks > 30 && bad.length === 0, "asks: every ask names a method of that feature (" + asks + " asks" + (bad.length ? "; " + [...new Set(bad)].join("; ") : "") + ")");
}
// ----- Things earned by play (decision 0012): only a registry-marked id locked, till the server says you have it; the
// list read on its own, never touching the coins, the Shop or their locks -----
{
  const state = { owned: null };
  const said = [];
  const items = [{ id: "garden.wind_pump", earned: "garden", from: "the travelling merchant on your farm" }, { id: "bench" }, { id: "hat_gold" }];
  let earnedIds = [];
  let earnedFails = null;
  const server = { myCoins: async () => 40, myInventory: async () => ["hat_gold"], shopItems: async () => [{ id: "hat_gold", price: 30 }, { id: "armchair", price: 20 }], questBoard: async () => [], myEarned: async () => { if (earnedFails) throw earnedFails; return earnedIds; } };
  // (the coins slow, the list slower: once the marks are read (at once), an earned thing is locked, even before the list)
  let coinsGo = null;
  const coinsWait = new Promise((r) => (coinsGo = r));
  server.myCoins = async () => (await coinsWait, 40);
  const owned = createOwned(state, server, { emit: (n) => said.push(n), marks: async () => items });
  check(owned.earnedFrom("garden.wind_pump") === null, "earned: before the marks are read, nothing known (Build waits for earnedReady)");
  earnedFails = new Error("relation \"earned\" does not exist");
  const loading = owned.load();
  await owned.earnedReady;
  check(!owned.owns("garden.wind_pump") && owned.earnedFrom("garden.wind_pump") !== null, "earned: the marks read at once (the coins still loading): a marked thing locked, never free while the list loads");
  coinsGo();
  await loading;
  check(!owned.owns("garden.wind_pump") && owned.owns("bench") && owned.owns("hat_gold") && !owned.owns("armchair") && state.owned.coins === 40 && owned.problem === null, "earned: before its update (no table), a marked thing locked; a free one, a bought Shop thing and the coins as they were");
  check(JSON.stringify(owned.earnedFrom("garden.wind_pump")) === JSON.stringify({ feature: "garden", words: "the travelling merchant on your farm" }) && owned.earnedFrom("bench") === null && said.includes("owned:changed"), "earned: where it comes from; the core says owned:changed");
  earnedFails = null;
  earnedIds = ["garden.wind_pump"];
  said.length = 0;
  check((await owned.refreshEarned()) && owned.owns("garden.wind_pump") && said.includes("owned:changed"), "earned: given (the list read again): yours, owned:changed said");
  check(!(await owned.refreshEarned()), "earned: read again, unchanged: nothing said");
  earnedFails = new Error("network down");
  check(!(await owned.refreshEarned()) && owned.owns("garden.wind_pump") && owned.earnedProblem && owned.problem === null && owned.owns("hat_gold"), "earned: the list failing to load keeps the last list; the coins' and the Shop's problem untouched");
  earnedFails = null;
  earnedIds = [];
  await owned.refreshEarned();
  check(!owned.owns("garden.wind_pump"), "earned: not had: locked");
}
// (every registry entry marked earned says where, and its feature answers whereToEarn; no Shop row is an earned thing)
{
  const reg = JSON.parse(fs.readFileSync(new URL("../../assets/world/registry.json", import.meta.url), "utf8")).items;
  const marked = reg.filter((i) => i.earned || i.from);
  const shopSql = fs.readFileSync(new URL("../../supabase/setup.sql", import.meta.url), "utf8");
  const bad = marked.filter((i) => !i.earned || !i.from || !fs.existsSync(new URL("../../js/world/features/" + i.earned + "/index.js", import.meta.url)) || !/whereToEarn/.test(fs.readFileSync(new URL("../../js/world/features/" + i.earned + "/index.js", import.meta.url), "utf8")) || shopSql.includes("('" + i.id + "', "));
  check(bad.length === 0, "earned: every marked registry entry has its feature and words, its feature a whereToEarn, none in the Shop (" + bad.map((i) => i.id).join(", ") + ")");
}
console.log("World core: " + passed + " checks passed" + (failed ? ", " + failed + " FAILED" : ""));
process.exit(failed ? 1 : 0);
