// Sunrise World's feature: the farm (docs/design/GARDEN_FARM_PRD.md, stages 2a to 3a; decision 0011). Each person has
// one farm, played in the farm screen (farm.js and panels.js: a window of plain buttons), opened from the Garden button
// on your home island (your first island), and shown in 3D there (on a friend's home island: their farm, read with
// farm_look (nothing logged), drawn on their field; the Garden button opens their farm in the window): the farm's field (`garden.farm_field`, an island
// thing marked `ref: "f"`) with each plot's crop drawn by its stage (draw.js), unbought plots under straw. The server
// decides everything (update 38); this holds the one farm state while you're on your home island (the tables from
// farmRows, the farm from farmMine (which makes nothing) or farmGet, and every call's answer), shared by the window
// and the 3D, and gives the screen a context (the farm's calls, the state, saying things, icons, the server's clock),
// never World's `game`, so Sunrise's main menu can open the same screen later (stage 3). World's 3D pauses while the
// window is open. The field is put down for you by the cottage (ensureField; land/farm-field.js says where), and put
// back if it's gone. Build asks it `isFarmBed(entry)` (the field can't be deleted or copied).
import * as G from "./grow.js";
import { openFarm, closeFarm } from "./farm.js";
import { drawGarden } from "./draw.js";

const FIELD_ID = "garden.farm_field";
const STRAW = "garden.plot_cover";
const MOUND = "garden.plant_mound";
const SPROUT = "garden.plant_sprout";
// (each crop's 3D model, ripe; young and growing are it smaller)
const MODELS = {
  "veg.radish": "garden.crop_radish",
  "veg.potato": "garden.crop_potato",
  "veg.cress": "garden.crop_cress",
  "veg.carrot": "garden.crop_carrots",
  "flower.sunflower": "garden.crop_sunflower",
  "veg.spring_onion": "garden.crop_spring_onion",
  "veg.cabbage": "garden.crop_cabbage",
  "veg.lettuce": "garden.crop_lettuce",
  "veg.pumpkin": "garden.crop_pumpkin",
  "fruit.tomato": "garden.crop_tomato_tripod",
  "fruit.strawberry": "garden.crop_strawberry",
  "flower.tulip": "garden.plant_tulip",
};
const SIZE = { young: 0.55, growing: 0.8 };

let game = null;
let home; // (your first island's id: the farm's home; undefined: not known)
let farm = null; // (your farm's state while you're on your home island, or while the window's open anywhere: { rows, data, offset, ready, problem })
let friend = null; // (a friend's farm while you're on their home island (stage 3a): { id, world, name, rows, data, offset, ready, timer })
let island = 0; // (each island opening's number: an answer from an older one is dropped)
let opening = 0; // (each window opening's number)
let sprites = null; // (the farm's pictures: assets/world/sunrise/farm_sprites.json, and where its sheet is)
let three = null; // (the 3D while it's drawn: { drawn, timer, field, at (its foot's key), base (its foot when drawn), still (seconds since it moved), ticks, list, sig, setting })
let placing = null; // (the field being put down: a Promise, never failing)

const app = () => game.app;
const server = () => app().Server;
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));
// (update 38 not on the server yet: its functions or tables aren't there)
const missing = (problem) => /schema cache|does not exist|PGRST20[0-9]|42P01|42883/i.test(String((problem && (problem.message || problem.code)) || problem));

// Your home island: the first of your own islands (looked up each time an island opens: a new sign-in, a new island)
async function findHome() {
  try {
    const list = await server().myWorlds();
    home = list && list.length ? list[0].id : null;
  } catch (problem) {
    // (couldn't ask (no connection…): what was known stays; not known yet: asked again when an island opens)
  }
  if (game) game.redraw();
}
const onHome = (g) => g.session === "own" && Boolean(g.world) && g.world.id === home && !(g.map && g.map.indoor);
// (the Garden button: on your home island, in play, outdoors)
const atHome = (g) => onHome(g) && g.mode !== "build";
// (a friend's home island, their farm read: its field shows their plants; the Garden button opens their farm)
const onFriendFarm = (g) => g.session === "visiting" && Boolean(friend && friend.ready && g.world && g.world.id === friend.world) && !(g.map && g.map.indoor);
// (the farm the 3D draws: always the island owner's (yours at home, a friend's on theirs), never yours on their field)
const shownFarm = () => (!game ? null : onHome(game) ? farm : onFriendFarm(game) ? friend : null);

// (a server's refusal in its own words; anything else (no connection…) as Sunrise words it everywhere)
const words = (problem) => (app().friendlyError ? app().friendlyError(problem) : String((problem && problem.message) || problem));

// A call to the farm's server: its answer becomes the farm state, drawn in 3D too
async function call(name, ...args) {
  const mine = farm;
  const answer = await server()[name](...args);
  if (farm !== mine || !farm) return answer;
  // (answers can arrive out of order (a reload and an action at once): an older one never replaces a newer one)
  if (answer && answer.plots && (!farm.data || Date.parse(answer.now) >= Date.parse(farm.data.now))) {
    farm.offset = G.clockFrom(Date.parse(answer.now), Date.now());
    farm.data = answer;
    draw3D();
    // (a tended crop wiggles happily)
    if (name === "farmAct" && args[1] === "tend" && three && onHome(game)) for (const d of answer.done || []) three.drawn.wiggle("p" + d.plot);
  }
  return answer;
}

// The farm's pictures (tools/blender/farm_sprites.py): a crop's picture by its stage, from one sheet made from the
// crops' 3D models (seed: the mound; sprout: the sprout; young, growing and ripe: the crop's own, CSS draws it smaller)
// (each with this module's version in its address, as every Sunrise file: sw.js keeps a saved copy of a file for good,
// so a new sheet needs a new address (without one, an old sheet stayed after an update, and the field fell back to its
// plain look))
const VERSION = new URL(import.meta.url).search;
async function loadSprites() {
  if (sprites || !game.parts) return;
  try {
    const base = game.parts.assetsBase + "sunrise/";
    const map = await (await fetch(base + "farm_sprites.json" + VERSION)).json();
    sprites = Object.assign({ url: base + "farm_sprites.png" + VERSION, base }, map, { rows: Math.ceil(Object.keys(map.cells).length / map.cols) });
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

// ----- The field in 3D -----
// (the farm's field: the first island thing that's the field and marked; any other is an ordinary thing)
function fieldEntry() {
  const shown = game && game.shown;
  return (shown && (shown.entries || []).find((e) => e.a === FIELD_ID && e.ref === "f")) || null;
}
// (a plot's place on the field: its spot (grow.js), as a share of the field's size, turned and sized with it)
function placeOn(f, plot) {
  const s = G.spotOf(plot);
  const lx = (s.x / (G.FIELD.width / 2)) * f.hx;
  const lz = (s.z / (G.FIELD.depth / 2)) * f.hz;
  return { x: f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), y: f.y0 + (f.y1 - f.y0) * (G.FIELD.soil / G.FIELD.height), z: f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r) };
}
const footKey = (f) => [f.x, f.z, f.r, f.hx, f.hz, f.y0].map((v) => Math.round(v * 1000)).join();
// Each plot drawn: its crop's model by stage (seed: the mound; sprout: the sprout; young and growing: the crop smaller;
// ripe: the crop), every one in full (no stand-ins: a ripe crop is never drawn as a sprout); straw on unbought plots
function draw3D() {
  const fm = shownFarm();
  if (!three || !fm || !fm.ready || !game || !game.shown || !game.shown.footOf) return;
  const e = fieldEntry();
  three.field = e;
  three.still = null;
  if (!e) {
    three.at = null;
    three.base = null;
    three.sig = "";
    three.drawn.set([]);
    return;
  }
  const f = game.shown.footOf(e);
  three.at = footKey(f);
  const now = Date.now() + fm.offset;
  const list = [];
  for (let n = 0; n < 24; n++) {
    const at = placeOn(f, n);
    const row = fm.data.plots.find((p) => p.plot === n);
    if (!row) {
      list.push(Object.assign({ id: "s" + n, model: STRAW, turn: f.r, size: 1 }, at));
      continue;
    }
    const crop = row.crop && fm.rows.crops.find((c) => c.id === row.crop);
    if (!crop) continue;
    const stage = G.stageAt(Object.assign({}, row, { started: Date.parse(row.started) }), crop, now);
    const model = stage === "seed" ? MOUND : stage === "sprout" ? SPROUT : MODELS[crop.id] || SPROUT;
    list.push(Object.assign({ id: "p" + n, model, turn: f.r + ((n * 2.399) % (Math.PI * 2)), size: SIZE[stage] || 1, stage }, at));
  }
  // (drawn again only if something changed: a stage moved on, a plot was planted, the field moved; not every minute)
  const sig = three.at + "|" + list.map((p) => p.id + ":" + p.model + ":" + p.size).join();
  three.list = list;
  if (sig === three.sig) return;
  three.sig = sig;
  three.base = f;
  three.setting = three.drawn.set(list); // (its models loaded, then drawn: the tests wait for it)
}
async function start3D() {
  if (three || !game.shown || !(onHome(game) || onFriendFarm(game))) return;
  const me = island;
  const assets = await game.app.module("render/assets.js");
  if (me !== island || three || !game.shown) return;
  three = { drawn: drawGarden(game.shown, assets, { full: 250000, light: 0 }), timer: 0, field: null, at: null, base: null, still: null, ticks: 0, list: [], sig: "" };
  // (stages move on by the clock: looked at every 10 seconds, from the state (no server call); drawn again only when
  // one has)
  three.timer = setInterval(draw3D, 10000);
  draw3D();
}
function stop3D() {
  if (!three) return;
  clearInterval(three.timer);
  three.drawn.remove();
  three = null;
}
// ----- The field put down for you (land/farm-field.js: where) -----
// (your island as land/farm-field.js asks for it, in tiles: each tile's kind and the ground's height at its middle,
// each thing's footprint (shown.footOf: the scene's metres), the cottage and the stretch in front of its door.
// Animals and pets walk away: never in the way; a person put down (Adventures) stands there: in the way)
function islandOf(shown) {
  const half = shown.half;
  const things = [];
  for (const e of shown.entries) {
    if (/^(animal|pet)\./.test(e.a)) continue;
    const f = shown.footOf(e);
    things.push({ a: e.a, e, foot: { x: f.x + half, z: f.z + half, hx: f.hx, hz: f.hz, r: f.r } });
  }
  const c = shown.entries.find((e) => e.a === "sunrise.cottage");
  const cf = c && shown.footOf(c);
  const r = (c && c.r) || 0;
  const out = cf ? cf.hz + 1.2 : 0;
  return {
    kindAt: (i, j) => {
      const t = shown.tileAt(i, j);
      return t ? t.kind : null;
    },
    heightAt: (i, j) => shown.groundAt(i + 0.5 - half, j + 0.5 - half),
    things,
    home: c ? { x: c.x, z: c.z, r } : { x: shown.size / 2, z: shown.size / 2, r: 0 },
    door: cf ? { x: cf.x + half + Math.sin(r) * out, z: cf.z + half + Math.cos(r) * out, hx: 1.6, hz: 1.4, r } : null,
    size: { w: G.FIELD.width, d: G.FIELD.depth },
  };
}
// (is your field on the island anywhere? The view shows only the pieces round you on a big island (it drops far ones
// from `entries`, keeping what's on them): so the pieces as saved or changed are asked too, loaded or not)
const isField = (o) => o.a === FIELD_ID && o.ref === "f";
function fieldAnywhere(shown) {
  if (fieldEntry()) return true;
  return Boolean(shown.allChunks && shown.allChunks().some((c) => c.data && Array.isArray(c.data.objects) && c.data.objects.some(isField)));
}
// (the island round the cottage all shown, as far as the field could go (24 m: two pieces each way): what's on a piece
// that isn't shown can't be seen, so nothing's put down till it is)
function aroundHomeShown(shown, c) {
  const ci = Math.floor(Math.floor(c.x) / 16);
  const cj = Math.floor(Math.floor(c.z) / 16);
  for (let dj = -2; dj <= 2; dj++)
    for (let di = -2; di <= 2; di++) {
      const [pi, pj] = [ci + di, cj + dj];
      if (shown.land && shown.land.inside && !shown.land.inside(pi, pj)) continue;
      if (!shown.tileAt(pi * 16 + 8, pj * 16 + 8)) return false;
    }
  return true;
}
// Your farm's field, when you have a farm and your home island hasn't one (a new farm; or it's gone): put down by the
// cottage, the island's own trees, rocks and flowers in its way moving aside (as Build's example garden moves them),
// saved with the island. In play only, never while you build. No room anywhere: the farm window says so. The search
// (land/farm-field.js) a few milliseconds a frame
function ensureField() {
  if (placing) return placing;
  // (never fails: a model that won't load is tried again next time; an older search ending never clears a newer one)
  const p = placeField()
    .catch(() => null)
    .finally(() => placing === p && (placing = null));
  placing = p;
  return p;
}
async function placeField() {
  if (!farm || !farm.ready || !game || !game.shown || !game.shown.footOf || !onHome(game) || game.mode === "build") return;
  const me = island;
  const shown = game.shown;
  const still = () => me === island && game.shown === shown && onHome(game) && game.mode !== "build" && farm && farm.ready;
  // (only one field is the farm's: any other marked one (two devices at once…) loses its mark)
  const marked = (shown.entries || []).filter(isField);
  if (marked.length > 1) {
    for (const e of marked.slice(1)) shown.change(e, { ref: null });
    shown.finishChange();
    game.save.soon();
  }
  if (fieldAnywhere(shown)) return void (farm.noRoom = false);
  const c = shown.entries.find((e) => e.a === "sunrise.cottage");
  if (!c || !aroundHomeShown(shown, c)) return; // (asked again next time: back from Build, the island opened again)
  const [{ findFieldSpot, fits }] = await Promise.all([import("../../land/farm-field.js"), shown.ensure(FIELD_ID)]);
  if (!still() || fieldAnywhere(shown)) return;
  const spot = await findFieldSpot(islandOf(shown));
  if (!still() || fieldAnywhere(shown)) return;
  // (the island may have changed while it looked: that place checked again as it is now)
  const now = islandOf(shown);
  const aside = spot && fits(now, spot.x, spot.z, spot.r);
  farm.noRoom = !aside;
  if (!aside) return;
  const moved = [];
  let put = false;
  shown.hold(true);
  try {
    for (const t of aside) if (shown.remove(t.e)) moved.push(t.e);
    put = shown.add({ a: FIELD_ID, x: spot.x, z: spot.z, r: spot.r, w: G.FIELD.depth, ref: "f" });
    if (!put) for (const e of moved) shown.add(e); // (that piece of land is full: everything as it was)
  } finally {
    shown.hold(false);
    shown.finishChange();
  }
  farm.noRoom = !put;
  if (!put) return;
  game.save.soon();
  // (standing where it went: onto the path in front of your door, as Build's example garden moves you)
  const you = game.me && game.me.spot && game.me.spot();
  const f = shown.footOf(fieldEntry());
  if (you && f) {
    const dx = you.x - f.x;
    const dz = you.z - f.z;
    if (Math.abs(dx * Math.cos(f.r) - dz * Math.sin(f.r)) < f.hx + 0.4 && Math.abs(dx * Math.sin(f.r) + dz * Math.cos(f.r)) < f.hz + 0.4)
      game.me.goTo(...shown.toScene(c.x + Math.sin(c.r) * 3.2, c.z + Math.cos(c.r) * 3.2), c.r);
  }
  draw3D();
}

// Build asks: is this island thing the farm's field? (the field, marked, and the first such: so no other thing can
// be made undeletable by a mark)
function isFarmBed(e) {
  return Boolean(e && e.a === FIELD_ID && e.ref === "f" && e === fieldEntry());
}

// (update 39 not on the server yet: said kindly, as the farm itself is before update 38)
function notYet(problem) {
  if (missing(problem)) throw Object.assign(new Error("Friends' farms aren't ready on the server yet. Please try again later."), { notReady: true });
  throw problem;
}
// (a friend's farm read in the window: their field in 3D too, when it's their island you're on; an older answer never
// replaces a newer one)
function seen(id, a) {
  if (friend && friend.id === id && a && a.plots && Date.parse(a.now) >= Date.parse(friend.data.now)) {
    friend.data = a;
    friend.offset = G.clockFrom(Date.parse(a.now), Date.now());
    draw3D();
  }
  return a;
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
    // (friends (update 39, stage 3a): straight to the server, never through call(): a friend's farm is never taken for
    // yours; helping gives you XP, so your level and XP are taken from its answer)
    friends: () => server().farmFriends().catch(notYet),
    visitFarm: async (id) => seen(id, await server().farmVisit(id)),
    help: async (id, plots) => {
      const a = seen(id, await server().farmHelp(id, plots, request()));
      if (a && a.me && farm && farm.data && farm.data.farm) Object.assign(farm.data.farm, { level: a.me.level, xp: a.me.xp });
      // (a helped crop wiggles happily on their field in 3D, when you're there)
      if (friend && friend.id === id && three && onFriendFarm(game)) for (const d of a.done || []) three.drawn.wiggle("p" + d.plot);
      return a;
    },
    log: () => server().farmLog().catch(notYet),
    thank: (id) => server().farmThank(id, request()),
    words,
    icon: (name) => app().iconElement(name),
    paint,
    // (the slanted field (stage 2c): its picture, and each picture's metres across and foot point; the camera is grow.js's
    // FIELD_VIEW, so the field still works with none of this (plain soil diamonds))
    field: () => ({
      picture: sprites && sprites.field ? sprites.base + sprites.field.file + VERSION : null,
      metres: (sprites && sprites.metres) || null,
      feet: (sprites && sprites.feet) || null,
      sprites: Boolean(sprites),
    }),
    askYesNo: (question, details) => app().askYesNo(question, details),
    closed: () => {
      // (the window's gone; the farm stays, drawn in 3D)
      opening++;
      if (game && game.shown && game.shown.pause) game.shown.pause(false);
    },
  };
}

// The Garden button: the farm screen (your farm read again, made the first time; update 38 not there: said kindly)
async function openScreen() {
  const there = game && onFriendFarm(game) ? friend : null; // (on a friend's island: their farm opens in the window)
  const me = ++opening;
  const was = farm && farm.ready ? farm : null;
  if (!was) farm = { rows: null, data: null, offset: 0, ready: false, problem: null };
  const mine = farm;
  const ctx = context();
  if (game.shown && game.shown.pause) game.shown.pause(true);
  openFarm(ctx);
  try {
    const [rows, data] = await Promise.all([was ? was.rows : server().farmRows(), server().farmGet(), loadSprites()]);
    if (me !== opening || farm !== mine) return;
    farm.rows = rows;
    if (!farm.data || Date.parse(data.now) >= Date.parse(farm.data.now)) {
      farm.data = data;
      farm.offset = G.clockFrom(Date.parse(data.now), Date.now());
    }
    farm.ready = true;
    farm.problem = null;
  } catch (problem) {
    if (me !== opening || farm !== mine) return;
    if (!farm.ready) farm.problem = missing(problem) ? "The farm isn't ready on the server yet. Please try again later." : words(problem);
  }
  // (on a friend's island: straight to their farm (the window says it's loading till then), never yours with its tools
  // first)
  if (farm.ready && there) {
    if (me === opening && farm === mine && ctx.visit) await ctx.visit(there.id);
    return;
  }
  openFarm(ctx);
  if (farm.ready) {
    await start3D();
    await ensureField();
    draw3D();
    if (me === opening && farm === mine) openFarm(ctx); // (no room for the field: said)
  }
}

// On your home island: your farm, if you have one (farmMine makes nothing); none, or update 38 not there: nothing
async function openIsland() {
  const me = ++island;
  await findHome();
  if (me !== island || !game.shown) return;
  if (!onHome(game)) return openFriendIsland(me);
  try {
    const [rows, data] = await Promise.all([server().farmRows(), server().farmMine(), loadSprites()]);
    if (me !== island || !data) return;
    // (the farm window may have opened meanwhile, with its own state: that one's kept (it's newer, and its calls go on))
    if (!farm) farm = { rows, data, offset: G.clockFrom(Date.parse(data.now), Date.now()), ready: true, problem: null };
  } catch (problem) {
    return; // (no farm here yet, or the server hasn't update 38's farm_mine: nothing drawn, nothing said)
  }
  if (!farm || !farm.ready) return; // (the window's state, still loading: it draws the 3D when it's ready)
  await start3D();
  await ensureField(); // (gone since: put back)
}

// On a friend's island: their farm, if this is their home island (the one with their farm's field): read only to draw
// (farm_look: no visit logged; opening the window is a visit). Not their home island, no field, not friends, their
// island closed, update 39 not there: nothing
async function openFriendIsland(me) {
  const g = game;
  const owner = g.world && g.world.owner;
  if (g.session !== "visiting" || !owner || !g.shown || !fieldAnywhere(g.shown)) return;
  try {
    const [rows, data] = await Promise.all([server().farmRows(), server().farmLook(owner), loadSprites()]);
    if (me !== island || !data || !data.friend || data.friend.home !== g.world.id) return;
    friend = { id: owner, world: g.world.id, name: data.friend.name, rows, data, offset: G.clockFrom(Date.parse(data.now), Date.now()), ready: true, timer: 0 };
  } catch (problem) {
    return;
  }
  // (read again every 2 minutes while you're there: what they plant or harvest meanwhile shows)
  const them = friend;
  them.timer = setInterval(() => {
    if (friend !== them) return clearInterval(them.timer);
    server().farmLook(them.id).then((a) => seen(them.id, a), () => null);
  }, 120000);
  await start3D();
  draw3D();
  if (game) game.redraw(); // (the Garden button comes)
}

export default {
  name: "garden",
  maps: ["myLand"],
  setup(gm) {
    game = gm;
    // (its spoken name is the word it shows: a voice-control user says "Garden" (WCAG 2.5.3))
    gm.ui.playButton({ id: "worldGarden", label: "Garden", title: "Garden: the farm here", ariaLabel: "Garden", className: "worldAction", icon: "sprout", run: () => openScreen(), order: 25, when: (g) => atHome(g) || (onFriendFarm(g) && g.mode !== "build") });
  },
  open(gm) {
    game = gm;
    openIsland();
  },
  mode(gm, mode) {
    // (back to play from Build: room made for the field, it's put down now)
    if (mode !== "build" && farm) ensureField();
  },
  tick(gm, dt) {
    if (!three) return;
    three.drawn.tick(dt);
    // (the field moved (Build's drag, Undo, the ground raised under it), or went: the plants follow it. One thing
    // compared a frame: cheap)
    const e = three.field;
    three.ticks = (three.ticks + 1) % 30;
    // (no field drawn: every half a second, has one come (put down, or Undo brought it back)?)
    if (!e) return void (!three.ticks && fieldEntry() && draw3D());
    if (!three.ticks && !(game.shown.entries || []).includes(e)) return draw3D();
    if (!game.shown.footOf) return;
    const f = game.shown.footOf(e);
    const key = footKey(f);
    if (key !== three.at) {
      three.at = key;
      three.still = 0;
      // (dragged or turned, its size the same: the plants drawn as they are, moved and turned with it (no new layers each
      // frame); worked out again properly once it's been still a moment)
      const b = three.base;
      if (b && Math.abs(b.hx - f.hx) < 1e-6 && Math.abs(b.hz - f.hz) < 1e-6) {
        const t = f.r - b.r;
        three.drawn.shift({ r: t, x: f.x - (b.x * Math.cos(t) + b.z * Math.sin(t)), y: f.y0 - b.y0, z: f.z - (-b.x * Math.sin(t) + b.z * Math.cos(t)) });
      } else draw3D();
    } else if (three.still !== null && (three.still += dt) >= 0.25) draw3D(); // (still a quarter of a second: drawn properly)
  },
  close() {
    // (leaving the island or World: the farm screen closes; the 3D goes)
    if (farm) closeFarm();
    island++;
    opening++;
    stop3D();
    farm = null;
    if (friend) clearInterval(friend.timer);
    friend = null;
    placing = null; // (a search still going finds the island gone and stops)
  },
  isFarmBed,
  // (what the tests ask of it)
  get state() {
    return farm;
  },
  get friend() {
    return friend;
  },
  get home() {
    return home;
  },
  get drawn() {
    return three;
  },
  ensureField,
};
