// The Curve tool: click points and the line bends smoothly through them

// ===== Curve tool =====
// Like Photoshop's Curvature Pen:
//   click            add a point (the curve bends smoothly through every point)
//   drag a point     move it (the curve changes shape)
//   click the first  close the shape
//   double-click, Enter or Finish   draw it
//   Esc or Cancel    throw it away;  Backspace  take the last point away
// While you work, a preview shows the curve (and where the next click
// would take it). Finishing draws it with your brush, colour and size.

const curve = {
  points: [], // the points you clicked, in drawing pixels
  hover: null, // where the mouse is (for the preview), or null
  dragging: -1, // the point being dragged (-1 = none)
  moved: false, // did that drag really move it?
};

// ----- The curve itself -----
// The smooth line through the points, as lots of little steps.
// closed = joined back to the first point
function curveLine(points, closed) {
  if (points.length < 2) return points.slice();
  if (!closed) return smoothThrough(points); // (from perfect.js)
  const n = points.length;
  const out = [];
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const steps = Math.max(4, Math.round(distance(p1, p2) / 3));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(points[0]);
  return out;
}

// ----- The preview (a see-through layer over the drawing) -----
const curvePreview = document.createElementNS("http://www.w3.org/2000/svg", "svg");
curvePreview.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; z-index: 6; overflow: visible";
// The little bar with Finish / Cancel (so it works with fingers too)
const curveBar = document.createElement("div");
curveBar.style.cssText =
  "position: absolute; left: 12px; top: 12px; z-index: 30; display: none; align-items: center; gap: 8px; " +
  "padding: 6px 10px; background: white; border: 1px solid var(--sr-line); border-radius: 10px; box-shadow: var(--sr-shadow); font-size: 13px";
document.getElementById("canvasBox").appendChild(curveBar);

function showCurve() {
  if (tool !== "curve") {
    curvePreview.remove();
    curveBar.style.display = "none";
    return;
  }
  // The bar: what to do next
  curveBar.style.display = "flex";
  curveBar.textContent = "";
  const words = document.createElement("span");
  words.textContent =
    curve.points.length === 0
      ? "Curve: click to add points. The line bends smoothly through them."
      : curve.points.length < 3
        ? "Keep clicking. Drag a point to move it. Double-click or Enter to finish."
        : "Click the first point to close it, or double-click / Enter to finish.";
  curveBar.appendChild(words);
  if (curve.points.length >= 2) {
    const finish = document.createElement("button");
    setIconLabel(finish, "check", "Finish");
    finish.addEventListener("click", () => finishCurve(false));
    curveBar.appendChild(finish);
  }
  if (curve.points.length >= 1) {
    const cancel = document.createElement("button");
    setIconLabel(cancel, "x", "Cancel");
    cancel.addEventListener("click", cancelCurve);
    curveBar.appendChild(cancel);
  }
  // The preview: the curve so far, plus where the next click would go
  curvePreview.setAttribute("width", canvas.width);
  curvePreview.setAttribute("height", canvas.height);
  curvePreview.innerHTML = "";
  stage.appendChild(curvePreview);
  const NS = "http://www.w3.org/2000/svg";
  const pts = curve.points.slice();
  const withHover = curve.hover && curve.dragging < 0 && pts.length > 0 ? pts.concat([curve.hover]) : pts;
  if (withHover.length >= 2) {
    const line = document.createElementNS(NS, "polyline");
    line.setAttribute("points", curveLine(withHover, false).map((p) => p.x + "," + p.y).join(" "));
    line.setAttribute("fill", "none");
    line.setAttribute("stroke", document.getElementById("brushColour").value);
    line.setAttribute("stroke-width", Number(document.getElementById("brushSize").value));
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("stroke-linejoin", "round");
    line.setAttribute("opacity", "0.6");
    curvePreview.appendChild(line);
    // A thin guide on top, so you can see it on any colour
    const guide = line.cloneNode();
    guide.setAttribute("stroke", "#7860d8");
    guide.setAttribute("stroke-width", 1.5 / zoom);
    guide.setAttribute("opacity", "1");
    curvePreview.appendChild(guide);
  }
  // The points: white dots with a purple ring (the same size at any zoom)
  pts.forEach(function (p, i) {
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("cx", p.x);
    dot.setAttribute("cy", p.y);
    dot.setAttribute("r", (i === 0 && pts.length >= 3 ? 7 : 5) / zoom);
    dot.setAttribute("fill", "white");
    dot.setAttribute("stroke", "#7860d8");
    dot.setAttribute("stroke-width", 2 / zoom);
    curvePreview.appendChild(dot);
  });
}

// Which point is under the mouse? (-1 = none)
function curvePointAt(spot) {
  const reach = 10 / zoom;
  for (let i = curve.points.length - 1; i >= 0; i--)
    if (distance(curve.points[i], spot) <= reach) return i;
  return -1;
}

// ----- Clicking, dragging -----
function curvePointerDown(event) {
  event.preventDefault();
  const spot = canvasPoint(event);
  const near = curvePointAt(spot);
  // The first point again (with 3 or more): close the shape and draw it
  if (near === 0 && curve.points.length >= 3) {
    finishCurve(true);
    return;
  }
  if (near >= 0) {
    curve.dragging = near; // drag this point
  } else {
    curve.points.push(spot);
    curve.dragging = curve.points.length - 1; // (you can drag a new point straight away)
  }
  curve.moved = false;
  showCurve();
}
stage.addEventListener("pointermove", function (event) {
  if (tool !== "curve") return;
  const spot = canvasPoint(event);
  if (curve.dragging >= 0 && event.buttons) {
    curve.points[curve.dragging] = spot;
    curve.moved = true;
  } else {
    curve.hover = spot;
  }
  showCurve();
});
document.addEventListener("pointerup", function () {
  if (curve.dragging >= 0) {
    curve.dragging = -1;
    showCurve();
  }
});
stage.addEventListener("pointerleave", function () {
  if (tool !== "curve") return;
  curve.hover = null;
  showCurve();
});
stage.addEventListener("dblclick", function (event) {
  if (tool !== "curve") return;
  event.preventDefault();
  finishCurve(false);
});
document.addEventListener("keydown", function (event) {
  if (tool !== "curve" || curve.points.length === 0 || anyDialogOpen()) return;
  const active = document.activeElement;
  if (active && (active.isContentEditable || active.tagName === "INPUT" || active.tagName === "TEXTAREA")) return;
  if (event.key === "Enter") finishCurve(false);
  else if (event.key === "Escape") cancelCurve();
  else if (event.key === "Backspace" || event.key === "Delete") {
    curve.points.pop();
    showCurve();
  } else return;
  event.preventDefault();
});

// ----- Finishing -----
function cancelCurve() {
  curve.points = [];
  curve.dragging = -1;
  showCurve();
}
// Draw the curve with the brush (closed = join it back to the start)
function finishCurve(closed) {
  // (a double-click adds the same point twice: only keep one)
  const pts = curve.points.filter((p, i, all) => i === 0 || distance(p, all[i - 1]) > 2);
  curve.points = [];
  curve.dragging = -1;
  showCurve();
  if (pts.length < 2) return;
  if (canvas.dataset.hidden === "yes") {
    document.getElementById("homeHint").textContent =
      "The layer you're drawing on is hidden. Press the eye button next to it in Layers to show it.";
    return;
  }
  const line = curveLine(pts, closed && pts.length >= 3);
  // Draw it just like a brush line (so every brush, opacity and mirror work)
  const picked = tool;
  tool = "brush";
  setPen();
  startGlass();
  const w = Number(document.getElementById("brushSize").value);
  paintDab(line[0].x, line[0].y, w);
  for (let i = 1; i < line.length; i++) paintSegment(line[i - 1].x, line[i - 1].y, line[i].x, line[i].y, w);
  const brush = brushes[brushType()];
  if (brush && brush.whole && glass) drawWhole(brush, true);
  endGlass(true);
  tool = picked;
  // Its ends can join on to new lines, like any line
  if (!closed) {
    lineEnds.push({ x: line[0].x, y: line[0].y });
    lineEnds.push({ x: line[line.length - 1].x, y: line[line.length - 1].y });
  }
  layerChanged(canvas);
  saveState(); // one Undo step
}
