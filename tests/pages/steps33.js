// Lessons ("Try it" steps), the Help centre, and Stick Brawl practice
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const bubble = () => document.getElementById("tourBubble");
const bubbleTitle = () => (bubble() ? bubble().querySelector("b").textContent : "");
const nextBtn = () => [...bubble().querySelectorAll("button")].pop();
(async () => {
  try {
    log("INFO start"); FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(300);
    // ----- The tutorial card, and a chapter on its own -----
    localStorage.clear();
    window.sunriseNoTour = false;
    showApps(); await wait(200);
    check(await until(() => document.getElementById("tutorialOffer")), "Home: the tutorial card the first time (not a tour)");
    $("tutorialLater").click(); await wait(80);
    check(!bubble() && tourSeen("offer"), "Later: no tour, and it counts as offered");
    startTour("welcome"); await wait(80);
    check(/Welcome/.test(bubbleTitle()) && /^1 of 7/.test(bubble().querySelector("small").textContent) && bubble().querySelector(".tourProgress"), "a chapter on its own: step 1 of 7, with a progress bar");
    for (let i = 0; i < 6; i++) { nextBtn().click(); await wait(80); }
    check(/Help is always here/.test(bubbleTitle()) && document.getElementById("tourSpot").getBoundingClientRect().width > 10, "a step points at Help (in the menu)");
    check(/Got it/.test(nextBtn().textContent), "the last step (on its own): Got it");
    nextBtn().click(); await wait(80);
    check(!bubble() && tourSeen("welcome"), "the chapter counts as seen");
    // Going somewhere else in Sunrise stops a chapter
    startTour("welcome"); await wait(80);
    $("appNav").querySelector('[data-app="games"]').click();
    check(await until(() => currentScreen === "games", 3000) && await until(() => !bubble(), 2000), "going to another page stops the chapter");
    // The whole tutorial goes from page to page: Friends and chat (Chat) → With your friends (Home)
    startTutorial(lessons.findIndex((l) => l.tour === "chat"));
    check(await until(() => currentScreen === "chat" && bubble() && /Your chats/.test(bubbleTitle()), 5000), "the tutorial goes to Chat for its chapter");
    check(/Chapter 6 of 9: Friends and chat/.test(bubble().textContent), "…Chapter 6 of 9: Friends and chat");
    let guard = 0;
    while (bubble() && /Chapter 6/.test(bubble().textContent) && guard++ < 20) { nextBtn().click(); await wait(120); }
    check(await until(() => currentScreen === "home" && homeView === "dashboard" && bubble() && /Chapter 7 of 9/.test(bubble().textContent), 5000), "at the end of it: the Dashboard for chapter 7, The Dashboard and friends");
    endTour(true, true);
    // ----- How to draw: draw a line, pick a colour -----
    startLesson(lessons.find((l) => l.tour === "drawing"));
    check(await until(() => currentScreen === "editor" && bubble() && /How to draw/.test(bubbleTitle()), 5000), "How to draw: a new drawing, and the chapter starts");
    nextBtn().click(); await wait(80);
    check(/The brush/.test(bubbleTitle()) && /Draw a line/.test(bubble().textContent), "Try it: draw a line");
    $("stage").dispatchEvent(new PointerEvent("pointerup", { bubbles: true }));
    check(await until(() => /Nice/.test(bubble().textContent), 1500), "drawing on the page: Nice!");
    check(await until(() => /Colours/.test(bubbleTitle()), 3000), "…then it moves on by itself");
    $("brushColour").dispatchEvent(new Event("input", { bubbles: true }));
    check(await until(() => /Thick or thin/.test(bubbleTitle()), 3000), "picking a colour: on to the next");
    const before = bubbleTitle();
    nextBtn().click(); await wait(80);
    check(bubbleTitle() !== before && /Undo/.test(bubbleTitle()), "Skip this: skips a Try it step");
    bubble().querySelector(".tourSkip").click(); await wait(50);
    check(!bubble() && !document.getElementById("tourSpot"), "Stop: gone");
    await goHome(); await wait(300);
    // ----- The Help centre -----
    openHelp(); await wait(100);
    const help = $("helpDialog");
    check(help && help.open && help.querySelectorAll(".helpLesson").length === 9 && help.querySelectorAll("details").length === 26, "Help: the tutorial's 9 chapters and 26 'How do I…?' answers");
    check($("tutorialFromStart") && /tutorial/.test($("tutorialFromStart").textContent), "…and Start the tutorial from the beginning");
    check(help.querySelector("#lesson-welcome .helpDone") && !help.querySelector("#lesson-games .helpDone"), "…chapters you've done have a tick");
    check(/\d+ steps/.test(help.querySelector("#lesson-drawing").textContent), "…and say how many steps");
    help.querySelector("#lesson-games").click();
    check(await until(() => currentScreen === "games" && bubble() && /Pick a game/.test(bubbleTitle()), 5000), "a chapter goes to its part of Sunrise and starts there");
    check(document.querySelectorAll(".gameCard").length === 9 && $("game-stick"), "9 games, Stick Brawl among them");
    check(/^1 of /.test(bubble().querySelector("small").textContent), "(just that chapter: no Chapter number)");
    endTour(true, true);
    check(document.querySelectorAll(".helpButton").length === 3 && document.querySelector("#appNav .navHelp") && $("helpCentreButton") && $("shortcutHelpButton"), "Help buttons: every app's top bar, the menu, Account, and the shortcuts window");
    window.sunriseNoTour = true;
    // ----- Stick Brawl: practice against Sunrise -----
    showGamesApp(); await wait(100);
    $("game-stick").click(); await wait(200);
    const practise = document.querySelector(".stickPractice");
    check(practise && /Practise against Sunrise/.test(practise.textContent) && document.querySelectorAll(".guessChat").length === 0, "Stick Brawl: chats to pick, or practise");
    practise.click(); await wait(200);
    check(stick && stick.practice && Object.keys(stick.fighters).length === 2 && stick.frozen, "practice: you and Sunrise, a countdown first");
    check(await until(() => !stick.frozen, 4000), "…then Fight!");
    let bot = stick.fighters.bot;
    let me = stick.me;
    check(await until(() => me.ground && bot.ground, 3000), "both land on the island");
    // Run right with the keyboard
    const x0 = me.x;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowLeft", bubbles: true }));
    await wait(400);
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "ArrowLeft", bubbles: true }));
    check(me.x < x0 - 30, "arrow keys move you (" + Math.round(x0) + " → " + Math.round(me.x) + ")");
    // Jump
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space", bubbles: true }));
    // (watch for up to a second: when the computer is busy, the game's
    // frames come late, so one fixed moment can miss the jump)
    let jumped = false;
    for (let i = 0; i < 60 && !jumped; i++) { jumped = !me.ground && me.vy < 0; if (!jumped) await wait(16); }
    check(jumped, "Space jumps");
    await until(() => me.ground, 3000);
    // Punch Sunrise: stand right next to it
    botKeys = () => ({ keys: {}, pressed: {} }); /* (Sunrise's fighter stands still for this part) */ await until(() => bot.ground && me.ground, 3000); bot.vx = 0; me.hurt = 0; me.vx = 0; me.x = bot.x - 26; me.y = bot.y; me.face = 1; bot.safe = 0; me.rest = 0; me.move = null; s0 = bot.dmg;
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyJ", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyJ", bubbles: true }));
    check(await until(() => bot.dmg > s0, 1000), "J punches: Sunrise takes damage (" + bot.dmg + "%)");
    check(/0 wins/.test($("stickPlayers").textContent) && /Players \(2\)/.test(document.querySelector(".stickSide").textContent) && document.querySelectorAll("#stickStatus .stickWinDot").length === 6, "Players (2) with their wins; Game status: 3 win dots each");
    // (a fresh match for the rounds part: the checks above may have knocked you off already)
    startStickPractice(); await until(() => !stick.frozen, 4000);
    botKeys = () => ({ keys: {}, pressed: {} });
    me = stick.me; bot = stick.fighters.bot;
    check(/First to 3 wins/.test(document.querySelector(".stickHead").textContent) && /Round 1/.test(document.querySelector(".stickRoundChip").textContent) && document.querySelector(".stickHead .stickClock"), "the header: First to 3 wins, Round 1 and the round clock");
    check(document.querySelectorAll(".stickScores .stickScore").length === 2, "score chips on the arena (one each)");
    // Rounds: 1 life each round. Knock it off 3 times: 3 round wins (and a KO each time)
    await wait(300);
    const kosBefore = me.kos;
    for (let n = 1; n <= 3; n++) {
      check(await until(() => !stick.frozen && !stick.roundOver && stick.round === n, 6000), "round " + n + ": Fight!");
      bot.lastHitBy = currentUser.id; bot.lastHitAt = Date.now(); bot.safe = 0; bot.y = 3000;
      check(await until(() => stick.wins[currentUser.id] === n, 2000), "…knocked off once (1 life): you win round " + n);
      if (n < 3) check(/You win round/.test(stick.cover.textContent) && bot.lives === 0, "…'You win round " + n + "!', Sunrise is out until the next round");
      if (n === 1) check(await until(() => stick.round === 2 && bot.lives === 1 && bot.dmg === 0, 4500), "the next round starts by itself: everyone back, no damage");
    }
    check(me.kos - kosBefore === 3, "a KO for you each time");
    check(await until(() => stick.over && /You win!/.test(stick.cover.textContent)), "first to 3: You win! (the winner card)");
    check(/\d KO/.test(stick.cover.textContent) && /3 wins/.test(stick.cover.textContent) && /knocked/.test($("stickFeed").textContent), "…with wins and KOs, and the feed says who knocked who off");
    check(gameBests()["stick-best"] === 1, "wins are counted (Games menu: 'Wins: 1')");
    check([...stick.controls.querySelectorAll("button")].some((b) => /Play again/.test(b.textContent)) && /Practice solo/.test(stick.controls.textContent) && /Invite friends/.test(stick.controls.textContent), "the bar under the arena: Practice solo, Invite friends, Play again");
    // Touch buttons
    const pads = document.querySelectorAll(".stickPad");
    check(pads.length === 6, "6 buttons for touch screens: left, drop, right, kick, punch, jump");
    showGameMenu(); await wait(50);
    check(!stick && /Wins: 1/.test($("game-stick").textContent), "leaving stops it; the card shows your wins");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
let s0 = 0;
