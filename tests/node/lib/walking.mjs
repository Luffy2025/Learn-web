// Walking a World built in Node (tests/node/lib/world.mjs) with the game's own mover and fixed-step clock
// (physics/move.js), as people/walk.js does: frames of any length in, 1/60 s steps out, the stick all the way (RUN),
// slower wading. Shared by tests/node/world-walk.mjs and tools/walk.mjs (npm run walk).
//   const w = makeWalker(world, rules, move, frame)   move: physics/move.js; frame: how long a frame is (1/20 s: the browser's recording)
//   w.goTo(x, z)                a body standing there (null: no ground, or no room)
//   w.walk(body, dx, dz, secs)  walks one way, then stands for 1 s
//   w.judge(body)               what's wrong where the body ended: [] or ["inside", "on air", "too deep", "stuck"]
export const RUN = 4.2; // (people/walk.js SPEED.run: the stick all the way)
export const DIRS = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const D = Math.SQRT1_2;
export const DIRS8 = { ...DIRS, NE: [D, -D], NW: [-D, -D], SE: [D, D], SW: [-D, D] };
const EIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];

export function makeWalker(world, rules, move, frame = 1 / 20) {
  const { stepWalk, makeClock } = move;
  // (as the game's goTo: any ground, however high; on what's there at the foot)
  const goTo = (x, z) => {
    const g = world.groundAt(x, z);
    if (g === null || !rules.free(x, z, g + 9)) return null;
    return { x, y: rules.floorAt(x, z, 0), z, fall: 0, onGround: true };
  };
  const walk = (body, dx, dz, secs) => {
    const clock = makeClock();
    const frames = Math.round(secs / frame);
    for (let k = 0; k < frames; k++)
      clock.advance(frame, (h) => {
        const slow = world.groundAt(body.x, body.z) === null ? 0.55 : 1;
        stepWalk(body, rules, dx * RUN * slow, dz * RUN * slow, true, h);
      });
    for (let k = 0; k < Math.round(1 / frame); k++) clock.advance(frame, (h) => stepWalk(body, rules, 0, 0, false, h));
    return body;
  };
  const judge = (body) => {
    const wrong = [];
    // (inside: in a shape taller than a step, or rock above your feet at your middle or round your body (15 cm
    // out: your body, not the edge that touches a face); standing by a steep slope is not inside)
    const over = rules.surfaceAt(body.x, body.z);
    const rockIn = [[0, 0], [0.15, 0], [-0.15, 0], [0, 0.15], [0, -0.15]].some(([dx, dz]) => {
      const top = rules.surfaceAt(body.x + dx, body.z + dz);
      return top !== null && top > body.y + 0.25;
    });
    if (world.bumpsNear(body.x, body.z).some((b) => rules.hits(b, body.x, body.z) && b.top > body.y + 0.25 && !b.soft && !(b.y0 > body.y + 1.6)) || rockIn) wrong.push("inside"); // (a roof over your head isn't inside)
    // (on air: standing, with nothing under you (the ground, a wade's bed, rock, a thing's top) within 5 cm, asked of
    // the world itself, not the mover's floor)
    if (body.onGround) {
      const under = [[0, 0], [0.26, 0], [-0.26, 0], [0, 0.26], [0, -0.26]].some(([dx, dz]) => {
        const px = body.x + dx;
        const pz = body.z + dz;
        const tops = [world.groundAt(px, pz), world.wadeAt ? world.wadeAt(px, pz) : null, world.surfaceAt ? world.surfaceAt(px, pz) : null];
        return tops.some((t) => t !== null && Math.abs(t - body.y) < 0.05) || (dx === 0 && dz === 0 && world.bumpsNear(px, pz).some((b) => rules.hits(b, px, pz) && Math.abs(b.top - body.y) < 0.05));
      });
      if (!under) wrong.push("on air");
    }
    // (too deep: on foot in water deeper than wading)
    if (rules.groundOrBed(body.x, body.z) === null && over === null) wrong.push("too deep");
    // (stuck: none of eight ways moves you 30 cm in a second)
    if (!EIGHT.some(([ax, az]) => {
      const t = walk(Object.assign({}, body), ax, az, 1);
      return Math.hypot(t.x - body.x, t.z - body.z) > 0.3;
    })) wrong.push("stuck");
    return wrong;
  };
  return { goTo, walk, judge };
}
