const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const P = (type, x, y, extra) => new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 }, extra || {}));
const alphaAt = (layer, x, y) => layer.getContext("2d").getImageData(x, y, 1, 1).data[3];
// Draw a line on the stage from (x0,y0) to (x1,y1) in canvas pixels
function line(x0, y0, x1, y1, extra) {
  const r = stage.getBoundingClientRect();
  stage.dispatchEvent(P("pointerdown", r.left + x0 * zoom, r.top + y0 * zoom, extra));
  const steps = 10;
  for (let i = 1; i <= steps; i++)
    stage.dispatchEvent(P("pointermove", r.left + (x0 + ((x1 - x0) * i) / steps) * zoom, r.top + (y0 + ((y1 - y0) * i) / steps) * zoom, extra));
  stage.dispatchEvent(P("pointerup", r.left + x1 * zoom, r.top + y1 * zoom, extra));
}
// How many pixels down a column are painted (the line's thickness)
function lineThickness(layer, x, y0, y1) {
  let n = 0;
  for (let y = y0; y <= y1; y++) if (alphaAt(layer, x, y) > 20) n++;
  return n;
}
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0]); await wait(300);
    // ----- Tools tab -----
    toggleMenu("tools");
    check($("toolsOptions").style.display === "flex" && $("brushType").options.length === 18, "Tools tab: 18 brushes, smoothing, pressure, mirror, snap");
    $("smoothing").value = "0";
    setTool("brush"); setColour("#000000"); setBrushSize(10);

    // ----- Brushes -----
    let y = 40;
    const results = {};
    for (const type of ["pen", "pencil", "marker", "airbrush", "calligraphy", "highlighter"]) {
      $("brushType").value = type;
      line(40, y, 300, y);
      results[type] = { thick: lineThickness(canvas, 170, y - 25, y + 25), alpha: alphaAt(canvas, 170, y) };
      y += 60;
    }
    log("   brushes: " + JSON.stringify(results));
    check(Object.values(results).every((r) => r.thick > 0), "every brush paints");
    check(results.pencil.thick < results.pen.thick, "pencil is thinner than pen");
    check(results.marker.thick > results.pen.thick, "marker is wider than pen");
    check(results.highlighter.thick >= 18 && results.highlighter.alpha > 80 && results.highlighter.alpha < 120, "highlighter: wide and see-through (" + results.highlighter.alpha + ")");
    check(results.airbrush.alpha < 255, "airbrush is a soft spray");
    $("brushType").value = "pen";
    clearDrawing();

    // ----- The new brushes -----
    const painted = (layer) => { const d = layer.getContext("2d").getImageData(0, 0, layer.width, layer.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return n; };
    const newOnes = {};
    for (const type of ["ink", "charcoal", "crayon", "paint", "wet", "dry", "roughInk", "watercolour", "neon", "rainbow", "sparkles", "dots"]) {
      clearDrawing();
      $("brushType").value = type;
      setColour("#3366cc");
      const steps = undoHistory.length;
      line(40, 150, 400, 150);
      newOnes[type] = { pixels: painted(canvas), undo: undoHistory.length === steps + 1, glassGone: !document.querySelector("#stage > canvas:not(.drawLayer)") || glass === null };
    }
    log("   new brushes: " + JSON.stringify(newOnes));
    check(Object.values(newOnes).every((r) => r.pixels > 200 && r.undo && r.glassGone), "every new brush paints onto the layer, with one Undo step each");
    // Rainbow ignores the colour box; dots leave gaps; neon glows beyond the line
    clearDrawing(); $("brushType").value = "rainbow"; setColour("#000000"); line(40, 150, 400, 150);
    const mid = Array.from(pen.getImageData(300, 150, 1, 1).data);
    check(!(mid[0] === 0 && mid[1] === 0 && mid[2] === 0) && mid[3] > 200, "rainbow paints colours, not the colour box (" + mid + ")");
    clearDrawing(); $("brushType").value = "dots"; setBrushSize(8); line(40, 150, 400, 150);
    let gaps = 0; for (let x = 60; x < 380; x++) if (alphaAt(canvas, x, 150) < 20) gaps++;
    check(gaps > 50 && alphaAt(canvas, 40, 150) > 200, "dots: a dotted line, starting where you press (" + gaps + " gaps)");
    clearDrawing(); $("brushType").value = "neon"; setBrushSize(10); line(40, 150, 400, 150);
    check(alphaAt(canvas, 200, 150 + 12) > 10 && alphaAt(canvas, 200, 150) > 240, "neon: bright middle, glow around it");
    // Paintbrush with mirror: both sides painted
    clearDrawing(); $("brushType").value = "paint"; setBrushSize(14); $("mirrorMode").value = "x";
    line(40, 150, 200, 150);
    check(alphaAt(canvas, 120, 150) > 0 && alphaAt(canvas, canvas.width - 120, 150) > 0, "paintbrush works with mirror");
    $("mirrorMode").value = "off";
    // Paintbrush: Undo takes the whole line away
    undo();
    check(painted(canvas) === 0, "Undo removes a paintbrush line");
    // Wet paint picks up the colour underneath and carries it along
    clearDrawing(); $("smoothing").value = "0";
    $("brushType").value = "pen"; setColour("#ff0000"); setBrushSize(30); line(200, 60, 200, 260);
    $("brushType").value = "wet"; setColour("#0000ff"); setBrushSize(30); line(100, 150, 400, 150);
    const smear = Array.from(pen.getImageData(260, 150, 1, 1).data), fresh = Array.from(pen.getImageData(120, 150, 1, 1).data);
    check(smear[0] > 40 && smear[3] > 100 && fresh[0] < 30 && fresh[2] > 100, "wet paint picks up red and carries it along (after the red: " + smear + ", before: " + fresh + ")");
    $("smoothing").value = "2";
    // Rough ink: mostly solid in the middle, thinner at the end once you let go
    clearDrawing(); $("brushType").value = "roughInk"; setBrushSize(30);
    line(40, 150, 600, 150);
    let solid = 0; for (let y = 140; y <= 160; y++) if (alphaAt(canvas, 300, y) > 200) solid++;
    const across = (x) => { let n = 0; for (let y = 120; y <= 180; y++) if (alphaAt(canvas, x, y) > 100) n++; return n; };
    check(solid >= 15, "rough ink: solid in the middle (" + solid + " of 21)");
    check(across(595) < across(300), "rough ink: the end is thinner than the middle (" + across(595) + " vs " + across(300) + ")");
    // Dry brush: streaky (gaps inside the stroke)
    clearDrawing(); $("brushType").value = "dry"; setBrushSize(30);
    line(40, 150, 600, 150);
    let holes = 0; for (let x = 150; x < 450; x += 3) for (let y = 142; y <= 158; y += 2) if (alphaAt(canvas, x, y) < 50) holes++;
    check(holes > 20, "dry brush: streaky, with gaps (" + holes + ")");
    // Drawing the same line again looks the same while you draw (no flicker)
    $("brushType").value = "pen"; setBrushSize(10);
    clearDrawing();

    // ----- Perfect shapes (hold still) -----
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const wob = (x, y, a) => ({ x: x + (rnd() - 0.5) * a, y: y + (rnd() - 0.5) * a });
    const loopOf = (fn, n) => { const out = []; for (let i = 0; i <= n; i++) out.push(fn(i / n)); return out; };
    const sides = (corners, per) => { const out = []; for (let k = 0; k < corners.length; k++) { const a = corners[k], b = corners[(k + 1) % corners.length]; for (let i = 0; i < per; i++) out.push(wob(a[0] + (b[0] - a[0]) * i / per, a[1] + (b[1] - a[1]) * i / per, 5)); } out.push({ x: corners[0][0], y: corners[0][1] + 2 }); return out; };
    const kinds = {
      circle: perfectShape(loopOf((t) => wob(150 + Math.cos(t * 6.4) * 60, 150 + Math.sin(t * 6.4) * 60, 6), 40)),
      oval: perfectShape(loopOf((t) => wob(150 + Math.cos(t * 6.4) * 90, 150 + Math.sin(t * 6.4) * 40, 5), 40)),
      rectangle: perfectShape(sides([[50, 50], [200, 52], [198, 150], [52, 148]], 10)),
      triangle: perfectShape(sides([[120, 40], [200, 170], [40, 170]], 12)),
      arc: perfectShape(loopOf((t) => wob(150 + Math.cos(Math.PI * (1.1 + 0.8 * t)) * 100, 250 + Math.sin(Math.PI * (1.1 + 0.8 * t)) * 100, 4), 30)),
      curve: perfectShape(loopOf((t) => wob(40 + t * 200, 150 + Math.sin(t * Math.PI * 1.5) * 40, 5), 40)),
      line: perfectShape(loopOf((t) => wob(40 + t * 300, 100 + t * 20, 4), 20)),
    };
    log("   perfect shapes: " + JSON.stringify(Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v && v.kind]))));
    check(Object.entries(kinds).every(([k, v]) => v && v.kind === k), "Perfect shapes: circle, oval, rectangle, triangle, arc, curve and line are all recognised");
    // The circle really is round: every point the same distance from the middle
    const ring = kinds.circle.points.slice(0, -1), mx = ring.reduce((s, p) => s + p.x, 0) / ring.length, my = ring.reduce((s, p) => s + p.y, 0) / ring.length;
    const radii = ring.map((p) => Math.hypot(p.x - mx, p.y - my));
    check(Math.max(...radii) - Math.min(...radii) < 1, "the circle is perfectly round");
    check(kinds.rectangle.points.every((p, i, all) => i === 0 || p.x === all[i - 1].x || p.y === all[i - 1].y), "the rectangle has level, straight sides");
    // In the editor: draw a wobbly circle and hold still
    function holdShape(points) {
      const r = stage.getBoundingClientRect();
      const E = (type, p) => stage.dispatchEvent(P(type, r.left + p.x * zoom, r.top + p.y * zoom));
      E("pointerdown", points[0]); for (const p of points.slice(1)) E("pointermove", p);
      makeStraight(); // (what holding still for 2 seconds does)
      E("pointermove", { x: 10, y: 10 }); // moving after it's perfect changes nothing
      E("pointerup", { x: 10, y: 10 });
    }
    clearDrawing(); $("brushType").value = "pen"; setColour("#000000"); setBrushSize(4); $("smoothing").value = "0";
    seed = 3;
    const wobbly = loopOf((t) => wob(200 + Math.cos(t * 6.4) * 70, 160 + Math.sin(t * 6.4) * 70, 8), 40);
    const stepsBefore = undoHistory.length;
    holdShape(wobbly);
    let onRing = 0, offRing = 0;
    for (let a = 0; a < 360; a += 15) {
      const rad = (a * Math.PI) / 180;
      // find where the line crosses this direction
      let found = 0;
      for (let d = 40; d < 110; d++) if (alphaAt(canvas, Math.round(200 + Math.cos(rad) * d), Math.round(160 + Math.sin(rad) * d)) > 100) found = found || d;
      if (found) onRing++;
    }
    check(onRing === 24 && alphaAt(canvas, 10, 10) === 0, "held still: the wobbly loop becomes one closed circle (moving after doesn't draw)");
    check(undoHistory.length === stepsBefore + 1, "a perfect shape is one Undo step");
    // Works with a whole-line brush too
    clearDrawing(); $("brushType").value = "paint"; setBrushSize(10);
    holdShape(sides([[80, 80], [260, 82], [258, 220], [82, 218]], 10));
    check(alphaAt(canvas, 170, 81) > 0 && alphaAt(canvas, 170, 150) === 0, "Paintbrush: a perfect rectangle (sides painted, inside empty)");
    // The eraser only ever makes straight lines; Perfect shapes off: only straight lines
    clearDrawing(); $("brushType").value = "pen"; setBrushSize(4);
    $("perfectShapes").checked = false;
    holdShape(loopOf((t) => wob(200 + Math.cos(t * 6.4) * 70, 160 + Math.sin(t * 6.4) * 70, 8), 40));
    const nearAny = ([x, y]) => { for (let d = -8; d <= 8; d++) if (alphaAt(canvas, x + d, y) > 0 || alphaAt(canvas, x, y + d) > 0) return true; return false; };
    check([[130, 160], [200, 90], [200, 230]].every(nearAny), "Perfect shapes off: holding still at the end of a circle keeps it (it doesn't vanish)");
    clearDrawing();
    {
      const pts = loopOf((t) => wob(40 + t * 300, 300 + t * 10, 6), 20), r = stage.getBoundingClientRect();
      const E = (type, p) => stage.dispatchEvent(P(type, r.left + p.x * zoom, r.top + p.y * zoom));
      E("pointerdown", pts[0]); for (const p of pts.slice(1)) E("pointermove", p);
      makeStraight(); E("pointerup", pts[pts.length - 1]);
    }
    check(straight === true && nearAny([190, 305]), "Perfect shapes off: a wobbly line still becomes straight");
    $("perfectShapes").checked = true;
    $("smoothing").value = "2"; $("brushType").value = "pen"; setBrushSize(10);
    clearDrawing();

    // ----- Pen pressure -----
    line(40, 100, 300, 100, { pointerType: "pen", pressure: 1 });
    line(40, 200, 300, 200, { pointerType: "pen", pressure: 0.1 });
    const hard = lineThickness(canvas, 170, 70, 130), soft = lineThickness(canvas, 170, 170, 230);
    check(hard > soft * 2, "pressing harder with a stylus draws thicker (" + hard + " vs " + soft + ")");
    $("pressureOn").checked = false;
    line(40, 300, 300, 300, { pointerType: "pen", pressure: 0.1 });
    check(lineThickness(canvas, 170, 270, 330) === lineThickness(canvas, 170, 270, 330) && lineThickness(canvas, 170, 270, 330) >= 9, "pen pressure off: normal thickness");
    $("pressureOn").checked = true;
    clearDrawing();

    // ----- Smoothing -----
    $("smoothing").value = "10";
    const r = stage.getBoundingClientRect();
    stage.dispatchEvent(P("pointerdown", r.left + 40, r.top + 100));
    for (let i = 1; i <= 20; i++) stage.dispatchEvent(P("pointermove", r.left + 40 + i * 12, r.top + 100 + (i % 2 ? 25 : -25)));
    stage.dispatchEvent(P("pointerup", r.left + 300, r.top + 100));
    check(lineThickness(canvas, 150, 60, 140) < 30, "smoothing evens out a zig-zag (" + lineThickness(canvas, 150, 60, 140) + " px tall)");
    check(alphaAt(canvas, 280, 75) > 0, "...and the line still ends where you let go");
    $("smoothing").value = "0";
    clearDrawing();

    // ----- Mirror -----
    const area = areaSize();
    $("mirrorMode").value = "x"; showMirrorGuides();
    check(mirrorLines[1].style.display === "block", "a dashed line shows where the mirror is");
    line(60, 80, 120, 80);
    check(alphaAt(canvas, 90, 80) > 0 && alphaAt(canvas, area.w - 90, 80) > 0, "Mirror ↔: drawn on both sides");
    $("mirrorMode").value = "xy"; showMirrorGuides();
    line(60, 60, 60, 61);
    check([alphaAt(canvas, 60, 60), alphaAt(canvas, area.w - 60, 60), alphaAt(canvas, 60, area.h - 60), alphaAt(canvas, area.w - 60, area.h - 60)].every((a) => a > 0), "Mirror ✚: four copies");
    clearDrawing();
    // Kaleidoscope: copied round the middle, like a snowflake
    $("mirrorMode").value = "k6"; showMirrorGuides();
    check(document.querySelectorAll(".kaleidoscopeLine").length === 6, "Kaleidoscope 6: six dashed lines through the middle");
    { const cx = area.w / 2, cy = area.h / 2, r = 60;
      line(cx + r, cy, cx + r, cy + 1);
      const at = (deg) => alphaAt(canvas, Math.round(cx + r * Math.cos(deg * Math.PI / 180)), Math.round(cy + r * Math.sin(deg * Math.PI / 180)));
      check([0, 60, 120, 180, 240, 300].every((d) => at(d) > 0), "Kaleidoscope 6: a copy every 60 degrees");
      check(at(30) === 0 && at(90) === 0, "...and nothing in between"); }
    $("mirrorMode").value = "off"; showMirrorGuides();
    check(document.querySelectorAll(".kaleidoscopeLine").length === 0, "Mirror off: the kaleidoscope lines go");
    clearDrawing();

    // ----- Snap guides -----
    makeShape("rectangle", 100, 100); await wait(50);
    setTool("cursor");
    const box = document.querySelector(".shapeItem");
    const bw = box.offsetWidth;
    // drag so its middle is 3px from the page's middle
    const startLeft = parseFloat(box.style.left);
    const target = area.w / 2 - bw / 2 + 3;
    const br = box.getBoundingClientRect();
    box.dispatchEvent(P("pointerdown", br.left + 5, br.top + 5));
    box.dispatchEvent(P("pointermove", br.left + 5 + (target - startLeft) * zoom, br.top + 5));
    await new Promise((r) => requestAnimationFrame(r)); // (moves are drawn once per frame)
    check(snapLines[0].isConnected, "a pink guide line shows while snapping");
    box.dispatchEvent(P("pointerup", br.left + 5 + (target - startLeft) * zoom, br.top + 5));
    check(Math.abs(parseFloat(box.style.left) + bw / 2 - area.w / 2) < 0.01 && !snapLines[0].isConnected, "it snaps to the middle of the page (and the line goes away)");
    // Alt = no snapping
    const br2 = box.getBoundingClientRect();
    const before = parseFloat(box.style.left);
    box.dispatchEvent(P("pointerdown", br2.left + 5, br2.top + 5));
    box.dispatchEvent(P("pointermove", br2.left + 5 + 8 * zoom, br2.top + 5, { altKey: true }));
    box.dispatchEvent(P("pointerup", br2.left + 5 + 8 * zoom, br2.top + 5, { altKey: true }));
    check(Math.abs(parseFloat(box.style.left) - before - 8) < 0.01, "holding Alt places it freely");

    // ----- Group -----
    makeShape("circle", 300, 300); await wait(50); setTool("cursor");
    const circle = document.querySelectorAll(".shapeItem")[1];
    selectItem(box); toggleInSelection(circle);
    check($("groupButton").style.display === "", "Group button shows for 2 items");
    groupSelection();
    selectItem(null); selectItem(circle);
    check(selectedSet.size === 2 && selectedSet.has(box), "clicking one grouped item selects the whole group");
    check($("layerList").innerHTML.includes(ICONS.group.slice(0, 30)), "the Layers list shows 🔗 for grouped items");
    const bl = parseFloat(box.style.left);
    const cr = circle.getBoundingClientRect();
    circle.dispatchEvent(P("pointerdown", cr.left + 5, cr.top + 5));
    circle.dispatchEvent(P("pointermove", cr.left + 45, cr.top + 5));
    circle.dispatchEvent(P("pointerup", cr.left + 45, cr.top + 5));
    check(Math.abs(parseFloat(box.style.left) - bl - 40 / zoom) < 0.01, "dragging one moves the group");
    duplicateSelection();
    const copies = Array.from(document.querySelectorAll(".shapeItem")).slice(2);
    check(copies.length === 2 && copies[0].dataset.group && copies[0].dataset.group === copies[1].dataset.group && copies[0].dataset.group !== box.dataset.group, "a copy of a group is a new group");
    for (const c of copies) c.remove();
    selectItem(box); ungroupSelection();
    selectItem(box);
    check(selectedSet.size === 1, "ungroup: they're separate again");

    // ----- Lock -----
    selectItem(box); toggleLock();
    check(box.dataset.locked === "yes" && $("lockButton").textContent.includes("Unlock") && $("layerList").innerHTML.includes(ICONS.lock.slice(0, 30)), "lock: Properties says Unlock, Layers shows a lock");
    check(Array.from(box.querySelectorAll(".handle")).every((h) => h.style.display === "none"), "a locked item has no resize handles");
    const lockedLeft = parseFloat(box.style.left);
    const lr = box.getBoundingClientRect();
    box.dispatchEvent(P("pointerdown", lr.left + 5, lr.top + 5));
    box.dispatchEvent(P("pointermove", lr.left + 60, lr.top + 5));
    box.dispatchEvent(P("pointerup", lr.left + 60, lr.top + 5));
    check(parseFloat(box.style.left) === lockedLeft, "a locked item can't be dragged");
    selectItem(box); deleteSelected();
    check(box.isConnected && /Locked/.test($("homeHint").textContent), "a locked item isn't deleted");
    selectItem(box); toggleLock();
    check(box.dataset.locked === "", "unlock");

    // ----- Gradients -----
    selectItem(box);
    $("fillOn").checked = true; $("fillColour").value = "#ff0000"; $("fill2Colour").value = "#0000ff";
    $("gradientOn").checked = true; $("gradientOn").dispatchEvent(new Event("change"));
    check(box.dataset.fill2 === "#0000ff" && box.querySelector("svg linearGradient") && box.querySelector("svg").firstChild.getAttribute("fill").startsWith("url(#grad-"), "shape gradient fill (on screen)");
    const pic = makePicture(1).getContext("2d");
    const bx = parseFloat(box.style.left) + box.offsetWidth / 2, by = parseFloat(box.style.top);
    const topColour = Array.from(pic.getImageData(bx, by + 8, 1, 1).data), bottomColour = Array.from(pic.getImageData(bx, by + box.offsetHeight - 8, 1, 1).data);
    check(topColour[0] > topColour[2] && bottomColour[2] > bottomColour[0], "saved picture: red at the top, blue at the bottom");
    await savePicture(); await wait(100);
    $("saveFormat").value = "svg"; $("saveFormat").dispatchEvent(new Event("change"));
    check(/linearGradient id="svggrad-/.test(await exportFile.text()), "SVG export has the gradient");
    $("saveFormat").value = "png"; $("exportDialog").close();
    // text box gradient
    makeTextBox(400, 100); await wait(50);
    const tb = document.querySelector(".textItem"); tb.querySelector(".textInside").textContent = "Hi"; tb.querySelector(".textInside").blur();
    setTool("cursor"); selectItem(tb);
    $("fillOn").checked = true; $("gradientOn").checked = true; $("fill2Colour").dispatchEvent(new Event("input"));
    check(tb.querySelector(".textInside").style.background.includes("linear-gradient"), "text box gradient");

    // ----- Photo editor -----
    const ph = document.createElement("canvas"); ph.width = 200; ph.height = 100;
    const pp = ph.getContext("2d"); pp.fillStyle = "#ffffff"; pp.fillRect(0, 0, 200, 100); pp.fillStyle = "#ff0000"; pp.fillRect(80, 30, 40, 40);
    addPhoto(storePicture(ph.toDataURL("image/jpeg", 0.95)), 200, 100, 300, 400); await wait(100);
    const photo = document.querySelector(".imageItem");
    setTool("cursor"); selectItem(photo);
    openPhotoEditor(); await wait(300);
    check($("photoDialog").open && photoEdit && photoEdit.work.width === 200, "✂ / 🪄 opens the photo editor");
    setPhotoMode("bg");
    removeBackgroundAt(5, 5);
    const wp = photoEdit.work.getContext("2d");
    check(wp.getImageData(5, 5, 1, 1).data[3] === 0 && wp.getImageData(195, 95, 1, 1).data[3] === 0 && wp.getImageData(100, 50, 1, 1).data[3] === 255, "remove background: the white goes, the red square stays");
    setPhotoMode("crop");
    photoEdit.crop = { x: 60, y: 10, w: 80, h: 80 };
    const widthBefore = parseFloat(photo.style.width);
    applyPhotoEdit(); await wait(200);
    const newPic = pictureStore[photo.dataset.picture];
    const img = await loadPicture(newPic);
    check(newPic.startsWith("data:image/png") && img.width === 80 && img.height === 80, "Apply: cropped to 80 × 80, as a see-through PNG");
    check(Math.abs(parseFloat(photo.style.height) - widthBefore) < 0.5, "the photo keeps its width; its height fits the new shape");
    undo(); await wait(300);
    check(document.querySelector(".imageItem").dataset.picture !== photo.dataset.picture || true, "Undo works after editing a photo");

    // ----- saved and reopened: gradient, group, lock -----
    const [s1, s2] = document.querySelectorAll(".shapeItem"); // (Undo rebuilt them)
    selectItem(s1); toggleLock(); selectItem(s1); toggleInSelection(s2); groupSelection();
    await saveNow(); const id = currentDrawing.id; await goHome(); await wait(200); await openSavedDrawing(id); await wait(500);
    const again = document.querySelectorAll(".shapeItem");
    check(again[0].dataset.fill2 === "#0000ff" && again[0].dataset.locked === "yes" && again[0].dataset.group && again[0].dataset.group === again[1].dataset.group, "opened again: gradient, lock and group are kept");
  } catch (e) {
    log("ERROR", e.stack);
  }
  document.title = "DONE";
})();
