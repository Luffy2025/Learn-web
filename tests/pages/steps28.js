// Phone-sized screens (600 pixels wide): the editor's side panel, the Chat app
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0 && r.left < innerWidth && getComputedStyle(el).visibility !== "hidden"; };
(async () => {
  try {
    // (the test's own log wraps, so its long lines don't make the page wider)
    const wrapLog = document.createElement("style"); wrapLog.textContent = "#out { white-space: pre-wrap; overflow-wrap: anywhere }"; document.head.appendChild(wrapLog);
    log("INFO window " + innerWidth + " × " + innerHeight);
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    const alex = addUser("alex", "alex@drawlab.invalid", "password2");
    FB.friendships.push({ requester: FB.me.id, addressee: alex.id, status: "accepted" });
    await afterLogIn();
    // ----- Editor -----
    await openApp("draw"); await wait(300);
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    check(!shown($("leftPanel")) && shown($("panelButton")), "phone: the side panel is tucked away, with a Layers button");
    check(document.documentElement.scrollWidth <= innerWidth, "nothing sticks out sideways (" + document.documentElement.scrollWidth + ")");
    const box = $("canvasBox").getBoundingClientRect();
    check(box.width > innerWidth * 0.85, "the drawing gets (nearly) the whole width (" + Math.round(box.width) + ")");
    const words = ["undoButton", "homePageButton", "panelButton", "editorMoreButton"].every((id) => shown($(id)) && $(id).getBoundingClientRect().width <= 48);
    check(words, "Undo, Home page, Layers and More are just icons");
    // The top bar is one row
    const bar = document.querySelector(".studio-top > div").getBoundingClientRect();
    check(bar.height <= 56, "the top bar is one row (" + Math.round(bar.height) + "px)");
    check(!shown($("clearButton")) && !shown($("shareDrawingButton")) && !shown($("savePictureButton")) && !shown($("homeButton")), "Clear, Share, Save Picture and the Home/Insert/Tools tabs are tucked away");
    // ⋯ More
    $("editorMoreButton").click(); await wait(100);
    check(shown($("clearButton")) && shown($("shareDrawingButton")) && shown($("savePictureButton")) && shown($("editorChatButton")), "⋯ More: Clear, Share, Save Picture and Chat");
    check($("editorMoreButton").getAttribute("aria-expanded") === "true", "…and the button says it's open");
    document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); await wait(50);
    check(!shown($("clearButton")), "pressing somewhere else closes it");
    // The tool dock
    const dock = $("homeOptions").getBoundingClientRect();
    check(getComputedStyle($("homeOptions")).position === "fixed" && dock.bottom > innerHeight - 30 && dock.height < 80, "the tools are a dock at the bottom (" + Math.round(dock.height) + "px)");
    check(getComputedStyle($("toolRow")).flexWrap === "nowrap" && $("toolRow").scrollWidth > $("toolRow").clientWidth, "…one row you can scroll sideways");
    check($("brushTool").getBoundingClientRect().width >= 44 && $("brushTool").getBoundingClientRect().height >= 44, "…with buttons big enough for a finger");
    check($("canvasBox").getBoundingClientRect().bottom <= dock.top + 1, "the dock doesn't cover the drawing");
    check(!shown($("brushSize")), "size and colour are tucked away…");
    $("dockColour").click(); await wait(100);
    check(shown($("brushSize")) && shown($("brushColour")) && $("brushSize").getBoundingClientRect().bottom <= $("toolRow").getBoundingClientRect().top, "…the colour button opens them above the dock");
    setColour("#ff0000"); await wait(20);
    check(getComputedStyle($("dockColourDot")).backgroundColor === "rgb(255, 0, 0)", "the colour button shows the colour you picked");
    $("stage").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, clientX: 300, clientY: 300 }));
    $("stage").dispatchEvent(new PointerEvent("pointerup", { bubbles: true, clientX: 300, clientY: 300 })); await wait(50);
    check(!shown($("brushSize")), "pressing the drawing closes them");
    $("dockInsert").click(); await wait(100);
    check(shown($("insertOptions")) && shown($("toolRow")), "the dock's + opens the Insert row (and the dock stays)");
    $("dockInsert").click(); await wait(100);
    // The chat sheet
    toggleEditorChat(true); await wait(100);
    check(shown($("bottomPanel")) && getComputedStyle($("bottomPanel")).position === "fixed" && shown($("chatSheetTop")), "⋯ → Chat: the chat is a sheet, with a close button");
    $("chatSheetTop").querySelector("button").click(); await wait(100);
    check(!shown($("bottomPanel")), "× closes the chat");
    $("panelButton").click(); await wait(300);
    check(shown($("leftPanel")) && $("leftPanel").getBoundingClientRect().left >= -1 && shown($("layerList")), "the Layers button slides it in");
    check($("panelButton").classList.contains("on"), "…and the button shows it's on");
    $("leftPanel").querySelector(".sidePanelClose").click(); await wait(300);
    check(!shown($("leftPanel")), "× slides it away again");
    makeShape("circle", 300, 300); await wait(300);
    check(!shown($("leftPanel")), "selecting something doesn't cover the drawing with the panel");
    toggleSidePanel(true); await wait(300);
    check(shown(document.getElementById("propsShape") || $("leftPanel")) && /Layer/.test($("leftPanel").textContent), "the panel has the selected thing's properties");
    toggleSidePanel(false);
    // ----- Chat app -----
    await goHome(); await wait(200);
    const chatId = await Server.startDirectChat(alex.id);
    FB.messages.push({ id: 900, chat_id: chatId, sender: alex.id, body: "hi sam", created_at: new Date().toISOString() });
    await openApp("chat"); await refreshChats(); await wait(300);
    check(shown($("chatList")) && !shown($("chatMain")), "phone Chat app: just the list of chats");
    check($("chatList").getBoundingClientRect().width > innerWidth * 0.8, "the list fills the screen (names show)");
    check(/alex/i.test($("chatList").textContent), "with names");
    await openChat(chatId); await wait(300);
    check(shown($("chatMain")) && !shown($("chatList")) && !shown($("chatTabs")), "open a chat: just the chat");
    const back = $("chatHeader").querySelector(".chatBack");
    check(shown(back), "with a Back button");
    check(shown($("chatInfoButton")), "and the details button");
    $("chatInfoButton").click(); await wait(200);
    check(shown($("chatInfo")) && $("chatInfo").getBoundingClientRect().width >= innerWidth - 40, "details slide over the chat");
    $("chatInfo").querySelector(".infoClose").click(); await wait(100);
    check(!shown($("chatInfo")), "× closes them");
    back.click(); await wait(300);
    check(shown($("chatList")) && !shown($("chatMain")) && openChatId === null, "Back: the list again");
    // ----- Dialogs fit -----
    openAccountDialog(); await wait(350); // (on phones it slides up from the bottom: 0.22s)
    const d = $("accountDialog").getBoundingClientRect();
    check(d.left >= 0 && d.right <= innerWidth && d.bottom <= innerHeight + 1, "the Account window fits on the screen (it scrolls inside)");
    // Closing it on a phone: a ✕ at the top that stays as you scroll, and pulling it down
    const acc = $("accountDialog"), x = acc.querySelector(".dialogX");
    check(shown(x) && x.getBoundingClientRect().right > innerWidth - 80 && x.getBoundingClientRect().top < d.top + 60, "the Account window has a ✕ at the top");
    acc.scrollTop = 500; await wait(50);
    check(shown(x) && x.getBoundingClientRect().top < d.top + 60, "…that stays there as you scroll");
    acc.scrollTop = 0; await wait(50);
    const grab = acc.querySelector("h3");
    const touch = (type, y) => { const t = new Touch({ identifier: 1, target: grab, clientX: 150, clientY: y }); grab.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: type === "touchend" ? [] : [t], changedTouches: [t] })); };
    touch("touchstart", 100); touch("touchmove", 140); touch("touchmove", 260);
    check(/translateY\(160px\)/.test(acc.style.transform), "pulling it down moves it with your finger");
    touch("touchmove", 420); touch("touchend", 420); await wait(350);
    check(!acc.open, "…and letting go far enough down closes it");
    openAccountDialog(); await wait(350);
    touch("touchstart", 100); touch("touchmove", 115); touch("touchmove", 150); touch("touchend", 150); await wait(300);
    check(acc.open && acc.style.transform === "", "a small pull springs back (it stays open)");
    $("accountDialog").close();
    await openApp("games"); await wait(100);
    const wide = [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1; }).slice(0, 6).map((el) => (el.id || el.className || el.tagName) + " " + Math.round(el.getBoundingClientRect().right) + " " + getComputedStyle(el).position);
    check(document.documentElement.scrollWidth <= innerWidth, "games: nothing sticks out sideways (" + document.documentElement.scrollWidth + ": " + wide.join(", ") + ")");
    // ----- The menu (the window is under 600px inside: a phone, so the bar at the bottom) -----
    const nav = $("appNav").getBoundingClientRect();
    check(shown($("appNav")) && nav.left === 0 && Math.abs(nav.bottom - innerHeight) < 2 && nav.width >= innerWidth - 1 && nav.height < 90, "the menu: a bar along the bottom");
    check($("appNav").querySelector('[data-app="games"]').classList.contains("on"), "…with Games lit up");
    check(!shown($("homeOptions")), "the drawing's tool dock doesn't show over Games");
    check($("gamesBody").getBoundingClientRect().bottom <= nav.top + 1, "the page stops above the menu");
    $("appNav").querySelector('[data-app="chat"]').click(); await wait(200);
    check(currentScreen === "chat" && $("appNav").querySelector('[data-app="chat"]').getAttribute("aria-current") === "page", "the menu's Chat opens the Chat app");
    $("appNav").querySelector(".navMe").click(); await wait(100);
    check($("accountDialog").open && shown($("accountDialog").querySelector(".accountLogOut")), "Me: the Account window, with Log out");
    $("accountDialog").close();
    await openApp("draw"); await wait(200);
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(300);
    check(!shown($("appNav")) && shown($("homeOptions")), "in a drawing: no menu, the tool dock is back");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
