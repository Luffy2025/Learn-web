// Walking's rules, each on its own, on a made-up flat map (docs/design/CORE_DEV_TOOLS_PRD.md, stage 2: R7): a step just
// under and just over the limit, slopes either side of the limit, rock you can walk up and a rock face, a pond deeper
// than wading, a dock, a thin wall, a gap narrower than you and one wider, a shape you were dropped in. No map's art:
// the ground, water, rock and shapes are written here, and the game's own mover (js/world/physics/move.js) walks them.
//   node tests/node/world-rules.mjs            (part of npm run check)
import { pathToFileURL } from "node:url";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { makeWalker } from "./lib/walking.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const t0 = Date.now();
const move = await import(pathToFileURL(join(ROOT, "js", "world", "physics", "move.js")).href);
const { STEP, RADIUS } = move;
let failed = 0;
let checks = 0;
const check = (ok, what) => {
  checks++;
  if (!ok) {
    failed++;
    console.log("FAIL " + what);
  }
};

// A made-up world: flat ground at 0 everywhere, unless o says otherwise
//   o.ground(x, z) → height or null (water)   o.wade(x, z) → a wade's bed or null   o.rock(x, z) → rock's top or null
//   o.shapes: [{ x, z, r?, hx?, hz?, top }]
const world = (o) => ({
  groundAt: (x, z) => (o.ground ? o.ground(x, z) : 0),
  wadeAt: (x, z) => (o.wade ? o.wade(x, z) : null),
  surfaceAt: (x, z) => (o.rock ? o.rock(x, z) : null),
  bumpsNear: () => (o.shapes || []).map((s) => ({ r: 0, hx: 0, hz: 0, ...s })),
});
// Walk east from x = 0 (z = 0) for secs: where you end
const east = (o, secs = 2, from = [0, 0]) => {
  const w = world(o);
  const rules = move.makeRules(w);
  const walker = makeWalker(w, rules, move);
  const body = { x: from[0], y: rules.floorAt(from[0], from[1], 0) ?? 0, z: from[1], fall: 0, onGround: true };
  walker.walk(body, 1, 0, secs);
  return { ...body, wrong: walker.judge(body) };
};
const r2 = (v) => Math.round(v * 100) / 100;
const ends = (b) => " (ended at x " + r2(b.x) + ", y " + r2(b.y) + (b.wrong.length ? ", " + b.wrong.join(", ") : "") + ")";

// ----- Steps: up one just under the limit; not up one just over -----
{
  const under = east({ ground: (x) => (x > 2 ? STEP - 0.02 : 0) });
  check(under.x > 4 && Math.abs(under.y - (STEP - 0.02)) < 0.01, "a step of " + (STEP - 0.02).toFixed(2) + " m: up it" + ends(under));
  const over = east({ ground: (x) => (x > 2 ? STEP + 0.04 : 0) });
  check(over.x < 2 && over.x > 1.5 && over.y < 0.01, "a step of " + (STEP + 0.04).toFixed(2) + " m: stopped at it" + ends(over));
}
// ----- Slopes of ground: up a walkable one; stopped by one too steep (a rise of more than a step across your width) -----
{
  const gentle = east({ ground: (x) => Math.max(0, x - 2) * 0.7 }, 3);
  check(gentle.x > 6 && gentle.y > 2, "a slope of 35°: up it" + ends(gentle));
  const steep = east({ ground: (x) => Math.max(0, x - 2) * 1.3 }, 3);
  check(steep.x < 2.3 && steep.y < 0.4, "a slope of 52°: stopped at its foot" + ends(steep));
}
// ----- Rock (a walked-on surface): up a ramp of rock; stopped by a face of rock; never inside it -----
{
  const ramp = east({ rock: (x) => (x > 2 && x < 20 ? (x - 2) * 0.5 : null) }, 3);
  check(ramp.x > 10 && Math.abs(ramp.y - (ramp.x - 2) * 0.5) < 0.2 && !ramp.wrong.length, "a ramp of rock: up it, on it" + ends(ramp));
  const face = east({ rock: (x) => (x > 2 && x < 8 ? 3 : null) });
  check(face.x < 2 && face.y < 0.01 && !face.wrong.length, "a face of rock 3 m high: stopped at it" + ends(face));
  // (dropped under rock's top: pushed out to the nearest free spot)
  const under = east({ rock: (x, z) => (Math.abs(x) < 1 && Math.abs(z) < 1 ? 2 : null) }, 1);
  check(Math.abs(under.x) > 1 && under.y < 0.01 && !under.wrong.length, "dropped inside rock: out of it" + ends(under));
}
// ----- Water: wading into the shallows (slower); stopped where it's deeper than wading -----
{
  const shallow = east({ ground: (x) => (x > 2 ? null : 0), wade: (x) => (x > 2 ? -0.5 : null) }, 2);
  check(shallow.x > 2 + 4.2 * 0.55 && shallow.x < 2 + 4.2 * 0.55 * 1.8 && Math.abs(shallow.y + 0.5) < 0.01, "shallow water: in, at a wade's speed" + ends(shallow));
  const deep = east({ ground: (x) => (x > 2 ? null : 0), wade: (x) => (x > 2 && x < 4 ? -0.5 : null) }, 3);
  check(deep.x > 2 && deep.x < 4 && !deep.wrong.length, "water deeper than wading: stopped at its edge" + ends(deep));
  const sea = east({ ground: (x) => (x > 2 ? null : 0) });
  check(sea.x < 2 && sea.y < 0.01, "deep water straight from the shore: stopped at the shore" + ends(sea));
}
// ----- A dock over deep water: along it; stopped at its end -----
{
  const dock = east({ ground: (x, z) => (x <= 2 ? 0 : x < 7 && Math.abs(z) < 1 ? 0.2 : null) }, 3);
  check(dock.x > 6 && dock.x < 7 && Math.abs(dock.y - 0.2) < 0.01, "a dock: along it, stopped at its end" + ends(dock));
}
// ----- Shapes: a thin wall never walked through; a gap narrower than you, no; wider, yes; a low thing stepped onto -----
{
  const wall = east({ shapes: [{ x: 3, z: 0, hx: 0.03, hz: 3, top: 2 }] }, 3);
  check(wall.x < 3 - RADIUS + 0.01 && wall.x > 2.5, "a wall 6 cm thick: never through it" + ends(wall));
  const gap = (w) => [{ x: 3, z: -(w / 2 + 1), hx: 0.2, hz: 1, top: 2 }, { x: 3, z: w / 2 + 1, hx: 0.2, hz: 1, top: 2 }];
  const narrow = east({ shapes: gap(RADIUS * 2 - 0.1) }, 3);
  check(narrow.x < 3, "a gap " + (RADIUS * 2 - 0.1).toFixed(2) + " m wide (narrower than you): not through it" + ends(narrow));
  const wide = east({ shapes: gap(RADIUS * 2 + 0.1) }, 3);
  check(wide.x > 6, "a gap " + (RADIUS * 2 + 0.1).toFixed(2) + " m wide: through it" + ends(wide));
  const low = east({ shapes: [{ x: 4, z: 0, hx: 1, hz: 2, top: 0.15 }] }, 1.2);
  check(Math.abs(low.y - 0.15) < 0.01, "a thing 15 cm high: stepped onto" + ends(low));
  const inside = east({ shapes: [{ x: 0, z: 0, hx: 0.5, hz: 0.5, top: 2 }] }, 1);
  check(inside.x > 0.5 + RADIUS && !inside.wrong.length, "dropped inside a shape: walked out of it" + ends(inside));
}
// ----- Never through or up what stops you, even after being somewhere you couldn't stand (the stage review's cases) -----
{
  // (a 3 m rock wall at x 3 to 4 with a 10 cm slot in it)
  const slot = east({ rock: (x, z) => (x > 3 && x < 4 && Math.abs(z) > 0.05 ? 3 : null) }, 2);
  check(slot.x < 3, "a 10 cm slot in a rock wall: not through it" + ends(slot));
  // (a 20 cm strip of land out over the sea)
  const strip = east({ ground: (x, z) => (x < 2 || Math.abs(z) < 0.1 ? 0 : null) }, 2);
  check(strip.x < 2.1, "a 20 cm strip of land over the sea: not along it" + ends(strip));
  // (starting up against rock (not free), then walking at a 3 m terrace)
  const terrace = east({ rock: (x, z) => (z < -0.15 && z > -1 ? 3 : null), ground: (x) => (x > 2 ? 3 : 0) }, 2);
  check(terrace.y < 0.01 && terrace.x < 2, "touching rock, then at a 3 m terrace: not up it" + ends(terrace));
  // (starting up against rock, then at a wall 6 cm thick)
  const wall = east({ rock: (x, z) => (z < -0.15 && z > -1 ? 3 : null), shapes: [{ x: 3, z: 0, hx: 0.03, hz: 3, top: 2 }] }, 2);
  check(wall.x < 3 - RADIUS + 0.01, "touching rock, then at a thin wall: not through it" + ends(wall));
  // (starting up against rock: you can still walk away along it)
  const along = east({ rock: (x, z) => (z < -0.15 && z > -1 ? 3 : null) }, 1);
  check(along.x > 3, "touching rock: walk on along it" + ends(along));
}
// ----- A model's built-in collision (docs/COLLISION.md): its posts stop you; its roof, above your head, doesn't -----
{
  const roofed = { shapes: [{ x: 4, z: 0, hx: 1.5, hz: 1.5, y0: 2.2, top: 2.7 }, { x: 4, z: 1.4, hx: 0.21, hz: 0.21, y0: 0, top: 2.4 }] };
  const under = east(roofed, 2);
  check(under.x > 6 && !under.wrong.length, "a pergola's roof above your head: walk under it" + ends(under));
  const post = east({ shapes: [{ x: 3, z: 0, hx: 0.21, hz: 0.21, y0: 0, top: 2.4 }] }, 2);
  check(post.x < 3 - 0.21 - RADIUS + 0.01, "its post: stopped at it" + ends(post));
}
// ----- Falling: off a ledge, down onto the ground below; never on air -----
{
  const ledge = east({ ground: (x) => (x > 2 ? 0 : 3) }, 2, [0, 0]);
  check(ledge.x > 3 && ledge.y < 0.01 && !ledge.wrong.length, "off a 3 m ledge: down onto the ground" + ends(ledge));
}
// ----- The same at any frame rate -----
{
  const at = (frame) => {
    const w = world({ ground: (x) => Math.max(0, x - 2) * 0.7, shapes: [{ x: 5, z: 0.3, round: 0.4, hx: 0.4, hz: 0.4, top: 2 }] });
    const rules = move.makeRules(w);
    const walker = makeWalker(w, rules, move, frame);
    const body = { x: 0, y: 0, z: 0, fall: 0, onGround: true };
    return walker.walk(body, 1, 0, 3);
  };
  const a = at(1 / 20);
  const same = [1 / 30, 1 / 60, 1 / 144].every((f) => {
    const b = at(f);
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-9;
  });
  check(same, "the same walk at 20, 30, 60 and 144 frames a second");
}
// ----- The final review's: the numbers pinned (a wrong step height would pass checks built from it); the slope limit
// bracketed close (it lies between 43.5° and 45°); the judge itself tested: each fault placed, each word expected -----
{
  check(STEP === 0.24 && RADIUS === 0.26, "the step is 24 cm and you're 26 cm from your middle to your side (pinned: STEP " + STEP + ", RADIUS " + RADIUS + ")");
  const up43 = east({ ground: (x) => Math.max(0, x - 2) * Math.tan((43 * Math.PI) / 180) }, 3);
  const up46 = east({ ground: (x) => Math.max(0, x - 2) * Math.tan((46 * Math.PI) / 180) }, 3);
  check(up43.x > 6 && up46.x < 2.3 && up46.y < 0.4, "the slope limit: 43° walked up, 46° stopped at its foot" + ends(up43) + ends(up46));
  const judged = (o, body) => {
    const w = world(o);
    const walker = makeWalker(w, move.makeRules(w), move);
    return walker.judge(Object.assign({ fall: 0, onGround: true }, body));
  };
  check(judged({}, { x: 0, y: 0, z: 0 }).length === 0, "the judge: standing free on flat ground, nothing wrong");
  check(judged({ shapes: [{ x: 0, z: 0, hx: 0.5, hz: 0.5, top: 1 }] }, { x: 0, y: 0, z: 0 }).includes("inside"), "the judge: in a box taller than a step: \"inside\"");
  check(judged({}, { x: 0, y: 1, z: 0 }).includes("on air"), "the judge: standing 1 m over flat ground: \"on air\"");
  check(judged({ ground: () => null }, { x: 0, y: -1.5, z: 0 }).includes("too deep"), "the judge: on foot where there's only deep water: \"too deep\"");
  const walls = [{ x: 0.6, z: 0, hx: 0.1, hz: 1, top: 2 }, { x: -0.6, z: 0, hx: 0.1, hz: 1, top: 2 }, { x: 0, z: 0.6, hx: 1, hz: 0.1, top: 2 }, { x: 0, z: -0.6, hx: 1, hz: 0.1, top: 2 }];
  check(judged({ shapes: walls }, { x: 0, y: 0, z: 0 }).includes("stuck"), "the judge: boxed in by four walls: \"stuck\"");
}
console.log(failed ? failed + " of " + checks + " World rules checks failed" : "World rules: " + checks + " checks passed (" + (Date.now() - t0) + " ms)");
process.exit(failed ? 1 : 0);
