// Sunrise Maker, step M5: messages, every … seconds, copies, random, towards, costumes, your own boxes, more sounds; the Pet; lesson 7; what happened (run counts)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const B = (type, f, more) => { const b = makerNewBlock(type); Object.assign(b.f, f || {}); return Object.assign(b, more || {}); };
const square = (colour, w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const p = c.getContext("2d"); p.fillStyle = colour; p.fillRect(0, 0, w, h); return c.toDataURL("image/png"); };
const st = () => makerPlayState();
const thingIn = (s, id) => s && s.things.find((t) => t.id === id);
(async () => {
  try {
    window.confirm = () => true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("games"); await wait(100);
    const pics = { p1: square("#e03131", 60, 60), p2: square("#1c7ed6", 60, 60), p3: square("#2f9e44", 60, 60) };
    const thing = (id, x, y, stacks, more) => Object.assign({ id, name: id, pic: "p1", x, y, w: 60, h: 60, falls: false, solid: false, stay: true, stacks }, more || {});
    const game = { v: 1, stage: "wide", boxes: ["food"], scenes: [{ id: "s1", name: "Scene 1", bg: "sky", things: [
      thing("sender", 100, 100, [{ id: "a1", x: 0, y: 0, blocks: [B("start"), B("wait", { s: 0.2 }), B("send", { msg: "Go" })] }]),
      thing("listener", 300, 100, [{ id: "b1", x: 0, y: 0, blocks: [B("receive", { msg: "go" }), B("say", { text: "Got it", s: 5 })] }]),
      thing("spawner", 500, 100, [{ id: "c1", x: 0, y: 0, blocks: [B("every", { s: 0.5 }), B("copy")] }, { id: "c2", x: 0, y: 200, blocks: [B("copied"), B("randomspot")] }]),
      thing("chaser", 100, 450, [{ id: "d1", x: 0, y: 0, blocks: [B("start"), B("forever", {}, { body: [B("towards", { what: "target", n: 4 })] })] }]),
      thing("target", 700, 450, []),
      thing("dancer", 800, 100, [{ id: "e1", x: 0, y: 0, blocks: [B("start"), B("nextcostume"), B("random", { box: "food", a: 3, b: 7 })] }], { costumes: ["p1", "p2", "p3"] }),
      thing("sleepy", 900, 300, [{ id: "f1", x: 0, y: 0, blocks: [B("key", { key: "enter" }), B("hide")] }]),
    ] }] };
    const id = crypto.randomUUID();
    await Server.addCreation({ id, title: "Lots going on", state: game, pictures: pics, thumbnail: null });
    makerStart({ id, title: "Lots going on", state: makerCleanState(game, pics), pictures: pics, onServer: true });
    await wait(200);
    check(maker.state.boxes.join() === "food" && makerThing("dancer").costumes.length === 3, "kept: your own box (food), and a thing with 3 costumes");
    // The blocks are there to use
    makerPick("chaser"); await wait(30);
    const kinds = { when: ["receive", "every", "copied"], move: ["towards", "randomspot"], looks: ["nextcostume", "costume"], points: ["random"], control: ["send", "copy"] };
    let all = true;
    for (const [k, types] of Object.entries(kinds)) { document.querySelector(".mkKind.mk-" + k).click(); await wait(10); for (const t of types) if (!document.querySelector('#mkShelf .mkBlock[data-add="' + t + '"]')) all = false; }
    check(all, "new blocks: when I receive, every … seconds, when I start as a copy, move towards, go to a random place, next costume, switch to costume, a random number, send message, make a copy");
    const towardsSel = document.querySelector('#mkArea .mkBlock[data-type="towards"] select');
    check(towardsSel && towardsSel.value === "target" && [...towardsSel.options].some((o) => o.textContent === "target"), "move towards: pick a thing");
    document.querySelector(".mkKind.mk-points").click(); await wait(10);
    const boxSel = document.querySelector('#mkShelf .mkBlock[data-add="add"] select');
    check(boxSel && [...boxSel.options].map((o) => o.value).join() === "points,lives,food", "the boxes: points, lives and food");
    document.querySelector(".mkKind.mk-sound").click(); await wait(10);
    check([...document.querySelector('#mkShelf .mkBlock[data-add="sound"] select').options].length === 16, "16 sounds (meow, drum, bell, whoosh, magic, splash…)");
    // Make a box
    document.querySelector(".mkKind.mk-points").click(); await wait(10);
    window.prompt = () => "Coins";
    $("mkMakeBox").click(); await wait(80);
    check(maker.state.boxes.join() === "food,coins" && [...document.querySelector('#mkShelf .mkBlock[data-add="add"] select').options].some((o) => o.value === "coins"), "Make a box → coins: in every box choice");
    window.prompt = () => "points";
    $("mkMakeBox").click(); await wait(50);
    check(maker.state.boxes.length === 2, "(not “points”: that's there already)");

    // ----- Play -----
    $("makerPlayButton").click();
    check(await until(async () => { const s = await st(); return s && s.ticks > 5; }, 8000), "Play");
    check(await until(async () => thingIn(await st(), "listener").say === "Got it", 3000), "send message Go → when I receive go: “Got it” (capitals don't matter)");
    check(await until(async () => (await st()).copies >= 2, 3000), "every 0.5 seconds → make a copy: copies appear");
    let s = await st();
    const copies = s.things.filter((t) => t.copyOf === "spawner");
    check(copies.length >= 2 && copies.some((c) => c.x !== 500 || c.y !== 100), "…and each copy goes to a random place (when I start as a copy)");
    const c0 = thingIn(s, "chaser").x;
    await wait(400);
    check(thingIn(await st(), "chaser").x > c0 + 10, "move towards the target: it chases it");
    check(thingIn(s, "dancer").costume === 1 && s.boxes.food >= 3 && s.boxes.food <= 7, "next costume: costume 2; a random number from 3 to 7 in food (" + s.boxes.food + ")");
    $("makerStop").click();

    // ----- What happened (run counts) -----
    check(await until(() => $("makerTraceBar")), "Stop: what happened, on the blocks");
    makerPick("listener"); await wait(30);
    const badge = (type) => { const el = document.querySelector('#mkArea .mkBlock[data-type="' + type + '"] .mkRanBadge'); return el ? el.textContent : null; };
    check(badge("receive") === "×1" && badge("say") === "×1", "the listener: ×1 (it happened once)");
    makerPick("sleepy"); await wait(30);
    check(badge("key") === "never" && document.querySelector('#mkArea .mkBlock[data-type="key"]').classList.contains("mkNever"), "nobody pressed Enter: “never”, grey");
    makerPick("spawner"); await wait(30);
    check(/^×\d+$/.test(badge("copy")) && Number(badge("copy").slice(1)) >= 2, "make a copy: ×" + (badge("copy") || "?").slice(1));
    $("makerTraceHide").click(); await wait(30);
    check(!$("makerTraceBar") && !document.querySelector("#mkArea .mkRanBadge"), "Hide: back to normal");
    await closeMaker(); await wait(150);

    // ----- The Pet -----
    $("makerCreate").click(); await wait(80);
    document.querySelector('#makerStartDialog [data-starter="pet"]').click();
    await until(() => currentScreen === "maker" && maker && maker.title === "My virtual pet");
    const pet = maker.state.scenes[0].things.find((t) => t.name === "Pet");
    check(maker.state.boxes.join() === "food,fun" && pet.costumes.length === 2, "Virtual pet: boxes food and fun, a happy and a sad costume");
    $("makerPlayButton").click();
    check(await until(async () => { const x = await st(); return x && x.boxes.food === 5 && x.boxes.fun === 5; }, 8000), "food 5, fun 5 at the start");
    check(await until(async () => (await st()).boxes.food === 4, 4500), "every 3 seconds: hungrier (food 4)");
    const feed = maker.state.scenes[0].things.find((t) => t.words && t.words.words === "Feed");
    makerTellPlayer({ t: "tap", x: feed.x, y: feed.y });
    check(await until(async () => { const x = await st(); return x.boxes.food === 6 && thingIn(x, pet.id).say === "Yum!"; }), "Feed: food +2, and the pet gets the message: “Yum!”");
    $("makerStop").click(); await wait(100);
    await closeMaker(); await wait(150);

    // ----- Lesson 7 -----
    check($("makerLessons").children.length === 7, "Learn to build: 7 lessons");
    document.querySelector('#makerLessons [data-lesson="pet"]').click();
    check(await until(() => $("makerLesson") && /Make a box/.test($("makerLessonWords").textContent)), "Lesson 7: A virtual pet (make a box)");
    makerPick(maker.state.scenes[0].things.find((t) => t.name === "Pet").id); await wait(30);
    document.querySelector(".mkKind.mk-points").click(); await wait(10);
    window.prompt = () => "food";
    $("mkMakeBox").click(); await wait(80);
    check(/Next step/.test($("makerLessonNext").textContent), "a box called food: done");
    await closeMaker(); await wait(100);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
