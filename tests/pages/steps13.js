// Step 2: adjust layer colours, more fonts, text outline / shadow / curve
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(P("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(P("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(P("pointerup", ...at(x1, y1))); }
const px = (layer, x, y) => Array.from(layer.getContext("2d").getImageData(x, y, 1, 1).data);
// How many dots of a picture are close to a colour
function count(pic, rgb, near) { const d = pic.getContext("2d").getImageData(0, 0, pic.width, pic.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - rgb[0]) + Math.abs(d[i + 1] - rgb[1]) + Math.abs(d[i + 2] - rgb[2]) < near) n++; return n; }
// The rows that have any of a colour (how tall the text is)
function rowsWith(pic, rgb, near) { const d = pic.getContext("2d").getImageData(0, 0, pic.width, pic.height).data; let top = Infinity, bottom = -1; for (let y = 0; y < pic.height; y++) for (let x = 0; x < pic.width; x++) { const i = (y * pic.width + x) * 4; if (Math.abs(d[i] - rgb[0]) + Math.abs(d[i + 1] - rgb[1]) + Math.abs(d[i + 2] - rgb[2]) < near) { top = Math.min(top, y); bottom = Math.max(bottom, y); } } return bottom - top; }

(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 700, h: 450 }); await wait(400);

    // ----- Adjust colours -----
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; setBrushSize(30); setColour("#e03131");
    paintLine(60, 100, 300, 100);
    const layer = drawLayers()[0];
    const redBefore = px(layer, 180, 100);
    openAdjust();
    check($("adjustDialog").open && $("adjustLayerName").textContent === "Layer 1", "Adjust colours opens for the layer you're drawing on");
    $("adjHue").value = 120; $("adjSat").value = 150; $("adjBright").value = 110; showAdjust();
    check(/hue-rotate\(120deg\)/.test(layer.style.filter), "sliding shows it straight away (on the layer)");
    // What the browser shows (CSS) for that red, worked out on a test canvas
    const test = document.createElement("canvas"); test.width = test.height = 4; const tp = test.getContext("2d");
    tp.filter = layer.style.filter; const src = document.createElement("canvas"); src.width = src.height = 4; src.getContext("2d").fillStyle = "rgb(" + redBefore.slice(0, 3) + ")"; src.getContext("2d").fillRect(0, 0, 4, 4); tp.drawImage(src, 0, 0);
    const expected = Array.from(tp.getImageData(1, 1, 1, 1).data);
    applyAdjust();
    const after = px(layer, 180, 100);
    log("   red " + redBefore.slice(0, 3) + " → " + after.slice(0, 3) + " (the browser's preview: " + expected.slice(0, 3) + ")");
    check(after[1] > after[0] && layer.style.filter === "", "Apply: the red became greenish, for real (not just a filter)");
    check(tp.filter === "none" || [0, 1, 2].every((k) => Math.abs(after[k] - expected[k]) <= 6), "the result matches the preview");
    undo(); await wait(300);
    check(px(drawLayers()[0], 180, 100)[0] > 200, "Undo: red again");
    openAdjust(); $("adjHue").value = 90; showAdjust(); $("adjustDialog").close(); await wait(50);
    check(drawLayers()[0].style.filter === "" && px(drawLayers()[0], 180, 100)[0] > 200, "Cancel: nothing changed");
    clearDrawing();

    // ----- More fonts -----
    const names = [...$("fontList").querySelectorAll("button")].map((b) => b.textContent);
    check(["Poppins", "Pacifico", "Bebas Neue", "Permanent Marker", "Arial"].every((f) => names.includes(f)), "the font list has the new fonts (" + names.length + " in all)");

    // ----- Text effects -----
    makeTextBox(150, 180); await wait(50);
    const box = document.querySelector(".textItem, .canvasItem");
    const text = box.querySelector(".textInside");
    text.textContent = "Sunrise!"; text.style.color = "#e03131"; box.dataset.size = 60; text.style.fontSize = "60px";
    text.blur(); setTool("cursor"); selectItem(box); await wait(50);
    check($("propsTextFx").style.display === "block", "a text box shows Effects in Properties");
    saveState();
    await picturesReady();
    const plain = makePicture(1);
    const plainHeight = rowsWith(plain, [224, 49, 49], 60);
    $("textOutlineOn").checked = true; $("textOutlineColour").value = "#000000"; $("textOutlineWidth").value = 4; setTextEffects(true);
    check(box.dataset.textOutline === "4" && text.style.textShadow.includes("rgb(0, 0, 0)") || text.style.textShadow.includes("#000000"), "Outline: a black edge round the letters");
    $("textShadowOn").checked = true; $("textShadowColour").value = "#3355ff"; setTextEffects(true);
    check(box.dataset.textShadow === "#3355ff", "Shadow on");
    await picturesReady();
    let pic = makePicture(1);
    check(count(pic, [0, 0, 0], 40) > count(plain, [0, 0, 0], 40) + 200 && count(pic, [224, 49, 49], 60) > 100, "Save Picture: red letters with a black outline");
    check(count(pic, [51, 85, 255], 120) > 50, "...and the blue shadow");
    // Curve
    $("textCurve").value = 70; setTextEffects(true);
    const layerSvg = box.querySelector(".curvedText");
    check(layerSvg && layerSvg.querySelectorAll("text").length >= 8 && text.style.opacity === "0", "Curve 70: the letters go round an arch");
    text.focus(); await wait(20);
    check(!box.querySelector(".curvedText") && text.style.opacity === "", "typing in it: straight again (easy to edit)");
    text.blur(); await wait(20);
    check(!!box.querySelector(".curvedText"), "stop typing: curved again");
    await picturesReady();
    pic = makePicture(1);
    const curvedHeight = rowsWith(pic, [224, 49, 49], 60);
    check(curvedHeight > plainHeight * 1.5, "Save Picture: the text is curved (taller: " + plainHeight + " → " + curvedHeight + ")");
    const svgText = await makeSvg(makePicture(1)).text(); check(/rotate\(/.test(svgText) && /text-anchor="middle"/.test(svgText), "SVG: the curved letters are there");
    // Smile the other way
    $("textCurve").value = -70; setTextEffects(true);
    check(box.querySelector(".curvedText") && $("textCurveShow").textContent === "-70", "Curve -70: a smile");
    // Kept by Undo / saving
    const saved = JSON.parse(undoHistory[undoHistory.length - 1].items).find((d) => d.kind === "text");
    check(saved.curve == -70 && saved.textOutline == 4 && saved.textShadow === "#3355ff", "saved with the drawing (curve, outline, shadow)");
    undo(); await wait(300);
    const back = document.querySelector(".canvasItem");
    check(back.dataset.curve === "70" && back.querySelector(".curvedText"), "Undo: back to curve 70 (still curved)");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
