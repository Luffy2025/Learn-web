// Stories, QR codes, pin and archive, forward, send later, @mentions, status, voice effects, Watch me, speed paint (A sam, B alex)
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
const bubbleWith = (w, words) => [...w.document.querySelectorAll("#messageList .bubble")].find((b) => b.textContent.includes(words));
(async () => {
  try {
    for (const w of [A, B]) {
      w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light");
      const server = ev(w, "Server");
      server.myFunStats = async () => [{ messages_sent: 0, friends: 1, days: [], badges: [] }];
      server.earnBadge = async () => {};
      w.showBadgeToast = () => {};
    }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const pic = (() => { const c = A.document.createElement("canvas"); c.width = 60; c.height = 40; const g = c.getContext("2d"); g.fillStyle = "#e64980"; g.fillRect(0, 0, 60, 40); return c.toDataURL("image/png"); })();
    S.drawings["00000000-0000-4000-8000-00000000c5a1"] = { id: "00000000-0000-4000-8000-00000000c5a1", owner: samId, title: "Story time", thumbnail: pic, state: { layers: [], items: "[]", order: [] }, pictures: {}, updated_at: new Date().toISOString() };

    // ----- The Dashboard (the top of Home moved there) -----
    const seen = (w, id) => $(w, id) && $(w, id).offsetParent !== null;
    await A.eval("openApp")("draw"); await wait(400);
    check(seen(A, "templateList") && !seen(A, "funBar") && !seen(A, "feedSection") && !seen(A, "dashboardPage"), "Home: templates and drawings, no challenges or feed");
    const dashButton = A.document.querySelector('#appNav [data-app="dashboard"]');
    check(dashButton && /Dashboard/.test(dashButton.textContent), "the menu: Dashboard");
    dashButton.click(); await wait(500);
    check(seen(A, "dashboardPage") && !seen(A, "homeContent") && seen(A, "funBar") && /challengeCard/.test($(A, "funBar").innerHTML), "Dashboard: today's challenge, streak and badges");
    check(/Hi, Sam!/.test(text(A, "dashboardHi")) && dashButton.classList.contains("on") && !A.document.querySelector('#appNav [data-app="draw"]').classList.contains("on"), "…it says hi, and it's lit up in the menu");
    check(/[?&]app=dashboard/.test(A.location.search) && A.document.title === "Sunrise Dashboard", "…its own address (so it opens there again)");
    // ----- Stories (on the Dashboard) -----
    check($(A, "storyRow") && $(A, "storyRow").parentElement === $(A, "dashboardPage") && seen(A, "storyRow") && A.document.querySelector('#storyRow .storyCircle[data-author="' + samId + '"]') && /Add a story/.test(text(A, "storyRow")), "Dashboard: the stories row (Add a story)");
    A.document.querySelector('#storyRow .storyCircle[data-author="' + samId + '"]').click(); await wait(200);
    [...A.document.querySelectorAll("#storyPickList .profileArtChoice")].find((c) => /Story time/.test(c.textContent)).click();
    check(await until(() => (S.stories || []).length === 1 && S.stories[0].author === samId), "pick a drawing: it's your story");
    await B.eval("openApp")("dashboard"); await wait(400);
    const circle = () => B.document.querySelector('#storyRow .storyCircle[data-author="' + samId + '"]');
    check(circle() && circle().classList.contains("unseen") && /Sam/.test(circle().textContent), "Alex sees Sam's story (a coloured ring: not seen yet)");
    circle().click();
    check(await until(() => $(B, "storyDialog") && $(B, "storyDialog").open && $(B, "storyPicture").src.startsWith("data:image/")), "tap it: the story");
    check(await until(() => (S.storyViews || []).some((v) => v.viewer === alexId)), "…it counts as seen");
    B.document.querySelector(".storyReacts button").click();
    check(await until(() => S.messages.some((m) => m.sender === alexId && /Reacted to your story/.test(m.body))), "react: a message to Sam");
    await until(() => !$(B, "storyDialog").open, 3000); if ($(B, "storyDialog").open) $(B, "storyDialog").close();
    await wait(200);
    check(circle() && !circle().classList.contains("unseen"), "seen: the ring goes grey");
    await A.eval("loadStories")(); A.eval("openStories")(samId); await wait(200);
    $(A, "storySeenBy").click();
    check(await until(() => /Seen by Alex/.test(text(A, "storySeenBy"))), "your story: who saw it");
    $(A, "storyDelete").click();
    check(await until(() => !(S.stories || []).length), "…and Delete");

    // ----- My QR code, and opening a friend's -----
    const cat = { id: "00000000-0000-4000-8000-0000000ca751", username: "kitty", display_name: "Kitty", email: "k@x.invalid", pw: "p", avatar: null };
    S.users.push(cat);
    await A.eval("openApp")("chat"); ev(A, "showChatTab('friends')"); await wait(200);
    $(A, "myCodeButton").click(); await wait(200);
    check($(A, "myCodeDialog").open && $(A, "myCodeImage").src.startsWith("data:image/svg") && /@sam/.test(text(A, "myCodeName")), "Friends → My QR code: your code and @username");
    check(ev(A, "addMeLink('sam')").endsWith("?add=sam"), "the code is a link that adds you");
    $(A, "myCodeDialog").close();
    A.sessionStorage.setItem("sunrise-add-friend", "kitty");
    await A.eval("handleAddLink")();
    check(await until(() => S.friendships.some((f) => f.requester === samId && f.addressee === cat.id)), "opening a friend's code: a friend request to them (after asking)");

    // ----- Pin and archive -----
    const chatId = await A.eval("Server.startDirectChat")(alexId);
    const group = await A.eval("Server.createGroup")("Art club", [alexId]);
    for (const w of [A, B]) { await w.eval("refreshChats")(); await w.eval("openApp")("chat"); }
    await wait(300);
    const rowNames = () => [...A.document.querySelectorAll("#chatList .chatRow")].map((r) => r.querySelector(".chatRowName").textContent);
    const labels = (id) => ev(A, "chatMenuItems(chats.find((c) => c.id === '" + id + "'))").map((i) => i.label);
    check(labels(chatId).includes("Pin to top") && labels(chatId).includes("Archive"), "a chat's ⋮: Pin to top, Archive");
    ev(A, "setChatPinned")(chatId, true); await wait(100);
    check(/Alex/.test(rowNames()[0]) && A.document.querySelector("#chatList .chatRow.pinnedChat .chatPinIcon"), "pinned: at the top, with a pin");
    check(ev(A, "lookNow().pinnedChats").includes(chatId), "(kept with your settings)");
    ev(A, "setChatArchived")(group, true); await wait(100);
    check(!rowNames().some((n) => /Art club/.test(n)) && /Archived chats \(1\)/.test(text(A, "archivedRow")), "archived: out of the list, under Archived chats (1)");
    $(A, "archivedRow").click(); await wait(100);
    check(rowNames().length === 1 && /Art club/.test(rowNames()[0]) && /Back to your chats/.test(text(A, "archivedRow")), "open Archived chats: there it is");
    ev(A, "setChatArchived")(group, false); await wait(100);
    check(rowNames().length === 2 && !$(A, "archivedRow"), "Unarchive: back in your chats");

    // ----- @mentions -----
    await A.eval("openChat")(group); await B.eval("openChat")(group); await wait(300);
    const box = $(A, "messageInput"); box.value = "hey @al"; box.setSelectionRange(7, 7); box.dispatchEvent(new A.Event("input"));
    check($(A, "mentionPick") && /Alex @alex/.test(text(A, "mentionPick")), "type @al in a group: pick Alex");
    A.document.querySelector("#mentionPick .mentionChoice").click();
    check(box.value === "hey @alex " && !$(A, "mentionPick"), "…it puts @alex in");
    const marks = () => [...A.document.querySelectorAll("#mentionShade .mentionMark")].map((m) => m.textContent);
    check(marks().join() === "@alex", "…and @alex is highlighted in the box");
    box.value = "hey @alex and @nobody"; box.dispatchEvent(new A.Event("input"));
    check(marks().join() === "@alex", "@nobody (not in the group): not highlighted");
    box.setSelectionRange(0, 0); box.scrollLeft = 0; box.dispatchEvent(new A.Event("scroll")); await wait(50);
    const mark = A.document.querySelector("#mentionShade .mentionMark").getBoundingClientRect(), boxAt = box.getBoundingClientRect();
    check(mark.top >= boxAt.top - 2 && mark.bottom <= boxAt.bottom + 2 && mark.left > boxAt.left, "the highlight sits inside the box");
    box.value = "hey @alex "; box.value += "look at this"; submit(A, "messageForm");
    check(await until(() => bubbleWith(B, "look at this")), "sent");
    check(await until(() => !marks().length), "sent: the box is empty, and so is the highlight");
    const mention = bubbleWith(B, "look at this").querySelector(".mention.mentionMe");
    check(mention && mention.textContent === "@alex" && bubbleWith(B, "look at this").closest(".messageHolder").classList.contains("mentionedMe"), "Alex sees @alex picked out, and the message stands out");
    // muted, but mentioned: still told (the note at the top)
    let toasted = 0; B.showMessageToast = () => toasted++;
    await B.eval("showHome")(); ev(B, "chats.find((c) => c.id === '" + group + "').muted = true");
    B.eval("alertNewMessage")({ id: 999991, chat_id: group, sender: samId, body: "plain words", created_at: new Date().toISOString() });
    B.eval("alertNewMessage")({ id: 999992, chat_id: group, sender: samId, body: "hi @alex", created_at: new Date().toISOString() });
    check(toasted === 1, "a muted group: only the message that @mentions you comes through");

    // ----- Forward -----
    await A.eval("openChat")(group); await wait(300);
    fill(A, "messageInput", "pass this on"); submit(A, "messageForm"); await until(() => bubbleWith(A, "pass this on"));
    let pop = holdMenu(A, bubbleWith(A, "pass this on"));
    [...pop.querySelectorAll("button")].find((b) => /Forward/.test(b.textContent)).click(); await wait(200);
    check($(A, "forwardDialog").open && /Alex/.test(text(A, "forwardList")) && !/Art club/.test(text(A, "forwardList")), "Forward: your other chats");
    A.document.querySelector("#forwardList .forwardChoice").click();
    check(await until(() => S.messages.some((m) => m.chat_id === chatId && m.body === "pass this on" && m.forwarded)), "forwarded to Alex's chat");
    $(A, "forwardDialog").close();
    await B.eval("openChat")(chatId); await wait(300);
    check(bubbleWith(B, "pass this on") && bubbleWith(B, "pass this on").querySelector(".forwardedLabel"), "…it says Forwarded");

    // ----- Send later -----
    await A.eval("openChat")(chatId); await wait(200);
    $(A, "doodleButton").click(); await wait(50);
    [...A.document.querySelectorAll(".popMenu button")].find((b) => /Send later/.test(b.textContent)).click(); await wait(200);
    check($(A, "laterDialog").open && $(A, "laterWhen").value, "the pencil → Send later: words and a time");
    fill(A, "laterWords", "happy birthday!");
    A.document.querySelector('.laterQuick [data-in="tomorrow"]').click();
    submit(A, "laterForm");
    check(await until(() => (S.later || []).length === 1 && S.later[0].body === "happy birthday!" && new Date(S.later[0].send_at).getHours() === 8), "saved: tomorrow at 8 am");
    check(await until(() => /happy birthday/.test(text(A, "laterBar"))), "it shows above the box, waiting");
    A.document.querySelector("#laterBar .laterCancel").click();
    check(await until(() => !(S.later || []).length && $(A, "laterBar").hidden), "Don't send: gone");

    // ----- Your status -----
    ev(A, "openAccountDialog()"); await wait(300);
    check($(A, "presenceRow") && /Your status/.test(text(A, "presenceRow")) && A.document.querySelectorAll("#presenceRow button").length === 3, "Me → Account: Your status (Online, Busy, Do not disturb)");
    A.document.querySelector('#presenceRow [data-value="dnd"]').click();
    check(await until(() => S.users.find((u) => u.id === samId).presence === "dnd"), "Do not disturb: saved");
    $(A, "accountDialog").close();
    S.online = { [samId]: true }; await B.eval("refreshFriends")(); await wait(300);
    const dotLine = B.eval("avatarWithDot")(samId, 34);
    check(dotLine.querySelector('.onlineDot[data-presence="dnd"]'), "Alex sees Sam's dot as Do not disturb (red)");
    let alerted = 0; A.showMessageToast = () => alerted++;
    A.eval("alertNewMessage")({ id: 999993, chat_id: chatId, sender: alexId, body: "hello?", created_at: new Date().toISOString() });
    check(alerted === 0, "Do not disturb: no pop-up for Sam");
    A.document.querySelector && ev(A, "setPresence")("online"); await wait(200);

    // ----- Seasonal themes (Account → Settings) -----
    await A.eval("Server.setProfileChoices")({ frame: "ocean" }); S.users.find((u) => u.id === samId).frame = "ocean";
    A.eval("people")[samId].frame = "ocean";
    ev(A, "openAccountDialog(); showAccountTab('Settings')"); await wait(300);
    const choice = (v) => A.document.querySelector('#seasonChoices [data-value="' + v + '"]');
    check(choice("") && choice("auto") && choice("christmas") && choice("halloween") && choice("easter") && choice("valentines") && choice("newyear") && choice("").classList.contains("picked"), "Settings: Seasonal theme (Off, Match the time of year, Christmas, Halloween, Easter, Valentine's Day, New Year)");
    choice("christmas").click(); await wait(300);
    const css = () => $(A, "userLook").textContent;
    check(/hsl\(0,/.test(css()) && /studio-logo/.test(css()) && /#messageList/.test(css()), "Christmas: red, the logo, the chat's background");
    check([...A.document.querySelectorAll(".studio-logo")].every((l) => l.dataset.season === "christmas") && A.document.querySelector(".studio-logo svg"), "…the logo is a Christmas tree");
    check($(A, "seasonFall") && $(A, "seasonFall").children.length === 14 && /❄|❅|❆/.test(text(A, "seasonFall")), "…snow falling");
    check(await until(() => S.users.find((u) => u.id === samId).frame === "christmas"), "…and the Christmas frame on Sam's picture (everyone sees it)");
    check(ev(A, "lookNow().frameBefore") === "ocean" && choice("christmas").classList.contains("picked") && $(A, "seasonFrameSwitch"), "(the old frame is kept for later; the switch for the frame)");
    choice("halloween").click(); await wait(300);
    check(await until(() => S.users.find((u) => u.id === samId).frame === "halloween") && ev(A, "lookNow().frameBefore") === "ocean" && /🦇|🍂|🍁/.test(text(A, "seasonFall")), "Halloween: its frame, bats and leaves (the old frame still kept)");
    choice("").click(); await wait(300);
    check(await until(() => S.users.find((u) => u.id === samId).frame === "ocean") && !$(A, "seasonFall") && !/studio-logo/.test(css()) && [...A.document.querySelectorAll(".studio-logo")].every((l) => !l.dataset.season), "Off: the old frame is back, and Sunrise looks normal");
    check(ev(A, "seasonThemeForDate(new Date(2026, 11, 10))") === "christmas" && ev(A, "seasonThemeForDate(new Date(2027, 2, 28))") === "easter" && ev(A, "seasonThemeForDate(new Date(2027, 9, 31))") === "halloween" && ev(A, "seasonThemeForDate(new Date(2027, 6, 1))") === "", "Match the time of year: Christmas in December, Easter at Easter (28 March 2027), Halloween, nothing in July");
    choice("auto").click(); await wait(200);
    check($(A, "seasonNote") && (/It's .* now/.test(text(A, "seasonNote")) || /Nothing on right now/.test(text(A, "seasonNote"))), "…and it says what's on now");
    choice("").click(); await wait(200);
    $(A, "accountDialog").close();

    // ----- Voice effects -----
    $(A, "voiceEffect").hidden = false; ev(A, "voiceEffectNow = 'normal'; showVoiceEffect()");
    $(A, "voiceEffect").click(); check(/Robot/.test(text(A, "voiceEffect")), "the voice effect button: Robot");
    $(A, "voiceEffect").click(); $(A, "voiceEffect").click(); check(/Giant/.test(text(A, "voiceEffect")), "…Chipmunk, Giant");
    $(A, "voiceEffect").click(); check(/No effect/.test(text(A, "voiceEffect")), "…and back to no effect");
    $(A, "voiceEffect").hidden = true;

    // ----- Watch me draw -----
    await A.eval("startFromTemplate")(ev(A, "templates")[0]); await wait(600);
    check($(A, "watchMeButton"), "the drawing: Watch me");
    ev(A, "goLive")(chatId);
    check(await until(() => S.messages.some((m) => m.chat_id === chatId && /^👀 Come and watch me draw!/.test(m.body))), "Watch me: a message to the chat");
    check(await until(() => $(A, "watchPill") && /LIVE/.test(text(A, "watchPill"))), "…LIVE, at the top");
    await B.eval("refreshChats")(); await B.eval("openChat")(chatId); await wait(300);
    const watchMsg = bubbleWith(B, "Come and watch me draw");
    check(watchMsg && [...watchMsg.querySelectorAll("button")].some((b) => /Watch/.test(b.textContent)), "Alex: the message has a Watch button");
    [...watchMsg.querySelectorAll("button")].find((b) => /Watch/.test(b.textContent)).click();
    check(await until(() => /1 watching/.test(text(A, "watchCount"))), "Sam sees 1 watching");
    ev(A, "pen.fillStyle = '#1c7ed6'; pen.fillRect(100, 100, 200, 150); layerChanged(canvas)"); ev(A, "sendWatchFrame()");
    check(await until(() => $(B, "watchPicture") && $(B, "watchPicture").src.startsWith("data:image/jpeg")), "Alex sees the drawing, live");
    B.document.querySelector("#watchReacts button").click();
    check(await until(() => A.document.querySelector(".watchFloat")), "Alex's emoji floats up on Sam's page");
    $(A, "watchStop").click();
    check(await until(() => /stopped drawing live/.test(text(B, "watchNote"))), "Stop: Alex sees it's ended");
    check(await until(() => S.messages.some((m) => m.chat_id === chatId && /live drawing has ended/.test(m.body))), "…and the message says so");
    $(B, "watchDialog").close();

    // ----- Speed paint -----
    check($(A, "speedPaintButton") && /Share speed paint/.test(text(A, "speedPaintButton")), "the time-lapse: Share speed paint");
    await A.eval("goHome")(); await wait(300);
    check(seen(A, "dashboardPage") && A.document.querySelector('#appNav [data-app="dashboard"]').classList.contains("on"), "out of the drawing: back to the Dashboard, where you were");
    await A.eval("openApp")("draw"); await wait(200);
    check(seen(A, "homeContent") && !seen(A, "dashboardPage") && A.document.querySelector('#appNav [data-app="draw"]').classList.contains("on"), "Home: back to Home");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
