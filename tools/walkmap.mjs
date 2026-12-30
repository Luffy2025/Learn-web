// A map's walk map, all of it at once (docs/COLLISION.md, part 2): built in Node without graphics with the game's own
// rules (tests/node/lib/world.mjs, js/world/physics/move.js). Every CELL square: where you'd stand (the ground, a wade's
// bed or rock) and whether you can (the mover's free()); joined to each neighbour you can walk to (free there, up no more
// than a step; down any drop: you walk off and land). Then, from the map's start:
//   traps    places you can get to but never walk back from (a crack you drop into), grouped, with what's there;
//   islands  places you can stand but can't get to from the start (fine on a roof; wrong on the ground);
//   edges    then the mover walks from the edge of the ground you can reach, straight at what stops you, and back
//            (docs/COLLISION.md part 3): never through it, never inside it, never somewhere you can't walk back from.
// The squares are shared out over the computer's cores (worker threads), each with its own copy of the map.
//   npm run walkmap -- lantern            (maps: lantern, island[:seed], nature, explore:REGION; optional box x0,z0,x1,z1)
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { cpus } from "node:os";
import { pathToFileURL, fileURLToPath } from "node:url";
import { join, resolve, dirname } from "node:path";
import { buildWorld } from "../tests/node/lib/world.mjs";
import { makeWalker } from "../tests/node/lib/walking.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SLIDES_OK = /^explore:(mountains|peaks)$/.test((isMainThread ? process.argv.slice(2) : workerData.args)[0] || "");
const CELL = 0.25;
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // (k ^ 1: the way back)
const [name = "", boxText = ""] = isMainThread ? process.argv.slice(2) : workerData.args;
const [mapName, seedText] = name.split(":");
const MAPS = {
  lantern: { map: "islandPreview", template: "lantern", seed: 1, start: [0, 7] },
  island: { map: "islandPreview", template: "meadow", seed: Number(seedText) || 1 },
  nature: { map: "naturePreview" },
  explore: { map: "explorePreview" },
};
// (the Explore world is 4 × 3 km: walked a region at a time (200 m round its middle), as big worlds are checked in tiles)
let regionBox = "";
if (mapName === "explore") {
  const { EXPLORE_REGIONS } = await import(pathToFileURL(join(ROOT, "js", "world", "land", "explore-layout.js")).href);
  const region = EXPLORE_REGIONS.find((r) => r.id === seedText);
  if (!region) {
    if (isMainThread) console.log("npm run walkmap -- explore:REGION   (" + EXPLORE_REGIONS.map((r) => r.id).join(", ") + ")");
    process.exit(2);
  }
  const [cx, cz] = [region.at[0] - 16, region.at[1] - 16];
  MAPS.explore.biggest = true; // (a region has no start of its own: from its biggest piece of ground you can stand on)
  regionBox = [cx - 100, cz - 100, cx + 100, cz + 100].join(",");
}
if (isMainThread && !MAPS[mapName]) {
  console.log("npm run walkmap -- MAP [x0,z0,x1,z1]   (MAP: " + Object.keys(MAPS).join(", ") + "; island:SEED)");
  process.exit(2);
}
const t0 = Date.now();
const move = await import(pathToFileURL(join(ROOT, "js", "world", "physics", "move.js")).href);
const world = await buildWorld(Object.assign({}, MAPS[mapName], boxText || regionBox ? { box: (boxText || regionBox).split(",").map(Number) } : {}));
const rules = move.makeRules(world);
const walker = makeWalker(world, rules, move);

// ----- The area: the map's land, or the box asked for -----
const half = 16;
const [b0, b1, b2, b3] = world.land.bounds;
let [x0, z0, x1, z1] = [b0 * 16 - half, b1 * 16 - half, b2 * 16 - half, b3 * 16 - half];
if (boxText || regionBox) [x0, z0, x1, z1] = (boxText || regionBox).split(",").map(Number);
const nx = Math.ceil((x1 - x0) / CELL);
const nz = Math.ceil((z1 - z0) / CELL);
const at = (i, j) => [x0 + (i + 0.5) * CELL, z0 + (j + 0.5) * CELL];

// ----- The shared squares -----
const shared = isMainThread ? { ys: new SharedArrayBuffer(nx * nz * 4), links: new SharedArrayBuffer(nx * nz), reach: new SharedArrayBuffer(nx * nz), back: new SharedArrayBuffer(nx * nz) } : workerData.shared;
const ys = new Float32Array(shared.ys);
const links = new Uint8Array(shared.links); // (bit k: you can walk to neighbour NB[k])
const reach = new Uint8Array(shared.reach);
const back = new Uint8Array(shared.back);
const stand = (n) => !Number.isNaN(ys[n]);
const r1 = (v) => Math.round(v * 10) / 10;
const cellOf = (x, z) => {
  const i = Math.floor((x - x0) / CELL);
  const j = Math.floor((z - z0) / CELL);
  return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i;
};

// ----- A worker's jobs (rows j0 to j1) -----
const jobs = {
  // where you'd stand, and if you can
  stand(j0, j1) {
    for (let j = j0; j < j1; j++)
      for (let i = 0; i < nx; i++) {
        const [x, z] = at(i, j);
        const g = rules.groundOrBed(x, z);
        const s = rules.surfaceAt(x, z);
        const y = g === null ? s : s === null ? g : Math.max(g, s);
        ys[j * nx + i] = y !== null && rules.free(x, z, y) ? y : NaN;
      }
    return [];
  },
  // where you can walk to from each: up no more than a step, and the way between free (its middle)
  links(j0, j1) {
    for (let j = j0; j < j1; j++)
      for (let i = 0; i < nx; i++) {
        const a = j * nx + i;
        if (!stand(a)) continue;
        let bits = 0;
        NB.forEach(([di, dj], k) => {
          const bi = i + di;
          const bj = j + dj;
          if (bi < 0 || bj < 0 || bi >= nx || bj >= nz) return;
          const b = bj * nx + bi;
          if (!stand(b) || ys[b] > ys[a] + move.STEP + 0.01) return;
          const [mx, mz] = at((i + bi) / 2, (j + bj) / 2);
          if (rules.free(mx, mz, Math.max(ys[a], ys[b])) || rules.free(mx, mz, ys[a])) bits |= 1 << k;
        });
        links[a] = bits;
      }
    return [];
  },
  // walking at the edges: from each reachable square (every 0.5 m) next to one you can't stand on, 0.6 m at it, then
  // as long back: never inside, never on air, and back where you started
  edges(j0, j1) {
    const bad = [];
    for (let j = j0 + (j0 % 2); j < j1; j += 2) // (every other row, each in one worker's share only)
      for (let i = 0; i < nx; i += 2) {
        const a = j * nx + i;
        if (!reach[a]) continue;
        NB.forEach(([di, dj]) => {
          const bi = i + di;
          const bj = j + dj;
          if (bi < 0 || bj < 0 || bi >= nx || bj >= nz || stand(bj * nx + bi)) return;
          const [x, z] = at(i, j);
          const body = { x, y: ys[a], z, fall: 0, onGround: true };
          const way = di ? (di > 0 ? "E" : "W") : dj > 0 ? "S" : "N";
          walker.walk(body, di, dj, 0.15);
          const there = { x: body.x, y: body.y, z: body.z };
          const wrong = walker.judge(body).filter((w) => w !== "stuck");
          // (the same time back: you must be back where you started, or past it)
          walker.walk(body, -di, -dj, 0.15);
          // (not back the way you came (you dropped down a bank, say): fine if you can get home another way: from where you
          // landed, a second's walk in one of 8 ways reaches ground you can walk home from; none: a trap)
          if ((body.x - x) * di + (body.z - z) * dj > 0.05) {
            const homeAt = (b) => {
              const c = cellOf(b.x, b.z);
              return c >= 0 && back[c] && Math.abs(ys[c] - b.y) < 0.3;
            };
            const ways = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71], [-0.71, -0.71]];
            const out = homeAt(there) || ways.some(([ax, az]) => homeAt(walker.walk(Object.assign({ fall: 0, onGround: true }, there), ax, az, 1)));
            // (the mountains: sliding down a steep slope and walking round is fine (the product owner, 20 December 2026))
            if (!out && !SLIDES_OK) wrong.push("trapped");
          }
          if (wrong.length) bad.push({ what: wrong.join(", "), x, z, way, there });
        });
      }
    return [bad];
  },
};
if (!isMainThread) {
  parentPort.on("message", (m) => parentPort.postMessage(jobs[m.job](m.j0, m.j1)));
  parentPort.postMessage("ready");
} else {
  // ----- The main thread: shares out the rows, then the walk map's one pass -----
  const tBuilt = Date.now();
  // (SUNRISE_WALK_WORKERS: fewer for a small square, where starting workers costs more than it saves: walkall --quick)
  const count = Math.max(1, Math.min(cpus().length - 1, 11, Number(process.env.SUNRISE_WALK_WORKERS) || 11));
  const workers = await Promise.all(
    Array.from({ length: count }, () => new Promise((ok) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { args: [name, boxText], shared } });
      w.once("message", () => ok(w));
    }))
  );
  const tReady = Date.now();
  const run = async (job) => {
    const out = await Promise.all(workers.map((w, n) => new Promise((ok) => {
      w.once("message", ok);
      w.postMessage({ job, j0: Math.floor((nz * n) / count), j1: Math.floor((nz * (n + 1)) / count) });
    })));
    return out.flat(2);
  };
  await run("stand");
  await run("links");
  // (from the start, and back to it)
  const start = MAPS[mapName].start || [(x0 + x1) / 2, (z0 + z1) / 2];
  let s0 = -1;
  let best = Infinity;
  for (let n = 0; n < nx * nz; n++) {
    if (!stand(n)) continue;
    const [x, z] = at(n % nx, Math.floor(n / nx));
    const d = Math.hypot(x - start[0], z - start[1]);
    if (d < best) [best, s0] = [d, n];
  }
  if (MAPS[mapName].biggest) {
    // (the biggest piece of ground joined both ways: its first square)
    const seen = new Uint8Array(nx * nz);
    let most = 0;
    for (let n = 0; n < nx * nz; n++) {
      if (seen[n] || !stand(n)) continue;
      const queue = [n];
      seen[n] = 1;
      let size = 0;
      while (queue.length) {
        const a = queue.pop();
        size++;
        const ai = a % nx;
        const aj = (a - ai) / nx;
        NB.forEach(([di, dj], k) => {
          const b = (aj + dj) * nx + ai + di;
          if (ai + di < 0 || aj + dj < 0 || ai + di >= nx || aj + dj >= nz || seen[b] || !(links[a] & (1 << k)) || !(links[b] & (1 << (k ^ 1)))) return;
          seen[b] = 1;
          queue.push(b);
        });
      }
      if (size > most) [most, s0] = [size, n];
    }
  }
  if (s0 < 0) {
    // (nowhere to stand at all: a map or square that tests nothing is wrong, never a pass)
    console.log("Walk map of " + name + ": nowhere to stand in this area");
    process.exit(1);
  }
  const flood = (seen, forward) => {
    const queue = [s0];
    seen[s0] = 1;
    while (queue.length) {
      const a = queue.pop();
      const ai = a % nx;
      const aj = (a - ai) / nx;
      NB.forEach(([di, dj], k) => {
        const bi = ai + di;
        const bj = aj + dj;
        if (bi < 0 || bj < 0 || bi >= nx || bj >= nz) return;
        const b = bj * nx + bi;
        if (seen[b] || !(forward ? links[a] & (1 << k) : links[b] & (1 << (k ^ 1)))) return;
        seen[b] = 1;
        queue.push(b);
      });
    }
  };
  flood(reach, true);
  flood(back, false);
  const tMap = Date.now();
  const edgeBad = await run("edges");
  for (const w of workers) w.terminate();

  // ----- Group squares into places, with what's there -----
  const near = (cx, cz) => {
    const n = {};
    for (const e of world.entries) if (Math.hypot(e.x - half - cx, e.z - half - cz) < 3) n[e.a] = (n[e.a] || 0) + 1;
    return n;
  };
  const groups = (want) => {
    const done = new Uint8Array(nx * nz);
    const out = [];
    for (let n = 0; n < nx * nz; n++) {
      if (done[n] || !want(n)) continue;
      const cells = [];
      const queue = [n];
      done[n] = 1;
      while (queue.length) {
        const a = queue.pop();
        cells.push(a);
        const ai = a % nx;
        const aj = (a - ai) / nx;
        for (const [di, dj] of NB) {
          const bi = ai + di;
          const bj = aj + dj;
          const b = bj * nx + bi;
          if (bi >= 0 && bj >= 0 && bi < nx && bj < nz && !done[b] && want(b)) {
            done[b] = 1;
            queue.push(b);
          }
        }
      }
      let [sx, sz, sy] = [0, 0, 0];
      for (const c of cells) {
        const [x, z] = at(c % nx, Math.floor(c / nx));
        [sx, sz, sy] = [sx + x, sz + z, sy + ys[c]];
      }
      const [cx, cz] = [sx / cells.length, sz / cells.length];
      out.push({ m2: cells.length * CELL * CELL, x: cx, y: sy / cells.length, z: cz, near: near(cx, cz) });
    }
    return out.sort((a, b) => b.m2 - a.m2);
  };
  const things = (n) => Object.entries(n).map(([a, k]) => a + (k > 1 ? " ×" + k : "")).join(", ") || "nothing placed near";
  const say = (g) => r1(g.m2) + " m² at " + r1(g.x) + "," + r1(g.z) + " (y " + r1(g.y) + "): " + things(g.near);
  const traps = groups((n) => reach[n] && !back[n]);
  const islands = groups((n) => stand(n) && !reach[n]).filter((g) => g.m2 >= 0.25);
  // (the edges that went wrong, grouped by place (2 m))
  const edgePlaces = {};
  for (const b of edgeBad) {
    const key = Math.round(b.x / 2) * 2 + "," + Math.round(b.z / 2) * 2 + " " + b.what;
    (edgePlaces[key] = edgePlaces[key] || []).push(b);
  }

  // ----- The report -----
  let standing = 0;
  let reached = 0;
  for (let n = 0; n < nx * nz; n++) {
    if (stand(n)) standing++;
    if (reach[n]) reached++;
  }
  console.log("Walk map of " + name + ": " + nx + " × " + nz + " squares of " + CELL + " m; you can stand on " + r1(standing * CELL * CELL) + " m², reach " + r1(reached * CELL * CELL) + " m² from the start");
  // (how many collision shapes are in the area: a walk check that only finds places to get stuck can't see collision
  // vanishing (you'd walk through everything, and reach more): walkall --quick compares this and the reach with a record)
  const shapes = world.bumps.filter((b) => b.x >= x0 - 2 && b.x <= x1 + 2 && b.z >= z0 - 2 && b.z <= z1 + 2).length + world.surfaces.length;
  console.log("Shapes in the area: " + shapes);
  console.log("\nTRAPS (you can get there but never walk back): " + traps.length);
  for (const g of traps.slice(0, 25)) console.log("  " + say(g));
  console.log("\nISLANDS (can't get there from the start; fine on a roof or a rock top, wrong on the ground): " + islands.length + (islands.length > 15 ? " (the 15 biggest)" : ""));
  for (const g of islands.slice(0, 15)) console.log("  " + say(g));
  console.log("\nEDGES: " + edgeBad.length + " walks went wrong, in " + Object.keys(edgePlaces).length + " places");
  for (const [key, list] of Object.entries(edgePlaces).sort((a, b) => b[1].length - a[1].length).slice(0, 25)) {
    const b = list[0];
    console.log("  " + key + " (" + list.length + "): e.g. " + b.way + " from " + r1(b.x) + "," + r1(b.z) + " to " + r1(b.there.x) + "," + r1(b.there.y) + "," + r1(b.there.z) + "; " + things(near(b.x, b.z)));
  }
  const skipped = Object.entries(world.skipped).map(([id, n]) => id + " ×" + n).join(", ");
  console.log("\n(" + count + " workers; " + ((tBuilt - t0) / 1000).toFixed(1) + " s to build, " + ((tReady - tBuilt) / 1000).toFixed(1) + " s the workers' maps, " + ((tMap - tReady) / 1000).toFixed(1) + " s the walk map, " + ((Date.now() - tMap) / 1000).toFixed(1) + " s the edges" + (skipped ? "; not built in Node yet: " + skipped : "") + ")");
  process.exit(traps.length || edgeBad.length ? 1 : 0);
}
