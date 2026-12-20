// How you walk in Sunrise World (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2): where you can stand and go, a step's
// height, your width, the walkable slope, wading, falling and landing, being pushed out of what you're in. Plain
// JavaScript (no drawing, no page, no clock: time comes in as dt), so the game (people/walk.js) and Node's checks
// (tests/node/world-walk.mjs) walk the same. The scene's metres.
//   const rules = makeRules(world)     world: { groundAt(x, z), wadeAt(x, z), bumpsNear(x, z), surfaceAt(x, z) }
//   rules.floorAt(x, z, feet)          what you'd stand on there (the ground, a wade's bed, a rock's top, a thing's top), or null
//   rules.free(x, z, feet)             could you be there (not in the sea, not inside something, not up a step too high)
//   rules.canMove(x, z, nx, nz, feet)  could you move there where it isn't free (never further into anything)
//   rules.nearestFree(x, y, z)         the nearest free spot within 8 m ({ x, y, z }) or null
//   stepWalk(body, rules, vx, vz, moving, dt) → { landed, falling }: one step (body: { x, y, z, fall, onGround })
//   const clock = makeClock(); clock.advance(frameDt, (h) => stepWalk(…, h)) → how far into the next step (0 to 1),
//                                      to draw you between the last two steps (as games' "fix your timestep")
import { gap, REACH } from "./shapes.js";

export const RADIUS = 0.26; // (how wide you are, from the middle)
export const SKIN = 0.05; // (how far the side of you may brush something you're going along: canMove)
export const STEP = 0.24; // (how high you can step up without jumping: from the beach onto the grass, yes; up a raised step, no)
export const GRAVITY = 19;
export const JUMP = 5.8; // (about 0.9 of a tile high)
export const FIXED = 1 / 60; // (one step of walking, however fast the device draws: the same walk at 20, 30, 60 or 144 frames a second)
export const MAX_STEPS = 3; // (a slow frame catches up at most this many steps: a long stall doesn't make you jump ahead)
const H = RADIUS / 2;
// (where you're sampled: your middle, round your edge, and half way out (no thin ridge of rock between them unseen))
const EDGE = [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS], [H, 0], [-H, 0], [0, H], [0, -H]];
/** @type {[number, boolean][]} */
const PASSES = [[1, true], [Infinity, true], [Infinity, false]];

/** @param {{ groundAt: Function, wadeAt?: Function, bumpsNear: Function, surfaceAt?: Function }} world */
export function makeRules(world) {
  const hits = (b, x, z) => gap(b, x, z) < RADIUS;
  // (a shape whose bottom is above your head (a pergola's roof, an arch's top) doesn't stop you: you walk under it)
  // (soft: a tree's leaves: the camera's, never in your way)
  const over = (b, feet) => b.soft || (b.y0 !== undefined && b.y0 > feet + REACH);
  // (how high a thing's top can be over your feet and not stop you: a step; one never stood on (water, a trunk's lower
  // half, a bush's): a wall from your feet up)
  const rise = (b) => (b.under ? 0.05 : STEP);
  // The floor under you: the ground, or the bottom of shallow water you're wading in
  const groundOrBed = (x, z) => {
    const g = world.groundAt(x, z);
    return g !== null || !world.wadeAt ? g : world.wadeAt(x, z);
  };
  // (a walked-on surface, a cliff's rock: under you if you can step onto it)
  const surfaceAt = (x, z) => (world.surfaceAt ? world.surfaceAt(x, z) : null);
  // (steeper than you can walk up, about 50°, as games' "walkable slope": the surface rising more than 0.24 m over 0.2 m)
  const steep = (x, z, top) => {
    for (const [dx, dz] of [[0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2]]) {
      const n = surfaceAt(x + dx, z + dz);
      if (n !== null && Math.abs(n - top) > 0.24) return true;
    }
    return false;
  };
  function floorAt(x, z, feet) {
    let y = groundOrBed(x, z);
    // (on a walked-on surface you stand on the highest rock under all of you, not just your middle (as a game's capsule
    // does): you never drop into a crack narrower than you)
    for (const [dx, dz] of EDGE) {
      const top = surfaceAt(x + dx, z + dz);
      if (top !== null && top <= feet + STEP && (y === null || top > y)) y = top;
    }
    if (y === null) return null;
    for (const b of world.bumpsNear(x, z)) if (!b.soft && !b.under && b.top <= feet + STEP && b.top > y && hits(b, x, z)) y = b.top; // (the big world: only what's near)
    return y;
  }
  function free(x, z, feet) {
    // (not the sea, at your middle and all round your edge; and not a step up that's too high: jump up it, or use stairs)
    const step = feet < -0.05 ? 1.2 : STEP; // (in the water: you can climb out onto the bank)
    for (const [dx, dz] of EDGE) {
      let g = groundOrBed(x + dx, z + dz);
      // (a walked-on surface: a step you can take is ground (over deep water too); higher, it's a wall)
      const top = surfaceAt(x + dx, z + dz);
      if (top !== null && top > feet + STEP + 0.01) return false;
      if (top !== null && top > feet + 0.05 && steep(x + dx, z + dz, top)) return false; // (too steep to walk up: a face of rock)
      if (top !== null && (g === null || top > g)) g = top;
      if (g === null || g > feet + step + 0.01) return false;
    }
    for (const b of world.bumpsNear(x, z)) if (b.top > feet + rise(b) && !over(b, feet) && hits(b, x, z)) return false;
    return true;
  }
  // (a sample of the ground or rock at x, z: could your feet at feet go there)
  function footOk(x, z, feet, step) {
    let g = groundOrBed(x, z);
    const top = surfaceAt(x, z);
    if (top !== null && top > feet + STEP + 0.01) return false;
    if (top !== null && top > feet + 0.05 && steep(x, z, top)) return false;
    if (top !== null && (g === null || top > g)) g = top;
    return g !== null && g <= feet + step + 0.01;
  }
  // Can you move from x, z to nx, nz, where the spot isn't free (you're up against a slope, or were put where you
  // couldn't stand): your middle must be able to go there; each point of your edge too, unless it's beside or behind
  // you and was already blocked before the move (a slope at your shoulder: you can walk away from it or along it, never
  // further into anything); and no shape you'd go further into
  function canMove(x, z, nx, nz, feet) {
    const step = feet < -0.05 ? 1.2 : STEP;
    const mx = nx - x;
    const mz = nz - z;
    if (!footOk(nx, nz, feet, step)) return false;
    for (const [dx, dz] of EDGE) {
      if (dx === 0 && dz === 0) continue;
      const ahead = dx * mx + dz * mz > 1e-9;
      // (beside or behind you: a skin of SKIN, as games' controllers have, so your side may brush a curved face of
      // rock as you go along it; ahead of you, none)
      const k = ahead ? 1 : (RADIUS - SKIN) / RADIUS;
      if (footOk(nx + dx * k, nz + dz * k, feet, step)) continue;
      if (ahead || footOk(x + dx * k, z + dz * k, feet, step)) return false;
    }
    // (a shape: no further into it sideways; and none you'd rise into (up a slope, your head into a branch))
    const up = Math.max(feet, floorAt(nx, nz, feet) ?? feet);
    for (const b of world.bumpsNear(nx, nz)) {
      if (b.top <= up + rise(b) || over(b, up) || !hits(b, nx, nz)) continue;
      if (gap(b, nx, nz) < gap(b, x, z) || over(b, feet) || !hits(b, x, z)) return false;
    }
    return true;
  }
  // The nearest free spot within 8 m of x, y, z: dry ground first (never a pocket of shallow water you can't walk out
  // of), on the same level (a cliff's top stays its top), then at any height; water only if there's nothing dry
  // (a search that found nothing isn't made again from the same spot: it's up to 2,000 tries, and you'd ask every step)
  let failedAt = null;
  function nearestFree(x, y, z) {
    if (failedAt && Math.abs(failedAt[0] - x) < 0.02 && Math.abs(failedAt[1] - y) < 0.02 && Math.abs(failedAt[2] - z) < 0.02) return null;
    const found = searchFree(x, y, z);
    failedAt = found ? null : [x, y, z];
    return found;
  }
  function searchFree(x, y, z) {
    for (const [level, dry] of PASSES)
      for (let ring = 1; ring <= 16; ring++)
        for (let k = 0; k < ring * 8; k++) {
          const a = (k / (ring * 8)) * Math.PI * 2;
          const px = x + Math.cos(a) * ring * 0.5;
          const pz = z + Math.sin(a) * ring * 0.5;
          const py = floorAt(px, pz, y + STEP);
          if (py === null || Math.abs(py - y) > level || (dry && py < -0.05) || !free(px, pz, py)) continue;
          return { x: px, y: py, z: pz };
        }
    return null;
  }
  return { groundOrBed, surfaceAt, steep, floorAt, free, canMove, hits, nearestFree };
}

// One step of walking (dt seconds; vx, vz: your speed in the scene, m/s; moving: you're asking to go)
// body: { x, y, z, fall, onGround } changed in place. → { landed (back on the ground), falling (in the air, going down) }
export function stepWalk(body, rules, vx, vz, moving, dt) {
  let landed = false;
  if (moving) {
    // (inside a walked-on surface (under a cliff's overhang, dropped into it): out to the nearest free spot, as games
    // push you out of what you're in; inside anything else: you can always walk out)
    if (!rules.free(body.x, body.z, body.y)) {
      const over = rules.surfaceAt(body.x, body.z);
      if (over !== null && over > body.y + STEP) {
        const out = rules.nearestFree(body.x, body.y, body.z);
        if (out) Object.assign(body, out);
      }
    }
    // try the whole step; then just across, then just along (sliding on walls); a slide only if it goes somewhere.
    // Where none is free (up against a slope, or put where you couldn't stand): the same three by canMove, which lets
    // you walk away from or along what's at your shoulder, never further into anything
    const nx = body.x + vx * dt;
    const nz = body.z + vz * dt;
    const tries = [[nx, nz], [nx, body.z], [body.x, nz]].filter(([tx, tz], n) => n === 0 || tx !== body.x || tz !== body.z);
    // (checked at the height you'd stand at there: walking uphill, your head never rises into a low branch)
    const feet = (tx, tz) => Math.max(body.y, rules.floorAt(tx, tz, body.y) ?? body.y);
    const go = tries.find(([tx, tz]) => rules.free(tx, tz, feet(tx, tz))) || tries.find(([tx, tz]) => rules.canMove(body.x, body.z, tx, tz, body.y));
    if (go) [body.x, body.z] = go;
  }
  // Up and down
  const floor = rules.floorAt(body.x, body.z, body.y);
  if (body.onGround) {
    if (floor === null || floor < body.y - STEP) body.onGround = false; // (walked off something)
    else body.y = floor; // (exactly on it: the drawn you is eased up a step (people/walk.js), not your feet, or you'd lag on a slope)
  }
  if (!body.onGround) {
    body.fall -= GRAVITY * dt;
    body.y += body.fall * dt;
    if (floor !== null && body.y <= floor && body.fall <= 0) {
      body.y = floor;
      body.fall = 0;
      body.onGround = true;
      landed = true;
    }
  }
  return { landed, falling: !body.onGround && body.fall < 0 };
}

// A fixed-step clock: each frame's time goes in, whole FIXED steps come out (at most MAX_STEPS a frame), and what's left
// over says how far you are into the next one (0 to 1)
export function makeClock() {
  let left = 0;
  return {
    /** @param {number} dt @param {(h: number) => void} step */
    advance(dt, step) {
      left = Math.min(left + Math.max(0, dt), FIXED * MAX_STEPS);
      while (left >= FIXED - 1e-9) {
        step(FIXED);
        left = Math.max(0, left - FIXED);
      }
      return left / FIXED;
    },
    reset() {
      left = 0;
    },
  };
}
