// Layers: the stack of drawing layers and items, and the Layers list

// ===== Layers =====
// Everything on the stage is in one stack: drawing layers (each its own
// see-through canvas), photos, stickers, shapes and text boxes.
// Things later in the stack are in front.
function drawLayers() {
  return Array.from(stage.querySelectorAll("canvas.drawLayer"));
}
function stackItems() {
  return Array.from(stage.children).filter(function (el) {
    return el.classList.contains("drawLayer") || el.classList.contains("canvasItem");
  });
}
// (the old name, used by the Layer section for items)
function itemsInOrder() {
  return stackItems();
}
// Put the stack in this order (a list of ids, back first)
function putInOrder(order) {
  const byId = new Map(
    stackItems().map(function (el) {
      return [el.dataset.id, el];
    }),
  );
  for (const id of order) {
    const el = byId.get(String(id));
    if (el) stage.appendChild(el);
  }
  stage.appendChild(dot); // the blue joining dot stays on top
}

// Make a drawing layer (an empty see-through canvas)
let layerCount = 1;
function makeLayerCanvas(id, name, w, h) {
  const layer = document.createElement("canvas");
  layer.className = "drawLayer";
  layer.dataset.id = id || newItemId();
  layer.dataset.name = name || "Layer " + ++layerCount;
  layer.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none";
  layer.width = w;
  layer.height = h;
  layer.style.width = w + "px";
  layer.style.height = h + "px";
  return layer;
}
// Draw on this layer from now on
function setActiveLayer(layer) {
  if (!layer) return;
  canvas = layer;
  pen = layer.getContext("2d");
  showLayers();
}
function setLayerHidden(layer, hidden) {
  layer.dataset.hidden = hidden ? "yes" : "";
  layer.style.display = hidden ? "none" : "";
}
// ----- How a layer looks: opacity, blend mode, alpha lock -----
// Kept on the layer (data-opacity, data-blend, data-alpha-lock), shown on
// screen with CSS, and used the same way when the picture is made
const blendModes = ["normal", "multiply", "screen", "overlay"];
function layerLook(layer) {
  const opacity = Number(layer.dataset.opacity);
  return {
    opacity: layer.dataset.opacity && opacity >= 0 && opacity <= 100 ? opacity : 100,
    blend: blendModes.includes(layer.dataset.blend) ? layer.dataset.blend : "normal",
    alphaLock: layer.dataset.alphaLock === "yes",
  };
}
function setLayerLook(layer, look) {
  look = look || {};
  const opacity = Math.max(0, Math.min(100, Math.round(Number(look.opacity === undefined ? 100 : look.opacity)) || 0));
  const blend = blendModes.includes(look.blend) ? look.blend : "normal";
  layer.dataset.opacity = opacity === 100 ? "" : String(opacity);
  layer.dataset.blend = blend === "normal" ? "" : blend;
  layer.dataset.alphaLock = look.alphaLock ? "yes" : "";
  layer.style.opacity = opacity === 100 ? "" : String(opacity / 100);
  layer.style.mixBlendMode = blend === "normal" ? "" : blend;
}
// Draw a layer (or a picture of it) with its look onto a picture
function drawLayerWithLook(p, source, layer, ...where) {
  const look = layerLook(layer);
  p.save();
  p.globalAlpha *= look.opacity / 100;
  p.globalCompositeOperation = look.blend === "normal" ? "source-over" : look.blend;
  p.drawImage(source, ...(where.length ? where : [0, 0]));
  p.restore();
}

// The settings box under the Layers list (for the layer you're drawing on)
function showLayerSettings() {
  const box = document.getElementById("layerSettings");
  if (!box || !canvas || !canvas.classList || !canvas.classList.contains("drawLayer")) return;
  const look = layerLook(canvas);
  document.getElementById("layerOpacity").value = look.opacity;
  document.getElementById("layerOpacityShow").textContent = look.opacity + "%";
  document.getElementById("layerBlend").value = look.blend;
  document.getElementById("layerAlphaLock").checked = look.alphaLock;
  document.getElementById("mergeDownButton").disabled = !layerBelow(canvas);
}
function changeLayerLook(change, done) {
  const layer = canvas;
  if (!layer || !layer.classList.contains("drawLayer")) return;
  setLayerLook(layer, Object.assign(layerLook(layer), change));
  showLayerSettings();
  if (done) {
    saveState(); // for Undo (and friends drawing with you)
    showLayers();
  }
}
document.getElementById("layerOpacity").addEventListener("input", function () {
  changeLayerLook({ opacity: Number(this.value) }, false);
});
document.getElementById("layerOpacity").addEventListener("change", function () {
  changeLayerLook({ opacity: Number(this.value) }, true);
});
document.getElementById("layerBlend").addEventListener("change", function () {
  changeLayerLook({ blend: this.value }, true);
});
document.getElementById("layerAlphaLock").addEventListener("change", function () {
  changeLayerLook({ alphaLock: this.checked }, true);
});

// The drawing layer just under this one (or null)
function layerBelow(layer) {
  const layers = drawLayers();
  const i = layers.indexOf(layer);
  return i > 0 ? layers[i - 1] : null;
}
// Duplicate: a copy of the layer you're drawing on, just above it
function duplicateDrawingLayer() {
  const from = canvas;
  if (!from || !from.classList.contains("drawLayer")) return;
  const copy = makeLayerCanvas(null, (from.dataset.name + " copy").slice(0, 30), from.width, from.height);
  copy.getContext("2d").drawImage(from, 0, 0);
  setLayerLook(copy, layerLook(from));
  setLayerHidden(copy, from.dataset.hidden === "yes");
  from.after(copy);
  setActiveLayer(copy);
  saveState();
  showLayers();
}
// Merge down: put this layer (with its opacity and blend) onto the one
// under it, then remove it
function mergeLayerDown() {
  const top = canvas;
  const under = top && layerBelow(top);
  if (!under) return;
  if (top.dataset.hidden !== "yes") drawLayerWithLook(under.getContext("2d"), top, top);
  layerChanged(under);
  top.remove();
  layerPictures.delete(top.dataset.id);
  setActiveLayer(under);
  saveState();
  showLayers();
}

// A small picture of a layer, for the Layers list
function layerThumbnail(layer) {
  const thumb = document.createElement("canvas");
  const h = 22;
  const w = Math.max(14, Math.min(40, Math.round((h * layer.width) / Math.max(1, layer.height))));
  thumb.width = w * 2;
  thumb.height = h * 2;
  thumb.className = "layerThumb";
  thumb.style.width = w + "px";
  thumb.style.height = h + "px";
  try {
    thumb.getContext("2d").drawImage(layer, 0, 0, thumb.width, thumb.height);
  } catch (problem) {
    // (a picture that isn't ready yet: the thumbnail stays empty)
  }
  return thumb;
}

// Back to one empty drawing layer (a new drawing, or Clear)
function resetLayers() {
  const w = canvas.width;
  const h = canvas.height;
  for (const layer of drawLayers()) layer.remove();
  layerCount = 1;
  const first = makeLayerCanvas("L1", "Layer 1", w, h);
  stage.insertBefore(first, stage.firstChild); // at the very back
  layerPictures.clear();
  setActiveLayer(first);
  forgetFrames(); // (not an animation any more)
}

// ＋ New layer: an empty drawing layer just above the one you're on
function addDrawingLayer() {
  const layer = makeLayerCanvas(null, null, canvas.width, canvas.height);
  canvas.after(layer);
  setActiveLayer(layer);
  if (tool !== "eraser") setTool("brush");
  saveState();
}
async function deleteDrawingLayer(layer) {
  if (drawLayers().length <= 1) return; // there's always at least one
  const sure = await askYesNo('Delete "' + layer.dataset.name + '"?', {
    words: "Everything drawn on it goes too. (You can Undo it.)",
    yes: "Delete",
    danger: true,
  });
  const layers = drawLayers(); // (look again: things may have changed while asking)
  if (!sure || layers.length <= 1 || !layer.isConnected) return;
  const index = layers.indexOf(layer);
  layer.remove();
  layerPictures.delete(layer.dataset.id);
  if (layer === canvas) setActiveLayer(drawLayers()[Math.max(0, index - 1)]);
  saveState();
  showLayers();
}
async function renameDrawingLayer(layer) {
  const name = await askText("Rename layer", { value: layer.dataset.name, most: 30, yes: "Rename" });
  if (!name || !layer.isConnected) return;
  layer.dataset.name = name.slice(0, 30);
  saveState();
  showLayers();
}
function toggleLayerHidden(layer) {
  setLayerHidden(layer, layer.dataset.hidden !== "yes");
  saveState();
  showLayers();
}
// Move anything in the stack (a layer or an item) forward or back
function moveInStack(el, steps) {
  const stack = stackItems();
  const from = stack.indexOf(el);
  const to = Math.max(0, Math.min(stack.length - 1, from + steps));
  if (from < 0 || to === from) return;
  stack.splice(from, 1);
  stack.splice(to, 0, el);
  putInOrder(
    stack.map(function (x) {
      return x.dataset.id;
    }),
  );
  saveState(); // for Undo (and friends drawing with you)
  showLayers();
  showLayer();
}

// What an item is called in the Layers list
function stackLabel(el) {
  if (el.classList.contains("drawLayer")) return el.dataset.name;
  if (el.classList.contains("imageItem"))
    return el.dataset.imageKind === "sticker" ? "Sticker" : "Photo";
  if (el.classList.contains("shapeItem")) {
    const shape = el.dataset.shape || "shape";
    return shape.charAt(0).toUpperCase() + shape.slice(1);
  }
  const words = (el.querySelector(".textInside") || el).textContent.trim();
  return words.length > 14 ? words.slice(0, 14) + "…" : words || "Text";
}
// Its icon in the Layers list
function stackIcon(el) {
  if (el.classList.contains("drawLayer")) return "pen-line";
  if (el.classList.contains("imageItem")) return el.dataset.imageKind === "sticker" ? "sticker" : "image";
  if (el.classList.contains("shapeItem")) return "shapes";
  return "type";
}

// The Layers list: front first (top of the list = in front)
function showLayers() {
  const list = document.getElementById("layerList");
  if (!list) return;
  list.innerHTML = "";
  const stack = stackItems().reverse();
  for (const el of stack) {
    const isLayer = el.classList.contains("drawLayer");
    const row = document.createElement("div");
    const picked = isLayer ? el === canvas : selectedSet.has(el);
    row.style.cssText =
      "display: flex; align-items: center; gap: 2px; padding: 2px 4px; margin: 1px 0; border-radius: 6px; cursor: pointer; font-size: 12px;" +
      (picked ? "background: var(--sr-soft); color: var(--sr-deep); font-weight: bold;" : "") +
      (isLayer && el.dataset.hidden === "yes" ? "opacity: 0.5;" : "");
    row.title = (isLayer ? "Draw on this layer" : "Select it (Shift+click: add to the selection)") + ". Drag to move it in front or behind";
    row.dataset.id = el.dataset.id;
    row.style.touchAction = "none"; // so dragging on a tablet moves the row, not the page
    startRowDrag(row, el);
    const name = document.createElement("span");
    setIconLabel(name, isLayer ? null : stackIcon(el), stackLabel(el)); // (the name is text, never HTML)
    if (isLayer) row.appendChild(layerThumbnail(el));
    name.style.cssText = "flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap";
    row.appendChild(name);
    // Locked / grouped: shown after the name (so a long name can't hide them)
    for (const [on, iconName, words] of [
      [el.dataset.locked === "yes", "lock", "Locked"],
      [el.dataset.group, "group", "Grouped"],
      [isLayer && el.dataset.alphaLock === "yes", "lock-keyhole", "Alpha lock"],
    ])
      if (on) {
        const mark = iconElement(iconName);
        mark.setAttribute("aria-label", words);
        mark.style.cssText = "color: var(--sr-muted); margin: 0 2px";
        row.appendChild(mark);
      }
    function tiny(iconName, title, action) {
      const b = document.createElement("button");
      setIconLabel(b, iconName);
      b.title = title;
      b.style.cssText = "padding: 0 3px; font-size: 11px; border: none; background: none";
      b.addEventListener("click", function (event) {
        event.stopPropagation();
        action();
      });
      row.appendChild(b);
    }
    tiny("arrow-up", "Forward (in front of the next one)", function () {
      moveInStack(el, 1);
    });
    tiny("arrow-down", "Backward", function () {
      moveInStack(el, -1);
    });
    if (isLayer) {
      tiny(el.dataset.hidden === "yes" ? "eye-off" : "eye", "Hide or show", function () {
        toggleLayerHidden(el);
      });
      tiny("pencil", "Rename", function () {
        renameDrawingLayer(el);
      });
      if (drawLayers().length > 1)
        tiny("trash-2", "Delete this layer", function () {
          deleteDrawingLayer(el);
        });
    }
    row.addEventListener("click", function (event) {
      if (justDraggedRow) return; // the end of a drag isn't a click
      if (!isLayer && (event.shiftKey || event.ctrlKey || event.metaKey)) {
        if (tool !== "cursor") setTool("cursor");
        toggleInSelection(el);
      } else if (isLayer) {
        setActiveLayer(el);
        if (tool === "cursor") setTool("brush");
      } else {
        if (tool !== "cursor") setTool("cursor");
        selectItem(el);
      }
      showLayers();
    });
    list.appendChild(row);
  }
  showLayerSettings();
}

// ----- Dragging rows in the Layers list -----
// Drag a row up (in front) or down (behind). If it's one of several
// selected items, they all move together and keep their order.
let justDraggedRow = false;
function startRowDrag(row, el) {
  row.addEventListener("pointerdown", function (event) {
    if (event.button !== 0 || event.target.closest("button")) return;
    const list = row.parentElement;
    const startY = event.clientY;
    let dragging = false;
    let line = null;
    let drop = null; // { el, before }
    function onMove(e) {
      if (!dragging) {
        if (Math.abs(e.clientY - startY) < 6) return;
        dragging = true;
        row.style.opacity = "0.5";
        line = document.createElement("div");
        line.className = "layerDropLine";
        line.style.cssText =
          "height: 3px; margin: -1.5px 4px; border-radius: 2px; background: var(--sr-deep, #e06b2d); pointer-events: none; position: relative; z-index: 1";
      }
      // Which row is the pointer over, and its top or bottom half?
      const rows = Array.from(list.children).filter(function (r) {
        return r !== line;
      });
      let target = rows[rows.length - 1];
      let before = false;
      for (const r of rows) {
        const box = r.getBoundingClientRect();
        if (e.clientY < box.top + box.height / 2) {
          target = r;
          before = true;
          break;
        }
      }
      if (!target) return;
      drop = { id: target.dataset.id, before };
      if (before) list.insertBefore(line, target);
      else list.appendChild(line);
      // Scroll the list when dragging near its top or bottom
      const box = list.getBoundingClientRect();
      if (e.clientY < box.top + 16) list.scrollTop -= 8;
      else if (e.clientY > box.bottom - 16) list.scrollTop += 8;
    }
    function onUp() {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!dragging) return;
      justDraggedRow = true;
      setTimeout(function () {
        justDraggedRow = false;
      }, 0);
      if (line) line.remove();
      row.style.opacity = "";
      if (drop) dropRows(el, drop.id, drop.before);
      else showLayers();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
}
// Put the dragged thing (or the whole selection) just above (before) or
// below the row with this id in the Layers list
function dropRows(el, targetId, before) {
  const moving =
    !el.classList.contains("drawLayer") && selectedSet.has(el) && selectedSet.size > 1
      ? selectedItems()
      : [el];
  const list = stackItems().reverse(); // the list's order: front first
  const target = list.find(function (x) {
    return x.dataset.id === targetId;
  });
  if (!target) return showLayers();
  const rest = list.filter(function (x) {
    return !moving.includes(x);
  });
  // Dropped on itself: put it next to the nearest row that isn't moving
  let at;
  if (!moving.includes(target)) at = rest.indexOf(target) + (before ? 0 : 1);
  else {
    const i = list.indexOf(target);
    const above = list.slice(0, i).filter((x) => !moving.includes(x)).length;
    at = above;
  }
  const inList = moving.slice().reverse(); // front first, like the list
  rest.splice(at, 0, ...inList);
  const order = rest.reverse().map(function (x) {
    return x.dataset.id;
  });
  const old = stackItems().map(function (x) {
    return x.dataset.id;
  });
  if (order.join() === old.join()) return showLayers(); // nothing moved
  putInOrder(order);
  saveState(); // for Undo (and friends drawing with you)
  showLayers();
  showLayer();
}

// Move the selected item forward (steps > 0) or back (steps < 0).
// Infinity = all the way to the front, -Infinity = all the way back
function moveLayer(steps) {
  if (selectedItem === null) return;
  moveInStack(selectedItem, steps);
}
// ▲ Forward / ▼ Backward: by the number in the box
function moveLayerBy(direction) {
  const steps = Math.max(1, Math.round(Number(document.getElementById("layerSteps").value) || 1));
  moveLayer(direction * steps);
}
function showLayer() {
  if (selectedItem === null) return;
  const items = itemsInOrder();
  document.getElementById("layerInfo").textContent =
    "Layer " + (items.indexOf(selectedItem) + 1) + " of " + items.length + " (1 = at the back, drawing layers count too)";
}

function updatePropertiesPanel() {
  showItemOpacity(); // (paper.js)
  // Delete says how many (several picked: Shift+click or Pick several)
  const howMany = selectedSet.size;
  setIconLabel(document.getElementById("deleteButton"), "trash-2", howMany > 1 ? "Delete " + howMany : "Delete");
  const isText =
    selectedItem !== null && selectedItem.classList.contains("textItem");
  const isShape =
    selectedItem !== null && selectedItem.classList.contains("shapeItem");
  const isImage =
    selectedItem !== null && selectedItem.classList.contains("imageItem");
  const anything = selectedItem !== null;
  // Photos and stickers have their own colours, so they get Size,
  // Rotation and Filters, but no Colour, Thickness, Outline or Fill
  const coloured = isText || isShape;
  document.getElementById("propsNothing").style.display = anything
    ? "none"
    : "block";
  document.getElementById("propsColour").style.display = coloured
    ? "block"
    : "none";
  document.getElementById("propsFont").style.display = isText
    ? "block"
    : "none";
  document.getElementById("propsThickness").style.display = coloured
    ? "block"
    : "none";
  document.getElementById("propsSize").style.display = anything
    ? "block"
    : "none";
  document.getElementById("sizeShape").style.display =
    isShape || isImage ? "block" : "none";
  document.getElementById("sizeText").style.display = isText
    ? "block"
    : "none";
  document.getElementById("propsRotation").style.display = anything
    ? "block"
    : "none";
  document.getElementById("propsLayer").style.display = anything
    ? "block"
    : "none";
  document.getElementById("propsEdit").style.display = anything ? "block" : "none";
  document.getElementById("multiInfo").textContent =
    selectedSet.size > 1 ? selectedSet.size + " items selected (Shift+click to add or remove)" : "";
  document.getElementById("propsTextStyle").style.display = isText ? "block" : "none";
  document.getElementById("propsTextFx").style.display = isText ? "block" : "none";
  if (isText) showTextEffects();
  if (anything) {
    const items = selectedItems();
    const grouped = items.some(function (item) {
      return item.dataset.group;
    });
    document.getElementById("groupButton").style.display =
      items.length >= 2 && !items.every((i) => i.dataset.group && i.dataset.group === items[0].dataset.group)
        ? ""
        : "none";
    document.getElementById("ungroupButton").style.display = grouped ? "" : "none";
    const allLocked = items.length > 0 && items.every(isLocked);
    setIconLabel(document.getElementById("lockButton"), allLocked ? "lock-open" : "lock", allLocked ? "Unlock" : "Lock");
  }
  if (isText) showTextStyleButtons();
  showLayer();
  showLayers(); // highlight it in the Layers list
  document.getElementById("propsSides").style.display =
    isShape && selectedItem.dataset.shape === "polygon"
      ? "block"
      : "none";
  document.getElementById("propsFilters").style.display = isImage
    ? "block"
    : "none";

  // Outline and Fill. Lines have no inside, and their outline IS the
  // line, so they get neither Fill nor the Show outline tick box
  const isLine = isShape && isLineShape(selectedItem);
  document.getElementById("propsBoxOutline").style.display = isText
    ? "block"
    : "none";
  document.getElementById("propsFill").style.display =
    coloured && !isLine ? "block" : "none";
  document.getElementById("shapeOutlineLabel").style.display =
    isShape && !isLine ? "block" : "none";

  // For text, Colour and Thickness are for the letters.
  // For shapes and lines, they're for the outline
  document.getElementById("colourHeading").textContent = isText
    ? "Text colour"
    : isLine
      ? "Line colour"
      : "Outline colour";
  document.getElementById("thicknessHeading").textContent = isText
    ? "Text thickness"
    : isLine
      ? "Line thickness"
      : "Outline thickness";

  showItemNumbers(); // fill in the selected item's own numbers
  if (coloured) showItemLook(); // and its outline and fill
  if (isImage) showItemFilters(); // or its filters
}

// Delete key: delete the selected text box or shape.
// (Not while you're typing in it. Then Delete just deletes letters.)
document.addEventListener("keydown", function (event) {
  if (event.key !== "Delete" && event.key !== "Backspace") return;
  if (currentScreen !== "editor") return; // not on the home page
  if (selectedItem === null) return;
  // Typing in a text box (or any other box)? Let the key work normally
  const active = document.activeElement;
  if (active.isContentEditable || active.tagName === "INPUT") return;

  event.preventDefault(); // stop Backspace doing anything else
  deleteSelected();
});

// Delete key or 🗑 Delete button: delete the selected item
function deleteSelected() {
  // Part of the drawing picked with Select (select.js): rub it out
  if (typeof floating !== "undefined" && floating) {
    deleteSelection();
    return;
  }
  if (selectedItem === null && selectedSet.size === 0) return;
  const locked = selectedItems().filter(isLocked).length;
  for (const item of selectedItems()) if (!isLocked(item)) item.remove();
  if (selectedItem && !isLocked(selectedItem)) selectedItem.remove();
  selectItem(null);
  if (locked > 0)
    document.getElementById("homeHint").textContent =
      "Locked items weren't deleted. Unlock them first (Unlock, in Properties).";
  saveState(); // remember it for Undo
}
