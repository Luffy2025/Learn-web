// Sunrise World: walking around (docs/WORLD-PLAN.md, phase 2)
//
// Your avatar walks, runs and jumps on the island, and sits on chairs and
// benches (or on the ground). No physics engine: the island is flat tiles,
// so it's simple and fast:
//   - the sea stops you (the dock doesn't: you can walk out on it),
//   - things stop you: the cottage, trees, rocks, chairs… (each has a
//     footprint, from view.js), unless you're higher than them (jump onto
//     a rock or a table, then stand on it),
//   - you slide along a wall instead of sticking to it.
// Computers: arrow keys or WASD (Shift: walk), Space: jump, E: sit.
// Phones and tablets: the stick (bottom left), Jump and Sit (bottom right).
// The camera follows you; drag to look around you, pinch or scroll to zoom.
//   const walk = startWalking(shown, avatar, { stick, jump, sit, onNear })

import { THREE } from "../render/engine3d.js";

const RADIUS = 0.26; // (how wide you are, from the middle)
const STEP = 0.24; // (how high you can step up without jumping: from the beach onto the grass, yes; up a raised step, no)
const SPEED = { walk: 1.7, run: 4.2 };
const GRAVITY = 19;
const JUMP = 5.8; // (about 0.9 of a tile high)

export function startWalking(shown, avatar, options) {
  const o = options || {};
  const view = shown.view;
  const camera = view.camera;
  const controls = view.controls;
  let me = avatar;
  view.scene.add(me.root);

  // Where you are: x, z (the scene), y (your feet), which way you face
  const start = o.start && Number.isFinite(o.start.x) && shown.groundAt(o.start.x, o.start.z) !== null ? o.start : { x: 0, z: 2.5, face: 0 };
  const at = new THREE.Vector3(start.x, shown.groundAt(start.x, start.z) || 0, start.z);
  let face = Number(start.face) || 0;
  let fall = 0; // (up and down speed)
  let onGround = true;
  let mode = "move"; // move, sitDown, sitting, standUp
  let seat = null; // (the seat you're on; or { floor: true })
  let near = null; // (a seat close enough to sit on)
  let useNear = null; // (an arcade machine close enough to play)
  let landing = 0;
  let gestureLeft = 0; // (a gesture's move: it plays until you move)
  let ride = null; // (phase 9: riding a boat or a go-kart: { e, kind, from, boardedAt })
  let going = false; // (in or out of your home: once)
  let glide = null; // (sliding onto a seat)

  // The camera: behind and above you, looking at you (or where it was)
  controls.enablePan = false;
  controls.minDistance = 2.5;
  controls.maxDistance = Math.max(18, shown.size);
  // The camera swings round behind you as you walk, so you see where you're
  // going (o.followCamera false: it stays where you put it). Dragging to look
  // round still works: it waits a moment after you let go
  let followCamera = o.followCamera !== false;
  let looking = false;
  let lookedAt = -Infinity;
  const lookStart = () => (looking = true);
  const lookEnd = () => ((looking = false), (lookedAt = performance.now()));
  controls.addEventListener("start", lookStart);
  controls.addEventListener("end", lookEnd);
  if (o.indoor) {
    // (inside: looking into the room from the front, a little above; zoom, no turning round)
    const k = camera.aspect < 1 ? 1.35 : 1;
    controls.target.set(at.x, at.y + 0.6, at.z);
    camera.position.set(at.x, at.y + 6 * k, at.z + 6.5 * k);
    controls.enableRotate = false;
    controls.minDistance = 4;
    controls.maxDistance = 13;
    followCamera = false;
  } else if (o.camera && start === o.start) {
    // (the camera where it was: only if you are where you were too, or it'd look at somewhere else)
    camera.position.fromArray(o.camera.p);
    controls.target.fromArray(o.camera.t);
  } else {
    const k = camera.aspect < 1 ? 1.3 : 1; // (a tall phone screen: a little further back)
    controls.target.set(at.x, at.y + 0.8, at.z);
    camera.position.set(at.x + 2.4 * k, at.y + 4.6 * k, at.z + 8 * k);
  }
  controls.update();

  // ----- What you're pressing -----
  const keys = new Set();
  const stick = { x: 0, y: 0 };
  let wantJump = false;
  const typing = (e) => {
    const t = e.target;
    return (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) || document.querySelector("dialog[open]");
  };
  const moveKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft", "ShiftRight"];
  const onKeyDown = function (e) {
    if (paused || typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (moveKeys.includes(e.code)) {
      keys.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault(); // (not scrolling the page)
    } else if (e.code === "Space") {
      e.preventDefault(); // (and not clicking the button you last pressed)
      if (!e.repeat) jump();
    } else if (e.code === "KeyE" && !e.repeat) sit();
    else if (e.code === "KeyF" && !e.repeat && mode === "riding") getOut();
    else if (e.code === "KeyF" && !e.repeat && useNear && o.onUse) o.onUse(useNear);
  };
  const onKeyUp = (e) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  // The stick (phones): drag the knob; how far = how fast
  const stickParts = [];
  if (o.stick) {
    const knob = o.stick.querySelector(".worldKnob");
    let finger = null;
    const move = function (e) {
      const box = o.stick.getBoundingClientRect();
      const reach = box.width / 2;
      let dx = e.clientX - (box.left + reach);
      let dy = e.clientY - (box.top + reach);
      const d = Math.hypot(dx, dy);
      const most = reach * 0.62;
      if (d > most) {
        dx *= most / d;
        dy *= most / d;
      }
      stick.x = dx / most;
      stick.y = -dy / most;
      if (knob) knob.style.transform = "translate(" + dx + "px," + dy + "px)";
    };
    const down = function (e) {
      if (finger !== null) return;
      finger = e.pointerId;
      try {
        o.stick.setPointerCapture(e.pointerId); // (keep following the finger off the stick)
      } catch (problem) {
        // (a pointer the browser doesn't know: still fine)
      }
      o.stick.classList.add("on");
      move(e);
      e.preventDefault();
    };
    const drag = (e) => e.pointerId === finger && move(e);
    const up = function (e) {
      if (e.pointerId !== finger) return;
      finger = null;
      stick.x = stick.y = 0;
      o.stick.classList.remove("on");
      if (knob) knob.style.transform = "";
    };
    stickParts.push(["pointerdown", down], ["pointermove", drag], ["pointerup", up], ["pointercancel", up]);
    for (const [name, fn] of stickParts) o.stick.addEventListener(name, fn);
  }
  const onJump = (e) => (e.preventDefault(), jump());
  const onSit = (e) => (e.preventDefault(), sit());
  if (o.jump) o.jump.addEventListener("click", onJump);
  if (o.sit) o.sit.addEventListener("click", onSit);

  // Pressing for tests and helpers: press({ x, y }) like the stick
  const pressed = { x: 0, y: 0 };

  function wanted() {
    let x = stick.x + pressed.x;
    let y = stick.y + pressed.y;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) x -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) x += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) y += 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) y -= 1;
    let d = Math.hypot(x, y);
    if (d > 1) {
      x /= d;
      y /= d;
      d = 1;
    }
    if (keys.has("ShiftLeft") || keys.has("ShiftRight")) {
      x *= 0.4;
      y *= 0.4;
      d *= 0.4;
    }
    return { x, y, d };
  }

  // ----- The island: where you can be -----
  // (how far a spot is from a thing's edge)
  const gap = function (b, x, z) {
    if (b.round) return Math.hypot(x - b.x, z - b.z) - b.round;
    const dx = x - b.x;
    const dz = z - b.z;
    const lx = dx * Math.cos(b.r) - dz * Math.sin(b.r);
    const lz = dx * Math.sin(b.r) + dz * Math.cos(b.r);
    const cx = Math.max(-b.hx, Math.min(b.hx, lx));
    const cz = Math.max(-b.hz, Math.min(b.hz, lz));
    return Math.hypot(lx - cx, lz - cz);
  };
  const hits = (b, x, z) => gap(b, x, z) < RADIUS;
  // The floor under you: the ground, or the top of a thing you're on
  // (the ground, or the bottom of shallow water you're wading in)
  const groundOrBed = (x, z) => {
    const g = shown.groundAt(x, z);
    return g !== null || !shown.wadeAt ? g : shown.wadeAt(x, z);
  };
  function floorAt(x, z, feet) {
    let y = groundOrBed(x, z);
    if (y === null) return null;
    for (const b of shown.bumpsNear(x, z)) if (b.top <= feet + STEP && b.top > y && hits(b, x, z)) y = b.top; // (the big world: only what's near)
    return y;
  }
  function free(x, z, feet) {
    // (not the sea, at your middle and all round your edge; and not a step
    // up that's too high: jump up it, or use stairs)
    const step = feet < -0.05 ? 1.2 : STEP; // (in the water: you can climb out onto the bank)
    for (const [dx, dz] of [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS]]) {
      const g = groundOrBed(x + dx, z + dz);
      if (g === null || g > feet + step + 0.01) return false;
    }
    for (const b of shown.bumpsNear(x, z)) if (b.top > feet + STEP && hits(b, x, z)) return false;
    return true;
  }

  // ----- Jump and sit -----
  function jump() {
    if (paused || building) return;
    if (mode === "riding") return getOut();
    if (mode === "sitting") return standUp();
    if (mode !== "move" || !onGround) return;
    fall = JUMP;
    onGround = false;
    me.play("Jump_Idle", { fade: 0.08 });
  }
  function sit() {
    if (paused || building) return;
    if (mode === "riding") return getOut();
    if (mode === "sitting") return standUp();
    if (mode !== "move" || !onGround) return;
    if (near) {
      seat = Object.assign({ from: at.clone() }, near); // (you stand up where you were)
      glide = { from: at.clone(), fromFace: face, t: 0 };
      me.play("Sit_Chair_Down", { once: true, fade: 0.12 });
    } else {
      seat = { floor: true };
      me.play("Sit_Floor_Down", { once: true, fade: 0.12 });
    }
    mode = "sitDown";
    say();
  }
  function standUp() {
    if (mode !== "sitting") return;
    mode = "standUp";
    me.play(seat.floor ? "Sit_Floor_StandUp" : "Sit_Chair_StandUp", { once: true, fade: 0.12, speed: 1.4 });
    say();
  }
  // (tell the screen: sitting or not, a seat near or not)
  let said = "";
  function say() {
    const now = mode + "|" + (near ? near.a : "") + "|" + (useNear ? useNear.a + useNear.ref : "");
    if (now === said) return;
    said = now;
    const use = mode === "riding" ? { verb: "getout", riding: ride.kind } : mode === "move" ? useNear : null;
    if (o.onNear) o.onNear({ sitting: mode !== "move", riding: mode === "riding" ? ride.kind : null, seat: near ? near.a : null, use });
  }

  // ----- Riding (phase 9): a boat on the sea, a go-kart on land -----
  function getIn(use) {
    if (!use || !use.e || mode !== "move" || !onGround || paused) return false;
    const e = use.e;
    ride = { e, kind: use.vehicle, from: { x: e.x, z: e.z }, boardedAt: at.clone() };
    mode = "riding";
    face = e.r;
    me.play(ride.kind === "boat" ? "Sit_Floor_Idle" : "Sit_Chair_Idle", { fade: 0.2 });
    seatOn();
    say();
    return true;
  }
  function seatOn() {
    const [x, z] = shown.toScene(ride.e.x, ride.e.z);
    at.set(x, ride.e.y + (ride.kind === "boat" ? 0.12 : 0.34 - me.seatGap), z);
  }
  // (where a vehicle can go: a boat on open sea, inside the island's area; a go-kart on land, not through things)
  function canGo(x, z) {
    const b = shown.bounds;
    if (ride.kind === "boat") {
      if (b && (x < b.minI - 16 + 0.6 || z < b.minJ - 16 + 0.6 || x > b.maxI - 16 - 0.6 || z > b.maxJ - 16 - 0.6)) return false;
      for (const [dx, dz] of [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) if (shown.groundAt(x + dx, z + dz) !== null) return false;
      return true;
    }
    const y = ride.e.y;
    for (const [dx, dz] of [[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42]]) {
      const g = shown.groundAt(x + dx, z + dz);
      if (g === null || g > y + STEP + 0.01) return false;
    }
    for (const bp of shown.bumpsNear(x, z)) if (bp.e !== ride.e && bp.top > y + STEP && gap(bp, x, z) < 0.45) return false;
    return true;
  }
  function drive(dt, want) {
    const [x0, z0] = shown.toScene(ride.e.x, ride.e.z);
    if (want.d > 0.05) {
      ahead.subVectors(controls.target, camera.position).setY(0).normalize();
      side.set(-ahead.z, 0, ahead.x);
      const speed = ride.kind === "boat" ? 3.2 : 6;
      const vx = (side.x * want.x + ahead.x * want.y) * speed;
      const vz = (side.z * want.x + ahead.z * want.y) * speed;
      let [nx, nz] = [x0 + vx * dt, z0 + vz * dt];
      if (!canGo(nx, nz)) {
        if (canGo(nx, z0)) nz = z0;
        else if (canGo(x0, nz)) nx = x0;
        else [nx, nz] = [x0, z0];
      }
      face = turnTo(face, Math.atan2(vx, vz), Math.min(1, dt * 6));
      const [tx, tz] = shown.toTiles(nx, nz);
      shown.moveQuiet(ride.e, { x: tx, z: tz, r: face });
    }
    seatOn();
  }
  // Get out: onto land close by (a boat: you need to be near the shore or the dock)
  function getOut() {
    if (mode !== "riding") return false;
    const [x0, z0] = shown.toScene(ride.e.x, ride.e.z);
    let spot = null;
    for (let ring = 1; ring <= 6 && !spot; ring++)
      for (let k = 0; k < ring * 8 && !spot; k++) {
        const a = (k / (ring * 8)) * Math.PI * 2;
        const px = x0 + Math.cos(a) * (0.5 + ring * 0.35);
        const pz = z0 + Math.sin(a) * (0.5 + ring * 0.35);
        const g = shown.groundAt(px, pz);
        if (g !== null && free(px, pz, g)) spot = [px, pz, g];
      }
    if (!spot) return false;
    const e = ride.e;
    const from = ride.from;
    at.set(spot[0], spot[2], spot[1]);
    ride = null;
    mode = "move";
    onGround = true;
    me.play("Idle", { fade: 0.2 });
    if (o.onVehicle) o.onVehicle(e, from);
    say();
    return true;
  }

  // ----- Each picture -----
  const before = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const side = new THREE.Vector3();
  let stopped = false;
  let paused = false; // (talking, the Model Maker: you stand still, the keys and stick do nothing)
  let building = false; // (Build mode: you can walk about, but not jump, sit, ride or go in)
  function tick(t, dt) {
    if (stopped) return;
    dt = Math.min(dt || 0, 0.05);
    if (paused) {
      me.update(dt);
      return;
    }
    before.copy(at);
    const want = wanted();

    if (mode === "riding") {
      drive(dt, want);
    } else if (mode === "sitDown") {
      if (glide) {
        // slide onto the seat, facing out
        glide.t = Math.min(1, glide.t + dt / 0.35);
        const k = glide.t * glide.t * (3 - 2 * glide.t);
        at.x = glide.from.x + (seat.x - glide.from.x) * k;
        at.z = glide.from.z + (seat.z - glide.from.z) * k;
        at.y = glide.from.y + (seat.y - me.seatGap - glide.from.y) * k;
        face = turnTo(glide.fromFace, seat.r, k);
      }
      if (me.done(seat.floor ? "Sit_Floor_Down" : "Sit_Chair_Down")) {
        mode = "sitting";
        glide = null;
        me.play(seat.floor ? "Sit_Floor_Idle" : "Sit_Chair_Idle", { fade: 0.2 });
        say();
      }
    } else if (mode === "sitting") {
      if (want.d > 0.3) standUp();
    } else if (mode === "standUp") {
      if (me.done(seat.floor ? "Sit_Floor_StandUp" : "Sit_Chair_StandUp")) {
        if (!seat.floor) at.copy(seat.from); // (off the seat, where you were before)
        seat = null;
        mode = "move";
        me.play("Idle", { fade: 0.2 });
        say();
      }
    } else {
      // Which way: the stick's up is away from the camera
      ahead.subVectors(controls.target, camera.position).setY(0).normalize();
      side.set(-ahead.z, 0, ahead.x);
      const wading = shown.groundAt(at.x, at.z) === null; // (in shallow water: slower, rings round you)
      if (wading && want.d > 0.05 && shown.view.waterWade) shown.view.waterWade(at.x, at.z);
      const vx = (side.x * want.x + ahead.x * want.y) * SPEED.run * (wading ? 0.55 : 1);
      const vz = (side.z * want.x + ahead.z * want.y) * SPEED.run * (wading ? 0.55 : 1);
      if (want.d > 0.05) {
        // try the whole step; then just across, then just along (sliding on walls)
        const nx = at.x + vx * dt;
        const nz = at.z + vz * dt;
        const stuck = !free(at.x, at.z, at.y); // (inside something: you can always walk out)
        if (stuck ? groundOrBed(nx, nz) !== null : free(nx, nz, at.y)) at.set(nx, at.y, nz);
        else if (free(nx, at.z, at.y)) at.x = nx;
        else if (free(at.x, nz, at.y)) at.z = nz;
        face = turnTo(face, Math.atan2(vx, vz), Math.min(1, dt * 12));
      }
      // Up and down
      const floor = floorAt(at.x, at.z, at.y);
      if (onGround) {
        if (floor === null || floor < at.y - STEP) onGround = false; // (walked off something)
        else at.y += (floor - at.y) * Math.min(1, dt * 18);
      }
      if (!onGround) {
        fall -= GRAVITY * dt;
        at.y += fall * dt;
        if (floor !== null && at.y <= floor && fall <= 0) {
          at.y = floor;
          fall = 0;
          onGround = true;
          landing = 0.16;
          me.play("Jump_Land", { once: true, fade: 0.06, speed: 1.6 });
        } else if (fall < 0 && me.playing() !== "Jump_Idle") me.play("Jump_Idle", { fade: 0.15 });
      }
      // How it moves: standing, walking, running
      landing = Math.max(0, landing - dt);
      gestureLeft = want.d > 0.05 ? 0 : Math.max(0, gestureLeft - dt);
      if (onGround && gestureLeft === 0 && (landing === 0 || want.d > 0.05)) {
        const speed = want.d * SPEED.run;
        if (want.d <= 0.05) me.play("Idle");
        else if (speed < 2.4) me.play("Walking_A", { speed: Math.max(0.6, speed / SPEED.walk) });
        else me.play("Running_A", { speed: Math.max(0.8, speed / 3.8) });
      }
      // A seat close by?
      let best = null;
      let bestD = 0.75;
      for (const s of shown.seats) {
        const d = gap(s.bump, at.x, at.z);
        if (d < bestD) {
          best = s;
          bestD = d;
        }
      }
      near = best;
      // An arcade machine close by?
      useNear = null;
      for (const u of shown.usables || []) if (gap(u.bump, at.x, at.z) < 0.7) useNear = u;
      // (walking into your cottage's door: in you go)
      if (building) useNear = null;
      // (close enough: the cottage's wall stops you a little way off, more or less depending on how fast the device draws)
      if (useNear && useNear.verb === "enter" && want.d > 0.3 && gap(useNear.bump, at.x, at.z) < 0.5 && !going && o.onUse) {
        going = true;
        o.onUse(useNear);
      }
      // (home: onto the doormat: out you go)
      if (!building && shown.onDoormat && shown.onDoormat(at.x, at.z) && want.d > 0.05 && !going && o.onLeave) {
        going = true;
        o.onLeave();
      }
      // (home: into a doorway: through to that room)
      const doorTo = !building && shown.doorTo ? shown.doorTo(at.x, at.z) : null;
      if (doorTo !== null && want.d > 0.05 && !going && o.onRoom) {
        going = true;
        o.onRoom(doorTo);
      }
      say();
    }

    me.root.position.copy(at);
    me.root.rotation.y = face;
    me.update(dt);
    if (shown.youAre) shown.youAre(at.x, at.z); // (roofs: see-through when you're under one)
    // the camera comes with you
    camera.position.x += at.x - before.x;
    camera.position.y += at.y - before.y;
    camera.position.z += at.z - before.z;
    controls.target.x += at.x - before.x;
    controls.target.y += at.y - before.y;
    controls.target.z += at.z - before.z;
    // …and, walking, swings round behind you (looking where you look)
    if (followCamera && !building && !looking && want.d > 0.05 && (mode === "move" || mode === "riding") && performance.now() - lookedAt > 1200) {
      const dx = camera.position.x - controls.target.x;
      const dz = camera.position.z - controls.target.z;
      const far = Math.hypot(dx, dz);
      if (far > 0.01) {
        const now = Math.atan2(dx, dz);
        // (only when you're going away from the camera or sideways: running back
        // towards it, it stays put, or you'd spin round and round)
        let off = face + Math.PI - now;
        while (off > Math.PI) off -= Math.PI * 2;
        while (off < -Math.PI) off += Math.PI * 2;
        const how = Math.abs(off) < 1.7 ? 1 : Math.abs(off) < 2.2 ? (2.2 - Math.abs(off)) / 0.5 : 0;
        const next = turnTo(now, face + Math.PI, Math.min(1, dt * 2.2 * how));
        camera.position.x = controls.target.x + Math.sin(next) * far;
        camera.position.z = controls.target.z + Math.cos(next) * far;
      }
    }
    // (hills: the camera never goes into the ground behind you)
    if (!o.indoor) {
      const g = shown.groundAt(camera.position.x, camera.position.z);
      if (g !== null && camera.position.y < g + 0.9) camera.position.y = g + 0.9;
    }
  }
  view.onTick(tick);
  say();

  return {
    jump,
    sit,
    press(x, y) {
      pressed.x = x || 0;
      pressed.y = y || 0;
    },
    // (where you are now: for tests, and for coming back next time)
    spot: () => ({ x: round(at.x), y: round(at.y), z: round(at.z), face: round(face), mode, seat: seat ? seat.a || "floor" : null, near: near ? near.a : null }),
    avatar: () => me,
    followCamera: (on) => (followCamera = Boolean(on)),
    ride: (use) => getIn(use),
    getOut,
    riding: () => (ride ? ride.kind : null),
    // A gesture (phase 8): its move, for a moment (moving stops it)
    gesture(move) {
      if (mode !== "move" || !onGround || paused) return false;
      gestureLeft = 2;
      me.play(move, { once: true, fade: 0.1 });
      return true;
    },
    // Stand still (sitting: up you get, where you were). walkAbout (Build
    // mode): you can still walk about, but not jump, sit, ride or go in
    pause(on, walkAbout) {
      paused = Boolean(on) && !walkAbout;
      building = Boolean(on) && Boolean(walkAbout);
      if (!on) return;
      keys.clear();
      pressed.x = pressed.y = 0;
      // (riding: out you get, onto land; if there's none near, back where you got in)
      if (mode === "riding" && !getOut()) {
        const r = ride;
        at.copy(r.boardedAt);
        ride = null;
        mode = "move";
        if (o.onVehicle) o.onVehicle(r.e, r.from);
      }
      if (mode !== "move") {
        if (seat && seat.from) at.copy(seat.from);
        mode = "move";
        seat = null;
        glide = null;
      }
      fall = 0;
      onGround = true;
      at.y = floorAt(at.x, at.z, 9) || at.y;
      me.root.position.copy(at);
      me.play("Idle", { fade: 0.2 });
      say();
    },
    // The camera back to you (after Build mode, or going somewhere on the map)
    follow() {
      const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
      if (offset.length() > 14) offset.setLength(9);
      controls.target.set(at.x, at.y + 0.8, at.z);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    },
    // Go to the nearest spot you can stand on (the map's "Go here")
    // (rings: how far to look for a spot, half a tile each; travelling far: further, there may be water)
    goNear(x, z, rings) {
      if (mode !== "move") return false;
      for (let ring = 0; ring <= (rings || 6); ring++)
        for (let k = 0; k < Math.max(1, ring * 8); k++) {
          const a = (k / Math.max(1, ring * 8)) * Math.PI * 2;
          const px = x + Math.cos(a) * ring * 0.5;
          const pz = z + Math.sin(a) * ring * 0.5;
          const g = shown.groundAt(px, pz);
          if (g !== null && free(px, pz, g) && this.goTo(px, pz)) {
            this.follow();
            return true;
          }
        }
      return false;
    },
    tick, // (for tests: time goes on by hand, tick(0, 0.05) is a twentieth of a second)
    free: (x, z) => free(x, z, at.y),
    // (for tests: stand somewhere else, if you could stand there; the camera comes too)
    goTo(x, z, f) {
      const ground = shown.groundAt(x, z);
      // (not into the sea or a thing: any ground, however high; a hill top too)
      if (mode !== "move" || ground === null || !free(x, z, ground + 9)) return false;
      const y = floorAt(x, z, 0);
      camera.position.add(new THREE.Vector3(x - at.x, y - at.y, z - at.z));
      controls.target.add(new THREE.Vector3(x - at.x, y - at.y, z - at.z));
      at.set(x, y, z);
      if (Number.isFinite(f)) face = f;
      return true;
    },
    // Your look changed: a new avatar in the same place
    swap(avatar) {
      me.stop();
      me = avatar;
      view.scene.add(me.root);
      me.root.position.copy(at);
      me.root.rotation.y = face;
      if (mode !== "move") {
        if (seat && seat.from) at.copy(seat.from);
        mode = "move";
        seat = null;
        glide = null;
        say();
      }
    },
    stop() {
      stopped = true;
      controls.removeEventListener("start", lookStart);
      controls.removeEventListener("end", lookEnd);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      for (const [name, fn] of stickParts) o.stick.removeEventListener(name, fn);
      if (o.jump) o.jump.removeEventListener("click", onJump);
      if (o.sit) o.sit.removeEventListener("click", onSit);
      me.stop();
    },
  };
}

const round = (v) => Math.round(v * 100) / 100;
// Turn from one way to another, the short way round (k: 0 … 1)
function turnTo(from, to, k) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return from + d * k;
}
