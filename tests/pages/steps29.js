// See-through background and items; drag off the page to delete; Canva-style handles; new tools
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
function paintLine(x0, y0, x1, y1, extra) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0), extra)); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
const px = (c, x, y) => Array.from(c.getContext("2d").getImageData(x, y, 1, 1).data);
async function drag(el, from, to, extra) {
  el.dispatchEvent(PE("pointerdown", ...from, extra));
  for (let i = 1; i <= 6; i++) { el.dispatchEvent(PE("pointermove", from[0] + ((to[0] - from[0]) * i) / 6, from[1] + ((to[1] - from[1]) * i) / 6, extra)); await frame(); }
  el.dispatchEvent(PE("pointerup", ...to, extra)); await frame();
}
const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; $("perfectShapes").checked = false;
    // ===== See-through background =====
    check($("paperPick").value === "white" && paperColour === "white", "the background starts white");
    $("paperPick").value = "transparent"; $("paperPick").dispatchEvent(new Event("change"));
    check(stage.classList.contains("seeThroughPaper"), "See-through: a checkerboard shows");
    const see = makePicture(1, null, true);
    check(px(see, 600, 400)[3] === 0 && see.seeThrough, "PNG/WebP picture: see-through where nothing is drawn");
    check(px(makePicture(1), 600, 400).join() === "255,255,255,255", "other pictures (thumbnail, JPG): white behind");
    const jpg = onWhite(see);
    check(px(jpg, 600, 400).join() === "255,255,255,255", "JPG and PDF get white behind (they can't be see-through)");
    check(!/fill="white"/.test(await (await makeSvg(see)).text()), "SVG: no background");
    await saveNow(); await wait(100);
    check(FB.drawings[currentDrawing.id].state.paper === "transparent", "saved with the drawing");
    undo(); await wait(200);
    check(paperColour === "white" && !stage.classList.contains("seeThroughPaper"), "Undo: white again");
    redo(); await wait(200);
    check(paperColour === "transparent", "Redo");
    $("paperPick").value = "colour"; $("paperPick").dispatchEvent(new Event("change"));
    $("paperColour").value = "#ffeecc"; $("paperColour").dispatchEvent(new Event("change"));
    check(px(makePicture(1), 600, 400).slice(0, 3).join() === "255,238,204" && $("paperColour").style.display !== "none", "a coloured background");
    $("paperPick").value = "white"; $("paperPick").dispatchEvent(new Event("change"));
    // ===== See-through items =====
    makeShape("rectangle", 100, 100); const box = selectedItem;
    box.dataset.fill = "#ff0000"; applyLook(box); saveState();
    check($("itemOpacityRow").style.display !== "none" && $("itemOpacity").value === "100", "a selected item has a Transparency slider");
    $("itemOpacity").value = 40; $("itemOpacity").dispatchEvent(new Event("input")); $("itemOpacity").dispatchEvent(new Event("change"));
    check(box.style.getPropertyValue("--item-opacity") === "0.4" && $("itemOpacityShow").textContent === "40%", "40%: it fades on screen");
    const c1 = px(makePicture(1), 170, 140);
    check(c1[0] === 255 && Math.abs(c1[1] - 153) < 6, "…and in the picture (" + c1.join() + ")");
    check(JSON.parse(undoHistory[undoHistory.length - 1].items)[0].opacity === 40, "saved (and Undo knows)");
    check(/opacity="0.4"/.test(await (await makeSvg(makePicture(1, null, true))).text()), "SVG keeps it");
    // ===== Canva-style handles =====
    check(box.classList.contains("isSelected") && getComputedStyle(box).outlineStyle === "solid", "selected: an outline");
    const corner = box.querySelector(".cornerHandle.bottom-right");
    const side = box.querySelector(".sideHandle.right");
    const rot = box.querySelector(".rotateHandle");
    const z0 = zoom;
    const w1 = corner.getBoundingClientRect().width;
    setZoom(z0 * 2); await wait(50);
    const w2 = box.querySelector(".cornerHandle.bottom-right").getBoundingClientRect().width;
    check(Math.abs(w1 - w2) < 1 && w1 >= 8, "handles stay the same size on screen at any zoom (" + w1.toFixed(1) + " / " + w2.toFixed(1) + ")");
    setZoom(z0); await wait(50);
    check(getComputedStyle(side).display !== "none" && getComputedStyle(rot).display !== "none" && rot.getBoundingClientRect().top > box.getBoundingClientRect().bottom, "shapes: side handles, and the turn handle is under it");
    // Corner: keeps its shape
    const w0 = box.offsetWidth, h0 = box.offsetHeight;
    await drag(corner, mid(corner), [mid(corner)[0] + 70 * zoom, mid(corner)[1] + 10 * zoom]);
    const ratio = (box.offsetWidth - 2) / (box.offsetHeight - 2);
    check(Math.abs(ratio - (w0 - 2) / (h0 - 2)) < 0.03 && box.offsetWidth > w0 + 50, "a corner makes it bigger and keeps its shape");
    check(!$("transformLabel") || $("transformLabel").style.display === "none", "the size label goes away when you let go");
    // Side: stretches one way
    const sh = box.offsetHeight, sw = box.offsetWidth;
    const s2 = box.querySelector(".sideHandle.right");
    await drag(s2, mid(s2), [mid(s2)[0] + 60 * zoom, mid(s2)[1] + 30 * zoom]);
    check(box.offsetWidth > sw + 40 && box.offsetHeight === sh, "a side stretches it wider (not taller)");
    // Shift + corner: free
    const c3 = box.querySelector(".cornerHandle.bottom-right");
    const r0 = box.offsetWidth / box.offsetHeight;
    await drag(c3, mid(c3), [mid(c3)[0], mid(c3)[1] + 80 * zoom], { shiftKey: true });
    check(Math.abs(box.offsetWidth / box.offsetHeight - r0) > 0.1, "Shift + corner stretches freely");
    // The label while resizing
    const c4 = box.querySelector(".cornerHandle.bottom-right");
    c4.dispatchEvent(PE("pointerdown", ...mid(c4))); c4.dispatchEvent(PE("pointermove", mid(c4)[0] + 20, mid(c4)[1] + 5)); await frame();
    check($("transformLabel").style.display === "block" && /^\d+ × \d+$/.test($("transformLabel").textContent), "while resizing, a label shows the size (" + $("transformLabel").textContent + ")");
    check(box.classList.contains("transforming"), "…and the handles hide (just the outline)");
    c4.dispatchEvent(PE("pointerup", mid(c4)[0] + 20, mid(c4)[1] + 5)); await frame();
    // Turning clicks to 45°
    const r = box.querySelector(".rotateHandle"); const centre = mid(box); const rr = mid(r);
    const radius = Math.hypot(rr[0] - centre[0], rr[1] - centre[1]);
    const a = ((90 + 43) * Math.PI) / 180; // 43° from where it started
    await drag(r, rr, [centre[0] + radius * Math.cos(a), centre[1] + radius * Math.sin(a)]);
    check(Number(box.dataset.angle) === 45, "turning near 45° clicks to 45° (" + box.dataset.angle + ")");
    setAngle(box, 0); saveState();
    // Photos and text: no side handles
    makeTextBox(600, 100); await wait(50); document.activeElement.textContent = "Hi"; document.activeElement.blur(); await wait(30);
    const textBox = document.querySelector(".textItem");
    selectItem(textBox);
    check(getComputedStyle(textBox.querySelector(".sideHandle.left")).display === "none", "text boxes: no side handles");
    // ===== Drag off the page to delete =====
    setTool("cursor");
    const count = () => document.querySelectorAll(".canvasItem").length;
    const before = count();
    selectItem(box);
    const b = mid(box), pageRight = stage.getBoundingClientRect().right;
    // Partly off: kept
    box.dispatchEvent(PE("pointerdown", ...b));
    for (let i = 1; i <= 6; i++) { box.dispatchEvent(PE("pointermove", b[0] - i * 25 * zoom, b[1])); await frame(); }
    check(parseFloat(box.style.left) < 0, "it can go past the edge now (left " + Math.round(parseFloat(box.style.left)) + ")");
    check(!box.classList.contains("willDelete"), "partly on the page: not deleted");
    box.dispatchEvent(PE("pointerup", b[0] - 150 * zoom, b[1])); await frame();
    check(count() === before, "let go partly off the page: it stays");
    // Right off: deleted
    const b2 = mid(box);
    box.dispatchEvent(PE("pointerdown", ...b2));
    for (let i = 1; i <= 8; i++) { box.dispatchEvent(PE("pointermove", b2[0] - i * 60 * zoom, b2[1])); await frame(); }
    check(box.classList.contains("willDelete") && /Let go to delete/.test($("transformLabel").textContent) && $("transformLabel").classList.contains("warn"), "right off the page: it fades and says 'Let go to delete'");
    box.dispatchEvent(PE("pointerup", b2[0] - 480 * zoom, b2[1])); await frame();
    check(count() === before - 1 && !box.isConnected && /dragged off the page/.test($("homeHint").textContent), "let go: deleted");
    undo(); await wait(200);
    check(count() === before, "Undo brings it back");
    // Drag it back before letting go: kept
    const box2 = [...document.querySelectorAll(".shapeItem")][0];
    selectItem(box2); const b3 = mid(box2);
    box2.dispatchEvent(PE("pointerdown", ...b3));
    for (let i = 1; i <= 8; i++) { box2.dispatchEvent(PE("pointermove", b3[0] - i * 60 * zoom, b3[1])); await frame(); }
    for (let i = 7; i >= 0; i--) { box2.dispatchEvent(PE("pointermove", b3[0] - i * 60 * zoom, b3[1])); await frame(); }
    check(!box2.classList.contains("willDelete"), "drag it back on: it's fine again");
    box2.dispatchEvent(PE("pointerup", ...b3)); await frame();
    check(count() === before, "…and it stays");
    // Several selected, all dragged off
    makeShape("circle", 300, 300); const ci = selectedItem;
    selectItem(box2); toggleInSelection(ci);
    const b4 = mid(box2);
    box2.dispatchEvent(PE("pointerdown", ...b4));
    for (let i = 1; i <= 10; i++) { box2.dispatchEvent(PE("pointermove", b4[0], b4[1] + i * 120 * zoom)); await frame(); }
    box2.dispatchEvent(PE("pointerup", b4[0], b4[1] + 1200 * zoom)); await frame();
    check(!box2.isConnected && !ci.isConnected, "several dragged off together: all deleted");
    undo(); await wait(200);
    // ===== New tools =====
    setTool("lassofill"); setColour("#2f9e44"); $("brushOpacity").value = 100; showOpacity();
    check($("lassoFillTool").style.fontWeight === "bold", "Lasso fill tool");
    const layer = canvas;
    stage.dispatchEvent(PE("pointerdown", ...at(700, 500)));
    for (const [x, y] of [[900, 500], [900, 700], [700, 700]]) { for (let k = 1; k <= 5; k++) stage.dispatchEvent(PE("pointermove", ...at(x, y))); }
    check(document.querySelector(".lassoSheet"), "you see the outline as you draw");
    stage.dispatchEvent(PE("pointerup", ...at(700, 700))); await wait(30);
    check(px(layer, 800, 600).join() === "47,158,68,255" && px(layer, 950, 600)[3] === 0 && !document.querySelector(".lassoSheet"), "let go: the area is filled");
    const steps = undoHistory.length;
    undo(); await wait(200);
    check(px(drawLayers()[0], 800, 600)[3] === 0, "Undo");
    redo(); await wait(200);
    // Lighten and Darken: only on what's drawn
    setTool("darken"); setBrushSize(60);
    const was = px(canvas, 800, 600);
    for (let i = 0; i < 4; i++) paintLine(780, 600, 820, 600);
    const now = px(canvas, 800, 600);
    check(now[1] < was[1] - 10 && now[3] === 255, "Darken makes it darker (" + was[1] + " → " + now[1] + ")");
    paintLine(300, 700, 400, 700);
    check(px(canvas, 350, 700)[3] === 0, "…but only on what's drawn");
    setTool("lighten");
    for (let i = 0; i < 6; i++) paintLine(780, 650, 820, 650);
    check(px(canvas, 800, 650)[0] > 60, "Lighten makes it lighter (" + px(canvas, 800, 650).join() + ")");
    // Clone
    setTool("clone");
    check($("cloneOptions").style.display !== "none", "Clone shows 'Pick where to copy from'");
    paintLine(300, 300, 320, 300);
    check(/Alt\+click/.test($("homeHint").textContent), "without a source: it says how to pick one");
    stage.dispatchEvent(PE("pointerdown", ...at(800, 600), { altKey: true })); stage.dispatchEvent(PE("pointerup", ...at(800, 600), { altKey: true }));
    check($("cloneMark") && Math.round(parseFloat($("cloneMark").style.left)) === 800, "Alt+click: a + marks where it copies from");
    setBrushSize(30);
    paintLine(300, 200, 330, 200);
    const copied = px(canvas, 315, 200);
    check(copied[3] === 255 && copied[1] > copied[0], "painting copies the green area here (" + copied.join() + ")");
    $("clonePickButton").click();
    stage.dispatchEvent(PE("pointerdown", ...at(100, 100))); stage.dispatchEvent(PE("pointerup", ...at(100, 100)));
    check(Math.round(cloneSource.x) === 100 && !$("clonePickButton").classList.contains("on"), "the button way (for touch screens) picks too");
    setTool("brush");
    check(!$("cloneMark"), "other tools: the + goes away");
    check(hotkeyActions.some((h) => h.id === "lassofill" && h.key === "k") && hotkeyActions.some((h) => h.id === "clone"), "they have keys (K, C, O, D)");
    log("DONE");
  } catch (e) { log("ERROR", e && (e.stack || e.message)); }
})();
