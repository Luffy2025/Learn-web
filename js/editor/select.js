// Select: draw a loop round part of the drawing, then move, resize, turn,
// flip, copy or delete just that part

// ===== Select tool (L) =====
// 1. Draw a loop round part of the layer you're drawing on.
// 2. That part lifts off the layer: drag it, pull a corner to make it bigger
//    or smaller, or the round handle to turn it.
// 3. Done (or Enter, or click outside it, or pick another tool) puts it
//    down. Cancel (or Esc) puts it back where it was.
// All of it is one Undo step.

const lasso = { points: [], pointer: null }; // the loop being drawn
let floating = null; // the lifted part: { piece, layer, before, x, y, w, h, angle, flip }

// The loop, as a dashed line while you draw it
const lassoLine = document.createElementNS("http://www.w3.org/2000/svg", "svg");
lassoLine.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; z-index: 7; overflow: visible";
function showLasso() {
  if (lasso.points.length < 2) {
    lassoLine.remove();
    return;
  }
  lassoLine.setAttribute("width", canvas.width);
  lassoLine.setAttribute("height", canvas.height);
  const d = "M" + lasso.points.map((p) => p.x.toFixed(1) + " " + p.y.toFixed(1)).join(" L") + " Z";
  lassoLine.innerHTML =
    '<path d="' + d + '" fill="rgba(120,96,216,0.08)" stroke="white" stroke-width="' + 2.5 / zoom + '"/>' +
    '<path d="' + d + '" fill="none" stroke="#7860d8" stroke-width="' + 1.5 / zoom + '" stroke-dasharray="' + 5 / zoom + '"/>';
  stage.appendChild(lassoLine);
}

// ----- Drawing the loop -----
function selectPointerDown(event) {
  event.preventDefault();
  if (floating) finishSelection(); // (a press outside the lifted part puts it down)
  if (canvas.dataset.hidden === "yes") {
    document.getElementById("homeHint").textContent =
      "The layer you're drawing on is hidden. Press the eye button next to it in Layers to show it.";
    return;
  }
  lasso.points = [canvasPoint(event)];
  lasso.pointer = event.pointerId;
}
stage.addEventListener("pointermove", function (event) {
  if (lasso.pointer !== event.pointerId || tool !== "select") return;
  const spot = canvasPoint(event);
  const last = lasso.points[lasso.points.length - 1];
  if (Math.hypot(spot.x - last.x, spot.y - last.y) < 2 / zoom) return;
  lasso.points.push(spot);
  showLasso();
});
document.addEventListener("pointerup", function (event) {
  if (lasso.pointer !== event.pointerId) return;
  lasso.pointer = null;
  const points = lasso.points;
  lasso.points = [];
  showLasso();
  if (points.length >= 3) liftSelection(points);
});

// ----- Lifting the part inside the loop off the layer -----
function loopPath(p, points) {
  p.beginPath();
  p.moveTo(points[0].x, points[0].y);
  for (const pt of points.slice(1)) p.lineTo(pt.x, pt.y);
  p.closePath();
}
function liftSelection(points) {
  const layer = canvas;
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const left = Math.max(0, Math.floor(Math.min(...xs)));
  const top = Math.max(0, Math.floor(Math.min(...ys)));
  const right = Math.min(layer.width, Math.ceil(Math.max(...xs)));
  const bottom = Math.min(layer.height, Math.ceil(Math.max(...ys)));
  const w = right - left;
  const h = bottom - top;
  if (w < 3 || h < 3) return; // (just a click)
  // The part inside the loop, on its own little sheet
  const piece = document.createElement("canvas");
  piece.width = w;
  piece.height = h;
  const pp = piece.getContext("2d");
  pp.translate(-left, -top);
  loopPath(pp, points);
  pp.clip();
  pp.drawImage(layer, 0, 0);
  // Anything there?
  const dots = pp.getImageData(0, 0, w, h).data; // (reading pixels ignores the translate)
  let any = false;
  for (let i = 3; i < dots.length; i += 4) if (dots[i] > 8) { any = true; break; }
  if (!any) {
    document.getElementById("homeHint").textContent = "There's nothing drawn inside that loop (on the layer you're drawing on).";
    return;
  }
  // A copy of the whole layer, for Cancel
  const before = document.createElement("canvas");
  before.width = layer.width;
  before.height = layer.height;
  before.getContext("2d").drawImage(layer, 0, 0);
  // Cut it out of the layer
  const lp = layer.getContext("2d");
  lp.save();
  lp.globalCompositeOperation = "destination-out";
  loopPath(lp, points);
  lp.fill();
  lp.restore();
  floating = { piece, layer, before, x: left, y: top, w, h, angle: 0, flip: false };
  document.getElementById("homeHint").textContent = "";
  showFloating();
}

// ----- The lifted part on the screen, with its handles -----
const floatBox = document.createElement("div");
floatBox.className = "floatSel";
floatBox.style.cssText = "position: absolute; z-index: 7; touch-action: none; cursor: move";
const floatBar = document.createElement("div");
floatBar.style.cssText =
  "position: absolute; left: 12px; top: 12px; z-index: 30; display: none; align-items: center; gap: 6px; flex-wrap: wrap; " +
  "padding: 6px 10px; background: white; border: 1px solid var(--sr-line); border-radius: 10px; box-shadow: var(--sr-shadow); font-size: 13px";
document.getElementById("canvasBox").appendChild(floatBar);
function barButton(iconName, words, title, action) {
  const b = document.createElement("button");
  setIconLabel(b, iconName, words);
  b.title = title;
  b.addEventListener("click", action);
  floatBar.appendChild(b);
}
barButton("flip-horizontal", "Flip", "Flip it left to right", function () {
  floating.flip = !floating.flip;
  showFloating();
});
barButton("copy", "Stamp a copy", "Leave a copy here, and keep moving this one", stampSelection);
barButton("trash-2", "Delete", "Delete what's selected (Delete)", deleteSelection);
barButton("x", "Cancel", "Put it back where it was (Esc)", cancelSelection);
barButton("check", "Done", "Put it down here (Enter)", finishSelection);

function showFloating() {
  // The Delete button at the top works on it too (layers.js)
  document.getElementById("deleteButton").disabled = !floating && selectedItem === null;
  if (!floating) {
    floatBox.remove();
    floatBar.style.display = "none";
    return;
  }
  const f = floating;
  floatBar.style.display = "flex";
  floatBox.style.left = f.x + "px";
  floatBox.style.top = f.y + "px";
  floatBox.style.width = f.w + "px";
  floatBox.style.height = f.h + "px";
  floatBox.style.transform = "rotate(" + f.angle + "deg)" + (f.flip ? " scaleX(-1)" : "");
  floatBox.style.outline = 1.5 / zoom + "px dashed #7860d8";
  floatBox.style.boxShadow = "0 0 0 " + 1.5 / zoom + "px white";
  if (!floatBox.firstChild) {
    f.piece.style.cssText = "width: 100%; height: 100%; display: block; pointer-events: none";
    floatBox.appendChild(f.piece);
    // Corner handles (resize) and the round handle (turn)
    for (const corner of ["nw", "ne", "sw", "se", "turn"]) {
      const h = document.createElement("div");
      h.className = "floatHandle";
      h.dataset.corner = corner;
      floatBox.appendChild(h);
    }
  } else if (floatBox.firstChild !== f.piece) {
    f.piece.style.cssText = "width: 100%; height: 100%; display: block; pointer-events: none";
    floatBox.replaceChild(f.piece, floatBox.firstChild);
  }
  const size = 10 / zoom;
  for (const h of floatBox.querySelectorAll(".floatHandle")) {
    const c = h.dataset.corner;
    const round = c === "turn";
    h.style.cssText =
      "position: absolute; width: " + size + "px; height: " + size + "px; background: white; border: " + 1.5 / zoom + "px solid #7860d8; box-sizing: border-box; " +
      (round ? "border-radius: 50%; cursor: grab; left: calc(50% - " + size / 2 + "px); top: " + -size * 3 + "px" :
        "cursor: " + (c === "nw" || c === "se" ? "nwse" : "nesw") + "-resize; " +
        (c.includes("n") ? "top: " : "bottom: ") + -size / 2 + "px; " + (c.includes("w") ? "left: " : "right: ") + -size / 2 + "px");
  }
  stage.appendChild(floatBox);
}

// Dragging it, its corners, or the turn handle
floatBox.addEventListener("pointerdown", function (event) {
  if (!floating) return;
  event.preventDefault();
  event.stopPropagation(); // (not a new loop)
  floatBox.setPointerCapture(event.pointerId);
  const f = floating;
  const which = event.target.dataset.corner || "move";
  const start = canvasPoint(event);
  const startState = { x: f.x, y: f.y, w: f.w, h: f.h, angle: f.angle };
  const middle = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
  const startReach = Math.hypot(start.x - middle.x, start.y - middle.y) || 1;
  const startTurn = Math.atan2(start.y - middle.y, start.x - middle.x);
  function onMove(e) {
    const spot = canvasPoint(e);
    if (which === "move") {
      f.x = startState.x + spot.x - start.x;
      f.y = startState.y + spot.y - start.y;
    } else if (which === "turn") {
      let angle = startState.angle + ((Math.atan2(spot.y - middle.y, spot.x - middle.x) - startTurn) * 180) / Math.PI;
      if (e.shiftKey) angle = Math.round(angle / 15) * 15; // Shift: steps of 15°
      f.angle = angle;
    } else {
      // Corners: bigger or smaller round the middle, keeping its shape
      const scale = Math.max(0.05, Math.hypot(spot.x - middle.x, spot.y - middle.y) / startReach);
      f.w = Math.max(4, startState.w * scale);
      f.h = Math.max(4, startState.h * scale);
      f.x = middle.x - f.w / 2;
      f.y = middle.y - f.h / 2;
    }
    showFloating();
  }
  function onUp() {
    floatBox.removeEventListener("pointermove", onMove);
    floatBox.removeEventListener("pointerup", onUp);
  }
  floatBox.addEventListener("pointermove", onMove);
  floatBox.addEventListener("pointerup", onUp);
});

// ----- Putting it down -----
function drawFloatingOn(layer) {
  const f = floating;
  const p = layer.getContext("2d");
  p.save();
  p.translate(f.x + f.w / 2, f.y + f.h / 2);
  p.rotate((f.angle * Math.PI) / 180);
  if (f.flip) p.scale(-1, 1);
  p.imageSmoothingQuality = "high";
  p.drawImage(f.piece, -f.w / 2, -f.h / 2, f.w, f.h);
  p.restore();
}
// Done: put it down where it is (one Undo step for the whole move)
function finishSelection() {
  if (!floating) return;
  const layer = floating.layer;
  drawFloatingOn(layer);
  floating = null;
  showFloating();
  layerChanged(layer);
  saveState();
}
// Stamp a copy: leave a copy here, and keep moving the lifted part
function stampSelection() {
  if (!floating) return;
  drawFloatingOn(floating.layer);
  layerChanged(floating.layer);
  // (nudge the one you're holding a little, so you can see there are two)
  floating.x += 12;
  floating.y += 12;
  showFloating();
}
// Delete: it's already cut out of the layer, so just let it go
function deleteSelection() {
  if (!floating) return;
  const layer = floating.layer;
  floating = null;
  showFloating();
  layerChanged(layer);
  saveState();
}
// Cancel: put the layer back exactly as it was
function cancelSelection() {
  if (!floating) return;
  const { layer, before } = floating;
  const p = layer.getContext("2d");
  p.save();
  p.globalCompositeOperation = "source-over";
  p.clearRect(0, 0, layer.width, layer.height);
  p.drawImage(before, 0, 0);
  p.restore();
  floating = null;
  showFloating();
  layerChanged(layer);
}
// Another drawing opened: forget it (its layer has gone)
function dropSelection() {
  floating = null;
  lasso.points = [];
  lasso.pointer = null;
  showLasso();
  showFloating();
}

// Keys: Enter = Done, Esc = Cancel, Delete = delete, arrows = nudge
document.addEventListener("keydown", function (event) {
  if (!floating || anyDialogOpen()) return;
  const active = document.activeElement;
  if (active && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName))) return;
  const step = event.shiftKey ? 10 : 1;
  if (event.key === "Enter") finishSelection();
  else if (event.key === "Escape") cancelSelection();
  else if (event.key === "Delete" || event.key === "Backspace") deleteSelection();
  else if (event.key === "ArrowLeft") floating.x -= step;
  else if (event.key === "ArrowRight") floating.x += step;
  else if (event.key === "ArrowUp") floating.y -= step;
  else if (event.key === "ArrowDown") floating.y += step;
  else return;
  event.preventDefault();
  event.stopImmediatePropagation(); // (not the item shortcuts as well)
  showFloating();
});
