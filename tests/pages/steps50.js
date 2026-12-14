// Doodles, stickers, Spot the Difference (A sam, B alex)
const out = document.getElementById("out");
const log = (...a) => (out.textContent += a.join(" ") + "\n");
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const A = document.getElementById("a").contentWindow;
const B = document.getElementById("b").contentWindow;
const ev = (w, code) => w.eval(code);
const $ = (w, id) => w.document.getElementById(id);
const fill = (w, id, v) => ($(w, id).value = v);
const submit = (w, id) => $(w, id).requestSubmit();
const text = (w, id) => ($(w, id) ? $(w, id).textContent : "");
const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
function holdMenu(w, bubble) { bubble.dispatchEvent(new w.MouseEvent("contextmenu", { bubbles: true, cancelable: true })); return w.document.querySelector(".popMenu"); }
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); w.tellUser = async () => {}; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const chatId = await A.eval("Server.startDirectChat")(alexId);
    for (const w of [A, B]) { await w.eval("refreshChats")(); await w.eval("openApp")("chat"); await w.eval("openChat")(chatId); }
    await wait(400);

    // ----- Doodles -----
    check($(A, "doodleButton") && /doodle/.test($(A, "doodleButton").title), "the chat: a pencil button (doodle or sticker)");
    $(A, "doodleButton").click(); await wait(50);
    const doodle = [...A.document.querySelectorAll(".popMenu button")].find((b) => /Draw a doodle/.test(b.textContent));
    check(doodle && [...A.document.querySelectorAll(".popMenu button")].some((b) => /Send a sticker/.test(b.textContent)), "…Draw a doodle, or Send a sticker");
    doodle.click();
    await until(() => $(A, "padDialog") && $(A, "padDialog").open);
    check(/Draw a doodle/.test(text(A, "padTitle")), "Draw a doodle: a window to draw in");
    $(A, "padDialog").pad.addRemote("d1", "#1c7ed6", 20, [[100, 100], [600, 450]], true);
    $(A, "padSend").click();
    check(await until(() => S.messages.some((m) => m.chat_id === chatId && m.sender === samId && m.file_kind === "image")), "Send doodle: it goes as a picture");
    check(await until(() => B.document.querySelector("#messageList img")), "Alex sees it");

    // ----- Stickers -----
    await A.eval("startFromTemplate")(ev(A, "templates")[0]); await wait(600);
    ev(A, "pen.fillStyle = '#e03131'; pen.fillRect(200, 150, 120, 80); layerChanged(canvas)");
    await A.eval("makeStickerFromDrawing")();
    check(await until(() => (S.stickers || []).filter((s) => s.owner === samId).length === 1), "Save Picture → Make a sticker: a sticker");
    const sticker = S.stickers[0];
    const img = new A.Image(); img.src = sticker.picture; await img.decode();
    check(img.width <= 256 && img.width >= 100 && Math.abs(img.width / img.height - 1.5) < 0.1, "…the drawing without the empty space round it (" + img.width + "×" + img.height + ")");
    check($(A, "makeStickerButton") && /Make a sticker/.test(text(A, "makeStickerButton")), "(the button is in Save Picture)");
    check(A.document.querySelector("#stickerList .myStickerButton"), "Insert → Stickers: yours are first");
    const items = ev(A, "document.querySelectorAll('.canvasItem').length");
    A.document.querySelector("#stickerList .myStickerButton").click(); await wait(400);
    check(ev(A, "document.querySelectorAll('.canvasItem').length") === items + 1, "tap it: it goes in the drawing");
    await A.eval("goHome")(); await A.eval("openApp")("chat"); await A.eval("openChat")(chatId); await wait(300);
    const before = S.messages.length;
    ev(A, "openStickerPicker()"); await wait(100);
    check($(A, "stickerPickDialog").open && A.document.querySelectorAll("#stickerPickList .stickerChoice").length === 1, "Send a sticker: your stickers");
    A.document.querySelector("#stickerPickList .stickerChoice").click();
    check(await until(() => S.messages.length === before + 1 && S.messages[S.messages.length - 1].file_kind === "image"), "tap one: it's sent");
    check(await until(() => B.document.querySelectorAll("#messageList img").length >= 2), "Alex gets it");
    const theirs = [...B.document.querySelectorAll("#messageList .bubble")].filter((b) => b.querySelector("img")).pop();
    const pop = holdMenu(B, theirs);
    const save = [...pop.querySelectorAll("button")].find((b) => /Save as sticker/.test(b.textContent));
    check(save, "Alex holds it: Save as sticker");
    save.click();
    check(await until(() => (S.stickers || []).some((s) => s.owner === alexId)), "…it's in Alex's stickers");
    ev(A, "openStickerPicker()"); await wait(100);
    A.document.querySelector("#stickerPickList .stickerRemove").click();
    check(await until(() => !(S.stickers || []).some((s) => s.owner === samId)), "✕ deletes a sticker");
    $(A, "stickerPickDialog").close();
    // Read aloud: in a message's menu
    let said = null; A.readAloud = (w) => (said = w); A.canReadAloud = () => true;
    fill(A, "messageInput", "Hello there"); submit(A, "messageForm"); await wait(300);
    const mine = [...A.document.querySelectorAll("#messageList .bubble")].find((b) => /Hello there/.test(b.textContent));
    const pop2 = holdMenu(A, mine);
    const read = [...pop2.querySelectorAll("button")].find((b) => /Read aloud/.test(b.textContent));
    check(read, "hold a message: Read aloud");
    read.click(); await wait(50);
    check(said === "You said: Hello there", "…it reads it out (" + said + ")");

    // ----- Spot the Difference -----
    for (const w of [A, B]) await w.eval("openApp")("games");
    await wait(300);
    check($(A, "game-spot") && /Spot the Difference/.test(text(A, "game-spot")) && /New/.test(text(A, "game-spot")), "Games: Spot the Difference (with friends, new)");
    ev(A, "joinSpotRoom")(chatId); await wait(100); ev(B, "joinSpotRoom")(chatId);
    check(await until(() => ev(A, "spot.here.length") === 2 && ev(B, "spot.here.length") === 2), "both in the room");
    $(A, "spotStart").click();
    check(await until(() => ev(B, "spot.round") && /Sam is drawing/.test(text(B, "spotWord"))), "Start: Sam is the artist (Alex waits)");
    check(!ev(A, "spot.pad.locked") && ev(B, "spot.pad.locked") && $(A, "spotDone"), "only the artist draws (with Done drawing)");
    ev(A, "spot.pad").addRemote("p1", "#2f9e44", 30, [[100, 300], [300, 300]], true);
    $(A, "spotDone").click(); await wait(100);
    check(/change a few things/.test(text(A, "spotWord")) && ev(A, "spot.round.phase") === "change", "Done drawing: now change a few things");
    check(await until(() => /changing/.test(text(B, "spotWord"))), "Alex sees Sam is changing it");
    $(A, "spotDone").click(); await wait(100);
    check(/Change at least one thing/.test(text(A, "spotStatus")), "no changes: says so");
    ev(A, "spot.pad").addRemote("p2", "#e03131", 40, [[600, 120], [650, 160]], true);
    $(A, "spotDone").click();
    check(await until(() => ev(B, "spot.round.phase") === "find" && B.document.querySelectorAll("#spotPair .spotPicture img").length === 2), "Alex sees both pictures");
    const regions = ev(B, "spot.round.regions");
    check(regions.length === 1 && regions[0].x > 0.6 && regions[0].y < 0.4, "Sunrise found the one change (top right)");
    check(/Find 1 difference!/.test(text(B, "spotWord")), "Find the differences!");
    const tap = (fx, fy) => { const box = B.document.querySelector('#spotPair .spotPicture[data-which="After"]'); const r = box.querySelector("img").getBoundingClientRect(); box.dispatchEvent(new B.MouseEvent("click", { bubbles: true, clientX: r.left + fx * r.width, clientY: r.top + fy * r.height })); };
    tap(0.1, 0.9); await wait(50);
    check(/Not there/.test(text(B, "spotStatus")) && B.document.querySelector("#spotPair.spotWrong"), "a wrong tap: Not there! (a moment to wait)");
    ev(B, "spot.round.waitUntil = 0");
    tap(regions[0].x + regions[0].w / 2, regions[0].y + regions[0].h / 2);
    check(await until(() => /You win!/.test(text(B, "spotWord"))), "tap the change: found them all, and it ends: You win!");
    check(B.document.querySelector(".spotRing.found"), "(a green circle round it)");
    check(await until(() => /Alex wins!/.test(text(A, "spotWord"))), "Sam sees Alex won");
    check(/Play again/.test(text(A, "spotStart")), "Play again");
    $(A, "spotStart").click();
    check(await until(() => /Alex is drawing|Draw a picture/.test(text(A, "spotWord")) && ev(A, "spot.round.artist") === alexId), "Play again: Alex is the artist now");
    check(ev(A, "liveInviteGame")("🎮 Come and play Spot the Difference with me! Open Games → Spot the Difference → Alex.") === "Spot the Difference", "invites work for it");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
