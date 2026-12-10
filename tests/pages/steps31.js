// Picking several messages and deleting them (A sam, B alex)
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

const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return true; } catch (e) {} await wait(100); } return false; };
const PEw = (w, type, x, y) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
function drawOn(w, points) {
  const ink = w.document.querySelector(".padInk"); const r = ink.getBoundingClientRect();
  const at = ([x, y]) => [r.left + (x * r.width) / 800, r.top + (y * r.height) / 600];
  ink.dispatchEvent(PEw(w, "pointerdown", ...at(points[0])));
  for (const p of points.slice(1)) ink.dispatchEvent(PEw(w, "pointermove", ...at(p)));
  ink.dispatchEvent(PEw(w, "pointerup", ...at(points[points.length - 1])));
}
const inkAt = (w, x, y) => w.document.querySelector(".padInk").getContext("2d").getImageData(x, y, 1, 1).data[3] > 0;
const feed = (w) => $(w, "guessFeed").textContent;
async function guessIt(w, words) { $(w, "guessInput").value = words; $(w, "guessInput").form.requestSubmit(); await wait(300); }
(async () => {
  try {
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message"); await wait(300);
    await B.eval("refreshChats")();
    ev(B, "openChat")(ev(B, "chats[0].id")); await wait(300);
    for (const t of ["one", "two", "three"]) { fill(A, "messageInput", t); submit(A, "messageForm"); await wait(250); }
    fill(B, "messageInput", "hi from alex"); submit(B, "messageForm"); await wait(400);
    await wait(300);
    const menuText = menuLabels(A, $(A, "chatHeader"));
    check(/Select messages/.test(menuText), "the chat's ⋮ menu: Select messages");
    await menu(A, $(A, "chatHeader"), "Select messages");
    check($(A, "messageList").classList.contains("picking") && $(A, "pickBar") && /Tap your messages/.test(text(A, "pickBar")), "picking: a bar says what to do");
    check(getComputedStyle($(A, "messageForm")).display === "none", "the message box hides meanwhile");
    const holders = () => [...$(A, "messageList").querySelectorAll(".messageHolder")];
    const byText = (t) => holders().find((h) => h.textContent.includes(t));
    byText("one").querySelector(".bubble").click(); byText("three").querySelector(".bubble").click(); await wait(50);
    check(byText("one").classList.contains("picked") && byText("three").classList.contains("picked") && !byText("two").classList.contains("picked"), "tap your messages: ticked");
    check(/2 messages picked/.test(text(A, "pickBar")) && /Delete 2/.test($(A, "pickDeleteButton").textContent), "'2 messages picked', Delete 2");
    byText("hi from alex").querySelector(".bubble").click(); await wait(50);
    check(!byText("hi from alex").classList.contains("picked") && /only delete your own/.test(text(A, "chatStatus")), "someone else's can't be picked");
    A.askYesNo = async () => true;
    ev(A, "askYesNo = async () => true");
    $(A, "pickDeleteButton").click();
    check(await until(() => !byText("one") && !byText("three") && byText("two")), "Delete: those two are gone");
    check(await until(() => S.messages.filter((m) => ["one", "three"].includes(m.body)).length === 0 && S.messages.some((m) => m.body === "two")), "…for everyone (unsent on the server)");
    check(await until(() => ![...$(B, "messageList").querySelectorAll(".bubble")].some((b) => /^(one|three)/.test(b.textContent.trim()))), "Alex doesn't see them any more");
    check(!$(A, "messageList").classList.contains("picking") && !$(A, "pickBar") && getComputedStyle($(A, "messageForm")).display !== "none", "picking ends; the message box is back");
    // From a message's own menu, and Cancel
    byText("two").querySelector(".bubble").dispatchEvent(new A.MouseEvent("contextmenu", { bubbles: true, cancelable: true }));
    const pop = A.document.querySelector(".popMenu");
    check(pop && /Select/.test(pop.textContent), "your message's menu: Select");
    [...pop.querySelectorAll("button")].find((b) => /Select/.test(b.textContent)).click(); await wait(50);
    check(byText("two").classList.contains("picked") && /1 message picked/.test(text(A, "pickBar")), "…starts picking with that one ticked");
    [...$(A, "pickBar").querySelectorAll("button")].find((b) => b.textContent === "Cancel").click(); await wait(50);
    check(!$(A, "pickBar") && byText("two") && !byText("two").classList.contains("picked"), "Cancel: nothing deleted");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
