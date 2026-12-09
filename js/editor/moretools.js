// More tools:
//   Lasso fill (K): draw round an area; let go and it's filled with the
//     colour (and opacity). Quick for big flat areas, shadows and skies.
//   Clone (C): copy one part of the drawing onto another, as you paint.
//     Alt+click (or "Pick where to copy from", then tap) to choose where
//     to copy from.
//   Lighten (O) and Darken (D): brush over what's drawn on the layer to
//     make it lighter or darker (highlights and shadows). Go over it again
//     for more. Opacity sets how strong.
// They all work on the layer you're drawing on (and respect alpha lock).

// ===== Lighten and Darken (they work like brushes: see brushType) =====
function toneDab(p, x, y, w, lighter) {
  const r = Math.max(2, w / 2);
  const glow = p.createRadialGradient(x, y, 0, x, y, r);
  const colour = lighter ? "255, 255, 255" : "0, 0, 0";
  glow.addColorStop(0, "rgba(" + colour + ", 0.16)");
  glow.addColorStop(1, "rgba(" + colour + ", 0)");
  p.save();
  p.globalCompositeOperation = "source-atop"; // (only on what's drawn)
  p.globalAlpha = brushOpacity();
  p.fillStyle = glow;
  p.beginPath();
  p.arc(x, y, r, 0, Math.PI * 2);
  p.fill();
  p.restore();
}
brushes.lighten = {
  segment: function (p, x0, y0, x1, y1, w) {
    everyFewPixels(x0, y0, x1, y1, Math.max(1, w / 5), (x, y) => toneDab(p, x, y, w, true));
  },
  dab: function (p, x, y, w) {
    toneDab(p, x, y, w, true);
  },
};
brushes.darken = {
  segment: function (p, x0, y0, x1, y1, w) {
    everyFewPixels(x0, y0, x1, y1, Math.max(1, w / 5), (x, y) => toneDab(p, x, y, w, false));
  },
  dab: function (p, x, y, w) {
    toneDab(p, x, y, w, false);
  },
};

// ===== Clone =====
let cloneSource = null; // { x, y } where to copy from (drawing pixels)
let cloneOffset = null; // from where you paint to where it copies from
let clonePicking = false; // "Pick where to copy from" pressed: the next tap picks
const cloneMark = document.createElement("div");
cloneMark.id = "cloneMark";
cloneMark.title = "Copying from here";

// The stage asks first: is this press choosing where to copy from?
function clonePickSource(event, spot) {
  if (!(event.altKey || clonePicking)) return false;
  cloneSource = { x: spot.x, y: spot.y };
  cloneOffset = null; // (the next line sets it)
  clonePicking = false;
  document.getElementById("clonePickButton").classList.remove("on");
  showCloneMark(cloneSource.x, cloneSource.y);
  document.getElementById("homeHint").textContent = "Now paint somewhere else: it copies from the + as you go.";
  return true;
}
function startClonePicking() {
  clonePicking = !clonePicking;
  document.getElementById("clonePickButton").classList.toggle("on", clonePicking);
  document.getElementById("homeHint").textContent = clonePicking ? "Tap where you want to copy from." : "";
}
function showCloneMark(x, y) {
  if (tool !== "clone" || !cloneSource) {
    cloneMark.remove();
    return;
  }
  cloneMark.style.left = x + "px";
  cloneMark.style.top = y + "px";
  if (cloneMark.parentNode !== stage) stage.appendChild(cloneMark);
}
function cloneDab(p, x, y, w) {
  if (!cloneSource) {
    document.getElementById("homeHint").textContent = "Alt+click (or press \"Pick where to copy from\") to choose where to copy from first.";
    return;
  }
  // The first line after picking: copy from the + to here. Later lines
  // keep the same distance (so you can carry on where you left off)
  if (!cloneOffset) cloneOffset = { x: cloneSource.x - x, y: cloneSource.y - y };
  // A copy of the layer from before this line (so it doesn't copy what
  // it's just painted)
  if (!stroke.cloneFrom) {
    stroke.cloneFrom = document.createElement("canvas");
    stroke.cloneFrom.width = p.canvas.width;
    stroke.cloneFrom.height = p.canvas.height;
    stroke.cloneFrom.getContext("2d").drawImage(p.canvas, 0, 0);
  }
  p.save();
  p.globalCompositeOperation = canvas.dataset.alphaLock === "yes" ? "source-atop" : "source-over";
  p.globalAlpha = brushOpacity();
  p.beginPath();
  p.arc(x, y, Math.max(1, w / 2), 0, Math.PI * 2);
  p.clip();
  p.drawImage(stroke.cloneFrom, -cloneOffset.x, -cloneOffset.y);
  p.restore();
  showCloneMark(x + cloneOffset.x, y + cloneOffset.y);
}
brushes.clone = {
  segment: function (p, x0, y0, x1, y1, w) {
    everyFewPixels(x0, y0, x1, y1, Math.max(1, w / 5), (x, y) => cloneDab(p, x, y, w));
  },
  dab: function (p, x, y, w) {
    stroke.cloneFrom = null; // (a new line: a fresh copy)
    cloneDab(p, x, y, w);
  },
};

// ===== Lasso fill =====
let lassoFill = null; // { points, sheet } while drawing round an area
function lassoFillDown(event) {
  if (canvas.dataset.hidden === "yes") {
    document.getElementById("homeHint").textContent =
      "The layer you're drawing on is hidden. Press the eye button next to it in Layers to show it.";
    return;
  }
  event.preventDefault();
  const sheet = document.createElement("canvas");
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  sheet.className = "lassoSheet";
  sheet.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; z-index: 5; width: " + canvas.width + "px; height: " + canvas.height + "px";
  stage.appendChild(sheet);
  const start = canvasPoint(event);
  lassoFill = { points: [[start.x, start.y]], sheet, pointer: event.pointerId };
  stage.setPointerCapture(event.pointerId);
  const move = function (e) {
    if (!lassoFill || e.pointerId !== lassoFill.pointer) return;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const one of list.length ? list : [e]) {
      const spot = canvasPoint(one);
      const last = lassoFill.points[lassoFill.points.length - 1];
      if (Math.hypot(spot.x - last[0], spot.y - last[1]) >= 2 / zoom) lassoFill.points.push([spot.x, spot.y]);
    }
    showLassoFill();
  };
  const up = function (e) {
    if (!lassoFill || e.pointerId !== lassoFill.pointer) return;
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", cancel);
    finishLassoFill(true);
  };
  const cancel = function () {
    stage.removeEventListener("pointermove", move);
    stage.removeEventListener("pointerup", up);
    stage.removeEventListener("pointercancel", cancel);
    finishLassoFill(false);
  };
  stage.addEventListener("pointermove", move);
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", cancel);
}
// The outline so far, with the area it'll fill shown faintly
function showLassoFill() {
  const { points, sheet } = lassoFill;
  const p = sheet.getContext("2d");
  p.clearRect(0, 0, sheet.width, sheet.height);
  if (points.length < 2) return;
  p.beginPath();
  p.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) p.lineTo(x, y);
  p.closePath();
  p.globalAlpha = 0.35 * brushOpacity();
  p.fillStyle = document.getElementById("brushColour").value;
  p.fill();
  p.globalAlpha = 1;
  p.setLineDash([6 / zoom, 4 / zoom]);
  p.lineWidth = 1.5 / zoom;
  p.strokeStyle = "#6046bd";
  p.stroke();
}
function finishLassoFill(keep) {
  if (!lassoFill) return;
  const { points, sheet } = lassoFill;
  sheet.remove();
  lassoFill = null;
  if (!keep || points.length < 3) return;
  // Too small to be an area (a click)? Nothing
  const xs = points.map((pt) => pt[0]);
  const ys = points.map((pt) => pt[1]);
  if (Math.max(...xs) - Math.min(...xs) < 3 && Math.max(...ys) - Math.min(...ys) < 3) return;
  const p = canvas.getContext("2d");
  p.save();
  p.globalCompositeOperation = canvas.dataset.alphaLock === "yes" ? "source-atop" : "source-over";
  p.globalAlpha = brushOpacity();
  p.fillStyle = document.getElementById("brushColour").value;
  p.beginPath();
  p.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) p.lineTo(x, y);
  p.closePath();
  p.fill();
  p.restore();
  rememberColour(); // (a recent colour)
  layerChanged(canvas);
  saveState();
}
