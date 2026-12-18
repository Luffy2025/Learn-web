// The Explore world's checks (docs/SUNRISE_MY_LAND_GENERATION_RULES.md section 12,
// on a 4 m grid) and the report's maps. Plain data (land/: no Three.js).
import { EXPLORE, RUN } from "./explore-layout.js";

// ----- The checks: is the Explore world good to give everyone? On a 4 m grid -----
const STEP = 4;
export function checkExplore(world, again) {
  const W = EXPLORE.width / STEP;
  const D = EXPLORE.depth / STEP;
  const X0 = world.bounds[0] * 16;
  const Z0 = world.bounds[1] * 16;
  const h = new Float32Array(W * D);
  const kind = new Uint8Array(W * D);
  const biome = new Uint8Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const x = X0 + i * STEP + STEP / 2;
      const z = Z0 + j * STEP + STEP / 2;
      h[j * W + i] = world.heightAt(x, z);
    }
  const slope = new Float32Array(W * D);
  for (let j = 0; j < D; j++)
    for (let i = 0; i < W; i++) {
      const n = j * W + i;
      const gx = i + 1 < W ? h[n + 1] - h[n] : 0;
      const gz = j + 1 < D ? h[n + W] - h[n] : 0;
      slope[n] = Math.sqrt(gx * gx + gz * gz) / STEP;
      kind[n] = world.kindAt(X0 + i * STEP + STEP / 2, Z0 + j * STEP + STEP / 2, h[n], slope[n]).charCodeAt(0);
      biome[n] = world.biomeAt(X0 + i * STEP + STEP / 2, Z0 + j * STEP + STEP / 2).charCodeAt(0);
    }
  const checks = [];
  const add = (id, label, ok, text) => checks.push({ id, label, ok: Boolean(ok), text });
  const pc = (v) => Math.round(v * 100) + "%";
  const tanWalk = Math.tan((20 * Math.PI) / 180);
  let land = 0;
  let steep = 0;
  let woods = 0;
  for (let n = 0; n < W * D; n++) {
    if (kind[n] === 46) continue;
    land++;
    if (slope[n] > tanWalk) steep++;
    if (biome[n] === 102) woods++;
  }
  add("land", "Land above the water", land / (W * D) > 0.5 && land / (W * D) < 0.8, pc(land / (W * D)) + " of the map (50% to 80%)");
  add("steep", "Steep land (the mountains and cliffs)", steep / land < 0.2, pc(steep / land) + " of the land (at most 20%)");
  add("woods", "Woodland", woods / land >= 0.2 && woods / land <= 0.35, pc(woods / land) + " of the land (20% to 35%: the forest and woods elsewhere)");
  // (the roads: above the water everywhere, gentle)
  let wet = 0;
  let worst = 0;
  let worstAt = "";
  for (const road of world.roads) {
    let before = world.heightAt(road.pts[0][0], road.pts[0][1]);
    for (let k = 1; k < road.pts.length; k++) {
      const [x, z] = road.pts[k];
      const now = world.heightAt(x, z);
      if (now < 0.05) wet++;
      const d = Math.sqrt((x - road.pts[k - 1][0]) ** 2 + (z - road.pts[k - 1][1]) ** 2) || 1;
      if (Math.abs(now - before) / d > worst) {
        worst = Math.abs(now - before) / d;
        worstAt = road.name;
      }
      before = now;
    }
  }
  add("roads", "Roads above the water, gentle to walk", wet === 0 && worst <= tanWalk, (wet ? wet + " points under water; " : "") + "steepest " + Math.round((Math.atan(worst) * 180) / Math.PI) + "° (at most 20°" + (worst > tanWalk ? "; " + worstAt : "") + ")");
  // (every place reachable on foot from the plaza, over gentle ground; how far, walking the way round)
  const reach = new Uint8Array(W * D);
  const far = new Int32Array(W * D);
  const cellOf = ([x, z]) => Math.floor((z - Z0) / STEP) * W + Math.floor((x - X0) / STEP);
  const list = new Int32Array(W * D);
  let len = 0;
  const start = cellOf(world.places.town);
  list[len++] = start;
  reach[start] = 1;
  const step = (n, m) => {
    if (reach[m] || kind[m] === 46 || Math.abs(h[m] - h[n]) > tanWalk * STEP) return;
    reach[m] = 1;
    far[m] = far[n] + 1;
    list[len++] = m;
  };
  for (let q = 0; q < len; q++) {
    const n = list[q];
    const i = n % W;
    if (i + 1 < W) step(n, n + 1);
    if (i > 0) step(n, n - 1);
    if (n + W < W * D) step(n, n + W);
    if (n - W >= 0) step(n, n - W);
  }
  const nearCell = (p) => {
    const c = cellOf(p);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (reach[c + a + b * W]) return c + a + b * W;
    return -1;
  };
  const missing = Object.keys(world.places).filter((k) => nearCell(world.places[k]) < 0);
  add("access", "Every place reachable on foot from the plaza", !missing.length, missing.length ? "not: " + missing.join(", ") : Object.keys(world.places).length + " places");
  // (how long a run from the plaza takes: the grid's steps go square by square, so × 0.8 for the way a person cuts corners)
  const minutes = {};
  for (const k of Object.keys(world.places)) {
    const c = nearCell(world.places[k]);
    if (c >= 0) minutes[k] = Math.round((far[c] * STEP * 0.8) / RUN / 6) / 10;
  }
  const longest = Math.max(0, ...Object.values(minutes));
  add("walk", "Every place a short run from the plaza", longest <= 8, Object.keys(minutes).map((k) => k + " " + minutes[k]).join(", ") + " minutes (at most 8)");
  // (the buildings' spots: on land, level enough to build on)
  const bad = [];
  for (const p of world.spots) {
    if (p.sky || p.water) continue; // (Event Island floats; a waterfall's foot is in its river)
    let lo = Infinity;
    let hi = -Infinity;
    for (let a = -p.r; a <= p.r; a += 2)
      for (let b = -p.r; b <= p.r; b += 2) {
        if (a * a + b * b > p.r * p.r) continue;
        const y = world.heightAt(p.x + a, p.z + b);
        lo = Math.min(lo, y);
        hi = Math.max(hi, y);
      }
    if (lo < 0.05 || (p.level && hi - lo > 0.6)) bad.push(p.id + " (" + (lo < 0.05 ? "in the water" : (hi - lo).toFixed(1) + " m uneven") + ")");
  }
  add("spots", "The buildings' spots on land and level", !bad.length, bad.length ? bad.join(", ") : world.spots.length + " spots");
  // (what grows: never on the roads, in the water or in the houses; nothing from the shop. On every piece a road or river crosses)
  const pieces = new Set();
  for (const line of world.roads.concat(world.rivers)) for (const [x, z] of line.pts) pieces.add(Math.floor(x / 16) + "," + Math.floor(z / 16));
  let wrong = 0;
  let looked = 0;
  for (const key of pieces) {
    const [cx, cz] = key.split(",").map(Number);
    for (const o of world.objectsIn(cx, cz)) {
      if (!/^nature\.(tree|pine|rock|bush|log|stump)/.test(o.a)) continue;
      looked++;
      const x = cx * 16 + o.x;
      const z = cz * 16 + o.z;
      const t = world.kindAt(x, z, world.heightAt(x, z), 0);
      if (t === "." || t === "p") wrong++;
    }
  }
  add("plants", "Trees and rocks off the roads and out of the water", wrong === 0, wrong ? wrong + " of " + looked + " in the way" : looked + " checked by the roads and rivers");
  // (the same seed: the same world, here and there)
  const other = again(world.seed);
  let same = true;
  for (let k = 0; k < 400; k++) {
    const x = X0 + ((k * 7919) % EXPLORE.width);
    const z = Z0 + ((k * 104729) % EXPLORE.depth);
    if (other.heightAt(x, z) !== world.heightAt(x, z)) same = false;
  }
  for (const key of [...pieces].slice(0, 40)) {
    const [cx, cz] = key.split(",").map(Number);
    if (JSON.stringify(other.objectsIn(cx, cz)) !== JSON.stringify(world.objectsIn(cx, cz))) same = false;
  }
  add("same", "The same seed makes the same world", same, same ? "heights and things checked" : "different!");
  return {
    ok: checks.every((c) => c.ok),
    checks,
    grid: { W, D, X0, Z0, h, kind, biome, slope, reach },
    numbers: { land: land / (W * D), steep: steep / land, woods: woods / land, houses: world.houses, roads: world.roads.length, rivers: world.rivers.length, spots: world.spots.length, minutes },
  };
}

// ----- The report's maps: one layer, a picture (W × D, RGBA) -----
export const EXPLORE_LAYERS = [
  ["ground", "Ground"],
  ["height", "Height"],
  ["slope", "Slope"],
  ["water", "Water"],
  ["woods", "Woods"],
  ["kept", "Roads and spots"],
];
export function exploreLayer(world, layer) {
  const g = world.check().grid;
  const { W, D, X0, Z0, h, kind, biome, slope } = g;
  const px = new Uint8ClampedArray(W * D * 4);
  const ground = { 46: [100, 142, 145], 115: [214, 196, 161], 112: [198, 185, 163], 107: [168, 162, 148], 103: [137, 155, 100], 100: [150, 118, 84], 119: [240, 244, 246] };
  const tan20 = Math.tan((20 * Math.PI) / 180);
  for (let n = 0; n < W * D; n++) {
    let c = ground[kind[n]] || ground[103];
    const sea = kind[n] === 46;
    if (layer === "height" && !sea) {
      const t = Math.min(1, Math.max(0, h[n]) / 200);
      c = [60 + t * 180, 90 + t * 150, 60 + t * 160];
    } else if (layer === "slope" && !sea) c = slope[n] > tan20 ? [200, 80, 60] : slope[n] > 0.0875 ? [230, 190, 90] : [130, 175, 110];
    else if (layer === "water") c = sea ? [70, 130, 170] : [225, 220, 205];
    else if (layer === "woods" && !sea) c = biome[n] === 102 ? [61, 96, 69] : biome[n] === 99 ? [150, 170, 165] : [205, 215, 170];
    else if (layer === "kept" && !sea) c = kind[n] === 112 || kind[n] === 107 ? [200, 120, 60] : biome[n] === 111 ? [240, 200, 110] : [215, 220, 200];
    px.set([c[0], c[1], c[2], 255], n * 4);
  }
  if (layer === "kept") {
    // (the buildings' spots: a red disc each; Event Island's, in the sky, purple)
    for (const p of world.spots) {
      const r = Math.max(2, p.r / STEP);
      const ci = (p.x - X0) / STEP;
      const cj = (p.z - Z0) / STEP;
      for (let j = Math.floor(cj - r); j <= cj + r; j++)
        for (let i = Math.floor(ci - r); i <= ci + r; i++) {
          if (i < 0 || j < 0 || i >= W || j >= D || (i - ci) ** 2 + (j - cj) ** 2 > r * r) continue;
          px.set(p.sky ? [150, 100, 200, 255] : [205, 60, 70, 255], (j * W + i) * 4);
        }
    }
  }
  return { w: W, h: D, pixels: px };
}
