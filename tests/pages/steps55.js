// Sunrise Maker, step M3: scenes, words and buttons, open scene, ask a question, the tall stage; Story, Quiz and Card; lesson 6
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch (e) {} await wait(100); } return false; };
const menuItem = (re) => [...document.querySelectorAll(".popMenu button")].find((b) => re.test(b.textContent));
const st = () => makerPlayState();
const create = async (id) => { $("makerCreate").click(); await wait(80); document.querySelector('#makerStartDialog [data-starter="' + id + '"]').click(); await until(() => currentScreen === "maker" && maker); await wait(100); };
const play = async () => { $("makerPlayButton").click(); return until(async () => { const s = await st(); return s && s.ticks > 5; }, 8000); };
const stop = async () => { $("makerStop").click(); await wait(80); };
const tapAt = (x, y) => makerTellPlayer({ t: "tap", x, y });
const at = (t) => [t.x, t.y];
(async () => {
  try {
    window.confirm = () => true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    await openApp("games"); await wait(100);
    $("makerCard").click(); await until(() => $("makerHome"));

    // ----- Story: 3 scenes, 2 endings -----
    await create("story");
    check(maker.title === "My story" && maker.state.scenes.length === 3 && $("makerScenePick").options.length === 3 && /1\. The door/.test($("makerScenePick").options[0].textContent), "Story: 3 scenes (1. The door, 2. Treasure, 3. Lost)");
    const things1 = maker.state.scenes[0].things;
    const openBtn = things1.find((t) => t.words && t.words.words === "Open the door");
    const awayBtn = things1.find((t) => t.words && t.words.words === "Walk away");
    check(openBtn && openBtn.words.kind === "button" && awayBtn && things1.some((t) => t.words && t.words.kind === "text"), "words and two buttons");
    await play();
    check((await st()).scene === "s1", "Play: it starts in the first scene");
    tapAt(...at(openBtn));
    check(await until(async () => (await st()).scene === "s2"), "tap “Open the door”: the Treasure scene");
    check((await st()).bg[0] === "#ffc078", "(with its own background: Sunset)");
    check(await until(async () => { const s = await st(); return s.things.some((t) => t.say === "Treasure!"); }), "…when the scene opens: “Treasure!”");
    check(await until(async () => (await st()).ended === "win", 4000), "…and You win! (ending 1)");
    makerTellPlayer({ t: "restart" }); await wait(200);
    check((await st()).scene === "s1" && !(await st()).ended, "Start again: back to the first scene");
    tapAt(...at(awayBtn));
    check(await until(async () => (await st()).scene === "s3"), "tap “Walk away”: Lost (ending 2)");
    const tryAgain = maker.state.scenes[2].things.find((t) => t.words && t.words.words === "Try again");
    tapAt(...at(tryAgain));
    check(await until(async () => (await st()).scene === "s1"), "“Try again”: back to the start");
    await stop();
    // Play from this scene
    makerOpenScene(2); await wait(50);
    check($("makerScenePick").value === "2" && makerScene().name === "Lost", "pick scene 3: its things");
    $("makerSceneMore").click(); await wait(20);
    menuItem(/Play from this scene/).click();
    check(await until(async () => { const s = await st(); return s && s.scene === "s3"; }, 8000), "⋮ → Play from this scene: it starts there");
    await stop();

    // ----- Scenes: add, words, buttons, open scene, copy, delete -----
    makerOpenScene(0); await wait(30);
    $("makerSceneAdd").click(); await wait(50);
    check(maker.state.scenes.length === 4 && maker.sceneAt === 3 && !makerScene().things.length && makerScene().name === "Scene 4", "+ Scene: an empty Scene 4, open now");
    makerOpenAdd(false); await wait(30);
    $("makerAddWords").click(); await wait(30);
    $("makerWordsBox").value = "The secret garden";
    document.querySelector('#makerAddMore [data-size="big"]').click();
    document.querySelectorAll("#makerAddMore .makerColours .swatch")[4].click();
    $("makerWordsAdd").click();
    check(await until(() => makerScene().things.length === 1), "Add a thing → Words: on the stage");
    const words = makerScene().things[0];
    check(words.words.kind === "text" && words.words.size === "big" && words.words.colour === "#2f9e44" && words.name === "The secret garden" && words.w > 300, "(big green words: “The secret garden”)");
    makerOpenAdd(false); await wait(30);
    $("makerAddButton").click(); await wait(30);
    $("makerWordsBox").value = "Go home";
    $("makerWordsAdd").click();
    check(await until(() => makerScene().things.length === 2 && makerScene().things[1].words.kind === "button" && makerScene().things[1].name === "Button: Go home"), "A button: “Go home”");
    // Change the words (keeps its blocks)
    const btn = makerScene().things[1];
    btn.stacks.push({ id: "zz1", x: 10, y: 10, blocks: [Object.assign(makerNewBlock("tapped")), Object.assign(makerNewBlock("open"), { f: { scene: "s1" } })] });
    const oldPic = btn.pic;
    document.querySelector('#makerThings .makerThingRow[data-id="' + btn.id + '"] .dotsButton').click(); await wait(20);
    menuItem(/Change the button/).click(); await wait(50);
    check($("makerWordsBox").value === "Go home" && document.querySelector("#makerAddDialog .makerAddWays").hidden, "⋮ → Change the button: its words, ready to change");
    $("makerWordsBox").value = "Back to the start";
    $("makerWordsAdd").click();
    check(await until(() => btn.pic !== oldPic && btn.words.words === "Back to the start" && btn.name === "Button: Back to the start" && btn.stacks.length === 1), "new words: a new picture, a new name, the same blocks");
    // The open scene block knows the scenes
    makerPick(btn.id); await wait(30);
    const sel = document.querySelector('#mkArea .mkBlock[data-type="open"] select');
    check(sel && [...sel.options].map((o) => o.textContent).join("|") === "the next scene|The door|Treasure|Lost|Scene 4" && sel.value === "s1", "“open scene”: the next scene, or any of them by name");
    // Copy this scene
    $("makerSceneMore").click(); await wait(20);
    menuItem(/Make a copy of this scene/).click(); await wait(50);
    const copy = makerScene();
    check(maker.state.scenes.length === 5 && copy.name === "Scene 4 2" && copy.things.length === 2 && copy.things[0].id !== words.id && copy.id !== "s4", "⋮ → Make a copy: Scene 4 2 (new things)");
    // Delete it; Undo
    $("makerSceneMore").click(); await wait(20);
    menuItem(/Delete this scene/).click();
    check(await until(() => maker.state.scenes.length === 4), "⋮ → Delete this scene (asks first)");
    makerUndoNow(); await wait(50);
    check(maker.state.scenes.length === 5, "Undo: it's back");
    // Saved with its scenes
    await makerSaveNow();
    const saved = FB.drawings[maker.id];
    check(saved.state.scenes.length === 5 && saved.state.scenes[3].things[0].words.words === "The secret garden", "saved: the scenes, and words as words");
    const reopened = makerCleanState(saved.state, saved.pictures);
    check(reopened.scenes.length === 5 && reopened.scenes[3].things[1].words.kind === "button" && reopened.scenes[3].things[1].stacks[0].blocks[1].f.scene === "s1", "…and they come back the same");
    await closeMaker(); await wait(150);

    // ----- Quiz: ask a question, check the answer -----
    await create("quiz");
    await play();
    check(await until(async () => (await st()).asking === "What is 3 + 4?"), "Quiz: Sunny asks “What is 3 + 4?”");
    makerTellPlayer({ t: "answer", text: "7" });
    check(await until(async () => { const s = await st(); return s.boxes.points === 1 && s.things.some((t) => t.say === "Yes!"); }), "7: right! (1 point, “Yes!”)");
    check(await until(async () => (await st()).asking === "What colour is the sky?", 4000), "the next question");
    makerTellPlayer({ t: "answer", text: "  Blue " });
    check(await until(async () => (await st()).boxes.points === 2), "“  Blue ”: right too (capitals and spaces don't matter)");
    check(await until(async () => (await st()).asking === "How many legs has a spider?", 4000), "the last question");
    makerTellPlayer({ t: "answer", text: "six" });
    check(await until(async () => (await st()).things.some((t) => t.say === "Spiders have 8")), "six: not right (“Spiders have 8”), no point");
    check(await until(async () => { const s = await st(); return s.things.some((t) => t.say === "Play again to get all 3!") && !s.ended; }, 5000) && (await st()).boxes.points === 2, "2 out of 3: “Play again to get all 3!” (no win)");
    await stop(); await closeMaker(); await wait(150);

    // ----- Card: the tall stage -----
    await create("card");
    check(maker.state.stage === "tall" && makerW === 540 && makerH === 960 && $("makerStage").classList.contains("tall"), "Card: a tall game (540 × 960)");
    const r = $("makerStage").getBoundingClientRect();
    check(Math.abs(r.width / r.height - 9 / 16) < 0.02, "the stage is tall on the screen too");
    $("makerPlayButton").click();
    const hello = maker.state.scenes[0].things.find((t) => /Happy/.test(t.name));
    check(await until(async () => { const s = await st(); return s.things.find((t) => t.id === hello.id).shown === false; }), "“Happy birthday!” hides at first…");
    check(await until(async () => (await st()).things.find((t) => t.id === hello.id).shown, 3000), "…and shows after a second");
    await stop();
    $("makerSceneMore").click(); await wait(20);
    menuItem(/Make the game wide/).click(); await wait(50);
    check(maker.state.stage === "wide" && makerW === 960 && maker.state.scenes[0].things.every((t) => t.y <= 540), "⋮ → Make the game wide: things moved in to fit");
    makerUndoNow(); await wait(30);
    check(maker.state.stage === "tall" && makerW === 540, "Undo: tall again");
    await closeMaker(); await wait(150);

    // ----- Lesson 6: an interactive story -----
    check($("makerLessons").children.length === 7, "Learn to build: 7 lessons");
    document.querySelector('#makerLessons [data-lesson="story"]').click();
    check(await until(() => $("makerLesson") && /step 1 of 5/.test($("makerLesson").textContent)), "Lesson 6: An interactive story");
    const pick = $("makerScenePick"); pick.value = "1"; pick.dispatchEvent(new Event("change"));
    await wait(50);
    check(/Next step/.test($("makerLessonNext").textContent), "change to scene 2: done");
    $("makerLessonNext").click(); await wait(20);
    makerOpenScene(0); await wait(20);
    makerPick(maker.state.scenes[0].things.find((t) => t.words && t.words.words === "Open the door").id); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "pick “Open the door”: done");
    $("makerLessonNext").click(); await wait(20);
    makerBlocksEd.tapAdd("tapped"); await wait(20);
    makerBlocksEd.tapAdd("open"); await wait(20);
    const sel2 = document.querySelector('#mkArea .mkBlock[data-type="open"] select');
    sel2.value = "s2"; sel2.dispatchEvent(new Event("change", { bubbles: true })); await wait(30);
    check(/Next step/.test($("makerLessonNext").textContent), "when this is tapped → open scene Treasure: done");
    await closeMaker(); await wait(100);
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
