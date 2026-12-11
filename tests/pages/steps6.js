const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const K = (key, extra) => document.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key, bubbles: true, cancelable: true }, extra || {})));
const rgba = (layer, x, y) => Array.from(layer.getContext("2d").getImageData(x, y, 1, 1).data).join(",");
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0]); await wait(300);
    const r = () => stage.getBoundingClientRect();
    const shapes = () => document.querySelectorAll(".shapeItem").length;

    // ----- Redo -----
    check($("redoButton").disabled, "Redo is greyed out at the start");
    makeShape("star", 100, 100); await wait(50);
    undo(); await wait(200);
    check(shapes() === 0 && !$("redoButton").disabled, "Undo removes the star; Redo is ready");
    redo(); await wait(200);
    check(shapes() === 1 && $("redoButton").disabled, "Redo brings it back");
    undo(); await wait(200);
    K("y", { ctrlKey: true }); await wait(200);
    check(shapes() === 1, "Ctrl+Y redoes");
    undo(); await wait(200);
    K("z", { ctrlKey: true, shiftKey: true }); await wait(200);
    check(shapes() === 1, "Ctrl+Shift+Z redoes");
    undo(); await wait(200);
    makeShape("circle", 200, 100); await wait(50);
    check($("redoButton").disabled, "a new change clears Redo");

    // ----- Copy, paste, duplicate -----
    setTool("cursor");
    const circle = document.querySelector(".shapeItem");
    selectItem(circle);
    check($("propsEdit").style.display === "block", "Properties shows Copy / Paste / Duplicate");
    copySelection(); pasteItems();
    let all = document.querySelectorAll(".shapeItem");
    check(all.length === 2 && parseFloat(all[1].style.left) === parseFloat(circle.style.left) + 20 && all[1].dataset.id !== circle.dataset.id, "paste: a copy, 20px along, with its own name");
    pasteItems();
    check(document.querySelectorAll(".shapeItem").length === 3 && parseFloat(document.querySelectorAll(".shapeItem")[2].style.left) === parseFloat(circle.style.left) + 40, "paste again: 40px along");
    selectItem(circle);
    K("d", { ctrlKey: true });
    check(document.querySelectorAll(".shapeItem").length === 4, "Ctrl+D duplicates");
    // copy event (Ctrl+C) and paste event
    selectItem(circle);
    document.dispatchEvent(new ClipboardEvent("copy", { bubbles: true, cancelable: true, clipboardData: new DataTransfer() }));
    document.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: new DataTransfer() }));
    check(document.querySelectorAll(".shapeItem").length === 5, "Ctrl+C then Ctrl+V");
    // pasting a picture copied elsewhere (like a screenshot) makes a photo
    const red = document.createElement("canvas"); red.width = 50; red.height = 40; red.getContext("2d").fillStyle = "red"; red.getContext("2d").fillRect(0, 0, 50, 40);
    const blob = await new Promise((res) => red.toBlob(res, "image/png"));
    const dt = new DataTransfer(); dt.items.add(new File([blob], "shot.png", { type: "image/png" }));
    document.dispatchEvent(new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt }));
    await wait(500);
    check(document.querySelectorAll(".imageItem").length === 1, "pasting a screenshot adds it as a photo");

    // ----- Select several -----
    for (const s of Array.from(document.querySelectorAll(".shapeItem")).slice(1)) s.remove();
    document.querySelector(".imageItem").remove();
    makeShape("star", 300, 100); await wait(50);
    setTool("cursor");
    const [a, b] = document.querySelectorAll(".shapeItem");
    selectItem(a);
    const br = b.getBoundingClientRect();
    b.dispatchEvent(P("pointerdown", br.left + 5, br.top + 5, { shiftKey: true }));
    check(selectedSet.size === 2 && a.classList.contains("isSelected") && b.classList.contains("isSelected"), "Shift+click selects a second item (both outlined)");
    check(/2 items selected/.test($("multiInfo").textContent), "Properties says '2 items selected'");
    const aLeft = parseFloat(a.style.left), bLeft = parseFloat(b.style.left);
    const ar = a.getBoundingClientRect();
    a.dispatchEvent(P("pointerdown", ar.left + 5, ar.top + 5));
    a.dispatchEvent(P("pointermove", ar.left + 35, ar.top + 5));
    a.dispatchEvent(P("pointerup", ar.left + 35, ar.top + 5));
    check(parseFloat(a.style.left) - aLeft === 30 && parseFloat(b.style.left) - bLeft === 30, "dragging one moves both");
    K("ArrowRight"); K("ArrowDown", { shiftKey: true });
    check(parseFloat(a.style.left) - aLeft === 31 && parseFloat(b.style.top) - parseFloat(b.style.top) === 0, "arrow keys nudge (1px, Shift = 10px)");
    check(parseFloat(b.style.left) - bLeft === 31, "nudging moves every selected item");
    await wait(500);
    // copy both, paste both
    copySelection(); pasteItems();
    check(document.querySelectorAll(".shapeItem").length === 4 && selectedSet.size === 2, "copy and paste several at once (the copies get selected)");
    // Ctrl+A, then Delete
    K("a", { ctrlKey: true });
    check(selectedSet.size === 4, "Ctrl+A selects everything");
    deleteSelected();
    check(document.querySelectorAll(".shapeItem").length === 0, "Delete deletes everything selected");
    // selection box
    makeShape("star", 100, 100); makeShape("circle", 400, 100); await wait(50);
    setTool("cursor"); selectItem(null);
    const rr = r();
    scroller.dispatchEvent(P("pointerdown", rr.left + 20, rr.top + 20, { shiftKey: true }));
    // (the box starts on empty canvas)
    const target = stage;
    scroller.dispatchEvent(P("pointermove", rr.left + 260, rr.top + 260, { shiftKey: true }));
    scroller.dispatchEvent(P("pointerup", rr.left + 260, rr.top + 260, { shiftKey: true }));
    check(selectedSet.size === 1 && selectedItem.dataset.shape === "star", "Shift+drag a box: selects what it touches (" + selectedSet.size + ")");
    for (const s of document.querySelectorAll(".shapeItem")) s.remove();
    selectItem(null);

    // ----- Paint bucket -----
    setTool("brush");
    pen.save(); pen.strokeStyle = "#000000"; pen.lineWidth = 4; pen.strokeRect(50, 50, 100, 100); pen.restore();
    layerChanged(canvas); saveState();
    setColour("#ff0000"); setTool("fill");
    stage.dispatchEvent(P("pointerdown", r().left + 100, r().top + 100));
    stage.dispatchEvent(P("pointerup", r().left + 100, r().top + 100));
    check(rgba(canvas, 100, 100) === "255,0,0,255", "the bucket fills inside the square");
    check(rgba(canvas, 200, 200) === "0,0,0,0", "...and not outside it");
    check(rgba(canvas, 50, 100) === "0,0,0,255", "...and the line stays");
    undo(); await wait(200);
    check(rgba(canvas, 100, 100) === "0,0,0,0", "Undo un-fills");
    // half see-through fill
    $("brushOpacity").value = "50"; showOpacity();
    setTool("fill");
    stage.dispatchEvent(P("pointerdown", r().left + 100, r().top + 100));
    check(rgba(canvas, 100, 100).endsWith(",128"), "fill at 50% opacity is see-through (" + rgba(canvas, 100, 100) + ")");
    undo(); await wait(200); $("brushOpacity").value = "100"; showOpacity();
    // No pale ring inside a round line (its edge is soft: part see-through)
    pen.save(); pen.strokeStyle = "#000000"; pen.lineWidth = 3; pen.beginPath(); pen.arc(500, 150, 50.3, 0, 7); pen.stroke(); pen.restore();
    layerChanged(canvas); saveState();
    setColour("#ff0000"); setTool("fill");
    stage.dispatchEvent(P("pointerdown", r().left + 500, r().top + 150));
    stage.dispatchEvent(P("pointerup", r().left + 500, r().top + 150));
    let gaps = 0, leaks = 0;
    const dot = (x, y) => canvas.getContext("2d").getImageData(x, y, 1, 1).data;
    for (let a = 0; a < 360; a += 5) {
      const cx = Math.cos((a * Math.PI) / 180), cy = Math.sin((a * Math.PI) / 180);
      for (let d = 0; d <= 50; d++) if (dot(Math.round(500 + cx * d), Math.round(150 + cy * d))[3] < 255) gaps++;
      for (let d = 54; d <= 58; d++) { const c = dot(Math.round(500 + cx * d), Math.round(150 + cy * d)); if (c[3] > 0 && c[0] > 40) leaks++; }
    }
    check(gaps === 0, "a filled circle: solid right up to the line, no pale ring (" + gaps + " see-through dots)");
    check(leaks === 0, "...and nothing red outside the line (" + leaks + ")");
    const mid = dot(500, 150), onLine = dot(Math.round(500 + 50.3), 150);
    check(mid.join(",") === "255,0,0,255" && onLine[0] < 60 && onLine[3] === 255, "...the middle is red and the line stays dark (" + onLine.join(",") + ")");
    undo(); await wait(200); undo(); await wait(200); $("brushOpacity").value = "50"; showOpacity(); // (the next part uses 50%)

    // ----- See-through brush: overlapping doesn't get darker -----
    setTool("brush"); setColour("#0000ff"); setBrushSize(20);
    stage.dispatchEvent(P("pointerdown", r().left + 300, r().top + 300));
    check(document.querySelectorAll("#stage > canvas:not(.drawLayer)").length === 1, "a see-through line is drawn on a 'glass' first");
    stage.dispatchEvent(P("pointermove", r().left + 400, r().top + 300));
    stage.dispatchEvent(P("pointermove", r().left + 300, r().top + 300)); // back over itself
    stage.dispatchEvent(P("pointermove", r().left + 400, r().top + 300));
    stage.dispatchEvent(P("pointerup", r().left + 400, r().top + 300));
    const alpha = Number(rgba(canvas, 350, 300).split(",")[3]);
    check(Math.abs(alpha - 128) <= 2 && document.querySelectorAll("#stage > canvas:not(.drawLayer)").length === 0, "50% line: half see-through, even where it crosses itself (" + alpha + ")");
    $("brushOpacity").value = "100"; showOpacity();

    // ----- Colour picker -----
    const blue = document.createElement("canvas"); blue.width = 60; blue.height = 60; blue.getContext("2d").fillStyle = "#12ab34"; blue.getContext("2d").fillRect(0, 0, 60, 60);
    addPhoto(storePicture(blue.toDataURL()), 60, 60, 500, 120); await wait(100);
    setTool("picker");
    stage.dispatchEvent(P("pointerdown", r().left + 500, r().top + 120));
    await wait(300);
    check($("brushColour").value === "#12ab34" && tool === "brush", "💧 Pick takes the photo's colour, then goes back to the Brush");
    K("g"); check(tool === "fill", "G = paint bucket"); K("i"); check(tool === "picker", "I = colour picker"); setTool("brush");

    // ----- Bold / italic / underline -----
    makeTextBox(100, 300); await wait(50);
    const box = document.querySelector(".textItem");
    const inside = box.querySelector(".textInside");
    inside.textContent = "Hello there"; inside.blur(); await wait(50);
    setTool("cursor"); selectItem(box);
    check($("propsTextStyle").style.display === "block", "Properties shows B / I / U for a text box");
    toggleTextStyle("bold"); toggleTextStyle("italic"); toggleTextStyle("underline");
    const look = getComputedStyle(inside);
    check(Number(look.fontWeight) >= 600 && look.fontStyle === "italic" && look.textDecorationLine.includes("underline"), "the whole box is bold, italic and underlined");
    toggleTextStyle("bold");
    check(Number(getComputedStyle(inside).fontWeight) < 600, "B again turns bold off");
    toggleTextStyle("bold");
    await savePicture(); await wait(100);
    $("saveFormat").value = "svg"; $("saveFormat").dispatchEvent(new Event("change"));
    const svg = await exportFile.text();
    check(/font-weight="700"/.test(svg) && /font-style="italic"/.test(svg) && /text-decoration="underline"/.test(svg), "SVG export keeps bold, italic and underline");
    $("saveFormat").value = "png"; $("exportDialog").close();
    // saved and reopened
    await saveNow(); const id = currentDrawing.id; await goHome(); await wait(200); await openSavedDrawing(id); await wait(500);
    const again = document.querySelector(".textItem .textInside");
    check(again && Number(getComputedStyle(again).fontWeight) >= 600 && getComputedStyle(again).fontStyle === "italic", "bold and italic are still there after opening it again");
  } catch (e) {
    log("ERROR", e.stack);
  }
  document.title = "DONE";
})();
