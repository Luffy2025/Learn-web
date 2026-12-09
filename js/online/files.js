// A drawing's pictures, kept as files (to save space on the server).
//
// Inside Sunrise, a drawing's pictures (each layer, photos and stickers,
// animation frames, the small picture for the home page) are "data:"
// text. On the way to the server, packDrawing() turns each one into a
// file in the "drawing-files" storage, and puts a short name in its place,
// like "sr-file:3fa9…c1.webp@10,20,800,600". On the way back,
// unpackDrawing() swaps the names for the pictures again. So the rest of
// Sunrise never knows: it only ever sees pictures.
//
// Ways it saves space:
// - Files instead of text in the database (text is a third bigger, and
//   database space is the expensive kind)
// - Layers are saved as WebP (the same pixels, packed tighter) when the
//   browser can do that exactly, otherwise PNG
// - Empty layers aren't saved at all ("sr-empty:800,600"), and the empty
//   edges round a drawing are cut off (put back when it's opened)
// - A file is named after what's in it, so a picture that's the same in
//   10 versions, or in 20 animation frames, is only kept once
//
// The server needs update 12. Without it, pictures stay inside the
// database as before (filesWork = false).

let filesWork = true;
const filePrefix = "sr-file:";
const emptyPrefix = "sr-empty:";

// ----- Packing (on the way to the server) -----
// drawingId → Map(picture text → its name on the server), so a picture
// that hasn't changed isn't packed again at every save
const packedNames = new Map();
// drawingId → names of files the server already has
const filesThere = new Map();

function canPackFiles() {
  return filesWork && typeof Server.uploadDrawingFile === "function";
}

// Pack a whole record ({ state, pictures, thumbnail }) for a drawing.
// Gives back a copy with names instead of pictures (or the same record,
// if the server can't keep files)
async function packDrawing(drawingId, record) {
  if (!canPackFiles()) return record;
  try {
    if (!filesThere.has(drawingId)) {
      const list = await Server.listDrawingFiles(drawingId);
      filesThere.set(drawingId, new Set(list.map((f) => f.name)));
    }
    const out = {};
    for (const key in record) {
      if (key === "thumbnail" && isPicture(record[key])) out[key] = await packPicture(drawingId, record[key], "t-");
      else if (key === "state" || key === "pictures") out[key] = await packValue(drawingId, record[key]);
      else out[key] = record[key];
    }
    return out;
  } catch (problem) {
    const why = String(problem && (problem.message || problem.error));
    // No internet: the save tries again soon
    if (/fetch|network|Load failed/i.test(why)) throw problem;
    // Not allowed to add the file: your space is full (update 13)
    if (/row-level security|violates|policy/i.test(why)) throw spaceFullProblem();
    // No "drawing-files" storage yet (update 12): keep pictures inside, as before
    if (/bucket/i.test(why)) filesWork = false;
    // Anything else: this time, save the pictures inside (never lose a save)
    return record;
  }
}
function isPicture(value) {
  return typeof value === "string" && value.startsWith("data:image/");
}
async function packValue(drawingId, value) {
  if (isPicture(value)) return packPicture(drawingId, value, "");
  if (Array.isArray(value)) {
    const out = [];
    for (const v of value) out.push(await packValue(drawingId, v));
    return out;
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const key in value) out[key] = await packValue(drawingId, value[key]);
    return out;
  }
  return value;
}
async function packPicture(drawingId, picture, start) {
  let names = packedNames.get(drawingId);
  if (!names) packedNames.set(drawingId, (names = new Map()));
  const known = names.get(picture);
  if (known && (known.startsWith(emptyPrefix) || filesThere.get(drawingId).has(fileNameOf(known)))) return known;
  let file;
  let crop = "";
  if (picture.startsWith("data:image/png")) {
    // A layer (or a PNG photo or sticker): cut off empty edges, then WebP
    const packed = await packLayer(picture);
    if (packed.empty) {
      const name = emptyPrefix + packed.width + "," + packed.height;
      rememberName(names, picture, name);
      return name;
    }
    file = packed.file;
    crop = packed.crop;
  } else {
    file = dataToBlob(picture); // (JPEG photos and the home page picture: just as they are)
  }
  const ending = { "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif" }[file.type];
  if (!ending) return picture; // (some other kind: leave it inside)
  const fileName = start + (await fileHash(file)) + "." + ending;
  const there = filesThere.get(drawingId);
  if (!there.has(fileName)) {
    await Server.uploadDrawingFile(drawingId, fileName, file);
    there.add(fileName);
  }
  const name = filePrefix + fileName + crop;
  rememberName(names, picture, name);
  rememberPicture(fileName + crop, picture);
  return name;
}
function rememberName(names, picture, name) {
  names.set(picture, name);
  if (names.size > 400) names.delete(names.keys().next().value); // (forget the oldest)
}
function fileNameOf(name) {
  return name.slice(filePrefix.length).split("@")[0];
}
// "data:image/png;base64,…" → a file
function dataToBlob(picture) {
  const [head, body] = picture.split(",");
  const type = head.slice(5).split(";")[0];
  const bytes = head.includes(";base64") ? Uint8Array.from(atob(body), (c) => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(body));
  return new Blob([bytes], { type });
}
// A short name from what's in the file (the same picture = the same name)
async function fileHash(file) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

// A layer: find where its drawing is, cut off the empty edges, save as
// WebP (or PNG). Gives back { empty, width, height } or { file, crop }
async function packLayer(picture) {
  const img = await loadPicture(picture);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  const whole = document.createElement("canvas");
  whole.width = width;
  whole.height = height;
  const p = whole.getContext("2d", { willReadFrequently: true });
  p.drawImage(img, 0, 0);
  const box = paintedBox(p.getImageData(0, 0, width, height).data, width, height);
  if (!box) return { empty: true, width, height };
  let source = whole;
  let crop = "";
  // Only cut it if that saves something (not for a full drawing)
  if (box.w * box.h < width * height * 0.9) {
    source = document.createElement("canvas");
    source.width = box.w;
    source.height = box.h;
    source.getContext("2d").drawImage(whole, -box.x, -box.y);
    crop = "@" + box.x + "," + box.y + "," + width + "," + height;
  }
  const type = (await exactWebp()) ? "image/webp" : "image/png";
  const file = await new Promise((done) => source.toBlob(done, type, 1));
  return { file, crop };
}
// The smallest box round everything that isn't see-through
function paintedBox(data, width, height) {
  let top = -1;
  let bottom = -1;
  let left = width;
  let right = -1;
  for (let y = 0; y < height; y++) {
    const row = y * width * 4;
    let first = -1;
    for (let x = 0; x < width; x++)
      if (data[row + x * 4 + 3] !== 0) {
        first = x;
        break;
      }
    if (first === -1) continue;
    if (top === -1) top = y;
    bottom = y;
    if (first < left) left = first;
    for (let x = width - 1; x > right; x--)
      if (data[row + x * 4 + 3] !== 0) {
        right = x;
        break;
      }
  }
  if (top === -1) return null;
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}
// Can this browser save WebP without changing a single pixel? (Checked
// once: a test picture saved as WebP must come back exactly like PNG,
// even its half see-through pixels.) Chrome and Edge change the soft
// edges of brush strokes very slightly (by up to 2 out of 255, a bit more
// each time it's saved), so they use PNG, which is always exact
let webpExact = null;
function exactWebp() {
  if (webpExact === null)
    webpExact = (async function () {
      try {
        const test = document.createElement("canvas");
        test.width = 16;
        test.height = 16;
        const p = test.getContext("2d");
        for (let i = 0; i < 256; i++) {
          p.fillStyle = "rgba(" + ((i * 37) % 256) + "," + ((i * 91) % 256) + "," + ((i * 13) % 256) + "," + (i % 3 ? 1 : 0.5) + ")";
          p.fillRect(i % 16, Math.floor(i / 16), 1, 1);
        }
        const webp = test.toDataURL("image/webp", 1);
        if (!webp.startsWith("data:image/webp")) return false;
        const pixels = async function (src) {
          const img = await loadPicture(src);
          const c = document.createElement("canvas");
          c.width = 16;
          c.height = 16;
          const q = c.getContext("2d");
          q.drawImage(img, 0, 0);
          return q.getImageData(0, 0, 16, 16).data;
        };
        const [a, b] = await Promise.all([pixels(webp), pixels(test.toDataURL("image/png"))]);
        return a.every((v, i) => v === b[i]);
      } catch (problem) {
        return false;
      }
    })();
  return webpExact;
}

// ----- Unpacking (on the way back) -----
// "name@crop" → the picture (kept while Sunrise is open: a name always
// means the same picture)
const unpackedPictures = new Map();
function rememberPicture(key, picture) {
  unpackedPictures.set(key, picture);
  if (unpackedPictures.size > 300) unpackedPictures.delete(unpackedPictures.keys().next().value);
}
// Is there anything to unpack in this?
function hasFileNames(value) {
  if (typeof value === "string") return value.startsWith(filePrefix) || value.startsWith(emptyPrefix);
  if (Array.isArray(value)) return value.some(hasFileNames);
  if (value && typeof value === "object") return Object.values(value).some(hasFileNames);
  return false;
}
// Swap names for pictures in a record from the server (a drawing or a
// version). Pictures that can't be loaded become empty (and say so)
async function unpackDrawing(drawingId, record) {
  if (!record || !hasFileNames(record)) return record;
  const wanted = new Set();
  collectFileNames(record, wanted);
  // Download the ones we haven't got
  const missing = [...wanted].filter((key) => !unpackedPictures.has(key));
  if (missing.length) {
    let lost = 0;
    await Promise.all(
      missing.map(async function (key) {
        try {
          rememberPicture(key, await fetchPicture(drawingId, key));
        } catch (problem) {
          lost++;
        }
      }),
    );
    if (lost && typeof setSaveStatus === "function") setSaveStatus(lost + " picture" + (lost === 1 ? "" : "s") + " couldn't be loaded.", true);
  }
  const out = await swapNames(drawingId, record);
  return out;
}
function collectFileNames(value, into) {
  if (typeof value === "string") {
    if (value.startsWith(filePrefix)) into.add(value.slice(filePrefix.length));
  } else if (Array.isArray(value)) value.forEach((v) => collectFileNames(v, into));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => collectFileNames(v, into));
}
async function swapNames(drawingId, value) {
  if (typeof value === "string") {
    if (value.startsWith(emptyPrefix)) return emptyPicture(value);
    if (!value.startsWith(filePrefix)) return value;
    const key = value.slice(filePrefix.length);
    const picture = unpackedPictures.get(key) || emptyPicture(emptyPrefix + (cropOf(key) ? cropOf(key).slice(2).join(",") : "1,1"));
    // (so saving it again knows it's already there)
    let names = packedNames.get(drawingId);
    if (!names) packedNames.set(drawingId, (names = new Map()));
    if (unpackedPictures.has(key)) rememberName(names, picture, value);
    return picture;
  }
  if (Array.isArray(value)) {
    const out = [];
    for (const v of value) out.push(await swapNames(drawingId, v));
    return out;
  }
  if (value && typeof value === "object") {
    const out = {};
    for (const key in value) out[key] = await swapNames(drawingId, value[key]);
    return out;
  }
  return value;
}
// "@x,y,width,height" → [x, y, width, height]
function cropOf(key) {
  const at = key.indexOf("@");
  if (at === -1) return null;
  return key.slice(at + 1).split(",").map(Number);
}
// An empty, see-through picture of a size ("sr-empty:800,600")
const emptyPictures = new Map();
function emptyPicture(name) {
  if (!emptyPictures.has(name)) {
    const [w, h] = name.slice(emptyPrefix.length).split(",").map((n) => Math.max(1, Math.min(10000, Number(n) || 1)));
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    emptyPictures.set(name, c.toDataURL("image/png"));
  }
  return emptyPictures.get(name);
}
// Download one file and turn it back into the picture it was
async function fetchPicture(drawingId, key) {
  const fileName = key.split("@")[0];
  const file = await Server.downloadDrawingFile(drawingId, fileName);
  const crop = cropOf(key);
  if (!crop) return blobToData(file); // (exactly as it was)
  // A cut-off layer: put it back at full size, as PNG
  const address = URL.createObjectURL(file);
  try {
    const img = await loadPicture(address);
    const c = document.createElement("canvas");
    c.width = crop ? crop[2] : img.naturalWidth;
    c.height = crop ? crop[3] : img.naturalHeight;
    c.getContext("2d").drawImage(img, crop ? crop[0] : 0, crop ? crop[1] : 0);
    return c.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(address);
  }
}
function blobToData(file) {
  return new Promise(function (resolve, reject) {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ----- The small pictures on the home page, Inbox and history -----
// Fills in .picture (an address you can show) for each one
async function thumbnailAddresses(drawingId, list, key) {
  const paths = [];
  for (const item of list) {
    const value = item[key || "thumbnail"];
    if (typeof value === "string" && value.startsWith(filePrefix)) paths.push((drawingId || item.id || item.drawing_id) + "/" + fileNameOf(value));
  }
  let addresses = {};
  try {
    addresses = await Server.drawingFileAddresses(paths);
  } catch (problem) {
    // (no pictures: the names still show)
  }
  for (const item of list) {
    const value = item[key || "thumbnail"];
    if (typeof value !== "string") continue;
    if (value.startsWith("data:image/")) item.picture = value;
    else if (value.startsWith(filePrefix)) item.picture = addresses[(drawingId || item.id || item.drawing_id) + "/" + fileNameOf(value)] || "";
  }
  return list;
}
// Only show pictures we made, or files from our own server (never any
// other web address)
function safePicture(address) {
  return typeof address === "string" && (address.startsWith("data:image/") || (typeof SUPABASE_URL === "string" && address.startsWith(SUPABASE_URL + "/storage/")));
}

// Add a new drawing to your account. (Its files can only be added once
// the drawing is there, so: first a tiny empty one, then the real one)
async function addDrawingPacked(record) {
  if (!canPackFiles()) {
    await Server.addDrawing(record);
    return;
  }
  await Server.addDrawing({ id: record.id, title: record.title, state: { layers: [], items: "[]", order: [] }, pictures: {}, thumbnail: null });
  try {
    const packed = await packDrawing(record.id, { state: record.state, pictures: record.pictures || {}, thumbnail: record.thumbnail || null });
    await Server.updateDrawing(record.id, packed);
  } catch (problem) {
    await Server.deleteDrawing(record.id).catch(function () {}); // (don't leave an empty one behind)
    throw problem;
  }
}

// Open a saved drawing: from the server, with its pictures put back
async function loadDrawingRecord(id) {
  const record = await Server.getDrawing(id);
  if (!record) return record;
  return unpackDrawing(id, record);
}

// ----- Your space (update 13: up to 200 MB of drawings each) -----
function spaceFullProblem() {
  return Object.assign(
    new Error("Sorry, your drawing space is full. Delete some drawings you don't need (on the home page), then it saves again."),
    { spaceFull: true },
  );
}
// "45 MB of 200 MB", with a bar, in the places that show it
async function showDrawingSpace() {
  const spots = [document.getElementById("homeSpace"), document.getElementById("accountSpace")].filter(Boolean);
  if (!canPackFiles() || typeof Server.myDrawingSpace !== "function") {
    for (const spot of spots) spot.style.display = "none";
    return;
  }
  let space;
  try {
    space = await Server.myDrawingSpace();
  } catch (problem) {
    space = null; // (no update 13 yet: no meter)
  }
  for (const spot of spots) {
    spot.style.display = space ? "" : "none";
    if (!space) continue;
    const part = Math.min(1, space.used / space.most);
    spot.title = "Your drawings (with their photos, frames and versions) can take up to " + Math.round(space.most / 1e6) + " MB";
    spot.querySelector(".spaceWords").textContent = megabytes(space.used) + " of " + Math.round(space.most / 1e6) + " MB used";
    const bar = spot.querySelector(".spaceBar span");
    bar.style.width = Math.max(2, Math.round(part * 100)) + "%";
    spot.classList.toggle("nearlyFull", part >= 0.85);
  }
}
function megabytes(bytes) {
  const mb = bytes / 1e6;
  return mb < 10 ? (Math.round(mb * 10) / 10 || (bytes ? 0.1 : 0)) + " MB" : Math.round(mb) + " MB";
}

// ----- Tidying up -----
// Files nothing uses any more (old versions of layers) are deleted:
// when you leave a drawing (at most once an hour for each drawing). Only
// files older than 30 minutes, in case a friend drawing with you has
// just added one and not saved yet
async function tidyDrawingFiles(drawingId) {
  if (!canPackFiles() || !drawingId) return;
  const key = "sunrise-tidied-" + drawingId;
  if (Date.now() - Number(localStorage.getItem(key) || 0) < 60 * 60 * 1000) return;
  localStorage.setItem(key, String(Date.now()));
  try {
    const [files, saved, versions] = await Promise.all([
      Server.listDrawingFiles(drawingId),
      Server.getDrawing(drawingId),
      Server.versionsAsSaved(drawingId),
    ]);
    if (!saved) return;
    const used = new Set();
    for (const record of [saved, ...versions]) collectFileNames(record, used);
    const usedFiles = new Set([...used].map((k) => k.split("@")[0]));
    const old = Date.now() - 30 * 60 * 1000;
    const unused = files.filter((f) => !usedFiles.has(f.name) && Date.parse(f.created_at) < old).map((f) => f.name);
    if (unused.length) {
      await Server.removeDrawingFiles(drawingId, unused);
      const there = filesThere.get(drawingId);
      if (there) for (const name of unused) there.delete(name);
    }
  } catch (problem) {
    // never mind: next time
  }
}
// Delete all of a drawing's files (before deleting the drawing: after
// that, nobody is allowed to)
async function deleteDrawingFiles(drawingId) {
  if (!canPackFiles()) return;
  try {
    const files = await Server.listDrawingFiles(drawingId);
    if (files.length) await Server.removeDrawingFiles(drawingId, files.map((f) => f.name));
  } catch (problem) {
    // (no files, or no update 12)
  }
  filesThere.delete(drawingId);
  packedNames.delete(drawingId);
}
