// Sunrise Maker, the first step: Games → Make your own, making a game, things, and blocks (tap, drag, snap, delete, undo), saving
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const point = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", button: 0, clientX: x, clientY: y }));
const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + 10, r.top + r.height / 2]; };
// A tap on a block (no dragging)
const tap = (el) => { const [x, y] = middle(el); point(el, "pointerdown", x, y); point(el, "pointerup", x, y); };
// Drag a block so its top-left lands at (x, y)
async function dragTo(el, x, y) {
  const r = el.getBoundingClientRect();
  const sx = r.left + 10, sy = r.top + 10;
  point(el, "pointerdown", sx, sy);
  // (moving and letting go happen over the page: the block picked up is redrawn)
  point(document.body, "pointermove", sx + 8, sy + 8);
  point(document.body, "pointermove", x + 10, y + 10);
  await wait(30);
  point(document.body, "pointerup", x + 10, y + 10);
  await wait(30);
}
const shelfBlock = (type) => document.querySelector('#mkShelf .mkBlock[data-add="' + type + '"]');
const kind = (k) => document.querySelector(".mkKind.mk-" + k).click();
(async () => {
  try {
    window.confirm = () => true;
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);

    // ----- Games → Make your own -----
    await openApp("games"); await wait(200);
    check($("makerCard") && /Make your own game/.test($("makerCard").textContent), "Games: Make your own game, at the top");
    $("makerCard").click();
    check(await until(() => $("makerHome") && /No games yet/.test($("makerHomeNote").textContent)), "Maker: no games yet (and Create a game)");
    $("makerCreate").click();
    check(await until(() => $("makerStartDialog") && $("makerStartDialog").open), "Create a game: pick a starting point");
    document.querySelector('#makerStartDialog [data-starter="blank"]').click();
    check(await until(() => currentScreen === "maker" && $("makerAddDialog") && $("makerAddDialog").open), "Blank: the editor, and Add your first thing");
    const game = Object.values(FB.drawings).find((d) => d.kind === "maker");
    check(game && /^My game 1$/.test(game.title) && $("makerTitle").value === "My game 1", "it's saved straight away, as a game (My game 1)");
    check(!$("makerApp").hidden && !document.body.classList.contains("navOn"), "the editor has the whole screen (no menu)");

    // ----- Things -----
    $("makerAddLibrary").click(); await wait(50);
    document.querySelector('#makerAddMore [data-thing="star"]').click();
    check(await until(() => maker.state.scenes[0].things.length === 1 && document.querySelectorAll("#makerStage .makerThingOnStage").length === 1), "Sunrise's things → Star: it's on the stage");
    check(document.querySelectorAll("#makerThings .makerThingRow").length === 1 && /Star/.test($("makerThings").textContent) && /no blocks yet/.test($("makerThings").textContent), "…and in Things (no blocks yet)");
    makerOpenAdd(false); await wait(30);
    $("makerAddShape").click(); await wait(30);
    document.querySelector('#makerAddMore [data-shape="ground"]').click();
    check(await until(() => maker.state.scenes[0].things.length === 2 && /Ground/.test($("makerThings").textContent)), "A shape → the ground");
    const ground = maker.state.scenes[0].things[1];
    check(ground.w === 480 && ground.h === 60 || (ground.w > 100 && ground.w / ground.h === 8), "(long and flat, " + ground.w + " × " + ground.h + ")");
    // Moving a thing on the stage
    const groundImg = document.querySelector('#makerStage .makerThingOnStage[data-id="' + ground.id + '"]');
    const before = ground.y;
    const [gx, gy] = middle(groundImg);
    point(groundImg, "pointerdown", gx, gy); point(document.body, "pointermove", gx, gy + 40); point(document.body, "pointerup", gx, gy + 40); await wait(30);
    check(ground.y > before, "drag it on the stage: it moves (" + before + " → " + ground.y + ")");
    makerUndoNow(); await wait(30);
    check(maker.state.scenes[0].things[1].y === before, "Undo: back where it was");

    // ----- Blocks: tap to add -----
    const star = maker.state.scenes[0].things[0];
    document.querySelector('#makerThings .makerThingRow[data-id="' + star.id + '"] .makerThingPick').click(); await wait(30);
    check(/Blocks for Star/.test($("makerBlocksFor").textContent) && shelfBlock("start") && shelfBlock("key"), "pick the star: its blocks (the When blocks on the shelf)");
    tap(shelfBlock("key")); await wait(30);
    let t = () => makerThing(star.id);
    check(t().stacks.length === 1 && t().stacks[0].blocks[0].type === "key" && t().stacks[0].blocks[0].f.key === "space", "tap “when the space key is pressed”: a new stack");
    kind("control"); await wait(20);
    tap(shelfBlock("if")); await wait(30);
    kind("checks"); await wait(20);
    tap(shelfBlock("touching")); await wait(30);
    kind("move"); await wait(20);
    tap(shelfBlock("jump")); await wait(30);
    const stack = () => t().stacks[0].blocks;
    check(stack()[1] && stack()[1].type === "if" && stack()[1].cond && stack()[1].cond.type === "touching" && stack()[1].body[0] && stack()[1].body[0].type === "jump", "tap If, then a check, then Jump: “if ⟨touching⟩ → jump”, snapped together");
    check(document.querySelectorAll("#mkArea .mkBlock").length === 4 && document.querySelector('#mkArea .mkMouth .mkBlock[data-type="jump"]') && document.querySelector('#mkArea .mkSlot .mkBlock[data-type="touching"]'), "…and it shows that way (Jump inside If, the check in its box)");
    // A box in a block
    const jumpInput = document.querySelector('#mkArea .mkBlock[data-type="jump"] input');
    jumpInput.value = "20"; jumpInput.dispatchEvent(new Event("change", { bubbles: true }));
    check(stack()[1].body[0].f.n === 20, "type 20 in Jump's box: kept");
    jumpInput.value = "500"; jumpInput.dispatchEvent(new Event("change", { bubbles: true }));
    check(stack()[1].body[0].f.n === 60 && jumpInput.value === "60", "too big: it stops at the most (60)");

    // ----- Blocks: drag and snap -----
    const ifEl = document.querySelector('#mkArea .mkBlock[data-type="if"]');
    const r = ifEl.getBoundingClientRect();
    await dragTo(shelfBlock("move"), r.left + 2, r.bottom + 3);
    check(stack()[2] && stack()[2].type === "move", "drag “move” under If: it snaps there (after If)");
    // Into the If's mouth
    const mouth = document.querySelector('#mkArea .mkMouth[data-into="' + stack()[1].id + '"]').getBoundingClientRect();
    await dragTo(shelfBlock("turn"), mouth.left + 2, mouth.top + 2);
    check(stack()[1].body[0].type === "turn" && stack()[1].body[1].type === "jump", "drag “turn” into If: it goes in at the top");
    // A When block on its own, away from the rest
    kind("when"); await wait(20);
    const area = $("mkArea").getBoundingClientRect();
    await dragTo(shelfBlock("start"), area.left + 20, area.bottom - 140);
    check(t().stacks.length === 2 && t().stacks[1].blocks[0].type === "start", "drag “when the game starts” to an empty spot: a second stack");
    // Moving blocks takes the ones under them
    const ifNow = document.querySelector('#mkArea .mkBlock[data-type="if"]');
    const startNow = document.querySelector('#mkArea .mkBlock[data-type="start"]').getBoundingClientRect();
    await dragTo(ifNow, startNow.left + 2, startNow.bottom + 3);
    check(t().stacks[0].blocks.length === 1 && t().stacks[1].blocks.map((b) => b.type).join() === "start,if,move", "drag If to the other stack: it takes “move” under it with it");
    // Delete: drag back onto the shelf
    const shelf = $("mkShelf").getBoundingClientRect();
    await dragTo(document.querySelector('#mkArea .mkBlock[data-type="if"]'), shelf.left + 20, shelf.top + 10);
    check(t().stacks[1].blocks.length === 1 && !document.querySelector('#mkArea .mkBlock[data-type="if"]') && /Deleted 2 blocks/.test($("mkNote").textContent), "drag it onto the shelf: deleted (with what's under it)");
    makerUndoNow(); await wait(30);
    check(makerThing(star.id).stacks[1].blocks.map((b) => b.type).join() === "start,if,move" && document.querySelector('#mkArea .mkBlock[data-type="if"]'), "Undo: they're back");
    // Nothing under the end blocks
    kind("control"); await wait(20);
    tap(document.querySelector('#mkArea .mkBlock[data-type="move"]')); await wait(20); // (the glowing line goes under it)
    tap(shelfBlock("win")); await wait(30);
    kind("move"); await wait(20);
    tap(shelfBlock("jump")); await wait(30);
    check(makerThing(star.id).stacks[1].blocks.slice(-1)[0].type === "win" && /Nothing can go under/.test($("mkNote").textContent), "after “show You win!”, nothing more can go (it says so)");

    // ----- Saving, and opening it again -----
    check(await until(() => /Saved/.test($("makerSaved").textContent), 6000), "it saves by itself");
    const saved = FB.drawings[game.id];
    check(saved.kind === "maker" && saved.state.scenes[0].things.length === 2 && Object.keys(saved.pictures).length === 2 && saved.state.scenes[0].things[0].stacks.length === 2 && saved.thumbnail.startsWith("data:image/"), "kept: the things, their pictures, the blocks and a small picture");
    $("makerTitle").value = "Star Jumper"; $("makerTitle").dispatchEvent(new Event("change"));
    $("makerBack").click();
    check(await until(() => currentScreen === "games" && document.querySelectorAll("#makerList .makerGame").length === 1), "Back: Maker, with the game in My games");
    check(/Star Jumper/.test($("makerList").textContent) && FB.drawings[game.id].title === "Star Jumper", "…with its new name");
    check(!(await Server.listDrawings()).some((d) => d.id === game.id), "games aren't in your drawings");
    document.querySelector("#makerList .makerGameOpen").click();
    check(await until(() => currentScreen === "maker" && document.querySelectorAll("#makerStage .makerThingOnStage").length === 2), "open it again: its things are there");
    check(makerCount(makerThing(star.id).stacks.flatMap((s) => s.blocks)) === makerCount(saved.state.scenes[0].things[0].stacks.flatMap((s) => s.blocks)) && document.querySelector('#mkArea .mkBlock[data-type="key"]'), "…and its blocks");
    // Delete a thing; Undo
    makerDeleteThing(ground.id); await wait(30);
    check(maker.state.scenes[0].things.length === 1 && !(Object.keys(maker.pictures).length > 1), "delete the ground (and its picture)");
    makerUndoNow(); await wait(30);
    check(maker.state.scenes[0].things.length === 2, "Undo: it's back");
    await closeMaker(); await wait(200);
    // Delete the game
    const more = document.querySelector("#makerList .makerGame .dotsButton");
    more.click(); await wait(20);
    [...document.querySelectorAll(".popMenu button")].find((b) => /Delete/.test(b.textContent)).click();
    check(await until(() => !FB.drawings[game.id] && /No games yet/.test($("makerHomeNote").textContent)), "⋮ → Delete: gone");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
