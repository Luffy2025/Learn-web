// Drawing together live: changes, live cursors and comments

// ===== Drawing together, live =====
// Everyone who has a shared drawing open joins its own private
// channel. After every change (each time Undo takes a snapshot), we
// work out what's different and send just that:
//   items    = the text boxes, shapes and photos that changed (or null = deleted)
//   order    = which items are in front of which
//   patch    = the part of the brush drawing that changed, as a small picture
//   pictures = photos and stickers the others haven't got yet
// Everyone else puts those changes onto their own screen.
// Too big to send (like a huge photo)? We save first, then send
// "refresh", and the others load the saved drawing instead.
let live = null; // { drawingId, link, people, lastItems, lastPixels, lastImage, lastLineEnds, lastTitle, sentPictures }
let applyingRemote = false; // true while putting someone else's change on screen
const biggestLiveMessage = 200000; // characters (Supabase's limit is about 256 KB)

// Changes that arrive while you're pressing (drawing, dragging) wait
// until you let go, so they don't get mixed up with yours
let pointerBusy = false;
const waitingChanges = [];
document.addEventListener(
  "pointerdown",
  function () {
    pointerBusy = true;
  },
  true,
);
for (const what of ["pointerup", "pointercancel"]) {
  window.addEventListener(
    what,
    function () {
      pointerBusy = false;
      setTimeout(applyWaitingChanges, 0); // after your own change is saved
    },
    true,
  );
}

// A new, random name for an item, so everyone can tell which is which
function newItemId() {
  return "i" + randomText().slice(0, 10);
}

// Every item, written down: id → its data as text
function itemsNow() {
  const items = new Map();
  for (const item of document.querySelectorAll(".canvasItem"))
    items.set(item.dataset.id, JSON.stringify(itemToData(item)));
  return items;
}

function canvasPixels(layer) {
  layer = layer || canvas;
  return layer.getContext("2d").getImageData(0, 0, layer.width, layer.height);
}
// The drawing layers' names, hidden-ness and order, as one text
function layersKey() {
  return JSON.stringify(
    drawLayers().map(function (l) {
      return [l.dataset.id, l.dataset.name, l.dataset.hidden === "yes", lookForState(l)];
    }),
  );
}

function startLive(drawingId) {
  stopLive();
  if (currentUser === null) return;
  live = {
    drawingId,
    people: [],
    sentPictures: new Set(),
    othersWhenJoined: null, // how many were already here when you came
    changedSinceJoining: false, // drawn anything, or got anything, yet?
  };
  rememberLiveState();
  try {
    live.link = Server.joinDrawing(drawingId, currentUser, {
      change: function (payload) {
        waitingChanges.push(payload);
        if (!pointerBusy) applyWaitingChanges();
      },
      people: function (list) {
        // Someone left? Hide their cursor
        for (const id in cursorTags)
          if (!list.some((p) => p.id === id)) showCursor({ id, gone: true });
        showEditingNow(list);
      },
      cursor: showCursor,
      comments: refreshComments,
      status: function (status) {
        // Just joined, and someone else was already here? They save
        // when they see you arrive, so load that in a moment (but
        // only if nothing has changed here since, so nothing is lost)
        if (status === "SUBSCRIBED")
          setTimeout(function () {
            if (
              live &&
              live.drawingId === drawingId &&
              live.othersWhenJoined > 0 &&
              !live.changedSinceJoining
            )
              catchUp();
          }, 3000);
      },
    });
  } catch (problem) {
    live = null; // can't draw together right now, but you can still draw
  }
  refreshComments();
}

function stopLive() {
  clearCursors();
  comments = []; // the pins belong to the drawing we're leaving
  showCommentPins();
  if (live && live.link) live.link.stop();
  live = null;
  waitingChanges.length = 0;
  document.getElementById("editingNow").innerHTML = "";
}

// Remember how everything looks now, to compare with next time
function rememberLiveState() {
  if (!live) return;
  live.lastItems = itemsNow();
  live.lastOrder = stackItems()
    .map(function (el) {
      return el.dataset.id;
    })
    .join(",");
  live.lastLayers = layersKey();
  live.lastPixels = {};
  live.lastImages = {};
  for (const layer of drawLayers()) {
    live.lastPixels[layer.dataset.id] = canvasPixels(layer);
    live.lastImages[layer.dataset.id] = layerPicture(layer);
  }
  live.lastLineEnds = JSON.stringify(lineEnds);
  live.lastPaper = paperColour;
  live.lastTitle = currentDrawing ? currentDrawing.title : "";
}

// The small "who's editing" sign next to the drawing's name
async function showEditingNow(list) {
  if (!live) return;
  const before = live.people.map(function (p) {
    return p.id;
  });
  live.people = list;
  if (live.othersWhenJoined === null) live.othersWhenJoined = list.length;
  // Someone new arrived? Save, so they get the very latest version
  if (
    list.some(function (p) {
      return !before.includes(p.id);
    })
  ) {
    saveNow();
    // (they'll load what's saved, so compare from here)
    if (live.skipped) {
      rememberLiveState();
      live.skipped = false;
    }
  }
  await learnPeople(
    list.map(function (p) {
      return p.id;
    }),
  );
  const sign = document.getElementById("editingNow");
  sign.innerHTML = "";
  if (list.length === 0) return;
  for (const person of list.slice(0, 4)) {
    const face = avatarElement(person.id, 20);
    face.title = nameOf(person.id, person.name) + " is editing";
    face.style.outline = "2px solid #1a7f37";
    sign.appendChild(face);
  }
  const first = nameOf(list[0].id, list[0].name);
  sign.appendChild(
    document.createTextNode(
      list.length === 1
        ? first + " is editing"
        : first + " and " + (list.length - 1) + " more are editing",
    ),
  );
}

// Work out what changed, and send it to everyone else
function sendLiveChanges() {
  if (!live || !live.link || applyingRemote) return;
  // Nobody else here? There's nobody to send it to (and comparing every
  // pixel is slow). When someone arrives we save, and start from there
  if (live.people.length === 0) {
    live.skipped = true;
    return;
  }
  const payload = {};
  const now = itemsNow();
  const changed = {};
  let anyItems = false;
  for (const [id, text] of now) {
    if (live.lastItems.get(id) !== text) {
      changed[id] = JSON.parse(text);
      anyItems = true;
    }
  }
  for (const id of live.lastItems.keys()) {
    if (!now.has(id)) {
      changed[id] = null;
      anyItems = true;
    }
  }
  const stackOrder = stackItems().map(function (el) {
    return el.dataset.id;
  });
  const order = stackOrder.join(",");
  const layersNow = layersKey();
  if (layersNow !== live.lastLayers) payload.layers = JSON.parse(layersNow);
  if (anyItems || order !== live.lastOrder || payload.layers) {
    payload.items = changed;
    payload.order = stackOrder;
    // Photos and stickers the others haven't been sent yet
    const pictures = {};
    for (const id in changed) {
      const data = changed[id];
      if (data && data.kind === "image" && !live.sentPictures.has(data.picture))
        pictures[data.picture] = pictureStore[data.picture];
    }
    if (Object.keys(pictures).length > 0) payload.pictures = pictures;
  }
  const ends = JSON.stringify(lineEnds);
  if (ends !== live.lastLineEnds) payload.lineEnds = ends;
  if (paperColour !== live.lastPaper) payload.paper = paperColour; // (the background, paper.js)
  live.lastPaper = paperColour;
  // The part of each drawing layer that changed
  const patches = [];
  for (const layer of drawLayers()) {
    const id = layer.dataset.id;
    if (layerPicture(layer) !== live.lastImages[id]) {
      const patch = changedPart(layer);
      if (patch) patches.push(patch);
      live.lastImages[id] = layerPicture(layer);
    }
  }
  if (patches.length > 0) payload.patches = patches;
  live.lastItems = now;
  live.lastOrder = order;
  live.lastLayers = layersNow;
  live.lastLineEnds = ends;
  if (Object.keys(payload).length === 0) return; // nothing to send
  live.changedSinceJoining = true;

  if (JSON.stringify(payload).length > biggestLiveMessage) {
    // Too big: save it, then tell the others to load the saved one
    const link = live.link;
    saveNow().then(function () {
      link.send({ refresh: true });
    });
  } else {
    live.link.send(payload);
  }
  for (const name in payload.pictures || {}) live.sentPictures.add(name);
}

// Send a new drawing name
function sendLiveTitle() {
  if (!live || !live.link || !currentDrawing) return;
  if (currentDrawing.title === live.lastTitle) return;
  live.lastTitle = currentDrawing.title;
  live.link.send({ title: currentDrawing.title });
}

// The part of the brush drawing that changed since last time: the
// smallest box round every pixel that's different, as a picture
function changedPart(layer) {
  const now = canvasPixels(layer);
  const before = live.lastPixels[layer.dataset.id];
  live.lastPixels[layer.dataset.id] = now;
  const w = now.width;
  const h = now.height;
  let left = w;
  let top = h;
  let right = -1;
  let bottom = -1;
  if (!before || before.width !== w || before.height !== h) {
    left = 0;
    top = 0;
    right = w - 1;
    bottom = h - 1;
  } else {
    // Compare 4 bytes (one whole pixel) at a time, which is quick
    const a = new Uint32Array(now.data.buffer);
    const b = new Uint32Array(before.data.buffer);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      for (let x = 0; x < w; x++) {
        if (a[row + x] !== b[row + x]) {
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          bottom = y;
        }
      }
    }
  }
  if (right < 0) return null; // nothing changed
  const width = right - left + 1;
  const height = bottom - top + 1;
  const piece = document.createElement("canvas");
  piece.width = width;
  piece.height = height;
  piece.getContext("2d").putImageData(now, -left, -top, left, top, width, height);
  return { layer: layer.dataset.id, x: left, y: top, image: piece.toDataURL("image/png") };
}

async function applyWaitingChanges() {
  while (waitingChanges.length > 0 && !pointerBusy) {
    await applyChange(waitingChanges.shift());
  }
}

// Put someone else's change onto your screen.
// (It comes from a friend's browser, so check it looks right first)
async function applyChange(payload) {
  if (!live || !payload || typeof payload !== "object") return;
  live.changedSinceJoining = true;
  if (payload.refresh) {
    await catchUp();
    return;
  }
  if (typeof payload.title === "string" && currentDrawing) {
    const title = payload.title.slice(0, 60) || "Untitled drawing";
    currentDrawing.title = title;
    live.lastTitle = title;
    if (document.activeElement.id !== "drawingTitle")
      document.getElementById("drawingTitle").value = title;
    return;
  }
  applyingRemote = true;
  try {
    for (const name in payload.pictures || {}) {
      const picture = payload.pictures[name];
      if (typeof picture === "string" && picture.startsWith("data:image/"))
        pictureStore[name] = picture;
    }
    if (Array.isArray(payload.layers)) applyLayers(payload.layers);
    if (payload.patch) await applyPatch(payload.patch); // (from an older version)
    for (const patch of Array.isArray(payload.patches) ? payload.patches : [])
      await applyPatch(patch);
    if (payload.items && typeof payload.items === "object")
      applyItems(payload.items, payload.order);
    if (typeof payload.paper === "string") setPaper(payload.paper);
    if (typeof payload.lineEnds === "string") {
      try {
        const ends = JSON.parse(payload.lineEnds);
        lineEnds.length = 0;
        for (const end of ends) lineEnds.push(end);
      } catch (problem) {
        // ignore odd line ends
      }
    }
    afterRemoteChange();
    // A photo we haven't got? Get it from the saved drawing in a moment
    for (const item of document.querySelectorAll(".imageItem")) {
      if (!pictureStore[item.dataset.picture]) {
        setTimeout(fetchMissingPictures, 2500);
        break;
      }
    }
  } finally {
    applyingRemote = false;
  }
}

// A friend added, removed, renamed or hid drawing layers
function applyLayers(list) {
  const wanted = new Set();
  for (const entry of list) {
    if (!Array.isArray(entry)) continue;
    const id = String(entry[0]);
    wanted.add(id);
    let layer = drawLayers().find(function (l) {
      return l.dataset.id === id;
    });
    if (!layer) {
      layer = makeLayerCanvas(id, String(entry[1]).slice(0, 30), canvas.width, canvas.height);
      stage.appendChild(layer); // (the order comes with the items)
    }
    layer.dataset.name = String(entry[1]).slice(0, 30) || layer.dataset.name;
    setLayerHidden(layer, Boolean(entry[2]));
    if (entry[3] && typeof entry[3] === "object") setLayerLook(layer, entry[3]);
    else setLayerLook(layer, {});
  }
  for (const layer of drawLayers()) {
    if (!wanted.has(layer.dataset.id) && drawLayers().length > 1) {
      if (layer === canvas) setActiveLayer(drawLayers().find((l) => l !== layer));
      layer.remove();
    }
  }
}

// Paint a changed part of a drawing layer
function applyPatch(patch) {
  return new Promise(function (resolve) {
    if (typeof patch.image !== "string" || !patch.image.startsWith("data:image/png")) {
      resolve();
      return;
    }
    const img = new Image();
    img.onload = function () {
      const x = Math.max(0, Math.round(Number(patch.x)) || 0);
      const y = Math.max(0, Math.round(Number(patch.y)) || 0);
      const sizeBefore = canvas.width + "x" + canvas.height;
      fitCanvas(x + img.width, y + img.height);
      if (canvas.width + "x" + canvas.height !== sizeBefore) setPen();
      // Which layer? (older versions only had one)
      const layer =
        drawLayers().find(function (l) {
          return l.dataset.id === patch.layer;
        }) || drawLayers()[0];
      const layerPen = layer.getContext("2d");
      layerPen.save();
      layerPen.globalCompositeOperation = "source-over"; // even if you're using the eraser
      layerPen.clearRect(x, y, img.width, img.height);
      layerPen.drawImage(img, x, y);
      layerPen.restore();
      layerChanged(layer);
      resolve();
    };
    img.onerror = resolve;
    img.src = patch.image;
  });
}

// Add, change or remove items, then put them in the right order
function applyItems(changes, order) {
  const box = stage;
  function find(id) {
    return Array.from(box.querySelectorAll(".canvasItem")).find(function (item) {
      return item.dataset.id === id;
    });
  }
  for (const id in changes) {
    const old = find(id);
    // You're typing in this text box: keep yours
    if (old && old.contains(document.activeElement) && document.activeElement.isContentEditable)
      continue;
    const wasSelected = old && old === selectedItem;
    if (wasSelected) selectItem(null);
    const data = changes[id];
    if (data === null || typeof data !== "object") {
      if (old) old.remove();
      continue;
    }
    data.id = id;
    const item = dataToItem(data);
    if (old) old.replaceWith(item);
    if (wasSelected) selectItem(item);
  }
  if (Array.isArray(order)) putInOrder(order);
  setTool(tool); // make the changed items behave like the others
}

// After someone else's change: remember how things look now, and
// start Undo again from here (so Undo never undoes a friend's work)
function afterRemoteChange() {
  recordFrame(); // friends' changes are in the time-lapse too
  undoHistory.length = 0;
  redoHistory.length = 0;
  undoHistory.push(makeState());
  updateUndoButton();
  rememberLiveState();
}

// Get photos and stickers we haven't got from the saved drawing
async function fetchMissingPictures() {
  if (!live) return;
  let record;
  try {
    record = await loadDrawingRecord(live.drawingId);
  } catch (problem) {
    return;
  }
  if (!record) return;
  for (const name in record.pictures || {}) {
    if (pictureStore[name]) continue;
    pictureStore[name] = record.pictures[name];
    for (const item of document.querySelectorAll(".imageItem")) {
      if (item.dataset.picture === name)
        item.querySelector("img").src = record.pictures[name];
    }
  }
}

// Load the saved drawing (to catch up with everyone else), if it's
// newer than the one on screen
let catchingUp = false;
async function catchUp() {
  if (!live || catchingUp) return;
  catchingUp = true;
  const drawingId = live.drawingId;
  try {
    const record = await loadDrawingRecord(drawingId);
    if (!live || live.drawingId !== drawingId) return;
    if (!record) {
      setSaveStatus("This drawing was deleted, or isn't shared with you any more.", true);
      return;
    }
    if (record.updated_at === currentDrawing.updatedAt) return; // nothing new
    currentDrawing.updatedAt = record.updated_at;
    applyingRemote = true;
    Object.assign(pictureStore, record.pictures || {});
    currentDrawing.savedPictures = pictureList(record.pictures || {});
    const first = stateLayers(record.state)[0];
    if (first && first.image) {
      const img = await loadPicture(first.image);
      fitCanvas(img.width, img.height);
    }
    await restoreState(record.state);
    afterRemoteChange();
  } catch (problem) {
    // Try again with the next change
  } finally {
    applyingRemote = false;
    catchingUp = false;
  }
}

// ===== Live cursors =====
// Friends drawing with you see where your pointer is (a coloured arrow
// with your name), and you see theirs. Sent about 12 times a second.
const cursorTags = {}; // id → { tag, timer }
let lastCursorSent = 0;
stage.addEventListener("pointermove", function (event) {
  if (!live || !live.link || !live.link.sendCursor) return;
  const now = Date.now();
  if (now - lastCursorSent < 80) return;
  lastCursorSent = now;
  const spot = canvasPoint(event);
  live.link.sendCursor({ id: currentUser.id, x: Math.round(spot.x), y: Math.round(spot.y) });
});
stage.addEventListener("pointerleave", function () {
  if (live && live.link && live.link.sendCursor) live.link.sendCursor({ id: currentUser.id, gone: true });
});
// A colour for each person (the same one every time)
function personColour(id) {
  let n = 0;
  for (const letter of String(id)) n = (n * 31 + letter.charCodeAt(0)) % 360;
  return "hsl(" + n + ", 75%, 45%)";
}
function showCursor(payload) {
  if (!payload || typeof payload.id !== "string") return;
  let entry = cursorTags[payload.id];
  if (payload.gone) {
    if (entry) {
      entry.tag.remove();
      delete cursorTags[payload.id];
    }
    return;
  }
  if (!entry) {
    const tag = document.createElement("div");
    tag.className = "cursorTag";
    const colour = personColour(payload.id);
    tag.style.cssText = "position: absolute; z-index: 8; pointer-events: none; transform-origin: 0 0";
    tag.innerHTML =
      '<svg width="18" height="18" viewBox="0 0 18 18"><path d="M1 1 L1 15 L5 11 L8 17 L10 16 L7 10 L13 10 Z" fill="' +
      colour + '" stroke="white" stroke-width="1.5"/></svg>';
    const name = document.createElement("span");
    name.textContent = nameOf(payload.id);
    name.style.cssText =
      "position: absolute; left: 14px; top: 14px; white-space: nowrap; font: 12px Arial; color: white; padding: 1px 6px; border-radius: 8px; background: " + colour;
    tag.appendChild(name);
    entry = cursorTags[payload.id] = { tag, timer: null };
  }
  entry.tag.style.left = Number(payload.x) + "px";
  entry.tag.style.top = Number(payload.y) + "px";
  entry.tag.style.transform = "scale(" + 1 / zoom + ")"; // same size at any zoom
  stage.appendChild(entry.tag);
  // Gone quiet for 5 seconds? Hide it
  clearTimeout(entry.timer);
  entry.timer = setTimeout(function () {
    showCursor({ id: payload.id, gone: true });
  }, 5000);
}
function clearCursors() {
  for (const id in cursorTags) showCursor({ id, gone: true });
}

// ===== Comments =====
// Notes pinned to a spot on a shared drawing. They show as numbered
// pins (not in saved pictures). Click a pin to read it.
let comments = [];
async function refreshComments() {
  if (!currentDrawing || !currentDrawing.onServer) {
    comments = [];
  } else {
    try {
      comments = await Server.listComments(currentDrawing.id);
    } catch (problem) {
      comments = [];
    }
  }
  await learnPeople(comments.map((c) => c.author));
  showCommentPins();
}
function showCommentPins() {
  for (const pin of document.querySelectorAll(".commentPin")) pin.remove();
  if (!document.getElementById("showComments").checked) return;
  comments.forEach(function (comment, i) {
    const pin = document.createElement("button");
    pin.className = "commentPin";
    pin.textContent = i + 1;
    pin.title = nameOf(comment.author) + ": " + comment.body;
    pin.style.cssText =
      "position: absolute; z-index: 7; width: 26px; height: 26px; padding: 0; border-radius: 13px 13px 13px 2px; border: 2px solid white; color: white; font: bold 12px Arial; cursor: pointer; box-shadow: 0 2px 6px rgba(0,0,0,0.3); transform-origin: 0 100%; left: " +
      comment.x + "px; top: " + (comment.y - 26) + "px; transform: scale(" + 1 / zoom + "); background: " + personColour(comment.author);
    pin.addEventListener("click", function (event) {
      event.stopPropagation();
      openComment(comment, pin);
    });
    stage.appendChild(pin);
  });
}
// Read a comment (and delete it, if it's yours or your drawing)
function openComment(comment, pin) {
  const mine = comment.author === currentUser.id;
  const myDrawing = currentDrawing && currentDrawing.owner === currentUser.id;
  const items = [];
  if (mine || myDrawing)
    items.push({
      icon: "trash-2",
      label: "Delete comment",
      red: true,
      action: async function () {
        try {
          await Server.deleteComment(comment.id);
        } catch (problem) {
          document.getElementById("homeHint").textContent = friendlyError(problem);
        }
        await refreshComments();
        if (live && live.link && live.link.sendCommentsChanged) live.link.sendCommentsChanged();
      },
    });
  showMenu(pin, items);
  // The comment itself goes at the top of the little panel
  const top = document.createElement("div");
  top.style.cssText = "padding: 6px 14px 8px 14px; max-width: 260px; border-bottom: 1px solid var(--sr-line)";
  const who = document.createElement("div");
  who.style.cssText = "display: flex; align-items: center; gap: 6px; font-weight: bold; margin-bottom: 4px";
  who.appendChild(avatarElement(comment.author, 20));
  who.appendChild(document.createTextNode(nameOf(comment.author)));
  const when = document.createElement("span");
  when.textContent = new Date(comment.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  when.style.cssText = "font-weight: normal; font-size: 11px; color: var(--sr-muted); margin-left: auto";
  who.appendChild(when);
  const body = document.createElement("div");
  body.textContent = comment.body; // text only, never HTML
  body.style.cssText = "white-space: pre-wrap; overflow-wrap: anywhere";
  top.appendChild(who);
  top.appendChild(body);
  openMenuBox.insertBefore(top, openMenuBox.firstChild);
}
async function addCommentAt(x, y) {
  if (!currentDrawing || !currentDrawing.onServer) {
    document.getElementById("insertHint").textContent = "Wait a moment for the drawing to save, then try again.";
    return;
  }
  const body = await askText("Add a comment", {
    words: "Friends drawing with you will see it.",
    placeholder: "Write your comment…",
    most: 500,
    lines: 3,
    yes: "Post",
  });
  if (!body) return;
  try {
    await Server.addComment(currentDrawing.id, Math.round(x), Math.round(y), body.trim().slice(0, 500));
  } catch (problem) {
    document.getElementById("insertHint").textContent = friendlyError(problem);
    return;
  }
  document.getElementById("showComments").checked = true;
  await refreshComments();
  if (live && live.link && live.link.sendCommentsChanged) live.link.sendCommentsChanged();
}
