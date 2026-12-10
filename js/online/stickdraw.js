// Stick Brawl: draw on the arena to get things (stickman.js is the game).
//
//   A straight line   → a sword in your hand (your drawing): punches
//                       reach further and hit harder, for 12 seconds
//   A zigzag          → lightning: punch to zap forward (once)
//   A circle          → a bomb: punch to throw it (once)
//   A box, in the sky → a block falls from there: it hurts whoever it
//                       lands on, then it's a platform for a while
//
// Draw with the mouse (or a finger) on the arena. You need a full ink
// bar to draw (it fills up again in a few seconds), so it stays fair.
// Each device only works out what happens to its own stick person (and
// to Sunrise's in practice), like punches.

const stickInkTime = 5 * 60; // steps for the ink to fill up (5 seconds)
const stickSwordTime = 12 * 60; // how long a sword lasts (12 seconds)
const stickBlockLife = 8 * 60; // how long a landed block stays (8 seconds)
const stickThingWords = {
  sword: "a sword! Punch (J) to swing it",
  zap: "lightning! Punch (J) to zap",
  bomb: "a bomb! Punch (J) to throw it",
};

// ----- Working out what you drew -----
function strokeFacts(points) {
  let length = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    if (i) length += Math.hypot(x - points[i - 1][0], y - points[i - 1][1]);
  }
  const first = points[0];
  const last = points[points.length - 1];
  return { length, minX, minY, maxX, maxY, w: maxX - minX, h: maxY - minY, ends: Math.hypot(last[0] - first[0], last[1] - first[1]) };
}
// The same drawing with evenly spaced points (so speed doesn't matter)
function evenStrokePoints(points, gap) {
  const out = [points[0]];
  let left = gap;
  for (let i = 1; i < points.length; i++) {
    let [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    let d = Math.hypot(bx - ax, by - ay);
    while (d >= left && d > 0) {
      const t = left / d;
      ax += (bx - ax) * t;
      ay += (by - ay) * t;
      out.push([ax, ay]);
      d = Math.hypot(bx - ax, by - ay);
      left = gap;
    }
    left -= d;
  }
  return out;
}
// "line", "zigzag", "circle", "box", or "" (couldn't tell)
function whatWasDrawn(points) {
  if (points.length < 2) return "";
  const f = strokeFacts(points);
  const size = Math.max(f.w, f.h);
  if (f.length < 40 || size < 30) return "";
  const closed = f.ends < Math.max(30, size * 0.3) && f.length > size * 2.2;
  if (closed) {
    // A box has corners (3 or more sharp turns, even rounded ones drawn by
    // hand); a circle curves smoothly all the way round
    const corners = sharpTurns(points, Math.max(5, f.length / 48), 1.02, true);
    if (corners >= 3) return "box";
    // How much of its box the shape fills: a circle about 0.79, a box about
    // 1. (The tightest box at any angle, so a tilted square still fills it)
    let area = 0;
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      area += x1 * y2 - x2 * y1;
    }
    let tightest = Infinity;
    for (let angle = 0; angle < 90; angle += 5) {
      const c = Math.cos((angle * Math.PI) / 180);
      const sn = Math.sin((angle * Math.PI) / 180);
      let lowX = Infinity;
      let lowY = Infinity;
      let highX = -Infinity;
      let highY = -Infinity;
      for (const [x, y] of points) {
        const rx = x * c - y * sn;
        const ry = x * sn + y * c;
        lowX = Math.min(lowX, rx);
        highX = Math.max(highX, rx);
        lowY = Math.min(lowY, ry);
        highY = Math.max(highY, ry);
      }
      tightest = Math.min(tightest, (highX - lowX) * (highY - lowY));
    }
    const fill = Math.abs(area) / 2 / Math.max(1, tightest);
    if (fill > 0.86) return "box";
    if (fill > 0.45) return "circle";
    return "";
  }
  if (f.ends / f.length > 0.88) return "line";
  // A zigzag has 2 or more sharp turns (more than about 65°)
  if (sharpTurns(points, 10, 1.13, false) >= 2) return "zigzag";
  return "";
}
// How many sharp turns a stroke makes (each corner counts once). Measured
// between points a little apart, so a wobble isn't a corner. gap: the
// spacing of the points; limit: how sharp (in radians); round: the stroke
// is a closed shape (the end joins the start)
function sharpTurns(points, gap, limit, round) {
  const even = evenStrokePoints(points, gap);
  const n = even.length;
  const k = 2;
  if (n < k * 2 + 1) return 0;
  const at = (i) => even[round ? (i + n) % n : i];
  const corners = [];
  for (let i = round ? 0 : k; round ? i < n : i + k < n; i++) {
    const p = at(i - k);
    const c = at(i);
    const q = at(i + k);
    const a = Math.atan2(c[1] - p[1], c[0] - p[0]);
    const b = Math.atan2(q[1] - c[1], q[0] - c[0]);
    let turn = Math.abs(b - a);
    if (turn > Math.PI) turn = Math.PI * 2 - turn;
    if (turn > limit) corners.push({ i, turn });
  }
  // Sharp points close together belong to the same corner
  let count = 0;
  let last = -100;
  for (const c of corners) {
    if (c.i - last > k) {
      count++;
      last = c.i;
    }
  }
  // (round: a corner where the stroke starts and ends was counted twice)
  if (round && count > 1 && corners.length && corners[0].i <= k && corners[corners.length - 1].i >= n - 1 - k) count--;
  return count;
}

// ----- Drawing on the arena -----
function stickArenaPoint(s, event) {
  const r = s.canvas.getBoundingClientRect();
  return [Math.round(((event.clientX - r.left) / r.width) * stickW), Math.round(((event.clientY - r.top) / r.height) * stickH)];
}
function listenStickDrawing(s) {
  const canvas = s.canvas;
  canvas.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || !s.game || s.frozen || s.over || !s.me || s.me.lives <= 0) return;
    event.preventDefault();
    if (s.ink < 1) {
      s.inkShake = 20; // (the ink bar wobbles: not yet)
      return;
    }
    s.drawing = { points: [stickArenaPoint(s, event)], id: event.pointerId };
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (problem) {
      // (fine)
    }
  });
  canvas.addEventListener("pointermove", function (event) {
    if (!s.drawing || event.pointerId !== s.drawing.id) return;
    const p = stickArenaPoint(s, event);
    const last = s.drawing.points[s.drawing.points.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 3 && s.drawing.points.length < 400) s.drawing.points.push(p);
  });
  const finish = function (event) {
    if (!s.drawing || event.pointerId !== s.drawing.id) return;
    const points = s.drawing.points;
    s.drawing = null;
    if (stick === s) useDrawing(s, points);
  };
  canvas.addEventListener("pointerup", finish);
  canvas.addEventListener("pointercancel", function () {
    s.drawing = null;
  });
}

// You drew something: what you get
function useDrawing(s, points) {
  const me = s.me;
  if (!me || me.lives <= 0 || s.over || s.frozen) return;
  const kind = whatWasDrawn(points);
  if (!kind) {
    stickNote(s, "Couldn't tell what that was. Try a line, a zigzag, a circle, or a box in the sky.");
    return;
  }
  if (kind === "box") {
    const f = strokeFacts(points);
    const island = Math.min(...s.stage.platforms.filter((p) => p.thick).map((p) => p.y));
    if (f.maxY > island - 30) {
      stickNote(s, "Draw blocks up in the sky (above the island), and they fall down.");
      return;
    }
    s.ink = 0;
    const block = {
      id: me.id + "-" + ++s.thingCount,
      by: me.id,
      x: Math.round(Math.max(0, Math.min(stickW - 40, f.minX))),
      y: Math.round(f.minY),
      w: Math.round(Math.max(40, Math.min(150, f.w))),
      h: Math.round(Math.max(24, Math.min(90, f.h))),
    };
    addStickBlock(s, block);
    stickSend(s, { t: "block", ...block });
    return;
  }
  // A weapon: your drawing, made small, is what you hold
  const weapon = { line: "sword", zigzag: "zap", circle: "bomb" }[kind];
  s.ink = 0;
  armFighter(me, weapon, shrinkDrawing(points));
  stickSend(s, { t: "arm", by: me.id, w: weapon, pts: me.weaponPts });
  stickNote(s, "You drew " + stickThingWords[weapon]);
}
// Your drawing, fitted into a box 1 wide (at most 24 points), to hold
function shrinkDrawing(points) {
  const f = strokeFacts(points);
  const size = Math.max(1, f.w, f.h);
  const even = evenStrokePoints(points, Math.max(4, f.length / 24));
  return even.slice(0, 24).map(([x, y]) => [+((x - f.minX) / size).toFixed(2), +((y - f.minY) / size).toFixed(2)]);
}
function armFighter(f, weapon, pts) {
  f.weapon = weapon;
  f.weaponPts = Array.isArray(pts) ? pts : null;
  f.weaponUntil = weapon === "sword" && stick ? stick.steps + stickSwordTime : 0;
}
function stickNote(s, words) {
  s.note = { words, until: s.steps + 180 };
}

// ----- Using a weapon (punch with one in your hand) -----
// moveFighter calls this when you punch. true = it was used
function useStickWeapon(s, f) {
  if (!f.weapon || f.weapon === "sword") return false;
  const hand = { x: f.x + f.face * 18, y: f.y - 52 };
  if (f.weapon === "bomb") {
    const bomb = { id: f.id + "-" + ++s.thingCount, by: f.id, x: Math.round(hand.x), y: Math.round(hand.y), vx: f.face * 8.5 + f.vx * 0.5, vy: -4 };
    addStickBomb(s, bomb);
    if (f === s.me) stickSend(s, { t: "bomb", ...bomb });
  } else if (f.weapon === "zap") {
    const zap = { by: f.id, x: Math.round(hand.x), y: Math.round(hand.y), dir: f.face };
    addStickZap(s, zap);
    if (f === s.me) stickSend(s, { t: "zap", ...zap });
  }
  f.weapon = null;
  f.weaponPts = null;
  f.rest = 14;
  return true;
}

// ----- Things in the arena -----
function addStickBlock(s, b) {
  if (s.blocks.some((x) => x.id === b.id)) return;
  s.blocks.push({ ...b, vy: 0, landed: false, life: stickBlockLife, hit: new Set() });
}
function addStickBomb(s, b) {
  if (s.bombs.some((x) => x.id === b.id)) return;
  s.bombs.push({ ...b, t: 0 });
}
function addStickZap(s, z) {
  // The bolt: zigzag points from the hand, 420 game pixels forward
  const points = [[z.x, z.y]];
  for (let i = 1; i <= 10; i++) points.push([z.x + z.dir * i * 42, z.y + (i === 10 ? 0 : (i % 2 ? -1 : 1) * (8 + ((i * 37) % 11)))]);
  s.zaps.push({ ...z, points, t: 0 });
  // Who it touches (only yours, and Sunrise's in practice: the others check their own)
  for (const f of stickMine(s)) {
    if (f.id === z.by || f.lives <= 0 || f.safe > 0) continue;
    const ahead = (f.x - z.x) * z.dir;
    if (ahead > -10 && ahead < 430 && Math.abs(f.y - 35 - z.y) < 45) stickThingHit(s, f, z.by, z.dir, "zap", f.x, f.y - 40);
  }
}
// The stick people this device looks after: yours, and Sunrise's in practice
function stickMine(s) {
  const list = [];
  if (s.me) list.push(s.me);
  if (s.fighters.bot) list.push(s.fighters.bot);
  return list;
}
function stickThingHit(s, f, by, dir, move, x, y) {
  getHit(s, f, by, { dir, move });
  stickSpark(s, x, y, "#ffd43b");
}

// Each step: the ink fills, swords wear out, blocks fall, bombs fly
function tickStickThings(s) {
  if (s.ink < 1) s.ink = Math.min(1, s.ink + 1 / stickInkTime);
  if (s.inkShake > 0) s.inkShake--;
  for (const f of Object.values(s.fighters)) if (f.weapon === "sword" && f.weaponUntil && s.steps > f.weaponUntil && (f === s.me || f.id === "bot")) f.weapon = f.weaponPts = null;
  const mine = stickMine(s);
  // Blocks
  for (const b of s.blocks) {
    if (b.landed) {
      b.life--;
      continue;
    }
    const wasBottom = b.y + b.h;
    b.vy = Math.min(b.vy + 0.5, 14);
    b.y += b.vy;
    // Landing on a platform (or another block)
    for (const p of stickPlatforms(s, b)) {
      if (b.x + b.w < p.x || b.x > p.x + p.w) continue;
      if (wasBottom <= p.y + 1 && b.y + b.h >= p.y) {
        b.y = p.y - b.h;
        b.vy = 0;
        b.landed = true;
        break;
      }
    }
    // Falling on someone: it hurts (each one once)
    if (!b.landed || b.vy > 1)
      for (const f of mine) {
        if (f.lives <= 0 || f.safe > 0 || b.hit.has(f.id)) continue;
        if (f.x + 12 > b.x && f.x - 12 < b.x + b.w && f.y > b.y + b.h - 20 && f.y - 70 < b.y + b.h) {
          b.hit.add(f.id);
          stickThingHit(s, f, b.by, f.x < b.x + b.w / 2 ? -1 : 1, "block", f.x, f.y - 70);
        }
      }
  }
  s.blocks = s.blocks.filter((b) => b.life > 0 && b.y < stickH + 200);
  // Bombs
  for (const bomb of s.bombs) {
    bomb.t++;
    const wasY = bomb.y;
    bomb.vy = Math.min(bomb.vy + 0.4, 14);
    bomb.x += bomb.vx;
    bomb.y += bomb.vy;
    let boom = bomb.t > 100 || bomb.y > stickH + 100;
    for (const p of stickPlatforms(s)) if (bomb.x > p.x && bomb.x < p.x + p.w && wasY <= p.y && bomb.y >= p.y) boom = true;
    for (const f of Object.values(s.fighters))
      if (f.id !== bomb.by && f.lives > 0 && Math.abs(f.x - bomb.x) < 16 && bomb.y > f.y - 74 && bomb.y < f.y + 4) boom = true;
    if (boom && !bomb.done) {
      bomb.done = true;
      s.booms.push({ x: bomb.x, y: bomb.y, t: 0 });
      for (const f of mine) {
        if (f.lives <= 0 || f.safe > 0) continue;
        const d = Math.hypot(f.x - bomb.x, f.y - 35 - bomb.y);
        if (d < 90) stickThingHit(s, f, bomb.by, f.x < bomb.x ? -1 : 1, "bomb", f.x, f.y - 40);
      }
    }
  }
  s.bombs = s.bombs.filter((b) => !b.done);
  s.zaps = s.zaps.filter((z) => ++z.t < 14);
  s.booms = s.booms.filter((b) => ++b.t < 22);
}
// The platforms to stand on: the island's, and blocks that have landed
function stickPlatforms(s, not) {
  const list = s.stage.platforms.slice();
  for (const b of s.blocks || []) if (b.landed && b !== not) list.push({ x: b.x, y: b.y, w: b.w, thick: true, block: true });
  return list;
}

// News from the others' drawings
function onStickDrawNews(s, news) {
  const f = typeof news.by === "string" ? s.fighters[news.by] : null;
  if (!f || f === s.me) return;
  const n = (v, lo, hi) => num(v, lo, hi);
  if (news.t === "arm" && ["sword", "zap", "bomb"].includes(news.w)) {
    const pts = Array.isArray(news.pts) ? news.pts.slice(0, 24).map((p) => [n(p && p[0], 0, 1), n(p && p[1], 0, 1)]) : null;
    armFighter(f, news.w, pts);
  } else if (news.t === "block") {
    addStickBlock(s, { id: String(news.id).slice(0, 60), by: f.id, x: n(news.x, 0, stickW), y: n(news.y, -400, stickH), w: n(news.w, 40, 150), h: n(news.h, 24, 90) });
  } else if (news.t === "bomb") {
    addStickBomb(s, { id: String(news.id).slice(0, 60), by: f.id, x: n(news.x, -100, stickW + 100), y: n(news.y, -400, stickH), vx: n(news.vx, -20, 20), vy: n(news.vy, -20, 20) });
    f.weapon = f.weaponPts = null;
  } else if (news.t === "zap") {
    addStickZap(s, { by: f.id, x: n(news.x, -100, stickW + 100), y: n(news.y, -400, stickH), dir: news.dir === -1 ? -1 : 1 });
    f.weapon = f.weaponPts = null;
  }
}

// ----- Drawing them -----
function drawStickThings(s) {
  const c = s.ctx;
  // Blocks: wooden crates (soft colours, like the islands)
  for (const b of s.blocks) {
    c.globalAlpha = b.landed && b.life < 90 ? Math.max(0.2, b.life / 90) : 1;
    c.fillStyle = "#e2bf98";
    c.strokeStyle = "#a9774d";
    c.lineWidth = 3;
    roundBox(c, b.x, b.y, b.w, b.h, 5);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(b.x + 4, b.y + 4);
    c.lineTo(b.x + b.w - 4, b.y + b.h - 4);
    c.moveTo(b.x + b.w - 4, b.y + 4);
    c.lineTo(b.x + 4, b.y + b.h - 4);
    c.stroke();
    c.globalAlpha = 1;
  }
  // Bombs flying
  for (const bomb of s.bombs) drawBomb(c, bomb.x, bomb.y, 11, bomb.t);
  // Explosions
  for (const boom of s.booms) {
    const r = 20 + boom.t * 4;
    c.fillStyle = "rgba(255, 146, 43, " + (1 - boom.t / 22) * 0.75 + ")";
    c.beginPath();
    c.arc(boom.x, boom.y, r, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255, 236, 153, " + (1 - boom.t / 22) + ")";
    c.beginPath();
    c.arc(boom.x, boom.y, r * 0.55, 0, Math.PI * 2);
    c.fill();
  }
  // Lightning
  for (const z of s.zaps) {
    c.globalAlpha = 1 - z.t / 14;
    for (const [width, colour] of [
      [10, "#fff3bf"],
      [4, "#fab005"],
    ]) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.lineJoin = "round";
      c.beginPath();
      z.points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  // What you're drawing right now
  if (s.drawing && s.drawing.points.length > 1) {
    c.strokeStyle = s.me ? s.me.colour : "#26273d";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.setLineDash([2, 9]);
    c.beginPath();
    s.drawing.points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
    c.setLineDash([]);
  }
  drawStickHud(s);
}
function drawBomb(c, x, y, r, t) {
  c.fillStyle = "#26273d";
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#868e96";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x + r * 0.5, y - r * 0.8);
  c.quadraticCurveTo(x + r, y - r * 1.6, x + r * 1.3, y - r * 1.4);
  c.stroke();
  c.fillStyle = Math.floor((t || 0) / 4) % 2 ? "#ffd43b" : "#ff6b6b";
  c.beginPath();
  c.arc(x + r * 1.35, y - r * 1.45, 3, 0, Math.PI * 2);
  c.fill();
}
// What a stick person holds, in its hand (your drawing, small)
function drawHeldWeapon(c, s, f, hand) {
  if (!f.weapon || f.lives <= 0) return;
  const colour = f.colour;
  if (f.weapon === "bomb") {
    drawBomb(c, hand.x + f.face * 6, hand.y - 4, 9, s.steps);
    return;
  }
  const pts = f.weaponPts && f.weaponPts.length > 1 ? f.weaponPts : f.weapon === "sword" ? [[0, 1], [1, 0]] : [[0, 0], [0.5, 0.3], [0.2, 0.5], [0.8, 1]];
  c.save();
  c.translate(hand.x, hand.y);
  if (f.weapon === "sword") {
    // Point the drawing's far end up and forward (and swing it when punching)
    const [ax, ay] = pts[0];
    const [bx, by] = pts[pts.length - 1];
    const along = Math.atan2(by - ay, bx - ax);
    const swing = f.move === "sword" ? Math.min(1, f.moveT / 9) * 1.6 : 0;
    const aim = (f.face > 0 ? -Math.PI / 3 : (-Math.PI * 2) / 3) + f.face * swing;
    c.rotate(aim - along);
    const scale = 58 / Math.max(0.3, Math.hypot(bx - ax, by - ay));
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo((x - ax) * scale, (y - ay) * scale) : c.moveTo(0, 0)));
    // (a dark edge, a bright blade, and the player's colour down the middle)
    for (const [width, ink] of [
      [9, "#343a40"],
      [6, "#f1f3f5"],
      [2, colour],
    ]) {
      c.strokeStyle = ink;
      c.lineWidth = width;
      c.stroke();
    }
  } else {
    // Lightning: a little glowing zigzag
    c.strokeStyle = "#fab005";
    c.lineWidth = 4;
    c.shadowColor = "#ffe066";
    c.shadowBlur = 10;
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x * 26 - 13, y * 26 - 26) : c.moveTo(x * 26 - 13, y * 26 - 26)));
    c.stroke();
  }
  c.restore();
}
// The ink bar (top left), a short note, and the key hints at the start
// (the ink fills up again at the start of every round)
function drawStickHud(s) {
  const c = s.ctx;
  if (!s.me || s.me.lives <= 0) return;
  const shake = s.inkShake ? Math.sin(s.inkShake) * 3 : 0;
  c.fillStyle = "rgba(255, 255, 255, 0.85)";
  roundBox(c, 14 + shake, 14, 150, 26, 13);
  c.fill();
  c.fillStyle = s.ink >= 1 ? "#7b5cf0" : "#c3b4fb";
  roundBox(c, 18 + shake, 18, Math.max(6, 142 * s.ink), 18, 9);
  c.fill();
  c.font = "bold 12px system-ui, sans-serif";
  c.textAlign = "left";
  c.fillStyle = s.ink >= 1 ? "white" : "#4a3f7a";
  c.fillText(s.ink >= 1 ? "Ink ready: draw!" : "Ink…", 28 + shake, 31);
  if (s.note && s.steps < s.note.until) {
    c.font = "bold 15px system-ui, sans-serif";
    c.textAlign = "center";
    const w = Math.min(stickW - 40, c.measureText(s.note.words).width + 30);
    c.fillStyle = "#26273de0";
    roundBox(c, stickW / 2 - w / 2, 54, w, 30, 15);
    c.fill();
    c.fillStyle = "white";
    c.fillText(s.note.words, stickW / 2, 74);
  }
  // Hints over your stick person: at the start, and when you hold something
  const me = s.me;
  const start = s.startedAt && Date.now() - s.startedAt < 7000;
  const hint = me.weapon ? { sword: "J: swing", zap: "J: zap!", bomb: "J: throw" }[me.weapon] : start ? (touchScreen ? "Punch · Kick buttons" : "J punch · K kick") : "";
  if (hint) {
    c.font = "bold 13px system-ui, sans-serif";
    c.textAlign = "center";
    const w = c.measureText(hint).width + 18;
    const x = Math.max(w / 2 + 4, Math.min(stickW - w / 2 - 4, me.x));
    const y = Math.max(28, Math.min(stickH - 20, me.y - 140)); // (always on the screen)
    c.fillStyle = "#ffd43b";
    roundBox(c, x - w / 2, y - 16, w, 24, 12);
    c.fill();
    c.beginPath();
    c.moveTo(x - 6, y + 8);
    c.lineTo(x + 6, y + 8);
    c.lineTo(x, y + 14);
    c.fill();
    c.fillStyle = "#26273d";
    c.fillText(hint, x, y + 1);
  }
}

// The Controls card (on the right): which key does what, and what to draw
function stickKeysBar() {
  const card = document.createElement("section");
  card.className = "stickPanel stickKeys";
  const title = document.createElement("h3");
  title.append(iconElement("gamepad-2"), document.createTextNode(" Controls"));
  card.appendChild(title);
  const row = function (keys, words) {
    const line = document.createElement("div");
    line.className = "stickKey";
    const caps = document.createElement("span");
    caps.className = "stickCaps";
    for (const k of keys) {
      const kbd = document.createElement("kbd");
      kbd.textContent = k;
      caps.appendChild(kbd);
    }
    const what = document.createElement("span");
    what.textContent = words;
    line.append(caps, what);
    card.appendChild(line);
  };
  row(["W"], "Jump");
  row(["A", "S", "D"], "Move left / down / right");
  row(["J"], "Punch");
  row(["K"], "Kick");
  // Drawing on the arena
  const draw = document.createElement("div");
  draw.className = "stickKey stickDrawHelp";
  const pen = document.createElement("span");
  pen.className = "stickCaps";
  pen.appendChild(iconElement("sparkles"));
  const words = document.createElement("span");
  words.textContent =
    (touchScreen ? "Draw on the arena with your finger: " : "Draw on the arena with the mouse: ") +
    "line = sword, zigzag = lightning, circle = bomb, box in the sky = falling block.";
  draw.append(pen, words);
  card.appendChild(draw);
  if (touchScreen) {
    const note = document.createElement("p");
    note.className = "stickPadNote";
    note.textContent = "On a touch screen, use the buttons under the arena.";
    card.appendChild(note);
  }
  return card;
}
