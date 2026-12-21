// Sunrise World without graphics (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2): a map's ground, its things and what
// stops you, built in Node with the game's own rules (js/world/physics/: ground, shapes, move) and the collision file
// (assets/world/collide.json, tools/collide.mjs), so walking can be checked in seconds. The scene's metres.
//   const world = await buildWorld({ map: "islandPreview", template: "lantern", seed: 1, box? })  (box: [x0, z0, x1, z1], only there)
//   world.groundAt / wadeAt / bumpsNear / surfaceAt    as the game's view (for physics/move.js makeRules)
//   world.skipped                                       things Node can't build the shape of (kits, Model Maker's…), by id
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const W = (p) => import(pathToFileURL(join(ROOT, "js", "world", p)).href);

// (the actors: render/actors.js's list (a door, a chest, the windmill, the people, the boat, the kart; animals and
// pets): their shapes are physics/shapes.js actorShapes)
const ACTOR = /^sunrise\.(chest|door|lamp|lantern|lantern_ground|windmill|windmill_cove|portal|person_[a-z_]+|boat|kart)$|^(animal|pet)\./;
const FURNITURE_FIT = 0.75;

export async function buildWorld(o) {
  const { makeGround, CHUNK } = await W("physics/ground.js");
  const S = await W("physics/shapes.js");
  const mapModule = (await W("maps/" + { islandPreview: "island-preview.js", naturePreview: "nature-preview.js", explorePreview: "explore-preview.js" }[o.map])).default;
  const registry = JSON.parse(readFileSync(join(ROOT, "assets", "world", "registry.json"), "utf8"));
  const byId = Object.fromEntries(registry.items.map((i) => [i.id, i]));
  const collideFile = JSON.parse(readFileSync(join(ROOT, "assets", "world", "collide.json"), "utf8"));
  const collide = collideFile.models;
  // (the game's kit code, through a page that draws nothing (page-stub.mjs), loaded once; a code kit's shape from
  // its own meshes, as the game measures it)
  let kitsLoaded = null;
  const kitsCode = async () => {
    if (!kitsLoaded) {
      await import("./page-stub.mjs");
      kitsLoaded = await W("render/kits.js");
    }
    return kitsLoaded;
  };
  const world0 = mapModule.world(o.template);
  const game = { mapOptions: { seed: o.seed || 1, template: o.template || "meadow" }, world: world0 };
  // (the island maker reports its checks as it makes the land: not wanted here)
  const [say, warn] = [console.log, console.warn];
  console.log = console.warn = () => {};
  const land = await mapModule.land(game).finally(() => ([console.log, console.warn] = [say, warn]));
  const half = CHUNK;
  const ground = makeGround({ land, home: false, half });
  const saved = new Map(world0.chunks.map((c) => [c.cx + "," + c.cz, land && land.adopt ? land.adopt(c.cx, c.cz, c.data || {}) : c.data || {}]));
  // (every piece of the land, at once (the game reads them round you as you go: the same on Lantern Cove, which is shown whole))
  const [b0, b1, b2, b3] = land.bounds;
  const entries = [];
  // (o.box [x0, z0, x1, z1] in the scene's metres: only the pieces there and 16 m round (a big world, a region at a time))
  const [p0, p1, p2, p3] = o.box ? [Math.max(b0, Math.floor((o.box[0] + half) / CHUNK) - 1), Math.max(b1, Math.floor((o.box[1] + half) / CHUNK) - 1), Math.min(b2, Math.floor((o.box[2] + half) / CHUNK) + 2), Math.min(b3, Math.floor((o.box[3] + half) / CHUNK) + 2)] : [b0, b1, b2, b3];
  for (let cz = p1; cz < p3; cz++) for (let cx = p0; cx < p2; cx++) if (land.inside(cx, cz)) entries.push(...ground.readPiece(cx, cz, saved.get(cx + "," + cz) || land.chunk(cx, cz).data));
  const scene = (x, z) => [x - half, z - half];
  for (const e of entries) e.y = S.settleY(e.a, S.kindOfId(e.a), ground.topAt(e.x, e.z), false);

  const bumps = [];
  const docks = [];
  const surfaces = [];
  const skipped = {};
  const skip = (id) => (skipped[id] = (skipped[id] || 0) + 1);
  for (const e of entries) {
    const [x, z] = scene(e.x, e.z);
    const w = e.w || 1;
    const kind = S.kindOfId(e.a);
    if (ACTOR.test(e.a)) {
      bumps.push(...S.placed(S.actorShapes(e.a, false), e, x, z, 1, e.y));
      continue;
    }
    if (/^nature\./.test(kind)) {
      const natural = S.natureShapes(kind, x, z, e.r, w, e.y, (e.a.split("@")[1]) || undefined);
      if (natural) bumps.push(...natural);
      continue;
    }
    if (e.a === "sunrise.dock") {
      docks.push({ x, z, r: e.r, hx: 0.7, hz: w / 2, top: 0.38 });
      continue;
    }
    if (e.a === "sunrise.cottage") {
      bumps.push({ x: x + 0.225 * Math.sin(e.r), z: z + 0.225 * Math.cos(e.r), r: e.r, hx: 1.9, hz: 1.725, top: e.y + 4 });
      continue;
    }
    if (/^kit\./.test(e.a) || e.a === "city.bench") {
      // (a kit: as render/view.js places it: its own shapes (render/kits.js, the game's code); a roof: none; none
      // written: where it's solid at your height (its Blender file's shape, or its meshes'))
      const K = await kitsCode();
      const id = e.a === "city.bench" ? "kit.bench" : e.a;
      if (K.isRoof(id)) continue;
      const code = K.kit(id);
      const own = collideFile.kits && collideFile.kits[id] && collideFile.kits[id].collision;
      if (own) {
        // (its collision built into its model: as render/view.js)
        bumps.push(...S.placeCollision(own, e, x, z, 1, e.y));
        continue;
      }
      if (code.bumps.length) {
        bumps.push(...S.placed(code.bumps, e, x, z, 1, e.y));
        continue;
      }
      // (no collision of its own: nothing at your height)
      continue;
    }
    const item = byId[e.a];
    const m = collide[e.a];
    if (!item || !m) {
      skip(e.a); // (a kit, a linked thing, Model Maker's own: their shapes are made with their drawing)
      continue;
    }
    // (a registry model: as render/view.js measures it, from the collision file)
    const [minX, minY, minZ, maxX, maxY, maxZ] = m.box;
    const fit = /^furniture\./.test(e.a) ? FURNITURE_FIT : 1;
    const k = ((e.w || item.w || 1) / Math.max(maxX - minX, maxZ - minZ, 0.01)) * fit;
    const raise = Number.isFinite(Number(item.raise)) ? Number(item.raise) : 0;
    const lift = -minY;
    if (e.a === "landmark.bridge_stone") {
      const bridge = S.bridgeShapes(e, x, z, k);
      docks.push(bridge.dock);
      bumps.push(...bridge.walls);
    } else if ((m.collision || item.collision) && item.collide !== "surface") {
      // (its own collision, built into the model (or a bought one's, in the registry): physics/shapes.js placeCollision, as render/view.js)
      bumps.push(...S.placeCollision(m.collision || item.collision, e, x, z, k, e.y + raise + lift * k));
    } else if (item.collide === "surface" && m.surface) {
      const s = Object.assign({}, m.surface, { h: Float32Array.from(m.surface.h, (v) => (v === null ? -Infinity : v)) });
      surfaces.push({ x, z, r: e.r, k, y0: e.y + raise + lift * k, s, reach: Math.hypot(maxX - minX, maxZ - minZ) * k });
    } else if (Array.isArray(item.bumps) && item.bumps.length) {
      bumps.push(...S.placed(item.bumps, e, x, z, k, e.y));
    }
    // (no collision of its own: nothing at your height (a rug, a book): it stops nothing)
  }
  // (the map's own unseen walls (a cliff's top edge): land.isle.walls, in tiles, as render/view.js)
  for (const w of (land.isle && land.isle.walls) || []) {
    const [x, z] = scene(w.x, w.z);
    bumps.push({ x, z, r: w.r, hx: w.hx, hz: w.hz, top: w.top });
  }
  // (what could stop you near a spot: by piece, as the game does)
  const grid = new Map();
  const key = (x, z) => Math.floor((x + half) / CHUNK) * 65536 + Math.floor((z + half) / CHUNK);
  for (const b of bumps) {
    // (under every piece it covers and 0.5 m round; leaves not filed: as render/view.js)
    if (b.soft) continue;
    const reach = (b.round || Math.hypot(b.hx || 0, b.hz || 0)) + 0.5;
    for (let dz = Math.floor((b.z - reach + half) / CHUNK); dz <= Math.floor((b.z + reach + half) / CHUNK); dz++)
      for (let dx = Math.floor((b.x - reach + half) / CHUNK); dx <= Math.floor((b.x + reach + half) / CHUNK); dx++) {
        const k = dx * 65536 + dz;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(b);
      }
  }
  const NONE = [];
  const bumpsNear = function (x, z) {
    return grid.get(Math.floor((x + half) / CHUNK) * 65536 + Math.floor((z + half) / CHUNK)) || NONE;
  };
  const groundAt = function (x, z) {
    for (const d of docks) {
      const top = S.dockTop(d, x, z);
      if (top !== null) return top;
    }
    return ground.groundBelow(x, z);
  };
  const surfaceAt = function (x, z) {
    let top = null;
    for (const f of surfaces) {
      const y = S.surfaceTop(f, x, z);
      if (y !== null && (top === null || y > top)) top = y;
    }
    return top;
  };
  return { groundAt, wadeAt: ground.wadeAt, bumpsNear, surfaceAt, bumps, docks, surfaces, entries, skipped, land };
}
