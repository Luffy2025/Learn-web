// Layer opacity, blend, alpha lock, duplicate, merge down, thumbnails; ruler; reference image
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
const px = (c, x, y) => Array.from(c.getContext("2d").getImageData(x, y, 1, 1).data).join(",");
const alpha = (c, x, y) => c.getContext("2d").getImageData(x, y, 1, 1).data[3];
const setRange = (id, v, ev) => { $(id).value = v; $(id).dispatchEvent(new Event(ev || "change", { bubbles: true })); };
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; $("perfectShapes").checked = false; setBrushSize(30); setColour("#ff0000");
    paintLine(100, 100, 400, 100);
    const l1 = canvas;
    check(px(makePicture(1), 250, 100) === "255,0,0,255", "red line drawn");
    // Thumbnails
    check(document.querySelectorAll("#layerList .layerThumb").length === 1, "the layer row has a small picture");
    // ----- Opacity -----
    check($("layerSettings") && $("layerOpacity").value === "100" && $("layerBlend").value === "normal", "settings show: 100%, Normal");
    setRange("layerOpacity", 50, "input");
    check(l1.style.opacity === "0.5" && $("layerOpacityShow").textContent === "50%", "opacity 50%: shows see-through as you slide");
    setRange("layerOpacity", 50);
    const p50 = makePicture(1).getContext("2d").getImageData(250, 100, 1, 1).data;
    check(Math.abs(p50[1] - 128) < 4 && p50[0] === 255, "the saved picture is 50% too (" + Array.from(p50).join(",") + ")");
    undo(); await wait(200);
    check(layerLook(drawLayers()[0]).opacity === 100, "Undo puts the opacity back");
    redo(); await wait(200);
    check(layerLook(drawLayers()[0]).opacity === 50, "Redo");
    setRange("layerOpacity", 100);
    // ----- Blend: multiply -----
    addDrawingLayer(); const l2 = canvas; setColour("#0000ff"); paintLine(250, 60, 250, 140);
    setRange("layerBlend", "multiply");
    check(l2.style.mixBlendMode === "multiply", "Multiply shows on screen");
    check(px(makePicture(1), 250, 100) === "0,0,0,255", "multiply: blue over red = black in the picture");
    check(px(makePicture(1), 250, 70) === "0,0,255,255", "…blue over white stays blue");
    // ----- Saving and opening keeps them -----
    setRange("layerOpacity", 80);
    await saveNow(); await wait(200);
    const id = currentDrawing.id; const saved = FB.drawings[id].state.layers;
    check(saved[1].blend === "multiply" && saved[1].opacity === 80 && saved[0].opacity === undefined, "saved: blend and opacity (only when not the usual)");
    await goHome(); await wait(200); await openSavedDrawing(id); await wait(500);
    const again = drawLayers();
    check(layerLook(again[1]).blend === "multiply" && layerLook(again[1]).opacity === 80 && again[1].style.mixBlendMode === "multiply", "opened again: still multiply, 80%");
    // ----- Duplicate -----
    setActiveLayer(again[0]);
    $("duplicateLayerButton").click(); await wait(50);
    check(drawLayers().length === 3 && canvas.dataset.name === "Layer 1 copy" && px(canvas, 250, 100) === "255,0,0,255", "Duplicate: a copy, just above, drawing on it");
    check(drawLayers()[1] === canvas, "…right above the original");
    // ----- Merge down -----
    setActiveLayer(drawLayers()[2]); // the blue multiply layer
    $("mergeDownButton").click(); await wait(50);
    check(drawLayers().length === 2 && px(canvas, 250, 100).startsWith("0,0,0") === false, "Merge down: 2 layers left");
    check(px(makePicture(1), 250, 70) === px(makePicture(1), 250, 70) && Math.abs(makePicture(1).getContext("2d").getImageData(250, 100, 1, 1).data[0] - 51) < 6, "…and it still looks the same (multiply at 80% baked in)");
    setActiveLayer(drawLayers()[0]);
    check($("mergeDownButton").disabled, "the bottom layer can't merge down");
    // ----- Alpha lock -----
    setActiveLayer(drawLayers()[1]);
    const lock = canvas;
    setRange("layerOpacity", 100);
    $("layerAlphaLock").checked = true; $("layerAlphaLock").dispatchEvent(new Event("change"));
    check(lock.dataset.alphaLock === "yes" && /Alpha lock/.test($("layerList").innerHTML), "alpha lock on (marked in the list)");
    setColour("#00ff00"); setBrushSize(10);
    paintLine(80, 100, 500, 100); // across the red line and past its ends
    check(px(lock, 250, 100) === "0,255,0,255", "paints over what's drawn");
    check(alpha(lock, 470, 100) === 0 && alpha(lock, 250, 300) === 0, "but not where nothing is drawn");
    paintLine(600, 600, 700, 600);
    check(alpha(lock, 650, 600) === 0, "a line on an empty part does nothing");
    // ----- Ruler -----
    toggleRuler(); await wait(30);
    check($("rulerLayer") && $("rulerLayer").querySelector(".rulerBody") && $("rulerButton").classList.contains("on"), "Ruler shows");
    ruler = { x1: 100, y1: 400, x2: 900, y2: 400 }; showRuler();
    $("layerAlphaLock").checked = false; $("layerAlphaLock").dispatchEvent(new Event("change"));
    addDrawingLayer(); setColour("#000000"); setBrushSize(4);
    // A wobbly line starting near the ruler
    stage.dispatchEvent(PE("pointerdown", ...at(200, 410)));
    for (const [x, y] of [[300, 380], [400, 430], [500, 370], [600, 420]]) stage.dispatchEvent(PE("pointermove", ...at(x, y)));
    stage.dispatchEvent(PE("pointerup", ...at(600, 420)));
    check(alpha(canvas, 400, 400) > 0 && alpha(canvas, 400, 430) === 0 && alpha(canvas, 500, 370) === 0, "a wobbly line that starts on the ruler comes out straight along it");
    paintLine(300, 600, 500, 650);
    check(alpha(canvas, 400, 625) > 0, "a line started away from the ruler is normal");
    // Drag the ruler by its middle
    const body = $("rulerLayer").querySelector(".rulerBody");
    const b = body.getBoundingClientRect();
    body.dispatchEvent(PE("pointerdown", b.left + b.width / 2, b.top + b.height / 2));
    // (like a real mouse: many moves, each to what's under the pointer now)
    for (let i = 1; i <= 5; i++) { const y = b.top + b.height / 2 + i * 10 * zoom; (document.elementFromPoint(b.left + b.width / 2, y) || document.body).dispatchEvent(PE("pointermove", b.left + b.width / 2, y)); }
    document.body.dispatchEvent(PE("pointerup", b.left + b.width / 2, b.top + b.height / 2 + 50 * zoom));
    check(Math.round(ruler.y1) === 450 && Math.round(ruler.y2) === 450, "drag the ruler to move it (y " + Math.round(ruler.y1) + ")");
    check(alpha(canvas, Math.round((b.left + b.width / 2 - stage.getBoundingClientRect().left) / zoom), 425) === 0, "dragging the ruler doesn't draw");
    const end = $("rulerLayer").querySelector('[data-end="2"]'); const e = end.getBoundingClientRect();
    end.dispatchEvent(PE("pointerdown", e.left + e.width / 2, e.top + e.height / 2));
    for (let i = 1; i <= 4; i++) document.body.dispatchEvent(PE("pointermove", ...at(900 - (4 - i) * 20, 850 - (4 - i) * 30)));
    document.body.dispatchEvent(PE("pointerup", ...at(900, 850)));
    check(Math.round(ruler.x2) === 900 && Math.round(ruler.y2) === 850, "drag an end to turn it");
    const before = makePicture(1).toDataURL();
    toggleRuler();
    check(!$("rulerLayer") && makePicture(1).toDataURL() === before, "Ruler off (it was never in the picture)");
    // ----- Reference image -----
    const c = document.createElement("canvas"); c.width = 40; c.height = 30; c.getContext("2d").fillRect(0, 0, 20, 30);
    showReference(c.toDataURL()); await wait(50);
    const box = $("referenceBox");
    check(box && box.querySelector("img").src.startsWith("data:image/png") && getComputedStyle(box).position === "fixed", "the reference picture shows in its own window");
    const see = box.querySelector(".referenceSee"); see.value = 40; see.dispatchEvent(new Event("input"));
    check(box.querySelector("img").style.opacity === "0.4", "it can be made see-through");
    const t = box.querySelector(".referenceTop").getBoundingClientRect(); const left0 = box.offsetLeft;
    const top = box.querySelector(".referenceTop");
    top.dispatchEvent(PE("pointerdown", t.left + 30, t.top + 8)); top.dispatchEvent(PE("pointermove", t.left - 70, t.top + 28)); top.dispatchEvent(PE("pointerup", t.left - 70, t.top + 28));
    check(box.offsetLeft === left0 - 100, "drag it by its top bar");
    await saveNow(); await wait(100);
    check(!JSON.stringify(FB.drawings[currentDrawing.id]).includes(c.toDataURL().slice(30, 80)), "it's not saved with the drawing");
    box.querySelector(".referenceClose").click();
    check(!$("referenceBox"), "close it");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
