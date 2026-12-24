// Sunrise World's farm: the ranch in 3D (docs/design/GARDEN_FARM_PRD.md, "The contract: stage 5", stage 5a1). The paddock
// (bought in the farm window's Shop) is put down beside your field as the big bed is (land/farm-field.js's search anchored
// on the field: the field and the big bed stay, the island's own nature moved aside, Build's tray animals' homes moved
// clear (never removed), anyone standing there moved out first; put back if it's gone), an island thing marked `ref: "r"`
// (Build moves and turns it, never copies or deletes it). In it: the trough's hay at its level, and your animals in the
// paddock (the meadow's are in the window only), each kind one instanced layer: chickens bob, ducks waddle, they wander
// and rest, turning at the fence (calm motion: they stay where they are); a young one smaller; one with goods ready
// carries a little picture of them over it; your favourite comes to the fence when you stand by. A tap on your own
// animal collects its goods, or pets it (hearts, a hop and its soft sound: the "Animal sounds" switch); a friend's tap
// pets only. Never a sad animal: an empty trough changes nothing you see.
//   const ranch = makeRanch(the)  (the: index.js's parts: game, w, island, onHome, shownFarm, islandOf, fieldEntry,
//     calm, roomKnown, held, say, sounds)
//   → { entry, isPaddock, ensure(), room(), checkRoom(), forgetRoom(), filled(), draw(), start(assets), stop(), tick(dt),
//     under(nx, ny), close(), state }
import * as G from "./grow.js";
import { THREE } from "../../render/engine3d.js";
import { drawGarden } from "./draw.js";

export const PADDOCK = "garden.farm_paddock";
const HAY = "garden.farm_paddock_hay";
const ANIMAL = { chicken: "garden.animal_chicken", duck: "garden.animal_duck" };
const GOOD = { "goods.egg": "garden.goods_egg", "goods.duck_egg": "garden.goods_duck_egg" };
const FLOOR = 0.03; // (the paddock's earth over the ground)
const YOUNG = 0.65; // (a young animal's size)
const TAP = { far: 8, time: 700 };
const SPEED = { chicken: 0.32, duck: 0.24 }; // (metres a second as they wander)
const HAY_FULL = 3 * 86400; // (the hay drawn full with three days' grass for those eating)
const HAY_FLOOR = 0.15; // (the trough's floor: the hay model's foot (tools/blender/models/farm_ranch.py))
const request = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12));

export function makeRanch(the) {
  const game = () => the.game();
  const shown = () => game() && game().shown;
  const isPaddock = (o) => o.a === PADDOCK && o.ref === "r";
  const entry = () => {
    const s = shown();
    return (s && (s.entries || []).find(isPaddock)) || null;
  };
  const anywhere = (s) => Boolean(entry()) || Boolean(s.allChunks && s.allChunks().some((c) => c.data && Array.isArray(c.data.objects) && c.data.objects.some(isPaddock)));
  const hasPaddock = (fm) => Boolean(fm && fm.ready && fm.data && fm.data.ranch);
  function islandBeside(s, field) {
    const island = the.islandOf(s);
    const f = s.footOf(field);
    return Object.assign(island, { home: { x: f.x + s.half, z: f.z + s.half, r: field.r || 0 }, size: { w: G.RANCH.paddock.w, d: G.RANCH.paddock.d } });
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
      for (const e of marked.slice(1)) s.change(e, { ref: null });
      s.finishChange();
      game().save.soon();
    }
    if (anywhere(s)) return void (fm.noPaddockRoom = false);
    const [{ findFieldSpot, fits }] = await Promise.all([import("../../land/farm-field.js"), s.ensure(PADDOCK)]);
    if (!still_() || anywhere(s)) return;
    const spot = await findFieldSpot(islandBeside(s, field));
    if (!still_() || anywhere(s)) return;
    const aside = spot && fits(islandBeside(s, field), spot.x, spot.z, spot.r);
    fm.noPaddockRoom = !aside;
    if (!aside) return;
    const P = G.RANCH.paddock;
    // (whoever stands where it goes is moved out first: in front of it (the gate's side: the model's +z), else behind or
    // to a side; if you can't be moved (sitting, nowhere to stand), it waits and tries again: never put down round you)
    const box = { x: spot.x - s.half, z: spot.z - s.half, r: spot.r };
    const you = game().me && game().me.spot && game().me.spot();
    if (you) {
      const p = into(box, you.x, you.z);
      if (Math.abs(p.u) < P.w / 2 + 0.5 && Math.abs(p.v) < P.d / 2 + 0.5) {
        const away = [[p.u, P.d / 2 + 1.2], [p.u, -(P.d / 2 + 1.2)], [P.w / 2 + 1.2, p.v], [-(P.w / 2 + 1.2), p.v]];
        const moved_ = away.some(([u, v]) => {
          const out = outOf(box, u, v);
          return game().me.goTo(out.x, out.z, box.r);
        });
        if (!moved_) return void setTimeout(() => still_() && ensure(), 3000);
      }
    }
    const moved = [];
    let added = false;
    s.hold(true);
    try {
      for (const t of aside) if (s.remove(t.e)) moved.push(t.e);
      added = s.add({ a: PADDOCK, x: spot.x, z: spot.z, r: spot.r, w: P.w, ref: "r" });
      if (!added) for (const e of moved) s.add(e);
      // (Build's own tray animals whose homes are under it: their homes moved clear of it (never removed))
      if (added)
        for (const e of (s.entries || []).filter((x) => /^animal\./.test(x.a))) {
          const p = into({ x: spot.x, z: spot.z, r: spot.r }, e.x, e.z);
          if (Math.abs(p.u) > P.w / 2 + 0.3 || Math.abs(p.v) > P.d / 2 + 0.3) continue;
          const out = outOf({ x: spot.x, z: spot.z, r: spot.r }, p.u, (p.v < 0 ? -1 : 1) * (P.d / 2 + 0.8));
          s.change(e, { x: out.x, z: out.z });
        }
    } finally {
      s.hold(false);
      s.finishChange();
    }
    fm.noPaddockRoom = !added;
    if (added) game().save.soon();
    draw();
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
    const state = { trough: Number(r.trough), settled_at: Number(r.settled_at), trough_out: r.trough_out, animals: r.animals };
    const now = nowSec(fm);
    const settledNow = G.ranchSettle(state, kindsOf(fm), now);
    const lasts = G.troughLasts(settledNow, kindsOf(fm), now);
    const level = G.troughEmpty(settledNow, kindsOf(fm), now) ? 0 : lasts === Infinity ? 1 : Math.max(0.2, Math.min(1, lasts / HAY_FULL));
    const k = (foot.y1 - foot.y0) / 1.07 || 1;
    // (shrunk about the trough's floor (0.15 m up the model), never into it)
    const sy = Math.round(level * 10) / 10;
    const hay = level > 0 ? [{ id: "hay", model: HAY, x: foot.x, y: foot.y0 + HAY_FLOOR * k * (1 - sy), z: foot.z, turn: foot.r, size: 1, sy, still: true }] : [];
    const sig = footKeyNow + "|" + (hay[0] ? hay[0].sy : 0) + "|" + k.toFixed(2);
    if (sig !== haySig) (haySig = sig), (hayFoot = foot), hayDrawn.shift(null), hayDrawn.set(hay);
    buildHerd(fm);
  }
  function dropHerd() {
    if (!herd) return;
    for (const l of herd.layers.concat(herd.goodsLayers)) (shown().view.scene.remove(l.mesh), l.mesh.dispose());
    herd = null;
  }
  async function buildHerd(fm) {
    const inPaddock = fm.data.ranch.animals.filter((a) => a.place === "paddock" && ANIMAL[a.kind]);
    const sig = inPaddock.map((a) => a.id + ":" + a.kind).join(); // (not where it is: moving it (Build) only moves them, each frame)
    if (herd && herd.sig === sig) return;
    const mine = ++building;
    const kinds = [...new Set(inPaddock.map((a) => a.kind))];
    const goodsKinds = [...new Set(inPaddock.map((a) => (fm.rows.kinds.find((k) => k.kind === a.kind) || {}).good).filter((g) => GOOD[g]))];
    const tpl = new Map();
    await Promise.all(kinds.map((k) => assets.template(ANIMAL[k]).then((t) => tpl.set(k, t), () => null)).concat(goodsKinds.map((g) => assets.template(GOOD[g]).then((t) => tpl.set(g, t), () => null))));
    if (mine !== building || !shown()) return;
    const was = herd ? new Map(herd.animals.map((a) => [a.id, a])) : new Map();
    dropHerd();
    const f = foot;
    if (!f) return;
    const scene = shown().view.scene;
    const animals = inPaddock.map((a, i) => {
      const old = was.get(a.id);
      if (old) return Object.assign(old, { row: a });
      // (each starts somewhere in the paddock, facing anywhere)
      const u = (((i * 0.37 + 0.13) % 1) - 0.5) * (f.hx * 2 - 1.2);
      const v = (((i * 0.61 + 0.29) % 1) - 0.5) * (f.hz * 2 - 1.2);
      return { id: a.id, kind: a.kind, row: a, u, v, tu: u, tv: v, heading: i * 2.1, phase: i * 1.3, rest: 1 + (i % 3), hop: 0 };
    });
    const layers = [];
    for (const kind of kinds) {
      const t = tpl.get(kind);
      if (!t) continue;
      const list = animals.filter((a) => a.kind === kind);
      for (const part of t.parts) {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, list.length);
        mesh.name = "garden-animals";
        mesh.castShadow = true;
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); // (the paddock's: kept round it in moveHerd)
        scene.add(mesh);
        layers.push({ mesh, part, kind, list });
      }
    }
    const goodsLayers = [];
    for (const g of goodsKinds) {
      const t = tpl.get(g);
      if (!t) continue;
      const kind = (fm.rows.kinds.find((k) => k.good === g) || {}).kind;
      const list = animals.filter((a) => a.kind === kind);
      for (const part of t.parts) {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, list.length);
        mesh.name = "garden-goods";
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
        scene.add(mesh);
        goodsLayers.push({ mesh, part, kind, list, good: g });
      }
    }
    herd = { sig, layers, goodsLayers, animals };
    goodsClock = 0;
    moveHerd(0);
  }
  function goodsNow(fm) {
    const r = fm.data.ranch;
    const settled = G.ranchSettle({ trough: Number(r.trough), settled_at: Number(r.settled_at), trough_out: r.trough_out, animals: r.animals }, kindsOf(fm), nowSec(fm));
    shownGoods = new Map(settled.animals.map((a) => [a.id, a.goods]));
  }
  // (each frame: they wander toward a spot, rest a while, pick another; chickens bob, ducks waddle; the favourite to the
  // fence when you're by it; calm motion: they stay where they are, still)
  function moveHerd(dt) {
    if (!herd || !foot) return;
    const fm = the.shownFarm();
    if (!hasPaddock(fm)) return;
    const f = foot;
    const calm = the.calm();
    const limU = f.hx - 0.45;
    const limV = f.hz - 0.45;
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
        const fav = a.row.favourite && byYou;
        if (fav) (a.tu = byYou.u), (a.tv = byYou.v), (a.rest = 0);
        const du = a.tu - a.u;
        const dv = a.tv - a.v;
        const d = Math.hypot(du, dv);
        if (d < 0.05) {
          if ((a.rest -= dt) <= 0 && !fav) {
            // (a new spot: anywhere inside the rails, sometimes the shelter's corner to rest in)
            const shelter = Math.random() < 0.15;
            a.tu = shelter ? limU - 0.4 : (Math.random() * 2 - 1) * limU;
            a.tv = shelter ? -(limV - 0.3) : (Math.random() * 2 - 1) * limV; // (the shelter: the back right corner)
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
    }
    const cosR = Math.cos(f.r);
    const sinR = Math.sin(f.r);
    // (every layer's sphere the paddock's, wherever it stands: three works one out once and keeps it, so a tap or the
    // camera's culling would miss an animal that walked off from where they stood then)
    const reach = Math.hypot(f.hx, f.hz) + 1;
    for (const L of herd.layers.concat(herd.goodsLayers)) L.mesh.boundingSphere.set(at.set(f.x, f.y0 + 0.5, f.z), reach);
    for (const L of herd.layers) {
      L.list.forEach((a, i) => {
        const grown = a.row.grown_at <= now;
        const k = grown ? 1 : YOUNG;
        const moving = !calm && Math.hypot(a.tu - a.u, a.tv - a.v) >= 0.05;
        const bob = calm ? 0 : a.kind === "chicken" ? (moving ? Math.abs(Math.sin(a.phase)) * 0.03 : 0) : 0;
        const hop = a.hop > 0 ? Math.sin((1 - a.hop / 0.5) * Math.PI) * 0.12 : 0;
        const sway = !calm && a.kind === "duck" && moving ? Math.sin(a.phase) * 0.12 : 0;
        at.set(f.x + a.u * cosR + a.v * sinR, f.y0 + FLOOR + bob + hop, f.z - a.u * sinR + a.v * cosR);
        q.setFromAxisAngle(upV, a.heading + f.r + Math.PI);
        if (sway) q.multiply(tq.setFromAxisAngle(fwd, sway));
        place.compose(at, q, sc.set(k, k, k));
        L.mesh.setMatrixAt(i, m4.multiplyMatrices(place, L.part.matrix));
      });
      L.mesh.instanceMatrix.needsUpdate = true;
    }
    // (goods ready: a little picture of them over the animal, bobbing gently (still with calm motion); none: hidden)
    for (const L of herd.goodsLayers) {
      L.list.forEach((a, i) => {
        const has = (shownGoods.get(a.id) || 0) > 0;
        const lift = calm ? 0 : Math.sin(a.phase * 0.25 + i) * 0.015;
        at.set(f.x + a.u * cosR + a.v * sinR, f.y0 + FLOOR + 0.42 + lift, f.z - a.u * sinR + a.v * cosR);
        q.setFromAxisAngle(upV, a.heading + f.r);
        const s = has ? 0.7 : 0.0001;
        place.compose(at, q, sc.set(s, s, s));
        L.mesh.setMatrixAt(i, m4.multiplyMatrices(place, L.part.matrix));
      });
      L.mesh.instanceMatrix.needsUpdate = true;
    }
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
      heartsAt(f.x + a.u * Math.cos(f.r) + a.v * Math.sin(f.r), f.y0 + FLOOR, f.z - a.u * Math.sin(f.r) + a.v * Math.cos(f.r));
    }
  }
  // (calm motion: the hearts shown still over it, for the same second: never rising or swaying)
  function heartsAt(x, y, z) {
    for (let i = 0; i < 3; i++) hearts.push({ x: x + (i - 1) * 0.06, y: y + 0.3, z, t: 0, i });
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
      out.gain.exponentialRampToValueAtTime(0.0001, t0 + (kind === "duck" ? 0.28 : 0.16));
      out.connect(audio.destination);
      const o = audio.createOscillator();
      const band = audio.createBiquadFilter();
      band.type = "bandpass";
      if (kind === "duck") {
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
  function animalUnder(nx, ny) {
    if (!herd || !herd.layers.length) return null;
    picker.setFromCamera(ndcAt.set(nx, ny), shown().view.camera);
    const hit = picker.intersectObjects(herd.layers.map((l) => l.mesh), false)[0];
    if (!hit || hit.instanceId === undefined) return null;
    const L = herd.layers.find((l) => l.mesh === hit.object);
    return L ? L.list[hit.instanceId] : null;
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
    const a = animalUnder(nx, ny);
    if (a) await tapped(a);
  }
  let collecting = false; // (a collect on its way: a second quick tap waits for it)
  async function tapped(a) {
    if (collecting) return;
    const fm = the.shownFarm();
    const kind = (fm.rows.kinds || []).find((k) => k.kind === a.kind) || { name: a.kind, good_name: "goods" };
    const mine = the.onHome();
    const goods = shownGoods.get(a.id) || 0;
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
        const word = kind.good_name.toLowerCase();
        the.say(a.row.name + ": " + got + " " + (got === 1 ? word.replace(/s$/, "") : word) + " collected");
      } catch (problem) {
        if (me === the.island()) the.say(the.w().words(problem));
      } finally {
        collecting = false;
      }
      return;
    }
    // (petted: hearts, a little hop, its sound; nothing more: no gold, XP or counter)
    const f = foot;
    if (!the.calm()) a.hop = 0.5;
    sound(a.kind);
    if (f) heartsAt(f.x + a.u * Math.cos(f.r) + a.v * Math.sin(f.r), f.y0 + FLOOR, f.z - a.u * Math.sin(f.r) + a.v * Math.cos(f.r));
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
    forgetRoom() {
      room = undefined;
      roomKey = "";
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
      hearts.length = 0;
      if (hayDrawn) hayDrawn.remove();
      hayDrawn = null;
      haySig = "";
      foot = null;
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
    // (for the tests)
    get state() {
      return {
        drawn: Boolean(hayDrawn),
        room,
        hay: haySig,
        animals: herd ? herd.animals.map((a) => ({ id: a.id, kind: a.kind, u: a.u, v: a.v, goods: shownGoods.get(a.id) || 0 })) : [],
        layers: herd ? herd.layers.length + herd.goodsLayers.length : 0,
        hearts: hearts.length,
      };
    },
  };
}
