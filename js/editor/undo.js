// Undo and Redo (snapshots of the drawing)

// ===== Undo =====
// After every change, saveState() takes a "snapshot" of everything:
// the drawing, every text box and shape, and the line ends.
// The snapshots go in a list called undoHistory. Undo goes back to the
// snapshot before. There's no limit: every step is kept until you
// close or refresh the page.
const undoHistory = [];
const redoHistory = []; // steps you undid, so Redo can bring them back

// Turning a layer into a picture is slow-ish, so each layer's picture
// is kept until that layer changes (layerChanged forgets it)
const layerPictures = new Map(); // layer id → its picture
function layerPicture(layer) {
  let picture = layerPictures.get(layer.dataset.id);
  if (!picture) {
    picture = layer.toDataURL("image/png");
    layerPictures.set(layer.dataset.id, picture);
  }
  return picture;
}
function layerChanged(layer) {
  layerPictures.delete(layer.dataset.id);
}

// A snapshot of everything, right now
function makeState() {
  return {
    // Every drawing layer: its name, if it's hidden, and its picture
    layers: drawLayers().map(function (layer) {
      return {
        id: layer.dataset.id,
        name: layer.dataset.name,
        hidden: layer.dataset.hidden === "yes",
        image: layerPicture(layer),
        ...lookForState(layer),
      };
    }),
    // JSON.stringify turns the list into text, so we can easily
    // check if anything changed
    items: JSON.stringify(
      Array.from(document.querySelectorAll(".canvasItem")).map(
        itemToData,
      ),
    ),
    // Front-to-back order of layers and items (back first)
    order: stackItems().map(function (el) {
      return el.dataset.id;
    }),
    active: canvas.dataset.id, // the layer you're drawing on
    lineEnds: JSON.stringify(lineEnds),
    page: currentPage, // the page size (null = no page)
    paper: paperColour, // the background: "white", "transparent" or a colour (paper.js)
    // Animation: the other frames (null = not an animation), see animate.js
    frames: framesForState(),
    frameAt: animAt,
    fps: animFps,
  };
}

// Are two snapshots the same? (Pictures are kept, so the same picture
// is the very same text, which is quick to compare)
function sameState(a, b) {
  if (!a || !b || a.items !== b.items || !a.layers || !b.layers) return false;
  if (String(a.order) !== String(b.order)) return false;
  if ((a.paper || "white") !== (b.paper || "white")) return false;
  if (a.layers.length !== b.layers.length || !sameFrames(a, b)) return false;
  return a.layers.every(function (layer, i) {
    const other = b.layers[i];
    return (
      layer.image === other.image &&
      layer.name === other.name &&
      layer.hidden === other.hidden &&
      (layer.opacity || 100) === (other.opacity || 100) &&
      (layer.blend || "normal") === (other.blend || "normal") &&
      !layer.alphaLock === !other.alphaLock
    );
  });
}

// A layer's look, for a snapshot (only what isn't the usual, to keep it small)
function lookForState(layer) {
  const look = layerLook(layer);
  const out = {};
  if (look.opacity !== 100) out.opacity = look.opacity;
  if (look.blend !== "normal") out.blend = look.blend;
  if (look.alphaLock) out.alphaLock = true;
  return out;
}
// The drawing layers in a snapshot (old snapshots had just one picture)
function stateLayers(state) {
  return state.layers || [{ id: "L1", name: "Layer 1", hidden: false, image: state.image }];
}

function saveState() {
  refreshTextEffects(); // (curved text follows any change to its words or look)
  const state = makeState();

  // Nothing changed since the last snapshot? Don't save a copy
  const last = undoHistory[undoHistory.length - 1];
  if (sameState(last, state)) return;

  undoHistory.push(state);
  redoHistory.length = 0; // a new change: the undone steps are gone
  updateUndoButton();
  showLayers();
  refreshFrameChip(); // (the animation frame's little picture)
  recordFrame(); // for the time-lapse
  countVersionAction(); // a version every 50 changes (see history.js)
  noteDrawingDay(); // for your drawing streak (see fun.js)
  scheduleAutosave(); // save it to your account in a moment
  sendLiveChanges(); // and show it to friends drawing with you
}

// Undo button or Ctrl+Z: go back one step
function undo() {
  // Part of the drawing lifted with Select? Undo puts it back first
  if (floating) {
    cancelSelection();
    return;
  }
  if (undoHistory.length < 2) return; // nothing to undo
  // Finish typing first, so the text box is saved properly
  if (document.activeElement.className === "textInside") {
    document.activeElement.blur();
  }
  redoHistory.push(undoHistory.pop()); // put the newest snapshot aside (for Redo)...
  restoreState(undoHistory[undoHistory.length - 1]) // ...and go back to the one before
    .then(sendLiveChanges); // then show friends drawing with you
  updateUndoButton();
  scheduleAutosave(); // save the undone version to your account too
}

// Redo button or Ctrl+Y: bring back the step you just undid
function redo() {
  if (redoHistory.length === 0) return;
  if (document.activeElement.className === "textInside") document.activeElement.blur();
  const state = redoHistory.pop();
  undoHistory.push(state);
  restoreState(state).then(sendLiveChanges);
  updateUndoButton();
  scheduleAutosave();
}

// Put everything back the way it was in a snapshot
let restoreNumber = 0;
// (Gives back a "Promise" that's done once the drawing is painted)
function restoreState(state) {
  const myNumber = ++restoreNumber;
  const w = canvas.width;
  const h = canvas.height;
  // Take everything off the stage, then build it again
  setPaper(state.paper || "white");
  selectedItem = null;
  for (const el of stackItems()) el.remove();
  // The drawing layers: make each one, and paint its picture onto it.
  // Loading a picture takes a moment, so painting happens in onload
  const jobs = [];
  for (const data of stateLayers(state)) {
    const layer = makeLayerCanvas(data.id, data.name, w, h);
    setLayerHidden(layer, data.hidden);
    setLayerLook(layer, data);
    stage.appendChild(layer);
    if (data.image) {
      layerPictures.set(layer.dataset.id, data.image); // it's the same picture
      jobs.push(
        new Promise(function (resolve) {
          const img = new Image();
          img.onload = function () {
            // (skip it if a newer undo started)
            if (myNumber === restoreNumber) layer.getContext("2d").drawImage(img, 0, 0);
            resolve();
          };
          img.onerror = resolve;
          img.src = data.image;
        }),
      );
    }
  }
  const painted = Promise.all(jobs);
  // The layer you were drawing on
  const layers = drawLayers();
  setActiveLayer(
    layers.find(function (l) {
      return l.dataset.id === state.active;
    }) || layers[layers.length - 1],
  );

  // The text boxes and shapes
  JSON.parse(state.items).forEach(function (data, number) {
    // Items saved before they had names get one from their place in
    // the list, so everyone drawing together gives them the same name
    if (!data.id) data.id = "old" + number;
    dataToItem(data);
  });
  // Put everything in the right order (back first)
  if (Array.isArray(state.order)) putInOrder(state.order);
  setTool(tool); // make the rebuilt items behave like the others

  // The line ends (for the blue joining dot)
  lineEnds.length = 0;
  for (const end of JSON.parse(state.lineEnds)) lineEnds.push(end);
  hideDot();
  framesFromState(state); // (animation frames)
  painted.then(showAnimation);
  return painted;
}

// Write down everything about an item, so it can be rebuilt later
function itemToData(item) {
  const data = {
    id: item.dataset.id,
    left: item.style.left,
    top: item.style.top,
    angle: item.dataset.angle || 0,
    fill: item.dataset.fill || "none",
    fill2: item.dataset.fill2 || "", // gradient's second colour ("" = none)
    group: item.dataset.group || "", // items grouped together share this
    locked: item.dataset.locked || "", // "yes" = can't be moved or deleted
  };
  if (itemOpacity(item) !== 100) data.opacity = itemOpacity(item); // (see paper.js)
  if (item.classList.contains("imageItem")) {
    // Only the picture's number is written down, not the picture itself,
    // so Undo snapshots stay small (the pictures live in pictureStore)
    data.kind = "image";
    data.picture = item.dataset.picture;
    data.imageKind = item.dataset.imageKind; // "photo" or "sticker"
    data.width = item.style.width;
    data.height = item.style.height;
    data.brightness = item.dataset.brightness;
    data.contrast = item.dataset.contrast;
    data.blur = item.dataset.blur;
  } else if (item.classList.contains("shapeItem")) {
    data.kind = "shape";
    data.shape = item.dataset.shape;
    data.colour = item.dataset.colour;
    data.thickness = item.dataset.thickness;
    data.outline = item.dataset.outline;
    data.sides = item.dataset.sides; // polygons only
    data.width = item.style.width;
    data.height = item.style.height;
  } else {
    const text = item.querySelector(".textInside");
    data.kind = "text";
    data.size = item.dataset.size;
    data.colour = text.style.color;
    data.font = text.style.fontFamily;
    data.thickness = text.style.webkitTextStrokeWidth; // the whole box's thickness
    // Bold, italic and underline for the whole box ("" = off)
    data.bold = text.style.fontWeight;
    data.italic = text.style.fontStyle;
    data.underline = text.style.textDecoration;
    data.boxOutline = item.dataset.boxOutline;
    data.boxOutlineColour = item.dataset.boxOutlineColour;
    data.boxOutlineWidth = item.dataset.boxOutlineWidth;
    // Outline, shadow and curve (see textfx.js)
    data.textOutline = item.dataset.textOutline || 0;
    data.textOutlineColour = item.dataset.textOutlineColour || "";
    data.textShadow = item.dataset.textShadow || "";
    data.curve = item.dataset.curve || 0;
    data.html = text.innerHTML; // the text, with its fonts and colours
  }
  return data;
}

// Rebuild an item from what itemToData wrote down
function dataToItem(data) {
  const x = parseFloat(data.left);
  const y = parseFloat(data.top);
  let item;
  if (data.kind === "image") {
    item = buildImage(
      x,
      y,
      data.picture,
      data.imageKind,
      data.width,
      data.height,
    );
    item.dataset.brightness = data.brightness || 100;
    item.dataset.contrast = data.contrast || 100;
    item.dataset.blur = data.blur || 0;
  } else if (data.kind === "shape") {
    if (data.sides) polygonSidesForNext = data.sides;
    item = buildShape(
      data.shape,
      x,
      y,
      data.colour,
      data.thickness,
      data.width,
      data.height,
    );
  } else {
    item = buildTextBox(x, y, data.size, data.colour);
    const text = item.querySelector(".textInside");
    text.style.fontFamily = data.font;
    text.style.webkitTextStrokeWidth = data.thickness || "";
    text.style.fontWeight = data.bold || "";
    text.style.fontStyle = data.italic || "";
    text.style.textDecoration = data.underline || "";
    text.innerHTML = safeTextHtml(data.html); // see safeTextHtml
    item.dataset.boxOutline = data.boxOutline || "off";
    item.dataset.boxOutlineColour = data.boxOutlineColour || "#000000";
    item.dataset.boxOutlineWidth = data.boxOutlineWidth || 2;
    item.dataset.textOutline = Number(data.textOutline) || 0;
    item.dataset.textOutlineColour = data.textOutlineColour || "#000000";
    item.dataset.textShadow = /^#[0-9a-f]{6}$/i.test(data.textShadow || "") ? data.textShadow : "";
    item.dataset.curve = Math.max(-100, Math.min(100, Number(data.curve) || 0));
    // (once it's on the page, so its letters can be measured)
    if (hasTextEffects(item)) queueMicrotask(() => applyTextEffects(item));
  }
  item.dataset.fill = data.fill || "none";
  item.dataset.fill2 = data.fill2 || "";
  item.dataset.group = data.group || "";
  item.dataset.locked = data.locked || "";
  setItemOpacity(item, data.opacity === undefined ? 100 : data.opacity);
  if (data.kind === "shape") item.dataset.outline = data.outline || "on";
  applyLook(item);
  // applyLook keeps the middle still, which can nudge the box,
  // so put it back exactly where it was
  item.style.left = data.left;
  item.style.top = data.top;
  setAngle(item, Number(data.angle));
  if (data.id) item.dataset.id = String(data.id);
  return item;
}

// Grey out the Undo button when there's nothing to undo
function updateUndoButton() {
  document.getElementById("undoButton").disabled = undoHistory.length < 2;
  document.getElementById("redoButton").disabled = redoHistory.length === 0;
}

// Ctrl+Z = Undo (but not while typing, where Ctrl+Z undoes your typing)
document.addEventListener("keydown", function (event) {
  const key = event.key.toLowerCase();
  if (!(event.ctrlKey || event.metaKey) || (key !== "z" && key !== "y")) return;
  if (currentScreen !== "editor" || anyDialogOpen()) return;
  const active = document.activeElement;
  if (active.isContentEditable || active.tagName === "INPUT") return;
  event.preventDefault();
  if (key === "y" || event.shiftKey) redo(); // Ctrl+Y or Ctrl+Shift+Z
  else undo();
});

// Pick the right border for an item:
//   typing in it   = dark dashed
//   selected       = blue
//   not selected   = no border
// Only the selected item shows its corner and rotate handles.
function updateBorder(item) {
  const text = item.querySelector(".textInside");
  const picked = item === selectedItem || selectedSet.has(item);
  // Selected: a purple outline that stays the same thickness at any zoom
  // (CSS: .isSelected). Typing in it: a dark dashed border
  item.classList.toggle("isSelected", picked && document.activeElement !== text);
  item.style.border = document.activeElement === text ? "1px dashed #333" : "1px dashed transparent";

  const showHandles =
    item === selectedItem && selectedSet.size <= 1 && tool === "cursor" && !isLocked(item);
  // Side handles (stretch one way) only for shapes that aren't lines
  const stretchy = item.classList.contains("shapeItem") && !isLineShape(item);
  for (const handle of item.querySelectorAll(".handle")) {
    const show = showHandles && (!handle.classList.contains("sideHandle") || stretchy);
    handle.style.display = show ? "" : "none";
  }
}

function updateAllBorders() {
  for (const item of document.querySelectorAll(".canvasItem")) {
    updateBorder(item);
  }
  // The Delete button only works when something is selected.
  // (Items can be removed elsewhere, so check it's still on the page)
  if (selectedItem !== null && !selectedItem.isConnected)
    selectedItem = null;
  for (const item of Array.from(selectedSet)) if (!item.isConnected) selectedSet.delete(item);
  // (or part of the drawing is picked with Select: select.js)
  document.getElementById("deleteButton").disabled =
    selectedItem === null && !(typeof floating !== "undefined" && floating);
  updatePropertiesPanel();
  showLayers(); // the Layers list shows what's selected too
}

// Quick colour buttons: change the colour picker's value.
// Picking a colour while the Eraser is on switches back to the Brush,
// because you clearly want to draw in that colour
function setColour(colour) {
  document.getElementById("brushColour").value = colour;
  if (typeof showDockColour === "function") showDockColour(); // (canvas.js: the tool dock's colour)
  if (tool === "eraser") setTool("brush");
}
document
  .getElementById("brushColour")
  .addEventListener("input", function () {
    if (tool === "eraser") setTool("brush");
  });
