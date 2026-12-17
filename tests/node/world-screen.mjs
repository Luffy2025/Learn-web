// World's screen: the side and play buttons and the ⋮ menu, in 12 situations,
// the same as when stage 1 proved them identical to the old screen (T1.10, T1.11).
// It runs world.js's worldScreenSlots with stand-ins for what the entries call,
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
const source = readFileSync(resolve(WORLD, "world.js"), "utf8").replace(/\r\n/g, "\n");
const start = source.indexOf("function worldScreenSlots() {");
if (start < 0) throw new Error("worldScreenSlots not found in world.js");
const slotsFn = source.slice(start, source.indexOf("\n}\n", start) + 3);

// (what the entries may call: each one records its name)
const names = ["openWorld", "worldGoBench", "worldAddGarden", "worldIsleReport", "worldGoIsleTry", "worldGoExploreTry", "worldPickFriendWorld", "worldOpenVisitors", "worldOpenIslandLook", "worldRemoveRoom", "worldToggleFollow", "worldPickQuality", "worldPickPreset", "worldPickDistance", "worldShowStats", "worldCredits", "worldLeaveBuild", "worldEnterBuild", "worldGoHome", "worldGoBig", "worldOpenMap", "worldPickLook", "worldOpenCoins", "worldTakePhoto", "worldPickGesture", "worldUseThing"];
function run(situation) {
  const calls = [];
  const env = {};
  for (const n of names) env[n] = (...a) => calls.push(n + "(" + a.join(",") + ")");
  const store = new Map(Object.entries(situation.store || {}));
  env.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, v) };
  env.worldNow = situation.now;
  env.worldMode = "play";
  env.worldUseNow = null;
  env.worldQuality = () => situation.quality || "high";
  env.worldCanGarden = () => Boolean(situation.garden);
  env.worldIslePlan = () => situation.isle || null;
  env.worldPresetName = () => "B, warm storybook";
  env.worldNewIsleSeed = () => 42;
  const ui = createUI();
  const game = { ui };
  new Function(...Object.keys(env), "worldGame", slotsFn + "; worldScreenSlots();")(...Object.values(env), game);
  const menu = ui.menu(game).map((m) => {
    calls.length = 0;
    m.action();
    return m.icon + " | " + m.label + " | " + calls.join(" ");
  });
  const buttons = [...ui.entries("side"), ...ui.entries("play")].map((e) => [e.id, e.className, e.title, e.ariaLabel || e.label, Boolean(e.hidden), e.label, e.icon || null].join(" | "));
  return { menu, buttons };
}
const own = { id: "w1", visiting: false, canBuild: true, settings: {} };
const situations = {
  "your island": { now: own },
  "your island, example garden possible, low quality, camera off, far, speed on": { now: own, garden: true, quality: "low", store: { "sunrise-world-follow": "off", "sunrise-world-distance": "far", "sunrise-world-stats": "on" } },
  "your island, autumn theme": { now: { ...own, settings: { theme: "autumn" } } },
  "visiting a friend": { now: { ...own, visiting: true, canBuild: false } },
  "visiting as a builder, in a bedroom": { now: { ...own, visiting: true, canBuild: true, inside: true, room: 17 } },
  "visiting, in a bedroom (not a builder)": { now: { ...own, visiting: true, canBuild: false, inside: true, room: 17 } },
  "at home (the first room)": { now: { ...own, inside: true, room: 16 } },
  "at home, a study": { now: { ...own, inside: true, room: 18 } },
  "the big world": { now: { ...own, shared: true, visiting: true } },
  "the Nature preview": { now: { ...own, bench: true, visiting: true } },
  "the island preview": { now: { ...own, isleTry: { seed: 5 }, visiting: true }, isle: { plan: 1 } },
  "the Explore preview": { now: { ...own, exploreTry: true, visiting: true } },
};
const now = { buttons: run(situations["your island"]).buttons, menus: {} };
for (const [name, s] of Object.entries(situations)) now.menus[name] = run(s).menu;

if (process.argv.includes("--update")) {
  writeFileSync(KEPT, JSON.stringify(now, null, 1) + "\n");
  console.log("World screen: kept as it is now (world-screen.json)");
  process.exit(0);
}
const kept = JSON.parse(readFileSync(KEPT, "utf8"));
const bad = [];
if (JSON.stringify(kept.buttons) !== JSON.stringify(now.buttons)) bad.push("the side and play buttons:\n    was " + kept.buttons.join("\n        ") + "\n    now " + now.buttons.join("\n        "));
for (const name of Object.keys(situations))
  if (JSON.stringify(kept.menus[name]) !== JSON.stringify(now.menus[name])) bad.push("the ⋮ menu, " + name + ":\n    was " + (kept.menus[name] || []).join("\n        ") + "\n    now " + now.menus[name].join("\n        "));
if (bad.length) {
  console.error("World's screen changed (tests/node/world-screen.mjs):\n  " + bad.join("\n  "));
  process.exit(1);
}
console.log("World screen: " + now.buttons.length + " buttons and the ⋮ menu in " + Object.keys(situations).length + " situations the same");
