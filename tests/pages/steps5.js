const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
// Colour of one pixel in a saved picture
const byName = (n) => drawLayers().find((l) => l.dataset.name === n);
const px = (pic, x, y) => Array.from(pic.getContext("2d").getImageData(x, y, 1, 1).data).slice(0, 3).join(",");
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0]); await wait(300);
    check(drawLayers().length === 1 && /Layer 1/.test($("layerList").textContent), "a new drawing has one layer, shown in the Layers list");

    // A blue photo
    const blue = document.createElement("canvas"); blue.width = 200; blue.height = 200;
    const bp = blue.getContext("2d"); bp.fillStyle = "#0000ff"; bp.fillRect(0, 0, 200, 200);
    addPhoto(storePicture(blue.toDataURL()), 200, 200, 150, 150); await wait(100);
    const photo = document.querySelector(".imageItem");
    check(stackItems().indexOf(photo) === 1, "a new photo goes in front of the drawing layer");
    // Send it to the very back, then draw a thick red line across it
    selectItem(photo); moveLayer(-Infinity);
    check(stackItems()[0] === photo && /Photo/.test($("layerList").lastChild.textContent), "To back: the photo is at the very back (bottom of the list)");
    setTool("brush"); setColour("#ff0000"); setBrushSize(30);
    const r = stage.getBoundingClientRect();
    stage.dispatchEvent(P("pointerdown", r.left + 20, r.top + 150));
    stage.dispatchEvent(P("pointermove", r.left + 240, r.top + 150));
    stage.dispatchEvent(P("pointerup", r.left + 240, r.top + 150));
    await wait(100);
    await picturesReady();
    let pic = makePicture(1);
    check(px(pic, 150, 150) === "255,0,0", "photo at the back: the red line is drawn OVER the photo (" + px(pic, 150, 150) + ")");
    check(px(pic, 150, 210) === "0,0,255", "the rest of the photo shows (" + px(pic, 150, 210) + ")");
    // Bring the photo to the front: now it covers the line
    setTool("cursor"); selectItem(photo); moveLayer(Infinity);
    pic = makePicture(1);
    check(px(pic, 150, 150) === "0,0,255", "photo moved to the front: it's over the red line (" + px(pic, 150, 150) + ")");
    check(px(pic, 30, 150) === "255,0,0", "the line still shows outside the photo");
    // Undo puts it back behind
    undo(); await wait(300);
    pic = makePicture(1);
    check(px(pic, 150, 150) === "255,0,0" && stackItems()[0].classList.contains("imageItem"), "Undo: photo back behind the line");

    // ----- drawing layers -----
    addDrawingLayer(); await wait(50);
    check(drawLayers().length === 2 && canvas === drawLayers()[1] && /Layer 2/.test($("layerList").firstChild.textContent), "＋ New layer: Layer 2 on top, and it's the one being drawn on");
    setColour("#00aa00");
    stage.dispatchEvent(P("pointerdown", r.left + 150, r.top + 60));
    stage.dispatchEvent(P("pointermove", r.left + 150, r.top + 240));
    stage.dispatchEvent(P("pointerup", r.left + 150, r.top + 240));
    pic = makePicture(1);
    check(px(pic, 150, 150) === "0,170,0", "green on Layer 2 is over the red on Layer 1");
    // the eraser only rubs out the picked layer
    setTool("eraser");
    stage.dispatchEvent(P("pointerdown", r.left + 150, r.top + 150)); stage.dispatchEvent(P("pointerup", r.left + 150, r.top + 150));
    pic = makePicture(1);
    check(px(pic, 150, 150) === "255,0,0", "the eraser only rubs out Layer 2 (red underneath shows)");
    // hide / show
    toggleLayerHidden(drawLayers()[1]);
    pic = makePicture(1);
    check(px(pic, 150, 80) !== "0,170,0" && drawLayers()[1].style.display === "none", "hiding Layer 2 hides it (and it's not saved in the picture)");
    toggleLayerHidden(drawLayers()[1]);
    check(px(makePicture(1), 150, 80) === "0,170,0", "showing it again");
    // rename
    window.prompt = () => "Sky";
    await renameDrawingLayer(drawLayers()[1]);
    check(drawLayers()[1].dataset.name === "Sky" && /Sky/.test($("layerList").textContent), "rename a layer");
    // move a drawing layer below the photo
    moveInStack(byName("Layer 1"), 1); // Layer 1 up past Sky
    check(stackItems()[2] === byName("Layer 1") && stackItems()[1] === byName("Sky"), "drawing layers move in the stack too");
    // ----- saving and opening again -----
    setTool("brush");
    await saveNow();
    const id = currentDrawing.id;
    const saved = FB.drawings[id].state;
    check(saved.layers.length === 2 && saved.layers.some((l) => l.name === "Sky") && saved.order.length === 3, "saved: 2 layers, names, and the order");
    const pic1 = makePicture(1).toDataURL();
    await goHome(); await wait(200);
    await openSavedDrawing(id); await wait(500);
    check(drawLayers().length === 2 && byName("Sky") && stackItems()[2] === byName("Layer 1"), "opened again: the layers are back, in order");
    check(makePicture(1).toDataURL() === pic1, "opened again: the picture looks exactly the same");
    // ----- delete a layer -----
    window.confirm = () => true;
    await deleteDrawingLayer(byName("Sky"));
    check(drawLayers().length === 1 && px(makePicture(1), 150, 80) !== "0,170,0", "delete a layer");
    undo(); await wait(300);
    check(drawLayers().length === 2, "Undo brings the deleted layer back");
    // ----- Clear: back to one empty layer -----
    clearDrawing();
    check(drawLayers().length === 1 && document.querySelectorAll(".canvasItem").length === 0 && px(makePicture(1), 150, 150) === "255,255,255", "Clear: one empty layer, nothing else");
    // ----- an old drawing (from before layers) still opens -----
    const oldId = newDrawingId();
    const old = document.createElement("canvas"); old.width = 300; old.height = 200;
    const op = old.getContext("2d"); op.fillStyle = "#ff0000"; op.fillRect(0, 0, 50, 50);
    FB.drawings[oldId] = { id: oldId, owner: FB.me.id, title: "Old", state: { image: old.toDataURL(), items: "[]", lineEnds: "[]" }, pictures: {}, updated_at: new Date().toISOString() };
    await goHome(); await wait(200);
    await openSavedDrawing(oldId); await wait(500);
    check(drawLayers().length === 1 && px(makePicture(1), 10, 10) === "255,0,0", "a drawing from before layers opens as one layer");
    // SVG has the layers
    await savePicture(); await wait(100);
    $("saveFormat").value = "svg"; $("saveFormat").dispatchEvent(new Event("change"));
    const svg = await exportFile.text();
    check((svg.match(/<image /g) || []).length >= 1, "SVG export works with layers");
    $("saveFormat").value = "png"; $("exportDialog").close();
  } catch (e) {
    log("ERROR", e.stack);
  }
  document.title = "DONE";
})();
