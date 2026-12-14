// Sunrise Maker, step M2: starting points, Ready-made behaviours, Change its picture, "standing on something", Learn to build
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const point = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", button: 0, clientX: x, clientY: y }));
const tap = (el) => { const r = el.getBoundingClientRect(); point(el, "pointerdown", r.left + 10, r.top + 10); point(el, "pointerup", r.left + 10, r.top + 10); };
const shelfBlock = (type) => document.querySelector('#mkShelf .mkBlock[data-add="' + type + '"]');
const kind = (k) => document.querySelector(".mkKind.mk-" + k).click();
const named = (name) => maker.state.scenes[0].things.filter((t) => t.name === name);
const menuItem = (re) => [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent));
const setField = (sel, value) => { const el = document.querySelector(sel); el.value = value; el.dispatchEvent(new Event("change", { bubbles: true })); };
(async () => {
  try {
    window.confirm = () => true;
    localStorage.removeItem("sunrise-maker-lessons");
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("games"); await wait(100);
    $("makerCard").click();
    check(await until(() => $("makerLessons") && $("makerLessons").children.length === 7), "Maker: Learn to build, 7 lessons");
    check(/Your first moving character/.test($("makerLessons").textContent) && /A maze/.test($("makerLessons").textContent), "(from a moving character to a maze)");

    // ----- A starting point: Jump game -----
    $("makerCreate").click(); await wait(100);
    check(document.querySelectorAll("#makerStartDialog [data-starter]").length === 10, "Create a game: 10 starting points (Blank, Blank tall, Story, Quiz, Card, Virtual pet, Jump game, Collect the stars, Maze, Clicker)");
    document.querySelector('#makerStartDialog [data-starter="jump"]').click();
    check(await until(() => currentScreen === "maker" && maker && maker.title === "My jump game"), "Jump game: it opens (My jump game)");
    const sunny = named("Sunny")[0];
    check(sunny && sunny.player && sunny.falls && named("Ground")[0].solid && named("Platform").length === 3 && named("Platform").every((t) => t.solid) && named("Star").length === 3, "Sunny (the player, falls), solid ground and platforms, 3 stars");
    check(named("Star").every((t) => t.stacks[0].blocks[0].type === "touch" && t.stacks[0].blocks[0].f.what === sunny.id), "each star: when this touches Sunny (Collect me)");
    check(/works already/.test($("mkNote").textContent), "it says: this game works already, press Play");
    // Play it: Sunny lands, jumps only from the ground
    $("makerPlayButton").click();
    const sunnyNow = async () => (await makerPlayState()).things.find((t) => t.id === sunny.id);
    check(await until(async () => { const s = await sunnyNow(); return s && s.onGround; }, 8000), "Play: Sunny lands on the ground");
    const y0 = (await sunnyNow()).y;
    makerTellPlayer({ t: "key", key: "space", down: true }); makerTellPlayer({ t: "key", key: "space", down: false }); await wait(150);
    const y1 = (await sunnyNow()).y;
    makerTellPlayer({ t: "key", key: "space", down: true }); makerTellPlayer({ t: "key", key: "space", down: false }); await wait(250);
    const s2 = await sunnyNow();
    check(y1 < y0 - 20 && !s2.onGround, "space: a jump (" + y0 + " → " + y1 + ")");
    check(await until(async () => (await sunnyNow()).onGround, 3000), "space again in the air: no second jump (“if standing on something”), it lands");
    $("makerStop").click(); await wait(100);

    // ----- Ready-made -----
    const plat = named("Platform")[0];
    makerPick(plat.id); await wait(30);
    check(!$("makerReadyMade").hidden, "a thing picked: Ready-made");
    $("makerReadyMade").click(); await wait(30);
    check(document.querySelectorAll(".popMenu button").length === 8 && menuItem(/Player: arrows move, space jumps/) && menuItem(/Enemy/), "Ready-made: 8 behaviours (Player, Collect me, Enemy, Goal, Wall…)");
    menuItem(/Goal/).click(); await wait(50);
    check(makerThing(plat.id).stacks.some((s) => s.blocks[0].type === "touch" && s.blocks[0].f.what === sunny.id && s.blocks[1].type === "win"), "Goal: “when this touches Sunny → You win!”, as ordinary blocks");
    check(document.querySelector('#mkArea .mkBlock[data-type="win"]'), "(they're there to see)");
    makerUndoNow(); await wait(30);
    check(!makerThing(plat.id).stacks.length, "Undo takes them back");

    // ----- Change its picture (it keeps its blocks) -----
    const blocksBefore = makerCount(makerThing(sunny.id).stacks.flatMap((s) => s.blocks));
    const picBefore = makerThing(sunny.id).pic;
    document.querySelector('#makerThings .makerThingRow[data-id="' + sunny.id + '"] .dotsButton').click(); await wait(20);
    menuItem(/Change its picture/).click(); await wait(50);
    check(/A new picture for Sunny/.test($("makerAddTitle").textContent), "⋮ → Change its picture");
    $("makerAddLibrary").click(); await wait(20);
    document.querySelector('#makerAddMore [data-thing="coin"]').click();
    check(await until(() => makerThing(sunny.id).pic !== picBefore), "a coin instead: the new picture");
    check(makerCount(makerThing(sunny.id).stacks.flatMap((s) => s.blocks)) === blocksBefore && maker.state.scenes[0].things.length === 8 && !maker.pictures[picBefore], "it keeps its blocks (no new thing, the old picture gone)");
    await closeMaker(); await wait(200);

    // ----- Learn to build: lesson 1 -----
    document.querySelector('#makerLessons [data-lesson="move"]').click();
    check(await until(() => currentScreen === "maker" && $("makerLesson")), "Lesson 1: a new game, and the lesson's step");
    check(/step 1 of 5/.test($("makerLesson").textContent) && /Tap Sunny/.test($("makerLessonWords").textContent) && /Why:/.test($("makerLesson").textContent), "step 1 of 5: pick Sunny (and why)");
    check(/Skip/.test($("makerLessonNext").textContent), "(not done yet: Skip this step)");
    makerPick(named("Sunny")[0].id); await wait(50);
    check(/Next step/.test($("makerLessonNext").textContent) && $("makerLessonWords").querySelector(".ic"), "pick Sunny: done ✓ (Next step)");
    $("makerLessonNext").click(); await wait(30);
    tap(shelfBlock("key")); await wait(30);
    setField('#mkArea .mkBlock[data-type="key"] select', "right"); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "step 2: when the right arrow key is pressed: done");
    $("makerLessonNext").click(); await wait(30);
    kind("move"); await wait(20);
    tap(shelfBlock("move")); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "step 3: move right 10 steps under it: done");
    $("makerLessonNext").click(); await wait(30);
    kind("when"); await wait(20);
    tap(shelfBlock("key")); await wait(30);
    setField('#mkArea .mkStack:last-child .mkBlock[data-type="key"] select', "left");
    kind("move"); await wait(20);
    tap(shelfBlock("move")); await wait(30);
    setField('#mkArea .mkStack:last-child .mkBlock[data-type="move"] select', "left"); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "step 4: the same for the left arrow: done");
    $("makerLessonNext").click(); await wait(30);
    check(/step 5 of 5/.test($("makerLesson").textContent) && /Finish/.test($("makerLessonNext").textContent), "step 5: Play");
    $("makerPlayButton").click(); await wait(400); $("makerStop").click(); await wait(100);
    check(/Finished!/.test($("makerLessonNext").textContent), "played: Finished!");
    $("makerLessonNext").click(); await wait(50);
    check(!$("makerLesson") && JSON.parse(localStorage.getItem("sunrise-maker-lessons")).includes("move"), "the lesson's done (and remembered)");
    await closeMaker(); await wait(200);
    check(document.querySelector('#makerLessons [data-lesson="move"]').classList.contains("done"), "Maker: lesson 1 has a tick");

    // ----- Lesson 2 starts where it should -----
    document.querySelector('#makerLessons [data-lesson="jump"]').click();
    check(await until(() => $("makerLesson") && /Falls down/.test($("makerLessonWords").textContent)), "Lesson 2: tick Falls down");
    makerPick(named("Sunny")[0].id); await wait(30);
    document.querySelector('#makerProps input[data-prop="falls"]').click(); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "ticked: done");
    $("makerLessonClose").click(); await wait(30);
    check(!$("makerLesson"), "✕ stops the lesson (the game stays)");
    await closeMaker(); await wait(200);
    // ----- The other starting points play properly -----
    const startFrom = async (id) => { $("makerCreate").click(); await wait(80); document.querySelector('#makerStartDialog [data-starter="' + id + '"]').click(); await until(() => currentScreen === "maker" && maker); $("makerPlayButton").click(); await until(async () => { const st = await makerPlayState(); return st && st.ticks > 10; }, 8000); };
    await openApp("games"); await wait(50); await showMakerHome(); await wait(200);
    await startFrom("maze");
    const me = named("Sunny")[0].id;
    makerTellPlayer({ t: "key", key: "right", down: true }); await wait(1500); makerTellPlayer({ t: "key", key: "right", down: false });
    let st = await makerPlayState();
    check(st.things.find((t) => t.id === me).x < 190, "Maze: Sunny can't walk through the first wall (x " + st.things.find((t) => t.id === me).x + ")");
    makerTellPlayer({ t: "key", key: "down", down: true }); await wait(400); makerTellPlayer({ t: "key", key: "down", down: false });
    check((await makerPlayState()).things.find((t) => t.id === me).y > 70, "…but can go down the corridor");
    $("makerStop").click(); await closeMaker(); await wait(150);
    await startFrom("clicker");
    for (let i = 0; i < 3; i++) makerTellPlayer({ t: "tap", x: 480, y: 270 }); // (all at once: each tap still counts)
    await wait(200);
    st = await makerPlayState();
    check(st.boxes.points === 3 && st.things[0].size === 115, "Clicker: 3 taps on the star: 3 points, and it grew");
    $("makerStop").click(); await closeMaker(); await wait(150);
    await startFrom("collect");
    const ghost = named("Ghost")[0].id;
    const gx = (await makerPlayState()).things.find((t) => t.id === ghost).x; await wait(600);
    check(Math.abs((await makerPlayState()).things.find((t) => t.id === ghost).x - gx) > 10, "Collect the stars: the ghost moves back and forth");
    $("makerStop").click(); await closeMaker(); await wait(150);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
