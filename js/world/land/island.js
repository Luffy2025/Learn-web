// My Land's island maker (docs/SUNRISE_MY_LAND_GENERATION_RULES.md): a new
// island for each person, worked out from their world's seed, in the order
// the rules give: the land and its coast, the hills, the places kept free
// (your house's square, open clearings to build on, paths to them and to the
// beach), the pond, then the woods, trees, bushes and flowers, each where it
// belongs. Then it's checked (section 12): an island that fails is made again
// from the next seed, a few times, and if none passes, a known good one.
//   const plan = planIsland(seed, "meadow", 1)
//   plan.heightAt(x, z)        the ground's height (tiles; your house's square is 0 … 32)
//   plan.kindAt(x, z, h)       its tile letter (. water, s sand, p path, k rock, g grass)
//   plan.biomeAt(x, z)         f woods, m meadow, o kept free (clearings and paths)
//   plan.objectsIn(cx, cz)     what grows in a piece (16 × 16 tiles), the piece's own numbers
//   plan.report                the checks (checkIsland) and the island's numbers
//   islandLayer(plan, name)    a picture of one of its maps (for the island report)
// Only + − × ÷, sqrt and floor go into where things are (no sin, cos or pow, which can
// differ a tiny bit from browser to browser): the same seed makes the same island everywhere.
// A new version of a template never changes an island made with an older one: keep the
// old maker in MAKERS and add the new one beside it.

// ----- The rules' numbers, in one place (section 2; change them here, nowhere else) -----
import { randomFrom, noiseFrom, mix } from "../util/random.js";
import { makeLanternCove1 } from "./lantern-cove.js";

export const ISLAND_RULES = {
  version: 1, // (the newest maker's version: a world made with it keeps it, settings.isle)
  template: "meadow",
  templates: {
    meadow: {
      name: "Gentle meadow",
      versions: [1],
      map: 128, // (metres each way: 1 tile is 1 m, your house's square in the middle)
      seaMargin: 7, // (sea at least this wide all round the map's edge)
      land: [0.6, 0.75], // (above the water: a share of the whole map)
      landAim: [0.63, 0.71], // (what each seed aims for, inside that)
      buildable: 0.5, // (at least: level, dry, clear land, of the land; not your house's square)
      minPatch: 36, // (square metres: a patch smaller than this doesn't count as room to build)
      woods: [0.2, 0.3], // (of the land)
      woodsAim: [0.23, 0.28],
      steep: 0.1, // (at most, of the land)
      steepDeg: 20, // (steeper than this: steep land)
      buildDeg: 5, // (this or gentler: level enough to build on)
      walkDeg: 20, // (the paths and the ways to everything: this or gentler)
      homePlot: 16, // (metres: level room at least this big round your house; its square is 32)
      clearings: { count: 2, extra: 1, size: 12 }, // (at least two open clearings of 12 × 12 m, sometimes three)
      path: 2, // (metres wide: rules say 1.5 to 2.5)
      relief: [4, 10], // (metres from the low inland ground to the top of the highest hill)
      hills: { count: [2, 3], main: [5.5, 8.5], small: [2.5, 4.5] },
      pond: { r: [2.4, 3.4], bank: 8, edge: 1.6 },
      // (trees: how far apart their trunks are, deep in a wood and at its edge (metres); how big
      // (1 is about 3 m tall: mature trees 4.5 to 6 m, younger ones at a wood's edge 3.5 to 4.5 m))
      trees: { deep: [3.6, 4.4], edge: [4.6, 5.8], sizeDeep: [1.5, 2.0], sizeEdge: [1.15, 1.45], sizeLone: [1.7, 2.1], lone: [3, 5] },
      flowers: { patches: [6, 9], per: [4, 7] },
      retries: 4, // (an island that fails its checks: made again from the next seed, this many times)
      fallbackSeed: 20270317, // (and then this one, checked to pass)
    },
    // (Lantern Cove: the product owner's starter island, laid out by hand from their brief and overhead
    // (docs/design/lantern-cove/README.md; land/lantern-cove.js). Section 01: the coast, the heights, the places kept)
    lantern: {
      name: "Lantern Cove",
      versions: [1],
      map: 192, // (bigger than the meadow's 128: the product owner's choice, so the overhead's proportions fit)
      seaMargin: 7,
      land: [0.62, 0.66],
      landAim: [0.63, 0.65],
      buildable: 0.5,
      minPatch: 36,
      woods: [0.2, 0.3],
      woodsAim: 0.23,
      steep: 0.1,
      steepDeg: 20,
      buildDeg: 5,
      walkDeg: 20,
      retries: 0, // (laid out by hand: the same island whatever the seed)
      fallbackSeed: 1,
      // (always made from its own seed, whatever seed it's asked for: the island the product owner approved, section by
      // section. Before 21 December 2026 its woodland check always failed, so every seed fell back to this one; with the
      // check passing, a preview's own seed would have moved the trees' small random nudges)
      fixedSeed: 1,
    },
  },
};

const SEA_FLOOR = -2.2;
const WATER_LINE = -0.03; // (as in terrain.js: under this, water)
const GRASS = 0.45; // (your house's square's grass)
const MIDDLE = 16; // (your house's square's middle, tiles)
const SQUARE = 16; // (half its size: tiles 0 … 32)
const POND_LEVEL = 0.35; // (a pond's banks come down to this, then the water)

// (sixteen directions, written out: no sin or cos)
const DIRS = [
  [1, 0], [0.92388, 0.382683], [0.707107, 0.707107], [0.382683, 0.92388], [0, 1], [-0.382683, 0.92388], [-0.707107, 0.707107], [-0.92388, 0.382683],
  [-1, 0], [-0.92388, -0.382683], [-0.707107, -0.707107], [-0.382683, -0.92388], [0, -1], [0.382683, -0.92388], [0.707107, -0.707107], [0.92388, -0.382683],
];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const between = (range, t) => range[0] + (range[1] - range[0]) * t;
const round2 = (v) => Math.round(v * 100) / 100;

// ----- The gentle meadow island, version 1 -----
function makeMeadow1(seed, T) {
  const noise = noiseFrom(seed);
  const rand = randomFrom(mix(seed, 101));
  const G = T.map; // (tiles each way)
  const X0 = MIDDLE - G / 2; // (the map: tiles X0 … X0 + G, each way)
  const at = (i, j) => (j - X0) * G + (i - X0); // (a tile's place in the maps)
  const onMap = (i, j) => i >= X0 && j >= X0 && i < X0 + G && j < X0 + G;
  const squareGap = (x, z) => Math.max(Math.abs(x - MIDDLE), Math.abs(z - MIDDLE)) - SQUARE; // (how far outside your house's square; inside: under 0)
  const tanBuild = Math.tan((T.buildDeg * Math.PI) / 180);
  const tanSteep = Math.tan((T.steepDeg * Math.PI) / 180);
  const tanWalk = Math.tan((T.walkDeg * Math.PI) / 180);

  // ----- 2. The land and its coast: a rounded, uneven island (two or three gentle lobes, coves and
  // headlands), its coast far enough out that the land is the share of the map it aims for -----
  const lobe = [rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1];
  const coastShape = function (ux, uz) {
    const c2 = ux * ux - uz * uz;
    const s2 = 2 * ux * uz;
    const c3 = ux * ux * ux - 3 * ux * uz * uz;
    const s3 = 3 * ux * ux * uz - uz * uz * uz;
    return 1 + 0.08 * (lobe[0] * c2 + lobe[1] * s2) + 0.06 * (lobe[2] * c3 + lobe[3] * s3) + noise(ux * 2.1 + 9.1, uz * 2.1 - 4.3, 1, 3, 211) * 0.2;
  };
  // (never past the sea round the map's edge: a soft limit, so the coast curves, not a straight edge)
  const softMin = (a, b, k) => (a + b - Math.sqrt((a - b) * (a - b) + k * k)) / 2;
  const edgeRoom = (ux, uz) => G / 2 / Math.max(Math.abs(ux), Math.abs(uz), 0.0001) - T.seaMargin;
  let R0 = 50;
  const inlandAt = function (x, z) {
    const dx = x - MIDDLE;
    const dz = z - MIDDLE;
    const r = Math.sqrt(dx * dx + dz * dz);
    const ux = dx / (r + 1);
    const uz = dz / (r + 1);
    const n = Math.sqrt(ux * ux + uz * uz) || 1;
    return softMin(R0 * coastShape(ux, uz), edgeRoom(ux / n, uz / n), 8) - r;
  };
  {
    // (how big: the land's share of the map, found by halving)
    const aim = between(T.landAim, rand());
    const cells = [];
    for (let j = X0; j < X0 + G; j += 2)
      for (let i = X0; i < X0 + G; i += 2) {
        const dx = i + 1 - MIDDLE;
        const dz = j + 1 - MIDDLE;
        const r = Math.sqrt(dx * dx + dz * dz);
        const ux = dx / (r + 1);
        const uz = dz / (r + 1);
        const n = Math.sqrt(ux * ux + uz * uz) || 1;
        cells.push([r, coastShape(ux, uz), edgeRoom(ux / n, uz / n)]);
      }
    let lo = 30;
    let hi = 75;
    for (let k = 0; k < 18; k++) {
      R0 = (lo + hi) / 2;
      let land = 0;
      for (const [r, shape, room] of cells) if (softMin(R0 * shape, room, 8) - r > 0.4) land++;
      if (land / cells.length < aim) lo = R0;
      else hi = R0;
    }
    R0 = (lo + hi) / 2;
  }

  // ----- Hills: two or three broad ones, the main one 5.5 to 8.5 m high; gentle sides, away from
  // your house and the coast. The rest: an open meadow, rising and falling a little -----
  const hills = [];
  {
    const count = Math.round(between(T.hills.count, rand()));
    for (let n = 0; n < count; n++) {
      let H = between(n === 0 ? T.hills.main : T.hills.small, rand());
      for (let tries = 0; tries < 80; tries++) {
        if (tries === 40) H *= 0.8;
        const rad = Math.max(12, H * 4.1); // (its sides: about 20 degrees at the steepest)
        const x = X0 + rand() * G;
        const z = X0 + rand() * G;
        if (inlandAt(x, z) < rad * 0.35 + 7 || squareGap(x, z) < rad * 0.55 + 4) continue;
        if (hills.some((h) => Math.sqrt((h.x - x) ** 2 + (h.z - z) ** 2) < (h.rad + rad) * 0.6)) continue;
        hills.push({ x, z, H, rad, shift: 300 + n * 37 });
        break;
      }
    }
  }
  const hillAt = function (x, z) {
    let h = 0;
    for (const hill of hills) {
      const d = Math.sqrt((x - hill.x) * (x - hill.x) + (z - hill.z) * (z - hill.z)) + noise(x, z, 16, 2, hill.shift) * hill.rad * 0.25;
      const t = d / hill.rad;
      if (t < 1) h += hill.H * (1 - t * t) * (1 - t * t);
    }
    return h;
  };
  // (before the places kept free and the pond: the lie of the land)
  const rawAt = (x, z) => GRASS + 0.1 + noise(x, z, 52, 2, 31) * 0.55 + hillAt(x, z) * ease(3, 14, inlandAt(x, z));

  // ----- 3. Kept free: your house's square, two or three clearings to build on, and the ways there -----
  const clearings = [];
  const CR = T.clearings.size / 2 + 2; // (each one's level ground: a circle round its 12 × 12 m, and some)
  {
    const want = T.clearings.count + (rand() < 0.5 ? T.clearings.extra : 0);
    const spots = [];
    for (let z = X0 + 6; z < X0 + G - 6; z += 3)
      for (let x = X0 + 6; x < X0 + G - 6; x += 3) {
        if (inlandAt(x, z) < CR + 7 || squareGap(x, z) < CR + 5) continue;
        let lo = Infinity;
        let hi = -Infinity;
        let sum = 0;
        for (const [ux, uz] of [[0, 0], ...DIRS.filter((d, k) => k % 2 === 0)]) {
          const h = rawAt(x + ux * CR, z + uz * CR);
          lo = Math.min(lo, h);
          hi = Math.max(hi, h);
          sum += h;
        }
        if (hi - lo > 1.4) continue;
        spots.push({ x, z, level: sum / 9, score: hi - lo + rand() * 0.8 });
      }
    spots.sort((a, b) => a.score - b.score);
    for (const s of spots) {
      if (clearings.length >= want) break;
      if (clearings.some((c) => Math.sqrt((c.x - s.x) ** 2 + (c.z - s.z) ** 2) < CR * 2 + 10)) continue;
      clearings.push({ x: s.x, z: s.z, r: CR, level: s.level });
    }
  }
  const levelAt = function (x, z) {
    let h = rawAt(x, z);
    for (const c of clearings) {
      const d = Math.sqrt((x - c.x) * (x - c.x) + (z - c.z) * (z - c.z));
      if (d < c.r + 5) h += (c.level - h) * ease(c.r + 5, c.r, d);
    }
    // (round your house's square (level with its grass): the land meets it flush)
    const out = squareGap(x, z);
    if (out < 10) h += (GRASS - h) * ease(10, 0, out);
    // (the beach: the land comes down gently to the sea)
    const inland = inlandAt(x, z);
    const shore = 0.1 + inland * 0.08; // (gentle enough to build on, 4.6 degrees)
    return shore + (h - shore) * ease(2.5, 8, inland);
  };

  // The paths (2 m wide, curving gently): from your house's square to each clearing, and to the beach
  const paths = [];
  // (they start at your house's square's ways out: the paths at its east and west edges (the
  // nearest to where they're going), so every path joins up with your house's own)
  const GATES = [[-0.5, 16], [32.5, 16]];
  const startAt = function (x, z) {
    let best = GATES[0];
    for (const g of GATES) if ((g[0] - x) ** 2 + (g[1] - z) ** 2 < (best[0] - x) ** 2 + (best[1] - z) ** 2) best = g;
    return best;
  };
  // (a curve from a to b, bent sideways by `bend` of its length; the gentlest of a few tried)
  const curve = function (a, b, bends) {
    let best = null;
    for (const bend of bends) {
      const len = Math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2);
      const mx = (a[0] + b[0]) / 2 - ((b[1] - a[1]) / len) * bend * len;
      const mz = (a[1] + b[1]) / 2 + ((b[0] - a[0]) / len) * bend * len;
      const pts = [];
      const steps = Math.max(2, Math.ceil(len / 0.5));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        pts.push([(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * mz + t * t * b[1]]);
      }
      let worst = 0;
      for (let s = 1; s < pts.length; s++) worst = Math.max(worst, Math.abs(levelAt(pts[s][0], pts[s][1]) - levelAt(pts[s - 1][0], pts[s - 1][1])) / 0.5);
      const score = worst + Math.abs(bend) * 0.1;
      if (!best || score < best.score) best = { pts, score, worst };
    }
    return best;
  };
  // (from your house's square to `end`: if the way would cross the square, round its corner first)
  const route = function (end, bent) {
    const gate = startAt(end[0], end[1]);
    // (the gentlest curve that keeps clear of the square, if there is one)
    const clear = (c) => !c.pts.some(([x, z]) => squareGap(x, z) < 0);
    const tries = bent.map((b) => curve(gate, end, [b])).filter(clear).sort((x, y) => x.score - y.score);
    if (tries.length) return tries[0];
    const corner = [gate[0] < MIDDLE ? -3 : 35, end[1] < MIDDLE ? -3 : 35];
    const first = curve(gate, corner, [0]);
    const rest = curve(corner, end, bent);
    return { pts: first.pts.concat(rest.pts.slice(1)), worst: Math.max(first.worst, rest.worst), score: first.score + rest.score };
  };
  const bends = () => {
    const b = 0.12 + rand() * 0.12;
    return rand() < 0.5 ? [b, -b, b * 2, -b * 2, 0.04] : [-b, b, -b * 2, b * 2, -0.04];
  };
  for (const c of clearings) {
    const len = Math.sqrt((c.x - MIDDLE) ** 2 + (c.z - MIDDLE) ** 2);
    const end = [c.x - ((c.x - MIDDLE) / len) * (c.r - 2), c.z - ((c.z - MIDDLE) / len) * (c.r - 2)];
    paths.push({ to: "clearing", ...route(end, bends()) });
  }
  // (to the beach: towards open sea, not over a hill, away from the other paths)
  let beach = null;
  {
    let best = -Infinity;
    for (const [ux, uz] of DIRS) {
      let hi = 0;
      let end = null;
      for (let r = SQUARE + 1; r < G; r += 1) {
        const x = MIDDLE + ux * r;
        const z = MIDDLE + uz * r;
        if (!onMap(Math.floor(x), Math.floor(z))) break;
        hi = Math.max(hi, rawAt(x, z) - GRASS);
        if (inlandAt(x, z) < 3.5) {
          end = [x, z];
          break;
        }
      }
      if (!end) continue;
      let apart = 1;
      for (const c of clearings) {
        const d = Math.sqrt((c.x - MIDDLE) ** 2 + (c.z - MIDDLE) ** 2);
        apart = Math.min(apart, 1 - (ux * (c.x - MIDDLE) + uz * (c.z - MIDDLE)) / d);
      }
      const score = apart * 2 - hi * 0.6 + rand() * 0.3;
      if (score > best) {
        best = score;
        beach = end;
      }
    }
    if (beach) paths.push({ to: "beach", ...route(beach, bends()) });
  }
  // (the paths on the map: which tiles, and how far each tile is from the nearest path)
  const pathTile = new Uint8Array(G * G);
  const pathGap = new Float32Array(G * G).fill(99);
  const markPath = function (pts) {
    for (const [px, pz] of pts) {
      if (squareGap(px, pz) < 0) continue;
      for (let j = Math.floor(pz) - 6; j <= Math.floor(pz) + 6; j++)
        for (let i = Math.floor(px) - 6; i <= Math.floor(px) + 6; i++) {
          if (!onMap(i, j) || squareGap(i + 0.5, j + 0.5) < 0) continue;
          const d = Math.sqrt((i + 0.5 - px) ** 2 + (j + 0.5 - pz) ** 2);
          const n = at(i, j);
          if (d < pathGap[n]) pathGap[n] = d;
          if (d < T.path / 2) pathTile[n] = 1;
        }
    }
  };
  for (const p of paths) markPath(p.pts);

  // ----- 4. The pond (one): on low, gentle ground, away from your house, the clearings and the paths;
  // gently sloping grassy banks, deeper in the middle; a little waterfall only where a hill comes down to it -----
  let pond = null;
  {
    const r = between(T.pond.r, rand());
    const reach = r + T.pond.bank;
    let best = Infinity;
    for (let z = X0 + 4; z < X0 + G - 4; z += 2)
      for (let x = X0 + 4; x < X0 + G - 4; x += 2) {
        if (inlandAt(x, z) < reach + 6 || squareGap(x, z) < reach + 2) continue;
        if (clearings.some((c) => Math.sqrt((c.x - x) ** 2 + (c.z - z) ** 2) < c.r + 4 + reach)) continue;
        if (pathGap[at(x, z)] < r + 3.5) continue;
        const h = rawAt(x, z);
        if (h > GRASS + 1.0) continue;
        let near = 0;
        for (const [ux, uz] of DIRS) near = Math.max(near, rawAt(x + ux * (r + 4), z + uz * (r + 4)) - h);
        const score = h + rand() * 0.6 - (near > 0.8 ? 0.4 : 0);
        if (score < best) {
          best = score;
          pond = { x, z, r, bank: T.pond.bank, edge: T.pond.edge };
        }
      }
  }
  const wetAt = (x, z) => (pond ? Math.sqrt((x - pond.x) ** 2 + (z - pond.z) ** 2) - pond.r - noise(x, z, 6, 2, 53) * 1.0 : 99);
  const heightAt = function (x, z) {
    const inland = inlandAt(x, z);
    if (inland < 0) return Math.max(SEA_FLOOR, 0.1 + inland * 0.22); // (the sea, shelving down)
    let h = levelAt(x, z);
    if (pond) {
      const wet = wetAt(x, z);
      if (wet < pond.bank) h += (POND_LEVEL - h) * ease(pond.bank, pond.edge, wet);
      if (wet < pond.edge) h += (-0.8 - h) * ease(pond.edge, -0.5, wet);
    }
    return h;
  };
  // (a way to the pond: a short path from the nearest path, or your house's square, to its bank)
  if (pond) {
    let from = startAt(pond.x, pond.z);
    let d0 = Math.sqrt((from[0] - pond.x) ** 2 + (from[1] - pond.z) ** 2);
    for (const p of paths)
      for (const q of p.pts) {
        const d = Math.sqrt((q[0] - pond.x) ** 2 + (q[1] - pond.z) ** 2);
        if (d < d0) [from, d0] = [q, d];
      }
    const k = (pond.r + 3) / d0;
    const end = [pond.x + (from[0] - pond.x) * k, pond.z + (from[1] - pond.z) * k];
    if (d0 > pond.r + 4) {
      let spur = { to: "pond", ...curve(from, end, [0.08, -0.08, 0]) };
      if (spur.pts.some(([x, z]) => squareGap(x, z) < 0)) spur = { to: "pond", ...route(end, [0.08, -0.08, 0]) };
      paths.push(spur);
      markPath(spur.pts);
    }
  }

  // ----- 5. The maps: heights (at the tiles' corners), slope, how far from water, the ground -----
  const C = G + 1;
  const corner = new Float32Array(C * C);
  for (let b = 0; b <= G; b++) for (let a = 0; a <= G; a++) corner[b * C + a] = heightAt(X0 + a, X0 + b);
  const tileH = new Float32Array(G * G);
  const slope = new Float32Array(G * G);
  const inland = new Float32Array(G * G);
  const wet = new Float32Array(G * G);
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      const c00 = corner[j * C + i];
      const c10 = corner[j * C + i + 1];
      const c01 = corner[(j + 1) * C + i];
      const c11 = corner[(j + 1) * C + i + 1];
      const gx = (c10 - c00 + c11 - c01) / 2;
      const gz = (c01 - c00 + c11 - c10) / 2;
      tileH[j * G + i] = (c00 + c10 + c01 + c11) / 4;
      slope[j * G + i] = Math.sqrt(gx * gx + gz * gz);
      inland[j * G + i] = inlandAt(X0 + i + 0.5, X0 + j + 0.5);
      wet[j * G + i] = wetAt(X0 + i + 0.5, X0 + j + 0.5);
    }
  const sandEdge = (x, z) => 4 + noise(x, z, 9, 2, 71) * 3; // (the beach: 2.5 to 5.5 m wide, uneven)
  const kindAt = function (x, z, h) {
    if (h < WATER_LINE) return ".";
    const i = Math.floor(x);
    const j = Math.floor(z);
    if (onMap(i, j) && pathTile[at(i, j)]) return "p";
    const n = onMap(i, j) ? at(i, j) : -1;
    const land = n >= 0 ? inland[n] : inlandAt(x, z);
    if (land < sandEdge(x, z) && h < 0.9 && wetAt(x, z) > 6) return "s";
    if (n >= 0 && slope[n] > 0.9) return "k"; // (only the very steepest: bare rock)
    return "g";
  };
  const kind = new Uint8Array(G * G); // (char codes)
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) kind[j * G + i] = kindAt(X0 + i + 0.5, X0 + j + 0.5, tileH[j * G + i]).charCodeAt(0);
  const isLand = (n) => kind[n] !== 46; // (not ".")

  // ----- 6–7. The woods: pockets of woodland (a share of the land, 23 to 28 %), on hillsides and
  // away from your house; never on the places kept free, the beach or the pond's banks -----
  const reserved = new Uint8Array(G * G); // (1: kept free for building and getting about)
  const woods = new Uint8Array(G * G);
  let landTiles = 0;
  {
    const score = new Float32Array(G * G).fill(-Infinity);
    const free = [];
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const n = j * G + i;
        if (!isLand(n)) continue;
        landTiles++;
        const x = X0 + i + 0.5;
        const z = X0 + j + 0.5;
        const inClearing = clearings.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 1) ** 2);
        if (squareGap(x, z) < 1 || inClearing || pathTile[n]) reserved[n] = 1;
        if (squareGap(x, z) < 5 || clearings.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 3) ** 2) || pathGap[n] < 2.5) continue;
        if (inland[n] < 8 || wet[n] < 3 || slope[n] > 0.6) continue;
        score[n] = noise(x, z, 30, 3, 171) + 0.1 * ease(22, 48, Math.sqrt((x - MIDDLE) ** 2 + (z - MIDDLE) ** 2)) + 0.05 * Math.min(1, hillAt(x, z) / 3);
        free.push(n);
      }
    const want = Math.round(between(T.woodsAim, rand()) * landTiles);
    free.sort((a, b) => score[b] - score[a]);
    for (let k = 0; k < Math.min(want, free.length); k++) woods[free[k]] = 1;
    // (no scraps: little bits of wood under 30 m² become meadow)
    const seen = new Uint8Array(G * G);
    for (let n0 = 0; n0 < G * G; n0++) {
      if (!woods[n0] || seen[n0]) continue;
      const group = [n0];
      seen[n0] = 1;
      for (let q = 0; q < group.length; q++) {
        const n = group[q];
        const i = n % G;
        const j = (n - i) / G;
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
          if (a < 0 || b < 0 || a >= G || b >= G) continue;
          const m = b * G + a;
          if (woods[m] && !seen[m]) {
            seen[m] = 1;
            group.push(m);
          }
        }
      }
      if (group.length < 30) for (const n of group) woods[n] = 0;
    }
  }
  // (how deep in a wood: tiles from its edge, up to 6)
  const depth = new Uint8Array(G * G);
  for (let n = 0; n < G * G; n++) depth[n] = woods[n] ? 6 : 0;
  for (let pass = 0; pass < 6; pass++)
    for (let j = 0; j < G; j++)
      for (let i = 0; i < G; i++) {
        const n = j * G + i;
        if (!woods[n]) continue;
        let d = depth[n];
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) d = Math.min(d, a < 0 || b < 0 || a >= G || b >= G ? 0 : depth[b * G + a] + 1);
        depth[n] = d;
      }

  // ----- 8–9. Trees, then the smaller things, each with room of its own (a grid to look up what's near) -----
  const things = [];
  const CELL = 4;
  const grid = new Map();
  const cellOf = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
  const nearest = function (x, z, room, only) {
    let best = Infinity;
    const r = Math.ceil(room / CELL);
    const ci = Math.floor(x / CELL);
    const cj = Math.floor(z / CELL);
    for (let a = ci - r; a <= ci + r; a++)
      for (let b = cj - r; b <= cj + r; b++)
        for (const o of grid.get(a * 4096 + b) || []) {
          if (only && !only(o)) continue;
          const d = Math.sqrt((o.x - x) ** 2 + (o.z - z) ** 2) - o.room;
          if (d < best) best = d;
        }
    return best;
  };
  const put = function (a, x, z, w, room, trunk) {
    const o = { a, x: round2(x), z: round2(z), r: round2(rand() * 6.28), w: round2(w), room, trunk: trunk || 0 };
    things.push(o);
    const k = cellOf(x, z);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(o);
    return o;
  };
  const tileOf = (x, z) => (onMap(Math.floor(x), Math.floor(z)) ? at(Math.floor(x), Math.floor(z)) : -1);
  const isTree = (o) => o.trunk > 0;
  const pick = (list) => list[Math.floor(rand() * list.length)];
  // (the pond's things first: they belong exactly there)
  if (pond) {
    const edgeOut = function (ux, uz, high) {
      for (let r = 1; r < pond.r + 10; r += 0.25) {
        const x = pond.x + ux * r;
        const z = pond.z + uz * r;
        if (heightAt(x, z) >= high) return [x, z, r];
      }
      return null;
    };
    // (the waterfall: where the ground behind the bank rises most, if it rises enough)
    let fall = -1;
    let rise = 0.8;
    for (let k = 0; k < 16; k++) {
      const [ux, uz] = DIRS[k];
      const b = edgeOut(ux, uz, 0.2);
      if (!b) continue;
      const up = heightAt(pond.x + ux * (b[2] + 3), pond.z + uz * (b[2] + 3)) - POND_LEVEL;
      if (up > rise && pathGap[tileOf(b[0], b[1])] > 3) {
        rise = up;
        fall = k;
      }
    }
    if (fall >= 0) {
      const [ux, uz] = DIRS[fall];
      const b = edgeOut(ux, uz, -0.1);
      if (b) {
        const o = put("nature.waterfall", b[0], b[1], 1.1, 2.8, 0);
        o.r = round2(((fall * 22.5 + 270) % 360) * (Math.PI / 180)); // (facing the pond's middle)
        for (const [dk, w] of [[-1, 0.9], [1, 0.75]]) {
          const [vx, vz] = DIRS[(fall + dk + 16) % 16];
          const s = edgeOut(vx, vz, 0.1);
          if (s) put("nature.rock@" + (w > 0.8 ? "boulder_round" : "mossy"), s[0], s[1], w, 0.6, 0);
        }
      }
    }
    // (rounded rocks here and there round the edge; reeds in clumps in the shallows; lily pads out on the water)
    for (let n = 0; n < 3; n++) {
      const k = (fall + 4 + n * 4 + Math.floor(rand() * 2)) % 16;
      const s = edgeOut(DIRS[k][0], DIRS[k][1], 0.15);
      if (s && nearest(s[0], s[1], 2) > 0.6 && pathGap[tileOf(s[0], s[1])] > 1.5) put(rand() < 0.5 ? "nature.rock@boulder_round" : "nature.rock@mossy", s[0], s[1], 0.5 + rand() * 0.35, 0.5, 0);
    }
    for (const k0 of [2, 7, 12]) {
      for (let n = 0; n < 4; n++) {
        const k = (fall < 0 ? k0 : fall + k0) % 16;
        const s = edgeOut(DIRS[k][0], DIRS[k][1], -0.3 + rand() * 0.35);
        if (!s) continue;
        const x = s[0] + (rand() - 0.5) * 0.9;
        const z = s[1] + (rand() - 0.5) * 0.9;
        if (nearest(x, z, 1) > 0.2) put("nature.reeds", x, z, 0.8 + rand() * 0.4, 0.3, 0);
      }
    }
    for (let n = 0, lilies = 0; n < 120 && lilies < 7; n++) {
      const [ux, uz] = DIRS[Math.floor(rand() * 16)];
      const d = 0.8 + rand() * pond.r;
      const x = pond.x + ux * d + (rand() - 0.5);
      const z = pond.z + uz * d + (rand() - 0.5);
      const h = heightAt(x, z);
      if (h < -0.74 || h > -0.2 || nearest(x, z, 2, (o) => o.a === "nature.lily") < 1.2) continue;
      put("nature.lily", x, z, 0.8 + rand() * 0.4, 0.4, 0);
      lilies++;
    }
    // (a willow leaning over the water, on the bank away from the paths)
    for (let n = 0; n < 16; n++) {
      const k = (fall + 6 + n * 5) % 16;
      const [ux, uz] = DIRS[(k + 16) % 16];
      const s = edgeOut(ux, uz, POND_LEVEL - 0.02);
      if (!s) continue;
      const x = s[0] + ux * 1.6;
      const z = s[1] + uz * 1.6;
      const t = tileOf(x, z);
      if (t < 0 || reserved[t] || pathGap[t] < 3 || nearest(x, z, 4) < 1.5) continue;
      put("nature.tree@willow", x, z, 1.5 + rand() * 0.2, 1.2, 0.24 * 1.6);
      break;
    }
  }
  // (trees in the woods: close together and big deep inside, further apart, smaller and younger at the edge)
  const woodTiles = [];
  for (let n = 0; n < G * G; n++) if (woods[n]) woodTiles.push(n);
  for (let k = woodTiles.length - 1; k > 0; k--) {
    const q = Math.floor(rand() * (k + 1));
    [woodTiles[k], woodTiles[q]] = [woodTiles[q], woodTiles[k]];
  }
  const deepKinds = ["nature.tree@broadleaf", "nature.tree@broadleaf_tall", "nature.tree@oak", "nature.tree@garden_oval", "nature.tree@broadleaf"];
  const edgeKinds = ["nature.tree@birch", "nature.tree@garden_round", "nature.tree@birch", "nature.tree@garden_oval", "nature.tree@garden_round", "nature.tree@birch", "nature.tree@maple"]; // (a red maple now and then, not often)
  for (const n of woodTiles) {
    const i = n % G;
    const j = (n - i) / G;
    const x = X0 + i + 0.2 + rand() * 0.6;
    const z = X0 + j + 0.2 + rand() * 0.6;
    const deep = depth[n] >= 4;
    const gap = between(deep ? T.trees.deep : T.trees.edge, rand());
    if (nearest(x, z, gap + 2, isTree) < gap - 1.2) continue; // (room: trunks this far apart; their crowns may touch)
    const w = between(deep ? T.trees.sizeDeep : T.trees.sizeEdge, rand());
    const a = deep && rand() < 0.1 ? "nature.pine" : pick(deep ? deepKinds : edgeKinds);
    put(a, x, z, w, 1.2, 0.26 * w);
  }
  // (a few lone trees out in the meadows: big and spreading, framing the views)
  {
    const want = Math.round(between(T.trees.lone, rand()));
    for (let tries = 0, made = 0; tries < 400 && made < want; tries++) {
      const x = X0 + 4 + rand() * (G - 8);
      const z = X0 + 4 + rand() * (G - 8);
      const t = tileOf(x, z);
      if (t < 0 || !isLand(t) || woods[t] || reserved[t] || pathGap[t] < 3.5 || inland[t] < 9 || wet[t] < 5 || slope[t] > 0.35) continue;
      if (squareGap(x, z) < 4 || clearings.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 3) ** 2)) continue;
      if (nearest(x, z, 14, isTree) < 11) continue;
      const w = between(T.trees.sizeLone, rand());
      // (green, broad trees; at most one in flower, now and then: an accent, not random colours)
      put(made === 1 && rand() < 0.5 ? "nature.tree@blossom" : pick(["nature.tree@oak", "nature.tree@garden_spread", "nature.tree@garden_round", "nature.tree@broadleaf"]), x, z, w, 1.2, 0.26 * w);
      made++;
    }
  }
  // (the woods' edge: bushes and ferns; the woods' floor: ferns, mushrooms, now and then a stump or a fallen log)
  for (const n of woodTiles) {
    const i = n % G;
    const j = (n - i) / G;
    const x = X0 + i + rand();
    const z = X0 + j + rand();
    const roll = rand();
    if (depth[n] <= 1) {
      if (roll < 0.22 && nearest(x, z, 3) > 1.0) put(rand() < 0.65 ? "nature.bush" : "nature.fern", x, z, 0.85 + rand() * 0.35, 0.7, 0);
    } else if (roll < 0.06 && nearest(x, z, 3) > 0.8) {
      const r2 = rand();
      put(r2 < 0.55 ? "nature.fern" : r2 < 0.75 ? "nature.mushrooms" : r2 < 0.88 ? "nature.stump" : "nature.log", x, z, 0.85 + rand() * 0.3, 0.8, 0);
    }
  }
  // (just outside the woods: a few bushes where the wood meets the meadow)
  for (let j = 1; j < G - 1; j++)
    for (let i = 1; i < G - 1; i++) {
      const n = j * G + i;
      if (woods[n] || reserved[n] || !isLand(n) || pathGap[n] < 2 || inland[n] < 7) continue;
      if (!(woods[n + 1] || woods[n - 1] || woods[n + G] || woods[n - G])) continue;
      if (rand() > 0.12) continue;
      const x = X0 + i + rand();
      const z = X0 + j + rand();
      if (nearest(x, z, 3) > 1.2) put("nature.bush", x, z, 0.8 + rand() * 0.3, 0.7, 0);
    }
  // (flowers: small patches of one kind each, apart, in the meadows and by the woods)
  {
    const want = Math.round(between(T.flowers.patches, rand()));
    const centres = [];
    const kinds = ["daisy", "daisy", "tulip", "lavender", "tulip_yellow", "hydrangea"];
    for (let tries = 0; tries < 600 && centres.length < want; tries++) {
      const x = X0 + 4 + rand() * (G - 8);
      const z = X0 + 4 + rand() * (G - 8);
      const t = tileOf(x, z);
      if (t < 0 || !isLand(t) || woods[t] || reserved[t] || pathGap[t] < 2.2 || inland[t] < 7 || wet[t] < 3 || slope[t] > 0.3) continue;
      if (squareGap(x, z) < 2 || clearings.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < (c.r + 2) ** 2)) continue;
      if (centres.some((c) => (c[0] - x) ** 2 + (c[1] - z) ** 2 < 81)) continue;
      centres.push([x, z]);
      const sort = pick(kinds);
      const count = Math.round(between(T.flowers.per, rand()));
      for (let n = 0, k = 0; n < 30 && k < count; n++) {
        const fx = x + (rand() - 0.5) * 3.6;
        const fz = z + (rand() - 0.5) * 3.6;
        const ft = tileOf(fx, fz);
        if (ft < 0 || !isLand(ft) || reserved[ft] || pathGap[ft] < 1.6 || nearest(fx, fz, 1.5) < 0.25) continue;
        put("nature.flowers@" + sort, fx, fz, 0.85 + rand() * 0.3, 0.35, 0);
        k++;
      }
    }
  }
  // (stones: now and then on a hillside, a few on the beach)
  for (let tries = 0, made = 0; tries < 300 && made < 8; tries++) {
    const x = X0 + rand() * G;
    const z = X0 + rand() * G;
    const t = tileOf(x, z);
    if (t < 0 || !isLand(t) || reserved[t] || pathGap[t] < 2) continue;
    const hillside = slope[t] > 0.18 && !woods[t];
    const beachy = kind[t] === 115 && inland[t] > 1; // ("s")
    if (!(hillside || (beachy && rand() < 0.4))) continue;
    if (nearest(x, z, 4) < 2) continue;
    put(rand() < 0.5 ? "nature.rock@boulder_round" : beachy ? "nature.rock@pebbles" : "nature.rock@mossy", x, z, 0.5 + rand() * 0.5, 0.8, 0);
    made++;
  }

  // ----- Each piece's share -----
  const pieces = new Map();
  for (const o of things) {
    const cx = Math.floor(o.x / 16);
    const cz = Math.floor(o.z / 16);
    const key = cx + "," + cz;
    if (!pieces.has(key)) pieces.set(key, []);
    pieces.get(key).push({ a: o.a, x: round2(o.x - cx * 16), z: round2(o.z - cz * 16), r: o.r, w: o.w });
  }
  return {
    template: "meadow",
    version: 1,
    middle: MIDDLE,
    map: { x0: X0, size: G },
    heightAt,
    kindAt,
    inlandAt,
    // (f woods, m meadow, o kept free (a clearing, a path): open short grass, no wild flowers there)
    biomeAt: (x, z) => {
      const t = tileOf(x, z);
      return t < 0 ? "m" : woods[t] ? "f" : reserved[t] ? "o" : "m";
    },
    objectsIn: (cx, cz) => (pieces.get(cx + "," + cz) || []).map((o) => Object.assign({}, o)),
    // (for the checks and the island report)
    parts: { corner, tileH, slope, inland, wet, kind, reserved, woods, pathTile, pathGap, things, clearings, paths, pond, hills, tanBuild, tanSteep, tanWalk, landTiles },
  };
}

// The makers: template → version → maker. Keep every old one: a world made with it keeps its island
const MAKERS = { meadow: { 1: makeMeadow1 }, lantern: { 1: makeLanternCove1 } };

// ----- 11–12. The checks: is this island good to give someone? -----
const SPAWN = { x: 16, z: 20 }; // (in front of your house, in its square)
const OWNED = /^nature\./; // (an island only grows nature: nothing from the shop, nothing anyone has to own)
export function checkIsland(plan, rules) {
  const T = rules || ISLAND_RULES.templates[plan.template];
  const { corner, tileH, slope, kind, reserved, woods, things, clearings, paths, pond, hills, tanBuild, tanSteep, tanWalk, landTiles } = plan.parts;
  const G = plan.map.size;
  const X0 = plan.map.x0;
  const C = G + 1;
  const at = (i, j) => (j - X0) * G + (i - X0);
  const inSquare = (i, j) => i >= 0 && j >= 0 && i < 32 && j < 32;
  const checks = [];
  const add = (id, label, ok, value, want) => checks.push({ id, label, ok: Boolean(ok), value, want });
  // (tiles a trunk, a rock or a log stands on: not free to build on or walk through)
  const blocked = new Uint8Array(G * G);
  for (const o of things) {
    if (!/^nature\.(tree|pine|rock|log|stump|waterfall)/.test(o.a)) continue;
    const room = o.trunk > 0 ? o.trunk + 0.3 : /waterfall/.test(o.a) ? 1.1 : 0.4 * o.w;
    for (let j = Math.floor(o.z - room); j <= Math.floor(o.z + room); j++)
      for (let i = Math.floor(o.x - room); i <= Math.floor(o.x + room); i++) {
        if (i < X0 || j < X0 || i >= X0 + G || j >= X0 + G) continue;
        if ((i + 0.5 - o.x) ** 2 + (j + 0.5 - o.z) ** 2 < (room + 0.5) ** 2) blocked[at(i, j)] = 1;
      }
  }
  const water = (n) => kind[n] === 46;
  // Land: a share of the map
  const land = landTiles / (G * G);
  add("land", "Land above the water", land >= T.land[0] && land <= T.land[1], land, T.land);
  // Room to build: level, dry, clear, not a path or your house's square, in patches big enough
  const can = new Uint8Array(G * G);
  for (let j = 0; j < G; j++)
    for (let i = 0; i < G; i++) {
      const n = j * G + i;
      if (water(n) || blocked[n] || slope[n] > tanBuild || kind[n] === 112 || inSquare(X0 + i, X0 + j)) continue; // ("p")
      can[n] = 1;
    }
  const groups = (mask) => {
    const id = new Int32Array(G * G).fill(-1);
    const sizes = [];
    for (let n0 = 0; n0 < G * G; n0++) {
      if (!mask[n0] || id[n0] >= 0) continue;
      const g = sizes.length;
      const list = [n0];
      id[n0] = g;
      for (let q = 0; q < list.length; q++) {
        const n = list[q];
        const i = n % G;
        const j = (n - i) / G;
        for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
          if (a < 0 || b < 0 || a >= G || b >= G) continue;
          const m = b * G + a;
          if (mask[m] && id[m] < 0) {
            id[m] = g;
            list.push(m);
          }
        }
      }
      sizes.push(list.length);
    }
    return { id, sizes };
  };
  const built = groups(can);
  let buildable = 0;
  for (const s of built.sizes) if (s >= T.minPatch) buildable += s;
  const usable = buildable / Math.max(1, landTiles);
  add("buildable", "Level, clear land to build on", usable >= T.buildable, usable, [T.buildable, 1]);
  // The clearings: a 12 × 12 m square in each, level, dry, clear
  const flat = (cx, cz, size) => {
    let lo = Infinity;
    let hi = -Infinity;
    let clear = true;
    for (let j = Math.floor(cz - size / 2); j < Math.floor(cz - size / 2) + size; j++)
      for (let i = Math.floor(cx - size / 2); i < Math.floor(cx - size / 2) + size; i++) {
        const n = at(i, j);
        if (n < 0 || n >= G * G || water(n) || blocked[n]) clear = false;
        else {
          lo = Math.min(lo, tileH[n]);
          hi = Math.max(hi, tileH[n]);
        }
      }
    return { clear, rise: hi - lo };
  };
  const size = T.clearings.size;
  const goodClearings = clearings.filter((c) => {
    const f = flat(c.x, c.z, size);
    return f.clear && f.rise <= size * tanBuild;
  }).length;
  add("clearings", "Open clearings of " + size + " × " + size + " m", goodClearings >= T.clearings.count, goodClearings, [T.clearings.count, T.clearings.count + T.clearings.extra]);
  // Your house's plot: level and clear round the middle of its square
  const home = flat(16, 16, T.homePlot);
  add("home", "Your house's plot (" + T.homePlot + " × " + T.homePlot + " m)", home.clear && home.rise < 0.05, home.rise, [0, 0.05]);
  // Where you start: dry, level, nothing in the way
  const sp = at(Math.floor(SPAWN.x), Math.floor(SPAWN.z));
  add("spawn", "Where you start: dry, level, clear", !water(sp) && !blocked[sp] && slope[sp] < tanBuild, slope[sp], [0, tanBuild]);
  // Woods and steep land: shares of the land
  let woodsN = 0;
  let steepN = 0;
  for (let n = 0; n < G * G; n++) {
    if (water(n)) continue;
    if (woods[n]) woodsN++;
    if (slope[n] > tanSteep) steepN++;
  }
  add("woods", "Woodland", woodsN / landTiles >= T.woods[0] && woodsN / landTiles <= T.woods[1], woodsN / landTiles, T.woods);
  add("steep", "Steep land", steepN / landTiles <= T.steep, steepN / landTiles, [0, T.steep]);
  // Hills: from the low inland ground to the top of the highest
  const inner = [];
  for (let n = 0; n < G * G; n++) if (!water(n) && plan.parts.inland[n] > 8) inner.push(tileH[n]);
  inner.sort((a, b) => a - b);
  const relief = inner.length ? inner[inner.length - 1] - inner[Math.floor(inner.length * 0.1)] : 0;
  add("relief", "Hills (low ground to the highest top)", relief >= T.relief[0] && relief <= T.relief[1], relief, T.relief);
  // Getting about: from where you start, on foot, over gentle ground, round trunks and rocks
  const reach = new Uint8Array(G * G);
  const list = [sp];
  reach[sp] = 1;
  for (let q = 0; q < list.length; q++) {
    const n = list[q];
    const i = n % G;
    const j = (n - i) / G;
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) {
      if (a < 0 || b < 0 || a >= G || b >= G) continue;
      const m = b * G + a;
      if (reach[m] || water(m) || blocked[m] || Math.abs(tileH[m] - tileH[n]) > tanWalk) continue;
      reach[m] = 1;
      list.push(m);
    }
  }
  const reachable = (x, z, r) => {
    for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++) if (i >= X0 && j >= X0 && i < X0 + G && j < X0 + G && reach[at(i, j)]) return true;
    return false;
  };
  const places = clearings.map((c) => reachable(c.x, c.z, 2));
  const beachPath = paths.find((p) => p.to === "beach");
  const shore = beachPath ? reachable(beachPath.pts[beachPath.pts.length - 1][0], beachPath.pts[beachPath.pts.length - 1][1], 2) : false;
  const pondOk = pond ? reachable(pond.x, pond.z, pond.r + 3.5) : true;
  let open = 0;
  let walkable = 0;
  for (let n = 0; n < G * G; n++) {
    if (water(n) || blocked[n]) continue;
    walkable++;
    if (reach[n]) open++;
  }
  add("access", "You can walk to the clearings, the beach and the pond", places.every(Boolean) && shore && pondOk && open / walkable > 0.9, open / walkable, [0.9, 1]);
  // Paths: gentle
  const steepest = paths.reduce((m, p) => Math.max(m, p.worst || 0), 0);
  add("paths", "Paths gentle enough to walk", steepest <= tanWalk, steepest, [0, tanWalk]);
  // Water: one sea all round, at most one pond, no puddles, nothing over the map's edge
  const wetGroups = groups(kind.map((k) => (k === 46 ? 1 : 0)));
  const edgeGroup = new Set();
  for (let k = 0; k < G; k++) for (const n of [k, (G - 1) * G + k, k * G, k * G + G - 1]) if (water(n)) edgeGroup.add(wetGroups.id[n]);
  const inlandWater = wetGroups.sizes.filter((s, g) => !edgeGroup.has(g));
  const pondSize = pond ? Math.PI * pond.r * pond.r : 0;
  add("water", "One sea, " + (pond ? "one pond" : "no pond") + ", no puddles", edgeGroup.size === 1 && inlandWater.length === (pond ? 1 : 0) && (!pond || (inlandWater[0] > pondSize * 0.4 && inlandWater[0] < pondSize * 3.5)), inlandWater.length, [pond ? 1 : 0, pond ? 1 : 0]);
  let rim = true;
  for (let k = 0; k < G; k++) for (const n of [k, (G - 1) * G + k, k * G, k * G + G - 1]) if (!water(n)) rim = false;
  add("edges", "Sea all round the map's edge", rim, rim ? 1 : 0, [1, 1]);
  // What grows: on dry land (but pond plants), not on the places kept free, trunks apart
  let wrong = 0;
  let close = 0;
  const trees = things.filter((o) => o.trunk > 0);
  for (const o of things) {
    const n = at(Math.floor(o.x), Math.floor(o.z));
    const h = plan.heightAt(o.x, o.z);
    const pondPlant = /^nature\.(lily|reeds|waterfall)/.test(o.a) || /rock/.test(o.a);
    if ((!pondPlant && h < 0) || (o.trunk > 0 && reserved[n]) || (o.a !== "nature.lily" && o.a !== "nature.reeds" && /^nature\.(tree|pine|rock|bush)/.test(o.a) && plan.parts.pathTile[n])) wrong++;
  }
  for (let a = 0; a < trees.length; a++) for (let b = a + 1; b < trees.length; b++) if (Math.sqrt((trees[a].x - trees[b].x) ** 2 + (trees[a].z - trees[b].z) ** 2) < trees[a].trunk + trees[b].trunk + 0.4) close++;
  add("plants", "Plants where they belong, trunks apart", wrong === 0 && close === 0, wrong + close, [0, 0]);
  add("owned", "Nothing from the shop given away", things.every((o) => OWNED.test(o.a)), things.filter((o) => !OWNED.test(o.a)).length, [0, 0]);
  // The same seed: the same island
  const again = MAKERS[plan.template][plan.version](plan.made, T);
  const same = fingerprint(again) === fingerprint(plan);
  add("same", "The same seed makes the same island", same, same ? 1 : 0, [1, 1]);
  const count = (re) => things.filter((o) => re.test(o.a)).length;
  return {
    ok: checks.every((c) => c.ok),
    checks,
    numbers: {
      land,
      buildable: usable,
      woods: woodsN / landTiles,
      steep: steepN / landTiles,
      relief,
      clearings: clearings.length,
      hills: hills.length,
      pond: pond ? Math.round(pond.r * 2 * 10) / 10 : 0,
      paths: paths.length,
      trees: count(/^nature\.(tree|pine)/),
      bushes: count(/^nature\.bush/),
      flowers: count(/^nature\.flowers/),
      rocks: count(/^nature\.rock/),
      other: count(/^nature\.(fern|mushrooms|stump|log|reeds|lily|waterfall)/),
    },
  };
}
// (a number standing for the whole island: its heights and its things)
export function fingerprint(plan) {
  let h = 2166136261;
  const add = (v) => (h = Math.imul(h ^ (v | 0), 16777619));
  const c = plan.parts.corner;
  for (let n = 0; n < c.length; n += 7) add(Math.round(c[n] * 1000));
  for (const o of plan.parts.things) {
    for (const ch of o.a) add(ch.charCodeAt(0));
    add(Math.round(o.x * 100));
    add(Math.round(o.z * 100));
    add(Math.round(o.w * 100));
  }
  return h >>> 0;
}

// ----- An island for a seed: checked; made again from the next seed if it fails, a few times;
// then the known good one (and the failure kept, to look into) -----
const plans = new Map(); // (made once: the same seed, the same island)
export function planIsland(seed, template, version) {
  const name = MAKERS[template] ? template : ISLAND_RULES.template;
  const v = MAKERS[name][version] ? version : ISLAND_RULES.version;
  const T = ISLAND_RULES.templates[name];
  if (T.fixedSeed !== undefined) seed = T.fixedSeed; // (a preset island: always its own)
  const key = name + ":" + v + ":" + (seed >>> 0);
  if (plans.has(key)) return plans.get(key);
  const make = MAKERS[name][v];
  let first = null;
  let plan = null;
  for (let attempt = 0; attempt <= T.retries && !plan; attempt++) {
    const made = attempt ? mix(seed, 7000 + attempt) : seed >>> 0;
    const p = Object.assign(make(made, T), { made, attempt });
    p.report = p.check ? p.check() : checkIsland(p, T); // (a template with checks of its own: Lantern Cove's)
    if (p.report.ok) plan = p;
    else first = first || p;
  }
  if (!plan) {
    plan = Object.assign(make(T.fallbackSeed, T), { made: T.fallbackSeed, attempt: -1, fallback: true });
    plan.report = plan.check ? plan.check() : checkIsland(plan, T);
    plan.failed = first && first.report;
    if (typeof console !== "undefined") console.warn("Island maker: seed " + (seed >>> 0) + " failed its checks; the known good island instead", first && first.report.checks.filter((c) => !c.ok));
  }
  plan.seed = seed >>> 0;
  if (plans.size > 8) plans.delete(plans.keys().next().value);
  plans.set(key, plan);
  return plan;
}

// ----- The island report's maps: a picture (size × size, RGBA) of one layer -----
export const ISLAND_LAYERS = [
  ["ground", "Ground"],
  ["height", "Height"],
  ["slope", "Slope"],
  ["water", "Water"],
  ["woods", "Woods"],
  ["plants", "Plants"],
  ["kept", "Kept free"],
];
export function islandLayer(plan, layer) {
  const { tileH, slope, kind, reserved, woods, wet, things, clearings, tanBuild, tanSteep } = plan.parts;
  const G = plan.map.size;
  const X0 = plan.map.x0;
  const px = new Uint8ClampedArray(G * G * 4);
  const ground = { 46: [100, 142, 145], 115: [214, 196, 161], 112: [198, 185, 163], 107: [168, 162, 148], 103: [137, 155, 100] };
  let top = 1;
  for (let n = 0; n < G * G; n++) top = Math.max(top, tileH[n]);
  const plants = new Float32Array(G * G);
  for (const o of things) {
    const i = Math.floor(o.x) - X0;
    const j = Math.floor(o.z) - X0;
    if (i >= 0 && j >= 0 && i < G && j < G) plants[j * G + i] += o.trunk > 0 ? 3 : 1;
  }
  for (let n = 0; n < G * G; n++) {
    let c = ground[kind[n]] || ground[103];
    const sea = kind[n] === 46;
    if (layer === "height" && !sea) {
      const t = Math.max(0, tileH[n]) / top;
      c = [60 + t * 180, 90 + t * 150, 60 + t * 120];
    } else if (layer === "slope" && !sea) c = slope[n] > tanSteep ? [200, 80, 60] : slope[n] > tanBuild ? [230, 190, 90] : [130, 175, 110];
    else if (layer === "water") c = sea ? [70, 130, 170] : wet[n] < 8 ? [150, 190, 200] : [225, 220, 205];
    else if (layer === "woods" && !sea) c = woods[n] ? [61, 96, 69] : [205, 215, 170];
    else if (layer === "plants" && !sea) {
      const t = Math.min(1, plants[n] / 3);
      c = [225 - t * 160, 225 - t * 120, 200 - t * 150];
    } else if (layer === "kept" && !sea) {
      const i = (n % G) + X0;
      const j = Math.floor(n / G) + X0;
      const square = i >= 0 && j >= 0 && i < 32 && j < 32;
      c = square ? [230, 150, 120] : reserved[n] ? [240, 200, 110] : [215, 220, 200];
    }
    px.set([c[0], c[1], c[2], 255], n * 4);
  }
  if (layer === "kept")
    for (const cl of clearings)
      for (let j = Math.floor(cl.z - 6); j < Math.floor(cl.z - 6) + 12; j++)
        for (let i = Math.floor(cl.x - 6); i < Math.floor(cl.x - 6) + 12; i++) {
          const n = (j - X0) * G + (i - X0);
          if (n >= 0 && n < G * G) px.set([200, 120, 60, 255], n * 4);
        }
  return { size: G, pixels: px };
}
