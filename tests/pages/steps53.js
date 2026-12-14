// Sunrise Maker, the engine: ▶ Play runs the blocks in a locked-down player (gravity, solid ground, keys, touching, points, win, restart, pause, stop, safety)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const B = (type, f, more) => { const b = makerNewBlock(type); Object.assign(b.f, f || {}); return Object.assign(b, more || {}); };
const square = (colour, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const p = c.getContext("2d"); p.fillStyle = colour; p.fillRect(0, 0, w, h); return c.toDataURL("image/png"); };
const state = () => makerPlayState();
const thingIn = (s, id) => s && s.things.find((t) => t.id === id);
(async () => {
  try {
    window.confirm = () => true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("games"); await wait(100);
    // A little game: a cat that falls onto the ground, walks right, jumps, and wins by touching the star
    const game = {
      v: 1, stage: "wide", scenes: [{ id: "s1", name: "Scene 1", bg: "sky", things: [
        { id: "cat", name: "Cat", pic: "p1", x: 100, y: 100, w: 80, h: 80, falls: false, solid: false, stay: true, stacks: [
          { id: "a1", x: 10, y: 10, blocks: [B("key", { key: "space" }), B("if", {}, { cond: B("touching", { what: "ground" }), body: [B("jump", { n: 16 })] })] },
          { id: "a2", x: 10, y: 200, blocks: [B("key", { key: "right" }), B("move", { dir: "right", n: 10 })] },
          { id: "a3", x: 10, y: 300, blocks: [B("start"), B("say", { text: "Let's go!", s: 1 })] },
          { id: "a4", x: 10, y: 400, blocks: [B("reach", { box: "points", n: 1 }), B("win")] }, // (on the cat: a removed star's blocks stop too)
        ] },
        { id: "ground", name: "Ground", pic: "p2", x: 480, y: 510, w: 960, h: 60, falls: false, solid: true, stay: true, stacks: [] },
        { id: "star", name: "Star", pic: "p3", x: 400, y: 440, w: 60, h: 60, falls: false, solid: false, stay: true, stacks: [
          { id: "b1", x: 10, y: 10, blocks: [B("touch", { what: "cat" }), B("add", { n: 1, box: "points" }), B("sound", { name: "coin" }), B("remove")] },
        ] },
      ] }],
    };
    const id = crypto.randomUUID();
    await Server.addCreation({ id, title: "Cat game", state: game, pictures: {}, thumbnail: null });
    makerStart({ id, title: "Cat game", state: makerCleanState(game, { p1: square("#f08c00", 80, 80), p2: square("#2f9e44", 960, 60), p3: square("#fcc419", 60, 60) }), pictures: { p1: square("#f08c00", 80, 80), p2: square("#2f9e44", 960, 60), p3: square("#fcc419", 60, 60) }, onServer: true });
    await wait(200);

    // ----- How things behave (the switches) -----
    makerPick("ground"); await wait(30);
    const prop = (p) => document.querySelector('#makerProps input[data-prop="' + p + '"]');
    check(prop("solid") && prop("solid").checked && !prop("falls").checked && prop("stay").checked && /x 480, y 510/.test($("makerWhere").textContent), "the ground: Solid (and where it is, for “go to”)");
    makerPick("cat"); await wait(30);
    prop("falls").click(); await wait(30);
    check(makerThing("cat").falls && !makerThing("cat").solid, "the cat: tick Falls down");
    makerUndoNow(); await wait(30);
    check(!makerThing("cat").falls, "Undo");

    // ----- ▶ Play -----
    check($("makerPlayButton") && /Play/.test($("makerPlayButton").textContent), "the editor has ▶ Play");
    $("makerPlayButton").click();
    check(await until(() => $("makerPlayer") && !$("makerPlayView").hidden), "Play: the game opens over the editor");
    check(await until(async () => { const s = await state(); return s && s.ticks > 5; }, 8000), "…and runs (60 steps a second)");
    // Locked down
    const frame = $("makerPlayer");
    check(frame.getAttribute("sandbox") === "allow-scripts" && frame.contentDocument === null, "the player is locked away (scripts only; it can't reach Sunrise's page, and Sunrise's page can't reach into it)");
    // Gravity and the solid ground: the cat jumps in its blocks, so it falls
    check(await until(async () => { const c = thingIn(await state(), "cat"); return c && c.onGround && Math.abs(c.y - 440) < 1; }, 4000), "the cat falls and lands on the ground (a thing that jumps falls back down)");
    let s = await state();
    check(thingIn(s, "cat").say === "Let's go!", "when the game starts: it says “Let's go!”");
    // A key: one press moves it once
    const x0 = thingIn(s, "cat").x;
    makerTellPlayer({ t: "key", key: "right", down: true }); makerTellPlayer({ t: "key", key: "right", down: false }); await wait(150);
    s = await state();
    check(thingIn(s, "cat").x === x0 + 10, "press → once: it moves 10 steps right (" + x0 + " → " + thingIn(s, "cat").x + ")");
    // Jump (only when touching the ground)
    makerTellPlayer({ t: "key", key: "space", down: true }); await wait(120); makerTellPlayer({ t: "key", key: "space", down: false });
    s = await state();
    check(thingIn(s, "cat").y < 420, "space: it jumps (the If: only when touching the ground)");
    check(await until(async () => { const c = thingIn(await state(), "cat"); return c.onGround; }, 3000), "…and comes back down");
    // Hold → to walk into the star: points, the star goes, You win!
    makerTellPlayer({ t: "key", key: "right", down: true });
    check(await until(async () => (await state()).boxes.points === 1, 6000), "hold →: it walks into the star: 1 point");
    makerTellPlayer({ t: "key", key: "right", down: false });
    check(await until(async () => { const st = await state(); return thingIn(st, "star").gone && st.ended === "win"; }, 2000), "the star is removed, and points reached 1: You win!");
    // Start again
    makerTellPlayer({ t: "restart" }); await wait(200);
    s = await state();
    check(!s.ended && s.boxes.points === 0 && !thingIn(s, "star").gone && thingIn(s, "cat").x === 100, "Start again: everything back where it began");
    // Pause
    $("makerPause").click(); await wait(100);
    const t1 = (await state()).ticks; await wait(400);
    const t2 = (await state()).ticks;
    check(t1 === t2 && /Carry on/.test($("makerPause").title), "Pause: the game stops");
    $("makerPause").click(); await wait(300);
    check((await state()).ticks > t2, "…and carries on");
    // Stop
    $("makerStop").click(); await wait(100);
    check(!$("makerPlayer") && $("makerPlayView").hidden && currentScreen === "maker", "Stop: back to editing");
    check(makerThing("cat").x === 100 && makerThing("star"), "(the game itself isn't changed by playing it)");

    // ----- Nothing can freeze it: repeat forever with nothing to wait for -----
    makerPick("cat"); await wait(30);
    makerBefore();
    makerThing("cat").stacks.push({ id: "c1", x: 10, y: 500, blocks: [B("start"), B("forever", {}, { body: [B("add", { n: 1, box: "points" }), B("turn", { n: 5 })] })] });
    makerThing("star").stacks = [];
    makerThing("cat").stacks = makerThing("cat").stacks.filter((st) => st.id !== "a4");
    makerShowBlocks();
    $("makerPlayButton").click();
    check(await until(async () => { const st = await state(); return st && st.ticks > 30; }, 8000), "repeat forever (with nothing to wait for): the game keeps going");
    s = await state();
    check(s.boxes.points > 20 && s.boxes.points < s.ticks + 5 && thingIn(s, "cat").angle !== 0, "…once each step, like a film (" + s.boxes.points + " points in " + s.ticks + " steps)");
    // Escape stops it
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await wait(100);
    check(!$("makerPlayer"), "Escape: stop playing");
    await closeMaker(); await wait(100);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
