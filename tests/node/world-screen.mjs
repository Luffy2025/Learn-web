// World's screen: the side and play buttons and the ⋮ menu, in 14 situations,
// the same as when stage 1 proved them identical to the old screen (T1.10, T1.11).
// It runs world.js's worldScreenSlots and every feature's setup (main.js) with
// stand-ins for what the entries call,
// and compares each button (id, classes, title, aria-label, hidden, words, icon,
// order) and each menu item (icon, words, what it calls) with world-screen.json.
// A change on purpose: node tests/node/world-screen.mjs --update, and say so.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const WORLD = resolve(HERE, "../../js/world");
const KEPT = resolve(HERE, "world-screen.json");
const { createUI } = await import(pathToFileURL(resolve(WORLD, "core/ui.js")).href);
const { createChoices } = await import(pathToFileURL(resolve(WORLD, "core/choices.js")).href);
// (the features put their own buttons and menu items in: main.js's list; their setup may listen for keys)
if (!globalThis.document) globalThis.document = /** @type {any} */ ({ addEventListener: () => {}, getElementById: () => null, querySelector: () => null });
const { FEATURES } = await import(pathToFileURL(resolve(WORLD, "main.js")).href);
const source = readFileSync(resolve(WORLD, "world.js"), "utf8").replace(/\r\n/g, "\n");
const start = source.indexOf("function worldScreenSlots() {");
if (start < 0) throw new Error("worldScreenSlots not found in world.js");
const slotsFn = source.slice(start, source.indexOf("\n}\n", start) + 3);

// (what the entries may call: each one records its name)
const names = ["openWorld", "worldGoBench", "worldAddGarden", "worldIsleReport", "worldGoIsleTry", "worldGoExploreTry", "worldPickFriendWorld", "worldOpenVisitors", "worldOpenIslandLook", "worldRemoveRoom", "worldToggleFollow", "worldPickQuality", "worldPickPreset", "worldPickDistance", "worldShowStats", "worldCredits", "worldLeaveBuild", "worldEnterBuild", "worldGoHome", "worldGoBig", "worldOpenMap", "worldPickLook", "worldOpenCoins", "worldTakePhoto", "worldPickGesture", "worldUseThing"];
// (the maps' own settings, as in js/world/maps/: what the screen asks about)
const MAPS = { myLand: {}, home: { indoor: true }, bigWorld: { big: true, readOnly: true }, naturePreview: { preview: true }, islandPreview: { preview: true }, explorePreview: { preview: true, big: true, readOnly: true } };
function run(situation) {
  const calls = [];
  const env = {};
  for (const n of names) env[n] = (...a) => calls.push(n + "(" + a.join(",") + ")");
  const store = new Map(Object.entries(situation.store || {}));
  env.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) };
  const map = Object.assign({ id: situation.map }, MAPS[situation.map]);
  env.worldNow = situation.world;
  env.worldMap = () => map;
  env.worldAt = (id) => map.id === id;
  env.worldVisiting = () => situation.session !== "own";
  env.worldMode = "play";
  env.worldQuality = () => situation.quality || "high";
  env.worldCanGarden = () => Boolean(situation.garden);
  env.worldIslePlan = () => situation.isle || null;
  env.worldPresetName = () => "B, warm storybook";
  env.worldNewIsleSeed = () => 42;
  const ui = createUI();
  const device = { get: (k) => env.localStorage.getItem({ preset: "sunrise-world-preset", follow: "sunrise-world-follow", distance: "sunrise-world-distance", stats: "sunrise-world-stats" }[k]), quality: () => env.worldQuality() };
  const game = { ui, map, session: situation.session, world: situation.world, device, shown: situation.isle && !MAPS[situation.map].indoor ? { land: { isle: situation.isle } } : null, maps: { keptLand: () => (situation.isle ? { isle: situation.isle } : null) }, canBuild: situation.canBuild !== undefined ? situation.canBuild : situation.session === "own" };
  new Function(...Object.keys(env), "worldGame", slotsFn + "; worldScreenSlots();")(...Object.values(env), game);
  // (the core's own items: recorded as the core's)
  const cui = Object.assign(Object.create(ui), { menuItem: (e) => ui.menuItem(Object.assign({}, e, { run: () => calls.push("(core)") })) });
  createChoices(Object.assign(Object.create(game), { ui: cui }));
  // (a feature's own entries: what they do is the feature's, so they're recorded by its name)
  for (const f of FEATURES) {
    if (!f.setup) continue;
    // (and which of its functions: so a swapped or wrong action shows)
    const what = (run) => (run ? run.name || String(run).replace(/\s+/g, " ").slice(0, 80) : "nothing");
    const mine = (e) => Object.assign({}, e, { run: () => calls.push("(" + f.name + ": " + what(e.run) + ")") });
    const fui = Object.assign(Object.create(ui), { menuItem: (e) => ui.menuItem(mine(e)), sideButton: (e) => ui.sideButton(mine(e)), playButton: (e) => ui.playButton(mine(e)) });
    f.setup(Object.assign(Object.create(game), { ui: fui, on: () => () => {}, events: { on: () => () => {} }, app: {}, mode: "play" }));
  }
  const menu = ui.menu(game).map((m) => {
    calls.length = 0;
    m.action();
    return m.icon + " | " + m.label + " | " + calls.join(" ");
  });
  const buttons = [...ui.all("side"), ...ui.all("play")].map((e) => [e.id, e.className, e.title, e.ariaLabel || e.label, Boolean(e.hidden), e.label, e.icon || null].join(" | "));
  // (which buttons show, as the core's redraw shows them: in play, and in Build; the coins loaded)
  const shows = (mode) => [...ui.all("side"), ...ui.all("play")].filter((e) => (e.when ? e.when(Object.assign(Object.create(game), { mode, coinData: { coins: 0 } })) : !e.hidden)).map((e) => e.id).join(",");
  return { menu, buttons, showing: { play: shows("play"), build: shows("build") } };
}
const own = { id: "w1", settings: {} };
const situations = {
  "your island": { world: own, map: "myLand", session: "own" },
  "your island, example garden possible, low quality, camera off, far, speed on": { world: own, map: "myLand", session: "own", garden: true, quality: "low", store: { "sunrise-world-follow": "off", "sunrise-world-distance": "far", "sunrise-world-stats": "on" } },
  "your island, autumn theme": { world: { ...own, settings: { theme: "autumn" } }, map: "myLand", session: "own" },
  "your island, made by the island maker": { world: { ...own, settings: { isle: { t: "meadow", v: 1 } } }, map: "myLand", session: "own", isle: { plan: 1 } },
  "visiting a friend": { world: own, map: "myLand", session: "visiting", canBuild: false },
  "visiting as a builder": { world: own, map: "myLand", session: "visiting", canBuild: true },
  "visiting as a builder, in a bedroom": { world: { ...own, room: 17 }, map: "home", session: "visiting", canBuild: true },
  "visiting, in a bedroom (not a builder)": { world: { ...own, room: 17 }, map: "home", session: "visiting", canBuild: false },
  "at home (the first room)": { world: { ...own, room: 16 }, map: "home", session: "own" },
  "at home, a study": { world: { ...own, room: 18 }, map: "home", session: "own" },
  "the big world": { world: { id: "big", settings: {} }, map: "bigWorld", session: "visiting", canBuild: false },
  "the Nature preview": { world: { id: "bench", settings: { theme: "preset_b" } }, map: "naturePreview", session: "preview", canBuild: true },
  "the island preview": { world: { id: "isle-try", settings: { theme: "preset_b" } }, map: "islandPreview", session: "preview", canBuild: true, isle: { plan: 1 } },
  "the Explore preview": { world: { id: "explore-try", settings: { theme: "preset_b" } }, map: "explorePreview", session: "preview", canBuild: false, isle: { plan: 2 } },
};
const now = { buttons: run(situations["your island"]).buttons, menus: {}, showing: {} };
for (const [name, s] of Object.entries(situations)) {
  const r = run(s);
  now.menus[name] = r.menu;
  now.showing[name] = r.showing;
}

if (process.argv.includes("--update")) {
  writeFileSync(KEPT, JSON.stringify(now, null, 1) + "\n");
  console.log("World screen: kept as it is now (world-screen.json)");
  process.exit(0);
}
const kept = JSON.parse(readFileSync(KEPT, "utf8"));
const bad = [];
if (JSON.stringify(kept.buttons) !== JSON.stringify(now.buttons)) bad.push("the side and play buttons:\n    was " + kept.buttons.join("\n        ") + "\n    now " + now.buttons.join("\n        "));
for (const name of Object.keys(situations))
  if (JSON.stringify((kept.showing || {})[name]) !== JSON.stringify(now.showing[name])) bad.push("the buttons showing, " + name + ":\n    was " + JSON.stringify((kept.showing || {})[name]) + "\n    now " + JSON.stringify(now.showing[name]));
for (const name of Object.keys(situations))
  if (JSON.stringify(kept.menus[name]) !== JSON.stringify(now.menus[name])) bad.push("the ⋮ menu, " + name + ":\n    was " + (kept.menus[name] || []).join("\n        ") + "\n    now " + now.menus[name].join("\n        "));
if (bad.length) {
  console.error("World's screen changed (tests/node/world-screen.mjs):\n  " + bad.join("\n  "));
  process.exit(1);
}
console.log("World screen: " + now.buttons.length + " buttons and the ⋮ menu in " + Object.keys(situations).length + " situations the same");
