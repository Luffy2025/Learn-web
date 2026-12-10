// Phase A: turn/flip the view, smudge, blur, gradient fill, recent colours, palettes, guides
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const rgbaAt = (x, y) => Array.from(canvas.getContext("2d").getImageData(Math.round(x), Math.round(y), 1, 1).data);
// Where a drawing spot is on the screen (with the view turned/flipped)
function screenOf(x, y) {
  const r = stage.getBoundingClientRect();
  let dx = (x - canvas.width / 2) * zoom * (viewFlip ? -1 : 1);
  let dy = (y - canvas.height / 2) * zoom;
  const a = (viewAngle * Math.PI) / 180;
  return [r.left + r.width / 2 + dx * Math.cos(a) - dy * Math.sin(a), r.top + r.height / 2 + dx * Math.sin(a) + dy * Math.cos(a)];
}
const fire = (type, x, y) => stage.dispatchEvent(P(type, ...screenOf(x, y)));
function line(x0, y0, x1, y1) { fire("pointerdown", x0, y0); for (let i = 1; i <= 12; i++) fire("pointermove", x0 + ((x1 - x0) * i) / 12, y0 + ((y1 - y0) * i) / 12); fire("pointerup", x1, y1); }
const key = (k, shift) => document.dispatchEvent(new KeyboardEvent("keydown", { key: k, shiftKey: !!shift, bubbles: true }));

(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 600, h: 400 }); await wait(400);
    setTool("brush"); $("brushType").value = "pen"; setColour("#000000"); setBrushSize(8); $("smoothing").value = "0";

    // ----- Turn and flip the view -----
    turnView(90);
    check(viewAngle === 90 && /rotate\(90deg\)/.test(stage.style.transform) && $("viewLabel").style.display !== "none" && /90°/.test($("viewLabel").textContent), "turn the view: 90°, and the angle shows");
    line(100, 100, 300, 100);
    check(rgbaAt(200, 100)[3] > 200 && rgbaAt(100, 200)[3] === 0, "drawing on a turned view lands right under the pointer");
    flipView();
    check(viewFlip && /scale\(-/.test(stage.style.transform), "flip: mirrored");
    line(100, 300, 300, 300);
    check(rgbaAt(200, 300)[3] > 200 && rgbaAt(400, 300)[3] === 0, "drawing on a flipped + turned view lands right under the pointer");
    // Drag a shape 60 drawing-pixels right while the view is turned + flipped
    makeShape("rectangle", 200, 150); await wait(50);
    setTool("cursor");
    const box = document.querySelector(".shapeItem");
    const startLeft = parseFloat(box.style.left), startTop = parseFloat(box.style.top);
    const [sx, sy] = screenOf(startLeft + 20, startTop + 20), [ex, ey] = screenOf(startLeft + 80, startTop + 20);
    $("snapOn").checked = false;
    box.dispatchEvent(P("pointerdown", sx, sy)); box.dispatchEvent(P("pointermove", (sx + ex) / 2, (sy + ey) / 2)); box.dispatchEvent(P("pointermove", ex, ey)); box.dispatchEvent(P("pointerup", ex, ey));
    $("snapOn").checked = true;
    check(Math.abs(parseFloat(box.style.left) - startLeft - 60) < 2 && Math.abs(parseFloat(box.style.top) - startTop) < 2, "dragging a shape on a turned, flipped view moves it the right way (" + (parseFloat(box.style.left) - startLeft).toFixed(1) + ", " + (parseFloat(box.style.top) - startTop).toFixed(1) + ")");
    check(makePicture(1).width === 600, "saved pictures aren't turned (only the view is)");
    resetView();
    check(viewAngle === 0 && !viewFlip && stage.style.transform === "scale(" + zoom + ")" && $("viewLabel").style.display === "none", "press the angle: straight again");
    key("r"); check(viewAngle === 15, "R turns the view right");
    key("R", true); key("R", true); check(viewAngle === -15, "Shift+R turns it left");
    key("f"); check(viewFlip, "F flips"); key("0"); check(viewAngle === 0 && !viewFlip, "0 puts it straight");
    box.remove(); clearDrawing(); setTool("brush");

    // ----- Smudge -----
    setColour("#ff0000"); setBrushSize(40); line(60, 200, 160, 200); // a red block
    check(rgbaAt(260, 200)[3] === 0, "(before smudging: empty to the right of the red)");
    setTool("smudge"); setBrushSize(30);
    check($("smudgeTool").style.fontWeight === "bold", "Smudge tool picked");
    line(120, 200, 300, 200);
    const smeared = rgbaAt(230, 200);
    check(smeared[0] > 150 && smeared[3] > 40 && smeared[2] < 80, "smudge drags the red along (" + smeared + ")");
    check(undoHistory.length >= 2, "smudging is an Undo step");
    clearDrawing();

    // ----- Blur -----
    setTool("brush"); setColour("#000000"); setBrushSize(60); line(100, 200, 100, 200.1); line(80, 150, 80, 260);
    const sharpBefore = rgbaAt(133, 200)[3];
    setTool("blur"); setBrushSize(40);
    for (let k = 0; k < 3; k++) line(130, 120, 130, 280);
    const edge = rgbaAt(133, 200)[3];
    check(edge !== sharpBefore && edge > 20 && edge < 250, "blur softens the hard edge (" + sharpBefore + " → " + edge + ")");
    clearDrawing();

    // ----- Gradient fill -----
    setTool("fill");
    check($("bucketOptions").style.display !== "none", "the paint bucket shows its Gradient option");
    $("bucketGradient").checked = true; setColour("#ff0000"); $("bucketColour2").value = "#0000ff";
    const [gx0, gy0] = screenOf(20, 200), [gx1, gy1] = screenOf(580, 200);
    stage.dispatchEvent(P("pointerdown", gx0, gy0)); stage.dispatchEvent(P("pointermove", gx1, gy1));
    check(stage.contains(gradientGuide), "dragging shows the gradient's direction");
    document.dispatchEvent(P("pointerup", gx1, gy1));
    const L = rgbaAt(10, 200), M = rgbaAt(300, 200), R = rgbaAt(590, 200);
    check(L[0] > 230 && L[2] < 25 && R[2] > 230 && R[0] < 25 && M[0] > 90 && M[2] > 90, "gradient fill: red on the left, blue on the right, mixed in the middle (" + L + " / " + M + " / " + R + ")");
    $("bucketGradient").checked = false; clearDrawing();
    setTool("cursor");
    check($("bucketOptions").style.display === "none", "the Gradient option hides with other tools");

    // ----- Recent colours -----
    setTool("brush"); setBrushSize(8);
    for (const c of ["#112233", "#445566", "#778899"]) { setColour(c); line(50, 50, 80, 50); }
    const recent = recentColours();
    check(recent[0] === "#778899" && recent[1] === "#445566" && recent[2] === "#112233", "recent colours: newest first");
    check($("recentColours").querySelectorAll("button").length >= 3, "they show as swatches by the quick colours");
    $("recentColours").querySelectorAll("button")[2].click();
    check($("brushColour").value === "#112233", "click a recent colour: it's picked");

    // ----- Palettes -----
    await openPalettes();
    check($("paletteDialog").open && /Pastel/.test($("paletteList").textContent) && /Skin tones/.test($("paletteList").textContent), "Palettes: ready-made ones (Pastel, Skin tones…)");
    window.prompt = () => "Ocean";
    await saveRecentAsPalette();
    check(myPalettes.length === 1 && myPalettes[0].name === "Ocean" && myPalettes[0].colours[0] === "#778899" && /Ocean/.test($("paletteList").textContent), "save my recent colours as a palette");
    myPalettes = []; await loadPalettes();
    check(myPalettes.length === 1 && myPalettes[0].name === "Ocean", "it's still there next time");
    [...$("paletteList").querySelectorAll("button.swatch")].find((b) => b.title === "#b5e3ff").click();
    check($("brushColour").value === "#b5e3ff", "click a palette colour: it's picked");
    $("paletteDialog").close();

    // ----- Guides -----
    $("guideMode").value = "grid50"; showGuides();
    check(stage.contains(guideLayer) && guideLayer.querySelectorAll("line").length === 11 + 7, "Grid: lines every 50 pixels (" + guideLayer.querySelectorAll("line").length + ")");
    await picturesReady();
    check(Array.from(makePicture(1).getContext("2d").getImageData(50, 25, 1, 1).data).join(",") === "255,255,255,255", "guides are never in saved pictures");
    $("guideMode").value = "thirds"; showGuides();
    check(guideLayer.querySelectorAll("line").length === 4, "Thirds: 4 lines");
    $("guideMode").value = "off"; showGuides();
    check(!stage.contains(guideLayer), "Off: gone");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
