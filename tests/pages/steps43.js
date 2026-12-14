// Colouring pages, quiet hours, steady lines
const check = (cond, name) => log(cond ? "ok  " : "FAIL", name);
(async () => {
  try {
    window.confirm = () => true; // (Sunrise's questions, in this test kit)
    FB.me = addUser("sam", "sam@drawlab.invalid", "password1");
    await afterLogIn(); await wait(400);
    // ----- Colouring pages -----
    const cards = [...$("colouringList").querySelectorAll(".colouringCard:not(.colouringPhoto):not(.seasonPage)")];
    check(cards.length === 6 && /Fish/.test(cards[0].textContent) && $("colouringHeading").offsetHeight > 0, "Home: 6 colouring pages under Colouring pages");
    const prev = cards[0].querySelector("canvas").getContext("2d").getImageData(0, 0, 220, 150).data;
    let dark = 0;
    for (let i = 0; i < prev.length; i += 4) if (prev[i] < 100) dark++;
    check(dark > 300, "each card shows a little picture of the page");
    cards[0].click(); await wait(1500);
    check(currentScreen === "editor" && $("drawingTitle").value === "Colouring: Fish" && tool === "fill", "Fish: a new drawing called Colouring: Fish, with the paint bucket ready");
    check($("brushColour").value !== "#000000", "(in a colour, not black)");
    const W = areaSize().w, H = areaSize().h, side = Math.min(W, H) * 0.9, k = side / 100, left = (W - side) / 2, top = (H - side) / 2;
    const at = (x, y) => [Math.round(left + x * k), Math.round(top + y * k)];
    const px = (x, y) => Array.from(pen.getImageData(...at(x, y), 1, 1).data);
    check(px(45, 30)[3] === 255 && px(45, 30)[0] < 60, "the outlines are on the drawing (black)");
    check(px(38, 58)[3] === 0, "(inside the fish is empty)");
    paintBucket(...at(38, 58));
    const inside = px(38, 58), outside = px(5, 90), otherSide = px(55, 50);
    check(inside[3] === 255 && inside[0] > 200 && outside[3] === 0, "the paint bucket fills one part of the fish, not the page");
    check(otherSide[3] === 0, "…only that part (the stripe stops it)");
    await goHome(); await wait(500);
    check([...$("drawingList").children].some((c) => /Colouring: Fish/.test(c.textContent)), "it's saved in My drawings");
    // From a photo: its outlines become a colouring page
    check($("colouringFromPhoto") && /From a photo/.test($("colouringFromPhoto").textContent) && $("colouringPhotoInput").accept === "image/*", "the last card: From a photo (picks a photo)");
    { const photo = document.createElement("canvas"); photo.width = 400; photo.height = 300;
      const g = photo.getContext("2d"); g.fillStyle = "#9fd3ff"; g.fillRect(0, 0, 400, 300); // sky
      g.fillStyle = "#e0402f"; g.beginPath(); g.arc(200, 150, 90, 0, Math.PI * 2); g.fill(); // a red ball
      const lines = photoOutlines(photo).getContext("2d").getImageData(0, 0, 400, 300).data;
      const a = (x, y) => lines[(y * 400 + x) * 4 + 3];
      check(a(290, 150) === 255 && a(110, 150) === 255 && a(200, 60) === 255, "the edge of the ball becomes a line");
      check(a(200, 150) === 0 && a(30, 30) === 0, "…and the inside and the sky are empty");
      const blob = await new Promise((r) => photo.toBlob(r));
      await colouringFromPhoto(blob); await wait(1200);
      check(currentScreen === "editor" && $("drawingTitle").value === "Colouring: My photo" && tool === "fill", "a new drawing, Colouring: My photo, with the paint bucket ready");
      const W2 = areaSize().w, H2 = areaSize().h;
      const mid = Array.from(pen.getImageData(Math.round(W2 / 2), Math.round(H2 / 2), 1, 1).data);
      check(mid[3] === 0, "(the middle of the ball is empty, ready to colour)");
      paintBucket(Math.round(W2 / 2), Math.round(H2 / 2));
      const filled = Array.from(pen.getImageData(Math.round(W2 / 2), Math.round(H2 / 2), 1, 1).data), corner = Array.from(pen.getImageData(5, 5, 1, 1).data);
      check(filled[3] === 255 && corner[3] === 0, "the paint bucket fills the ball, not the whole page");
      await goHome(); await wait(500); }
    // ----- Quiet hours -----
    openAccountDialog(); showAccountTab("Settings"); await wait(300);
    check($("setting-quiet") && $("setting-quiet").getAttribute("aria-checked") === "false" && !$("setting-quietFrom"), "Settings → Feel: Quiet hours, off at first");
    $("setting-quiet").click(); await wait(200);
    check(lookNow().quiet === true && lookNow().quietFrom === "21:00" && lookNow().quietTo === "07:00" && $("setting-quietFrom").value === showQuietTime("21:00"), "on: from 21:00 to 07:00 (shown as " + $("setting-quietFrom").value + ")");
    check($("setting-quietFrom").type === "text" && $("setting-quietFrom-picker").type === "time" && $("setting-quietFrom-picker").closest(".quietClock"), "each time: a box to type in, and a clock that opens the picker");
    // Typing
    const typeTime = async (id, words) => { $(id).value = words; $(id).dispatchEvent(new Event("change")); await wait(100); };
    await typeTime("setting-quietFrom", "9:30 pm");
    check(lookNow().quietFrom === "21:30", "type 9:30 pm: 21:30");
    await typeTime("setting-quietTo", "0645");
    check(lookNow().quietTo === "06:45", "type 0645: 06:45");
    await typeTime("setting-quietTo", "half past");
    check(lookNow().quietTo === "06:45" && /Type a time like/.test($("quietTimeHint").textContent), "something that isn't a time: it says how, and keeps the old one");
    check(readTypedTime("21:30") === "21:30" && readTypedTime("9pm") === "21:00" && readTypedTime("12am") === "00:00" && readTypedTime("12:15 pm") === "12:15" && readTypedTime("7") === "07:00" && readTypedTime("9.15") === "09:15" && readTypedTime("25:00") === null && readTypedTime("13pm") === null, "(times it understands: 21:30, 9pm, 12am, 12:15 pm, 7, 9.15; not 25:00 or 13pm)");
    // The picker still works
    $("setting-quietTo-picker").value = "07:00"; $("setting-quietTo-picker").dispatchEvent(new Event("change")); await wait(100);
    check(lookNow().quietTo === "07:00", "the picker (scrolling) still works");
    check(/Your time zone: .+ \(this device's clock\)/.test($("quietZone").textContent), "it says which time zone: " + $("quietZone").textContent);
    const look = lookNow();
    check(inQuietHours(look, new Date(2026, 0, 1, 23, 0)) && inQuietHours(look, new Date(2026, 0, 1, 6, 59)) && !inQuietHours(look, new Date(2026, 0, 1, 7, 0)) && !inQuietHours(look, new Date(2026, 0, 1, 12, 0)), "quiet at 23:00 and 6:59, not at 7:00 or midday (past midnight works)");
    await typeTime("setting-quietFrom", "13:00");
    await typeTime("setting-quietTo", "15:30");
    check(lookNow().quietFrom === "13:00" && lookNow().quietTo === "15:30" && inQuietHours(lookNow(), new Date(2026, 0, 1, 14, 0)) && !inQuietHours(lookNow(), new Date(2026, 0, 1, 16, 0)), "change the times: 13:00 to 15:30");
    let note = null;
    for (let i = 0; i < 20 && !note; i++) { await wait(100); const r = await (await caches.open("sunrise-quiet")).match("quiet-hours"); if (r) note = await r.json(); }
    check(note && note.on === true && note.from === "13:00" && note.to === "15:30", "the alerts helper gets the quiet hours too (" + JSON.stringify(note) + ")");
    // In quiet hours: no message ding
    lookNow(); const all = lookNow(); all.quietFrom = "00:00"; all.quietTo = "23:59"; saveLook(all, true);
    let played = 0; const realNotes = playSunriseNotes; playSunriseNotes = () => played++;
    lastDing = 0; messageDing();
    check(played === 0, "quiet hours: no message ding");
    all.quiet = false; saveLook(all, true); lastDing = 0; messageDing();
    check(played === 1, "(off: it dings)");
    playSunriseNotes = realNotes;
    check(cleanLook({ quietFrom: "25:00", quietTo: "nope", quiet: "yes" }).quietFrom === "21:00" && cleanLook({ quiet: "yes" }).quiet === false, "(only real times are kept)");
    $("accountDialog").close();
    // ----- Steady lines -----
    const slider = $("smoothing");
    check(/Steady lines/.test(slider.closest("label").textContent), "Tools: Steady lines");
    slider.value = "7"; slider.dispatchEvent(new Event("change"));
    check(lookNow().steady === 7, "it's remembered with your settings");
    const fromAccount = lookNow(); fromAccount.steady = 4; saveLook(fromAccount, true);
    check(slider.value === "4" && $("smoothingShow").textContent === "4", "settings from your account set it (another device)");
    check(cleanLook({ steady: 99 }).steady === 2, "(only 0 to 10)");
    resetLook();
    check(lookNow().steady === 4, "Back to how Sunrise started keeps it");
    // ----- Brush size: type it, up to 100 -----
    await openSavedDrawing(Object.values(FB.drawings).find((d) => d.title === "Colouring: Fish").id); await wait(800);
    const num = $("sizeNumber"), slider2 = $("brushSize");
    check(num && num.type === "number" && num.max === "100" && slider2.max === "100", "the brush size has a box to type in, and both go up to 100");
    num.focus(); num.value = "75"; num.dispatchEvent(new Event("input"));
    check(slider2.value === "75", "type 75: the slider follows straight away");
    num.value = "250"; num.dispatchEvent(new Event("input")); num.dispatchEvent(new Event("change"));
    check(slider2.value === "100" && num.value === "100", "type 250: it becomes 100 (the most)");
    num.value = "0"; num.dispatchEvent(new Event("change"));
    check(slider2.value === "1" && num.value === "1", "type 0: it becomes 1");
    num.value = ""; num.dispatchEvent(new Event("change"));
    check(num.value === "1", "(empty: back to the size it was)");
    num.blur(); setBrushSize(60);
    check(num.value === "60" && $("sizePreview").style.width === "40px", "the slider or Thin/Medium/Thick update the box; the preview dot stops at 40");
    setTool("eraser"); num.focus();
    num.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    check(tool === "eraser", "(a key typed in the box isn't a shortcut: B doesn't switch to the brush)");
    num.blur(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "b", bubbles: true }));
    check(tool === "brush", "(…but it is when you're not typing)");
    num.blur(); setBrushSize(5);
    await goHome(); await wait(400);
    // ----- Save all my drawings -----
    const pic = (() => { const c = document.createElement("canvas"); c.width = 200; c.height = 150; const g = c.getContext("2d"); g.fillStyle = "#e64980"; g.fillRect(20, 20, 80, 60); return c.toDataURL("image/png"); })();
    for (const [n, t] of [[1, "Cat"], [2, "Cat"]]) { const id = "00000000-0000-4000-8000-0000000aa00" + n; FB.drawings[id] = { id, owner: FB.me.id, title: t, thumbnail: pic, state: { image: pic, items: "[]", lineEnds: "[]" }, pictures: {}, updated_at: new Date().toISOString() }; }
    await refreshDrawingList(); await wait(300);
    check(!$("saveAllButton").hidden && /Save all/.test($("saveAllButton").textContent), "Home: Save all, next to Select");
    let saved = null, savedName = "";
    const realDownload = downloadFile; downloadFile = (file, name) => { saved = file; savedName = name; };
    const savesBefore = FB.saves.length;
    await saveAllDrawings(); await wait(200);
    downloadFile = realDownload;
    check(saved && savedName === "sunrise-drawings.zip" && saved.type === "application/zip", "one zip file: sunrise-drawings.zip");
    check(currentScreen === "home" && !$("saveAllDialog").open && /Saved 4 drawings/.test($("homeMessage").textContent), "back on the Home page: Saved 4 drawings (" + $("homeMessage").textContent + ")");
    check(FB.saves.length === savesBefore, "(opening them to make the pictures didn't save anything)");
    // Read the zip back: its list of files, and each file
    const bytes = new Uint8Array(await saved.arrayBuffer());
    const view = new DataView(bytes.buffer);
    const endAt = bytes.length - 22;
    const count = view.getUint16(endAt + 10, true), dirAt = view.getUint32(endAt + 16, true);
    const entries = [];
    for (let i = 0, at = dirAt; i < count; i++) {
      const nameLen = view.getUint16(at + 28, true), crc = view.getUint32(at + 16, true), size = view.getUint32(at + 24, true), start = view.getUint32(at + 42, true);
      const name = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + nameLen));
      const localName = view.getUint16(start + 26, true);
      const data = bytes.slice(start + 30 + localName, start + 30 + localName + size);
      entries.push({ name, data, ok: zipCrc(data) === crc && view.getUint32(start, true) === 0x04034b50 });
      at += 46 + nameLen;
    }
    check(view.getUint32(endAt, true) === 0x06054b50 && count === 4, "the zip has 4 files (" + entries.map((e) => e.name).join(", ") + ")");
    check(entries.some((e) => e.name === "Cat.png") && entries.some((e) => e.name === "Cat (2).png"), "two called Cat: Cat.png and Cat (2).png");
    check(entries.every((e) => e.ok && e.data[0] === 0x89 && e.data[1] === 0x50 && e.data[2] === 0x4e && e.data[3] === 0x47), "each one is a whole PNG picture (checked)");
    const shown = await new Promise((done) => { const img = new Image(); img.onload = () => done(img.width > 0); img.onerror = () => done(false); img.src = URL.createObjectURL(new Blob([entries.find((e) => e.name === "Cat.png").data], { type: "image/png" })); });
    check(shown, "…and opens as a picture");
    log("DONE");
  } catch (e) {
    log("ERROR", e && e.stack ? e.stack.split(String.fromCharCode(10)).join(" | ") : e);
  }
})();
