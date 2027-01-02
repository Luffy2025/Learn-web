// Sunrise World's farm: the ranch in 3D (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5", stage 5a1). The paddock
// (bought in the farm window's Shop) is put down beside your field as the big bed is (land/farm-field.js's search anchored
// on the field: the field and the big bed stay, the island's own nature moved aside, Build's tray animals' homes moved
// clear (never removed), anyone standing there moved out first; put back if it's gone), an island thing marked `ref: "r"`
// (Build moves and turns it, never copies or deletes it). In it: the trough's hay at its level, and your animals in the
// paddock (the meadow's are in the window only), each kind one instanced layer, moving its own way (chickens bob, ducks
// waddle, sheep bounce, cows sway, pigs trot, alpacas nod), wandering clear of the trough and the room's huts and resting
// in the shelters (calm motion: they stay where they are); a young one smaller; one with goods ready carries a bubble with
// their picture over it (stage 5a2: one layer for all, the atlas); the room bought drawn in it; your favourite comes to
// the fence when you stand by. A tap on your own
// animal collects its goods, or pets it (hearts, a hop and its soft sound: the "Animal sounds" switch); a friend's tap
// pets only. Never a sad animal: an empty trough changes nothing you see.
//   const ranch = makeRanch(the)  (the: index.js's parts: game, w, island, onHome, shownFarm, islandOf, fieldEntry,
//     calm, roomKnown, held, say, sounds, bubbles, overField)
//   → { entry, isPaddock, ensure(), room(), bigger(), moveBigger(), keepHere(), askAgain(), checkRoom(), forgetRoom(), filled(), draw(), start(assets), stop(), tick(dt),
//     under(nx, ny), close(), state }
import * as G from "./grow.js";
import { THREE } from "../../render/engine3d.js";
import { drawGarden } from "./draw.js";
import { KEEP_OUT as keepOut, RESTS as rests, clearAt, clearWalk, DECO_MODEL, PADDOCK_SIZES, sizeOf, shiftOf, ROOM_PIECES, PIECE_MODEL } from "./paddock-places.js";

export const PADDOCK = "garden.farm_paddock";
export const BIG_PADDOCK = PADDOCK_SIZES.big.model; // (the farm rework, stage 2c2: twice as big, where the island has room)
const KEEP_KEY = "sunrise-paddock-keep"; // (the device: "Keep it here" said to moving the paddock to make it bigger)
const HAY = "garden.farm_paddock_hay";
const ANIMAL = { chicken: "garden.animal_chicken", duck: "garden.animal_duck", sheep: "garden.animal_sheep", cow: "garden.animal_cow", pig: "garden.animal_pig", alpaca: "garden.animal_alpaca" };
// (stage 5a2: the room by the steps bought; the farm rework, stage 2c2: its pieces, each its own model drawn at its spot
// for the paddock's size (paddock-places.js: ROOM_PIECES, SHIFT))
const roomModels = (step) => (ROOM_PIECES[step] || []).map((p) => PIECE_MODEL[p]);
// (the paddock's models, its hay's, its room's and decorations', and its animals': fetched ahead, while the island loads;
// the big paddock's when the farm says it's big (update 90))
export function paddockModels(rows, data) {
  const r = data.ranch;
  if (!r) return [];
  const animals = (r.animals || []).filter((a) => a.place === "paddock" && (rows.kinds || []).some((k) => k.kind === a.kind)).map((a) => ANIMAL[a.kind]);
  return [r.big ? BIG_PADDOCK : PADDOCK, HAY, ...roomModels(G.roomStep(r.room)), ...(r.decorations || []).map((d) => DECO_MODEL[d]), ...animals].filter(Boolean);
}
const FLOOR = 0.03; // (the paddock's earth over the ground)
const YOUNG = 0.65; // (a young animal's size)
const TAP = { far: 8, time: 700, near: 22 }; // (near: a bubble's tap target at least 44 px across, however far off)
const SPEED = { chicken: 0.32, duck: 0.24, sheep: 0.26, cow: 0.2, pig: 0.3, alpaca: 0.26 }; // (metres a second as they wander)
// (the farm rework, stage 4b: each kind's stride against its walk's phase, as gait()'s bob, and how far a leg swings at most
// (radians))
// (the stage review: each kind's swing and stride so its feet keep about its walking pace, never sliding: the alpaca's long
// legs slower and less)
const STRIDE = { chicken: 1, duck: 1, sheep: 0.8, cow: 0.5, pig: 1.3, alpaca: 0.45 };
const SWING = { chicken: 0.45, duck: 0.45, sheep: 0.4, cow: 0.35, pig: 0.45, alpaca: 0.35 };
// (stage 5a2: the goods as bubbles: one layer for every kind, its atlas the sprite sheet's (tools/blender/farm_sprites.py:
// farm_bubbles.webp), cut by the sheet's own slots)
const BUBBLE = 0.2; // (metres across)
// (the paddock's own places: paddock-places.js (the trough, the huts, the decorations on the ground; the rest spots))
// (stage 5b2: models' parts merged into one template (draw.js draws a plant's own `template`): the parts sharing the
// first's material and attributes baked into one indexed shape (positions, normals, uvs, colours); a part that doesn't
// match kept as its own part, said in the console; `shapes`: the ones made here, to let go)
export function mergeTemplates(ts, moves) {
  // (stage 2c2: `moves`, optional: each template moved [x, z] in its own metres first (its parts and its box))
  if (moves) ts = ts.map((t, i) => {
    const [dx, dz] = moves[i] || [0, 0];
    if (!dx && !dz) return t;
    const m = new THREE.Matrix4().makeTranslation(dx, 0, dz);
    return Object.assign({}, t, { parts: t.parts.map((p) => Object.assign({}, p, { matrix: m.clone().multiply(p.matrix) })), box: t.box.clone().translate(new THREE.Vector3(dx, 0, dz)) });
  });
  const parts = ts.flatMap((t) => t.parts);
  const first = parts[0];
  const names = Object.keys(first.geometry.attributes).sort();
  const fits = (p) =>
    p.material === first.material &&
    Object.keys(p.geometry.attributes).sort().join() === names.join() &&
    names.every((n) => !p.geometry.attributes[n].isInterleavedBufferAttribute && p.geometry.attributes[n].itemSize === first.geometry.attributes[n].itemSize && p.geometry.attributes[n].array.constructor === first.geometry.attributes[n].array.constructor && p.geometry.attributes[n].normalized === first.geometry.attributes[n].normalized);
  const into = parts.filter(fits);
  const apart = parts.filter((p) => !fits(p));
  if (apart.length) console.warn("Sunrise: " + apart.length + " part(s) of the paddock's room drawn on their own (another material or attributes)");
  const baked = into.map((p) => {
    const g = p.geometry.clone();
    g.applyMatrix4(p.matrix);
    return g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]);
  });
  const geo = new THREE.BufferGeometry();
  for (const n of names) {
    const a0 = first.geometry.attributes[n];
    const arr = new a0.array.constructor(baked.reduce((t, g) => t + g.attributes[n].array.length, 0));
    let o = 0;
    for (const g of baked) arr.set(g.attributes[n].array, o), (o += g.attributes[n].array.length);
    geo.setAttribute(n, new THREE.BufferAttribute(arr, a0.itemSize, a0.normalized));
  }
  const count = baked.reduce((t, g) => t + g.attributes.position.count, 0);
  const index = new (count > 65535 ? Uint32Array : Uint16Array)(baked.reduce((t, g) => t + g.index.count, 0));
  let o = 0;
  let base = 0;
  for (const g of baked) {
    for (let i = 0; i < g.index.count; i++) index[o + i] = g.index.array[i] + base;
    o += g.index.count;
    base += g.attributes.position.count;
    g.dispose();
  }
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const box = new THREE.Box3();
  for (const t of ts) box.union(t.box);
  return { parts: [{ geometry: geo, material: first.material, matrix: new THREE.Matrix4() }].concat(apart), box, shapes: [geo] };
}
const HAY_FULL = 3 * 86400; // (the hay drawn full with three days' grass for those eating)
const HAY_FLOOR = 0.15; // (the trough's floor: the hay model's foot (tools/blender/models/farm_ranch.py))
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));

export function makeRanch(the) {
  const game = () => the.game();
  const shown = () => game() && game().shown;
  const isPaddock = (o) => (o.a === PADDOCK || o.a === BIG_PADDOCK) && o.ref === "r";
  const entry = () => {
    const s = shown();
    return (s && (s.entries || []).find(isPaddock)) || null;
  };
  const anywhere = (s) => Boolean(entry()) || Boolean(s.allChunks && s.allChunks().some((c) => c.data && Array.isArray(c.data.objects) && c.data.objects.some(isPaddock)));
  const hasPaddock = (fm) => Boolean(fm && fm.ready && fm.data && fm.data.ranch);
  // (the island as the search sees it, anchored on the field, for a paddock of this size (stage 2c2); `without`: an
  // island thing held out of the way (the paddock itself, when looking for room to make it bigger))
  function islandBeside(s, field, size = PADDOCK_SIZES.small, without = null) {
    const island = the.islandOf(s);
    const f = s.footOf(field);
    if (without) island.things = island.things.filter((t) => t.e !== without);
    return Object.assign(island, { home: { x: f.x + s.half, z: f.z + s.half, r: field.r || 0 }, size: { w: size.w, d: size.d } });
  }

  // ----- Room for it (the Shop asks before selling it), and putting it down once it's yours -----
  let room;
  let roomKey = "";
  let checking = false;
  let placing = null;
  async function checkRoom() {
    const s = shown();
    const fm = the.w().farm;
    const field = the.fieldEntry();
    if (checking || !s || !the.onHome() || game().mode === "build" || !fm || !fm.ready || hasPaddock(fm)) return;
    if (!field) return void (room = false);
    const key = (game().world ? game().world.id : "") + ":" + (s.entries || []).length + ":" + s.footOf(field).x.toFixed(2);
    if (key === roomKey && room !== undefined) return;
    checking = true;
    try {
      const { findFieldSpot, fits } = await import("../../land/farm-field.js");
      const isle = islandBeside(s, field);
      const spot = await findFieldSpot(isle);
      if (s === shown()) (room = Boolean(spot && fits(isle, spot.x, spot.z, spot.r))), (roomKey = key);
    } catch (problem) {
      room = undefined;
    } finally {
      checking = false;
    }
    if (the.roomKnown) the.roomKnown();
  }
  function ensure() {
    if (placing) return placing;
    const p = put()
      .catch(() => null)
      .finally(() => placing === p && (placing = null));
    placing = p;
    return p;
  }
  // (a box's own coordinates: a point's place along and across it, and back)
  const into = (b, x, z) => { const dx = x - b.x, dz = z - b.z; return { u: dx * Math.cos(b.r) - dz * Math.sin(b.r), v: dx * Math.sin(b.r) + dz * Math.cos(b.r) }; };
  const outOf = (b, u, v) => ({ x: b.x + u * Math.cos(b.r) + v * Math.sin(b.r), z: b.z - u * Math.sin(b.r) + v * Math.cos(b.r) });
  async function put() {
    const s = shown();
    const fm = the.w().farm;
    const field = the.fieldEntry();
    if (!s || !s.footOf || !the.onHome() || game().mode === "build" || !hasPaddock(fm) || !field) return;
    const me = the.island();
    const still_ = () => me === the.island() && shown() === s && the.onHome() && game().mode !== "build";
    const marked = (s.entries || []).filter(isPaddock);
    if (marked.length > 1) {
      // (one paddock: the big one kept if there is one (stage 2c2: an older page's small one beside it removed), any other
      // only unmarked)
      const keep = marked.find((x) => x.a === BIG_PADDOCK) || marked[0];
      for (const e of marked.filter((x) => x !== keep)) (keep.a === BIG_PADDOCK && e.a === PADDOCK ? s.remove(e) : s.change(e, { ref: null }));
      s.finishChange();
      game().save.soon();
    }
    if (anywhere(s)) {
      fm.noPaddockRoom = false;
      return void (await grow(s, fm, field, still_));
    }
    const [{ findFieldSpot, fits }] = await Promise.all([import("../../land/farm-field.js"), s.ensure(PADDOCK)]);
    if (!still_() || anywhere(s)) return;
    // (stage 2c2: the big one where the island has room for it, else today's)
    for (const size of [PADDOCK_SIZES.big, PADDOCK_SIZES.small]) {
      const isle = islandBeside(s, field, size);
      const spot = await findFieldSpot(isle);
      if (!still_() || anywhere(s)) return;
      const aside = spot && fits(isle, spot.x, spot.z, spot.r);
      if (!aside) continue;
      fm.noPaddockRoom = false;
      return void (await placeAt(s, fm, spot, aside, size, null, still_));
    }
    fm.noPaddockRoom = true;
  }
  // (put down at `spot`, this size, the island's own nature in its way moved aside, `old` (a paddock it takes the place of)
  // removed; whoever stands where it goes moved out first (in front of it: the gate's side, the model's +z; else behind or
  // to a side; if you can't be moved (sitting, nowhere to stand), it waits and tries again: never put down round you); the
  // old one put back if the new one can't go down; Build's tray animals' homes under it moved clear (never removed))
  async function placeAt(s, fm, spot, aside, size, old, still_) {
    if (size === PADDOCK_SIZES.big) await s.ensure(BIG_PADDOCK);
    if (!still_()) return false;
    const box = { x: spot.x - s.half, z: spot.z - s.half, r: spot.r };
    const you = game().me && game().me.spot && game().me.spot();
    if (you) {
      const p = into(box, you.x, you.z);
      if (Math.abs(p.u) < size.w / 2 + 0.5 && Math.abs(p.v) < size.d / 2 + 0.5) {
        const away = [[p.u, size.d / 2 + 1.2], [p.u, -(size.d / 2 + 1.2)], [size.w / 2 + 1.2, p.v], [-(size.w / 2 + 1.2), p.v]];
        const moved_ = away.some(([u, v]) => {
          const out = outOf(box, u, v);
          return game().me.goTo(out.x, out.z, box.r);
        });
        // (the final review: this visit's answer forgotten too, so the try again really looks again (grow keeps one a visit))
        if (!moved_) return void (grown = null), void setTimeout(() => still_() && ensure(), 3000), false;
      }
    }
    const moved = [];
    let added = false;
    s.hold(true);
    try {
      if (old) s.remove(old);
      for (const t of aside) if (s.remove(t.e)) moved.push(t.e);
      added = s.add({ a: size.model, x: spot.x, z: spot.z, r: spot.r, w: size.w, ref: "r" });
      if (!added) {
        for (const e of moved) s.add(e);
        if (old) s.add(old);
      }
      if (added)
        for (const e of (s.entries || []).filter((x) => /^animal\./.test(x.a))) {
          const p = into({ x: spot.x, z: spot.z, r: spot.r }, e.x, e.z);
          if (Math.abs(p.u) > size.w / 2 + 0.3 || Math.abs(p.v) > size.d / 2 + 0.3) continue;
          const out = outOf({ x: spot.x, z: spot.z, r: spot.r }, p.u, (p.v < 0 ? -1 : 1) * (size.d / 2 + 0.8));
          s.change(e, { x: out.x, z: out.z });
        }
    } finally {
      s.hold(false);
      s.finishChange();
    }
    grown = null; // (put down: nothing to offer; not (you couldn't be moved, it didn't fit): looked for again)
    if (added) {
      game().save.soon();
      syncSize(fm);
    }
    draw();
    return added;
  }
  // ----- Stage 2c2: making today's paddock the big one (the product owner: ask before moving it) -----
  // (where it stands, if the big one fits there: changed in place (only nature moved aside); else, if it fits elsewhere
  // beside the field, the Ranch view asks (`grown.offer`), a "Keep it here" kept on the device; looked for once a visit)
  let grown = null; // ({ key, offer: spot and aside | null }): this visit's answer
  // (the final review: "no room beside the field for the big one" kept on the device for this island as it is (its things'
  // count: Build changing it looks again), so a crowded island's long search isn't run again every visit)
  const NO_ROOM_KEY = "sunrise-paddock-noroom";
  function noRoomFor(key, set) {
    try {
      if (set) localStorage.setItem(NO_ROOM_KEY, key);
      return localStorage.getItem(NO_ROOM_KEY) === key;
    } catch (problem) {
      return false;
    }
  }
  let sizeSynced = "";
  // (the final review: kept for this island (its owner's), never the whole device: two players sharing a tablet each asked)
  const keepKey = () => KEEP_KEY + ":" + (game().world ? game().world.id : "");
  const kept = () => { try { return localStorage.getItem(keepKey()) === "1"; } catch (problem) { return false; } };
  async function grow(s, fm, field, still_) {
    const e = entry();
    if (!e) return;
    const marked = (s.entries || []).filter(isPaddock);
    // (an older page's small one put down beside a big one: the small one goes)
    if (marked.some((x) => x.a === BIG_PADDOCK) && marked.some((x) => x.a === PADDOCK)) {
      for (const x of marked.filter((m) => m.a === PADDOCK)) s.remove(x);
      s.finishChange();
      game().save.soon();
    }
    syncSize(fm);
    if (entry().a === BIG_PADDOCK) return;
    const key = (game().world ? game().world.id : "") + ":" + (s.entries || []).length;
    if (grown && grown.key === key) return;
    grown = { key, offer: null };
    const { findFieldSpot, fits } = await import("../../land/farm-field.js");
    if (!still_()) return;
    const big = PADDOCK_SIZES.big;
    const isle = islandBeside(s, field, big, e);
    const here = fits(isle, e.x, e.z, e.r || 0);
    if (here && here.every((t) => /^nature\./.test(t.a))) return void (await placeAt(s, fm, { x: e.x, z: e.z, r: e.r || 0 }, here, big, e, still_));
    if (kept() || noRoomFor(key)) return;
    const spot = await findFieldSpot(isle);
    if (!still_()) return;
    const aside = spot && fits(isle, spot.x, spot.z, spot.r);
    if (!aside) noRoomFor(key, true);
    if (aside) {
      grown.offer = { spot, aside };
      if (the.roomKnown) the.roomKnown();
    }
  }
  // (the farm's saved size (update 90) made the island's, at home, once a visit; an older server (no `big`): nothing)
  function syncSize(fm) {
    const e = entry();
    const r = fm && fm.data && fm.data.ranch;
    if (!e || !r || r.big === undefined || !the.onHome()) return;
    const big = e.a === BIG_PADDOCK;
    if (Boolean(r.big) === big || sizeSynced === e.a) return;
    sizeSynced = e.a; // (the farm's own `big` from the server's answer (w.call takes it in), never set here first)
    the.w().call("farmPaddockSize", big, request()).catch(() => (sizeSynced = ""));
  }
  // (the Ranch view's question: Move it (put down there, the old one taken up) or Keep it here (remembered on the device))
  async function moveBigger() {
    const s = shown();
    const fm = the.w().farm;
    const e = entry();
    const offer = grown && grown.offer;
    if (!s || !e || !offer || e.a === BIG_PADDOCK) return false;
    const me = the.island();
    const still_ = () => me === the.island() && shown() === s && the.onHome() && game().mode !== "build";
    grown.offer = null;
    // (the room asked about checked again now (the stage review: something may have been put there since), else
    // looked for again)
    const field = the.fieldEntry();
    if (!field) return false;
    const { findFieldSpot, fits } = await import("../../land/farm-field.js");
    const isle = islandBeside(s, field, PADDOCK_SIZES.big, e);
    let spot = offer.spot;
    let aside = fits(isle, spot.x, spot.z, spot.r);
    if (!aside) {
      spot = await findFieldSpot(isle);
      aside = spot && fits(isle, spot.x, spot.z, spot.r);
    }
    if (!aside || !still_()) return void (grown = null), false;
    return placeAt(s, fm, spot, aside, PADDOCK_SIZES.big, e, still_);
  }
  function keepHere(keep = true) {
    try {
      if (keep) localStorage.setItem(keepKey(), "1");
      else localStorage.removeItem(keepKey());
    } catch (problem) {
      /* (no storage: asked again next visit) */
    }
    if (grown) grown.offer = null;
    if (!keep) grown = null;
  }

  // ----- The hay (at the trough's level) and the animals -----
  let assets = null;
  let hayDrawn = null; // (the hay: a drawGarden of its own, set when its level or the paddock changes)
  let haySig = "";
  let herd = null; // ({ sig, layers: [{ mesh, part, kind }], animals: [...], goodsLayers }), built when the animals change
  let building = 0;
  let foot = null; // (the paddock as drawn: its foot)
  let footKeyNow = "";
  let hayFoot = null; // (where the hay was last set: a Build drag shifts it from there till the paddock's still)
  // (stage 5b2: the decorations the farm shown has, their models' built boxes, the paddock's frame (its scale and its box's
  // middle: its models share its origin); the room's model and the decorations merged into one (`merged`), made again
  // when either changes, the old shape let go once the new one's drawn)
  let decosNow = [];
  let keepSig = "";
  const decoBoxes = {};
  let frameNow = null;
  let sizeNow = "small"; // (stage 2c2: the drawn paddock's size: its layout)
  const padBoxes = {}; // (each paddock model's box, by id: measured once each)
  const padAsked = new Set();
  let merged = null; // ({ sig, id, template })
  let merging = "";
  let mergedN = 0;
  const oldShapes = [];
  let stillFor = null; // (seconds the paddock has stood still since it was moved: drawn again after a quarter of one)
  let shownGoods = new Map(); // (each animal's goods now: from the settled state, worked out each second)
  let goodsClock = 0;
  const hearts = []; // ({ x, y, z, t })
  let heartLayer = null;
  const m4 = new THREE.Matrix4();
  const place = new THREE.Matrix4();
  const at = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const sc = new THREE.Vector3();
  const upV = new THREE.Vector3(0, 1, 0);
  const fwd = new THREE.Vector3(0, 0, 1);
  const tq = new THREE.Quaternion();
  const footKey = (f) => [f.x, f.z, f.r, f.hx, f.hz, f.y0].map((v) => Math.round(v * 1000)).join();
  const nowSec = (fm) => (Date.now() + (fm.offset || 0)) / 1000;
  const kindsOf = (fm) => G.kindRates(fm.rows);
  // (stage 5a2: the room steps bought, from the paddock's places: 4, 6, 8 or 10)
  const roomStep = (fm) => G.roomStep(fm.data.ranch.room);
  // (the ranch's animals of kinds the page knows (a kind from a newer server: left out, never an error), as the window)
  const known = (fm) => { const k = kindsOf(fm); return fm.data.ranch.animals.filter((a) => k[a.kind]); };

  function draw() {
    const fm = the.shownFarm();
    const s = shown();
    if (!assets || !s || !s.footOf) return;
    const e = entry();
    if (!e || !hasPaddock(fm)) {
      if (hayDrawn && haySig) (haySig = ""), hayDrawn.set([]);
      dropHerd();
      foot = null;
      return;
    }
    foot = s.footOf(e);
    footKeyNow = footKey(foot);
    stillFor = null;
    const r = fm.data.ranch;
    // (the hay: full with three days' grass for those eating, lower as it empties, none when it's empty: from the trough
    // settled to now, as the window's words and picture)
    const state = { trough: Number(r.trough), settled_at: Number(r.settled_at), trough_out: r.trough_out, animals: known(fm) };
    const now = nowSec(fm);
    const settledNow = G.ranchSettle(state, kindsOf(fm), now);
    const lasts = G.troughLasts(settledNow, kindsOf(fm), now);
    const level = G.troughEmpty(settledNow, kindsOf(fm), now) ? 0 : lasts === Infinity ? 1 : Math.max(0.2, Math.min(1, lasts / HAY_FULL));
    const k = (foot.y1 - foot.y0) / 1.07 || 1;
    // (shrunk about the trough's floor (0.15 m up the model), never into it)
    const sy = Math.round(level * 10) / 10;
    // (stage 5b2: at the paddock's own origin and scale, as the paddock's drawn (the room too); till its model's box is
    // known, by its box's middle)
    sizeNow = sizeOf(e.a);
    const frame = paddockFrame(e, foot);
    const at = frame ? { x: frame.x, z: frame.z, k: frame.k } : { x: foot.x, z: foot.z, k: 1 };
    // (stage 2c2: the hay at the trough, moved with it in the big paddock (turned and scaled as the paddock is))
    const [hu, hv] = shiftOf(sizeNow, "trough");
    const hayAt = { x: at.x + (hu * Math.cos(foot.r) + hv * Math.sin(foot.r)) * at.k, z: at.z + (-hu * Math.sin(foot.r) + hv * Math.cos(foot.r)) * at.k };
    const hay = level > 0 ? [{ id: "hay", model: HAY, x: hayAt.x, y: foot.y0 + HAY_FLOOR * (frame ? frame.k : k) * (1 - sy), z: hayAt.z, turn: foot.r, size: at.k, sy, still: true }] : [];
    // (stage 5a2: the room bought, drawn with the hay; stage 5b2: merged with the decorations had into one model (one draw
    // call, its one material), at the paddock's own origin and scale, as the paddock's drawn (the task review's m1))
    const step = roomStep(fm);
    decosNow = (r.decorations || []).filter((d) => DECO_MODEL[d]);
    const room = frame && roomTemplate(step, decosNow, sizeNow);
    // (the keep-outs changed (a decoration bought, the models' boxes loaded): an animal heading into one chooses again)
    const outSig = step + "|" + sizeNow + "|" + decosNow.join() + "|" + Object.keys(decoBoxes).length + "|" + (frameNow ? frameNow.k.toFixed(4) : "");
    if (outSig !== keepSig) {
      keepSig = outSig;
      const out = KEEP_OUT(step);
      if (herd) for (const a of herd.animals) if (!clearAt(out, a.tu, a.tv)) (a.tu = a.u), (a.tv = a.v), (a.rest = 0);
    }
    if (room) hay.push({ id: "room", model: room.id, template: room.template, x: frame.x, y: foot.y0, z: frame.z, turn: foot.r, size: frame.k, sy: 1, still: true });
    const sig = footKeyNow + "|" + e.a + "|" + (level > 0 ? sy : 0) + "|" + k.toFixed(2) + "|" + step + "|" + (room ? room.id : "") + "|" + (frame ? frame.k.toFixed(4) : "");
    if (sig !== haySig) {
      haySig = sig;
      hayFoot = foot;
      hayDrawn.shift(null);
      // (the old merged shapes let go only once a set has drawn without them (a newer one may win: kept for it))
      const drop = oldShapes.splice(0);
      hayDrawn.set(hay).then((drew) => (drew ? drop.forEach((g) => g.dispose()) : oldShapes.push(...drop)));
    }
    buildHerd(fm);
  }
  // (the paddock's frame as drawn: its scale and origin, from its model's box (footOf gives its box's middle); the
  // decorations' keep-out boxes in it; null till its model's loaded, then drawn again)
  function paddockFrame(e, f) {
    const padBox = padBoxes[e.a];
    if (!padBox) {
      if (assets && !padAsked.has(e.a)) {
        padAsked.add(e.a);
        assets.template(e.a).then((t) => ((padBoxes[e.a] = t.box.clone()), (haySig = ""), draw()), () => padAsked.delete(e.a));
      }
      frameNow = null;
      return null;
    }
    const k = f.hx / ((padBox.max.x - padBox.min.x) / 2) || 1;
    const cx = (padBox.min.x + padBox.max.x) / 2;
    const cz = (padBox.min.z + padBox.max.z) / 2;
    frameNow = { k, cx, cz };
    return { k, cx, cz, x: f.x - (cx * Math.cos(f.r) + cz * Math.sin(f.r)) * k, z: f.z - (-cx * Math.sin(f.r) + cz * Math.cos(f.r)) * k };
  }
  // (the room's model and the decorations had, merged into one template: one shape for every part sharing the room's
  // material and attributes (a part that doesn't, drawn on its own, said in the console); a new id each (draw.js keeps
  // boxes by id); the one before drawn till this one's ready)
  function roomTemplate(step, decos, size) {
    // (stage 2c2: the room's pieces and the decorations, each moved to its spot for the paddock's size (SHIFT: u along
    // the model's x, v its z))
    const pieces = (ROOM_PIECES[step] || []).map((p) => [PIECE_MODEL[p], p]).concat(decos.map((d) => [DECO_MODEL[d], d])).filter((x) => x[0]);
    const ids = pieces.map((x) => x[0]);
    const moves = pieces.map((x) => shiftOf(size, x[1]));
    const sig = ids.length ? size + ":" + ids.join("+") : "";
    if (!sig) return null;
    if (merged && merged.sig === sig) return merged;
    if (merging !== sig && assets) {
      merging = sig;
      Promise.all(ids.map((id) => assets.template(id))).then((ts) => {
        if (merging !== sig || !assets) return;
        for (let i = 0; i < ids.length; i++) if (ts[i].box) decoBoxes[ids[i]] = [ts[i].box.min.x, ts[i].box.min.y, ts[i].box.min.z, ts[i].box.max.x, ts[i].box.max.y, ts[i].box.max.z];
        if (merged) oldShapes.push(...merged.template.shapes);
        merged = Object.assign({ sig, id: "ranch.room:" + ++mergedN }, { template: mergeTemplates(ts, moves) });
        haySig = "";
        draw();
      }, () => (merging = ""));
    }
    return merged;
  }
  function dropHerd() {
    if (!herd) return;
    for (const l of herd.layers) {
      shown().view.scene.remove(l.mesh);
      l.mesh.dispose();
      // (stage 5b3b: a layer has its own geometry (stage 4b: every layer), sharing the template's attributes: those taken
      // off first, so letting it go frees only its own `look` and `walk`, never the template's buffers)
      for (const name of Object.keys(l.mesh.geometry.attributes)) if (name !== "look" && name !== "walk") l.mesh.geometry.deleteAttribute(name);
      l.mesh.geometry.setIndex(null);
      l.mesh.geometry.dispose();
    }
    if (herd.bubbles) (shown().view.scene.remove(herd.bubbles), herd.bubbles.geometry.dispose(), herd.bubbles.dispose());
    herd = null;
  }
  // (stage 5a2: the bubbles' one material: the sheet's atlas, cut by its own slots (never the rows': a server before
  // update 50 has fewer kinds); made again if the sheet changes; let go when the 3D stops)
  let bubbleMaterial = null;
  let bubbleKey = "";
  function dropBubbleMat() {
    if (!bubbleMaterial) return;
    if (bubbleMaterial.map) bubbleMaterial.map.dispose();
    bubbleMaterial.dispose();
    bubbleMaterial = null;
    bubbleKey = "";
  }
  function bubbleMat(sheet) {
    const n = sheet.n;
    if (bubbleMaterial && bubbleKey === sheet.url + "|" + n) return bubbleMaterial;
    dropBubbleMat();
    const map = new THREE.TextureLoader().load(sheet.url);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map, transparent: false, alphaTest: 0.45, side: THREE.DoubleSide, toneMapped: false }); // (its own colours, as the window's picture)
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = "attribute float slot;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vec2((vMapUv.x + slot) / " + n.toFixed(1) + ", vMapUv.y);\n#endif");
    };
    m.customProgramCacheKey = () => "garden-bubbles-" + n;
    bubbleMaterial = m;
    bubbleKey = sheet.url + "|" + n;
    return m;
  }
  // (stage 5b3b: a rare look: its kind's own model, its picture's upper half (animal_pics.py; glTF's v flipped, so -0.5
  // here): a clone of the part's material reading the instance's `look`; one a part material, kept till the 3D stops;
  // the shared picture never let go (the template's). Stage 7c2a: four slots a picture, a quarter each: `look` the
  // instance's slot (G.lookSlot: 0 own, 1 a coat, 2 the merchant's look: -0.5 as before))
  const lookMats = new Map();
  let legBuilt = false;
  // (the farm rework, stage 4b: the legs swing as an animal walks, on the graphics card (no skeletons): each leg's points
  // (its `_leg` marks, stage 4a: which leg, how far below its hip in metres) turned about its hip by its instance's `walk`
  // (its stride's phase, how far it swings in radians: 0 at rest and under calm motion); a trot (front-left with back-right, a
  // bird's two legs opposite). A model without marks (an older cached one): `_leg` reads 0, nothing swings)
  const LEG_SWING = `attribute vec2 _leg;
attribute vec2 walk;
`;
  const LEG_TURN = `#include <begin_vertex>
  if (_leg.x > 0.5) {
    float legTurn = sin(walk.x + ((abs(_leg.x - 2.0) < 0.5 || abs(_leg.x - 3.0) < 0.5) ? 3.14159265 : 0.0)) * walk.y;
    transformed.z += _leg.y * sin(legTurn);
    transformed.y += _leg.y * (1.0 - cos(legTurn));
  }`;
  function lookMat(material) {
    let m = lookMats.get(material);
    if (m) return m;
    m = material.clone();
    m.userData.patches = (material.userData.patches || []).slice(); // (a clone's userData comes through JSON: the changes' functions lost)
    // (the engine's own changes to the material, if any (its patches: a clone keeps none), then the look's and the legs')
    const before = material.onBeforeCompile;
    const beforeKey = material.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {
      before.call(material, sh, r);
      sh.vertexShader = "attribute float look;\n" + LEG_SWING + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv.y -= 0.25 * look;\n#endif").replace("#include <begin_vertex>", LEG_TURN);
      legBuilt = legBuilt || sh.vertexShader.includes("legTurn"); // (stage 4b: built with the swing (the tests read it); once: a copy made later shares the built program, never compiled again)
    };
    m.customProgramCacheKey = () => beforeKey.call(material) + "|garden-animal-look4-legs";
    lookMats.set(material, m);
    return m;
  }
  // (stage 4b: its shadow's material, the legs swinging in it too (engine3d.js's growCopyOf's way): the picture's cut-out
  // shape, the same patch)
  const legDepths = new Map();
  function legDepth(material) {
    let m = legDepths.get(material);
    if (m) return m;
    m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: material.map || null, alphaTest: material.alphaTest || 0, side: material.side });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = LEG_SWING + sh.vertexShader.replace("#include <begin_vertex>", LEG_TURN);
    };
    m.customProgramCacheKey = () => "garden-animal-legs-depth";
    legDepths.set(material, m);
    return m;
  }
  function dropLookMats() {
    for (const m of lookMats.values()) m.dispose();
    lookMats.clear();
    for (const m of legDepths.values()) m.dispose();
    legDepths.clear();
  }
  // (a layer's geometry with a look among it: its own, sharing the template's attributes and index, plus `look` an instance)
  function lookGeometry(geometry, list) {
    const g = new THREE.BufferGeometry();
    for (const [name, attr] of Object.entries(geometry.attributes)) g.setAttribute(name, attr);
    g.setIndex(geometry.index);
    for (const grp of geometry.groups) g.addGroup(grp.start, grp.count, grp.materialIndex);
    g.boundingBox = geometry.boundingBox;
    g.boundingSphere = geometry.boundingSphere;
    g.setAttribute("look", new THREE.InstancedBufferAttribute(new Float32Array(list.map((a) => G.lookSlot(a.row))), 1));
    // (stage 4b: each one's walk: its stride's phase, how much its legs swing)
    const walk = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 2), 2);
    walk.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("walk", walk);
    return g;
  }
  const heights = new Map(); // (each kind's height as drawn: where its bubble and hearts go)
  async function buildHerd(fm) {
    const inPaddock = known(fm).filter((a) => a.place === "paddock" && ANIMAL[a.kind]);
    const sig = inPaddock.map((a) => a.id + ":" + a.kind + ":" + (a.look || "") + ":" + (a.coat || "")).join(); // (not where it is: moving it (Build) only moves them, each frame; stage 5b3b: and its look)
    if (herd && herd.sig === sig) return;
    const mine = ++building;
    const kinds = [...new Set(inPaddock.map((a) => a.kind))];
    const tpl = new Map();
    /** @type {{ url: string, n: number, slots: Object<string, number> } | null} */
    let sheet = null;
    await Promise.all(kinds.map((k) => assets.template(ANIMAL[k]).then((t) => tpl.set(k, t), () => null)).concat([the.bubbles ? the.bubbles().then((b) => (sheet = b), () => null) : Promise.resolve()]));
    if (mine !== building || !shown()) return;
    const was = herd ? new Map(herd.animals.map((a) => [a.id, a])) : new Map();
    dropHerd();
    const f = foot;
    if (!f) return;
    const scene = shown().view.scene;
    const animals = inPaddock.map((a, i) => {
      const old = was.get(a.id);
      if (old) return Object.assign(old, { row: a });
      // (each starts somewhere in the paddock clear of its things, facing anywhere)
      const p = spotIn(f.hx - 0.45, f.hz - 0.45, roomStep(fm), (i * 0.37 + 0.13) % 1, (i * 0.61 + 0.29) % 1);
      return { id: a.id, kind: a.kind, row: a, u: p.u, v: p.v, tu: p.u, tv: p.v, heading: i * 2.1, phase: i * 1.3, rest: 1 + (i % 3), hop: 0, pop: 0 };
    });
    const layers = [];
    for (const kind of kinds) {
      const t = tpl.get(kind);
      if (!t) continue;
      const list = animals.filter((a) => a.kind === kind);
      const looks = list.some((a) => G.lookSlot(a.row) > 0);
      let top = 0;
      for (const part of t.parts) {
        if (!part.geometry.boundingBox) part.geometry.computeBoundingBox();
        top = Math.max(top, part.geometry.boundingBox.clone().applyMatrix4(part.matrix).max.y);
        // (stage 4b: every layer its own geometry (looks all 0 where it has none: the template's never changed) and the
        // patched material, so its legs swing; its shadow too)
        const mesh = new THREE.InstancedMesh(lookGeometry(part.geometry, list), lookMat(part.material), list.length);
        mesh.name = "garden-animals";
        mesh.castShadow = true;
        mesh.customDepthMaterial = legDepth(part.material);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); // (the paddock's: kept round it in moveHerd)
        scene.add(mesh);
        layers.push({ mesh, part, kind, list, looks });
      }
      heights.set(kind, top || 0.35);
    }
    // (the bubbles: one layer, an instance an animal (hidden while it has nothing), each its good's slot in the sheet; a good
    // the sheet hasn't: no bubble)
    let bubbles = null;
    const slotOf = (a) => {
      const good = ((fm.rows.kinds || []).find((k) => k.kind === a.kind) || {}).good;
      return sheet && sheet.slots && good in sheet.slots ? sheet.slots[good] : -1;
    };
    if (animals.length && sheet && sheet.n) {
      const geo = new THREE.PlaneGeometry(BUBBLE, BUBBLE);
      // (stage 5c3: two instances an animal: its goods' bubble (0 … n-1), then its cloud of mosquitoes (n … 2n-1), the
      // sheet's own slot for it (none in an older sheet: never shown); one layer still, no draw call more)
      const cloudSlot = sheet.slots && "mosquitoes" in sheet.slots ? sheet.slots.mosquitoes : -1;
      geo.setAttribute("slot", new THREE.InstancedBufferAttribute(new Float32Array(animals.map((a) => Math.max(0, slotOf(a))).concat(animals.map(() => Math.max(0, cloudSlot)))), 1));
      bubbles = new THREE.InstancedMesh(geo, bubbleMat(sheet), animals.length * 2);
      bubbles.userData.cloud = cloudSlot;
      bubbles.userData.slots = animals.map(slotOf);
      bubbles.userData.pop = sheet.slots && "giant" in sheet.slots ? sheet.slots.giant : -1; // (stage 5b1: the giant pop's slot)
      bubbles.name = "garden-bubbles";
      bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      bubbles.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
      scene.add(bubbles);
    }
    // (a kind whose model didn't load (a slow first connection): built again at the next look, till it has)
    herd = { sig: kinds.every((k) => tpl.has(k)) ? sig : "", layers, bubbles, animals };
    goodsClock = 0;
    moveHerd(0);
  }
  // (stage 5c3: a cloud of mosquitoes on this animal now (in time, or holding it to half pace))
  const right = new THREE.Vector3();
  function cloudOn(a) {
    const fm = the.shownFarm();
    const k = fm && (fm.rows.kinds || []).find((x) => x.kind === a.kind);
    // (the farm's own row now, never the herd's (made when the animals last changed: a cloud since then isn't in it))
    const row = fm && fm.data && fm.data.ranch ? (fm.data.ranch.animals || []).find((x) => x.id === a.id) : null;
    if (!k || !row) return false;
    const st = G.cloudState(row, k, nowSec(fm));
    return st === "time" || st === "held";
  }
  function goodsNow(fm) {
    const r = fm.data.ranch;
    const settled = G.ranchSettle({ trough: Number(r.trough), settled_at: Number(r.settled_at), trough_out: r.trough_out, animals: known(fm) }, kindsOf(fm), nowSec(fm));
    shownGoods = new Map(settled.animals.map((a) => [a.id, a.goods]));
  }
  // (what the animals keep out of: the trough, the huts by the room bought, and (stage 5b2) each decoration on the ground
  // the farm shown has, by its built box in the paddock's frame (paddock-places.js))
  const KEEP_OUT = (room) => keepOut(room, decosNow, decoBoxes, frameNow, sizeNow);
  const RESTS = (room) => rests(room, sizeNow);
  // (a spot in the paddock clear of what's in it, reached by a clear walk from `from` (when given): a and b from 0 to 1,
  // else at random)
  function spotIn(limU, limV, room, a, b, from) {
    const out = KEEP_OUT(room);
    for (let i = 0; i < 16; i++) {
      const u = ((i || a === undefined ? Math.random() : a) * 2 - 1) * limU;
      const v = ((i || b === undefined ? Math.random() : b) * 2 - 1) * limV;
      if (clearAt(out, u, v) && (!from || clearWalk(out, from.u, from.v, u, v))) return { u, v };
    }
    return from ? { u: from.u, v: from.v } : { u: 0, v: 0 };
  }
  // (each kind's way of moving as it walks: chickens bob, ducks waddle, sheep bounce, cows sway slowly, pigs trot, alpacas
  // nod; rigid, never a realistic walk (the product owner's "they bob, waddle and hop"))
  function gait(a, moving) {
    if (!moving) return { lift: 0, roll: 0, pitch: 0 };
    const ph = a.phase;
    if (a.kind === "chicken") return { lift: Math.abs(Math.sin(ph)) * 0.03, roll: 0, pitch: 0 };
    if (a.kind === "duck") return { lift: 0, roll: Math.sin(ph) * 0.12, pitch: 0 };
    if (a.kind === "sheep") return { lift: Math.abs(Math.sin(ph * 0.8)) * 0.04, roll: 0, pitch: 0 };
    if (a.kind === "cow") return { lift: 0, roll: Math.sin(ph * 0.5) * 0.05, pitch: 0 };
    if (a.kind === "pig") return { lift: Math.abs(Math.sin(ph * 1.3)) * 0.025, roll: 0, pitch: 0 };
    if (a.kind === "alpaca") return { lift: Math.abs(Math.sin(ph * 0.7)) * 0.015, roll: 0, pitch: Math.sin(ph * 0.7) * 0.06 };
    return { lift: 0, roll: 0, pitch: 0 };
  }
  const side = new THREE.Vector3(1, 0, 0);
  // (each frame: they wander toward a spot clear of the paddock's things, rest a while (sometimes in a shelter), pick
  // another; each kind moves its own way; the favourite to the fence when you're by it; calm motion: they stay where they
  // are, still)
  function moveHerd(dt) {
    if (!herd || !foot) return;
    const fm = the.shownFarm();
    if (!hasPaddock(fm)) return;
    const f = foot;
    const calm = the.calm();
    const limU = f.hx - 0.45;
    const limV = f.hz - 0.45;
    const room = roomStep(fm);
    const now = nowSec(fm);
    if ((goodsClock -= dt) <= 0) (goodsClock = 1), goodsNow(fm);
    const you = game().me && game().me.spot && game().me.spot();
    let byYou = null;
    if (you && the.onHome()) {
      const p = into({ x: f.x, z: f.z, r: f.r }, you.x, you.z);
      if (Math.abs(p.u) < f.hx + 3 && Math.abs(p.v) < f.hz + 3) byYou = { u: Math.max(-limU, Math.min(limU, p.u)), v: Math.max(-limV, Math.min(limV, p.v)) };
    }
    for (const a of herd.animals) {
      if (!calm) {
        // (the favourite to the fence by you: only where it can stand and walk to)
        const fav = a.row.favourite && byYou && clearAt(KEEP_OUT(room), byYou.u, byYou.v) && clearWalk(KEEP_OUT(room), a.u, a.v, byYou.u, byYou.v);
        if (fav) (a.tu = byYou.u), (a.tv = byYou.v), (a.rest = 0);
        const du = a.tu - a.u;
        const dv = a.tv - a.v;
        const d = Math.hypot(du, dv);
        if (d < 0.05) {
          if ((a.rest -= dt) <= 0 && !fav) {
            // (a new spot: anywhere clear inside the rails, sometimes a shelter to rest in)
            const rests = RESTS(room).filter((r) => clearWalk(KEEP_OUT(room), a.u, a.v, r.u, r.v));
            const p = Math.random() < 0.15 && rests.length ? rests[Math.floor(Math.random() * rests.length)] : spotIn(limU, limV, room, undefined, undefined, a);
            a.tu = Math.max(-limU, Math.min(limU, p.u));
            a.tv = Math.max(-limV, Math.min(limV, p.v));
            a.rest = 1.5 + Math.random() * 3.5;
          }
        } else {
          const step = Math.min(d, (SPEED[a.kind] || 0.3) * dt);
          a.u += (du / d) * step;
          a.v += (dv / d) * step;
          const want = Math.atan2(du, dv);
          let turn = want - a.heading;
          while (turn > Math.PI) turn -= 2 * Math.PI;
          while (turn < -Math.PI) turn += 2 * Math.PI;
          a.heading += turn * Math.min(1, dt * 6);
          a.phase += dt * 9;
        }
        if (a.hop > 0) a.hop = Math.max(0, a.hop - dt);
      }
      // (stage 4b: its legs' swing eased in as it sets off and out as it stops (never a snap); none under calm motion)
      const going = !calm && Math.hypot(a.tu - a.u, a.tv - a.v) >= 0.05;
      a.swing = calm ? 0 : Math.max(0, Math.min(1, (a.swing || 0) + (going ? dt : -dt) * 4));
    }
    const cosR = Math.cos(f.r);
    const sinR = Math.sin(f.r);
    // (every layer's sphere the paddock's, wherever it stands: three works one out once and keeps it, so a tap or the
    // camera's culling would miss an animal that walked off from where they stood then)
    const reach = Math.hypot(f.hx, f.hz) + 1;
    for (const L of herd.layers) L.mesh.boundingSphere.set(at.set(f.x, f.y0 + 0.5, f.z), reach);
    if (herd.bubbles) herd.bubbles.boundingSphere.set(at.set(f.x, f.y0 + 0.5, f.z), reach);
    for (const L of herd.layers) {
      L.list.forEach((a, i) => {
        const grown = a.row.grown_at <= now;
        const k = grown ? 1 : YOUNG;
        const moving = !calm && Math.hypot(a.tu - a.u, a.tv - a.v) >= 0.05;
        const g = gait(a, moving);
        const hop = a.hop > 0 ? Math.sin((1 - a.hop / 0.5) * Math.PI) * 0.12 : 0;
        at.set(f.x + a.u * cosR + a.v * sinR, f.y0 + FLOOR + g.lift + hop, f.z - a.u * sinR + a.v * cosR);
        q.setFromAxisAngle(upV, a.heading + f.r + Math.PI);
        if (g.roll) q.multiply(tq.setFromAxisAngle(fwd, g.roll));
        if (g.pitch) q.multiply(tq.setFromAxisAngle(side, g.pitch));
        place.compose(at, q, sc.set(k, k, k));
        L.mesh.setMatrixAt(i, m4.multiplyMatrices(place, L.part.matrix));
        // (stage 4b: its walk for its legs (float32 compared as stored: sent only when it changes))
        const walk = L.mesh.geometry.getAttribute("walk");
        const ph = Math.fround(a.swing > 0 ? (a.phase * (STRIDE[a.kind] || 1)) % (2 * Math.PI) : 0); // (kept small: a phone's sin() loses precision far out)
        const amount = Math.fround(a.swing * (SWING[a.kind] || 0.4));
        if (walk.array[2 * i] !== ph || walk.array[2 * i + 1] !== amount) (walk.array[2 * i] = ph), (walk.array[2 * i + 1] = amount), (walk.needsUpdate = true);
      });
      L.mesh.instanceMatrix.needsUpdate = true;
    }
    // (goods ready: its bubble over the animal, facing you, bobbing gently (still with calm motion); none: hidden; stage
    // 5b1: just after a giant's collected, the gold burst a moment instead (bigger; still with calm motion))
    if (herd.bubbles) {
      const cam = shown().view.camera;
      const slotAttr = herd.bubbles.geometry.getAttribute("slot");
      herd.animals.forEach((a, i) => {
        const popping = a.pop > 0 && herd.bubbles.userData.pop >= 0;
        const want = popping ? herd.bubbles.userData.pop : Math.max(0, herd.bubbles.userData.slots[i]);
        if (slotAttr.array[i] !== want) (slotAttr.array[i] = want), (slotAttr.needsUpdate = true);
        if (a.pop > 0) a.pop = Math.max(0, a.pop - dt);
        const has = popping || ((shownGoods.get(a.id) || 0) > 0 && herd.bubbles.userData.slots[i] >= 0);
        const k = a.row.grown_at <= now ? 1 : YOUNG;
        const lift = calm ? 0 : Math.sin(a.phase * 0.25 + i) * 0.015;
        at.set(f.x + a.u * cosR + a.v * sinR, f.y0 + FLOOR + (heights.get(a.kind) || 0.35) * k + 0.14 + lift, f.z - a.u * sinR + a.v * cosR);
        const s_ = popping ? 1.4 : has ? 1 : 0.0001;
        place.compose(at, cam.quaternion, sc.set(s_, s_, s_));
        herd.bubbles.setMatrixAt(i, place);
        // (stage 5c3: a cloud of mosquitoes on it: its own bubble, beside the goods' (or where it would be), drifting a
        // little (still with calm motion))
        const clouded = herd.bubbles.userData.cloud >= 0 && cloudOn(a);
        const side = has ? BUBBLE * 0.9 : 0;
        const drift = calm ? 0 : Math.sin(a.phase * 0.4 + i * 1.7) * 0.01;
        at.addScaledVector(right.set(1, 0, 0).applyQuaternion(cam.quaternion), side + drift);
        const c_ = clouded ? 0.9 : 0.0001;
        place.compose(at, cam.quaternion, sc.set(c_, c_, c_));
        herd.bubbles.setMatrixAt(herd.animals.length + i, place);
      });
      herd.bubbles.instanceMatrix.needsUpdate = true;
    }
  }
  // (an animal's middle in the world, and its top: where its hearts go)
  function worldOf(a) {
    const f = foot;
    const k = a.row && a.row.grown_at > nowSec(the.shownFarm()) ? YOUNG : 1;
    return { x: f.x + a.u * Math.cos(f.r) + a.v * Math.sin(f.r), y: f.y0 + FLOOR, z: f.z - a.u * Math.sin(f.r) + a.v * Math.cos(f.r), top: f.y0 + FLOOR + (heights.get(a.kind) || 0.35) * k };
  }
  // ----- Hearts when you pet one: a few small red hearts rising (flat, turned to face you), gone in a second -----
  function heartGeometry() {
    const s = new THREE.Shape();
    s.moveTo(0, -0.03);
    s.bezierCurveTo(-0.05, 0.0, -0.035, 0.035, 0, 0.018);
    s.bezierCurveTo(0.035, 0.035, 0.05, 0.0, 0, -0.03);
    return new THREE.ShapeGeometry(s, 6);
  }
  // (the trough filled: hearts over up to three grown animals in the paddock, and a hop (calm motion: the hearts still,
  // no hop))
  function filled() {
    if (!herd || !foot) return;
    const f = foot;
    const now = nowSec(the.shownFarm());
    const grown = herd.animals.filter((a) => a.row.place === "paddock" && a.row.grown_at <= now).slice(0, 3);
    for (const a of grown) {
      if (!the.calm()) a.hop = 0.5;
      const w = worldOf(a);
      heartsAt(w.x, w.top, w.z);
    }
  }
  // (calm motion: the hearts shown still over it, for the same second: never rising or swaying)
  function heartsAt(x, y, z) {
    for (let i = 0; i < 3; i++) hearts.push({ x: x + (i - 1) * 0.06, y: y + 0.06, z, t: 0, i }); // (y: the animal's top)
    if (!heartLayer) {
      heartLayer = new THREE.InstancedMesh(heartGeometry(), new THREE.MeshBasicMaterial({ color: 0xff5a78, side: THREE.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false }), 9);
      heartLayer.name = "garden-hearts";
      heartLayer.frustumCulled = false;
      shown().view.scene.add(heartLayer);
    }
  }
  function moveHearts(dt) {
    if (!heartLayer) return;
    for (const h of hearts) h.t += dt;
    while (hearts.length && hearts[0].t > 1.1) hearts.shift();
    while (hearts.length > 9) hearts.shift();
    const cam = shown().view.camera;
    const still = the.calm();
    for (let i = 0; i < 9; i++) {
      const h = hearts[i];
      if (!h) {
        heartLayer.setMatrixAt(i, place.makeScale(0.0001, 0.0001, 0.0001));
        continue;
      }
      at.set(h.x + (still ? 0 : Math.sin(h.t * 6 + h.i) * 0.03), h.y + (still ? 0.12 : h.t * 0.35), h.z);
      place.compose(at, cam.quaternion, sc.set(1, 1, 1));
      heartLayer.setMatrixAt(i, place);
    }
    heartLayer.instanceMatrix.needsUpdate = true;
    if (!hearts.length) {
      shown().view.scene.remove(heartLayer);
      heartLayer.geometry.dispose();
      /** @type {any} */ (heartLayer.material).dispose();
      heartLayer.dispose();
      heartLayer = null;
    }
  }
  // ----- A soft cluck or quack, made in the browser (no files): only when the "Animal sounds" switch is on -----
  let audio = null;
  function sound(kind) {
    if (!the.sounds()) return;
    try {
      audio = audio || new (window.AudioContext || /** @type {any} */ (window).webkitAudioContext)();
      if (audio.state === "suspended") audio.resume().catch(() => null); // (the browser paused it (a phone put away): woken by this tap)
      const t0 = audio.currentTime;
      const out = audio.createGain();
      out.gain.setValueAtTime(0.0001, t0);
      out.gain.exponentialRampToValueAtTime(0.12, t0 + 0.02);
      out.gain.exponentialRampToValueAtTime(0.0001, t0 + ({ duck: 0.28, sheep: 0.32, cow: 0.32, pig: 0.14, alpaca: 0.3 }[kind] || 0.16));
      out.connect(audio.destination);
      const o = audio.createOscillator();
      const band = audio.createBiquadFilter();
      band.type = "bandpass";
      // (stage 5a2: a soft sound each: a baa with a little wobble, a low moo, a short oink, an alpaca's hum)
      if (kind === "sheep") {
        o.type = "sawtooth";
        o.frequency.setValueAtTime(340, t0);
        o.frequency.linearRampToValueAtTime(300, t0 + 0.3);
        const wob = audio.createOscillator();
        const depth = audio.createGain();
        wob.frequency.value = 7;
        depth.gain.value = 14;
        wob.connect(depth).connect(o.frequency);
        wob.start(t0);
        wob.stop(t0 + 0.32);
        band.frequency.value = 900;
        band.Q.value = 2;
      } else if (kind === "cow") {
        o.type = "sawtooth";
        o.frequency.setValueAtTime(150, t0);
        o.frequency.linearRampToValueAtTime(115, t0 + 0.3);
        band.frequency.value = 520;
        band.Q.value = 1.4;
      } else if (kind === "pig") {
        o.type = "square";
        o.frequency.setValueAtTime(230, t0);
        o.frequency.exponentialRampToValueAtTime(150, t0 + 0.12);
        band.frequency.value = 700;
        band.Q.value = 2.5;
      } else if (kind === "alpaca") {
        o.type = "sine";
        o.frequency.setValueAtTime(290, t0);
        o.frequency.linearRampToValueAtTime(330, t0 + 0.15);
        o.frequency.linearRampToValueAtTime(300, t0 + 0.3);
        band.frequency.value = 600;
        band.Q.value = 0.8;
      } else if (kind === "duck") {
        o.type = "sawtooth";
        o.frequency.setValueAtTime(420, t0);
        o.frequency.linearRampToValueAtTime(300, t0 + 0.25);
        band.frequency.value = 1100;
        band.Q.value = 3;
      } else {
        o.type = "triangle";
        o.frequency.setValueAtTime(700, t0);
        o.frequency.exponentialRampToValueAtTime(950, t0 + 0.05);
        o.frequency.exponentialRampToValueAtTime(520, t0 + 0.14);
        band.frequency.value = 1500;
        band.Q.value = 2;
      }
      o.connect(band).connect(out);
      o.start(t0);
      o.stop(t0 + 0.32);
    } catch (e) {
      // (no sound on this browser: petting still works)
    }
  }

  // ----- A tap on an animal: your own with goods ready, collected; otherwise petted (a friend's: petted) -----
  let view = null;
  let press = null;
  const fingers = new Set();
  const picker = new THREE.Raycaster();
  const ndcAt = new THREE.Vector2();
  // (the animal a ray from the screen hits first: its body, or its bubble (stage 5a2))
  function animalUnder(nx, ny) {
    if (!herd || !herd.layers.length) return null;
    picker.setFromCamera(ndcAt.set(nx, ny), shown().view.camera);
    const hit = picker.intersectObjects(herd.layers.map((l) => l.mesh).concat(herd.bubbles ? [herd.bubbles] : []), false)[0];
    if (!hit || hit.instanceId === undefined) return null;
    if (hit.object === herd.bubbles) {
      const n = herd.animals.length;
      const a = herd.animals[hit.instanceId % n];
      if (!a) return null;
      return hit.instanceId >= n ? (cloudOn(a) ? a : null) : (shownGoods.get(a.id) || 0) > 0 ? a : null; // (stage 5c3: a cloud's instance its animal's)
    }
    const L = herd.layers.find((l) => l.mesh === hit.object);
    return L ? L.list[hit.instanceId] : null;
  }
  // (stage 5a2: no ray hit: the nearest bubble whose middle is within TAP.near px of the tap, so a far-off one is still a
  // 44 px target; never over your field's plots (they're the hotbar's))
  function bubbleNear(ev) {
    if (!herd || !herd.bubbles || !foot) return null;
    const r = view.getBoundingClientRect();
    const cam = shown().view.camera;
    let best = null;
    for (const a of herd.animals) {
      if (!((shownGoods.get(a.id) || 0) > 0) && !cloudOn(a)) continue; // (stage 5c3: a cloud too)
      const w = worldOf(a);
      const k = a.row.grown_at <= nowSec(the.shownFarm()) ? 1 : YOUNG;
      const p = at.set(w.x, w.y + (heights.get(a.kind) || 0.35) * k + 0.14, w.z).project(cam);
      if (p.z > 1) continue;
      const d = Math.hypot(r.left + ((p.x + 1) / 2) * r.width - ev.clientX, r.top + ((1 - p.y) / 2) * r.height - ev.clientY);
      if (d <= TAP.near && (!best || d < best.d)) best = { a, d };
    }
    return best ? best.a : null;
  }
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
    if (!herd || game().mode === "build") return;
    const [nx, ny] = ndc(ev);
    // (the final review: a bubble within its 44 px target first, then what the ray hits: a tap meant for a far-off bubble
    // never goes to another animal's body in front of it)
    const a = (the.overField && the.overField(nx, ny) ? null : bubbleNear(ev)) || animalUnder(nx, ny);
    if (a) await tapped(a);
  }
  const testMatrix = new THREE.Matrix4(); // (the tests' look at a drawn instance)
  const testScale = new THREE.Vector3();
  let collecting = false; // (a collect on its way: a second quick tap waits for it)
  async function tapped(a) {
    if (collecting) return;
    const fm = the.shownFarm();
    const kind = (fm.rows.kinds || []).find((k) => k.kind === a.kind) || { name: a.kind, good_name: "goods" };
    const mine = the.onHome();
    const goods = shownGoods.get(a.id) || 0;
    // (stage 5c3: yours with mosquitoes on: a tap waves them off first (your reward said); the next tap collects or pets)
    if (mine && cloudOn(a)) {
      const me = the.island();
      collecting = true;
      try {
        const ans = await the.w().call("farmWave", null, a.id, request());
        if (me !== the.island()) return;
        if (!the.calm()) a.hop = 0.5;
        goodsNow(the.shownFarm());
        const r = (ans && ans.reward) || { xp: 0, gold: 0 };
        the.say("You waved the mosquitoes off " + a.row.name + ": +" + r.xp + " XP and " + G.full(r.gold) + " farm gold.");
      } catch (problem) {
        if (me === the.island()) the.say(the.w().words(problem));
      } finally {
        collecting = false;
      }
      return;
    }
    if (mine && goods > 0) {
      const me = the.island();
      collecting = true;
      try {
        const ans = await the.w().call("farmCollect", [a.id], request());
        const got = ((ans && ans.collected) || []).reduce((n, x) => n + x.n, 0);
        if (me !== the.island()) return;
        sound(a.kind);
        if (!the.calm()) a.hop = 0.5;
        goodsNow(the.shownFarm());
        // (stage 5b1: a giant among them: the gold burst a moment, and said)
        const giant = ((ans && ans.collected) || []).find((x) => x.giants > 0);
        const k = Object.assign({ good_name: "goods" }, kind);
        if (giant) a.pop = 1.2;
        the.say(a.row.name + ": " + G.goodsWords(k, got) + " collected" + (giant ? ". A giant " + G.goodWord(k, 1) + "! +" + giant.acorns + (giant.acorns === 1 ? " acorn" : " acorns") : ""));
      } catch (problem) {
        if (me === the.island()) the.say(the.w().words(problem));
      } finally {
        collecting = false;
      }
      return;
    }
    // (petted: hearts, a little hop, its sound; nothing more: no gold, XP or counter)
    if (!the.calm()) a.hop = 0.5;
    sound(a.kind);
    if (foot) {
      const w = worldOf(a);
      heartsAt(w.x, w.top, w.z);
    }
    the.say(a.row.name + " is happy to see you");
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

  let ticks = 0;
  return {
    entry,
    isPaddock: (e) => Boolean(e && isPaddock(e) && e === entry()),
    hasPaddock,
    ensure,
    checkRoom,
    filled,
    room: () => {
      if (!the.onHome()) return null;
      if (room === undefined && !checking) checkRoom();
      return room === undefined ? "checking" : room;
    },
    // (stage 2c2: making the paddock the big one: "big" (it is), "offer" (it fits elsewhere beside the field: the Ranch
    // view asks), "kept" (Keep it here said on this device; it can still be asked for), or null (no room, or not home))
    bigger: () => {
      const e = entry();
      if (!e || !the.onHome()) return null;
      if (e.a === BIG_PADDOCK) return "big";
      if (grown && grown.offer) return "offer";
      return kept() ? "kept" : null;
    },
    moveBigger,
    keepHere,
    askAgain: () => (keepHere(false), noRoomFor("", true), (placing || Promise.resolve()).then(() => ensure())),
    forgetRoom() {
      room = undefined;
      roomKey = "";
      grown = null; // (stage 2c2: room for a bigger paddock looked for again too (Build moved things))
    },
    draw,
    start(a) {
      if (hayDrawn || !shown()) return;
      assets = a;
      hayDrawn = drawGarden(shown(), assets, { full: 2000, light: 0 });
      haySig = "";
      draw();
      listen(true);
    },
    stop() {
      listen(false);
      dropHerd();
      if (heartLayer) (shown() && shown().view.scene.remove(heartLayer), heartLayer.geometry.dispose(), /** @type {any} */ (heartLayer.material).dispose(), heartLayer.dispose(), (heartLayer = null));
      dropBubbleMat();
      dropLookMats();
      hearts.length = 0;
      if (hayDrawn) hayDrawn.remove();
      hayDrawn = null;
      haySig = "";
      foot = null;
      // (stage 5b2: the merged room's shapes let go (never the shared material: the room's models still use it))
      for (const g of oldShapes.splice(0).concat(merged ? merged.template.shapes : [])) g.dispose();
      merged = null;
      merging = "";
    },
    // (each frame: the animals move; the paddock moved (Build): drawn again where it is; the hay and goods looked at again
    // every half a second)
    tick(dt) {
      if (!hayDrawn) return;
      ticks = (ticks + 1) % 30;
      const e = entry();
      const s = shown();
      const f = e && s && s.footOf ? s.footOf(e) : null;
      const key = f ? footKey(f) : "";
      if (f && key !== footKeyNow) {
        // (moved (Build's drag): the hay shifted with it, the animals follow its foot; no new layers each frame)
        const b = hayFoot;
        if (b && foot && Math.abs(b.hx - f.hx) < 1e-6 && Math.abs(b.hz - f.hz) < 1e-6) {
          const t = f.r - b.r;
          hayDrawn.shift({ r: t, x: f.x - (b.x * Math.cos(t) + b.z * Math.sin(t)), y: f.y0 - b.y0, z: f.z - (-b.x * Math.sin(t) + b.z * Math.cos(t)) });
          foot = f;
          footKeyNow = key;
          stillFor = 0;
        } else draw();
      } else if (stillFor !== null && (stillFor += dt || 0) >= 0.25) draw();
      else if (!ticks) draw();
      moveHerd(Math.min(dt || 0, 0.1));
      moveHearts(Math.min(dt || 0, 0.1));
    },
    // (a tap on an animal (the hotbar's planting leaves the paddock alone))
    under: (nx, ny) => animalUnder(nx, ny),
    tap: (a) => tapped(a),
    close() {
      this.stop();
      room = undefined;
      roomKey = "";
      placing = null;
    },
    // (for the tests: a tap on an animal by its id, as a tap on it in 3D (stage 5c3: waving a cloud off))
    tapAnimal: (id) => {
      const a = herd && herd.animals.find((x) => x.id === id);
      return a ? tapped(a) : Promise.resolve();
    },
    get state() {
      return {
        drawn: Boolean(hayDrawn),
        room,
        hay: haySig,
        animals: herd ? herd.animals.map((a) => ({ id: a.id, kind: a.kind, u: a.u, v: a.v, goods: shownGoods.get(a.id) || 0 })) : [],
        layers: herd ? herd.layers.length + (herd.bubbles ? 1 : 0) : 0,
        bubbles: herd && herd.bubbles ? herd.animals.filter((a) => (shownGoods.get(a.id) || 0) > 0).length : 0,
        // (stage 5c3: the clouds drawn: each cloud instance shown, in the cloud's slot (the stage review: what's drawn, not the data))
        clouds: herd && herd.bubbles && herd.bubbles.userData.cloud >= 0 ? herd.animals.filter((a, i) => {
          const j = herd.animals.length + i;
          herd.bubbles.getMatrixAt(j, testMatrix);
          return testScale.setFromMatrixScale(testMatrix).x > 0.5 && herd.bubbles.geometry.getAttribute("slot").array[j] === herd.bubbles.userData.cloud;
        }).length : 0,
        slots: herd && herd.bubbles ? herd.animals.map((a, i) => [a.kind, herd.bubbles.userData.slots[i]]) : [],
        pops: herd ? herd.animals.filter((a) => a.pop > 0).length : 0, // (stage 5b1: giant bursts showing)
        kinds: herd ? herd.layers.map((l) => l.kind) : [],
        // (stage 5b3b: each layer with a look among it: its kind and each instance's slot (2: the merchant's look; 7c2a: 1 a coat); the look
        // materials made)
        looks: herd ? [...new Set(herd.layers.filter((l) => l.looks).map((l) => l.kind + ":" + Array.from(l.mesh.geometry.getAttribute("look").array).join("")))] : [],
        lookMaterials: lookMats.size,
        // (stage 4b: each animal's legs' swing now (0 at rest), and whether the animals' materials were built with it)
        swings: herd ? herd.animals.map((a) => Math.round((a.swing || 0) * 1000) / 1000) : [],
        legShader: legBuilt,
        legDepths: legDepths.size,
        heights: Object.fromEntries(heights),
        roomStep: (() => { const fm = the.shownFarm(); return hasPaddock(fm) ? roomStep(fm) : 0; })(), // (stage 5a2: the paddock's room steps bought; `room`: room beside the field)
        hearts: hearts.length,
        // (stage 5b2: the decorations drawn, the merged room's models and parts (1: one shape), where the animals keep out)
        decorations: decosNow.slice(),
        merged: merged ? { sig: merged.sig, parts: merged.template.parts.length } : null,
        keepOut: hasPaddock(the.shownFarm()) ? KEEP_OUT(roomStep(the.shownFarm())).length : 0,
        size: entry() ? sizeOf(entry().a) : null, // (stage 2c2: the paddock's size drawn)
      };
    },
  };
}
