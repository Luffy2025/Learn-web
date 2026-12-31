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
// back if it's gone. Build asks it `isFarmBed(entry)` (the field can't be deleted or copied). Stage H: by your field the
// hotbar is your seeds, planted with a tap on the 3D field (plant3d.js).
import * as G from "./grow.js";
import { closeFarm, sayInFarm } from "./farm.js";
import { createFarm } from "./context.js";
import { drawGarden, MOUND as UNDER } from "./draw.js";
import { makePlanting } from "./plant3d.js";
import { makeBigBed, bedModels } from "./bigbed.js";
import { makeRanch, mergeTemplates, paddockModels } from "./ranch.js";

const FIELD_ID = "garden.farm_field";
const STRAW = "garden.plot_cover";
const MOUND = "garden.plant_mound";
const SPROUT = "garden.plant_sprout";
// (each crop's 3D model, ripe; young and growing are it smaller)
const MODELS = {
  "veg.radish": "garden.crop_radish",
  "veg.potato": "garden.crop_potato",
  "veg.cress": "garden.crop_cress",
  "veg.carrot": "garden.farm_carrots", // (the farm rework, stage 3a1: the farm's own; Lantern Cove keeps crop_carrots)
  "flower.sunflower": "garden.crop_sunflower",
  "veg.spring_onion": "garden.crop_spring_onion",
  "veg.cabbage": "garden.farm_cabbage", // (the farm rework: the farm's own; Lantern Cove keeps crop_cabbage)
  "veg.lettuce": "garden.farm_lettuce", // (stage 3a1: the farm's own; Lantern Cove keeps crop_lettuce)
  "veg.pumpkin": "garden.crop_pumpkin",
  "fruit.tomato": "garden.farm_tomato_tripod", // (the farm rework: the farm's own; Lantern Cove keeps crop_tomato_tripod)
  "fruit.strawberry": "garden.crop_strawberry",
  "flower.tulip": "garden.plant_tulip",
  // (stage 4b: grades 2 and 3, made without a mound: the shared one goes under them (draw.js))
  "veg.corn": "garden.crop_corn",
  "flower.rose": "garden.crop_roses",
  "fruit.watermelon": "garden.crop_watermelon",
  "veg.squash": "garden.crop_squash",
  "veg.onion": "garden.crop_onion",
  "fruit.blueberry": "garden.crop_blueberries",
  "veg.beans": "garden.crop_beans",
  "veg.peas": "garden.crop_peas",
  "fruit.grape": "garden.crop_grapes",
  "veg.garlic": "garden.crop_garlic",
  "flower.lily": "garden.crop_lilies",
  "fruit.melon": "garden.crop_melon",
  "veg.sugar_cane": "garden.crop_sugar_cane",
  "veg.pepper": "garden.crop_peppers",
  "fruit.raspberry": "garden.crop_raspberries",
  "veg.cucumber": "garden.crop_cucumber",
  "veg.wheat": "garden.crop_wheat",
  "veg.sweet_potato": "garden.crop_sweet_potato",
  // (stage 4d: the precious crops)
  "fruit.dusk_melon": "garden.crop_dusk_melon",
  "flower.glass_rose": "garden.crop_glass_roses",
  "fruit.wishing_berry": "garden.crop_wishing_berries",
  // (stage S2: the special plants (grapes above); S3's three with their models)
  "flower.honey_bush": "garden.crop_honey_bush",
  "flower.marigold": "garden.crop_marigolds",
  "flower.clover": "garden.crop_clover",
  "fruit.lantern_tree": "garden.crop_lantern_tree",
  "veg.grass": "garden.crop_grass", // (stage 5a1: grass for the animals)
  "veg.long_grass": "garden.crop_long_grass", // (stage 5b1: long grass, a week's)
  "fruit.guard_berry": "garden.crop_guard_berry", // (stage P: guard berries)
  // (stage 5d: grade 4's crops)
  "veg.rice": "garden.crop_rice",
  "flower.cotton": "garden.crop_cotton",
  "fruit.pineapple": "garden.crop_pineapple",
  "fruit.avocado": "garden.crop_avocado",
  "veg.eggplant": "garden.crop_eggplant",
  "flower.lavender": "garden.crop_lavender",
  "veg.leek": "garden.crop_leeks",
  "veg.asparagus": "garden.crop_asparagus",
  // (stage 6b2: the travel crops, their pictures in the second sheet)
  "veg.sea_kale": "garden.crop_sea_kale",
  "fruit.cloudberry": "garden.crop_cloudberries",
  "flower.bluebell": "garden.crop_bluebells",
  "fruit.cape_gooseberry": "garden.crop_cape_gooseberry",
  "veg.wasabi": "garden.crop_wasabi",
  "flower.flax": "garden.crop_flax",
  "fruit.passion_fruit": "garden.crop_passion_fruit",
  "fruit.prickly_pear": "garden.crop_prickly_pear",
  "fruit.travel_berry": "garden.crop_travel_berry", // (stage 6t: travel berries, their picture in the second sheet)
  // (stage 6d: grade 5's crops (update 72), their pictures in the second sheet)
  "veg.ginger": "garden.crop_ginger",
  "fruit.peach": "garden.crop_peaches",
  "fruit.pomegranate": "garden.crop_pomegranate",
  "fruit.fig": "garden.crop_figs",
  "fruit.kiwi": "garden.crop_kiwi",
  "fruit.cherry": "garden.crop_cherries",
  "flower.orchid": "garden.crop_orchids",
  "veg.taro": "garden.crop_taro",
  "fruit.mango": "garden.crop_mango",
  "fruit.coconut": "garden.crop_coconut", // (stage 7d: grade 6's)
  "flower.peony": "garden.crop_peonies",
  "fruit.papaya": "garden.crop_papaya",
  "fruit.macadamia": "garden.crop_macadamia",
  "fruit.lychee": "garden.crop_lychee",
  "veg.tea": "garden.crop_tea",
  "veg.bamboo": "garden.crop_bamboo",
  "veg.artichoke": "garden.crop_artichoke",
  "flower.lotus": "garden.crop_lotus",
  "veg.coffee": "garden.crop_coffee", // (stage 7e: grade 7's)
  "veg.vanilla": "garden.crop_vanilla",
  "veg.ginseng": "garden.crop_ginseng",
  "veg.yam": "garden.crop_yam",
  "fruit.cocoa": "garden.crop_cocoa",
  "flower.cherry_blossom": "garden.crop_cherry_blossom",
  "flower.saffron": "garden.crop_saffron",
  "fruit.starfruit": "garden.crop_starfruit",
  "fruit.olive": "garden.crop_olives",
  "flower.moonflower": "garden.crop_moonflowers",
  "fruit.mandarin": "garden.crop_mandarins", // (stage 7c1: Lunar New Year's crops)
  "flower.plum_blossom": "garden.crop_plum_blossom",
  "fruit.dragon_fruit": "garden.crop_dragon_fruit", // (stage 7c2a: the premium side's plants)
  "flower.moon_cake_blossom": "garden.crop_moon_cake_blossom",
  "fruit.pomelo": "garden.crop_pomelos", // (stage 7g2: Mid-Autumn's two)
  "flower.osmanthus": "garden.crop_osmanthus",
  "fruit.moonlit_pomelo": "garden.crop_moonlit_pomelo", // (stage 7g3: its premium side's)
  "flower.moon_palace_osmanthus": "garden.crop_moon_palace_osmanthus",
};
// (a plant that crops again, between its crops (stage 4b; the product owner's "Vine stays, grapes regrow"): the plant
// alone, full size, until its next crop is ripe)
const BETWEEN = { "fruit.grape": "garden.crop_grapes_vine", "fruit.wishing_berry": "garden.crop_wishing_berries_vine", "flower.honey_bush": "garden.crop_honey_bush_bare", "flower.marigold": "garden.crop_marigolds_bare", "flower.clover": "garden.crop_clover_bare", "fruit.lantern_tree": "garden.crop_lantern_tree_bare", "veg.grass": "garden.crop_grass_cut", "veg.long_grass": "garden.crop_long_grass_cut", "fruit.guard_berry": "garden.crop_guard_berry_bare" };
// (the crops made without their own mound: stage 4b's and later (their rows' stage); draw.js puts the shared mound under them)
// (the farm rework, stage 3a1: and the farm's own copies of Lantern Cove's crops, made without a mound (PRD R9: every plant
// on the shared soft mound))
const MOUND_TOO = new Set(["veg.cabbage", "fruit.tomato", "veg.carrot", "veg.lettuce"]);
const onMound = (crop) => crop.special === "plant" || crop.special === "guard" || Number.parseInt(String(crop.stage), 10) >= 4 || MOUND_TOO.has(crop.id); // (stage S2: special plants too; stage P: guard berries)
const SIZE = { young: 0.55, growing: 0.8 };
// (the farm rework, stage 3a1: each growing stage's own look (PRD R9; the product owner's choice): young its leafy plant
// (`<ripe model>_leafy`), growing its buds or flowers (`_bloom`), never the ripe produce's colour; the crops listed have
// them, the rest are their ripe model smaller as before)
export const STAGED = new Set(["veg.radish", "veg.potato", "veg.cress", "veg.carrot", "flower.sunflower", "veg.spring_onion", "veg.cabbage", "veg.pumpkin", "veg.lettuce", "fruit.tomato", "fruit.strawberry", "flower.tulip", "veg.corn", "flower.rose", "fruit.watermelon", "veg.squash", "veg.onion", "fruit.blueberry", "veg.beans", "veg.peas", "veg.garlic", "flower.lily", "fruit.melon", "veg.sugar_cane", "veg.pepper", "fruit.raspberry", "veg.cucumber", "veg.wheat", "veg.sweet_potato", "veg.rice", "flower.cotton", "fruit.pineapple", "fruit.avocado", "veg.eggplant", "flower.lavender", "veg.leek", "veg.asparagus", "veg.ginger", "fruit.peach", "fruit.pomegranate", "fruit.fig", "fruit.kiwi", "fruit.cherry", "flower.orchid", "veg.taro", "fruit.mango", "fruit.coconut", "flower.peony", "fruit.papaya", "fruit.macadamia", "fruit.lychee", "veg.tea", "veg.bamboo", "veg.artichoke", "flower.lotus", "veg.coffee", "veg.vanilla", "veg.ginseng", "veg.yam", "fruit.cocoa", "flower.cherry_blossom", "flower.saffron", "fruit.starfruit", "fruit.olive", "flower.moonflower", "fruit.grape", "flower.honey_bush", "flower.marigold", "flower.clover", "fruit.lantern_tree", "fruit.dusk_melon", "flower.glass_rose", "fruit.wishing_berry", "fruit.guard_berry", "fruit.mandarin", "flower.plum_blossom", "fruit.dragon_fruit", "flower.moon_cake_blossom", "fruit.pomelo", "flower.osmanthus", "fruit.moonlit_pomelo", "flower.moon_palace_osmanthus", "veg.sea_kale", "fruit.cloudberry", "flower.bluebell", "fruit.cape_gooseberry", "veg.wasabi", "flower.flax", "fruit.passion_fruit", "fruit.prickly_pear", "fruit.travel_berry"]); // (stage 3a1: grade 1; 3a2: grade 2 (not the grapes: a special plant, 3e); 3b: grades 3 and 4; 3c: grade 5; 3d: grades 6 and 7; 3e1: the special, precious and guard plants; 3e2: the event plants; 3e3: the travel crops)
const stageModel = (crop, stage) => (STAGED.has(crop.id) && MODELS[crop.id] && (stage === "young" ? MODELS[crop.id] + "_leafy" : stage === "growing" ? MODELS[crop.id] + "_bloom" : null)) || null;
// (a growing crop's weeds and bugs (the product owner: "weed should have a small weed, bugs should have a small bug on
// it"), where the farm window draws them (grow.js WEED_AT, BUG_AT): weeds on the soil about its foot, bugs on the plant
// (draw.js finds its surface there))
// (stage 4a: each better soil's colour in 3D, as the window's tint)
const SOIL_COLOURS = [null, "#a8482a", "#2a1a12", "#eeb830", "#4892e8", "#9c54de"];
const WEED = "garden.farm_weed";
const BUG = "garden.farm_bug";

let game = null;
let home; // (your first island's id: the farm's home; undefined: not known)
const RETRY_AFTER_MS = [2000, 5000, 15000, 30000, 60000]; // (an island's farm read that failed: tried again after these, about two minutes in all)
let retryTimer = 0;
let w = null; // (the farm window's own part (context.js): your farm's state (w.farm: on your home island, or while the window's open), its calls, its pictures)
let friend = null; // (a friend's farm while you're on their home island (stage 3a): { id, world, name, rows, data, offset, ready, timer })
let island = 0; // (each island opening's number: an answer from an older one is dropped)
let three = null; // (the 3D while it's drawn: { drawn, timer, field, at (its foot's key), base (its foot when drawn), still (seconds since it moved), ticks, list, sig, setting })
let placing = null; // (the field being put down: a Promise, never failing)
let planting = null; // (stage H: planting from the hotbar (plant3d.js))
let bed = null; // (stage 4e: the big bed in 3D (bigbed.js))
let ranch = null; // (stage 5a1: the paddock and its animals in 3D (ranch.js))
let sayTimer = 0; // (the big bed's words in World's line: cleared after a moment)
let windowShown = null; // (the farm window World opened: { again } (drawn again when the big bed's room is known))
const calm = () => document.documentElement.classList.contains("calmMotion") || Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
let windowOpen = false; // (the farm window's open from World (the Garden button, the hotbar))
let early = null; // (the island's farm, read while the island itself still loads: { owner (a friend's; null: yours), base, at, answer (a Promise) }; used once)
let closedAt = -Infinity; // (when an island last closed: a planting may still be on its way to the server just after)
const EARLY_FOR = 120000; // (an early read older than this isn't used)

const app = () => game.app;
const server = () => app().Server;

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
const shownFarm = () => (!game ? null : onHome(game) ? w.farm : onFriendFarm(game) ? friend : null);

// ----- World's hooks into the farm window (context.js) -----
// (Sunrise's services the window needs, World's own; the pictures from World's assets)
const services = () => Object.assign({}, game.app, { assetsBase: game.parts ? game.parts.assetsBase : early && early.base });
const hooks = {
  // (your farm's answer: drawn in 3D; a tended crop wiggles happily)
  answered(name, args, answer) {
    draw3D();
    if (planting) planting.answered();
    // (stage 4e: a harvest of the big bed: its moment (the pile); the big bed just bought: put down beside the field)
    if (bed && name === "farmAct" && args[1] === "harvest") bed.harvested(answer);
    if (bed && name === "farmBuyBigBed") bed.ensure();
    // (stage 5a1: the paddock just bought: put down beside the field; any change to the ranch: drawn again)
    if (ranch && name === "farmBuyPaddock") ranch.ensure();
    if (ranch && /^farm(BuyAnimal|NameAnimal|SwapAnimal|Trough|Collect|BuyPaddock|BuyRoom)$/.test(name)) ranch.draw();
    if (ranch && name === "farmTrough") ranch.filled(); // (the fill moment: hearts, a hop)
    if (name === "farmAct" && args[1] === "tend" && three && onHome(game)) for (const d of answer.done || []) three.drawn.wiggle("p" + d.plot);
    tripNews(answer); // (stage 6a1: your pet's trip: sent, home or moved by the testers' time)
  },
  // (stage 6a1: Your look, from the Trips place (no pet yet)): on your home island only (it saves your home's look)
  canOpenLook: () => Boolean(game && onHome(game)),
  openLook: () => game && onHome(game) && game.ask("look").openLook && game.ask("look").openLook(),
  // (a friend's farm read in the window: their field in 3D too, when it's their island you're on; an older answer never
  // replaces a newer one)
  seen(id, a) {
    if (friend && friend.id === id && a && a.plots && Date.parse(a.now) >= Date.parse(friend.data.now)) {
      friend.data = a;
      friend.offset = G.clockFrom(Date.parse(a.now), Date.now());
      draw3D();
    }
  },
  // (a helped crop wiggles happily on their field in 3D, when you're there)
  helped(id, a) {
    if (friend && friend.id === id && three && onFriendFarm(game) && a) for (const d of a.done || []) three.drawn.wiggle("p" + d.plot);
  },
  // (stage 5b3a: a ware earned (bought, or a tester's give): the core reads the earned list again, Build's locks with it)
  earned() {
    if (game && game.owned && game.owned.refreshEarned) game.owned.refreshEarned();
  },
  // (Sunrise coins from an exchange: World's coin button)
  coins(n) {
    if (game && game.owned) {
      game.owned.setCoins(n);
      game.emit("owned:changed", {});
    }
  },
  // (the window's gone; the farm stays, drawn in 3D, and World goes on)
  // (stage 4e: See it after a giant's harvest: the window closes, the camera stays yours; room for the big bed?)
  seeIt: () => closeFarm(),
  bedRoom: () => (bed ? bed.room() : null),
  paddockRoom: () => (ranch ? ranch.room() : null), // (stage 5a1: room beside the field for the paddock?)
  // (the farm rework, stage 2c2: making the paddock the big one: its state, and the Ranch view's answers)
  paddockBigger: () => (ranch ? ranch.bigger() : null),
  paddockMove: () => (ranch ? ranch.moveBigger() : false),
  paddockKeep: () => (ranch ? ranch.keepHere(true) : null),
  paddockAsk: () => (ranch ? ranch.askAgain() : null),
  closed() {
    windowOpen = false;
    if (game && game.shown && game.shown.pause) game.shown.pause(false);
    // (decision 0012: opened from a locked thing in Build: focus back on it)
    if (earnedDone) {
      const done = earnedDone;
      earnedDone = null;
      done();
    }
  },
};
let earnedDone = null;
// (stage 6a1: your pet's trip changed in an answer: World told (the pets feature hides or shows your pet), once a change)
let tripWas = null;
function tripNews(answer) {
  if (!game || !answer || !answer.trip) return;
  const out = answer.trip.out;
  const away = Boolean(out && !out.home && Date.parse(out.back_at) > Date.parse(answer.now));
  const key = away + "|" + (out ? out.back_at : "");
  if (key === tripWas) return;
  tripWas = key;
  game.emit("trip:changed", { away, back: away ? out.back_at : null, now: answer.now });
}
// (decision 0012: where a thing earned by play is earned: your own farm's window (anywhere in World, in Build too, never a
// friend's farm) at the Merchant tab, saying what's true for it; `done` when the window closes)
async function whereToEarn(id, done) {
  if (!w) return;
  earnedDone = done || null;
  windowOpen = true;
  if (game && game.shown && game.shown.pause) game.shown.pause(true);
  // (stage 6b1: a souvenir decoration (its id `garden.trip_…`, settled in the numbers model): Trips' album at its place)
  if (/^garden\.trip_/.test(id)) return souvenirWhere(id);
  // (stage 7a: a trophy (its id `garden.trophy_…`): your farm's Tasks at Achievements, its stars and yours said)
  if (/^garden\.trophy_/.test(id)) return trophyWhere(id);
  // (the full review: an event's thing (its id `garden.event_…`): never the merchant's: the Event place while it's on or
  // coming, else when it comes back said)
  if (/^garden\.event_/.test(id)) return eventWhere(id);
  const shown = await w.open(null, "shop:merchant");
  if (!shown) return;
  shown.again();
  const d = w.farm && w.farm.data;
  if (d && !d.merchant) return sayInFarm("The travelling merchant comes once you have the paddock (level 15). It brings things for Build too.");
  // (what's true for the thing tapped: here now, its next visit, its level, or where in the turn; its row shown)
  const x = d && G.waresOf(w.farm.rows).find((y) => y.item === id);
  if (!x) return sayInFarm("The travelling merchant doesn't bring that yet.");
  sayInFarm(x.name + ": " + G.wareWhere(x, d.merchant, d.farm.level, Number(d.merchant.wares_left) || 1));
  const row = document.querySelector('#worldFarm [data-item="turn:' + x.id + '"], #worldFarm [data-item="ware:' + x.id + '"]');
  if (row) row.scrollIntoView({ block: "nearest" });
}
// (a souvenir decoration's where: the album at its place (the rows known once the farm's read), what's true for it said)
async function souvenirWhere(id) {
  const find = (farm) => ((farm && farm.rows && farm.rows.souvenirs) || []).find((y) => y.item === id) || null;
  // (the album at its place once the farm's read; a server before update 65: the farm as it opens, its words said)
  const shown = await w.open(null, (farm) => (find(farm) ? "trips:album:" + find(farm).place : null));
  if (!shown) return;
  shown.again();
  const d = w.farm && w.farm.data;
  const x = find(w.farm);
  sayInFarm((x ? x.name + ": " : "") + G.souvenirWhere(w.farm && w.farm.rows, id, d && d.farm ? d.farm.level : null));
}
// (a trophy's where: Tasks at Achievements once the farm's read; a server before update 73: the farm as it opens, its
// words said)
async function trophyWhere(id) {
  const shown = await w.open(null, (farm) => (farm && G.hasAch(farm.data, farm.rows) ? "tasks:achievements" : null));
  if (!shown) return;
  shown.again();
  const d = w.farm && w.farm.data;
  sayInFarm(d && G.hasAch(d, w.farm.rows) ? G.trophyWhere(d, id) : "Trophies come from the farm's achievements.");
}
// (an event's thing: its Event place while the event's on or coming; where it comes from said either way: the stall's
// post for its red lanterns, the premium side's step)
async function eventWhere(id) {
  const shown = await w.open(null, (farm) => (farm && G.hasEvents(farm.data, farm.rows) && farm.data.event ? "event" : null));
  if (!shown) return;
  shown.again();
  const d = w.farm && w.farm.data;
  const rows = (w.farm && w.farm.rows) || {};
  const ware = (rows.eventWares || []).find((x) => x.item === id);
  const prem = (rows.eventPremiumSteps || []).find((x) => x.item === id);
  // (stage 7g1: the thing's own kind of event: on only when it's that one; its token's words)
  const kind = (ware || prem || {}).kind || (G.keepsakeOf(id) || {}).kind || null;
  const on = Boolean(d && G.hasEvents(d, rows) && d.event && (!kind || d.event.kind === kind));
  // (stage 7f: a year's lantern: its step 10, or the stall for a year gone by; the next year it comes round)
  const now = new Date();
  const today = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  // (an ended event of its kind shown: its year's over by today too, so the stall or the next year (the full review))
  if (G.lanternOf(id)) return sayInFarm(G.lanternWhere(id, rows, on ? d.event.year : now.getFullYear(), today));
  const where = ware ? ware.name + ": at the event's stall for " + G.tokenWord(ware.lanterns, G.kindTokens(rows, kind)) + "." : prem ? "From step " + prem.step + " of the event's premium side." : "From a farm event.";
  const ev = (rows.events || []).find((e) => e.kind === (ware || prem || {}).kind);
  sayInFarm(where + (on || !ev ? "" : " " + ev.name + " comes back every year."));
}
const seen = (id, a) => (hooks.seen(id, a), a);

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
// (a plot's model at this stage)
function modelOf(row, crop, stage) {
  const between = row.cycle > 0 && stage !== "ripe" && BETWEEN[crop.id];
  // (stage 3a1: each growing stage's own look, if it has one: its first crop only (one that crops again shows
  // between harvests what it always has: its ripe plant, smaller); stage 3e1: a special plant's too, before its bare plant)
  const staged = !between && !(row.cycle > 0) && stageModel(crop, stage);
  // (stage S3: a special plant's first crop, young or growing, without stage looks: its plant alone, smaller)
  const bare = !staged && crop.special === "plant" && !(row.cycle > 0) && (stage === "young" || stage === "growing") && BETWEEN[crop.id];
  return { model: between || bare || staged || (stage === "seed" ? MOUND : stage === "sprout" ? SPROUT : MODELS[crop.id] || SPROUT), between, bare, staged };
}
// Each plot drawn: its crop's model by stage (seed: the mound; sprout: the sprout; young and growing: the crop smaller;
// ripe: the crop), every one in full (no stand-ins: a ripe crop is never drawn as a sprout); straw on unbought plots
function draw3D() {
  if (bed) bed.draw(); // (stage 4e: the big bed's giant, in its own group)
  if (ranch) ranch.draw(); // (stage 5a1: the paddock's hay and animals)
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
    three.drawn.soil([]);
    three.drawn.bees([], false); // (stage S2: no field, no bees)
    three.drawn.sparkles([], false); // (stage S3: nor sparkles)
    three.soilSig = "";
    return;
  }
  const f = game.shown.footOf(e);
  three.at = footKey(f);
  const now = Date.now() + fm.offset;
  const list = [];
  const soil = [];
  const bees = []; // (stage S2: each ripe honey bush's bees (none at Low quality))
  const sparkles = []; // (stage S3: each ripe clover patch's sparkles (none at Low quality))
  const low = Boolean(game.device && game.device.quality && game.device.quality() === "low");
  for (let n = 0; n < 24; n++) {
    const at = placeOn(f, n);
    const row = fm.data.plots.find((p) => p.plot === n);
    // (stage 4a: a better soil: its tinted layer on the plot, a little over the soil)
    if (row && row.tier) soil.push({ x: at.x, y: at.y + 0.012, z: at.z, turn: f.r, w: (G.FIELD.plot * f.hx) / (G.FIELD.width / 2), d: (G.FIELD.plot * f.hz) / (G.FIELD.depth / 2), color: SOIL_COLOURS[row.tier] || SOIL_COLOURS[1], tier: row.tier, plot: n });
    if (!row) {
      list.push(Object.assign({ id: "s" + n, model: STRAW, turn: f.r, size: 1 }, at));
      continue;
    }
    const crop = row.crop && fm.rows.crops.find((c) => c.id === row.crop);
    if (!crop) continue;
    const stage = G.stageAt(Object.assign({}, row, { started: Date.parse(row.started) }), crop, now);
    // (stage 4c: your own rare crop just ripe: the farm read once, so a golden one shows gold on the island too)
    if (row.rare && stage === "ripe" && !row.golden && onHome(game) && w && !(three.asked || (three.asked = new Set())).has(n + ":" + row.started)) {
      three.asked.add(n + ":" + row.started);
      w.call("farmGet").catch(() => null);
    }
    const { model, between, bare, staged } = modelOf(row, crop, stage);
    list.push(Object.assign({ id: "p" + n, model, turn: f.r + ((n * 2.399) % (Math.PI * 2)), size: between ? 1 : SIZE[stage] || 1, stage, mound: onMound(crop) && (model === MODELS[crop.id] || model === between || model === bare || model === staged), rare: Boolean(row.rare), golden: Boolean(row.golden) }, at));
    if (crop.id === "flower.honey_bush" && stage === "ripe" && !low) bees.push({ x: at.x, y: at.y, z: at.z });
    if (crop.id === "flower.clover" && stage === "ripe" && !low) sparkles.push({ x: at.x, y: at.y, z: at.z }); // (stage S3)
    if (stage === "ripe") continue; // (a ripe crop's problems are settled: as the window)
    const left = (row.problems || []).filter((x) => !x.fixed);
    const weeds = left.filter((x) => x.kind === "weeds").length;
    const bugs = left.filter((x) => x.kind === "bugs").length;
    const k = { x: f.hx / (G.FIELD.width / 2), z: f.hz / (G.FIELD.depth / 2) };
    for (let i = 0; i < weeds; i++) {
      const [dx, dz] = G.WEED_AT[i % G.WEED_AT.length];
      const lx = dx * k.x;
      const lz = dz * k.z;
      list.push({ id: "w" + n + "_" + i, model: WEED, turn: f.r + i * 1.7 + n, size: 1, x: at.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), y: at.y, z: at.z - lx * Math.sin(f.r) + lz * Math.cos(f.r) });
    }
    for (let i = 0; i < bugs; i++) {
      const [across, along, up] = G.BUG_AT[i % G.BUG_AT.length];
      list.push({ id: "b" + n + "_" + i, model: BUG, on: "p" + n, across, along, up, turn: f.r + i * 2.1 + n, size: 1, x: at.x, y: at.y, z: at.z });
    }
  }
  // (stage 7b1: the field's decorations shown, one shape)
  const di = decoItem(fm, f);
  if (di) list.push(di);
  // (drawn again only if something changed: a stage moved on, a plot was planted, the field moved; not every minute)
  const soilSig = three.at + "|" + soil.map((c) => c.plot + ":" + c.tier).join();
  if (soilSig !== three.soilSig) (three.soilSig = soilSig), three.drawn.soil(soil);
  three.drawn.bees(bees, calm());
  three.drawn.sparkles(sparkles, calm());
  three.drawn.night(Boolean(game.shown.isNight && game.shown.isNight())); // (stage S3: the lantern tree's glow, more at night)
  const sig = three.at + "|" + list.map((p) => p.id + ":" + p.model + ":" + p.size + (p.golden ? ":g" : p.rare ? ":r" : "")).join();
  three.list = list;
  if (sig === three.sig) return;
  three.sig = sig;
  three.base = f;
  const now3 = three;
  three.setting = three.drawn.set(list); // (its models loaded, then drawn: the tests wait for it)
  // (a model that didn't load: drawn again at the next look, every 10 seconds, till it does; the decorations' old shapes
  // let go once this one's drawn)
  three.setting.then((r) => {
    if (r && r !== false) decoLetGo();
    if (r === "missing" && three === now3 && three.sig === sig) three.sig = "";
    if (decoFailed.size && three === now3 && three.sig === sig) three.sig = "";
  }, () => null);
}
// ----- Stage 7b1: the field's decorations in 3D (yours, or a friend's on their island): the ones shown merged into one
// shape with one material (one draw call, as the paddock's room: ranch.js's mergeTemplates), placed on the field as the
// plants are; their low parts (the path, the border) set on the ground under them (the field clears the grass there but
// doesn't flatten it), a hair above it, the material drawn a little forward so nothing flickers -----
const decoTemplates = new Map(); // (a decoration's id → its model, loaded once)
const decoFailed = new Set(); // (ids whose model didn't load: tried again at the next look, every 10 seconds, never at once)
let decoLoading = false;
let decoMerged = null; // ({ key, template }: the shape drawn, made again when what's shown or the field's place changes)
let decoOld = []; // (shapes made before: let go once the next is drawn, or the 3D goes)
let decoMaterial = null; // (the shape's own copy of the decorations' material, drawn a little forward: the cached one untouched)
// (the ones shown: only those this page knows: a friend's newer style, or a broken id, never asked for)
function fieldDecos(fm) {
  const shown = fm && fm.data && fm.data.field_decos && fm.data.field_decos.shown;
  const known = new Set(((fm && fm.rows && fm.rows.fieldDecos) || []).map((k) => k.id).filter((id) => G.FIELD_DECO_IDS.includes(id)));
  return shown ? Object.values(shown).filter((id) => typeof id === "string" && known.has(id)).sort() : [];
}
function decoItem(fm, f) {
  const ids = fieldDecos(fm);
  if (!ids.length || !game || !game.shown || !game.shown.groundAt) return null;
  const missing = ids.filter((id) => !decoTemplates.has(id));
  if (missing.length && !decoLoading) {
    decoLoading = true;
    decoFailed.clear();
    game.app.module("render/assets.js")
      .then((assets) => Promise.all(missing.map((id) => assets.template("garden.fielddeco_" + id).then((t) => decoTemplates.set(id, t), () => decoFailed.add(id)))))
      .catch(() => missing.forEach((id) => decoFailed.add(id)))
      .finally(() => {
        decoLoading = false;
        // (drawn again when any came; one that didn't waits for the next look: no loop)
        if (three && missing.some((id) => decoTemplates.has(id))) (three.sig = ""), draw3D();
      });
  }
  const have = ids.filter((id) => decoTemplates.has(id)); // (the ones loaded: drawn now, the rest when they come)
  if (!have.length) return null;
  const k = f.hz / (G.FIELD.depth / 2); // (the field's size: its decorations sized with it, as the plants' places are)
  const key = have.join("+") + "|" + footKey(f);
  if (!decoMerged || decoMerged.key !== key) {
    if (decoMerged) decoOld.push(...(decoMerged.template.shapes || []));
    // (stage 7b2: the lanterns' glow merged on its own (a second material: a second draw call, brighter at night), the
    // rest as one)
    const byMat = (glow) => have.map((id) => decoTemplates.get(id)).map((tp) => ({ parts: tp.parts.filter((p) => (p.material && p.material.name === "field_deco_glow") === glow), box: tp.box })).filter((tp) => tp.parts.length);
    const own = byMat(false);
    const lit = byMat(true);
    const t = mergeTemplates(own);
    if (lit.length) {
      const g = mergeTemplates(lit);
      t.parts = t.parts.concat(g.parts);
      t.shapes = (t.shapes || []).concat(g.shapes || []);
      t.box.union(g.box);
    }
    const part = t.parts[0];
    const pos = part.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0.15) continue; // (only the low parts: the path, the border)
      const lx = pos.getX(i) * k;
      const lz = pos.getZ(i) * k;
      const g = game.shown.groundAt(f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r));
      if (typeof g === "number" && isFinite(g)) pos.setY(i, y + (g - f.y0) / k + 0.004);
    }
    pos.needsUpdate = true;
    part.geometry.computeBoundingBox();
    part.geometry.computeBoundingSphere();
    if (part.material) {
      if (!decoMaterial || decoMaterial.userData.from !== part.material) {
        decoMaterial = part.material.clone();
        Object.assign(decoMaterial, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
        decoMaterial.userData.from = part.material;
      }
      part.material = decoMaterial;
    }
    decoMerged = { key, template: t };
  }
  return { id: "fielddeco", model: "fielddeco:" + key, template: decoMerged.template, turn: f.r, size: k, x: f.x, y: f.y0, z: f.z };
}
// (the shapes made before let go: once the next set's drawn, or when the 3D goes)
function decoLetGo() {
  for (const g of decoOld.splice(0)) g.dispose();
}
async function start3D() {
  if (three || !game.shown || !(onHome(game) || onFriendFarm(game))) return;
  const me = island;
  const assets = await game.app.module("render/assets.js");
  if (me !== island || three || !game.shown) return;
  three = { drawn: drawGarden(game.shown, assets, { full: 250000, light: 0 }), timer: 0, field: null, at: null, base: null, still: null, ticks: 0, list: [], sig: "", soilSig: "" };
  bed.start(assets);
  ranch.start(assets);
  // (stages move on by the clock: looked at every 10 seconds, from the state (no server call); drawn again only when
  // one has)
  three.timer = setInterval(draw3D, 10000);
  draw3D();
}
function stop3D() {
  if (decoMerged) decoOld.push(...(decoMerged.template.shapes || []));
  decoMerged = null;
  decoLetGo();
  if (!three) return;
  clearInterval(three.timer);
  three.drawn.remove();
  bed.stop();
  ranch.stop();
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
  const farm = w.farm;
  if (!farm || !farm.ready || !game || !game.shown || !game.shown.footOf || !onHome(game) || game.mode === "build") return;
  const me = island;
  const shown = game.shown;
  const still = () => me === island && game.shown === shown && onHome(game) && game.mode !== "build" && w.farm === farm && farm.ready;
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
  return Boolean(e && e.a === FIELD_ID && e.ref === "f" && e === fieldEntry()) || Boolean(bed && bed.isBed(e)) || Boolean(ranch && ranch.isPaddock(e)); // (stage 4e: the big bed too; 5a1: the paddock)
}

// The Garden button: the farm window (your farm read again, made the first time; update 38 not there: said kindly); on a
// friend's island, straight to their farm. World pauses under it. Stage H: the hotbar's seeds put down first, plantings
// on their way waited for (under a second); `place`: "shop:seeds", "shop:rare", "warehouse" or "seeds" (the hotbar's Buy
// seeds, an emptied slot, More seeds)
async function openScreen(place) {
  const there = game && onFriendFarm(game) ? friend : null;
  const me = island;
  windowOpen = true;
  if (!there) bed.checkRoom(); // (stage 4e: the Shop asks if there's room for the big bed)
  if (!there) ranch.checkRoom(); // (stage 5a1: and for the paddock)
  try {
    planting.windowOpening();
    await Promise.race([planting.waiting(), new Promise((r) => setTimeout(r, 1000))]); // (a second at most)
    // (left the island, or into Build, meanwhile: no window)
    if (me !== island || !game || !game.shown || game.mode === "build") return void (windowOpen = false);
    if (game.shown.pause) game.shown.pause(true);
    const shown = await w.open(there ? there.id : null, there ? undefined : place);
    windowShown = shown;
    if (!shown) return;
    await start3D();
    await ensureField();
    draw3D();
    shown.again(); // (no room for the field: said)
  } catch (problem) {
    if (!document.getElementById("worldFarm")) windowOpen = false; // (no window: the seeds can come back)
    throw problem;
  }
}

// ----- The farm read while the island loads (the product owner, 30 December 2026: "it takes few seconds to show up") -----
// Reads only (farm_mine, farm_look: nothing made, no visit logged), and its models fetched as soon as it's known, so the
// field shows with the island instead of starting once the island's open
function readEarly(owner, base) {
  const s = server();
  const reading = { owner, base, at: Date.now(), answer: null };
  early = reading; // (before loadSprites: it asks services() where the assets are)
  // (its clock from when it came, not from when it's used)
  const farm = (owner ? s.farmLook(owner) : s.farmMine()).then((data) => ({ data, offset: data ? G.clockFrom(Date.parse(data.now), Date.now()) : 0 }));
  reading.answer = Promise.all([owner ? null : s.myWorlds(), s.farmRows(), farm, w.loadSprites()]).then(([list, rows, { data, offset }]) => {
    if (data) fetchModels(rows, data, offset, base).catch(() => null); // (drawing asks again for any that failed)
    return { home: list && list.length ? list[0].id : null, rows, data, offset };
  });
  reading.answer.catch(() => null); // (said, and tried again, where it's used)
}
// (the early read for this farm, once: null if there's none, or it's too old)
function takeEarly(owner) {
  const e = early;
  if (!e || e.owner !== owner) return null;
  early = null;
  return Date.now() - e.at < EARLY_FOR ? e : null;
}
async function fetchModels(rows, data, offset, base) {
  const assets = await game.app.module("render/assets.js");
  await assets.loadRegistry(base);
  const ids = new Set([UNDER, STRAW, ...bedModels(rows, data, offset), ...paddockModels(rows, data), ...fieldDecos({ rows, data }).map((id) => "garden.fielddeco_" + id)]);
  for (const row of data.plots || []) {
    if (row.plot >= 24) continue; // (the big bed's: bedModels)
    const crop = row.crop && rows.crops.find((c) => c.id === row.crop);
    if (!crop) continue;
    ids.add(modelOf(row, crop, G.stageAt(Object.assign({}, row, { started: Date.parse(row.started) }), crop, Date.now() + offset)).model);
    for (const x of row.problems || []) if (!x.fixed && (x.kind === "weeds" || x.kind === "bugs")) ids.add(x.kind === "weeds" ? WEED : BUG);
  }
  await Promise.all([...ids].map((id) => assets.template(id).catch(() => null)));
}

// On your home island: your farm, if you have one (farmMine makes nothing); none, or update 38 not there: nothing.
// A read that fails (a slow first connection, the server busy), or your islands' list not read yet, is tried again a
// few times, quietly, within the same opening (its number kept: answers of this visit still count): never a farm that
// shows only once the Garden window's opened (the product owner, 25 December 2026: "when i first enter my iland, my
// farm and garden all empty")
function openIsland() {
  clearTimeout(retryTimer);
  return readIsland(++island, 0);
}
// (tried again after RETRY_AFTER_MS[tries], if this opening's still the one; a friend's island the same way)
function retry(me, tries, read) {
  if (tries >= RETRY_AFTER_MS.length) return;
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => me === island && game && game.shown && read(me, tries + 1), RETRY_AFTER_MS[tries]);
}
async function readIsland(me, tries) {
  if (tries && three && shownFarm()) return; // (the window read it meanwhile, and it's drawn)
  if (game.session === "visiting") return openFriendIsland(me, tries);
  // (read while the island loaded: used now. It failed: that was the first try, the next one goes at once)
  let first = null;
  const started = tries ? null : takeEarly(null);
  if (started) first = await started.answer.catch(() => ((tries = 1), null));
  if (me !== island || !game.shown) return;
  if (first && game.world && first.home === game.world.id) {
    home = first.home;
    game.redraw();
  } else {
    first = null;
    await findHome();
  }
  if (me !== island || !game.shown) return;
  if (!onHome(game)) {
    if (game.session === "own" && !home && !(game.map && game.map.indoor)) return void retry(me, tries, readIsland); // (which island is home: not known yet)
    return;
  }
  try {
    // (from the third try, the Garden button's own read (farm_get: the farm brought up to date, its gifts kept for the
    // window): the one that always worked when farm_mine didn't (the product owner, 28 December 2026: "first time go to
    // game farm is not load untile click on garden button"))
    const [rows, data] = first ? [first.rows, first.data] : await Promise.all([server().farmRows(), tries >= 2 ? w.call("farmGet") : server().farmMine(), w.loadSprites()]);
    if (me !== island || !data) return; // (no farm here yet: nothing drawn, nothing said)
    // (the farm window may have opened meanwhile, with its own state: that one's kept (it's newer, and its calls go on),
    // unless its own read failed, or no window's open (an opening that never finished): then this one's used)
    if (!w.farm || (!w.farm.ready && (w.farm.problem || !document.getElementById("worldFarm")))) w.farm = { rows, data, offset: first ? first.offset : G.clockFrom(Date.parse(data.now), Date.now()), ready: true, problem: null };
  } catch (problem) {
    // (the server hasn't update 38's farm_mine, or a blip: nothing said; noted for whoever looks, and tried again)
    console.warn("Sunrise: your farm couldn't be read for your island (try " + (tries + 1) + ")" + (tries < RETRY_AFTER_MS.length ? " (trying again)" : ""), problem);
    return void retry(me, tries, readIsland);
  }
  if (!w.farm || !w.farm.ready) return; // (the window's state, still loading: it draws the 3D when it's ready)
  try {
    await start3D();
    await ensureField(); // (gone since: put back)
    await bed.ensure(); // (stage 4e: the big bed too)
    bed.checkRoom();
    await ranch.ensure(); // (stage 5a1: the paddock too)
    ranch.checkRoom();
  } catch (problem) {
    // (drawing it failed (its 3D's code or models not loaded yet): noted, and the whole read tried again)
    console.warn("Sunrise: your farm couldn't be drawn on your island (try " + (tries + 1) + ")", problem);
    if (me === island) retry(me, tries, readIsland);
  }
}

// On a friend's island: their farm, if this is their home island (the one with their farm's field): read only to draw
// (farm_look: no visit logged; opening the window is a visit). Not their home island, no field, not friends, their
// island closed, update 39 not there: nothing. A read that fails is tried again, as your own island's
async function openFriendIsland(me, tries = 0) {
  const g = game;
  const owner = g.world && g.world.owner;
  if (g.session !== "visiting" || !owner || !g.shown || !fieldAnywhere(g.shown)) return;
  if (tries && friend && friend.ready) return;
  const started = tries ? null : takeEarly(owner);
  const first = started && (await started.answer.catch(() => ((tries = 1), null)));
  if (me !== island) return;
  try {
    const [rows, data] = first ? [first.rows, first.data] : await Promise.all([server().farmRows(), server().farmLook(owner), w.loadSprites()]);
    if (me !== island || !data || !data.friend || data.friend.home !== g.world.id) return;
    friend = { id: owner, world: g.world.id, name: data.friend.name, rows, data, offset: first ? first.offset : G.clockFrom(Date.parse(data.now), Date.now()), ready: true, timer: 0 };
  } catch (problem) {
    console.warn("Sunrise: your friend's farm couldn't be read for their island" + (tries < RETRY_AFTER_MS.length ? " (trying again)" : ""), problem);
    return void retry(me, tries, openFriendIsland);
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
    w = createFarm(services, hooks);
    planting = makePlanting({
      game: () => game,
      w: () => w,
      three: () => three,
      onHome: () => Boolean(game) && onHome(game),
      windowOpen: () => windowOpen,
      island: () => island,
      placeOn,
      modelOf: (crop) => MODELS[crop] || SPROUT,
      fieldId: FIELD_ID,
      openScreen: (place) => openScreen(place),
      onBed: (nx, ny) => (bed && bed.under(nx, ny) ? "bed" : ranch && ranch.under(nx, ny) ? "ranch" : false), // (stage 4e: a tap on the big bed isn't the field's; 5a1: nor on an animal (the ranch's own tap))
    });
    bed = makeBigBed({
      game: () => game,
      w: () => w,
      island: () => island,
      onHome: () => Boolean(game) && onHome(game),
      shownFarm,
      islandOf,
      fieldEntry,
      calm,
      roomKnown: () => windowShown && windowShown.again(), // (the open window drawn again: the Shop's answer)
      held: () => Boolean(planting && planting.state.held),
      say: (words) => {
        game.app.say(words, false, false);
        clearTimeout(sayTimer);
        sayTimer = setTimeout(() => game.app.say(""), 4000);
      },
    });
    ranch = makeRanch({
      game: () => game,
      w: () => w,
      island: () => island,
      onHome: () => Boolean(game) && onHome(game),
      shownFarm,
      islandOf,
      fieldEntry,
      calm,
      roomKnown: () => windowShown && windowShown.again(),
      sounds: () => game.device.get("animalSounds") !== "off",
      // (stage 5a2: the bubbles' atlas, from the farm's sprite sheet (loaded here if the window hasn't yet))
      bubbles: async () => {
        if (!w) return null;
        await w.loadSprites();
        return w.context().field().bubbles;
      },
      // (a tap there is the field's or the big bed's: on its plots, just off its soil, or on the bed)
      overField: (nx, ny) => Boolean((planting && planting.whatIsAt && planting.whatIsAt(nx, ny)) || (bed && bed.under(nx, ny))),
      say: (words) => {
        game.app.say(words, false, false);
        clearTimeout(sayTimer);
        sayTimer = setTimeout(() => game.app.say(""), 4000);
      },
    });
    // (stage 5a1: the ranch's animals' sounds: on by default, a switch of their own (the product owner), kept on the device)
    // (shown only once you have a paddock: before update 49, or with none, nothing new)
    gm.ui.menuItem({ order: 135, icon: "volume-2", label: () => "Animal sounds: " + (gm.device.get("animalSounds") === "off" ? "off" : "on") + " (change)", when: () => Boolean(w && w.farm && w.farm.ready && w.farm.data && w.farm.data.ranch), run: () => {
      const off = gm.device.get("animalSounds") !== "off";
      gm.device.set("animalSounds", off ? "off" : "on");
      gm.app.say(off ? "The ranch's animals are quiet now." : "The ranch's animals make their soft sounds again.");
    } });
    // (its spoken name is the word it shows: a voice-control user says "Garden" (WCAG 2.5.3))
    gm.ui.playButton({ id: "worldGarden", label: "Garden", title: "Garden: the farm here", ariaLabel: "Garden", className: "worldAction", icon: "sprout", run: () => openScreen(), order: 25, when: (g) => atHome(g) || (onFriendFarm(g) && g.mode !== "build") });
  },
  // (the island's still loading: its farm read alongside it. `map` null: World was just tapped, always yours)
  prepare(gm, base, map) {
    game = gm;
    if (map && gm.session === "visiting") {
      const wd = gm.world;
      // (only a friend's island with their farm's field on it)
      if (wd && wd.owner && (wd.chunks || []).some((c) => c.data && Array.isArray(c.data.objects) && c.data.objects.some(isField))) readEarly(wd.owner, base);
      return;
    }
    if (map && gm.session !== "own") return;
    if (map && early && early.owner === null && Date.now() - early.at < EARLY_FOR) return; // (already on its way, from the tap)
    // (this island only just closed (shown again after a change of quality…): a planting may still be on its way, so it's
    // read once the island's open, as before)
    if (performance.now() - closedAt > 5000) readEarly(null, base);
  },
  open(gm) {
    game = gm;
    openIsland();
  },
  mode(gm, mode) {
    planting.mode(mode); // (Build: your things in the hotbar)
    // (back to play from Build: room made for the field, it's put down now; the big bed too, and the room for one)
    if (mode !== "build" && w.farm) {
      bed.forgetRoom();
      ranch.forgetRoom();
      ensureField().then(() => bed.ensure()).then(() => bed.checkRoom()).then(() => ranch.ensure()).then(() => ranch.checkRoom());
    }
  },
  tick(gm, dt) {
    if (!three) return;
    three.drawn.tick(dt);
    if (game.shown && game.shown.isNight) three.drawn.night(game.shown.isNight()); // (stage S3: the lanterns follow the time of day at once)
    bed.tick(dt); // (stage 4e: the big bed's giant follows the bed alone)
    ranch.tick(dt); // (stage 5a1: the animals move; the paddock followed when Build moves it)
    planting.tick(dt); // (stage H: by your field, the hotbar's your seeds)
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
    closedAt = performance.now();
    early = null;
    // (leaving the island or World: the hotbar's seeds go (taps still gathering sent); the farm screen closes; the 3D goes)
    planting.close();
    bed.close();
    ranch.close();
    clearTimeout(sayTimer);
    clearTimeout(retryTimer); // (a farm read waiting to be tried again: not now)
    if (w.farm) closeFarm();
    island++;
    w.stale();
    stop3D();
    w.farm = null;
    if (friend) clearInterval(friend.timer);
    friend = null;
    placing = null; // (a search still going finds the island gone and stops)
  },
  isFarmBed,
  whereToEarn, // (decision 0012: Build asks it for a locked thing earned on the farm)
  // (what the tests ask of it)
  get state() {
    return w ? w.farm : null;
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
  // (stage 5a1: the ranch in 3D: its state, its entry)
  get ranch() {
    return ranch ? Object.assign(ranch.state, { entry: ranch.entry(), tap: ranch.tap, tapAnimal: ranch.tapAnimal, ensure: ranch.ensure, bigger: ranch.bigger() }) : null;
  },
  // (stage 4e: the big bed in 3D: its state, its entry)
  get bigbed() {
    return bed ? Object.assign(bed.state, { entry: bed.entry() }) : null;
  },
  // (stage H: planting from the hotbar: its state, and what a point on the screen means)
  get planting() {
    return planting ? Object.assign(planting.state, { whatIsAt: planting.whatIsAt }) : null;
  },
  ensureField,
};
