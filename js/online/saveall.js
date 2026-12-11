// Save all my drawings: every drawing of yours, as pictures (PNG), in one
// zip file. ("Save all" next to Select on the Home page.)
// A picture can only be made from the drawing that's open, so each one is
// opened in turn (behind the progress window: nothing is changed or
// saved), then you're back on the Home page. Animations: the frame that
// was showing. Drawings shared with you aren't included (they're not yours).

let saveAllStop = false; // Stop pressed

async function saveAllDrawings() {
  const mine = allDrawings.filter((d) => d.owner === currentUser.id);
  if (!mine.length) return;
  const sure = await askYesNo(mine.length === 1 ? "Save your drawing?" : "Save all " + mine.length + " drawings?", {
    words: "They're saved as pictures in one zip file. Sunrise opens each one to make its picture, so it takes a moment.",
    yes: "Save them",
    no: "Cancel",
  });
  if (!sure) return;
  const dialog = document.getElementById("saveAllDialog");
  const progress = document.getElementById("saveAllProgress");
  saveAllStop = false;
  dialog.showModal();
  const files = [];
  const names = new Set();
  let failed = 0;
  for (const [i, d] of mine.entries()) {
    if (saveAllStop) break;
    progress.textContent = "Saving " + (i + 1) + " of " + mine.length + ": " + d.title;
    try {
      const record = await loadDrawingRecord(d.id); // (files.js)
      if (!record) throw new Error("missing");
      record.fromServer = true;
      await openDrawing(record); // (screens.js: no live drawing, nothing saved)
      await picturesReady(); // (export.js)
      const picture = makePicture(1, null, true);
      const blob = await new Promise((done) => picture.toBlob(done, "image/png"));
      files.push({ name: zipFileName(d.title, names), data: new Uint8Array(await blob.arrayBuffer()) });
    } catch (problem) {
      failed++;
    }
  }
  // Back to the Home page, as you left it
  clearTimeout(autosaveTimer);
  currentDrawing = null;
  await showHome();
  if (dialog.open) dialog.close();
  const message = document.getElementById("homeMessage");
  if (!files.length) {
    message.textContent = saveAllStop ? "Stopped: nothing was saved." : "Sorry, the drawings couldn't be saved.";
    return;
  }
  downloadFile(new Blob([makeZip(files)], { type: "application/zip" }), "sunrise-drawings.zip"); // (export.js)
  message.textContent =
    "Saved " + files.length + (files.length === 1 ? " drawing" : " drawings") + " in sunrise-drawings.zip" +
    (failed ? " (" + failed + " couldn't be saved)." : ".");
}
document.getElementById("saveAllStop").addEventListener("click", function () {
  saveAllStop = true;
  document.getElementById("saveAllProgress").textContent = "Stopping after this one…";
});
document.getElementById("saveAllDialog").addEventListener("cancel", function (event) {
  event.preventDefault(); // (Escape: stop, rather than leaving it half done)
  saveAllStop = true;
});

// "My cat.png" (each name once: "My cat (2).png")
function zipFileName(title, used) {
  const base = String(title || "Drawing").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim().slice(0, 60) || "Drawing";
  let name = base + ".png";
  for (let n = 2; used.has(name.toLowerCase()); n++) name = base + " (" + n + ").png";
  used.add(name.toLowerCase());
  return name;
}

// ----- A zip file (the simple kind: files stored as they are) -----
// PNG pictures are already squashed, so there's nothing to gain by
// squashing them again. Every computer and phone can open this kind.
const zipCrcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();
function zipCrc(data) {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = zipCrcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
// files = [{ name, data: Uint8Array }] → the zip file's bytes
function makeZip(files) {
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const encoder = new TextEncoder();
  const parts = [];
  const directory = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = zipCrc(file.data);
    const size = file.data.length;
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); // "a file starts here"
    local.setUint16(4, 20, true); // (zip version 2.0)
    local.setUint16(6, 0x0800, true); // (names are UTF-8)
    local.setUint16(8, 0, true); // stored, not squashed
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, size, true);
    local.setUint32(22, size, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, file.data);
    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true); // "about a file" (the list at the end)
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, dosTime, true);
    entry.setUint16(14, dosDate, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, size, true);
    entry.setUint32(24, size, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true); // (where the file starts)
    directory.push(new Uint8Array(entry.buffer), name);
    offset += 30 + name.length + size;
  }
  const directorySize = directory.reduce((n, part) => n + part.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // "the end"
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  const all = parts.concat(directory, [new Uint8Array(end.buffer)]);
  const out = new Uint8Array(all.reduce((n, part) => n + part.length, 0));
  let at = 0;
  for (const part of all) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
