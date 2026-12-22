// Sunrise World's feature: the farm (docs/design/GARDEN_FARM_PRD.md, stage 2a; decision 0011). Each person has one
// farm, played in the farm screen (farm.js and panels.js: a window of plain buttons), opened from the Garden button on
// your home island (your first island). The server decides everything (update 38); this holds the one farm state (the
// tables from farmRows, the farm from farmGet and every call's answer) and gives the screen a context (the farm's
// calls, the state, saying things, icons, the server's clock), never World's `game`, so Sunrise's main menu can open
// the same screen later (stage 3). World's 3D pauses while the farm is open. (The field in 3D, draw.js, is stage 2b.)
// Build and coins don't ask it anything now.
import * as G from "./grow.js";
import { openFarm, closeFarm } from "./farm.js";

let game = null;
let home; // (your first island's id: the farm's home; undefined: not looked for yet)
let farm = null; // (the one farm state while the screen's open: { rows, data, offset, ready, problem })
let opening = 0; // (each opening's number: an answer from an older one is dropped)
let sprites = null; // (the farm's pictures: assets/world/sunrise/farm_sprites.json, and where its sheet is)

const app = () => game.app;
const server = () => app().Server;
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));
// (update 38 not on the server yet: its functions or tables aren't there)
const missing = (problem) => /schema cache|does not exist|PGRST20[0-9]|42P01|42883/i.test(String((problem && (problem.message || problem.code)) || problem));

// Your home island: the first of your islands (the farm's field will be there in 3D, stage 2b)
async function findHome() {
  if (home) return;
  try {
    const list = await server().myWorlds();
    home = list && list.length ? list[0].id : null;
  } catch (problem) {
    home = undefined; // (not known: asked again when an island opens)
    return;
  }
  if (game) game.redraw();
}
// (the Garden button: on your home island, in play, outdoors)
const atHome = (g) => g.session === "own" && g.mode !== "build" && !(g.map && g.map.indoor) && Boolean(g.world) && g.world.id === home;

// (a server's refusal in its own words; anything else (no connection…) as Sunrise words it everywhere)
const words = (problem) => (app().friendlyError ? app().friendlyError(problem) : String((problem && problem.message) || problem));

// A call to the farm's server: its answer becomes the farm state
async function call(name, ...args) {
  const mine = farm;
  const answer = await server()[name](...args);
  if (farm !== mine || !farm) return answer;
  // (answers can arrive out of order (a reload and an action at once): an older one never replaces a newer one)
  if (answer && answer.plots && (!farm.data || Date.parse(answer.now) >= Date.parse(farm.data.now))) {
    farm.offset = G.clockFrom(Date.parse(answer.now), Date.now());
    farm.data = answer;
  }
  return answer;
}

// The farm's pictures (tools/blender/farm_sprites.py): a crop's picture by its stage, from one sheet made from the
// crops' 3D models (seed: the mound; sprout: the sprout; young, growing and ripe: the crop's own, CSS draws it smaller)
async function loadSprites() {
  if (sprites || !game.parts) return;
  try {
    const base = game.parts.assetsBase + "sunrise/";
    const map = await (await fetch(base + "farm_sprites.json")).json();
    sprites = Object.assign({ url: base + "farm_sprites.png" }, map, { rows: Math.ceil(Object.keys(map.cells).length / map.cols) });
  } catch (problem) {
    sprites = null; // (no pictures: the coloured rounds stay)
  }
}
function paint(el, crop, stage) {
  const name = stage === "seed" ? "mound" : stage === "sprout" ? "sprout" : crop;
  const at = sprites && sprites.cells[name];
  if (at === undefined || at === null) return;
  const col = at % sprites.cols;
  const row = Math.floor(at / sprites.cols);
  el.classList.add("sprite");
  el.style.backgroundImage = "url(" + JSON.stringify(sprites.url) + ")";
  el.style.backgroundSize = sprites.cols * 100 + "% " + sprites.rows * 100 + "%";
  el.style.backgroundPosition = (sprites.cols > 1 ? (col / (sprites.cols - 1)) * 100 : 0) + "% " + (sprites.rows > 1 ? (row / (sprites.rows - 1)) * 100 : 0) + "%";
  el.dataset.sprite = name;
}

// The screen's context: everything it needs, nothing of World's
function context() {
  return {
    G,
    state: () => farm,
    now: () => Date.now() + (farm ? farm.offset : 0),
    act: (plots, what, crop) => call("farmAct", plots, what, crop || null, request()),
    buy: (crop, n) => call("farmBuy", crop, n, request()),
    sell: (items) => call("farmSell", items, request()),
    buyPlot: () => call("farmBuyPlot", request()),
    exchange: async (n) => {
      const a = await call("farmExchange", n, request());
      if (a && typeof a.coins === "number" && game && game.owned) {
        game.owned.setCoins(a.coins);
        game.emit("owned:changed", {});
      }
      return a;
    },
    claim: (what) => call("farmClaim", what, request()),
    reload: () => call("farmGet"),
    words,
    icon: (name) => app().iconElement(name),
    paint,
    askYesNo: (question, details) => app().askYesNo(question, details),
    closed: () => {
      opening++;
      farm = null;
      if (game && game.shown && game.shown.pause) game.shown.pause(false);
    },
  };
}

// The Garden button: the farm screen (loading, then your farm; update 38 not on the server: said kindly)
async function openScreen() {
  const me = ++opening;
  farm = { rows: null, data: null, offset: 0, ready: false, problem: null };
  const ctx = context();
  if (game.shown && game.shown.pause) game.shown.pause(true);
  openFarm(ctx);
  try {
    const [rows, data] = await Promise.all([server().farmRows(), server().farmGet(), loadSprites()]);
    if (me !== opening || !farm) return;
    farm.rows = rows;
    farm.data = data;
    farm.offset = G.clockFrom(Date.parse(data.now), Date.now());
    farm.ready = true;
  } catch (problem) {
    if (me !== opening || !farm) return;
    farm.problem = missing(problem) ? "The farm isn't ready on the server yet. Please try again later." : words(problem);
  }
  openFarm(ctx);
}

export default {
  name: "garden",
  maps: ["myLand"],
  setup(gm) {
    game = gm;
    // (its spoken name is the word it shows: a voice-control user says "Garden" (WCAG 2.5.3))
    gm.ui.playButton({ id: "worldGarden", label: "Garden", title: "Garden: your farm", ariaLabel: "Garden", className: "worldAction", icon: "sprout", run: () => openScreen(), order: 25, when: atHome });
  },
  open(gm) {
    game = gm;
    findHome();
  },
  close() {
    // (leaving the island or World: the farm screen closes; World's 3D goes on)
    if (farm) closeFarm();
    opening++;
    farm = null;
  },
  // (what the tests ask of it)
  get state() {
    return farm;
  },
  get home() {
    return home;
  },
};
