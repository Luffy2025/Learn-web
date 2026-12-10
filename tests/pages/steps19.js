// Games app: Speed Sketch, Trace It, Memory Draw (on your own)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
// Draw a line through points (in board pixels, 800 × 600)
function drawOnPad(points) {
  const ink = document.querySelector(".padInk");
  const r = ink.getBoundingClientRect();
  const at = ([x, y]) => [r.left + (x * r.width) / 800, r.top + (y * r.height) / 600];
  ink.dispatchEvent(PE("pointerdown", ...at(points[0])));
  for (const p of points.slice(1)) ink.dispatchEvent(PE("pointermove", ...at(p)));
  ink.dispatchEvent(PE("pointerup", ...at(points[points.length - 1])));
}
const inkAt = (x, y) => document.querySelector(".padInk").getContext("2d").getImageData(x, y, 1, 1).data[3] > 0;
const guideHas = () => { const d = document.querySelector(".padGuide").getContext("2d").getImageData(0, 0, 800, 600).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; };
const button = (label) => [...document.querySelectorAll("#gamesBody button")].find((b) => b.textContent.includes(label));
const score = () => Number($("gameScore").textContent);
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn();
    const gamesInMenu = $("appNav").querySelector('[data-app="games"]'); // (the menu: no Apps page any more)
    check(!!gamesInMenu && /Games/.test(gamesInMenu.textContent), "the menu has Games");
    gamesInMenu.click(); await wait(200);
    check(currentScreen === "games" && $("gamesApp").style.display === "flex" && appMode === "games" && /app=games/.test(location.search), "Games opens (its own address: ?app=games)");
    check(document.querySelectorAll(".gameCard").length === 7 && /Draw & Guess/.test($("gamesBody").textContent), "7 games");

    // ----- Speed Sketch -----
    $("game-speed").click(); await wait(100);
    check(document.querySelector(".bigPrompt").textContent.length > 2, "Speed Sketch: a prompt");
    button("30 s").click();
    drawOnPad([[100, 100], [200, 200]]);
    check(!inkAt(150, 150), "can't draw before Start");
    $("speedStart").click(); await wait(2400);
    drawOnPad([[100, 100], [300, 300], [500, 120]]);
    check(inkAt(200, 200), "3, 2, 1, Go!: now you can draw");
    check(/0:[23]\d/.test(document.querySelector(".gameClock").textContent), "the clock counts down from 0:30 (" + document.querySelector(".gameClock").textContent + ")");
    const prompt = document.querySelector(".bigPrompt").textContent;
    $("speedDone").click(); await wait(100);
    drawOnPad([[600, 500], [700, 550]]);
    check(!inkAt(650, 525) && /Time's up/.test(document.querySelector(".gameClock").textContent), "done: the board stops");
    $("speedSave").click(); await wait(800);
    check(currentScreen === "editor" && currentDrawing.title === "Speed sketch: " + prompt && appMode === "draw", "Save to my drawings: opens in Draw with its name");
    check(pen.getImageData(Math.round(200 * canvas.width / 800), Math.round(200 * canvas.height / 600), 1, 1).data[3] > 0, "...with your sketch in it");
    await openApp("games"); await wait(100);

    // ----- Trace It -----
    openTraceIt("circle"); await wait(100);
    check(guideHas() && /Circle/.test($("gamesBody").textContent), "Trace It: a faint circle");
    const circle = []; for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2; circle.push([400 + 190 * Math.cos(a), 300 + 190 * Math.sin(a)]); }
    drawOnPad(circle);
    $("traceDone").click(); await wait(100);
    check(score() >= 90, "a neat trace scores high (" + score() + ")");
    check(document.querySelectorAll("#gamesBody .stars .ic").length === 3 && /best yet/.test($("gamesBody").textContent), "3 stars, your best yet");
    button("Try again").click(); await wait(100);
    drawOnPad([[50, 50], [120, 80], [60, 140]]);
    $("traceDone").click(); await wait(100);
    check(score() < 30, "a scribble in the corner scores low (" + score() + ")");
    button("Try again").click(); await wait(100);
    drawOnPad(circle.slice(0, 40));
    $("traceDone").click(); await wait(100);
    check(score() > 30 && score() < 80, "a third of the circle: in between (" + score() + ")");
    openTraceIt("star"); await wait(50);
    $("traceDone").click(); await wait(50);
    check(score() === 0, "nothing drawn: 0");

    // ----- Memory Draw -----
    openMemoryDraw("hard"); await wait(100);
    drawOnPad([[100, 100], [200, 200]]);
    check(!inkAt(150, 150) && !guideHas(), "Memory Draw: nothing shows yet, can't draw");
    $("memoryShow").click(); await wait(200);
    check(guideHas(), "Show me: the picture shows");
    await wait(3200);
    check(!guideHas() && /Now draw it/.test(document.querySelector(".gameClock").textContent), "after 3 seconds (hard) it's gone");
    // Draw it from memory: right shape, but smaller and in another place
    const shape = gameNow.shape;
    for (const line of shape.lines()) drawOnPad(line.map(([x, y]) => [150 + x * 0.6, 80 + y * 0.6]));
    $("memoryDone").click(); await wait(100);
    check(score() >= 75, "the right shape, smaller and moved, still scores well (" + score() + ", " + shape.name + ")");
    check($("gamesBody").textContent.includes("It was: " + shape.name), "it says what it was");
    // A different shape scores lower
    openMemoryDraw("easy"); await wait(50); $("memoryShow").click(); await wait(5300);
    const other = gameShapes.find((s) => s.id === (gameNow.shape.id === "lightning" ? "circle" : "lightning"));
    for (const line of other.lines()) drawOnPad(line);
    $("memoryDone").click(); await wait(100);
    check(score() < 70, "the wrong shape scores lower (" + score() + ": drew " + other.name + ", was " + gameNow.shape.name + ")");

    // ----- Back to the list, bests -----
    button("Games").click(); await wait(100);
    check(gameNow === null && /Best: \d+/.test($("game-trace").textContent) && /Best: \d+/.test($("game-memory").textContent), "back to the list: your best scores show");
    openSpeedSketch(); $("speedStart").click(); await wait(300);
    $("appNav").querySelector('[data-app="draw"]').click(); await wait(2500); // (the menu's Home)
    check(currentScreen === "home" && gameNow === null, "leaving stops the game (no clock running)");
    log("DONE");
  } catch (e) { log("ERROR " + e.stack); }
})();
