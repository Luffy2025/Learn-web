// The Properties panel (fonts, thickness, outline, fill, colours) and the Cursor / Brush / Eraser tools

// ===== Fonts =====
// The fonts you can pick from: popular free ones from Google Fonts (loaded
// in hello.html), then ones that come with Windows
const webFonts = ["Poppins", "Pacifico", "Bebas Neue", "Caveat", "Lobster", "Permanent Marker", "Press Start 2P", "Playfair Display", "Dancing Script", "Fredoka"];
const fonts = [
  ...webFonts,
  "Arial",
  "Times New Roman",
  "Courier New",
  "Georgia",
  "Verdana",
  "Trebuchet MS",
  "Comic Sans MS",
  "Impact",
];

// Make a button in the font list for each font,
// with its name written in that font so you can see what it looks like
for (const font of fonts) {
  const option = document.createElement("button");
  option.textContent = font;
  option.style.fontFamily = font;
  option.style.display = "block";
  option.style.width = "100%";
  option.style.textAlign = "left";
  option.style.fontSize = "16px";
  // Stop the click from un-highlighting your text
  option.addEventListener("mousedown", function (event) {
    event.preventDefault();
  });
  option.addEventListener("click", function () {
    applyStyle("fontFamily", font);
    saveState(); // remember it for Undo
  });
  document.getElementById("fontList").appendChild(option);
}

// ===== Thickness, Size and Rotation (Properties panel) =====
// Text thickness is an outline drawn around each letter in the
// text's own colour, so the letters look thicker. It's measured in
// "em" (1em = the text size), so it grows when the text gets bigger.
// Each step on the slider adds 0.01em.
const textThicknessStep = 0.01;

// Thickness slider
const thickness = document.getElementById("thickness");
// Pressing the slider un-highlights your text, so remember it first
thickness.addEventListener("mousedown", rememberHighlight);
thickness.addEventListener("input", function () {
  document.getElementById("thicknessShow").textContent = thickness.value;
  if (selectedItem === null) return;
  if (selectedItem.classList.contains("shapeItem")) {
    setShapeThickness(selectedItem, thickness.value);
  } else if (selectedItem.classList.contains("textItem")) {
    // Text: just the highlighted letters, or the whole box
    const amount = thickness.value * textThicknessStep + "em";
    savedRange = applyStyle("webkitTextStrokeWidth", amount, savedRange);
  }
});
thickness.addEventListener("change", saveState); // let go = one Undo step

// Turn a text box's outline ("0.03em") back into a slider number (3)
function textThicknessOf(textBox) {
  const amount = parseFloat(textBox.style.webkitTextStrokeWidth) || 0;
  return Math.round(amount / textThicknessStep);
}

// Change an item's size, but keep its middle in the same place.
// (Items spin around their middle, so this stops a rotated item
// jumping sideways when it changes size.)
// change is a function that does the actual resizing
function resizeAroundMiddle(item, change) {
  const middleX = parseFloat(item.style.left) + item.offsetWidth / 2;
  const middleY = parseFloat(item.style.top) + item.offsetHeight / 2;
  change();
  item.style.left = middleX - item.offsetWidth / 2 + "px";
  item.style.top = middleY - item.offsetHeight / 2 + "px";
}

// Width and height boxes (shapes, lines, photos and stickers).
// Photos and stickers keep their shape: changing the width changes
// the height to match, and the other way round
const widthBox = document.getElementById("itemWidth");
const heightBox = document.getElementById("itemHeight");
for (const box of [widthBox, heightBox]) {
  box.addEventListener("input", function () {
    if (
      selectedItem === null ||
      selectedItem.classList.contains("textItem")
    )
      return;
    const value = Math.min(3000, Number(box.value));
    if (!(value >= 10)) return; // still typing, or too small: wait
    const item = selectedItem;
    const keepShape = item.classList.contains("imageItem");
    const ratio =
      parseFloat(item.style.height) / parseFloat(item.style.width);
    resizeAroundMiddle(item, function () {
      if (box === widthBox) {
        item.style.width = value + "px";
        if (keepShape) item.style.height = value * ratio + "px";
      } else {
        item.style.height = value + "px";
        if (keepShape) item.style.width = value / ratio + "px";
      }
    });
    if (keepShape) showItemNumbers(); // show the other number changing too
  });
}

// Sides box (polygons)
document
  .getElementById("polygonSides")
  .addEventListener("input", function () {
    const sides = Math.round(Number(this.value));
    if (selectedItem === null || selectedItem.dataset.shape !== "polygon")
      return;
    if (!(sides >= 3 && sides <= 12)) return; // still typing: wait
    selectedItem.dataset.sides = sides;
    applyShapeLook(selectedItem);
  });
document
  .getElementById("polygonSides")
  .addEventListener("change", function () {
    this.blur();
    showItemNumbers(); // tidy up the number (like 20 back to the real sides)
    saveState();
  });

// Text size box (text boxes)
const textSizeBox = document.getElementById("itemTextSize");
textSizeBox.addEventListener("input", function () {
  if (
    selectedItem === null ||
    !selectedItem.classList.contains("textItem")
  )
    return;
  const value = Number(textSizeBox.value);
  if (!(value >= 8)) return; // still typing, or too small: wait
  const size = Math.min(300, Math.round(value));
  resizeAroundMiddle(selectedItem, function () {
    selectedItem.dataset.size = size;
    selectedItem.querySelector(".textInside").style.fontSize =
      size + "px";
  });
});

// Rotation box: type 90 and the item turns to 90 degrees
const angleBox = document.getElementById("itemAngle");
angleBox.addEventListener("input", function () {
  if (selectedItem === null || angleBox.value === "") return;
  setAngle(selectedItem, Number(angleBox.value));
});

// Finished with a box (pressed Enter or clicked away):
// tidy up the numbers and remember the change for Undo
for (const box of [widthBox, heightBox, textSizeBox, angleBox]) {
  box.addEventListener("change", function () {
    if (selectedItem === null) return;
    box.blur(); // so the box can show the tidied-up number
    showItemNumbers();
    saveState();
  });
}

// ===== Outline and Fill (Properties panel) =====
const shapeOutlineOn = document.getElementById("shapeOutlineOn");
const boxOutlineOn = document.getElementById("boxOutlineOn");
const boxOutlineColour = document.getElementById("boxOutlineColour");
const boxOutlineWidth = document.getElementById("boxOutlineWidth");
const fillOn = document.getElementById("fillOn");
const fillColour = document.getElementById("fillColour");

// Shapes: the Show outline tick box
shapeOutlineOn.addEventListener("change", function () {
  if (
    selectedItem === null ||
    !selectedItem.classList.contains("shapeItem")
  )
    return;
  selectedItem.dataset.outline = shapeOutlineOn.checked ? "on" : "off";
  applyShapeLook(selectedItem);
  saveState();
});

// Text boxes: the Box outline tick box, colour and thickness.
// Picking a colour or thickness turns the outline on, because
// you clearly want to see it.
function updateBoxOutline(turnOn) {
  if (
    selectedItem === null ||
    !selectedItem.classList.contains("textItem")
  )
    return;
  if (turnOn) boxOutlineOn.checked = true;
  selectedItem.dataset.boxOutline = boxOutlineOn.checked ? "on" : "off";
  selectedItem.dataset.boxOutlineColour = boxOutlineColour.value;
  selectedItem.dataset.boxOutlineWidth = boxOutlineWidth.value;
  document.getElementById("boxOutlineWidthShow").textContent =
    boxOutlineWidth.value;
  applyTextBoxLook(selectedItem);
}
boxOutlineOn.addEventListener("change", function () {
  updateBoxOutline(false);
  saveState();
});
boxOutlineColour.addEventListener("input", function () {
  updateBoxOutline(true);
});
boxOutlineColour.addEventListener("change", saveState);
boxOutlineWidth.addEventListener("input", function () {
  updateBoxOutline(true);
});
boxOutlineWidth.addEventListener("change", saveState);

// Fill (text boxes and shapes). Picking a colour turns the fill on
function updateFill(turnOn) {
  if (selectedItem === null) return;
  if (turnOn) fillOn.checked = true;
  selectedItem.dataset.fill = fillOn.checked ? fillColour.value : "none";
  selectedItem.dataset.fill2 =
    fillOn.checked && document.getElementById("gradientOn").checked
      ? document.getElementById("fill2Colour").value
      : "";
  applyLook(selectedItem);
}
document.getElementById("gradientOn").addEventListener("change", function () {
  updateFill(this.checked); // a gradient needs the fill on
  saveState();
});
document.getElementById("fill2Colour").addEventListener("input", function () {
  document.getElementById("gradientOn").checked = true;
  updateFill(true);
});
document.getElementById("fill2Colour").addEventListener("change", saveState);
fillOn.addEventListener("change", function () {
  updateFill(false);
  saveState();
});
fillColour.addEventListener("input", function () {
  updateFill(true);
});
fillColour.addEventListener("change", saveState);

// Show the selected item's outline and fill in the Properties panel
function showItemLook() {
  const item = selectedItem;
  if (item.classList.contains("imageItem")) return; // photos have no outline or fill
  const fill = item.dataset.fill || "none";
  fillOn.checked = fill !== "none";
  if (fill !== "none") fillColour.value = fill;
  document.getElementById("gradientOn").checked = Boolean(item.dataset.fill2);
  if (item.dataset.fill2) document.getElementById("fill2Colour").value = item.dataset.fill2;
  if (item.classList.contains("shapeItem")) {
    shapeOutlineOn.checked = item.dataset.outline !== "off";
  } else {
    boxOutlineOn.checked = item.dataset.boxOutline === "on";
    boxOutlineColour.value = item.dataset.boxOutlineColour;
    boxOutlineWidth.value = item.dataset.boxOutlineWidth;
    document.getElementById("boxOutlineWidthShow").textContent =
      boxOutlineWidth.value;
  }
}

// Show the selected item's numbers in the Properties panel.
// (Skips the box you're typing in, so it doesn't change under you.)
function showItemNumbers() {
  if (selectedItem === null) return;
  const typingIn = document.activeElement;
  function show(box, value) {
    if (box !== typingIn) box.value = value;
  }
  if (selectedItem.classList.contains("imageItem")) {
    // Photos and stickers: just the width and height
    show(widthBox, Math.round(parseFloat(selectedItem.style.width)));
    show(heightBox, Math.round(parseFloat(selectedItem.style.height)));
  } else if (selectedItem.classList.contains("shapeItem")) {
    thickness.min = 1;
    thickness.max = 40;
    thickness.value = selectedItem.dataset.thickness;
    show(widthBox, Math.round(parseFloat(selectedItem.style.width)));
    show(heightBox, Math.round(parseFloat(selectedItem.style.height)));
    if (selectedItem.dataset.shape === "polygon") {
      show(
        document.getElementById("polygonSides"),
        selectedItem.dataset.sides,
      );
    }
  } else {
    thickness.min = 0;
    thickness.max = 10;
    thickness.value = textThicknessOf(
      selectedItem.querySelector(".textInside"),
    );
    show(textSizeBox, selectedItem.dataset.size);
  }
  document.getElementById("thicknessShow").textContent = thickness.value;
  show(
    angleBox,
    Math.round(Number(selectedItem.dataset.angle || 0)) % 360,
  );
}

// ===== Text colours =====
const textColours = [
  "#000000",
  "#ffffff",
  "#808080",
  "#ff0000",
  "#ff9900",
  "#ffdd00",
  "#00aa00",
  "#00cccc",
  "#0000ff",
  "#8800cc",
  "#ff66cc",
  "#8b4513",
];

// Make a coloured square in the colour list for each colour
for (const colour of textColours) {
  const square = document.createElement("button");
  square.style.background = colour;
  square.style.width = "30px";
  square.style.height = "30px";
  square.style.margin = "1px";
  square.style.border = "1px solid #333";
  // Stop the click from un-highlighting your text
  square.addEventListener("mousedown", function (event) {
    event.preventDefault();
  });
  square.addEventListener("click", function () {
    // (The square's mousedown kept your highlight, so no need for savedRange)
    applyStyle("color", colour);
    saveState(); // remember it for Undo
  });
  document.getElementById("textColourSquares").appendChild(square);
}

// ===== Colour wheel (in the Properties panel) =====
// Clicking the colour wheel un-highlights your text, so we remember
// what was highlighted just before, in savedRange.
let savedRange = null;
const wheel = document.getElementById("textColourWheel");

// Pressing the wheel or a slider: remember what's highlighted.
// mousedown happens before the text gets un-highlighted.
//   - Text highlighted? Remember it.
//   - Coming from another slider or the wheel? Keep what we had,
//     so you can use several sliders on the same letters.
//   - Otherwise nothing is highlighted, so forget the old highlight
//     (then the colour changes the whole selected item)
function rememberHighlight() {
  const range = getHighlight();
  const fromPanel = document
    .getElementById("leftPanel")
    .contains(document.activeElement);
  if (range !== null) savedRange = range.cloneRange();
  else if (!fromPanel) savedRange = null;
}
wheel.addEventListener("mousedown", rememberHighlight);

// "input" happens every time you move around the colour wheel,
// so the text changes colour as you go
wheel.addEventListener("input", function () {
  savedRange = applyStyle("color", wheel.value, savedRange);
  showRgb(wheel.value); // move the RGB sliders to match
});

// ===== RGB sliders (also in the Properties panel) =====
const sliderR = document.getElementById("rgbR");
const sliderG = document.getElementById("rgbG");
const sliderB = document.getElementById("rgbB");

// Pressing on a slider un-highlights your text too, so remember it first
document
  .getElementById("rgbSliders")
  .addEventListener("mousedown", rememberHighlight);

// Moving any slider: mix the colour and change the text
for (const slider of [sliderR, sliderG, sliderB]) {
  slider.addEventListener("input", function () {
    const colour =
      "rgb(" +
      sliderR.value +
      ", " +
      sliderG.value +
      ", " +
      sliderB.value +
      ")";
    savedRange = applyStyle("color", colour, savedRange);
    updateRgbLabels();
    wheel.value = rgbToHex(sliderR.value, sliderG.value, sliderB.value); // match the wheel
  });
  // "change" happens when you let go of the slider: remember it for Undo
  slider.addEventListener("change", saveState);
}

// Show the slider numbers and the mixed colour
function updateRgbLabels() {
  document.getElementById("rgbRShow").textContent = sliderR.value;
  document.getElementById("rgbGShow").textContent = sliderG.value;
  document.getElementById("rgbBShow").textContent = sliderB.value;
  document.getElementById("rgbPreview").style.background =
    "rgb(" +
    sliderR.value +
    ", " +
    sliderG.value +
    ", " +
    sliderB.value +
    ")";
}

// Move the sliders to match a colour like "#ff8800"
// (hex colours are R, G, B written as 2-digit base-16 numbers)
function showRgb(hex) {
  sliderR.value = parseInt(hex.slice(1, 3), 16);
  sliderG.value = parseInt(hex.slice(3, 5), 16);
  sliderB.value = parseInt(hex.slice(5, 7), 16);
  updateRgbLabels();
}

// Turn R, G, B numbers into a hex colour like "#ff8800",
// because the colour wheel only understands hex
function rgbToHex(r, g, b) {
  let hex = "#";
  for (const n of [r, g, b]) {
    hex = hex + Number(n).toString(16).padStart(2, "0");
  }
  return hex;
}

// "change" happens when you close the colour wheel
wheel.addEventListener("change", function () {
  saveState(); // remember it for Undo
});

// If some text in a text box is highlighted, give back that highlight.
// Otherwise give back null (nothing).
function getHighlight() {
  const selection = window.getSelection();
  if (selection.rangeCount === 0 || selection.isCollapsed) return null;
  const range = selection.getRangeAt(0);
  const box = textBoxOf(range);
  if (box === null) return null;
  // Only count a highlight in the selected item. (A highlight can be
  // left behind in another text box after you click away from it)
  if (selectedItem === null || !selectedItem.contains(box)) return null;
  return range;
}

// Which text box is this range (highlight) in? null if none
function textBoxOf(range) {
  let node = range.commonAncestorContainer;
  // A plain piece of text isn't an element, so start from its parent
  if (node.nodeType === Node.TEXT_NODE) node = node.parentElement;
  return node.closest(".textInside");
}

// Change the whole of a text box
// (style[property] means "the style called property",
//  so style["color"] is the same as style.color)
function styleWholeBox(textBox, property, value) {
  textBox.style[property] = value;
  for (const span of textBox.querySelectorAll("span")) {
    span.style[property] = ""; // remove older ones inside it
  }
}

// Change the text's font or colour.
// property is what to change: "fontFamily" (font) or "color" (colour)
// value is what to change it to, like "Arial" or "#ff0000"
// range (optional) is a highlight to use instead of the current one
//
// What gets changed:
//   1. If some text is highlighted: just that text
//   2. If you're typing in a box (nothing highlighted): the whole box
//   3. If a box is selected (blue border): the whole box
//
// Gives back the highlight afterwards, so the colour wheel can keep
// changing the same text.
function applyStyle(property, value, range) {
  const hint = document.getElementById("homeHint");
  hint.textContent = "";
  if (!range || range.collapsed || !textBoxOf(range))
    range = getHighlight();

  // No highlight: change the whole box you're typing in, or the selected box
  if (range === null) {
    const typingIn = document.activeElement;
    if (typingIn.className === "textInside") {
      styleWholeBox(typingIn, property, value);
    } else if (
      selectedItem !== null &&
      selectedItem.classList.contains("shapeItem")
    ) {
      // A shape is selected: Colour changes its colour (fonts do nothing)
      if (property === "color") setShapeColour(selectedItem, value);
    } else if (
      selectedItem !== null &&
      selectedItem.classList.contains("textItem")
    ) {
      styleWholeBox(
        selectedItem.querySelector(".textInside"),
        property,
        value,
      );
    } else {
      hint.textContent =
        "Click a text box, or highlight some text, first.";
    }
    return null;
  }

  // If the highlight is exactly one <span> we made before,
  // just change that span (no need to make another one)
  let span = range.commonAncestorContainer;
  if (span.nodeType === Node.TEXT_NODE) span = span.parentElement;
  if (span.tagName === "SPAN" && range.toString() === span.textContent) {
    span.style[property] = value;
  } else {
    // Wrap the highlighted text in a new <span> that has the new style
    span = document.createElement("span");
    span.style[property] = value;
    span.appendChild(range.extractContents()); // cut the highlighted bit out...
    range.insertNode(span); // ...and put it back inside the span
  }

  // If the highlighted bit already had this style, remove it so the new one wins
  for (const inner of span.querySelectorAll("span")) {
    inner.style[property] = "";
  }

  // Highlight the text again, so you can try something else straight away
  const newRange = document.createRange();
  newRange.selectNodeContents(span);
  if (document.activeElement === textBoxOf(newRange)) {
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(newRange);
  }
  return newRange;
}

// B / I / U: turn bold, italic or underline on or off for the
// highlighted words (or the whole box when nothing's highlighted)
const textStyles = {
  bold: { property: "fontWeight", on: "bold", off: "normal" },
  italic: { property: "fontStyle", on: "italic", off: "normal" },
  underline: { property: "textDecoration", on: "underline", off: "none" },
};
function textStyleIsOn(name, element) {
  const look = getComputedStyle(element);
  if (name === "bold") return Number(look.fontWeight) >= 600;
  if (name === "italic") return look.fontStyle === "italic";
  // underline is set on a span or the box, so look up the family
  for (let el = element; el && el.classList; el = el.parentElement) {
    if (getComputedStyle(el).textDecorationLine.includes("underline")) return true;
    if (el.classList.contains("textInside")) break;
  }
  return false;
}
function toggleTextStyle(name) {
  const style = textStyles[name];
  const range = getHighlight();
  let element = null;
  if (range) {
    element = range.startContainer;
    if (element.nodeType === Node.TEXT_NODE) element = element.parentElement;
  } else if (document.activeElement.className === "textInside") {
    element = document.activeElement;
  } else if (selectedItem && selectedItem.classList.contains("textItem")) {
    element = selectedItem.querySelector(".textInside");
  }
  if (!element) {
    document.getElementById("homeHint").textContent =
      "Click a text box, or highlight some text, first.";
    return;
  }
  applyStyle(style.property, textStyleIsOn(name, element) ? style.off : style.on, range);
  saveState();
  showTextStyleButtons();
}
// Show which of B / I / U are on (for the selected text box)
function showTextStyleButtons() {
  const box = selectedItem && selectedItem.querySelector(".textInside");
  for (const button of document.querySelectorAll(".textStyleButton")) {
    const on = box ? textStyleIsOn(button.dataset.style, box) : false;
    button.style.background = on ? "#ffe0cc" : "";
  }
}

// ===== Tools: Cursor, Brush or Eraser =====
let tool = "brush"; // which tool is picked right now

// Cursor/Brush/Eraser buttons: pick a tool.
// The Eraser draws in white, but it never changes your colour,
// so when you go back to Brush, your colour is still there.
function setTool(name) {
  // A lifted part (Select tool)? Put it down first
  if (name !== "select") finishSelection();
  // Leaving the Curve tool with a curve half made? Draw it (don't lose it)
  if (tool === "curve" && name !== "curve" && curve.points.length >= 2) finishCurve(false);
  if (name !== "curve") curve.points = [];
  tool = name;
  if (name !== "cursor" && typeof pickSeveral !== "undefined" && pickSeveral) togglePickSeveral(false); // (items.js)

  // Make the picked tool's button bold
  document.getElementById("cursorTool").style.fontWeight =
    name === "cursor" ? "bold" : "normal";
  document.getElementById("brushTool").style.fontWeight =
    name === "brush" ? "bold" : "normal";
  document.getElementById("eraserTool").style.fontWeight =
    name === "eraser" ? "bold" : "normal";
  document.getElementById("fillTool").style.fontWeight =
    name === "fill" ? "bold" : "normal";
  document.getElementById("pickerTool").style.fontWeight =
    name === "picker" ? "bold" : "normal";
  document.getElementById("curveTool").style.fontWeight =
    name === "curve" ? "bold" : "normal";
  document.getElementById("selectTool").style.fontWeight =
    name === "select" ? "bold" : "normal";
  document.getElementById("smudgeTool").style.fontWeight =
    name === "smudge" ? "bold" : "normal";
  document.getElementById("blurTool").style.fontWeight =
    name === "blur" ? "bold" : "normal";
  // (the new tools, moretools.js)
  for (const [id, toolName] of [["lassoFillTool", "lassofill"], ["cloneTool", "clone"], ["lightenTool", "lighten"], ["darkenTool", "darken"]])
    document.getElementById(id).style.fontWeight = name === toolName ? "bold" : "normal";
  document.getElementById("cloneOptions").style.display = name === "clone" ? "inline-flex" : "none";
  if (name !== "clone") clonePicking = false;
  showCloneMark(cloneSource ? cloneSource.x : 0, cloneSource ? cloneSource.y : 0);
  // The paint bucket's own options (Gradient) only show when it's picked
  document.getElementById("bucketOptions").style.display = name === "fill" ? "inline-flex" : "none";
  showCurve(); // (the Curve tool's preview and its bar)

  // Brush and Eraser show a crosshair, Cursor shows the normal arrow
  // (or a hand, when there's more page to drag into view)
  stage.style.cursor = name === "cursor" ? "" : "crosshair";
  updatePanPointer();

  // Text boxes and shapes can only be clicked with the Cursor tool.
  // pointerEvents "none" makes clicks go straight through to the canvas.
  for (const item of document.querySelectorAll(".canvasItem")) {
    item.style.pointerEvents = name === "cursor" ? "auto" : "none";
  }
  // No joining dot for the eraser
  if (name !== "brush") hideDot();
  // Switching to Brush or Eraser stops any typing and un-selects the item
  if (name !== "cursor") {
    if (document.activeElement.className === "textInside") {
      document.activeElement.blur();
    }
    selectItem(null);
  }
  updateAllBorders();
}

// ===== Selected text box =====
// The text box you last clicked, dragged or resized.
// Font and Colour (in the Properties panel) change the whole of this box
// when no text is highlighted.
let selectedItem = null;
// Everything selected (Shift+click or a selection box picks several).
// selectedItem is the main one (its Properties show)
const selectedSet = new Set();

function selectItem(item) {
  // A different item: forget any highlight saved for the colour wheel
  if (item !== selectedItem) savedRange = null;
  selectedItem = item;
  selectedSet.clear();
  if (item) selectedSet.add(item);
  // Grouped? Then the whole group is selected
  for (const other of groupOf(item)) selectedSet.add(other);
  updateAllBorders();

  // Small screens start with a narrow panel. When you select
  // something, open it up so you can see the Properties
  const panel = document.getElementById("leftPanel");
  if (item !== null && panel.offsetWidth < 150 && window.innerWidth >= 700)
    panel.style.width = "180px";
}

// Shift+click: add an item (or its whole group) to the selection, or take it out
function toggleInSelection(item) {
  const members = groupOf(item).length > 0 ? groupOf(item) : [item];
  if (selectedSet.has(item)) {
    for (const m of members) selectedSet.delete(m);
    if (!selectedSet.has(selectedItem)) selectedItem = Array.from(selectedSet).pop() || null;
  } else {
    for (const m of members) selectedSet.add(m);
    selectedItem = item;
  }
  updateAllBorders();
}

// ----- Group and lock -----
// Every item in the same group as this one (including it)
function groupOf(item) {
  if (!item || !item.dataset.group) return [];
  return Array.from(document.querySelectorAll(".canvasItem")).filter(function (other) {
    return other.dataset.group === item.dataset.group;
  });
}
function groupSelection() {
  const items = selectedItems();
  if (items.length < 2) return;
  const group = "g" + randomText().slice(0, 8);
  for (const item of items) item.dataset.group = group;
  updateAllBorders();
  saveState();
}
function ungroupSelection() {
  for (const item of selectedItems()) item.dataset.group = "";
  updateAllBorders();
  saveState();
}
// Lock or unlock what's selected (all locked = unlock them)
function toggleLock() {
  const items = selectedItems();
  if (items.length === 0) return;
  const lock = !items.every(function (item) {
    return item.dataset.locked === "yes";
  });
  for (const item of items) item.dataset.locked = lock ? "yes" : "";
  updateAllBorders();
  saveState();
}
function isLocked(item) {
  return item.dataset.locked === "yes";
}
// Everything selected, back first (still on the canvas)
function selectedItems() {
  return stackItems().filter(function (el) {
    return selectedSet.has(el);
  });
}
// Ctrl+A: select every item
function selectAllItems() {
  const all = Array.from(document.querySelectorAll(".canvasItem"));
  if (all.length === 0) return;
  if (tool !== "cursor") setTool("cursor");
  selectedSet.clear();
  for (const item of all) selectedSet.add(item);
  selectedItem = all[all.length - 1];
  updateAllBorders();
}

// ----- Copy, paste, duplicate -----
// The copied items stay here (in this tab), so you can paste them
// into another drawing too
let copiedItems = null; // { items: [item data], pictures: { name: picture } }
let pasteCount = 0; // each paste goes a bit further along
function copyData(items) {
  const pictures = {};
  const data = items.map(function (item) {
    const d = itemToData(item);
    if (d.kind === "image") pictures[d.picture] = pictureStore[d.picture];
    return d;
  });
  return { items: data, pictures };
}
function copySelection() {
  const items = selectedItems();
  if (items.length === 0) return false;
  copiedItems = copyData(items);
  pasteCount = 0;
  document.getElementById("homeHint").textContent =
    "Copied " + items.length + (items.length === 1 ? " item." : " items.");
  return true;
}
// Put copies on the canvas, a little further along, and select them
function placeCopies(copied, step) {
  Object.assign(pictureStore, copied.pictures);
  const made = [];
  const newGroups = {};
  for (const original of copied.items) {
    const data = JSON.parse(JSON.stringify(original));
    data.id = newItemId(); // a new item, with its own name
    if (data.group) data.group = newGroups[data.group] = newGroups[data.group] || "g" + randomText().slice(0, 8);
    data.locked = ""; // copies start unlocked
    data.left = parseFloat(data.left) + 20 * step + "px";
    data.top = parseFloat(data.top) + 20 * step + "px";
    made.push(dataToItem(data));
  }
  setTool("cursor");
  selectedSet.clear();
  for (const item of made) selectedSet.add(item);
  selectedItem = made[made.length - 1] || null;
  updateAllBorders();
  saveState();
}
function pasteItems() {
  if (!copiedItems || copiedItems.items.length === 0) {
    document.getElementById("homeHint").textContent = "Copy something first.";
    return;
  }
  placeCopies(copiedItems, ++pasteCount);
}
function duplicateSelection() {
  const items = selectedItems();
  if (items.length > 0) placeCopies(copyData(items), 1);
}
// Is the person typing somewhere? Then keys and Ctrl+C are for that
function isTyping() {
  const active = document.activeElement;
  return active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);
}
document.addEventListener("copy", function (event) {
  if (currentScreen !== "editor" || isTyping() || anyDialogOpen()) return;
  if (copySelection()) event.preventDefault();
});
document.addEventListener("cut", function (event) {
  if (currentScreen !== "editor" || isTyping() || anyDialogOpen()) return;
  if (copySelection()) {
    event.preventDefault();
    deleteSelected();
  }
});
// Paste: a picture you copied somewhere else (like a screenshot)
// becomes a photo; otherwise, the items you copied here
document.addEventListener("paste", function (event) {
  if (currentScreen !== "editor" || isTyping() || anyDialogOpen()) return;
  const files = Array.from((event.clipboardData && event.clipboardData.files) || []);
  const picture = files.find(function (file) {
    return file.type.startsWith("image/");
  });
  event.preventDefault();
  if (picture) addPhotoFile(picture);
  else pasteItems();
});
// Ctrl+D = duplicate, Ctrl+A = select all, arrows = nudge
let nudgeTimer = null;
document.addEventListener("keydown", function (event) {
  if (currentScreen !== "editor" || isTyping() || anyDialogOpen()) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && key === "d") {
    event.preventDefault(); // (not the browser's bookmark)
    duplicateSelection();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && key === "a") {
    event.preventDefault();
    selectAllItems();
    return;
  }
  const arrows = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] };
  if (arrows[key] && selectedSet.size > 0 && tool === "cursor") {
    event.preventDefault(); // (not scrolling)
    const step = event.shiftKey ? 10 : 1;
    for (const item of selectedItems()) {
      if (isLocked(item)) continue;
      item.style.left = parseFloat(item.style.left) + arrows[key][0] * step + "px";
      item.style.top = parseFloat(item.style.top) + arrows[key][1] * step + "px";
    }
    showItemNumbers();
    // Lots of key presses in a row = one Undo step
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(saveState, 400);
  }
});

// ----- The selection box (Shift + drag on empty space) -----
let marquee = null; // { box, x, y } while drawing the box
function startMarquee(event) {
  const box = document.createElement("div");
  box.style.cssText =
    "position: fixed; z-index: 50; border: 1px dashed #0078d7; background: rgba(0, 120, 215, 0.08); pointer-events: none";
  document.body.appendChild(box);
  marquee = { box, x: event.clientX, y: event.clientY };
  moveMarquee(event);
}
function moveMarquee(event) {
  const left = Math.min(marquee.x, event.clientX);
  const top = Math.min(marquee.y, event.clientY);
  marquee.box.style.left = left + "px";
  marquee.box.style.top = top + "px";
  marquee.box.style.width = Math.abs(event.clientX - marquee.x) + "px";
  marquee.box.style.height = Math.abs(event.clientY - marquee.y) + "px";
}
function endMarquee() {
  const area = marquee.box.getBoundingClientRect();
  marquee.box.remove();
  marquee = null;
  for (const item of document.querySelectorAll(".canvasItem")) {
    const r = item.getBoundingClientRect();
    const touches = r.left < area.right && r.right > area.left && r.top < area.bottom && r.bottom > area.top;
    if (touches) {
      selectedSet.add(item);
      selectedItem = item;
    }
  }
  updateAllBorders();
}

// Show the Properties that fit what's selected:
//   nothing selected = a hint
//   shape or line    = Colour, Thickness, Size (W and H) and Rotation
//   text box         = Colour, Font, Thickness, Size (text size) and Rotation
