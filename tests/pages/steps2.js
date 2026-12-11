// Drives two Drawlab windows: A (sam) and B (alex)
const out = document.getElementById("out");
const log = (...a) => (out.textContent += a.join(" ") + "\n");
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const A = document.getElementById("a").contentWindow;
const B = document.getElementById("b").contentWindow;
const ev = (w, code) => w.eval(code);
const $ = (w, id) => w.document.getElementById(id);
const fill = (w, id, v) => ($(w, id).value = v);
const submit = (w, id) => $(w, id).requestSubmit();
const text = (w, id) => $(w, id).textContent;
async function menu(w, container, label, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return false;
  dots.click(); await wait(50);
  const item = [...w.document.querySelectorAll(".popMenu button")].find((b) => b.textContent.includes(label));
  if (!item) { w.eval("closeMenu()"); return false; }
  item.click(); await wait(400); return true;
}
function menuLabels(w, container, i = 0) {
  const dots = [...container.querySelectorAll(".dotsButton")][i];
  if (!dots) return "";
  dots.click();
  const l = [...w.document.querySelectorAll(".popMenu button")].map((b) => b.textContent).join("|");
  w.eval("closeMenu()");
  return l;
}
const lastMeta = (w) => { const m = [...w.document.querySelectorAll("#messageList [data-mine='1'] .metaLine")]; return m.length ? m[m.length - 1].textContent : ""; };
const buttonIn = (w, el, label) => [...el.querySelectorAll("button")].find((b) => b.textContent.includes(label));

async function signup(w, name, pw) {
  ev(w, "showLoginMode('signup')");
  fill(w, "loginName", name); fill(w, "loginPassword", pw); fill(w, "loginConfirm", pw);
  submit(w, "loginForm");
  await wait(400);
  await w.eval("openApp")("draw"); await wait(100);
}
// A pixel's colour on a window's canvas
const pixel = (w, x, y) => Array.from(ev(w, "pen").getImageData(x, y, 1, 1).data).join(",");

(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    check(ev(A, "currentScreen") === "home" && ev(B, "currentScreen") === "home", "both signed up");

    // ----- Profile picture -----
    const pic = document.createElement("canvas"); pic.width = 300; pic.height = 200;
    const pc = pic.getContext("2d"); pc.fillStyle = "#ff0000"; pc.fillRect(0, 0, 300, 200);
    const blob = await new Promise((r) => pic.toBlob(r, "image/png"));
    ev(A, "openAccountDialog()");
    const input = $(A, "avatarInput");
    const dt = new A.DataTransfer(); dt.items.add(new A.File([blob], "me.png", { type: "image/png" }));
    input.files = dt.files; input.dispatchEvent(new A.Event("change"));
    await wait(400);
    const me = S.users.find((u) => u.username === "sam");
    check(me.avatar && me.avatar.startsWith("data:image/jpeg") && /saved/.test(text(A, "accountMessage")), "profile picture saved");
    check($(A, "homeAvatar").querySelector("img") !== null, "picture shows on home page");
    $(A, "accountDialog").close();

    // ----- Friends -----
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(200);
    await wait(400);
    check(text(B, "friendsBadge") === "1", "B gets a live friend request");
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    check(/Your friends/.test(text(A, "friendList")) && /Your friends/.test(text(B, "friendList")), "friends both ways");
    check($(B, "friendList").querySelector("img") !== null, "B sees sam's picture");
    // ----- No chat on the Home page (Chat is in the menu), online dots -----
    check(!$(A, "homeChat") && $(A, "chatPanel").offsetWidth === 0 && $(A, "appNav").offsetWidth > 0, "Home has no chat panel (Chat is in the menu)");
    await wait(300); await ev(A, "refreshChats")();
    check(ev(A, "directChatWith")(ev(B, "currentUser").id) && ev(B, "directChatWith")(ev(A, "currentUser").id), "new friends get a private chat straight away (both see it)");
    const dotA = $(A, "friendList").querySelector(".onlineDot");
    check(dotA && dotA.dataset.online === "yes" && dotA.style.background.includes("46, 204, 64"), "green dot: alex is online (A's friend list)");
    await ev(B, "Server").iAmOffline(); // like closing Drawlab
    await ev(A, "refreshFriends")();
    const dotA2 = $(A, "friendList").querySelector(".onlineDot");
    check(dotA2 && dotA2.dataset.online === "no" && dotA2.style.background.includes("158, 158, 158"), "grey dot when alex leaves");
    await ev(B, "Server").iAmOnline(); await ev(A, "refreshFriends")();
    check($(A, "friendList").querySelector(".onlineDot").dataset.online === "yes", "green again when alex is back");

    // Nickname (A calls alex "Lex")
    A.prompt = () => "Lex";
    check(/Message.*Nickname.*Mute.*Unfriend.*Block/.test(menuLabels(A, $(A, "friendList"))), "friend ⋮ menu: Message, Nickname, Mute, Unfriend, Block");
    await menu(A, $(A, "friendList"), "Nickname");
    check(/Lex/.test(text(A, "friendList")) && !/Lex/.test(text(B, "friendList")), "nickname only for A");

    // ----- 1-to-1 chat -----
    await menu(A, $(A, "friendList"), "Message");
    check(/Lex/.test(text(A, "chatHeader")) && /Nickname.*Mute.*Unfriend.*Block.*Delete chat/.test(menuLabels(A, $(A, "chatHeader"))), "chat ⋮ menu: nickname, mute, unfriend, block, delete");
    fill(A, "messageInput", "hello alex"); submit(A, "messageForm"); await wait(400);
    check(text(B, "chatsBadge") === "1", "B gets unread badge");
    const chatId = ev(A, "openChatId");
    await ev(B, "openChat")(chatId); await wait(100);
    check(/hello alex/.test(text(B, "messageList")), "B reads it");

    // ----- Read / Delivered, unread numbers, mute -----
    await wait(400); await ev(A, "refreshChats")();
    check(lastMeta(A) === "Read", "A sees 'Read' under the message (" + lastMeta(A) + ")");
    ev(B, "closeOpenChat()"); await wait(300);
    fill(A, "messageInput", "one"); submit(A, "messageForm"); await wait(300);
    fill(A, "messageInput", "two"); submit(A, "messageForm"); await wait(700);
    const circle = B.document.querySelector("#chatList .unreadCount");
    check(circle && circle.textContent === "2" && text(B, "chatsBadge") === "2", "red circle shows 2 unread");
    check(A.document.querySelectorAll("#messageList .metaLine").length >= 3 && [...A.document.querySelectorAll("#messageList .metaLine")].filter((m) => m.textContent).length === 1, "only the last message has a status");
    check(lastMeta(A) === "Delivered", "A sees 'Delivered' (B got it, not read) (" + lastMeta(A) + ")");
    check(/Mute/.test(menuLabels(B, $(B, "chatList"))), "chat list row has ⋮ with Mute");
    await menu(B, $(B, "chatList"), "Mute"); await wait(200);
    check(!B.document.querySelector("#chatList .unreadCount") && text(B, "chatsBadge") === "" && !!B.document.querySelector("#chatList [aria-label=Muted]"), "muted: no red number, shows 🔕");
    await menu(B, $(B, "chatList"), "Unmute"); await wait(200);
    check(B.document.querySelector("#chatList .unreadCount") !== null, "unmuted: red number back");
    await ev(B, "openApp")("chat"); await wait(300); // (the menu's Chat)
    await ev(B, "openChat")(chatId); await wait(500);
    check(!B.document.querySelector("#chatList .unreadCount"), "opening the chat (in the Chat app) clears the number");
    await ev(B, "openApp")("draw"); await wait(300); // (back to Home, like before)
    await ev(A, "refreshChats")();
    check(lastMeta(A) === "Read", "then A sees 'Read'");

    // ----- Typing -----
    fill(A, "messageInput", "typing now"); $(A, "messageInput").dispatchEvent(new A.Event("input")); await wait(200);
    check(text(B, "typingNote") === "Sam is typing…" && text(A, "typingNote") === "", "B sees 'Sam is typing…', A doesn't see its own");
    fill(A, "messageInput", ""); $(A, "messageInput").dispatchEvent(new A.Event("input")); await wait(200);
    check(text(B, "typingNote") === "", "typing sign goes when A clears it");

    // ----- Edit -----
    const aMine = [...A.document.querySelectorAll("#messageList [data-mine='1'] .bubble")];
    aMine[aMine.length - 1].dispatchEvent(new A.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    check(/Edit/.test(A.document.querySelector(".popMenu").textContent) && /Unsend/.test(A.document.querySelector(".popMenu").textContent), "holding your message: Edit and Unsend");
    [...A.document.querySelectorAll(".popMenu button")].find((b) => b.textContent.includes("Edit")).click(); await wait(200);
    check($(A, "messageInput").value === "two" && $(A, "editBar").style.display === "flex", "editing: words in the box, edit bar shows");
    check(text(B, "typingNote") === "Sam is editing…", "B sees 'Sam is editing…'");
    fill(A, "messageInput", "two (fixed)"); submit(A, "messageForm"); await wait(500);
    check(/two \(fixed\)/.test(text(B, "messageList")) && /Edited/.test(text(B, "messageList")), "B sees the new words and 'Edited'");
    check(/Edited/.test(lastMeta(A)) && $(A, "editBar").style.display === "none", "A: '… · Edited' under it, edit bar gone (" + lastMeta(A) + ")");
    // B sends a photo
    const photo = new B.File([blob], "p.png", { type: "image/png" });
    await ev(B, "sendChatFile")(photo); await wait(500);
    check(S.messages.some((m) => m.file_kind === "image"), "photo message sent");
    check($(A, "messageList").querySelector("img") !== null, "A sees the photo live");
    log("   files right away:", Object.keys(S.files).length, "receipts:", JSON.stringify(S.receipts)); await wait(1500); log("   files after 1.5s:", Object.keys(S.files).length);
    check(Object.keys(S.files).length === 0, "photo deleted from server once A has it");
    await ev(A, "openChat")(chatId); await wait(300);
    check($(A, "messageList").querySelector("img") !== null, "A still sees it (saved in A's browser)");
    // Tap it: a window in the middle with the photo big
    const small = $(A, "messageList").querySelector('img[alt="Photo"]');
    small.click(); await wait(200);
    const bigPhoto = $(A, "chatPhotoBig");
    check($(A, "chatPhotoDialog").open && bigPhoto.src === small.src, "tap a photo: it opens big in the middle");
    check(/^(Lex|Alex)$/.test($(A, "chatPhotoFrom").textContent) && $(A, "chatPhotoSave").href === small.src, "...with who sent it and Save (" + $(A, "chatPhotoFrom").textContent + ")");
    await wait(200);
    check(bigPhoto.getBoundingClientRect().height > small.getBoundingClientRect().height && Math.round($(A, "chatPhotoDialog").getBoundingClientRect().width) === 900, "...bigger than in the chat (a large window)");
    $(A, "chatPhotoClose").click(); await wait(100);
    check(!$(A, "chatPhotoDialog").open, "Close closes it");
    await ev(B, "openChat")(chatId); await wait(300);
    check($(B, "messageList").querySelector("img") !== null, "B (sender) still sees it too");
    // a video
    const vid = new B.File([new Uint8Array(1000)], "v.mp4", { type: "video/mp4" });
    await ev(B, "sendChatFile")(vid);
    for (let i = 0; i < 50 && !$(A, "messageList").querySelector("video"); i++) await wait(100); // (up to 5 s on a busy computer)
    check($(A, "messageList").querySelector("video") !== null, "A sees the video");
    const big = new B.File([new Uint8Array(6 * 1024 * 1024)], "big.mp4", { type: "video/mp4" });
    await ev(B, "sendChatFile")(big);
    check(/5 MB/.test(text(B, "chatStatus")), "video over 5 MB refused");
    const odd = new B.File(["x"], "x.exe", { type: "application/x-msdownload" });
    await ev(B, "sendChatFile")(odd);
    check(/photos, and videos/.test(text(B, "chatStatus")), "other files refused");
    // a big photo gets shrunk to 1 MB or less
    const bigPic = document.createElement("canvas"); bigPic.width = 3000; bigPic.height = 2000;
    const bp = bigPic.getContext("2d"); for (let i = 0; i < 3000; i++) { bp.fillStyle = "hsl(" + (i * 37 % 360) + ",80%,50%)"; bp.fillRect(Math.random() * 3000, Math.random() * 2000, 80, 80); }
    const bigBlob = await new Promise((r) => bigPic.toBlob(r, "image/png"));
    const shrunk = await ev(B, "shrinkPhoto")(new B.File([bigBlob], "big.png", { type: "image/png" }));
    log("   big photo " + Math.round(bigBlob.size / 1024) + " KB -> " + Math.round(shrunk.file.size / 1024) + " KB " + shrunk.file.type);
    check(shrunk.file.size <= 1024 * 1024 && shrunk.file.type === "image/jpeg", "big photo shrunk to 1 MB or less");
    // dropping a photo into the chat
    const ddt = new B.DataTransfer(); ddt.items.add(new B.File([blob], "d.png", { type: "image/png" }));
    $(B, "chatsView").dispatchEvent(new B.DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer: ddt }));
    await wait(500);
    check(S.messages.filter((m) => m.file_kind === "image").length === 2, "dropped photo sent");
    // unsend
    const bBubbles = [...$(B, "messageList").querySelectorAll(".bubble")];
    bBubbles[0].dispatchEvent(new B.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    const otherMenu = B.document.querySelector(".popMenu");
    check(otherMenu && /Reply/.test(otherMenu.textContent) && !/Edit|Unsend/.test(otherMenu.textContent), "someone else's message: only react and reply (no Edit/Unsend)");
    B.eval("closeMenu()");
    const myB = bBubbles.filter((b) => b.closest("[data-mine='1']"));
    myB[0].dispatchEvent(new B.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    const pm = B.document.querySelector(".popMenu");
    check(pm && /Unsend/.test(pm.textContent) && !/Edit/.test(pm.textContent), "holding your photo: Unsend only");
    [...B.document.querySelectorAll(".popMenu button")].find((b) => b.textContent.trim() === "Unsend").click(); await wait(400);
    check($(A, "messageList").querySelectorAll(".bubble").length === $(B, "messageList").querySelectorAll(".bubble").length && !S.messages.some((m) => m.id === Number(myB[0].closest("[data-message-id]").dataset.messageId)), "unsend removes it for both");
    check(/hello alex/.test(text(A, "messageList")), "other messages stay");

    // ----- Group -----
    ev(A, "openGroupDialog()");
    fill(A, "groupName", "Art club");
    $(A, "groupFriends").querySelector("input").checked = true;
    submit(A, "groupForm"); await wait(400);
    const g = ev(A, "openChatId");
    check(/Delete group/.test(menuLabels(A, $(A, "chatHeader"))), "maker's ⋮ has Delete group");
    await ev(B, "refreshChats")(); await ev(B, "openChat")(g); await wait(100);
    check(!/Delete group/.test(menuLabels(B, $(B, "chatHeader"))) && /Leave group/.test(menuLabels(B, $(B, "chatHeader"))), "others can only leave");
    await ev(B, "sendChatFile")(new B.File([blob], "g.png", { type: "image/png" })); await wait(300);
    await menu(B, $(B, "chatHeader"), "Leave group");
    check(S.chats.some((c) => c.id === g), "group stays after one leaves");
    await ev(A, "refreshChats")(); await ev(A, "openChat")(g); await wait(100);
    await menu(A, $(A, "chatHeader"), "Leave group");
    check(!S.chats.some((c) => c.id === g) && !S.messages.some((m) => m.chat_id === g) && !Object.keys(S.files).some((p) => p.startsWith(g)), "last one out deletes group, messages and files");
    // maker deletes a group
    const g2 = await ev(A, "Server").createGroup("Temp", [ev(B, "currentUser").id]);
    await ev(A, "Server").sendMessage(g2, "bye", null);
    await ev(A, "refreshChats")(); await ev(A, "openChat")(g2); await wait(100);
    await menu(A, $(A, "chatHeader"), "Delete group");
    check(!S.chats.some((c) => c.id === g2) && !S.messages.some((m) => m.chat_id === g2), "maker deleted group + messages");

    // ----- At most 10 chats -----
    await ev(A, "refreshChats")();
    check(/up to 10 chats \(you have \d+\)/.test(text(A, "chatCount")), "chat list says how many chats you can have (" + text(A, "chatCount") + ")");
    const realChats = ev(A, "chats");
    ev(A, "chats = Array.from({ length: 10 }, (_, i) => chats[0] || { id: 'x' + i })");
    ev(A, "openGroupDialog()");
    check(!$(A, "groupDialog").open && /up to 10 chats/.test(text(A, "chatStatus")), "at 10 chats, New group says so");
    await ev(A, "refreshChats")();
    // ----- Delete a 1-to-1 chat -----
    await ev(B, "openChat")(chatId); await wait(100);
    await menu(B, $(B, "chatHeader"), "Delete chat");
    check(!S.chats.some((c) => c.id === chatId) && !S.messages.some((m) => m.chat_id === chatId) && Object.keys(S.files).length === 0, "1-to-1 chat deleted with messages + files");
    await ev(A, "refreshChats")();
    check(ev(A, "chats").length === 0, "gone for A too");

    // ----- Sharing a drawing + drawing together -----
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(300);
    const drawingId = ev(A, "currentDrawing").id;
    check(S.drawings[drawingId] && S.channels[drawingId] && S.channels[drawingId].length === 1, "new drawing saved + A in its live channel");
    await ev(A, "openShareDialog")(drawingId); await wait(200);
    check($(A, "shareFriends").querySelectorAll("input[type=checkbox]").length === 1, "share lists friends");
    $(A, "shareFriends").querySelector("input").checked = true;
    submit(A, "shareForm"); await wait(400);
    check(/Waiting for them/.test(text(A, "shareFriends")) && /Notifications/.test(text(A, "shareMessage")), "shared; waiting");
    check(S.messages.some((m) => /^🎨 Sam wants to draw ".+" with you!/u.test(m.body)), "a message to Alex in their chat: 'Sam wants to draw … with you!'");
    $(A, "shareDialog").close();
    await wait(400);
    check(!$(B, "inboxBox"), "no Inbox on the home page any more");
    check(await until(() => /^[1-9]/.test(B.document.querySelector(".noticeBadge").textContent)), "B: the bell has a red number (live)");
    check(await until(() => $(B, "noticeToast") && /Sam shared a drawing/.test(text(B, "noticeToast"))), "B: a pop-up like a message, with Accept and Decline");
    B.document.querySelector("#homePage .noticeButton").click(); await wait(300);
    check($(B, "noticePanel") && /Sam wants to draw ".+" with you/.test(text(B, "noticePanel")), "B's Notifications: 'Sam wants to draw … with you'");
    buttonIn(B, $(B, "noticePanel"), "Accept").click();
    check(await until(() => B.eval("currentScreen") === "editor" && B.eval("currentDrawing && currentDrawing.id") === drawingId), "Accept: the drawing opens");
    check(await until(() => /Shared by Sam/.test(text(B, "drawingList"))), "accepted: in B's drawings, 'Shared by Sam'");
    await B.eval("goHome")(); await wait(300);
    check(buttonIn(B, $(B, "drawingList"), "Leave") && !buttonIn(B, $(B, "drawingList"), "Delete"), "B can Leave, not Delete");
    await ev(B, "openSavedDrawing")(drawingId); await wait(600);
    check($(B, "chatPanel").parentElement.id === "bottomPanel", "in the editor, the chat is back in the bottom panel");
    log("   A sign:", JSON.stringify(text(A, "editingNow")), "B sign:", JSON.stringify(text(B, "editingNow")));
    check(/Lex is editing/.test(text(A, "editingNow")) && /Sam is editing/.test(text(B, "editingNow")), "each sees who's editing");
    check($(B, "editingNow").querySelector("img") !== null, "indicator shows sam's picture");

    // A draws a red line -> B sees it
    ev(A, "pen.save(); pen.globalCompositeOperation='source-over'; pen.fillStyle='#ff0000'; pen.fillRect(40,40,60,10); pen.restore(); layerChanged(canvas); saveState();");
    await wait(400);
    check(pixel(B, 60, 45) === "255,0,0,255", "B sees A's drawing");
    log("   A after line:", pixel(A, 60, 45)); ev(A, "window._origClear = clearCanvas; clearCanvas = function(){ window.parent.S.clears = (window.parent.S.clears||[]).concat(new Error().stack.split(\"\\n\").slice(1,5).join(\" <- \")); return window._origClear(); }");
    // A adds a shape -> B gets it
    ev(A, "makeShape('star', 200, 100)"); await wait(400);
    const bStars = () => ev(B, "document.querySelectorAll('.shapeItem[data-shape=\"star\"]').length");
    check(bStars() === 1, "B gets A's new shape");
    log("   A after star:", pixel(A, 60, 45));
    // B moves it -> A sees it moved
    ev(B, "const s=document.querySelector('.shapeItem[data-shape=\"star\"]'); s.style.left='300px'; saveState();"); await wait(400);
    check(ev(A, "document.querySelector('.shapeItem[data-shape=\"star\"]').style.left") === "300px", "A sees B's move");
    log("   clears:", (S.clears||[]).join(" ### "));
    log("   before erase A:", pixel(A, 50, 45), pixel(A, 90, 45), "B:", pixel(B, 50, 45), pixel(B, 90, 45));
    S.capture = []; for (const c of S.channels[drawingId]) { const h = c.handlers.change; c.handlers.change = (p) => { S.capture.push(p.patch ? [p.patch.x, p.patch.y, p.patch.image.length].join("/") : Object.keys(p).join(",")); h(p); }; }
    // B erases part of A's line -> A sees it
    ev(B, "pen.clearRect(40,40,30,10); layerChanged(canvas); saveState();"); await wait(400);
    log("   captured:", S.capture.join(" | "));log("   A pixels:", pixel(A, 50, 45), pixel(A, 90, 45), "B pixels:", pixel(B, 50, 45), pixel(B, 90, 45), "sent:", S.sent.join(" | "));
    check(pixel(A, 50, 45) === "0,0,0,0" && pixel(A, 90, 45) === "255,0,0,255", "A sees B's erasing");
    // Undo doesn't undo a friend's work
    check($(A, "undoButton").disabled === true, "A can't undo B's change");
    // A adds a sticker (new picture) -> B gets the picture
    ev(A, "makeSticker('😀', 100, 150)"); await wait(500);
    const bSticker = ev(B, "document.querySelector('.imageItem')");
    check(bSticker && ev(B, "pictureStore")[bSticker.dataset.picture], "B gets A's sticker picture");
    // drawing layers: A adds a layer and draws on it -> B gets the layer and the drawing
    ev(A, "addDrawingLayer(); pen.fillStyle='#00aa00'; pen.fillRect(300,40,20,20); layerChanged(canvas); saveState();"); await wait(500);
    check(ev(B, "drawLayers().length") === 2 && pixel(B, 310, 50) === "255,0,0,255" ? false : ev(B, "drawLayers().length") === 2, "a new layer shows for B too");
    check(ev(B, "Array.from(drawLayers()[1].getContext('2d').getImageData(310,50,1,1).data).join(',')") === "0,170,0,255", "A's drawing on the new layer shows for B");
    // layers: B sends the sticker to the back -> A sees the new order
    ev(B, "setTool('cursor'); selectItem(document.querySelector('.imageItem')); moveLayer(-Infinity);"); await wait(400);
    check(ev(A, "itemsInOrder()[0].classList.contains('imageItem')"), "layer order shows for A too");
    // B deletes the star -> gone for A
    ev(B, "selectItem(document.querySelector('.shapeItem[data-shape=\"star\"]')); deleteSelected();"); await wait(400);
    check(ev(A, "document.querySelectorAll('.shapeItem[data-shape=\"star\"]').length") === 0, "B's delete shows for A");
    // title
    fill(A, "drawingTitle", "Our picture"); $(A, "drawingTitle").dispatchEvent(new A.Event("input")); await wait(300);
    check($(B, "drawingTitle").value === "Our picture", "new name shows for B");
    // Both save; the saved drawing has everything
    await wait(500); await ev(A, "saveNow")(); await ev(B, "saveNow")();
    const saved = S.drawings[drawingId];
    log("   saved:", saved.title, saved.state.items.slice(0, 300));
    check(saved.title === "Our picture" && JSON.parse(saved.state.items).some((i) => i.kind === "image"), "saved drawing has both people's work");
    check(S.saves.filter((s) => s.startsWith("update")).length > 0, "saves update (not replace)");

    // B leaves the drawing -> indicator gone for A
    await ev(B, "goHome")(); await wait(300);
    check(text(A, "editingNow") === "", "A's indicator clears when B leaves");

    // ----- Block -----
    await ev(A, "refreshFriends")();
    await menu(A, $(A, "friendList"), "Block");
    check(/Blocked/.test(text(A, "friendList")) && /Unblock/.test(text(A, "friendList")), "A blocked B");
    ev(B, "showChatTab('friends')");
    fill(B, "friendName", "sam"); submit(B, "addFriendForm"); await wait(200);
    check(/Nobody has/.test(text(B, "friendMessage")), "blocked B can't send requests (looks like no such user)");
    buttonIn(A, $(A, "friendList"), "Unblock").click(); await wait(300);
    check(!/Blocked/.test(text(A, "friendList")), "unblocked");

    // B leaves shared drawing from the share dialog
    await ev(B, "openShareDialog")(drawingId); await wait(200);
    check(/Shared with you by Sam/.test(text(B, "shareIntro")) && $(B, "shareSubmit").style.display === "none", "non-owner can't share further");

    // ----- At most 20 drawings -----
    await ev(A, "goHome")(); await wait(200);
    check(/\(1 of 20\)/.test(text(A, "drawingCount")), "home shows (1 of 20)");
    check(/\(0 of 20\)/.test(text(B, "drawingCount")) || /\(0 of 20\)/.test((await ev(B, "refreshDrawingList")(), text(B, "drawingCount"))), "shared drawing doesn't count for B");
    for (let i = 0; i < 19; i++) S.drawings["x" + i] = { id: "x" + i, owner: ev(A, "currentUser").id, title: "x", state: { image: "", items: "[]", lineEnds: "[]" }, updated_at: new Date().toISOString() };
    await ev(A, "refreshDrawingList")();
    check(/\(20 of 20\)/.test(text(A, "drawingCount")), "(20 of 20)");
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(200);
    check(ev(A, "currentScreen") === "home" && /up to 20 drawings/.test(text(A, "homeMessage")), "21st: stays on home with a message");
  } catch (e) {
    log("ERROR", e.stack);
  }
  document.title = "DONE";
})();
