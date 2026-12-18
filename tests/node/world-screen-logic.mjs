// Node checks of Sunrise World's screen (core/screen.js: decision 0005): where
// you were, taking the newest after a save clash (and its fallbacks), stopping
// with features left out, and a device without 3D. The page is a tiny stand-in
// (no browser); showing in 3D is the World tests'.
//   node tests/node/world-screen-logic.mjs

// (a stand-in page: the elements the screen touches)
const elements = new Map();
const element = (id) => {
  if (!elements.has(id)) elements.set(id, { id, hidden: false, textContent: "", title: "", style: { setProperty() {} }, classList: { toggle() {}, add() {}, remove() {} }, setAttribute() {}, append() {}, appendChild() {}, querySelector: () => element(id + ":span") });
  return elements.get(id);
};
globalThis.document = /** @type {any} */ ({ getElementById: (id) => element(id), createElement: () => element("new:" + Math.random()), querySelector: () => null, addEventListener() {} });
globalThis.window = /** @type {any} */ ({ matchMedia: () => ({ matches: false }) });
globalThis.location = /** @type {any} */ ({ href: "http://localhost/hello.html" });

const { createGame } = await import("../../js/world/core/game.js");

let failed = 0;
let passed = 0;
const check = (ok, name) => (ok ? passed++ : (failed++, console.error("FAIL " + name)));
const memoryStorage = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const newState = () => ({ world: null, shown: null, me: null, parts: null, mode: "play", builder: null, opening: false, owned: null, showingNewest: false });
const maps = [{ id: "myLand" }, { id: "home", indoor: true }];
const page = { iconElement: () => element("icon"), nameOf: () => "Sam" }; // (what the screen's page step uses)

// ----- Where you were: kept on this device, read back -----
{
  const said = [];
  let chunksOnServer = [];
  const state = newState();
  const app = { ...page, Server: { worldChunks: async () => chunksOnServer }, say: (w) => said.push(w), friendlyError: (p) => p.message, has3D: () => true };
  const game = createGame(state, app, memoryStorage(), maps);
  game.maps.enter("myLand", { world: { id: "w1", chunks: [], settings: {}, room: 16 }, session: "own" });
  state.shown = { camera: () => ({ x: 1, y: 2, z: 3 }), changed: () => false, allChunks: () => [], stop() {} };
  state.me = { spot: () => ({ x: 4, z: 5, face: 1 }), stop() {} };
  game.screen.keepPlace();
  check(game.screen.place().spot.x === 4 && game.screen.place().x === 1, "screen: where you were (your spot and the camera) kept, and read back");
  check(game.screen.wasInside("w1") === false && game.screen.wasInside("w1", true) === 16, "screen: out on your island, in the living room's place");
  game.maps.enter("home");
  state.world.room = 18;
  game.screen.keepPlace();
  check(game.screen.wasInside("w1") === true && game.screen.wasInside("w1", true) === 18 && game.screen.place().spot.x === 4, "screen: inside your home, in the study: each place its own");

  // ----- Taking the newest (a save clashed) -----
  chunksOnServer = [{ cx: 0, cz: 0 }];
  check((await game.screen.takeNewest()) === true && game.map.id === "myLand", "screen: the newest has no home: back out on the island, never an empty screen");
  game.maps.enter("home");
  state.world.room = 18;
  chunksOnServer = [{ cx: 16, cz: 16 }];
  await game.screen.takeNewest();
  check(game.map.id === "home" && state.world.room === 16, "screen: the room you were in has gone: the living room");
  app.Server.worldChunks = async () => {
    throw new Error("offline");
  };
  check((await game.screen.takeNewest()) === false && /Not saved: offline/.test(said.join()), "screen: the newest couldn't be fetched: says so, and says it didn't get it");
}

// ----- A visitor's newest goes through the visitor's word filter -----
{
  const state = newState();
  const app = { ...page, Server: { worldChunks: async () => [{ cx: 1, cz: 0, words: "rude" }] }, say() {}, has3D: () => true };
  const game = createGame(state, app, memoryStorage(), maps);
  game.addFeature({ name: "together", cleanForVisitor: async (chunks) => ({ chunks: chunks.map((c) => Object.assign({}, c, { words: "****" })) }) });
  game.maps.enter("myLand", { world: { id: "w2", chunks: [], settings: {} }, session: "visiting", canBuild: true });
  await game.screen.takeNewest();
  check(state.world.chunks[0].words === "****", "screen: a visitor's newest pieces through the word filter");
}

// ----- Stopping with features left out; a device without 3D -----
{
  const said = [];
  const state = newState();
  const app = { ...page, say: (w) => said.push(w), has3D: () => false, ready: async () => {} };
  const game = createGame(state, app, memoryStorage(), maps);
  game.maps.enter("myLand", { world: { id: "w3", chunks: [], settings: {} }, session: "own" });
  let stopped = 0;
  state.shown = { camera: () => ({}), changed: () => false, allChunks: () => [], stop: () => stopped++ };
  state.me = { spot: () => ({ x: 0, z: 0, face: 0 }), stop: () => stopped++ };
  let threw = false;
  try {
    game.screen.stop();
  } catch (problem) {
    threw = true;
  }
  check(!threw && stopped === 2 && state.shown === null && state.me === null, "screen: stopping with no features at all (Build, Things… left out): no error, the view and you stopped");
  await game.screen.show();
  check(/can't show 3D worlds/.test(said.join()) && state.shown === null, "screen: a device without 3D: it says so, nothing shown");
}

// ----- The mode changes: the screen redraws (each feature's redraw, then every button's when) -----
{
  const state = newState();
  const app = { ...page, Server: {}, say() {}, friendlyError: (p) => p.message, has3D: () => true };
  const game = createGame(state, app, memoryStorage(), maps);
  let redrawn = 0;
  game.addFeature({ name: "stand-in", redraw: () => redrawn++ });
  game.ui.playButton({ label: "Only in play", when: (g) => g.mode === "play" });
  game.ui.playButton({ label: "Always" });
  const holder = { append() {} };
  game.ui.fill("play", holder, game);
  const [onlyPlay, always] = game.ui.all("play");
  const before = onlyPlay.el.hidden;
  game.setMode("build");
  check(!before && onlyPlay.el.hidden && !always.el.hidden && redrawn === 1, "redraw: Build mode hides a play-only button and runs each feature's redraw (setMode → redraw → ui.refresh)");
  game.setMode("build");
  check(redrawn === 1, "redraw: the same mode again redraws nothing");
  game.setMode("play");
  check(!onlyPlay.el.hidden && redrawn === 2, "redraw: back to play shows it again");
}
console.log("World screen logic: " + passed + " checks passed" + (failed ? ", " + failed + " FAILED" : ""));
process.exit(failed ? 1 : 0);
