// Sunrise World's feature: the garden (docs/design/CORE_GARDEN_PRD.md, stage 1: vegetables at home). Seeds planted in
// a garden bed's spots (6 in a raised bed, 1 in a planter; everyone gets one free bed by their house), watered with the can, grown by the server's clock, harvested into your basket and
// sold for coins. On your island the hotbar is the garden's (the product owner's choice): the tools (watering can,
// trowel, basket), then your seeds and harvests; pick one, then the garden button (by the stick) acts in front of you:
// plant, water, harvest, dig up. Every change is a checked server function (update 37); the sums here (grow.js) only
// draw a plant's stage between answers, by the server's clock. Until update 37 is on the server the garden hides and
// the hotbar stays as it was. Build asks it (never imports it): `hotbar()`, `holdSlot(n)`, `plantsAt(x, z, r)`.
import * as G from "./grow.js";
import { drawGarden } from "./draw.js";

const TOOLS = [
  { id: "tool.can", name: "Watering can", icon: "droplet" },
  { id: "tool.trowel", name: "Trowel", icon: "hand" },
  { id: "tool.basket", name: "Basket", icon: "package" },
];
// (each kind's grown model; young: the grown one smaller; seed and sprout: their own)
const GROWN = { "veg.radish": "garden.crop_radish", "veg.carrot": "garden.crop_carrots", "veg.lettuce": "garden.crop_lettuce", "fruit.tomato": "garden.crop_tomato_tripod", "flower.tulip": "garden.plant_tulip" };
const STAGE_MODEL = { seed: "garden.plant_mound", sprout: "garden.plant_sprout" };
const YOUNG = 0.55;
// (the planting spots in each kind of bed: across and along it, as parts of its half-width and half-length)
const SPOTS = { "garden.bed_raised": [[-0.5, -0.6], [0.5, -0.6], [-0.5, 0], [0.5, 0], [-0.5, 0.6], [0.5, 0.6]] };
// (how far up each bed its soil is, as a part of its height: the raised bed's soil at 0.25 m in a model from -0.05 to
// 0.335 m (tools/blender/models/cove_beds.py, SOIL_Z plus its rise): so a plant stands on the soil, not on the rim)
const SOIL = { "garden.bed_raised": 0.79 };
// (the ring under what your tool will act on: the colours)
const RING = { plant: 0x7bd389, water: 0x5ab0f0, dig: 0xff9f43, harvest: 0xffd43b };
const BED = "garden.bed_raised";
const REACH = 1.7; // (metres: the plant you act on is this near you)
const SPOT_REACH = 2.6; // (metres: a free spot in a bed this near you is where a seed goes)

let game = null;
let opening = 0; // (each opening's number: an answer from an older one (you've left since) is dropped)
let g = null; // (this island's garden while it's open: { world, kinds, plants, basket, offset, held, drawn, timer, recent })

const app = () => game.app;
const server = () => app().Server;
const now = () => Date.now() + (g ? g.offset : 0); // (the server's clock)
const ms = (t) => (t ? Date.parse(t) : null);
const asPlant = (p) => Object.assign({}, p, { counted_at: ms(p.counted_at), watered_at: ms(p.watered_at), fruit_since: ms(p.fruit_since) });
const heard = (answer) => answer && answer.now && g && (g.offset = G.clockFrom(Date.parse(answer.now), Date.now()));
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));
const nameOf = (item) => {
  if (!g) return item;
  const seed = item.startsWith("seed.");
  const k = g.kinds.get(item.replace(/^seed\./, "").replace(/\.picked$/, ""));
  return k ? k.name + (seed ? " seeds" : item.endsWith(".picked") ? " (picked)" : "") : item;
};

// ----- Opening: is the garden on the server? the kinds, the plants, your basket (the starter pack the first time) -----
async function open() {
  close();
  if (!game.shown || !game.world || game.session !== "own" || (game.map && game.map.indoor)) return;
  const me = ++opening;
  const world = game.world.id;
  const still = () => me === opening && game.world && game.world.id === world && game.shown; // (still here: not left, not closed)
  let kinds;
  try {
    kinds = await server().gardenKinds();
  } catch (problem) {
    return; // (update 37 isn't on the server yet: no garden, the hotbar as it was)
  }
  if (!still()) return;
  const mine = { world, kinds: new Map(kinds.map((k) => [k.id, k])), plants: [], basket: {}, offset: 0, held: null, drawn: null, timer: 0, recent: [] };
  g = mine;
  try {
    const [plants, basket] = await Promise.all([server().gardenPlants(mine.world), server().gardenStart()]);
    if (g !== mine || !still()) return;
    heard(plants);
    g.plants = plants.plants.map(asPlant);
    g.basket = basket.basket || {};
  } catch (problem) {
    if (g === mine) g = null;
    return;
  }
  const assets = await game.app.module("render/assets.js");
  if (g !== mine || !still()) return;
  const phone = !(game.shown.view.quality || {}).shadows; // (Low quality: a phone's budget)
  g.drawn = drawGarden(game.shown, assets, phone ? { full: 50000, light: 20000 } : { full: 120000, light: 50000 });
  await landCheck();
  if (g !== mine || !still()) return;
  await starterBed();
  if (g !== mine || !still()) return;
  draw();
  g.timer = setInterval(draw, 60000); // (a plant moves on a stage while you watch)
  showButton();
  hotbar.changed();
}
function close() {
  opening++;
  const basket = document.getElementById("worldGardenBasket");
  if (basket) /** @type {HTMLDialogElement} */ (basket).close();
  if (!g) return;
  clearInterval(g.timer);
  if (g.drawn) g.drawn.remove();
  g = null;
  showButton();
  hotbar.changed();
}

// ----- Drawing -----
function shownAt(p) {
  const k = g.kinds.get(p.kind);
  const up = G.bringUpToDate(p, k, now());
  const stage = G.stageOf(up, k);
  const grownModel = GROWN[p.kind] || "garden.plant_sprout";
  const model = STAGE_MODEL[stage] || grownModel;
  return { up, k, stage, model, size: stage === "young" ? YOUNG : 1 };
}
function topAt(x, z) {
  const top = game.shown.topAt ? game.shown.topAt(x, z) : null;
  return top !== null && top !== undefined ? top : game.shown.groundAt(x, z) || 0;
}
// (where a plant's foot goes: its spot's soil; a plant off every spot (a bed moved before Build refused it) on what's there)
function soilAt(x, z, all) {
  let best = null;
  for (const s of all) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < 0.2 && (!best || d < best.d)) best = { d, y: s.y };
  }
  return best ? best.y : topAt(x, z);
}
function draw() {
  if (!g || !g.drawn || !game.shown) return;
  const all = spots();
  const t = now();
  const me = game.me ? game.me.spot() : { x: 0, z: 0 };
  g.drawnAt = { x: me.x, z: me.z };
  g.drawn.set(
    g.plants
      .map(function (p) {
        const s = shownAt(p);
        let h = 0;
        for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) % 997;
        const grownish = s.stage === "young" || s.stage === "grown";
        return { id: p.id, model: s.model, light: grownish ? "garden.plant_sprout" : s.model, lightSize: grownish ? s.size * 1.6 : s.size, x: p.x, y: soilAt(p.x, p.z, all), z: p.z, turn: (h / 997) * Math.PI * 2, size: s.size, wilted: G.wilted(s.up, t), d: Math.hypot(p.x - me.x, p.z - me.z) };
      })
      .sort((a, b) => a.d - b.d), // (nearest first: the level-of-detail budget (draw.js))
  );
  showButton();
}

// ----- Where: soil in front of you, or a bed's top; the plant nearest you -----
// Every bed's planting spots, in the island's metres (from each bed's footprint: however it's turned or sized)
function spots() {
  const out = [];
  for (const e of (game.shown && game.shown.entries) || []) {
    const offsets = SPOTS[e.a];
    if (!offsets || !game.shown.footOf) continue;
    const f = game.shown.footOf(e);
    for (const [fx, fz] of offsets) {
      const lx = fx * f.hx;
      const lz = fz * f.hz;
      out.push({ x: f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), y: f.y0 + (f.y1 - f.y0) * SOIL[e.a], z: f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r), bed: e });
    }
  }
  return out;
}
const taken = (s) => g.plants.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 0.3);
const onSpot = (x, z) => spots().some((s) => Math.hypot(s.x - x, s.z - z) < 0.2);
// (the free spot nearest you, in a bed you're by)
function freeSpot() {
  const me = game.me.spot();
  let best = null;
  for (const s of spots()) {
    const d = Math.hypot(s.x - me.x, s.z - me.z);
    if (d <= SPOT_REACH && !taken(s) && (!best || d < best.d)) best = Object.assign({ d }, s);
  }
  return best;
}
// The free garden bed (once per person, the server says): by your house, on clear, level land
async function starterBed() {
  const shown = game.shown;
  if ((shown.entries || []).some((e) => e.a === BED)) return;
  let first = false;
  try {
    first = await server().gardenClaimBed();
  } catch (problem) {
    return;
  }
  if (!first || !g || game.shown !== shown) return;
  const home = (shown.entries || []).find((e) => e.a === "sunrise.cottage");
  const [hx, hz] = home ? [home.x, home.z] : shown.toTiles(game.me.spot().x, game.me.spot().z);
  const [ox, oz] = shown.toTiles(0, 0);
  for (const [dx, dz] of [[7, 6], [-7, 6], [8, 0], [-8, 0], [0, 10], [7, -6], [-7, -6], [0, -10]]) {
    const tx = hx + dx;
    const tz = hz + dz;
    const x = tx - ox;
    const z = tz - oz;
    const heights = [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8], [0, 0]].map(([a, b]) => shown.groundAt(x + a, z + b));
    if (heights.some((h) => h === null || h === undefined)) continue;
    if (Math.max(...heights) - Math.min(...heights) > 0.35) continue; // (level enough)
    if ([[0, 0], [-1.8, -1.8], [1.8, 1.8], [-1.8, 1.8], [1.8, -1.8]].some(([a, b]) => shown.kindAt(Math.floor(tx + a), Math.floor(tz + b)) === "water" || shown.kindAt(Math.floor(tx + a), Math.floor(tz + b)) === null)) continue;
    if ((shown.entries || []).some((e) => Math.hypot(e.x - tx, e.z - tz) < 3.2)) continue; // (clear of things)
    await shown.ensure(BED);
    if (!g || game.shown !== shown) return;
    if (!shown.add({ a: BED, x: Math.round(tx * 2) / 2, z: Math.round(tz * 2) / 2, r: 0, w: 3.51 })) break;
    game.save.soon();
    say("Here's a garden bed by your house: stand by it with seeds, then Plant.");
    return;
  }
  say("There's no clear spot by your house for your garden bed: put one down from Build (Outdoors).");
}
function nearest() {
  if (!g || !game.me) return null;
  const s = game.me.spot();
  const fx = Math.sin(s.face);
  const fz = Math.cos(s.face);
  let best = null;
  let score = Infinity;
  for (const p of g.plants) {
    const dx = p.x - s.x;
    const dz = p.z - s.z;
    const d = Math.hypot(dx, dz);
    if (d > REACH) continue;
    const behind = d > 0.01 ? 1 - (dx * fx + dz * fz) / d : 0; // (0 straight ahead, 2 right behind)
    const sc = d + behind * 0.5;
    if (sc < score) (score = sc), (best = p);
  }
  return best;
}
// (what a plant is doing, in words)
function about(p) {
  const s = shownAt(p);
  const t = now();
  const words = [s.k.name];
  if (s.stage === "grown" && (s.k.kind === "veg" || s.up.fruit)) words.push(s.k.kind === "veg" ? "ready to harvest" : s.up.fruit + " ready to pick");
  else if (s.stage === "grown") words.push("grown");
  else words.push(s.stage === "seed" ? "just planted" : "growing");
  if (G.wilted(s.up, t)) words.push("thirsty: water it");
  else words.push("watered for " + Math.max(1, Math.round(G.wateredFor(s.up, t) / 3600)) + " more hour" + (G.wateredFor(s.up, t) > 5400 ? "s" : ""));
  return words.join(" · ");
}

// ----- The button by the stick: what holding this does here -----
function plan() {
  if (!g || !game.me || game.mode === "build") return null;
  const held = g.held;
  const p = nearest();
  if (held && held.startsWith("seed.")) return { verb: "Plant", icon: "sprout", run: () => plant(held.slice(5)) };
  if (held === "tool.can") return p ? { verb: "Water", icon: "droplet", run: () => water(p) } : { verb: "Water", icon: "droplet", run: () => say("Stand by a plant to water it.") };
  if (held === "tool.trowel") return p ? { verb: "Dig up", icon: "hand", run: () => dig(p) } : null;
  if (p) {
    const s = shownAt(p);
    if (s.stage === "grown" && (s.k.kind === "veg" || s.up.fruit)) return { verb: "Harvest", icon: "package", run: () => harvest(p) };
    return { verb: "Look", icon: "eye", run: () => say(about(p)) };
  }
  return null;
}
function showButton() {
  const b = document.getElementById("worldGarden");
  if (!b) return;
  const what = g ? plan() : null;
  b.hidden = !what;
  if (!what) return;
  const p = nearest();
  const words = what.verb + (p && what.verb !== "Plant" ? " " + g.kinds.get(p.kind).name.toLowerCase() : "");
  const label = b.querySelector(".worldActionLabel") || b.querySelector("span:last-child");
  if (label) label.textContent = what.verb;
  b.title = words;
  b.setAttribute("aria-label", words);
}
// The ring on the soil under what your tool will act on: the free spot your seeds go in, the plant you'd water, dig up or
// harvest (the product owner: "highlight the plant I'm removing or watering, otherwise I don't know which one")
function showRing() {
  if (!g || !g.drawn) return;
  const what = plan();
  let at = null;
  let colour = null;
  if (what && what.verb === "Plant") (at = freeSpot()), (colour = RING.plant);
  else if (what && what.verb !== "Look") {
    at = nearest();
    colour = what.verb === "Water" ? RING.water : what.verb === "Dig up" ? RING.dig : RING.harvest;
  }
  if (!at) {
    g.ringOn = null;
    return g.drawn.ring(0, 0, 0, null);
  }
  g.drawn.ring(at.x, soilAt(at.x, at.z, spots()), at.z, colour);
  g.ringOn = { x: at.x, z: at.z, colour };
}
function act() {
  const what = plan();
  if (what) what.run();
}
let saying = 0; // (the words go after a few seconds, if they're still ours)
/** @param {string} words @param {boolean} [problem] */
const say = (words, problem) => {
  app().say(words, false, Boolean(problem));
  clearTimeout(saying);
  saying = setTimeout(() => {
    const note = document.getElementById("worldNote");
    if (note && note.textContent === words) app().say("");
  }, 3500);
};
// (a server's refusal in its own words; anything else (no connection…) as Sunrise words it everywhere)
const failed = (problem) => say(app().friendlyError ? app().friendlyError(problem) : String((problem && problem.message) || problem), true);

// ----- The actions (each the server's answer drawn at once) -----
async function plant(kind) {
  const at = freeSpot();
  if (!at) {
    const me = game.me.spot();
    const near = spots().some((s) => Math.hypot(s.x - me.x, s.z - me.z) <= SPOT_REACH);
    return say(near ? "This bed's full: harvest something, or put down another bed (Build → Outdoors)." : "Seeds go in a garden bed: stand by one (there's one by your house).", true);
  }
  try {
    const answer = await server().gardenPlant(g.world, kind, Math.round(at.x * 100) / 100, Math.round(at.z * 100) / 100);
    if (!g) return;
    heard(answer);
    g.plants.push(asPlant(answer.plant));
    g.basket["seed." + kind] = Math.max(0, (g.basket["seed." + kind] || 1) - 1);
    if (!g.basket["seed." + kind]) g.held = null;
    used("seed." + kind);
    draw();
    hotbar.changed();
    say(g.kinds.get(kind).name + " planted. Water it every day or so.");
  } catch (problem) {
    failed(problem);
  }
}
async function water(p) {
  try {
    const answer = await server().gardenWater(g.world, p.id);
    if (!g) return;
    heard(answer);
    Object.assign(p, asPlant(answer.plant));
    draw();
    g.drawn.wiggle(p.id); // (a happy wiggle)
    say(g.kinds.get(p.kind).name + " watered: it's happy for a day.");
  } catch (problem) {
    failed(problem);
  }
}
async function harvest(p) {
  try {
    const answer = await server().gardenHarvest(g.world, p.id, request());
    heard(answer);
    if (!g) return;
    g.basket = answer.basket || {};
    used(p.kind);
    hotbar.changed();
    say(g.kinds.get(p.kind).name + " into your basket.");
  } catch (problem) {
    return failed(problem);
  }
  reloadPlants().catch(() => {}); // (the plants as they are now: if this fails, the next look gets them)
}
async function dig(p) {
  const s = shownAt(p);
  if (s.stage !== "seed" && !(await app().askYesNo("Dig up this " + s.k.name.toLowerCase() + "?", { words: s.stage === "grown" ? "It's grown: harvest it first, or it's gone." : "It's already growing: its seed won't come back.", yes: "Dig it up", danger: true }))) return;
  try {
    const answer = await server().gardenRemove(g.world, p.id);
    if (!g) return;
    heard(answer);
    g.basket = answer.basket || {};
    g.plants = g.plants.filter((x) => x.id !== p.id);
    draw();
    hotbar.changed();
  } catch (problem) {
    failed(problem);
  }
}
async function reloadPlants() {
  if (!g) return;
  const mine = g;
  const answer = await server().gardenPlants(mine.world);
  if (g !== mine) return;
  heard(answer);
  g.plants = answer.plants.map(asPlant);
  draw();
}

// ----- Plants and the land: ground that isn't soil any more (painted over, the island made again): seeds back -----
async function landCheck() {
  const lost = g.plants.filter((p) => !onSpot(p.x, p.z));
  if (!lost.length) return;
  // (asked first: the page's guess about the ground could be wrong, and grown plants would go)
  const mine = g;
  if (!(await app().askYesNo(lost.length + " plant" + (lost.length > 1 ? "s aren't" : " isn't") + " in a garden bed any more", { words: "Put " + (lost.length > 1 ? "their seeds" : "its seed") + " back in your basket? (Grown ones are lost: harvest them first if you can.)", yes: "Seeds back", no: "Leave them" }))) return;
  if (g !== mine) return;
  try {
    const answer = await server().gardenReturn(g.world, lost.map((p) => p.id));
    heard(answer);
    g.basket = answer.basket || {};
    g.plants = g.plants.filter((p) => !lost.includes(p));
    say((lost.length > 1 ? "Their seeds are" : "Its seed is") + " back in your basket.");
  } catch (problem) {
    // (asked again next time)
  }
}

// ----- The hotbar (Build draws it; the garden says what's in it) -----
function used(item) {
  g.recent = [item].concat(g.recent.filter((x) => x !== item)).slice(0, 20);
}
const hotbar = {
  slots() {
    if (!g) return null;
    const have = Object.entries(g.basket).filter(([, n]) => n > 0).map(([item]) => item);
    const order = have.slice(); // (as the basket has them: for the ones not used lately)
    const rank = (item) => (g.recent.includes(item) ? g.recent.indexOf(item) : 50 + order.indexOf(item));
    const items = have.sort((a, b) => rank(a) - rank(b)).map((item) => ({ id: item, name: nameOf(item), count: g.basket[item], model: GROWN[item.replace(/^seed\./, "").replace(/\.picked$/, "")] || null, icon: item.startsWith("seed.") ? "sprout" : null }));
    return TOOLS.map((t) => Object.assign({}, t, { held: g.held === t.id })).concat(items.map((i) => Object.assign(i, { held: g.held === i.id }))).slice(0, 9);
  },
  hold(n) {
    const slot = (hotbar.slots() || [])[n];
    if (!slot || !g) return;
    if (slot.id === "tool.basket") return openBasket();
    if (!slot.id.startsWith("tool.") && !slot.id.startsWith("seed.")) return openBasket(slot.id); // (a harvest: sell it)
    g.held = g.held === slot.id ? null : slot.id;
    used(slot.id);
    hotbar.changed();
    showButton();
    if (g.held) say(slot.name + ": " + (slot.id.startsWith("seed.") ? "stand by your garden bed, then Plant." : slot.id === "tool.can" ? "stand by a plant, then Water." : "stand by a plant, then Dig up."));
  },
  changed() {
    try {
      game.ask("build").hotbarShow();
    } catch (problem) {
      // (Build not there: nothing to draw)
    }
  },
};

// ----- The seed shop (the Shop window's Seeds tab: features/coins hosts it, the garden fills it) -----
const minutes = (s) => (s < 3600 ? Math.round(s / 60) + " min" : s < 86400 ? Math.round(s / 360) / 10 + " h" : Math.round(s / 8640) / 10 + " days");
function fillSeedShop(body) {
  if (!g) return;
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Seeds for your garden bed: plant them, water them every day or so, and harvest what grows.";
  const grid = document.createElement("div");
  grid.className = "worldSeedGrid";
  for (const k of g.kinds.values()) {
    if (k.kind === "tree") continue; // (trees: stage 3)
    const card = document.createElement("div");
    card.className = "worldSeedCard";
    card.dataset.seed = k.id;
    const pic = document.createElement("span");
    pic.className = "worldSeedPic";
    const img = document.createElement("img");
    img.alt = "";
    img.width = 72;
    img.height = 72;
    pic.appendChild(img);
    if (GROWN[k.id]) Promise.resolve(game.ask("build").picture(GROWN[k.id], 0.6)).then((url) => url && (img.src = url)).catch(() => {});
    const name = document.createElement("b");
    name.textContent = k.name;
    const facts = document.createElement("span");
    facts.className = "worldSeedFacts";
    facts.textContent = "Grows in " + minutes(k.stages[2]) + " · " + (k.kind === "flower" ? "a flower that stays" : k.kind === "fruit" ? k.yield + " to pick, again and again · " + k.sell_price + " coins each" : "sells for " + k.sell_price + " coins");
    const have = document.createElement("span");
    have.className = "worldSeedHave";
    have.textContent = "You have " + (g.basket["seed." + k.id] || 0);
    const buttons = document.createElement("span");
    buttons.className = "worldSeedButtons";
    for (const n of [1, 5]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.buy = String(n);
      b.textContent = "Buy " + n + " · " + k.seed_price * n + " coins";
      b.addEventListener("click", async function () {
        try {
          const answer = await server().gardenBuySeeds(k.id, n);
          if (!g) return;
          heard(answer);
          g.basket = answer.basket || {};
          if (Number.isFinite(answer.coins)) {
            game.owned.setCoins(answer.coins);
            game.emit("owned:changed", {});
          }
          have.textContent = "You have " + (g.basket["seed." + k.id] || 0);
          hotbar.changed();
          say(n + " " + k.name.toLowerCase() + " seed" + (n > 1 ? "s" : "") + " in your basket.");
        } catch (problem) {
          failed(problem);
        }
      });
      buttons.appendChild(b);
    }
    card.append(pic, name, facts, have, buttons);
    grid.appendChild(card);
  }
  body.append(about, grid);
}

// The seed shop: the Shop window at its Seeds tab; or, if the Shop can't open (your coins didn't load), the seeds on
// their own (buying them goes through the garden's server functions either way)
function openSeedShop() {
  if (game.coinData) {
    try {
      return game.ask("coins").openCoins("seeds");
    } catch (problem) {
      // (no coins feature: the seeds on their own, below)
    }
  }
  if (!g || document.getElementById("worldSeedShop")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "worldSeedShop";
  dialog.className = "worldGardenBasket";
  dialog.setAttribute("aria-label", "Seeds");
  const h = document.createElement("h3");
  h.textContent = "Seeds";
  const body = document.createElement("div");
  fillSeedShop(body);
  const close = document.createElement("button");
  close.type = "button";
  close.className = "primary";
  close.textContent = "Close";
  close.addEventListener("click", () => dialog.close());
  dialog.append(h, body, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}

// ----- The basket: your seeds and harvests; sell; the seed shop -----
async function openBasket(focus) {
  if (!g || document.getElementById("worldGardenBasket")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "worldGardenBasket";
  dialog.className = "worldGardenBasket";
  dialog.setAttribute("aria-label", "Your basket");
  document.body.appendChild(dialog);
  const show = function () {
    if (!g) return dialog.close();
    dialog.textContent = "";
    const h = document.createElement("h3");
    h.textContent = "Your basket";
    const list = document.createElement("div");
    list.className = "worldGardenItems";
    const have = Object.entries(g.basket).filter(([, n]) => n > 0);
    if (!have.length) {
      const p = document.createElement("p");
      p.textContent = "Nothing in it yet: buy some seeds below, plant them on soil, and harvest what grows.";
      list.appendChild(p);
    }
    for (const [item, n] of have) {
      const row = document.createElement("div");
      row.className = "worldGardenItem";
      row.dataset.item = item;
      const words = document.createElement("span");
      words.textContent = nameOf(item) + " × " + n;
      row.appendChild(words);
      const k = g.kinds.get(item.replace(/\.picked$/, ""));
      if (!item.startsWith("seed.") && k && k.sell_price > 0) {
        const each = item.endsWith(".picked") ? Math.max(1, Math.floor(k.sell_price / 2)) : k.sell_price;
        for (const [count, label] of [[1, "Sell 1 (" + each + ")"], [n, "Sell all (" + each * n + ")"]].slice(0, n > 1 ? 2 : 1)) {
          const b = document.createElement("button");
          b.type = "button";
          b.dataset.sell = String(count);
          b.textContent = label;
          b.addEventListener("click", () => sell(item, count));
          row.appendChild(b);
        }
      }
      list.appendChild(row);
      if (item === focus) row.classList.add("focus");
    }
    const shop = document.createElement("button");
    shop.type = "button";
    shop.dataset.shop = "seeds";
    shop.textContent = "Shop for seeds";
    shop.addEventListener("click", function () {
      dialog.close();
      openSeedShop();
    });
    const close = document.createElement("button");
    close.type = "button";
    close.className = "primary";
    close.textContent = "Close";
    close.addEventListener("click", () => dialog.close());
    dialog.append(h, list, shop, close);
  };
  const coins = (answer) => {
    if (Number.isFinite(answer.coins)) {
      game.owned.setCoins(answer.coins);
      game.emit("owned:changed", {});
    }
  };
  const sell = async function (item, n) {
    try {
      const answer = await server().gardenSell(item, n, request());
      heard(answer);
      g.basket = answer.basket || {};
      coins(answer);
      if (answer.paid) say("Sold for " + answer.paid + " coins.");
      hotbar.changed();
      show();
    } catch (problem) {
      failed(problem);
    }
  };
  dialog.addEventListener("close", () => dialog.remove());
  show();
  dialog.showModal();
}

export default {
  name: "garden",
  maps: ["myLand"],
  setup(gm) {
    game = gm;
    gm.ui.playButton({ id: "worldGarden", label: "Garden", title: "Garden", ariaLabel: "Garden", className: "worldAction worldGardenUse", icon: "sprout", run: act, order: 25, hidden: true });
  },
  async open(gm) {
    game = gm;
    await open();
  },
  tick(gm, dt) {
    // (the button says what it would do here, and the ring shows on what: cheap, a few times a second)
    if (!g) return;
    if (g.drawn) g.drawn.tick(dt);
    g.ticks = ((g.ticks || 0) + 1) % 10;
    if (g.ticks) return;
    showButton();
    showRing();
    // (walked a way: the nearest plants in full again)
    const s = game.me && game.me.spot();
    if (s && g.drawnAt && Math.hypot(s.x - g.drawnAt.x, s.z - g.drawnAt.z) > 6) draw();
  },
  mode() {
    showButton();
    showRing();
    hotbar.changed();
  },
  close() {
    close();
  },
  // (what Build and the tests ask of it)
  hotbar: () => hotbar.slots(),
  holdSlot: (n) => hotbar.hold(n),
  held: () => (g ? g.held : null),
  plantsAt(x, z, r) {
    // (plants within r of a point, in the island's metres: Build won't change the ground under them)
    return g ? g.plants.filter((p) => Math.hypot(p.x - x, p.z - z) <= r).map((p) => p.id) : [];
  },
  openBasket: () => openBasket(),
  available: () => Boolean(g),
  fillSeedShop: (body) => fillSeedShop(body),
  openSeedShop: () => openSeedShop(),
  reload: () => (g ? reloadPlants() : null), // (the plants asked for again: the tests, after moving the pretend clock)
  get state() {
    return g;
  },
};
