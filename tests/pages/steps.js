const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
(async () => {
  try {
    check(/aren't set up yet/.test($("loginError").textContent), "setup message when no keys");
    // Make an old local account to move later
    database = await openDatabase();
    await dbPut("users", { username: "oldsam", displayName: "OldSam", salt: "s1", hash: hashPassword("pass1", "s1"), created: 1 });
    const oldState = { image: canvas.toDataURL(), items: "[]", lineEnds: "[]" };
    await dbPut("drawings", { id: "dold1", owner: "oldsam", title: "Old picture", state: oldState, pictures: {}, thumb: "data:image/jpeg;base64,xx", updated: 1 });

    addUser("alex", "alex@drawlab.invalid", "alexpass1");
    addUser("bob", "bob@x.com", "bobpass12");

    // --- Sign up validation ---
    showLoginMode("signup");
    check($("loginNameLabel").style.display === "" && $("loginConfirmLabel").style.display === "" && $("loginEmailLabel").style.display === "none", "signup: username + confirm, no email");
    fill("loginName", "a b"); fill("loginEmail", "sam@x.com"); fill("loginPassword", "password1"); fill("loginConfirm", "password1");
    submit("loginForm"); await wait(50);
    check(/Usernames are/.test($("loginError").textContent), "bad username refused");
    fill("loginName", "Sam_W"); fill("loginPassword", "short"); fill("loginConfirm", "short");
    submit("loginForm"); await wait(50);
    check(/at least 8/.test($("loginError").textContent), "short password refused");
    fill("loginName", "ALEX"); fill("loginPassword", "password1"); fill("loginConfirm", "password1");
    submit("loginForm"); await wait(100);
    check(/taken/.test($("loginError").textContent), "taken username refused");
    fill("loginName", "Sam_W"); fill("loginPassword", "password1"); fill("loginConfirm", "password2");
    submit("loginForm"); await wait(50);
    check(/don't match/.test($("loginError").textContent), "mismatch refused");
    fill("loginPassword", "password1"); fill("loginConfirm", "password1");
    submit("loginForm"); await wait(400); await openApp("draw"); await wait(100);
    check(currentScreen === "home" && $("homeUserName").textContent === "Sam_W" && FB.me.email === "sam_w@drawlab.invalid", "signed up without email -> home");
    check($("moveLocalButton").style.display === "", "move button shows (old account here)");
    check($("loginPassword").value === "", "password box emptied");

    // --- Move old drawings ---
    openMoveDialog();
    fill("moveName", "oldsam"); fill("movePassword", "wrong");
    submit("moveForm"); await wait(100);
    check(/Wrong username or password/.test($("moveMessage").textContent), "move: wrong password refused");
    fill("movePassword", "pass1");
    submit("moveForm"); await wait(500);
    check(/Moved 1 drawing/.test($("moveMessage").textContent), "move: done message");
    check(Object.values(FB.drawings).some((d) => d.title === "Old picture" && d.owner === FB.me.id), "move: drawing online");
    check((await dbGet("users", "oldsam")) === undefined && (await dbGet("drawings", "dold1")) === undefined, "move: removed locally");
    check($("moveLocalButton").style.display === "none", "move button hides after");
    $("moveDialog").close();
    check($("drawingList").children.length === 1, "home lists moved drawing");

    // --- Template + saving ---
    await startFromTemplate(templates.find((t) => t.title === "Birthday card"));
    check(currentScreen === "editor", "template opens editor");
    const id = currentDrawing.id;
    check(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id), "drawing id is a UUID");
    check(FB.drawings[id] && FB.saves[FB.saves.length - 1].includes("pictures"), "first save sends pictures");
    makeShape("star", 50, 50); saveState(); await saveNow();
    check(!FB.saves[FB.saves.length - 1].includes("pictures"), "next save skips unchanged pictures");
    makeSticker("😀", 80, 80); saveState(); await saveNow();
    check(FB.saves[FB.saves.length - 1].includes("pictures"), "new sticker sends pictures");
    $("drawingTitle").value = "My card"; $("drawingTitle").dispatchEvent(new Event("input"));
    await saveNow();
    check(FB.drawings[id].title === "My card", "title saved");

    // save failure shows a warning and retries
    const realSave = Server.saveDrawing;
    Server.saveDrawing = async () => { throw new TypeError("Failed to fetch"); };
    saveState(); await saveNow();
    check(/Offline: kept on this device|Not saved yet/.test($("saveStatus").textContent) && autosaveTimer !== null, "offline save warns + retries");
    Server.saveDrawing = realSave;
    await saveNow();
    check($("saveStatus").textContent === "Saved", "saves when back online");

    // reopen from server
    await goHome();
    check($("drawingList").children.length === 2, "home lists 2 drawings");
    await openSavedDrawing(id);
    check(document.querySelectorAll(".canvasItem").length > 3, "reopened with items");
    // (on a computer, the chat is the right-hand panel's Chat tab: open it, like a person would)
    $("sideTabChat").click();
    check(document.body.classList.contains("sideChat") && $("bottomPanel").offsetHeight > 200, "the Chat tab shows the chat beside the drawing");
    const strip = $("toolRow").getBoundingClientRect(), side = $("bottomPanel").getBoundingClientRect(), drawing = $("canvasBox").getBoundingClientRect();
    check(strip.left < 10 && strip.height > strip.width && drawing.left >= strip.right - 1 && side.left >= drawing.right - 1 && side.right > innerWidth - 10, "computer: the tools down the left, the drawing, the panel on the right");
    saveState(); await saveNow();
    check(!FB.saves[FB.saves.length - 1].includes("pictures"), "reopened drawing doesn't resend pictures");

    // --- Friends ---
    showChatTab("friends");
    fill("friendName", "nobody"); submit("addFriendForm"); await wait(50);
    check(/Nobody has/.test($("friendMessage").textContent), "unknown friend");
    fill("friendName", "Alex"); submit("addFriendForm"); await wait(100);
    check(/Request sent/.test($("friendMessage").textContent) && /Waiting/.test($("friendList").textContent), "request sent + waiting");
    // bob asks us
    FB.friendships.push({ requester: userBy((u) => u.username === "bob").id, addressee: FB.me.id, status: "pending" });
    FB.handlers.friendship(); await wait(450);
    check($("friendsBadge").textContent === "1" && /Friend requests/.test($("friendList").textContent), "incoming request + badge");
    [...$("friendList").querySelectorAll("button")].find((b) => b.textContent.includes("Accept")).click();
    for (let i = 0; i < 30 && $("friendsBadge").textContent !== ""; i++) await wait(100); // (accepting also makes your chat: up to 3 s on a busy computer)
    check($("friendsBadge").textContent === "" && /Your friends/.test($("friendList").textContent), "accepted bob");
    // alex accepts
    FB.friendships.find((f) => f.addressee === userBy((u) => u.username === "alex").id).status = "accepted";
    FB.handlers.friendship(); await wait(450);
    check(!/Waiting/.test($("friendList").textContent), "alex now a friend");

    // --- 1-to-1 chat ---
    const alexRow = [...$("friendList").children].find((r) => r.textContent.includes("@alex"));
    alexRow.querySelector(".dotsButton").click(); [...document.querySelectorAll(".popMenu button")].find((b) => b.textContent.includes("Message")).click(); await wait(150);
    check($("chatsView").style.display === "flex" && $("chatHeader").textContent.includes("alex"), "chat with alex opens");
    const chatA = openChatId;
    fill("messageInput", "hi alex <img src=x onerror=alert(1)>"); submit("messageForm"); await wait(100);
    const bubbles = () => $("messageList").querySelectorAll(".bubble");
    check(bubbles().length === 1 && bubbles()[0].textContent.includes("<img") && !$("messageList").querySelector("img"), "sent; HTML shown as text");
    await incoming("alex", chatA, "hey sam!"); await wait(400);
    check(bubbles().length === 2 && $("chatsBadge").textContent === "", "incoming message shows in open chat, not unread");
    // a message in another chat = unread badge
    const bobId = userBy((u) => u.username === "bob").id;
    FB.me = userBy((u) => u.username === "sam_w");
    const chatB = await Server.startDirectChat(bobId);
    await refreshChats();
    await incoming("bob", chatB, "yo"); await wait(450);
    check($("chatsBadge").textContent === "1" && document.querySelector("#chatList .unreadCount") && document.querySelector("#chatList .unreadCount").textContent === "1", "red number for bob's chat");
    await openChat(chatB); await wait(50);
    await refreshChats();
    check($("chatsBadge").textContent === "", "opening clears unread");

    // --- Group ---
    openGroupDialog();
    submit("groupForm"); await wait(50);
    check(/name/.test($("groupMessage").textContent), "group needs name");
    fill("groupName", "Art club"); submit("groupForm"); await wait(50);
    check(/Tick/.test($("groupMessage").textContent), "group needs friends");
    $("groupFriends").querySelector("input").checked = true;
    submit("groupForm"); await wait(200);
    check(!$("groupDialog").open && $("chatHeader").textContent.includes("Art club") && $("chatHeader").querySelector(".dotsButton"), "group made + opened");
    check($("chatHeader").querySelector("select") !== null, "can add the other friend");
    const g = openChatId;
    await incoming("alex", g, "hello group"); await wait(400);
    check($("messageList").textContent.includes("alex") && $("messageList").textContent.includes("hello group"), "group shows sender name");

    // keyboard shortcuts don't fire while typing a message
    setTool("cursor"); $("messageInput").focus();
    $("messageInput").dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    check(tool === "cursor", "typing b in chat doesn't pick brush");

    // --- Account ---
    await goHome();
    openAccountDialog();
    fill("deleteAccountName", "wrong"); submit("deleteAccountForm"); await wait(50);
    check(/Type your username/.test($("accountMessage").textContent), "delete needs username");
    fill("newPassword", "newpassword"); fill("newPasswordConfirm", "newpassword"); submit("passwordForm"); await wait(50);
    check(/Password changed/.test($("accountMessage").textContent), "password changed");
    $("accountDialog").close();

    // --- Log out, log in with username ---
    await logOut();
    check(currentScreen === "login" && $("chatList").innerHTML === "" && /Log in to chat/.test($("chatHeader").textContent), "logged out, chat cleared");
    check($("loginEmailLabel").style.display === "none" && /Username or email/.test($("loginNameText").textContent), "login asks username or email");
    fill("loginName", "SAM_W"); fill("loginPassword", "password1"); submit("loginForm"); await wait(100);
    check(/Wrong username or password/.test($("loginError").textContent), "old password refused");
    fill("loginName", "SAM_W"); fill("loginPassword", "newpassword"); submit("loginForm"); await wait(300); await openApp("draw"); await wait(100);
    check(currentScreen === "home" && $("drawingList").children.length === 2, "logged in with username (any case)");

    // --- Optional email ---
    openAccountDialog();
    check(/No email yet/.test($("emailNow").textContent) && $("emailButton").textContent === "Add email", "account says no email");
    fill("newEmail", "nope"); submit("emailForm"); await wait(50);
    check(/Type your email/.test($("accountMessage").textContent), "bad email refused");
    fill("newEmail", "x@drawlab.invalid"); submit("emailForm"); await wait(50);
    check(/Type your email/.test($("accountMessage").textContent), "pretend email refused");
    fill("newEmail", "Sam@Example.com"); submit("emailForm"); await wait(100);
    check(/Email saved/.test($("accountMessage").textContent) && /sam@example.com/.test($("emailNow").textContent) && $("emailButton").textContent === "Change email", "email added");
    $("accountDialog").close();
    await logOut();
    fill("loginName", "sam_w"); fill("loginPassword", "newpassword"); submit("loginForm"); await wait(100);
    check(/log in with your email/.test($("loginError").textContent), "username login hints to use email");
    fill("loginName", "sam@example.com"); fill("loginPassword", "newpassword"); submit("loginForm"); await wait(300); await openApp("draw"); await wait(100);
    check(currentScreen === "home", "logged in with email");
    showLoginMode("forgot");
    check($("loginEmailLabel").style.display === "" && $("loginNameLabel").style.display === "none", "forgot asks for email");
    showScreen("home");

    // screenshots
    await openSavedDrawing(id);
    showChatTab("chats");
    await refreshChats();
    await openChat(chatA);
    showSideTab("chat");
    document.title = "READY";
  } catch (e) {
    log("ERROR", e.stack);
    document.title = "READY";
  }
})();
