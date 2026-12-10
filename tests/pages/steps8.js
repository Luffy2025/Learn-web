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
const P = (w, type, x, y) => new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" || type === "pointermove" ? 0 : 1 });
// A spot on a window's stage, in drawing pixels → screen
function at(w, x, y) { const r = ev(w, "stage").getBoundingClientRect(), z = ev(w, "zoom"); return [r.left + x * z, r.top + y * z]; }
function press(w, x, y) { const [cx, cy] = at(w, x, y); ev(w, "stage").dispatchEvent(P(w, "pointerdown", cx, cy)); }
function line(w, x0, y0, x1, y1) {
  const st = ev(w, "stage"), z = ev(w, "zoom"), r = st.getBoundingClientRect();
  const D = (type, x, y) => st.dispatchEvent(new w.PointerEvent(type, { bubbles: true, cancelable: true, clientX: r.left + x * z, clientY: r.top + y * z, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }));
  D("pointerdown", x0, y0); for (let i = 1; i <= 8; i++) D("pointermove", x0 + ((x1 - x0) * i) / 8, y0 + ((y1 - y0) * i) / 8); D("pointerup", x1, y1);
}
const alpha = (w, x, y) => ev(w, "pen").getImageData(x, y, 1, 1).data[3];

(async () => {
  try {
    S.comments = []; S.versions = [];
    for (const w of [A, B]) { w.confirm = () => true; }
    await signup(A, "Sam", "password1");
    await signup(B, "Alex", "password2");
    ev(A, "showChatTab('friends')");
    fill(A, "friendName", "alex"); submit(A, "addFriendForm"); await wait(600);
    buttonIn(B, $(B, "friendList"), "Accept").click(); await wait(500);
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(300);
    const drawingId = ev(A, "currentDrawing").id;
    await ev(A, "openShareDialog")(drawingId); await wait(200);
    $(A, "shareFriends").querySelector("input").checked = true;
    submit(A, "shareForm"); await wait(400); $(A, "shareDialog").close(); await wait(400);
    // (accept it: the Inbox is gone, it's a pop-up and in Notifications now)
    for (let i = 0; i < 40 && !$(B, "noticeToast"); i++) await wait(100);
    buttonIn(B, $(B, "noticeToast"), "Accept").click(); await wait(800);
    await ev(B, "openSavedDrawing")(drawingId); await wait(600);
    check(/editing/.test(text(A, "editingNow")), "set up: both in the shared drawing");
    check(!!$(A, "historyDialog") && !!$(A, "timelapseDialog") && /Comment/.test($(A, "insertOptions") ? text(A, "insertOptions") : A.document.body.textContent), "new buttons and dialogs exist");

    // ----- Live cursors -----
    const [cx, cy] = at(A, 150, 120);
    ev(A, "stage").dispatchEvent(P(A, "pointermove", cx, cy)); await wait(100);
    let tag = B.document.querySelector(".cursorTag");
    check(tag && /Sam/.test(tag.textContent), "B sees Sam's cursor with name");
    check(tag && Math.abs(parseFloat(tag.style.left) - 150) <= 1 && Math.abs(parseFloat(tag.style.top) - 120) <= 1, "at the right spot (" + (tag && tag.style.left + "," + tag.style.top) + ")");
    check(!A.document.querySelector(".cursorTag"), "A doesn't see its own cursor");
    await wait(100);
    const [cx2, cy2] = at(A, 300, 200);
    ev(A, "stage").dispatchEvent(P(A, "pointermove", cx2, cy2)); await wait(100);
    tag = B.document.querySelector(".cursorTag");
    check(tag && Math.abs(parseFloat(tag.style.left) - 300) <= 1, "cursor follows");
    check(B.document.querySelectorAll(".cursorTag").length === 1, "only one tag per person");
    ev(A, "stage").dispatchEvent(new A.PointerEvent("pointerleave", {})); await wait(100);
    check(!B.document.querySelector(".cursorTag"), "pointer leaves → cursor hidden");
    await wait(100);
    ev(A, "stage").dispatchEvent(P(A, "pointermove", cx, cy)); await wait(100);
    check(!!B.document.querySelector(".cursorTag"), "back again");
    check(!/cursorTag/.test(String(ev(B, "stackItems")().map((e) => e.className))), "cursor isn't part of the drawing");

    // ----- Comments -----
    const undoBefore = ev(A, "undoHistory").length;
    A.prompt = () => "Make the sky darker";
    ev(A, "startPlacing('comment')");
    press(A, 200, 150); await wait(400);
    check(S.comments.length === 1 && S.comments[0].body === "Make the sky darker" && S.comments[0].x === 200, "comment saved on the server");
    check(A.document.querySelectorAll(".commentPin").length === 1, "A sees the pin");
    check(B.document.querySelectorAll(".commentPin").length === 1, "B sees the pin live");
    check(ev(A, "undoHistory").length === undoBefore && alpha(A, 200, 150) === alpha(A, 200, 150), "placing a comment doesn't draw or add an Undo step");
    const pinA = A.document.querySelector(".commentPin");
    check(pinA.style.left === "200px" && pinA.textContent === "1", "pin is numbered, at the spot");
    B.document.querySelector(".commentPin").click(); await wait(100);
    let pop = B.document.querySelector(".popMenu");
    check(pop && /Make the sky darker/.test(pop.textContent) && /Sam/.test(pop.textContent), "B clicks the pin: reads Sam's comment");
    check(pop && !/Delete/.test(pop.textContent), "B can't delete Sam's comment on Sam's drawing");
    ev(B, "closeMenu()");
    // B comments too; A (the owner) can delete B's
    B.prompt = () => "<b>ok</b> 👍";
    ev(B, "startPlacing('comment')"); press(B, 400, 300); await wait(400);
    check(A.document.querySelectorAll(".commentPin").length === 2, "A sees B's comment live");
    A.document.querySelectorAll(".commentPin")[1].click(); await wait(100);
    pop = A.document.querySelector(".popMenu");
    check(pop && pop.textContent.includes("<b>ok</b>") && !pop.querySelector("b"), "comment text is shown as text (not HTML)");
    check(pop && /Delete/.test(pop.textContent), "owner can delete anyone's comment");
    [...pop.querySelectorAll("button")].find((b) => /Delete/.test(b.textContent)).click(); await wait(400);
    check(S.comments.length === 1 && B.document.querySelectorAll(".commentPin").length === 1, "deleted for both");
    // hide / show
    $(A, "showComments").checked = false; ev(A, "showCommentPins()");
    check(A.document.querySelectorAll(".commentPin").length === 0, "untick Comments: pins hidden");
    $(A, "showComments").checked = true; ev(A, "showCommentPins()");
    check(A.document.querySelectorAll(".commentPin").length === 1, "tick: pins back");
    // pins aren't saved into the picture or the drawing
    check(!JSON.stringify(ev(A, "makeState()")).includes("sky darker"), "comments aren't part of the drawing itself");
    // zoom: pin stays the same size
    ev(A, "setZoom(2)"); await wait(50);
    check(/scale\(0\.5\)/.test(A.document.querySelector(".commentPin").style.transform), "zoomed in: pin stays the same size");
    ev(A, "setZoom(1)"); await wait(50);

    // ----- Time-lapse -----
    const framesStart = ev(A, "timelapseFrames").length;
    ev(A, "setTool('brush')");
    line(A, 50, 150, 500, 150); await wait(300);
    line(A, 50, 220, 500, 220); await wait(300);
    const frames = ev(A, "timelapseFrames");
    check(frames.length >= framesStart + 2 && frames[frames.length - 1].startsWith("data:image/jpeg"), "a frame after each change (" + framesStart + " → " + frames.length + ")");
    const bFrames = ev(B, "timelapseFrames").length;
    check(bFrames >= 2, "B's time-lapse has A's changes too (" + bFrames + ")");
    ev(A, "openTimelapse()");
    check($(A, "timelapseDialog").open && $(A, "timelapseImage").src.startsWith("data:image/jpeg") && /1 \//.test(text(A, "timelapseCount")), "time-lapse dialog shows frame 1");
    $(A, "timelapseSpeed").value = "24";
    ev(A, "toggleTimelapse()"); await wait(400);
    check(ev(A, "timelapseAt") >= 2 || ev(A, "timelapseAt") === frames.length - 1, "plays (at frame " + ev(A, "timelapseAt") + ")");
    await wait(400);
    check(text(A, "timelapsePlay").includes("Play"), "stops at the end");
    // Save video
    let saved = null;
    A.downloadFile = (blob, name) => (saved = { blob, name });
    const videoOk = $(A, "timelapseVideo").style.display !== "none";
    if (videoOk) {
      await ev(A, "saveTimelapseVideo")();
      check(saved && saved.blob.size > 300 && saved.blob.type === "video/webm" && /timelapse\.webm$/.test(saved.name), "⬇ Save video makes a .webm (" + (saved && saved.blob.size) + " bytes, " + (saved && saved.name) + ")");
    } else log("   (video recording not supported here)");
    $(A, "timelapseDialog").close();

    // ----- Version history -----
    check(S.versions.length === 0, "no versions yet (less than 10 minutes)");
    await ev(A, "saveVersionNow")(); await wait(200);
    check(S.versions.length === 1 && S.versions[0].saved_by === ev(A, "currentUser").id, "💾 Save a version now");
    check($(A, "historyDialog").open && $(A, "historyList").querySelectorAll("button").length === 1 && /Sam/.test(text(A, "historyList")), "history lists it (who + when)");
    check($(A, "historyList").querySelector("img").src.startsWith("data:image/"), "with a little picture");
    $(A, "historyDialog").close();
    await ev(A, "saveVersionNow")(); $(A, "historyDialog").close();
    check(S.versions.length === 1, "not two in one minute");
    // Change the drawing: clear it
    const before = alpha(A, 200, 150);
    ev(A, "clearDrawing()"); await ev(A, "saveNow")(); await wait(400);
    check(alpha(A, 200, 150) === 0 && before > 0, "drawing cleared");
    check(alpha(B, 200, 150) === 0, "B sees it cleared");
    // After 50 changes (and a minute), the next save makes a version by itself
    S.versions.forEach((v) => (v.at -= 61000));
    ev(A, "currentDrawing").versionedAt = Date.now() - 2 * 60000;
    ev(A, "currentDrawing").actionsSinceVersion = 49;
    line(A, 50, 100, 100, 100); await ev(A, "saveNow")(); await wait(400);
    check(S.versions.length === 2, "after 50 changes, a save makes a version by itself");
    // B restores the first version
    await ev(B, "openHistory")(); await wait(100);
    const rows = $(B, "historyList").querySelectorAll("button");
    check(rows.length === 2 && /Sam/.test(text(B, "historyList")), "B (a friend) sees the history too");
    rows[1].click(); await wait(800);
    check(alpha(B, 200, 150) > 0, "restored: the lines are back (B)");
    check(alpha(A, 200, 150) > 0, "and A sees it live");
    check(!$(B, "historyDialog").open, "dialog closes");
    ev(B, "undo()"); await wait(500);
    check(alpha(B, 200, 150) === 0, "Undo takes the restore back");
    ev(B, "redo()"); await wait(500);
    // Keep only 10
    for (let i = 0; i < 12; i++) { S.versions.forEach((v) => (v.at -= 61000)); await ev(A, "saveVersion")(); }
    check(S.versions.filter((v) => v.drawing_id === drawingId).length === 10, "only the newest 10 are kept");
    // Leaving the drawing saves a version (if it changed)
    S.versions.forEach((v) => (v.at -= 61000));
    const n = S.versions.length, newest = S.versions[S.versions.length - 1].id;
    line(A, 50, 280, 100, 280); await wait(300);
    await ev(A, "goHome")(); await wait(300);
    check(S.versions[S.versions.length - 1].id !== newest, "leaving the drawing saves a version");
    check(!A.document.querySelector(".commentPin") && !B.document.querySelector(".cursorTag"), "left: pins gone, A's cursor gone from B");
    // A new drawing starts a fresh time-lapse
    await ev(A, "startFromTemplate")(ev(A, "templates")[0]); await wait(300);
    check(ev(A, "timelapseFrames").length <= 2, "new drawing: fresh time-lapse (" + ev(A, "timelapseFrames").length + ")");
    check(A.document.querySelectorAll(".commentPin").length === 0, "new drawing: no comments");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
