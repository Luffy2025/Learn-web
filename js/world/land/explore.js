// The Explore world, laid out from the product owner's Sunrise World Map
// (docs/design/EXPLORE_WORLD_PRD.md, docs/design/images/explore-world-map.png):
// 4096 × 3072 m, north up, the Town Plaza in the middle (its fountain at tile
// 16, 16). Round it: Castle Kingdom on a high plateau (north), the Mountain
// Region and the Snowy Peaks (north-east), Event Island floating over the sea
// (north-west), the Forest with its giant tree (west), the River & Lake
// (centre-west), the Residential Village (east), the Flower Garden (south-east
// of the plaza), the Farm Fields (south-west), Beach & Harbor with the
// lighthouse (south), Luminous Isle in the south-east bay, the volcano islet
// (far south-east). Rivers from the castle's cliffs and the peaks through the
// lake to the sea; roads from the plaza to every region, bridges where they
// cross.
// Stage 1 (the paper map): the land, the roads and rivers, and the spots kept
// for every building at its size (docs/SIZES.md); the buildings come later.
// The layout (places, roads, rivers): land/explore-layout.js; the checks and the report's maps:
// land/explore-checks.js (their names exported from here too).
// Too big to work out all at once: heights and ground anywhere, at once; what
// grows, a piece (16 × 16 tiles) at a time, when it's asked for. The same for
// everyone: only + − × ÷, sqrt and floor go into where things are.
//   const world = makeExplore(seed)
//   world.heightAt(x, z), world.kindAt(x, z, h, steep), world.biomeAt(x, z)
//   world.objectsIn(cx, cz)    a piece's things, in its own numbers
//   world.bounds               in pieces: [first x, first z, past x, past z]
//   world.spots                the buildings' kept spots: { id, name, region, x, z, r, level, sky, water }
//   world.regions              the regions' names and middles, for the map
//   world.landmarks            the big buildings' blocks, for the stand-ins seen from far off
//   world.check()              the rules' checks (docs/SUNRISE_MY_LAND_GENERATION_RULES.md
//                              section 12) on a 4 m grid, and the report's maps
import { noiseFrom, randomFrom, mix } from "../util/random.js";
import { EXPLORE, MID, HW, HD, SEA_FLOOR, WATER_LINE, clamp01, ease, round2, P, DIRS, TOWN, CLOCK, CASTLE, WATCH, PEAKS, EVENT, NW_SEA, FOREST, LAKE, VILLAGE, GARDEN, FARM, ISLE, VOLCANO, BAY, ROADS, RIVERS, EXPLORE_REGIONS, lineIndex } from "./explore-layout.js";
import { checkExplore } from "./explore-checks.js";
// (the layout's and the checks' names, from here as before)
export { EXPLORE, EXPLORE_REGIONS } from "./explore-layout.js";
export { checkExplore, EXPLORE_LAYERS, exploreLayer } from "./explore-checks.js";

export function makeExplore(seed) {
  const s = (seed === undefined ? EXPLORE.seed : seed) >>> 0;
  const noise = noiseFrom(s);
  const dist = (a, x, z) => Math.sqrt((x - a[0]) ** 2 + (z - a[1]) ** 2);
  const rivers = RIVERS.map((r) => Object.assign({}, r));
  const riverNear = lineIndex(rivers, 3);

  // ----- How far inland (metres; under 0, the sea): the main land (a rounded block, uneven
  // coast), less the north-west sea (Event Island floats over it) and the south-east bay;
  // Luminous Isle and the volcano islet on their own -----
  const inlandAt = function (x, z) {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    const a = u / 0.9;
    const b = v / 0.86;
    const q = a * a * a * a + b * b * b * b;
    let main = (1 - Math.sqrt(Math.sqrt(q))) * 1350 + noise(x, z, 320, 3, 211) * 120;
    main = Math.min(main, dist(BAY.at, x, z) - BAY.r - noise(x, z, 90, 2, 215) * 40, dist(NW_SEA.at, x, z) - NW_SEA.r - noise(x, z, 110, 2, 219) * 60);
    const isle = ISLE.r - dist(ISLE.at, x, z) + noise(x, z, 40, 2, 217) * 25;
    const volcano = VOLCANO.r - dist(VOLCANO.at, x, z);
    return Math.max(main, isle, volcano);
  };
  // (the harbour: the beach road's end, down to the sea; the lighthouse on the shore east of it)
  const coastFrom = function (p, dz, keep) {
    let [x, z] = p;
    for (let k = 0; k < 800 && inlandAt(x, z) > keep; k++) z += dz;
    return [x, z];
  };
  const LIGHT = coastFrom(P(0.27, 0.7), 1, 16);
  const roads = ROADS.map((r) => Object.assign({}, r));
  const beachEnd = ROADS.find((r) => r.to === "beach").ctrl.slice(-1)[0];
  roads.push({ name: "harbour road", w: 3, to: "lighthouse", ctrl: [beachEnd, P(0.2, 0.765), [LIGHT[0] - 26, LIGHT[1] - 14], [LIGHT[0] - 12, LIGHT[1] - 4]] });
  const roadNear = lineIndex(roads, 2);

  // (a plateau: its top, with cliffs on most sides and a gentle slope towards `gentle`)
  const plateau = function (p, x, z, gentle) {
    const dx = x - p.at[0];
    const dz = z - p.at[1];
    const raw = Math.sqrt(dx * dx + dz * dz);
    if (raw > p.r + 350) return 0; // (far from it: no need for its noise)
    const d = raw + noise(x, z, 60, 2, 223) * 14;
    const facing = (dx * gentle[0] + dz * gentle[1]) / (Math.sqrt(dx * dx + dz * dz) || 1);
    const width = 12 + 300 * ease(0.25, 0.75, facing);
    return p.top * ease(p.r + width, p.r, d);
  };
  const toTownFromCastle = (() => {
    const dx = MID - CASTLE.at[0];
    const dz = MID - CASTLE.at[1];
    const l = Math.sqrt(dx * dx + dz * dz);
    return [dx / l, dz / l];
  })();
  // (a ridge for the mountains: sharp tops, smooth valleys, 0 … 1)
  const ridge = function (x, z) {
    let sum = 0;
    let w = 1;
    for (const [size, amp, shift] of [[420, 0.55, 73], [190, 0.3, 79], [90, 0.15, 83]]) {
      let n = 1 - Math.abs(noise(x, z, size, 1, shift)) * 2.6;
      n = n < 0 ? 0 : n * n;
      sum += n * amp * w;
      w = 0.6 + 0.4 * clamp01(n * 1.6);
    }
    return sum;
  };
  // (the Mountain Region's rocky hills and the Snowy Peaks behind them; a wide gentle valley along the mountain river)
  const valleyOf = (x, z) => {
    const r = riverNear(x, z);
    return r ? ease(24, 64, r.d) : 1; // (64 m: as far as the lines are looked for, so it never steps)
  };
  const hillsAt = (x, z) => {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.3, -0.4, v) * ease(0.15, 0.25, u) * ease(CASTLE.r * 0.9, CASTLE.r + 200, dist(CASTLE.at, x, z));
  };
  const peaksAt = (x, z) => {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.42, -0.56, v) * ease(0.44, 0.56, u);
  };
  const mountainsAt = (x, z) => Math.max(hillsAt(x, z), peaksAt(x, z));
  const forestAt = (x, z) => {
    const u = (x - MID) / HW;
    const v = (z - MID) / HD;
    return ease(-0.38, -0.48, u) * ease(0.16, 0.04, v) * ease(-0.72, -0.58, v) * ease(-0.98, -0.9, u) * ease(LAKE.r + 30, LAKE.r + 120, dist(LAKE.at, x, z));
  };
  const farmAt = (x, z) => {
    const dx = (x - FARM.at[0]) / FARM.rx;
    const dz = (z - FARM.at[1]) / FARM.rz;
    return ease(1.25, 0.95, Math.sqrt(dx * dx + dz * dz));
  };
  const levelTo = (h, c, r, blend, level, x, z) => {
    const d = dist(c, x, z);
    return d < r + blend ? h + (level - h) * ease(r + blend, r, d) : h;
  };

  // ----- The land's height, before the kept spots are levelled and the roads laid -----
  const heightBefore = function (x, z) {
    const inland = inlandAt(x, z);
    if (inland < 0) return Math.max(SEA_FLOOR, 0.1 + inland * 0.05); // (the sea, shelving gently)
    // (rolling meadows; rougher hills in the forest; level farm fields)
    const forest = forestAt(x, z);
    let h = 3 + noise(x, z, 260, 3, 31) * 7 * ease(40, 300, inland) + noise(x, z, 70, 2, 37) * (1.2 + 5 * forest);
    if (h < 1.6) h = 1.6 - (1.6 - h) * 0.2; // (hollows level out: meadows, not puddles)
    h += forest * 6 * (0.5 + noise(x, z, 140, 2, 41));
    const farm = farmAt(x, z);
    if (farm > 0) h += (FARM.level - h) * farm;
    // (the mountains, gentle along the river's valley)
    const hills = hillsAt(x, z);
    const peaks = peaksAt(x, z);
    if (hills > 0 || peaks > 0) {
      const valley = valleyOf(x, z);
      const rr = ridge(x, z);
      h += valley * (hills * hills * (14 + rr * 110) + peaks * peaks * (40 + rr * 260));
    }
    // (the castle's plateau, gentle towards the town)
    h += plateau(CASTLE, x, z, toTownFromCastle);
    // (the town, the village and the garden: level)
    h = levelTo(h, [MID, MID], TOWN.r, TOWN.blend, TOWN.level, x, z);
    h = levelTo(h, VILLAGE.at, VILLAGE.r, VILLAGE.blend, VILLAGE.level, x, z);
    h = levelTo(h, GARDEN.at, GARDEN.r, GARDEN.blend, GARDEN.level, x, z);
    // (the volcano islet: a cone, a crater on top)
    const vd = dist(VOLCANO.at, x, z);
    if (vd < VOLCANO.r) h = Math.max(h, vd > 12 ? VOLCANO.top * (1 - vd / VOLCANO.r) : VOLCANO.top * (1 - 12 / VOLCANO.r) - (12 - vd) * 0.7);
    // (the rivers and the lake: water at the sea's level, gently sloping banks)
    const river = riverNear(x, z);
    if (river) {
      const w = (river.line.w[0] + (river.line.w[1] - river.line.w[0]) * river.t) / 2;
      const bank = w + 28;
      if (river.d < bank) h += (1.3 - h) * ease(bank, w, river.d);
      if (river.d < w) h += (-1.1 - h) * ease(w, w * 0.3, river.d);
    }
    const ld = dist(LAKE.at, x, z) - LAKE.r - (dist(LAKE.at, x, z) < LAKE.r + LAKE.bank + 32 ? noise(x, z, 50, 2, 91) * 30 : 0);
    if (ld < LAKE.bank) h += (1.2 - h) * ease(LAKE.bank, 2, ld);
    if (ld < 2) h += (-1.6 - h) * ease(2, -30, ld);
    // (the lake's little island, for the gazebo)
    const li = dist(LAKE.isle, x, z);
    if (li < LAKE.isleR + 8) h = Math.max(h, 1.2 * ease(LAKE.isleR + 8, LAKE.isleR, li) - 1.6 * ease(LAKE.isleR, LAKE.isleR + 8, li));
    // (the beach: down gently to the sea)
    const shore = 0.1 + inland * 0.06;
    h = shore + (h - shore) * ease(4, 45, inland);
    return h;
  };

  // ----- The spots kept for the buildings (stage 1: their places and sizes, docs/SIZES.md;
  // the models come in later stages). r: how far round it is kept clear; level: levelled to its middle -----
  const spots = [];
  const spot = (id, name, region, at, r, level, sky) => spots.push({ id, name, region, x: round2(at[0]), z: round2(at[1]), r, level: level === true, sky: Boolean(sky), water: level === "water" });
  spot("clock", "Clock tower (12-18 m)", "town", CLOCK, 7, true);
  for (let k = 1; k < 16; k += 2) spot("stall" + k, "Market stall (2.5-3.5 m)", "town", [MID + DIRS[k][0] * 25, MID + DIRS[k][1] * 25], 2.5, true);
  spot("castle", "The castle (20-40 m)", "castle", CASTLE.spot, CASTLE.spotR, true);
  spot("castleFalls", "Waterfall off the castle's cliff (the cliff's height)", "castle", RIVERS[0].ctrl[0], 12, "water");
  spot("watchtower", "Watchtower (6-10 m)", "mountains", WATCH, 8, true);
  spot("frozenFalls", "Frozen waterfall (the cliff's height)", "peaks", RIVERS[1].ctrl[0], 12, "water");
  spot("event", "Event Island (floating, 40 m up)", "event", EVENT, 45, false, true);
  spot("treehouse", "Giant tree with its tree house (10-16 m)", "forest", FOREST.tree, 22, true);
  spot("lakeGazebo", "Gazebo on the lake's island (3-4.5 m)", "lake", LAKE.isle, 6, false);
  spot("green", "The village green (a well, benches)", "village", VILLAGE.at, 22, true);
  spot("gardenGazebo", "Garden gazebo (3-4.5 m)", "garden", GARDEN.at, 7, true);
  spot("barn", "Barn (6-9 m)", "farm", FARM.barn, 16, true);
  spot("windmill", "Windmill (8-14 m)", "farm", FARM.windmill, 9, true);
  spot("lighthouse", "Lighthouse (12-18 m)", "beach", LIGHT, 8, true);
  spot("isleArch", "Luminous Isle's arch and crystals", "isle", ISLE.at, 22, false);
  const LEVELS = spots.filter((p) => p.level && !p.sky).map((p) => ({ at: [p.x, p.z], r: p.r, blend: 18, level: heightBefore(p.x, p.z) }));
  for (const L of LEVELS) if (L.at[0] === CASTLE.spot[0] && L.at[1] === CASTLE.spot[1]) L.blend = 40;

  // ----- The land's height -----
  const heightAt = function (x, z) {
    let h = heightBefore(x, z);
    for (const L of LEVELS) h = levelTo(h, L.at, L.r, L.blend, L.level, x, z);
    // (the roads: bridges over the water, never under it)
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2 + 3) {
      const deck = 1.6 * ease(road.line.w / 2 + 3, road.line.w / 2 + 1, road.d);
      if (h < deck) h = deck;
    }
    return h;
  };

  // ----- What the ground is -----
  const sandWidth = (x, z) => {
    const u = (x - MID) / HW;
    const beach = ease(-0.2, -0.1, u) * ease(0.4, 0.3, u) * ease(0.6, 0.72, (z - MID) / HD); // (the beach: wide)
    return 6 + noise(x, z, 30, 2, 71) * 6 + beach * 110;
  };
  const kindAt = function (x, z, h, steep) {
    if (h < WATER_LINE) return ".";
    const r2 = (x - MID) ** 2 + (z - MID) ** 2;
    if (r2 < TOWN.plaza * TOWN.plaza) return "k"; // (the plaza: pale stone)
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2) {
      const river = riverNear(x, z);
      return river && river.d < (river.line.w[1] + 8) / 2 ? "k" : "p"; // (a bridge: stone)
    }
    const vd = dist(VOLCANO.at, x, z);
    if (vd < VOLCANO.r - 6) return vd < 12 ? "d" : "k";
    if (h > 88 && h > 118 + noise(x, z, 40, 2, 51) * 30) return "w"; // (snow)
    if ((steep || 0) > 1.3 || (h > 70 && (steep || 0) > 0.7)) return "k"; // (cliffs, bare rock)
    const field = fieldAt(x, z);
    if (field) return field;
    if (h < 4.5 && inlandAt(x, z) < sandWidth(x, z)) return "s";
    return "g";
  };
  // (the farm's fields: rows of wheat in rectangles, grass lanes between)
  const FIELD_W = 46;
  const FIELD_D = 30;
  const fieldOf = function (x, z) {
    if (farmAt(x, z) < 0.98) return null;
    const fx = x - (FARM.at[0] - FARM.rx * 0.7);
    const fz = z - (FARM.at[1] - FARM.rz * 0.6);
    if (fx < 0 || fz < 0) return null;
    const col = Math.floor(fx / (FIELD_W + 6));
    const row = Math.floor(fz / (FIELD_D + 6));
    if (col > 9 || row > 6) return null;
    return { col, row, pasture: (col + row * 3) % 4 === 3, x0: FARM.at[0] - FARM.rx * 0.7 + col * (FIELD_W + 6), z0: FARM.at[1] - FARM.rz * 0.6 + row * (FIELD_D + 6) };
  };
  const fieldAt = function (x, z) {
    const f = fieldOf(x, z);
    if (!f || f.pasture) return null; // (a pasture: grass, for the animals)
    const a = x - f.x0;
    const b = z - f.z0;
    if (a >= FIELD_W || b >= FIELD_D) return null;
    return Math.floor(b / 1.5) % 2 === 0 ? "d" : "g"; // (rows)
  };
  // (woods: the forest, and pockets of wood elsewhere)
  const POCKET = 0.18;
  const pocketAt = (x, z) => noise(x, z, 110, 3, 171) + forestAt(x, z) * 0.6 + mountainsAt(x, z) * 0.25;
  const settled = (x, z) =>
    (x - MID) ** 2 + (z - MID) ** 2 < TOWN.r * TOWN.r || dist(VILLAGE.at, x, z) < VILLAGE.r || dist(GARDEN.at, x, z) < GARDEN.r + 10 || farmAt(x, z) > 0.9;
  const biomeAt = function (x, z) {
    if (settled(x, z)) return "o";
    const road = roadNear(x, z);
    if (road && road.d < road.line.w / 2 + 2) return "o";
    if (forestAt(x, z) > 0.5 || pocketAt(x, z) > POCKET) return "f";
    if (mountainsAt(x, z) > 0.4) return "c";
    return "m";
  };

  // ----- The things put by hand (by the plan), with the models Sunrise has: the plaza, the
  // town's and the village's houses and lanterns, the garden's beds, arches and fence, the farm's
  // fences, animals and windmill, the harbour's dock and boat, bridges' railings, the giant tree,
  // the isle's arch, the volcano's rocks. Worked out once, kept by piece -----
  const placed = [];
  const put = (a, x, z, r, w) => placed.push({ a, x: round2(x), z: round2(z), r: round2(r || 0), w: round2(w || 1) });
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  // (the plaza: the fountain, benches, tulips; the flower arch at its south side (its lamp posts: stage 4, below))
  put("kit.fountain", MID, MID, 0, 1);
  for (const [sx, sz, turn] of [[1, 1, 3.93], [-1, 1, 2.36], [1, -1, 5.5], [-1, -1, 0.79]]) {
    put("kit.bench", MID + sx * 0.7071 * 8.5, MID + sz * 0.7071 * 8.5, turn, 1);
    put("kit.bed_tulips", MID + sx * 0.7071 * 5.5, MID + sz * 0.7071 * 5.5, turn, 1);
  }
  put("kit.arch_roses", MID, MID + TOWN.plaza - 1, 0, 1);
  // (houses along the town's streets and ring, and round the village's loop, facing them; lanterns along them)
  const houses = [];
  const TOWN_KINDS = ["village.townhouse", "village.bakery", "village.townhouse"]; // (two kinds: each kind is ~20 things to draw, and the plaza is where everyone arrives (docs/PERFORMANCE.md))
  const VILLAGE_KINDS = ["village.lilac_cottage", "village.lilac_house"]; // (stage 5: the picture's purple roofs, tools/blender/models/village_lilac.py)
  const keptClear = (x, z, r) => spots.some((p) => !p.sky && dist([p.x, p.z], x, z) < p.r + r);
  {
    const rnd = randomFrom(mix(s, 31));
    for (const road of roads) {
      const town = /^(ring|street)/.test(road.name);
      if (!town && road.name !== "village loop") continue;
      const pts = road.pts;
      for (let k = 2; k < pts.length - 1; k += 11) {
        const [x, z] = pts[k];
        const dx = pts[k + 1][0] - pts[k - 1][0];
        const dz = pts[k + 1][1] - pts[k - 1][1];
        const l = Math.sqrt(dx * dx + dz * dz) || 1;
        for (const side of [-1, 1]) {
          const hx = x - (dz / l) * 10 * side;
          const hz = z + (dx / l) * 10 * side;
          if (town) {
            const rr = Math.sqrt((hx - MID) ** 2 + (hz - MID) ** 2);
            if (rr < 50 || rr > TOWN.r - 8) continue;
          } else {
            const rr = dist(VILLAGE.at, hx, hz);
            if (rr < 32 || rr > VILLAGE.r - 8) continue;
          }
          const near = roadNear(hx, hz);
          if (near && near.d < 7) continue;
          if (keptClear(hx, hz, 6)) continue;
          if (houses.some((h) => (h.x - hx) ** 2 + (h.z - hz) ** 2 < 19 * 19)) continue;
          houses.push({ x: hx, z: hz, town });
          const kinds = town ? TOWN_KINDS : VILLAGE_KINDS;
          put(kinds[Math.floor(rnd() * kinds.length)], hx, hz, face(hx, hz, x, z), town ? 1 : 9.38);
          if (!town) {
            // (the Residential Village: a white picket fence along the front garden, a gap for the path; flower beds either side of it)
            const nx = (hx - x) / 10;
            const nz = (hz - z) / 10;
            const tx = dx / l;
            const tz = dz / l;
            for (let a = -6; a < 6; a++) {
              const c = a + 0.5;
              if (Math.abs(c) < 1.2) continue;
              const fx = x + nx * 3.6 + tx * c;
              const fz = z + nz * 3.6 + tz * c;
              const other = roadNear(fx, fz);
              if (other && other.line.name !== "village loop" && other.d < 3) continue;
              put("kit.fence", fx, fz, Math.atan2(-tz, tx), 1);
            }
            for (const sgn of [-1, 1]) put(sgn < 0 ? "nature.flowers@tulip" : "nature.flowers@lavender", x + nx * 5.2 + tx * 2.2 * sgn, z + nz * 5.2 + tz * 2.2 * sgn, Math.atan2(-tz, tx), 1.2); // (light flower patches: a planter bed is 2,000 to 4,300 triangles)
          }
        }
        if (k % 22 === 2) put("kit.lamp_post", x + (dz / l) * 2.6, z - (dx / l) * 2.6, 0, 1); // (a lamp post, drawn with all the others: a lantern is its own few things to draw)
      }
    }
  }
  // (the Flower Garden: beds in two rings, rose arches where the paths come in, a fence round it)
  {
    const BEDS = ["kit.bed_tulips", "kit.bed_lavender", "kit.bed_hydrangea", "kit.bed_sunflowers"];
    for (let k = 0; k < 16; k++) {
      if (k % 4 === 0) continue; // (the paths)
      for (const r of [18, 30]) put(BEDS[(k + r) % 4], GARDEN.at[0] + DIRS[k][0] * r, GARDEN.at[1] + DIRS[k][1] * r, face(0, 0, DIRS[k][0], DIRS[k][1]), 1);
    }
    for (const k of [0, 4, 8, 12]) put("kit.arch_roses", GARDEN.at[0] + DIRS[k][0] * 40, GARDEN.at[1] + DIRS[k][1] * 40, face(0, 0, DIRS[k][0], DIRS[k][1]), 1);
    const R = GARDEN.r - 4;
    const n = Math.floor((2 * 3.14159 * R) / 2);
    for (let k = 0; k < n; k++) {
      // (one post every 2 m round the circle; gaps where the paths come in)
      const along = (k / n) * 4; // (0 … 4: the quarter it's in, to keep the gates)
      const inQ = along - Math.floor(along);
      if (inQ < 0.02 || inQ > 0.98) continue;
      const q = Math.floor(along);
      const t = inQ * 2 - 1; // (-1 … 1 along the quarter)
      const sx = q === 0 || q === 3 ? 1 : -1;
      const sz = q < 2 ? 1 : -1;
      // (a quarter circle from the points' own maths: x = cos, z = sin, by a gentle polynomial)
      const a = ((t + 1) / 2) * 1.5708;
      const a2 = a * a;
      const cos = 1 - a2 / 2 + (a2 * a2) / 24 - (a2 * a2 * a2) / 720;
      const sin = a - (a * a2) / 6 + (a * a2 * a2) / 120 - (a * a2 * a2 * a2) / 5040;
      const [px, pz] = q % 2 === 0 ? [cos, sin] : [sin, cos];
      const x = GARDEN.at[0] + sx * px * R;
      const z = GARDEN.at[1] + sz * pz * R;
      put("kit.fence", x, z, face(x, z, GARDEN.at[0], GARDEN.at[1]) + 1.5708, 1);
    }
  }
  // (the Farm Fields (stage 5, tools/blender/models/farm.py): golden wheat in the fields, a scarecrow in every third one,
  // a vegetable patch by the barn; white fences round the pastures only (a fence round every field: about 10,000
  // pieces, too many to draw), cows and sheep in them; the windmill (10 m), hay bales and animals by the barn)
  {
    let wheat = 0;
    for (let col = 0; col < 10; col++)
      for (let row = 0; row < 7; row++) {
        const x0 = FARM.at[0] - FARM.rx * 0.7 + col * (FIELD_W + 6);
        const z0 = FARM.at[1] - FARM.rz * 0.6 + row * (FIELD_D + 6);
        const f = fieldOf(x0 + FIELD_W / 2, z0 + FIELD_D / 2);
        if (!f) continue;
        if (keptClear(x0 + FIELD_W / 2, z0 + FIELD_D / 2, 26)) continue;
        if (f.pasture) {
          for (let x = 0; x < FIELD_W; x++) {
            put("kit.fence", x0 + x + 0.5, z0 - 0.5, 0, 1);
            if (x < FIELD_W / 2 - 2 || x > FIELD_W / 2 + 1) put("kit.fence", x0 + x + 0.5, z0 + FIELD_D + 0.5, Math.PI, 1); // (a way in, south)
          }
          for (let z = 0; z < FIELD_D; z++) {
            put("kit.fence", x0 - 0.5, z0 + z + 0.5, Math.PI / 2, 1);
            put("kit.fence", x0 + FIELD_W + 0.5, z0 + z + 0.5, -Math.PI / 2, 1);
          }
          for (let k = 0; k < 5; k++) put(k % 2 ? "animal.cow" : "animal.sheep", x0 + 8 + k * 7, z0 + 8 + (k % 3) * 6, k * 1.3, 1);
          continue;
        }
        const veg = col === 9 && row === 1; // (the one by the barn)
        for (let a = 0; a < 7; a++) for (let c = 0; c < 5; c++) put(veg ? "kit.veg_patch" : "kit.wheat_patch", x0 + 5 + a * 6, z0 + 3 + c * 6, 0, 1);
        if (!veg && wheat++ % 3 === 0) put("kit.scarecrow", x0 + FIELD_W / 2 + 1, z0 + FIELD_D / 2 + 1, 0.4, 1);
      }
    put("sunrise.windmill", FARM.windmill[0], FARM.windmill[1], -0.6, 1); // (10 m: render/actors.js)
    for (const [a, dx, dz] of /** @type {[string, number, number][]} */ ([["animal.pig", 6, 4], ["animal.horse", -7, 6], ["animal.chick", 4, -5], ["animal.chick", 5, -4.2], ["animal.alpaca", -6, -6]])) put(a, FARM.barn[0] + dx * 3, FARM.barn[1] + dz * 3 + 30, dx, 1);
    for (let k = 0; k < 6; k++) put("kit.hay_bale", FARM.barn[0] + 12 + (k % 3) * 1.7, FARM.barn[1] - 6 + Math.floor(k / 3) * 1.5, 1.57, 1);
  }
  // (Beach & Harbor: the dock out into the sea at the beach road's end, a boat by it, lanterns)
  let harbour;
  {
    let [x, z] = beachEnd;
    for (let k = 0; k < 600 && heightAt(x, z) > 0.05; k++) z += 1;
    harbour = [x, z - 1];
    put("sunrise.dock", x, z - 1, 0, 6);
    put("sunrise.boat", x + 5, z + 8, 0.4, 1);
    for (let k = 0; k < 4; k++) put("kit.lamp_post", x - 6 + k * 4, z - 10, 0, 1);
    // (stage 5: a sailing boat moored off the dock, banners where the dock starts; along the beach, west of it,
    // groups of a pink umbrella, two sun loungers and a surfboard)
    put("kit.sailboat", x - 9, z + 16, 0.25, 1);
    // (the harbour kiosk, beside the dock's foot on dry land, its window to the road: inland from
    // the shore until the ground under its corners is level to 15 cm, so its stone foot neither floats nor sinks)
    let kz = z - 9;
    const corners = (cz) => [-1.7, 1.7].flatMap((dx) => [-1.7, 1.7].map((dz) => heightAt(x + 10 + dx, cz + dz)));
    const level = (cz) => Math.max(...corners(cz)) - Math.min(...corners(cz)) < 0.15 && Math.min(...corners(cz)) >= 0.3;
    while (!level(kz) && kz > z - 60) kz -= 1;
    put("kit.kiosk", x + 10, kz, Math.PI, 1);
    for (const sgn of [-1, 1]) put("landmark.banner", x + sgn * 3, z - 4, 0, 1);
    for (let k = 0; k < 7; k++) {
      const [bx, bz] = coastFrom([x - 24 - k * 26, z - 120], 1, 22);
      if (heightAt(bx, bz) < 0.3 || roadNear(bx, bz)?.d < 4) continue;
      put("kit.beach_umbrella", bx, bz, 0, 1);
      for (const sgn of [-1, 1]) put("kit.sun_lounger", bx + sgn * 1.2, bz + 0.4, Math.PI, 1);
      if (k % 2 === 0) put("kit.surfboard", bx + 3, bz - 1, 0.3, 1);
    }
  }
  // (the lake: a small dock where its road comes down)
  let lakeDock;
  {
    let [x, z] = ROADS.find((r) => r.to === "lake").ctrl.slice(-1)[0];
    for (let k = 0; k < 300 && heightAt(x, z) > 0.05; k++) x -= 1;
    lakeDock = [x + 1, z];
    put("sunrise.dock", x + 1, z, -Math.PI / 2, 3);
    // (stage 5: benches on the bank either side of the dock, looking at the lake; banners where its road ends)
    for (const dz of [-12, 12]) put("kit.bench", x + 6, z + dz, -Math.PI / 2, 1);
    for (const sgn of [-1, 1]) put("landmark.banner", x + 12, z + sgn * 3.5, -Math.PI / 2, 1);
  }
  // (bridges (stage 5, the River & Lake): where a road crosses a river, a stone bridge as long as the river's wide
  // there and a little more (12, 18 or 24 m: tools/blender/models/river_bridges.py), along the road, on its level)
  const bridges = [];
  for (const road of roads) {
    if (/^(ring|street)/.test(road.name)) continue;
    let best = null;
    for (let k = 1; k < road.pts.length - 1; k++) {
      const [x, z] = road.pts[k];
      const river = riverNear(x, z);
      const w = river ? river.line.w[0] + (river.line.w[1] - river.line.w[0]) * river.t : 0;
      if (river && river.d < w / 2 + 1) {
        if (!best || river.d < best.d) best = { k, d: river.d, w };
      } else if (best) {
        const [bx, bz] = road.pts[best.k];
        const tx = road.pts[best.k + 1][0] - road.pts[best.k - 1][0];
        const tz = road.pts[best.k + 1][1] - road.pts[best.k - 1][1];
        const L = [12, 18, 24].find((n) => n >= best.w + 5) || 24;
        put("kit.river_bridge_" + L, bx, bz, Math.atan2(-tz, tx), 1);
        bridges.push({ x: bx, z: bz, road: road.name, L });
        best = null;
      }
    }
  }
  // (the forest's giant tree)
  put("nature.tree@ancient", FOREST.tree[0], FOREST.tree[1], 0.4, 2.6);
  // ----- The buildings, on their spots (stage 5: the real models; render/kits.js, tools/blender/models/) -----
  {
    const at = (id) => spots.find((p) => p.id === id);
    // (a waterfall's foot: up the slope from where its river starts, to the bottom of the cliff it falls off)
    const cliffFoot = function (p, toward, kind) {
      const dx = toward[0] - p.x;
      const dz = toward[1] - p.z;
      const l = Math.sqrt(dx * dx + dz * dz);
      let x = p.x;
      let z = p.z;
      const h0 = Math.max(0, heightAt(x, z));
      for (let k = 0; k < 200; k++) {
        const nx = x + (dx / l) * 2;
        const nz = z + (dz / l) * 2;
        if (heightAt(nx, nz) - h0 > 6) break;
        x = nx;
        z = nz;
      }
      p.x = round2(x);
      p.z = round2(z);
      put(kind, x, z, face(x, z, x - dx, z - dz), 1);
    };
    // (stage 5: real waterfalls, as tall as their cliffs (tools/blender/models/mountains.py): water off the castle's cliff, ice in the Snowy Peaks)
    cliffFoot(at("castleFalls"), CASTLE.at, "kit.cliff_falls");
    cliffFoot(at("frozenFalls"), EXPLORE_REGIONS.find((r) => r.id === "peaks").at, "kit.frozen_falls");
    {
      // (crystals round the frozen waterfall's pool)
      const f = at("frozenFalls");
      for (const [dx, dz] of [[-12, 8], [11, 10], [-16, -2], [15, 0], [3, 16]]) put("kit.ice_crystals", f.x + dx, f.z + dz, dx * 0.3, 1);
    }
    // (stage 4: the Town Plaza at full quality: its clock tower (tools/blender/models/town_plaza.py), the market
    // stalls (village.market_stall, 2.3 m, drawn 1.25 × bigger: 2.9 m, docs/SIZES.md), purple banners where the streets come in)
    {
      const c = at("clock");
      put("kit.clock_tower", c.x, c.z, face(c.x, c.z, MID, MID), 1);
      for (let k = 1; k < 16; k += 2) {
        const p = at("stall" + k);
        put("village.market_stall", p.x, p.z, face(p.x, p.z, MID, MID), 3.3);
      }
      for (const k of [0, 4, 8, 12]) {
        const side = k === 12 ? 7.5 : 4; // (north: either side of the clock tower)
        for (const sgn of [-1, 1]) {
          const x = MID + DIRS[k][0] * (TOWN.plaza - 1) - DIRS[k][1] * side * sgn;
          const z = MID + DIRS[k][1] * (TOWN.plaza - 1) + DIRS[k][0] * side * sgn;
          put("landmark.banner", x, z, face(x, z, MID, MID), 1);
        }
        // (bunting between the two banners, across the street's mouth: its length along the model's x)
        const [dx, dz] = DIRS[k];
        put(k === 12 ? "kit.plaza_bunting_long" : "kit.plaza_bunting", MID + dx * (TOWN.plaza - 1), MID + dz * (TOWN.plaza - 1), Math.atan2(-dx, -dz), 1);
      }
      // (the paving: pink and cream rings of setts, a rose round the fountain; tall lamp posts round the fountain and at the plaza's edge)
      put("kit.plaza_paving", MID, MID, 0, 1);
      for (const k of [2, 6, 10, 14]) {
        put("kit.lamp_post", MID + DIRS[k][0] * 15, MID + DIRS[k][1] * 15, 0, 1);
        put("kit.lamp_post", MID + DIRS[k][0] * (TOWN.plaza - 2), MID + DIRS[k][1] * (TOWN.plaza - 2), 0, 1);
      }
    }
    put("kit.castle", at("castle").x, at("castle").z, face(at("castle").x, at("castle").z, MID, MID), 1); // (stage 5: the real castle, tools/blender/models/castle.py)
    put("kit.watchtower", at("watchtower").x, at("watchtower").z, face(at("watchtower").x, at("watchtower").z, MID, MID), 1); // (stage 5)
    put("kit.event_island", at("event").x, at("event").z, 0.3, 1); // (stage 5: Event Island, 40 m over the sea)
    // (stage 5: the Forest's tree house round the giant tree's trunk, fairy mushrooms in a ring round it, banners by the road's end)
    put("kit.treehouse", at("treehouse").x, at("treehouse").z, 0, 1);
    for (let k = 0; k < 16; k += 2) {
      const r = 15 + (k % 4) * 1.5;
      put(k % 4 === 0 ? "kit.fairy_mushrooms_red" : "kit.fairy_mushrooms_purple", FOREST.tree[0] + DIRS[k][0] * r, FOREST.tree[1] + DIRS[k][1] * r, k, 1);
    }
    {
      const [ex, ez] = ROADS.find((r) => r.to === "forest").ctrl.slice(-1)[0];
      for (const sgn of [-1, 1]) put("landmark.banner", ex - 10, ez + sgn * 3.5, -Math.PI / 2, 1);
    }
    put("kit.well", at("green").x, at("green").z, 0, 1); // (stage 5: the village's real well)
    // (banners either side of the road where it comes into the village)
    for (const sgn of [-1, 1]) put("landmark.banner", VILLAGE.at[0] - VILLAGE.loop - 6, VILLAGE.at[1] + sgn * 4, Math.PI / 2, 1);
    put("kit.barn", at("barn").x, at("barn").z, face(at("barn").x, at("barn").z, ...ROADS.find((r) => r.to === "farm").ctrl.slice(-1)[0]), 1); // (stage 5: the red barn)
    put("kit.lighthouse", at("lighthouse").x, at("lighthouse").z, Math.PI, 1); // (stage 5: its door to the land)
    // (stage 5: the Flower Garden's white pavilion in its middle, eight wisteria trees round it between the arches)
    put("kit.garden_pavilion", at("gardenGazebo").x, at("gardenGazebo").z, 0, 1);
    for (let k = 1; k < 16; k += 2) put("kit.wisteria", GARDEN.at[0] + DIRS[k][0] * 46, GARDEN.at[1] + DIRS[k][1] * 46, k * 0.7, 1);
    // (the jacaranda avenue: lilac jacarandas in pairs either side of the road to the Flower Garden, every 9 m,
    // their crowns meeting over it, fallen petals under them (tools/blender/models/jacaranda.py). Only where the
    // ground round a tree is level to 35 cm out to 4.5 m (its petals, out to 5.5 m, lie flat), on land, off the river, clear of houses)
    const avenue = roads.find((r) => r.to === "garden").pts;
    let walked = 0;
    let next = 6;
    for (let k = 1; k < avenue.length - 1; k++) {
      const [ax, az] = avenue[k];
      walked += Math.hypot(ax - avenue[k - 1][0], az - avenue[k - 1][1]);
      if (walked < next) continue;
      next += 9;
      const tx = avenue[k + 1][0] - avenue[k - 1][0];
      const tz = avenue[k + 1][1] - avenue[k - 1][1];
      const len = Math.hypot(tx, tz) || 1;
      for (const sgn of [-1, 1]) {
        const x = ax - (tz / len) * 4.7 * sgn;
        const z = az + (tx / len) * 4.7 * sgn;
        const round = [[0, 0], [2.5, 0], [-2.5, 0], [0, 2.5], [0, -2.5], [4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]].map(([dx, dz]) => heightAt(x + dx, z + dz));
        if (Math.max(...round) - Math.min(...round) > 0.35 || Math.min(...round) < 0.5) continue;
        const river = riverNear(x, z);
        if ((river && river.d < (river.line.w[1] + 8) / 2) || keptClear(x, z, 3) || dist(GARDEN.at, x, z) < GARDEN.r + 4) continue;
        if (houses.some((h) => (h.x - x) ** 2 + (h.z - z) ** 2 < 9 * 9)) continue;
        put("nature.tree@jacaranda", x, z, walked * 1.7, 1.85 + ((k * 7) % 5) * 0.04);
      }
    }
    put("kit.gazebo", at("lakeGazebo").x, at("lakeGazebo").z, 0.6, 1);
    put("kit.ice_crystals", ISLE.at[0] + 12, ISLE.at[1] - 10, 0, 1);
  }
  // (Luminous Isle: a rose arch and a gazebo on its top)
  put("kit.gazebo", ISLE.at[0], ISLE.at[1], 0.3, 1.4);
  put("kit.arch_roses", ISLE.at[0] - 18, ISLE.at[1] + 6, 1.2, 1.3);
  // (the volcano islet: rocks round it)
  for (let k = 0; k < 16; k += 2) put("nature.rock@crag", VOLCANO.at[0] + DIRS[k][0] * (VOLCANO.r - 14), VOLCANO.at[1] + DIRS[k][1] * (VOLCANO.r - 14), k, 2.2);
  const placedIn = new Map();
  for (const o of placed) {
    const key = Math.floor(o.x / 16) + "," + Math.floor(o.z / 16);
    if (!placedIn.has(key)) placedIn.set(key, []);
    placedIn.get(key).push(o);
  }
  // (kept clear of what grows: the plaza, the spots, the houses, the garden's beds)
  const kept = function (x, z) {
    if ((x - MID) ** 2 + (z - MID) ** 2 < 40 * 40) return true;
    if (dist(GARDEN.at, x, z) < 36) return true;
    if (keptClear(x, z, 0)) return true;
    for (const h of houses) if ((h.x - x) ** 2 + (h.z - z) ** 2 < 8 * 8) return true;
    return false;
  };

  // ----- What grows in a piece: each 4 m square of it, by where it is -----
  const DEEP = ["nature.tree@broadleaf", "nature.tree@broadleaf_tall", "nature.tree@oak", "nature.tree@garden_oval", "nature.tree@broadleaf"];
  const EDGE = ["nature.tree@birch", "nature.tree@garden_round", "nature.tree@birch", "nature.tree@garden_oval", "nature.tree@maple"];
  const cache = new Map();
  const objectsIn = function (cx, cz) {
    const key = cx + "," + cz;
    if (cache.has(key)) return cache.get(key).map((o) => Object.assign({}, o));
    const rnd = randomFrom(mix(s, (cx * 73856093) ^ (cz * 19349663)));
    const out = [];
    const add = (a, x, z, w) => out.push({ a, x: round2(x - cx * 16), z: round2(z - cz * 16), r: round2(rnd() * 6.28), w: round2(w) });
    for (const o of placedIn.get(key) || []) out.push({ a: o.a, x: round2(o.x - cx * 16), z: round2(o.z - cz * 16), r: o.r, w: o.w });
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 4; b++) {
        const x = cx * 16 + a * 4 + 0.5 + rnd() * 3;
        const z = cz * 16 + b * 4 + 0.5 + rnd() * 3;
        const roll = rnd();
        const pickN = rnd();
        const size = rnd();
        const h = heightAt(x, z);
        // (lily pads on the lake, out from its banks; stage 5)
        if (h < -0.5 && roll > 0.93 && dist(LAKE.at, x, z) < LAKE.r + 20 && dist(LAKE.isle, x, z) > LAKE.isleR + 4) {
          add("nature.lily", x, z, 0.9 + size * 0.5);
          continue;
        }
        if (h < -0.3) continue;
        const steep = Math.abs(heightAt(x + 1, z) - h) + Math.abs(heightAt(x, z + 1) - h);
        const k = kindAt(x, z, h, steep);
        const road = roadNear(x, z);
        if (road && road.d < road.line.w / 2 + 2.5) continue;
        if (road && road.line.to === "garden" && road.d < 10) continue; // (the jacaranda avenue: its own trees and petals, nothing else)
        if (k === "." || k === "p" || kept(x, z) || fieldAt(x, z)) {
          // (reeds in the shallows by the banks)
          if (k === "." && h > -0.35 && roll < 0.35) add("nature.reeds", x, z, 0.9 + size * 0.4);
          continue;
        }
        if (k === "w") {
          if (roll < 0.05) add("nature.rock@crag", x, z, 1 + size * 1.5);
          continue;
        }
        if (k === "k") {
          if (roll < 0.12) add(pickN < 0.5 ? "nature.rock@boulder" : "nature.rock@crag", x, z, 0.8 + size * 1.6);
          continue;
        }
        if (k === "d") continue;
        const river = riverNear(x, z);
        if (river && river.d < (river.line.w[1] + 6) / 2) continue;
        const forest = forestAt(x, z);
        const mount = mountainsAt(x, z);
        const lakeside = dist(LAKE.at, x, z) < LAKE.r + 70;
        const isle = dist(ISLE.at, x, z) < ISLE.r + 30;
        const garden = dist(GARDEN.at, x, z) < GARDEN.r + 10;
        const town = (x - MID) ** 2 + (z - MID) ** 2 < (TOWN.r + 40) ** 2 || dist(VILLAGE.at, x, z) < VILLAGE.r + 30;
        const pocket = pocketAt(x, z);
        if (k === "s") {
          // (palms on the beach (stage 5): only where the beach is wide, Beach & Harbor's)
          const u = (x - MID) / HW;
          if (roll < 0.014 && u > -0.2 && u < 0.4 && (z - MID) / HD > 0.6 && !kept(x, z)) add("kit.palm_tree", x, z, 1); // (kit pieces are drawn at their own size)
          else if (roll > 0.99) add("nature.rock@pebbles", x, z, 0.6 + size * 0.5);
          continue;
        }
        if (h > 85 || (mount > 0.3 && h > 30)) {
          // (the mountains' feet and slopes: pines, rocks)
          if (roll < 0.35) add("nature.pine", x, z, 1.2 + size * 0.8);
          else if (roll < 0.42) add("nature.rock@mossy", x, z, 0.7 + size);
          continue;
        }
        if (garden) {
          // (the Flower Garden: blossom and purple trees round its edge, flowers everywhere)
          if (roll < 0.18 && dist(GARDEN.at, x, z) > 44) add(pickN < 0.6 ? "nature.tree@blossom" : "nature.tree@garden_round", x, z, 1.2 + size * 0.4);
          else if (roll < 0.6) add("nature.flowers@" + ["lavender", "tulip", "hydrangea", "daisy"][Math.floor(pickN * 4)], x, z, 0.9 + size * 0.3);
          continue;
        }
        if (lakeside && !forest) {
          // (the lake: willows and blossom on its banks)
          if (roll < 0.1) add(pickN < 0.5 ? "nature.tree@willow" : "nature.tree@blossom", x, z, 1.3 + size * 0.5);
          else if (roll < 0.16) add("nature.flowers@" + ["daisy", "lavender"][Math.floor(pickN * 2)], x, z, 0.9 + size * 0.3);
          continue;
        }
        if (town || isle) {
          // (the town, the village, the isle: blossom trees in little groves, flowers)
          const grove = noise(x, z, 40, 2, 177) > 0.08;
          if (grove && roll < (town ? 0.25 : 0.4)) add(pickN < 0.75 ? "nature.tree@blossom" : "nature.tree@garden_round", x, z, 1.4 + size * 0.5);
          else if (roll < 0.5 && roll > 0.44) add("nature.flowers@" + ["daisy", "tulip", "lavender", "hydrangea"][Math.floor(pickN * 4)], x, z, 0.9 + size * 0.3);
          continue;
        }
        if (pocket > POCKET) {
          // (woods: the forest thick and old, mushrooms in it; pockets of wood elsewhere)
          const deep = pocket > 0.25;
          if (roll < (forest > 0.5 ? 0.78 : 0.55)) add(deep && pickN < 0.18 ? "nature.pine" : (deep ? DEEP : EDGE)[Math.floor(pickN * (deep ? DEEP : EDGE).length)], x, z, (deep ? 1.5 : 1.15) + size * 0.5);
          else if (forest > 0.6 && roll < 0.7815) add(pickN < 0.5 ? "kit.fairy_mushrooms_red" : "kit.fairy_mushrooms_purple", x, z, 1); // (now and then, deep in the Forest: fairy mushrooms)
          else if (roll < 0.86) add(pickN < 0.45 ? "nature.fern" : pickN < 0.65 ? "nature.bush" : pickN < 0.85 ? "nature.mushrooms" : "nature.log", x, z, 0.85 + size * 0.3);
          continue;
        }
        // (the meadows: open, now and then a lone tree, a bush, a patch of flowers)
        if (roll < 0.012) add(["nature.tree@oak", "nature.tree@garden_spread", "nature.tree@broadleaf"][Math.floor(pickN * 3)], x, z, 1.7 + size * 0.4);
        else if (roll < 0.03) add("nature.bush", x, z, 0.8 + size * 0.4);
        else if (roll < 0.05) add("nature.flowers@" + ["daisy", "tulip", "lavender", "tulip_yellow"][Math.floor(pickN * 4)], x, z, 0.9 + size * 0.3);
      }
    // (now and then deer or a fox in the forest; ducks on the lake)
    const animal = rnd();
    const ax = cx * 16 + 8;
    const az = cz * 16 + 8;
    if (forestAt(ax, az) > 0.6 && animal < 0.015 && !kept(ax, az)) add(animal < 0.01 ? "animal.deer" : "animal.fox", ax, az, 1);
    if (dist(LAKE.at, ax, az) < LAKE.r - 20 && dist(LAKE.isle, ax, az) > LAKE.isleR + 6 && animal < 0.075) add(animal < 0.06 ? "animal.duck" : "animal.swan", ax, az, 1);
    if (cache.size > 600) cache.delete(cache.keys().next().value);
    cache.set(key, out);
    return out.map((o) => Object.assign({}, o));
  };

  // The places to get to on foot from the plaza (the checks)
  const PLACES = {
    town: [MID, MID + 24],
    castle: CASTLE.spot,
    mountains: WATCH,
    peaks: PEAKS,
    village: VILLAGE.at,
    garden: GARDEN.at,
    lake: lakeDock,
    forest: FOREST.tree,
    farm: FARM.barn,
    beach: harbour,
    lighthouse: LIGHT,
  };

  const bounds = [Math.floor((MID - HW) / 16), Math.floor((MID - HD) / 16), Math.floor((MID - HW) / 16) + EXPLORE.width / 16, Math.floor((MID - HD) / 16) + EXPLORE.depth / 16];
  const world = {
    template: "explore",
    version: EXPLORE.version,
    seed: s,
    bounds,
    heightAt,
    kindAt,
    biomeAt,
    inlandAt,
    objectsIn,
    roads,
    rivers,
    places: PLACES,
    spots,
    regions: EXPLORE_REGIONS,
    // (the landmarks, seen from far off as stand-ins (render/far-things.js): the big buildings)
    landmarks: placed.filter((o) => /^kit\.(clock_tower|castle|barn|treehouse|watchtower|cliff_falls|frozen_falls|lighthouse|event_island)$/.test(o.a)).map((o) => ({ a: o.a, x: o.x, z: o.z, r: o.r })),
    bridges,
    houses: houses.length,
    townHouses: houses.filter((h) => h.town).length,
    report: null,
    // The rules' checks (their section 12), on a 4 m grid (made the first time they're asked for: a second or two)
    check() {
      if (!world.report) world.report = checkExplore(world, makeExplore);
      return world.report;
    },
  };
  return world;
}
