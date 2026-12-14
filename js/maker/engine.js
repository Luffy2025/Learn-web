// Sunrise Maker: the engine (the player that runs a game)
//
// It runs inside its own locked-down frame (a sandboxed iframe made by
// maker.js, with no access to Sunrise's page, accounts, storage or the
// server). Sunrise hands it the game as data, never as code:
//   { t: "load", game: { bg: [colour, colour], things: [...], pictures: {...} } }
// and it runs the blocks: 60 steps a second, with gravity, solid things,
// touching, points and lives, speech bubbles, sounds, and "You win!" or
// "Game over". It tells Sunrise only small things ({ t: "end", win }).
//
// Nothing here uses anything from the rest of Sunrise: this file is all
// the frame has.

(function () {
  "use strict";
  const W = 960;
  const H = 540;
  const STEP = 1000 / 60;
  const GRAVITY = 0.8;
  const MOST_FALL = 18;
  const MOST_OPS = 2000; // blocks one script can do in one step (so nothing can freeze the page)

  const canvas = document.getElementById("stage");
  const pen = canvas.getContext("2d");
  const pads = document.getElementById("pads");
  const endBox = document.getElementById("end");
  const endWords = document.getElementById("endWords");
  const again = document.getElementById("again");

  let game = null; // what Sunrise sent
  let things = []; // the things now (copies, changed while playing)
  let threads = [];
  let boxes = {}; // points, lives
  let usesBoxes = {};
  let ticks = 0; // steps since the start
  let ended = null; // null, "win" or "lose"
  let paused = false;
  let lastTime = 0;
  let spare = 0;
  const held = {}; // keys held now
  const firedTimers = new Set();
  const reached = {};

  // ----- Talking to Sunrise -----
  const tell = (message) => parent.postMessage(message, "*");
  window.addEventListener("message", function (event) {
    if (event.source !== parent) return;
    const m = event.data || {};
    if (m.t === "load") load(m.game);
    else if (m.t === "restart") start();
    else if (m.t === "pause") paused = Boolean(m.on);
    else if (m.t === "key") keyChange(String(m.key || ""), Boolean(m.down));
    else if (m.t === "tap") tapAt(Number(m.x), Number(m.y));
    else if (m.t === "state") tell({ t: "state", id: m.id, state: snapshot() });
  });

  // ----- Loading -----
  const pictures = {};
  function load(raw) {
    if (!raw || !Array.isArray(raw.things)) return;
    game = raw;
    const waits = [];
    for (const [id, src] of Object.entries(raw.pictures || {})) {
      if (typeof src !== "string" || !src.startsWith("data:image/")) continue;
      const img = new Image();
      waits.push(new Promise((done) => ((img.onload = done), (img.onerror = done))));
      img.src = src;
      pictures[id] = img;
    }
    // Which keys does it use? (on-screen buttons for phones)
    const keys = new Set();
    usesBoxes = {};
    const look = function (list) {
      for (const b of list || []) {
        if (b.type === "key" || b.type === "held") keys.add(b.f.key);
        if (b.f && b.f.box) usesBoxes[b.f.box] = true;
        if (b.cond) look([b.cond]);
        look(b.body);
        look(b.body2);
      }
    };
    for (const t of raw.things) for (const s of t.stacks || []) look(s.blocks);
    showPads([...keys]);
    Promise.all(waits).then(start);
  }

  function start() {
    if (!game) return;
    threads = [];
    things = game.things.map((t, i) => ({
      id: t.id,
      name: t.name,
      pic: t.pic,
      x: t.x,
      y: t.y,
      w: t.w,
      h: t.h,
      size: 100,
      angle: 0,
      shown: true,
      gone: false,
      solid: Boolean(t.solid),
      falls: Boolean(t.falls) || hasBlock(t.stacks, "jump"), // (a thing that jumps falls back down)
      stay: t.stay !== false,
      vy: 0,
      onGround: false,
      say: "",
      sayUntil: 0,
      touching: {},
      stacks: t.stacks || [],
      order: i,
    }));
    boxes = { points: 0, lives: 3 };
    for (const k of Object.keys(reached)) delete reached[k];
    firedTimers.clear();
    ticks = 0;
    ended = null;
    paused = false;
    endBox.hidden = true;
    for (const t of things) fire(t, (b) => b.type === "start");
    lastTime = performance.now();
    spare = 0;
    tell({ t: "started" });
  }
  function hasBlock(stacks, type) {
    let found = false;
    const look = function (list) {
      for (const b of list || []) {
        if (b.type === type) found = true;
        look(b.body);
        look(b.body2);
      }
    };
    for (const s of stacks || []) look(s.blocks);
    return found;
  }

  // ----- Running blocks -----
  // A script runs as a "thread" that can pause (wait, glide, say for…)
  function fire(thing, test) {
    if (ended || thing.gone) return;
    for (const s of thing.stacks) {
      const hat = s.blocks[0];
      if (!hat || !test(hat)) continue;
      // (already running from last time: let it finish)
      if (threads.some((th) => th.stack === s && th.thing === thing && !th.done)) continue;
      const th = { thing, stack: s, ops: 0, done: false, until: 0 };
      th.run = runList(s.blocks.slice(1), th);
      threads.push(th);
    }
  }
  function* runList(list, th) {
    for (const b of list) {
      if (th.done || ended) return;
      th.ops++;
      if (th.ops > MOST_OPS) {
        th.ops = 0;
        yield 1;
      }
      yield* runBlock(b, th);
    }
  }
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  function* waitSteps(n, th) {
    th.until = ticks + Math.max(1, Math.round(n));
    yield 1;
  }
  function* runBlock(b, th) {
    const t = th.thing;
    const f = b.f || {};
    switch (b.type) {
      case "move": {
        const n = num(f.n, 10);
        if (f.dir === "left") t.x -= n;
        else if (f.dir === "up") t.y -= n;
        else if (f.dir === "down") t.y += n;
        else t.x += n;
        settle(t);
        break;
      }
      case "jump":
        t.falls = true;
        t.vy = -Math.abs(num(f.n, 12));
        t.onGround = false;
        sound("jump");
        break;
      case "goto":
        t.x = num(f.x, t.x);
        t.y = num(f.y, t.y);
        t.vy = 0;
        settle(t);
        break;
      case "glide": {
        const steps = Math.max(1, Math.round(num(f.s, 1) * 60));
        const x0 = t.x;
        const y0 = t.y;
        const x1 = num(f.x, t.x);
        const y1 = num(f.y, t.y);
        for (let i = 1; i <= steps; i++) {
          if (th.done || ended || t.gone) return;
          t.x = x0 + ((x1 - x0) * i) / steps;
          t.y = y0 + ((y1 - y0) * i) / steps;
          yield* waitSteps(1, th);
        }
        break;
      }
      case "turn":
        t.angle = (t.angle + num(f.n, 15)) % 360;
        break;
      case "show":
        t.shown = true;
        break;
      case "hide":
        t.shown = false;
        break;
      case "say": {
        const steps = Math.round(num(f.s, 2) * 60);
        t.say = String(f.text || "").slice(0, 60);
        t.sayUntil = ticks + steps;
        if (steps > 0) yield* waitSteps(steps, th);
        if (t.sayUntil <= ticks) t.say = "";
        break;
      }
      case "grow":
        t.size = Math.max(5, Math.min(1000, t.size + num(f.n, 10)));
        break;
      case "sound":
        sound(String(f.name || "pop"));
        break;
      case "add":
        changeBox(f.box, (boxes[f.box] || 0) + num(f.n, 1));
        break;
      case "set":
        changeBox(f.box, num(f.n, 0));
        break;
      case "wait":
        yield* waitSteps(num(f.s, 1) * 60, th);
        break;
      case "if":
        if (check(b.cond, t)) yield* runList(b.body || [], th);
        break;
      case "ifelse":
        if (check(b.cond, t)) yield* runList(b.body || [], th);
        else yield* runList(b.body2 || [], th);
        break;
      case "repeat": {
        const n = Math.max(0, Math.min(10000, Math.round(num(f.n, 10))));
        for (let i = 0; i < n; i++) {
          if (th.done || ended) return;
          yield* runList(b.body || [], th);
          yield* waitSteps(1, th); // (one go each step, like a film)
        }
        break;
      }
      case "forever":
        while (!th.done && !ended && !t.gone) {
          yield* runList(b.body || [], th);
          yield* waitSteps(1, th);
        }
        break;
      case "remove":
        t.gone = true;
        t.shown = false;
        for (const other of threads) if (other.thing === t) other.done = true;
        th.done = true;
        break;
      case "win":
        finish("win");
        break;
      case "lose":
        finish("lose");
        break;
      case "restart":
        th.done = true;
        setTimeout(start, 0);
        break;
    }
  }
  function changeBox(name, value) {
    if (name !== "points" && name !== "lives") return;
    boxes[name] = Math.max(-999999, Math.min(999999, value));
  }
  function check(cond, t) {
    if (!cond) return false;
    const f = cond.f || {};
    if (cond.type === "touching") return touching(t, f.what);
    if (cond.type === "held") return Boolean(held[f.key]);
    if (cond.type === "compare") {
      const a = boxes[f.box] || 0;
      const n = num(f.n, 0);
      return f.op === "<" ? a < n : f.op === "=" ? a === n : a > n;
    }
    return false;
  }

  // ----- Where things are -----
  function box(t, grow) {
    const k = t.size / 100;
    const g = grow || 0;
    return { l: t.x - (t.w * k) / 2 - g, r: t.x + (t.w * k) / 2 + g, t: t.y - (t.h * k) / 2 - g, b: t.y + (t.h * k) / 2 + g };
  }
  const overlap = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
  function live(t) {
    return !t.gone && t.shown;
  }
  // Touching (with a little room, so standing on the ground counts)
  function touching(t, what) {
    if (!live(t)) return false;
    const me = box(t, 2);
    if (what === "edge") return me.l <= 0 || me.r >= W || me.t <= 0 || me.b >= H;
    for (const o of things) {
      if (o === t || !live(o)) continue;
      if (what !== "anything" && o.id !== what) continue;
      if (overlap(me, box(o))) return true;
    }
    return false;
  }
  // Out of solid things, and on the stage
  function settle(t) {
    if (t.solid || t.gone) return;
    for (const o of things) {
      if (o === t || !o.solid || !live(o)) continue;
      const a = box(t);
      const s = box(o);
      if (!overlap(a, s)) continue;
      // (the smallest way out)
      const up = a.b - s.t;
      const down = s.b - a.t;
      const left = a.r - s.l;
      const right = s.r - a.l;
      const least = Math.min(up, down, left, right);
      if (least === up) {
        t.y -= up;
        if (t.vy >= 0) {
          t.vy = 0;
          t.onGround = true;
        }
      } else if (least === down) {
        t.y += down;
        if (t.vy < 0) t.vy = 0;
      } else if (least === left) t.x -= left;
      else t.x += right;
    }
    if (t.stay) {
      const k = t.size / 100;
      const hw = (t.w * k) / 2;
      const hh = (t.h * k) / 2;
      t.x = Math.max(hw, Math.min(W - hw, t.x));
      if (t.y + hh > H) {
        t.y = H - hh;
        if (t.vy > 0) t.vy = 0;
        t.onGround = true;
      }
      t.y = Math.max(hh, t.y);
    }
  }

  // ----- One step (1/60 of a second) -----
  function step() {
    ticks++;
    // Keys held down: "when … is pressed" happens again every 3 steps after a short wait
    for (const [key, at] of Object.entries(held)) {
      if (!at) continue;
      const since = ticks - at;
      if (since >= 15 && since % 3 === 0) for (const t of things) fire(t, (b) => b.type === "key" && b.f.key === key && b.f.how !== "up");
    }
    // Timers, and points or lives reaching a number
    for (const t of things)
      for (const s of t.stacks) {
        const hat = s.blocks[0];
        if (!hat) continue;
        if (hat.type === "timer" && !firedTimers.has(hat.id) && ticks >= num(hat.f.s, 3) * 60) {
          firedTimers.add(hat.id);
          fire(t, (b) => b === hat);
        } else if (hat.type === "reach") {
          const now = (boxes[hat.f.box] || 0) >= num(hat.f.n, 10);
          if (now && !reached[hat.id]) fire(t, (b) => b === hat);
          reached[hat.id] = now;
        }
      }
    // The scripts
    for (const th of threads) {
      if (th.done || th.until > ticks) continue;
      th.ops = 0;
      try {
        if (th.run.next().done) th.done = true;
      } catch (problem) {
        th.done = true; // (a script with a problem just stops)
      }
      if (ended) break;
    }
    threads = threads.filter((th) => !th.done);
    // Falling
    for (const t of things) {
      if (t.gone || t.solid) continue;
      if (t.falls) {
        t.onGround = false;
        t.vy = Math.min(MOST_FALL, t.vy + GRAVITY);
        t.y += t.vy;
      }
      settle(t);
    }
    // Touching: "when this touches …" happens when it starts touching
    for (const t of things) {
      for (const s of t.stacks) {
        const hat = s.blocks[0];
        if (!hat || hat.type !== "touch") continue;
        const now = touching(t, hat.f.what);
        if (now && !t.touching[hat.id]) fire(t, (b) => b === hat);
        t.touching[hat.id] = now;
      }
    }
    for (const t of things) if (t.say && t.sayUntil <= ticks && t.sayUntil > 0) t.say = "";
  }
  function finish(how) {
    if (ended) return;
    ended = how;
    for (const th of threads) th.done = true;
    sound(how === "win" ? "win" : "lose");
    endWords.textContent = how === "win" ? "You win!" : "Game over";
    endBox.className = how === "win" ? "win" : "lose";
    endBox.hidden = false;
    tell({ t: "end", win: how === "win" });
  }
  again.addEventListener("click", start);

  // ----- Drawing -----
  // (a rounded box: older browsers haven't got roundRect)
  function rounded(x, y, w, h, r) {
    if (pen.roundRect) return pen.roundRect(x, y, w, h, r);
    pen.rect(x, y, w, h);
  }
  function draw() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
    }
    const k = canvas.width / W;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    const bg = (game && game.bg) || ["#a5d8ff", "#e7f5ff"];
    const g = pen.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, bg[0]);
    g.addColorStop(1, bg[1]);
    pen.fillStyle = g;
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.setTransform(k, 0, 0, k, 0, 0);
    for (const t of things) {
      if (!live(t)) continue;
      const img = pictures[t.pic];
      if (!img || !img.complete) continue;
      const s = t.size / 100;
      pen.save();
      pen.translate(t.x, t.y);
      if (t.angle) pen.rotate((t.angle * Math.PI) / 180);
      pen.drawImage(img, (-t.w * s) / 2, (-t.h * s) / 2, t.w * s, t.h * s);
      pen.restore();
    }
    // Speech bubbles
    pen.font = "bold 20px system-ui, sans-serif";
    pen.textBaseline = "middle";
    for (const t of things) {
      if (!live(t) || !t.say) continue;
      const b = box(t);
      const width = Math.min(360, pen.measureText(t.say).width + 28);
      const x = Math.max(4, Math.min(W - width - 4, t.x - width / 2));
      const y = Math.max(4, b.t - 52);
      pen.fillStyle = "white";
      pen.strokeStyle = "#343a40";
      pen.lineWidth = 2;
      pen.beginPath();
      rounded(x, y, width, 40, 14);
      pen.fill();
      pen.stroke();
      pen.fillStyle = "#212529";
      pen.fillText(t.say, x + 14, y + 20, width - 28);
    }
    // Points and lives
    const shown = [];
    if (usesBoxes.points) shown.push("★ " + boxes.points);
    if (usesBoxes.lives) shown.push("♥ " + boxes.lives);
    if (shown.length) {
      pen.font = "bold 26px system-ui, sans-serif";
      const words = shown.join("    ");
      const width = pen.measureText(words).width + 28;
      pen.fillStyle = "rgba(0, 0, 0, 0.45)";
      pen.beginPath();
      rounded(10, 10, width, 44, 14);
      pen.fill();
      pen.fillStyle = "white";
      pen.fillText(words, 24, 33);
    }
    if (paused && !ended) {
      pen.fillStyle = "rgba(0, 0, 0, 0.35)";
      pen.fillRect(0, 0, W, H);
      pen.fillStyle = "white";
      pen.font = "bold 44px system-ui, sans-serif";
      pen.textAlign = "center";
      pen.fillText("Paused", W / 2, H / 2);
      pen.textAlign = "left";
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!game) return;
    spare += Math.min(250, now - lastTime);
    lastTime = now;
    if (paused || ended) spare = 0;
    while (spare >= STEP) {
      spare -= STEP;
      step();
    }
    draw();
  }
  requestAnimationFrame(frame);

  // ----- Keys, taps and the phone buttons -----
  const keyNames = { " ": "space", Spacebar: "space", ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down", Enter: "enter", w: "w", a: "a", s: "s", d: "d", W: "w", A: "a", S: "s", D: "d" };
  function keyChange(key, down) {
    if (!/^(space|left|right|up|down|enter|w|a|s|d)$/.test(key) || !game || paused) return;
    if (down) {
      if (held[key]) return; // (the device repeating it: the engine does its own)
      held[key] = ticks || 1;
      for (const t of things) fire(t, (b) => b.type === "key" && b.f.key === key && b.f.how !== "up");
    } else {
      if (!held[key]) return;
      held[key] = 0;
      for (const t of things) fire(t, (b) => b.type === "key" && b.f.key === key && b.f.how === "up");
    }
  }
  window.addEventListener("keydown", function (event) {
    if (event.key === "Escape") return tell({ t: "escape" });
    const key = keyNames[event.key];
    if (!key) return;
    event.preventDefault();
    unlockSound();
    keyChange(key, true);
  });
  window.addEventListener("keyup", function (event) {
    const key = keyNames[event.key];
    if (key) keyChange(key, false);
  });
  window.addEventListener("blur", function () {
    for (const key of Object.keys(held)) keyChange(key, false);
  });
  function tapAt(x, y) {
    if (!game || ended || paused) return;
    for (let i = things.length - 1; i >= 0; i--) {
      const t = things[i];
      if (!live(t)) continue;
      const b = box(t);
      if (x >= b.l && x <= b.r && y >= b.t && y <= b.b) {
        fire(t, (h) => h.type === "tapped");
        return;
      }
    }
  }
  canvas.addEventListener("pointerdown", function (event) {
    unlockSound();
    const r = canvas.getBoundingClientRect();
    tapAt(((event.clientX - r.left) / r.width) * W, ((event.clientY - r.top) / r.height) * H);
  });
  const padWords = { left: "◀", right: "▶", up: "▲", down: "▼", space: "Jump", enter: "OK", w: "W", a: "A", s: "S", d: "D" };
  function showPads(keys) {
    pads.textContent = "";
    for (const key of ["left", "right", "up", "down", "w", "a", "s", "d", "enter", "space"]) {
      if (!keys.includes(key)) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = padWords[key];
      b.className = "pad pad-" + key;
      b.setAttribute("aria-label", key === "space" ? "Space" : key);
      const press = function (event) {
        event.preventDefault();
        unlockSound();
        keyChange(key, true);
      };
      const lift = function (event) {
        event.preventDefault();
        keyChange(key, false);
      };
      b.addEventListener("pointerdown", press);
      b.addEventListener("pointerup", lift);
      b.addEventListener("pointercancel", lift);
      b.addEventListener("pointerleave", lift);
      pads.appendChild(b);
    }
  }

  // ----- Sounds (made here, so there's nothing to download or license) -----
  let audio = null;
  function unlockSound() {
    if (audio || !(window.AudioContext || window.webkitAudioContext)) return;
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    } catch (problem) {
      audio = null;
    }
  }
  const tunes = {
    boing: [["sine", 300, 650, 0.25]],
    coin: [["square", 988, 988, 0.08], ["square", 1319, 1319, 0.2, 0.08]],
    jump: [["sine", 380, 900, 0.16]],
    hit: [["sawtooth", 180, 60, 0.18]],
    pop: [["sine", 900, 500, 0.08]],
    win: [["triangle", 523, 523, 0.12], ["triangle", 659, 659, 0.12, 0.12], ["triangle", 784, 784, 0.12, 0.24], ["triangle", 1047, 1047, 0.3, 0.36]],
    lose: [["triangle", 392, 392, 0.18], ["triangle", 330, 330, 0.18, 0.18], ["triangle", 262, 196, 0.4, 0.36]],
    laser: [["sawtooth", 1400, 200, 0.2]],
    door: [["square", 140, 90, 0.3]],
    step: [["triangle", 120, 90, 0.06]],
  };
  function sound(name) {
    if (!audio || !tunes[name]) return;
    const now = audio.currentTime;
    for (const [type, from, to, long, after] of tunes[name]) {
      const o = audio.createOscillator();
      const v = audio.createGain();
      const at = now + (after || 0);
      o.type = type;
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
      v.gain.setValueAtTime(0.0001, at);
      v.gain.exponentialRampToValueAtTime(0.15, at + 0.01);
      v.gain.exponentialRampToValueAtTime(0.0001, at + long);
      o.connect(v).connect(audio.destination);
      o.start(at);
      o.stop(at + long + 0.02);
    }
  }

  // ----- For the tests: where everything is -----
  function snapshot() {
    return {
      ticks,
      ended,
      paused,
      boxes: Object.assign({}, boxes),
      things: things.map((t) => ({ id: t.id, x: Math.round(t.x * 10) / 10, y: Math.round(t.y * 10) / 10, shown: t.shown, gone: t.gone, size: t.size, angle: t.angle, say: t.say, onGround: t.onGround })),
    };
  }
  tell({ t: "ready" });
})();
