// Sunrise World: a world on screen. From its saved pieces (chunks of 16 × 16
// tiles) and its land (terrain.js) to the 3D scene: the ground, the things,
// the nature, and the little extras (grass tufts and flowers, worked out from
// the tiles, so they don't need saving). It can change while it's open
// (Build: paint and raise tiles, add, move, turn and remove things); it knows
// which pieces changed, for saving.
//   const shown = await showWorld(canvas, { chunks, quality, assetsBase, … })
// A chunk's data: { v: 1, tiles: 256 letters (". " sea, s sand, g grass,
// p path, d soil, k stone, f wood floor; row by row), heights: 256 digits
// (0 … 9 steps up; left out when all 0), objects: [{ a: asset id, x, z
// (tiles, in the chunk), r: turn (radians), w: how wide (tiles) }] }; the
// land's own pieces are v: 2 with smooth: 1 (their heights from the land's
// corners, not steps).
// Things of the same kind are drawn in one go (instancing), so a hundred
// chairs cost about the same as one. It also says where things are, for
// walking: the ground's height at any spot, footprints (bumps) and seats.

import { makeGround as makeGroundState, TILE_KINDS, MAX_LEVEL, pkey } from "../physics/ground.js";
import { natureShapes, actorShapes, placed as placeShapes, bridgeShapes, dockTop, grownFoot, settleY, slicesOf as slicesFrom, placeCollision, gap as gapOf, footOf as footFrom, surfaceGrid, surfaceTop, WALK_THROUGH, REACH, BRIDGE } from "../physics/shapes.js";
import { createWorldView, makeGround, makeSmoothGround, THREE, LEVEL, groundHeight, themes, seasonTheme, makeGrow, growIn } from "./engine3d.js";
import { makeFarLand } from "./far-land.js";
import { lawn } from "./paint.js";
import { drawnVariant, trees, pines, rocks, flowers, grass, grassFar, bushes, ferns, mushrooms, logs, stumps, reeds, lilies, waterfalls, plants, bedSoil, modelTriangles, dock, loadNature, pottedShrub, prepareTreeCards, setCardGlow, natureVariants } from "./nature.js";
import { loadRegistry, template } from "./assets.js";
import { seeded, hash01 } from "../util/random.js";
import { cottageModel } from "./cottage.js";
import { mergeByMaterial } from "../util/geometry.js";
import { mergeGeometries } from "../../vendor/three/BufferGeometryUtils.js";
import { makeFarThings } from "./far-things.js";
import { actorItems, isActor, makeActor, vehicleOf, glowsAtNight } from "./actors.js";
import { isAnimal, animalBox, animalOnWater } from "./animals.js";
import { isHomeChunk, makeRoomWalls, HOME } from "./home.js";
import { kitLook, kitItems, isRoof, roofMaterials } from "./kits.js";
import { linkedItems, isLinked, linkedLook, screenMesh, blankTexture, pictureTexture } from "./linked.js";

export const CHUNK = 16;
export { MAX_LEVEL }; // (physics/ground.js: mountains up to 9 steps high)
export const MAX_THINGS = 600; // (your home, and a world without the big land: in all)
export const MAX_PER_PIECE = 200; // (the big world: in each piece of 16 × 16 tiles)
export const paints = [
  { id: "g", name: "Grass", colour: "#8ed46b" },
  { id: "s", name: "Sand", colour: "#f4dca6" },
  { id: "p", name: "Path", colour: "#e3c193" },
  { id: "d", name: "Soil", colour: "#9c6b45" },
  { id: "k", name: "Stone", colour: "#c4beb7" },
  { id: "f", name: "Wood floor", colour: "#d9a066" },
  { id: ".", name: "Water", colour: "#4fc0e0" },
];
const FURNITURE_FIT = 0.75; // (furniture, next to you: the size it should be)
const SEAT_FORWARD = 0.14; // (where you sit: this much in front of the seat's middle)
const kinds = TILE_KINDS; // (physics/ground.js)
const growers = { "nature.tree": trees, "nature.pine": pines, "nature.rock": rocks, "nature.bush": bushes, "nature.flowers": flowerPatches, "nature.fern": ferns, "nature.mushrooms": mushrooms, "nature.log": logs, "nature.stump": stumps, "nature.reeds": reeds, "nature.lily": lilies, "nature.waterfall": waterfalls, "nature.plant": plants, "nature.border": borders };
// (one model of a kind: "nature.tree@willow" → ["nature.tree", "willow"]; the
// plain id: any of its models, picked by where it is)
const variantOf = (id) => {
  const m = /^(nature\.[a-z]+)@([a-z_]+)$/.exec(id || "");
  return m ? [m[1], m[2]] : [id, undefined];
};
const baseOf = (id) => variantOf(id)[0];
const growerOf = (id) => growers[baseOf(id)];
// (small things you walk through: no bump)
// (little things only drawn on the pieces near you: too small to see further off)
const nearOnly = new Set(["nature.flowers", "nature.plant", "nature.border", "nature.lily"]);
const walkThrough = WALK_THROUGH; // (physics/shapes.js)
// The things made in code (the rest are in assets/world/registry.json)
// (each model of a kind on its own, first; then the mixed ones)
const variantItems = [];
for (const [kind, base, w] of [["tree", "nature.tree", 1], ["pine", "nature.pine", 1.1], ["bush", "nature.bush", 1], ["flower", "nature.flowers", 1], ["rock", "nature.rock", 1], ["log", "nature.log", 1], ["stump", "nature.stump", 1], ["lily", "nature.lily", 1], ["plant", "nature.plant", 1]])
  for (const [name, words] of natureVariants[kind]) variantItems.push({ id: base + "@" + name, name: words, category: "nature", w });
// (whole flower beds: a mix of garden plants in natural layers, put down in one go)
const bedItems = [
  { id: "nature.border@cottage", name: "Cottage flower bed", category: "nature", w: 1 },
  { id: "nature.border@lavender", name: "Lavender bed", category: "nature", w: 1 },
  { id: "nature.border@wild", name: "Wildflower bed", category: "nature", w: 1 },
];
export const madeItems = [
  ...bedItems,
  ...variantItems,
  { id: "nature.tree", name: "Mixed trees", category: "nature", w: 1 },
  { id: "nature.pine", name: "Mixed pines", category: "nature", w: 1.1 },
  { id: "nature.bush", name: "Mixed bushes", category: "nature", w: 1 },
  { id: "nature.flowers", name: "Mixed flowers", category: "nature", w: 1 },
  { id: "nature.rock", name: "Mixed rocks", category: "nature", w: 1 },
  { id: "nature.fern", name: "Fern", category: "nature", w: 1 },
  { id: "nature.mushrooms", name: "Mushrooms", category: "nature", w: 1 },
  { id: "nature.log", name: "Fallen log", category: "nature", w: 1 },
  { id: "nature.stump", name: "Tree stump", category: "nature", w: 1 },
  { id: "nature.reeds", name: "Reeds", category: "nature", w: 1 },
  { id: "nature.waterfall", name: "Rock waterfall", category: "nature", w: 1 },
  ...kitItems.map((k) => Object.assign({ w: 1 }, k)),
  { id: "sunrise.cottage", name: "Cottage", category: "build", w: 1 },
  { id: "sunrise.dock", name: "Dock", category: "build", w: 6 },
  ...linkedItems.map((k) => Object.assign({ w: 1 }, k)),
  ...actorItems.map((k) => Object.assign({ w: 1 }, k)),
];
// A thing's rules (phase 7): "when you talk to this…": how you use it (or null)
export function ruleVerb(e) {
  for (const s of Array.isArray(e.b) ? e.b : []) {
    const first = s && Array.isArray(s.blocks) && s.blocks[0];
    if (first && first.type === "w_use") return (first.f && first.f.verb) || "use";
  }
  return null;
}
const round2 = (v) => Math.round(v * 100) / 100;

// A patch of flowers: a few, the same every time for the same spot
// A flower bed (My Land redesign Part 1 stage 5): about 2.6 × 1.4 m of garden
// plants in natural layers, tall at the back, low at the front, nudged and
// varied, no box; turned and sized with the bed. Its own random numbers (from
// where it is), so it never changes. v: which mix
const bedMixes = {
  cottage: [["foxglove", "rose", "grass"], ["rose", "lavender", "daisy"], ["daisy", "groundcover", "lavender"]],
  lavender: [["grass", "lavender", "lavender"], ["lavender", "lavender", "daisy"], ["lavender", "groundcover", "daisy"]],
  wild: [["foxglove", "grass", "grass"], ["daisy", "grass", "lavender"], ["groundcover", "daisy", "daisy"]],
};
// (Lantern Cove's beds (its section 05): full pockets of dusty pink, lavender and cream, no foxgloves (they read as
// pink sticks), more plants, four rows, no bare soil showing)
const coveMixes = {
  cottage: [["rose", "rose", "lavender"], ["rose", "daisy", "lavender"], ["daisy", "groundcover", "rose"], ["groundcover", "daisy", "groundcover"]],
  lavender: [["lavender", "lavender", "rose"], ["lavender", "daisy", "lavender"], ["daisy", "lavender", "groundcover"], ["groundcover", "groundcover", "daisy"]],
  wild: [["daisy", "lavender", "rose"], ["rose", "daisy", "daisy"], ["groundcover", "daisy", "lavender"], ["groundcover", "groundcover", "daisy"]],
};
function borders(spots, look) {
  const all = [];
  for (const s of spots) {
    const mixes = look && look.cove ? coveMixes : bedMixes;
    const mix = mixes[s.v] || mixes.cottage;
    const r = seeded(Math.floor(s.x * 977 + s.z * 131 + 29));
    const k = s.size || 1;
    const c = Math.cos(s.turn || 0);
    const n = Math.sin(s.turn || 0);
    mix.forEach(function (row, ri) {
      const lz = mix.length > 3 ? -0.5 + ri * 0.34 : -0.45 + ri * 0.45; // (back row first, the tallest)
      const count = mix.length > 3 ? 7 : ri === 0 ? 4 : 5;
      for (let q = 0; q < count; q++) {
        const lx = -1.15 + (q + 0.5) * (2.3 / count) + (r() - 0.5) * 0.3;
        const dz = lz + (r() - 0.5) * 0.25;
        const x = s.x + (lx * c + dz * n) * k;
        const z = s.z + (-lx * n + dz * c) * k;
        const y = s.ground ? s.ground(x, z) : null;
        all.push({ x, z, y: y === null || y === undefined ? s.y : y, size: k * (0.8 + r() * 0.4), turn: r() * 6.28, v: row[Math.floor(r() * row.length)] });
      }
    });
  }
  const group = new THREE.Group();
  group.add(plants(all, look));
  if (!(look && look.cove)) group.add(bedSoil(spots, look));
  return group;
}
function flowerPatches(spots) {
  const all = [];
  for (const s of spots) {
    const r = seeded(Math.floor(s.x * 977 + s.z * 131 + 7));
    for (let n = 0; n < 7; n++) all.push({ x: s.x + (r() - 0.5) * 0.8 * s.size, z: s.z + (r() - 0.5) * 0.8 * s.size, y: s.y, size: 1, turn: r() * 6, v: s.v });
  }
  return flowers(all);
}
// (shapes made for one layer only: thrown away with it)
const throwAway = (g) => g.traverse((o) => o.isMesh && (o.geometry.dispose(), o.isInstancedMesh && o.dispose()));

// The files every map needs, started before the map itself is known (core/screen.js prepare): showWorld
// waits for the same ones, so one that fails says so there
export function startLoading(base, quality) {
  loadRegistry(base).catch(() => {});
  loadNature(base, quality || "high");
}

export async function showWorld(canvas, options) {
  const step = options.step || (() => {}); // (how far opening has got: the speed readout)
  // (your home inside the cottage is a chunk of its own: shown on its own, never on the island)
  // (home: one room at a time; options.home is the room's chunk (16 the living room), or true)
  const home = Boolean(options.home);
  const room = home ? (typeof options.home === "number" ? options.home : HOME) : null;
  const ours = (options.chunks || []).filter((c) => (home ? isHomeChunk(c) && c.cx === room : !isHomeChunk(c)));
  // (each room's name and its doorways: kept as they are when it's saved)
  const roomInfo = home && ours[0] && ours[0].data ? { room: ours[0].data.room || null, doors: ours[0].data.doors && typeof ours[0].data.doors === "object" ? ours[0].data.doors : {} } : null;
  let wallpaper = home && ours[0] && ours[0].data && typeof ours[0].data.wall === "string" ? ours[0].data.wall : "cream";
  // Part 3, the big world: the open land is worked out near you (options.land,
  // js/world/terrain.js), a piece at a time as you go, and put away again when
  // you've gone; a saved piece (options.chunks: only the ones that were
  // changed) is shown instead of the worked-out one. Your home: its one room,
  // all at once (and a world without options.land: all its pieces, as before).
  const land = !home && options.land ? options.land : null;
  const savedData = new Map(); // "cx,cz" → a saved piece's data (shown when you're near it)
  const since = {}; // "cx,cz" → when it was last saved (careful saving); not there: never saved
  for (const c of ours) {
    savedData.set(c.cx + "," + c.cz, land && land.adopt ? land.adopt(c.cx, c.cz, c.data || {}) : c.data || {}); // (your land: a piece saved before it was 2 km, fitted on)
    if (c.updated_at) since[c.cx + "," + c.cz] = c.updated_at;
  }
  // The edges, in tiles: the whole world's (the big world: 16 km), or all the pieces'
  let [minI, minJ, maxI, maxJ] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const c of ours) {
    minI = Math.min(minI, c.cx * CHUNK);
    minJ = Math.min(minJ, c.cz * CHUNK);
    maxI = Math.max(maxI, (c.cx + 1) * CHUNK);
    maxJ = Math.max(maxJ, (c.cz + 1) * CHUNK);
  }
  if (!ours.length) [minI, minJ, maxI, maxJ] = [0, 0, CHUNK, CHUNK];
  const N = land ? 96 : Math.max(maxI - minI, maxJ - minJ, CHUNK); // (how big it feels: the camera, the fog)
  if (land) [minI, minJ, maxI, maxJ] = land.bounds.map((c) => c * CHUNK); // (your own land: 256 tiles; the big world: 8 km)
  const half = home ? minI + CHUNK / 2 : CHUNK; // (home: its middle is the scene's middle; the world: tile 16, 16)
  const themeName = options.theme === "seasons" ? seasonTheme() : themes[options.theme] ? options.theme : "meadow";
  const themeLook = themes[themeName];
  const entries = [];
  // The pieces shown now: { cx, cz, kinds: 256 letters, levels (steps), and,
  // smooth (the open land): corners (its heights), biome, lift (raised or
  // lowered, where you changed it) }
  // (the ground, as walking feels it: physics/ground.js, the same in Node's checks; drawn here)
  const ground = makeGroundState({ land, home, half });
  const store = ground.store;
  let waterDirty = true; // (the ground changed: the water's depth worked out again; refreshWater)
  const extrasCache = new Map(); // (each piece's grass, worked out: pkey → { stamp, tufts, blooms, shrubs, blossoms, fronds }; refreshExtras)
  // (a piece came or went: its neighbours' grass edges, and the water, worked out again)
  const pieceChanged = function (cx, cz) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) extrasCache.delete(pkey(cx + a, cz + b));
    waterDirty = true;
  };
  const { pieceAt, local, letterAt, kindAt, levelAt, liftOf, naturalLetter, cornerAt, topAt } = ground;
  // (your home's rooms are pieces of their own at these places: out in the world, they can't be built on)
  // (options.readOnly: the big world, the same for everyone: to explore, not to change)
  const editable = (p) => Boolean(p) && !options.readOnly && !(land && isHomeChunk(p));
  const smoothShore = Boolean(land && land.isle && land.isle.smoothShore);
  const scene = (x, z) => [x - half, z - half];
  // The water's depth near you, for its look (see-through shallows, foam at the
  // shore): the ground's top under 128 × 128 tiles round you. Where a stepped
  // island has sea: shallow next to land, deep further out

  let waterAt = "";
  function refreshWater() {
    if (home || !view.waterDepth) return;
    const whereNow = land && land.far === false ? "whole" : String(middle);
    if (!waterDirty && whereNow === waterAt) return; // (nothing under the water changed: as it is (docs/PERFORMANCE.md))
    waterDirty = false;
    waterAt = whereNow;
    // (your island: all of it, every coast, whichever piece you're in; the big world: 128 tiles round you)
    const whole = Boolean(land && land.far === false);
    const SIZE = whole ? Math.min(256, Math.ceil(Math.max(maxI - minI, maxJ - minJ) / CHUNK) * CHUNK) : 128;
    const PER = whole ? Math.max(1, Math.floor(256 / SIZE)) : 1; // (two samples a tile on a 128 m island: the shore drawn finely; the big world: one, it's redone often)
    const ci = whole || !middle ? Math.round((minI + maxI) / 2) : middle[0] * CHUNK + 8;
    const cj = whole || !middle ? Math.round((minJ + maxJ) / 2) : middle[1] * CHUNK + 8;
    const i0 = ci - SIZE / 2;
    const j0 = cj - SIZE / 2;
    const heights = new Float32Array(SIZE * PER * SIZE * PER);
    const row = function (b) {
      for (let a = 0; a < SIZE * PER; a++) {
        const i = i0 + Math.floor(a / PER);
        const j = j0 + Math.floor(b / PER);
        const p = pieceAt(i, j);
        let y;
        if (p && p.corners) y = topAt(i0 + (a + 0.5) / PER, j0 + (b + 0.5) / PER);
        else if (kindAt(i, j)) y = 0.4;
        else y = kindAt(i + 1, j) || kindAt(i - 1, j) || kindAt(i, j + 1) || kindAt(i, j - 1) ? -0.15 : -1.4;
        heights[b * SIZE * PER + a] = y;
      }
    };
    const job = { done: false };
    waterJob = job;
    const finish = () => {
      job.done = true;
      if (waterJob === job) waterJob = null;
      view.waterDepth(heights, i0 - half, j0 - half, SIZE, PER);
    };
    // (the first time: all at once, so the water's right from the start; after that, a few rows a frame,
    // about 4 ms each, so painting never makes a hitch (docs/PERFORMANCE.md: no big job in one frame))
    if (!waterShown) {
      waterShown = true;
      for (let b = 0; b < SIZE * PER; b++) row(b);
      return finish();
    }
    let b = 0;
    const slice = function () {
      if (waterJob !== job || stopped) return; // (a newer one started, or the island's gone)
      const end = performance.now() + 4;
      while (b < SIZE * PER && performance.now() < end) row(b++);
      if (b < SIZE * PER) requestAnimationFrame(slice);
      else finish();
    };
    slice();
  }
  let waterJob = null; // (the water's depth being worked out, a few rows a frame)
  let waterShown = false;
  // A piece's tiles and things, from its data (saved, or worked out)
  function readPiece(cx, cz, data) {
    const fresh = ground.readPiece(cx, cz, data);
    pieceChanged(cx, cz);
    for (const e of fresh) entries.push(e);
    return fresh;
  }
  // The big world: how far the land is shown round you (pieces each way), and
  // how far real trees are (further off: simpler ones, a lot lighter)
  let reach = land ? Math.max(2, Math.min(8, options.distance || { low: 3, medium: 4, high: 5 }[options.quality || "high"] || 4)) : 0;
  // (an island (no far-off land): all of it is shown, wherever you are; on a bigger one (Lantern Cove, 192 m), the
  // pieces round you as far as its far edge: from your house, 5 each way missed its west and north coasts' last 16 m)
  const whole = land && land.far === false && land.bounds ? Math.max(land.bounds[2] - land.bounds[0], land.bounds[3] - land.bounds[1]) : 0;
  if (whole > 11) reach = whole;
  // The grass round you (docs/ASSET_GUIDELINES.md section 9, rules 6 to 9; how games do it: Ghost of Tsushima's near and
  // far blades, thinning toward the edge, the field a terrain texture past it; Breath of the Wild's grass and its
  // stand-ins tinted to the ground): all of it to GRASS[0] m; thinning to the far grass's thickness by GRASS[1]; there
  // the near tufts give way to the far ones (meadow_tuft_far: 15 triangles, bigger, fewer); none by GRASS[2], where the
  // far-off lawn (paint.js lawn) already looks like them. Flowers, small bushes and ferns: to GRASS[1]
  const GRASS = { low: [8, 16, 30], medium: [10, 22, 45], high: [10, 30, 60] }[options.quality || "high"] || [10, 22, 45];
  const FAR_GRASS = options.quality === "low" ? 0.2 : 0.3; // (the far grass's thickness: this much of the near tufts; phones: fewer)
  const FAR_TUFT = options.quality === "low" ? 1.8 : 1.5; // (and each this much bigger)
  // (the real leafy things, trees and bushes: within a circle round you (tiles); further off, their pictures. Leafy trees are heavy, with their shadows)
  // (docs/ASSET_GUIDELINES.md §9: by size on screen. Measured from you, not from the middle of your piece: from
  // there, at a piece's edge a tree 13 m from you was a picture. Bigger trees (w) stay real further off.)
  const TREES = { low: 16, medium: 24, high: 30 }[options.quality || "high"] || 24;
  const TREES_STEP = options.quality === "low" ? 5 : 8; // (the lists of what's sent to be drawn: redone each time you've gone this far, tiles; what shows is worked out every picture)
  const LOD_BAND = 6; // (metres over which a thing's close version gives way to its far one)
  const LOD_AHEAD = TREES_STEP + 1; // (how much further both lists reach, for walking on before they're redone)
  // (the grass, flowers, small bushes and ferns round you: redone more often (cheap: each one's model and place kept),
  // so the ones sent ahead, at no size yet, are few)
  const EXTRAS_STEP = 3;
  let extrasAt = null; // (where you were when they were last worked out: scene)
  let middle = null; // (the piece you're on: [cx, cz])
  let treesAt = [16, 16]; // (the real trees' circle's middle, tiles)
  if (land) {
    // (the first pieces: round where you'll start, all at once)
    const at = options.near || { x: 16, z: 16 };
    middle = [Math.floor(at.x / CHUNK), Math.floor(at.z / CHUNK)];
    treesAt = [at.x, at.z];
    for (let dz = -reach; dz <= reach; dz++)
      for (let dx = -reach; dx <= reach; dx++) {
        const [cx, cz] = [middle[0] + dx, middle[1] + dz];
        if (land.inside(cx, cz)) readPiece(cx, cz, savedData.get(cx + "," + cz) || land.chunk(cx, cz).data);
      }
  } else for (const c of ours) readPiece(c.cx, c.cz, c.data);

  // (an island bigger than 128 m (Lantern Cove, 192): the sea's sheet twice its size, so wherever you look from, its far coast has sea)
  const bigIsle = land && land.isle && land.isle.map && land.isle.map.size > 128 ? land.isle.map.size : 0;
  const view = await createWorldView(canvas, { quality: options.quality, indoor: home, waterSize: bigIsle ? bigIsle * 2 : 160 });
  const grow = makeGrow(); // (grass and flowers growing in round you, this view's: engine3d.js growIn)
  grow.lodBand.value = LOD_BAND;
  grow.tint = lawn.tint; // (arriving tufts: the far-off lawn's colour where they are)
  view.onTick(() => (grow.you.value.copy(view.controls.target), lawn.you.value.copy(view.controls.target)));
  const windowGlass = new Set(); // (the houses' window glass, found as they come in: warmWindows)
  // (the big world: the far-off land, out to the fog; the fog starts past the land near you)
  // (the Explore world, 4 × 3 km: coarser squares, out further, so its mountains and landmarks show from far off (docs/design/EXPLORE_WORLD_PRD.md, stage 3))
  const wide = Boolean(land && land.isle && land.isle.landmarks);
  const farLand =
    land && land.far !== false
      ? makeFarLand(land, wide ? { cells: { low: 100, medium: 160, high: 200 }[options.quality || "high"] || 160, step: 16, grass: themeLook.grass[0] } : { cells: { low: 48, medium: 80, high: 160 }[options.quality || "high"] || 80, step: options.quality === "high" || !options.quality ? 8 : 16, grass: themeLook.grass[0] })
      : null;
  // (its landmarks, far off: one stand-in mesh for them all)
  const farThings = wide && farLand ? makeFarThings(land.isle.landmarks, { half, height: (x, z) => Math.max(land.look(x, z).h, -2.2) }) : null;
  // (an island bigger than 128 m: the fog pushed out with it (the 128 m island's, 77 to 182 m, × its size / 128), so its far side isn't lost in the haze)
  // (Lantern Cove: its harbour's water calmer than the open shore)
  if (land && land.isle && land.isle.harbour && view.waterCalm) view.waterCalm(land.isle.harbour.x - half, land.isle.harbour.z - half, land.isle.harbour.r);
  // (Lantern Cove: its pond's still water and where its falls land (section 08); none elsewhere)
  const still = land && land.isle && land.isle.stillWater;
  if (view.waterPond) view.waterPond(still ? still.x - half : 0, still ? still.z - half : 0, still ? still.rx : 0, still ? still.rz : 0, still ? still.splash[0] - half : 0, still ? still.splash[1] - half : 0);
  const fog = () => (farLand ? [Math.max((reach + 0.5) * CHUNK * 1.3, farLand.reach * 0.3), farLand.reach] : bigIsle ? [Math.round(bigIsle * 0.6), Math.round(bigIsle * 1.43)] : undefined);
  view.setLook({ theme: themeName, time: options.time, weather: options.weather, size: N, fog: fog() });
  setCardGlow(themeName === "storybook" || themeLook.story ? 0.25 : 0); // (far-off tree pictures: a little light of their own under the storybook light, and the presets B and C like it)
  if (farLand) view.scene.add(farLand.mesh);
  if (farThings) view.scene.add(farThings.mesh);
  view.controls.target.set(0, 0.4, 0);
  view.controls.maxDistance = N * 1.6;
  const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
  const far = aspect < 1 ? Math.min(2.4, 0.95 / aspect) : 1;
  view.camera.position.set(N * 0.55 * far, N * 0.5 * far, N * 0.7 * far);
  view.controls.update();

  // ----- The ground (one piece per chunk: a change only builds its own piece again) and its little extras -----
  const groundMeshes = new Map(); // "cx,cz" → its piece of ground
  let groundBuilds = 0;
  function refreshGround(keys) {
    for (const key of keys || [...store.values()].map((p) => p.cx + "," + p.cz)) {
      const [cx, cz] = key.split(",").map(Number);
      const p = store.get(pkey(cx, cz));
      if (!p) continue;
      const old = groundMeshes.get(key);
      if (old) {
        view.scene.remove(old);
        old.traverse((o) => o.isMesh && o.geometry.dispose()); // (and its paving stones)
      }
      let mesh;
      if (p.corners) {
        // (smooth: its corners worked out once for this build, one past each edge so the shading and colours flow on into the next piece)
        const [i0, j0] = [cx * CHUNK, cz * CHUNK];
        const ys = new Float32Array(19 * 19);
        for (let b = -1; b <= CHUNK + 1; b++) for (let a = -1; a <= CHUNK + 1; a++) ys[(b + 1) * 19 + a + 1] = cornerAt(i0 + a, j0 + b);
        // (the tiles round it, even in a piece not shown yet: the land's own, from the seed)
        const unshown = function (i, j) {
          const [ci, cj] = [Math.floor(i / CHUNK), Math.floor(j / CHUNK)];
          if (!land.inside(ci, cj) || land.isHome(ci, cj)) return null;
          return { tiles: land.chunk(ci, cj).data.tiles, biome: land.biome(ci, cj), n: (j - cj * CHUNK) * CHUNK + (i - ci * CHUNK) };
        };
        const kindNear = function (i, j) {
          const letter = letterAt(i0 + i, j0 + j);
          if (letter !== null) return kinds[letter] || null;
          const u = unshown(i0 + i, j0 + j);
          return u ? kinds[u.tiles[u.n]] || null : undefined; // (undefined: not known)
        };
        const biomeNear = function (i, j) {
          const q = pieceAt(i0 + i, j0 + j);
          if (q) return q.biome ? q.biome[local(q, i0 + i, j0 + j)] : "m";
          const u = unshown(i0 + i, j0 + j);
          return u ? u.biome[u.n] : "m";
        };
        // (where the land lays stone paving on its paths: the benchmark garden's)
        const paved = land && land.paved ? (i, j) => land.paved(i0 + i + 0.5, j0 + j + 0.5) : null;
        mesh = makeSmoothGround((a, b) => ys[(b + 1) * 19 + a + 1], kindNear, biomeNear, { theme: themeName, at: [i0, j0], half, paved, low: options.quality === "low" }).mesh;
      } else mesh = makeGround(N, kindAt, levelAt, { theme: themeName, from: [cx * CHUNK, cz * CHUNK], to: [(cx + 1) * CHUNK, (cz + 1) * CHUNK], half, indoor: home, deep: Boolean(land), low: options.quality === "low"}).mesh;
      groundMeshes.set(key, mesh);
      // (a piece of open sea has no ground to draw: kept, not drawn, so it costs nothing)
      if (mesh.geometry.attributes.position.count > 0) view.scene.add(mesh);
      groundBuilds++;
    }
    if (home) refreshWalls();
  }
  // (home: the walls round the floor, built again when the floor changes)
  let walls = null;
  function refreshWalls() {
    if (walls) {
      view.scene.remove(walls);
      walls.traverse((o) => o.isMesh && o.geometry.dispose());
    }
    walls = makeRoomWalls(kindAt, { minI, minJ, maxI, maxJ }, half, wallpaper);
    view.scene.add(walls);
  }
  const grounds = () => [...groundMeshes.values()];
  let extras = null;
  // (soft patches across the land, the same for everyone: where the grass is
  // lush, where flowers grow and which kind; 0 … 1)
  const patchNoise = function (x, z, seed) {
    const h = (a, b) => hash01(a, b, seed);
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    const u = (x - xi) * (x - xi) * (3 - 2 * (x - xi));
    const v = (z - zi) * (z - zi) * (3 - 2 * (z - zi));
    const a = h(xi, zi);
    const b = h(xi + 1, zi);
    const c = h(xi, zi + 1);
    const d = h(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  // (the little extras' triangles at most, for each picture quality: more and
  // the oldest thinned out evenly, so a phone stays smooth)
  // (triangles for the grass and flowers on the ground, each counted as its models really are: modelTriangles)
  // (models that didn't load: the grass made in code, counted the old way, with the old allowance)
  const EXTRAS_MADE = { low: 25000, medium: 170000, high: 380000 }[options.quality || "high"] || 170000;
  const EXTRAS_REAL = { low: 45000, medium: 220000, high: 450000 }[options.quality || "high"] || 220000;
  const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  // (timed: how long it takes shows with the speed (docs/PERFORMANCE.md))
  function refreshExtras() {
    const t0 = performance.now();
    refreshExtrasNow();
    if (view.job) view.job("grass, flowers and water", performance.now() - t0);
  }
  // (each piece's grass, flowers, bushes and ferns, worked out once: again only when it, its neighbours,
  // or the things on it change, or how near you it is (docs/PERFORMANCE.md: no big job in one frame))
  function refreshExtrasNow() {
    const tw = performance.now();
    refreshWater(); // (the water's look follows the ground)
    if (view.job) view.job("water", performance.now() - tw);
    const tg = performance.now();
    if (extras) {
      view.scene.remove(extras);
      throwAway(extras);
    }
    extras = new THREE.Group();
    const tufts = [];
    const blooms = [];
    const shrubs = [];
    const blossoms = []; // (flowering bushes by the paths)
    const fronds = [];
    const taken = new Set(entries.filter((e) => !/^(animal|pet)\.|^sunrise\.person/.test(e.a)).map((e) => Math.floor(e.x) + "," + Math.floor(e.z)));
    // (a thing that covers the ground (the registry's "covers": the farm's field): no grass or flowers on any tile under
    // it, even partly, not only its middle one; the pieces it reaches are worked out again when it comes, goes or moves)
    const covering = [];
    for (const e of entries) {
      const lk = looks.get(e.a);
      if (!lk || !lk.item || !lk.item.covers) continue;
      const f = footOf(e);
      const ci = f.x + half;
      const cj = f.z + half;
      const reach = Math.ceil(Math.hypot(f.hx, f.hz)) + 1;
      const c = Math.cos(f.r);
      const sn = Math.sin(f.r);
      const half1 = 0.5 * (Math.abs(c) + Math.abs(sn)); // (a tile's half width along the thing's own sides, however it's turned)
      const tiles = [];
      for (let j = Math.floor(cj - reach); j <= Math.floor(cj + reach); j++)
        for (let i = Math.floor(ci - reach); i <= Math.floor(ci + reach); i++) {
          const dx = i + 0.5 - ci;
          const dz = j + 0.5 - cj;
          if (Math.abs(dx * c - dz * sn) <= f.hx + half1 && Math.abs(dx * sn + dz * c) <= f.hz + half1) tiles.push([i, j]);
        }
      for (const [i, j] of tiles) taken.add(i + "," + j);
      covering.push({ e, tiles });
    }
    // (where the grass grows long on your land: round rocks, trees, logs, stumps and fences)
    const tallBy = new Set(entries.filter((e) => /^nature\.(rock|tree|pine|log|stump)|fence/.test(e.a)).map((e) => Math.floor(e.x) + "," + Math.floor(e.z)));
    const q = view.quality.extras;
    const calm = Boolean(land && land.isle); // (an island from the island maker: js/world/island.js)
    // (Lantern Cove (its brief's section 02): a short lawn, its look in the ground's paint; no grass tufts (the product
    // owner: they didn't fit the lawn), no wild bushes or flowers: the ground on its own)
    const cove = Boolean(themeLook.cove);
    // (the big world: only on the pieces near you, fewer further off)
    const GRASS_END = Math.min(GRASS[2], reach * CHUNK); // (no further than the land round you is shown)
    const DETAIL = Math.ceil(GRASS_END / CHUNK);
    const pieces = [...store.values()].filter((p) => !middle || Math.max(Math.abs(p.cx - middle[0]), Math.abs(p.cz - middle[1])) <= DETAIL);
    // (what's on each piece and round its edge, as a short string: things put down or taken away change it)
    const onPiece = new Map();
    for (const e of entries) {
      if (/^(animal|pet)\.|^sunrise\.person/.test(e.a)) continue; // (they walk about: not where the grass grows)
      const fx = Math.floor(e.x);
      const fz = Math.floor(e.z);
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = pkey(Math.floor((fx + a) / CHUNK), Math.floor((fz + b) / CHUNK));
        onPiece.set(k, (onPiece.get(k) || "") + e.a.length + ":" + fx + "," + fz + ";");
      }
    }
    for (const c of covering) {
      const mark = "c" + c.e.a.length + ":" + round2(c.e.x) + "," + round2(c.e.z) + "," + round2(c.e.r) + ";";
      for (const k of new Set(c.tiles.map(([i, j]) => pkey(Math.floor(i / CHUNK), Math.floor(j / CHUNK))))) onPiece.set(k, (onPiece.get(k) || "") + mark);
    }
    let reused = 0;
    for (const p of pieces) {
      // (every piece worked out in full, wherever it is: how much of it shows is by each tuft's own distance from you, below)
      const near = 1;
      const stamp = q + "|" + (onPiece.get(pkey(p.cx, p.cz)) || "");
      const kept0 = extrasCache.get(pkey(p.cx, p.cz));
      if (kept0 && kept0.stamp === stamp) {
        tufts.push(...kept0.tufts);
        blooms.push(...kept0.blooms);
        shrubs.push(...kept0.shrubs);
        blossoms.push(...kept0.blossoms);
        fronds.push(...kept0.fronds);
        reused++;
        continue;
      }
      const from = [tufts.length, blooms.length, shrubs.length, blossoms.length, fronds.length];
      for (let a = 0; a < CHUNK; a++)
        for (let b = 0; b < CHUNK; b++) {
          const i = p.cx * CHUNK + a;
          const j = p.cz * CHUNK + b;
          if (p.kinds[b * CHUNK + a] !== "g" || taken.has(i + "," + j)) continue;
          const r = seeded(i * 7919 + j * 104729 + 1);
          const [x, z] = scene(i, j);
          const y = p.corners ? 0 : topAt(i, j);
          const at = (ox, oz) => (p.corners ? topAt(i + ox, j + oz) : y);
          const biome = p.biome ? p.biome[b * CHUNK + a] : "m";
          const dry = biome === "d" ? 0.35 : biome === "a" || biome === "c" ? 0.6 : 1;
          // (lush patches: thick grass; thin between them)
          const lush = patchNoise(i / 9, j / 9, 7) * 0.7 + patchNoise(i / 3.3, j / 3.3, 9) * 0.3;
          // (next to a path, sand or paving: the grass spills over its edge)
          const edge = sides.find(([di, dj]) => /[psk]/.test(letterAt(i + di, j + dj) || ""));
          // (a dirt path's edge, out on the open land: thick with flowers, bushes and tall grass, like a garden walk;
          // not on an island from the island maker: short grass by its paths, little planted there (its rules, section 6))
          const walk = Boolean(p.corners && !calm && edge && letterAt(i + edge[0], j + edge[1]) === "p");
          // (and a little further from it, up its banks: still thick, with flowering bushes)
          const bank = Boolean(p.corners && !calm && !walk && sides.some(([di, dj]) => letterAt(i + di * 2, j + dj * 2) === "p" || letterAt(i + di * 3, j + dj * 3) === "p"));
          const spot = function (spill) {
            let ox = r();
            let oz = r();
            if (spill && edge) {
              // (pushed towards the edge, a little over it)
              if (edge[0]) ox = edge[0] > 0 ? 0.45 + ox * 0.75 : 0.55 - ox * 0.75;
              else oz = edge[1] > 0 ? 0.45 + oz * 0.75 : 0.55 - oz * 0.75;
            }
            return [ox, oz];
          };
          // (your land: kept shorter by paths and paving; longer by rocks, trees and fences: once a tile)
          const mine = Boolean(land && land.personal);
          const kept = mine && sides.some(([di, dj]) => /[pk]/.test(letterAt(i + di, j + dj) || "")); // (next to a path or paving)
          const byThing = mine && sides.some(([di, dj]) => tallBy.has(i + di + "," + (j + dj)));
          const tuftCount = cove ? 0 : Math.floor(((0.8 + 6.5 * lush * lush) * dry * near + (edge ? 2 : 0) + (walk ? 2 : 0) + (bank ? 1.5 : 0)) * q + r());
          for (let k = 0; k < tuftCount; k++) {
            const [ox, oz] = spot(k < 2);
            // (the big world: tall, bright clumps by its paths; your land: as worked out above)
            // (every number drawn every time, whatever is nearby: so putting a rock or a fence down never moves the flowers round it)
            const grow = r();
            const longer = r();
            if (cove) {
              const wide = 0.85 + r() * 0.4;
              const turn = r() * 6;
              tufts.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: wide, tall: kept ? 0.18 + grow * 0.08 : biome === "f" ? 0.62 + grow * 0.2 : 0.34 + grow * 0.12, turn, keep: r() }); // (14 cm tufts at 0.34 to 0.46: about 4 to 7 cm)
              continue;
            }
            tufts.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: (0.75 + r() * 0.55 + lush * 0.45 + (!kept && (walk || bank) ? 0.5 + grow * 0.4 : 0)) * (kept ? 0.7 : 1), turn: r() * 6, keep: r(), v: byThing && !kept && longer < 0.6 ? "meadow_tuft_tall" : undefined });
          }
          // (flowers in patches: one kind to a patch, the kind changing across the land)
          const f = patchNoise(i / 7 + 40, j / 7 + 40, 11);
          const from = biome === "o" ? 2 : calm ? 0.7 : biome === "m" ? 0.58 : biome === "f" ? 0.7 : 0.8; // (the island maker's islands: its own flower patches, fewer wild ones)
          const bloomCount = cove ? 0 : Math.floor((f > from ? ((f - from) / (1 - from)) * 7 * dry : 0) * near * (0.5 + 0.5 * q) + (edge && r() < 0.25 ? 1 : 0) + (walk ? 2.5 * near : 0) + (bank ? 1.5 * near : 0) + r() * 0.6);
          // (along a path the kinds mix in little clumps; elsewhere one kind to a patch)
          const kind = Math.floor(patchNoise(i / (walk ? 2.5 : 13) + 80, j / (walk ? 2.5 : 13) + 80, 13) * 9);
          for (let k = 0; k < bloomCount; k++) {
            const [ox, oz] = spot(k === 0);
            blooms.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: 0.85 + r() * 0.35, turn: r() * 6, v: kind, keep: r() });
          }
          // (the open land, near you, on computers and tablets: small bushes in the
          // lushest places and along the paths; ferns on the forest floor)
          if (!p.corners || q < 0.5 || cove) continue;
          if (r() < (lush > 0.7 ? 0.08 : 0.01) + (edge ? 0.06 : 0)) {
            const ox = 0.2 + r() * 0.6;
            const oz = 0.2 + r() * 0.6;
            shrubs.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: 0.5 + r() * 0.4, turn: r() * 6, keep: r() });
          }
          // (by a path and up its banks: flowering bushes in clumps here and there, white, red, coral and yellow)
          if ((walk || bank) && r() < (walk ? 0.6 : 0.45) * Math.min(1, Math.max(0, (patchNoise(i / 5 + 20, j / 5 + 20, 17) - 0.55) / 0.2))) { // (in separate clumps, open grass between: never a row along the path)
            const ox = 0.15 + r() * 0.7;
            const oz = 0.15 + r() * 0.7;
            blossoms.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: 0.8 + r() * 0.55, turn: r() * 6, v: r() < 0.5 ? 2 : 3, keep: r() }); // (v: the flowering bushes, hydrangea and blossom)
          }
          if (biome === "f" && r() < 0.3) {
            const ox = r();
            const oz = r();
            fronds.push({ x: x + ox, z: z + oz, y: at(ox, oz), size: 0.75 + r() * 0.5, turn: r() * 6, keep: r() });
          }
        }
      extrasCache.set(pkey(p.cx, p.cz), { stamp, tufts: tufts.slice(from[0]), blooms: blooms.slice(from[1]), shrubs: shrubs.slice(from[2]), blossoms: blossoms.slice(from[3]), fronds: fronds.slice(from[4]) });
    }
    if (view.job) view.job("grass: where (" + reused + " of " + pieces.length + " pieces kept)", performance.now() - tg);
    const tm = performance.now();
    // (too many for this device: each kind thinned out evenly)
    // (each piece its own share of the allowance, by how near it is: so a piece
    // coming or going never thins out the plants on the others)
    const EXTRAS = modelTriangles("grass") ? EXTRAS_REAL : EXTRAS_MADE;
    // (how thick it grows, by its own distance from you: the same sums as engine3d.js growPatch. Each copy has its own
    // fixed number (keep): it's there while the thickness where it is is over it, so walking on, a few come or go)
    const [FULL, SWITCH] = GRASS;
    const thickOf = function (d, fd) {
      if (d <= FULL) return 1;
      if (d <= SWITCH) return 1 + (fd - 1) * Math.pow((d - FULL) / (SWITCH - FULL), 1.5);
      const from = GRASS_END - 0.3 * (GRASS_END - SWITCH);
      const t = Math.min(1, Math.max(0, (d - from) / (GRASS_END - from)));
      return fd * (1 - t * t * (3 - 2 * t));
    };
    const thick = (d) => thickOf(d, 0);
    const you = view.controls.target;
    // (drawn every picture on the graphics card, by where you are then (engine3d.js growIn); worked out here only every
    // EXTRAS_STEP, so the ones you might walk up to before then are sent too, not shown yet)
    const AH = EXTRAS_STEP + 1;
    grow.band.value.set(FULL, SWITCH, GRASS_END, FAR_GRASS);
    grow.ground.value.set((themeLook && themeLook.grass && themeLook.grass[0]) || 0x8ed46b); // (the lawn's colour: what they come in as)
    // (the far-off lawn: as a field with its tufts looks from afar. Measured in the game (a patch of My Land's meadow,
    // its tufts shown and hidden, in linear light): 0.91, 0.90, 0.88 of the bare lawn)
    lawn.tint.value.set(0.91, 0.9, 0.88);
    lawn.band.value.set(FULL, SWITCH, GRASS_END);
    lawn.on.value = middle && !cove && modelTriangles("grass") ? 1 : 0;
    extrasAt = [you.x, you.z];
    const distOf = (s) => Math.hypot(s.x - you.x, s.z - you.z);
    const thickAt = (s) => (middle ? thick(distOf(s) - AH) : 1);
    // (the allowance: each piece its own share, by its own contents only, so a piece coming or going never thins the others)
    let weights = 0;
    // (how many pieces' worth of near grass, flowers and bushes is sent, the ones a step ahead too: the same sums as
    // the lists below, over the ground round you, a sample every 2 m; so what's sent is the allowance, whatever the bands)
    for (let z = -SWITCH - AH; z <= SWITCH + AH; z += 2)
      for (let x = -SWITCH - AH; x <= SWITCH + AH; x += 2) {
        const d = Math.hypot(x, z);
        if (d <= SWITCH + AH) weights += (thickOf(Math.max(0, d - AH), FAR_GRASS) * 4) / (CHUNK * CHUNK);
      }
    weights = Math.max(weights, 1);
    // (the near tufts' allowance as before; the far ones, cheap, on top: counted in the budget check)
    const pieceOf = (s) => Math.floor((s.x + half) / CHUNK) + "," + Math.floor((s.z + half) / CHUNK);
    const costs = new Map();
    const add = (list, each) => list.forEach((s) => costs.set(pieceOf(s), (costs.get(pieceOf(s)) || 0) + each));
    // (what one of each really costs: the meadow tufts are about 90 triangles, not the old 19)
    add(tufts, modelTriangles("grass") || 19);
    add(blooms, modelTriangles("flower") || 110);
    add(shrubs, modelTriangles("bush") || 600);
    add(blossoms, modelTriangles("bush", [2, 3]) || 600); // (always the flowering bushes)
    add(fronds, modelTriangles("fern") || 175);
    const shares = new Map();
    for (const [key, cost] of costs) shares.set(key, Math.min(1, EXTRAS / weights / Math.max(1, cost)));
    let share = 1;
    for (const v of shares.values()) share = Math.min(share, v);
    const kept = function (list) {
      const out = [];
      for (const s of list) {
        const mine = shares.get(pieceOf(s)) || 0;
        if (!(s.keep < mine * thickAt(s))) continue;
        s.fade = middle ? s.keep / mine : undefined; // (its own number: shown while the thickness where it is is over it)
        out.push(s);
      }
      return out;
    };
    const look = Object.assign({ low: options.quality === "low" }, themeLook);
    const put = function (list, make, like, shadows = true) {
      const some = kept(list);
      if (!some.length) return;
      const made = make(some, like || look);
      if (!shadows) made.traverse((m) => (m.castShadow = false));
      made.traverse((m) => m.isInstancedMesh && m.userData.fades && growIn(m, m.userData.fades, grow));
      extras.add(made);
    };
    // (the grass: the near tufts out to where they give way, the far ones from there to the end; the same tufts, the same
    // numbers, so across the change each is one or the other, the far one in its place, a little bigger)
    const grassParts = function () {
      const near = [];
      const farOnes = [];
      for (const s of tufts) {
        const mine = shares.get(pieceOf(s)) || 0;
        if (!middle) {
          if (s.keep < mine) near.push(Object.assign(s, { fade: undefined }));
          continue;
        }
        const d = distOf(s);
        const ahead = Math.max(0, d - AH);
        s.fade = s.keep / Math.max(0.0001, mine);
        if (d <= SWITCH + AH && s.keep < mine * thickOf(ahead, FAR_GRASS)) near.push(s);
        if (d >= SWITCH - LOD_BAND - AH && d <= GRASS_END + AH && s.keep < mine * thickOf(Math.max(ahead, SWITCH), FAR_GRASS)) {
          const f = s._far || (s._far = Object.assign({}, s, { size: s.size * FAR_TUFT, v: undefined }));
          f.fade = s.fade;
          farOnes.push(f);
        }
      }
      const add = function (list, make, mode) {
        if (!list.length) return;
        const made = make(list, look);
        made.traverse((m) => (m.castShadow = false));
        made.traverse((m) => m.isInstancedMesh && m.userData.fades && growIn(m, m.userData.fades, grow, mode));
        extras.add(made);
      };
      add(near, grass, "grassNear");
      add(farOnes, grassFar, "grassFar");
    };
    grassParts();
    put(blooms, flowers);
    put(shrubs, bushes);
    put(blossoms, bushes, Object.assign({}, look, { blooms: [0xffffff, 0xfff6ee, 0xff5a4e, 0xff8a6e, 0xffd84a] }), false); // (hundreds: no shadows)
    put(fronds, ferns);
    extras.userData.counts = { grass: tufts.length, flowers: blooms.length, bushes: shrubs.length + blossoms.length, ferns: fronds.length, share };
    view.scene.add(extras);
    if (view.job) view.job("grass: drawing it", performance.now() - tm);
  }

  // ----- The things: how each kind looks (loaded once) -----
  await loadRegistry(options.assetsBase);
  await loadNature(options.assetsBase, options.quality || "high"); // (the real trees, bushes and rocks: once; made in code if they can't load)
  step("nature");
  prepareTreeCards(view.renderer); // (far-off trees: pictures of the leafy trees, for this view)
  const looks = new Map(); // id → { parts, box, lift, sized, bumps, sit, item, roof }
  // A model's top surface, to walk on (how games collide with shapes that aren't boxes): its solid triangles (not its
  // see-through cards: moss, grass, leaves) laid onto a 20 cm grid seen from above, each square keeping the highest
  // point over it. In the model's own metres; where nothing is, -Infinity
  // A model's top surface, to walk on: physics/shapes.js surfaceGrid, from its solid triangles (not its see-through
  // cards: moss, grass, leaves)
  const surfaceOf = function (parts, box) {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const c = new THREE.Vector3();
    return surfaceGrid(function (fn) {
      for (const p of parts) {
        const m = p.material;
        if (!m || m.transparent || m.alphaTest > 0) continue;
        const pos = p.geometry.attributes.position;
        const idx = p.geometry.index;
        const count = idx ? idx.count : pos.count;
        for (let i = 0; i + 2 < count; i += 3) {
          a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(p.matrix);
          b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(p.matrix);
          c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(p.matrix);
          fn(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
        }
      }
    }, box);
  };
  // (Lantern Cove's warm stone: these materials of registry models multiplied by these colours, as copies)
  // (linear multipliers: the arch's stone lifted from its dark grey to a warm pale limestone, its bright moss softened)
  const coveWarm = { ruin_stone: [1.95, 1.8, 1.5], ruin_moss: [1, 0.64, 0.2] };
  const warmedCopies = new Map();
  const warmed = (m) => {
    if (!warmedCopies.has(m)) {
      const c = m.clone();
      c.color.multiply(new THREE.Color(...coveWarm[m.name]));
      warmedCopies.set(m, c);
    }
    return warmedCopies.get(m);
  };
  // A thing's parts, one for each material: parts sharing a material are joined into one
  // (a fountain of eleven pieces in three materials: three things to draw for all of them, not eleven)
  const partsOf = function (group) {
    group.updateMatrixWorld(true);
    const byMaterial = new Map();
    group.traverse(function (o) {
      if (!o.isMesh) return;
      if (!byMaterial.has(o.material)) byMaterial.set(o.material, []);
      byMaterial.get(o.material).push({ geometry: o.geometry, material: o.material, matrix: o.matrixWorld.clone() });
    });
    const parts = [];
    for (const [material, list] of byMaterial) {
      const names = (g) => Object.keys(g.attributes).sort().join();
      // (only when they're alike: the same kinds of corner data; never a part with several materials)
      if (list.length < 2 || Array.isArray(material) || list.some((p) => names(p.geometry) !== names(list[0].geometry) || Object.keys(p.geometry.morphAttributes || {}).length)) {
        parts.push(...list);
        continue;
      }
      // (shared corners kept when they all have them: fewer corners to work out)
      const indexed = list.every((p) => p.geometry.index);
      const joined = mergeGeometries(list.map((p) => (indexed ? p.geometry.clone() : p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone()).applyMatrix4(p.matrix)), false);
      if (joined) parts.push({ geometry: joined, material, matrix: new THREE.Matrix4(), own: true });
      else parts.push(...list);
    }
    return parts;
  };
  async function ensure(id) {
    if (looks.has(id)) return looks.get(id);
    let look;
    if (growerOf(id) || id === "sunrise.dock") look = { made: true };
    else if (id === "city.bush") {
      // (the old pointed cone in a pot: now a round shrub in a terracotta pot, on every island)
      const g = pottedShrub();
      look = { parts: partsOf(g), box: new THREE.Box3().setFromObject(g), lift: 0, sized: false };
    } else if (id === "sunrise.cottage") {
      // (a colour preset's cottage: a terracotta roof, cream frames, softer flowers.
      // On a copy of the model with copies of its materials: the model is shared,
      // and Classic and the other themes must get it as it is)
      const house = themeLook.house;
      const shared = await cottageModel(options.assetsBase);
      const g = house ? shared.clone(true) : shared;
      if (house)
        g.traverse(function (m) {
          if (!m.isMesh || !m.material || !house[m.material.name]) return;
          const want = house[m.material.name];
          m.material = m.material.clone();
          if (Array.isArray(want)) m.material.color.setRGB(want[0], want[1], want[2]);
          else m.material.color.setHex(want);
        });
      look = { parts: partsOf(g), box: new THREE.Box3().setFromObject(g), lift: 0, sized: false };
    } else if (/^custom\./.test(id)) {
      // (your own model, built by Model Maker from its parts, with its drawings on: options.customModel)
      const made = options.customModel ? await options.customModel(id.slice(7)) : null;
      if (!made) throw new Error("No such model: " + id);
      const data = { seat: made.seat };
      const g = mergeByMaterial(made.model);
      const box = new THREE.Box3().setFromObject(g);
      const tall = box.max.y - box.min.y || 1;
      const deep = box.max.z - box.min.z || 1;
      const seat = data.seat && Number.isFinite(Number(data.seat.y)) ? { y: (Number(data.seat.y) - box.min.y) / tall, z: -((box.min.z + box.max.z) / 2) / deep } : null;
      look = { parts: partsOf(g), box, lift: Math.max(0, -box.min.y), sized: false, sit: seat, custom: true };
    } else if (isActor(id)) {
      // (a person: about the size of you; the others: measured once)
      let box;
      if (/^sunrise\.person_/.test(id)) box = new THREE.Box3(new THREE.Vector3(-0.3, 0, -0.3), new THREE.Vector3(0.3, 1.3, 0.3));
      else if (id === "sunrise.lantern") box = new THREE.Box3(new THREE.Vector3(-0.18, 0, -0.18), new THREE.Vector3(0.46, 2.3, 0.18)); // (its model's size, tools/blender/models/lantern.py: the code one measured now is smaller)
      else if (isAnimal(id)) box = animalBox(id); // (an animal: about its size, before it's loaded)
      else box = new THREE.Box3().setFromObject(makeActor(id, options.assetsBase).object);
      look = { actor: true, box, lift: 0, sized: false };
    } else if (isLinked(id)) {
      const k = linkedLook(id);
      look = { linked: true, base: k.group, screen: k.screen, bumps: k.bumps, usable: k.usable, box: new THREE.Box3().setFromObject(k.group), lift: 0, sized: false };
    } else if (/^kit\./.test(id) || id === "city.bench") {
      // (the old city bench is shown as the cosy bench: every island's bench looks cosy)
      const k = await kitLook(id === "city.bench" ? "kit.bench" : id, options.assetsBase);
      look = { parts: partsOf(k.group), box: new THREE.Box3().setFromObject(k.group), lift: 0, sized: false, bumps: k.bumps.length ? k.bumps : null, roof: isRoof(id), sit: k.sit || null, collision: k.collision || null };
    } else {
      const t = await template(id);
      // (raise: a registry item drawn that far above the ground, in metres: a lantern hanging from a beam, one on a wall)
      const raise = t.item && Number.isFinite(Number(t.item.raise)) ? Number(t.item.raise) : 0;
      // (bumps: where it stops you, as boxes in its own metres (an arch's posts, a gate's posts: you walk between them));
      // without, its outline at your height)
      const bumps = t.item && Array.isArray(t.item.bumps) && t.item.bumps.length ? t.item.bumps : null;
      // (collide: "surface": you walk on the model's own shape (a cliff, boulders, slopes), not on boxes)
      const surface = t.item && t.item.collide === "surface" ? surfaceOf(t.parts, t.box) : null;
      // (Lantern Cove: the old arch's stone a warm pale limestone and its moss softer, as its brief asks (section 09);
      // its own copies of those materials, so the model elsewhere is as it was)
      const parts = themeLook.cove ? t.parts.map((p) => (coveWarm[p.material && p.material.name] ? Object.assign({}, p, { material: warmed(p.material) }) : p)) : t.parts;
      look = { parts, box: t.box, lift: -t.box.min.y, raise, sized: true, sit: (t.item && t.item.sit) || null, item: t.item, bumps, surface, collision: t.collision };
    }
    looks.set(id, look);
    return look;
  }
  // How big a thing is drawn (models: to its width in tiles)
  const scaleOf = function (e, look) {
    if (!look.sized) return 1;
    const s = look.box.getSize(new THREE.Vector3());
    // (furniture: three quarters the size it was, so a table comes to your waist and a chair fits you)
    const fit = /^furniture\./.test(e.a) ? FURNITURE_FIT : 1;
    return ((e.w || (look.item && look.item.w) || 1) / Math.max(s.x, s.z, 0.01)) * fit;
  };
  // (on the ground; a dock and a boat (a sailboat too): at the sea)
  // (lily pads: on the water (its middle height), or on the ground where there's none)
  const settle = (e) => (e.y = settleY(e.a, baseOf(e.a), topAt(e.x, e.z), animalOnWater(e.a))); // (physics/shapes.js)
  const up = new THREE.Vector3(0, 1, 0);
  const matrixOf = function (e, look) {
    const [x, z] = scene(e.x, e.z);
    const k = scaleOf(e, look);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, e.y + (look.raise || 0), z), // (raise: in metres, whatever its size)
      new THREE.Quaternion().setFromAxisAngle(up, e.r), new THREE.Vector3(k, k, k));
    if (look.lift) m.multiply(new THREE.Matrix4().makeTranslation(0, look.lift, 0));
    return m;
  };

  // ----- Drawing them: one layer per kind -----
  const layers = new Map(); // id → Object3D
  const thingsGroup = new THREE.Group();
  view.scene.add(thingsGroup);
  const spotOf = function (e) {
    const [x, z] = scene(e.x, e.z);
    const spot = { x, z, y: e.y, size: e.w || 1, turn: e.r, v: variantOf(e.a)[1] }; // (v: one model of its kind, or any)
    // (a flower bed is wide: each of its plants on the ground where it is, on a slope too)
    if (baseOf(e.a) === "nature.border") spot.ground = (x, z) => shown.groundAt(x, z);
    return spot;
  };
  // (the layers some kinds of thing are drawn in: each once, the varieties of a grower together)
  const layerIds = (ids) => new Set([...ids].map((id) => (growerOf(id) ? baseOf(id) : id)));
  function refreshKind(id) {
    // (every kind of one grower drawn together: the mixed trees and each tree on its own, or the
    // three flower beds and the plants, share their models, each drawn once, not once a kind)
    const together = growerOf(id) ? baseOf(id) : null;
    if (together) id = together;
    const old = layers.get(id);
    if (old) {
      thingsGroup.remove(old);
      if (old.userData.own) throwAway(old);
      else if (old.userData.linked) old.traverse((o) => o.isMesh && o.geometry.type === "PlaneGeometry" && (o.geometry.dispose(), o.material.dispose()));
      else old.traverse((o) => o.isInstancedMesh && o.dispose());
    }
    layers.delete(id);
    const mine = entries.filter((e) => (together ? baseOf(e.a) === together : e.a === id) && !e._hidden && !e._dragging);
    const look = together ? { made: true } : looks.get(id);
    if (!mine.length || !look) return;
    let layer;
    if (look.actor) {
      // (each its own: they open, light up, turn…; kept between redraws)
      layer = new THREE.Group();
      for (const e of mine) {
        const holder = new THREE.Group();
        const [x, z] = scene(e.x, e.z);
        holder.position.set(x, e.y, z);
        holder.rotation.y = e.r;
        if (!e._actor) e._actor = makeActor(id, options.assetsBase);
        if (e._actor.setWorld) e._actor.setWorld((x, z) => shown.groundAt(x, z)); // (an animal: where it can go)
        holder.add(e._actor.object);
        layer.add(holder);
      }
      layer.userData.id = id;
      layers.set(id, layer);
      thingsGroup.add(layer);
      return;
    }
    if (growerOf(id)) {
      const look = Object.assign({ low: options.quality === "low" }, themeLook);
      if (middle) {
        // (the big world: real ones on the pieces near you; further off, simpler (lighter) ones; little flowers: only near)
        const close = [];
        const further = [];
        const [mx, mz] = treesAt;
        // (Lantern Cove: few enough trees and bushes that all of them are the real ones, never flat far-off stand-ins)
        const allNear = Boolean(land && land.isle && land.isle.allNear);
        // (docs/ASSET_GUIDELINES.md §9: where each changes, by its size (a tree twice as tall looks as big twice as far
        // off); across a band LOD_BAND wide both its close and far versions are drawn, blended pixel by pixel each
        // picture on the graphics card by where you are then (engine3d.js growIn, "near" and "far"). Worked out here
        // only every TREES_STEP, so both lists reach LOD_AHEAD further than the band: never a switch in one picture)
        const changeAt = (e) => TREES * Math.min(1.6, Math.max(1, e.w || 1));
        const fadeOf = new Map();
        for (const e of mine) {
          if (allNear) {
            close.push(e);
            continue;
          }
          const d = Math.hypot(e.x - mx, e.z - mz);
          const r = changeAt(e);
          fadeOf.set(e, r);
          if (d <= r + LOD_AHEAD) close.push(e);
          if (d >= r - LOD_BAND - LOD_AHEAD) further.push(e);
        }
        const spotsOf = (list) => list.map((e) => Object.assign(spotOf(e), { fade: fadeOf.get(e) }));
        const blend = (made, mode) => made.traverse((m) => m.isInstancedMesh && m.userData.fades && growIn(m, m.userData.fades, grow, mode));
        layer = new THREE.Group();
        if (close.length) {
          const real = growerOf(id)(spotsOf(close), look);
          blend(real, "near");
          layer.add(real);
        }
        if (further.length && !nearOnly.has(baseOf(id))) {
          const simple = growerOf(id)(spotsOf(further), Object.assign({}, look, { far: true }));
          simple.traverse((o) => o.isMesh && (o.castShadow = false));
          blend(simple, "far");
          layer.add(simple);
        }
      } else layer = growerOf(id)(mine.map(spotOf), look);
      layer.userData.own = true;
    } else if (look.linked) {
      // (each shows its own picture: one by one, not all in one go)
      layer = new THREE.Group();
      for (const e of mine) {
        const holder = new THREE.Group();
        const [x, z] = scene(e.x, e.z);
        holder.position.set(x, e.y, z);
        holder.rotation.y = e.r;
        holder.add(look.base.clone());
        const glass = screenMesh(look.screen);
        glass.material.map = blankTexture();
        holder.add(glass);
        showLink(e, look, glass);
        layer.add(holder);
      }
      layer.userData.linked = true;
    } else if (id === "sunrise.dock") {
      layer = new THREE.Group();
      for (const e of mine) {
        const d = dock(e.w || 6);
        const [x, z] = scene(e.x, e.z);
        d.position.set(x, 0, z);
        d.rotation.y = e.r;
        layer.add(d);
      }
      layer.userData.own = true;
    } else {
      layer = new THREE.Group();
      for (const part of look.parts) {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, mine.length);
        mesh.castShadow = mesh.receiveShadow = true;
        // (not drawn when out of sight: their bounds are worked out again whenever one moves, placeInstance)
        mesh.userData.part = part;
        layer.add(mesh);
      }
      mine.forEach((e, n) => {
        e._n = n;
        placeInstance(e, layer, look);
      });
    }
    layer.userData.id = id;
    layers.set(id, layer);
    thingsGroup.add(layer);
    warmWindows(layer); // (a house come in: its windows lit at dusk or night, their own look by day: the glass is shared, maybe lit before)
  }
  // ----- What your Sunrise things show (phase 5) -----
  // options.links(ref, id) gives { picture, background } or { frames, fps }
  // or null (gone: a blank). Each picture is fetched once.
  const linkCache = new Map();
  const playing = []; // (TVs: their frames, swapped as time goes by)
  function linkTextures(e, look) {
    const key = e.a + "|" + (e.ref || "");
    if (!linkCache.has(key))
      linkCache.set(
        key,
        Promise.resolve(e.ref && options.links ? options.links(e.ref, e.a) : null)
          .then(function (got) {
            if (!got) return null;
            if (got.frames && got.frames.length) return { frames: got.frames.map((f) => pictureTexture(f, look.screen, got.background)), fps: got.fps || 8 };
            if (got.picture) return { frames: [pictureTexture(got.picture, look.screen, got.background)], fps: 0 };
            return null;
          })
          .catch(() => null),
      );
    return linkCache.get(key);
  }
  function showLink(e, look, glass) {
    linkTextures(e, look).then(function (got) {
      if (!got) return;
      glass.material.map = got.frames[0];
      glass.material.needsUpdate = true;
      if (got.frames.length > 1) playing.push({ glass, got });
    });
  }
  // (things that move: only near you are drawn and moved; far ones rest: a big island stays light)
  const near = options.quality === "low" ? 28 : 46;
  view.onTick(function (t, dt) {
    const c = view.controls.target;
    for (const e of entries) {
      if (!e._actor || e._hidden) continue;
      const [x, z] = scene(e.x, e.z);
      const close = Math.abs(x - c.x) < near && Math.abs(z - c.z) < near;
      // (a windmill, a landmark, stays in sight while its piece is loaded; only its sails rest when far)
      const seen = close || Boolean(e._actor.windmill);
      if (e._actor.object.visible !== seen) e._actor.object.visible = seen;
      if (close) e._actor.tick(dt || 0);
    }
    for (let n = playing.length - 1; n >= 0; n--) {
      const p = playing[n];
      if (!p.glass.parent || !p.glass.parent.parent) {
        playing.splice(n, 1); // (gone: moved or deleted)
        continue;
      }
      const frame = p.got.frames[Math.floor(t * p.got.fps) % p.got.frames.length];
      if (p.glass.material.map !== frame) p.glass.material.map = frame;
    }
  });

  const tmp = new THREE.Matrix4();
  function placeInstance(e, layer, look) {
    const m = matrixOf(e, look);
    for (const mesh of layer.children) {
      mesh.setMatrixAt(e._n, tmp.multiplyMatrices(m, mesh.userData.part.matrix));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null; // (worked out again when needed: picking)
    }
  }
  // A thing moved or turned: quick (just its own copy) when it can be
  function redraw(e) {
    const layer = layers.get(e.a);
    const look = looks.get(e.a);
    if (layer && look && look.parts && e._n !== undefined && layer.children[0] && e._n < layer.children[0].count) placeInstance(e, layer, look);
    else refreshKind(e.a);
  }

  // ----- Where things are: footprints, what stops you, seats -----
  // (a thing's box on the ground, turned with it, and how high it goes)
  function footOf(e) {
    const look = looks.get(e.a);
    const [x, z] = scene(e.x, e.z);
    const w = e.w || 1;
    // (nature: physics/shapes.js, a flower bed too)
    if (growerOf(e.a)) return grownFoot(baseOf(e.a), x, z, e.r, w, e.y);
    if (e.a === "sunrise.dock") return { x, z, r: e.r, hx: 0.7, hz: w / 2, y0: 0, y1: 0.45 };
    if (!look || !look.box) return { x, z, r: e.r, hx: 0.4, hz: 0.4, y0: e.y, y1: e.y + 1 };
    const k = scaleOf(e, look);
    const b = look.box;
    const cx = ((b.min.x + b.max.x) / 2) * k;
    const cz = ((b.min.z + b.max.z) / 2) * k;
    return {
      x: x + cx * Math.cos(e.r) + cz * Math.sin(e.r),
      z: z - cx * Math.sin(e.r) + cz * Math.cos(e.r),
      r: e.r,
      hx: ((b.max.x - b.min.x) / 2) * k,
      hz: ((b.max.z - b.min.z) / 2) * k,
      y0: e.y + (look.raise || 0) + (b.min.y + look.lift) * k,
      y1: e.y + (look.raise || 0) + (b.max.y + look.lift) * k,
    };
  }
  // Where a thing stops you when you walk: only the part at your height, so
  // you walk under a street lamp's arm, a sunshade or a sign (the model in
  // 24 slices, measured once; the slices lower than your head make its footprint)
  // (a model's outline in 24 slices of its height, measured once: physics/shapes.js)
  const slicesOf = function (look) {
    if (look.slices) return look.slices;
    const b = look.box;
    const v = new THREE.Vector3();
    look.slices = slicesFrom(function (fn) {
      for (const p of look.parts || []) {
        const at = p.geometry.attributes.position;
        if (!at) continue;
        for (let i = 0; i < at.count; i++) {
          v.fromBufferAttribute(at, i).applyMatrix4(p.matrix);
          fn(v.x, v.y, v.z);
        }
      }
    }, b.min.y, b.max.y - b.min.y || 1);
    return look.slices;
  };
  function bodyFoot(e) {
    const f = footOf(e);
    const look = looks.get(e.a);
    if (!look || !look.parts || growerOf(e.a)) return f;
    const k = scaleOf(e, look);
    const low = footFrom(slicesOf(look), look.box.max.y - look.box.min.y || 1, k);
    if (!low) return f; // (nothing low down: the whole of it)
    const [x, z] = scene(e.x, e.z);
    return Object.assign({}, f, { x: x + low.cx * Math.cos(e.r) + low.cz * Math.sin(e.r), z: z - low.cx * Math.sin(e.r) + low.cz * Math.cos(e.r), hx: low.hx, hz: low.hz });
  }
  const inFoot = function (f, x, z, margin) {
    const dx = x - f.x;
    const dz = z - f.z;
    const lx = dx * Math.cos(f.r) - dz * Math.sin(f.r);
    const lz = dx * Math.sin(f.r) + dz * Math.cos(f.r);
    return Math.abs(lx) <= f.hx + margin && Math.abs(lz) <= f.hz + margin;
  };
  const shown = { view, size: N, half, placed: [], bumps: [], seats: [], docks: [], usables: [], entries };
  function refreshBumps() {
    /** @type {any[]} */
    const bumps = [];
    const seats = [];
    /** @type {any[]} */
    const docks = [];
    const placed = [];
    const usables = [];
    /** @type {any[]} */
    const surfaces = [];
    // (the map's own unseen walls (a cliff's top edge): land.isle.walls, in tiles)
    for (const w of (land && land.isle && land.isle.walls) || []) {
      const [x, z] = scene(w.x, w.z);
      bumps.push({ x, z, r: w.r, hx: w.hx, hz: w.hz, top: w.top });
    }
    // (one thing's shapes; each tagged with the thing (of), so Build can show what stops you round it)
    const shapeOne = function (e) {
      const look = looks.get(e.a);
      if (!look) return;
      placed.push(e.a);
      if (e._hidden) return; // (hidden by a rule: not there)
      const [x, z] = scene(e.x, e.z);
      const w = e.w || 1;
      const verb = ruleVerb(e);
      if (verb) usables.push({ a: e.a, e, verb, bump: footOf(e) });
      if (look.actor) {
        if (vehicleOf(e.a)) usables.push({ a: e.a, e, verb: "ride", vehicle: vehicleOf(e.a), bump: footOf(e) });
        bumps.push(...placeShapes(actorShapes(e.a, e._actor && e._actor.isOpen), e, x, z, 1, e.y));
        return;
      }
      const kindOf = baseOf(e.a);
      // (nature: the pieces of the model drawn here, on this device: physics/shapes.js natureShapes)
      const natural = /^nature\./.test(kindOf) ? natureShapes(kindOf, x, z, e.r, w, e.y, drawnVariant(kindOf.slice(7), spotOf(e)) || variantOf(e.a)[1]) : null;
      if (natural) bumps.push(...natural);
      else if (walkThrough.has(kindOf) || look.roof) return;
      else if (e.a === "sunrise.dock") docks.push({ x, z, r: e.r, hx: 0.7, hz: w / 2, top: 0.38 });
      else if (e.a === "landmark.bridge_stone") {
        // (a stone bridge: you walk over its hump, between its parapets; BRIDGE in tools/blender/models/landmarks.py)
        const bridge = bridgeShapes(e, x, z, scaleOf(e, look)); // (physics/shapes.js)
        docks.push(bridge.dock);
        bumps.push(...bridge.walls);
      }
      else if (look.collision && !look.surface) {
        // (its own collision, built into the model (docs/COLLISION.md): its shapes, turned and sized with it)
        const k = scaleOf(e, look);
        bumps.push(...placeCollision(look.collision, e, x, z, k, e.y + (look.raise || 0) + look.lift * k));
      } else if (look.surface) {
        // (walked on as it's shaped: no boxes)
        const k = scaleOf(e, look);
        surfaces.push({ x, z, r: e.r, k, y0: e.y + (look.raise || 0) + look.lift * k, s: look.surface, reach: Math.hypot(look.box.max.x - look.box.min.x, look.box.max.z - look.box.min.z) * k });
      } else if (look.bumps) {
        if (look.usable && !verb) usables.push({ a: e.a, ref: e.ref || null, bump: footOf(e) });
        bumps.push(...placeShapes(look.bumps, e, x, z, look.sized ? scaleOf(e, look) : 1, e.y)); // (in its own metres, sized with it)
      } else if (e.a === "sunrise.cottage") {
        // (the walls and the doorstep, not the roof)
        bumps.push({ x: x + 0.225 * Math.sin(e.r), z: z + 0.225 * Math.cos(e.r), r: e.r, hx: 1.9, hz: 1.725, top: e.y + 4 });
        // (its door: go in, to your home)
        if (!home) usables.push({ a: e.a, e, verb: "enter", bump: { x: x + 1.75 * Math.sin(e.r), z: z + 1.75 * Math.cos(e.r), r: e.r, hx: 0.45, hz: 0.25 } });
      }
      // (else: no collision of its own: nothing at your height (a rug, a book): it stops nothing)
    };
    // (somewhere to sit (a bench, a chair), whatever its collision: its outline, a little forward of its middle)
    const seatOne = function (e) {
      const look = looks.get(e.a);
      if (!look || !look.sit || look.actor || e._hidden) return;
      const f = bodyFoot(e);
      const k = scaleOf(e, look);
      // (a little further forward than the seat's middle: sitting, your hips are behind your feet)
      const fwd = (look.box.max.z - look.box.min.z) * k * (look.sit.z || 0) + SEAT_FORWARD;
      seats.push({ a: e.a, x: f.x + fwd * Math.sin(e.r), z: f.z + fwd * Math.cos(e.r), y: f.y0 + (f.y1 - f.y0) * look.sit.y, r: e.r, bump: { x: f.x, z: f.z, r: f.r, hx: f.hx, hz: f.hz, top: f.y1 } });
    };
    for (const e of entries) {
      const [b0, s0, d0] = [bumps.length, surfaces.length, docks.length];
      shapeOne(e);
      seatOne(e);
      for (let i = b0; i < bumps.length; i++) bumps[i].of = e;
      for (let i = s0; i < surfaces.length; i++) surfaces[i].of = e;
      for (let i = d0; i < docks.length; i++) docks[i].of = e;
    }
    shown.bumps = bumps;
    shown.surfaces = surfaces;
    // (by piece, so walking only looks at the ones near you)
    const grid = new Map();
    for (const b of bumps) {
      // (under every piece it covers and 0.5 m round (you, the kart): a big one (a castle's wall) found from all along
      // it, and walking looks only at the piece it's in. A tree's leaves: the camera's, not walking's: not filed)
      if (b.soft) continue;
      const reach = (b.round || Math.hypot(b.hx || 0, b.hz || 0)) + 0.5;
      for (let cz = Math.floor((b.z - reach + half) / CHUNK); cz <= Math.floor((b.z + reach + half) / CHUNK); cz++)
        for (let cx = Math.floor((b.x - reach + half) / CHUNK); cx <= Math.floor((b.x + reach + half) / CHUNK); cx++) {
          const k = pkey(cx, cz);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(b);
        }
    }
    bumpGrid = grid;
    shown.usables = usables;
    shown.seats = seats;
    shown.docks = docks;
    shown.placed = placed;
  }

  // The top of a walked-on surface (a cliff's rock) at a spot (in the scene), or null: none there
  shown.surfaces = [];
  shown.surfaceAt = function (x, z) {
    let top = null;
    for (const f of shown.surfaces) {
      const y = surfaceTop(f, x, z); // (physics/shapes.js)
      if (y !== null && (top === null || y > top)) top = y;
    }
    return top;
  };
  // The ground's height at a spot (in the scene); null: the sea
  shown.groundAt = function (x, z) {
    for (const d of shown.docks) {
      const top = dockTop(d, x, z); // (physics/shapes.js: a bridge's hump too)
      if (top !== null) return top;
    }
    return ground.groundBelow(x, z);
  };
  // Shallow water you can wade into: the bottom under it (the scene), or null
  // (dry land, or too deep: over 0.6 m). On the smooth land, the
  // ground's own shape; painted water on steps, a knee-deep bottom
  shown.wadeAt = (x, z) => ground.wadeAt(x, z); // (physics/ground.js: wading up to 0.6 m deep)
  // What could stop you near a spot (the scene): the pieces round it
  let bumpGrid = new Map();
  const NONE = []; // (nothing near: one empty list, never changed)
  // The highest thing you could stand on at x, z: the ground, rock, or a shape's top (a cliff's, a deck's), never a
  // tree's leaves or a shape under another (arriving by a link stands you on it: core/screen.js)
  shown.topAt = function (x, z) {
    let top = shown.groundAt(x, z);
    const rock = shown.surfaceAt ? shown.surfaceAt(x, z) : null;
    if (rock !== null && (top === null || rock > top)) top = rock;
    for (const b of shown.bumpsNear(x, z)) if (!b.soft && !b.under && b.top < 60 && gapOf(b, x, z) <= 0 && (top === null || b.top > top)) top = b.top;
    return top;
  };
  shown.bumpsNear = function (x, z) {
    if (!land) return shown.bumps;
    return bumpGrid.get(pkey(Math.floor((x + half) / CHUNK), Math.floor((z + half) / CHUNK))) || NONE;
  };

  // ----- Building it all the first time -----
  const missing = new Set();
  await Promise.all([...new Set(entries.map((e) => e.a))].map((id) => ensure(id).catch(() => missing.add(id)))); // (a thing that isn't there any more: kept, not drawn)
  step("things");
  for (const e of entries) settle(e);
  refreshGround();
  refreshExtras();
  for (const id of layerIds(entries.map((e) => e.a))) refreshKind(id);
  refreshBumps();

  // ----- The big world: pieces come as you go, and go when you've gone -----
  const queue = []; // ([cx, cz, how far]: nearest first)
  let fresh = []; // (things that came: to settle and draw)
  const touched = new Set(); // (kinds of thing to draw again)
  let finishing = false;
  let stopped = false;
  let needsFinish = false;
  function loadPiece(cx, cz) {
    const t0 = performance.now();
    loadPieceNow(cx, cz);
    if (view.job) view.job("a piece of land", performance.now() - t0);
  }
  function loadPieceNow(cx, cz) {
    const key = cx + "," + cz;
    for (const e of readPiece(cx, cz, savedData.get(key) || land.chunk(cx, cz).data)) {
      fresh.push(e);
      touched.add(e.a);
    }
    refreshGround([key]);
    needsFinish = true;
  }
  function dropPiece(p) {
    const key = p.cx + "," + p.cz;
    if (dirty.has(key)) return false; // (changed, not saved yet: kept till it is)
    if (savedData.has(key) || since[key] !== undefined) savedData.set(key, shown.chunkData(p.cx, p.cz)); // (as it is now, for next time)
    const mesh = groundMeshes.get(key);
    if (mesh) {
      view.scene.remove(mesh);
      mesh.traverse((o) => o.isMesh && o.geometry.dispose()); // (and its paving stones)
      groundMeshes.delete(key);
    }
    let k = 0;
    for (const e of entries) {
      if (chunkKey(e.x, e.z) === key) {
        touched.add(e.a);
        if (e._actor) {
          if (e._actor.dispose) e._actor.dispose();
          delete e._actor;
        }
        continue;
      }
      entries[k++] = e;
    }
    entries.length = k;
    store.delete(pkey(p.cx, p.cz));
    pieceChanged(p.cx, p.cz);
    needsFinish = true;
    return true;
  }
  // (the camera's spot: the piece it's over is the middle; what's needed round it)
  function restream(force) {
    const t = view.controls.target;
    const cx = Math.floor((t.x + half) / CHUNK);
    const cz = Math.floor((t.z + half) / CHUNK);
    // (the real trees round you: their circle follows you, redone every few metres, not only on a new piece)
    const [tx, tz] = [t.x + half, t.z + half];
    if (force || Math.hypot(tx - treesAt[0], tz - treesAt[1]) > TREES_STEP) {
      treesAt = [tx, tz];
      for (const id of Object.keys(growers)) touched.add(id);
      needsFinish = true;
    }
    if (!force && middle[0] === cx && middle[1] === cz) return;
    middle = [cx, cz];
    queue.length = 0;
    for (let dz = -reach; dz <= reach; dz++)
      for (let dx = -reach; dx <= reach; dx++) {
        const [a, b] = [cx + dx, cz + dz];
        if (land.inside(a, b) && !store.has(pkey(a, b))) queue.push([a, b, dx * dx + dz * dz]);
      }
    queue.sort((p, q) => p[2] - q[2]);
    for (const p of [...store.values()]) if (Math.max(Math.abs(p.cx - cx), Math.abs(p.cz - cz)) > reach + 1) dropPiece(p);
    for (const id of Object.keys(growers)) touched.add(id); // (near and far trees: swapped over)
    needsFinish = true;
    placeFar();
  }
  async function finishStream() {
    finishing = true;
    needsFinish = false;
    const got = fresh;
    fresh = [];
    const ids = [...new Set(got.map((e) => e.a))].filter((id) => !looks.has(id) && !missing.has(id));
    await Promise.all(ids.map((id) => ensure(id).catch(() => missing.add(id))));
    if (stopped) return;
    for (const e of got) settle(e);
    const redo = [...touched];
    touched.clear();
    for (const id of layerIds(redo)) refreshKind(id);
    refreshBumps();
    refreshExtras();
    placeFar();
    finishing = false;
  }
  // (the far-off land: moved when you've gone a long way; a hole where the pieces near you are)
  function placeFar() {
    if (farLand) {
      const m = farLand.middle();
      if (!m || Math.max(Math.abs(m[0] - middle[0]), Math.abs(m[1] - middle[1])) > 6) farLand.centre(middle[0], middle[1], half);
      farLand.hole((cx, cz) => groundMeshes.has(cx + "," + cz));
    }
    if (farThings) farThings.hole((cx, cz) => groundMeshes.has(cx + "," + cz));
    let [a, b, c, d] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of store.values()) {
      a = Math.min(a, p.cx * CHUNK);
      b = Math.min(b, p.cz * CHUNK);
      c = Math.max(c, (p.cx + 1) * CHUNK);
      d = Math.max(d, (p.cz + 1) * CHUNK);
    }
    if (shown.bounds && store.size) Object.assign(shown.bounds, { minI: a, minJ: b, maxI: c, maxJ: d });
  }
  if (land) {
    // (starting somewhere else than the middle: the camera there too)
    if (options.near) {
      const [dx, dz] = scene(options.near.x, options.near.z);
      view.controls.target.x += dx;
      view.controls.target.z += dz;
      view.camera.position.x += dx;
      view.camera.position.z += dz;
      view.controls.update();
    }
    view.onTick(function () {
      if (finishing || stopped) return;
      restream(false);
      // (the grass round you: worked out again every few metres you go)
      const t = view.controls.target;
      if (!needsFinish && extrasAt && Math.hypot(t.x - extrasAt[0], t.z - extrasAt[1]) > EXTRAS_STEP) refreshExtras();
      // (a few pieces each picture, a few milliseconds' worth: no stutter)
      const budget = options.quality === "low" ? 4 : 8;
      const start = performance.now();
      while (queue.length && performance.now() - start < budget) {
        const [cx, cz] = queue.shift();
        if (!store.has(pkey(cx, cz))) loadPiece(cx, cz);
      }
      if (!queue.length && needsFinish) finishStream();
    });
  }

  // ----- Changing it (Build mode) -----
  const dirty = new Set();
  const chunkKey = (x, z) => Math.floor(x / CHUNK) + "," + Math.floor(z / CHUNK);
  const mark = function (x, z) {
    if (!editable(pieceAt(x, z))) return false;
    // (its grass and its neighbours' (their edges look 3 tiles across) are worked out again; and the water)
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) extrasCache.delete(pkey(cx + a, cz + b));
    waterDirty = true;
    return dirty.add(chunkKey(x, z));
  };

  // (a tile: its letter, and its level: steps up, or on the smooth land, how far it's raised or lowered)
  shown.tileAt = function (i, j) {
    const p = pieceAt(i, j);
    if (!p) return null;
    const n = local(p, i, j);
    return { kind: p.kinds[n], level: p.corners ? (p.lift ? p.lift[n] : 0) : p.levels[n], smooth: Boolean(p.corners) };
  };
  // Change tiles: [{ i, j, kind, level }] (either can be left out); true if anything changed
  shown.setTiles = function (list) {
    let changed = false;
    for (const t of list) {
      const p = pieceAt(t.i, t.j);
      if (!editable(p)) continue;
      const n = local(p, t.i, t.j);
      if (t.kind !== undefined && (kinds[t.kind] || t.kind === ".") && p.kinds[n] !== t.kind) {
        p.kinds[n] = t.kind;
        changed = true;
        mark(t.i, t.j);
      }
      if (t.level !== undefined && p.corners) {
        // (the smooth land: up or down from its own height, 18 steps each way)
        const lift = Math.max(-18, Math.min(17, Math.round(t.level)));
        if ((p.lift ? p.lift[n] : 0) !== lift) {
          p.lift = p.lift || new Int8Array(CHUNK * CHUNK);
          p.lift[n] = lift;
          changed = true;
          mark(t.i, t.j);
        }
      } else if (t.level !== undefined) {
        const level = Math.max(0, Math.min(MAX_LEVEL, t.level));
        if (p.levels[n] !== level) {
          p.levels[n] = level;
          changed = true;
          mark(t.i, t.j);
        }
      }
    }
    if (!changed) return false;
    // (only the pieces that changed, and the ones next door when a tile on the edge changed: their sides)
    const pieces = new Set();
    for (const t of list)
      for (const [di, dj] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) pieces.add(chunkKey(t.i + di, t.j + dj));
    refreshGround([...pieces]);
    // (things on those tiles move up or down with them; the smooth land: the tiles round them too)
    const near = new Set();
    for (const t of list) for (const [di, dj] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) near.add(t.i + di + "," + (t.j + dj));
    let moved = false;
    for (const e of entries)
      if (near.has(Math.floor(e.x) + "," + Math.floor(e.z))) {
        const y = e.y;
        settle(e);
        if (y !== e.y) {
          redraw(e);
          moved = true;
        }
      }
    if (moved) refreshBumps();
    return true;
  };
  shown.finishTiles = refreshExtras; // (after a whole stroke: the grass and flowers again)
  // Keep a place inside the world (tiles)
  const keepX = (v) => Math.max(minI, Math.min(maxI - 0.01, v));
  const keepZ = (v) => Math.max(minJ, Math.min(maxJ - 0.01, v));
  shown.ensure = ensure;
  shown.add = function (e) {
    if (!looks.get(e.a)) return false;
    if (land ? entries.filter((x) => chunkKey(x.x, x.z) === chunkKey(e.x, e.z)).length >= MAX_PER_PIECE : entries.length >= MAX_THINGS) return false;
    if (land && !editable(pieceAt(e.x, e.z))) return false;
    e.x = keepX(e.x);
    e.z = keepZ(e.z);
    e.r = e.r || 0;
    e.w = e.w || 1;
    settle(e);
    entries.push(e);
    mark(e.x, e.z);
    later(e.a);
    return true;
  };
  shown.remove = function (e) {
    const n = entries.indexOf(e);
    if (n < 0) return false;
    entries.splice(n, 1);
    if (e._actor) {
      if (e._actor.dispose) e._actor.dispose();
      delete e._actor;
    }
    mark(e.x, e.z);
    delete e._n;
    later(e.a);
    return true;
  };
  // Many changes in one go (a whole layout): hold(true), add and remove, hold(false); each
  // kind of thing is drawn again once at the end, not once a change
  let held = null;
  function later(id) {
    if (held) held.add(growerOf(id) ? baseOf(id) : id);
    else {
      refreshKind(id);
      refreshBumps();
    }
  }
  shown.hold = function (on) {
    if (on) {
      held = held || new Set();
      return;
    }
    const kinds = held;
    held = null;
    if (!kinds) return;
    for (const id of layerIds(kinds)) refreshKind(id);
    refreshBumps();
  };
  // Move, turn or resize: { x, z, r, w }; quick = while dragging (what stops you: worked out at the end)
  shown.change = function (e, to, quick) {
    mark(e.x, e.z);
    if (to.x !== undefined) e.x = keepX(to.x);
    if (to.z !== undefined) e.z = keepZ(to.z);
    if (to.r !== undefined) e.r = to.r;
    if (to.w !== undefined) e.w = to.w;
    if (to.n !== undefined) {
      if (to.n) e.n = String(to.n).slice(0, 30);
      else delete e.n;
    }
    if (to.b !== undefined) {
      if (Array.isArray(to.b) && to.b.length) e.b = to.b;
      else delete e.b;
    }
    if (to.ref !== undefined) {
      if (to.ref) e.ref = to.ref;
      else delete e.ref;
    }
    mark(e.x, e.z);
    settle(e);
    if (growerOf(e.a) && quick) dragGrower(e);
    else if (growerOf(e.a) || e.a === "sunrise.dock" || isLinked(e.a)) (letGo(), refreshKind(e.a));
    else redraw(e);
    if (!quick) refreshBumps();
  };
  // (dragging a tree, a bed…: its kind is drawn without it once, then only it, on a little layer of
  // its own, as it moves: not the whole island's trees again every moment; together again when you let go)
  let dragged = null;
  let dragLayer = null;
  function dragGrower(e) {
    if (dragged !== e) {
      letGo();
      dragged = e;
      e._dragging = true;
      refreshKind(e.a);
    }
    if (dragLayer) (thingsGroup.remove(dragLayer), throwAway(dragLayer));
    dragLayer = growerOf(e.a)([spotOf(e)], Object.assign({ low: options.quality === "low" }, themeLook));
    thingsGroup.add(dragLayer);
  }
  function letGo() {
    if (!dragged) return;
    const e = dragged;
    dragged = null;
    delete e._dragging;
    if (dragLayer) (thingsGroup.remove(dragLayer), throwAway(dragLayer));
    dragLayer = null;
    refreshKind(e.a);
  }
  shown.finishChange = function () {
    letGo();
    refreshBumps();
    refreshExtras();
  };
  shown.footOf = footOf;
  // The things whose footprint comes within `room` tiles of a spot (tiles)
  shown.thingsNear = function (x, z, room) {
    const [sx, sz] = scene(x, z);
    return entries.filter((e) => inFoot(footOf(e), sx, sz, room));
  };
  // A model changed (Model Maker): build it again, and every copy of it on the island
  shown.forget = async function (id) {
    const was = looks.get(id);
    if (was && was.parts) for (const p of was.parts) if (p.own) p.geometry.dispose(); // (the parts joined for it)
    looks.delete(id);
    missing.delete(id);
    try {
      await ensure(id);
    } catch (problem) {
      missing.add(id);
    }
    for (const e of entries) if (e.a === id) settle(e);
    refreshKind(id);
    refreshBumps();
  };
  shown.pause = (on) => view.pause(on);
  // ----- Home -----
  shown.home = home;
  shown.wallpaper = () => wallpaper;
  shown.setWallpaper = function (id) {
    if (!home || id === wallpaper) return;
    wallpaper = id;
    for (const p of store.values()) mark(p.cx * CHUNK, p.cz * CHUNK);
    refreshWalls();
  };
  // Where you come in (home: just inside the door; island: in front of a cottage's door)
  shown.comeIn = function (from) {
    // (from another room: just inside the doorway that leads back there, facing in)
    if (home && from && roomInfo) {
      for (const [key, to] of Object.entries(roomInfo.doors)) {
        if (to !== from) continue;
        const [li, lj] = key.split(",").map(Number);
        const i = room * CHUNK + li;
        const j = HOME * CHUNK + lj;
        for (const [di, dj] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const k = kindAt(i + di, j + dj);
          if (!k || k === "doorway" || k === "doormat" || !groundHeight[k]) continue;
          return { x: i + di + 0.5 + di * 0.4 - half, z: j + dj + 0.5 + dj * 0.4 - half, face: Math.atan2(di, dj) };
        }
      }
    }
    if (home) {
      const mats = [];
      for (let i = minI; i < maxI; i++) for (let j = minJ; j < maxJ; j++) if (kindAt(i, j) === "doormat") mats.push([i, j]);
      if (!mats.length) return null;
      const i = mats.reduce((a, m) => a + m[0], 0) / mats.length + 0.5;
      const j = Math.min(...mats.map((m) => m[1])) - 0.8;
      return { x: i - half, z: j - half, face: Math.PI };
    }
    const c = entries.find((e) => e.a === "sunrise.cottage");
    if (!c) return null;
    const [x, z] = scene(c.x, c.z);
    return { x: x + 2.6 * Math.sin(c.r), z: z + 2.6 * Math.cos(c.r), face: c.r };
  };
  // (home: standing on the doormat = going out)
  shown.onDoormat = (x, z) => home && kindAt(Math.floor(x + half), Math.floor(z + half)) === "doormat";
  // (home: standing in a doorway = going to the room it leads to; null: not a doorway)
  shown.doorTo = function (x, z) {
    if (!home || !roomInfo) return null;
    const i = Math.floor(x + half);
    const j = Math.floor(z + half);
    if (kindAt(i, j) !== "doorway") return null;
    const to = roomInfo.doors[i - room * CHUNK + "," + (j - HOME * CHUNK)];
    return typeof to === "number" ? to : null;
  };
  shown.room = room;
  shown.roomName = () => (roomInfo && roomInfo.room && roomInfo.room.name) || (room === HOME ? "Living room" : "Room");
  // ----- Phase 9: how big, its look, night -----
  // (the shown part's edges, in tiles: the big world's change as you go; shown.world: the whole world's)
  shown.bounds = { minI, minJ, maxI, maxJ };
  shown.world = { minI, minJ, maxI, maxJ };
  shown.land = land;
  shown.theme = themeName;
  shown.groundBuilds = () => groundBuilds;
  let night = false;
  // the time of day and the weather (the theme is set when it's shown); lamps light up at night
  shown.setLook = function (look) {
    view.setLook(Object.assign({}, look, { theme: themeName, size: N, fog: fog() }));
    night = view.look.time === "night";
    for (const e of entries) if (glowsAtNight(e.a) && e._actor) e._actor.light(night);
    warmWindows();
  };
  // Warm light in the windows (the cottage's and the village houses' glass, "window_glass"):
  // a soft glow at sunset, lamplight at night; by day, their own look
  // (root: a layer just made, looked through once for its glass; none: the time changed, the glass found so far)
  function warmWindows(root) {
    if (root)
      root.traverse(function (o) {
        if (!o.isMesh) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.name === "window_glass" && m.emissive) windowGlass.add(m);
      });
    const glowFor = { night: 1.1, sunset: 0.45 }[view.look.time] || 0;
    for (const m of windowGlass) {
      if (!m.userData.ownGlow) m.userData.ownGlow = { colour: m.emissive.getHex(), power: m.emissiveIntensity };
      if (glowFor) {
        m.emissive.setHex(0xffb35c);
        m.emissiveIntensity = glowFor;
      } else {
        m.emissive.setHex(m.userData.ownGlow.colour);
        m.emissiveIntensity = m.userData.ownGlow.power;
      }
    }
  }
  shown.isNight = () => night;
  // A vehicle moving with you in it: no saving and no new footprints meanwhile (quick)
  shown.moveQuiet = function (e, to) {
    if (to.x !== undefined) e.x = keepX(to.x);
    if (to.z !== undefined) e.z = keepZ(to.z);
    if (to.r !== undefined) e.r = to.r;
    settle(e);
    const holder = e._actor && e._actor.object.parent;
    if (holder) {
      const [x, z] = scene(e.x, e.z);
      holder.position.set(x, e.y, z);
      holder.rotation.y = e.r;
    }
  };
  // …and where it's left: saved (from: where it was when you got in)
  shown.commit = function (e, from) {
    if (from) mark(from.x, from.z);
    mark(e.x, e.z);
    refreshBumps();
  };
  // ----- Rules at work (phase 7: js/world/adventure.js) -----
  shown.actor = (e) => e._actor || null;
  shown.named = (name) => entries.find((e) => e.n && e.n.toLowerCase() === String(name).toLowerCase()) || null;
  shown.setHidden = function (e, on) {
    if (Boolean(e._hidden) === Boolean(on)) return;
    e._hidden = Boolean(on);
    refreshKind(e.a);
    refreshBumps();
  };
  shown.bumpsChanged = refreshBumps;
  // (back to how it's built: everything shown, closed, lights off)
  shown.resetActors = function () {
    const kinds = new Set();
    for (const e of entries) {
      if (e._hidden) kinds.add(e.a);
      e._hidden = false;
      if (e._actor) {
        e._actor.open(false);
        e._actor.light(glowsAtNight(e.a) && night);
      }
    }
    for (const id of layerIds(kinds)) refreshKind(id);
    refreshBumps();
  };
  // (for tests: what a Sunrise thing shows: { frames, fps }, or null for a blank)
  shown.linkShows = (e) => (looks.get(e.a) && looks.get(e.a).linked ? linkTextures(e, looks.get(e.a)) : Promise.resolve(null));

  // ----- Pointing at it -----
  const ray = new THREE.Raycaster();
  const sea = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  // The ground (or the sea) under a point on the screen (-1 … 1): { x, z (tiles), i, j, land }
  shown.pointOn = function (nx, ny) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    const hit = ray.intersectObjects(grounds(), false)[0];
    const p = hit ? hit.point : ray.ray.intersectPlane(sea, new THREE.Vector3());
    if (!p) return null;
    const x = p.x + half;
    const z = p.z + half;
    return { x, z, i: Math.floor(x), j: Math.floor(z), land: kindAt(Math.floor(x), Math.floor(z)) !== null };
  };
  // The thing under a point on the screen, or null
  shown.pick = function (nx, ny) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    const hits = ray.intersectObject(thingsGroup, true);
    let p = hits[0] && hits[0].point;
    if (!p) {
      const g = ray.intersectObjects(grounds(), false)[0];
      p = g && g.point;
    }
    if (!p) return null;
    let best = null;
    let bestScore = Infinity;
    for (const e of entries) {
      if (!looks.get(e.a)) continue;
      const f = footOf(e);
      if (!inFoot(f, p.x, p.z, f.round ? 0.15 : 0.08)) continue;
      // (prefer the thing at that height: a roof over a table; then the smallest)
      const score = (p.y >= f.y0 - 0.1 && p.y <= f.y1 + 0.1 ? 0 : 1000) + f.hx * f.hz;
      if (score < bestScore) {
        best = e;
        bestScore = score;
      }
    }
    return best;
  };

  // The point at the level y (the scene's metres) under a point on the screen: { x, z } in the scene's metres (as footOf
  // gives, not tiles), or null (the ray never reaches it). The farm's soil (stage H): a tap on its plots
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const onLevel = new THREE.Vector3();
  shown.pointAt = function (nx, ny, y) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    level.constant = -y;
    const p = ray.ray.intersectPlane(level, onLevel);
    return p ? { x: p.x, z: p.z } : null;
  };
  // The first island thing the ray under a point on the screen hits, and how far from the camera: { id (its kind),
  // entry (the one of that kind standing there, or null), distance }, or null (stage H: the farm asks what's in front)
  shown.hitAt = function (nx, ny) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    const hit = ray.intersectObject(thingsGroup, true)[0];
    if (!hit) return null;
    let o = hit.object;
    while (o.parent && o.parent !== thingsGroup) o = o.parent;
    const id = o.userData.id || null;
    const p = hit.point;
    const entry = entries.find((e) => (e.a === id || baseOf(e.a) === id) && inFoot(footOf(e), p.x, p.z, 0.15)) || null;
    return { id, entry, distance: hit.distance };
  };

  // ----- Showing what's picked, and what you're about to place -----
  let frame = null;
  const frameLook = { ok: new THREE.MeshBasicMaterial({ color: 0xff7e5f }), no: new THREE.MeshBasicMaterial({ color: 0xe03131 }) };
  // A coloured frame round a footprint (on the ground)
  function frameFor(f, ok) {
    const g = new THREE.Group();
    const m = ok === false ? frameLook.no : frameLook.ok;
    const t = 0.06;
    const hx = f.hx + 0.08;
    const hz = f.hz + 0.08;
    for (const [w, d, x, z] of [[hx * 2 + t, t, 0, -hz], [hx * 2 + t, t, 0, hz], [t, hz * 2, -hx, 0], [t, hz * 2, hx, 0]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), m);
      bar.position.set(x, 0, z);
      g.add(bar);
    }
    g.position.set(f.x, f.y0 + 0.03, f.z);
    g.rotation.y = f.r;
    return g;
  }
  const drop = function (g) {
    if (!g) return;
    view.scene.remove(g);
    // (its own boxes; and a planted thing's copies (where each one goes), made new each move)
    g.traverse((o) => o.isMesh && (o.geometry.isBoxGeometry && o.geometry.dispose(), o.isInstancedMesh && o.dispose()));
  };
  // (the thing you've picked in Build: a soft lavender glow round it, arrows to
  // slide it (red: left and right, blue: front and back) and a ring to turn it)
  const handleLook = {
    glow: new THREE.MeshBasicMaterial({ color: 0xb197fc, transparent: true, opacity: 0.16, depthWrite: false }),
    edge: new THREE.LineBasicMaterial({ color: 0x8a63d2 }),
    x: new THREE.MeshBasicMaterial({ color: 0xff5a5a, depthTest: false }),
    z: new THREE.MeshBasicMaterial({ color: 0x4d7cff, depthTest: false }),
    turn: new THREE.MeshBasicMaterial({ color: 0x8a63d2, depthTest: false, transparent: true, opacity: 0.9 }),
    hit: new THREE.MeshBasicMaterial({ visible: false }),
  };
  function handlesFor(f) {
    const g = new THREE.Group();
    const hx = f.hx + 0.08;
    const hz = f.hz + 0.08;
    const tall = Math.max(0.3, f.y1 - f.y0);
    // the glow: a see-through box, and its edges
    const box = new THREE.BoxGeometry(hx * 2, tall + 0.08, hz * 2);
    const glow = new THREE.Mesh(box, handleLook.glow);
    glow.position.y = tall / 2;
    glow.rotation.y = f.r;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(box), handleLook.edge);
    edges.position.copy(glow.position);
    edges.rotation.y = f.r;
    g.add(glow, edges);
    // the arrows, along the island's own directions (what a drag along them does)
    const far = Math.max(hx, hz) + 0.55;
    const arrow = function (axis, sign) {
      const a = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, far, 8), handleLook[axis]);
      shaft.rotation.z = -Math.PI / 2;
      shaft.position.x = far / 2;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 14), handleLook[axis]);
      head.rotation.z = -Math.PI / 2;
      head.position.x = far + 0.1;
      // (a fat invisible part: easy to grab with a finger)
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, far + 0.3, 6), handleLook.hit);
      hit.rotation.z = -Math.PI / 2;
      hit.position.x = (far + 0.3) / 2;
      for (const m of [shaft, head, hit]) {
        m.userData.handle = axis;
        m.renderOrder = 10;
      }
      a.add(shaft, head, hit);
      a.rotation.y = axis === "x" ? (sign > 0 ? 0 : Math.PI) : sign > 0 ? -Math.PI / 2 : Math.PI / 2;
      a.position.y = 0.08;
      return a;
    };
    g.add(arrow("x", 1), arrow("x", -1), arrow("z", 1), arrow("z", -1));
    // the ring: drag round it to turn
    const ringR = Math.max(hx, hz) + 0.3;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.035, 8, 48), handleLook.turn);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.05;
    const ringHit = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.16, 6, 32), handleLook.hit);
    ringHit.rotation.x = Math.PI / 2;
    ringHit.position.y = 0.05;
    for (const m of [ring, ringHit]) {
      m.userData.handle = "turn";
      m.renderOrder = 10;
    }
    g.add(ring, ringHit);
    g.position.set(f.x, f.y0 + 0.02, f.z);
    return g;
  }
  let handles = null;
  // (what stops you round a thing (its shapes, its walk surface, its dock), as bright outlines seen through it: Build
  // shows them when it's selected (docs/COLLISION.md))
  let collisionLines = null;
  const collisionFor = function (e) {
    /** @type {number[]} */
    const pts = []; // (what stops you: pink)
    /** @type {number[]} */
    const soft = []; // (a tree's leaves: the camera's, not walking's: blue)
    const groundY = (x, z) => shown.groundAt(x, z) ?? 0;
    for (const b of shown.bumps.filter((q) => q.of === e)) {
      const list = b.soft ? soft : pts;
      const line = (p, q) => list.push(p[0], p[1], p[2], q[0], q[1], q[2]);
      const y0 = b.y0 !== undefined ? b.y0 : groundY(b.x, b.z);
      // (its real top; only an endless one (top 60 m up: a wall you can never get over) drawn 4 m high)
      const y1 = b.top >= 60 ? y0 + 4 : b.top;
      if (b.round) {
        const ring = (y) => Array.from({ length: 24 }, (_, k) => [b.x + Math.cos((k / 24) * Math.PI * 2) * b.round, y, b.z + Math.sin((k / 24) * Math.PI * 2) * b.round]);
        const [lo, hi] = [ring(y0), ring(y1)];
        lo.forEach((p, k) => (line(p, lo[(k + 1) % 24]), line(hi[k], hi[(k + 1) % 24]), k % 6 === 0 && line(p, hi[k])));
        continue;
      }
      const [c, sn] = [Math.cos(b.r || 0), Math.sin(b.r || 0)];
      const corner = (lx, lz, y) => [b.x + lx * c + lz * sn, y, b.z - lx * sn + lz * c];
      const ring = (y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => corner(u * b.hx, v * b.hz, y));
      const [lo, hi] = [ring(y0), ring(y1)];
      lo.forEach((p, k) => (line(p, lo[(k + 1) % 4]), line(hi[k], hi[(k + 1) % 4]), line(p, hi[k])));
    }
    const line = (p, q) => pts.push(p[0], p[1], p[2], q[0], q[1], q[2]);
    for (const f of shown.surfaces.filter((q) => q.of === e)) {
      // (a walk surface: its squares' heights, every other one)
      const at = (i, j) => {
        const mx = f.s.x0 + i * f.s.cell;
        const mz = f.s.z0 + j * f.s.cell;
        const h = f.s.h[j * f.s.nx + i];
        if (!(h > -Infinity)) return null;
        const [c, sn] = [Math.cos(f.r), Math.sin(f.r)];
        return [f.x + (mx * c + mz * sn) * f.k, f.y0 + h * f.k + 0.03, f.z + (-mx * sn + mz * c) * f.k];
      };
      for (let j = 0; j < f.s.nz; j += 2)
        for (let i = 0; i < f.s.nx; i += 2) {
          const a = at(i, j);
          const r = i + 2 < f.s.nx ? at(i + 2, j) : null;
          const d = j + 2 < f.s.nz ? at(i, j + 2) : null;
          if (a && r) line(a, r);
          if (a && d) line(a, d);
        }
    }
    for (const d of shown.docks.filter((q) => q.of === e)) {
      const [c, sn] = [Math.cos(d.r || 0), Math.sin(d.r || 0)];
      const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [d.x + u * d.hx * c + v * d.hz * sn, d.top + 0.03, d.z - u * d.hx * sn + v * d.hz * c]);
      ring.forEach((p, k) => line(p, ring[(k + 1) % 4]));
    }
    if (!pts.length && !soft.length) return null;
    const group = new THREE.Group();
    /** @type {[number[], number][]} */
    const sets = [[pts, 0xff2fd0], [soft, 0x3fb6ff]];
    for (const [list, color] of sets) {
      if (!list.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(list, 3));
      const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 }));
      lines.renderOrder = 999;
      group.add(lines);
    }
    return group;
  };
  shown.outline = function (e) {
    if (collisionLines) {
      view.scene.remove(collisionLines);
      collisionLines.traverse((o) => o instanceof THREE.LineSegments && (o.geometry.dispose(), /** @type {any} */ (o.material).dispose()));
      collisionLines = null;
    }
    if (e) {
      collisionLines = collisionFor(e);
      if (collisionLines) view.scene.add(collisionLines);
    }
    drop(frame);
    frame = null;
    if (handles) {
      view.scene.remove(handles);
      handles.traverse((o) => o.geometry && o.geometry.dispose());
    }
    handles = null;
    if (!e) return;
    frame = frameFor(footOf(e));
    view.scene.add(frame);
    handles = handlesFor(footOf(e));
    view.scene.add(handles);
  };
  // (which handle is under the finger or mouse: "x", "z", "turn", or null)
  shown.handleAt = function (nx, ny) {
    if (!handles) return null;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), view.camera);
    const hit = ray.intersectObject(handles, true).find((h) => h.object.userData.handle);
    return hit ? hit.object.userData.handle : null;
  };
  // A thing as one object, at the middle (for the ghost while placing, and the tray's pictures)
  // (turn: the tray's pictures show it a little turned; the ghost: none, its holder turns it)
  shown.preview = function (id, w, turn = 0.6) {
    const look = looks.get(id);
    if (!look) return null;
    if (growerOf(id)) return growerOf(id)([{ x: 0, y: 0, z: 0, size: w || 1, turn, v: variantOf(id)[1] }]);
    if (id === "sunrise.dock") return dock(w || 4);
    if (look.actor) {
      const a = makeActor(id, options.assetsBase);
      a.object.userData.ready = a.ready; // (a person: loading)
      return a.object;
    }
    if (look.linked) {
      const g = new THREE.Group();
      g.add(look.base.clone());
      const glass = screenMesh(look.screen);
      glass.material.map = blankTexture();
      g.add(glass);
      return g;
    }
    const g = new THREE.Group();
    const m = matrixOf({ a: id, x: half, z: half, y: 0, r: 0, w: w || (look.item && look.item.w) || 1 }, look);
    for (const part of look.parts) {
      const mesh = new THREE.Mesh(part.geometry, part.material);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.multiplyMatrices(m, part.matrix);
      g.add(mesh);
    }
    return g;
  };
  let ghost = null;
  const ghostLook = new Map();
  // ghost(id, { x, z, r, w }, ok): a see-through copy where it would go (ok false: a red frame)
  shown.ghost = function (id, at, ok) {
    drop(ghost);
    ghost = null;
    if (!id || !at) return;
    const thing = shown.preview(id, at.w, 0);
    if (!thing) return;
    const seeThrough = () =>
      thing.traverse(function (o) {
        if (!o.isMesh || !o.material || o.material.userData.ghost) return;
        if (!ghostLook.has(o.material)) {
          const m = o.material.clone();
          m.transparent = true;
          m.opacity = 0.55;
          m.depthWrite = false;
          m.userData.ghost = true;
          ghostLook.set(o.material, m);
        }
        o.material = ghostLook.get(o.material);
      });
    seeThrough();
    // (a thing whose model comes a moment later, like the lantern: see-through too once it's there)
    if (thing.userData.ready) thing.userData.ready.then(seeThrough, () => {});
    const e = { a: id, x: at.x, z: at.z, r: at.r || 0, w: at.w || 1 };
    settle(e);
    const [x, z] = scene(e.x, e.z);
    const holder = new THREE.Group();
    holder.position.set(x, e.y, z);
    holder.rotation.y = e.r;
    holder.add(thing);
    const f = footOf(e);
    holder.add(frameFor({ x: 0, z: 0, r: 0, hx: f.hx, hz: f.hz, y0: (id === "sunrise.dock" ? 0.4 : 0) }, ok));
    ghost = holder;
    view.scene.add(ghost);
  };

  // ----- Roofs: see-through when you're under one (and in Build mode) -----
  let clear = null;
  let always = false;
  const seeThrough = function (on) {
    if (on === clear) return;
    clear = on;
    for (const m of roofMaterials()) {
      m.transparent = on;
      m.opacity = on ? 0.28 : 1;
      m.depthWrite = !on;
      m.needsUpdate = true;
    }
  };
  shown.roofsClear = function (on) {
    always = on;
    lastTile = "";
    seeThrough(on);
  };
  let lastTile = "";
  shown.youAre = function (x, z) {
    if (always) return;
    const tile = Math.floor(x * 2) + "," + Math.floor(z * 2);
    if (tile === lastTile) return;
    lastTile = tile;
    seeThrough(entries.some((e) => looks.get(e.a) && looks.get(e.a).roof && inFoot(footOf(e), x, z, 0.1)));
  };
  shown.roofsSeeThrough = () => clear;
  seeThrough(false);
  if (land) placeFar(); // (the far-off land, and the shown part's edges)

  // ----- Saving: the pieces that changed -----
  shown.chunkData = function (cx, cz) {
    const p = store.get(pkey(cx, cz));
    if (!p) return savedData.get(cx + "," + cz) || null;
    const tiles = p.kinds.join("");
    const heights = p.corners ? "" : p.levels.join("");
    // (the smooth land: its heights come from the seed; only what you raised or lowered is kept)
    const data = p.corners ? { v: 2, smooth: 1, tiles } : { v: 1, tiles };
    if (land && land.personal) data.isle = 2; // (saved on your island as it is now: never reshaped again, terrain.js adopt)
    if (p.lift && p.lift.some((v) => v !== 0)) data.lift = Array.from(p.lift, (v) => (v + 18).toString(36)).join("");
    if (home) {
      data.wall = wallpaper;
      if (roomInfo && roomInfo.room) data.room = roomInfo.room;
      if (roomInfo) data.doors = roomInfo.doors;
    }
    if (/[1-9]/.test(heights)) data.heights = heights;
    data.objects = entries
      .filter((e) => chunkKey(e.x, e.z) === cx + "," + cz)
      .map((e) => Object.assign({ a: e.a, x: round2(e.x - cx * CHUNK), z: round2(e.z - cz * CHUNK), r: round2(e.r), w: round2(e.w || 1) }, e.ref ? { ref: e.ref } : {}, e.n ? { n: e.n } : {}, e.b ? { b: e.b } : {}));
    return data;
  };
  shown.changed = () => dirty.size > 0;
  // The pieces to save now: [{ cx, cz, data, since }] (they count as saved; unsaved() if it fails)
  shown.takeChanges = function () {
    const out = [...dirty].map(function (key) {
      const [cx, cz] = key.split(",").map(Number);
      return { cx, cz, data: shown.chunkData(cx, cz), since: since[key], fresh: since[key] === undefined };
    });
    dirty.clear();
    return out;
  };
  shown.saved = (cx, cz, at) => (since[cx + "," + cz] = at);
  // Every piece as it is now (to show it again, e.g. at another picture quality)
  shown.allChunks = function () {
    // (the pieces that were saved or changed: the rest is worked out from the seed)
    const keys = new Set([...savedData.keys(), ...Object.keys(since), ...dirty]);
    return [...keys].map(function (key) {
      const [cx, cz] = key.split(",").map(Number);
      return { cx, cz, data: shown.chunkData(cx, cz), updated_at: since[key] };
    });
  };
  shown.unsaved = (cx, cz) => dirty.add(cx + "," + cz);
  shown.toScene = scene;
  // ----- The big world: travelling, how far you see -----
  // Fast travel: the land at a spot (the scene) made ready, all at once; false: past the world's edge
  shown.travel = async function (x, z) {
    if (!land) return true;
    while (finishing) await new Promise((done) => setTimeout(done, 30));
    const cx = Math.floor((x + half) / CHUNK);
    const cz = Math.floor((z + half) / CHUNK);
    for (let dz = -1; dz <= 1; dz++)
      for (let dx = -1; dx <= 1; dx++) if (land.inside(cx + dx, cz + dz) && !store.has(pkey(cx + dx, cz + dz))) loadPiece(cx + dx, cz + dz);
    await finishStream();
    return land.inside(cx, cz);
  };
  // (is the land at a spot (the scene) shown, and round it: no need to travel there)
  shown.ready = function (x, z) {
    const cx = Math.floor((x + half) / CHUNK);
    const cz = Math.floor((z + half) / CHUNK);
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (land && land.inside(cx + dx, cz + dz) && !store.has(pkey(cx + dx, cz + dz))) return false;
    return true;
  };
  shown.distance = () => reach;
  shown.setDistance = function (n) {
    if (!land) return;
    reach = whole > 11 ? whole : Math.max(2, Math.min(8, n));
    view.setLook(Object.assign({}, view.look, { size: N, fog: fog() }));
    restream(true);
  };
  shown.middle = () => middle && middle.slice();
  shown.pieceCount = () => store.size;
  // How long the work round you takes (ms: the last time and the most), for
  // finding what makes it slow (the Nature preview's readout, tests)
  const timings = {};
  const timed = (name, fn) =>
    function (...args) {
      const t0 = performance.now();
      const result = fn.apply(this, args);
      const t = timings[name] || (timings[name] = { last: 0, most: 0, times: 0, total: 0 });
      t.last = performance.now() - t0;
      t.most = Math.max(t.most, t.last);
      t.times++;
      t.total += t.last;
      return result;
    };
  // @ts-ignore (the same function, timed)
  refreshWater = timed("water", refreshWater);
  // @ts-ignore (the same function, timed)
  refreshGround = timed("ground", refreshGround);
  // @ts-ignore (the same function, timed)
  refreshExtras = timed("extras", refreshExtras);
  // @ts-ignore (the same function, timed)
  refreshKind = timed("kinds", refreshKind);
  // @ts-ignore (the same function, timed)
  refreshBumps = timed("bumps", refreshBumps);
  // @ts-ignore (the same function, timed)
  placeFar = timed("far", placeFar);
  // @ts-ignore (the same function, timed)
  restream = timed("pieces", restream);
  shown.timings = () => JSON.parse(JSON.stringify(timings));
  shown.settled = () => !land || (!queue.length && !finishing && !needsFinish && !waterJob);
  // (the far-off land and landmarks: how far it reaches (tiles), how many landmarks' stand-ins are drawn)
  shown.far = () => ({ reach: farLand ? farLand.reach : 0, landmarks: farThings ? farThings.count() : 0 });
  // (what it's still doing, for the tests' messages: pieces to load, the finishing, the water)
  shown.busy = () => [queue.length ? queue.length + " pieces to load" : "", finishing || needsFinish ? "finishing" : "", waterJob ? "water" : ""].filter(Boolean).join(", ") || "nothing";
  shown.toTiles = (x, z) => [x + half, z + half];
  shown.kindAt = kindAt;
  shown.missing = missing;
  shown.camera = () => ({ p: view.camera.position.toArray().map(round2), t: view.controls.target.toArray().map(round2) });
  shown.stop = function () {
    stopped = true;
    if (farLand) farLand.dispose();
    if (farThings) farThings.dispose();
    view.stop();
  };
  return shown;
}
