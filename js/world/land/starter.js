// Sunrise World: your island as it's made at the start (plain data, no
// drawing): the starter island in the middle, the causeways, the old
// mainland round it (for worlds saved before the land was worked out), and
// the one-time upgrade of those old worlds. Moved from world.js (T2.1):
// My Land and the island preview make their land from it.

// ----- The starter world -----
// Your island in the middle (as it always was: the only part saved at the
// start), in a lagoon, with causeways east and west; round it, joined on,
// 2 × 2 km of land worked out from the world's seed as you go
// (js/world/terrain.js, makePersonalLand): a valley between two mountain
// ranges, hills, more ranges, a river, lakes, stones. Nothing but your
// island is saved until you change something: then only that piece.
export function starter() {
  const island = starterIsland();
  causeways(island);
  return island;
}
// The middle of every world (your island), as made: "cx,cz" → data
let homeCache = null;
export function homePieces() {
  if (homeCache) return homeCache;
  const pieces = new Map();
  for (const c of starter()) pieces.set(c.cx + "," + c.cz, c.data);
  homeCache = pieces;
  return pieces;
}
// The mainland round your island as it was made before the land was 2 km
// (so pieces saved then fit onto the new land: terrain.js, adopt)
let oldCache = null;
export function oldPieces() {
  if (oldCache) return oldCache;
  oldCache = new Map();
  for (const c of mainland([])) oldCache.set(c.cx + "," + c.cz, c.data);
  return oldCache;
}
// (the causeways east and west from your island's beach to the mainland:
// the part in your island's own pieces; true if any tile changed)
function causeways(island) {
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
export function starterIsland() {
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
export async function upgrade(id, chunks, server) {
  const home = oldPieces();
  const changed = [];
  const island = chunks.filter((c) => (c.cx === 0 || c.cx === 1) && (c.cz === 0 || c.cz === 1)).map((c) => ({ cx: c.cx, cz: c.cz, data: JSON.parse(JSON.stringify(c.data)), updated_at: c.updated_at }));
  const before = island.map((c) => c.data.tiles);
  causeways(island);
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
    for (const c of changed) await server.saveChunk(id, c.cx, c.cz, c.data, c.updated_at);
    return await server.worldChunks(id);
  } catch (problem) {
    return chunks; // (as it was: it'll try again next time)
  }
}
// The mainland round your island: the pieces from -2 to 3 (tiles -32 to 63)
// that aren't there yet. The same land every time (it's worked out, not random).
function mainland(have) {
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

