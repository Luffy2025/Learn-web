// Select tool: lift part of the drawing, move/resize/turn/flip/copy/delete it
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const layerPx = (x, y) => Array.from(drawLayers()[0].getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data);
const red = (x, y) => { const c = layerPx(x, y); return c[3] > 200 && c[0] > 200 && c[2] < 60; };
const blue = (x, y) => { const c = layerPx(x, y); return c[3] > 200 && c[2] > 200 && c[0] < 60; };
const empty = (x, y) => layerPx(x, y)[3] < 10;
function screenOf(x, y) {
  const r = stage.getBoundingClientRect();
  let dx = (x - canvas.width / 2) * zoom * (viewFlip ? -1 : 1), dy = (y - canvas.height / 2) * zoom;
  const a = (viewAngle * Math.PI) / 180;
  return [r.left + r.width / 2 + dx * Math.cos(a) - dy * Math.sin(a), r.top + r.height / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
}
const fire = (el, type, x, y, extra) => el.dispatchEvent(P(type, ...screenOf(x, y), extra));
function paintLine(x0, y0, x1, y1) { fire(stage, "pointerdown", x0, y0); for (let i = 1; i <= 10; i++) fire(stage, "pointermove", x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10); fire(stage, "pointerup", x1, y1); }
// Draw a loop (a rectangle) with the Select tool
function loop(l, t, r, b) {
  const pts = [[l, t], [r, t], [r, b], [l, b], [l, t + 1]];
  fire(stage, "pointerdown", ...pts[0]);
  for (let k = 1; k < pts.length; k++) for (let i = 1; i <= 8; i++) fire(stage, "pointermove", pts[k - 1][0] + ((pts[k][0] - pts[k - 1][0]) * i) / 8, pts[k - 1][1] + ((pts[k][1] - pts[k - 1][1]) * i) / 8);
  document.dispatchEvent(P("pointerup", ...screenOf(...pts[pts.length - 1])));
}
function drag(el, x0, y0, x1, y1) { fire(el, "pointerdown", x0, y0); fire(el, "pointermove", (x0 + x1) / 2, (y0 + y1) / 2); fire(el, "pointermove", x1, y1); fire(el, "pointerup", x1, y1); }
const key = (k, extra) => document.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true }, extra || {})));
async function setScene() {
  clearDrawing(); await wait(30);
  setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; setBrushSize(20);
  setColour("#ff0000"); paintLine(60, 100, 160, 100); // a red bar (wider than tall)
  setColour("#0000ff"); paintLine(60, 300, 160, 300); // a blue bar
  setTool("select");
}

(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 700, h: 450 }); await wait(400);
    await setScene();
    check($("selectTool").style.fontWeight === "bold", "Select tool picked");

    // ----- Lift and move -----
    const steps = undoHistory.length;
    loop(40, 80, 180, 120);
    check(floating && floating.w >= 120 && stage.contains(floatBox), "a loop round the red bar lifts it (" + (floating && floating.w) + "×" + (floating && floating.h) + ")");
    check(empty(110, 100) && blue(110, 300), "it's off the layer (the blue bar stays)");
    check(floatBar.style.display === "flex" && /Done/.test(floatBar.textContent) && /Stamp a copy/.test(floatBar.textContent), "the bar: Flip, Stamp a copy, Delete, Cancel, Done");
    drag(floatBox, 110, 100, 410, 160);
    key("Enter");
    check(!floating && red(410, 160) && empty(110, 100), "drag it, Enter: it's put down in the new place");
    check(blue(110, 300), "the rest of the drawing didn't move");
    check(undoHistory.length === steps + 1, "the whole move is one Undo step");
    undo(); await wait(300);
    check(red(110, 100) && empty(410, 160), "Undo: back where it was");

    // ----- Cancel -----
    loop(40, 80, 180, 120); drag(floatBox, 110, 100, 410, 100); key("Escape");
    check(!floating && red(110, 100) && empty(410, 100) && undoHistory.length === steps, "Esc: put back, nothing changed");
    loop(40, 80, 180, 120); drag(floatBox, 110, 100, 410, 100); key("z", { ctrlKey: true });
    check(!floating && red(110, 100) && empty(410, 100), "Ctrl+Z while it's lifted: put back");

    // ----- Resize -----
    loop(40, 80, 180, 120);
    const w0 = floating.w, mid = { x: floating.x + floating.w / 2, y: floating.y + floating.h / 2 };
    const corner = floatBox.querySelector('[data-corner="se"]');
    drag(corner, floating.x + floating.w, floating.y + floating.h, mid.x + (floating.w / 2) * 2, mid.y + (floating.h / 2) * 2);
    check(Math.abs(floating.w - w0 * 2) < 3, "pull a corner: twice as big (" + Math.round(w0) + " → " + Math.round(floating.w) + ")");
    finishSelection();
    check(red(mid.x - w0 * 0.75, 100) && red(mid.x + w0 * 0.75, 100) && !red(mid.x - w0 * 0.75 + 0, 140), "put down twice as wide (the bar is twice as long)");
    await setScene();

    // ----- Turn -----
    loop(40, 80, 180, 120);
    const turnHandle = floatBox.querySelector('[data-corner="turn"]');
    const c = { x: floating.x + floating.w / 2, y: floating.y + floating.h / 2 };
    drag(turnHandle, c.x, c.y - 50, c.x + 50, c.y);
    check(Math.abs(floating.angle - 90) < 2, "turn it 90° with the round handle (" + Math.round(floating.angle) + "°)");
    finishSelection();
    check(red(c.x, c.y - 40) && red(c.x, c.y + 40) && empty(c.x - 40, c.y), "put down standing up (turned)");
    await setScene();

    // ----- Flip -----
    setColour("#ff0000"); setTool("brush"); paintLine(60, 160, 60, 200); setTool("select"); // a red stub on the left
    loop(40, 80, 180, 215);
    [...floatBar.querySelectorAll("button")].find((b) => /Flip/.test(b.textContent)).click();
    finishSelection();
    check(red(160, 180) && empty(60, 180), "Flip: the stub is now on the right");
    await setScene();

    // ----- Stamp a copy, and Delete -----
    loop(40, 80, 180, 120);
    [...floatBar.querySelectorAll("button")].find((b) => /Stamp/.test(b.textContent)).click();
    drag(floatBox, 122, 112, 422, 112);
    finishSelection();
    check(red(110, 100) && red(422, 112), "Stamp a copy: one left behind, one moved");
    loop(390, 80, 560, 150);
    key("Delete");
    check(!floating && empty(410, 100) && red(110, 100), "Delete: that part is gone");
    // The Delete button at the top does it too (phones and tablets have no Delete key)
    check($("deleteButton").disabled, "(the Delete button is off when nothing is selected)");
    loop(40, 80, 180, 120);
    check(!$("deleteButton").disabled, "something picked with Select: the Delete button at the top turns on");
    $("deleteButton").click();
    check(!floating && empty(110, 100) && $("deleteButton").disabled, "…and deletes it");
    undo(); await wait(200);
    check(red(110, 100), "Undo brings it back");

    // ----- Nothing there, switching tool -----
    loop(400, 350, 500, 420);
    check(!floating && /nothing drawn/.test($("homeHint").textContent), "an empty loop: it says there's nothing there");
    loop(40, 80, 180, 120); drag(floatBox, 110, 100, 310, 100);
    setTool("brush");
    check(!floating && red(310, 100) && empty(110, 100), "picking another tool puts it down");
    setTool("select");

    // ----- On a turned view -----
    await setScene();
    turnView(30); flipView();
    loop(40, 80, 180, 120);
    check(floating && floating.w > 100 && empty(110, 100), "works on a turned, flipped view");
    drag(floatBox, 110, 100, 110, 250); finishSelection();
    check(red(110, 250) && empty(110, 100), "...and it moves the right way");
    resetView();
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
