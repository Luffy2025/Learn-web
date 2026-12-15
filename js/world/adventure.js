// Sunrise World: rules at work (docs/WORLD-PLAN.md, phase 7)
//
// Any thing on your island can have rules, made of blocks like Maker's
// (World's own blocks: set "world", defined in world.js):
//   when you talk to (open, use, read, push) this · when you come near
//   this · when the island opens · when this gets the message … · every
//   … seconds
//   say … · ask … (two answers) · start a quest … · quest done … · show
//   … big · open / close this · turn the light on/off · hide / show this ·
//   spin · hop · take me to … · play a sound · set / add to a note (a
//   number to remember, like "key") · wait · send a message · if, if-else,
//   repeat · checks: a note is more/less/equal, the answer was …, … is open
// Only blocks run, never code someone typed, and they can't run away:
// each run has a limit, repeats have a limit, messages wait a moment.
// Notes and quests last while you're on your island (they start again
// next time, or after Build).
//   const adventure = startAdventure(shown, { walk, clean, say, ask, banner, quests, sound })

const MOST_STEPS = 3000; // (in one run)
const STOP = { stop: true };

export function startAdventure(shown, o) {
  let stopped = false;
  const notes = new Map(); // (name → number)
  const quests = []; // [{ text, done }]
  let answer = "";
  const running = new Set();
  const timers = new Set();
  const every = new Map(); // (a stack → seconds since it last ran)

  const rulesOf = (e) => (e._rules = e._rules || o.clean(e.b || []));
  const nameOf = (e) => e.n || ({ "sunrise.chest": "Treasure chest", "sunrise.door": "Door", "sunrise.lamp": "Lamp", "sunrise.lantern": "Garden lantern", "sunrise.lantern_ground": "Little lantern", "sunrise.portal": "Portal" }[e.a] || "");
  const note = (name) => String(name || "").trim().toLowerCase();
  for (const e of shown.entries) e._rules = null; // (rules may have changed in Build)

  function sleep(seconds) {
    return new Promise(function (done) {
      const t = setTimeout(function () {
        timers.delete(t);
        done();
      }, Math.max(0, seconds) * 1000);
      timers.add(t);
    });
  }
  // Run one stack (once at a time: if it's still running, not again)
  async function run(e, stack) {
    const key = stack.id + "@" + shown.entries.indexOf(e);
    if (stopped || running.has(key)) return;
    running.add(key);
    const budget = { left: MOST_STEPS };
    try {
      await list(e, stack.blocks.slice(1), budget);
    } catch (problem) {
      if (problem !== STOP && o.problem) o.problem(nameOf(e), problem);
    } finally {
      running.delete(key);
    }
  }
  async function list(e, blocks, budget) {
    for (const b of blocks || []) {
      if (stopped) throw STOP;
      if (--budget.left < 0) throw new Error("Its rules ran too long, so they stopped (a repeat that never ends?).");
      await step(e, b, budget);
    }
  }
  const thing = (e, name) => (!name || name === "this" ? e : shown.named(name));
  async function step(e, b, budget) {
    const f = b.f || {};
    const actor = shown.actor(e);
    switch (b.type) {
      case "w_say":
        if (actor && o.face) o.face(actor);
        await o.say(nameOf(e), String(f.text || ""), e);
        break;
      case "w_ask":
        if (actor && o.face) o.face(actor);
        answer = String((await o.ask(nameOf(e), String(f.text || ""), [f.a, f.b].filter(Boolean))) || "");
        break;
      case "w_quest":
        if (!quests.some((q) => q.text === f.text)) quests.push({ text: f.text, done: false });
        o.quests(quests.slice());
        break;
      case "w_done": {
        const q = quests.find((x) => x.text === f.text);
        if (q) q.done = true;
        else quests.push({ text: f.text, done: true });
        o.quests(quests.slice());
        o.sound("win");
        o.banner("Quest done: " + f.text);
        break;
      }
      case "w_banner":
        o.banner(String(f.text || ""));
        break;
      case "w_open":
      case "w_close":
        if (actor) {
          actor.open(b.type === "w_open");
          shown.bumpsChanged(); // (a door: now you can walk through)
          o.sound("door");
        }
        break;
      case "w_light":
        if (actor) actor.light(f.how === "switch" ? "switch" : f.how === "on");
        break;
      case "w_hide":
        shown.setHidden(e, true);
        break;
      case "w_show":
        shown.setHidden(e, false);
        break;
      case "w_spin":
        if (actor) actor.spin();
        await sleep(0.5);
        break;
      case "w_hop":
        if (actor) actor.hop();
        await sleep(0.45);
        break;
      case "w_take": {
        const there = shown.named(f.thing);
        if (there && o.walk) {
          const [x, z] = shown.toScene(there.x, there.z);
          o.sound("magic");
          o.walk.goNear(x, z + 1);
        }
        break;
      }
      case "w_sound":
        o.sound(f.name);
        break;
      case "w_set":
        notes.set(note(f.box), Number(f.n) || 0);
        break;
      case "w_add":
        notes.set(note(f.box), (notes.get(note(f.box)) || 0) + (Number(f.n) || 0));
        break;
      case "w_wait":
        await sleep(Number(f.s) || 0);
        break;
      case "w_send":
        send(f.msg);
        break;
      case "w_if":
        if (check(e, b.cond)) await list(e, b.body, budget);
        break;
      case "w_ifelse":
        await list(e, check(e, b.cond) ? b.body : b.body2, budget);
        break;
      case "w_repeat":
        for (let n = 0; n < Math.min(50, Number(f.n) || 0); n++) await list(e, b.body, budget);
        break;
    }
  }
  function check(e, c) {
    if (!c) return false;
    const f = c.f || {};
    if (c.type === "w_compare") {
      const v = notes.get(note(f.box)) || 0;
      const n = Number(f.n) || 0;
      return f.op === "<" ? v < n : f.op === "=" ? v === n : v > n;
    }
    if (c.type === "w_answer") return answer.trim().toLowerCase() === String(f.text || "").trim().toLowerCase();
    if (c.type === "w_isopen") {
      const t = thing(e, f.thing);
      return Boolean(t && shown.actor(t) && shown.actor(t).isOpen);
    }
    return false;
  }
  const stacks = (type) => shown.entries.flatMap((e) => rulesOf(e).filter((s) => s.blocks[0] && s.blocks[0].type === type).map((s) => [e, s]));
  // A message: every "when this gets the message …" runs (a moment later:
  // so messages sent round and round can't freeze anything)
  function send(msg) {
    const want = String(msg || "").trim().toLowerCase();
    const t = setTimeout(function () {
      timers.delete(t);
      for (const [e, s] of stacks("w_receive")) if (String(s.blocks[0].f.msg || "").trim().toLowerCase() === want) run(e, s);
    }, 0);
    timers.add(t);
  }
  // The island opens
  setTimeout(() => !stopped && stacks("w_start").forEach(([e, s]) => run(e, s)), 0);

  // How far a spot (the scene) is from a thing's footprint
  const gap = function (f, x, z) {
    const dx = x - f.x;
    const dz = z - f.z;
    const lx = dx * Math.cos(f.r) - dz * Math.sin(f.r);
    const lz = dx * Math.sin(f.r) + dz * Math.cos(f.r);
    return Math.hypot(lx - Math.max(-f.hx, Math.min(f.hx, lx)), lz - Math.max(-f.hz, Math.min(f.hz, lz)));
  };
  return {
    // You used a thing (the Talk / Open / … button, or F)
    use(e) {
      for (const s of rulesOf(e)) if (s.blocks[0] && s.blocks[0].type === "w_use") run(e, s);
    },
    // Each picture: who you're near, and the "every" timers
    tick(dt, spot) {
      if (stopped) return;
      for (const [e, s] of stacks("w_near")) {
        if (e._hidden) continue;
        const near = gap(shown.footOf(e), spot.x, spot.z) < 1.1;
        if (near && !e._near) run(e, s);
        e._near = near;
      }
      for (const [e, s] of stacks("w_every")) {
        const t = (every.get(s) || 0) + dt;
        if (t >= Math.max(0.5, Number(s.blocks[0].f.s) || 1)) {
          every.set(s, 0);
          run(e, s);
        } else every.set(s, t);
      }
    },
    notes: () => Object.fromEntries(notes),
    quests: () => quests.slice(),
    running: () => running.size,
    send,
    stop() {
      stopped = true;
      for (const t of timers) clearTimeout(t);
      timers.clear();
      for (const e of shown.entries) e._near = false;
      if (o.cancel) o.cancel();
    },
  };
}
