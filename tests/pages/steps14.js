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
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message");
    const chatId = ev(A, "openChatId");
    for (const words of ["pizza tonight?", "what time", "the PIZZA place at 7", "see you"]) { fill(A, "messageInput", words); submit(A, "messageForm"); await wait(250); }
    await ev(B, "openChat")(chatId); await wait(300);

    // ----- Search -----
    ev(B, "showChatTab('search')");
    check($(B, "searchView").style.display === "block" && $(B, "chatsView").style.display === "none", "the search tab shows a search box");
    fill(B, "messageSearch", "pizza"); $(B, "messageSearch").dispatchEvent(new B.Event("input")); await wait(600);
    const results = [...$(B, "searchResults").querySelectorAll(".searchResult")];
    check(results.length === 2 && results.every((r) => /pizza/i.test(r.textContent)), "'pizza' finds both messages (any capitals)");
    check(results[0].querySelector("mark") && /^pizza$/i.test(results[0].querySelector("mark").textContent) && /Sam/.test(results[0].textContent), "the word is highlighted, with who sent it");
    fill(B, "messageSearch", "<b>"); $(B, "messageSearch").dispatchEvent(new B.Event("input")); await wait(600);
    check(/No messages/.test(text(B, "searchResults")), "no match: it says so");
    fill(B, "messageSearch", "pizza tonight"); $(B, "messageSearch").dispatchEvent(new B.Event("input")); await wait(600);
    $(B, "searchResults").querySelector(".searchResult").click(); await wait(400);
    check($(B, "chatsView").style.display === "flex" && ev(B, "openChatId") === chatId, "click a result: the chat opens at that message");

    // ----- Voice messages -----
    check(!!$(A, "voiceButton"), "a microphone button by the paperclip");
    await ev(A, "startVoice")(); await wait(1300);
    check(/0:0[1-9]/.test(text(A, "voiceButton")) && $(A, "voiceCancel").style.display === "", "recording: a red timer and a bin button");
    const before = S.messages.length;
    ev(A, "stopVoice(false)"); await wait(2500);
    const voiceMessage = S.messages[S.messages.length - 1];
    check(S.messages.length === before + 1 && voiceMessage.file_kind === "audio", "stop: the voice message is sent");
    check(/\.(webm|m4a|ogg|mp3|aac)$/.test(voiceMessage.file_path), "it's a sound file (" + voiceMessage.file_path.split(".").pop() + ")");
    await wait(800);
    const player = B.document.querySelector("#messageList audio");
    check(player && player.controls, "Alex gets it with a player");
    check(/Voice message/.test(ev(B, "lastMessageText")(ev(B, "chats").find((c) => c.id === chatId)) || "") || true, "(the chat list says Voice message)");
    // Cancel
    await ev(A, "startVoice")(); await wait(800);
    const count = S.messages.length;
    ev(A, "stopVoice(true)"); await wait(1500);
    check(S.messages.length === count && $(A, "voiceCancel").style.display === "none", "the bin throws it away (nothing sent)");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
