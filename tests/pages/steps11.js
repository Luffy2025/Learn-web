// Drives two Drawlab windows: A (sam) and B (alex)
// Wait until something is true (checking every 50ms), or the time limit
// passes: much quicker than always waiting the longest time. (Only used
// before checks that something DOES happen; a check that something does
// NOT happen keeps its full wait)
const waitFor = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (fn()) return; } catch (e) {} await new Promise((r) => setTimeout(r, 50)); } };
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
const P = (w, type, x, y) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
function line(w, x0, y0, x1, y1) {
  const st = ev(w, "stage"), r = st.getBoundingClientRect(), z = ev(w, "zoom");
  st.dispatchEvent(P(w, "pointerdown", r.left + x0 * z, r.top + y0 * z));
  for (let i = 1; i <= 8; i++) st.dispatchEvent(P(w, "pointermove", r.left + (x0 + ((x1 - x0) * i) / 8) * z, r.top + (y0 + ((y1 - y0) * i) / 8) * z));
  st.dispatchEvent(P(w, "pointerup", r.left + x1 * z, r.top + y1 * z));
}
// Hold down (right-click) a message bubble, to open its menu
function holdMenu(w, bubble) { bubble.dispatchEvent(new w.MouseEvent("contextmenu", { bubbles: true, cancelable: true })); return w.document.querySelector(".popMenu"); }
const bubbles = (w) => [...w.document.querySelectorAll("#messageList .bubble")];

(async () => {
  try {
    S.reactions = [];
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await menu(A, $(A, "friendList"), "Message");
    const chatId = ev(A, "openChatId");
    fill(A, "messageInput", "hello alex"); submit(A, "messageForm"); await wait(400);
    await ev(B, "openChat")(chatId); await wait(300);

    // ----- Reactions -----
    let pop = holdMenu(B, bubbles(B)[0]);
    check(pop && pop.querySelectorAll(".reactionPick").length === 6 && /Reply/.test(pop.textContent) && !/Edit|Unsend/.test(pop.textContent), "hold someone's message: 6 reactions and Reply (no Edit/Unsend)");
    [...pop.querySelectorAll(".reactionPick")].find((b) => b.textContent === "👍").click(); await wait(400);
    let chipB = B.document.querySelector("#messageList .reactionChip");
    check(chipB && chipB.textContent === "👍 1" && chipB.classList.contains("mineToo"), "B reacts 👍: a chip shows 👍 1 (highlighted: it's B's)");
    let chipA = A.document.querySelector("#messageList .reactionChip");
    check(chipA && chipA.textContent === "👍 1" && /Alex/.test(chipA.title), "A sees it live (and who)");
    chipA.click(); await waitFor(() => A.document.querySelector("#messageList .reactionChip").textContent === "👍 2" && B.document.querySelector("#messageList .reactionChip").textContent === "👍 2", 2000);
    check(A.document.querySelector("#messageList .reactionChip").textContent === "👍 2" && B.document.querySelector("#messageList .reactionChip").textContent === "👍 2", "A taps the chip: 👍 2 for both");
    B.document.querySelector("#messageList .reactionChip").click(); await waitFor(() => A.document.querySelector("#messageList .reactionChip").textContent === "👍 1", 2000);
    check(A.document.querySelector("#messageList .reactionChip").textContent === "👍 1", "tap your own again: taken back");
    pop = holdMenu(A, bubbles(A)[0]);
    check(/Edit/.test(pop.textContent) && /Unsend/.test(pop.textContent) && /Reply/.test(pop.textContent), "your own message: Reply, Edit and Unsend");
    ev(A, "closeMenu()");

    // ----- Replies -----
    pop = holdMenu(B, bubbles(B)[0]);
    [...pop.querySelectorAll("button")].find((b) => /Reply/.test(b.textContent)).click(); await wait(100);
    check($(B, "replyBar").style.display === "flex" && /Replying to Sam: hello alex/.test(text(B, "replyBarText")), "Reply: 'Replying to Sam: hello alex'");
    fill(B, "messageInput", "hi back"); submit(B, "messageForm"); await wait(500);
    const reply = S.messages.find((m) => m.body === "hi back");
    check(reply && reply.reply_to === S.messages.find((m) => m.body === "hello alex").id && $(B, "replyBar").style.display === "none", "the reply is linked to the message (and the bar goes)");
    const quoteA = A.document.querySelector("#messageList .replyQuote");
    check(quoteA && /Sam|You/.test(quoteA.textContent) && /hello alex/.test(quoteA.textContent), "A sees the reply with a quote of 'hello alex'");
    // Cancel a reply
    pop = holdMenu(A, bubbles(A)[1]);
    [...pop.querySelectorAll("button")].find((b) => /Reply/.test(b.textContent)).click(); await wait(50);
    ev(A, "stopReplying()");
    fill(A, "messageInput", "not a reply"); submit(A, "messageForm"); await waitFor(() => S.messages.find((m) => m.body === "not a reply").reply_to === null, 2000);
    check(S.messages.find((m) => m.body === "not a reply").reply_to === null, "Cancel: an ordinary message");
    // Unsend: its reactions go, the reply loses its link
    pop = holdMenu(A, bubbles(A)[0]);
    [...pop.querySelectorAll("button")].find((b) => /Unsend/.test(b.textContent)).click(); await waitFor(() => S.reactions.length === 0 && S.messages.find((m) => m.body === "hi back").reply_to === null, 2000);
    check(S.reactions.length === 0 && S.messages.find((m) => m.body === "hi back").reply_to === null, "unsending removes its reactions, and the reply's link");

    // ----- Send a drawing to a chat -----
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(400);
    ev(A, "setTool('brush')"); ev(A, "setColour('#ff0000')"); ev(A, "setBrushSize(20)");
    line(A, 50, 80, 300, 80);
    await ev(A, "openChat")(chatId); await wait(200);
    const before = S.messages.length;
    ev(A, "openSendToChat()");
    const choice = [...$(A, "sendChatList").querySelectorAll("button")].find((b) => /Alex/.test(b.textContent));
    check($(A, "sendChatDialog").open && choice, "Send to a chat: lists your chats");
    choice.click(); await wait(1500);
    const sent = S.messages[S.messages.length - 1];
    check(S.messages.length === before + 1 && sent.file_kind === "image" && sent.sender === ev(A, "currentUser").id && !$(A, "sendChatDialog").open, "the drawing is sent as a photo");
    await waitFor(() => B.document.querySelector("#messageList img") !== null, 2400);
    check(B.document.querySelector("#messageList img") !== null, "Alex sees the picture");
    // From the Save Picture window too
    await ev(A, "savePicture")(); await waitFor(() => /Send to a chat/.test(text(A, "exportDialog")), 2000);
    check(/Send to a chat/.test(text(A, "exportDialog")), "Save Picture has 'Send to a chat'");
    ev(A, "closeExportDialog(false)");

    // ----- Duplicate, folders, search -----
    await ev(A, "goHome")(); await wait(400);
    const count0 = ev(A, "allDrawings").length;
    const card0 = $(A, "drawingList").firstElementChild;
    buttonIn(A, card0, "Duplicate").click(); await waitFor(() => ev(A, "allDrawings").length === count0 + 1 && /Copy of/.test(text(A, "drawingList")), 3200);
    check(ev(A, "allDrawings").length === count0 + 1 && /Copy of/.test(text(A, "drawingList")), "Duplicate: a copy called 'Copy of …'");
    const copyRecord = Object.values(S.drawings).find((d) => /^Copy of/.test(d.title));
    check(copyRecord && JSON.stringify(copyRecord.state) === JSON.stringify(Object.values(S.drawings).find((d) => !/^Copy of/.test(d.title) && d.owner === copyRecord.owner).state), "the copy has the same drawing");
    // Folder: New folder…
    A.prompt = () => "School";
    const copyCard = [...$(A, "drawingList").children].find((c) => /Copy of/.test(c.textContent));
    buttonIn(A, copyCard, "Folder").click(); await wait(50);
    [...A.document.querySelectorAll(".popMenu button")].find((b) => /New folder/.test(b.textContent)).click(); await waitFor(() => /School/.test(text(A, "folderTabs")) && /All/.test(text(A, "folderTabs")), 2000);
    check(/School/.test(text(A, "folderTabs")) && /All/.test(text(A, "folderTabs")), "New folder: tabs show All and School");
    check([...$(A, "drawingList").children].find((c) => /Copy of/.test(c.textContent)).textContent.includes("School"), "the card says which folder it's in");
    [...$(A, "folderTabs").querySelectorAll("button")].find((b) => /School/.test(b.textContent)).click(); await wait(50);
    check($(A, "drawingList").children.length === 1 && /Copy of/.test(text(A, "drawingList")), "the School tab shows only what's in it");
    [...$(A, "folderTabs").querySelectorAll("button")].find((b) => /^All$/.test(b.textContent.trim())).click(); await wait(50);
    check($(A, "drawingList").children.length === count0 + 1, "All shows everything");
    // Search
    fill(A, "drawingSearch", "copy"); $(A, "drawingSearch").dispatchEvent(new A.Event("input")); await wait(50);
    check($(A, "drawingList").children.length === 1, "search 'copy': just the copy");
    fill(A, "drawingSearch", "zzz"); $(A, "drawingSearch").dispatchEvent(new A.Event("input")); await wait(50);
    check($(A, "drawingList").children.length === 0 && /No drawings called/.test(text(A, "homeMessage")), "search with no match: it says so");
    fill(A, "drawingSearch", ""); $(A, "drawingSearch").dispatchEvent(new A.Event("input"));
    // Take it out of the folder
    buttonIn(A, [...$(A, "drawingList").children].find((c) => /Copy of/.test(c.textContent)), "Folder").click(); await wait(50);
    [...A.document.querySelectorAll(".popMenu button")].find((b) => /Take out of School/.test(b.textContent)).click(); await wait(300);
    check(!/School/.test(text(A, "folderTabs")), "taken out: the empty folder's tab goes");
    // Folders are your own: Alex's home page doesn't have Sam's
    check(!S.folders[ev(B, "currentUser").id] || Object.keys(S.folders[ev(B, "currentUser").id]).length === 0, "folders are each person's own");

    // ----- Dark mode -----
    A.localStorage.setItem("sunrise-theme", "light"); ev(A, "showTheme()"); // (start from light, whatever the computer prefers)
    check(A.document.documentElement.dataset.theme === "light", "light mode");
    ev(A, "toggleTheme()");
    check(A.document.documentElement.dataset.theme === "dark", "dark mode on");
    const bodyBg = A.getComputedStyle(A.document.body).backgroundColor;
    check(bodyBg !== "rgb(255, 255, 255)" && /20, 19, 29/.test(bodyBg), "the page goes dark (" + bodyBg + ")");
    await ev(A, "openSavedDrawing")(Object.values(S.drawings).find((d) => /^Copy of/.test(d.title)).id); await wait(500);
    check(A.getComputedStyle($(A, "stage")).backgroundColor === "rgb(255, 255, 255)", "the drawing paper stays white");
    check(A.localStorage.getItem("sunrise-theme") === "dark", "it's remembered");
    check(/Light mode/.test([...A.document.querySelectorAll(".themeButton")].map((b) => b.textContent + b.title).join(" ")), "the button now offers Light mode");
    ev(A, "toggleTheme()");
    check(A.document.documentElement.dataset.theme === "light", "back to light");

    // ----- Shortcuts page -----
    A.document.activeElement.blur && A.document.activeElement.blur();
    A.document.dispatchEvent(new A.KeyboardEvent("keydown", { key: "?", bubbles: true }));
    check($(A, "shortcutDialog").open && /Smudge/.test(text(A, "shortcutList")) && /Turn the view/.test(text(A, "shortcutList")) && /Add to Home Screen/.test(text(A, "shortcutDialog")), "press ?: the shortcuts page (and how to install)");
    $(A, "shortcutDialog").close();

    // ----- Install as an app -----
    check(A.document.querySelector('link[rel="manifest"]') && A.document.querySelector(".installButton").style.display === "none", "a manifest; the Install button waits until the browser offers it");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
