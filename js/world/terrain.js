// Sunrise World, part 3: the big world (16 × 16 km to start; a tile is about
// a metre, so 16 384 tiles each way, 1024 × 1024 pieces of 16 × 16).
// Nothing like that is ever saved or downloaded: the land is worked out
// from the world's seed, a piece at a time, only near you. Only the pieces
// you change are saved (the server keeps your changes, not the world).
//   const land = makeLand(seed, homePieces, km)
//   land.chunk(cx, cz) → { data }        a piece: its tiles and its things
//   land.corners(cx, cz) → 17 × 17 heights (the open land is smooth, not steps)
//   land.biome(cx, cz) → 256 letters     (f forest, d dry, c cold, a high, m meadow)
//   land.height(i, j), land.look(i, j)   for the far-off land and the map
// In the middle: your island and the mainland round it (made by world.js,
// steps and all, as before); round them, across a ring of sea with three
// sand causeways, the open world: hills, mountains with snow, forests,
// rivers, lakes, deserts, cold pine lands and other seas.
// The same seed gives the same world on every device: only + − × ÷ and
// floor (no sin or pow, which can differ a tiny bit from browser to browser).

import { THREE, LEVEL, groundHeight } from "./engine3d.js";

export const CHUNK = 16;
export const WORLD_KM = 16;
// (how many pieces each way from the middle: 16 km → 512)
export const spanOf = (km) => Math.round(((km || WORLD_KM) * 1024) / CHUNK / 2);
const SEA_FLOOR = -2.2;
const BRIDGE = 0.43; // (the causeways: as high as a path)

// A world's seed from its id (so a world made before seeds still has one, the same everywhere)
export function seedOf(text) {
  let h = 2166136261;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// opts.big: the shared big world (the same for everyone: a town in the
// middle, roads out of it; no island or ring of sea)
export function makeLand(seed, homePieces, km, opts) {
  const s = seed >>> 0;
  const span = spanOf(km);
  const big = Boolean(opts && opts.big);
  const home = homePieces || new Map(); // "cx,cz" → data (the middle: made by hand, steps and all)
  // ----- Soft noise: the same number for the same spot and seed -----
  const hash = function (x, y) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ s;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const noise = function (x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // (big shapes with smaller ones on top: 0 … 1, mostly near 0.5)
  const fbm = function (x, z, size, octaves, shift) {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    let f = 1 / size;
    for (let o = 0; o < octaves; o++) {
      sum += noise(x * f + shift + o * 17.31, z * f - shift - o * 9.17) * amp;
      total += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / total;
  };

  // ----- The land's height at a spot (tiles; the middle of your island is 16, 16) -----
  const bridgeAt = function (x, z) {
    const dx = x - 16;
    const dz = z - 16;
    // (east and west along the island's middle row; north up its middle column)
    return (dz >= -1 && dz <= 1 && (dx > 30 || dx < -30)) || (dz < -30 && dx >= -1 && dx <= 1);
  };
  const shape = function (x, z) {
    const dx = x - 16;
    const dz = z - 16;
    const r = Math.sqrt(dx * dx + dz * dz);
    // (continents and oceans; land all round the middle's sea)
    const near = 1 - ease(160, 420, r);
    const land = fbm(x, z, 1500, 4, 11) - 0.47 + near * 0.12;
    let h = land < 0 ? Math.max(SEA_FLOOR, land * 40) : 0.7 + land * 9;
    const inland = ease(0, 0.05, land);
    // (rolling hills: gentle near your island, bigger further off)
    h += Math.max(-0.4, fbm(x, z, 120, 3, 31) - 0.42) * (5 + 9 * ease(200, 900, r)) * inland;
    // (mountain ranges: sharp ridges with snow, only where a range is, never close to the middle)
    const range = ease(0.58, 0.7, fbm(x, z, 2400, 3, 47)) * ease(260, 700, r);
    if (range > 0) {
      const rg = 1 - Math.abs(fbm(x, z, 300, 4, 59) * 2 - 1);
      h += range * rg * rg * 70 * ease(0, 0.08, land);
    }
    // (rivers: winding lines across the lowlands, down to the sea)
    const rv = Math.abs(fbm(x, z, 900, 3, 73) - 0.5);
    if (rv < 0.02 && h < 9 && r > 90) {
      const k = ease(0.02, 0.006, rv) * (1 - ease(5, 9, h));
      h += (-1.2 - h) * k;
    }
    // (lakes, here and there in the lowlands)
    const lk = fbm(x, z, 320, 2, 91);
    if (lk > 0.68 && h > 0 && h < 6 && r > 90) h += (-1 - h) * ease(0.68, 0.74, lk);
    // (the sea round the middle, the land rising beyond it)
    if (big) {
      // (the big world: the town in the middle, flat and dry; the land rising round it)
      const town = ease(72, 36, r);
      if (town > 0) h += (1 - h) * town;
      return h;
    }
    h = SEA_FLOOR + (h - SEA_FLOOR) * ease(52, 66, r);
    if (bridgeAt(x, z) && r < 82 && h < BRIDGE) h = BRIDGE;
    return h;
  };
  // How warm and how wet (for what grows where)
  const climate = (x, z, h) => ({ warm: fbm(x, z, 2000, 2, 101) - Math.max(0, h) * 0.006, wet: fbm(x, z, 1600, 2, 131) });
  const biomeOf = function (x, z, h) {
    const c = climate(x, z, h);
    if (h > 18) return "a";
    if (c.warm < 0.42) return "c";
    if (c.warm > 0.58 && c.wet < 0.47) return "d";
    if (c.wet > 0.55) return "f";
    return "m";
  };
  const kindOf = function (x, z, h, steep, bridge) {
    if (h < 0.08) return ".";
    if (bridge) return "p";
    if (h < 0.6) return "s";
    const c = climate(x, z, h);
    if (h > 48 || (c.warm < 0.4 && h > 26)) return "w";
    if (steep > 1.4 || h > 34) return "k";
    if (c.warm > 0.6 && c.wet < 0.4) return "s"; // (desert)
    return "g";
  };

  // ----- A piece of the open land: worked out once, kept for a while -----
  const cache = new Map();
  const remember = function (key, v) {
    if (cache.size > 400) cache.delete(cache.keys().next().value); // (the oldest)
    cache.set(key, v);
    return v;
  };
  const isHome = (cx, cz) => home.has(cx + "," + cz);
  const inside = (cx, cz) => cx >= -span && cx < span && cz >= -span && cz < span;
  function open(cx, cz) {
    const key = cx + "," + cz;
    if (cache.has(key)) return cache.get(key);
    const i0 = cx * CHUNK;
    const j0 = cz * CHUNK;
    const corners = new Float32Array(17 * 17);
    for (let b = 0; b <= 16; b++) for (let a = 0; a <= 16; a++) corners[b * 17 + a] = shape(i0 + a, j0 + b);
    let tiles = "";
    let biome = "";
    const hs = new Float32Array(256);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 16; i++) {
        const c00 = corners[j * 17 + i];
        const c10 = corners[j * 17 + i + 1];
        const c01 = corners[(j + 1) * 17 + i];
        const c11 = corners[(j + 1) * 17 + i + 1];
        const h = (c00 + c10 + c01 + c11) / 4;
        const steep = Math.max(c00, c10, c01, c11) - Math.min(c00, c10, c01, c11);
        const x = i0 + i + 0.5;
        const z = j0 + j + 0.5;
        const dx = x - 16;
        const dz = z - 16;
        const bridge = !big && bridgeAt(x, z) && dx * dx + dz * dz < 82 * 82 && h <= BRIDGE + 0.01 && h > 0;
        tiles += big && townPath(dx, dz) && h >= 0.08 ? "p" : kindOf(x, z, h, steep, bridge);
        biome += biomeOf(x, z, h);
        hs[j * 16 + i] = steep;
      }
    const piece = { corners, tiles, biome, objects: things(cx, cz, tiles, biome, hs) };
    return remember(key, piece);
  }
  // The big world's town: a round plaza, and roads out of it north, south, east and west
  const townPath = (dx, dz) => dx * dx + dz * dz < 13 * 13 || ((Math.abs(dx) < 1.5 || Math.abs(dz) < 1.5) && dx * dx + dz * dz < 64 * 64);
  // (what's in the town, in tiles: [thing, x, z, turn])
  /** @type {Array<[string, number, number, number]>} */
  const townThings = [["kit.fountain", 16, 16, 0]];
  if (big) {
    const d = 0.7071;
    for (const [sx, sz, turn] of [[1, 1, 3.93], [-1, 1, 2.36], [1, -1, 5.5], [-1, -1, 0.79]]) {
      townThings.push(["kit.bench", 16 + sx * d * 8.5, 16 + sz * d * 8.5, turn]);
      townThings.push(["sunrise.lantern", 16 + sx * d * 11.5, 16 + sz * d * 11.5, 0]);
      townThings.push(["kit.bed_tulips", 16 + sx * d * 5.5, 16 + sz * d * 5.5, turn]);
    }
    for (const [sx, sz, turn] of [[1, 0, 1.57], [-1, 0, 1.57], [0, 1, 0], [0, -1, 0]]) {
      townThings.push(["kit.arch_roses", 16 + sx * 14, 16 + sz * 14, turn]);
      townThings.push(["sunrise.lantern", 16 + sx * 30 + sz * 2.6, 16 + sz * 30 + sx * 2.6, 0]);
    }
    townThings.push(["kit.gazebo", 38, -6, 0.6], ["kit.bed_lavender", 34, -3, 0.6], ["kit.bed_sunflowers", -6, 38, 0], ["animal.sheep", -10, 40, 0], ["animal.sheep", -8.5, 41.5, 2]);
  }
  // What grows in a piece (and now and then an animal or two)
  function things(cx, cz, tiles, biome, steep) {
    let r = (hash(cx * 7 + 3, cz * 13 + 5) * 4294967296) >>> 0;
    const rand = function () {
      r = (r + 0x6d2b79f5) >>> 0;
      let t = r;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const out = [];
    const put = (a, x, z, w) => out.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(rand() * 628) / 100, w: Math.round(w * 100) / 100 });
    const crowded = (x, z, gap) => out.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.z - z) < gap);
    const main = biome[8 * 16 + 8];
    const tries = { f: 44, m: 9, d: 4, c: 18, a: 6 }[main] || 6;
    // (the big world's town: its own things; nothing growing in the middle of it)
    const inTown = (x, z) => big && (cx * CHUNK + x - 16) ** 2 + (cz * CHUNK + z - 16) ** 2 < 40 * 40;
    if (big)
      for (const [a, x, z, turn] of townThings)
        if (Math.floor(x / CHUNK) === cx && Math.floor(z / CHUNK) === cz) out.push({ a, x: Math.round((x - cx * CHUNK) * 100) / 100, z: Math.round((z - cz * CHUNK) * 100) / 100, r: turn, w: 1 });
    for (let n = 0; n < tries; n++) {
      const x = 0.4 + rand() * 15.2;
      const z = 0.4 + rand() * 15.2;
      if (inTown(x, z)) continue;
      const t = Math.floor(z) * 16 + Math.floor(x);
      const kind = tiles[t];
      const b = biome[t];
      if (steep[t] > 1.2) continue;
      if (kind === "g" || (kind === "w" && b !== "m")) {
        const size = 0.85 + rand() * 0.5;
        let a;
        const roll = rand();
        if (b === "f") a = roll < 0.42 ? "nature.pine" : "nature.tree";
        else if (b === "c" || b === "a" || kind === "w") a = roll < 0.8 ? "nature.pine" : "nature.rock";
        else if (b === "d") a = roll < 0.5 ? "nature.rock" : "nature.bush";
        else a = roll < 0.5 ? "nature.tree" : roll < 0.75 ? "nature.bush" : "nature.flowers";
        const gap = a === "nature.flowers" || a === "nature.bush" ? 1.4 : 1.7;
        if (!crowded(x, z, gap)) put(a, x, z, a === "nature.rock" ? 0.6 + rand() * 0.8 : size);
      } else if ((kind === "k" || kind === "s") && rand() < 0.25 && !crowded(x, z, 1.5)) put("nature.rock", x, z, 0.6 + rand() * 0.9);
    }
    // (animals: now and then, where they'd live)
    const roll = rand();
    const spot = function () {
      for (let k = 0; k < 8; k++) {
        const x = 2 + rand() * 12;
        const z = 2 + rand() * 12;
        if (tiles[Math.floor(z) * 16 + Math.floor(x)] === "g" && steep[Math.floor(z) * 16 + Math.floor(x)] < 0.8 && !crowded(x, z, 1.2)) return [x, z];
      }
      return null;
    };
    const herd = function (a, n) {
      const at = spot();
      if (!at) return;
      for (let k = 0; k < n; k++) put(a, Math.min(15.5, at[0] + k * 0.9), Math.min(15.5, at[1] + (k % 2) * 0.8), 1);
    };
    if (main === "m" && roll < 0.035) herd(rand() < 0.6 ? "animal.sheep" : "animal.cow", 2);
    else if (main === "f" && roll < 0.03) herd(rand() < 0.7 ? "animal.deer" : "animal.fox", 1);
    else if (main === "c" && roll < 0.02) herd("animal.fox", 1);
    else if (main === "d" && roll < 0.015) herd("animal.alpaca", 1);
    // (the forest floor: ferns, mushrooms, fallen logs and stumps; reeds by lakes
    // and rivers. Their own random numbers, added last: everything above stays
    // exactly where it was)
    let r2 = (hash(cx * 11 + 7, cz * 17 + 3) * 4294967296) >>> 0;
    const rand2 = function () {
      r2 = (r2 + 0x6d2b79f5) >>> 0;
      let t = r2;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const wet = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
      const i = Math.floor(x) + dx;
      const j = Math.floor(z) + dz;
      return i >= 0 && i < 16 && j >= 0 && j < 16 && tiles[j * 16 + i] === ".";
    });
    const floor = main === "f" ? 14 : 4;
    for (let n = 0; n < floor; n++) {
      const x = 0.4 + rand2() * 15.2;
      const z = 0.4 + rand2() * 15.2;
      const roll2 = rand2();
      const t = Math.floor(z) * 16 + Math.floor(x);
      if (inTown(x, z) || tiles[t] !== "g" || steep[t] > 0.9) continue;
      let a = null;
      if (wet(x, z)) a = roll2 < 0.6 ? "nature.reeds" : null;
      else if (biome[t] === "f") a = roll2 < 0.5 ? "nature.fern" : roll2 < 0.7 ? "nature.mushrooms" : roll2 < 0.85 ? "nature.stump" : "nature.log";
      if (!a) continue;
      const gap = a === "nature.log" ? 1.6 : 1.0;
      if (!crowded(x, z, gap)) put(a, x, z, 0.85 + rand2() * 0.35);
    }
    return out;
  }

  // ----- The middle (your island and the mainland): its heights, for far off and the map -----
  const kinds = { s: "sand", g: "grass", p: "path", d: "soil", k: "stone", f: "floor", w: "snow" };
  const homeHeight = function (i, j) {
    const cx = Math.floor(i / CHUNK);
    const cz = Math.floor(j / CHUNK);
    const d = home.get(cx + "," + cz);
    if (!d) return null;
    const n = (j - cz * CHUNK) * CHUNK + (i - cx * CHUNK);
    const k = kinds[typeof d.tiles === "string" ? d.tiles[n] : "."];
    if (!k) return { h: SEA_FLOOR, t: "." };
    const lv = typeof d.heights === "string" ? Number(d.heights[n]) || 0 : 0;
    return { h: groundHeight[k] + lv * LEVEL, t: d.tiles[n] };
  };

  return {
    seed: s,
    span,
    bounds: [-span, -span, span, span], // (in pieces: the first ones in, the first ones past)
    big,
    km: km || WORLD_KM,
    inside,
    isHome,
    // A piece: { data } (the middle: as made by hand; the open land: smooth)
    chunk(cx, cz) {
      if (isHome(cx, cz)) return { data: home.get(cx + "," + cz) };
      const p = open(cx, cz);
      return { data: { v: 2, smooth: 1, tiles: p.tiles, objects: p.objects } };
    },
    corners: (cx, cz) => open(cx, cz).corners,
    biome: (cx, cz) => open(cx, cz).biome,
    // The height at a spot (tiles), for the far-off land and the map
    height(i, j) {
      const m = homeHeight(Math.floor(i), Math.floor(j));
      return m ? m.h : shape(i, j);
    },
    // What it looks like there, from far off: { h, t: tile letter, b: biome letter }
    look(i, j) {
      const m = homeHeight(Math.floor(i), Math.floor(j));
      if (m) return { h: m.h, t: m.t, b: "m" };
      const h = shape(i, j);
      return { h, t: kindOf(i, j, h, 0, false), b: biomeOf(i, j, h) };
    },
    // (for tests: how many pieces worked out and kept)
    kept: () => cache.size,
  };
}

// ----- Your own land (the two-layer world): 256 × 256 tiles (16 × 16
// pieces, about 250 m), yours to change as you like: your island and the
// mainland round it in the middle (made by world.js), and sea all round
// them to the edge, to paint new land on. The big world (makeLand with
// big) is somewhere else: you travel there and back.
export const LAND_PIECES = 16;
export function makePersonalLand(homePieces) {
  const home = homePieces || new Map();
  const [lo, hi] = [-7, 9]; // (pieces -7 … 8: your island, pieces 0 and 1, near the middle)
  const inside = (cx, cz) => cx >= lo && cx < hi && cz >= lo && cz < hi;
  const isHome = (cx, cz) => home.has(cx + "," + cz);
  const sea = { v: 1, tiles: ".".repeat(256), objects: [] };
  const kinds = { s: "sand", g: "grass", p: "path", d: "soil", k: "stone", f: "floor", w: "snow" };
  const look = function (i, j) {
    const cx = Math.floor(i / CHUNK);
    const cz = Math.floor(j / CHUNK);
    const d = home.get(cx + "," + cz);
    const n = (Math.floor(j) - cz * CHUNK) * CHUNK + (Math.floor(i) - cx * CHUNK);
    const k = d && typeof d.tiles === "string" ? kinds[d.tiles[n]] : null;
    if (!k) return { h: SEA_FLOOR, t: ".", b: "m" };
    const lv = typeof d.heights === "string" ? Number(d.heights[n]) || 0 : 0;
    return { h: groundHeight[k] + lv * LEVEL, t: d.tiles[n], b: "m" };
  };
  return {
    personal: true,
    far: false, // (no far-off land: it's all near)
    span: 8,
    bounds: [lo, lo, hi, hi],
    km: (LAND_PIECES * CHUNK) / 1000,
    inside,
    isHome,
    chunk: (cx, cz) => ({ data: home.get(cx + "," + cz) || sea }),
    corners: () => new Float32Array(17 * 17),
    biome: () => "m".repeat(256),
    height: (i, j) => look(i, j).h,
    look,
    kept: () => 0,
  };
}

// ----- The far-off land: one light mesh, a piece of land (16 tiles) a square,
// out to the edge of the fog; the pieces near you have a hole in it (they're
// drawn properly). Worked out again when you've gone a long way.
const farColours = {
  ".": new THREE.Color(0xd9c59a),
  s: new THREE.Color(0xf2d9a6),
  p: new THREE.Color(0xdcd5dc),
  k: new THREE.Color(0xb9b2ab),
  w: new THREE.Color(0xf4f7fb),
  d: new THREE.Color(0x9c6b45),
};
export const biomeTints = {
  f: new THREE.Color(0x3f8f55), // (forest: deep green)
  d: new THREE.Color(0xc9c36a), // (dry: golden)
  c: new THREE.Color(0x79b39a), // (cold: blue-green)
  a: new THREE.Color(0x8fa88a), // (high up: grey-green)
};
export function makeFarLand(land, options) {
  const o = options || {};
  const cells = o.cells || 64; // (squares each way)
  const grass = new THREE.Color(o.grass || 0x93d873);
  const n = cells + 1;
  const positions = new Float32Array(n * n * 3);
  const colours = new Float32Array(n * n * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  mesh.name = "farLand";
  let middle = null; // [cx, cz]: the piece in the middle
  const c = new THREE.Color();
  // Centre it on a piece (heights worked out again); half: the scene's offset
  function centre(cx, cz, half) {
    middle = [cx, cz];
    const c0 = cx - cells / 2;
    const r0 = cz - cells / 2;
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const i = (c0 + a) * CHUNK;
        const j = (r0 + b) * CHUNK;
        const k = b * n + a;
        const look = land.look(i, j);
        positions[k * 3] = (a - cells / 2) * CHUNK;
        positions[k * 3 + 1] = look.h - 0.12;
        positions[k * 3 + 2] = (b - cells / 2) * CHUNK;
        if (look.t === "g") c.copy(grass).lerp(biomeTints[look.b] || grass, look.b === "m" ? 0 : 0.7);
        else c.copy(farColours[look.t] || farColours.s);
        colours[k * 3] = c.r;
        colours[k * 3 + 1] = c.g;
        colours[k * 3 + 2] = c.b;
      }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
    mesh.position.set(cx * CHUNK - half, 0, cz * CHUNK - half);
  }
  // The squares to draw: all but the pieces that are shown up close (loaded(cx, cz) → true)
  function hole(loaded) {
    if (!middle) return;
    const c0 = middle[0] - cells / 2;
    const r0 = middle[1] - cells / 2;
    const index = [];
    for (let b = 0; b < cells; b++)
      for (let a = 0; a < cells; a++) {
        if (loaded(c0 + a, r0 + b) || !land.inside(c0 + a, r0 + b)) continue;
        const p = b * n + a;
        index.push(p, p + n, p + n + 1, p, p + n + 1, p + 1);
      }
    geometry.setIndex(index);
    geometry.computeVertexNormals();
  }
  return {
    mesh,
    centre,
    hole,
    middle: () => middle,
    reach: (cells / 2) * CHUNK, // (tiles from the middle to the edge)
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
