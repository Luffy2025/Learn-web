// Sunrise World: the World screen (docs/WORLD-PLAN.md, phases 1 to 3)
//
// Dashboard → My World: your own island, in 3D. The first time, Sunrise
// makes you a starter island (sand, grass, a path, a cottage, trees, a
// dock) and saves it (update 30: worlds, world_chunks), so it's the same
// on every device. Drag to look around, pinch or scroll to zoom.
// Phase 2: you're there too, as your avatar (js/world/avatar.js): walk,
// run, jump and sit (js/world/walk.js), with the keys on a computer or the
// stick and buttons on a phone. The person button: your look (who you are,
// hat, cape and its colour), saved with your island (worlds.settings.avatar).
// Phase 3: Build (the hammer button): the tray of things (Nature, Build,
// Furniture, Decorations, Outdoors), Paint, Height, Undo and Redo
// (js/world/build.js); every change is saved a moment later, piece by
// piece, carefully (if another device changed a piece, you get the newest).
// The map button: your island from above, your named places, go there.
// ⋮: the picture quality (Low, Medium, High: kept on this device), and who
// made the models.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

let worldNow = null; // { id, name, settings, chunks }
let worldShown = null; // the 3D view (js/world/view.js showWorld)
let worldWalk = null; // you, walking (js/world/walk.js startWalking)
let worldParts = null; // the modules: { avatar, walk, view, assetsBase }
let worldMode = "play"; // play | build
let worldBuilder = null; // Build mode (js/world/build.js startBuilding)
let worldSaveTimer = null;
let worldSaving = null; // (a save going on: a Promise)
let worldOpening = false;

// ----- Dashboard: the My World card -----
function worldCard() {
  const card = document.createElement("button");
  card.type = "button";
  card.id = "worldCard";
  card.className = "worldCard";
  const picture = document.createElement("span");
  picture.className = "worldCardPicture";
  picture.setAttribute("aria-hidden", "true");
  const words = document.createElement("span");
  words.className = "worldCardWords";
  const title = document.createElement("b");
  title.textContent = "My World";
  const about = document.createElement("small");
  about.textContent = "Your own island in 3D: walk around it as your avatar, build on it, and do quests for coins to spend in the shop.";
  words.append(title, about);
  const go = document.createElement("span");
  go.className = "gamePlay";
  go.append(document.createTextNode("Open "), iconElement("chevron-right"));
  card.append(picture, words, go);
  card.addEventListener("click", openWorld);
  return card;
}
function showWorldCard() {
  const page = document.getElementById("dashboardPage");
  if (!page || document.getElementById("worldCard")) return;
  const hero = page.querySelector(".dashboardHero");
  if (hero) hero.after(worldCard());
  else page.prepend(worldCard());
}
showWorldCard();

// ----- The starter world -----
// Your island in the middle (as it always was: the only part saved at the
// start), and round it, across a narrow channel, a big mainland: mountains
// in the north, a forest in the east, a lake in the west, a farm, meadows,
// beaches (96 × 96 tiles). Past its coast, over the sea on three sand
// causeways, the open world: 16 × 16 km, worked out from the world's seed
// as you go (js/world/terrain.js). Nothing but your island is saved until
// you change something: then only that piece.
function worldStarter() {
  const island = worldStarterIsland();
  worldCauseways(island);
  return island;
}
// The middle of every world (your island and the mainland), as made: "cx,cz" → data
let worldHomeCache = null;
function worldHomePieces() {
  if (worldHomeCache) return worldHomeCache;
  const pieces = new Map();
  for (const c of worldMainland([]).concat(worldStarter())) pieces.set(c.cx + "," + c.cz, c.data);
  worldHomeCache = pieces;
  return pieces;
}
// This world's land (its seed: from its id, so every world has one, the same on every device)
let worldLandNow = null;
async function worldLand() {
  const terrain = await worldModule("terrain.js");
  const s = worldNow.settings || {};
  const seed = Number.isInteger(s.seed) ? s.seed >>> 0 : terrain.seedOf(worldNow.id);
  const km = [16, 32, 64].includes(s.km) ? s.km : terrain.WORLD_KM;
  const key = seed + ":" + km;
  if (!worldLandNow || worldLandNow.key !== key) worldLandNow = { key, land: terrain.makeLand(seed, worldHomePieces(), km) };
  return worldLandNow.land;
}
// How far you see (pieces of 16 tiles each way): by picture quality, nearer or further (kept on this device)
function worldDistance() {
  const base = { low: 3, medium: 4, high: 5 }[worldQuality()] || 4;
  const pick = localStorage.getItem("sunrise-world-distance");
  return pick === "near" ? base - 1 : pick === "far" ? Math.min(8, base + 2) : base;
}
// (the causeways east and west from your island's beach to the mainland:
// the part in your island's own pieces; true if any tile changed)
function worldCauseways(island) {
  let changed = false;
  for (const c of island) {
    if (c.cz !== 0 && c.cz !== 1) continue;
    const t = c.data.tiles.split("");
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const gi = c.cx * 16 + i;
        const gj = c.cz * 16 + j;
        if (Math.abs(gj + 0.5 - 16) < 1.3 && (gi >= 27 || gi <= 4) && t[j * 16 + i] === ".") {
          t[j * 16 + i] = "p";
          changed = true;
        }
      }
    c.data = Object.assign({}, c.data, { tiles: t.join("") });
  }
  return changed;
}
function worldStarterIsland() {
  const N = 32; // (2 × 2 chunks)
  const tiles = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(i + 0.5 - 16, (j + 0.5 - 16) * 1.12);
      let t = ".";
      if (d < 12.6) t = "s";
      if (d < 10.4) t = "g";
      // a path from the cottage's door down to the dock
      if (t !== "." && (i === 15 || i === 16) && j >= 13 && j <= 27) t = d < 10.4 ? "p" : "s";
      tiles.push(t);
    }
  const objects = [];
  const thing = (a, x, z, r, w) => objects.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round((r || 0) * 100) / 100, w: w || 1 });
  thing("sunrise.cottage", 16, 10.4, 0, 1);
  thing("sunrise.dock", 16, 29.6, 0, 6);
  thing("city.bench", 19.4, 16.2, -Math.PI / 2, 1.6);
  thing("city.streetlight", 14, 18, 0, 0.5);
  thing("city.streetlight", 14, 24, 0, 0.5);
  thing("furniture.table_small", 11.2, 15.6, 0, 0.9);
  thing("furniture.chair_A_wood", 10.2, 15.4, Math.PI / 2, 0.7);
  thing("furniture.chair_A_wood", 12.2, 15.8, -Math.PI / 2, 0.7);
  thing("city.bush", 12.4, 11.6, 0, 1.1);
  thing("city.bush", 19.6, 11.4, 0.5, 1.0);
  thing("city.bush", 21.2, 20.2, 1, 1.1);
  // trees, pines and rocks, kept off the cottage, the path and the dock
  let seed = 20261227;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const free = (x, z, gap) => {
    if (x > 12.5 && x < 19.5 && z > 7.5 && z < 13.8) return false; // (the cottage)
    if (x > 14 && x < 18 && z > 12.5) return false; // (the path)
    if (x > 9 && x < 13.5 && z > 14 && z < 17.5) return false; // (the table)
    return !objects.some((o) => Math.hypot(o.x - x, o.z - z) < gap);
  };
  const scatter = (a, n, onSand, gap, sizes) => {
    for (let tries = 0, made = 0; made < n && tries < 400; tries++) {
      const x = 4 + rand() * 24;
      const z = 4 + rand() * 24;
      const t = tiles[Math.floor(z) * N + Math.floor(x)];
      if (!(onSand ? t === "s" || t === "g" : t === "g") || !free(x, z, gap)) continue;
      thing(a, x, z, rand() * 6.28, sizes[0] + rand() * (sizes[1] - sizes[0]));
      made++;
    }
  };
  scatter("nature.tree", 13, false, 1.8, [0.85, 1.25]);
  scatter("nature.pine", 8, false, 1.6, [0.9, 1.3]);
  scatter("nature.rock", 9, true, 1.2, [0.6, 1.3]);
  // Into 4 chunks of 16 × 16
  const chunks = [];
  for (let cz = 0; cz < 2; cz++)
    for (let cx = 0; cx < 2; cx++) {
      let t = "";
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) t += tiles[(cz * 16 + j) * N + cx * 16 + i];
      const mine = objects
        .filter((o) => Math.floor(o.x / 16) === cx && Math.floor(o.z / 16) === cz)
        .map((o) => Object.assign({}, o, { x: Math.round((o.x - cx * 16) * 100) / 100, z: Math.round((o.z - cz * 16) * 100) / 100 }));
      chunks.push({ cx, cz, data: { v: 1, tiles: t, objects: mine } });
    }
  return chunks;
}
// A world from before the big world (once): the causeways onto your
// island's beach, and on over the sea to the open land, in the pieces that
// were saved (only where it's still sea there). The mainland round your
// island isn't saved any more: it's worked out, like the rest.
async function worldUpgrade(id, chunks) {
  const home = worldHomePieces();
  const changed = [];
  const island = chunks.filter((c) => (c.cx === 0 || c.cx === 1) && (c.cz === 0 || c.cz === 1)).map((c) => ({ cx: c.cx, cz: c.cz, data: JSON.parse(JSON.stringify(c.data)), updated_at: c.updated_at }));
  const before = island.map((c) => c.data.tiles);
  worldCauseways(island);
  island.forEach((c, n) => c.data.tiles !== before[n] && changed.push(c));
  for (const c of chunks) {
    const want = home.get(c.cx + "," + c.cz);
    if (!want || island.some((m) => m.cx === c.cx && m.cz === c.cz) || !c.data || typeof c.data.tiles !== "string") continue;
    const t = c.data.tiles.split("");
    let any = false;
    for (let n = 0; n < t.length; n++)
      if (t[n] === "." && want.tiles[n] === "p") {
        t[n] = "p";
        any = true;
      }
    if (any) changed.push({ cx: c.cx, cz: c.cz, data: Object.assign({}, c.data, { tiles: t.join("") }), updated_at: c.updated_at });
  }
  if (!changed.length) return chunks;
  try {
    for (const c of changed) await Server.saveChunk(id, c.cx, c.cz, c.data, c.updated_at);
    return await Server.worldChunks(id);
  } catch (problem) {
    return chunks; // (as it was: it'll try again next time)
  }
}
// The mainland round your island: the pieces from -2 to 3 (tiles -32 to 63)
// that aren't there yet. The same land every time (it's worked out, not random).
function worldMainland(have) {
  const has = new Set(have.map((c) => c.cx + "," + c.cz));
  // (soft bumpy noise, the same for the same spot)
  const hash = (x, y) => {
    let h = (x * 374761393 + y * 668265263) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const smooth = (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u;
    const b = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u;
    return a + (b - a) * v;
  };
  const noise = (i, j) => smooth(i / 9, j / 9) * 0.65 + smooth(i / 4, j / 4 + 50) * 0.35; // (0 … 1)
  const lake = { x: -17, z: 22, r: 4.6 };
  const farm = { x0: 39, x1: 47, z0: 6, z1: 12 };
  const tileAt = function (i, j) {
    const dx = i + 0.5 - 16;
    const dz = j + 0.5 - 16;
    const r = Math.hypot(dx, dz);
    const n = noise(i, j) * 2 - 1;
    const inner = 23.5 + n * 1.2; // (the channel round your island: past its square pieces)
    const outer = 42 + n * 3.5; // (the mainland's coast)
    // (the causeways across the channel: east and west)
    if (Math.abs(dz) < 1.3 && (i >= 26 || i <= 5) && r < inner + 1.5) return { t: "p", h: 0 };
    // (part 3: and on from the coast, over the sea to the open world: east, west and north)
    if (r > outer - 1.5 && ((Math.abs(dz) < 1.3 && Math.abs(dx) > 20) || (dz < -20 && Math.abs(dx) < 1.3))) return { t: "p", h: 0 };
    if (r < inner || r > outer) return { t: ".", h: 0 };
    // (a bay to the south: the dock looks out to the open sea)
    if (dz > 0 && Math.abs(dx) < 9 + dz * 0.35) return { t: ".", h: 0 };
    // (the lake, with a sandy edge)
    const dl = Math.hypot(i + 0.5 - lake.x, j + 0.5 - lake.z) + n * 0.8;
    if (dl < lake.r) return { t: ".", h: 0 };
    if (dl < lake.r + 1.2) return { t: "s", h: 0 };
    // (beaches: by the sea, the bay and the channel)
    const beach = r > outer - 2.2 || r < inner + 1.4 || (dz > 0 && Math.abs(dx) < 11 + dz * 0.35);
    // (the mountains, in the north: terraces of rock, snow on top)
    let h = 0;
    if (dz < -20) {
      // (peaks and ridges: high in the middle of the north, lower to the sides and the coast)
      const ridge = (smooth(i / 5, j / 5 + 20) - 0.5) * 4;
      let m = (-dz - 21) / 1.3 + n * 2.2 + ridge - Math.max(0, Math.abs(dx) - 13) / 1.6;
      m = Math.min(m, (outer - r - 1.2) * 1.4); // (down to the coast)
      h = Math.max(0, Math.min(9, Math.floor(m)));
    }
    if (h >= 7) return { t: "w", h };
    if (h >= 4) return { t: "k", h };
    if (h > 0) return { t: "g", h };
    if (beach) return { t: "s", h: 0 };
    // (the farm's field)
    if (i >= farm.x0 && i <= farm.x1 && j >= farm.z0 && j <= farm.z1) return { t: (i - farm.x0) % 3 === 2 ? "g" : "d", h: 0 };
    return { t: "g", h: 0 };
  };
  // The tiles of every piece we'll make
  const tiles = new Map();
  for (let j = -32; j < 64; j++) for (let i = -32; i < 64; i++) tiles.set(i + "," + j, tileAt(i, j));
  const t = (i, j) => tiles.get(Math.floor(i) + "," + Math.floor(j)) || { t: ".", h: 0 };
  // Things: forest, meadow trees, flowers, rocks, the farm, animals
  const objects = [];
  let seed = 20261215;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const put = (a, x, z, r, w) => objects.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round((r || 0) * 100) / 100, w: Math.round((w || 1) * 100) / 100 });
  const near = (x, z, gap) => objects.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.z - z) < gap && Math.hypot(o.x - x, o.z - z) < gap);
  const onMain = (x, z) => Math.hypot(x - 16, z - 16) > 24;
  const inFarm = (x, z) => x > farm.x0 - 2 && x < farm.x1 + 3 && z > farm.z0 - 3 && z < farm.z1 + 3;
  for (let n = 0; n < 2600; n++) {
    const x = -31 + rand() * 94;
    const z = -31 + rand() * 94;
    if (!onMain(x, z) || inFarm(x, z)) continue;
    const here = t(x, z);
    const dx = x - 16;
    const dz = z - 16;
    if (here.t === "g" && here.h === 0) {
      // (the forest in the east: thick; elsewhere: here and there, with room to build)
      const forest = dx > 17 && dz < 8;
      const p = forest ? 0.55 : 0.07;
      if (rand() < p && !near(x, z, forest ? 1.5 : 2.6)) put(rand() < (forest ? 0.45 : 0.3) ? "nature.pine" : "nature.tree", x, z, rand() * 6.28, 0.85 + rand() * 0.5);
      else if (!forest && rand() < 0.04 && !near(x, z, 1.8)) put("nature.flowers", x, z, rand() * 6.28, 0.9 + rand() * 0.4);
      else if (rand() < 0.012 && !near(x, z, 1.5)) put("nature.bush", x, z, rand() * 6.28, 0.8 + rand() * 0.4);
    } else if ((here.t === "g" && here.h <= 3) && rand() < 0.2 && !near(x, z, 1.8)) put("nature.pine", x, z, rand() * 6.28, 0.8 + rand() * 0.4);
    else if ((here.t === "k" || here.t === "s") && rand() < 0.03 && !near(x, z, 1.6)) put("nature.rock", x, z, rand() * 6.28, 0.7 + rand() * 0.8);
  }
  // the farm: a fence round the field, a windmill, animals
  for (let x = farm.x0; x <= farm.x1; x++) {
    put("kit.fence", x + 0.5, farm.z0 + 0.5, 0, 1);
    put("kit.fence", x + 0.5, farm.z1 + 0.5, Math.PI, 1);
  }
  for (let z = farm.z0; z <= farm.z1; z++) {
    put("kit.fence", farm.x0 + 0.5, z + 0.5, Math.PI / 2, 1);
    if (z !== Math.round((farm.z0 + farm.z1) / 2)) put("kit.fence", farm.x1 + 0.5, z + 0.5, -Math.PI / 2, 1);
  }
  put("sunrise.windmill", farm.x1 + 3.5, farm.z0 - 1.5, -0.6, 1);
  for (const [a, x, z] of [["animal.sheep", 38.5, 20.5], ["animal.sheep", 39.8, 21.6], ["animal.sheep", 37.6, 22.4], ["animal.cow", 44, 17.5], ["animal.pig", 46.5, 15.5], ["animal.horse", 42, 24], ["animal.chick", 41.5, 14.2], ["animal.chick", 42.2, 14.8]]) put(a, x, z, rand() * 6.28, 1);
  // ducks on the lake; deer and a fox in the forest; an alpaca at the farm
  for (let n = 0; n < 3; n++) put("animal.duck", lake.x + Math.sin(n * 2.1) * 2, lake.z + Math.cos(n * 2.1) * 2, n * 2, 1);
  for (const [a, x, z] of [["animal.deer", 44, -4], ["animal.deer", 46.5, -2], ["animal.fox", 40, 0.5], ["animal.alpaca", 36.5, 14.5]]) put(a, x, z, rand() * 6.28, 1);
  // Into pieces of 16 × 16 (not your island's, not ones that are there)
  const chunks = [];
  for (let cz = -2; cz <= 3; cz++)
    for (let cx = -2; cx <= 3; cx++) {
      if ((cx === 0 || cx === 1) && (cz === 0 || cz === 1)) continue; // (your island)
      if (has.has(cx + "," + cz)) continue;
      let tt = "";
      let hh = "";
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 16; i++) {
          const k = tiles.get(cx * 16 + i + "," + (cz * 16 + j));
          tt += k.t;
          hh += k.h;
        }
      const mine = objects
        .filter((o) => Math.floor(o.x / 16) === cx && Math.floor(o.z / 16) === cz)
        .map((o) => Object.assign({}, o, { x: Math.round((o.x - cx * 16) * 100) / 100, z: Math.round((o.z - cz * 16) * 100) / 100 }));
      const data = { v: 1, tiles: tt, objects: mine };
      if (/[1-9]/.test(hh)) data.heights = hh;
      chunks.push({ cx, cz, data });
    }
  return chunks;
}

// ----- Opening World -----
function worldQuality() {
  const saved = localStorage.getItem("sunrise-world-quality");
  if (["low", "medium", "high"].includes(saved)) return saved;
  // (phones: low, so it stays smooth; big tablets: a little lighter; computers: the best)
  if (window.matchMedia("(pointer: coarse) and (max-width: 1023px), (pointer: coarse) and (max-height: 560px)").matches) return "low";
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high";
}
function worldHas3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch (problem) {
    return false;
  }
}
async function openWorld() {
  if (worldOpening || !currentUser) return;
  if (worldShown) {
    // (from a friend's island: back to yours)
    await worldSaveNow();
    worldStop();
  }
  worldOpening = true;
  worldBuild();
  showScreen("world");
  worldSays("Getting your island ready…", true);
  try {
    let worlds = await Server.myWorlds();
    if (!worlds.length) {
      // The first time: a starter island, saved straight away
      worldSays("Making your island…", true);
      await Server.createWorld("My island", worldStarter());
      worlds = await Server.myWorlds();
    }
    const w = worlds[0];
    let chunks = await Server.worldChunks(w.id);
    // (a world made before the big world: the causeways out to the open land, once)
    if (!(w.settings && w.settings.big >= 2)) {
      chunks = await worldUpgrade(w.id, chunks);
      w.settings = Object.assign({}, w.settings, { big: 2 });
      try {
        await Server.saveWorld(w.id, { settings: w.settings });
      } catch (problem) {
        // (next time, then)
      }
    }
    worldNow = { id: w.id, name: w.name, settings: w.settings || {}, chunks, owner: currentUser.id, visiting: false, canBuild: true, visitors: w.visitors || "friends" };
    worldNow.inside = worldWasInside(w.id) && chunks.some((c) => c.cx === 16 && c.cz === 16);
    // (the room you were in, if it's still there)
    const was = worldWasInside(w.id, true);
    worldNow.room = worldNow.inside && chunks.some((c) => c.cx === was && c.cz === 16) ? was : 16;
    worldMyLook = (w.settings || {}).avatar || null;
    document.getElementById("worldName").value = w.name;
    await worldShow();
  } catch (problem) {
    const words = /worlds|relation|schema cache/.test(String(problem && problem.message)) ? "World needs the server's update 30 first (supabase/updates/update-30-world.sql)." : friendlyError(problem);
    worldSays(words, false, true);
  }
  worldOpening = false;
}
// A World module (an ES module, next to this file, the same version)
function worldModule(name) {
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const version = (base.split("?")[1] || "").replace(/^v=/, "");
  return import(new URL(name + (version ? "?v=" + version : ""), base).href);
}
// Where you were (your spot and the camera), kept on this device for next time
// (inside your home and out on the island: each its own "where you were")
const worldPlaceKey = () => worldNow.id + (worldNow.inside ? ":home" + (worldNow.room && worldNow.room !== 16 ? ":" + worldNow.room : "") : "");
function worldPlace() {
  try {
    const place = (JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {})[worldPlaceKey()];
    return place && place.spot ? place : null; // (phase 1 only kept the camera: start fresh)
  } catch (problem) {
    return null;
  }
}
function worldWasInside(id, room) {
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
    return room ? Number(all[id + ":room"]) || 16 : Boolean(all[id + ":in"]);
  } catch (problem) {
    return room ? 16 : false;
  }
}
function worldKeepPlace() {
  if (!worldShown || !worldWalk || !worldNow) return;
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
    const spot = worldWalk.spot();
    all[worldPlaceKey()] = Object.assign(worldShown.camera(), { spot: { x: spot.x, z: spot.z, face: spot.face } });
    all[worldNow.id + ":in"] = Boolean(worldNow.inside); // (left from inside your home: you come back there)
    all[worldNow.id + ":room"] = worldNow.room || 16; // (…in the same room)
    localStorage.setItem("sunrise-world-camera", JSON.stringify(all));
  } catch (problem) {
    // (private browsing)
  }
}
function worldStop() {
  worldKeepPlace();
  worldStopAdventure();
  worldLeave();
  worldPetStop();
  clearInterval(worldLookTimer);
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  worldModeShown("play");
  if (worldShown && worldNow && !worldStopKeepChunks) {
    // (with your changes: the island's pieces, or your home's, and the others as they were)
    const now = worldShown.allChunks();
    worldNow.chunks = worldNow.chunks.filter((c) => !now.some((n) => n.cx === c.cx && n.cz === c.cz)).concat(now);
  }
  worldStopKeepChunks = false;
  if (worldWalk) worldWalk.stop();
  worldWalk = null;
  if (worldShown) worldShown.stop();
  worldShown = null;
  worldMiniShow(); // (no little map while there's no island)
  worldHotbarShow.made = "";
  worldHotbarShow();
}
// Show it in 3D (again, after the quality changes)
async function worldShow() {
  await worldSaveNow();
  worldStop();
  const holder = document.getElementById("worldView");
  holder.textContent = "";
  if (!worldHas3D()) {
    worldSays("This device can't show 3D worlds (its browser has 3D graphics, called WebGL, turned off or missing). Try another device, or a newer browser.", false, true);
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.id = "worldCanvas";
  canvas.setAttribute("aria-label", "Your island, in 3D. Drag to look around, pinch or scroll to zoom.");
  holder.appendChild(canvas);
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const assetsBase = new URL("../../assets/world/", base).href;
  try {
    const [view, avatar, walk] = await Promise.all([worldModule("view.js"), worldModule("avatar.js"), worldModule("walk.js")]);
    worldParts = { avatar, walk, view, assetsBase };
    // (coming in or out of your home: by the door; otherwise where you were)
    const place = worldComing ? null : worldPlace();
    worldLinkData = null; // (your drawings, games… fetched again: the newest)
    worldModelList = null; // (your models: fetched again)
    worldVisitModels = null;
    // (the big world: the land near where you'll be is made first)
    const land = worldNow.inside ? null : await worldLand();
    const near = worldComing ? { x: 16, z: 13.5 } : place && place.spot ? { x: place.spot.x + 16, z: place.spot.z + 16 } : null;
    const shown = await view.showWorld(canvas, Object.assign({ chunks: worldNow.chunks, quality: worldQuality(), assetsBase, links: worldLink, customModel: worldModelData, home: worldNow.inside ? worldNow.room || 16 : false, land, near, distance: worldDistance() }, await worldLookNow()));
    if (!holder.contains(canvas)) {
      shown.stop(); // (closed, or shown again, while it was loading)
      return;
    }
    worldShown = shown;
    worldLoadCoins();
    worldSays("Getting your avatar ready…", true);
    let me;
    try {
      me = await avatar.makeAvatar(assetsBase, worldNow.visiting ? worldMyLook : worldNow.settings.avatar);
    } catch (problem) {
      // (the island without you: you can still look around it)
      worldSays("Couldn't load your avatar (" + (problem && problem.message ? problem.message : "something went wrong") + "). Try again later; you can still look around.", false, true);
      document.getElementById("worldHint").hidden = false;
      return;
    }
    if (worldShown !== shown) return;
    worldWalk = walk.startWalking(shown, me, {
      start: worldComing ? shown.comeIn(worldComingFrom) : place && place.spot,
      camera: worldComing ? null : place,
      indoor: Boolean(worldNow.inside),
      followCamera: localStorage.getItem("sunrise-world-follow") !== "off",
      onLeave: worldGoOutside,
      onRoom: worldGoRoom,
      stick: document.getElementById("worldStick"),
      jump: document.getElementById("worldJump"),
      sit: document.getElementById("worldSit"),
      onNear: worldSeatChanged,
      onUse: (u) => worldUseThing(u),
      onVehicle: worldVehicleLeft,
    });
    worldComing = false;
    worldComingFrom = null;
    worldApplyLook(); // (lamps on at night…)
    worldPetStart(); // (your pet, if you have one)
    worldSays("");
    worldModeShown("play");
    document.getElementById("worldHint").hidden = false;
    worldStartAdventure();
    worldJoin(); // (anyone else here: see each other)
  } catch (problem) {
    worldSays("Couldn't show your island: " + (problem && problem.message ? problem.message : "something went wrong") + ".", false, true);
  }
}
async function closeWorld() {
  await worldSaveNow(); // (your last changes first)
  worldStop(); // (where you were, kept for next time, on this device)
  const holder = document.getElementById("worldView");
  if (holder) holder.textContent = "";
  const play = document.getElementById("worldPlay");
  if (play) play.hidden = true;
  openApp("dashboard");
}
// The Sit button: Sit (on a seat when one's close), or Stand up
function worldSeatChanged(what) {
  const button = document.getElementById("worldSit");
  if (!button) return;
  // (an arcade machine close by: Play)
  worldUseNow = what.use || null;
  const use = document.getElementById("worldUse");
  use.hidden = !worldUseNow;
  if (worldUseNow) {
    const verb = worldUseNow.verb
      ? { talk: ["Talk", "message-circle"], open: ["Open", "lock-open"], use: ["Use", "hand"], read: ["Read", "file-text"], push: ["Push", "hand"], ride: ["Get in", worldUseNow.vehicle === "boat" ? "sailboat" : "car"], getout: ["Get out", "log-out"], enter: ["Go in", "house"] }[worldUseNow.verb] || ["Use", "hand"]
      : ["Play", "gamepad-2"];
    use.textContent = "";
    use.append(iconElement(verb[1]));
    const words = document.createElement("span");
    words.textContent = verb[0];
    use.append(words);
    use.title = verb[0] + " (F)";
    use.setAttribute("aria-label", verb[0] + (worldUseNow.e && worldUseNow.e.n ? ": " + worldUseNow.e.n : ""));
  }
  const names = { "city.bench": "the bench", "kit.bench": "the bench", "furniture.couch": "the sofa", "furniture.couch_pillows": "the sofa", "furniture.armchair": "the armchair", "furniture.armchair_pillows": "the armchair" };
  const where = what.seat ? names[what.seat] || (/stool/.test(what.seat) ? "the stool" : "the chair") : "";
  const words = what.sitting ? "Stand up" : where ? "Sit on " + where : "Sit down";
  button.querySelector("span").textContent = what.sitting ? "Stand" : "Sit";
  button.title = words + " (E)";
  button.setAttribute("aria-label", words);
  button.classList.toggle("near", Boolean(where) && !what.sitting);
  // (with a keyboard: little key labels next to you, "E Sit on the bench", "F Open")
  const prompts = [];
  if (where && !what.sitting) prompts.push(["E", words]);
  if (what.sitting) prompts.push(["E", "Stand up"]);
  if (worldUseNow) prompts.push(["F", use.title.replace(" (F)", "")]);
  worldPromptsShow(prompts);
}
function worldPromptsShow(list) {
  let box = document.getElementById("worldPrompts");
  if (!box) {
    box = document.createElement("div");
    box.id = "worldPrompts";
    box.className = "worldPrompts";
    box.setAttribute("aria-hidden", "true"); // (the buttons say the same, for everyone)
    document.getElementById("worldApp").appendChild(box);
  }
  const keys = !window.matchMedia("(pointer: coarse)").matches;
  box.textContent = "";
  box.hidden = !keys || !list.length;
  for (const [key, words] of list) {
    const pill = document.createElement("span");
    pill.className = "worldPrompt";
    const k = document.createElement("kbd");
    k.textContent = key;
    pill.append(k, document.createTextNode(words));
    box.appendChild(pill);
  }
  if (!box.hidden && !worldPromptsShow.moving) {
    // (follow you on the screen: beside your head)
    worldPromptsShow.moving = true;
    const v = { x: 0, y: 0, z: 0 };
    const move = function () {
      const b = document.getElementById("worldPrompts");
      if (!b || b.hidden || !worldShown || !worldWalk) {
        worldPromptsShow.moving = false;
        return;
      }
      const root = worldWalk.avatar().root;
      const p = root.position.clone();
      p.y += 1.3;
      p.project(worldShown.view.camera);
      const rect = document.getElementById("worldView").getBoundingClientRect();
      v.x = ((p.x + 1) / 2) * rect.width + 46;
      v.y = ((1 - p.y) / 2) * rect.height;
      b.style.setProperty("--prompt-x", Math.round(v.x) + "px");
      b.style.setProperty("--prompt-y", Math.round(v.y) + "px");
      b.classList.toggle("off", worldMode !== "play" || !document.getElementById("worldTalk").hidden);
      requestAnimationFrame(move);
    };
    requestAnimationFrame(move);
  }
}
function worldSays(words, busy, problem) {
  const note = document.getElementById("worldNote");
  if (!note) return;
  note.hidden = !words;
  note.textContent = words || "";
  note.classList.toggle("busy", Boolean(busy));
  note.classList.toggle("problem", Boolean(problem));
}

// ----- The screen -----
function worldBuild() {
  const app = document.getElementById("worldApp");
  if (app.dataset.built) return;
  app.dataset.built = "yes";
  app.innerHTML =
    '<div class="worldTop">' +
    '<button type="button" id="worldBack" class="worldRound" title="Back to the Dashboard" aria-label="Back to the Dashboard"></button>' +
    '<span class="worldNameCard"><span class="worldLogo" aria-hidden="true"></span><span class="worldNameWords"><input id="worldName" class="worldName" maxlength="40" aria-label="Your world\'s name" autocomplete="off" /><small id="worldWhose" class="worldWhose" hidden></small></span></span>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldMore" class="worldRound" title="More" aria-label="More"></button>' +
    "</div>" +
    // (down the right: big lavender buttons with their names)
    '<div class="worldSide">' +
    '<div class="worldSideButtons">' +
    '<button type="button" id="worldBuildButton" class="worldSideButton worldModeButton" title="Build" aria-label="Build"><span>Build</span></button>' +
    '<button type="button" id="worldMap" class="worldSideButton" title="Map" aria-label="Map"><span>Map</span></button>' +
    '<button type="button" id="worldLook" class="worldSideButton" title="Your look" aria-label="Your look"><span>Avatar</span></button>' +
    '<button type="button" id="worldShop" class="worldSideButton" title="Shop" aria-label="Shop" hidden><span>Shop</span></button>' +
    '<button type="button" id="worldPhoto" class="worldSideButton" title="Take a photo (R)" aria-label="Take a photo"><span>Photo</span></button>' +
    "</div>" +
    '<p id="worldPeople" class="worldPeople" hidden></p>' +
    // (in your home: its rooms; tap one to go there)
    '<nav id="worldRooms" class="worldRooms" aria-label="Rooms" hidden></nav>' +
    "</div>" +
    // (top left, under the coins: a little round map, north up, you in the middle)
    '<div id="worldMini" class="worldMini" hidden>' +
    '<button type="button" id="worldMiniMap" class="worldMiniMap" title="Open the map" aria-label="Open the map"><canvas id="worldMiniCanvas" class="worldMiniCanvas"></canvas><span class="worldMiniNorth" aria-hidden="true">N</span></button>' +
    '<span class="worldMiniZoom"><button type="button" id="worldMiniIn" class="worldRound" title="Closer" aria-label="Map closer"></button><button type="button" id="worldMiniOut" class="worldRound" title="Further" aria-label="Map further"></button></span>' +
    "</div>" +
    '<button type="button" id="worldCoins" class="worldCoins" title="Coins: quests and the shop" hidden><span class="worldCoinsNumber">0</span><span class="worldCoinsDot" hidden></span></button>' +
    '<div id="worldView" class="worldView"></div>' +
    '<div id="worldPlay" class="worldPlay" hidden>' +
    '<div id="worldStick" class="worldStick" aria-hidden="true"><span class="worldKnob"></span></div>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldGesture" class="worldAction" title="A gesture: wave, cheer…" aria-label="A gesture"><span>Hi!</span></button>' +
    '<button type="button" id="worldUse" class="worldAction worldUse" title="Play (F)" aria-label="Play" hidden><span>Play</span></button>' +
    '<button type="button" id="worldSit" class="worldAction" title="Sit down (E)" aria-label="Sit down"><span>Sit</span></button>' +
    '<button type="button" id="worldJump" class="worldAction worldJump" title="Jump (Space)" aria-label="Jump"><span>Jump</span></button>' +
    "</div>" +
    // (your things, ready to put down: tap one, or press 1 to 9)
    '<div id="worldHotbar" class="worldHotbar" role="toolbar" aria-label="Things to put down" hidden></div>' +
    '<div id="worldBuildPanel" class="worldBuildPanel" hidden>' +
    '<p id="worldBuildHint" class="worldBuildHint" role="status"></p>' +
    '<div id="worldThingBar" class="worldThingBar" hidden>' +
    '<button type="button" data-do="change" title="Change what it shows" hidden><span>Change</span></button>' +
    '<button type="button" data-do="edit" title="Change it in Model Maker" hidden><span>Edit model</span></button>' +
    '<button type="button" data-do="rules" title="Its name, and what it does"><span>Rules</span></button>' +
    '<button type="button" data-do="turn" title="Turn (R)"><span>Turn</span></button>' +
    '<button type="button" data-do="copy" title="Copy"><span>Copy</span></button>' +
    '<button type="button" data-do="delete" title="Delete (Delete key)"><span>Delete</span></button>' +
    '<button type="button" data-do="done" title="Done (Esc)"><span>Done</span></button>' +
    "</div>" +
    '<div class="worldBuildCard">' +
    '<div class="worldBuildHead">' +
    '<div class="worldTools" role="group" aria-label="Build tools">' +
    '<button type="button" data-tool="things" aria-pressed="true"><span>Things</span></button>' +
    '<button type="button" data-tool="paint" aria-pressed="false"><span>Paint</span></button>' +
    '<button type="button" data-tool="height" aria-pressed="false"><span>Height</span></button>' +
    "</div>" +
    '<span id="worldSaved" class="worldSaved" role="status"></span>' +
    '<button type="button" id="worldUndo" class="worldSmall" title="Undo (Ctrl+Z)" aria-label="Undo" disabled></button>' +
    '<button type="button" id="worldRedo" class="worldSmall" title="Redo (Ctrl+Y)" aria-label="Redo" disabled></button>' +
    "</div>" +
    '<div id="worldThingsPart" class="worldBuildPart">' +
    '<div id="worldCats" class="worldCats" role="group" aria-label="Kinds of things"></div>' +
    '<div id="worldTray" class="worldTray"></div>' +
    "</div>" +
    '<div id="worldPaintPart" class="worldBuildPart worldPaints" hidden></div>' +
    '<div id="worldHeightPart" class="worldBuildPart worldHeights" hidden>' +
    '<button type="button" data-height="1" aria-pressed="true"><span>Raise</span></button>' +
    '<button type="button" data-height="-1" aria-pressed="false"><span>Lower</span></button>' +
    "</div>" +
    "</div>" +
    "</div>" +
    '<div id="worldQuests" class="worldQuestList" hidden><button type="button" id="worldQuestsHead" class="worldQuestsHead" aria-expanded="true"><span class="worldQuestsTitle">Quests</span></button><div id="worldQuestsBody" class="worldQuestsBody"><ul class="worldQuestIsland"></ul><ul class="worldQuestCoins"></ul></div></div>' +
    '<div id="worldTalk" class="worldTalk" hidden role="dialog" aria-modal="false" aria-labelledby="worldTalkName"><b id="worldTalkName" class="worldTalkName"></b><p id="worldTalkWords" class="worldTalkWords" aria-live="polite"></p><div id="worldTalkButtons" class="worldTalkButtons"></div></div>' +
    '<p id="worldBanner" class="worldBanner" role="status" hidden></p>' +
    '<p id="worldNote" class="worldNote" role="status" hidden></p>' +
    '<p id="worldHint" class="worldHint" hidden></p>';
  setIconLabel(document.getElementById("worldBack"), "arrow-left");
  setIconLabel(document.getElementById("worldMore"), "ellipsis-vertical");
  document.getElementById("worldLook").prepend(iconElement("person-standing"));
  document.getElementById("worldShop").prepend(iconElement("store"));
  document.getElementById("worldShop").addEventListener("click", () => worldOpenCoins("shop"));
  document.getElementById("worldPhoto").prepend(iconElement("camera"));
  document.getElementById("worldPhoto").addEventListener("click", worldTakePhoto);
  setIconLabel(document.getElementById("worldMiniIn"), "plus");
  setIconLabel(document.getElementById("worldMiniOut"), "minus");
  document.getElementById("worldMiniMap").addEventListener("click", worldOpenMap);
  document.getElementById("worldMiniIn").addEventListener("click", () => worldMiniZoom(-1));
  document.getElementById("worldMiniOut").addEventListener("click", () => worldMiniZoom(1));
  document.getElementById("worldJump").prepend(iconElement("arrow-up"));
  document.getElementById("worldSit").prepend(iconElement("armchair"));
  document.getElementById("worldUse").prepend(iconElement("gamepad-2"));
  document.getElementById("worldGesture").prepend(iconElement("smile"));
  document.getElementById("worldGesture").addEventListener("click", worldPickGesture);
  document.getElementById("worldUse").addEventListener("click", () => worldUseNow && worldUseThing(worldUseNow));
  document.getElementById("worldLook").addEventListener("click", worldPickLook);
  document.getElementById("worldMap").prepend(iconElement("map"));
  document.getElementById("worldBuildButton").prepend(iconElement("hammer"));
  document.getElementById("worldMap").addEventListener("click", worldOpenMap);
  document.getElementById("worldCoins").prepend(iconElement("coins"));
  document.getElementById("worldCoins").addEventListener("click", () => worldOpenCoins("quests"));
  document.getElementById("worldBuildButton").addEventListener("click", () => (worldMode === "build" ? worldLeaveBuild() : worldEnterBuild()));
  worldBuildPanelSetUp();
  const touch = window.matchMedia("(pointer: coarse)").matches;
  document.getElementById("worldHint").textContent = touch ? "Move with the stick · drag to look around · pinch to zoom" : "Walk: arrow keys or WASD · Space: jump · E: sit · drag to look around";
  app.querySelector(".worldLogo").appendChild(iconElement("sun"));
  document.getElementById("worldBack").addEventListener("click", closeWorld);
  document.getElementById("worldMore").addEventListener("click", function (event) {
    const q = worldQuality();
    const label = { low: "Low", medium: "Medium", high: "High" };
    const visiting = worldNow && worldNow.visiting;
    showMenu(
      event.currentTarget,
      [
        visiting ? { icon: "house", label: "Back to my island", action: () => openWorld() } : null,
        { icon: "users", label: "Visit a friend's island", action: worldPickFriendWorld },
        visiting ? null : { icon: "user-plus", label: "Visitors and builders", action: worldOpenVisitors },
        visiting || worldNow.inside ? null : { icon: "sun-moon", label: "Island look: theme, weather, time", action: worldOpenIslandLook },
        worldNow.inside && worldNow.room && worldNow.room !== 16 && (!visiting || worldNow.canBuild) ? { icon: "trash-2", label: "Remove this room", action: worldRemoveRoom } : null,
        worldNow.inside ? null : { icon: "camera", label: "Camera: " + (localStorage.getItem("sunrise-world-follow") === "off" ? "stays where you put it" : "follows you") + " (change)", action: worldToggleFollow },
        { icon: "sliders-horizontal", label: "Picture quality: " + label[q] + " (change)", action: worldPickQuality },
        worldNow.inside ? null : { icon: "eye", label: "How far you see: " + ({ near: "Near", far: "Far" }[localStorage.getItem("sunrise-world-distance")] || "Normal") + " (change)", action: worldPickDistance },
        { icon: "info", label: "Who made the models", action: worldCredits },
      ].filter(Boolean),
    );
  });
  const name = document.getElementById("worldName");
  name.addEventListener("change", async function () {
    const value = name.value.trim().slice(0, 40) || "My island";
    name.value = value;
    if (!worldNow || value === worldNow.name) return;
    worldNow.name = value;
    try {
      await Server.saveWorld(worldNow.id, { name: value });
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  });
  // (the hint goes once you've moved: the camera or you)
  const hide = () => (document.getElementById("worldHint").hidden = true);
  document.getElementById("worldView").addEventListener("pointerdown", hide);
  document.getElementById("worldStick").addEventListener("pointerdown", hide);
  document.addEventListener("keydown", (e) => currentScreen === "world" && /^(Arrow|Key[WASD])/.test(e.code) && hide());
}
// ----- Your look: who you are, hat, cape, its colour (shown straight away) -----
function worldPickLook() {
  if (!worldWalk || !worldParts) return;
  const parts = worldParts.avatar;
  const before = parts.cleanLook(worldNow.settings.avatar);
  let look = Object.assign({}, before);
  let dialog = document.getElementById("worldLookDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldLookDialog";
  dialog.className = "worldAvatarScreen";
  // (the top: back, and the title in a little banner)
  const h = document.createElement("div");
  h.className = "worldLookHead";
  const back = document.createElement("button");
  back.type = "button";
  back.className = "worldLookBack";
  back.title = "Done";
  back.setAttribute("aria-label", "Done");
  back.appendChild(iconElement("arrow-left"));
  back.addEventListener("click", () => dialog.close());
  const title = document.createElement("h3");
  title.append(iconElement("person-standing"), document.createTextNode(" Avatar Customization"));
  h.append(back, title);
  const p = document.createElement("p");
  p.className = "makerAddAbout worldLookAbout";
  p.textContent = "Who you are on your island. It changes straight away, and it's saved with your island.";
  // (left: you, on a little stage, turning; right: tabs and their choices)
  const layout = document.createElement("div");
  layout.className = "worldLookLayout";
  const stage = document.createElement("div");
  stage.className = "worldLookStage";
  const stageCanvas = document.createElement("canvas");
  stageCanvas.className = "worldLookCanvas";
  stageCanvas.setAttribute("aria-label", "You, as you'll look");
  const turns = document.createElement("div");
  turns.className = "worldLookTurns";
  stage.append(stageCanvas, turns);
  const side = document.createElement("div");
  side.className = "worldLookSide";
  const tabs = document.createElement("div");
  tabs.className = "worldLookTabs";
  tabs.setAttribute("role", "tablist");
  side.appendChild(tabs);
  layout.append(stage, side);
  const tabList = [["who", "Character", "user"], ["hat", "Hat", "crown"], ["cape", "Outfit", "flag"], ["pet", "Pet", "heart"], ["outfits", "Wardrobe", "bookmark"]];
  let tabNow = "who";
  const showTab = function (id) {
    tabNow = id;
    tabs.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === id)));
    side.querySelectorAll(".worldLookPart").forEach((box) => box.classList.toggle("worldTabOff", box.dataset.tab !== id));
    side.querySelectorAll(".worldLookNone").forEach((n) => n.classList.toggle("worldTabOff", n.dataset.tab !== id));
    if (typeof filterCards === "function") filterCards();
  };
  for (const [id, words, icon] of tabList) {
    const t = document.createElement("button");
    t.type = "button";
    t.dataset.tab = id;
    t.setAttribute("role", "tab");
    t.append(iconElement(icon), Object.assign(document.createElement("span"), { textContent: words }));
    t.addEventListener("click", () => showTab(id));
    tabs.appendChild(t);
  }
  const section = function (title, tab) {
    const box = document.createElement("div");
    box.className = "worldLookPart";
    box.dataset.tab = tab;
    const b = document.createElement("b");
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    box.append(b, list);
    side.append(box);
    return { box, list };
  };
  const pick = (list, button) => list.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
  dialog.append(h, p, layout);
  const who = section("Who", "who");
  const hat = section("Hat", "hat");
  const hatColour = section("Hat colour", "hat");
  // (someone with no hat: say so on the Hat tab)
  const noHat = document.createElement("p");
  noHat.className = "worldLookNone makerAddAbout";
  noHat.dataset.tab = "hat";
  noHat.textContent = "This one doesn't wear a hat. Pick someone else under Who to wear one.";
  side.append(noHat);
  const cape = section("Cape", "cape");
  const colour = section("Cape colour", "cape");
  const petPart = section("Pet", "pet");
  const outfits = section("Saved outfits", "outfits");
  // ----- The stage: a little 3D you, on a lavender stand -----
  let preview = null;
  (async function () {
    try {
      const { THREE } = await worldModule("engine3d.js");
      const renderer = new THREE.WebGLRenderer({ canvas: stageCanvas, antialias: worldQuality() !== "low", alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, worldQuality() === "low" ? 1 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xfff4fb, 0xd9c8f5, 2.2));
      const sun = new THREE.DirectionalLight(0xfff0dc, 1.8);
      sun.position.set(2, 4, 3);
      scene.add(sun);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      camera.position.set(0, 1.3, 4.6);
      camera.lookAt(0, 0.75, 0);
      const stand = new THREE.Group();
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.16, 40), new THREE.MeshStandardMaterial({ color: 0xe6dafb, roughness: 0.6 }));
      top.position.y = -0.08;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.035, 8, 48), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.35, metalness: 0.5 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -0.01;
      stand.add(top, rim);
      scene.add(stand);
      const holder = new THREE.Group();
      scene.add(holder);
      let me = null;
      let made = "";
      let turn = 0.5;
      let spin = 0;
      let last = performance.now();
      let frame = 0;
      const size = function () {
        const w = stageCanvas.clientWidth || 260;
        const hgt = stageCanvas.clientHeight || 320;
        renderer.setSize(w, hgt, false);
        camera.aspect = w / hgt;
        camera.updateProjectionMatrix();
      };
      const draw = function (t) {
        frame = requestAnimationFrame(draw);
        const dt = Math.min(0.05, (t - last) / 1000);
        last = t;
        turn += spin * dt * 2.4;
        holder.rotation.y = turn;
        if (me) me.update(dt);
        renderer.render(scene, camera);
      };
      preview = {
        async show(l) {
          if (me && made === l.c) return me.dress(l);
          made = l.c;
          const next = await worldParts.avatar.makeAvatar(worldParts.assetsBase, l);
          if (!preview || made !== l.c) return next.stop();
          if (me) {
            holder.remove(me.root);
            me.stop();
          }
          me = next;
          me.dress(l);
          me.play("Idle");
          holder.add(me.root);
        },
        turnBy: (on) => (spin = on),
        stop() {
          cancelAnimationFrame(frame);
          if (me) me.stop();
          renderer.dispose();
          preview = null;
        },
      };
      // (turn: hold the arrows, or drag the stage)
      for (const [icon, way, words] of [["rotate-ccw", -1, "Turn left"], ["rotate-cw", 1, "Turn right"]]) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "worldRound";
        b.title = words;
        b.setAttribute("aria-label", words);
        b.append(iconElement(icon));
        b.addEventListener("pointerdown", () => (spin = way));
        for (const ev of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(ev, () => (spin = 0));
        b.addEventListener("click", () => (turn += way * 0.6));
        turns.appendChild(b);
      }
      let dragX = null;
      stageCanvas.addEventListener("pointerdown", (e) => ((dragX = e.clientX), stageCanvas.setPointerCapture(e.pointerId)));
      stageCanvas.addEventListener("pointermove", function (e) {
        if (dragX === null) return;
        turn += (e.clientX - dragX) * 0.012;
        dragX = e.clientX;
      });
      stageCanvas.addEventListener("pointerup", () => (dragX = null));
      size();
      new ResizeObserver(size).observe(stageCanvas);
      frame = requestAnimationFrame(draw);
      await preview.show(look);
      // (a little picture of each one, for their cards: drawn here, one by one)
      const lights = new THREE.Scene();
      lights.add(new THREE.HemisphereLight(0xfff4fb, 0xd9c8f5, 2.4));
      const key = new THREE.DirectionalLight(0xfff0dc, 1.8);
      key.position.set(2, 4, 3);
      lights.add(key);
      const shot = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      shot.position.set(0.7, 1.2, 2.5);
      shot.lookAt(0, 0.72, 0);
      for (const b of side.querySelectorAll("[data-look]")) {
        if (!preview) return;
        try {
          const one = await worldParts.avatar.makeAvatar(worldParts.assetsBase, Object.assign({}, look, { c: b.dataset.look, cape: true }));
          if (!preview) return one.stop();
          lights.add(one.root);
          one.update(0);
          const was = renderer.getSize(new THREE.Vector2());
          renderer.setSize(160, 160, false);
          renderer.render(lights, shot);
          const url = renderer.domElement.toDataURL("image/png");
          renderer.setSize(was.x, was.y, false);
          lights.remove(one.root);
          one.stop();
          b.querySelector(".worldCardPic").src = url;
        } catch (problem) {
          // (no picture: the name still shows)
        }
      }
      showWearing();
      if (detailOf) showDetail(detailOf);
    } catch (problem) {
      stage.classList.add("worldLookNoStage"); // (no 3D here: just the choices)
    }
  })();
  let outfitsChanged = false;
  const showParts = function () {
    const kind = parts.looks.find((k) => k.id === look.c);
    hat.box.hidden = !kind.hat;
    noHat.hidden = Boolean(kind.hat);
    hatColour.box.hidden = !kind.hat || !look.hat;
    colour.box.hidden = !look.cape;
    // (what's picked, after wearing a saved outfit)
    dialog.querySelectorAll("[data-look]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.look === look.c)));
    dialog.querySelectorAll("[data-hat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hat === String(look.hat))));
    dialog.querySelectorAll("[data-cape]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cape === String(look.cape))));
    dialog.querySelectorAll("[data-colour]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.colour === String(look.colour))));
    dialog.querySelectorAll("[data-hatcolour]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.hatcolour === String(look.hatColour || ""))));
    dialog.querySelectorAll("[data-pet]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pet === String(look.pet || ""))));
    if (typeof showWearing === "function" && dialog.querySelector(".worldLookWearing")) showWearing();
  };
  let changing = 0;
  async function change(to) {
    look = parts.cleanLook(Object.assign({}, look, to));
    showParts();
    if (preview) preview.show(look).catch(() => {});
    const me = worldWalk.avatar();
    if (me.look().c === look.c) {
      me.dress(look);
      return worldPetStart(look.pet);
    }
    // (someone else: their file is loaded, then swapped in where you stand)
    const ticket = ++changing;
    try {
      const next = await parts.makeAvatar(worldParts.assetsBase, look);
      if (ticket !== changing || !worldWalk) return next.stop();
      worldWalk.swap(next);
      next.dress(look);
      worldPetStart(look.pet);
    } catch (problem) {
      worldSays("Couldn't change your look: " + friendlyError(problem), false, true);
    }
  }
  for (const k of parts.looks) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.look = k.id;
    b.textContent = k.name;
    b.setAttribute("aria-pressed", String(k.id === look.c));
    b.addEventListener("click", () => (pick(who.list, b), change({ c: k.id })));
    who.list.appendChild(b);
  }
  for (const [list, key] of [[hat.list, "hat"], [cape.list, "cape"]])
    for (const [value, words] of [[true, "On"], [false, "Off"]]) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset[key] = String(value);
      b.textContent = words;
      b.setAttribute("aria-pressed", String(look[key] === value));
      b.addEventListener("click", () => (pick(list, b), change({ [key]: value })));
      list.appendChild(b);
    }
  // A colour to pick: free, or from the shop (locked until it's yours: tap to buy it)
  const swatch = function (list, key, value, hex, name) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset[key] = String(value);
    b.className = "worldSwatch";
    const dot = document.createElement("span");
    dot.className = "worldSwatchDot" + (hex === "rainbow" ? " rainbow" : hex ? "" : " plain");
    if (hex && hex !== "rainbow") dot.style.setProperty("--swatch", hex);
    b.appendChild(dot);
    const sale = typeof value === "string" && value ? worldShopItem(value) : null;
    const lock = function () {
      const locked = Boolean(sale) && !worldOwns(value);
      b.classList.toggle("locked", locked);
      b.title = name + (locked ? ": " + sale.price + " coins in the shop" : "");
      b.setAttribute("aria-label", b.title);
      if (locked && !b.querySelector(".worldLock")) {
        const ic = iconElement("lock");
        ic.classList.add("worldLock");
        b.appendChild(ic);
      }
      if (!locked && b.querySelector(".worldLock")) b.querySelector(".worldLock").remove();
    };
    lock();
    b.addEventListener("click", async function () {
      if (sale && !worldOwns(value) && !(await worldBuy(value))) return;
      lock();
      pick(list, b);
      change({ [key === "hatcolour" ? "hatColour" : "colour"]: value || null });
    });
    list.appendChild(b);
  };
  colour.list.classList.add("worldSwatches");
  parts.capeColours.forEach((c, i) => swatch(colour.list, "colour", i, c.hex, c.name));
  for (const [id, hex] of Object.entries(parts.shopCapes)) swatch(colour.list, "colour", id, hex, (worldShopItem(id) || { name: id }).name);
  hatColour.list.classList.add("worldSwatches");
  swatch(hatColour.list, "hatcolour", "", null, "As it comes");
  for (const [id, hex] of Object.entries(parts.shopHats)) swatch(hatColour.list, "hatcolour", id, hex, (worldShopItem(id) || { name: id }).name);
  // A pet that follows you (phase 9)
  for (const [value, words] of [["", "No pet"], ["cat", "Cat"], ["dog", "Dog"], ["bunny", "Bunny"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.pet = value;
    b.textContent = words;
    b.addEventListener("click", () => change({ pet: value || null }));
    petPart.list.appendChild(b);
  }
  // Saved outfits: your looks, to put on again with one tap (up to 10)
  outfits.list.classList.add("worldOutfits");
  const showOutfits = function () {
    outfits.list.textContent = "";
    const saved = Array.isArray(worldNow.settings.outfits) ? worldNow.settings.outfits : [];
    saved.forEach(function (o, n) {
      const row = document.createElement("span");
      row.className = "worldOutfit";
      const wear = document.createElement("button");
      wear.type = "button";
      wear.className = "worldOutfitWear";
      wear.textContent = o.n;
      wear.title = "Wear " + o.n;
      wear.addEventListener("click", () => change(Object.assign({}, o.look)));
      const x = document.createElement("button");
      x.type = "button";
      x.className = "worldOutfitRemove";
      x.title = "Forget " + o.n;
      x.setAttribute("aria-label", x.title);
      x.append(iconElement("x"));
      x.addEventListener("click", function () {
        worldNow.settings = Object.assign({}, worldNow.settings, { outfits: saved.filter((_, k) => k !== n) });
        outfitsChanged = true;
        showOutfits();
      });
      row.append(wear, x);
      outfits.list.appendChild(row);
    });
    if (saved.length < 10) {
      const add = document.createElement("button");
      add.type = "button";
      add.id = "worldOutfitSave";
      add.append(iconElement("plus"), document.createTextNode(" Save this outfit"));
      add.addEventListener("click", async function () {
        const name = await askText("Name this outfit", { placeholder: "My party look", most: 20, yes: "Save it" });
        if (!name) return;
        worldNow.settings = Object.assign({}, worldNow.settings, { outfits: saved.concat([{ n: name.slice(0, 20), look: Object.assign({}, look) }]) });
        outfitsChanged = true;
        showOutfits();
      });
      outfits.list.appendChild(add);
    }
  };
  showOutfits();
  // ----- Like the pictures: cards with a picture, a badge (Default, or a price), a tick on what you wear -----
  const describe = {
    knight: "A brave knight in shining armour, ready for an adventure.",
    mage: "A wizard with a pointy hat, full of magic and stories.",
    rogue: "An explorer who loves maps, forests and secret places.",
    rogue_hooded: "A hooded explorer: quiet, clever, always curious.",
    barbarian: "A strong, cheerful viking who loves the sea.",
  };
  const coinBadge = function (price) {
    const s = document.createElement("em");
    s.className = "worldCardBadge price";
    s.append(iconElement("coins"), document.createTextNode(" " + price.toLocaleString()));
    return s;
  };
  const defaultBadge = () => Object.assign(document.createElement("em"), { className: "worldCardBadge", textContent: "Default" });
  const cardOf = function (b, picture, words) {
    b.classList.add("worldCard");
    if (picture) b.prepend(picture);
    if (words && !b.querySelector(".worldCardName")) {
      const name = document.createElement("span");
      name.className = "worldCardName";
      name.textContent = words;
      b.appendChild(name);
    }
  };
  side.querySelectorAll("[data-look]").forEach(function (b) {
    const img = document.createElement("img");
    img.className = "worldCardPic";
    img.alt = "";
    const words = b.textContent;
    b.textContent = "";
    cardOf(b, img, words);
    b.appendChild(defaultBadge());
    b.dataset.about = describe[b.dataset.look] || "";
  });
  side.querySelectorAll("[data-hat], [data-cape]").forEach(function (b) {
    const on = b.dataset.hat === "true" || b.dataset.cape === "true";
    const kind = b.dataset.hat !== undefined ? "hat" : "cape";
    const words = on ? (kind === "hat" ? "Wear a hat" : "Wear a cape") : kind === "hat" ? "No hat" : "No cape";
    b.textContent = "";
    const pic = document.createElement("span");
    pic.className = "worldCardIcon";
    pic.appendChild(iconElement(on ? (kind === "hat" ? "crown" : "flag") : "ban"));
    cardOf(b, pic, words);
    b.appendChild(defaultBadge());
    b.dataset.about = on ? "Put your " + kind + " on." : "Take your " + kind + " off.";
  });
  side.querySelectorAll(".worldSwatch").forEach(function (b) {
    const value = b.dataset.colour !== undefined ? b.dataset.colour : b.dataset.hatcolour;
    const sale = value && isNaN(Number(value)) ? worldShopItem(value) : null;
    const name = (b.title || "").split(":")[0];
    cardOf(b, null, name);
    b.appendChild(sale ? coinBadge(sale.price) : defaultBadge());
    if (sale) b.classList.add("worldCardShop");
    b.dataset.about = (b.dataset.hatcolour !== undefined ? "A hat in " : "A cape in ") + name.toLowerCase() + (sale ? ". From the shop: try it on here first, then buy it." : ".");
  });
  side.querySelectorAll("[data-pet]").forEach(function (b) {
    const words = b.textContent;
    b.textContent = "";
    const pic = document.createElement("span");
    pic.className = "worldCardIcon";
    pic.appendChild(iconElement(b.dataset.pet ? "heart" : "ban"));
    cardOf(b, pic, words);
    b.appendChild(defaultBadge());
    b.dataset.about = b.dataset.pet ? "A " + words.toLowerCase() + " that follows you everywhere, and sits when you sit." : "Just you.";
  });
  // ----- Filters and sort (Hat and Outfit): all, free, from the shop; by price -----
  const filters = document.createElement("div");
  filters.className = "worldLookFilters";
  let filterNow = "all";
  const filterCards = function () {
    side.querySelectorAll(".worldSwatch").forEach(function (b) {
      const shop = b.classList.contains("worldCardShop");
      b.classList.toggle("worldFiltered", (filterNow === "free" && shop) || (filterNow === "shop" && !shop));
    });
    filters.hidden = !["hat", "cape"].includes(tabNow);
  };
  for (const [id, words] of [["all", "All"], ["free", "Free"], ["shop", "Shop"]]) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.dataset.filter = id;
    chip.textContent = words;
    chip.setAttribute("aria-pressed", String(id === filterNow));
    chip.addEventListener("click", function () {
      filterNow = id;
      filters.querySelectorAll("[data-filter]").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === id)));
      filterCards();
    });
    filters.appendChild(chip);
  }
  const sort = document.createElement("select");
  sort.className = "worldLookSort";
  sort.setAttribute("aria-label", "Sort");
  for (const [v, words] of [["recommended", "Sort: Recommended"], ["price", "Sort: Price"]]) sort.appendChild(Object.assign(document.createElement("option"), { value: v, textContent: words }));
  sort.addEventListener("change", function () {
    for (const list of side.querySelectorAll(".worldSwatches")) {
      const cards = [...list.children];
      const price = (b) => (b.classList.contains("worldCardShop") ? Number((b.querySelector(".price") || {}).textContent.replace(/\D/g, "")) || 0 : 0);
      const order = sort.value === "price" ? cards.slice().sort((a, b) => price(a) - price(b)) : cards.slice().sort((a, b) => Number(a.dataset.order) - Number(b.dataset.order));
      for (const c of order) list.appendChild(c);
    }
  });
  side.querySelectorAll(".worldSwatches").forEach((list) => [...list.children].forEach((c, n) => (c.dataset.order = String(n))));
  filters.appendChild(sort);
  tabs.after(filters);
  // ----- The picked thing, big, on the right: its picture, name, badge, what it is -----
  const detail = document.createElement("aside");
  detail.className = "worldLookDetail";
  const detailPic = document.createElement("div");
  detailPic.className = "worldLookDetailPic";
  const detailName = document.createElement("h4");
  const detailWords = document.createElement("p");
  detail.append(detailPic, detailName, detailWords);
  layout.appendChild(detail);
  let detailOf = null;
  const showDetail = function (b) {
    if (!b) return;
    detailOf = b;
    detailPic.textContent = "";
    const pic = b.querySelector(".worldCardPic, .worldCardIcon, .worldSwatchDot");
    if (pic) detailPic.appendChild(pic.cloneNode(true));
    detailName.textContent = "";
    const name = b.querySelector(".worldCardName");
    detailName.append(document.createTextNode(name ? name.textContent : ""));
    const badge = b.querySelector(".worldCardBadge");
    if (badge) detailName.appendChild(badge.cloneNode(true));
    detailWords.textContent = b.dataset.about || "";
    // Buy: a shop thing that isn't yours yet
    const value = b.dataset.colour !== undefined ? b.dataset.colour : b.dataset.hatcolour;
    const sale = value && isNaN(Number(value)) ? worldShopItem(value) : null;
    buy.hidden = !(sale && !worldOwns(value));
    if (sale) buy.lastChild.textContent = " Buy (" + sale.price.toLocaleString() + ")";
    buy.dataset.item = sale ? value : "";
  };
  side.addEventListener("click", function (e) {
    const b = e.target.closest(".worldCard");
    if (b && side.contains(b)) showDetail(b);
  });
  // ----- Outfit preview (under the stage): what you're wearing now -----
  const wearing = document.createElement("div");
  wearing.className = "worldLookWearing";
  stage.appendChild(wearing);
  const showWearing = function () {
    wearing.textContent = "";
    const t = document.createElement("b");
    t.textContent = "Outfit preview";
    wearing.appendChild(t);
    for (const sel of ['[data-look][aria-pressed="true"]', '.worldSwatch[data-colour][aria-pressed="true"]', '.worldSwatch[data-hatcolour][aria-pressed="true"]', '[data-pet][aria-pressed="true"]']) {
      const b = side.querySelector(sel);
      if (!b) continue;
      const pic = b.querySelector(".worldCardPic, .worldCardIcon, .worldSwatchDot");
      const tile = document.createElement("span");
      tile.className = "worldLookWearTile";
      tile.title = (b.querySelector(".worldCardName") || {}).textContent || "";
      if (pic) tile.appendChild(pic.cloneNode(true));
      wearing.appendChild(tile);
    }
  };
  showParts();
  showTab(tabNow);
  showWearing();
  const close = document.createElement("div");
  close.className = "askButtons";
  // (Randomize: someone, a hat or not, a cape in a free colour)
  const shuffle = document.createElement("button");
  shuffle.type = "button";
  shuffle.id = "worldLookShuffle";
  shuffle.className = "worldShuffle";
  shuffle.append(iconElement("shuffle"), document.createTextNode(" Randomize"));
  shuffle.addEventListener("click", function () {
    const any = (list) => list[Math.floor(Math.random() * list.length)];
    change({ c: any(parts.looks).id, hat: Math.random() < 0.7, cape: Math.random() < 0.8, colour: Math.floor(Math.random() * parts.capeColours.length), hatColour: null });
  });
  close.appendChild(shuffle);
  // (Save Outfit: the same as Wardrobe → Save this outfit)
  const keep = document.createElement("button");
  keep.type = "button";
  keep.id = "worldLookKeep";
  keep.className = "worldShuffle";
  keep.append(iconElement("bookmark"), document.createTextNode(" Save Outfit"));
  keep.addEventListener("click", function () {
    const add = document.getElementById("worldOutfitSave");
    if (add) add.click();
    else tellUser("Your wardrobe is full", { words: "You can keep 10 outfits. Forget one in Wardrobe first." });
  });
  close.appendChild(keep);
  // (Buy: the shop thing you're looking at)
  const buy = document.createElement("button");
  buy.type = "button";
  buy.id = "worldLookBuy";
  buy.className = "worldBuyButton";
  buy.hidden = true;
  buy.append(iconElement("coins"), document.createTextNode(" Buy"));
  buy.addEventListener("click", async function () {
    const id = buy.dataset.item;
    if (!id || !(await worldBuy(id))) return;
    const b = detailOf;
    if (b) b.click(); // (yours now: wear it)
  });
  close.appendChild(buy);
  showDetail(side.querySelector('[data-look][aria-pressed="true"]'));
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", async function () {
    if (preview) preview.stop();
    dialog.remove();
    if ((JSON.stringify(look) === JSON.stringify(before) && !outfitsChanged) || !worldNow) return;
    worldNow.settings = Object.assign({}, worldNow.settings, { avatar: look });
    worldMyLook = look;
    worldJoin(); // (the others see your new look)
    try {
      await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
    } catch (problem) {
      worldSays("Your look isn't saved: " + friendlyError(problem), false, true);
    }
  });
  document.body.appendChild(dialog);
  dialog.showModal();
}

async function worldPickQuality() {
  const now = worldQuality();
  const choices = [["low", "Low: fastest (no real shadows)"], ["medium", "Medium"], ["high", "High: the most detail"]];
  let dialog = document.getElementById("worldQualityDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldQualityDialog";
  const h = document.createElement("h3");
  h.textContent = "Picture quality";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Lower is faster on older phones. It looks the same style either way. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quality = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quality", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value !== now && worldNow) worldShow();
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// How far you see (the big world): nearer is lighter for older phones
function worldPickDistance() {
  const now = localStorage.getItem("sunrise-world-distance") || "normal";
  const choices = [["near", "Near: the lightest"], ["normal", "Normal"], ["far", "Far: see more of the world (slower)"]];
  let dialog = document.getElementById("worldDistanceDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldDistanceDialog";
  const h = document.createElement("h3");
  h.textContent = "How far you see";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "The land near you is drawn properly, and further off more simply, out to the mist. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.distance = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-distance", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (worldShown && worldShown.setDistance) worldShown.setDistance(worldDistance());
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
async function worldCredits() {
  let packs = [];
  try {
    const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    const response = await fetch(new URL("../../assets/world/registry.json", base).href);
    packs = (await response.json()).packs || [];
  } catch (problem) {
    // (offline: still say the main thing)
  }
  const words = packs.length ? packs.map((p) => p.name + ": " + p.author + " (" + p.licence + ")").join(" · ") : "Models by Kay Lousberg (KayKit, CC0) and made in Sunrise.";
  tellUser("Who made the models", { words: words + ". The 3D is drawn with Three.js (MIT licence)." });
}

// ----- Play and Build -----
function worldModeShown(mode) {
  worldMode = mode;
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  const building = mode === "build";
  $id("worldBuildPanel").hidden = !building;
  // (the stick sits just above the build panel, however tall it is)
  if (building && !worldModeShown.watching && typeof ResizeObserver === "function") {
    worldModeShown.watching = new ResizeObserver(() => $id("worldApp").style.setProperty("--world-build-h", $id("worldBuildPanel").offsetHeight + "px"));
    worldModeShown.watching.observe($id("worldBuildPanel"));
  }
  $id("worldPlay").hidden = !worldWalk;
  $id("worldPlay").classList.toggle("building", building); // (Build: just the stick, above the build panel)
  $id("worldApp").classList.toggle("building", building);
  const visiting = Boolean(worldNow && worldNow.visiting);
  $id("worldLook").hidden = building || visiting;
  $id("worldBuildButton").hidden = visiting && !worldNow.canBuild;
  $id("worldMap").hidden = Boolean(worldNow && worldNow.inside);
  $id("worldName").readOnly = visiting;
  $id("worldWhose").hidden = !visiting;
  if (visiting) $id("worldWhose").textContent = nameOf(worldNow.owner) + "'s island";
  worldShowCoins();
  $id("worldShop").hidden = building || $id("worldCoins").hidden;
  $id("worldPhoto").hidden = building;
  worldRoomsShow();
  worldQuestCard();
  worldHotbarShow();
  worldMiniShow();
  if (building) $id("worldHint").hidden = true;
  const button = $id("worldBuildButton");
  button.textContent = "";
  button.append(iconElement(building ? "person-standing" : "hammer"));
  const words = document.createElement("span");
  words.textContent = building ? "Play" : "Build";
  button.append(words);
  button.title = building ? "Back to playing" : "Build";
  button.setAttribute("aria-label", button.title);
  button.classList.toggle("on", building);
}
async function worldEnterBuild() {
  if (!worldShown || worldMode === "build") return;
  if (worldNow.visiting && !worldNow.canBuild) return;
  const builder = worldPeopleNow.find((p) => p.building);
  if (builder) {
    worldSays((builder.name || "Someone") + " is building: you can build when they've finished.", false, true);
    setTimeout(() => worldSays(""), 4000);
    return;
  }
  if (worldChannel) worldChannel.setBuilding(true);
  let build;
  try {
    build = await worldModule("build.js");
  } catch (problem) {
    return worldSays("Couldn't open Build mode: " + friendlyError(problem), false, true);
  }
  if (!worldShown || worldMode === "build") return;
  if (worldWalk) worldWalk.pause(true, true); // (you can walk about while you build)
  worldStopAdventure();
  worldModeShown("build");
  worldBuildForPlace();
  worldBuilder = build.startBuilding(worldShown, { surface: document.getElementById("worldView"), onChange: worldBuildChanged, onEdit: worldSaveSoon, canUse: (id) => worldOwns(id) });
  worldShowTray(worldNow.inside ? (["nature", "outdoors"].includes(worldShowTray.now) || !worldShowTray.now ? "furniture" : worldShowTray.now) : worldShowTray.now || "nature");
  worldBuildChanged(worldBuilder.state());
}
function worldLeaveBuild() {
  if (worldMode !== "build") return;
  if (worldChannel) worldChannel.setBuilding(false);
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  if (worldWalk) {
    worldWalk.pause(false);
    worldWalk.follow();
  }
  worldModeShown("play");
  worldSaveNow();
  worldStartAdventure();
}
// The kinds of things in the tray, and which registry kinds go in each
const worldCategories = [
  { id: "nature", name: "Nature", icon: "tree-pine", from: ["plants"] },
  { id: "build", name: "Build", icon: "house", from: [] },
  { id: "furniture", name: "Furniture", icon: "armchair", from: ["furniture", "lights"] },
  { id: "decorations", name: "Decorations", icon: "sparkles", from: ["decorations"] },
  { id: "outdoors", name: "Outdoors", icon: "flower-2", from: ["outdoors", "vehicles"] },
  { id: "mine", name: "Mine", icon: "heart", from: [] },
  { id: "models", name: "My models", icon: "wand-sparkles", from: [] },
  { id: "adventure", name: "Adventure", icon: "flag", from: [] },
  { id: "animals", name: "Animals", icon: "egg", from: [] },
];
async function worldTrayItems(cat) {
  const kind = worldCategories.find((c) => c.id === cat);
  if (cat === "adventure") {
    const made = worldParts.view.madeItems.filter((i) => i.category === "adventure");
    return [{ id: "example-treasure", name: "Treasure hunt (an example)", example: true }].concat(made);
  }
  if (cat === "models") {
    // Model Maker first, then the models you've made (their own pictures)
    const mine = await worldModels();
    // (grouped by their category: furniture, decorations, buildings…; then by name)
    const order = ["furniture", "decoration", "building", "nature", "lights", "toys", "other"];
    const catOf = (m) => (m.parts && order.includes(m.parts.cat) ? m.parts.cat : "other");
    const sorted = mine.slice().sort((a, b) => order.indexOf(catOf(a)) - order.indexOf(catOf(b)) || String(a.name).localeCompare(String(b.name)));
    return [{ id: "model-maker", name: "Model Maker", maker: true }].concat(
      sorted.map((m) => ({ id: "custom." + m.id, name: m.name, w: 1, picture: m.thumbnail, about: catOf(m) + ((m.parts && m.parts.tags) || []).map((t) => " #" + t).join("") })),
    );
  }
  const made = worldParts.view.madeItems.filter((i) => i.category === cat);
  let registry = { items: [] };
  try {
    registry = await (await worldModule("assets.js")).loadRegistry(worldParts.assetsBase);
  } catch (problem) {
    // (offline: the things made in code still show)
  }
  const seen = {};
  // (the old city bench: the cosy bench is in its place)
  return made.concat(registry.items.filter((i) => i.tray !== false && i.id !== "city.bench" && kind.from.includes(i.category)).map((i) => ({ id: i.id, name: worldNiceName(i.name, seen), w: i.w })));
}
// "Chair A wood" → "Wood chair"; "Bed double B" → "Double bed 2" (the models' names are for makers)
function worldNiceName(name, seen) {
  let words = name.replace(/\b[A-H]\b/g, "").replace(/pictureframe/i, "picture frame").replace(/\s+/g, " ").trim().toLowerCase().split(" ");
  const before = ["wood", "double", "single", "small", "medium", "large", "big", "low", "long", "standing", "oval", "rectangle", "stripes", "decorated"];
  if (words.includes("lamp")) before.push("table");
  const back = words.filter((w) => !before.includes(w));
  const front = words.filter((w) => before.includes(w));
  words = front.concat(back);
  let nice = words.join(" ");
  nice = nice.charAt(0).toUpperCase() + nice.slice(1);
  seen[nice] = (seen[nice] || 0) + 1;
  return seen[nice] > 1 ? nice + " " + seen[nice] : nice;
}
async function worldShowTray(cat) {
  worldShowTray.now = cat;
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
  const tray = document.getElementById("worldTray");
  const ticket = (worldShowTray.ticket = (worldShowTray.ticket || 0) + 1);
  const items = await worldTrayItems(cat);
  if (ticket !== worldShowTray.ticket) return;
  tray.textContent = "";
  tray.scrollLeft = 0;
  let pictures = Promise.resolve();
  for (const item of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldItem";
    b.dataset.item = item.id;
    b.title = item.name + (item.about ? " (" + item.about + ")" : "");
    b.setAttribute("aria-pressed", "false");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 56;
    img.height = 56;
    const name = document.createElement("span");
    name.textContent = item.name;
    b.append(img, name);
    const sale = worldShopItem(item.id);
    if (sale && !worldOwns(item.id)) {
      // (from the shop: tap to see it there)
      b.classList.add("locked");
      b.title = item.name + ": " + sale.price + " coins in the shop";
      const price = document.createElement("em");
      price.className = "worldPrice";
      price.append(iconElement("coins"), document.createTextNode(" " + sale.price));
      b.append(price);
    }
    if (item.example) {
      b.classList.add("worldItemMaker");
      img.replaceWith(Object.assign(document.createElement("span"), { className: "worldItemIcon" }));
      b.querySelector(".worldItemIcon").appendChild(iconElement("flag"));
    }
    if (item.maker) {
      b.classList.add("worldItemMaker");
      img.replaceWith(Object.assign(document.createElement("span"), { className: "worldItemIcon" }));
      b.querySelector(".worldItemIcon").appendChild(iconElement("wand-sparkles"));
    }
    b.addEventListener("click", async function () {
      if (!worldBuilder) return;
      if (item.maker) return worldOpenModelMaker();
      if (item.example) return worldPlaceTreasureHunt();
      if (worldShopItem(item.id) && !worldOwns(item.id)) return worldOpenCoins("shop", item.id);
      // (your Sunrise things: which drawing, game… first; tapping it again stops placing)
      if (item.shows && worldBuilder.state().picked !== item.id) {
        const ref = await worldChooseLink(item.id);
        if (!ref || !worldBuilder) return;
        return worldBuilder.pickTray({ id: item.id, w: item.w, name: item.name, ref });
      }
      worldBuilder.pickTray({ id: item.id, w: item.w, name: item.name });
      worldHotbarRemember(item);
    });
    tray.appendChild(b);
    // (the little pictures: one after another, so the screen stays smooth)
    if (item.picture) {
      img.src = item.picture;
      continue;
    }
    if (item.maker || item.example) continue;
    pictures = pictures.then(async function () {
      if (ticket !== worldShowTray.ticket || !worldBuilder) return;
      const url = await worldBuilder.picture(item.id, item.w);
      if (url) img.src = url;
    });
  }
  if (worldBuilder) worldBuildChanged(worldBuilder.state());
}
function worldBuildPanelSetUp() {
  const panel = document.getElementById("worldBuildPanel");
  const icons = { things: "shapes", paint: "paint-roller", height: "mountain", change: "image", edit: "wand-sparkles", rules: "zap", turn: "rotate-cw", copy: "copy", delete: "trash-2", done: "check" };
  panel.querySelectorAll("[data-tool]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.tool]));
    b.addEventListener("click", () => worldBuilder && worldBuilder.tool(b.dataset.tool));
  });
  panel.querySelectorAll("[data-do]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.do]));
    b.addEventListener("click", function () {
      if (!worldBuilder) return;
      if (b.dataset.do === "change") worldChangeLink();
      if (b.dataset.do === "edit" && worldBuilder.selected()) worldOpenModelMaker(worldBuilder.selected().a.slice(7));
      if (b.dataset.do === "rules" && worldBuilder.selected()) worldOpenRules(worldBuilder.selected());
      if (b.dataset.do === "turn") worldBuilder.turn();
      if (b.dataset.do === "copy") worldBuilder.copy();
      if (b.dataset.do === "delete") worldBuilder.remove();
      if (b.dataset.do === "done") worldBuilder.select(null);
    });
  });
  setIconLabel(document.getElementById("worldUndo"), "undo-2");
  setIconLabel(document.getElementById("worldRedo"), "redo-2");
  document.getElementById("worldUndo").addEventListener("click", () => worldBuilder && worldBuilder.undo());
  document.getElementById("worldRedo").addEventListener("click", () => worldBuilder && worldBuilder.redo());
  const cats = document.getElementById("worldCats");
  for (const c of worldCategories) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.cat = c.id;
    b.setAttribute("aria-pressed", "false");
    b.append(iconElement(c.icon));
    const words = document.createElement("span");
    words.textContent = c.name;
    b.append(words);
    b.addEventListener("click", () => worldShowTray(c.id));
    cats.appendChild(b);
  }
  const grid = document.createElement("button");
  grid.type = "button";
  grid.id = "worldGrid";
  grid.className = "worldGrid";
  grid.title = "On the grid: things go in the middle of a tile and turn in quarter turns. Off: anywhere.";
  grid.append(iconElement("grid-3x3"));
  const gridWords = document.createElement("span");
  gridWords.textContent = "Grid";
  grid.append(gridWords);
  grid.addEventListener("click", () => worldBuilder && worldBuilder.grid(!worldBuilder.state().grid));
  cats.appendChild(grid);
  const paintsPart = document.getElementById("worldPaintPart");
  for (const p of [
    { id: "g", name: "Grass", colour: "#8ed46b" },
    { id: "s", name: "Sand", colour: "#f4dca6" },
    { id: "p", name: "Path", colour: "#e3c193" },
    { id: "d", name: "Soil", colour: "#9c6b45" },
    { id: "k", name: "Stone", colour: "#c4beb7" },
    { id: "f", name: "Wood floor", colour: "#d9a066" },
    { id: "c", name: "Carpet", colour: "#f3c4cf" },
    { id: ".", name: "Water", colour: "#4fc0e0" },
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.paint = p.id;
    b.setAttribute("aria-pressed", "false");
    const dot = document.createElement("span");
    dot.className = "worldPaintDot";
    dot.style.setProperty("--swatch", p.colour);
    const words = document.createElement("span");
    words.textContent = p.name;
    b.append(dot, words);
    b.addEventListener("click", () => worldBuilder && worldBuilder.paint(p.id));
    paintsPart.appendChild(b);
  }
  // (home: wallpaper, with the floors)
  const papers = document.createElement("div");
  papers.id = "worldWallpapers";
  papers.className = "worldWallpapers";
  papers.hidden = true;
  for (const [id, name, colour] of [["cream", "Cream", "#fbe9cf"], ["mint", "Mint stripes", "#b2f2bb"], ["rose", "Rose", "#ffc9c9"], ["sky", "Sky with stars", "#d0ebff"], ["honey", "Honey", "#ffe066"], ["lilac", "Lilac dots", "#e5dbff"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.wallpaper = id;
    const dot = document.createElement("span");
    dot.className = "worldPaintDot";
    dot.style.setProperty("--swatch", colour);
    const words = document.createElement("span");
    words.textContent = name;
    b.append(dot, words);
    b.addEventListener("click", function () {
      if (!worldShown || !worldShown.home) return;
      worldShown.setWallpaper(id);
      papers.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      worldSaveSoon();
    });
    papers.appendChild(b);
  }
  paintsPart.after(papers);
  document.querySelector('#worldHeightPart [data-height="1"]').prepend(iconElement("arrow-up"));
  document.querySelector('#worldHeightPart [data-height="-1"]').prepend(iconElement("arrow-down"));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.addEventListener("click", () => worldBuilder && worldBuilder.height(Number(b.dataset.height))));
  // Keys, on a computer
  document.addEventListener("keydown", function (e) {
    if (currentScreen !== "world" || worldMode !== "build" || !worldBuilder || document.getElementById("worldModelMaker")) return;
    const t = e.target;
    if ((t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) || document.querySelector("dialog[open]")) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (ctrl && key === "z" && !e.shiftKey) worldBuilder.undo();
    else if (ctrl && (key === "y" || (key === "z" && e.shiftKey))) worldBuilder.redo();
    else if (!ctrl && (e.key === "Delete" || e.key === "Backspace")) worldBuilder.remove();
    else if (!ctrl && key === "r") worldBuilder.turn();
    else if (e.key === "Escape") {
      if (worldBuilder.state().picked) worldBuilder.pickTray(null);
      else worldBuilder.select(null);
    } else return;
    e.preventDefault();
  });
}
// What Build mode is doing → the panel and the hint
function worldBuildChanged(s) {
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  document.querySelectorAll("#worldBuildPanel [data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === s.tool)));
  $id("worldThingsPart").hidden = s.tool !== "things";
  $id("worldPaintPart").hidden = s.tool !== "paint";
  $id("worldWallpapers").hidden = s.tool !== "paint" || !(worldShown && worldShown.home);
  $id("worldHeightPart").hidden = s.tool !== "height";
  document.querySelectorAll("#worldTray [data-item]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.item === s.picked)));
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.paint === s.paint)));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.height) === s.height)));
  $id("worldGrid").setAttribute("aria-pressed", String(s.grid));
  $id("worldThingBar").hidden = !s.selected || s.tool !== "things";
  $id("worldThingBar").querySelector('[data-do="change"]').hidden = !worldLinkedItem(s.selected);
  $id("worldThingBar").querySelector('[data-do="edit"]').hidden = !/^custom\./.test(s.selected || "");
  $id("worldUndo").disabled = !s.canUndo;
  $id("worldRedo").disabled = !s.canRedo;
  const nameOf = (id) => {
    const b = document.querySelector('#worldTray [data-item="' + id + '"]');
    return b ? b.title : "it";
  };
  const paintName = { g: "grass", s: "sand", p: "path", d: "soil", k: "stone", f: "wood floor", ".": "water" }[s.paint];
  let words = s.message;
  if (!words && s.tool === "things") words = s.picked ? "Tap the ground to put " + nameOf(s.picked) + " there. Tap it below again to stop." : s.selected ? "Drag it, or an arrow, to move it; drag round the ring to turn it. Or Turn, Copy, Delete." : "Pick something below, then tap the ground. Tap a thing on your island to change it.";
  if (!words && s.tool === "paint") words = "Drag over the ground to paint it " + paintName + (s.paint === "." ? " (a pond, or more sea)." : ". Paint on the sea to make more land.");
  if (!words && s.tool === "height") words = "Drag over the ground to " + (s.height > 0 ? "raise it a step. Jump up, or put Stairs." : "lower it a step.");
  $id("worldBuildHint").textContent = words;
}

// ----- Saving your changes (a moment after you make them) -----
function worldSaveSoon() {
  worldSavedSays("Not saved yet…");
  clearTimeout(worldSaveTimer);
  worldSaveTimer = setTimeout(worldSaveNow, 1200);
}
function worldSavedSays(words) {
  const s = document.getElementById("worldSaved");
  if (s) s.textContent = words;
}
// Save the pieces that changed (one at a time; careful: if another device
// changed a piece since, you get the newest island instead)
async function worldSaveNow() {
  clearTimeout(worldSaveTimer);
  if (worldSaving) await worldSaving;
  if (!worldShown || !worldNow || !worldShown.changed()) return;
  const shown = worldShown;
  const id = worldNow.id;
  worldSaving = (async function () {
    worldSavedSays("Saving…");
    let clash = false;
    let failed = false;
    let refused = false;
    for (const c of shown.takeChanges()) {
      try {
        // (a piece of the open land you changed for the first time: added; the others: saved carefully)
        const done = c.fresh ? await Server.addChunk(id, c.cx, c.cz, c.data) : await Server.saveChunk(id, c.cx, c.cz, c.data, c.since);
        if (done && done.ok) shown.saved(c.cx, c.cz, done.updated_at);
        else clash = true;
      } catch (problem) {
        if (c.fresh && /row-level security|check constraint/.test(String(problem && problem.message))) {
          // (too many changed pieces, or a server from before the big world: trying again won't help)
          worldSays("This piece can't be saved: your world keeps changes in up to 400 pieces of land (or the server needs update 34, supabase/updates/update-34-big-world.sql). Undo it, or build nearer your other things.", false, true);
          shown.unsaved(c.cx, c.cz);
          refused = true;
          continue;
        }
        if (/buy it first/.test(String(problem && problem.message))) {
          // (a shop thing that isn't yours: trying again won't help)
          worldSays(friendlyError(problem) + " Undo it, or buy it (the coin button).", false, true);
          shown.unsaved(c.cx, c.cz);
          refused = true;
          continue;
        }
        failed = true;
        shown.unsaved(c.cx, c.cz);
      }
    }
    if (failed) {
      worldSavedSays("Not saved: trying again soon");
      clearTimeout(worldSaveTimer);
      worldSaveTimer = setTimeout(worldSaveNow, 5000);
    } else if (refused) worldSavedSays("Not saved");
    else {
      worldSavedSays("Saved");
      worldRefreshQuests(); // (building can finish a quest)
      if (worldChannel) worldChannel.changed(); // (anyone else here: the new island)
    }
    return clash;
  })();
  const clash = await worldSaving;
  worldSaving = null;
  if (clash && worldShown === shown) {
    // (another device changed it: show the newest)
    try {
      worldNow.chunks = await Server.worldChunks(id);
      // (inside your home, but it isn't on the server: back out on the island, never an empty screen)
      if (worldNow.inside && !worldNow.chunks.some((c) => c.cx === 16 && c.cz === 16)) worldNow.inside = false;
      if (worldNow.inside && !worldNow.chunks.some((c) => c.cx === worldNow.room && c.cz === 16)) worldNow.room = 16;
      const wasBuilding = worldMode === "build";
      if (worldShown) worldShown.changed = () => false;
      worldStopKeepChunks = true;
      await worldShow();
      if (wasBuilding) await worldEnterBuild();
      worldSays("Your island was changed somewhere else (another device?), so this is the newest. Your last change might need doing again.", false, true);
      setTimeout(() => worldSays(""), 6000);
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  }
}
let worldStopKeepChunks = false; // (showing the newest from the server: don't keep this device's)
window.addEventListener("pagehide", () => worldSaveNow());
document.addEventListener("visibilitychange", () => document.hidden && worldSaveNow());

// ----- The map: your island from above, your named places -----
function worldOpenMap() {
  if (!worldShown || !worldNow) return;
  const shown = worldShown;
  let dialog = document.getElementById("worldMapDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldMapDialog";
  const h = document.createElement("h3");
  h.textContent = "Map of " + (worldNow.name || "your island");
  const canvas = document.createElement("canvas");
  canvas.id = "worldMapCanvas";
  canvas.className = "worldMapCanvas";
  canvas.setAttribute("aria-label", "A map of your island. Tap a spot to go there or to name it.");
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = worldMode === "build" ? "Tap a spot: Look here, or name it." : "Tap a spot: go there, or name it (a garden, a house…).";
  // (the big world: how much of it the map shows)
  const zooms = document.createElement("div");
  zooms.className = "worldMapZooms";
  zooms.setAttribute("role", "group");
  zooms.setAttribute("aria-label", "How much of the world");
  zooms.hidden = !shown.land;
  for (const [value, words] of [["here", "Near you"], ["area", "This area (2 km)"], ["world", "Whole world (" + (shown.land ? shown.land.km : 16) + " km)"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.zoom = value;
    b.textContent = words;
    b.setAttribute("aria-pressed", String(value === "here"));
    zooms.appendChild(b);
  }
  const buttons = document.createElement("div");
  buttons.className = "worldMapButtons";
  const go = document.createElement("button");
  go.type = "button";
  go.id = "worldMapGo";
  go.disabled = true;
  go.append(iconElement(worldMode === "build" ? "eye" : "person-standing"), document.createTextNode(worldMode === "build" ? " Look here" : " Go here"));
  const name = document.createElement("button");
  name.type = "button";
  name.id = "worldMapName";
  name.disabled = true;
  name.append(iconElement("map-pin"), document.createTextNode(" Name this place"));
  name.hidden = Boolean(worldNow.visiting); // (a friend's island: their places, not yours to change)
  const homeButton = document.createElement("button");
  homeButton.type = "button";
  homeButton.id = "worldMapHome";
  homeButton.append(iconElement("house"), document.createTextNode(worldMode === "build" ? " Look at home" : " Go home"));
  homeButton.hidden = !shown.land;
  buttons.append(go, name, homeButton);
  const list = document.createElement("ul");
  list.className = "worldPlaces";
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, zooms, canvas, note, buttons, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();

  let spot = null; // (tiles)
  let zoom = "here";
  const places = () => (Array.isArray(worldNow.settings.places) ? worldNow.settings.places : []);
  // (what the map shows, in tiles: near you, the pieces that are shown; further: the land from far off)
  const youAt = function () {
    if (worldWalk && worldMode !== "build") {
      const me = worldWalk.spot();
      return shown.toTiles(me.x, me.z);
    }
    const t = shown.view.controls.target;
    return shown.toTiles(t.x, t.z);
  };
  const area = function () {
    if (zoom === "world") return { i: shown.world.minI, j: shown.world.minJ, size: shown.world.maxI - shown.world.minI };
    const [i, j] = youAt();
    return { i: Math.round(i - 1024), j: Math.round(j - 1024), size: 2048 };
  };
  const draw = () => (zoom === "here" ? worldDrawMap(canvas, shown, places(), spot) : worldDrawLandMap(canvas, shown, area(), places(), spot, youAt()));
  zooms.addEventListener("click", function (e) {
    const b = e.target.closest("[data-zoom]");
    if (!b) return;
    zoom = b.dataset.zoom;
    zooms.querySelectorAll("[data-zoom]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    spot = null;
    go.disabled = name.disabled = true;
    draw();
  });
  const goTo = async function (x, z) {
    dialog.close();
    const [sx, sz] = shown.toScene(x, z);
    // (far off: the land there made ready first)
    if (shown.travel && !shown.ready(sx, sz) && !(await shown.travel(sx, sz))) return worldSays("That's past the edge of the world.", false, true);
    if (worldShown !== shown) return;
    if (worldMode === "build" || !worldWalk) {
      // (Build mode: the camera looks there)
      const c = shown.view.controls;
      const offset = shown.view.camera.position.clone().sub(c.target);
      c.target.set(sx, Math.max(0.5, shown.groundAt(sx, sz) || 0), sz);
      shown.view.camera.position.copy(c.target).add(offset);
      c.update();
    } else if (!worldWalk.goNear(sx, sz, shown.land ? 24 : 6)) worldSays("You can't stand there (the sea?). Try another spot.", false, true);
  };
  homeButton.addEventListener("click", () => goTo(16, 13.5));
  const savePlaces = async function (list) {
    worldNow.settings = Object.assign({}, worldNow.settings, { places: list });
    try {
      await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  };
  const showPlaces = function () {
    list.textContent = "";
    for (const p of places()) {
      const li = document.createElement("li");
      li.append(iconElement("map-pin"));
      const words = document.createElement("span");
      words.textContent = p.n;
      const g = document.createElement("button");
      g.type = "button";
      g.textContent = worldMode === "build" ? "Look" : "Go";
      g.setAttribute("aria-label", (worldMode === "build" ? "Look at " : "Go to ") + p.n);
      g.addEventListener("click", () => goTo(p.x, p.z));
      const x = document.createElement("button");
      x.type = "button";
      x.className = "worldPlaceRemove";
      x.setAttribute("aria-label", "Take away " + p.n);
      x.title = "Take away";
      x.append(iconElement("x"));
      x.hidden = Boolean(worldNow.visiting);
      x.addEventListener("click", async function () {
        await savePlaces(places().filter((q) => q !== p));
        showPlaces();
        draw();
      });
      li.append(words, g, x);
      list.appendChild(li);
    }
  };
  canvas.addEventListener("click", function (e) {
    const r = canvas.getBoundingClientRect();
    if (zoom !== "here") {
      const a = area();
      spot = { x: a.i + ((e.clientX - r.left) / r.width) * a.size, z: a.j + ((e.clientY - r.top) / r.height) * a.size };
    } else {
      const b = shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
      const span = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
      spot = { x: b.minI + ((e.clientX - r.left) / r.width) * span, z: b.minJ + ((e.clientY - r.top) / r.height) * span };
    }
    go.disabled = false;
    name.disabled = places().length >= 20;
    draw();
  });
  go.addEventListener("click", () => spot && goTo(spot.x, spot.z));
  name.addEventListener("click", async function () {
    if (!spot) return;
    const here = spot;
    const words = await askText("Name this place", { placeholder: "My garden", most: 24, yes: "Add it" });
    if (!words) return;
    await savePlaces(places().concat([{ n: words.slice(0, 24), x: Math.round(here.x * 10) / 10, z: Math.round(here.z * 10) / 10 }]));
    showPlaces();
    draw();
  });
  showPlaces();
  draw();
}
// The big world from far off (the map's This area and Whole world): the land
// worked out from the seed, a dot every few tiles, with hills shaded; your
// places, your home and you. area: { i, j, size } in tiles
let worldLandPicture = null;
function worldDrawLandMap(canvas, shown, area, places, spot, you) {
  const land = shown.land;
  const css = canvas.clientWidth || 320;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(css * ratio);
  const p = canvas.getContext("2d");
  const key = area.i + "," + area.j + "," + area.size;
  if (!worldLandPicture || worldLandPicture.key !== key || worldLandPicture.land !== land) {
    const n = 220; // (dots each way)
    const picture = document.createElement("canvas");
    picture.width = picture.height = n;
    const q = picture.getContext("2d");
    const img = q.createImageData(n, n);
    const step = area.size / n;
    const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
    const colours = { s: hex(0xf8e2b0), p: hex(0xdcd5dc), d: hex(0x9c6b45), k: hex(0xc4beb7), w: hex(0xf4f7fb), f: hex(0xd9a066) };
    const greens = { m: hex(0x93d873), f: hex(0x4f9e5e), d: hex(0xcfc47a), c: hex(0x8cc2a8), a: hex(0x9fb592) };
    const heights = new Float32Array(n * n);
    const looks = [];
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const l = land.look(area.i + (a + 0.5) * step, area.j + (b + 0.5) * step);
        heights[b * n + a] = l.h;
        looks.push(l);
      }
    for (let k = 0; k < n * n; k++) {
      const l = looks[k];
      let c;
      if (l.h < 0.08) {
        const deep = Math.min(1, -l.h / 2.2);
        c = [79 - deep * 25, 192 - deep * 40, 224 - deep * 10];
      } else c = l.t === "g" ? greens[l.b] || greens.m : colours[l.t] || colours.s;
      // (hills: lit from the top left)
      const a = k % n;
      const b = Math.floor(k / n);
      const up = a > 0 && b > 0 ? heights[(b - 1) * n + a - 1] : l.h;
      const shade = l.h < 0.08 ? 1 : Math.max(0.72, Math.min(1.25, 1 + (l.h - up) * (0.5 / Math.max(1, step / 4))));
      img.data[k * 4] = Math.min(255, c[0] * shade);
      img.data[k * 4 + 1] = Math.min(255, c[1] * shade);
      img.data[k * 4 + 2] = Math.min(255, c[2] * shade);
      img.data[k * 4 + 3] = 255;
    }
    q.putImageData(img, 0, 0);
    worldLandPicture = { key, land, canvas: picture };
  }
  p.imageSmoothingEnabled = true;
  p.drawImage(worldLandPicture.canvas, 0, 0, canvas.width, canvas.height);
  const cell = canvas.width / area.size;
  const at = (x, z) => [(x - area.i) * cell, (z - area.j) * cell];
  const pin = function (x, z, colour, label) {
    const [px, pz] = at(x, z);
    if (px < -20 || pz < -20 || px > canvas.width + 20 || pz > canvas.height + 20) return;
    p.fillStyle = colour;
    p.strokeStyle = "white";
    p.lineWidth = 2 * ratio;
    p.beginPath();
    p.arc(px, pz, 6 * ratio, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    if (!label) return;
    p.font = "700 " + 13 * ratio + "px system-ui, sans-serif";
    p.textAlign = "center";
    p.lineWidth = 4 * ratio;
    p.strokeStyle = "rgba(255, 255, 255, 0.95)";
    p.strokeText(label, px, pz - 10 * ratio);
    p.fillStyle = "#3b2a26";
    p.fillText(label, px, pz - 10 * ratio);
  };
  for (const pl of places) pin(pl.x, pl.z, "#7048e8", pl.n);
  // (you at home: one pin, "You", not two names on top of each other)
  const atHome = you && Math.hypot(you[0] - 16, you[1] - 16) * cell < 34 * ratio;
  pin(16, 16, "#c4553f", atHome ? "" : "Home");
  if (you) pin(you[0], you[1], "#ff7e5f", atHome ? "You (home)" : "You");
  if (spot) pin(spot.x, spot.z, "#3b2a26", "");
}
// Draw the island from above: the ground, the things, your places, you
function worldDrawMap(canvas, shown, places, spot, plain) {
  const b = shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
  const size = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
  const css = plain ? 320 : canvas.clientWidth || 320;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = canvas.height = Math.round(css * ratio);
  const p = canvas.getContext("2d");
  const cell = canvas.width / size;
  p.fillStyle = "#4fc0e0";
  p.fillRect(0, 0, canvas.width, canvas.height);
  p.translate(-b.minI * cell, -b.minJ * cell); // (a bigger island: its top left corner can be at minus tiles)
  const colours = { g: "#93d873", s: "#f8e2b0", p: "#dcd5dc", d: "#9c6b45", k: "#c4beb7", f: "#d9a066", c: "#f3c4cf", w: "#f4f7fb" };
  if (plain) {
    p.fillStyle = "#56cfe4";
    p.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (let j = b.minJ; j < b.maxJ; j++)
    for (let i = b.minI; i < b.maxI; i++) {
      const t = shown.tileAt(i, j);
      if (!t || !colours[t.kind]) continue;
      p.fillStyle = colours[t.kind];
      p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      if (t.level) {
        p.fillStyle = "rgba(60, 40, 20, " + t.level * 0.08 + ")";
        p.fillRect(i * cell, j * cell, cell + 0.5, cell + 0.5);
      }
    }
  // the things (their footprints)
  for (const e of shown.entries) {
    const f = shown.footOf(e);
    const [x, z] = shown.toTiles(f.x, f.z);
    p.save();
    p.translate(x * cell, z * cell);
    p.rotate(-f.r);
    p.fillStyle = /^nature\.(tree|pine|bush)|kit\.hedge/.test(e.a) ? "rgba(40, 110, 60, 0.8)" : /^kit\.roof/.test(e.a) ? "rgba(196, 85, 63, 0.55)" : "rgba(70, 50, 40, 0.6)";
    if (f.round) {
      p.beginPath();
      p.arc(0, 0, Math.max(2, f.hx * cell), 0, Math.PI * 2);
      p.fill();
    } else p.fillRect(-f.hx * cell, -f.hz * cell, Math.max(2, f.hx * 2 * cell), Math.max(2, f.hz * 2 * cell));
    p.restore();
  }
  const pin = function (x, z, colour, label) {
    p.fillStyle = colour;
    p.strokeStyle = "white";
    p.lineWidth = 2 * ratio;
    p.beginPath();
    p.arc(x * cell, z * cell, 6 * ratio, 0, Math.PI * 2);
    p.fill();
    p.stroke();
    if (!label) return;
    p.font = "700 " + 13 * ratio + "px system-ui, sans-serif";
    p.textAlign = "center";
    p.lineWidth = 4 * ratio;
    p.strokeStyle = "rgba(255, 255, 255, 0.95)";
    p.strokeText(label, x * cell, z * cell - 10 * ratio);
    p.fillStyle = "#3b2a26";
    p.fillText(label, x * cell, z * cell - 10 * ratio);
  };
  if (plain) return;
  for (const pl of places) pin(pl.x, pl.z, "#7048e8", pl.n);
  if (worldWalk && worldMode !== "build") {
    const me = worldWalk.spot();
    const [x, z] = shown.toTiles(me.x, me.z);
    pin(x, z, "#ff7e5f", "You");
  }
  if (spot) pin(spot.x, spot.z, "#3b2a26", "");
}

// ----- Coins: quests and the shop (update 31) -----
// The server counts and pays: the app only shows. (If update 31 isn't on
// the server yet, there are no coins, and everything is free, as before.)
let worldCoins = null; // { coins, owned: Set, shop: [{ id, kind, name, price }], board: [quests] }
async function worldLoadCoins() {
  try {
    const [coins, owned, shop, board] = await Promise.all([Server.myCoins(), Server.myInventory(), Server.shopItems(), Server.questBoard()]);
    worldCoins = { coins, owned: new Set(owned), shop, board };
  } catch (problem) {
    worldCoins = null;
  }
  worldShowCoins();
  if (worldBuilder && worldShowTray.now) worldShowTray(worldShowTray.now); // (the tray's locks)
}
async function worldRefreshQuests() {
  if (!worldCoins) return;
  try {
    worldCoins.board = await Server.questBoard();
    worldShowCoins();
  } catch (problem) {
    // (next time)
  }
}
const worldShopItem = (id) => (worldCoins && worldCoins.shop.find((s) => s.id === id)) || null;
const worldOwns = (id) => !worldShopItem(id) || worldCoins.owned.has(id);
const worldQuestsReady = () => (worldCoins ? worldCoins.board.filter((q) => q.progress >= q.goal && !q.claimed).length : 0);
function worldShowCoins() {
  const pill = document.getElementById("worldCoins");
  if (!pill) return;
  pill.hidden = !worldCoins || Boolean(worldNow && worldNow.visiting); // (your coins: at home)
  if (!worldCoins) return;
  pill.querySelector(".worldCoinsNumber").textContent = String(worldCoins.coins);
  worldQuestCard();
  const ready = worldQuestsReady();
  const dot = pill.querySelector(".worldCoinsDot");
  dot.hidden = !ready;
  dot.textContent = String(ready);
  pill.setAttribute("aria-label", worldCoins.coins + " coins" + (ready ? ", " + ready + " quest" + (ready > 1 ? "s" : "") + " ready to collect" : "") + ". Quests and the shop");
  const open = document.getElementById("worldCoinsDialog");
  if (open && open.open) open.querySelector(".worldCoinsTitle").textContent = worldCoins.coins + " coins";
}
// Buy something (asks first). The server checks the price and your coins.
async function worldBuy(id) {
  const item = worldShopItem(id);
  if (!item || !worldCoins) return false;
  if (worldCoins.coins < item.price) {
    await tellUser("Not enough coins yet", { words: item.name + " costs " + item.price + " coins, and you have " + worldCoins.coins + ". Do quests to get more (the coin button)." });
    return false;
  }
  if (!(await askYesNo("Buy " + item.name + "?", { words: "It costs " + item.price + " coins (you have " + worldCoins.coins + ").", yes: "Buy it" }))) return false;
  try {
    worldCoins.coins = await Server.buyItem(id);
    worldCoins.owned.add(id);
    worldShowCoins();
    if (worldBuilder && worldShowTray.now) worldShowTray(worldShowTray.now);
    return true;
  } catch (problem) {
    await tellUser("Couldn't buy it", { words: friendlyError(problem) });
    // (the server knows best: ask it again)
    worldLoadCoins();
    return false;
  }
}
async function worldClaim(id) {
  try {
    worldCoins.coins = await Server.claimQuest(id);
  } catch (problem) {
    worldSays(friendlyError(problem), false, true);
    setTimeout(() => worldSays(""), 4000);
  }
  await worldRefreshQuests();
}

// The coins window: Quests, Shop, History
function worldOpenCoins(tab, focusId) {
  if (!worldCoins) return;
  let dialog = document.getElementById("worldCoinsDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldCoinsDialog";
  const h = document.createElement("h3");
  h.className = "worldCoinsHead";
  const title = document.createElement("span");
  title.className = "worldCoinsTitle";
  title.textContent = worldCoins.coins + " coins";
  h.append(iconElement("coins"), title);
  const about = document.createElement("p");
  about.className = "makerAddAbout";
  about.textContent = "Coins are just for fun: do quests to get them, spend them in the shop. (Never real money.)";
  const tabs = document.createElement("div");
  tabs.className = "worldCoinsTabs";
  tabs.setAttribute("role", "group");
  const body = document.createElement("div");
  body.className = "worldCoinsBody";
  const show = function (name) {
    tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tab === name)));
    body.textContent = "";
    if (name === "quests") worldCoinsQuests(body);
    if (name === "shop") worldCoinsShop(body, focusId);
    if (name === "history") worldCoinsHistory(body);
  };
  for (const [name, words, icon] of [["quests", "Quests", "target"], ["shop", "Shop", "package"], ["history", "History", "history"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tab = name;
    b.append(iconElement(icon), document.createTextNode(" " + words));
    b.addEventListener("click", () => show(name));
    tabs.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Close";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(h, about, tabs, body, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
  dialog.worldShow = show;
  show(tab || "quests");
  // (the newest from the server: a quest you've just finished)
  Promise.all([Server.myCoins(), Server.questBoard()])
    .then(function ([coins, board]) {
      if (!worldCoins || !dialog.isConnected) return;
      worldCoins.coins = coins;
      worldCoins.board = board;
      worldShowCoins();
      const now = tabs.querySelector('[aria-pressed="true"]');
      if (now && now.dataset.tab === "quests") show("quests");
    })
    .catch(() => {});
}
function worldCoinsQuests(body) {
  const again = () => body.isConnected && worldCoinsQuests(body);
  body.textContent = "";
  for (const [period, heading] of [["day", "Today"], ["week", "This week"], ["once", "Once"]]) {
    const list = worldCoins.board.filter((q) => q.period === period);
    if (!list.length) continue;
    const h = document.createElement("h4");
    h.textContent = heading;
    const ul = document.createElement("ul");
    ul.className = "worldQuests";
    for (const q of list) {
      const li = document.createElement("li");
      li.dataset.quest = q.id;
      li.className = q.claimed ? "got" : q.progress >= q.goal ? "ready" : "";
      const words = document.createElement("span");
      words.className = "worldQuestWords";
      const name = document.createElement("b");
      name.textContent = q.name;
      const small = document.createElement("small");
      small.textContent = q.about;
      const bar = document.createElement("span");
      bar.className = "worldQuestBar";
      bar.setAttribute("aria-label", q.progress + " of " + q.goal);
      const fill = document.createElement("span");
      fill.style.setProperty("--done", Math.round((100 * q.progress) / q.goal) + "%");
      bar.appendChild(fill);
      const count = document.createElement("small");
      count.className = "worldQuestCount";
      count.textContent = q.progress + " / " + q.goal;
      words.append(name, small, bar, count);
      let end;
      if (q.claimed) {
        end = document.createElement("span");
        end.className = "worldQuestGot";
        end.append(iconElement("check"), document.createTextNode(" Got " + q.reward));
      } else if (q.progress >= q.goal) {
        end = document.createElement("button");
        end.type = "button";
        end.className = "worldClaim";
        end.append(iconElement("coins"), document.createTextNode(" Get " + q.reward));
        end.addEventListener("click", async function () {
          end.disabled = true;
          await worldClaim(q.id);
          again();
        });
      } else {
        end = document.createElement("span");
        end.className = "worldQuestReward";
        end.append(iconElement("coins"), document.createTextNode(" " + q.reward));
      }
      li.append(words, end);
      ul.appendChild(li);
    }
    body.append(h, ul);
  }
}
async function worldCoinsShop(body, focusId) {
  const again = () => body.isConnected && worldCoinsShop(body);
  body.textContent = "";
  const things = worldCoins.shop.filter((s) => s.kind === "thing");
  const outfits = worldCoins.shop.filter((s) => s.kind === "outfit");
  const section = function (heading, items, picture) {
    const h = document.createElement("h4");
    h.textContent = heading;
    const grid = document.createElement("div");
    grid.className = "worldShop";
    for (const item of items) {
      const card = document.createElement("div");
      card.className = "worldShopItem" + (worldOwns(item.id) ? " owned" : "") + (item.id === focusId ? " focus" : "");
      card.dataset.shop = item.id;
      const pic = picture(item);
      const name = document.createElement("b");
      name.textContent = item.name;
      const buy = document.createElement("button");
      buy.type = "button";
      if (worldOwns(item.id)) {
        buy.disabled = true;
        buy.append(iconElement("check"), document.createTextNode(" Yours"));
      } else {
        buy.append(iconElement("coins"), document.createTextNode(" " + item.price));
        buy.setAttribute("aria-label", "Buy " + item.name + " for " + item.price + " coins");
        buy.addEventListener("click", async function () {
          if (await worldBuy(item.id)) {
            worldSays(item.kind === "thing" ? item.name + " is yours! Find it in Build (the hammer)." : item.name + " is yours! Wear it in Your look (the person button).");
            setTimeout(() => worldSays(""), 5000);
          }
          again();
        });
      }
      card.append(pic, name, buy);
      grid.appendChild(card);
    }
    body.append(h, grid);
  };
  let build = null;
  try {
    build = await worldModule("build.js");
  } catch (problem) {
    // (no pictures: names still)
  }
  if (!body.isConnected) return;
  section("For your island", things, function (item) {
    const img = document.createElement("img");
    img.alt = "";
    img.width = 64;
    img.height = 64;
    if (build && worldShown) worldModule("assets.js").then((a) => a.loadRegistry(worldParts.assetsBase)).then((r) => build.pictureOf(worldShown, item.id, (r.byId[item.id] || {}).w)).then((url) => url && (img.src = url)).catch(() => {});
    return img;
  });
  section("For your avatar", outfits, function (item) {
    const dot = document.createElement("span");
    const hex = (worldParts && (worldParts.avatar.shopCapes[item.id] || worldParts.avatar.shopHats[item.id])) || "#ccc";
    dot.className = "worldShopDot" + (hex === "rainbow" ? " rainbow" : "");
    if (hex !== "rainbow") dot.style.setProperty("--swatch", hex);
    return dot;
  });
  const focus = focusId && body.querySelector('[data-shop="' + focusId + '"]');
  if (focus) focus.scrollIntoView({ block: "center" });
}
async function worldCoinsHistory(body) {
  body.textContent = "";
  let rows = [];
  try {
    rows = await Server.coinHistory();
  } catch (problem) {
    body.textContent = friendlyError(problem);
    return;
  }
  if (!body.isConnected) return;
  if (!rows.length) {
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = "Nothing yet: your coins in and out will show here.";
    body.appendChild(p);
    return;
  }
  const ul = document.createElement("ul");
  ul.className = "worldHistory";
  for (const r of rows) {
    const li = document.createElement("li");
    const amount = document.createElement("b");
    amount.className = r.amount > 0 ? "in" : "out";
    amount.textContent = (r.amount > 0 ? "+" : "−") + Math.abs(r.amount);
    const what = document.createElement("span");
    const quest = worldCoins.board.find((q) => q.id === r.ref);
    const item = worldShopItem(r.ref);
    what.textContent = r.reason + (quest ? ": " + quest.name : item ? ": " + item.name : "");
    const when = document.createElement("small");
    when.textContent = new Date(r.at).toLocaleDateString();
    li.append(amount, what, when);
    ul.appendChild(li);
  }
  body.appendChild(ul);
}

// ----- Your Sunrise things on your island (phase 5: js/world/linked.js) -----
// A painting shows one of your drawings, a sign a sticker or words, a
// trophy a badge, an arcade machine a game, a TV an animation. The island
// keeps only which one (a "ref"); the pictures are fetched here.
let worldUseNow = null; // (the arcade machine you're next to)
let worldLinkData = null; // (your drawings, games, stickers, badges: fetched once each time World shows)
const worldLinkedItem = (id) => (id && worldParts && worldParts.view ? worldParts.view.madeItems.find((i) => i.id === id && i.shows) : null) || null;
function worldLinks() {
  if (!worldLinkData && worldNow && worldNow.visiting) {
    // (a friend's island: only what's on it, from the server)
    const id = worldNow.id;
    const quiet = (p) => Promise.resolve(p).catch(() => []);
    worldLinkData = Promise.all([quiet(Server.worldPictures(id)), quiet(Server.worldStickers(id)), quiet(Server.worldBadges(id)), quiet(Server.friendGames())]).then(([drawings, stickers, badges, friends]) => ({ drawings, games: [], friends, stickers, badges, visiting: id }));
  }
  if (!worldLinkData)
    worldLinkData = (async function () {
      const quiet = (p) => p.catch(() => []);
      const [drawings, games, friends, stickers, fun] = await Promise.all([
        quiet(Server.listDrawings()),
        quiet(Server.listCreations()),
        quiet(Server.friendGames()),
        quiet(Server.myStickers()),
        quiet(Server.myFunStats()),
      ]);
      const me = currentUser && currentUser.id;
      return {
        drawings: (drawings || []).filter((d) => d.owner === me && !d.deleted_at),
        games: games || [],
        friends: (friends || []).filter((g) => g.owner !== me),
        stickers: stickers || [],
        badges: (((fun || [])[0] || {}).badges || []).map((b) => b.badge),
      };
    })();
  return worldLinkData;
}
function worldLoadImage(src) {
  return new Promise(function (done, fail) {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = src;
  });
}
// A badge as a picture: its colour, its icon, its name
async function worldBadgePicture(id) {
  const badge = typeof badgeList !== "undefined" ? badgeList.find((b) => b.id === id) : null;
  if (!badge) return null;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const p = c.getContext("2d");
  p.fillStyle = "#fff8e1";
  p.fillRect(0, 0, 256, 256);
  p.fillStyle = badge.colour;
  p.beginPath();
  p.arc(128, 104, 74, 0, Math.PI * 2);
  p.fill();
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[badge.icon] || "") + "</svg>";
  try {
    p.drawImage(await worldLoadImage("data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)), 80, 56, 96, 96);
  } catch (problem) {
    // (just the colour)
  }
  p.fillStyle = "#3b2a26";
  p.font = "700 26px system-ui, sans-serif";
  p.textAlign = "center";
  p.fillText(badge.name, 128, 222, 236);
  return c;
}
// Words on a sign: as big as they fit
function worldWordsPicture(words) {
  const c = document.createElement("canvas");
  c.width = 420;
  c.height = 260;
  const p = c.getContext("2d");
  p.fillStyle = "#e9c48f";
  p.fillRect(0, 0, c.width, c.height);
  p.fillStyle = "#4a2f1d";
  p.textAlign = "center";
  p.textBaseline = "middle";
  let size = 90;
  p.font = "800 " + size + "px system-ui, sans-serif";
  while (size > 24 && p.measureText(words).width > c.width - 40) {
    size -= 4;
    p.font = "800 " + size + "px system-ui, sans-serif";
  }
  p.fillText(words, c.width / 2, c.height / 2, c.width - 30);
  return c;
}
// An animation's frames (a drawing with frames: animate.js), as pictures
async function worldAnimation(id) {
  const row = worldNow && worldNow.visiting ? { state: await Server.worldDrawing(worldNow.id, id) } : await Server.getDrawing(id);
  if (!row || row.deleted_at || !row.state) return null;
  const s = row.state || {};
  const frames = Array.isArray(s.frames) ? s.frames.slice(0, 24) : null;
  if (!frames || frames.length < 2) return null;
  const layers = (Array.isArray(s.layers) ? s.layers : []).filter((l) => l && !l.hidden);
  const paper = !s.paper || s.paper === "white" || s.paper === "transparent" ? "#ffffff" : s.paper;
  const out = [];
  for (const frame of frames) {
    const sources = layers.map((l) => (frame ? frame[l.id] : l.image)).filter((src) => typeof src === "string" && src.startsWith("data:image/"));
    const images = await Promise.all(sources.map((src) => worldLoadImage(src).catch(() => null)));
    const first = images.find(Boolean);
    const w = first ? first.width : 320;
    const h = first ? first.height : 240;
    const k = Math.min(1, 320 / w);
    const c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    const p = c.getContext("2d");
    p.fillStyle = paper;
    p.fillRect(0, 0, c.width, c.height);
    for (const img of images) if (img) p.drawImage(img, 0, 0, c.width, c.height);
    out.push(c);
  }
  return { frames: out, fps: Math.max(1, Math.min(24, Number(s.fps) || 8)) };
}
// What a thing shows (view.js asks): { picture, background } or { frames, fps }, or null (gone: blank)
async function worldLink(ref, id) {
  const data = await worldLinks();
  const [kind, key] = [ref.slice(0, 2), ref.slice(2)];
  if (ref === "me") {
    const me = await Server.myProfile().catch(() => null);
    return me && me.avatar ? { picture: await worldLoadImage(me.avatar) } : null;
  }
  if (kind === "d:") {
    const d = data.drawings.find((x) => x.id === key);
    if (!d) return null; // (deleted, or not yours: a blank frame)
    if (id === "sunrise.tv") {
      const moving = await worldAnimation(key).catch(() => null);
      if (moving) return moving;
    }
    return d.thumbnail ? { picture: await worldLoadImage(d.thumbnail) } : null;
  }
  if (kind === "g:" && data.visiting) {
    const g = await Server.worldGame(data.visiting, key).catch(() => null);
    return g && g.thumbnail ? { picture: await worldLoadImage(g.thumbnail), background: "#1b1b2a" } : null;
  }
  if (kind === "g:" || kind === "f:") {
    const g = kind === "g:" ? data.games.find((x) => x.id === key) : data.friends.find((x) => x.game === key);
    return g && g.thumbnail ? { picture: await worldLoadImage(g.thumbnail), background: "#1b1b2a" } : null;
  }
  if (kind === "s:") {
    const s = data.stickers.find((x) => String(x.id) === key);
    return s ? { picture: await worldLoadImage(s.picture), background: "#e9c48f" } : null;
  }
  if (kind === "w:") return { picture: worldWordsPicture(key) };
  if (kind === "b:") {
    if (!data.badges.includes(key)) return null;
    const c = await worldBadgePicture(key);
    return c ? { picture: c } : null;
  }
  return null;
}
// Which drawing (game, sticker, badge…) should it show? A window to pick one.
// Gives back its ref, or null.
async function worldChooseLink(id, current) {
  const item = worldLinkedItem(id);
  if (!item) return null;
  const data = await worldLinks();
  return new Promise(function (finish) {
    let answer = null;
    let dialog = document.getElementById("worldLinkDialog");
    if (dialog) dialog.remove();
    dialog = document.createElement("dialog");
    dialog.id = "worldLinkDialog";
    const h = document.createElement("h3");
    h.textContent = item.name + ": " + { drawing: "which drawing?", photo: "which picture?", sign: "a sticker, or words?", badge: "which badge?", game: "which game?", animation: "which animation?" }[item.shows];
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = item.about;
    const grid = document.createElement("div");
    grid.className = "worldLinks";
    const choice = function (ref, title, picture) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "worldLink";
      b.dataset.ref = ref;
      b.setAttribute("aria-pressed", String(ref === current));
      if (picture instanceof HTMLElement) b.appendChild(picture);
      else {
        const img = document.createElement("img");
        img.alt = "";
        if (picture) img.src = picture;
        b.appendChild(img);
      }
      const words = document.createElement("span");
      words.textContent = title;
      b.appendChild(words);
      b.addEventListener("click", function () {
        answer = ref;
        dialog.close();
      });
      grid.appendChild(b);
    };
    const none = function (words) {
      const n = document.createElement("p");
      n.className = "makerAddAbout";
      n.textContent = words;
      grid.appendChild(n);
    };
    if (item.shows === "photo" && currentUser) choice("me", "Your profile picture", null);
    if (["drawing", "photo", "animation"].includes(item.shows)) {
      for (const d of data.drawings) choice("d:" + d.id, d.title || "Untitled drawing", d.thumbnail);
      if (!data.drawings.length) none("You haven't saved any drawings yet. Draw one first (the Draw app), then put it here.");
      if (item.shows === "animation") p.textContent += " Drawings with frames play; others stay still.";
    }
    if (item.shows === "game") {
      for (const g of data.games) choice("g:" + g.id, g.title || "My game", g.thumbnail);
      for (const g of data.friends) choice("f:" + g.game, g.title + " (" + nameOf(g.owner) + ")", g.thumbnail);
      if (!data.games.length && !data.friends.length) none("No games yet. Make one in Games → Make your own game (or a friend can share one with you).");
    }
    if (item.shows === "sign") {
      const words = document.createElement("button");
      words.type = "button";
      words.className = "worldLink worldLinkWords";
      words.append(iconElement("type"), document.createTextNode(" Words…"));
      words.addEventListener("click", async function () {
        const typed = await askText("What should the sign say?", { placeholder: "Welcome!", most: 24, yes: "Put it up" });
        if (!typed) return;
        answer = "w:" + typed.slice(0, 24);
        dialog.close();
      });
      grid.appendChild(words);
      for (const s of data.stickers) choice("s:" + s.id, "Sticker", s.picture);
      if (!data.stickers.length) none("(Stickers you make in the Draw app show here too.)");
    }
    if (item.shows === "badge") {
      for (const b of data.badges) {
        const badge = typeof badgeList !== "undefined" ? badgeList.find((x) => x.id === b) : null;
        if (!badge) continue;
        const dot = document.createElement("span");
        dot.className = "worldLinkBadge";
        dot.style.setProperty("--swatch", badge.colour);
        dot.appendChild(iconElement(badge.icon));
        choice("b:" + b, badge.name, dot);
      }
      if (!data.badges.length) none("No badges yet. Earn one by drawing (the Draw app shows how), then put its trophy here.");
    }
    const close = document.createElement("div");
    close.className = "askButtons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => dialog.close());
    close.appendChild(cancel);
    dialog.append(h, p, grid, close);
    dialog.addEventListener("close", function () {
      dialog.remove();
      finish(answer);
    });
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}
// Change what the picked thing shows
async function worldChangeLink() {
  if (!worldBuilder) return;
  const e = worldBuilder.selected();
  if (!e || !worldLinkedItem(e.a)) return;
  const ref = await worldChooseLink(e.a, e.ref);
  if (ref && worldBuilder && worldBuilder.selected() === e) worldBuilder.setRef(e, ref);
}
// Play the game in an arcade machine (Maker's player), then back to your island
async function worldPlayArcade(use) {
  if (!use || !use.ref) return tellUser("This arcade machine has no game yet", { words: "Pick one in Build: tap the machine, then Change." });
  const [kind, id] = [use.ref.slice(0, 2), use.ref.slice(2)];
  let row = null;
  try {
    if (kind === "g:" && worldNow.visiting) row = await Server.worldGame(worldNow.id, id);
    else row = kind === "g:" ? await Server.getDrawing(id) : kind === "f:" ? await Server.sharedGame(id) : null;
  } catch (problem) {
    return tellUser("Couldn't start the game", { words: friendlyError(problem) });
  }
  if (!row || row.deleted_at) return tellUser("That game isn't there any more", { words: "Pick another one in Build: tap the machine, then Change." });
  if (typeof makerPlay !== "function") return;
  const pictures = {};
  for (const [k, v] of Object.entries(row.pictures || {})) if (typeof v === "string" && v.startsWith("data:image/")) pictures[k] = v;
  if (worldWalk) worldWalk.pause(true);
  makerAfterPlay = function () {
    showScreen("world");
    if (worldWalk) worldWalk.pause(false);
  };
  makerBuild();
  showScreen("maker");
  await makerPlay(false, { title: row.title || "Game", state: makerCleanState(row.state, pictures), pictures });
  if (kind === "f:") Server.playedGame(id).catch(function () {}); // (a friend's game: it counts for quests)
}

// ----- Your own models (phase 6: Model Maker, js/world/modelmaker.js) -----
let worldModelList = null; // (your models: { id, name, parts, thumbnail }, fetched once each time World shows)
let worldVisitModels = null; // (on a friend's island: the models on it)
function worldModels() {
  if (!worldModelList) worldModelList = Server.myModels().catch(() => []);
  return worldModelList;
}
// A model's parts, for view.js (by its id)
async function worldModelData(id) {
  const list = worldNow && worldNow.visiting ? await (worldVisitModels = worldVisitModels || Server.worldModels(worldNow.id).catch(() => [])) : await worldModels();
  const m = list.find((x) => x.id === id);
  return m ? m.parts : null;
}
// Model Maker: start from a template (or change one of yours)
async function worldOpenModelMaker(editId) {
  if (!worldShown || document.getElementById("worldModelMaker")) return;
  let maker;
  try {
    maker = await worldModule("modelmaker.js");
  } catch (problem) {
    return worldSays("Couldn't open Model Maker: " + friendlyError(problem), false, true);
  }
  const mine = await worldModels();
  let start = editId ? mine.find((m) => m.id === editId) : null;
  if (editId && !start) return tellUser("That model isn't there any more");
  if (!start) {
    const choice = await worldPickTemplate(maker.templates, mine);
    if (!choice) return;
    start = choice.id ? choice : { name: choice.template.name === "Start from nothing" ? "My model" : "My " + choice.template.name.toLowerCase(), parts: choice.template.model };
  }
  const id = start.id || null;
  worldShown.pause(true); // (the island is covered: no need to draw it)
  window.worldModelMakerOpen = maker.openModelMaker(document.getElementById("worldApp"), {
    model: start.parts,
    name: start.name,
    pickDrawing: async function () {
      const ref = await worldChooseLink("sunrise.painting");
      return ref && ref.startsWith("d:") ? ref.slice(2) : null;
    },
    picture: (drawing) => worldLink("d:" + drawing, "custom").then((got) => (got ? got.picture : null)),
    onSave: async function (saved) {
      const newId = await Server.saveModel(id, { name: saved.name, parts: saved.model, thumbnail: saved.thumbnail });
      worldModelList = null;
      await worldModels();
      if (worldShown) await worldShown.forget("custom." + newId);
      if (worldBuilder) {
        await worldShowTray("models");
        // (a new one, or Publish to My World: ready to put on your island with a tap)
        if (!id || saved.publish) {
          worldBuilder.pickTray({ id: "custom." + newId, w: 1, name: saved.name });
          if (saved.publish) worldSays("Tap where it goes on your island.");
        }
      }
    },
    onDelete: id
      ? async function () {
          const placed = worldShown ? worldShown.entries.filter((e) => e.a === "custom." + id) : [];
          const words = placed.length ? "It's on your island " + (placed.length === 1 ? "once" : placed.length + " times") + ": it goes from there too." : "It isn't on your island.";
          if (!(await askYesNo("Delete " + start.name + "?", { words, yes: "Delete", danger: true }))) return false;
          try {
            await Server.deleteModel(id);
          } catch (problem) {
            await tellUser("Couldn't delete it", { words: friendlyError(problem) });
            return false;
          }
          for (const e of placed) worldShown.remove(e);
          if (placed.length) {
            worldShown.finishChange();
            worldSaveSoon();
          }
          worldModelList = null;
          if (worldBuilder) worldShowTray("models");
          return true;
        }
      : null,
    onClose: function () {
      window.worldModelMakerOpen = null;
      if (worldShown) worldShown.pause(false);
    },
  });
}
// The first question: which template (or one of yours to change)
function worldPickTemplate(templates, mine) {
  return new Promise(function (finish) {
    let answer = null;
    const dialog = document.createElement("dialog");
    dialog.id = "worldTemplateDialog";
    const h = document.createElement("h3");
    h.textContent = "Model Maker";
    const p = document.createElement("p");
    p.className = "makerAddAbout";
    p.textContent = "Make your own 3D thing out of parts. Start with one of these, then change it as much as you like.";
    const grid = document.createElement("div");
    grid.className = "worldLinks";
    const icons = { chair: "armchair", table: "layout-dashboard", lamp: "sun", sign: "flag", empty: "plus" };
    for (const t of templates) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "worldLink";
      b.dataset.template = t.id;
      const pic = document.createElement("span");
      pic.className = "worldLinkBadge worldTemplateIcon";
      pic.appendChild(iconElement(icons[t.id] || "box"));
      const words = document.createElement("span");
      words.textContent = t.name;
      b.append(pic, words);
      b.addEventListener("click", () => ((answer = { template: t }), dialog.close()));
      grid.appendChild(b);
    }
    dialog.append(h, p, grid);
    if (mine.length) {
      const h2 = document.createElement("h4");
      h2.textContent = "Or change one of yours";
      const yours = document.createElement("div");
      yours.className = "worldLinks";
      for (const m of mine) {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "worldLink";
        b.dataset.model = m.id;
        const img = document.createElement("img");
        img.alt = "";
        if (m.thumbnail) img.src = m.thumbnail;
        const words = document.createElement("span");
        words.textContent = m.name;
        b.append(img, words);
        b.addEventListener("click", () => ((answer = m), dialog.close()));
        yours.appendChild(b);
      }
      dialog.append(h2, yours);
    }
    const close = document.createElement("div");
    close.className = "askButtons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", () => dialog.close());
    close.appendChild(cancel);
    dialog.append(close);
    dialog.addEventListener("close", () => (dialog.remove(), finish(answer)));
    document.body.appendChild(dialog);
    dialog.showModal();
  });
}

// ----- Rules: things that do things (phase 7: js/world/adventure.js) -----
// World's own blocks, in Maker's block editor (set "world": never in a
// Maker game). Kinds reuse Maker's colours.
const worldRuleKinds = [
  ["when", "When", "zap"],
  ["looks", "Talk", "message-circle"],
  ["move", "Do", "sparkles"],
  ["points", "Notes", "bookmark"],
  ["control", "Control", "rotate-cw"],
  ["checks", "Checks", "circle-help"],
];
const worldVerbs = [
  ["talk", "talk to"],
  ["open", "open"],
  ["use", "use"],
  ["read", "read"],
  ["push", "push"],
];
const worldSoundNames = ["chime", "magic", "door", "win", "oops"].map((s) => [s, s]);
const worldRuleBlocks = [
  { type: "w_use", kind: "when", shape: "hat", words: "when you {verb} this", f: { verb: { choose: worldVerbs, value: "talk" } } },
  { type: "w_near", kind: "when", shape: "hat", words: "when you come near this" },
  { type: "w_start", kind: "when", shape: "hat", words: "when the island opens" },
  { type: "w_receive", kind: "when", shape: "hat", words: "when this gets the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_every", kind: "when", shape: "hat", words: "every {s} seconds", f: { s: { number: [0.5, 600], value: 5 } } },
  { type: "w_say", kind: "looks", words: "say {text}", f: { text: { text: 120, value: "Hello!" } } },
  { type: "w_ask", kind: "looks", words: "ask {text} answers {a} or {b}", f: { text: { text: 80, value: "Do you want to help?" }, a: { text: 20, value: "Yes" }, b: { text: 20, value: "No" } } },
  { type: "w_quest", kind: "looks", words: "start a quest: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_done", kind: "looks", words: "quest done: {text}", f: { text: { text: 60, value: "Find the treasure" } } },
  { type: "w_banner", kind: "looks", words: "show {text} big", f: { text: { text: 40, value: "Well done!" } } },
  { type: "w_open", kind: "move", words: "open this" },
  { type: "w_close", kind: "move", words: "close this" },
  { type: "w_light", kind: "move", words: "turn the light {how}", f: { how: { choose: [["on", "on"], ["off", "off"], ["switch", "on or off"]], value: "on" } } },
  { type: "w_hide", kind: "move", words: "hide this" },
  { type: "w_show", kind: "move", words: "show this" },
  { type: "w_spin", kind: "move", words: "spin round" },
  { type: "w_hop", kind: "move", words: "hop" },
  { type: "w_take", kind: "move", words: "take me to {thing}", f: { thing: { choose: "worldThings", value: "" } } },
  { type: "w_sound", kind: "move", words: "play sound {name}", f: { name: { choose: worldSoundNames, value: "chime" } } },
  { type: "w_set", kind: "points", words: "set note {box} to {n}", f: { box: { text: 20, value: "key" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_add", kind: "points", words: "add {n} to note {box}", f: { n: { number: [-9999, 9999], value: 1 }, box: { text: 20, value: "stars" } } },
  { type: "w_wait", kind: "control", words: "wait {s} seconds", f: { s: { number: [0, 60], value: 1 } } },
  { type: "w_send", kind: "control", words: "send the message {msg}", f: { msg: { text: 20, value: "go" } } },
  { type: "w_if", kind: "control", shape: "c", words: "if {cond}" },
  { type: "w_ifelse", kind: "control", shape: "c2", words: "if {cond}", words2: "else" },
  { type: "w_repeat", kind: "control", shape: "c", words: "repeat {n} times", f: { n: { number: [1, 50], value: 3 } } },
  { type: "w_compare", kind: "checks", shape: "check", words: "note {box} {op} {n}", f: { box: { text: 20, value: "key" }, op: { choose: [["=", "is"], [">", "is more than"], ["<", "is less than"]], value: "=" }, n: { number: [-9999, 9999], value: 1 } } },
  { type: "w_answer", kind: "checks", shape: "check", words: "the answer was {text}", f: { text: { text: 20, value: "Yes" } } },
  { type: "w_isopen", kind: "checks", shape: "check", words: "{thing} is open", f: { thing: { choose: "worldThings", value: "this" } } },
];
if (typeof makerBlockList !== "undefined" && !makerBlockInfo.w_use)
  for (const b of worldRuleBlocks) {
    const info = Object.assign({ set: "world", shape: "step" }, b);
    makerBlockList.push(info);
    makerBlockInfo[b.type] = info;
  }

let worldAdventure = null;
async function worldStartAdventure() {
  worldStopAdventure();
  if (!worldShown || !worldWalk || worldMode === "build") return;
  let adventure;
  try {
    adventure = await worldModule("adventure.js");
  } catch (problem) {
    return;
  }
  const shown = worldShown;
  if (!shown || shown !== worldShown || worldMode === "build" || worldAdventure) return;
  worldAdventure = adventure.startAdventure(shown, {
    walk: worldWalk,
    clean: (b) => (typeof makerCleanStacks === "function" ? makerCleanStacks(b, "world") : []),
    say: (name, words) => worldTalk(name, words, [["Next", true]]),
    ask: (name, words, answers) => worldTalk(name, words, answers.length ? answers.map((a) => [a, a]) : [["OK", ""]]),
    banner: worldBanner,
    quests: worldShowQuests,
    sound: worldSound,
    face: function (actor) {
      if (!worldWalk) return;
      const me = worldWalk.spot();
      actor.face(me.x, me.z);
    },
    problem: (name, problem) => worldSays((name ? name + ": " : "") + (problem && problem.message ? problem.message : "its rules stopped"), false, true),
    cancel: () => worldTalkClose(null),
  });
  // (each picture: who you're near, the timers)
  if (!shown.adventureTick) {
    shown.adventureTick = true;
    shown.view.onTick(function (t, dt) {
      if (worldAdventure && worldShown === shown && worldWalk && worldMode === "play") worldAdventure.tick(dt || 0, worldWalk.spot());
    });
  }
}
function worldStopAdventure() {
  if (worldAdventure) worldAdventure.stop();
  worldAdventure = null;
  worldShowQuests([]);
  if (worldShown && worldShown.resetActors) worldShown.resetActors(); // (back to how it's built)
}
// Using a thing: its rules (talk, open…), or an arcade machine's game
function worldUseThing(u) {
  if (u && u.verb === "enter") return worldGoInside();
  if (u && u.verb === "ride") return worldWalk && worldWalk.ride(u);
  if (u && u.verb === "getout") {
    if (worldWalk && !worldWalk.getOut()) {
      worldSays("Get closer to land (or the dock) to get out.", false, true);
      setTimeout(() => worldSays(""), 3000);
    }
    return;
  }
  if (u && u.e) {
    if (worldAdventure) worldAdventure.use(u.e);
  } else worldPlayArcade(u);
}
// Talking: a box at the bottom with who's talking, the words, and Next (or the answers)
let worldTalkDone = null;
function worldTalk(name, words, buttons) {
  worldTalkClose(null);
  return new Promise(function (resolve) {
    worldTalkDone = resolve;
    const box = document.getElementById("worldTalk");
    document.getElementById("worldTalkName").textContent = name || "";
    document.getElementById("worldTalkName").hidden = !name;
    document.getElementById("worldTalkWords").textContent = words;
    const row = document.getElementById("worldTalkButtons");
    row.textContent = "";
    for (const [label, value] of buttons) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", () => worldTalkClose(value));
      row.appendChild(b);
    }
    box.hidden = false;
    document.getElementById("worldPlay").classList.add("talking");
    if (worldWalk) worldWalk.pause(true); // (you stand still while you talk)
    row.firstChild.focus();
  });
}
function worldTalkClose(value) {
  const done = worldTalkDone;
  worldTalkDone = null;
  const box = document.getElementById("worldTalk");
  if (box) box.hidden = true;
  const play = document.getElementById("worldPlay");
  if (play) play.classList.remove("talking");
  if (done && worldWalk && worldMode === "play") worldWalk.pause(false);
  if (done) done(value);
}
// A big message in the middle (a quest done, "You found it!")
function worldBanner(words) {
  const b = document.getElementById("worldBanner");
  if (!b) return;
  b.textContent = words;
  b.hidden = false;
  b.classList.remove("pop");
  void b.offsetWidth;
  b.classList.add("pop");
  clearTimeout(worldBanner.timer);
  worldBanner.timer = setTimeout(() => (b.hidden = true), 2800);
}
// Your quests on this island (from its rules), top left
function worldShowQuests(list) {
  worldShowQuests.island = list;
  worldQuestCard();
}
function worldSound(name) {
  if (typeof playSunriseNotes !== "function") return;
  const notes = {
    chime: [[0, 880, 0.15, 0.15], [0.12, 1320, 0.3, 0.15]],
    magic: [[0, 660, 0.1, 0.12], [0.08, 880, 0.1, 0.12], [0.16, 1100, 0.1, 0.12], [0.24, 1320, 0.3, 0.12]],
    door: [[0, 196, 0.12, 0.2], [0.1, 147, 0.2, 0.2]],
    win: [[0, 523, 0.15, 0.18], [0.15, 659, 0.15, 0.18], [0.3, 784, 0.35, 0.18]],
    oops: [[0, 330, 0.15, 0.15], [0.15, 262, 0.3, 0.15]],
  }[name];
  if (notes) playSunriseNotes(notes);
}
// A thing's rules: its name, and its blocks (Maker's editor, World's blocks)
function worldOpenRules(e) {
  if (!worldBuilder || typeof makerBlocksEditor !== "function") return;
  let stacks = makerCleanStacks(e.b || [], "world");
  let dialog = document.getElementById("worldRulesDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldRulesDialog";
  const h = document.createElement("h3");
  h.textContent = "Rules: what it does";
  const label = document.createElement("label");
  label.className = "worldRulesName";
  const words = document.createElement("span");
  words.textContent = "Its name";
  const name = document.createElement("input");
  name.id = "worldRulesName";
  name.maxLength = 30;
  name.value = e.n || "";
  name.placeholder = "The king, Treasure chest…";
  name.autocomplete = "off";
  label.append(words, name);
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Start with a When block (like “when you talk to this”), then put blocks under it. Try it in Play.";
  const holder = document.createElement("div");
  holder.id = "worldRulesBlocks";
  holder.className = "worldRulesBlocks";
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  let keep = false;
  cancel.addEventListener("click", () => dialog.close());
  done.addEventListener("click", () => ((keep = true), dialog.close()));
  close.append(cancel, done);
  dialog.append(h, label, p, holder, close);
  dialog.addEventListener("close", function () {
    dialog.remove();
    if (keep && worldBuilder) worldBuilder.setRules(e, { n: name.value.trim().slice(0, 30), b: makerCleanStacks(stacks, "world") });
  });
  document.body.appendChild(dialog);
  dialog.showModal();
  const named = () => (worldShown ? worldShown.entries.filter((x) => x.n && x !== e).map((x) => [x.n, x.n]) : []);
  const ed = makerBlocksEditor(holder, {
    stacks,
    things: () => [],
    set: "world",
    kinds: worldRuleKinds,
    choices: { worldThings: () => [["", "(pick a thing)"], ["this", "this"]].concat(named()) },
    before: function () {},
    changed: function () {},
    setStacks: (s) => (stacks = s),
  });
  if (ed && ed.show) ed.show();
  dialog.worldEditor = ed; // (for tests)
  dialog.worldStacks = () => stacks;
}
// The example: a king with a key, and a treasure chest that only opens once you've talked to him
async function worldPlaceTreasureHunt() {
  if (!worldBuilder || !worldShown) return;
  const B = function (type, f, extra) {
    const b = makerNewBlock(type);
    Object.assign(b.f, f || {});
    return Object.assign(b, extra || {});
  };
  const t = worldShown.view.controls.target;
  const [tx, tz] = worldShown.toTiles(t.x, t.z);
  const place = async function (id, x, z, rules) {
    if (worldBuilder.state().picked !== id) worldBuilder.pickTray({ id, w: 1 });
    await worldBuilder.tapTile(x, z);
    const e = worldBuilder.selected();
    if (e && e.a === id) worldBuilder.setRules(e, rules);
    return e;
  };
  await place("sunrise.person_knight", tx - 1, tz, {
    n: "The king",
    b: [
      { id: makerId(), x: 16, y: 16, blocks: [B("w_start"), B("w_quest", { text: "Talk to the king" })] },
      {
        id: makerId(),
        x: 16,
        y: 140,
        blocks: [
          B("w_use", { verb: "talk" }),
          B("w_say", { text: "Hello, traveller! I'm the king of this island." }),
          B("w_say", { text: "My treasure is in the chest. Here's the key!" }),
          B("w_set", { box: "key", n: 1 }),
          B("w_done", { text: "Talk to the king" }),
          B("w_quest", { text: "Open the treasure chest" }),
        ],
      },
    ],
  });
  await place("sunrise.chest", tx + 1, tz, {
    n: "Treasure chest",
    b: [
      {
        id: makerId(),
        x: 16,
        y: 16,
        blocks: [
          B("w_use", { verb: "open" }),
          B("w_ifelse", {}, { cond: B("w_compare", { box: "key", op: "=", n: 1 }), body: [B("w_open"), B("w_done", { text: "Open the treasure chest" })], body2: [B("w_say", { text: "It's locked. Maybe the king has the key?" })] }),
        ],
      },
    ],
  });
  worldBuilder.pickTray(null);
  worldBuildChanged(worldBuilder.state());
  worldSays("A king and a treasure chest! Press Play, then talk to the king.");
  setTimeout(() => worldSays(""), 5000);
}

// ----- Together: visiting friends, seeing each other, building in turns (phase 8) -----
let worldMyLook = null; // (your look: from your own island, wherever you are)
let worldChannel = null; // (the island's live channel: Server.joinWorld)
let worldTogether = null; // (everyone else here: js/world/together.js)
let worldPeopleNow = []; // (who's here: [{ id, name, look, at, building }])
let worldJoinedAt = 0;
const worldMyName = () => (currentUser && (currentUser.displayName || currentUser.display_name || currentUser.username)) || "Me";
async function worldJoin() {
  worldLeave();
  if (!worldShown || !worldWalk || !worldNow || typeof Server.joinWorld !== "function") return;
  const shown = worldShown;
  let together;
  try {
    together = await worldModule("together.js");
  } catch (problem) {
    return;
  }
  if (shown !== worldShown || !worldWalk || worldChannel) return;
  const pets = await worldModule("pets.js").catch(() => null);
  if (shown !== worldShown || worldTogether) return;
  worldTogether = together.startTogether(shown, { assetsBase: worldParts.assetsBase, makeAvatar: worldParts.avatar.makeAvatar, makePet: pets && pets.makePet, inside: () => (worldNow && worldNow.inside ? worldNow.room || 16 : 0) });
  worldJoinedAt = Date.now();
  try {
    const s = worldWalk.spot();
    worldChannel = Server.joinWorld(worldNow.id, { id: currentUser.id, name: worldMyName(), look: worldWalk.avatar().look(), at: worldJoinedAt, spot: { x: s.x, y: s.y, z: s.z, f: s.face, in: worldNow.inside ? worldNow.room || 16 : 0 } }, {
      people(list) {
        // (up to 8 others: if it's full, the newest one waits)
        if (list.filter((p) => (p.at || 0) < worldJoinedAt).length >= together.MOST_PEOPLE) {
          worldLeave();
          worldSays("This island is full (" + together.MOST_PEOPLE + " people are here). Try again in a little while.", false, true);
          return;
        }
        worldPeopleNow = list;
        if (worldTogether) worldTogether.people(list);
        worldShowPeople();
      },
      move: (p) => worldTogether && worldTogether.moved(p),
      gesture: (p) => worldTogether && worldTogether.gesture(p),
      changed: worldSomeoneChanged,
      status(status, problem) {
        // (couldn't connect: say so, and try again in a little while)
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          worldSays("Couldn't connect to see who else is here" + (problem && problem.message ? " (" + problem.message + ")" : "") + ". Trying again…", false, true);
          if (shown === worldShown) setTimeout(() => shown === worldShown && worldJoin(), 6000);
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
      if (worldShown === shown) worldSendWhereIAm(false, dt || 0);
    });
  }
}
// (where you are and what you're doing: to everyone here; force: now)
let worldSentSince = 0;
let worldSentLast = "";
function worldSendWhereIAm(force, dt) {
  if (!worldChannel || !worldWalk) return;
  worldSentSince += dt || 0;
  const s = worldWalk.spot();
  const a = worldWalk.avatar().playing();
  const key = [s.x, s.y, s.z, s.face, a].join();
  if (force || (key !== worldSentLast && worldSentSince > 0.12) || worldSentSince > 2) {
    worldSentSince = 0;
    worldSentLast = key;
    worldChannel.move({ x: s.x, y: s.y, z: s.z, f: s.face, a, in: worldNow && worldNow.inside ? worldNow.room || 16 : 0 }); // (in: which room of the home, 0 the island)
  }
}
function worldLeave() {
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
  if (worldPeopleNow.length) {
    pill.append(iconElement("users"), document.createTextNode(" Here: " + worldPeopleNow.map((p) => p.name || "Someone").join(", ")));
    pill.title = pill.textContent;
  }
  const button = document.getElementById("worldBuildButton");
  const builder = worldPeopleNow.find((p) => p.building);
  if (button) {
    button.classList.toggle("wait", Boolean(builder) && worldMode !== "build");
    if (builder && worldMode !== "build") button.title = builder.name + " is building: your turn after";
  }
}
// Someone saved a change to the island: show the new one (unless you're building)
function worldSomeoneChanged() {
  if (worldMode === "build") return;
  clearTimeout(worldSomeoneChanged.timer);
  worldSomeoneChanged.timer = setTimeout(worldReloadIsland, 700);
}
async function worldReloadIsland() {
  if (!worldNow || !worldShown || worldMode === "build") return;
  try {
    let chunks = await Server.worldChunks(worldNow.id);
    if (worldNow.visiting) chunks = (await worldCleanForVisitor(chunks, worldNow.settings)).chunks;
    worldNow.chunks = chunks;
    worldStopKeepChunks = true;
    await worldShow();
  } catch (problem) {
    // (next time)
  }
}
// Gestures: a move and a little picture over your head (everyone here sees it)
async function worldPickGesture(event) {
  let together;
  try {
    together = await worldModule("together.js");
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
  if (!worldWalk) return;
  const together = await worldModule("together.js");
  const g = together.gestures.find((x) => x.id === id);
  if (!g || !worldWalk.gesture(g.move)) return;
  together.bubble(worldWalk.avatar().root, id);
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
  if (worldOpening || !currentUser) return;
  worldOpening = true;
  if (worldShown) {
    await worldSaveNow();
    worldStop();
  }
  worldBuild();
  showScreen("world");
  worldSays("Going to " + nameOf(info.owner) + "'s island…", true);
  try {
    const [row, chunks] = await Promise.all([Server.worldInfo(info.id), Server.worldChunks(info.id)]);
    if (!row || !chunks.length) throw new Error("You can't visit that island now (it might be closed to visitors).");
    if (!worldMyLook) {
      const mine = await Server.myWorlds().catch(() => []);
      worldMyLook = mine[0] && mine[0].settings ? mine[0].settings.avatar || null : null;
    }
    const clean = await worldCleanForVisitor(chunks, row.settings || {});
    worldNow = { id: row.id, name: row.name, settings: clean.settings, chunks: clean.chunks, owner: row.owner, visiting: true, canBuild: Boolean(info.can_build) };
    document.getElementById("worldName").value = row.name;
    await worldShow();
  } catch (problem) {
    worldSays(friendlyError(problem), false, true);
  }
  worldOpening = false;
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
  if (!worldNow || worldNow.visiting) return;
  let friendsList = [];
  let builders = [];
  try {
    [friendsList, builders] = await Promise.all([Server.myFriends(), Server.worldBuilders(worldNow.id)]);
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
    b.setAttribute("aria-pressed", String((worldNow.visitors || "friends") === value));
    b.addEventListener("click", async function () {
      try {
        await Server.saveWorld(worldNow.id, { visitors: value });
        worldNow.visitors = value;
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
        if (on) await Server.addBuilder(worldNow.id, f.id);
        else await Server.removeBuilder(worldNow.id, f.id);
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

// ----- Bigger (phase 9): the island's look, pets, vehicles, more land -----
let worldLookTimer = null;
// The island's theme, time of day and weather, as it should look right now
async function worldLookNow() {
  const s = (worldNow && worldNow.settings) || {};
  let engine = null;
  try {
    engine = await worldModule("engine3d.js");
  } catch (problem) {
    return {};
  }
  const time = s.time === "real" ? engine.timeNow() : engine.times[s.time] ? s.time : "day";
  // (changing weather: a new one every ten minutes, the same for everyone there)
  const changing = ["sunny", "sunny", "cloudy", "rainy", "sunny", "cloudy"];
  const weather = s.weather === "changing" ? changing[Math.floor(Date.now() / 600000) % changing.length] : ["sunny", "cloudy", "rainy", "snowy"].includes(s.weather) ? s.weather : "sunny";
  return { theme: s.theme || "meadow", time, weather };
}
async function worldApplyLook() {
  if (!worldShown) return;
  const look = await worldLookNow();
  if (worldShown) worldShown.setLook(look);
  // (the real time, or changing weather: looked at again every minute)
  clearInterval(worldLookTimer);
  const s = (worldNow && worldNow.settings) || {};
  if (s.time === "real" || s.weather === "changing") worldLookTimer = setInterval(worldApplyLook, 60000);
}
// The island's look: theme, weather, time (your island's ⋮)
function worldOpenIslandLook() {
  if (!worldNow || worldNow.visiting) return;
  const s = worldNow.settings || {};
  const dialog = document.createElement("dialog");
  dialog.id = "worldIslandLookDialog";
  const h = document.createElement("h3");
  h.textContent = "Island look";
  dialog.append(h);
  const group = function (title, key, choices, now) {
    const b = document.createElement("b");
    b.className = "worldIslandLookTitle";
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    for (const [value, words] of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset[key] = value;
      button.textContent = words;
      button.setAttribute("aria-pressed", String(value === now));
      button.addEventListener("click", async function () {
        list.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === button)));
        worldNow.settings = Object.assign({}, worldNow.settings, { [key]: value });
        try {
          await Server.saveWorld(worldNow.id, { settings: worldNow.settings });
        } catch (problem) {
          worldSays("Not saved: " + friendlyError(problem), false, true);
        }
        // (a new theme: the whole island is drawn again; time and weather: straight away)
        if (key === "theme") {
          worldStopKeepChunks = false;
          await worldShow();
        } else worldApplyLook();
      });
      list.appendChild(button);
    }
    dialog.append(b, list);
  };
  group("Theme", "theme", [["meadow", "Meadow"], ["autumn", "Autumn"], ["snow", "Snow"], ["tropical", "Tropical"], ["seasons", "Follow the seasons"]], s.theme || "meadow");
  group("Time of day", "time", [["day", "Day"], ["sunset", "Sunset"], ["night", "Night"], ["real", "The real time"]], s.time || "day");
  group("Weather", "weather", [["sunny", "Sunny"], ["cloudy", "Cloudy"], ["rainy", "Rain"], ["snowy", "Snow"], ["changing", "It changes"]], s.weather || "sunny");
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}
// Your pet: follows you about
let worldPet = null;
async function worldPetStart(kind) {
  worldPetStop();
  if (!worldShown || !worldWalk) return;
  const want = kind === undefined ? worldWalk.avatar().look().pet : kind;
  if (!want) return;
  const pets = await worldModule("pets.js").catch(() => null);
  const shown = worldShown;
  if (!pets || !worldWalk || shown !== worldShown || worldPet) return;
  worldPet = pets.makePet(want);
  shown.view.scene.add(worldPet.object);
  const pet = worldPet;
  shown.view.onTick(function (t, dt) {
    if (worldPet !== pet || !worldWalk) return;
    const s = worldWalk.spot();
    pet.tick(dt || 0, { x: s.x, y: s.y, z: s.z, face: s.face, sitting: s.mode !== "move" }, shown.groundAt);
  });
}
function worldPetStop() {
  if (worldPet) worldPet.stop();
  worldPet = null;
}
// You got out of a boat or a go-kart: where you left it is saved (on your island)
function worldVehicleLeft(e, from) {
  if (!worldShown) return;
  if (worldNow.visiting && !worldNow.canBuild) return worldShown.bumpsChanged(); // (a visitor: it goes back next time)
  worldShown.commit(e, from);
  worldSaveSoon();
}
// ----- Your home inside the cottage (js/world/home.js) -----
let worldComing = false; // (coming in or out: start by the door)
let worldComingFrom = null; // (from another room of your home: by the doorway from it)
// Build at home: furniture and the like (no trees or cars), floors and wallpaper (no height)
function worldBuildForPlace() {
  const inside = Boolean(worldNow && worldNow.inside);
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => (b.hidden = inside && ["nature", "outdoors", "animals"].includes(b.dataset.cat)));
  document.querySelector('#worldBuildPanel [data-tool="height"]').hidden = inside;
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach(function (b) {
    const p = b.dataset.paint;
    b.hidden = inside ? !["f", "k", "c", "."].includes(p) : p === "c";
    b.querySelector("span:last-child").textContent = p === "." ? (inside ? "No floor" : "Water") : b.querySelector("span:last-child").textContent;
  });
  document.querySelectorAll("#worldWallpapers [data-wallpaper]").forEach((b) => b.setAttribute("aria-pressed", String(Boolean(worldShown && worldShown.home && worldShown.wallpaper() === b.dataset.wallpaper))));
}
// A moment of dark between the island and your home
function worldFade(on) {
  let f = document.getElementById("worldFade");
  if (!f) {
    f = document.createElement("div");
    f.id = "worldFade";
    f.className = "worldFade";
    document.getElementById("worldApp").appendChild(f);
  }
  f.classList.toggle("on", Boolean(on));
  return new Promise((done) => setTimeout(done, on ? 260 : 0));
}
async function worldGoInside() {
  if (!worldNow || worldNow.inside || worldOpening) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop(); // (the island: where you were, kept)
  try {
    if (!worldNow.chunks.some((c) => c.cx === 16 && c.cz === 16)) {
      // (the first time: a cosy starter room; saved if it's yours to build on)
      const home = await worldModule("home.js");
      const room = { cx: 16, cz: 16, data: home.starterHome() };
      if (!worldNow.visiting || worldNow.canBuild) {
        // (if it can't be saved, you don't go in: a room only on this device would lose your changes)
        await Server.addChunks(worldNow.id, [room]);
        const fresh = await Server.worldChunks(worldNow.id);
        worldNow.chunks = worldNow.visiting ? (await worldCleanForVisitor(fresh, worldNow.settings)).chunks : fresh;
      } else worldNow.chunks = worldNow.chunks.concat([room]);
    }
    worldNow.inside = true;
    worldNow.room = 16; // (in through the front door: the living room)
    worldComing = true;
    worldStopKeepChunks = true;
    await worldShow();
  } catch (problem) {
    worldSays("Couldn't go in: " + friendlyError(problem), false, true);
    if (!worldShown) {
      // (back out on the island, as it was)
      worldNow.inside = false;
      worldStopKeepChunks = true;
      await worldShow();
    }
  }
  worldOpening = false;
  worldFade(false);
}
async function worldGoOutside() {
  if (!worldNow || !worldNow.inside || worldOpening) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop();
  worldNow.inside = false;
  worldComing = true;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
// The camera: swings round behind you, or stays where you put it (kept on this device)
function worldToggleFollow() {
  const off = localStorage.getItem("sunrise-world-follow") === "off";
  try {
    localStorage.setItem("sunrise-world-follow", off ? "on" : "off");
  } catch (problem) {
    // (private browsing)
  }
  if (worldWalk) worldWalk.followCamera(off);
  worldSays(off ? "The camera follows you now (it swings round behind you as you walk)." : "The camera stays where you put it now (drag to turn it).");
  setTimeout(() => worldSays(""), 3500);
}

// ----- The little round map (top left): north up, you in the middle, an arrow the way you face -----
const worldMiniSizes = [8, 13, 20, 30]; // (how many tiles from the middle to the edge)
let worldMiniAt = 1;
let worldMiniPicture = null; // { canvas, shown, made }: the whole island, drawn now and then
function worldMiniZoom(by) {
  worldMiniAt = Math.max(0, Math.min(worldMiniSizes.length - 1, worldMiniAt + by));
  document.getElementById("worldMiniIn").disabled = worldMiniAt === 0;
  document.getElementById("worldMiniOut").disabled = worldMiniAt === worldMiniSizes.length - 1;
  worldMiniDraw(true);
}
function worldMiniShow() {
  const mini = document.getElementById("worldMini");
  if (!mini) return;
  mini.hidden = !worldShown || !worldWalk || Boolean(worldNow && worldNow.inside);
  document.getElementById("worldApp").classList.toggle("hasMini", !mini.hidden);
  if (mini.hidden) return;
  if (!worldMiniShow.ticking) {
    worldMiniShow.ticking = true;
    let last = 0;
    const loop = (t) => {
      if (t - last > 100) {
        last = t;
        worldMiniDraw(false);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
function worldMiniDraw(fresh) {
  const mini = document.getElementById("worldMini");
  const canvas = document.getElementById("worldMiniCanvas");
  if (!mini || mini.hidden || !canvas || !worldShown || !worldWalk || document.hidden) return;
  const shown = worldShown;
  const now = performance.now();
  // (the whole island: drawn again every couple of seconds, so new things show)
  const moved = worldMiniPicture && worldMiniPicture.b && shown.bounds && (worldMiniPicture.b.minI !== shown.bounds.minI || worldMiniPicture.b.minJ !== shown.bounds.minJ || worldMiniPicture.b.maxI !== shown.bounds.maxI || worldMiniPicture.b.maxJ !== shown.bounds.maxJ);
  if (fresh || moved || !worldMiniPicture || worldMiniPicture.shown !== shown || now - worldMiniPicture.made > 2000) {
    const whole = (worldMiniPicture && worldMiniPicture.canvas) || document.createElement("canvas");
    worldDrawMap(whole, shown, [], null, true);
    worldMiniPicture = { canvas: whole, shown, made: now, b: Object.assign({}, shown.bounds) }; // (the part it shows: the big world's moves as you go)
  }
  const css = canvas.clientWidth || 120;
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const px = Math.round(css * ratio);
  if (canvas.width !== px) canvas.width = canvas.height = px;
  const p = canvas.getContext("2d");
  const b = worldMiniPicture.b || shown.bounds || { minI: 0, minJ: 0, maxI: shown.size, maxJ: shown.size };
  const size = Math.max(b.maxI - b.minI, b.maxJ - b.minJ);
  const cell = worldMiniPicture.canvas.width / size; // (pixels a tile in the whole picture)
  const me = worldWalk.spot();
  const [ti, tj] = shown.toTiles(me.x, me.z);
  const reach = worldMiniSizes[worldMiniAt];
  p.fillStyle = "#56cfe4";
  p.fillRect(0, 0, px, px);
  p.drawImage(worldMiniPicture.canvas, (ti - b.minI - reach) * cell, (tj - b.minJ - reach) * cell, reach * 2 * cell, reach * 2 * cell, 0, 0, px, px);
  const scale = px / (reach * 2);
  // (friends here: little lavender dots)
  if (worldTogether)
    for (const f of worldTogether.list()) {
      if (!f.at) continue;
      const [fi, fj] = shown.toTiles(f.at.x, f.at.z);
      p.fillStyle = "#8a63d2";
      p.strokeStyle = "white";
      p.lineWidth = 2 * ratio;
      p.beginPath();
      p.arc(px / 2 + (fi - ti) * scale, px / 2 + (fj - tj) * scale, 4.5 * ratio, 0, Math.PI * 2);
      p.fill();
      p.stroke();
    }
  // you: an arrow pointing the way you face
  p.save();
  p.translate(px / 2, px / 2);
  p.rotate(Math.PI - me.face);
  p.beginPath();
  p.moveTo(0, -11 * ratio);
  p.lineTo(8 * ratio, 8 * ratio);
  p.lineTo(0, 4 * ratio);
  p.lineTo(-8 * ratio, 8 * ratio);
  p.closePath();
  p.fillStyle = "#8a63d2";
  p.strokeStyle = "white";
  p.lineWidth = 2.5 * ratio;
  p.lineJoin = "round";
  p.stroke();
  p.fill();
  p.restore();
}

// ----- The quest list (top left, under the little map): this island's quests, then your coin quests -----
function worldQuestCard() {
  const box = document.getElementById("worldQuests");
  if (!box) return;
  const island = worldShowQuests.island || [];
  const visiting = Boolean(worldNow && worldNow.visiting);
  // (coin quests: the ones ready to collect first, then the closest to done; three at most)
  const coins = worldCoins && !visiting
    ? worldCoins.board
        .filter((q) => !q.claimed)
        .sort((a, b) => Number(b.progress >= b.goal) - Number(a.progress >= a.goal) || b.progress / b.goal - a.progress / a.goal)
        .slice(0, 3)
    : [];
  box.hidden = worldMode === "build" || (!island.length && !coins.length);
  const left = island.filter((q) => !q.done).length + coins.length;
  const head = document.getElementById("worldQuestsHead");
  // (closed or open: as you left it; on a phone it starts closed, there's not much room)
  const kept = localStorage.getItem("sunrise-world-quests");
  const closed = kept === "closed" || (!kept && window.matchMedia("(max-width: 599px), (max-height: 560px)").matches);
  head.textContent = "";
  const title = document.createElement("span");
  title.className = "worldQuestsTitle";
  title.textContent = "Quests (" + left + ")";
  head.append(iconElement("flag"), title, iconElement(closed ? "chevron-down" : "chevron-up"));
  head.setAttribute("aria-expanded", String(!closed));
  document.getElementById("worldQuestsBody").hidden = closed;
  if (!worldQuestCard.ready) {
    worldQuestCard.ready = true;
    head.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quests", document.getElementById("worldQuestsBody").hidden ? "open" : "closed");
      } catch (problem) {
        // (private browsing)
      }
      worldQuestCard();
    });
  }
  const ul = box.querySelector(".worldQuestIsland");
  ul.textContent = "";
  for (const q of island) {
    const li = document.createElement("li");
    li.className = q.done ? "done" : "";
    li.append(iconElement(q.done ? "circle-check" : "circle"), document.createTextNode(" " + q.text));
    ul.appendChild(li);
  }
  const mine = box.querySelector(".worldQuestCoins");
  mine.textContent = "";
  for (const q of coins) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quest = q.id;
    const ready = q.progress >= q.goal;
    b.className = ready ? "ready" : "";
    const words = document.createElement("span");
    words.className = "worldQuestWords";
    const name = document.createElement("b");
    name.textContent = q.name;
    const count = document.createElement("small");
    count.textContent = ready ? "Ready: get " + q.reward + " coins" : Math.min(q.progress, q.goal) + " / " + q.goal;
    words.append(name, count);
    b.append(iconElement(ready ? "circle-check" : "circle"), words);
    b.title = q.about;
    b.addEventListener("click", () => worldOpenCoins("quests"));
    li.appendChild(b);
    mine.appendChild(li);
  }
}

// ----- The hotbar: your things, ready to put down (tap one, or press 1 to 9) -----
// The things you last picked in Build (this device; your island and your home each have their own)
const worldHotbarFirst = {
  island: [["nature.tree", "Tree", 1], ["nature.flowers", "Flowers", 1], ["nature.bush", "Bush", 1], ["sunrise.lantern", "Garden lantern", 1], ["kit.bench", "Cosy bench", 1], ["kit.fence", "Fence", 1], ["kit.bed_tulips", "Tulip bed", 1], ["kit.bed_hydrangea", "Hydrangeas", 1], ["kit.arch_roses", "Rose arch", 1]],
  home: [["furniture.table_small", "Small table", 0.9], ["furniture.chair_A_wood", "Wood chair", 0.72], ["furniture.rug_oval_B", "Rug", 2.55], ["furniture.shelf_A_small", "Shelf", 0.85], ["furniture.bed_single_B", "Bed", 2.1], ["furniture.lamp_table", "Table lamp", 0.85], ["furniture.cactus_small_A", "Cactus", 0.42], ["furniture.pictureframe_standing_A", "Picture frame", 0.42], ["furniture.book_set", "Books", 0.66]],
};
const worldHotbarKey = () => (worldNow ? worldNow.id + (worldNow.inside ? ":home" : "") : "");
function worldHotbarList() {
  let kept = null;
  try {
    kept = (JSON.parse(localStorage.getItem("sunrise-world-hotbar") || "{}") || {})[worldHotbarKey()];
  } catch (problem) {
    kept = null;
  }
  const first = worldHotbarFirst[worldNow && worldNow.inside ? "home" : "island"].map(([id, name, w]) => ({ id, name, w }));
  const list = Array.isArray(kept) ? kept.filter((i) => i && typeof i.id === "string") : [];
  for (const i of first) if (list.length < 9 && !list.some((x) => x.id === i.id)) list.push(i);
  return list.slice(0, 9);
}
function worldHotbarRemember(item) {
  if (!item || item.shows || item.maker || item.example || !worldNow) return;
  try {
    const all = JSON.parse(localStorage.getItem("sunrise-world-hotbar") || "{}") || {};
    const list = worldHotbarList().filter((i) => i.id !== item.id);
    list.unshift({ id: item.id, name: item.name, w: item.w });
    all[worldHotbarKey()] = list.slice(0, 9);
    localStorage.setItem("sunrise-world-hotbar", JSON.stringify(all));
  } catch (problem) {
    // (private browsing)
  }
  worldHotbarShow.made = "";
  worldHotbarShow(); // (in Build on a computer: it's showing, so it changes straight away)
}
function worldHotbarShow() {
  const bar = document.getElementById("worldHotbar");
  if (!bar) return;
  const visiting = Boolean(worldNow && worldNow.visiting);
  bar.hidden = !worldShown || !worldWalk || (visiting && !worldNow.canBuild); // (in Build too, on a computer: css/world.css)
  if (bar.hidden) return;
  const list = worldHotbarList();
  const made = worldHotbarKey() + "|" + list.map((i) => i.id).join();
  if (worldHotbarShow.made === made && bar.childElementCount) return;
  worldHotbarShow.made = made;
  bar.textContent = "";
  const shown = worldShown;
  // (each thing's real size, from the models' list: so its little picture fits)
  let pictures = worldModule("assets.js")
    .then((a) => a.loadRegistry(worldParts.assetsBase))
    .then((r) => (worldHotbarShow.sizes = Object.fromEntries(r.items.map((i) => [i.id, i.w]))))
    .catch(() => null);
  list.forEach(function (item, n) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldSlot";
    b.dataset.item = item.id;
    b.title = item.name + " (" + (n + 1) + ")";
    b.setAttribute("aria-label", "Put down: " + item.name + " (key " + (n + 1) + ")");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 48;
    img.height = 48;
    const key = document.createElement("span");
    key.className = "worldSlotKey";
    key.textContent = String(n + 1);
    b.append(img, key);
    const sale = worldShopItem(item.id);
    if (sale && !worldOwns(item.id)) b.classList.add("locked");
    b.addEventListener("click", () => worldHotbarUse(n));
    bar.appendChild(b);
    pictures = pictures.then(async function () {
      if (shown !== worldShown) return;
      try {
        const url = await (await worldModule("build.js")).pictureOf(shown, item.id, worldHotbarSize(item));
        if (url) img.src = url;
      } catch (problem) {
        // (no picture: the number still shows)
      }
    });
  });
}
// (a thing's size: as the models' list has it, like the tray; things made in code: as kept)
const worldHotbarSize = (item) => (worldHotbarShow.sizes && item.id in worldHotbarShow.sizes ? worldHotbarShow.sizes[item.id] : item.w);
// Use slot n: into Build mode with that thing picked (tap where it goes)
async function worldHotbarUse(n) {
  const item = worldHotbarList()[n];
  if (!item || !worldShown || (worldNow.visiting && !worldNow.canBuild)) return;
  if (worldShopItem(item.id) && !worldOwns(item.id)) return worldOpenCoins("shop", item.id);
  if (worldMode !== "build") await worldEnterBuild();
  if (!worldBuilder) return;
  const w = worldHotbarSize(item);
  worldBuilder.pickTray({ id: item.id, w, name: item.name });
  worldHotbarRemember(Object.assign({}, item, { w }));
}
document.addEventListener("keydown", function (e) {
  const app = document.getElementById("worldApp");
  if (!app || app.hidden || !worldShown || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (!/^Digit[1-9]$/.test(e.code) || document.querySelector("dialog[open]")) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  e.preventDefault();
  worldHotbarUse(Number(e.code.slice(5)) - 1);
});

// ----- The rooms of your home: walk through a doorway, or tap one in "My home" -----
const worldRoomChunks = () => (worldNow ? worldNow.chunks.filter((c) => c.cz === 16 && c.cx >= 16 && c.cx <= 19).sort((a, b) => a.cx - b.cx) : []);
const worldRoomName = (c) => (c && c.data && c.data.room && c.data.room.name) || (c && c.cx === 16 ? "Living room" : "Room");
async function worldGoRoom(cx) {
  if (!worldNow || !worldNow.inside || worldOpening || cx === worldNow.room) return;
  if (!worldNow.chunks.some((c) => c.cx === cx && c.cz === 16)) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  const from = worldNow.room || 16;
  worldStop();
  worldNow.room = cx;
  worldComing = true;
  worldComingFrom = from;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
function worldRoomsShow() {
  const nav = document.getElementById("worldRooms");
  if (!nav) return;
  nav.hidden = !worldNow || !worldNow.inside || !worldShown || worldMode === "build";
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
  const key = "sunrise-world-comfort-" + worldNow.id;
  const was = Number(localStorage.getItem(key) || 0);
  if (!worldNow.visiting && c.level !== was) {
    try {
      localStorage.setItem(key, String(c.level));
    } catch (problem) {
      // (private browsing)
    }
    if (was && c.level > was) worldBanner("🏡 Home comfort level " + c.level + "!");
  }
  const rooms = worldRoomChunks();
  for (const c of rooms) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.room = String(c.cx);
    b.textContent = worldRoomName(c);
    if (c.cx === (worldNow.room || 16)) b.setAttribute("aria-current", "true");
    b.addEventListener("click", () => worldGoRoom(c.cx));
    nav.appendChild(b);
  }
  if (rooms.length < 4 && (!worldNow.visiting || worldNow.canBuild)) {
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
  const home = await worldModule("home.js");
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
      dialog.close();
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
  cancel.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.appendChild(cancel);
  dialog.append(h, note, list, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
// A new room: its own piece, and a doorway to it in the living room (both saved, carefully)
async function worldAddRoom(kindId) {
  if (!worldNow || !worldNow.inside || worldOpening) return;
  const home = await worldModule("home.js");
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  worldStop();
  try {
    const living = worldNow.chunks.find((c) => c.cx === 16 && c.cz === 16);
    const used = new Set(worldRoomChunks().map((c) => c.cx));
    const cx = [17, 18, 19].find((x) => !used.has(x));
    const doors = Object.assign({}, (living && living.data && living.data.doors) || {});
    const slot = home.doorSlots.find((s) => !(s.living.join(",") in doors));
    if (!living || !cx || !slot) throw new Error("Your home has as many rooms as it can (4)");
    await Server.addChunks(worldNow.id, [{ cx, cz: 16, data: home.starterRoom(kindId, slot) }]);
    // (the doorway in the living room)
    const data = JSON.parse(JSON.stringify(living.data));
    const n = slot.living[1] * 16 + slot.living[0];
    data.tiles = data.tiles.slice(0, n) + "o" + data.tiles.slice(n + 1);
    data.doors = Object.assign(doors, { [slot.living.join(",")]: cx });
    const done = await Server.saveChunk(worldNow.id, 16, 16, data, living.updated_at);
    if (!done || !done.ok) throw new Error("Your living room was changed somewhere else; try again");
    worldNow.chunks = await Server.worldChunks(worldNow.id);
    worldNow.room = cx;
    worldComingFrom = 16;
  } catch (problem) {
    worldSays("Couldn't add a room: " + friendlyError(problem), false, true);
    try {
      worldNow.chunks = await Server.worldChunks(worldNow.id);
    } catch (again) {
      // (as it was)
    }
  }
  worldComing = true;
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}
// Take a room away (not the living room): its things go with it
async function worldRemoveRoom() {
  if (!worldNow || !worldNow.inside || !worldNow.room || worldNow.room === 16 || worldOpening) return;
  const room = worldNow.chunks.find((c) => c.cx === worldNow.room && c.cz === 16);
  if (!(await askYesNo("Remove the " + worldRoomName(room).toLowerCase() + "?", { words: "It goes, with everything in it, and its doorway in the living room is closed up.", yes: "Remove it" }))) return;
  worldOpening = true;
  await worldFade(true);
  await worldSaveNow();
  const gone = worldNow.room;
  worldStop();
  try {
    await Server.removeChunk(worldNow.id, gone, 16);
    const living = worldNow.chunks.find((c) => c.cx === 16 && c.cz === 16);
    const data = JSON.parse(JSON.stringify(living.data));
    for (const [key, to] of Object.entries(data.doors || {})) {
      if (to !== gone) continue;
      const [i, j] = key.split(",").map(Number);
      const n = j * 16 + i;
      data.tiles = data.tiles.slice(0, n) + "." + data.tiles.slice(n + 1);
      delete data.doors[key];
    }
    await Server.saveChunk(worldNow.id, 16, 16, data, living.updated_at);
  } catch (problem) {
    worldSays("Couldn't remove it: " + friendlyError(problem), false, true);
  }
  try {
    worldNow.chunks = await Server.worldChunks(worldNow.id);
  } catch (problem) {
    // (as it was)
  }
  worldNow.room = 16;
  worldComing = true;
  worldComingFrom = gone; // (no doorway from it now: by the front door)
  worldStopKeepChunks = true;
  await worldShow();
  worldOpening = false;
  worldFade(false);
}

// ----- Take a photo: the island as you see it (no buttons in it) -----
function worldTakePhoto() {
  if (!worldShown || !worldWalk) return;
  const v = worldShown.view;
  let picture = "";
  try {
    v.renderer.render(v.scene, v.camera); // (drawn now, so the picture is there to copy)
    picture = v.renderer.domElement.toDataURL("image/jpeg", 0.9);
  } catch (problem) {
    return worldSays("Couldn't take a photo: " + friendlyError(problem), false, true);
  }
  // (a flash)
  const flash = document.createElement("div");
  flash.className = "worldFlash";
  document.getElementById("worldApp").appendChild(flash);
  setTimeout(() => flash.remove(), 450);
  let dialog = document.getElementById("worldPhotoDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldPhotoDialog";
  const h = document.createElement("h3");
  h.append(iconElement("camera"), document.createTextNode(" Your photo"));
  const img = document.createElement("img");
  img.className = "worldPhotoPicture";
  img.alt = "A photo of " + ((worldNow && worldNow.name) || "the island");
  img.src = picture;
  const note = document.createElement("p");
  note.className = "makerAddAbout";
  note.textContent = "Keep it as one of your drawings (and draw on it), or save it to this device.";
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const keep = document.createElement("button");
  keep.type = "button";
  keep.id = "worldPhotoKeep";
  keep.append(iconElement("brush"), document.createTextNode(" Draw on it"));
  keep.addEventListener("click", async function () {
    dialog.close();
    dialog.remove();
    const pic = new Image();
    pic.src = picture;
    try {
      await pic.decode();
    } catch (problem) {
      return;
    }
    const title = ("Photo of " + ((worldNow && worldNow.name) || "my island")).slice(0, 60);
    await closeWorld();
    await startFromTemplate({ title, picture: pic, parts: [] }); // (a new drawing, saved straight away: templates.js)
  });
  const save = document.createElement("a");
  save.className = "worldPhotoSave";
  save.href = picture;
  save.download = "sunrise-world-photo.jpg";
  save.append(iconElement("download"), document.createTextNode(" Download"));
  const close = document.createElement("button");
  close.type = "button";
  close.className = "primary";
  close.textContent = "Not now";
  close.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.append(keep, save, close);
  dialog.append(h, img, note, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
document.addEventListener("keydown", function (e) {
  const app = document.getElementById("worldApp");
  if (!app || app.hidden || !worldShown || worldMode !== "play" || e.code !== "KeyR" || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]")) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  worldTakePhoto();
});

// ----- Home comfort: how cosy your home is (all its rooms), a level from 1 to 10 -----
const worldComfortLevels = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200];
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
    if (worldShown && worldShown.home && worldShown.room === c.cx) return worldShown.allChunks().find((x) => x.cx === c.cx) || c;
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
  ok.addEventListener("click", () => (dialog.close(), dialog.remove()));
  buttons.appendChild(ok);
  dialog.append(h, p, ul, buttons);
  document.body.appendChild(dialog);
  dialog.showModal();
}
