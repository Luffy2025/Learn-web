// Sunrise World's ground, as walking feels it: the pieces of land (their tiles, steps and smooth heights), the
// height on top of a tile, and shallow water's bed (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2). Plain JavaScript:
// no drawing, no page, no clock, so the game (render/view.js draws from it) and Node's checks
// (tests/node/world-walk.mjs) work it out the same way. Places: tiles (x, z from the land's corner) for topAt; the
// scene's metres (tiles − half) for groundBelow and wadeAt.
//   const ground = makeGround({ land, home, half })
//   ground.store                  the pieces shown: pkey(cx, cz) → { cx, cz, kinds, levels, lift, corners, biome }
//   ground.readPiece(cx, cz, data) → its things ({ a, x, z, r, w, … } in tiles); the piece kept
//   ground.topAt(x, z)            the top of the ground at a place in tiles (floats are fine)
//   ground.groundBelow(x, z)      the ground's height at a place in the scene (no docks), or null (water)
//   ground.wadeAt(x, z)           shallow water's bed (the scene) you can wade in, or null (dry, or deeper than 0.6 m)
import { groundHeight, LEVEL } from "../land/ground.js";

export const CHUNK = 16;
export const MAX_LEVEL = 9; // (mountains: up to 9 steps high)
// (the tiles' letters: what each is)
export const TILE_KINDS = { s: "sand", g: "grass", p: "path", d: "soil", k: "stone", f: "floor", c: "carpet", x: "doormat", o: "doorway", w: "snow" };
// (water you can wade in: its bed at most this far down; the product owner's choice: 0.6 m)
export const WADE_DEEPEST = 0.65;
export const pkey = (cx, cz) => cx * 65536 + cz;

// The height on a smooth tile at fx, fz (0 … 1 across it): the same two triangles as drawn (render/engine3d.js
// makeSmoothGround draws them this way round: change both together)
export function smoothHeight(h00, h10, h01, h11, fx, fz) {
  return fz > fx ? h00 + (h11 - h01) * fx + (h01 - h00) * fz : h00 + (h10 - h00) * fx + (h11 - h10) * fz;
}

/** @param {{ land: any, home: boolean, half: number }} o */
export function makeGround(o) {
  const land = o.land;
  const home = o.home;
  const half = o.half;
  const store = new Map();
  const pieceAt = (/** @type {number} */ i, /** @type {number} */ j) => store.get(pkey(Math.floor(i / CHUNK), Math.floor(j / CHUNK)));
  const local = (p, i, j) => (j - p.cz * CHUNK) * CHUNK + (i - p.cx * CHUNK);
  const letterAt = function (i, j) {
    const p = pieceAt(i, j);
    return p ? p.kinds[local(p, i, j)] : null;
  };
  const kindAt = (i, j) => TILE_KINDS[letterAt(i, j)] || null;
  const levelAt = function (i, j) {
    const p = pieceAt(i, j);
    return p && !p.corners ? p.levels[local(p, i, j)] : 0;
  };
  // A smooth piece's corner (tiles): the land's own height, up or down where you changed it; under the water next to
  // the sea, above it next to land
  const liftOf = function (i, j) {
    const p = pieceAt(i, j);
    return p && p.lift ? p.lift[local(p, i, j)] : 0;
  };
  const round4 = [[0, 0], [-1, 0], [0, -1], [-1, -1]];
  // (Lantern Cove (its brief's section 03): the shore as the land shaped it, a smooth slope into the water; the ground
  // only pushed under the water (or up out of it) where you painted water or land yourself)
  const smoothShore = Boolean(land && land.isle && land.isle.smoothShore);
  const naturalLetter = function (i, j) {
    const [cx, cz] = [Math.floor(i / CHUNK), Math.floor(j / CHUNK)];
    if (!land.inside(cx, cz) || land.isHome(cx, cz)) return letterAt(i, j);
    return land.chunk(cx, cz).data.tiles[(j - cz * CHUNK) * CHUNK + (i - cx * CHUNK)];
  };
  function cornerAt(i, j) {
    let p = null;
    for (const [a, b] of round4) {
      const q = pieceAt(i + a, j + b);
      if (q && q.corners) {
        p = q;
        break;
      }
    }
    if (!p) {
      // (not shown yet: the land's own height there, so the edge of what's shown has no seam later)
      const [cx, cz] = [Math.floor(i / CHUNK), Math.floor(j / CHUNK)];
      return land && land.inside(cx, cz) && !land.isHome(cx, cz) ? land.corners(cx, cz)[(j - cz * CHUNK) * 17 + (i - cx * CHUNK)] : groundHeight.grass;
    }
    let y = p.corners[(j - p.cz * CHUNK) * 17 + (i - p.cx * CHUNK)];
    let up = 0;
    let down = 0;
    let wet = false;
    let dry = false;
    for (const [a, b] of round4) {
      const l = liftOf(i + a, j + b);
      if (l > up) up = l;
      if (l < down) down = l;
      const t = letterAt(i + a, j + b);
      if (smoothShore && t === naturalLetter(i + a, j + b)) continue;
      if (t === ".") wet = true;
      else if (t) dry = true;
    }
    y += (up || down) * LEVEL;
    if (wet) y = Math.min(y, -0.3);
    else if (dry) y = Math.max(y, 0.12);
    return y;
  }
  // The top of the ground at a place in tiles (floats are fine)
  const topAt = function (x, z) {
    const i = Math.floor(x);
    const j = Math.floor(z);
    const p = pieceAt(i, j);
    if (p && p.corners) return smoothHeight(cornerAt(i, j), cornerAt(i + 1, j), cornerAt(i, j + 1), cornerAt(i + 1, j + 1), x - i, z - j);
    const k = kindAt(i, j);
    return k ? groundHeight[k] + levelAt(i, j) * LEVEL : -0.2;
  };
  // The ground's height at a place in the scene (no docks: physics/world's groundAt adds them), or null: water
  const groundBelow = function (x, z) {
    const i = Math.floor(x + half);
    const j = Math.floor(z + half);
    const k = kindAt(i, j);
    if (!k) return null;
    return pieceAt(i, j).corners ? topAt(x + half, z + half) : groundHeight[k] + levelAt(i, j) * LEVEL;
  };
  // Shallow water you can wade into: the bottom under it (the scene), or null (dry land, or too deep). On the smooth
  // land, the ground's own shape; painted water on steps, a knee-deep bottom
  const wadeAt = function (x, z) {
    const i = Math.floor(x + half);
    const j = Math.floor(z + half);
    if (kindAt(i, j) || home) return null;
    const p = pieceAt(i, j);
    if (!p) return null;
    const bed = p.corners ? topAt(x + half, z + half) : -0.5;
    return bed > -WADE_DEEPEST ? Math.min(bed, -0.06) : null;
  };
  // A piece read from its saved (or made) data: kept; → its things (tiles: x, z from the land's corner)
  function readPiece(cx, cz, data) {
    const d = data || {};
    const smooth = Boolean(land && d.smooth);
    const p = { cx, cz, kinds: new Array(CHUNK * CHUNK), levels: new Uint8Array(CHUNK * CHUNK), lift: null, corners: smooth ? land.corners(cx, cz) : null, biome: smooth ? land.biome(cx, cz) : null };
    for (let n = 0; n < CHUNK * CHUNK; n++) {
      const t = typeof d.tiles === "string" ? d.tiles[n] : ".";
      p.kinds[n] = TILE_KINDS[t] ? t : ".";
      if (smooth) continue;
      const h = typeof d.heights === "string" ? Number(d.heights[n]) : 0;
      p.levels[n] = Number.isInteger(h) ? Math.max(0, Math.min(MAX_LEVEL, h)) : 0;
    }
    if (smooth && typeof d.lift === "string" && d.lift.length === CHUNK * CHUNK) {
      p.lift = new Int8Array(CHUNK * CHUNK);
      for (let n = 0; n < CHUNK * CHUNK; n++) {
        const v = parseInt(d.lift[n], 36);
        p.lift[n] = Number.isFinite(v) ? Math.max(-18, Math.min(17, v - 18)) : 0;
      }
    }
    store.set(pkey(cx, cz), p);
    const things = [];
    for (const t of d.objects || []) {
      const x = cx * CHUNK + Number(t.x);
      const z = cz * CHUNK + Number(t.z);
      if (typeof t.a !== "string" || !Number.isFinite(x) || !Number.isFinite(z)) continue;
      const e = { a: t.a, x, z, r: Number(t.r) || 0, w: Number(t.w) || 1 };
      if (typeof t.ref === "string" && t.ref.length <= 160) e.ref = t.ref; // (phase 5: which drawing, game…)
      if (typeof t.n === "string" && t.n.length <= 30) e.n = t.n; // (phase 7: its name, and its rules)
      if (Array.isArray(t.b) && JSON.stringify(t.b).length <= 20000) e.b = t.b;
      things.push(e);
    }
    return things;
  }
  return { store, pieceAt, local, letterAt, kindAt, levelAt, liftOf, naturalLetter, cornerAt, topAt, groundBelow, wadeAt, readPiece };
}
