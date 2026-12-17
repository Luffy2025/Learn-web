// Sunrise World: land worked out from a seed. Nothing like it is saved or
// downloaded: the land is worked out a piece (16 × 16 tiles; a tile is about
// a metre) at a time, only near you, and only the pieces someone changes are
// saved (the server keeps the changes, not the land).
//   makeLand(seed, homePieces, km, opts)   opts.big: the big world (world.js:
//                                          1 × 1 km); opts.personal: My Land;
//                                          opts.bench: the Nature preview;
//                                          opts.isle: a plan from island.js (My
//                                          Land) or explore.js (Explore)
//   makePersonalLand(homePieces, seed, old, saved, isle)   My Land: your island
//                                          (128 × 128 m) on its land
//   makeBenchLand()                        the Nature preview
//   makeFarLand(land, options)             the far-off land, drawn (3D)
//   land.chunk(cx, cz) → { data }        a piece: its tiles and its things
//   land.corners(cx, cz) → 17 × 17 heights (the open land is smooth, not steps)
//   land.biome(cx, cz) → 256 letters     (f forest, d dry, c cold, a high, m meadow)
//   land.height(i, j), land.look(i, j)   for the far-off land and the map
// (makeLand with none of big, personal or bench is the old 16 km land with a
// ring of sea and causeways: World doesn't use it any more.)
// The same seed gives the same world on every device: only + − × ÷ and
// floor (no sin or pow, which can differ a tiny bit from browser to browser).

import { THREE, LEVEL, groundHeight } from "./engine3d.js";
import { randomFrom, seeded, hash32, hash01 } from "./util/random.js";
export const CHUNK = 16;
export const WORLD_KM = 16;
// (how many pieces each way from the middle: 16 km → 512)
export const spanOf = (km) => Math.round(((km || WORLD_KM) * 1024) / CHUNK / 2);
const SEA_FLOOR = -2.2;
// (a tile is water only where the ground is under the water's surface (at -0.05), a little
// below it: just above it, it's the shore (sand), so the coast's edge is the water's, not squares)
const WATER_LINE = -0.03;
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
  // opts.personal: your own land (2 km): your island in the middle, made by
  // hand, and round it, joined on, a land like the big world's
  const personal = Boolean(opts && opts.personal);
  // opts.bench: the nature preview (docs/SUNRISE_NATURE_ART.md, section 17):
  // a small place laid out by hand, to try the art direction out
  const bench = Boolean(opts && opts.bench);
  // opts.isle: your island made by the island maker (js/world/island.js, its plan), not the one below;
  // or, for the big world, the Explore world laid out by hand (js/world/explore.js): the same hooks
  const isle = (opts && (opts.personal || opts.big) && opts.isle) || null;
  const wide = big || personal || bench; // (the new kind of land: mountain ranges, valleys…)
  const home = homePieces || new Map(); // "cx,cz" → data (the middle: made by hand, steps and all)
  // ----- Soft noise: the same number for the same spot and seed -----
  const hash = (x, y) => hash01(x, y, s);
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
  // (smoother noise for the big world's hills and mountains: slopes, not
  // squares. -0.5 … 0.5, mostly near 0)
  const GX = [1, -1, 0, 0, 0.7071, -0.7071, 0.7071, -0.7071];
  const GZ = [0, 0, 1, -1, 0.7071, 0.7071, -0.7071, -0.7071];
  const slope = function (xi, zi, fx, fz) {
    const g = Math.floor(hash(xi, zi) * 8);
    return GX[g] * fx + GZ[g] * fz;
  };
  const gnoise = function (x, z) {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    const fx = x - xi;
    const fz = z - zi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const a = slope(xi, zi, fx, fz);
    const b = slope(xi + 1, zi, fx - 1, fz);
    const c = slope(xi, zi + 1, fx, fz - 1);
    const d = slope(xi + 1, zi + 1, fx - 1, fz - 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // (big shapes with smaller ones on top: -0.5 … 0.5)
  const gfbm = function (x, z, size, octaves, shift) {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    let f = 1 / size;
    for (let o = 0; o < octaves; o++) {
      sum += gnoise(x * f + shift + o * 17.31, z * f - shift - o * 9.17) * amp;
      total += amp;
      amp *= 0.5;
      f *= 2;
    }
    return sum / total;
  };
  // (sharp ridges: mountain ranges, 0 … 1. Each layer only adds detail where
  // the one above it is high, so the ridges are craggy and the valleys between
  // them smooth)
  const ridged = function (x, z, size, octaves, shift) {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    let f = 1 / size;
    let w = 1;
    for (let o = 0; o < octaves; o++) {
      let n = 1 - Math.abs(gnoise(x * f + shift + o * 17.31, z * f - shift - o * 9.17)) * 2.4;
      n = n < 0 ? 0 : n * n * w;
      w = clamp01(n * 1.6);
      sum += n * amp;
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
  // The big world: one land, joined up all the way across like an adventure
  // map (sea only past its edges): uneven hills, high uplands and low plains,
  // and long curving mountain ranges with valleys between their ridges
  const bigShape = function (x, z) {
    const dx = x - 16;
    const dz = z - 16;
    const r = Math.sqrt(dx * dx + dz * dz);
    // (bent a little, so ranges and valleys curve instead of running straight)
    const wx = x + gfbm(x, z, 1300, 3, 201) * 300;
    const wz = z + gfbm(x, z, 1300, 3, 223) * 300;
    const open = ease(60, 560, r); // (gentle round the town)
    // (the lie of the land: low plains here, high uplands there)
    let h = 7 + gfbm(wx, wz, 1700, 3, 11) * 60 * open;
    // (hills: big in some places, gentle in others, never even)
    const hilly = ease(-0.12, 0.16, gfbm(x, z, 1100, 2, 61));
    h += gfbm(wx, wz, 300, 5, 31) * (6 + 50 * hilly) * open;
    // (mountain ranges: long chains winding across the land, between the
    // regions: a broad base with foothills, ridges and peaks on top, and
    // valleys between the ridges)
    const c1 = 1 - Math.abs(gfbm(wx, wz, 4200, 3, 47)) * 2;
    const c2 = 1 - Math.abs(gfbm(wx, wz, 2600, 3, 53)) * 2;
    const range = Math.max(ease(0.8, 0.97, c1), ease(0.86, 0.98, c2) * 0.75) * ease(260, 900, r);
    if (range > 0) {
      const m = ridged(wx, wz, 800, 7, 73);
      h += range * range * (70 + m * 30 + m * m * 190);
    }
    // (the low ground levels out into flat plains and valley floors)
    // (nowhere quite flat: knolls and hollows, bigger where it's hilly)
    h += gfbm(x, z, 90, 4, 37) * (6 + 8 * hilly) * open;
    if (h < 3) h = 3 - (3 - h) * 0.3;
    // (rivers winding along the low ground, each in its own wide, gentle
    // valley; and lakes here and there)
    const rv = Math.abs(gfbm(wx, wz, 1500, 3, 79));
    if (rv < 0.05 && h < 40 && r > 90) {
      const low = 1 - ease(18, 40, h);
      h += (1 - h) * ease(0.05, 0.014, rv) * low; // (the valley: a wide, level floodplain)
      h += (-1 - h) * ease(0.016, 0.003, rv) * low; // (the water: gently sloping banks, deepest in the middle)
    }
    const lk = fbm(x, z, 320, 2, 91);
    if (lk > 0.7 && h < 12 && r > 90) h += (-1 - h) * ease(0.7, 0.76, lk) * (1 - ease(5, 12, h)); // (fading out with height: no sudden cliffs)
    // (the town in the middle: flat and dry)
    const town = ease(72, 36, r);
    if (town > 0) h += (1 - h) * town;
    // (the sea past the edges of the world)
    const edge = Math.max(Math.abs(dx), Math.abs(dz));
    if (edge > span * CHUNK - 420) h = SEA_FLOOR + (h - SEA_FLOOR) * ease(span * CHUNK - 40, span * CHUNK - 420, edge);
    return h;
  };
  // Your own land (2 km): your island sits in a long valley running east and
  // west, between two mountain ranges to the north and south (like a valley
  // between two mountains); past them, hills, more ranges and valleys, a
  // river and lakes, and the sea round the edge. Round your island's square:
  // a lagoon, a beach, and the causeways going on east and west at path height
  // Your island (128 × 128 m, docs/WORLD-PLAN.md section 62: like an Animal
  // Crossing island): about 100 m of land across round your house, an uneven
  // coast with beaches, gentle hills and one higher hill to the west, a
  // little river from a pond to the sea in the east, and flat open ground round
  // your house to build on
  const POND_AT = { x: 2, z: -16 };
  // (the island's shape, with the coast this far out (tiles, round its middle) and, if pond
  // is given, a pond of that size and, if river, a river from it to the sea)
  const islandMaker = function (coast, wobble, pond, river) {
    const riverZ = (x) => POND_AT.z + (x - POND_AT.x) * 0.12 + gfbm(x, 3.3, 22, 2, 61) * 10;
    // (how far inland from the coast, in tiles: under 0, the sea)
    const inlandAt = function (x, z) {
      const dx = x - 16;
      const dz = z - 16;
      const r = Math.sqrt(dx * dx + dz * dz);
      // (the coast: further out here, nearer there, smooth all round)
      const ux = dx / (r + 1);
      const uz = dz / (r + 1);
      return coast + gfbm(ux * 2.2 + 9.1, uz * 2.2 - 4.3, 1, 3, 211) * wobble - r;
    };
    // (how far from the pond or its river's edge, in tiles: under 0, in the water)
    const wetAt = function (x, z) {
      const p = Math.sqrt((x - POND_AT.x) * (x - POND_AT.x) + (z - POND_AT.z) * (z - POND_AT.z)) - pond.r - gfbm(x, z, 6, 2, 53) * pond.wobble;
      const gap = river && x > POND_AT.x ? Math.abs(z - riverZ(x)) - 1.6 - (x - POND_AT.x) * 0.03 : 99;
      return Math.min(p, gap);
    };
    const shapeAt = function (x, z) {
      const dx = x - 16;
      const dz = z - 16;
      const r = Math.sqrt(dx * dx + dz * dz);
      const inland = inlandAt(x, z);
      if (inland < 0) return Math.max(SEA_FLOOR, 0.1 + inland * 0.22); // (the sea, shelving down)
      // (a beach, then the land)
      let h = 0.12 + Math.min(inland, 4) * 0.09;
      const land = ease(3, 9, inland);
      const open = ease(22, 36, r); // (flat round your house)
      h += land * (0.15 + (gfbm(x, z, 34, 3, 31) + 0.12) * 5.5 * open + gfbm(x, z, 11, 2, 37) * 0.5 * open);
      // (a higher hill to the west, gentle sides)
      const hill = Math.sqrt((x + 18) * (x + 18) + (z - 20) * (z - 20));
      h += land * ease(20, 4, hill) * 5;
      // (inland, never below a meadow: no lakes where the hills dip, the pond the only water; dips are flat meadows)
      if (!river) h = Math.max(h, 0.12 + Math.min(inland, 4) * 0.09 + ease(4, 9, inland) * 0.2);
      // (round your house's square of steps (tiles 0 to 32, level with its grass at 0.45): the land meets it flush, no step at its edge)
      if (!river) {
        const out = Math.max(Math.abs(dx), Math.abs(dz)) - 16;
        if (out < 10) h += (0.45 - h) * ease(10, 0, out);
      }
      // (the pond: gentle grassy banks, deeper in the middle)
      const wet = wetAt(x, z);
      if (wet < pond.bank) h += (0.35 - h) * ease(pond.bank, pond.edge, wet);
      if (wet < pond.edge) h += (-0.8 - h) * ease(pond.edge, -0.5, wet);
      return h;
    };
    return { inlandAt, wetAt, shapeAt };
  };
  // Your island now (December 2026): most of its square land, the coast 51 to 59 m out; one
  // little pond (about 4 to 5 m across the water), no river through it
  const island = islandMaker(55, 7, { r: 2.2, wobble: 1.2, bank: 9, edge: 1.6 }, false); // (wide gentle grassy banks: no steep bare earth round it)
  // (and as it was made before: a smaller island, a big pond and a river to the sea. Only to tell
  // which water and beach in a piece saved then was the land's own, not yours: adopt, below)
  const islandBefore = islandMaker(50, 18, { r: 6, wobble: 3, bank: 7, edge: 2.5 }, true);
  const islandInland = island.inlandAt;
  const freshWet = island.wetAt;
  const islandShape = island.shapeAt;
  const homeShape = function (x, z) {
    const dx = x - 16;
    const dz = z - 16;
    const r = Math.sqrt(dx * dx + dz * dz);
    const sq = Math.max(Math.abs(dx), Math.abs(dz)) - 16; // (how far past your island's square)
    const wx = x + gfbm(x, z, 650, 3, 201) * 180;
    const wz = z + gfbm(x, z, 650, 3, 223) * 180;
    const open = ease(10, 240, sq); // (gentle near your island)
    let h = 5 + gfbm(wx, wz, 900, 3, 11) * 34 * open;
    const hilly = ease(-0.12, 0.16, gfbm(x, z, 600, 2, 61));
    h += gfbm(wx, wz, 170, 5, 31) * (4 + 34 * hilly) * open;
    h += gfbm(x, z, 60, 3, 37) * (2.5 + 4 * hilly) * ease(12, 90, sq);
    // (the two ranges either side of your valley, with peaks and passes;
    // and more ranges further off)
    const side = Math.abs(dz + gfbm(x, z, 800, 2, 17) * 240);
    const valley = ease(250, 40, Math.abs(side - 340));
    const peaks = 0.55 + 0.45 * ease(-0.18, 0.18, gfbm(wx, wz, 420, 2, 83));
    const c1 = 1 - Math.abs(gfbm(wx, wz, 1500, 3, 47)) * 2;
    const range = Math.max(valley * peaks, ease(0.82, 0.97, c1) * ease(420, 700, r));
    h += valley * valley * 40; // (the ranges' broad base, all along)
    if (range > 0) {
      const m = ridged(wx, wz, 380, 6, 73);
      h += range * range * (20 + m * 30 + m * m * 150);
    }
    if (h < 3) h = 1.5 + 1.5 * ease(-25, 3, h); // (low ground: flat meadow, never under water)
    // (a river and lakes, away from your island)
    const rv = Math.abs(gfbm(wx, wz, 900, 3, 79));
    if (rv < 0.05 && h < 30 && r > 140) {
      const low = (1 - ease(14, 30, h)) * ease(140, 220, r);
      h += (1 - h) * ease(0.05, 0.014, rv) * low; // (a wide, level floodplain)
      h += (-1 - h) * ease(0.016, 0.003, rv) * low; // (gently sloping banks, deepest in the middle)
    }
    const lk = fbm(x, z, 240, 2, 91);
    if (lk > 0.75 && h < 12 && r > 160) h += (-1 - h) * ease(0.75, 0.8, lk) * (1 - ease(5, 12, h)); // (fading out with height: no sudden cliffs)
    // (the valley path: sunk a little between raised banks, so it runs like a
    // lane between rocky, flowery slopes; not right by your island)
    const gap = valleyGap(x, z);
    if (gap < 14) {
      const deep = ease(34, 80, Math.abs(dx));
      h += deep * (1.9 * ease(1.5, 7.5, gap) * (1 - ease(11, 18, gap)) - 0.3 * (1 - ease(1, 2.2, gap))); // (gentle enough to stay green: the rocks on them are boulders)
    }
    // (round your island: land, level with its grass, rising gently away)
    if (r < 90) h = 0.45 + (h - 0.45) * ease(22, 90, r);
    // (a thin coast at the very edge of your land)
    const edge = Math.max(Math.abs(dx), Math.abs(dz));
    if (edge > span * CHUNK - 70) h = SEA_FLOOR + (h - SEA_FLOOR) * ease(span * CHUNK - 5, span * CHUNK - 70, edge);
    return h;
  };
  // (your land: a winding dirt path along your valley, east and west from your
  // island's causeways, out to about 900 m each way)
  // (how far from its middle line: tiles; far off, a big number)
  const valleyGap = function (x, z) {
    const dx = Math.abs(x - 16);
    if (dx < 16 || dx > (personal ? 46 : 900)) return 999; // (your island: out to the beach)
    return Math.abs(z - (16 + gfbm(x, 7.7, 230, 3, 141) * 110 * ease(24, 160, dx)));
  };
  const valleyPath = (x, z) => valleyGap(x, z) < 1.2;
  // ----- The nature preview (128 × 128 tiles, -64 … 64 each way): a gentle
  // slope down to the south, a winding lane between flowery banks from west to
  // east, a stream from the woods in the north, under a little stone bridge,
  // into a pond; a cottage by the pond; hills round the edge, like a glade -----
  const benchLane = (x) => 18 + gfbm(x, 3.3, 70, 2, 141) * 24;
  const benchStream = (z) => 30 + gfbm(5.5, z, 55, 2, 77) * 18;
  // (a woodland trail north from the lane, through the woods)
  const benchTrail = (z) => -18 + gfbm(4.4, z, 40, 2, 99) * 16;
  const onTrail = (x, z) => z < benchLane(benchTrail(z)) && z > -62 && Math.abs(x - benchTrail(z)) < 0.95;
  const POND = { x: 38, z: 44, r: 12 };
  // ----- The benchmark garden (My Land redesign Part 1 stage 7: Target A),
  // round the preview's cottage: from the lane, a curving stone path through a
  // rose arch in a wooden fence to a round fountain courtyard, on to the
  // cottage's door; west, up a ramp, a raised seating terrace held by stone
  // walls; east, a paved dining patio under a pergola; flower beds along the
  // paths and round the courtyard, lanterns, garden trees framing it all, and
  // the pond with its waterfall past the patio. All of it ordinary things and
  // painted paths, so Build can change any of it -----
  const COURT = { x: 6, z: 27, r: 3.4 };
  const TERRACE = { x: -5.5, z: 29, hx: 3.6, hz: 3.2, up: 0.75 };
  const PATIO = { x: 17, z: 31, hx: 2.7, hz: 2.7 };
  const DOOR_Z = 36.8;
  const entryZ = () => benchLane(6) + 1.3;
  // (the path's middle line: a gentle S from the lane to the courtyard, a softer bend on to the door)
  const gardenPathX = function (z) {
    const e = entryZ();
    if (z < COURT.z) return 6 + 1.7 * Math.sin(((z - e) / (COURT.z - e)) * Math.PI);
    return 6 - 0.8 * Math.sin(((z - COURT.z) / (DOOR_Z - COURT.z)) * Math.PI);
  };
  const terraceOut = (x, z) => Math.hypot(Math.max(Math.abs(x - TERRACE.x) - TERRACE.hx, 0), Math.max(Math.abs(z - TERRACE.z) - TERRACE.hz, 0));
  const RAMP_Z = 27.6; // (where the ramp goes up to the terrace, on its east side)
  const gardenPaved = function (x, z) {
    if (Math.hypot(x - COURT.x, z - COURT.z) < COURT.r) return true; // (the courtyard)
    if (z > entryZ() - 0.4 && z < DOOR_Z && Math.abs(x - gardenPathX(z)) < 0.95) return true; // (the entrance path)
    if (terraceOut(x, z) === 0) return true; // (the terrace)
    if (Math.abs(x - PATIO.x) < PATIO.hx && Math.abs(z - PATIO.z) < PATIO.hz) return true; // (the dining patio)
    if (x > TERRACE.x + TERRACE.hx - 0.5 && x < COURT.x - COURT.r + 0.6 && Math.abs(z - RAMP_Z) < 0.95) return true; // (to the terrace)
    if (x > COURT.x + COURT.r - 0.6 && x < PATIO.x - PATIO.hx + 0.5 && Math.abs(z - (COURT.z + ((x - COURT.x - COURT.r) / (PATIO.x - PATIO.hx - COURT.x - COURT.r)) * (PATIO.z - COURT.z))) < 0.95) return true; // (to the patio)
    return false;
  };
  // (how far into the garden: under 1 inside; the ground there is smoothed into gentle levels)
  const gardenIn = (x, z) => Math.hypot((x - 5) / 19, (z - 30) / 15);
  const benchShape = function (x, z) {
    let h = 2.2 - z * 0.022 + gfbm(x, z, 46, 3, 31) * 3 + gfbm(x, z, 13, 2, 37) * 0.7;
    // (gentle wooded hills round the edge, like a glade)
    h += ease(30, 64, Math.max(Math.abs(x), Math.abs(z))) * 6;
    // (the garden: smoothed into a gentle slope, the terrace raised, a ramp up to it)
    const gi = gardenIn(x, z);
    const inGarden = gi < 1.3 ? ease(1.3, 0.9, gi) : 0;
    if (inGarden > 0) {
      h += (1.7 - (z - 30) * 0.018 + gfbm(x, z, 23, 2, 41) * 0.25 - h) * inGarden;
      const ramp = Math.abs(z - RAMP_Z) < 1.6 && x > TERRACE.x;
      h += TERRACE.up * (1 - ease(0, ramp ? 3 : 0.5, terraceOut(x, z))) * inGarden;
    }
    // (the lane: a little sunk, between gentle banks; lower banks by the garden, so it opens onto the lane)
    const gap = Math.abs(z - benchLane(x));
    h += 1.5 * ease(1.6, 6.5, gap) * (1 - ease(10, 17, gap)) * (1 - 0.75 * inGarden) - 0.3 * (1 - ease(1, 2.2, gap));
    // (the stream, in a little ravine, and the pond)
    const pond = Math.sqrt((x - POND.x) * (x - POND.x) + (z - POND.z) * (z - POND.z)) - POND.r - gfbm(x, z, 9, 2, 53) * 5;
    const sd = z < POND.z ? Math.abs(x - benchStream(z)) - 1.1 : 99;
    const wet = Math.min(pond, sd);
    // (a wide, low hollow round the water, then a gentle grassy shore)
    if (wet < 22) h += (0.55 - h) * ease(22, 2.5, wet);
    if (wet < 5) h += (-0.45 - h) * ease(5, -1, wet); // (shallow at the edge, so the shore is grass, not a rocky drop)
    if (pond < -2) h += (-1.7 - h) * ease(-2, -8, pond); // (the pond: deeper in the middle)
    // (the bridge: the lane over the stream, at path height)
    if (gap < 1.7 && sd < 4) h = Math.max(h, 0.62);
    return h;
  };
  const benchKind = function (x, z, h, steep) {
    const gap = Math.abs(z - benchLane(x));
    if (gap < 1.25) return "p";
    if (gardenPaved(x, z) && h > 0.3) return "p"; // (the garden's paths, courtyard, terrace and patio: stone paving)
    if (onTrail(x, z)) return "p";
    if (h < WATER_LINE) return ".";
    if (h < 0.3) return "s"; // (a little sandy shore)
    if (steep > 1.7) return "k"; // (only real cliffs: the rock shows on slopes by itself)
    return "g";
  };
  // The shared world at 1 × 1 km (docs/WORLD-PLAN.md section 62): the town in
  // the middle, rolling meadows and woods round it, mountains along the north
  // as a backdrop, hills rising to the east and west edges, a river from the
  // mountains down to the sea along the south (with a beach), a lake in the west
  const smallBigShape = function (x, z) {
    const dx = x - 16;
    const dz = z - 16;
    const r = Math.sqrt(dx * dx + dz * dz);
    let h = 3 + gfbm(x, z, 260, 3, 11) * 14 * ease(60, 260, r);
    const hilly = ease(-0.1, 0.15, gfbm(x, z, 300, 2, 61));
    h += gfbm(x, z, 90, 4, 31) * (3 + 12 * hilly) * ease(50, 200, r);
    h += gfbm(x, z, 30, 3, 37) * (1.5 + 2 * hilly) * ease(40, 120, r);
    if (h < 2) h = 2 - (2 - h) * 0.3;
    const north = ease(-200, -440, dz);
    if (north > 0) {
      const m = ridged(x, z, 160, 5, 73);
      h += north * north * (50 + m * 40 + m * m * 110);
    }
    h += ease(330, 500, Math.abs(dx)) * 18;
    // (the river: in a wide, gentle valley, wider towards the sea)
    if (dz > -330) {
      const gap = Math.abs(x - (140 + gfbm(4.4, z, 180, 2, 79) * 160)) - 2.5 - ease(-300, 400, dz) * 3;
      const low = ease(-330, -260, dz);
      if (gap < 16) h += (1 - h) * ease(16, 4, gap) * low;
      if (gap < 4) h += (-1 - h) * ease(4, -0.5, gap) * low;
    }
    // (the lake)
    const lake = Math.sqrt((x + 180) * (x + 180) + (z - 120) * (z - 120)) - 34 - gfbm(x, z, 20, 2, 91) * 14;
    if (lake < 14) h += (0.8 - h) * ease(14, 3, lake);
    if (lake < 3) h += (-1.4 - h) * ease(3, -6, lake);
    // (the town: flat)
    const town = ease(72, 36, r);
    if (town > 0) h += (1 - h) * town;
    // (the sea along the south)
    const south = ease(370, 470, dz);
    if (south > 0) h += (-2.2 - h) * south;
    return h;
  };
  const shape = function (x, z) {
    if (big && isle) return isle.heightAt(x, z);
    if (big) return km && km <= 2 ? smallBigShape(x, z) : bigShape(x, z);
    if (bench) return benchShape(x, z);
    if (personal) return isle ? isle.heightAt(x, z) : islandShape(x, z);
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
  // (how high things change: the big world's mountains are much higher)
  const up = wide ? { cold: 0.0016, alpine: 75, snow: 165, coldSnow: 110, rock: 125, trail: 60 } : { cold: 0.006, alpine: 18, snow: 48, coldSnow: 26, rock: 34, trail: 22 };
  const climate = function (x, z, h) {
    let warm = fbm(x, z, 2000, 2, 101);
    let wet = fbm(x, z, 1600, 2, 131);
    // (meadows round the big world's town, and round your island)
    const mild = wide ? (big ? ease(1100, 450, Math.sqrt((x - 16) * (x - 16) + (z - 16) * (z - 16))) : ease(700, 300, Math.sqrt((x - 16) * (x - 16) + (z - 16) * (z - 16)))) : 0;
    if (mild > 0) {
      warm += (0.5 - warm) * mild;
      wet += (0.5 - wet) * mild;
    }
    return { warm: warm - Math.max(0, h) * up.cold, wet };
  };
  const biomeOf = function (x, z, h) {
    if (bench) return z < -24 ? "f" : "m"; // (woods in the north, meadow the rest)
    const c = climate(x, z, h);
    if (h > up.alpine) return "a";
    if (c.warm < 0.42) return "c";
    if (c.warm > 0.58 && c.wet < 0.47) return "d";
    if (c.wet > 0.55) return "f";
    return "m";
  };
  // (the big world's trails: winding dirt paths across the grass, about 2 tiles
  // wide, where a soft noise crosses the middle: like the lines on a map of
  // the hills, they wander and meet but never just stop. Two sizes of them)
  const trailAt = function (x, z) {
    for (const [size, shift] of [[170, 151], [290, 163]]) {
      const v = fbm(x, z, size, 2, shift) - 0.5;
      if (Math.abs(v) > 0.03) continue;
      const gx = fbm(x + 0.5, z, size, 2, shift) - fbm(x - 0.5, z, size, 2, shift);
      const gz = fbm(x, z + 0.5, size, 2, shift) - fbm(x, z - 0.5, size, 2, shift);
      if (Math.abs(v) < 0.95 * Math.hypot(gx, gz)) return true; // (within about a tile of the line)
    }
    return false;
  };
  const kindOf = function (x, z, h, steep, bridge, farOff) {
    if (h < WATER_LINE) return "."; // (only what's really under the water: the coast's edge follows the shore, not squares)
    if (bridge) return "p";
    // (a beach; not the meadow round your house, as low as its grass; nor the pond's and river's
    // banks on your island: grass down to the water, like a garden pond, sand only by the sea)
    if (h < 0.6 && !(personal && (x - 16) * (x - 16) + (z - 16) * (z - 16) < 34 * 34) && !(personal && freshWet(x, z) < 10 && islandInland(x, z) > 6)) return "s";
    const c = climate(x, z, h);
    if (h > up.snow || (c.warm < 0.4 && h > up.coldSnow)) return "w";
    if (steep > (wide ? 1.1 : 1.4) || h > up.rock) return "k"; // (cliffs: bare rock)
    if (c.warm > 0.6 && c.wet < 0.4) return wide && h > 35 ? "k" : "s"; // (desert; its mountains bare rock)
    if (wide && !farOff && h < up.trail && steep < 0.9 && trailAt(x, z)) return "p"; // (far off and on the map: too thin to see, they'd be dots)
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
  // (the land's edges, in pieces: a plan with its own (the Explore world: 4 × 3 km), or a square)
  const box = isle && isle.bounds ? isle.bounds : [-span, -span, span, span];
  const inside = (cx, cz) => cx >= box[0] && cx < box[2] && cz >= box[1] && cz < box[3];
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
    const tall = new Float32Array(256); // (each tile's height: no trees above the tree line)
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
        const bridge = !wide && bridgeAt(x, z) && dx * dx + dz * dz < 82 * 82 && h <= BRIDGE + 0.01 && h > 0;
        const causeway = personal && h > 0.3 && valleyPath(x, z);
        tiles += bench ? benchKind(x, z, h, steep) : isle ? isle.kindAt(x, z, h, steep) : big && townPath(dx, dz) && h >= 0.08 ? (dx * dx + dz * dz < 13 * 13 ? "k" : "p") : causeway ? "p" : kindOf(x, z, h, steep, bridge);
        biome += isle ? isle.biomeAt(x, z) : biomeOf(x, z, h);
        hs[j * 16 + i] = steep;
        tall[j * 16 + i] = h;
      }
    const piece = { corners, tiles, biome, objects: bench ? benchObjects(cx, cz) : isle ? isle.objectsIn(cx, cz) : things(cx, cz, tiles, biome, hs, tall) };
    return remember(key, piece);
  }
  // The big world's town: a round plaza (pale stone), and dirt roads out of it north, south, east and west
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
  function things(cx, cz, tiles, biome, steep, tall) {
    const rand = randomFrom(hash32(cx * 7 + 3, cz * 13 + 5, s));
    const out = [];
    const put = (a, x, z, w) => out.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(rand() * 628) / 100, w: Math.round(w * 100) / 100 });
    const crowded = (x, z, gap) => out.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.z - z) < gap);
    const main = biome[8 * 16 + 8];
    let tries = { f: 44, m: 9, d: 4, c: 18, a: 6 }[main] || 6;
    // (your land: open meadow round your island, the trees thicker further out)
    if (personal) {
      const d = Math.sqrt((cx * CHUNK + 8 - 16) ** 2 + (cz * CHUNK + 8 - 16) ** 2);
      tries = Math.round(tries * (0.3 + 0.7 * ease(40, 170, d)));
    }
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
      // (steep slopes: big rocks here and there, on the rocky ground)
      if (steep[t] > 0.5 && (kind === "g" || kind === "k" || kind === "w") && rand() < 0.3 && !crowded(x, z, 2.2)) {
        put("nature.rock", x, z, 1.3 + rand() * 1.2);
        continue;
      }
      if (steep[t] > 1.2) continue;
      // (the tree line: high on the mountains, fewer trees, then none, only rocks)
      const line = wide && tall ? (tall[t] - (up.rock - 45)) / 40 : 0;
      if (line > 0 && (line > 1 || rand() < line)) {
        if (rand() < 0.2 && !crowded(x, z, 1.5)) put("nature.rock", x, z, 0.6 + rand() * 0.9);
        continue;
      }
      if (kind === "g" || (kind === "w" && b !== "m")) {
        const size = 0.85 + rand() * 0.5;
        // (your valley path: an open lane, its own trees framing it, the others further back)
        if (personal && valleyGap(cx * CHUNK + x, cz * CHUNK + z) < 7) continue;
        let a;
        const roll = rand();
        if (b === "f") a = roll < 0.42 ? "nature.pine" : "nature.tree";
        else if (b === "c" || b === "a" || kind === "w") a = roll < 0.8 ? "nature.pine" : "nature.rock";
        else if (b === "d") a = roll < 0.5 ? "nature.rock" : "nature.bush";
        else a = roll < 0.5 ? "nature.tree" : roll < 0.75 ? "nature.bush" : "nature.flowers";
        const gap = a === "nature.flowers" || a === "nature.bush" ? 1.4 : 1.7;
        if (wide && (a === "nature.tree" || a === "nature.pine")) continue; // (the new lands: trees grow in forests, below)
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
    const rand2 = randomFrom(hash32(cx * 11 + 7, cz * 17 + 3, s));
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
    if (wide) forests(cx, cz, tiles, biome, steep, tall, out, inTown);
    if (wide) stones(cx, cz, tiles, biome, steep, out, inTown);
    if (personal) pathTrees(cx, cz, tiles, out);
    if (personal) pondDressing(cx, cz, out);
    return out;
  }

  // The nature preview's things, laid out by hand once (in tiles), then a
  // piece's share. Layers: big trees in groups, small trees, flowering trees
  // by the cottage, an ancient tree by the stream, rock formations on the
  // banks and in the ravine, reeds round the pond, the cottage, its fence
  // and garden, the bridge's railings (the bridge itself: next, in Blender)
  let benchAll = null;
  function benchObjects(cx, cz) {
    if (!benchAll) {
      benchAll = [];
      const rnd = seeded(20270207);
      const at = function (x, z) {
        const h = shape(x, z);
        const steep = Math.abs(shape(x + 1, z) - h) + Math.abs(shape(x, z + 1) - h);
        return { h, steep, kind: benchKind(x, z, h, steep) };
      };
      const free = (x, z, gap) => !benchAll.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.z - z) < gap);
      const put = (a, x, z, w, r) => benchAll.push({ a, x, z, r: r === undefined ? rnd() * 6.28 : r, w });
      const onGrass = (x, z) => at(x, z).kind === "g";
      // (the cottage by the pond, its door to the lane; its garden: below, after the rest, so nothing else grows in it)
      put("sunrise.cottage", 6, 39.5, 1, Math.PI);
      // (the bridge's stone railings: where the lane crosses the stream)
      for (let x = -64; x < 64; x += 0.5) {
        const z = benchLane(x);
        if (Math.abs(x - benchStream(z)) < 0.4) {
          for (const side of [-1.6, 1.6]) for (const dx of [-2, 0, 2]) put("kit.fence_stone", x + dx, z + side, 1, 0);
          break;
        }
      }
      // (trees: groups in the woods to the north; groups and single trees in the
      // meadow, kept off the lane; flowering trees by the cottage; an ancient
      // tree by the stream)
      const group = function (x0, z0, n, spread, kind, sizes) {
        for (let k = 0, made = 0; k < n * 6 && made < n; k++) {
          const x = x0 + (rnd() - 0.5) * spread * 2;
          const z = z0 + (rnd() - 0.5) * spread * 2;
          if (!onGrass(x, z) || at(x, z).steep > 0.9 || Math.abs(z - benchLane(x)) < 3.2 || !free(x, z, 2.6)) continue;
          put(kind, x, z, sizes[0] + rnd() * (sizes[1] - sizes[0]));
          made++;
        }
      };
      for (const [x, z, n] of [[-40, -44, 7], [-14, -40, 6], [8, -48, 5], [44, -42, 6], [-50, -16, 4], [-26, -8, 3], [52, -8, 4], [-48, 30, 4], [-24, 46, 3], [54, 26, 3]]) group(x, z, n, 9, "nature.tree", [0.95, 1.4]);
      for (const [x, z] of [[-30, -50], [20, -56]]) group(x, z, 3, 6, "nature.pine", [1, 1.3]);
      // (the hills round the edge: wooded, so the glade is closed in by trees)
      for (let k = -56; k <= 56; k += 16) for (const [x, z] of [[k, -58], [k, 58], [-58, k], [58, k]]) group(x, z, 3, 5, "nature.tree", [1, 1.35]);
      for (let k = -112; k <= 112; k += 22) for (const [x, z] of [[k, -84], [k, 84], [-84, k], [84, k], [k, -110], [k, 110], [-110, k], [110, k]]) group(x, z, 4, 8, rnd() < 0.3 ? "nature.pine" : "nature.tree", [1, 1.4]);
      for (let x = -56; x < 58; x += 9 + rnd() * 5) {
        const side = rnd() < 0.5 ? -1 : 1;
        const z = benchLane(x) + side * (3.6 + rnd() * 2);
        if (onGrass(x, z) && free(x, z, 3)) put("nature.tree", x, z, 1.05 + rnd() * 0.35);
      }
      put("nature.tree", 41, -18, 2.3); // (the ancient tree)
      // (the woodland trail: trees close on both sides, some leaning over it; undergrowth)
      for (let z = -60; z < benchLane(benchTrail(-20)) - 4; z += 3 + rnd() * 2.5) {
        const side = rnd() < 0.5 ? -1 : 1;
        const x = benchTrail(z) + side * (2.6 + rnd() * 3);
        if (onGrass(x, z) && free(x, z, 2.4)) put(rnd() < 0.15 ? "nature.pine" : "nature.tree", x, z, 1 + rnd() * 0.5);
        const ux = benchTrail(z) - side * (1.8 + rnd() * 2.5);
        if (onGrass(ux, z) && free(ux, z, 1.2)) put(["nature.fern", "nature.fern", "nature.bush", "nature.log", "nature.mushrooms"][Math.floor(rnd() * 5)], ux, z, 0.8 + rnd() * 0.5);
      }
      for (let k = 0; k < 75; k++) {
        const z = -62 + rnd() * 38;
        const x = benchTrail(z) + (rnd() < 0.5 ? -1 : 1) * (4.5 + rnd() * 14);
        if (onGrass(x, z) && free(x, z, 2.6)) put("nature.tree", x, z, 0.95 + rnd() * 0.5);
      }
      group(16, 44, 3, 5, "nature.tree", [0.8, 1]);
      // (rock formations: a big rock with smaller ones round it, on the lane's
      // banks, along the stream's ravine and in the woods; boulders in the meadow)
      const formation = function (x, z, big) {
        if (!free(x, z, 2) || at(x, z).kind === "." || at(x, z).kind === "p") return;
        put("nature.rock", x, z, big);
        for (let k = 0; k < 3 + Math.floor(rnd() * 3); k++) {
          const sx = x + (rnd() - 0.5) * big * 2.4;
          const sz = z + (rnd() - 0.5) * big * 2.4;
          const t = at(sx, sz).kind;
          if (t !== "." && t !== "p" && free(sx, sz, 0.9)) put("nature.rock", sx, sz, 0.4 + rnd() * big * 0.45);
        }
      };
      for (let x = -58; x < 60; x += 7 + rnd() * 6) formation(x, benchLane(x) + (rnd() < 0.5 ? -1 : 1) * (2.6 + rnd() * 1.8), 1.4 + rnd() * 1.4);
      for (let z = -60; z < POND.z - 10; z += 6 + rnd() * 5) formation(benchStream(z) + (rnd() < 0.5 ? -1 : 1) * (2.6 + rnd()), z, 1.2 + rnd() * 1.2);
      for (const [x, z] of [[-34, -30], [-6, -26], [24, -36], [-44, 12], [48, 12]]) formation(x, z, 2 + rnd());
      // (round the pond: reeds; logs and mushrooms in the woods)
      for (let a = 0; a < 6.28; a += 0.32) {
        const x = POND.x + Math.cos(a) * (POND.r + 2.5);
        const z = POND.z + Math.sin(a) * (POND.r + 2.5);
        if (rnd() < 0.55 && at(x, z).kind !== "." && free(x, z, 1.2)) put("nature.reeds", x, z, 0.9 + rnd() * 0.4);
      }
      for (let k = 0; k < 40; k++) {
        const x = (rnd() - 0.5) * 110;
        const z = -62 + rnd() * 36;
        if (!onGrass(x, z) || !free(x, z, 1.5)) continue;
        put(["nature.fern", "nature.fern", "nature.log", "nature.stump", "nature.mushrooms"][Math.floor(rnd() * 5)], x, z, 0.9 + rnd() * 0.4);
      }
      benchGarden(rnd, at);
    }
    const out = [];
    for (const o of benchAll)
      if (Math.floor(o.x / CHUNK) === cx && Math.floor(o.z / CHUNK) === cz) out.push({ a: o.a, x: Math.round((o.x - cx * CHUNK) * 100) / 100, z: Math.round((o.z - cz * CHUNK) * 100) / 100, r: Math.round(o.r * 100) / 100, w: Math.round(o.w * 100) / 100 });
    return out;
  }

  // The benchmark garden's things (see COURT above), added to the preview's
  // own: whatever else grew in the garden makes way (the cottage stays)
  function benchGarden(rnd, at) {
    const mine = [];
    const put = (a, x, z, w, r) => mine.push({ a, x, z, r: r === undefined ? rnd() * 6.28 : r, w });
    const e = entryZ();
    // (the entrance: a rose arch on the path, a wooden fence either side along the lane)
    const archX = gardenPathX(e + 1.2);
    put("kit.arch_roses", archX, e + 1.2, 1, 0);
    // (the fence follows the lane, as far from it as the arch, turned along it)
    const back = e + 1.2 - benchLane(6);
    for (let x = -13.5; x <= 21; x += 1) {
      const z = benchLane(x) + back;
      if (Math.abs(x - archX) > 1.2 && at(x, z).kind === "g") put("kit.fence_wood", x, z, 1, -Math.atan2(benchLane(x + 0.5) - benchLane(x - 0.5), 1));
    }
    // (the fountain courtyard: the fountain, four flower beds round it between the paths, little lanterns)
    put("kit.fountain", COURT.x, COURT.z, 1, 0);
    /** @type {[number, string][]} */ ([[0.8, "cottage"], [2.35, "lavender"], [3.95, "cottage"], [5.5, "wild"]]).forEach(function ([a, mix]) {
      put("nature.border@" + mix, COURT.x + Math.cos(a) * (COURT.r + 1.1), COURT.z + Math.sin(a) * (COURT.r + 1.1), 0.9, -a + Math.PI / 2);
    });
    for (const a of [1.22, 4.37]) put("sunrise.lantern_ground", COURT.x + Math.cos(a) * (COURT.r - 0.3), COURT.z + Math.sin(a) * (COURT.r - 0.3), 0.7, 0);
    // (the entrance path: beds along both sides, lanterns now one side, now the other)
    for (let z = e + 3.2, n = 0; z < COURT.z - COURT.r - 0.8; z += 3, n++) {
      const x = gardenPathX(z);
      put("nature.border@" + (n % 2 ? "wild" : "cottage"), x - 2.1, z, 0.75, Math.PI / 2);
      put("nature.border@" + (n % 2 ? "cottage" : "lavender"), x + 2.1, z, 0.75, Math.PI / 2);
      if (n % 2 === 0) put("sunrise.lantern", x - 1.25, z + 1.4, 1, 0); // (lanterns: a few, each is several things to draw)
    }
    // (by the cottage's door: beds along its front, a lantern each side of the path)
    for (const [x, mix] of /** @type {[number, string][]} */ ([[1.6, "cottage"], [10.4, "lavender"]])) put("nature.border@" + mix, x, DOOR_Z - 0.9, 1, 0);
    for (const s of [-1, 1]) put("sunrise.lantern", gardenPathX(DOOR_Z - 2) + s * 1.3, DOOR_Z - 2, 1, 0);
    // (climbing roses up the cottage's front corners; lavender pots either side of its door)
    for (const s of [-1, 1]) put("garden.rose_trellis", 6 + s * 1.45, 37.6, 0.85, Math.PI); // (full height, about 2 m, just in front of the wall)
    for (const s of [-1, 1]) put("garden.planter", 6 + s * 0.85, 37.35, 0.55, 0);
    // (the raised seating terrace: stone walls round its front and sides, a gap for the ramp;
    // benches looking out over the courtyard, lanterns at its corners, a bed along its back)
    const T = TERRACE;
    // (the east side: walls right up to the ramp (paved rows 27 and 28, z 27 to 29) on both sides)
    for (const [z, w] of [[26.4, 1.2], [30, 2], [31.6, 1.2]]) put("garden.stone_wall", T.x + T.hx + 0.35, z, w, Math.PI / 2);
    for (const side of [-1, 1]) for (let x = T.x - T.hx + 1; x <= T.x + T.hx; x += 2) put("garden.stone_wall", x, T.z + side * (T.hz + 0.35), 2, 0);
    put("garden.bench", T.x - 0.9, T.z + 1.3, 1.6, Math.PI / 2);
    put("garden.bench", T.x - 0.9, T.z - 1.4, 1.6, Math.PI / 2);
    for (const [dx, dz] of [[1, 1], [1, -1]]) put("sunrise.lantern", T.x + dx * (T.hx - 0.4), T.z + dz * (T.hz - 0.4), 1, 0);
    put("nature.border@lavender", T.x - T.hx + 0.9, T.z, 0.8, Math.PI / 2);
    // (the dining patio under the pergola: a long table; beds and a tree beside it)
    put("garden.pergola", PATIO.x, PATIO.z, 3.5, 0);
    // (a long table with six chairs round it, the pergola's wood; lavender pots at the patio's corners)
    put("garden.table", PATIO.x, PATIO.z, 1.8, 0);
    for (const dx of [-0.58, 0, 0.58]) {
      put("garden.chair", PATIO.x + dx, PATIO.z - 0.78, 0.5, 0);
      put("garden.chair", PATIO.x + dx, PATIO.z + 0.78, 0.5, Math.PI);
    }
    for (const dx of [-1, 1]) put("garden.planter", PATIO.x + dx * (PATIO.hx - 0.35), PATIO.z + PATIO.hz - 0.35, 0.6, 0);
    put("nature.border@cottage", PATIO.x, PATIO.z + PATIO.hz + 0.9, 0.9, 0);
    put("nature.border@wild", PATIO.x + PATIO.hx + 0.9, PATIO.z - 0.5, 0.9, Math.PI / 2);
    put("sunrise.lantern", PATIO.x - PATIO.hx - 0.4, PATIO.z - PATIO.hz - 0.4, 1, 0);
    // (garden trees framing it: flowering ones by the entrance, broad ones behind the terrace and the patio,
    // ovals behind the cottage; bushes softening the walls' ends)
    for (const [a, x, z, w] of /** @type {[string, number, number, number][]} */ ([["nature.tree@garden_blossom", archX - 4.2, e + 3.4, 0.9], ["nature.tree@garden_blossom", archX + 4.6, e + 3.8, 0.85], ["nature.tree@garden_round", T.x - T.hx - 3, T.z - 1.5, 1.15], ["nature.tree@garden_spread", PATIO.x + 3.8, PATIO.z - 5, 1.1], ["nature.tree@garden_oval", -1.5, 45, 1.1], ["nature.tree@garden_oval", 13.5, 45.5, 1.05], ["nature.tree@garden_round", -12, 38, 1.2], ["nature.tree@garden_spread", 20.5, 40, 1]])) put(a, x, z, w);
    for (const [x, z] of [[T.x + T.hx + 0.9, T.z - T.hz - 0.4], [T.x + T.hx + 0.9, T.z + T.hz + 0.6], [PATIO.x - PATIO.hx - 0.8, PATIO.z + PATIO.hz]]) put("nature.bush@hydrangea", x, z, 0.8);
    // (the pond past the patio: dressed like your island's: a waterfall on the garden's side, rocks, reeds, lily pads)
    for (const p of dressPond(POND, shape, Math.PI, rnd, () => 0)) put(p.a, p.x, p.z, p.w, p.r);
    // (room for the garden: the preview's other things out of it, save the cottage)
    const keep = new Set(["sunrise.cottage", "kit.fence_stone"]); // (the cottage; the bridge's railings)
    for (let i = benchAll.length - 1; i >= 0; i--) {
      const o = benchAll[i];
      if (keep.has(o.a)) continue;
      if (gardenIn(o.x, o.z) < 1.08 || mine.some((m) => Math.hypot(m.x - o.x, m.z - o.z) < 1.4)) benchAll.splice(i, 1);
    }
    benchAll.push(...mine);
  }

  // Forests (docs/SUNRISE_NATURE_GENERATION.md section 6): a map of where the
  // woods are (soft noise, more in forest lands, less where it's dry), with
  // ragged edges and clearings; inside, a tree in almost every 3.4-tile cell,
  // the biggest and oldest in the middle, smaller and younger at the edges; in
  // the meadows, now and then a lone tree. Pines where it's cold or high up.
  // Their own random numbers, so nothing else moves
  const forestAt = function (x, z, b) {
    const lean = { f: 0.13, c: 0.07, a: 0.02, d: -0.22, m: -0.03 }[b] || 0;
    let f = ease(-0.02, 0.12, gfbm(x, z, personal ? 45 : 140, 3, 171) + lean);
    if (personal) f *= ease(24, 38, Math.sqrt((x - 16) * (x - 16) + (z - 16) * (z - 16))); // (open ground round your house)
    return f;
  };
  function forests(cx, cz, tiles, biome, steep, tall, out, inTown) {
    const rand5 = randomFrom(hash32(cx * 37 + 17, cz * 41 + 23, s));
    const CELL = 3.4;
    for (let gz = 0; gz < 16; gz += CELL)
      for (let gx = 0; gx < 16; gx += CELL) {
        const x = gx + 0.4 + rand5() * (CELL - 0.8);
        const z = gz + 0.4 + rand5() * (CELL - 0.8);
        const roll = rand5();
        const pick = rand5();
        const grow = rand5();
        if (x > 15.6 || z > 15.6 || inTown(x, z)) continue;
        const t = Math.floor(z) * 16 + Math.floor(x);
        const kind = tiles[t];
        const b = biome[t];
        if (!(kind === "g" || (kind === "w" && b !== "m")) || steep[t] > 1.1) continue;
        if (tall && tall[t] > up.rock - 5) continue; // (above the tree line)
        if (personal && valleyGap(cx * CHUNK + x, cz * CHUNK + z) < 7) continue; // (your valley path's open lane)
        const wx = cx * CHUNK + x;
        const wz = cz * CHUNK + z;
        const f = forestAt(wx, wz, b);
        if (roll > (f > 0.05 ? 0.15 + f * 0.8 : 0.03)) continue;
        if (out.some((o) => Math.abs(o.x - x) < 2.2 && Math.abs(o.z - z) < 2.2)) continue;
        const cold = b === "c" || b === "a" || kind === "w";
        // (your land: broadleaf woods, a few evergreens among them)
        const a = cold ? (pick < 0.85 ? "nature.pine" : "nature.tree") : b === "f" ? (pick < (personal ? 0.12 : 0.3) ? "nature.pine" : "nature.tree") : "nature.tree";
        // (older and bigger deep in the wood; younger at its edge and alone in a meadow)
        const size = 0.7 + f * 0.45 + grow * 0.4;
        out.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(grow * 628) / 100, w: Math.round(size * 100) / 100 });
      }
  }

  // Your valley path: trees close by it, now one side, now the other, leaning
  // over it (their own random numbers, added last)
  function pathTrees(cx, cz, tiles, out) {
    const rand4 = randomFrom(hash32(cx * 29 + 13, cz * 31 + 7, s));
    for (let a = 4; a < 16; a += 10) {
      const x = cx * CHUNK + a + rand4() * 3;
      if (Math.abs(x - 16) < 60) continue;
      for (let b = 0; b < 16; b++) {
        const z = cz * CHUNK + b + 0.5;
        if (valleyGap(x, z) >= 1.2) continue;
        const side = rand4() < 0.5 ? -1 : 1;
        const lz = b + 0.5 + side * (3.2 + rand4() * 1.8);
        const lx = x - cx * CHUNK;
        const t = Math.floor(lz) * 16 + Math.floor(lx);
        if (lz < 0.4 || lz > 15.6 || tiles[t] !== "g" || out.some((o) => Math.abs(o.x - lx) < 2 && Math.abs(o.z - lz) < 2)) break;
        out.push({ a: "nature.tree", x: Math.round(lx * 100) / 100, z: Math.round(lz * 100) / 100, r: Math.round(rand4() * 628) / 100, w: Math.round((1.05 + rand4() * 0.35) * 100) / 100 });
        break;
      }
    }
  }

  // Your island's pond, dressed like a garden pond (My Land redesign Part 1
  // stage 6): a small rock waterfall on its west bank spilling into it,
  // rounded rocks beside it and here and there round the edge, clumps of reeds
  // in the shallows, lily pads (some flowering) out on the water, never over
  // the deepest part or on land. Laid out once (in tiles), then a piece's
  // share; whatever grew where they go makes room
  let pondAll = null;
  function pondThings() {
    if (pondAll) return pondAll;
    const rand5 = randomFrom(0x2f6b1c3d);
    // (the waterfall: on the far side from your house (seen as you come to the pond), where the
    // bank is furthest from the sea: grass, not beach)
    const toHouse = Math.atan2(12 - POND_AT.z, 16 - POND_AT.x);
    pondAll = dressPond(POND_AT, islandShape, toHouse + Math.PI, rand5, islandInland);
    return pondAll;
  }
  // A pond's things, round its middle (x, z) on the land's shape: a waterfall
  // round about the angle `side` (of nine spots there, the one `better` likes
  // most), its foot just at the water, facing the middle, rounded rocks beside
  // it; more rocks round the edge, reeds in the shallows, lily pads out on the
  // water, never over the deepest part or on land
  function dressPond(middle, landShape, side, rand5, better) {
    const list = [];
    const at = (a, r) => [middle.x + Math.cos(a) * r, middle.z + Math.sin(a) * r];
    // (out from the middle along a, the first spot at least this high)
    const edge = function (a, high) {
      for (let r = 2; r < 24; r += 0.25) {
        const [x, z] = at(a, r);
        if (landShape(x, z) >= high) return [x, z, r];
      }
      return null;
    };
    const put = (a, x, z, r, w, keep) => list.push({ a, x, z, r, w, keep });
    let fallAngle = side;
    let best = -Infinity;
    for (let q = -4; q <= 4; q++) {
      const a = side + q * 0.25;
      const b = edge(a, 0.05);
      const score = b ? better(b[0], b[1]) - Math.abs(q) * 1e-6 : -Infinity; // (a tie: the nearest the side asked for)
      if (score > best) {
        best = score;
        fallAngle = a;
      }
    }
    // (its foot right at the water's edge, so the water falls into the pond, not onto the grass)
    const fallAt = edge(fallAngle, -0.1);
    if (fallAt) {
      const [x, z] = fallAt;
      put("nature.waterfall", x, z, Math.atan2(middle.x - x, middle.z - z), 1.1, 2.8);
      for (const [sgn, kind, w] of /** @type {[number, string, number][]} */ ([[-1, "nature.rock@boulder_round", 0.9], [1, "nature.rock@mossy", 0.75], [1, "nature.rock@boulder_round", 0.55]])) {
        const b = edge(fallAngle + sgn * (0.22 + w * 0.12), 0.1);
        if (b) put(kind, b[0], b[1], rand5() * 6.28, w, 0.9);
      }
    }
    // (rounded rocks here and there round the edge)
    for (let n = 0; n < 4; n++) {
      const b = edge(Math.PI * 0.35 + n * 1.25 + rand5() * 0.5, 0.15);
      if (b) put(rand5() < 0.5 ? "nature.rock@boulder_round" : "nature.rock@mossy", b[0], b[1], rand5() * 6.28, 0.5 + rand5() * 0.4, 0.8);
    }
    // (reeds in clumps in the shallows)
    for (const centre of [0.6, 2.2, 4.1]) {
      for (let n = 0; n < 4; n++) {
        const b = edge(centre + (rand5() - 0.5) * 0.35, -0.3 + rand5() * 0.35);
        if (b) put("nature.reeds", b[0], b[1], rand5() * 6.28, 0.8 + rand5() * 0.4, 0.4);
      }
    }
    // (lily pads out on the water: not too deep, not on the bank)
    // (how far out its shore is, about: the lily pads are looked for within it)
    let reach = 0;
    for (let q = 0; q < 8; q++) reach += ((edge(q * 0.785, 0) || [0, 0, 8])[2]) / 8;
    for (let n = 0; n < 120 && list.filter((o) => o.a === "nature.lily").length < 10; n++) {
      const [x, z] = at(rand5() * 6.28, 1.5 + rand5() * (reach - 1));
      const h = landShape(x, z);
      if (h < -0.74 || h > -0.2 || list.some((o) => o.a === "nature.lily" && Math.hypot(o.x - x, o.z - z) < 1.6)) continue;
      put("nature.lily", x, z, rand5() * 6.28, 0.8 + rand5() * 0.4, 0);
    }
    return list;
  }
  function pondDressing(cx, cz, out) {
    // (room for them: what grew near one moves out of the way, in this piece even when
    // the pond thing is just over its edge; the pond's own things never move each other)
    const grown = out.length;
    for (const p of pondThings()) {
      const lx = p.x - cx * CHUNK;
      const lz = p.z - cz * CHUNK;
      if (p.keep && lx > -p.keep && lz > -p.keep && lx < CHUNK + p.keep && lz < CHUNK + p.keep)
        for (let i = Math.min(grown, out.length) - 1; i >= 0; i--) if (Math.hypot(out[i].x - lx, out[i].z - lz) < p.keep) out.splice(i, 1);
    }
    for (const p of pondThings()) {
      if (Math.floor(p.x / CHUNK) !== cx || Math.floor(p.z / CHUNK) !== cz) continue;
      const lx = p.x - cx * CHUNK;
      const lz = p.z - cz * CHUNK;
      out.push({ a: p.a, x: Math.round(lx * 100) / 100, z: Math.round(lz * 100) / 100, r: Math.round(p.r * 100) / 100, w: Math.round(p.w * 100) / 100 });
    }
  }

  // Stones (the new kinds of land): boulders in little groups (one big, a few
  // small round it), more on slopes and high up, now and then in a meadow;
  // and big rocky outcrops on the steepest ground. Their own random numbers,
  // added last
  function stones(cx, cz, tiles, biome, steep, out, inTown) {
    const rand3 = randomFrom(hash32(cx * 19 + 5, cz * 23 + 11, s));
    const put = (x, z, w) => out.push({ a: "nature.rock", x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round(rand3() * 628) / 100, w: Math.round(w * 100) / 100 });
    const near = (x, z, gap) => out.some((o) => Math.abs(o.x - x) < gap && Math.abs(o.z - z) < gap);
    const ground = (x, z) => {
      if (x < 0.3 || z < 0.3 || x > 15.7 || z > 15.7 || inTown(x, z)) return -1;
      const t = Math.floor(z) * 16 + Math.floor(x);
      return tiles[t] === "." || tiles[t] === "p" ? -1 : t;
    };
    let rocky = 0;
    for (let n = 0; n < 256; n++) if (steep[n] > 0.6) rocky++;
    rocky /= 256;
    const main = biome[8 * 16 + 8];
    const high = main === "a" || main === "c" || main === "d";
    // (outcrops: big rocks on the steepest ground)
    const crags = Math.floor(rocky * 5 + rand3() * 0.8);
    for (let n = 0; n < crags; n++) {
      const x = 1 + rand3() * 14;
      const z = 1 + rand3() * 14;
      const t = ground(x, z);
      if (t < 0 || steep[t] < 0.8 || near(x, z, 3.5)) continue;
      put(x, z, 2.8 + rand3() * 2.6);
    }
    // (along a dirt path: rocks by its edges here and there, like a rocky bank;
    // at the foot of a cliff: the rocks that fell from it, bigger lower down)
    for (let t = 0; t < 256; t++) {
      const i = t % 16;
      const j = (t - i) / 16;
      const at = (a, b) => (a >= 0 && a < 16 && b >= 0 && b < 16 ? a + b * 16 : -1);
      const sides = [at(i + 1, j), at(i - 1, j), at(i, j + 1), at(i, j - 1)];
      if (tiles[t] === "p") {
        if (rand3() > (personal ? 0.32 : 0.07)) continue; // (your valley path: rocky banks)
        const off = sides[Math.floor(rand3() * 4)];
        if (off < 0 || tiles[off] === "p" || tiles[off] === ".") continue;
        const out = 1.6 + rand3() * 1.6; // (up on the bank, not on the path)
        const x = i + 0.5 + ((off % 16) - i) * out + (rand3() - 0.5) * 0.6;
        const z = j + 0.5 + (Math.floor(off / 16) - j) * out + (rand3() - 0.5) * 0.6;
        if (ground(x, z) >= 0 && !near(x, z, 1.6)) put(x, z, 1.2 + rand3() * 1.8);
      } else if (steep[t] < 0.5 && sides.some((n) => n >= 0 && steep[n] > 1.0) && rand3() < 0.3) {
        const x = i + 0.2 + rand3() * 0.6;
        const z = j + 0.2 + rand3() * 0.6;
        if (ground(x, z) >= 0 && !near(x, z, 1.2)) put(x, z, 0.7 + rand3() * 1.2);
      }
    }
    // (boulders in little groups)
    const groups = Math.floor(rocky * 7 + (high ? 1.2 : 0.35) + rand3());
    for (let n = 0; n < groups; n++) {
      const x = 2 + rand3() * 12;
      const z = 2 + rand3() * 12;
      const t = ground(x, z);
      if (t < 0 || near(x, z, 2.4)) continue;
      put(x, z, (steep[t] > 0.4 ? 1.4 : 0.9) + rand3() * 1.4);
      const small = 1 + Math.floor(rand3() * 4);
      for (let k = 0; k < small; k++) {
        const sx = x + (rand3() * 2 - 1) * 2.6; // (round the big one)
        const sz = z + (rand3() * 2 - 1) * 2.6;
        if (ground(sx, sz) >= 0 && !near(sx, sz, 0.9)) put(sx, sz, 0.35 + rand3() * 0.6);
      }
    }
  }

  // ----- The middle (your island and the mainland): its heights, for far off and the map -----
  const kinds = { s: "sand", g: "grass", p: "path", d: "soil", k: "stone", f: "floor", w: "snow" };
  const homeHeight = function (i, j) {
    const cx = Math.floor(i / CHUNK);
    const cz = Math.floor(j / CHUNK);
    const d = home.get(cx + "," + cz);
    if (!d) return null;
    const n = (j - cz * CHUNK) * CHUNK + (i - cx * CHUNK);
    let t = typeof d.tiles === "string" ? d.tiles[n] : ".";
    if (personal && (t === "." || t === "s")) t = "g"; // (your land: your island on the land, no sea round it)
    const k = kinds[t];
    if (!k) return { h: SEA_FLOOR, t: "." };
    const lv = typeof d.heights === "string" ? Number(d.heights[n]) || 0 : 0;
    return { h: groundHeight[k] + lv * LEVEL, t };
  };

  return {
    seed: s,
    span,
    bounds: box.slice(), // (in pieces: the first ones in, the first ones past)
    big,
    km: isle && isle.bounds ? Math.round(((isle.bounds[2] - isle.bounds[0]) * CHUNK) / 100) / 10 + " × " + Math.round(((isle.bounds[3] - isle.bounds[1]) * CHUNK) / 100) / 10 : km || WORLD_KM,
    inside,
    isHome,
    // A piece: { data } (the middle: as made by hand; the open land: smooth)
    chunk(cx, cz) {
      if (isHome(cx, cz)) return { data: home.get(cx + "," + cz) };
      const p = open(cx, cz);
      return { data: { v: 2, smooth: 1, tiles: p.tiles, objects: p.objects } };
    },
    corners: (cx, cz) => open(cx, cz).corners,
    // (your land: was this water (".") or beach ("s") made by the land itself before your island was
    // reshaped, here (tiles)? Then a piece saved since can take the land as it is now: adopt)
    wasMade: personal && !isle
      ? function (x, z, t) {
          const r = Math.hypot(x - 16, z - 16);
          const h = islandBefore.shapeAt(x, z);
          // (as it was made: its pond's and river's banks grass, not beach)
          const bank = islandBefore.wetAt(x, z) < 7 && islandBefore.inlandAt(x, z) > 6;
          return (h < 0.08 ? "." : h < 0.6 && r >= 34 && !bank ? "s" : null) === t;
        }
      : null,
    biome: (cx, cz) => open(cx, cz).biome,
    // (where a path is laid with stone paving: the preview's benchmark garden)
    paved: bench ? gardenPaved : null,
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
      if (isle) return { h, t: isle.kindAt(i, j, h), b: isle.biomeAt(i, j) };
      return { h, t: bench ? benchKind(i, j, h, 0) : kindOf(i, j, h, 0, false, true), b: biomeOf(i, j, h) };
    },
    // (for tests: how many pieces worked out and kept)
    kept: () => cache.size,
  };
}

// ----- The nature preview (docs/SUNRISE_NATURE_ART.md, section 17): 128 ×
// 128 tiles laid out by hand, the same for everyone; you can change it to try
// things out, but nothing there is saved
export function makeBenchLand() {
  return Object.assign(makeLand(20270207, null, 0.25, { bench: true }), { bench: true }); // (256 tiles: the place in the middle 128, wooded hills round it, and the far-off land past them)
}

// ----- Your own land (the two-layer world): 2 × 2 km (128 × 128 pieces),
// yours to change as you like. Your island in the middle (made by world.js,
// steps and all, as it always was), and round it, joined on, a land worked
// out from your world's seed like the big world's: your island in a valley
// between two mountain ranges, hills, more ranges, a river, lakes, rocks,
// and the sea round the edge. Only the pieces you change are saved. The big
// world (makeLand with big) is somewhere else: you travel there and back.
//   makePersonalLand(homePieces, seed, old)  old: the mainland as it was
//   made before (so pieces saved then can be fitted onto the new land)
export const LAND_KM = 2; // (only for working out the land's shape: the island is far smaller)
export const LAND_PIECES = 8; // (your island: 8 × 8 pieces, 128 × 128 m; it can grow to 16 × 16 later)
// saved: the world's saved pieces. A world made when your land was bigger
// keeps everything: its edges grow to take in every piece saved out there
// isle: an island from the island maker (js/world/island.js: planIsland), for a world made with it
// (its settings.isle) or the new island preview; without it, the island as it's been made till now
export function makePersonalLand(homePieces, seed, old, saved, isle) {
  const land = makeLand(seed || 1, homePieces, LAND_KM, { personal: true, isle: isle || null });
  const box = [-3, -3, 5, 5]; // (pieces -3 … 4: tiles -48 … 80, your house in the middle)
  for (const c of saved || []) {
    if (!c || !Number.isInteger(c.cx) || !Number.isInteger(c.cz) || (c.cz === 16 && c.cx >= 16 && c.cx <= 19)) continue; // (rooms: inside, not land)
    box[0] = Math.min(box[0], c.cx);
    box[1] = Math.min(box[1], c.cz);
    box[2] = Math.max(box[2], c.cx + 1);
    box[3] = Math.max(box[3], c.cz + 1);
  }
  land.bounds = box;
  land.inside = (cx, cz) => cx >= box[0] && cx < box[2] && cz >= box[1] && cz < box[3];
  land.km = ((box[2] - box[0]) * CHUNK) / 1000;
  land.far = false; // (an island: all of it is shown near you, no far-off land needed)
  const before = old || new Map();
  const key = (o) => o.a + "," + o.x + "," + o.z;
  // Your island on the land (no sea round it): where its sea and beach are as
  // they were first made, grass; the dock (no water for it) put away. What
  // you changed stays as it is
  const onLand = function (made, data) {
    if (!made || typeof made.tiles !== "string") made = { tiles: "", objects: [] };
    let tiles = "";
    let changed = false;
    for (let n = 0; n < CHUNK * CHUNK; n++) {
      const t = data.tiles[n];
      // (its old sea and beach as first made: grass; and any water at all: your island has no water but its pond)
      const fill = t === "." || (t === made.tiles[n] && t === "s");
      tiles += fill ? "g" : t;
      changed = changed || fill;
    }
    const dock = (o) => o.a === "sunrise.dock" && (made.objects || []).some((m) => m.a === o.a && m.x === o.x && m.z === o.z);
    const objects = Array.isArray(data.objects) ? data.objects.filter((o) => !dock(o)) : data.objects;
    return changed || objects !== data.objects ? Object.assign({}, data, { tiles, objects }) : data;
  };
  // A smooth piece saved before your island was reshaped: the water and the beach the land made
  // then (the old island's big pond, its river, its coast; or the 2 km land's lagoon round your
  // island) become the land as it is now; water or sand you painted yourself stays
  const reshaped = function (cx, cz, data) {
    const fresh = land.chunk(cx, cz).data;
    let tiles = "";
    let changed = false;
    for (let n = 0; n < CHUNK * CHUNK; n++) {
      const t = data.tiles[n];
      const now = fresh.tiles[n];
      let take = t;
      // (water: wherever the land is dry now (no water on your island but its pond and the sea); beach: the land's own old beach)
      if (t === "." && now !== ".") take = now;
      else if (t === "s" && now !== t && land.wasMade(cx * CHUNK + (n % CHUNK) + 0.5, cz * CHUNK + Math.floor(n / CHUNK) + 0.5, t)) take = now;
      tiles += take;
      changed = changed || take !== t;
    }
    return changed ? Object.assign({}, data, { tiles }) : data;
  };
  return Object.assign(land, {
    personal: true,
    // (your land: every path you paint is laid with natural stone paving, like your house's square's
    // paths (My Land redesign, the brief's section 7), so you can make gardens like the benchmark's
    // yourself; for an earth look, paint Soil)
    paved: () => true,
    // A piece saved before this land (steps, on the sea or the old mainland):
    // what you changed kept, the rest the new land's (and the new land's heights)
    isle: isle || null,
    adopt(cx, cz, data) {
      // (an island from the island maker: nothing saved before it to fit on; only your house's square's old sea)
      if (isle) return data && data.isle !== 2 && !data.smooth && typeof data.tiles === "string" && data.tiles.length === CHUNK * CHUNK && land.isHome(cx, cz) ? onLand(homePieces.get(cx + "," + cz), data) : data; // (saved since: as it is, your own water too)
      if (data && data.isle === 2) return data; // (saved since your island was reshaped: as it is)
      // (saved before your island was reshaped: its old water and beach the new land)
      if (data && data.smooth && data.isle !== 2 && typeof data.tiles === "string" && data.tiles.length === CHUNK * CHUNK) return reshaped(cx, cz, data);
      if (data && data.smooth) return data;
      if (!data || data.smooth || typeof data.tiles !== "string" || data.tiles.length !== CHUNK * CHUNK) return data;
      if (land.isHome(cx, cz)) return onLand(homePieces.get(cx + "," + cz), data);
      const was = before.get(cx + "," + cz);
      const fresh = land.chunk(cx, cz).data;
      let tiles = "";
      for (let n = 0; n < CHUNK * CHUNK; n++) {
        const t = data.tiles[n];
        tiles += t === (was && typeof was.tiles === "string" ? was.tiles[n] : ".") || (t === "." && fresh.tiles[n] !== ".") ? fresh.tiles[n] : t;
      }
      const made = new Set(((was && was.objects) || []).map(key));
      const yours = (Array.isArray(data.objects) ? data.objects : []).filter((o) => !made.has(key(o)));
      return { v: 2, smooth: 1, tiles, objects: yours.concat(fresh.objects) };
    },
  });
}

// ----- The far-off land: one light mesh, a piece of land (16 tiles) a square,
// out to the edge of the fog; the pieces near you have a hole in it (they're
// drawn properly). Worked out again when you've gone a long way.
const farColours = {
  ".": new THREE.Color(0xd9c59a),
  s: new THREE.Color(0xf2d9a6),
  p: new THREE.Color(0xdcd5dc),
  k: new THREE.Color(0x8f877f),
  w: new THREE.Color(0xf4f7fb),
  d: new THREE.Color(0x9c6b45),
};
const farRock = new THREE.Color(0x6e665f); // (steep mountain sides: bare rock)
export const biomeTints = {
  f: new THREE.Color(0x3f8f55), // (forest: deep green)
  d: new THREE.Color(0xc9c36a), // (dry: golden)
  c: new THREE.Color(0x79b39a), // (cold: blue-green)
  a: new THREE.Color(0x8fa88a), // (high up: grey-green)
};
export function makeFarLand(land, options) {
  const o = options || {};
  const step = o.step || CHUNK; // (tiles a square: 16, or 8 for finer hills)
  const per = CHUNK / step; // (squares a piece)
  const cells = Math.round((o.cells || 64) / (2 * per)) * 2 * per; // (squares each way)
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
  const looks = [];
  // Centre it on a piece (heights worked out again); half: the scene's offset
  function centre(cx, cz, half) {
    middle = [cx, cz];
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const k = b * n + a;
        const look = (looks[k] = land.look(cx * CHUNK + (a - cells / 2) * step, cz * CHUNK + (b - cells / 2) * step));
        positions[k * 3] = (a - cells / 2) * step;
        positions[k * 3 + 1] = look.h - 0.12;
        positions[k * 3 + 2] = (b - cells / 2) * step;
      }
    for (let b = 0; b < n; b++)
      for (let a = 0; a < n; a++) {
        const k = b * n + a;
        const look = looks[k];
        if (look.t === "g") c.copy(grass).lerp(biomeTints[look.b] || grass, look.b === "m" ? 0 : 0.7).offsetHSL(0.01, 0.16, -0.12); // (the same deeper green as up close)
        else c.copy(farColours[look.t] || farColours.s);
        // (steep mountain sides: rock showing through, as up close)
        const h = look.h;
        const sx = Math.abs(looks[b * n + Math.min(n - 1, a + 1)].h - h) + Math.abs(looks[b * n + Math.max(0, a - 1)].h - h);
        const sz = Math.abs(looks[Math.min(n - 1, b + 1) * n + a].h - h) + Math.abs(looks[Math.max(0, b - 1) * n + a].h - h);
        const steep = (sx + sz) / (4 * step);
        if (h > 0.08 && steep > 0.25 && look.t !== "w") c.lerp(farRock, Math.min(0.9, (steep - 0.25) * 2.5));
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
    const index = [];
    for (let b = 0; b < cells; b++)
      for (let a = 0; a < cells; a++) {
        const pa = middle[0] + Math.floor((a - cells / 2) / per);
        const pb = middle[1] + Math.floor((b - cells / 2) / per);
        if (loaded(pa, pb) || !land.inside(pa, pb)) continue;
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
    reach: (cells / 2) * step, // (tiles from the middle to the edge)
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
