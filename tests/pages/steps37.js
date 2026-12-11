// Stick Brawl: drawing weapons and blocks, and the keys bar
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(50); } return false; };
const line = (x0, y0, x1, y1, n = 20) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n]);
const circle = (cx, cy, r) => Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 40) * Math.PI * 2), cy + r * Math.sin((i / 40) * Math.PI * 2)]);
const box = (x, y, w, h) => [...line(x, y, x + w, y, 8), ...line(x + w, y, x + w, y + h, 8).slice(1), ...line(x + w, y + h, x, y + h, 8).slice(1), ...line(x, y + h, x, y, 8).slice(1)];
const zigzag = (x, y) => [...line(x, y, x + 40, y - 50, 6), ...line(x + 40, y - 50, x + 20, y - 50, 3).slice(1), ...line(x + 20, y - 50, x + 60, y - 100, 6).slice(1)];
function drawOnArena(points) {
  const r = stick.canvas.getBoundingClientRect();
  const at = ([x, y]) => ({ clientX: r.left + (x / stickW) * r.width, clientY: r.top + (y / stickH) * r.height });
  const ev = (type, p) => new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, button: 0, buttons: type === "pointerup" ? 0 : 1, ...at(p) });
  stick.canvas.dispatchEvent(ev("pointerdown", points[0]));
  for (const p of points.slice(1)) stick.canvas.dispatchEvent(ev("pointermove", p));
  stick.canvas.dispatchEvent(ev("pointerup", points[points.length - 1]));
}
const press = (code) => { window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true })); window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true })); };
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    // ----- Telling drawings apart -----
    check(whatWasDrawn(line(100, 300, 220, 200)) === "line", "a straight line: line");
    check(whatWasDrawn(zigzag(100, 300)) === "zigzag", "a zigzag: zigzag");
    check(whatWasDrawn(circle(300, 200, 40)) === "circle", "a circle: circle");
    check(whatWasDrawn(box(300, 100, 90, 60)) === "box", "a box: box");
    // Drawn by hand: rounded corners, a little tilted, overshooting the start
    const soften = (pts) => pts.map((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; return [(a[0] + q[0] + b[0]) / 3, (a[1] + q[1] + b[1]) / 3]; });
    let handBox = box(300, 100, 90, 70); for (let r = 0; r < 6; r++) handBox = soften(handBox);
    handBox = handBox.concat(line(300, 100, 318, 103, 4).slice(1)).map(([x, y]) => [x + (y - 100) * 0.15, y - (x - 300) * 0.1]);
    check(whatWasDrawn(handBox) === "box", "a hand-drawn square (round corners, tilted, overshooting): box, not a bomb");
    const wobbly = Array.from({ length: 62 }, (_, i) => { const a = (i / 60) * Math.PI * 2, r = 1 + Math.sin(i * 2.7) * 0.05; return [300 + 45 * r * Math.cos(a), 200 + 35 * r * Math.sin(a)]; });
    check(whatWasDrawn(wobbly) === "circle", "a wobbly oval: still a circle");
    check(whatWasDrawn(line(100, 100, 110, 104)) === "", "a dot: nothing");
    check(whatWasDrawn([...line(100, 200, 200, 200, 10), ...line(200, 200, 200, 100, 10).slice(1)]) === "", "an L (one corner): nothing");
    check(whatWasDrawn(Array.from({ length: 30 }, (_, i) => [100 + i * 6, 200 - Math.sin(i / 9) * 60])) !== "zigzag", "a gentle curve isn't a zigzag");
    check(whatWasDrawn([[100, 100], [150, 140], [200, 100], [250, 145], [300, 100]].flatMap((p, i, a) => (i ? line(a[i - 1][0], a[i - 1][1], p[0], p[1], 4).slice(1) : [p]))) === "zigzag", "a wavy W: zigzag");
    // ----- Practice -----
    await openApp("games"); await wait(100);
    startStickPractice();
    check(await until(() => !stick.frozen, 4000), "practice starts");
    botKeys = () => ({ keys: {}, pressed: {} }); // (Sunrise's fighter stands still for the test)
    const me = stick.me, bot = stick.fighters.bot;
    await until(() => me.ground && bot.ground, 3000);
    const keys = document.querySelector(".stickKeys");
    check(keys && keys.closest(".stickSide") && /Controls/.test(keys.textContent) && /J\s*Punch/.test(keys.textContent) && /K\s*Kick/.test(keys.textContent) && /W\s*Jump/.test(keys.textContent) && !/Dash/.test(keys.textContent), "the Controls card: W Jump, J Punch, K Kick");
    check(/line = sword/.test(keys.textContent) && /box in the sky/.test(keys.textContent), "…and what to draw");
    check(stick.ink === 1, "the ink bar starts full");
    // Sword
    drawOnArena(line(200, 300, 320, 200));
    check(me.weapon === "sword" && Array.isArray(me.weaponPts) && me.weaponPts.length > 2, "draw a line: you hold a sword (your drawing)");
    check(stick.ink === 0 && /a sword/.test(stick.note.words), "…the ink is used up, and it says what you got");
    drawOnArena(circle(400, 200, 40));
    check(me.weapon === "sword" && stick.inkShake > 0, "no ink: drawing doesn't work yet (the bar wobbles)");
    // (put Sunrise's fighter back in the middle of the island, unhurt, before each part)
    const island = stick.stage.platforms[0];
    // (a spot on the island with nothing overhead, so a block can fall on it)
    let open = island.x + island.w * 0.7;
    for (let x = island.x + 30; x < island.x + island.w - 30; x += 2)
      if (!stick.stage.platforms.some((p) => p !== island && p.x < x + 26 && p.x + p.w > x - 26)) { open = x; break; }
    // (if Sunrise's fighter was knocked off, that round is over: wait for the next one to start)
    window.calmBot = async () => { await until(() => !stick.frozen && !stick.roundOver, 6000); Object.assign(bot, { lives: 1, dmg: 0, x: open, y: island.y, vx: 0, vy: 0, hurt: 0, safe: 0 }); Object.assign(me, { lives: 1, dmg: 0, x: open < island.x + island.w / 2 ? island.x + island.w - 60 : island.x + 60, y: island.y, vx: 0, vy: 0, hurt: 0, safe: 60 }); showStickPlayers(stick); await wait(200); };
    await calmBot();
    const placeNextToBot = (gap) => { me.x = bot.x - gap; me.y = bot.y; me.vx = me.vy = 0; me.face = 1; me.rest = 0; me.move = null; me.hurt = 0; bot.safe = 0; bot.vx = 0; };
    placeNextToBot(55);
    let d0 = bot.dmg;
    press("KeyJ");
    check(await until(() => bot.dmg > d0, 1500), "J with a sword: it reaches further (55 away) and hits " + (bot.dmg - d0) + "%");
    check(bot.dmg - d0 === 10, "…10% (a punch is 7%)");
    // Bomb
    await calmBot();
    stick.ink = 1;
    drawOnArena(circle(400, 150, 40));
    check(me.weapon === "bomb", "draw a circle: a bomb");
    placeNextToBot(90); d0 = bot.dmg;
    press("KeyJ");
    check(await until(() => stick.bombs.length === 1 && !me.weapon, 1000), "J: throw it");
    check(await until(() => bot.dmg > d0, 3000), "the bomb explodes by Sunrise: +" + (bot.dmg - d0) + "%");
    // Lightning
    await calmBot();
    stick.ink = 1;
    drawOnArena(zigzag(300, 250));
    check(me.weapon === "zap", "draw a zigzag: lightning");
    placeNextToBot(250); d0 = bot.dmg;
    press("KeyJ");
    check(await until(() => bot.dmg > d0, 1500) && bot.dmg - d0 === 9, "J: zap! It reaches 250 away (+9%)");
    check(!me.weapon, "…used up");
    // A block from the sky
    await calmBot();
    stick.ink = 1;
    const islandY = Math.min(...stick.stage.platforms.filter((p) => p.thick).map((p) => p.y));
    drawOnArena(box(bot.x - 40, islandY - 70, 80, 50));
    check(/up in the sky/.test(stick.note.words) && stick.blocks.length === 0, "a box drawn low: 'draw blocks up in the sky'");
    bot.safe = 0; d0 = bot.dmg;
    // (watch for the block's hit: it can knock Sunrise off, and a new round resets the damage)
    let blockHit = false;
    const realGetHit = getHit;
    getHit = (game, f, by, hit) => { if (f === bot && hit && hit.move === "block") blockHit = "+" + stickMoves.block.power + "%"; return realGetHit(game, f, by, hit); };
    drawOnArena(box(bot.x - 22, 40, 44, 50));
    check(stick.blocks.length === 1 && stick.ink === 0, "a box in the sky: a block appears up there");
    check(await until(() => blockHit, 3000), "it falls on Sunrise: a hit (" + blockHit + ")");
    getHit = realGetHit;
    check(await until(() => stick.blocks[0] && stick.blocks[0].landed, 3000), "it lands");
    check(stickPlatforms(stick).some((p) => p.block), "…and you can stand on it");
    // Falling off drops what you hold (and you're out until the next round)
    await calmBot();
    stick.ink = 1; drawOnArena(line(200, 300, 320, 200));
    check(me.weapon === "sword", "(a sword again)");
    const r0 = stick.round, botWins = stick.wins.bot || 0;
    me.y = 3000; await until(() => me.y < 1000, 2000);
    check(!me.weapon && me.lives === 0, "falling off: you lose what you drew, and you're out of the round");
    check(await until(() => stick.wins.bot === botWins + 1 && stick.round === r0 + 1 && !stick.frozen, 6000) && stick.ink === 1 && stick.blocks.length === 0 && me.lives === 1, "Sunrise wins that round; the next one starts: ink full, blocks gone");
    // ----- Full screen stays on for Play again -----
    await openApp("games"); await wait(200);
    startStickPractice(); await wait(300);
    setGameFull(true); await wait(100);
    check(document.body.classList.contains("gameFull"), "(full screen on)");
    document.getElementById("stickStart").click(); await wait(400);
    check(document.body.classList.contains("gameFull") && document.querySelector(".gameFullButton").getAttribute("aria-pressed") === "true", "Play again: still full screen (and its button says Exit full screen)");
    check(currentScreen === "games" && document.querySelector(".stickCard"), "(a new game started)");
    showGameMenu(); await wait(100);
    check(!document.body.classList.contains("gameFull"), "back to the Games list: full screen ends");
    startStickPractice(); setGameFull(true); await wait(100);
    await openApp("draw"); await wait(200);
    check(!document.body.classList.contains("gameFull"), "going to another part of Sunrise: full screen ends");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
