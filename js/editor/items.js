// Items on the canvas: text boxes, shapes, handles, rotating, dragging, snap guides, resizing

// ===== Inserting things (text boxes and shapes) =====
// What to put on the canvas when you next click it:
// null (nothing), "text", "rectangle", "circle", "triangle" or "line"
let placing = null;

// Text Box button
function startTextBox() {
  startPlacing("text");
}

// Text Box / shape buttons: get ready to put one on the canvas
function startPlacing(what) {
  placing = what;
  stage.style.cursor = what === "text" ? "text" : "crosshair";
  // Friendly names for the hint ("sticker:🎈" becomes "🎈 sticker")
  const names = {
    comment: "comment",
    text: "text box",
    arrowLine: "arrow line",
    bubble: "speech bubble",
  };
  const name = what.startsWith("sticker:")
    ? what.slice(8) + " sticker"
    : names[what] || what;
  document.getElementById("insertHint").textContent =
    "Click on the canvas where you want the " + name + ".";
}

// ===== Items =====
// Text boxes and shapes are both "items": boxes that sit on top of
// the canvas. With the Cursor tool you can click one to select it,
// drag it, pull its corners to resize it, and press Delete to delete it.
//
// makeItem makes the outer box with all of that, at (x, y).
// makeTextBox and makeShape then put a text or a shape inside it.
function makeItem(x, y) {
  const item = document.createElement("div");
  item.className = "canvasItem"; // so we can find all items later
  item.dataset.id = newItemId(); // its own name (for drawing together)
  item.style.position = "absolute";
  item.style.left = x + "px";
  item.style.top = y + "px";
  item.style.border = "1px dashed transparent";
  item.style.cursor = "move"; // the 4-arrow "you can drag this" pointer
  item.style.touchAction = "none"; // let a finger drag it too

  addCornerHandles(item);
  addDragging(item);
  stage.appendChild(item);
  return item;
}

// ===== Text boxes =====
// Each text box is made of:
//   item   = the outer box. It has the position and the dashed border
//   text   = the part inside it you type in
//   4 handles = little squares on the corners for making it bigger
// Text Box button + click: make a new text box and start typing in it
function makeTextBox(x, y) {
  const size = document.getElementById("textSize").value;
  const colour = document.getElementById("brushColour").value;
  const item = buildTextBox(x, y, size, colour);

  // Switch to the Cursor tool so you can type in the new box
  setTool("cursor");
  // Wait a moment before focusing, so the click doesn't steal it back
  const text = item.querySelector(".textInside");
  setTimeout(function () {
    text.focus();
  }, 0);
}

// Build a text box and give it back. (Undo uses this too, to put
// text boxes back the way they were.)
function buildTextBox(x, y, size, colour) {
  const item = makeItem(x, y);
  item.classList.add("textItem"); // so we can find all text boxes later
  item.dataset.size = size; // remember the text size
  // No box outline or fill to start with (see applyTextBoxLook)
  item.dataset.boxOutline = "off";
  item.dataset.boxOutlineColour = "#000000";
  item.dataset.boxOutlineWidth = 2;
  item.dataset.fill = "none";

  // The text you type in. contentEditable lets you type straight into it
  const text = document.createElement("div");
  text.className = "textInside";
  text.contentEditable = "true";
  text.style.fontSize = size + "px";
  text.style.fontFamily = "Arial";
  text.style.lineHeight = "1.2";
  text.style.color = colour;
  text.style.whiteSpace = "pre"; // keep it on one line
  // Thickness draws an outline round each letter. "stroke fill" draws
  // the outline first and the letter on top, so it only grows outwards
  text.style.paintOrder = "stroke fill";
  text.style.webkitTextStrokeColor = "currentcolor"; // same colour as the text
  text.style.minWidth = "10px";
  text.style.padding = "2px";
  text.style.outline = "none";
  // Put the text first, before the corner handles
  item.insertBefore(text, item.firstChild);

  // What the text was when you started typing, so we can tell
  // afterwards if you changed it (for Undo)
  let textBefore = "";

  // While you're typing, show a dark dashed border
  text.addEventListener("focus", function () {
    textBefore = text.innerHTML;
    selectItem(item);
    updateBorder(item);
    item.style.cursor = "text";
    document.getElementById("insertHint").textContent =
      "Type your text, then press Enter (or click somewhere else).";
  });

  // When you click away: remove the box if it's empty
  text.addEventListener("blur", function () {
    if (text.textContent.trim() === "") {
      if (selectedItem === item) selectedItem = null;
      item.remove();
    } else {
      updateBorder(item);
      item.style.cursor = "move";
    }
    document.getElementById("insertHint").textContent = "";
    // You changed the text? Remember it for Undo
    if (text.innerHTML !== textBefore) saveState();
  });

  // Enter or Escape = done typing
  text.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault(); // don't add a new line
      text.blur();
    }
  });

  return item;
}

// ===== Shapes =====
// The shape is drawn with SVG, a way of drawing shapes with code.
// viewBox "0 0 100 100" means the shape is drawn on a 100 x 100 grid,
// and preserveAspectRatio "none" stretches that grid to fill the box,
// so the shape stretches when you resize the box.
// Shape button + click: make a new shape
function makeShape(type, x, y) {
  const colour = document.getElementById("brushColour").value;
  const thickness = document.getElementById("brushSize").value;
  // Circles, triangles, stars and polygons start square, the others start wider
  const startsSquare = ["circle", "triangle", "star", "polygon"].includes(
    type,
  );
  const width = (startsSquare ? 100 : 140) + "px";
  const height = (startsSquare ? 100 : 80) + "px";
  const item = buildShape(type, x, y, colour, thickness, width, height);

  // Select the new shape so you can move and resize it straight away
  setTool("cursor");
  selectItem(item);
  saveState(); // remember it for Undo
}

// Build a shape and give it back. (Undo uses this too.)
function buildShape(type, x, y, colour, thickness, width, height) {
  const item = makeItem(x, y);
  item.classList.add("shapeItem");
  item.dataset.shape = type;
  item.dataset.colour = colour;
  item.dataset.thickness = thickness;
  item.style.width = width;
  item.style.height = height;

  // SVG things have to be made with createElementNS and this address
  const svgAddress = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgAddress, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.style.width = "100%";
  svg.style.height = "100%";
  svg.style.display = "block";
  svg.style.overflow = "visible"; // don't cut off thick outlines
  // Browsers don't draw an SVG with no height (or width) at all, so a
  // perfectly flat line would vanish. 1 pixel is enough to show it
  svg.style.minWidth = "1px";
  svg.style.minHeight = "1px";

  let shape;
  if (type === "rectangle") {
    shape = document.createElementNS(svgAddress, "rect");
    shape.setAttribute("x", 0);
    shape.setAttribute("y", 0);
    shape.setAttribute("width", 100);
    shape.setAttribute("height", 100);
  } else if (type === "circle") {
    shape = document.createElementNS(svgAddress, "ellipse");
    shape.setAttribute("cx", 50); // centre
    shape.setAttribute("cy", 50);
    shape.setAttribute("rx", 50); // half the width
    shape.setAttribute("ry", 50); // half the height
  } else if (type === "triangle") {
    shape = document.createElementNS(svgAddress, "polygon");
    shape.setAttribute("points", "50,0 100,100 0,100"); // top, bottom-right, bottom-left
  } else if (shapeSteps[type]) {
    // Star, arrow, speech bubble, polygon: a "path" that follows the
    // steps in shapeSteps (see below)
    shape = document.createElementNS(svgAddress, "path");
    if (type === "polygon") {
      item.dataset.sides = polygonSidesForNext || 6;
      polygonSidesForNext = null;
    }
  } else if (type === "arrowLine") {
    // Arrow line: a line with an arrow head on the top-right end.
    // This one has no viewBox, so it isn't stretched. The line uses
    // percentages instead, so it still goes corner to corner. That way
    // the arrow head (a "marker") keeps its shape when you resize.
    svg.removeAttribute("viewBox");
    shape = document.createElementNS(svgAddress, "line");
    shape.setAttribute("x1", "0%");
    shape.setAttribute("y1", "100%");
    shape.setAttribute("x2", "100%");
    shape.setAttribute("y2", "0%");
    // The arrow head. Each arrow line needs its own, with its own name
    const marker = document.createElementNS(svgAddress, "marker");
    marker.id = "arrowHead" + ++arrowHeadNumber;
    marker.setAttribute("viewBox", "0 0 10 10");
    marker.setAttribute("refX", 2); // where the line joins the head
    marker.setAttribute("refY", 5);
    marker.setAttribute("orient", "auto"); // point the same way as the line
    marker.setAttribute("markerUnits", "userSpaceOnUse"); // sized in pixels
    const head = document.createElementNS(svgAddress, "path");
    head.setAttribute("d", "M0,0 L10,5 L0,10 Z"); // a triangle
    marker.appendChild(head);
    const defs = document.createElementNS(svgAddress, "defs");
    defs.appendChild(marker);
    svg.appendChild(shape);
    svg.appendChild(defs);
    shape.setAttribute("marker-end", "url(#" + marker.id + ")");
  } else {
    // Line: from the bottom-left corner to the top-right corner
    shape = document.createElementNS(svgAddress, "line");
    shape.setAttribute("x1", 0);
    shape.setAttribute("y1", 100);
    shape.setAttribute("x2", 100);
    shape.setAttribute("y2", 0);
  }
  shape.setAttribute("stroke-linecap", "round");
  shape.setAttribute("stroke-linejoin", "round");
  // Keep the outline the same thickness when the shape is stretched
  shape.setAttribute("vector-effect", "non-scaling-stroke");
  if (shape.parentNode !== svg) svg.insertBefore(shape, svg.firstChild);

  // Put the shape first, before the corner handles
  item.insertBefore(svg, item.firstChild);
  applyShapeLook(item); // colour, thickness, outline and fill
  return item;
}

// Show a shape the way its dataset says:
//   dataset.colour    = outline colour
//   dataset.thickness = outline thickness
//   dataset.outline   = "off" hides the outline (lines always show it)
//   dataset.fill      = colour inside, or "none" (lines have no inside)
function applyShapeLook(item) {
  const shape = item.querySelector("svg").firstChild;
  const isLine = isLineShape(item);
  const showOutline = isLine || item.dataset.outline !== "off";
  const fill = item.dataset.fill || "none";
  shape.setAttribute(
    "stroke",
    showOutline ? item.dataset.colour : "none",
  );
  shape.setAttribute("stroke-width", item.dataset.thickness);
  shape.setAttribute("fill", isLine ? "none" : fill);
  // A gradient fill: an SVG <linearGradient> from top to bottom
  const svg = item.querySelector("svg");
  let defs = svg.querySelector("defs.gradient");
  if (!isLine && fill !== "none" && item.dataset.fill2) {
    if (!defs) {
      defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      defs.setAttribute("class", "gradient");
      svg.appendChild(defs); // at the end, so the shape stays first
    }
    const id = "grad-" + item.dataset.id;
    defs.innerHTML =
      '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' +
      svgSafe(fill) + '"/><stop offset="1" stop-color="' + svgSafe(item.dataset.fill2) + '"/></linearGradient>';
    shape.setAttribute("fill", "url(#" + id + ")");
  } else if (defs) {
    defs.remove();
  }

  // Path shapes: work out the path (polygons can change their sides)
  if (shape.tagName === "path") {
    shape.setAttribute("d", stepsToPath(shapeStepsFor(item), 1, 1, 0, 0));
  }
  // Arrow line: size and colour the arrow head to match the line
  if (item.dataset.shape === "arrowLine") {
    const marker = item.querySelector("marker");
    const size = arrowHeadSize(item);
    marker.setAttribute("markerWidth", size);
    marker.setAttribute("markerHeight", size);
    marker.firstChild.setAttribute("fill", item.dataset.colour);
  }
}

// Lines and arrow lines are just a line: no inside to fill,
// and the outline can't be hidden (it IS the line)
function isLineShape(item) {
  return (
    item.dataset.shape === "line" || item.dataset.shape === "arrowLine"
  );
}

// How big an arrow head is: 4 times the line thickness, but at least 12px
let arrowHeadNumber = 0;
// Undo sets this just before rebuilding a polygon, so it gets its
// own number of sides straight away
let polygonSidesForNext = null;
function arrowHeadSize(item) {
  return Math.max(12, 4 * Number(item.dataset.thickness));
}

// ===== Shape steps =====
// The newer shapes are written as a list of drawing steps on a
// 100 x 100 grid (the same grid as the other shapes):
//   ["M", x, y]            = move the pen to x, y (without drawing)
//   ["L", x, y]            = draw a straight line to x, y
//   ["Q", cx, cy, x, y]    = draw a curve to x, y, bent towards cx, cy
//   ["Z"]                  = draw a line back to the start
// The same steps draw the shape on screen, in Save Picture, and in SVG.
const shapeSteps = {
  star: starSteps(),
  // A fat arrow pointing right
  arrow: [
    ["M", 0, 30],
    ["L", 60, 30],
    ["L", 60, 5],
    ["L", 100, 50],
    ["L", 60, 95],
    ["L", 60, 70],
    ["L", 0, 70],
    ["Z"],
  ],
  // A rounded box with a little tail at the bottom left
  bubble: [
    ["M", 10, 0],
    ["L", 90, 0],
    ["Q", 100, 0, 100, 10],
    ["L", 100, 65],
    ["Q", 100, 75, 90, 75],
    ["L", 45, 75],
    ["L", 22, 100],
    ["L", 28, 75],
    ["L", 10, 75],
    ["Q", 0, 75, 0, 65],
    ["L", 0, 10],
    ["Q", 0, 0, 10, 0],
    ["Z"],
  ],
  polygon: polygonSteps(6), // changed per shape by its number of sides
  triangle: [["M", 50, 0], ["L", 100, 100], ["L", 0, 100], ["Z"]],
};

// A 5-pointed star: points go round the middle, swapping between
// the outside (50 away) and the inside (20 away)
function starSteps() {
  const steps = [];
  for (let i = 0; i < 10; i++) {
    const distance = i % 2 === 0 ? 50 : 20;
    const angle = ((i * 36 - 90) * Math.PI) / 180; // start at the top
    steps.push([
      i === 0 ? "M" : "L",
      50 + distance * Math.cos(angle),
      50 + distance * Math.sin(angle),
    ]);
  }
  steps.push(["Z"]);
  return steps;
}

// A polygon with any number of equal sides, with a point at the top
function polygonSteps(sides) {
  const steps = [];
  for (let i = 0; i < sides; i++) {
    const angle = (((i * 360) / sides - 90) * Math.PI) / 180;
    steps.push([
      i === 0 ? "M" : "L",
      50 + 50 * Math.cos(angle),
      50 + 50 * Math.sin(angle),
    ]);
  }
  steps.push(["Z"]);
  return steps;
}

// The steps for one shape item (polygons use their own number of sides)
function shapeStepsFor(item) {
  if (item.dataset.shape === "polygon")
    return polygonSteps(Number(item.dataset.sides || 6));
  return shapeSteps[item.dataset.shape];
}

// Turn steps into SVG path writing, like "M0,30 L60,30 ... Z".
// scaleX/scaleY stretch the 100 x 100 grid to the real size,
// and moveX/moveY move it to the real place.
function stepsToPath(steps, scaleX, scaleY, moveX, moveY) {
  const round = function (n) {
    return Math.round(n * 100) / 100;
  };
  return steps
    .map(function (step) {
      let text = step[0];
      for (let i = 1; i < step.length; i += 2) {
        text +=
          (i > 1 ? " " : "") +
          round(moveX + step[i] * scaleX) +
          "," +
          round(moveY + step[i + 1] * scaleY);
      }
      return text;
    })
    .join(" ");
}

// Change a shape's colour (its outline)
function setShapeColour(item, colour) {
  item.dataset.colour = colour;
  applyShapeLook(item);
}

// Change how thick a shape's (or line's) outline is
function setShapeThickness(item, thickness) {
  item.dataset.thickness = thickness;
  applyShapeLook(item);
}

// Show a text box's outline and fill the way its dataset says:
//   dataset.boxOutline       = "on" or "off" (starts "off")
//   dataset.boxOutlineColour = outline colour
//   dataset.boxOutlineWidth  = outline thickness
//   dataset.fill             = colour inside, or "none"
// The box keeps its middle in the same place, because the outline
// makes the box a little bigger.
function applyTextBoxLook(item) {
  const text = item.querySelector(".textInside");
  const showOutline = item.dataset.boxOutline === "on";
  const fill = item.dataset.fill || "none";
  resizeAroundMiddle(item, function () {
    text.style.border = showOutline
      ? item.dataset.boxOutlineWidth +
        "px solid " +
        item.dataset.boxOutlineColour
      : "none";
    text.style.background =
      fill === "none"
        ? "transparent"
        : item.dataset.fill2
          ? "linear-gradient(" + fill + ", " + item.dataset.fill2 + ")"
          : fill;
    // With an outline or fill, give the text a bit of room inside
    text.style.padding =
      showOutline || fill !== "none" ? "4px 8px" : "2px";
  });
}

// Either kind of item
function applyLook(item) {
  if (item.classList.contains("shapeItem")) applyShapeLook(item);
  else if (item.classList.contains("imageItem")) applyImageLook(item);
  else applyTextBoxLook(item);
}

// ===== Corner handles =====
// Is this a touch screen (phone or tablet)? "pointer: coarse" means
// the main way to point is something big, like a finger.
// Then the handles are made bigger so they're easy to grab.
const touchScreen = window.matchMedia("(pointer: coarse)").matches;

// ===== Moving, resizing and turning items (like Canva) =====
// A selected item gets:
//   4 round corner handles: make it bigger or smaller (it keeps its shape;
//     hold Shift to stretch a shape freely)
//   side handles (shapes): stretch it wider or taller
//   a round turn handle under it: turn it (it clicks to 0°, 45°, 90°…
//     when it's close; hold Shift for steps of 15°)
// The handles stay the same size on the screen at any zoom (the stage
// sets --iz = 1 / zoom, see layoutStage). While you move, resize or turn
// something, a little label shows its size or angle, and the screen is
// only redrawn once per frame (smooth, even on slow computers).
// Drag something right off the page and let go: it's deleted (Undo
// brings it back).

// Run fn at most once per frame, with the newest event
function oncePerFrame(fn) {
  let waiting = null;
  let frame = 0;
  const run = function (event) {
    waiting = event;
    if (frame) return;
    frame = requestAnimationFrame(function () {
      frame = 0;
      const e = waiting;
      waiting = null;
      if (e) fn(e);
    });
  };
  // (let go: do the last one straight away)
  run.flush = function () {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (waiting) {
      const e = waiting;
      waiting = null;
      fn(e);
    }
  };
  return run;
}

function addCornerHandles(item) {
  for (const corner of ["top-left", "top-right", "bottom-left", "bottom-right"]) {
    const handle = document.createElement("div");
    handle.className = "handle cornerHandle " + corner;
    handle.style.touchAction = "none"; // let a finger drag it
    handle.style.cursor = corner === "top-left" || corner === "bottom-right" ? "nwse-resize" : "nesw-resize";
    item.appendChild(handle);
    addResizing(item, handle, corner);
  }
  // Side handles: stretch one way (shapes only, see updateBorder)
  for (const side of ["top", "bottom", "left", "right"]) {
    const handle = document.createElement("div");
    handle.className = "handle sideHandle " + side;
    handle.style.touchAction = "none";
    handle.style.cursor = side === "left" || side === "right" ? "ew-resize" : "ns-resize";
    item.appendChild(handle);
    addResizing(item, handle, side);
  }
  // The turn handle, under the item
  const rotator = document.createElement("div");
  rotator.className = "handle rotateHandle";
  rotator.title = "Drag to turn (it clicks to 0°, 45°, 90°…; hold Shift for steps of 15°)";
  rotator.style.touchAction = "none";
  rotator.appendChild(iconElement("rotate-cw"));
  item.appendChild(rotator);
  addRotating(item, rotator);
}

// ===== The label (size, angle, "Let go to delete") =====
// position: fixed places it by screen position, so it doesn't turn with
// the item. It can't be clicked
const angleLabel = document.createElement("div");
angleLabel.id = "transformLabel";
angleLabel.style.display = "none";
document.body.appendChild(angleLabel);
function showTransformLabel(text, mouseX, mouseY, warn) {
  angleLabel.textContent = text;
  angleLabel.classList.toggle("warn", !!warn);
  // Below and to the right of the pointer (further on touch screens, so
  // a finger doesn't cover it)
  const gap = touchScreen ? 44 : 18;
  angleLabel.style.left = Math.min(window.innerWidth - 120, mouseX + gap) + "px";
  angleLabel.style.top = Math.min(window.innerHeight - 40, mouseY + gap) + "px";
  angleLabel.style.display = "block";
}
function hideTransformLabel() {
  angleLabel.style.display = "none";
}
// (the old name, for the angle)
function showAngleLabel(angle, mouseX, mouseY) {
  showTransformLabel((Math.round(angle) % 360) + "°", mouseX, mouseY);
}

// ===== Turning =====
function addRotating(item, rotator) {
  rotator.addEventListener("mousedown", function (event) {
    event.preventDefault(); // don't stop your typing
  });
  rotator.addEventListener("pointerdown", function (event) {
    if (tool !== "cursor" || isLocked(item)) return;
    event.preventDefault();
    event.stopPropagation(); // don't also start dragging the item
    selectItem(item);
    rotator.setPointerCapture(event.pointerId);
    item.classList.add("transforming");
    // The middle of the item, on the screen. It turns round this
    const box = item.getBoundingClientRect();
    const centreX = box.left + box.width / 2;
    const centreY = box.top + box.height / 2;
    function mouseAngle(e) {
      return (Math.atan2(e.clientY - centreY, e.clientX - centreX) * 180) / Math.PI;
    }
    const startMouse = mouseAngle(event);
    const startAngle = Number(item.dataset.angle || 0);
    showAngleLabel(startAngle, event.clientX, event.clientY);
    const move = oncePerFrame(function (e) {
      // Turn it by however much the pointer has turned (a flipped view
      // turns the other way)
      let angle = startAngle + (mouseAngle(e) - startMouse) * (viewFlip ? -1 : 1);
      if (e.shiftKey) angle = Math.round(angle / 15) * 15;
      else {
        // Close to 0°, 45°, 90°…? It clicks to it
        const nearest = Math.round(angle / 45) * 45;
        if (Math.abs(angle - nearest) <= 4) angle = nearest;
      }
      setAngle(item, angle);
      showAngleLabel(Number(item.dataset.angle), e.clientX, e.clientY);
    });
    function onUp() {
      move.flush();
      hideTransformLabel();
      item.classList.remove("transforming");
      rotator.removeEventListener("pointermove", move);
      rotator.removeEventListener("pointerup", onUp);
      rotator.removeEventListener("pointercancel", onUp);
      saveState(); // remember the new angle for Undo
    }
    rotator.addEventListener("pointermove", move);
    rotator.addEventListener("pointerup", onUp);
    rotator.addEventListener("pointercancel", onUp);
  });
}

// Turn an item to an angle (in degrees). It turns round its middle
function setAngle(item, angle) {
  angle = ((angle % 360) + 360) % 360; // keep it between 0 and 359
  item.dataset.angle = angle;
  item.style.transform = "rotate(" + angle + "deg)";
  if (item === selectedItem) showItemNumbers(); // keep the Rotation box up to date
}

// ===== Off the page? =====
// The box round an item (turned too), in drawing pixels
function itemCorners(item) {
  const w = item.offsetWidth;
  const h = item.offsetHeight;
  const middleX = parseFloat(item.style.left) + w / 2;
  const middleY = parseFloat(item.style.top) + h / 2;
  const a = (Number(item.dataset.angle || 0) * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [middleX + x * cos - y * sin, middleY + x * sin + y * cos]);
}
// Is it right off the drawing (not even a little bit on it)?
function itemOffPage(item) {
  const area = areaSize();
  const corners = itemCorners(item);
  const xs = corners.map((c) => c[0]);
  const ys = corners.map((c) => c[1]);
  return Math.max(...xs) <= 0 || Math.min(...xs) >= area.w || Math.max(...ys) <= 0 || Math.min(...ys) >= area.h;
}

// ===== Moving =====
// Press on an item and move = drag it. For text boxes: press and let go
// without moving = click into it to type. (If you're already typing in
// it, the pointer selects text instead of dragging.)
// ===== Pick several =====
// While it's on (the "Pick several" button), tapping an item adds it to
// what's picked, or takes it out: like Shift+click, for touch screens too.
// Then Delete, move, group or lock them all at once.
let pickSeveral = false;
function togglePickSeveral(on) {
  pickSeveral = on === undefined ? !pickSeveral : on;
  if (pickSeveral && tool !== "cursor") setTool("cursor");
  document.getElementById("pickSeveralButton").classList.toggle("on", pickSeveral);
  document.getElementById("homeHint").textContent = pickSeveral
    ? "Tap things to pick them (tap again to un-pick). Then press Delete, or drag one to move them all."
    : "";
}

function addDragging(item) {
  // Stop the browser starting to edit text the moment you press,
  // because we don't know yet if you want to drag or type
  item.addEventListener("mousedown", function (event) {
    const text = item.querySelector(".textInside");
    if (text === null || document.activeElement !== text) event.preventDefault();
  });

  item.addEventListener("pointerdown", function (event) {
    if (tool !== "cursor") return;
    if (event.target.classList && event.target.classList.contains("handle")) return;
    const text = item.querySelector(".textInside"); // null for shapes
    if (text !== null && document.activeElement === text) return; // typing
    event.preventDefault();
    // Stop typing in any other text box, and select this item
    if (document.activeElement.className === "textInside") document.activeElement.blur();
    // Shift+click (or "Pick several"): add it to (or take it out of) the
    // selection. (Picked already, and you drag: they all move together)
    if (event.shiftKey || (pickSeveral && !selectedSet.has(item))) {
      toggleInSelection(item);
      return;
    }
    // Part of a bigger selection? Keep it, so they all move together
    if (selectedSet.has(item) && selectedSet.size > 1) {
      selectedItem = item;
      updateAllBorders();
    } else {
      selectItem(item); // (selects its whole group, if it's in one)
    }
    // Locked: it can be selected, but not moved
    if (isLocked(item)) return;

    const startMouseX = event.clientX;
    const startMouseY = event.clientY;
    const startLeft = parseFloat(item.style.left);
    const startTop = parseFloat(item.style.top);
    const together = selectedItems().filter((other) => !isLocked(other)).map(function (other) {
      return { el: other, left: parseFloat(other.style.left), top: parseFloat(other.style.top) };
    });
    let moved = false;
    item.setPointerCapture(event.pointerId);

    const move = oncePerFrame(function (e) {
      // How far the pointer moved (in drawing pixels, right at any zoom,
      // even with the view turned or flipped)
      const { x: dx, y: dy } = canvasDelta(e.clientX - startMouseX, e.clientY - startMouseY);
      // Ignore tiny wobbles, so a click doesn't count as a drag
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      if (!moved) for (const one of together) one.el.classList.add("transforming");
      moved = true;
      if (together.length > 1) {
        // Several selected: move them all the same amount
        for (const one of together) {
          one.el.style.left = one.left + dx + "px";
          one.el.style.top = one.top + dy + "px";
        }
      } else {
        // (it can go off the page now: see itemOffPage)
        const snapped = snapPosition(item, startLeft + dx, startTop + dy, e.altKey);
        item.style.left = snapped.left + "px";
        item.style.top = snapped.top + "px";
      }
      // Right off the page: it goes faint, and lets you know
      let off = 0;
      for (const one of together) {
        const isOff = itemOffPage(one.el);
        one.el.classList.toggle("willDelete", isOff);
        if (isOff) off++;
      }
      if (off) showTransformLabel(off === together.length ? "Let go to delete" + (off > 1 ? " them" : "") : "Let go to delete " + off, e.clientX, e.clientY, true);
      else hideTransformLabel();
    });

    function onUp() {
      move.flush();
      item.removeEventListener("pointermove", move);
      item.removeEventListener("pointerup", onUp);
      item.removeEventListener("pointercancel", onUp);
      hideSnapGuides();
      hideTransformLabel();
      for (const one of together) one.el.classList.remove("transforming");
      if (moved) {
        // Let go right off the page: delete it (Undo brings it back)
        const gone = together.filter((one) => one.el.classList.contains("willDelete"));
        for (const one of gone) {
          one.el.remove();
          selectedSet.delete(one.el);
        }
        if (gone.length) {
          if (gone.some((one) => one.el === selectedItem)) selectedItem = Array.from(selectedSet).pop() || null;
          updateAllBorders();
          document.getElementById("homeHint").textContent = (gone.length === 1 ? "Deleted" : "Deleted " + gone.length) + " (dragged off the page). Undo brings it back.";
        }
        saveState(); // remember it for Undo
        return;
      }
      // Pick several: a tap (not a drag) on a picked thing un-picks it
      if (pickSeveral) {
        toggleInSelection(item);
        return;
      }
      // A text box that was clicked (not dragged): start typing, with the
      // typing cursor at the end of the text
      if (text !== null) {
        text.focus();
        const range = document.createRange();
        range.selectNodeContents(text);
        range.collapse(false); // false = go to the end
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
      }
    }
    item.addEventListener("pointermove", move);
    item.addEventListener("pointerup", onUp);
    item.addEventListener("pointercancel", onUp);
  });
}

// ===== Snap guides =====
// While you drag an item, its edges and middle snap to the middle and
// edges of the drawing and of other items, and a pink line shows it.
// (Hold Alt, or untick Snap guides in Tools, to place it freely)
const snapLines = [document.createElement("div"), document.createElement("div")];
function snapPosition(item, left, top, freely) {
  hideSnapGuides();
  if (freely || !document.getElementById("snapOn").checked) return { left, top };
  const w = item.offsetWidth;
  const h = item.offsetHeight;
  const area = areaSize();
  const xs = [0, area.w / 2, area.w];
  const ys = [0, area.h / 2, area.h];
  for (const other of document.querySelectorAll(".canvasItem")) {
    if (other === item || selectedSet.has(other)) continue;
    const ol = parseFloat(other.style.left);
    const ot = parseFloat(other.style.top);
    xs.push(ol, ol + other.offsetWidth / 2, ol + other.offsetWidth);
    ys.push(ot, ot + other.offsetHeight / 2, ot + other.offsetHeight);
  }
  const near = 6 / zoom; // how close counts (6 screen pixels)
  function best(start, size, targets) {
    let found = null;
    for (const part of [0, size / 2, size]) {
      for (const target of targets) {
        const gap = target - (start + part);
        if (Math.abs(gap) <= near && (!found || Math.abs(gap) < Math.abs(found.gap))) found = { gap, line: target };
      }
    }
    return found;
  }
  const sx = best(left, w, xs);
  const sy = best(top, h, ys);
  const [down, across] = snapLines;
  if (sx) {
    left += sx.gap;
    down.style.cssText =
      "position: absolute; pointer-events: none; z-index: 6; top: 0; height: " + Math.max(canvas.height, area.h) +
      "px; left: " + sx.line + "px; width: 0; border-left: " + 1 / zoom + "px solid #ff3d7f";
    stage.appendChild(down);
  }
  if (sy) {
    top += sy.gap;
    across.style.cssText =
      "position: absolute; pointer-events: none; z-index: 6; left: 0; width: " + Math.max(canvas.width, area.w) +
      "px; top: " + sy.line + "px; height: 0; border-top: " + 1 / zoom + "px solid #ff3d7f";
    stage.appendChild(across);
  }
  return { left, top };
}
function hideSnapGuides() {
  for (const line of snapLines) line.remove();
}

// ===== Resizing =====
// Corner handles: bigger or smaller, keeping its shape (shapes: hold
// Shift to stretch freely; lines always stretch freely). Side handles
// (shapes): wider or taller. The opposite corner or side stays put.
//   Text boxes: the text size changes
//   Photos and stickers: they keep their shape
function addResizing(item, handle, corner) {
  // Don't let pressing a handle start editing or stop your typing
  handle.addEventListener("mousedown", function (event) {
    event.preventDefault();
  });
  handle.addEventListener("pointerdown", function (event) {
    if (tool !== "cursor" || isLocked(item)) return;
    event.preventDefault();
    event.stopPropagation(); // don't also start dragging the item
    selectItem(item);
    item.classList.add("transforming");
    const text = item.querySelector(".textInside"); // null for shapes
    const isImage = item.classList.contains("imageItem");
    const isLine = item.classList.contains("shapeItem") && isLineShape(item);
    const startMouseX = event.clientX;
    const startMouseY = event.clientY;
    const startSize = Number(item.dataset.size);
    const startWidth = item.offsetWidth;
    const startHeight = item.offsetHeight;
    const startLeft = parseFloat(item.style.left);
    const startTop = parseFloat(item.style.top);
    // Which way this handle pulls: -1, 0 (not this way) or 1
    const sx = corner.includes("right") ? 1 : corner.includes("left") ? -1 : 0;
    const sy = corner.includes("bottom") ? 1 : corner.includes("top") ? -1 : 0;
    const onSide = sx === 0 || sy === 0;
    handle.setPointerCapture(event.pointerId);

    // If the item is turned, "right" for the item isn't "right" on the
    // screen: sin and cos turn directions between the two
    const angle = (Number(item.dataset.angle || 0) * Math.PI) / 180;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // The point that stays put: the opposite corner (or the middle of the
    // opposite side), on the drawing
    const startMiddleX = startLeft + startWidth / 2;
    const startMiddleY = startTop + startHeight / 2;
    const fixX = (-sx * startWidth) / 2;
    const fixY = (-sy * startHeight) / 2;
    const anchorX = startMiddleX + (fixX * cos - fixY * sin);
    const anchorY = startMiddleY + (fixX * sin + fixY * cos);

    const move = oncePerFrame(function (e) {
      const { x: screenDx, y: screenDy } = canvasDelta(e.clientX - startMouseX, e.clientY - startMouseY);
      // The pointer's move in the item's own directions, with "outwards"
      // always positive
      const dx = (screenDx * cos + screenDy * sin) * (sx || 0);
      const dy = (-screenDx * sin + screenDy * cos) * (sy || 0);
      // How much bigger (1 = the same)
      const scaleX = (startWidth + dx) / startWidth;
      const scaleY = (startHeight + dy) / startHeight;
      const scale = Math.max(sx ? scaleX : 0, sy ? scaleY : 0);
      if (text !== null) {
        // Text box: a new text size, between 8 and 300
        const newSize = Math.round(Math.max(8, Math.min(300, startSize * scale)));
        item.dataset.size = newSize;
        text.style.fontSize = newSize + "px";
      } else if (isImage) {
        // Photo or sticker: grow both ways the same (at least 10 px across)
        const newWidth = Math.max(10, (startWidth - 2) * scale);
        item.style.width = newWidth + "px";
        item.style.height = (newWidth * (startHeight - 2)) / (startWidth - 2) + "px";
      } else if (onSide || isLine || e.shiftKey) {
        // A side (or Shift, or a line): stretch it (at least 10 px)
        if (sx) item.style.width = Math.max(10, startWidth - 2 + dx) + "px";
        if (sy) item.style.height = Math.max(10, startHeight - 2 + dy) + "px";
      } else {
        // A shape's corner: keep its shape
        const k = Math.max(10 / Math.max(1, startWidth - 2), 10 / Math.max(1, startHeight - 2), scale);
        item.style.width = (startWidth - 2) * k + "px";
        item.style.height = (startHeight - 2) * k + "px";
      }
      // Keep the anchor still (even if it's turned): where the middle goes
      const newWidth = item.offsetWidth;
      const newHeight = item.offsetHeight;
      const x = (-sx * newWidth) / 2;
      const y = (-sy * newHeight) / 2;
      const middleX = anchorX - (x * cos - y * sin);
      const middleY = anchorY - (x * sin + y * cos);
      item.style.left = middleX - newWidth / 2 + "px";
      item.style.top = middleY - newHeight / 2 + "px";
      showItemNumbers(); // keep the Size boxes up to date
      showTransformLabel(
        text !== null ? "Text " + item.dataset.size : Math.round(newWidth - 2) + " × " + Math.round(newHeight - 2),
        e.clientX,
        e.clientY,
      );
    });
    function onUp() {
      move.flush();
      hideTransformLabel();
      item.classList.remove("transforming");
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
      saveState(); // remember the new size for Undo
    }
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
  });
}
