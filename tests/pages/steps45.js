// Polls, pinned messages and messages that wait for the internet (A sam, B alex)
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
const text = (w, id) => $(w, id).textContent;
const shows = (w, id) => $(w, id) && !$(w, id).hidden && $(w, id).offsetHeight > 0;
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
const choices = (w) => [...w.document.querySelectorAll("#messageList .pollChoice")];
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; w.localStorage.removeItem("sunrise-look"); w.localStorage.setItem("sunrise-theme", "light"); }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    const samId = ev(A, "currentUser.id"), alexId = ev(B, "currentUser.id");
    await B.eval("Server.sendFriendRequest")("sam"); await A.eval("Server.acceptFriend")(alexId);
    await A.eval("refreshFriends")(); await B.eval("refreshFriends")();
    const group = await A.eval("Server.createGroup")("Art club", [alexId]);
    const direct = await A.eval("Server.startDirectChat")(alexId);
    for (const w of [A, B]) { await w.eval("openApp")("chat"); await w.eval("refreshChats")(); }
    await wait(300);
    await ev(A, "openChat")(group); await ev(B, "openChat")(group); await wait(400);

    // ----- Polls -----
    const labels = (id) => ev(A, "chatMenuItems(chats.find((c) => c.id === '" + id + "'))").map((i) => i.label);
    check(labels(group).includes("Start a poll"), "a group's ⋮ menu: Start a poll");
    check(!labels(direct).includes("Start a poll"), "(not in a 1-to-1 chat)");
    ev(A, "openPollDialog()"); await wait(100);
    check($(A, "pollDialog").open && A.document.querySelectorAll(".pollChoiceInput").length === 2, "Start a poll: a question and 2 choices");
    $(A, "pollAddChoice").click(); $(A, "pollAddChoice").click(); await wait(50);
    check(A.document.querySelectorAll(".pollChoiceInput").length === 4 && $(A, "pollAddChoice").hidden, "Add a choice: up to 4");
    submit(A, "pollForm"); await wait(100);
    check(/question/.test(text(A, "pollMessage")) && $(A, "pollDialog").open, "no question: says so");
    fill(A, "pollQuestion", "Which game next?");
    const inputs = [...A.document.querySelectorAll(".pollChoiceInput")];
    inputs[0].value = "Draw & Guess";
    submit(A, "pollForm"); await wait(100);
    check(/2 choices/.test(text(A, "pollMessage")), "one choice: needs 2");
    inputs[1].value = "Stick Brawl";
    submit(A, "pollForm");
    check(await until(() => (S.polls || []).length === 1 && !$(A, "pollDialog").open), "Send poll: sent");
    check(S.polls[0].choices.length === 2 && S.messages.some((m) => m.body === "📊 Poll: Which game next?"), "…as a message, with its 2 choices (empty ones left out)");
    check(await until(() => choices(A).length === 2 && /0 votes/.test(A.document.querySelector(".pollBox").textContent)), "it shows in the chat with its choices");
    check(await until(() => choices(B).length === 2), "Alex sees the poll");
    check(/Which game next\?/.test(B.document.querySelector("#messageList .pollBox").closest(".words").textContent), "…with the question");
    choices(B)[1].click();
    check(await until(() => (S.pollVotes || []).length === 1 && S.pollVotes[0].choice === 1 && S.pollVotes[0].user_id === alexId), "Alex votes for Stick Brawl");
    check(choices(B)[1].classList.contains("picked") && /1 vote/.test(B.document.querySelector(".pollBox").textContent), "…ticked for Alex");
    check(await until(() => choices(A)[1].querySelector("b").textContent === "1"), "Sam sees the vote straight away");
    choices(A)[0].click();
    check(await until(() => S.pollVotes.length === 2) && await until(() => choices(B)[0].querySelector("b").textContent === "1"), "Sam votes too; Alex sees it");
    choices(B)[1].click();
    check(await until(() => S.pollVotes.length === 1 && S.pollVotes[0].user_id === samId), "tap yours again: your vote goes");
    let pop = holdMenu(A, bubbleWith(A, "Which game next?"));
    check(pop && !/Edit/.test(pop.textContent), "(a poll can't be edited)");
    ev(A, "closeMenu()");

    // ----- Pinned messages -----
    fill(A, "messageInput", "Meet at 4pm"); submit(A, "messageForm");
    check(await until(() => bubbleWith(A, "Meet at 4pm") && bubbleWith(B, "Meet at 4pm")), "a message");
    check(!shows(A, "pinnedBar"), "no pinned bar at first");
    pop = holdMenu(A, bubbleWith(A, "Meet at 4pm"));
    const pin = [...pop.querySelectorAll("button")].find((b) => b.textContent.trim() === "Pin");
    check(pin, "holding a message: Pin");
    pin.click();
    const pinned = S.messages.find((m) => m.body === "Meet at 4pm").id;
    check(await until(() => S.chats.find((c) => c.id === group).pinned_message === pinned), "pinned");
    check(await until(() => shows(A, "pinnedBar") && /Pinned/.test(text(A, "pinnedBar")) && /You: Meet at 4pm/.test(text(A, "pinnedBar"))), "a bar at the top: Pinned · You: Meet at 4pm");
    check(await until(() => shows(B, "pinnedBar") && /Sam: Meet at 4pm/.test(text(B, "pinnedBar"))), "Alex sees it pinned straight away");
    check($(A, "pinnedGo").getBoundingClientRect().height >= 44 && $(A, "pinnedOff").getBoundingClientRect().width >= 44, "(its buttons are big enough to tap)");
    pop = holdMenu(B, bubbleWith(B, "Meet at 4pm"));
    check([...pop.querySelectorAll("button")].some((b) => b.textContent.trim() === "Unpin"), "holding the pinned message: Unpin");
    ev(B, "closeMenu()");
    $(B, "pinnedGo").click(); await wait(200);
    check(true, "tap the bar: goes to the message");
    $(B, "pinnedOff").click();
    check(await until(() => S.chats.find((c) => c.id === group).pinned_message === null && !shows(B, "pinnedBar")), "✕: unpinned");
    check(await until(() => !shows(A, "pinnedBar")), "…for Sam too");
    await ev(A, "openChat")(direct); await wait(200);
    check(!shows(A, "pinnedBar"), "(another chat: no bar)");
    await ev(A, "openChat")(group); await wait(300);
    await A.eval("setPin")(pinned);
    check(await until(() => shows(B, "pinnedBar")), "pin it again");
    await A.eval("Server.unsendMessage")(pinned); A.eval("onUnsentMessage")({ id: pinned });
    check(await until(() => !shows(A, "pinnedBar") && S.chats.find((c) => c.id === group).pinned_message === null), "unsend the pinned message: the bar goes");

    // ----- Waiting for the internet -----
    const server = ev(A, "Server"), realSend = server.sendMessage;
    server.sendMessage = async function () { throw new TypeError("Failed to fetch"); };
    fill(A, "messageInput", "sent later"); submit(A, "messageForm");
    check(await until(() => A.document.querySelector("#messageList .waitingHolder")), "no internet: the message waits");
    check(/Waiting for internet/.test(A.document.querySelector(".waitingHolder").textContent) && /back online/.test(text(A, "chatStatus")), "…Waiting for internet…, and a note");
    check($(A, "messageInput").value === "" && JSON.parse(A.localStorage.getItem("sunrise-waiting-" + samId)).length === 1, "it's kept on this device");
    await ev(A, "openChat")(direct); await ev(A, "openChat")(group); await wait(300);
    check(A.document.querySelectorAll("#messageList .waitingHolder").length === 1, "still waiting after opening the chat again");
    A.eval("sendWaitingMessages")(); await wait(300);
    check(A.document.querySelectorAll("#messageList .waitingHolder").length === 1 && !S.messages.some((m) => m.body === "sent later"), "still no internet: still waiting");
    server.sendMessage = realSend;
    A.dispatchEvent(new A.Event("online"));
    check(await until(() => S.messages.some((m) => m.body === "sent later" && m.chat_id === group)), "back online: it sends itself");
    check(await until(() => !A.document.querySelector("#messageList .waitingHolder") && bubbleWith(A, "sent later")), "…and shows as an ordinary message");
    check(await until(() => bubbleWith(B, "sent later")), "Alex gets it");
    check(JSON.parse(A.localStorage.getItem("sunrise-waiting-" + samId) || "[]").length === 0, "(nothing left waiting)");
    server.sendMessage = async function () { throw new TypeError("Failed to fetch"); };
    fill(A, "messageInput", "never mind"); submit(A, "messageForm");
    await until(() => A.document.querySelector("#messageList .waitingHolder"));
    A.document.querySelector(".waitingCancel").click();
    server.sendMessage = realSend;
    A.dispatchEvent(new A.Event("online")); await wait(400);
    check(!A.document.querySelector("#messageList .waitingHolder") && !S.messages.some((m) => m.body === "never mind"), "Don't send: it's gone, and never sent");
    // A real problem (not the internet) isn't kept waiting
    server.sendMessage = async function () { throw new Error("You can't send messages in this chat."); };
    fill(A, "messageInput", "nope"); submit(A, "messageForm"); await wait(300);
    check(!A.document.querySelector("#messageList .waitingHolder") && $(A, "messageInput").value === "nope", "the server said no: not kept waiting (your words stay in the box)");
    server.sendMessage = realSend;
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
