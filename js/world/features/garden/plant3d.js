// Sunrise World's farm: planting from the hotbar (docs/design/GARDEN_FARM_PRD.md, "The contract: stage H"; the product
// owner's ask). By your field the hotbar (Build's) is your seeds, each slot the ripe crop's own model with the seeds'
// count: Build is asked to show them (`hotbarOf`, a request: decision 0006). Hold one, then tap a plot on the 3D field to
// plant it, with the window's own call. The window stays the full way to plant (and the keyboard's and screen reader's).
// Nothing here moves the camera or stops its events: a drag still turns it, a pinch still zooms.
//   const planting = makePlanting(the)  (the: index.js's parts: game, w, three, onHome, windowOpen, island, placeOn,
//     modelOf, fieldId, openScreen)
//   → { tick(dt), answered(), mode(mode), windowOpening(), waiting(), close(), state }
import * as G from "./grow.js";
import { lastSeedOf, chooseSeed } from "./farm.js";

const IN = 1.5; // (metres from the field's edge: the bar turns into your seeds, once you've been there half a second)
const OUT = 3; // (…and back to your things past this)
const CHECK = 0.5; // (seconds between near checks: in range at two checks running is half a second there)
const TAP = { far: 8, time: 700 }; // (Build's: a press that moves under 8 px and lets go within 0.7 s is a tap)
const SLACK = 0.15; // (a near miss onto a path, in metres: the nearest plot)
const OFF = 1; // (a tap this close to the field, off its soil: "tap the soil")
const GATHER = 300; // (taps within this many ms go in one call: the server takes 5 calls a second)
const SAY_FOR = 3000; // (what happened, in the bar's line, then the holding words again)
const FLASH_FOR = 650;

const calm = () => document.documentElement.classList.contains("calmMotion") || Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

export function makePlanting(the) {
  let near = false;
  let wasIn = false; // (in range at the last check)
  let clock = 0;
  let order = null; // (the slots, set when the bar turns into your seeds: [{ key, crop, rare, planted } | { special }])
  let held = null; // (the slot's seeds you hold: one of order's)
  let view = null; // (the 3D view's canvas, while you hold seeds: its listeners on)
  const fingers = new Set(); // (pointers down on the 3D view)
  let press = null; // ({ id, x, y, t, at, moved })
  let hover = null; // (a mouse's place on the screen ({ x, y }), worked out at the next frame)
  let lit = null; // (the plot lit by a press or the mouse)
  let flashing = null; // ({ plot, timer }: a plot you can't plant on, flashing coral)
  let gathering = null; // ({ crop, plots, timer })
  const onTheWay = new Map(); // (plot → the seeds planted there: gathered or sent, not answered yet)
  const sending = new Set(); // (calls on their way)
  let said = null; // ({ text, timer })

  const game = () => the.game();
  const farm = () => the.w().farm;
  const ready = () => Boolean(farm() && farm().ready && farm().data && farm().rows);
  const cropOf = (id) => farm().rows.crops.find((c) => c.id === id) || null;
  const level = () => Number(farm().data.farm.level) || 1;
  const pendingOf = (planted) => [...onTheWay.values()].filter((c) => c === planted).length;
  const leftOf = (e) => (farm().data.items[e.key] || 0) - pendingOf(e.planted);
  const nameOf = (e) => (e.rare ? "rare " + cropOf(e.crop).name.toLowerCase() : cropOf(e.crop).name.toLowerCase());
  const drawn = () => (the.three() ? the.three().drawn : null);

  // ----- Near your field: the bar is your seeds -----
  // (how far you are from the field's edge, in metres; null: not now (not your home island, Build, the window open…))
  function distance() {
    const g = game();
    const t = the.three();
    if (!g || !the.onHome() || g.mode === "build" || the.windowOpen() || !ready() || !t || !t.field || !g.shown || !g.shown.footOf) return null;
    const you = g.me && g.me.spot && g.me.spot();
    if (!you) return null;
    const f = g.shown.footOf(t.field);
    const dx = you.x - f.x;
    const dz = you.z - f.z;
    const lx = Math.abs(dx * Math.cos(f.r) - dz * Math.sin(f.r));
    const lz = Math.abs(dx * Math.sin(f.r) + dz * Math.cos(f.r));
    return Math.hypot(Math.max(0, lx - f.hx), Math.max(0, lz - f.hz));
  }
  // (your seeds in the order the bar keeps while it's your seeds: the seeds you chose last first, then the Shop's order;
  // rare ones last (as the window's picker); none: Buy seeds; more than 9 kinds: 8 and More seeds)
  function makeOrder() {
    const last = lastSeedOf();
    const seeds = Object.entries(farm().data.items)
      .map(([key, n]) => ({ key, n, item: G.itemOf(key) }))
      .filter((x) => x.n > 0 && x.item && x.item.kind === "seed" && cropOf(x.item.crop) && cropOf(x.item.crop).special !== "giant") // (stage 4e: giants grow on the big bed: never planted from here)
      .map((x) => /** @type {any} */ ({ key: x.key, crop: x.item.crop, rare: x.item.rare, planted: x.item.crop + (x.item.rare ? "~rare" : "") }));
    // (stage 4d: precious seeds last beside the rare ones, never first by "last chosen": a quick run of taps never spends
    // beans by surprise; stage S2: special plants' seeds after them, marked)
    const late = (e) => G.seedRank(cropOf(e.crop), e.rare);
    seeds.sort((a, b) => late(a) - late(b) || Number(!late(b) && b.crop === last) - Number(!late(a) && a.crop === last) || (cropOf(a.crop).sort || 0) - (cropOf(b.crop).sort || 0));
    if (!seeds.length) return [{ special: "buy", key: "buy" }];
    return seeds.length > 9 ? seeds.slice(0, 8).concat([{ special: "more", key: "more" }]) : seeds;
  }
  // (the bar's line: what happened, for a moment; else what to do)
  function saysNow() {
    if (said) return said.text;
    if (held) return "Tap a plot to plant " + nameOf(held) + " (" + Math.max(0, leftOf(held)) + ")";
    return "Your seeds: pick one, then tap your field";
  }
  // (the set Build shows: only counts, pressed and the line change while it's your seeds)
  function setNow() {
    const items = order.map(function (e) {
      if (e.special === "buy") return { key: e.key, name: "Buy seeds", icon: "store" };
      if (e.special === "more") return { key: e.key, name: "More seeds", icon: "ellipsis" };
      const c = cropOf(e.crop);
      const n = Math.max(0, leftOf(e));
      const locked = c.level > level();
      const name = (e.rare ? "Rare " + c.name.toLowerCase() + " seeds" : G.seedName(c)) + ": " + (locked ? "from level " + c.level : n);
      const item = { key: e.key, name, model: the.modelOf(e.crop), count: locked ? null : n, mark: e.rare ? "sparkles" : c.special === "precious" ? "star" : c.special === "plant" ? "flower" : c.special === "travel" || c.special === "trip" ? "map" : null, locked, empty: !locked && n < 1 };
      return locked ? item : Object.assign(item, { pressed: Boolean(held && held.key === e.key) }); // (a toggle: only seeds you can hold)
    });
    return { label: "Seeds to plant", says: saysNow(), items, use };
  }
  const lend = () => game() && game().ask("build").hotbarOf && game().ask("build").hotbarOf(order ? setNow() : null);
  function say(text) {
    if (said) clearTimeout(said.timer);
    said = { text, timer: setTimeout(() => ((said = null), near && lend()), SAY_FOR) };
    if (near) lend();
  }
  function enter() {
    near = true;
    order = makeOrder();
    lend();
  }
  function leave() {
    const was = near;
    near = false;
    wasIn = false;
    putDown(true);
    order = null;
    if (said) clearTimeout(said.timer);
    said = null;
    if (was) lend();
  }

  // ----- Holding seeds -----
  function use(n) {
    const e = order && order[n];
    if (!e || !ready()) return;
    if (e.special === "buy") return the.openScreen("shop:seeds");
    if (e.special === "more") return the.openScreen("seeds");
    // (run out: where more come from (stage S1): precious seeds in the Shop's Rare tab, rare ones are gifts (the
    // warehouse), the rest in Seeds)
    const more = () => the.openScreen(e.rare ? "warehouse" : cropOf(e.crop).special === "precious" || cropOf(e.crop).special === "plant" ? "shop:rare" : cropOf(e.crop).special === "feed" ? "shop:ranch" : cropOf(e.crop).special === "travel" ? "trips" : cropOf(e.crop).special === "trip" ? "shop:merchant" : "shop:seeds"); // (stage 6b2: a travel crop's from your pet's trips; 6t: travel berries' from the merchant) // (stage S2: a special plant's too; 5a1: grass seeds are the Ranch tab's)
    if (held && held.key === e.key) return leftOf(e) < 1 ? more() : putDown();
    const c = cropOf(e.crop);
    if (c.level > level()) return say(c.name + " seeds are from level " + c.level);
    if (leftOf(e) < 1) return more();
    if (!e.rare && c.special !== "precious" && c.special !== "plant" && c.special !== "travel" && c.special !== "trip") chooseSeed(e.crop);
    held = e;
    listen(true);
    if (said) clearTimeout(said.timer);
    said = null;
    outlinesNow();
    lend();
  }
  function putDown(quiet) {
    if (!held && !view) return;
    held = null;
    listen(false);
    press = null;
    hover = null;
    lit = null;
    outlinesNow();
    if (!quiet) lend();
  }
  // (the outlines: each empty plot of yours while you hold seeds (and one you can't plant on, flashing))
  function outlinesNow() {
    const d = drawn();
    const t = the.three();
    if (!d) return;
    if (!held || !t.field || !ready() || !game().shown) return d.outlines.set([]);
    const f = game().shown.footOf(t.field);
    const cells = [];
    for (let n = 0; n < 24; n++) {
      const row = farm().data.plots.find((p) => p.plot === n);
      if (!(row && !row.crop) && !(flashing && flashing.plot === n)) continue;
      const at = the.placeOn(f, n);
      cells.push({ x: at.x, y: at.y + 0.02, z: at.z, turn: f.r, w: ((G.FIELD.plot * f.hx) / (G.FIELD.width / 2)) * 0.9, d: ((G.FIELD.plot * f.hz) / (G.FIELD.depth / 2)) * 0.9, plot: n });
    }
    // (stage S2: holding a special plant's seed over an empty plot: the plots it would help from there, in lavender)
    const hc = cropOf(held.crop);
    if (hc && hc.special === "plant" && ["fruit", "xp", "luck"].includes(hc.power) && lit !== null && lit < 24 && cells.some((c) => c.plot === lit)) {
      for (const n of G.neighboursOf(lit, farm().data.plots.map((p) => p.plot))) {
        const had = cells.find((c) => c.plot === n);
        if (had) (had.help = true);
        else {
          const at = the.placeOn(f, n);
          cells.push({ x: at.x, y: at.y + 0.02, z: at.z, turn: f.r, w: ((G.FIELD.plot * f.hx) / (G.FIELD.width / 2)) * 0.9, d: ((G.FIELD.plot * f.hz) / (G.FIELD.depth / 2)) * 0.9, plot: n, help: true });
        }
      }
    }
    d.outlines.set(cells);
    if (flashing) d.outlines.flash(flashing.plot);
    light();
  }
  function light() {
    const d = drawn();
    if (d) d.outlines.light([...onTheWay.keys()].concat(lit === null ? [] : [lit]));
  }
  // (a special plant's seed held: the plots it would help follow the plot lit (stage S2))
  const helpsHeld = () => Boolean(held && cropOf(held.crop) && cropOf(held.crop).special === "plant");
  const lightAt = (plot) => plot !== lit && ((lit = plot), helpsHeld() ? outlinesNow() : light());
  // (can't plant there: said, and the plot flashes coral once (not with calm motion))
  function refuse(plot, text) {
    say(text);
    if (calm()) return;
    if (flashing) clearTimeout(flashing.timer);
    flashing = { plot, timer: setTimeout(() => ((flashing = null), outlinesNow()), FLASH_FOR) };
    outlinesNow();
  }

  // ----- A tap on the field -----
  const keys = (ev) => ev.key === "Escape" && held && !document.querySelector("dialog[open]") && putDown();
  const handlers = { pointerdown: onDown, pointermove: onMove, pointerup: onUp, pointercancel: onCancel, pointerleave: onLeave };
  function listen(on) {
    if (on && !view) {
      view = document.getElementById("worldCanvas");
      if (!view) return;
      for (const [name, fn] of Object.entries(handlers)) view.addEventListener(name, fn, { passive: true });
      document.addEventListener("keydown", keys);
    } else if (!on && view) {
      for (const [name, fn] of Object.entries(handlers)) view.removeEventListener(name, fn);
      document.removeEventListener("keydown", keys);
      view = null;
      fingers.clear();
    }
  }
  function ndc(ev) {
    if (!view) return [0, 0];
    const r = view.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1];
  }
  // What a point on the screen means: { plot } (a plot), { off: true } (just off the field's soil), or null. The first
  // thing under it: one of the garden's plants (its plot), another thing in front (nothing), else the point on the
  // field's soil, into the field's own metres, then the plot there (a near miss onto a path: the nearest)
  function whatIsAt(nx, ny) {
    const t = the.three();
    const shown = game() && game().shown;
    if (!t || !t.field || !shown || !shown.pointAt || !shown.footOf) return null;
    // (the point on the soil first: a plane, cheap; far off the field (more than a tall crop's reach): nothing, no rays)
    const f = shown.footOf(t.field);
    const p = shown.pointAt(nx, ny, f.y0 + (f.y1 - f.y0) * (G.FIELD.soil / G.FIELD.height));
    if (!p) return null;
    const dx = p.x - f.x;
    const dz = p.z - f.z;
    const sx = ((dx * Math.cos(f.r) - dz * Math.sin(f.r)) / f.hx) * (G.FIELD.width / 2);
    const sz = ((dx * Math.sin(f.r) + dz * Math.cos(f.r)) / f.hz) * (G.FIELD.depth / 2);
    const out = Math.hypot(Math.max(0, Math.abs(sx) - G.FIELD.width / 2), Math.max(0, Math.abs(sz) - G.FIELD.depth / 2));
    if (out > 3) return null;
    const crop = t.drawn.cropUnder(nx, ny);
    const thing = shown.hitAt ? shown.hitAt(nx, ny) : null;
    if (crop && (!thing || crop.distance <= thing.distance + 0.01)) return { plot: crop.plot };
    if (thing && !(thing.id === the.fieldId && (!thing.entry || thing.entry === t.field))) return null;
    const hit = G.plotAt(sx, sz, SLACK);
    if (hit) return { plot: hit.plot };
    return out <= OFF ? { off: true } : null;
  }
  function onDown(ev) {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    fingers.add(ev.pointerId);
    if (fingers.size > 1) {
      // (two fingers: the camera's)
      press = null;
      return lightAt(null);
    }
    const [nx, ny] = ndc(ev);
    const at = whatIsAt(nx, ny);
    press = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), at, moved: false };
    lightAt(at && at.plot !== undefined ? at.plot : null);
  }
  function onMove(ev) {
    if (press && press.id === ev.pointerId && !press.moved && Math.hypot(ev.clientX - press.x, ev.clientY - press.y) >= TAP.far) {
      press.moved = true; // (a drag: the camera's)
      lightAt(null);
    }
    if (ev.pointerType === "mouse" && !fingers.size) hover = { x: ev.clientX, y: ev.clientY };
  }
  // (the mouse gone off the 3D view (onto the hotbar…): nothing lit)
  function onLeave(ev) {
    if (ev.pointerType !== "mouse" || press) return;
    hover = null;
    lightAt(null);
  }
  function onUp(ev) {
    const was = fingers.delete(ev.pointerId);
    const p = press;
    if (!p || p.id !== ev.pointerId) return;
    press = null;
    lightAt(null);
    if (!was || p.moved || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) >= TAP.far || performance.now() - p.t >= TAP.time || !p.at) return;
    // (stage 4e: a tap on the big bed: its giant grows in the Garden, never planted from here)
    if (the.onBed) {
      const [bx, by] = ndc(ev);
      const on = the.onBed(bx, by);
      if (on === "ranch") return; // (an animal: the ranch's own tap collects or pets it)
      if (on) return say("The big bed's giant grows in the Garden");
    }
    if (p.at.off) {
      say("Tap the soil inside your field");
      if (!calm() && drawn()) drawn().outlines.pulse();
      return;
    }
    // (planted only if let go on the same plot)
    const [nx, ny] = ndc(ev);
    const up = whatIsAt(nx, ny);
    if (up && up.plot === p.at.plot) tapPlot(p.at.plot);
  }
  function onCancel(ev) {
    fingers.delete(ev.pointerId);
    if (press && press.id === ev.pointerId) (press = null), lightAt(null);
  }

  // ----- Planting -----
  function tapPlot(plot) {
    if (!held || !ready() || onTheWay.has(plot)) return;
    const row = farm().data.plots.find((r) => r.plot === plot);
    if (!row) return refuse(plot, "That plot isn't yours yet: buy it in the Garden");
    if (row.crop) return refuse(plot, "That plot has a crop: harvest it in the Garden");
    if (leftOf(held) < 1) return refuse(plot, "No " + (held.rare ? nameOf(held) + " seeds" : G.seedName(cropOf(held.crop)).toLowerCase()) + " left: buy more in the Garden");
    if (gathering && gathering.crop !== held.planted) send();
    if (!gathering) gathering = { crop: held.planted, plots: [], timer: 0 };
    gathering.plots.push(plot);
    onTheWay.set(plot, held.planted);
    clearTimeout(gathering.timer);
    gathering.timer = setTimeout(send, GATHER);
    light();
    lend();
  }
  // (the gathered taps in one call (one request id); its answer said, unless you've left the island since; refused:
  // the server's words, and your farm read again)
  function send() {
    const g = gathering;
    if (!g) return;
    gathering = null;
    clearTimeout(g.timer);
    const me = the.island();
    const settle = () => g.plots.forEach((n) => onTheWay.get(n) === g.crop && onTheWay.delete(n));
    const e = { crop: g.crop.replace(/~rare$/, ""), rare: /~rare$/.test(g.crop), planted: g.crop, key: "seed." + g.crop };
    const call = the
      .w()
      .act(g.plots, "plant", g.crop)
      .then(function (a) {
        settle();
        if (the.island() !== me || !ready()) return;
        const done = (a && a.done) || [];
        const words = [];
        if (done.length) words.push("Planted " + done.length + " × " + nameOf(e) + " (" + Math.max(0, leftOf(e)) + " left)");
        if (done.length < g.plots.length) words.push((g.plots.length - done.length === 1 ? "1 plot wasn't" : g.plots.length - done.length + " plots weren't") + " empty");
        for (const l of (a && a.levels) || []) words.push("Level " + l.level + "!");
        if (words.length) say(words.join(". "));
      })
      .catch(function (problem) {
        settle();
        if (the.island() !== me) return;
        say(the.w().words(problem));
        return the.w().call("farmGet").catch(() => null);
      })
      .finally(function () {
        sending.delete(call);
        if (the.island() === me && near) (outlinesNow(), lend());
      });
    sending.add(call);
  }

  return {
    // Each frame: the plot under the mouse (once a frame); twice a second: are you by your field?
    tick(dt) {
      if (hover && held) {
        const [nx, ny] = ndc({ clientX: hover.x, clientY: hover.y });
        const at = whatIsAt(nx, ny);
        hover = null;
        if (!press) lightAt(at && at.plot !== undefined ? at.plot : null);
      }
      clock += dt || 0;
      if (clock < CHECK) return;
      clock = 0;
      // (the bar hidden (a phone on its side, talking): the seeds can't be seen held: put down)
      if (held && game() && game().ask("build").hotbarShowing && !game().ask("build").hotbarShowing()) putDown();
      const d = distance();
      const inside = d !== null && d <= IN;
      if (!near && inside && wasIn) enter();
      else if (near && (d === null || d > OUT)) leave();
      wasIn = inside;
    },
    // (your farm's answer: the counts and the outlines as they are now)
    answered() {
      if (!near) return;
      outlinesNow();
      lend();
    },
    // (Build: your things)
    mode(mode) {
      if (mode === "build") leave();
    },
    // (the Garden button: the seeds put down, your things back; the order made again when the window's shut)
    windowOpening() {
      leave();
    },
    // (plantings on their way, sent now: the window waits for them (under a second))
    waiting() {
      send();
      return Promise.allSettled([...sending]);
    },
    // (leaving the island: taps still gathering sent now (their words dropped); everything taken away)
    close() {
      send();
      leave();
      listen(false);
      if (flashing) clearTimeout(flashing.timer);
      flashing = null;
      clock = 0;
    },
    // (for the tests)
    get state() {
      return { near, held: held ? held.key : null, order: order ? order.map((e) => e.key) : null, onTheWay: [...onTheWay.keys()], lit, gathering: gathering ? gathering.plots.slice() : null, listening: Boolean(view), says: near ? saysNow() : "" };
    },
    whatIsAt,
  };
}
