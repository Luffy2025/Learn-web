// Sunrise World's farm: the big bed in 3D (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 4d and 4e", 4e's part; the
// product owner's "Own big bed", "Buy it, beside the field", "Giant crops"). Bought in the farm window's Shop; put down
// beside your field (land/farm-field.js's search anchored on the field: the field stays, the cottage's door clear, the
// island's own nature moved aside; put back if it's gone), an island thing marked `ref: "b"` (Build moves and turns it,
// never copies or deletes it). Its giant drawn on it in its own group (it follows the bed alone when Build moves it),
// growing a little every day; its harvest leaves a pile of its fruit there till you leave the island. A tap on your own
// ripe giant harvests it; an unripe one says when it's ripe.
//   const bed = makeBigBed(the)  (the: index.js's parts: game, w, island, onHome, shownFarm, islandOf, fieldEntry,
//     calm, held, say)
//   → { entry, isBed, ensure(), room(), checkRoom(), draw(), start(assets), stop(), tick(dt), harvested(answer), close() }
import * as G from "./grow.js";
import { drawGarden } from "./draw.js";

export const BEDTHING = "garden.farm_bigbed";
const BED = 100; // (its plot on the server)
const MOUND = "garden.plant_mound";
const SPROUT = "garden.plant_sprout";
const WEED = "garden.farm_weed";
const BUG = "garden.farm_bug";
const GIANT = { "veg.giant_pumpkin": "garden.crop_giant_pumpkin", "fruit.giant_watermelon": "garden.crop_giant_watermelon", "flower.giant_sunflower": "garden.crop_giant_sunflower" };
const PILE = { "veg.giant_pumpkin": "garden.pile_pumpkins", "fruit.giant_watermelon": "garden.pile_watermelons", "flower.giant_sunflower": "garden.pile_sunflower_heads" };
const HEIGHT = 0.36; // (the bed model's height: its soil at 0.26 of it (grow.js BIGBED.soil))
const TAP = { far: 8, time: 700 };
// (the giant's model at this stage)
const giantModel = (crop, stage) => (stage === "seed" ? MOUND : stage === "sprout" ? SPROUT : GIANT[crop.id] || SPROUT);
// (what's drawn on the bed: fetched ahead, while the island loads)
export function bedModels(rows, data, offset) {
  const row = (data.plots || []).find((p) => p.plot === BED);
  const crop = row && row.crop && rows.crops.find((c) => c.id === row.crop);
  if (!crop) return [];
  const problems = (row.problems || []).filter((x) => !x.fixed);
  return [giantModel(crop, G.stageAt(Object.assign({}, row, { started: Date.parse(row.started) }), crop, Date.now() + offset))]
    .concat(problems.some((x) => x.kind === "weeds") ? WEED : [], problems.some((x) => x.kind === "bugs") ? BUG : []);
}

export function makeBigBed(the) {
  let drawn = null; // (the bed's own drawing: its giant, weeds, bugs, pile)
  let at = null; // (its foot's key when drawn)
  let base = null; // (its foot when drawn)
  let still = null;
  let sig = "";
  let pile = null; // (a giant just harvested: its id; its pile shown till you leave the island or plant again)
  let room; // (room beside the field for a bed: true, false, or undefined (still looking))
  let roomKey = "";
  let checking = false;
  let placing = null;
  let view = null; // (the canvas while its tap is listened for)
  let press = null;
  const fingers = new Set(); // (pointers down on the 3D view: two are the camera's)
  let ticks = 0;
  let cur = null; // (its entry, kept: looked for again every 30 frames, not searched each frame)
  const game = () => the.game();
  const shown = () => game() && game().shown;
  const isBed = (o) => o.a === BEDTHING && o.ref === "b";
  const entry = () => {
    const s = shown();
    return (s && (s.entries || []).find(isBed)) || null;
  };
  const anywhere = (s) => Boolean(entry()) || Boolean(s.allChunks && s.allChunks().some((c) => c.data && Array.isArray(c.data.objects) && c.data.objects.some(isBed)));
  const hasBed = (fm) => Boolean(fm && fm.ready && fm.data && fm.data.plots.some((p) => p.plot === BED));
  // (the island for the search, anchored on the field: its middle and turn, the bed's size)
  function islandBeside(s, field) {
    const island = the.islandOf(s);
    const f = s.footOf(field);
    return Object.assign(island, { home: { x: f.x + s.half, z: f.z + s.half, r: field.r || 0 }, size: { w: G.BIGBED.size, d: G.BIGBED.size } });
  }

  // ----- Room for it (the Shop asks before selling it), and putting it down once it's yours -----
  async function checkRoom() {
    const s = shown();
    const fm = the.w().farm;
    const field = the.fieldEntry();
    if (checking || !s || !the.onHome() || game().mode === "build" || !fm || !fm.ready || hasBed(fm)) return;
    if (!field) return void (room = false); // (no field yet: nowhere to put it beside)
    const key = (game().world ? game().world.id : "") + ":" + (s.entries || []).length + ":" + s.footOf(field).x.toFixed(2);
    if (key === roomKey && room !== undefined) return;
    checking = true;
    try {
      const { findFieldSpot } = await import("../../land/farm-field.js");
      const spot = await findFieldSpot(islandBeside(s, field));
      if (s === shown()) (room = Boolean(spot)), (roomKey = key);
    } catch (problem) {
      room = undefined;
    } finally {
      checking = false;
    }
    if (the.roomKnown) the.roomKnown(); // (an open Shop drawn again with the answer)
  }
  // (put down beside the field once bought, if it's nowhere on the island; in play only)
  function ensure() {
    if (placing) return placing;
    const p = put()
      .catch(() => null)
      .finally(() => placing === p && (placing = null));
    placing = p;
    return p;
  }
  async function put() {
    const s = shown();
    const fm = the.w().farm;
    const field = the.fieldEntry();
    if (!s || !s.footOf || !the.onHome() || game().mode === "build" || !hasBed(fm) || !field) return;
    const me = the.island();
    const still_ = () => me === the.island() && shown() === s && the.onHome() && game().mode !== "build";
    const marked = (s.entries || []).filter(isBed);
    if (marked.length > 1) {
      for (const e of marked.slice(1)) s.change(e, { ref: null });
      s.finishChange();
      game().save.soon();
    }
    if (anywhere(s)) return void (fm.noBedRoom = false);
    const [{ findFieldSpot, fits }] = await Promise.all([import("../../land/farm-field.js"), s.ensure(BEDTHING)]);
    if (!still_() || anywhere(s)) return;
    const spot = await findFieldSpot(islandBeside(s, field));
    if (!still_() || anywhere(s)) return;
    const aside = spot && fits(islandBeside(s, field), spot.x, spot.z, spot.r);
    fm.noBedRoom = !aside;
    if (!aside) return;
    // (stage 5a1: whoever stands where it goes is moved out first, in front of it (as the paddock's): never inside it)
    const you = game().me && game().me.spot && game().me.spot();
    if (you) {
      const b = { x: spot.x - s.half, z: spot.z - s.half, r: spot.r };
      const dx = you.x - b.x;
      const dz = you.z - b.z;
      const u = dx * Math.cos(b.r) - dz * Math.sin(b.r);
      const v = dx * Math.sin(b.r) + dz * Math.cos(b.r);
      const half = G.BIGBED.size / 2;
      if (Math.abs(u) < half + 0.5 && Math.abs(v) < half + 0.5) {
        // (in front, else behind or to a side; if you can't be moved (sitting, nowhere to stand), it waits and tries again)
        const away = [[u, half + 1.2], [u, -(half + 1.2)], [half + 1.2, v], [-(half + 1.2), v]];
        const moved_ = away.some(([au, av]) => game().me.goTo(b.x + au * Math.cos(b.r) + av * Math.sin(b.r), b.z - au * Math.sin(b.r) + av * Math.cos(b.r), b.r));
        if (!moved_) return void setTimeout(() => still_() && ensure(), 3000);
      }
    }
    const moved = [];
    let added = false;
    s.hold(true);
    try {
      for (const t of aside) if (s.remove(t.e)) moved.push(t.e);
      added = s.add({ a: BEDTHING, x: spot.x, z: spot.z, r: spot.r, w: G.BIGBED.size, ref: "b" });
      if (!added) for (const e of moved) s.add(e);
    } finally {
      s.hold(false);
      s.finishChange();
    }
    fm.noBedRoom = !added;
    if (added) game().save.soon();
    draw();
  }

  // ----- Its giant (and the moment after: a pile of its fruit), drawn in its own group -----
  function listOf(fm, f) {
    const row = fm.data.plots.find((p) => p.plot === BED);
    const k = (f.y1 - f.y0) / HEIGHT || 1;
    const y = f.y0 + G.BIGBED.soil * k;
    const out = [];
    const crop = row && row.crop && fm.rows.crops.find((c) => c.id === row.crop);
    if (crop) {
      pile = null;
      const now = Date.now() + fm.offset;
      const p = Object.assign({}, row, { started: Date.parse(row.started) });
      const stage = G.stageAt(p, crop, now);
      const model = giantModel(crop, stage);
      const size = stage === "seed" ? 2 : stage === "sprout" ? 2.5 : G.giantScale(p, crop, now);
      out.push({ id: "p" + BED, model, x: f.x, y, z: f.z, turn: f.r, size, stage });
      if (stage !== "ripe") {
        const left = (row.problems || []).filter((x) => !x.fixed);
        const weeds = left.filter((x) => x.kind === "weeds").length;
        const bugs = left.filter((x) => x.kind === "bugs").length;
        for (let i = 0; i < weeds; i++) {
          const [dx, dz] = G.WEED_AT[i % G.WEED_AT.length];
          const lx = dx * 4 * k;
          const lz = dz * 4 * k;
          out.push({ id: "w" + BED + "_" + i, model: WEED, turn: f.r + i * 1.7, size: 1.4, x: f.x + lx * Math.cos(f.r) + lz * Math.sin(f.r), y, z: f.z - lx * Math.sin(f.r) + lz * Math.cos(f.r) });
        }
        for (let i = 0; i < bugs; i++) {
          const [across, along, up] = G.BUG_AT[i % G.BUG_AT.length];
          out.push({ id: "b" + BED + "_" + i, model: BUG, on: "p" + BED, across, along, up, turn: f.r + i * 2.1, size: 1.4, x: f.x, y, z: f.z });
        }
      }
    } else if (pile && PILE[pile]) out.push({ id: "p" + BED, model: PILE[pile], x: f.x, y, z: f.z, turn: f.r, size: 1, still: the.calm() });
    return out;
  }
  function draw() {
    const fm = the.shownFarm();
    const s = shown();
    if (!drawn || !s || !s.footOf) return;
    const e = entry();
    if (!e || !hasBed(fm)) {
      if (sig) (sig = ""), drawn.set([]);
      at = null;
      return;
    }
    const f = s.footOf(e);
    at = footKey(f);
    still = null;
    const list = listOf(fm, f);
    const next = at + "|" + list.map((p) => p.id + ":" + p.model + ":" + p.size).join();
    if (next === sig) return;
    sig = next;
    base = f;
    // (a model that didn't load: drawn again at the next look, till it does)
    drawn.set(list).then((r) => r === "missing" && sig === next && (sig = ""), () => null);
  }
  const footKey = (f) => [f.x, f.z, f.r, f.hx, f.hz, f.y0].map((v) => Math.round(v * 1000)).join();

  // ----- A tap on your own giant: ripe, harvested; not yet, when it's ripe -----
  function ndc(ev) {
    const r = view.getBoundingClientRect();
    return [((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1];
  }
  const onDown = (ev) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    fingers.add(ev.pointerId);
    press = fingers.size > 1 ? null : { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now() };
  };
  const onCancel = (ev) => (fingers.delete(ev.pointerId), (press = null));
  async function onUp(ev) {
    fingers.delete(ev.pointerId);
    const p = press;
    press = null;
    if (!p || p.id !== ev.pointerId || Math.hypot(ev.clientX - p.x, ev.clientY - p.y) >= TAP.far || performance.now() - p.t >= TAP.time) return;
    if (!drawn || !the.onHome() || game().mode === "build") return;
    const [nx, ny] = ndc(ev);
    const hit = drawn.cropUnder(nx, ny);
    if (!hit || hit.plot !== BED) return;
    if (the.held()) return the.say("The big bed's giant grows in the Garden");
    const fm = the.w().farm;
    const row = fm && fm.ready && fm.data.plots.find((x) => x.plot === BED);
    const crop = row && row.crop && fm.rows.crops.find((c) => c.id === row.crop);
    if (!crop) return the.say("The big bed: plant a giant from the Garden");
    const now = Date.now() + fm.offset;
    const q = Object.assign({}, row, { started: Date.parse(row.started) });
    if (G.stageAt(q, crop, now) !== "ripe") return the.say(crop.name + ": " + G.giantWords(q, crop, now));
    const me = the.island();
    try {
      const a = await the.w().act([BED], "harvest");
      const d = ((a && a.done) || []).find((x) => x.plot === BED);
      // (stage P: its own fruit: "A giant pumpkin! 253 giant pumpkins")
      if (me === the.island() && d) the.say("A " + crop.name.toLowerCase() + "! " + (G.hasPickAll(fm.rows) ? G.giantFruitWords(d.fruit, crop) : d.fruit + " × " + (fm.rows.crops.find((c) => c.id === crop.base) || { name: crop.base }).name.toLowerCase()));
    } catch (problem) {
      if (me === the.island()) the.say(the.w().words(problem));
    }
  }
  function listen(on) {
    if (on && !view) {
      view = document.getElementById("worldCanvas");
      if (!view) return;
      view.addEventListener("pointerdown", onDown, { passive: true });
      view.addEventListener("pointerup", onUp, { passive: true });
      view.addEventListener("pointercancel", onCancel, { passive: true });
    } else if (!on && view) {
      view.removeEventListener("pointerdown", onDown);
      view.removeEventListener("pointerup", onUp);
      view.removeEventListener("pointercancel", onCancel);
      view = null;
      fingers.clear();
    }
  }

  return {
    entry,
    isBed: (e) => Boolean(e && isBed(e) && e === entry()),
    hasBed,
    ensure,
    checkRoom,
    // (the Shop asks: room beside your field for it? true, false, or "checking"; null: not on your home island)
    room: () => {
      if (!the.onHome()) return null;
      if (room === undefined && !checking) checkRoom(); // (not known: looked for now)
      return room === undefined ? "checking" : room;
    },
    // (back from Build: the island may have room now (trees moved, ground levelled): looked for again)
    forgetRoom() {
      room = undefined;
      roomKey = "";
    },
    draw,
    start(assets) {
      if (drawn || !shown()) return;
      drawn = drawGarden(shown(), assets, { full: 20000, light: 0 });
      sig = "";
      draw();
      if (the.onHome()) listen(true);
    },
    stop() {
      listen(false);
      if (drawn) drawn.remove();
      drawn = null;
      sig = "";
      at = null;
    },
    // Each frame: its animations; it follows the bed when Build moves it (alone: the field's plants never)
    tick(dt) {
      if (!drawn) return;
      drawn.tick(dt);
      ticks = (ticks + 1) % 30;
      if (!ticks) cur = entry();
      const e = cur;
      const s = shown();
      if (!e || !s || !s.footOf) return void (!ticks && e === null && at !== null && draw());
      const f = s.footOf(e);
      const key = footKey(f);
      if (at === null) return void (!ticks && draw());
      if (key !== at) {
        at = key;
        still = 0;
        const b = base;
        if (b && Math.abs(b.hx - f.hx) < 1e-6 && Math.abs(b.hz - f.hz) < 1e-6) {
          const t = f.r - b.r;
          drawn.shift({ r: t, x: f.x - (b.x * Math.cos(t) + b.z * Math.sin(t)), y: f.y0 - b.y0, z: f.z - (-b.x * Math.sin(t) + b.z * Math.cos(t)) });
        } else draw();
      } else if (still !== null && (still += dt) >= 0.25) draw();
    },
    // (a harvest of the big bed (the window's or a tap's): the moment: its pile, there till you leave or plant again)
    harvested(answer) {
      const d = ((answer && answer.done) || []).find((x) => x.plot === BED);
      if (!d || !the.onHome()) return; // (your own giant: its pile on your own bed only)
      pile = d.crop;
      sig = "";
      draw();
    },
    // (the 3D's own cropUnder: a tap on the bed's plants (the hotbar's planting leaves the bed alone))
    under: (nx, ny) => (drawn ? drawn.cropUnder(nx, ny) : null),
    close() {
      this.stop();
      pile = null;
      room = undefined;
      roomKey = "";
      placing = null;
    },
    // (for the tests)
    get state() {
      return { drawn: Boolean(drawn), sig, pile, room, list: drawn ? drawn.layers : 0 };
    },
  };
}
