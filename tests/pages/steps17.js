// Drives two Drawlab windows: A (sam) and B (alex)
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

const until = async (fn, ms = 6000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const rows = (w) => [...$(w, "chatList").querySelectorAll(".chatRow")];
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    // ----- The Chat app's new look -----
    await A.eval("openApp")("chat"); await B.eval("openApp")("chat"); await wait(200);
    ev(A, "showChatTab('friends')");
    check($(A, "chatListBox").style.display === "none" && $(A, "friendsView").style.display === "block" && $(A, "chatsView").style.display === "flex", "Chat app: Friends shows on the left, the chat stays in the middle");
    fill(A, "friendFilter", "zzz"); ev(A, "renderFriends()");
    check(/Nobody called "zzz"/.test(text(A, "friendList")), "friend search: nobody");
    fill(A, "friendFilter", "ale"); ev(A, "renderFriends()");
    check(/Alex/.test(text(A, "friendList")), "friend search finds Alex");
    fill(A, "friendFilter", ""); ev(A, "renderFriends()");
    await menu(A, $(A, "friendList"), "Message");
    const direct = ev(A, "openChatId");
    check(ev(A, "currentChatTab") === "chats" && $(A, "chatListBox").style.display === "", "Message: back to the chat list");
    check($(A, "chatHeader").querySelectorAll(".callButton").length === 2, "1-to-1 with a friend: voice and video call buttons");
    check(/Online|Offline/.test(text(A, "chatHeader")), "the header says online or offline");
    fill(A, "messageInput", "hello alex"); submit(A, "messageForm"); await wait(300);
    check($(A, "messageList").querySelector(".dayDivider") && text(A, "messageList").includes("Today"), "a 'Today' divider");
    check($(A, "messageList").querySelector(".messageHolder.mine .bubble").textContent === "hello alex", "your message on the right");
    check(/to Alex/.test($(A, "messageInput").placeholder), "the box says who you're writing to");
    // Emoji
    $(A, "emojiButton").click(); await wait(100);
    const picker = A.document.querySelector(".emojiPicker");
    check(picker && picker.querySelectorAll(".emojiGrid button").length > 50, "emoji picker opens");
    fill(A, "messageInput", "hi ");
    picker.querySelector(".emojiGrid button").click(); picker.querySelector(".emojiGrid button").click();
    check($(A, "messageInput").value === "hi 😀😀" && A.document.querySelector(".emojiPicker"), "clicking emoji adds them (it stays open)");
    A.document.dispatchEvent(new A.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check(!A.document.querySelector(".emojiPicker"), "Escape closes it");
    submit(A, "messageForm"); await wait(300);
    ev(A, "toggleEmojiPicker()"); await wait(50);
    check(A.document.querySelector(".emojiHeading").textContent === "Used most", "the ones you use come first");
    ev(A, "closeEmojiPicker()");
    // Reacting: hold the message down (no ☺+ button when you point at it)
    await B.eval("openChat")(direct); await wait(300);
    check(!$(B, "messageList").querySelector(".reactAdd"), "no ☺+ button: you react by holding a message");
    const held = $(B, "messageList").querySelector(".bubble");
    const at = held.getBoundingClientRect();
    held.dispatchEvent(new B.PointerEvent("pointerdown", { bubbles: true, clientX: at.left + 10, clientY: at.top + 10, pointerId: 3, pointerType: "mouse", button: 0 }));
    await wait(200);
    check(held.classList.contains("holding"), "while you hold it, it shrinks a little");
    await wait(450);
    const pick = [...B.document.querySelectorAll(".popMenu .reactionPick")].find((b) => b.textContent === "❤️");
    check(pick && !held.classList.contains("holding"), "held for half a second: the reactions (with a mouse too)");
    held.dispatchEvent(new B.PointerEvent("pointerup", { bubbles: true, pointerId: 3, pointerType: "mouse" }));
    pick.click(); await wait(400);
    const chip = $(B, "messageList").querySelector(".reactionChip");
    check(chip && chip.textContent === "❤️ 1" && chip.classList.contains("mineToo"), "picking one adds your reaction");
    // Group, Groups tab, chat search, details panel
    ev(A, "openGroupDialog()");
    fill(A, "groupName", "Art club");
    $(A, "groupFriends").querySelector("input").checked = true;
    submit(A, "groupForm"); await wait(600);
    const group = ev(A, "openChatId");
    check(/Group chat · 2 members/.test(text(A, "chatHeader")) && $(A, "chatHeader").querySelectorAll(".callButton").length === 0, "group header: 'Group chat · 2 members', no call buttons");
    ev(A, "showChatTab('groups')");
    check(rows(A).length === 1 && /Art club/.test(rows(A)[0].textContent) && $(A, "chatListTitle").textContent === "Your groups", "Groups tab: only groups");
    ev(A, "showChatTab('chats')");
    check(rows(A).length === 2, "Chats tab: everything");
    fill(A, "chatFilter", "ART"); ev(A, "renderChatList()");
    check(rows(A).length === 1, "chat search finds 'Art club'");
    fill(A, "chatFilter", "nothing"); ev(A, "renderChatList()");
    check(rows(A).length === 0 && /No chats called/.test(text(A, "chatList")), "...and says when nothing matches");
    fill(A, "chatFilter", ""); ev(A, "renderChatList()");
    const info = $(A, "chatInfo");
    check(info.style.display === "flex" && info.querySelectorAll(".infoMember").length === 2 && /Members \(2\)/.test(info.textContent), "details panel: members");
    check(/You/.test(info.querySelector(".infoMembers").textContent) && /Shared files/.test(info.textContent) && /Add members/.test(info.textContent), "...shared files, quick actions");
    A.prompt = () => "We draw every Friday 🎨";
    [...info.querySelectorAll("button")].find((b) => /description/.test(b.textContent)).click(); await wait(500);
    check(/We draw every Friday/.test(text(A, "chatInfo")), "add a group description");
    await B.eval("openChat")(group); await wait(400);
    check(/We draw every Friday/.test(text(B, "chatInfo")), "the others see it");
    info.querySelector(".infoClose").click(); await wait(50);
    check($(A, "chatInfo").style.display === "none" && A.localStorage.getItem("sunrise-chat-info") === "closed", "× hides the details (remembered)");
    $(A, "chatInfoButton").click(); await wait(50);
    check($(A, "chatInfo").style.display === "flex", "ⓘ shows them again");

    // ----- Calls -----
    await A.eval("openChat")(direct); await B.eval("openChat")(direct); await wait(300);
    $(A, "chatHeader").querySelectorAll(".callButton")[1].click(); // video
    check(await until(() => A.document.getElementById("callBox").classList.contains("ringing")), "video call: A is ringing");
    check(await until(() => B.document.getElementById("callBox") && B.document.getElementById("callBox").classList.contains("incoming")), "B sees the incoming call");
    check(/Sunrise video call/.test(B.document.getElementById("callBox").textContent) && /Sam/.test(B.document.getElementById("callBox").textContent), "...from Sam, with Answer and Decline");
    [...B.document.querySelectorAll("#callBox button")].find((b) => b.title === "Accept").click();
    const connected = await until(() => A.document.getElementById("callBox").classList.contains("connected") && B.document.getElementById("callBox").classList.contains("connected"), 12000);
    check(connected, "both are connected");
    check(await until(() => { const v = A.document.querySelector("#callBox video.remote"); return v && v.srcObject && v.srcObject.getVideoTracks().length === 1 && v.videoWidth > 0; }, 8000), "A sees B's video");
    check(await until(() => { const v = B.document.querySelector("#callBox video.remote"); return v && v.videoWidth > 0; }, 8000), "B sees A's video");
    check(A.document.querySelector("#callBox video.local").muted, "your own video doesn't play your sound");
    check(A.document.querySelector("#callBox video.remote").muted && A.document.querySelector("#callBox audio") && A.document.querySelector("#callBox audio").srcObject, "video call: their voice in its own sound player (keeps going in the background)");
    [...A.document.querySelectorAll("#callBox button")].find((b) => /Mute/.test(b.title)).click(); await wait(50);
    check(ev(A, "call.local.getAudioTracks()[0].enabled") === false, "mute: the microphone is off");
    [...A.document.querySelectorAll("#callBox button")].find((b) => /camera off/.test(b.title)).click(); await wait(50);
    check(ev(A, "call.local.getVideoTracks()[0].enabled") === false, "camera off");
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    check(ev(A, "call") === null && await until(() => B.eval("call") === null), "hang up: the call ends for both");
    check(await until(() => /Video call · 1 min/.test(text(B, "messageList")) && B.document.querySelector("#messageList .words.autoMessage .ic")), "the chat says '🎥 Video call · 1 min'");
    check(ev(A, "navigator.mediaDevices") && !A.eval("call"), "camera and microphone are let go");
    await wait(300);
    // Voice call, declined
    $(A, "chatHeader").querySelectorAll(".callButton")[0].click();
    check(await until(() => B.document.getElementById("callBox") && B.document.getElementById("callBox").classList.contains("incoming")), "voice call rings");
    check(/Sunrise voice call/.test(B.document.getElementById("callBox").textContent), "...a voice call");
    [...B.document.querySelectorAll("#callBox button")].find((b) => b.title === "Decline").click();
    check(await until(() => /can't talk right now/.test((A.document.getElementById("callBox") || {}).textContent || "")), "declined: A is told");
    check(await until(() => /Missed voice call/.test(text(A, "messageList")) && !/📞/.test(text(A, "messageList"))), "the chat says '📞 Missed voice call'");
    // Caller hangs up before it's answered
    $(A, "chatHeader").querySelectorAll(".callButton")[0].click();
    await until(() => B.document.getElementById("callBox") && B.document.getElementById("callBox").classList.contains("incoming"));
    [...A.document.querySelectorAll("#callBox button")].find((b) => b.title === "Hang up").click();
    check(await until(() => B.eval("call") === null && /missed a call from Sam/.test(B.document.getElementById("callBox").textContent)), "hung up while ringing: B is told they missed it");
    // Strangers can't ring
    let refused = false;
    try { await B.eval("Server").sendCallSignal(group, ev(A, "currentUser.id"), "call-test12345", "ring", { sdp: "x" }); } catch (e) { refused = true; }
    check(refused, "no calls in groups (the server refuses)");
    // Log out mid-call: hangs up
    $(A, "chatHeader").querySelectorAll(".callButton")[0].click();
    await until(() => B.document.getElementById("callBox") && B.document.getElementById("callBox").classList.contains("incoming"));
    await A.eval("logOut")();
    check(await until(() => B.eval("call") === null), "logging out hangs up");
    log("DONE");
  } catch (e) { log("ERROR", e.stack); }
})();
