// Update 12: drawing pictures as files (WebP, empty layers, cut edges, shared files)
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
const PE = (type, x, y) => new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, buttons: type === "pointerup" ? 0 : 1 });
const at = (x, y) => { const r = stage.getBoundingClientRect(); return [r.left + x * zoom, r.top + y * zoom]; };
function paintLine(x0, y0, x1, y1) { stage.dispatchEvent(PE("pointerdown", ...at(x0, y0))); for (let i = 1; i <= 10; i++) stage.dispatchEvent(PE("pointermove", ...at(x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10))); stage.dispatchEvent(PE("pointerup", ...at(x1, y1))); }
const pixelsOf = (c) => Array.from(c.getContext("2d").getImageData(0, 0, c.width, c.height).data);
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
// Solid pixels exactly the same; soft edges at most 2/255 off
const close = (a, b) => { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i += 4) { const solid = b[i + 3] === 255; for (let k = 0; k < 4; k++) if (solid ? a[i + k] !== b[i + k] : Math.abs(a[i + k] - b[i + k]) > 2) return false; } return true; };
// A pretend file storage
const FILES = {}; let uploads = 0; let failNext = null;
const VERS = [];
Object.assign(Server, {
  async uploadDrawingFile(d, name, file) { if (failNext) { const e = failNext; failNext = null; throw e; } uploads++; FILES[d + "/" + name] = { file, created_at: new Date().toISOString() }; },
  async downloadDrawingFile(d, name) { const f = FILES[d + "/" + name]; if (!f) throw new Error("Object not found"); return f.file; },
  async drawingFileAddresses(paths) { const out = {}; for (const p of paths) if (FILES[p]) out[p] = SUPABASE_URL + "/storage/v1/object/sign/drawing-files/" + p; return out; },
  async listDrawingFiles(d) { return Object.keys(FILES).filter((k) => k.startsWith(d + "/")).map((k) => ({ name: k.split("/")[1], created_at: FILES[k].created_at })); },
  async removeDrawingFiles(d, names) { for (const n of names) delete FILES[d + "/" + n]; },
  async addVersion(r) { VERS.push(JSON.parse(JSON.stringify(Object.assign({ id: VERS.length + 1, saved_by: FB.me.id, created_at: new Date().toISOString() }, r)))); },
  async listVersions(d) { return VERS.filter((v) => v.drawing_id === d).map(({ id, saved_by, thumbnail, created_at }) => ({ id, saved_by, thumbnail, created_at })).reverse(); },
  async getVersion(id) { const v = VERS.find((v) => v.id === id); return v && { state: v.state, pictures: v.pictures }; },
  async versionsAsSaved(d) { return VERS.filter((v) => v.drawing_id === d).map(({ state, pictures, thumbnail }) => ({ state, pictures, thumbnail })); },
  async myOwnDrawingIds() { return Object.keys(FB.drawings); },
  async myDrawingSpace() { return { used: Object.values(FILES).reduce((n, f) => n + f.file.size, 0) + (window.extraSpace || 0), most: 200000000 }; },
});
const fileCount = (d) => Object.keys(FILES).filter((k) => k.startsWith(d + "/")).length;
const bytes = (d) => Object.keys(FILES).filter((k) => k.startsWith(d + "/")).reduce((n, k) => n + FILES[k].file.size, 0);
(async () => {
  try {
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await openApp("draw");
    const webp = await exactWebp();
    log("INFO this browser saves layers as " + (webp ? "WebP (exact here)" : "PNG (its WebP isn't pixel-exact)"));
    await startFromTemplate(templates[0], { w: 1200, h: 800 }); await wait(400);
    setTool("brush"); $("brushType").value = "pen"; $("smoothing").value = "0"; setBrushSize(10); setColour("#2b59c3");
    paintLine(300, 300, 500, 380); paintLine(320, 420, 480, 330); setBrushSize(3); setColour("#e03131"); paintLine(350, 300, 360, 420);
    const id = currentDrawing.id;
    await saveNow(); await wait(200);
    const saved = FB.drawings[id];
    const img = saved.state.layers[0].image;
    check(new RegExp("^sr-file:[0-9a-f]{32}[.]" + (webp ? "webp" : "png") + "@[0-9]+,[0-9]+,1200,800$").test(img), "a layer is saved as a file (" + (webp ? "WebP" : "PNG") + "), with its empty edges cut off (" + img.slice(0, 20) + "…" + img.slice(-22) + ")");
    check(/^sr-file:t-[0-9a-f]{32}\.webp$/.test(saved.thumbnail), "the home page picture is a WebP file too");
    const inline = undoHistory[undoHistory.length - 1].layers[0].image.length;
    const asFile = FILES[id + "/" + img.slice(8).split("@")[0]].file.size;
    check(asFile < inline * 0.4, "the layer file is much smaller: " + asFile + " bytes, instead of " + inline + " as text (" + Math.round(100 - (asFile / inline) * 100) + "% less)");
    check(JSON.stringify(saved.state).length < 2000, "what's left in the database is tiny (" + JSON.stringify(saved.state).length + " characters)");
    const before = uploads; await saveNow(); scheduleAutosave(); await saveNow();
    check(uploads === before, "saving again with no changes: nothing uploaded again");
    // An empty layer
    addDrawingLayer(); await wait(100); saveState(); await saveNow();
    const layers = FB.drawings[id].state.layers;
    check(layers.length === 2 && layers.some((l) => l.image === "sr-empty:1200,800"), "an empty layer isn't saved at all ('sr-empty:1200,800')");
    // A photo (JPEG): kept exactly as it was
    const photo = document.createElement("canvas"); photo.width = 300; photo.height = 200;
    const pp = photo.getContext("2d"); const g = pp.createLinearGradient(0, 0, 300, 200); g.addColorStop(0, "#ffd166"); g.addColorStop(1, "#7860d8"); pp.fillStyle = g; pp.fillRect(0, 0, 300, 200);
    const photoData = photo.toDataURL("image/jpeg", 0.9);
    addPhoto(storePicture(photoData), 300, 200, 600, 500); await wait(300); saveState(); await saveNow();
    const pics = FB.drawings[id].pictures;
    const photoName = Object.values(pics)[0];
    check(Object.keys(pics).length === 1 && /^sr-file:[0-9a-f]{32}\.jpg$/.test(photoName), "a photo is saved as its own .jpg file");
    // Open it again: every pixel the same
    const layerPixels = drawLayers().map(pixelsOf);
    const photoId = Object.keys(pics)[0];
    await goHome(); await wait(200);
    check(safePicture(allDrawings[0].picture) && allDrawings[0].picture.startsWith(SUPABASE_URL + "/storage/"), "home page: the small picture comes from the file storage");
    for (const k in pictureStore) delete pictureStore[k];
    unpackedPictures.clear();
    await openSavedDrawing(id); await wait(400);
    const reopened = drawLayers().map(pixelsOf).flat();
    check(same(reopened, layerPixels.flat()), "opened again: every pixel of every layer exactly the same");
    check(pictureStore[photoId] === photoData, "the photo comes back exactly (byte for byte)");
    const up2 = uploads; scheduleAutosave(); await saveNow();
    check(uploads === up2, "opened and saved again: nothing uploaded again");
    for (const k in pictureStore) if (k !== photoId) delete pictureStore[k];
    unpackedPictures.clear(); packedNames.clear();
    await goHome(); await openSavedDrawing(id); await wait(400);
    check(same(drawLayers().map(pixelsOf).flat(), reopened), "saved and opened a second time: nothing changes any more");
    // Versions share files
    await saveVersion(); await wait(50);
    setColour("#2f9e44"); setBrushSize(8); paintLine(800, 600, 900, 650); await saveNow();
    FB.drawings[id] && (currentDrawing.versionedAt = 0);
    await saveVersion();
    check(VERS.length >= 2 && VERS.every((v) => JSON.stringify(v).length < 2000), VERS.length + " versions: each tiny in the database (" + VERS.map((v) => JSON.stringify(v).length).join(", ") + " characters)");
    const photoFiles = Object.keys(FILES).filter((k) => k.endsWith(photoName.slice(8)));
    check(photoFiles.length === 1, "the photo in the drawing and both versions: kept once");
    const restorePixels = layerPixels;
    window.confirm = () => true;
    await restoreVersion(VERS[0].id); await wait(400);
    check(same(drawLayers().map(pixelsOf).flat(), restorePixels.flat()), "restore the first version: exactly as it was");
    // Animation: a background that's the same in every frame is kept once
    await startFromTemplate(templates[0], { w: 800, h: 500 }); await wait(300);
    const anim = currentDrawing.id;
    setColour("#ffd166"); setBrushSize(30); paintLine(50, 450, 750, 450);
    addDrawingLayer(); await wait(50); setColour("#e03131"); setBrushSize(14);
    toggleAnimBar();
    for (let f = 0; f < 6; f++) { if (f) { addFrame(true); await wait(250); } paintLine(100 + f * 100, 200, 140 + f * 100, 260); await wait(50); }
    await saveNow();
    const frameRefs = JSON.stringify(FB.drawings[anim].state.frames);
    check((frameRefs.match(/sr-file:/g) || []).length === 10 && fileCount(anim) <= 1 + 6 + 2, "6 frames × 2 layers: " + fileCount(anim) + " files (the background once, not 6 times)");
    // Versions of an animation keep only the frame you're on
    currentDrawing.versionedAt = 0;
    const vBefore = VERS.length;
    await saveVersion();
    const animVersion = VERS[VERS.length - 1];
    check(VERS.length === vBefore + 1 && animVersion.state.frames === null && animVersion.state.framesLeftOut === true, "a version of an animation keeps only the frame you're on");
    check(JSON.stringify(animVersion).length < 2000, "...so it's tiny (" + JSON.stringify(animVersion).length + " characters)");
    const framesNow = frameCount();
    paintLine(600, 100, 700, 150); await wait(100);
    await restoreVersion(animVersion.id); await wait(400);
    check(frameCount() === framesNow && animFrames && animFrames.length === framesNow, "restoring it: the animation keeps all its " + framesNow + " frames");
    // Up to 24 frames
    while (frameCount() < 24) { addFrame(false); await wait(30); }
    addFrame(false); await wait(50);
    check(frameCount() === 24 && /up to 24 frames/.test($("homeHint").textContent), "24 frames at most (it says so)");
    // An old drawing (pictures inside) still opens, and moves over when saved
    const oldId = newDrawingId();
    FB.drawings[oldId] = { id: oldId, owner: FB.me.id, title: "Old one", state: JSON.parse(JSON.stringify(undoHistory[undoHistory.length - 1])), pictures: {}, thumbnail: makeThumbnail(), updated_at: new Date().toISOString() };
    FB.drawings[oldId].state.frames = null;
    check(FB.drawings[oldId].state.layers[0].image.startsWith("data:image/png"), "an old drawing has its pictures inside");
    await goHome(); await openSavedDrawing(oldId); await wait(300);
    check(currentDrawing.id === oldId && drawLayers().length === 2, "...it still opens");
    paintLine(10, 10, 60, 60); await saveNow();
    check(FB.drawings[oldId].state.layers.every((l) => /^sr-(file|empty):/.test(l.image)), "...and after a change, it's saved as files");
    // Tidying: old unused files go, used and new ones stay
    const oldTime = new Date(Date.now() - 3600000).toISOString();
    FILES[oldId + "/" + "0".repeat(32) + ".webp"] = { file: new Blob(["x"], { type: "image/webp" }), created_at: oldTime };
    FILES[oldId + "/" + "1".repeat(32) + ".webp"] = { file: new Blob(["x"], { type: "image/webp" }), created_at: new Date().toISOString() };
    for (const k of Object.keys(FILES)) if (k.startsWith(oldId + "/")) FILES[k].created_at = k.includes("1".repeat(32)) ? FILES[k].created_at : oldTime;
    const usedBefore = fileCount(oldId);
    localStorage.removeItem("sunrise-tidied-" + oldId);
    await tidyDrawingFiles(oldId);
    check(!FILES[oldId + "/" + "0".repeat(32) + ".webp"] && FILES[oldId + "/" + "1".repeat(32) + ".webp"] && fileCount(oldId) === usedBefore - 1, "tidying: an old unused file is deleted; used ones and new ones stay");
    await goHome(); await openSavedDrawing(oldId); await wait(300);
    check(drawLayers().length === 2, "...and the drawing still opens");
    // Deleting a drawing deletes its files
    await deleteDrawingFiles(anim); delete FB.drawings[anim];
    check(fileCount(anim) === 0, "deleting a drawing deletes its files");
    // WebP photos, at most 1280 pixels
    const big = document.createElement("canvas"); big.width = 3000; big.height = 2000;
    const bp = big.getContext("2d"); bp.fillStyle = "#88c"; bp.fillRect(0, 0, 3000, 2000); bp.fillStyle = "#fc6"; bp.beginPath(); bp.arc(1500, 1000, 600, 0, 7); bp.fill();
    addPhotoFromAddress(big.toDataURL("image/jpeg", 0.9), "image/jpeg"); await wait(800);
    const newest = Object.values(pictureStore).pop();
    const shown = await loadPicture(newest);
    check(newest.startsWith("data:image/webp") && Math.max(shown.naturalWidth, shown.naturalHeight) === 1280, "a new photo: WebP, at most 1280 pixels (" + shown.naturalWidth + "×" + shown.naturalHeight + ")");
    check(photoPicture(big, true).startsWith("data:image/png"), "photos with see-through parts stay PNG");
    // The meter
    await goHome(); await wait(300);
    check($("homeSpace").style.display === "" && /MB of 200 MB used/.test($("homeSpace").textContent), "home page: '" + $("homeSpace").textContent.trim() + "'");
    window.extraSpace = 180000000; await showDrawingSpace();
    check($("homeSpace").classList.contains("nearlyFull"), "nearly full (over 85%): it turns orange");
    openAccountDialog(); await wait(200);
    check(/MB of 200 MB used/.test($("accountSpace").textContent), "Account → Drawing space shows it too");
    $("accountDialog").close(); window.extraSpace = 0;
    await openSavedDrawing(oldId); await wait(300);
    // Space full: it doesn't save (and says so), instead of saving the old way
    failNext = new Error('new row violates row-level security policy');
    paintLine(300, 100, 400, 140); await saveNow();
    check(/space is full/.test($("saveStatus").textContent) && FB.drawings[oldId].state.layers.every((l) => !l.image.startsWith("data:")), "space full: 'Not saved: your drawing space is full' (and not saved the old way)");
    await saveNow();
    check(/^Saved/.test($("saveStatus").textContent), "room again: it saves");
    // A strange problem while uploading: it still saves (pictures inside)
    failNext = new Error("Something odd");
    paintLine(100, 100, 200, 120); await saveNow();
    check(FB.drawings[oldId].state.layers.some((l) => l.image.startsWith("data:image/png")), "a problem with the files: it still saves (the old way)");
    // No file storage (update 12 not run yet): the old way
    failNext = Object.assign(new Error("Bucket not found"), { statusCode: "404" });
    filesThere.clear(); packedNames.clear();
    paintLine(100, 150, 200, 170); await saveNow();
    check(filesWork === false && FB.drawings[oldId].state.layers[0].image.startsWith("data:image/"), "no file storage yet: saves the old way from then on");
    // How much smaller is WebP than PNG, for the same cut-off layer?
    const layer = drawLayers().find((l) => paintedBox(l.getContext("2d").getImageData(0, 0, l.width, l.height).data, l.width, l.height));
    const box = paintedBox(layer.getContext("2d").getImageData(0, 0, layer.width, layer.height).data, layer.width, layer.height);
    const piece = document.createElement("canvas"); piece.width = box.w; piece.height = box.h; piece.getContext("2d").drawImage(layer, -box.x, -box.y);
    const asPng = (await new Promise((r) => piece.toBlob(r, "image/png"))).size, asWebp = (await new Promise((r) => piece.toBlob(r, "image/webp", 1))).size;
    log("SIZES whole layer as text: " + layer.toDataURL("image/png").length + ", cut-off PNG: " + asPng + ", cut-off WebP: " + asWebp);
    log("DONE");
  } catch (e) { log("ERROR " + e.stack); }
})();
