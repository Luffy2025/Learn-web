// Sunrise World: where the farm's field goes on your island (docs/design/GARDEN_FARM_PRD.md, stage 2b; the product
// owner's choice: by the cottage, trees, rocks and flowers in its way moving aside). Plain data, no drawing: the garden
// feature asks it with the island it shows; tests/node/garden.mjs asks it with the starter island every child begins
// with. 1 tile is 1 m.
//   fieldSpot({ kindAt(i, j), heightAt(i, j), things: [{ a, x, z, foot: { x, z, hx, hz, r } }], home: { x, z, r }, door,
//     size: { w, d } }) → { x, z, r, aside: [things in its way to move aside] } | null
//   kindAt: a tile's kind ("g" grass, "s" sand, "d" soil, "p" path, "." water…) or null (no land there)
//   heightAt: the ground's height at a tile's middle (metres) or null
//   things: what's on the island, each with its footprint (x, z: its middle; hx, hz: half its size; r: its turn)
//   home: the cottage's middle and turn ({ x, z, r }); door: the stretch kept clear in front of its door ({ x, z, hx, hz, r })

// (what can go under the field: grass, sand, soil; what moves aside: the island's own kind of nature (trees, rocks,
// flowers, bushes, ferns: also ones planted from Build's Nature tray, as Build's example garden moves them aside too:
// build.js layout); never a thing from the shop, a house, a person, a bench…)
const LAND = new Set(["g", "s", "d"]);
export const MOVABLE = /^nature\./;
export const LEVEL = 0.1; // (the most the ground under it may rise and fall: the frame sits on the ground at its middle, so never more than this off it)
const MARGIN = 0.6; // (room to walk round it, from anything that stays)
// (a tree's or a pine's footprint is its trunk; its leaves spread well past it (about two and a half times as wide): one
// whose leaves would hang over the beds moves aside too)
const SPREADS = /^nature\.(tree|pine)\b/;
const CANOPY = 1.6;
const FAR = 24; // (the furthest from the cottage it's looked for, in metres)
const ASIDE = 0.6; // (each thing that would have to move aside counts as this many metres further away)
const SLACK = 3; // (after the first place that fits, places up to this much further are weighed too: fewer moved aside)

// (does a box (x, z, half sizes, turn) overlap another? the separating-axis test, each grown by `grow`)
function overlaps(a, b, grow) {
  const axes = [a.r, a.r + Math.PI / 2, b.r, b.r + Math.PI / 2];
  for (const t of axes) {
    const ux = Math.cos(t);
    const uz = -Math.sin(t);
    const reach = (o) => Math.abs(o.hx * (Math.cos(o.r) * ux - Math.sin(o.r) * uz)) + Math.abs(o.hz * (Math.sin(o.r) * ux + Math.cos(o.r) * uz)) + grow / 2;
    const d = Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz);
    if (d > reach(a) + reach(b)) return false;
  }
  return true;
}

// (what the search asks again and again, asked once: each tile's kind and height; each thing near enough to matter,
// with how far round it must be clear and how far it reaches)
function prepare(island) {
  const tiles = new Map();
  const tileAt = (i, j) => {
    const key = i + "," + j;
    let t = tiles.get(key);
    if (!t) {
      const kind = island.kindAt(i, j);
      const h = LAND.has(kind) ? island.heightAt(i, j) : null;
      t = { kind, h: h === undefined ? null : h };
      tiles.set(key, t);
    }
    return t;
  };
  const size = Math.hypot(island.size.w, island.size.d) / 2;
  const home = island.home;
  const near = [];
  for (const t of island.things) {
    if (!t.foot) continue;
    const grow = !MOVABLE.test(t.a) ? MARGIN : SPREADS.test(t.a) ? t.foot.hx * CANOPY : 0;
    const reach = Math.hypot(t.foot.hx, t.foot.hz) + grow;
    if (home && Math.hypot(t.foot.x - home.x, t.foot.z - home.z) > FAR + size + reach + 1) continue;
    near.push({ t, grow, reach });
  }
  return { island, tileAt, near, size };
}

// Is the field fine there? Every tile under it land (grass, sand or soil: not water, not a path) and level; nothing
// that stays within a step of it; the cottage's door clear. Gives the things to move aside, or null
function check(ctx, x, z, r) {
  const { island } = ctx;
  const hx = island.size.w / 2;
  const hz = island.size.d / 2;
  const box = { x, z, r, hx, hz };
  const c = Math.cos(r);
  const s = Math.sin(r);
  const reach = Math.ceil(ctx.size) + 1;
  let lo = Infinity;
  let hi = -Infinity;
  for (let j = Math.floor(z - reach); j <= Math.floor(z + reach); j++)
    for (let i = Math.floor(x - reach); i <= Math.floor(x + reach); i++) {
      // (a tile whose middle is under it, or nearly)
      const dx = i + 0.5 - x;
      const dz = j + 0.5 - z;
      if (Math.abs(dx * c - dz * s) > hx + 0.45 || Math.abs(dx * s + dz * c) > hz + 0.45) continue;
      const t = ctx.tileAt(i, j);
      if (!LAND.has(t.kind) || t.h === null) return null;
      lo = Math.min(lo, t.h);
      hi = Math.max(hi, t.h);
      if (hi - lo > LEVEL) return null;
    }
  if (island.door && overlaps(box, Object.assign({ r: 0 }, island.door), MARGIN)) return null;
  const aside = [];
  for (const n of ctx.near) {
    if (Math.hypot(n.t.foot.x - x, n.t.foot.z - z) > ctx.size + n.reach) continue; // (too far to touch it: quick)
    if (!overlaps(box, n.t.foot, n.grow)) continue;
    if (!MOVABLE.test(n.t.a)) return null;
    aside.push(n.t);
  }
  return aside;
}
export const fits = (island, x, z, r) => check(prepare(island), x, z, r);

// The search, a step at a time (a generator: fieldSpot runs it through; findFieldSpot a few milliseconds a frame).
// Beside the cottage first (where you see it as you come out), then in front of it away from its door's path (where
// the example garden goes), behind it last; turned square with it; to 24 m. After the first place that fits, ones a
// little further are weighed too: the one with fewest things to move aside wins
// (the places tried, measured from the cottage, best first: the same for every island, made once)
let TRIES = null;
function triesFromHome() {
  if (TRIES) return TRIES;
  TRIES = [];
  for (let dz = -FAR; dz <= FAR; dz += 0.5)
    for (let dx = -FAR; dx <= FAR; dx += 0.5) {
      const d = Math.hypot(dx, dz);
      if (d < 4 || d > FAR) continue;
      // (dx: along the cottage's front; dz: out from its door)
      TRIES.push({ dx, dz, cost: d + (dz < -1 ? 8 : 0) + (dz > 1 && Math.abs(dx) < 5 ? 4 : 0) });
    }
  TRIES.sort((a, b) => a.cost - b.cost || b.dx - a.dx || b.dz - a.dz);
  return TRIES;
}
function* search(island) {
  const ctx = prepare(island);
  const { home } = island;
  const r = home.r || 0;
  let best = null;
  for (const t of triesFromHome()) {
    if (best && t.cost > best.first + SLACK) break;
    const x = Math.round((home.x + t.dx * Math.cos(r) + t.dz * Math.sin(r)) * 100) / 100;
    const z = Math.round((home.z - t.dx * Math.sin(r) + t.dz * Math.cos(r)) * 100) / 100;
    for (const turn of [r, r + Math.PI / 2]) {
      const aside = check(ctx, x, z, turn);
      yield;
      if (!aside) continue;
      const score = t.cost + ASIDE * aside.length;
      if (!best || score < best.score) best = { x, z, r: Math.round(turn * 10000) / 10000, aside, score, first: best ? best.first : t.cost };
    }
  }
  return best && { x: best.x, z: best.z, r: best.r, aside: best.aside };
}
export function fieldSpot(island) {
  const it = search(island);
  let step = it.next();
  while (!step.done) step = it.next();
  return step.value;
}
// The same, a few milliseconds at a time, the rest left for the next turn: never a long job in one frame
// (PERFORMANCE.md §3)
export async function findFieldSpot(island, slice = 6) {
  const it = search(island);
  let start = performance.now();
  let n = 0;
  let step = it.next();
  while (!step.done) {
    if (++n % 40 === 0 && performance.now() - start > slice) {
      await new Promise((go) => setTimeout(go, 0));
      start = performance.now();
    }
    step = it.next();
  }
  return step.value;
}
