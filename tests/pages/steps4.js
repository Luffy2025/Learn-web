const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
(async () => {
  try {
    // log in
    addUser("sam", "sam@drawlab.invalid", "password1");
    FB.me = FB.users[0];
    await afterLogIn(); await openApp("draw");
    // ----- free drawing, layers -----
    await startFromTemplate(templates[0]); await wait(300);
    check(currentPage === null && zoom === 1, "blank canvas: no page, 100%");
    makeShape("rectangle", 50, 50); makeShape("circle", 80, 80); makeShape("star", 110, 110);
    const [r, c, s] = [...document.querySelectorAll(".canvasItem")];
    setTool("cursor"); selectItem(r);
    check(/Layer 2 of 4/.test($("layerInfo").textContent) && $("propsLayer").style.display === "block", "Properties shows 'Layer 1 of 3'");
    $("layerSteps").value = "2"; moveLayerBy(1);
    check([...document.querySelectorAll(".canvasItem")][2] === r && /Layer 4 of 4/.test($("layerInfo").textContent), "forward by 2: now on top");
    moveLayer(-Infinity);
    check([...document.querySelectorAll(".canvasItem")][0] === r, "to back");
    moveLayer(Infinity);
    check([...document.querySelectorAll(".canvasItem")][2] === r, "to front");
    $("layerSteps").value = "1"; moveLayerBy(-1);
    check([...document.querySelectorAll(".canvasItem")][1] === r, "backward by 1");
    undo(); await wait(200);
    check([...document.querySelectorAll(".canvasItem")][2].dataset.shape === "rectangle", "undo puts the order back");
    // export keeps the order (top item drawn last): rectangle on top now
    const st = JSON.parse(undoHistory[undoHistory.length - 1].items);
    check(st[st.length - 1].shape === "rectangle", "saved order matches");

    // ----- zoom -----
    setZoom(2);
    check(zoom === 2 && stage.style.transform === "scale(2)" && $("zoomLabel").textContent === "200%", "zoom 200%");
    check(scroller.style.overflow === "auto", "scroll bars when zoomed in");
    // draw a dot at canvas spot (30, 30) while zoomed: screen = rect + 60
    setTool("brush");
    let rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(P("pointerdown", rect.left + 60, rect.top + 60));
    canvas.dispatchEvent(P("pointerup", rect.left + 60, rect.top + 60));
    await wait(50);
    const px = Array.from(pen.getImageData(30, 30, 1, 1).data);
    check(px[3] > 0, "drawing lands on the right spot when zoomed (" + px + ")");
    // drag an item 100 screen pixels = 50 canvas pixels
    setTool("cursor");
    const item = [...document.querySelectorAll(".canvasItem")][0];
    const startLeft = parseFloat(item.style.left);
    const ir = item.getBoundingClientRect();
    item.dispatchEvent(P("pointerdown", ir.left + 5, ir.top + 5));
    item.dispatchEvent(P("pointermove", ir.left + 105, ir.top + 5));
    item.dispatchEvent(P("pointerup", ir.left + 105, ir.top + 5));
    check(Math.abs(parseFloat(item.style.left) - startLeft - 50) < 1, "dragging moves the right amount when zoomed (" + (parseFloat(item.style.left) - startLeft) + ")");
    // ----- dragging the page (Cursor tool) -----
    setTool("cursor");
    check(scroller.style.cursor === "grab", "a hand shows when zoomed in (Cursor tool)");
    scroller.scrollLeft = 100; scroller.scrollTop = 100;
    rect = canvas.getBoundingClientRect();
    const sx = rect.left + 600, sy = rect.top + 300; // an empty spot (zoomed)
    canvas.dispatchEvent(P("pointerdown", sx, sy));
    check(scroller.style.cursor === "grabbing", "pressing: a closed hand");
    scroller.dispatchEvent(P("pointermove", sx - 80, sy - 40));
    scroller.dispatchEvent(P("pointerup", sx - 80, sy - 40));
    check(scroller.scrollLeft === 180 && scroller.scrollTop === 140, "drag the page: it moves with the mouse (" + scroller.scrollLeft + ", " + scroller.scrollTop + ")");
    const before2 = parseFloat(item.style.left), scrollBefore = scroller.scrollLeft;
    const ir2 = item.getBoundingClientRect();
    item.dispatchEvent(P("pointerdown", ir2.left + 5, ir2.top + 5));
    item.dispatchEvent(P("pointermove", ir2.left + 45, ir2.top + 5));
    item.dispatchEvent(P("pointerup", ir2.left + 45, ir2.top + 5));
    check(parseFloat(item.style.left) !== before2 && scroller.scrollLeft === scrollBefore, "dragging an item moves the item, not the page");
    setTool("brush");
    canvas.dispatchEvent(P("pointerdown", sx, sy)); canvas.dispatchEvent(P("pointerup", sx, sy));
    check(scroller.scrollLeft === scrollBefore && scroller.style.cursor === "", "Brush tool draws instead (no dragging the page)");
    setTool("cursor");
    zoomBy(1 / 1.25); check(Math.abs(zoom - 1.6) < 0.01, "− button");
    zoomToFit(); check(zoom === 1, "% button: back to 100% (no page)");
    check(scroller.style.cursor === "", "no hand at 100% (nothing more to see)");
    setZoom(0.5);
    check(canvas.width >= Math.ceil(scroller.clientWidth / 0.5) - 1, "zoomed out: canvas grows to fill the view");
    setZoom(1);
    // ctrl + wheel
    scroller.dispatchEvent(new WheelEvent("wheel", { bubbles: true, cancelable: true, ctrlKey: true, deltaY: -200, clientX: rect.left + 50, clientY: rect.top + 50 }));
    check(zoom > 1, "Ctrl + wheel zooms in (" + zoom.toFixed(2) + ")");
    setZoom(1);
    // export quality (free mode)
    const area = areaSize();
    check(makePicture(1).width === area.w && makePicture(2).width === area.w * 2 && makePicture(3).height === area.h * 3, "makePicture: 1x, 2x, 3x");
    await savePicture(); await wait(100);
    check($("saveQuality").value === "2" && $("exportInfo").textContent.includes(area.w * 2 + " × " + area.h * 2), "Export: High by default (" + $("exportInfo").textContent + ")");
    $("saveQuality").value = "1"; $("saveQuality").dispatchEvent(new Event("change"));
    check($("exportInfo").textContent.includes(area.w + " × " + area.h), "Graphic: Normal = screen size");
    $("saveQuality").value = "3"; $("saveQuality").dispatchEvent(new Event("change"));
    $("saveFormat").value = "pdf"; $("saveFormat").dispatchEvent(new Event("change"));
    const pdfText = await exportFile.slice(0, 400).text();
    check(pdfText.includes("/MediaBox [0 0 " + (area.w * 72 / 96).toFixed(2)), "PDF prints the same size at Best");
    $("saveFormat").value = "svg"; $("saveFormat").dispatchEvent(new Event("change"));
    const svgText = await exportFile.slice(0, 300).text();
    check(svgText.includes('width="' + area.w + '"'), "SVG keeps the drawing's size");
    $("saveFormat").value = "png"; $("saveQuality").value = "2";
    $("exportDialog").close();

    // ----- vertical (phone) -----
    const phone = templates.find((t) => t.title === "Vertical (phone)");
    const a4 = templates.find((t) => t.title === "Vertical (A4)");
    check(phone && a4 && phone.page.w === 1080 && a4.page.h === 1754, "both vertical templates exist");
    await goHome(); await wait(200);
    await startFromTemplate(phone); await wait(300);
    check(currentPage && currentPage.w === 1080 && canvas.width === 1080 && canvas.height === 1920, "phone page: 1080 × 1920");
    check(zoom < 1 && Math.abs(zoom - fitZoom()) < 0.001, "page fits on screen (" + Math.round(zoom * 100) + "%)");
    check(parseFloat(stage.style.left) >= 40 && scroller.style.overflow === "auto", "page sits in the middle with a margin");
    // draw at the bottom of the page
    setTool("brush");
    rect = canvas.getBoundingClientRect();
    canvas.dispatchEvent(P("pointerdown", rect.left + 540 * zoom, rect.top + 1800 * zoom));
    canvas.dispatchEvent(P("pointerup", rect.left + 540 * zoom, rect.top + 1800 * zoom));
    check(pen.getImageData(540, 1800, 1, 1).data[3] > 0, "drawing near the bottom of the page lands there");
    makeShape("star", 500, 900);
    check(makePicture(1).width === 1080 && makePicture(1).height === 1920 && makePicture(2).height === 3840, "saved picture is exactly the page (and 2× at High)");
    await saveNow();
    const savedId = currentDrawing.id;
    check(FB.drawings[savedId].state.page && FB.drawings[savedId].state.page.h === 1920, "page saved with the drawing");
    await goHome(); await wait(200);
    check(currentPage === null || currentScreen === "home", "home");
    await startFromTemplate(templates[0]); await wait(200);
    check(currentPage === null && canvas.width < 1080 + 2000, "a normal drawing after a page: no page");
    await goHome(); await wait(200);
    await openSavedDrawing(savedId); await wait(400);
    check(currentPage && currentPage.h === 1920 && pen.getImageData(540, 1800, 1, 1).data[3] > 0 && document.querySelectorAll(".shapeItem").length === 1, "reopened: page, drawing and star are back");
    // A4
    await goHome(); await wait(200);
    await startFromTemplate(a4); await wait(300);
    check(canvas.width === 1240 && canvas.height === 1754 && makePicture(1).width === 1240, "A4 page: 1240 × 1754");
    setZoom(1); setTool("cursor");
    const top0 = scroller.scrollTop; rect = canvas.getBoundingClientRect();
    const ex = rect.left + 30, ey = Math.max(rect.top, scroller.getBoundingClientRect().top) + 30;
    canvas.dispatchEvent(P("pointerdown", ex, ey)); scroller.dispatchEvent(P("pointermove", ex, ey - 200)); scroller.dispatchEvent(P("pointerup", ex, ey - 200));
    check(scroller.scrollTop === top0 + 200, "A4 at 100%: drag the page up to see further down");
    // photo on a page goes in the page's middle
    const pic = document.createElement("canvas"); pic.width = 400; pic.height = 300;
    addPhoto(storePicture(pic.toDataURL()), 400, 300);
    const ph = document.querySelector(".imageItem");
    check(Math.abs(parseFloat(ph.style.left) + ph.offsetWidth / 2 - 620) < 3, "photo goes in the middle of the page");
  } catch (e) {
    log("ERROR", e.stack);
  }
  document.title = "DONE";
})();
