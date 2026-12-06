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
const handleSize = touchScreen ? 18 : 8; // corner squares
const rotatorSize = touchScreen ? 24 : 12; // round rotate handle
const stemLength = touchScreen ? 28 : 22; // line up to the rotate handle

// Add a little white square on each corner of an item
function addCornerHandles(item) {
  for (const corner of [
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
  ]) {
    const handle = document.createElement("div");
    handle.className = "handle";
    handle.style.position = "absolute";
    handle.style.width = handleSize + "px";
    handle.style.height = handleSize + "px";
    handle.style.background = "white";
    handle.style.border = "1px solid #333";
    handle.style.touchAction = "none"; // let a finger drag it
    // Put it on its corner, poking half outside the box
    const offset = -(handleSize / 2 + 1) + "px";
    if (corner.includes("top")) handle.style.top = offset;
    else handle.style.bottom = offset;
    if (corner.includes("left")) handle.style.left = offset;
    else handle.style.right = offset;
    // Diagonal arrow pointer, pointing the right way for each corner
    handle.style.cursor =
      corner === "top-left" || corner === "bottom-right"
        ? "nwse-resize"
        : "nesw-resize";
    item.appendChild(handle);
    addResizing(item, handle, corner);
  }

  // The rotate handle: a round dot above the middle of the top edge,
  // joined to the item by a short line (the "stem")
  const stem = document.createElement("div");
  stem.className = "handle";
  stem.style.position = "absolute";
  stem.style.left = "50%";
  stem.style.top = -stemLength + "px";
  stem.style.width = "1px";
  stem.style.height = stemLength + "px";
  stem.style.background = "#0078d7";
  stem.style.pointerEvents = "none"; // just for show
  item.appendChild(stem);

  const rotator = document.createElement("div");
  rotator.className = "handle";
  rotator.title = "Drag to rotate (hold Shift to snap)";
  rotator.style.position = "absolute";
  rotator.style.left = "50%";
  rotator.style.top = -(stemLength + rotatorSize) + "px";
  rotator.style.width = rotatorSize + "px";
  rotator.style.height = rotatorSize + "px";
  rotator.style.marginLeft = -rotatorSize / 2 + "px"; // centre it
  rotator.style.touchAction = "none"; // let a finger drag it
  rotator.style.borderRadius = "50%"; // round
  rotator.style.background = "white";
  rotator.style.border = "2px solid #0078d7";
  rotator.style.boxSizing = "border-box";
  rotator.style.cursor = "grab";
  item.appendChild(rotator);
  addRotating(item, rotator);
}

// ===== Rotating =====
// Drag the round handle around the item to spin it.
// The angle is stored in item.dataset.angle (in degrees)
// and shown with the CSS "transform: rotate(...)".
function addRotating(item, rotator) {
  rotator.addEventListener("mousedown", function (event) {
    event.preventDefault(); // don't stop your typing
  });

  rotator.addEventListener("pointerdown", function (event) {
    if (tool !== "cursor") return;
    event.preventDefault();
    event.stopPropagation(); // don't also start dragging the item
    selectItem(item);
    rotator.setPointerCapture(event.pointerId);
    rotator.style.cursor = "grabbing";

    // The middle of the item, on the screen. Things spin around this
    const box = item.getBoundingClientRect();
    const centreX = box.left + box.width / 2;
    const centreY = box.top + box.height / 2;

    // Which way the mouse is from the middle, as an angle.
    // atan2 turns "how far across, how far down" into an angle
    function mouseAngle(e) {
      return (
        (Math.atan2(e.clientY - centreY, e.clientX - centreX) * 180) /
        Math.PI
      );
    }
    const startMouse = mouseAngle(event);
    const startAngle = Number(item.dataset.angle || 0);
    showAngleLabel(startAngle, event.clientX, event.clientY);

    function onMove(e) {
      // Turn the item by however much the mouse has turned
      // (a flipped view turns the other way)
      let angle = startAngle + (mouseAngle(e) - startMouse) * (viewFlip ? -1 : 1);
      // Shift held: snap to steps of 15 degrees
      if (e.shiftKey) angle = Math.round(angle / 15) * 15;
      setAngle(item, angle);
      showAngleLabel(Number(item.dataset.angle), e.clientX, e.clientY);
    }

    function onUp() {
      angleLabel.style.display = "none"; // done rotating, hide the degrees
      rotator.style.cursor = "grab";
      rotator.removeEventListener("pointermove", onMove);
      rotator.removeEventListener("pointerup", onUp);
      saveState(); // remember the new angle for Undo
    }

    rotator.addEventListener("pointermove", onMove);
    rotator.addEventListener("pointerup", onUp);
  });
}

// The little label that shows the degrees while you rotate.
// position: fixed places it by screen position, so it doesn't spin
// with the item. pointerEvents "none" means it can't be clicked
const angleLabel = document.createElement("div");
angleLabel.style.position = "fixed";
angleLabel.style.zIndex = "20"; // on top of everything
angleLabel.style.padding = "2px 6px";
angleLabel.style.borderRadius = "4px";
angleLabel.style.background = "#0078d7";
angleLabel.style.color = "white";
angleLabel.style.font = "bold 14px Arial";
angleLabel.style.pointerEvents = "none";
angleLabel.style.display = "none";
document.body.appendChild(angleLabel);

// Show the angle next to the mouse (or finger)
function showAngleLabel(angle, mouseX, mouseY) {
  angleLabel.textContent = (Math.round(angle) % 360) + "°";
  // Up and to the right of the mouse. On touch screens, further
  // away, so your finger doesn't cover it
  const gap = touchScreen ? 40 : 15;
  angleLabel.style.left = mouseX + gap + "px";
  angleLabel.style.top = mouseY - gap - 20 + "px";
  angleLabel.style.display = "block";
}

// Turn an item to an angle (in degrees). It spins around its middle
function setAngle(item, angle) {
  angle = ((angle % 360) + 360) % 360; // keep it between 0 and 359
  item.dataset.angle = angle;
  item.style.transform = "rotate(" + angle + "deg)";
  if (item === selectedItem) showItemNumbers(); // keep the Rotation box up to date
}

// ===== Dragging =====
// Press on an item and move the mouse = drag it.
// For text boxes: press and let go without moving = click into it to
// edit the text. (If you're already typing in it, the mouse selects
// text instead of dragging.)
function addDragging(item) {
  // Stop the browser starting to edit text the moment you press,
  // because we don't know yet if you want to drag or edit
  item.addEventListener("mousedown", function (event) {
    const text = item.querySelector(".textInside");
    if (text === null || document.activeElement !== text) {
      event.preventDefault();
    }
  });

  item.addEventListener("pointerdown", function (event) {
    if (tool !== "cursor") return;
    const text = item.querySelector(".textInside"); // null for shapes
    if (text !== null && document.activeElement === text) return; // typing
    event.preventDefault();

    // Stop typing in any other text box, and select this item
    if (document.activeElement.className === "textInside") {
      document.activeElement.blur();
    }
    // Shift+click: add it to (or take it out of) the selection
    if (event.shiftKey) {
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

    // Remember where the mouse and items started
    const startMouseX = event.clientX;
    const startMouseY = event.clientY;
    const startLeft = parseFloat(item.style.left);
    const startTop = parseFloat(item.style.top);
    const together = selectedItems().filter((other) => !isLocked(other)).map(function (other) {
      return { el: other, left: parseFloat(other.style.left), top: parseFloat(other.style.top) };
    });
    let moved = false;

    // Keep getting mouse moves even if the mouse leaves the item
    item.setPointerCapture(event.pointerId);

    function onMove(e) {
      // How far the mouse moved (in canvas pixels, so it's right at any zoom)
      // (canvasDelta: right even when the view is turned or flipped)
      const { x: dx, y: dy } = canvasDelta(e.clientX - startMouseX, e.clientY - startMouseY);
      // Ignore tiny wobbles, so a click doesn't count as a drag
      if (!moved && Math.abs(dx) + Math.abs(dy) < 4) return;
      moved = true;

      // Move the item, but keep it inside the drawing
      const area = areaSize();
      const maxLeft = Math.max(canvas.width, area.w) - item.offsetWidth;
      const maxTop = Math.max(canvas.height, area.h) - item.offsetHeight;
      if (together.length > 1) {
        // Several selected: move them all the same amount
        for (const one of together) {
          one.el.style.left = one.left + dx + "px";
          one.el.style.top = one.top + dy + "px";
        }
        return;
      }
      const snapped = snapPosition(
        item,
        Math.max(0, Math.min(maxLeft, startLeft + dx)),
        Math.max(0, Math.min(maxTop, startTop + dy)),
        e.altKey,
      );
      item.style.left = snapped.left + "px";
      item.style.top = snapped.top + "px";
    }

    function onUp() {
      item.removeEventListener("pointermove", onMove);
      item.removeEventListener("pointerup", onUp);
      hideSnapGuides();
      if (moved) saveState(); // remember the new place for Undo
      // A text box that was clicked (not dragged): start editing,
      // with the typing cursor at the end of the text
      if (!moved && text !== null) {
        text.focus();
        const range = document.createRange();
        range.selectNodeContents(text);
        range.collapse(false); // false = go to the end
        window.getSelection().removeAllRanges();
        window.getSelection().addRange(range);
      }
    }

    item.addEventListener("pointermove", onMove);
    item.addEventListener("pointerup", onUp);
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
        if (Math.abs(gap) <= near && (!found || Math.abs(gap) < Math.abs(found.gap)))
          found = { gap, line: target };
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
// Pulling a corner handle makes the item bigger or smaller.
// The corner on the opposite side stays where it is.
//   Text boxes: the text size changes
//   Shapes: the width and height change (so you can stretch them)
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

    const text = item.querySelector(".textInside"); // null for shapes

    // Remember how things were when you started pulling
    const startMouseX = event.clientX;
    const startMouseY = event.clientY;
    const startSize = Number(item.dataset.size);
    const startWidth = item.offsetWidth;
    const startHeight = item.offsetHeight;
    const startLeft = parseFloat(item.style.left);
    const startTop = parseFloat(item.style.top);
    const isRight = corner.includes("right");
    const isBottom = corner.includes("bottom");

    handle.setPointerCapture(event.pointerId);

    // Rotation maths. If the item is rotated, "right" for the item
    // isn't "right" on the screen, so we use sin and cos to turn
    // directions between the two.
    const angle = (Number(item.dataset.angle || 0) * Math.PI) / 180; // in radians
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const sx = isRight ? 1 : -1; // which side the pulled corner is on
    const sy = isBottom ? 1 : -1;

    // Where the opposite corner is on the screen. It must stay there
    const startMiddleX = startLeft + startWidth / 2;
    const startMiddleY = startTop + startHeight / 2;
    const cornerX = (-sx * startWidth) / 2; // opposite corner, from the middle
    const cornerY = (-sy * startHeight) / 2;
    const anchorX = startMiddleX + (cornerX * cos - cornerY * sin);
    const anchorY = startMiddleY + (cornerX * sin + cornerY * cos);

    function onMove(e) {
      const { x: screenDx, y: screenDy } = canvasDelta(e.clientX - startMouseX, e.clientY - startMouseY); // in canvas pixels
      // Turn the mouse movement into the item's own directions
      let dx = screenDx * cos + screenDy * sin;
      let dy = -screenDx * sin + screenDy * cos;
      // Pulling a left or top corner outwards means moving left/up,
      // so flip those so "outwards" is always positive
      dx = dx * sx;
      dy = dy * sy;

      if (text !== null) {
        // Text box: how much bigger should it be? (1 = same, 2 = double)
        const scale = Math.max(
          (startWidth + dx) / startWidth,
          (startHeight + dy) / startHeight,
        );
        // New text size, kept between 8 and 300
        const newSize = Math.round(
          Math.max(8, Math.min(300, startSize * scale)),
        );
        item.dataset.size = newSize;
        text.style.fontSize = newSize + "px";
      } else if (item.classList.contains("imageItem")) {
        // Photo or sticker: grow both ways by the same amount, so it
        // keeps its shape (at least 10px across)
        const scale = Math.max(
          (startWidth + dx) / startWidth,
          (startHeight + dy) / startHeight,
        );
        const newWidth = Math.max(10, (startWidth - 2) * scale);
        item.style.width = newWidth + "px";
        item.style.height =
          (newWidth * (startHeight - 2)) / (startWidth - 2) + "px";
      } else {
        // Shape: just change the width and height (at least 10px)
        // (-2 because offsetWidth includes the 1px border on each side)
        item.style.width = Math.max(10, startWidth - 2 + dx) + "px";
        item.style.height = Math.max(10, startHeight - 2 + dy) + "px";
      }

      // Keep the opposite corner still on the screen (even if the
      // item is rotated): work out where the middle needs to go
      const newWidth = item.offsetWidth;
      const newHeight = item.offsetHeight;
      const x = (-sx * newWidth) / 2; // opposite corner, from the new middle
      const y = (-sy * newHeight) / 2;
      const middleX = anchorX - (x * cos - y * sin);
      const middleY = anchorY - (x * sin + y * cos);
      item.style.left = middleX - newWidth / 2 + "px";
      item.style.top = middleY - newHeight / 2 + "px";
      showItemNumbers(); // keep the Size boxes up to date
    }

    function onUp() {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      saveState(); // remember the new size for Undo
    }

    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
  });
}
