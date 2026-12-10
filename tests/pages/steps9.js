// Canvas size, line catching up, and the Curve tool
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const alphaAt = (layer, x, y) => layer.getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data[3];
const painted = (layer) => { const d = layer.getContext("2d").getImageData(0, 0, layer.width, layer.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
// A spot on the drawing → where it is on the screen
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
const fire = (type, x, y, extra) => stage.dispatchEvent(P(type, ...at(x, y), extra));
const nearPainted = (x, y, reach) => { for (let dx = -reach; dx <= reach; dx++) for (let dy = -reach; dy <= reach; dy++) if (alphaAt(canvas, x + dx, y + dy) > 50) return true; return false; };

(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");

    // ----- New canvas: how big? -----
    const blankCard = [...$("templateList").querySelectorAll("button")].find((b) => /Blank canvas/.test(b.textContent));
    blankCard.click(); await wait(100);
    check($("sizeDialog").open && $("sizePresets").querySelectorAll("button").length === 6, "Blank canvas asks how big (6 sizes + your own)");
    check(/Landscape \(HD\)/.test($("sizePresets").textContent) && /1920 × 1080/.test($("sizePresets").textContent), "each size shows its pixels");
    [...$("sizePresets").querySelectorAll("button")].find((b) => /Landscape/.test(b.textContent) && /1920/.test(b.textContent)).click();
    check($("sizeW").value === "1920" && $("sizeH").value === "1080", "picking a size fills in width and height");
    createSizedCanvas(); await wait(500);
    check(!$("sizeDialog").open && currentPage && currentPage.w === 1920 && currentPage.h === 1080 && canvas.width === 1920 && canvas.height === 1080, "Landscape (HD): a 1920 × 1080 page");
    check($("drawingTitle").value === "Untitled drawing", "it's called Untitled drawing");
    check(makePicture(1).width === 1920 && makePicture(1).height === 1080, "Save Picture is exactly 1920 × 1080");
    check(zoom < 1, "a big page zooms out to fit (" + Math.round(zoom * 100) + "%)");
    await goHome(); await wait(200);
    // Your own size
    blankCard.click(); await wait(100);
    $("sizeW").value = "800"; $("sizeH").value = "600"; pickCanvasSize(null);
    createSizedCanvas(); await wait(500);
    check(currentPage && currentPage.w === 800 && currentPage.h === 600, "typed your own size: 800 × 600");
    await goHome(); await wait(200);
    // Too small: a message, no drawing
    const before = Object.keys(FB.drawings).length;
    blankCard.click(); await wait(100);
    $("sizeW").value = "10"; pickCanvasSize(null);
    createSizedCanvas(); await wait(200);
    check($("sizeDialog").open && /50 to 4000/.test($("sizeMessage").textContent) && Object.keys(FB.drawings).length === before, "too small: it says 50 to 4000, and makes nothing");
    // Fit my screen: like before (no page)
    [...$("sizePresets").querySelectorAll("button")][0].click();
    createSizedCanvas(); await wait(500);
    check(currentPage === null && canvas.width >= 300, "Fit my screen: fills the space, like before");
    // It's remembered: open it again
    const sizedId = Object.values(FB.drawings).find((d) => d.state && d.state.page && d.state.page.w === 800).id;
    await goHome(); await openSavedDrawing(sizedId); await wait(500);
    check(currentPage && currentPage.w === 800 && canvas.width === 800, "a sized drawing opens at its size again");
    await goHome(); await startFromTemplate(templates[0]); await wait(300);

    // ----- The line catches up with the mouse -----
    setTool("brush"); setColour("#000000"); setBrushSize(6);
    $("smoothing").value = "10"; // the most smoothing (the most trailing)
    fire("pointerdown", 50, 100);
    for (let i = 1; i <= 10; i++) fire("pointermove", 50 + i * 25, 100);
    const behind = rawX - lastX;
    await wait(400); // stop moving (still holding the button)
    check(behind > 5, "with smoothing, the line trails while you move (" + Math.round(behind) + "px behind)");
    check(Math.abs(rawX - lastX) < 1 && nearPainted(300, 100, 3), "stop moving: the line catches up to the mouse before you let go");
    fire("pointerup", 300, 100);
    $("smoothing").value = "2";
    clearDrawing();

    // ----- Curve tool -----
    setTool("curve");
    check($("curveTool").style.fontWeight === "bold" && curveBar.style.display === "flex" && /click to add points/.test(curveBar.textContent), "Curve tool: picked, with a hint bar");
    const steps = undoHistory.length;
    const click = (x, y) => { fire("pointerdown", x, y); fire("pointerup", x, y); };
    click(60, 200); click(160, 90); click(260, 200); click(360, 90);
    check(stage.contains(curvePreview) && curvePreview.querySelectorAll("circle").length === 4 && curvePreview.querySelector("polyline"), "4 points: a preview with 4 dots and the curve");
    check(painted(canvas) === 0, "nothing is drawn yet (just a preview)");
    check(/Finish/.test(curveBar.textContent) && /Cancel/.test(curveBar.textContent), "Finish and Cancel buttons (for fingers)");
    // Drag the second point higher
    fire("pointerdown", 160, 90); fire("pointermove", 160, 60); fire("pointerup", 160, 60);
    check(Math.round(curve.points[1].y) === 60 && curve.points.length === 4, "drag a point: it moves (no new point)");
    // Backspace takes the last point away, then put it back
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", bubbles: true }));
    check(curve.points.length === 3, "Backspace removes the last point");
    click(360, 90);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    check(curve.points.length === 0 && curvePreview.querySelectorAll("circle").length === 0, "Enter: finished (the dots go)");
    check(nearPainted(60, 200, 4) && nearPainted(160, 60, 4) && nearPainted(260, 200, 4) && nearPainted(360, 90, 4), "the curve goes through every point");
    // Smooth: halfway between the first two points it isn't a straight line
    check(!nearPainted(110, 145, 2), "it bends smoothly (not straight lines between points)");
    check(undoHistory.length === steps + 1, "a curve is one Undo step");
    undo();
    check(painted(canvas) === 0, "Undo takes the whole curve away");
    // Closed shape: click the first point again
    click(100, 100); click(250, 110); click(240, 260); click(110, 250); click(100, 100);
    check(curve.points.length === 0 && nearPainted(105, 175, 14) && nearPainted(100, 100, 4), "click the first point: the shape closes (and is drawn)");
    clearDrawing();
    // Esc throws it away
    click(50, 50); click(150, 80);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    check(curve.points.length === 0 && painted(canvas) === 0, "Esc: thrown away, nothing drawn");
    // Switching tool with a curve half made: it's drawn, not lost
    click(50, 50); click(150, 120); click(250, 50);
    setTool("brush");
    check(painted(canvas) > 100 && curveBar.style.display === "none", "switching tool draws the half-made curve");
    clearDrawing();
    // Any brush: Paintbrush (a whole-line brush) and the P key
    $("brushType").value = "paint"; setBrushSize(12);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "p", bubbles: true }));
    check(tool === "curve", "P picks the Curve tool");
    click(60, 200); click(200, 100); click(340, 200);
    finishCurve(false);
    check(nearPainted(200, 100, 6) && glass === null, "works with the Paintbrush");
    $("brushType").value = "pen";
    setTool("brush");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
