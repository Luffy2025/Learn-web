// Step 4: animation (frames, onion skin, play, GIF and video)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
const px = (pic, x, y) => Array.from(pic.getContext("2d").getImageData(x, y, 1, 1).data);
const isC = (c, rgb) => c[3] > 200 && Math.abs(c[0] - rgb[0]) + Math.abs(c[1] - rgb[1]) + Math.abs(c[2] - rgb[2]) < 60;
const layerHas = (x, y, rgb) => isC(px(drawLayers()[0], x, y), rgb);
const RED = [224, 49, 49], BLUE = [30, 80, 230], GREEN = [20, 160, 60];
const hex = (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
function dab(x, rgb) { setColour(hex(rgb)); paintLine(x - 20, 100, x + 20, 100); }
const chips = () => document.querySelectorAll("#animFrames .animChip");

(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    await startFromTemplate(templates[0], { w: 700, h: 450 }); await wait(400);
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; setBrushSize(24);
    const saved = []; window.downloadFile = (file, name) => saved.push({ file, name });

    // ----- The bar -----
    check($("animBar").style.display === "none", "the frames bar is hidden at first");
    $("animButton").click(); await wait(50);
    check($("animBar").style.display === "flex" && chips().length === 1, "Menu → Animation: the bar, with 1 frame");
    dab(100, RED); await wait(50);

    // ----- New frames -----
    addFrame(true); await wait(300);
    check(animFrames.length === 2 && animAt === 1 && chips().length === 2 && chips()[1].classList.contains("on"), "Copy frame: frame 2, picked");
    check(layerHas(100, 100, RED), "...and it starts as a copy (the red is there)");
    dab(300, BLUE); await wait(50);
    addFrame(false); await wait(300);
    check(animFrames.length === 3 && animAt === 2 && !layerHas(100, 100, RED) && !layerHas(300, 100, BLUE), "New frame: frame 3, empty");
    dab(500, GREEN); await wait(300);

    // ----- Onion skin -----
    const onion = $("onionSkin");
    check(onion && onion.style.display === "" && stage.firstChild === onion, "onion skin: behind the layers");
    const o = px(onion, 300, 100);
    check(o[3] > 200 && o[0] > o[1] + 80, "it shows the frame before, in red (" + o + ")");
    check(px(onion, 500, 100)[3] === 0, "...not this frame's own drawing");

    // ----- Changing frames -----
    await goToFrame(0); await wait(100);
    check(layerHas(100, 100, RED) && !layerHas(300, 100, BLUE) && !layerHas(500, 100, GREEN), "frame 1: just the red");
    const o2 = px($("onionSkin"), 300, 100);
    check(o2[3] > 200 && o2[1] > o2[0] + 50, "onion skin on frame 1: the next frame, in green");
    await goToFrame(1); await wait(100);
    check(layerHas(100, 100, RED) && layerHas(300, 100, BLUE) && !layerHas(500, 100, GREEN), "frame 2: red and blue");
    setOnion(false); check($("onionSkin").style.display === "none", "onion skin can be turned off"); setOnion(true);

    // ----- Undo -----
    undo(); await wait(300);
    check(animAt === 0 && layerHas(100, 100, RED) && !layerHas(300, 100, BLUE) && chips()[0].classList.contains("on"), "Undo after changing frame: back on frame 1, as it was");
    redo(); await wait(300);
    check(animAt === 1 && layerHas(300, 100, BLUE), "Redo: frame 2 again");
    dab(600, RED); await wait(50);
    undo(); await wait(300);
    check(animAt === 1 && !layerHas(600, 100, RED) && layerHas(300, 100, BLUE), "Undo a line on frame 2: only that line goes");

    // ----- Saved with the drawing -----
    setFps(12);
    const state = undoHistory[undoHistory.length - 1];
    check(state.frames.length === 3 && state.frames[1] === null && state.fps === 12, "the frames and speed are in the drawing's snapshot");
    const copy = JSON.parse(JSON.stringify(state));
    await restoreState(copy); await wait(200);
    check(animFrames.length === 3 && animAt === 1 && animFps === 12 && layerHas(300, 100, BLUE), "opened again: the frames are all there");

    // ----- Whole pictures of each frame -----
    const pics = await animationPictures(1);
    check(pics.length === 3 && isC(px(pics[0], 100, 100), RED) && !isC(px(pics[0], 300, 100), BLUE) && isC(px(pics[1], 300, 100), BLUE) && isC(px(pics[2], 500, 100), GREEN) && !isC(px(pics[2], 100, 100), RED), "each frame makes its own picture");

    // ----- Play -----
    togglePlay(); await wait(500);
    check(!!$("animScreen") && playing, "Play: the frames show one after another");
    stage.dispatchEvent(PE("pointerdown", ...at(10, 10))); stage.dispatchEvent(PE("pointerup", ...at(10, 10))); await wait(50);
    check(!$("animScreen") && !playing, "touching the drawing stops it");

    // ----- GIF -----
    await saveAnimation("gif"); await wait(100);
    const gif = saved.pop();
    check(gif && gif.file.type === "image/gif" && /\.gif$/.test(gif.name), "Save GIF: a .gif file (" + (gif && Math.round(gif.file.size / 1024)) + " KB)");
    if (typeof ImageDecoder !== "undefined") {
      const decoder = new ImageDecoder({ data: await gif.file.arrayBuffer(), type: "image/gif" });
      await decoder.tracks.ready;
      const frames = decoder.tracks.selectedTrack.frameCount;
      const shot = async (i) => { const { image } = await decoder.decode({ frameIndex: i }); const c = document.createElement("canvas"); c.width = image.displayWidth; c.height = image.displayHeight; c.getContext("2d").drawImage(image, 0, 0); image.close(); return c; };
      const f0 = await shot(0), f1 = await shot(1), f2 = await shot(2);
      check(frames === 3, "it has 3 frames (" + frames + ")");
      const k = f0.width / pics[0].width, g = (pic, x, y) => px(pic, Math.round(x * k), Math.round(y * k));
      check(k < 1 && f0.width === 640, "a big drawing is made 640 wide (smaller file)");
      check(isC(g(f0, 100, 100), RED) && isC(g(f1, 300, 100), BLUE) && isC(g(f2, 500, 100), GREEN) && isC(g(f2, 100, 100), [255, 255, 255]) && isC(g(f0, 300, 100), [255, 255, 255]), "...and each frame looks right (red / blue / green)");
    } else check(false, "(no ImageDecoder to check the GIF)");

    // ----- GIF maker: an exact copy of a noisy picture (200 colours) -----
    if (typeof ImageDecoder !== "undefined") {
      const noisy = document.createElement("canvas"); noisy.width = 301; noisy.height = 203;
      const nd = noisy.getContext("2d").createImageData(301, 203);
      const cols = Array.from({ length: 200 }, (_, i) => [(i * 53) % 256, (i * 97) % 256, (i * 151) % 256].map((v) => v & 0xf8));
      for (let i = 0; i < nd.data.length; i += 4) { const c = cols[(Math.random() * (i % 7 ? 200 : 3)) | 0]; nd.data[i] = c[0]; nd.data[i + 1] = c[1]; nd.data[i + 2] = c[2]; nd.data[i + 3] = 255; }
      noisy.getContext("2d").putImageData(nd, 0, 0);
      const blob = makeGif([noisy, noisy], 100);
      const dec = new ImageDecoder({ data: await blob.arrayBuffer(), type: "image/gif" });
      const { image } = await dec.decode({ frameIndex: 1 });
      const c = document.createElement("canvas"); c.width = 301; c.height = 203; c.getContext("2d").drawImage(image, 0, 0);
      const back = c.getContext("2d").getImageData(0, 0, 301, 203).data;
      let wrong = 0; for (let i = 0; i < back.length; i++) if (back[i] !== nd.data[i]) wrong++;
      check(wrong === 0, "GIF maker: every dot of a noisy 200-colour picture comes back exactly (" + wrong + " wrong)");
    }

    // ----- Video -----
    await saveAnimation("video"); await wait(100);
    const video = saved.pop();
    check(video && /^video\//.test(video.file.type) && video.file.size > 1000 && /\.(webm|mp4)$/.test(video.name), "Save Video: a video file (" + (video && video.name.split(".").pop() + ", " + Math.round(video.file.size / 1024)) + " KB)");

    // ----- Move, delete -----
    await goToFrame(2); await wait(100);
    moveFrame(-1); await wait(100);
    const moved = await animationPictures(1);
    check(animAt === 1 && isC(px(moved[1], 500, 100), GREEN) && isC(px(moved[2], 300, 100), BLUE), "move frame 3 earlier: it's frame 2 now");
    deleteFrame(); await wait(300);
    check(animFrames.length === 2 && chips().length === 2, "delete a frame");
    deleteFrame(); await wait(300);
    check(animFrames === null && chips().length === 1 && $("animDelete").disabled, "delete down to 1 frame: a normal drawing again");
    undo(); await wait(300);
    check(animFrames && animFrames.length === 2, "Undo brings the frame back");
    clearDrawing(); await wait(100);
    check(animFrames === null, "Clear: back to a normal drawing");
    $("animButton").click();
    check($("animBar").style.display === "none", "the bar hides again");
  } catch (e) { log("ERROR", e && e.stack || e); }
  log("DONE");
})();
