// The canvas: drawing layers, pages, zoom, dragging the page, panels, paint bucket, colour picker, brushes, mirror, brush size

// ===== Drawing code =====
// The drawing layer you're drawing on (there can be lots, see Layers).
// "canvas" and "pen" always mean the picked one
let canvas = document.getElementById("drawArea");
// The stage holds the canvas and every item, and zooms (see Zoom)
const stage = document.getElementById("stage");
const scroller = document.getElementById("canvasScroller");
const stageSizer = document.getElementById("stageSizer");
let zoom = 1; // 1 = 100%, 2 = 200%...
// Turning and flipping the view (only how you see it, never the drawing)
let viewAngle = 0; // degrees, clockwise
let viewFlip = false; // true = mirrored left to right
// A fixed page (like a vertical phone page): { w, h } in pixels.
// null = no page: the canvas just fills the space, like before
let currentPage = null;

// Where the mouse or finger is on the canvas, in canvas pixels
// (the same at any zoom)
// (worked out from the middle of the drawing, so it's right even when the
// view is turned or flipped)
function canvasPoint(event) {
  const place = stage.getBoundingClientRect();
  const d = canvasDelta(
    event.clientX - (place.left + place.width / 2),
    event.clientY - (place.top + place.height / 2),
  );
  return { x: canvas.width / 2 + d.x, y: canvas.height / 2 + d.y };
}
// A move on the screen (dx, dy) as a move on the drawing
function canvasDelta(dx, dy) {
  const a = (-viewAngle * Math.PI) / 180;
  let x = dx * Math.cos(a) - dy * Math.sin(a);
  const y = dx * Math.sin(a) + dy * Math.cos(a);
  if (viewFlip) x = -x;
  return { x: x / zoom, y: y / zoom };
}

// The size of the drawing (what gets saved): the page, or the space
// the canvas box has at 100%
function areaSize() {
  if (currentPage) return { w: currentPage.w, h: currentPage.h };
  const box = document.getElementById("canvasBox");
  return { w: box.clientWidth, h: box.clientHeight };
}

// Put the stage in the right place: a page sits in the middle with a
// margin round it; without a page the canvas starts at the top left
function layoutStage() {
  const w = canvas.width;
  const h = canvas.height;
  const margin = currentPage ? 40 : 0;
  const left = currentPage ? Math.max(margin, (scroller.clientWidth - w * zoom) / 2) : 0;
  const top = currentPage ? Math.max(margin, (scroller.clientHeight - h * zoom) / 2) : 0;
  stage.style.left = left + "px";
  stage.style.top = top + "px";
  stage.style.width = w + "px";
  stage.style.height = h + "px";
  if (viewAngle === 0 && !viewFlip) {
    stage.style.transformOrigin = "0 0";
    stage.style.transform = "scale(" + zoom + ")";
  } else {
    // Turned or flipped: spin round the middle of the drawing (the
    // translate keeps it where scale() alone would have put it)
    stage.style.transformOrigin = "50% 50%";
    stage.style.transform =
      "translate(" + ((zoom - 1) * w) / 2 + "px, " + ((zoom - 1) * h) / 2 + "px) rotate(" + viewAngle + "deg) scale(" + (viewFlip ? -zoom : zoom) + ", " + zoom + ")";
  }
  stage.style.setProperty("--iz", String(1 / zoom)); // (handles stay the same size on screen, items.js)
  showViewLabel();
  showGuides();
  if (typeof showRuler === "function") showRuler(); // (ruler.js loads later)
  showFloating(); // (a lifted part's handles stay the same size)
  stageSizer.style.width = left + w * zoom + margin + "px";
  stageSizer.style.height = top + h * zoom + margin + "px";
  // Scroll bars only when there's more to see
  scroller.style.overflow = currentPage || zoom > 1 ? "auto" : "hidden";
  stage.style.boxShadow = currentPage ? "0 4px 22px rgba(120, 40, 0, 0.18)" : "";
  updatePanPointer();
  document.getElementById("zoomLabel").textContent = Math.round(zoom * 100) + "%";
  if (document.getElementById("mirrorMode").value !== "off") showMirrorGuides();
  for (const el of document.querySelectorAll(".commentPin, .cursorTag"))
    el.style.transform = "scale(" + 1 / zoom + ")";
}
let pen = canvas.getContext("2d"); // the "pen" we draw with
let drawing = false; // is the mouse button held down?

// Make sure the canvas is big enough to fill its box.
// The canvas only ever gets BIGGER, never smaller. If the box gets
// smaller (like when you make a panel bigger), the extra part of the
// canvas is just hidden, so you never lose any of your drawing.
// minWidth / minHeight (optional): make it at least this big too,
// like when opening a saved drawing that's bigger than the screen
function fitCanvas(minWidth, minHeight) {
  // A page keeps its own size: just keep it in the middle
  if (currentPage) {
    layoutStage();
    return;
  }
  // When zoomed out, more of the canvas shows, so it needs to be bigger
  const showsW = Math.ceil(scroller.clientWidth / Math.min(zoom, 1));
  const showsH = Math.ceil(scroller.clientHeight / Math.min(zoom, 1));
  const newWidth = Math.max(canvas.width, showsW, minWidth || 0);
  const newHeight = Math.max(canvas.height, showsH, minHeight || 0);
  if (newWidth === canvas.width && newHeight === canvas.height) {
    layoutStage();
    return; // big enough
  }

  // Every drawing layer is the same size, so they all grow together
  for (const layer of drawLayers()) resizeLayer(layer, newWidth, newHeight, true);
  layoutStage();
}

// Change a drawing layer's size. keep = keep its drawing (changing a
// canvas's size wipes it, so copy the drawing first and put it back)
function resizeLayer(layer, w, h, keep) {
  let copy = null;
  if (keep && layer.width > 0 && layer.height > 0) {
    copy = document.createElement("canvas");
    copy.width = layer.width;
    copy.height = layer.height;
    copy.getContext("2d").drawImage(layer, 0, 0);
  }
  // (on the screen too, so 1 drawing pixel = 1 screen pixel)
  layer.width = w;
  layer.height = h;
  layer.style.width = w + "px";
  layer.style.height = h + "px";
  if (copy) layer.getContext("2d").drawImage(copy, 0, 0);
  layerChanged(layer);
}

// ===== Pages =====
// Start using a page (like { w: 1080, h: 1920 }), or no page (null)
function setPage(page) {
  currentPage = page ? { w: Number(page.w), h: Number(page.h) } : null;
  zoom = 1;
  viewAngle = 0; // (a new drawing: the view starts straight)
  viewFlip = false;
  if (currentPage) {
    for (const layer of drawLayers()) resizeLayer(layer, currentPage.w, currentPage.h, false);
    zoom = fitZoom(); // the whole page fits on screen
    layoutStage();
  } else {
    // Back to "fills the space" (fitCanvas makes it the right size)
    for (const layer of drawLayers()) resizeLayer(layer, 0, 0, false);
    fitCanvas();
  }
  scroller.scrollLeft = 0;
  scroller.scrollTop = 0;
}

// ===== Zoom =====
// The zoom that fits the whole page on screen (100% without a page)
function fitZoom() {
  if (!currentPage) return 1;
  return Math.min(
    (scroller.clientWidth - 80) / currentPage.w,
    (scroller.clientHeight - 80) / currentPage.h,
    4,
  );
}
// Zoom to newZoom, keeping the spot at (screenX, screenY) still
// (the middle of the canvas box if they're left out)
function setZoom(newZoom, screenX, screenY) {
  const smallest = Math.min(0.25, fitZoom());
  newZoom = Math.max(smallest, Math.min(4, newZoom));
  const box = scroller.getBoundingClientRect();
  if (screenX === undefined) {
    screenX = box.left + scroller.clientWidth / 2;
    screenY = box.top + scroller.clientHeight / 2;
  }
  const px = screenX - box.left;
  const py = screenY - box.top;
  // Which canvas spot is under that point now?
  const spotX = (scroller.scrollLeft + px - parseFloat(stage.style.left || 0)) / zoom;
  const spotY = (scroller.scrollTop + py - parseFloat(stage.style.top || 0)) / zoom;
  zoom = newZoom;
  fitCanvas(); // (also puts the stage in place)
  // Scroll so the same spot is under that point again
  scroller.scrollLeft = spotX * zoom + parseFloat(stage.style.left || 0) - px;
  scroller.scrollTop = spotY * zoom + parseFloat(stage.style.top || 0) - py;
}
function zoomBy(times) {
  setZoom(zoom * times);
}
// The % button: fit the page on screen (or back to 100%)
function zoomToFit() {
  setZoom(fitZoom());
  if (currentPage) layoutStage();
}
// Ctrl + mouse wheel (and pinching on a laptop's touchpad)
scroller.addEventListener(
  "wheel",
  function (event) {
    if (!event.ctrlKey && !event.metaKey) return; // normal scrolling
    event.preventDefault(); // not the browser's own zoom
    setZoom(zoom * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
  },
  { passive: false },
);
// ===== Dragging the page (Cursor tool) =====
// With the Cursor tool, press on an empty part of the canvas (or the
// background round a page) and drag to move the view, like moving a
// sheet of paper. Pressing on an item still moves the item.
let panning = null; // { pointerId, x, y, left, top } while dragging

// Is there more to see than fits? (zoomed in, or a big page)
function canPan() {
  return (
    scroller.scrollWidth > scroller.clientWidth + 1 ||
    scroller.scrollHeight > scroller.clientHeight + 1
  );
}
// A ✋ when you can drag the page
function updatePanPointer() {
  const hand = tool === "cursor" && canPan();
  scroller.style.cursor = panning ? "grabbing" : hand ? "grab" : "";
}

scroller.addEventListener("pointerdown", function (event) {
  if (tool !== "cursor" || pinch) return;
  // Only empty places: the canvas itself, or round the page
  const empty =
    [scroller, stageSizer, stage].includes(event.target) ||
    event.target.classList.contains("drawLayer");
  if (!empty) return;
  if (event.button !== undefined && event.button !== 0) return; // left button only
  // Shift + drag: draw a box to select everything it touches
  if (event.shiftKey) {
    event.preventDefault();
    startMarquee(event);
    scroller.setPointerCapture(event.pointerId);
    return;
  }
  selectItem(null); // pressing on empty space un-selects (like before)
  if (!canPan()) return;
  event.preventDefault();
  panning = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    left: scroller.scrollLeft,
    top: scroller.scrollTop,
  };
  scroller.setPointerCapture(event.pointerId); // keep getting moves
  updatePanPointer();
});
scroller.addEventListener("pointermove", function (event) {
  if (marquee) {
    moveMarquee(event);
    return;
  }
  if (!panning || event.pointerId !== panning.pointerId) return;
  scroller.scrollLeft = panning.left - (event.clientX - panning.x);
  scroller.scrollTop = panning.top - (event.clientY - panning.y);
});
function stopPanning(event) {
  if (marquee) {
    endMarquee();
    return;
  }
  if (!panning || (event && event.pointerId !== panning.pointerId)) return;
  panning = null;
  updatePanPointer();
}
scroller.addEventListener("pointerup", stopPanning);
scroller.addEventListener("pointercancel", stopPanning);

// Two fingers on a phone or iPad: pinch to zoom, move to scroll
let pinch = null;
function fingers(event) {
  const a = event.touches[0];
  const b = event.touches[1];
  return {
    gap: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
    x: (a.clientX + b.clientX) / 2,
    y: (a.clientY + b.clientY) / 2,
  };
}
scroller.addEventListener(
  "touchstart",
  function (event) {
    if (event.touches.length !== 2) return;
    event.preventDefault();
    cancelStroke(); // the first finger started a line: that wasn't meant
    panning = null; // or started dragging the page
    const now = fingers(event);
    pinch = { gap: now.gap, zoom, x: now.x, y: now.y };
  },
  { passive: false },
);
scroller.addEventListener(
  "touchmove",
  function (event) {
    if (!pinch || event.touches.length !== 2) return;
    event.preventDefault();
    const now = fingers(event);
    setZoom((pinch.zoom * now.gap) / pinch.gap, now.x, now.y);
    scroller.scrollLeft -= now.x - pinch.x;
    scroller.scrollTop -= now.y - pinch.y;
    pinch.x = now.x;
    pinch.y = now.y;
  },
  { passive: false },
);
scroller.addEventListener("touchend", function (event) {
  if (event.touches.length < 2) pinch = null;
});
// (fitCanvas runs whenever the canvas's box changes size: see start.js)

// ===== Resizable panels =====
// Drag a splitter bar to make its panel bigger or smaller.
//   splitter = the bar you drag
//   panel    = the panel that changes size
//   side     = "left" (drag left/right) or "bottom" (drag up/down)
function makeSplitter(splitter, panel, side) {
  splitter.addEventListener("pointerdown", function (event) {
    event.preventDefault();
    splitter.setPointerCapture(event.pointerId);
    const startMouse = side === "left" ? event.clientX : event.clientY;
    const startSize =
      side === "left" ? panel.offsetWidth : panel.offsetHeight;

    function onMove(e) {
      if (side === "left") {
        // Dragging right makes the left panel wider
        const size = startSize + (e.clientX - startMouse);
        // Keep it between 40px and half the window
        panel.style.width =
          Math.max(40, Math.min(window.innerWidth / 2, size)) + "px";
      } else {
        // Dragging UP makes the bottom panel taller, so it's minus
        const size = startSize - (e.clientY - startMouse);
        panel.style.height =
          Math.max(40, Math.min(window.innerHeight / 2, size)) + "px";
      }
    }

    function onUp() {
      splitter.removeEventListener("pointermove", onMove);
      splitter.removeEventListener("pointerup", onUp);
    }

    splitter.addEventListener("pointermove", onMove);
    splitter.addEventListener("pointerup", onUp);
  });
}
makeSplitter(
  document.getElementById("leftSplitter"),
  document.getElementById("leftPanel"),
  "left",
);
makeSplitter(
  document.getElementById("bottomSplitter"),
  document.getElementById("bottomPanel"),
  "bottom",
);

// Touch screens: make the splitter bars wider, so a finger can grab them
if (window.matchMedia("(pointer: coarse)").matches) {
  const left = document.getElementById("leftSplitter");
  left.style.width = "20px";
  left.style.background =
    "linear-gradient(to right, transparent 8px, #f3c9b2 8px, #f3c9b2 12px, transparent 12px)";
  const bottom = document.getElementById("bottomSplitter");
  bottom.style.height = "20px";
  bottom.style.background =
    "linear-gradient(to bottom, transparent 8px, #f3c9b2 8px, #f3c9b2 12px, transparent 12px)";
}

// Small screens (like phones): start the chat panel small, so there's
// more room to draw (you can still drag it bigger). The left panel
// slides in from the side instead (the layers button, responsive.css)
if (window.innerWidth < 700) {
  document.getElementById("bottomPanel").style.height = "50px";
}
// Phones: show or hide the Properties and Layers panel (show = true/false,
// or leave it out to swap)
function toggleSidePanel(show) {
  const open = show === undefined ? !document.body.classList.contains("sidePanelOpen") : show;
  if (open) {
    toggleEditorMore(false);
    toggleToolSheet(false);
    toggleEditorChat(false);
  }
  document.body.classList.toggle("sidePanelOpen", open);
  document.getElementById("panelButton").classList.toggle("on", open);
}

// ===== Phones and tablets: the editor's menus and sheets (css/editor.css) =====
// One of them open at a time. show = true/false, or leave it out to swap.
// ⋯ More: Clear, Notifications, Chat, Share, Save Picture
function toggleEditorMore(show) {
  const open = show === undefined ? !document.body.classList.contains("editorMoreOpen") : show;
  if (open) {
    toggleToolSheet(false);
    toggleEditorChat(false);
  }
  document.body.classList.toggle("editorMoreOpen", open);
  document.getElementById("editorMoreButton").setAttribute("aria-expanded", String(open));
}
// The colour button in the tool dock: colour, size, opacity, background
function toggleToolSheet(show) {
  const open = show === undefined ? !document.body.classList.contains("toolSheetOpen") : show;
  if (open) {
    toggleEditorMore(false);
    toggleEditorChat(false);
  }
  document.body.classList.toggle("toolSheetOpen", open);
  document.getElementById("dockColour").setAttribute("aria-expanded", String(open));
}
// The chat, as a sheet over the bottom of the drawing
function toggleEditorChat(show) {
  const open = show === undefined ? !document.body.classList.contains("editorChatOpen") : show;
  if (open) {
    toggleEditorMore(false);
    toggleToolSheet(false);
  }
  document.body.classList.toggle("editorChatOpen", open);
  if (open) {
    const list = document.getElementById("messageList");
    if (list) list.scrollTop = list.scrollHeight; // (the newest messages)
  }
}
// A press anywhere else closes the menu and the colour sheet (a press on
// the drawing too, so you can draw straight away)
document.addEventListener(
  "pointerdown",
  function (event) {
    const b = document.body.classList;
    if (!b.contains("editorMoreOpen") && !b.contains("toolSheetOpen")) return;
    if (event.target.closest("#editorMore, #editorMoreButton, #homeOptions, dialog")) return;
    toggleEditorMore(false);
    toggleToolSheet(false);
  },
  true,
);
// Picking something in the ⋯ menu closes it
document.getElementById("editorMore").addEventListener("click", function (event) {
  if (event.target.closest("button")) toggleEditorMore(false);
});
// ===== Computers: the right-hand panel's tabs (css/editor.css) =====
// Layers (the Properties and Layers panel) or Chat (the chat panel)
function showSideTab(name) {
  const chat = name === "chat";
  document.body.classList.toggle("sideChat", chat);
  document.getElementById("sideTabLayers").setAttribute("aria-selected", String(!chat));
  document.getElementById("sideTabChat").setAttribute("aria-selected", String(chat));
  if (chat) {
    const list = document.getElementById("messageList");
    if (list) list.scrollTop = list.scrollHeight; // (the newest messages)
  }
}

// ===== Tablets and computers: the tool strip starts under the top bar =====
// The tool strip on the left (css/editor.css) is stuck to the side of the
// screen, starting just under the top bar and the options bar. Their height
// changes (the Insert or Tools row opens, a narrow window wraps them), so
// it's measured here
new ResizeObserver(function () {
  const bottom = document.querySelector(".studio-top").getBoundingClientRect().bottom;
  document.documentElement.style.setProperty("--editor-top", Math.max(0, Math.round(bottom)) + "px");
}).observe(document.querySelector(".studio-top"));

// Phones: more tools past the edge of the dock? Its end fades (css/editor.css)
function showDockMore() {
  const row = document.getElementById("toolRow");
  row.classList.toggle("moreRight", window.matchMedia("(max-width: 599px)").matches && row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
}
document.getElementById("toolRow").addEventListener("scroll", showDockMore, { passive: true });
window.addEventListener("resize", showDockMore);
new ResizeObserver(showDockMore).observe(document.getElementById("toolRow"));

// The dock's colour button shows the colour you're drawing with
function showDockColour() {
  document.getElementById("dockColourDot").style.background = document.getElementById("brushColour").value;
}
document.getElementById("brushColour").addEventListener("input", showDockColour);
document.getElementById("brushColour").addEventListener("change", showDockColour);
showDockColour();

// Presses on an item (with the Cursor tool) are the item's, not ours
function onItem(event) {
  return event.target.closest && event.target.closest(".canvasItem, .commentPin, .cursorTag, .floatSel") !== null;
}

// Mouse pressed: start a new line where the mouse is.
// (The stage gets the presses: drawing layers and, with the Brush,
// items let clicks go straight through to it)
stage.addEventListener("pointerdown", function (event) {
  if (onItem(event)) return;
  // If we're placing a text box or shape, put it here instead of drawing
  if (placing !== null) {
    const what = placing;
    placing = null;
    event.preventDefault(); // stop this click from un-focusing the box
    document.getElementById("insertHint").textContent = "";
    const spot = canvasPoint(event);
    if (what === "comment") {
      addCommentAt(spot.x, spot.y);
      return;
    }
    if (what === "text") makeTextBox(spot.x, spot.y);
    else if (what.startsWith("sticker:"))
      makeSticker(what.slice(8), spot.x, spot.y);
    else makeShape(what, spot.x, spot.y);
    return;
  }
  // Cursor tool + clicked on empty canvas = un-select the text box
  if (tool === "cursor" && !event.shiftKey) selectItem(null);
  // Paint bucket and colour picker: one click does it
  if (tool === "fill") {
    const spot = canvasPoint(event);
    rememberColour();
    // Gradient: drag to say which way it goes (see gradientDrag)
    if (document.getElementById("bucketGradient").checked) {
      gradientDrag = { from: spot, to: spot, pointer: event.pointerId };
      showGradientGuide();
      return;
    }
    paintBucket(Math.floor(spot.x), Math.floor(spot.y));
    return;
  }
  if (tool === "picker") {
    const spot = canvasPoint(event);
    pickColour(Math.floor(spot.x), Math.floor(spot.y));
    return;
  }
  if (tool === "brush") rememberColour(); // (for Recent colours)
  // Select tool: draw a loop round part of the drawing (see select.js)
  if (tool === "select") {
    selectPointerDown(event);
    return;
  }
  // Curve tool: add or move a point (see curve.js)
  if (tool === "curve") {
    curvePointerDown(event);
    return;
  }
  // Lasso fill: draw round an area to fill it (see moretools.js)
  if (tool === "lassofill") {
    lassoFillDown(event);
    return;
  }
  // Clone: Alt+click picks where to copy from (see moretools.js)
  if (tool === "clone" && clonePickSource(event, canvasPoint(event))) return;
  // Only draw with the tools that work like brushes
  if (!["brush", "eraser", "smudge", "blur", "lighten", "darken", "clone"].includes(tool)) return;
  // Already drawing with one finger? Ignore a second finger
  if (drawing) return;
  // The picked layer is hidden: drawing on it would be invisible
  if (canvas.dataset.hidden === "yes") {
    document.getElementById("homeHint").textContent =
      "The layer you're drawing on is hidden. Press the eye button next to it in Layers to show it.";
    return;
  }

  // Phones and tablets "lock" a finger to the thing it first touched,
  // so it keeps drawing even after the finger slides off the canvas.
  // Unlock it, so leaving the canvas stops the line (like a mouse)
  if (stage.hasPointerCapture(event.pointerId)) {
    stage.releasePointerCapture(event.pointerId);
  }

  drawing = true;
  drawingPointer = event.pointerId; // remember which finger/mouse this is
  startGlass(); // (only if the brush is see-through)
  straight = false;
  const spot = rulerPoint(canvasPoint(event), true); // (along the ruler, if you start on it)
  startX = spot.x;
  startY = spot.y;
  // Touch screens can't hover, so the blue dot never showed.
  // Check for a nearby line end now, at the moment you press
  if (snapPoint === null) {
    checkForLineEnd(startX, startY, event.pointerType);
  }
  // Blue dot showing? Start exactly at that line's end, so they join up
  if (snapPoint !== null) {
    startX = snapPoint.x;
    startY = snapPoint.y;
  }
  hideDot();
  lastX = startX;
  lastY = startY;
  strokePath = [{ x: startX, y: startY }]; // (for Perfect shapes)
  shaped = false;
  // Take a "photo" of the canvas before this line, so we can
  // rub the wobbly line out later if it turns into a straight one
  takeBefore();

  // Draw a dot where you pressed, so a click (without moving) still
  // leaves a mark (in the brush's own style, mirrored if Mirror is on)
  setPen();
  rawX = startX;
  rawY = startY;
  lastWidth = brushWidth(event);
  paintDab(startX, startY, brushWidth(event));
  timerX = startX;
  timerY = startY;
  restartStillTimer();
});

// Mouse moved: if drawing, draw a line to the new spot
stage.addEventListener("pointermove", function (event) {
  // Not drawing? Check if the mouse is near the end of a line
  if (!drawing) {
    const spot = canvasPoint(event);
    checkForLineEnd(spot.x, spot.y, event.pointerType);
    return;
  }
  // A different finger from the one drawing? Ignore it
  if (event.pointerId !== drawingPointer) return;
  // Already turned into a perfect shape: it stays as it is until you let go
  if (shaped) return;
  // When you move fast, the browser saves up several positions and sends
  // them together. Use every one, so quick lines follow the mouse exactly
  // (not just the last one, which would cut corners)
  const all = !straight && event.getCoalescedEvents ? event.getCoalescedEvents() : [];
  const list = all.length > 0 ? all : [event];
  // A fast mouse sends positions about 1 pixel apart: skip ones too close
  // to see a difference (the last one always counts, so the line ends
  // right where the mouse is). Fewer, slightly longer pieces = much faster
  const tiny = Math.max(1, Number(document.getElementById("brushSize").value) * 0.1);
  list.forEach(function (one, k) {
    const spot = rulerPoint(canvasPoint(one), false);
    if (k < list.length - 1 && Math.hypot(spot.x - rawX, spot.y - rawY) < tiny) return;
    moveLineTo(spot, one);
  });
  // Smoothing makes the line trail a little: let it catch up (see catchUpLine)
  if (!straight && !catchUpFrame) catchUpFrame = requestAnimationFrame(catchUpLine);
});

// Draw the line on to this spot
function moveLineTo(spot, event) {
  // Ignore "moves" that didn't really move
  if (spot.x === rawX && spot.y === rawY) return;
  rawX = spot.x;
  rawY = spot.y;
  lastWidth = brushWidth(event);
  // Smoothing: the line only goes part of the way to the mouse each
  // time, so shakes even out (the line "follows" a little behind)
  const smooth = Number(document.getElementById("smoothing").value);
  if (smooth > 0 && !straight) {
    const follow = 1 - smooth * 0.085;
    spot.x = lastX + (spot.x - lastX) * follow;
    spot.y = lastY + (spot.y - lastY) * follow;
  }
  const fromX = lastX;
  const fromY = lastY;
  lastX = spot.x;
  lastY = spot.y;
  setPen();

  if (straight) {
    // Already a straight line: keep it straight, with the end
    // following the mouse
    drawStraightLine();
  } else {
    // Normal drawing: add a bit more line
    paintSegment(fromX, fromY, lastX, lastY, lastWidth);
    strokePath.push({ x: lastX, y: lastY });
    // You moved, so start counting the 2 seconds again. Fingers
    // always wobble a little, so tiny moves (under 5px) don't count
    if (Math.hypot(lastX - timerX, lastY - timerY) >= 5) {
      timerX = lastX;
      timerY = lastY;
      restartStillTimer();
    }
  }
}

// Catching up: with Smoothing on, the line stops a little short of the
// mouse. Every screen refresh (about 60 times a second) it moves on part
// of the way, until it reaches the mouse, even when you've stopped moving
let catchUpFrame = null;
let lastWidth = 1; // how thick the line was at the last move
function catchUpLine() {
  catchUpFrame = null;
  if (!drawing || straight || shaped) return;
  const gap = Math.hypot(rawX - lastX, rawY - lastY);
  if (gap < 0.5) return; // there
  const smooth = Number(document.getElementById("smoothing").value);
  const follow = Math.max(0.35, 1 - smooth * 0.085);
  const fromX = lastX;
  const fromY = lastY;
  // (very close: just finish, so it doesn't creep for ever)
  lastX = gap < 1.5 ? rawX : lastX + (rawX - lastX) * follow;
  lastY = gap < 1.5 ? rawY : lastY + (rawY - lastY) * follow;
  setPen();
  paintSegment(fromX, fromY, lastX, lastY, lastWidth);
  strokePath.push({ x: lastX, y: lastY });
  catchUpFrame = requestAnimationFrame(catchUpLine);
}

// Stop drawing when:
//   pointerup     = you let go of the mouse button / lift your finger
//   pointerleave  = the mouse or finger leaves the canvas. The line
//                   stays stopped, even if you come back still pressing
//   pointercancel = the phone/tablet interrupts the touch (like a
//                   pop-up or a palm touching the screen)
stage.addEventListener("pointerup", stopDrawing);
stage.addEventListener("pointerleave", stopDrawing);
stage.addEventListener("pointercancel", stopDrawing);

let drawingPointer = null; // which mouse/finger is drawing
let timerX, timerY; // where the 2-second timer was last restarted

// Rub out the line being drawn (a pinch started instead)
function cancelStroke() {
  if (!drawing) return;
  drawing = false;
  clearTimeout(stillTimer);
  putBefore();
  endGlass(false);
  hideDot();
}

// ----- See-through brush -----
let glass = null; // { canvas, layer, opacity } while drawing see-through
function brushOpacity() {
  return Number(document.getElementById("brushOpacity").value) / 100;
}
function showOpacity() {
  document.getElementById("opacityShow").textContent =
    document.getElementById("brushOpacity").value + "%";
  document.getElementById("sizePreview").style.opacity = brushOpacity();
}
function startGlass() {
  let opacity = brushOpacity();
  if (tool === "brush" && brushType() === "highlighter") opacity = opacity * 0.4;
  if (tool === "brush" && brushType() === "watercolour") opacity = opacity * 0.5;
  const glows = tool === "brush" && (brushes[brushType()] || {}).glow;
  // Alpha lock: paint on a sheet, then put it down only where the
  // layer already has paint ("source-atop")
  const locked = canvas.dataset.alphaLock === "yes";
  const needsSheet = (tool === "brush" && (brushes[brushType()] || {}).glass) || locked;
  if (tool !== "brush" || (opacity >= 1 && !needsSheet && !glows)) return;
  const sheet = document.createElement("canvas");
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  sheet.style.cssText =
    "position: absolute; left: 0; top: 0; pointer-events: none; width: " +
    canvas.width + "px; height: " + canvas.height + "px; opacity: " + opacity;
  canvas.after(sheet); // just above the layer you're drawing on
  glass = { canvas: sheet, layer: canvas, opacity, locked };
  // Glowing brushes: the glow is added once, when you let go (blurring
  // every little piece as you draw is very slow). While you draw, the
  // browser shows it cheaply on the sheet
  const brush = brushes[brushType()] || {};
  if (brush.glow) {
    const colour = document.getElementById("brushColour").value;
    const blur = brush.glow(Number(document.getElementById("brushSize").value));
    glass.glow = { colour, blur };
    sheet.style.filter = "drop-shadow(0 0 " + blur / 2 + "px " + colour + ")";
  }
  canvas = sheet; // draw on the glass for now
  pen = sheet.getContext("2d");
}
// keep = put the glass's line onto the layer (false = throw it away)
function endGlass(keep) {
  if (!glass) return;
  const layer = glass.layer;
  if (keep) {
    const layerPen = layer.getContext("2d");
    layerPen.save();
    layerPen.globalCompositeOperation = glass.locked ? "source-atop" : "source-over";
    layerPen.globalAlpha = glass.opacity;
    if (glass.glow) {
      // (the glow is a blurred copy underneath, in the brush colour)
      layerPen.shadowColor = glass.glow.colour;
      layerPen.shadowBlur = glass.glow.blur;
    }
    // Only copy the part that was painted on (with room for the brush
    // and the glow): much quicker than the whole sheet, especially with a glow
    const b = stroke.box;
    const room = b ? b.w * 3 + (glass.glow ? glass.glow.blur * 2 : 0) + 4 : 0;
    const left = b ? Math.max(0, Math.floor(b.left - room)) : 0;
    const top = b ? Math.max(0, Math.floor(b.top - room)) : 0;
    const right = b ? Math.min(layer.width, Math.ceil(b.right + room)) : layer.width;
    const bottom = b ? Math.min(layer.height, Math.ceil(b.bottom + room)) : layer.height;
    if (right > left && bottom > top)
      layerPen.drawImage(glass.canvas, left, top, right - left, bottom - top, left, top, right - left, bottom - top);
    layerPen.restore();
  }
  glass.canvas.remove();
  glass = null;
  canvas = layer;
  pen = layer.getContext("2d");
}

function stopDrawing(event) {
  // A different finger from the one drawing? Ignore it
  if (drawing && event && event.pointerId !== drawingPointer) return;
  clearTimeout(stillTimer); // don't straighten after you let go
  // Remember both ends of the line you just drew (if you drew one).
  // Not for the eraser (white), because that isn't really a line
  const isEraser = tool === "eraser";
  if (drawing && !isEraser && (lastX !== startX || lastY !== startY)) {
    lineEnds.push({ x: startX, y: startY });
    lineEnds.push({ x: lastX, y: lastY });
  }
  // Smoothing lags a little behind: finish the line where you let go
  if (drawing && !straight && !shaped && (rawX !== lastX || rawY !== lastY)) {
    setPen();
    paintSegment(lastX, lastY, rawX, rawY, Number(document.getElementById("brushSize").value));
    lastX = rawX;
    lastY = rawY;
  }
  // Drew something (a dot, line or eraser stroke)? Remember it for Undo.
  // Every press draws at least a dot, so this is any press
  const drewSomething = drawing;
  drawing = false;
  hideDot();
  // Whole-line brushes: draw it one last time, finished (with a tapered end)
  const brush = brushes[brushType()];
  if (drewSomething && tool === "brush" && brush && brush.whole && glass) {
    setPen();
    drawWhole(brush, true);
  }
  endGlass(true); // a see-through line goes onto the layer now
  if (drewSomething) {
    layerChanged(canvas);
    saveState();
  }
}

// ===== Paint bucket =====
// Fills the area you click with the colour (and opacity), on the layer
// you're drawing on. The area ends where the colour changes, like at
// a line. Small differences (up to "fillTolerance") count as the same
// colour, so soft line edges don't leave gaps.
const fillTolerance = 48;
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
// ----- Gradient fill: press in the area, drag the way it should go -----
let gradientDrag = null; // { from, to } while dragging
const gradientGuide = document.createElementNS("http://www.w3.org/2000/svg", "svg");
gradientGuide.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; z-index: 6; overflow: visible";
function showGradientGuide() {
  if (!gradientDrag) {
    gradientGuide.remove();
    return;
  }
  const { from, to } = gradientDrag;
  gradientGuide.setAttribute("width", canvas.width);
  gradientGuide.setAttribute("height", canvas.height);
  const r = 5 / zoom;
  gradientGuide.innerHTML =
    '<line x1="' + from.x + '" y1="' + from.y + '" x2="' + to.x + '" y2="' + to.y + '" stroke="#7860d8" stroke-width="' + 2 / zoom + '" stroke-dasharray="' + 6 / zoom + '"/>' +
    '<circle cx="' + from.x + '" cy="' + from.y + '" r="' + r + '" fill="' + document.getElementById("brushColour").value + '" stroke="white" stroke-width="' + 2 / zoom + '"/>' +
    '<circle cx="' + to.x + '" cy="' + to.y + '" r="' + r + '" fill="' + document.getElementById("bucketColour2").value + '" stroke="white" stroke-width="' + 2 / zoom + '"/>';
  stage.appendChild(gradientGuide);
}
stage.addEventListener("pointermove", function (event) {
  if (!gradientDrag || event.pointerId !== gradientDrag.pointer) return;
  gradientDrag.to = canvasPoint(event);
  showGradientGuide();
});
document.addEventListener("pointerup", function (event) {
  if (!gradientDrag || event.pointerId !== gradientDrag.pointer) return;
  const { from, to } = gradientDrag;
  gradientDrag = null;
  showGradientGuide();
  paintBucket(Math.floor(from.x), Math.floor(from.y), to);
});

// gradientTo (optional): fill with a gradient from (x, y) to there, from
// your colour to the second colour. A tiny drag: top to bottom of the area
function paintBucket(x, y, gradientTo) {
  if (canvas.dataset.hidden === "yes") return;
  const w = canvas.width;
  const h = canvas.height;
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const image = pen.getImageData(0, 0, w, h);
  const dots = image.data;
  const start = (y * w + x) * 4;
  const from = [dots[start], dots[start + 1], dots[start + 2], dots[start + 3]];
  const rgb = hexToRgb(document.getElementById("brushColour").value);
  const to = [rgb[0], rgb[1], rgb[2], Math.round(brushOpacity() * 255)];
  if (!gradientTo && from.every(function (v, i) { return v === to[i]; })) return; // already that colour
  // Is this dot close to the colour we started on?
  function same(i) {
    // see-through dots all count as "empty", whatever their colour
    if (from[3] === 0 && dots[i + 3] <= fillTolerance) return true;
    return (
      Math.abs(dots[i] - from[0]) +
        Math.abs(dots[i + 1] - from[1]) +
        Math.abs(dots[i + 2] - from[2]) +
        Math.abs(dots[i + 3] - from[3]) <=
      fillTolerance * 2
    );
  }
  // Find the area row by row ("scanline"): fast enough for big pictures
  const done = new Uint8Array(w * h);
  const areaBox = { left: x, right: x, top: y, bottom: y };
  const todo = [[x, y]];
  while (todo.length > 0) {
    const [px, py] = todo.pop();
    let left = px;
    while (left > 0 && !done[py * w + left - 1] && same((py * w + left - 1) * 4)) left--;
    let right = px;
    while (right < w - 1 && !done[py * w + right + 1] && same((py * w + right + 1) * 4)) right++;
    for (let cx = left; cx <= right; cx++) {
      const n = py * w + cx;
      if (done[n]) continue;
      done[n] = 1;
      areaBox.left = Math.min(areaBox.left, cx);
      areaBox.right = Math.max(areaBox.right, cx);
      areaBox.top = Math.min(areaBox.top, py);
      areaBox.bottom = Math.max(areaBox.bottom, py);
      for (const ny of [py - 1, py + 1]) {
        if (ny < 0 || ny >= h) continue;
        const m = ny * w + cx;
        if (!done[m] && same(m * 4)) todo.push([cx, ny]);
      }
    }
  }
  // The edge of the area: a line's edge is soft (dots that are part line,
  // part background, so the paper shows through them). Filling only up to
  // them left a thin pale ring inside the line. Instead, those dots (up to
  // 2 deep, stopping at the solid middle of the line) are mixed again:
  // part line, part your colour. Found now, coloured after the area
  const pm = function (i) {
    // (a dot's colour with its see-through-ness mixed in)
    const a = dots[i + 3] / 255;
    return [dots[i] * a, dots[i + 1] * a, dots[i + 2] * a, dots[i + 3]];
  };
  const fromPm = [from[0] * from[3] / 255, from[1] * from[3] / 255, from[2] * from[3] / 255, from[3]];
  const unlike = function (i) {
    // how different a dot is from the colour you clicked on
    const c = pm(i);
    return Math.abs(c[0] - fromPm[0]) + Math.abs(c[1] - fromPm[1]) + Math.abs(c[2] - fromPm[2]) + Math.abs(c[3] - fromPm[3]);
  };
  const edge = []; // [dot, how much line (0 to 1), the line's colour]
  const inEdge = new Uint8Array(w * h);
  const lineness = new Float32Array(w * h); // (how much line each edge dot is)
  const edgeDot = function (n) {
    // the line's own colour: the dot nearby least like the background
    const ex = n % w;
    const ey = (n - ex) / w;
    let most = 0;
    let line = null;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const qx = ex + dx;
        const qy = ey + dy;
        if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
        const d = unlike((qy * w + qx) * 4);
        if (d > most) {
          most = d;
          line = pm((qy * w + qx) * 4);
        }
      }
    const k = line ? Math.min(1, unlike(n * 4) / most) : 0;
    inEdge[n] = 1;
    lineness[n] = line ? k : 1;
    if (line && k < 0.99) edge.push([n, k, line]);
    return k;
  };
  let front = [];
  const near = function (n) {
    const nx = n % w;
    const list = [];
    if (nx > 0) list.push(n - 1);
    if (nx < w - 1) list.push(n + 1);
    if (n >= w) list.push(n - w);
    if (n < w * (h - 1)) list.push(n + w);
    return list;
  };
  for (let py = areaBox.top; py <= areaBox.bottom; py++)
    for (let px = areaBox.left; px <= areaBox.right; px++) {
      const n = py * w + px;
      if (!done[n]) continue;
      let border = false;
      for (const m of near(n)) {
        if (done[m] || inEdge[m] || same(m * 4)) continue;
        border = true;
        edgeDot(m);
        front.push(m);
      }
      // (a faint edge dot inside the area: mixed too, not painted over)
      if (border && unlike(n * 4) > 0) edgeDot(n);
    }
  for (let depth = 2; depth <= 2 && front.length; depth++) {
    const next = [];
    for (const n of front) {
      if (lineness[n] >= 0.99) continue; // (the solid middle of the line: stop there)
      for (const m of near(n)) {
        if (done[m] || inEdge[m] || same(m * 4)) continue;
        edgeDot(m);
        next.push(m);
      }
    }
    front = next;
  }

  // Colour it in: one colour, or a gradient
  let ax = x, ay = y, bx = x, by = y;
  let colour2 = to;
  if (gradientTo) {
    const rgb2 = hexToRgb(document.getElementById("bucketColour2").value);
    colour2 = [rgb2[0], rgb2[1], rgb2[2], to[3]];
    if (Math.hypot(gradientTo.x - x, gradientTo.y - y) < 5) {
      // (just a click: top to bottom of the area)
      ax = bx = (areaBox.left + areaBox.right) / 2;
      ay = areaBox.top;
      by = areaBox.bottom;
    } else {
      bx = gradientTo.x;
      by = gradientTo.y;
    }
  }
  const gx = bx - ax;
  const gy = by - ay;
  const across = gx * gx + gy * gy || 1;
  // Your colour at a dot (on a gradient: how far along it is, 0 to 1)
  const colourAt = function (px, py) {
    const t = gradientTo ? Math.max(0, Math.min(1, ((px - ax) * gx + (py - ay) * gy) / across)) : 0;
    return [0, 1, 2, 3].map((c) => to[c] + (colour2[c] - to[c]) * t);
  };
  for (let py = areaBox.top; py <= areaBox.bottom; py++)
    for (let px = areaBox.left; px <= areaBox.right; px++) {
      const n = py * w + px;
      if (!done[n]) continue;
      const fill = colourAt(px, py);
      const i = n * 4;
      for (let c = 0; c < 4; c++) dots[i + c] = Math.round(fill[c]);
    }
  // The soft edge: part line, part your colour
  for (const [n, k, line] of edge) {
    const fill = colourAt(n % w, Math.floor(n / w));
    const fa = fill[3] / 255;
    const alpha = line[3] * k + fill[3] * (1 - k);
    const i = n * 4;
    for (let c = 0; c < 3; c++) {
      const mixed = line[c] * k + fill[c] * fa * (1 - k); // (with see-through-ness mixed in)
      dots[i + c] = alpha > 0 ? Math.round(Math.min(255, (mixed * 255) / alpha)) : 0;
    }
    dots[i + 3] = Math.round(alpha);
  }
  pen.putImageData(image, 0, 0);
  layerChanged(canvas);
  saveState();
}

// ===== Colour picker =====
// Click anywhere to pick the colour you see there (from every layer,
// photo and shape), then go back to the Brush
async function pickColour(x, y) {
  await picturesReady();
  const picture = makePicture(1);
  if (x < 0 || y < 0 || x >= picture.width || y >= picture.height) return;
  const [r, g, b] = picture.getContext("2d").getImageData(x, y, 1, 1).data;
  const hex = "#" + [r, g, b].map(function (v) {
    return v.toString(16).padStart(2, "0");
  }).join("");
  document.getElementById("brushColour").value = hex;
  showDockColour();
  document.getElementById("homeHint").textContent = "Picked " + hex + ".";
  setTool("brush");
}

// ===== Joining lines =====
// When the mouse is close to the end of a line, a blue dot shows
// on that end. Start drawing while it shows and your new line
// starts exactly there, so the two lines are joined.
const lineEnds = []; // the start and end point of every line drawn
let snapPoint = null; // the line end the blue dot is on (or null)
const closeEnough = 15; // how close (in pixels) the mouse needs to be
const closeEnoughTouch = 30; // fingers are less exact, so allow more

// The blue dot. pointerEvents "none" means it can't be clicked,
// so clicks go through it to the canvas
const dot = document.createElement("div");
dot.style.position = "absolute";
dot.style.width = "12px";
dot.style.height = "12px";
dot.style.borderRadius = "50%"; // makes the square a circle
dot.style.background = "#0078d7";
dot.style.border = "2px solid white";
dot.style.boxSizing = "border-box";
dot.style.pointerEvents = "none";
dot.style.display = "none";
stage.appendChild(dot);

// Find the closest line end to the mouse. Show the dot on it if it's close
// pointerType is "mouse", "touch" (finger) or "pen" (like Apple Pencil)
function checkForLineEnd(x, y, pointerType) {
  if (tool !== "brush") return hideDot();

  let closest = null;
  let closestDistance =
    pointerType === "touch" ? closeEnoughTouch : closeEnough;
  for (const end of lineEnds) {
    // Distance between two points (Pythagoras: a² + b² = c²)
    const distance = Math.hypot(end.x - x, end.y - y);
    if (distance < closestDistance) {
      closest = end;
      closestDistance = distance;
    }
  }

  if (closest === null) return hideDot();
  snapPoint = closest;
  // Centre the 12px dot on the line end (so move it back 6px)
  dot.style.left = closest.x - 6 + "px";
  dot.style.top = closest.y - 6 + "px";
  dot.style.display = "block";
}

function hideDot() {
  snapPoint = null;
  dot.style.display = "none";
}

// ===== Straight lines =====
// Hold the mouse still for 2 seconds while drawing and the line
// turns into a straight line from where you started to where you are.
let straight = false; // has this line become straight?
let startX, startY; // where this line started
let lastX, lastY; // where the mouse is now
let before = null; // the "photo" of the canvas before this line (null = it was empty)
// Taking the photo copies the picture (quick), instead of reading every
// pixel (slow, and it makes the browser draw this layer more slowly after)
let beforeCopy = null;
function takeBefore() {
  if (glass) {
    before = null; // a new glass sheet is always empty
    return;
  }
  if (!beforeCopy) beforeCopy = document.createElement("canvas");
  if (beforeCopy.width !== canvas.width || beforeCopy.height !== canvas.height) {
    beforeCopy.width = canvas.width;
    beforeCopy.height = canvas.height;
  }
  const copyPen = beforeCopy.getContext("2d");
  copyPen.clearRect(0, 0, beforeCopy.width, beforeCopy.height);
  copyPen.drawImage(canvas, 0, 0);
  before = beforeCopy;
}
function putBefore() {
  pen.save();
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = "source-over";
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (before) pen.drawImage(before, 0, 0);
  pen.restore();
}
let stillTimer = null; // counts the 2 seconds

// Start counting 2 seconds again (from zero)
function restartStillTimer() {
  clearTimeout(stillTimer);
  stillTimer = setTimeout(makeStraight, 2000); // 2000 ms = 2 seconds
}

let strokePath = []; // the points of the line so far (for Perfect shapes)
let shaped = false; // has this line become a perfect shape?

// 2 seconds without moving: straighten the line, or (with Perfect shapes
// on, see perfect.js) turn it into the shape you meant: a circle, an oval,
// a triangle, a rectangle, an arc or a smooth curve
function makeStraight() {
  if (!drawing) return;
  setPen();
  const perfectOn = tool === "brush" && document.getElementById("perfectShapes").checked;
  const shape = perfectOn ? perfectShape(strokePath.concat([{ x: lastX, y: lastY }])) : { kind: "line" };
  if (!shape) return; // too small to tell
  if (shape.kind === "line") {
    // A loop (like a circle) ends near where it started, so its "straight
    // line" would be a tiny dot and the drawing would vanish. Keep it instead
    const drawn = pathLength(strokePath.concat([{ x: lastX, y: lastY }]));
    if (drawn > 40 && Math.hypot(lastX - startX, lastY - startY) < drawn * 0.25) return;
    straight = true; // (the end keeps following the mouse)
    drawStraightLine();
    return;
  }
  shaped = true;
  // Rub out the wobbly line (put the photo back) and draw the perfect one
  putBefore();
  const w = Number(document.getElementById("brushSize").value);
  const pts = shape.points;
  paintDab(pts[0].x, pts[0].y, w); // (this starts a new line, too)
  for (let i = 1; i < pts.length; i++) paintSegment(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y, w);
  lastX = pts[pts.length - 1].x; // where the line ends now (for joining lines)
  lastY = pts[pts.length - 1].y;
}

// Rub out the wobbly line (put the photo back),
// then draw a straight line from the start to the mouse
function drawStraightLine() {
  putBefore();
  startStroke(Number(document.getElementById("brushSize").value)); // the straight line is a new line
  paintSegment(startX, startY, lastX, lastY, Number(document.getElementById("brushSize").value));
}

// ===== Brushes =====
let rawX = 0; // where the mouse really is (smoothing draws a bit behind)
let rawY = 0;
// How thick the line is right now: the Size, or with a stylus, more
// when you press harder (pressure goes from 0 to 1)
function brushWidth(event) {
  const size = Number(document.getElementById("brushSize").value);
  if (event && event.pointerType === "pen" && document.getElementById("pressureOn").checked)
    return Math.max(1, size * (0.25 + event.pressure * 1.5));
  return size;
}
function brushType() {
  if (["smudge", "blur", "lighten", "darken", "clone"].includes(tool)) return tool; // (tools that work like brushes)
  return tool === "eraser" ? "pen" : document.getElementById("brushType").value;
}
// What the brushes remember about the line being drawn right now
// (some brushes change along the line: Rainbow, Dots, Ink pen, Paintbrush)
const stroke = { length: 0, speed: 0, width: 1, bristles: [], copies: [] };
// A new line starts: forget the last one
function startStroke(w) {
  stroke.copies = []; // the points of the line (one list for each mirror copy)
  stroke.box = null; // a box round everything this line has painted
  stroke.copyIndex = 0; // which mirror copy is being painted
  stroke.wet = null; // Wet paint: what's on the brush (see wetPaint)
  stroke.wetGaps = []; // Wet paint: how far since the last dab
  stroke.smudgeAt = []; // Smudge: where the last dab was (for each mirror copy)
  stroke.frozen = null; // the part of the line that can't change any more (a picture)
  stroke.frozenAt = []; // ...up to which point (for each mirror copy)
  stroke.seed = Math.random() * 1000; // so this line's roughness stays the same as it grows
  stroke.length = 0;
  stroke.speed = 0;
  stroke.width = w;
  // Paintbrush: some bristles, each a bit different (thickness, how much paint)
  stroke.bristles = [];
  const count = Math.max(8, Math.min(50, Math.round(w * 1.5)));
  for (let i = 0; i < count; i++)
    stroke.bristles.push({
      // spread evenly across the brush, each nudged a little
      offset: ((i + 0.5) / count - 0.5 + ((Math.random() - 0.5) * 0.8) / count) * 1.05,
      size: ((0.8 + Math.random() * 0.9) * 1.3) / count, // thickness, as a share of the brush
      shade: Math.random() * 0.6 - 0.3, // a bit darker (-) or lighter (+)
      dryAt: 700 + Math.random() * 2600, // how far it goes before running dry
    });
  stroke.shadesFor = null; // (worked out when the colour is known)
}
// A colour as [red, green, blue]
function colourRGB(colour) {
  const dot = document.createElement("canvas");
  dot.width = dot.height = 1;
  const dotPen = dot.getContext("2d");
  dotPen.fillStyle = colour;
  dotPen.fillRect(0, 0, 1, 1);
  return Array.from(dotPen.getImageData(0, 0, 1, 1).data.slice(0, 3));
}
// The direction straight across a piece of line (for brushes with width)
function across(x0, y0, x1, y1) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  if (length === 0) return stroke.across || { x: 0, y: 1 };
  stroke.across = { x: -(y1 - y0) / length, y: (x1 - x0) / length };
  return stroke.across;
}
// A tile of "paper grain" in one colour, for Crayon and Charcoal. It stays
// put on the page (like real paper), so going over a line fills it in more
const grainTiles = new Map();
function grainPattern(p, colour, kind) {
  const key = kind + colour;
  if (!grainTiles.has(key)) {
    if (grainTiles.size > 40) grainTiles.clear();
    const [r, g, b] = colourRGB(colour);
    const size = 128;
    const tile = document.createElement("canvas");
    tile.width = tile.height = size;
    const tilePen = tile.getContext("2d");
    const pixels = tilePen.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      let alpha;
      if (kind === "crayon") alpha = Math.random() < 0.72 ? 200 + Math.random() * 55 : 0; // waxy, small gaps
      else alpha = Math.random() < 0.62 ? 110 + Math.random() * 145 : 0; // charcoal: rough and dusty
      pixels.data.set([r, g, b, alpha], i * 4);
    }
    tilePen.putImageData(pixels, 0, 0);
    grainTiles.set(key, tile);
  }
  // (making a pattern sends the tile to the graphics chip: do it once per sheet)
  let made = grainPatterns.get(p);
  if (!made) grainPatterns.set(p, (made = new Map()));
  if (!made.has(key)) made.set(key, p.createPattern(grainTiles.get(key), "repeat"));
  return made.get(key);
}
const grainPatterns = new WeakMap(); // sheet → its patterns
// A little 4-pointed star (Sparkles)
function drawStar(p, x, y, r) {
  p.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const reach = i % 2 ? r * 0.3 : r;
    p.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
  }
  p.closePath();
  p.fill();
}

// ----- Rough brushes (Dry brush, Rough ink) -----
// A random-looking number from 0 to 1 that's always the same for the same
// inputs (so a line doesn't flicker when it's drawn again)
function hash(n, seed) {
  const v = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453;
  return v - Math.floor(v);
}
// Smooth "noise": wanders gently between 0 and 1 as x goes along
function noise(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const s = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - s) + hash(i + 1, seed) * s;
}
function smoothStep(edge, x) {
  const t = Math.max(0, Math.min(1, x / edge));
  return t * t * (3 - 2 * t);
}
// The line's points, evenly every 2 pixels, each with how far along it is
// and the direction straight across
function evenPoints(points) {
  const out = [];
  let gone = 0;
  for (let k = 0; k < points.length; k++) {
    const a = points[Math.max(0, k - 1)];
    const b = points[k];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = k === 0 ? 1 : Math.max(1, Math.ceil(length / 2));
    for (let i = k === 0 ? 0 : 1; i <= steps; i++) {
      const t = k === 0 ? 0 : i / steps;
      out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, s: gone + length * t });
      if (k === 0) break;
    }
    gone += k === 0 ? 0 : length;
  }
  for (let k = 0; k < out.length; k++) {
    const a = out[Math.max(0, k - 3)];
    const b = out[Math.min(out.length - 1, k + 3)];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    out[k].side = length ? { x: -(b.y - a.y) / length, y: (b.x - a.x) / length } : { x: 0, y: 1 };
  }
  return out;
}
// Draw a rough bristle line. style says how rough:
//   count: bristles per pixel of brush, thick: how much they overlap,
//   dry: how broken it is, edges: extra breaks at the edges,
//   runOut: extra breaks towards the end, splatter: drops of ink
// pts: the line's evenly spaced points; only from..to are drawn
function roughLine(p, pts, from, to, finished, style) {
  const total = pts[pts.length - 1].s;
  const w = pts[0].w;
  const seed = stroke.seed;
  const count = Math.max(10, Math.min(80, Math.round(w * style.count)));
  const tip = Math.min(total * 0.3, w * 1.5); // how long the ends take to reach full width
  p.save();
  p.lineCap = "round";
  p.lineJoin = "round";
  for (let b = 0; b < count; b++) {
    const offset = (b + 0.5) / count - 0.5 + (hash(b, seed) - 0.5) / count; // -0.5 to 0.5
    const edge = Math.abs(offset) * 2; // 0 in the middle, 1 at the edge
    // Bristles next to each other break together (in threes), so the gaps
    // are proper streaks, not thin hairlines
    const group = Math.floor(b / 3);
    const gapSize = w * (3 + hash(group + 50, seed) * 5); // how long its gaps and streaks are
    p.lineWidth = Math.max(1, (w * style.thick * (0.6 + hash(b + 100, seed) * 0.8)) / count);
    p.beginPath();
    let drawingNow = false;
    for (let k = from; k <= to; k++) {
      const pt = pts[k];
      // Pointy ends: only the middle bristles reach the tips
      // (the start is fairly blunt, the end thins out once you let go)
      let reach = 0.55 + 0.45 * smoothStep(tip, pt.s);
      if (finished) reach = Math.min(reach, 0.25 + 0.75 * smoothStep(tip * 1.5, total - pt.s));
      // The brush gets a bit wider and narrower as you go
      reach *= 0.85 + 0.3 * noise(pt.s / (w * 4), seed + 7);
      // Further along = drier (only how far along, so the start never changes)
      const along = pt.s / (pt.s + w * 8);
      const dryness = style.dry + style.edges * edge * edge + style.runOut * along;
      const show = edge <= reach && noise(pt.s / gapSize, seed + group * 3.1) > dryness;
      if (!show) {
        drawingNow = false;
        continue;
      }
      const wobble = (noise(pt.s / (w * 1.5), seed + b) - 0.5) * 0.12; // ragged edges
      const o = (offset + wobble) * pt.w;
      const x = pt.x + pt.side.x * o;
      const y = pt.y + pt.side.y * o;
      if (drawingNow) p.lineTo(x, y);
      else {
        p.moveTo(x, y);
        p.lineTo(x + 0.01, y);
        drawingNow = true;
      }
    }
    p.stroke();
  }
  // Drops of ink flicked off the brush (near the start, and the end once you let go)
  for (let i = 0; i < style.splatter; i++) {
    const atEnd = i % 2 === 1;
    if (atEnd && !finished) continue;
    const pt = atEnd ? pts[pts.length - 1] : pts[0];
    const angle = hash(i + 300, seed) * Math.PI * 2;
    const distance = w * (0.5 + hash(i + 400, seed) * 1.6);
    p.beginPath();
    p.arc(pt.x + Math.cos(angle) * distance, pt.y + Math.sin(angle) * distance, Math.max(0.6, w * 0.06 * (0.3 + hash(i + 500, seed))), 0, Math.PI * 2);
    p.fill();
  }
  p.restore();
}

// ----- Wet paint -----
// The colours already on the layer, read once when the line starts (one
// short pause as you press, instead of little stutters while you draw).
// It's what was there before this line, so the brush never picks up its
// own paint
function wetColourAt(x, y) {
  const wet = stroke.wet;
  if (!wet.under) {
    const layer = glass ? glass.layer : canvas;
    wet.under = layer.getContext("2d").getImageData(0, 0, layer.width, layer.height);
  }
  const under = wet.under;
  const px = Math.floor(x);
  const py = Math.floor(y);
  if (px < 0 || py < 0 || px >= under.width || py >= under.height) return null;
  const i = (py * under.width + px) * 4;
  return [under.data[i], under.data[i + 1], under.data[i + 2], under.data[i + 3] / 255];
}
// One soft dab of wet paint. The brush carries a colour: it starts as
// your colour, picks up some of the colour underneath (so colours blend
// and smear along), and slowly runs out of paint
function wetPaint(p, x, y, w) {
  if (!stroke.wet) {
    stroke.wet = { under: null, carried: [], load: 1, own: colourRGB(p.fillStyle) };
  }
  const wet = stroke.wet;
  const own = wet.own;
  const carried = wet.carried[stroke.copyIndex] || (wet.carried[stroke.copyIndex] = own.slice());
  // What's underneath (the middle and four spots round it)
  const r = w * 0.3;
  let sum = [0, 0, 0];
  let paint = 0;
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    const under = wetColourAt(x + dx, y + dy);
    if (!under || under[3] < 0.05) continue;
    for (let c = 0; c < 3; c++) sum[c] += under[c] * under[3];
    paint += under[3];
  }
  if (paint > 0) {
    // Pick up some of it (more where there's more paint)
    const pick = 0.22 * Math.min(1, paint / 3);
    for (let c = 0; c < 3; c++) carried[c] = carried[c] * (1 - pick) + (sum[c] / paint) * pick;
  }
  // While the brush still has its own paint, it slowly goes back towards it
  for (let c = 0; c < 3; c++) carried[c] = carried[c] * (1 - 0.06 * wet.load) + own[c] * 0.06 * wet.load;
  wet.load = Math.max(0.35, wet.load * 0.997); // runs out slowly
  // A soft round dab: strongest in the middle, fading to nothing at the edge
  const colour = carried.map(Math.round).join(",");
  const soft = p.createRadialGradient(x, y, 0, x, y, w / 2);
  soft.addColorStop(0, "rgba(" + colour + "," + 0.5 * wet.load + ")");
  soft.addColorStop(0.6, "rgba(" + colour + "," + 0.36 * wet.load + ")");
  soft.addColorStop(1, "rgba(" + colour + ",0)");
  p.save();
  p.fillStyle = soft;
  p.beginPath();
  p.arc(x, y, w / 2, 0, Math.PI * 2);
  p.fill();
  p.restore();
}

// ----- Smudge and Blur -----
// Call do(x, y) every `gap` pixels along a piece of line (carrying on
// evenly from the last piece, for each mirror copy)
function everyFewPixels(x0, y0, x1, y1, gap, action) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const gaps = stroke.wetGaps || (stroke.wetGaps = []);
  let at = gap - (gaps[stroke.copyIndex] || 0);
  for (; at <= length; at += gap) action(x0 + ((x1 - x0) * at) / length, y0 + ((y1 - y0) * at) / length);
  gaps[stroke.copyIndex] = length - (at - gap);
}
// Can this browser blur a picture as it draws it? (Safari only learned in 2024)
const canvasCanBlur = (function () {
  const test = document.createElement("canvas").getContext("2d");
  test.filter = "blur(2px)";
  return test.filter === "blur(2px)";
})();
// Two small sheets, used again and again (no new ones while you draw)
const patchA = document.createElement("canvas");
const patchB = document.createElement("canvas");
// Make a round, soft-edged copy of a square of the layer (on patchA).
// blurry = make it blurry first (shrink it, then stretch it back)
function softPatch(source, left, top, size, blurry) {
  if (patchA.width !== size) patchA.width = patchA.height = size;
  const a = patchA.getContext("2d");
  a.globalCompositeOperation = "source-over";
  a.clearRect(0, 0, size, size);
  if (blurry && canvasCanBlur) {
    // The browser's own blur (smooth and strong)
    a.filter = "blur(" + Math.max(1, size / 10) + "px)";
    a.drawImage(source, left, top, size, size, 0, 0, size, size);
    a.filter = "none";
  } else if (blurry) {
    // Older browsers: shrink it a lot, then stretch it back (blurry)
    const small = Math.max(2, Math.round(size / 10));
    if (patchB.width !== small) patchB.width = patchB.height = small;
    const b = patchB.getContext("2d");
    b.clearRect(0, 0, small, small);
    b.imageSmoothingQuality = "high";
    b.drawImage(source, left, top, size, size, 0, 0, small, small);
    a.imageSmoothingQuality = "high";
    a.drawImage(patchB, 0, 0, small, small, 0, 0, size, size);
  } else {
    a.drawImage(source, left, top, size, size, 0, 0, size, size);
  }
  // Round, with a soft edge
  a.globalCompositeOperation = "destination-in";
  const r = size / 2;
  const edge = a.createRadialGradient(r, r, 0, r, r, r);
  edge.addColorStop(0, "rgba(0,0,0,1)");
  edge.addColorStop(0.55, "rgba(0,0,0,0.85)");
  edge.addColorStop(1, "rgba(0,0,0,0)");
  a.fillStyle = edge;
  a.fillRect(0, 0, size, size);
  return patchA;
}
// Smudge: pick up the paint where the brush was, put it down where it is
function smudgeDab(p, x, y, w) {
  const before = stroke.smudgeAt[stroke.copyIndex];
  stroke.smudgeAt[stroke.copyIndex] = { x, y };
  if (!before) return;
  const size = Math.max(4, Math.round(w));
  const patch = softPatch(p.canvas, Math.round(before.x - size / 2), Math.round(before.y - size / 2), size, false);
  p.save();
  p.globalCompositeOperation = "source-over";
  p.globalAlpha = 0.75 * brushOpacity(); // (Opacity = how strong)
  p.drawImage(patch, Math.round(x - size / 2), Math.round(y - size / 2));
  p.restore();
}
// Blur: put a blurry copy of what's here back on top
function blurDab(p, x, y, w) {
  const size = Math.max(4, Math.round(w));
  const left = Math.round(x - size / 2);
  const top = Math.round(y - size / 2);
  const patch = softPatch(p.canvas, left, top, size, true);
  p.save();
  p.globalCompositeOperation = "source-over";
  p.globalAlpha = 0.5 * brushOpacity();
  p.drawImage(patch, left, top);
  p.restore();
}

// Each brush paints one short piece of line (segment) and a dot (dab).
// prepare (if it has one) runs once per piece, before the mirror copies
const brushes = {
  // A smooth round line (the normal brush)
  pen: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.lineWidth = w;
      p.lineCap = "round";
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
    },
    dab: function (p, x, y, w) {
      p.beginPath();
      p.arc(x, y, w / 2, 0, Math.PI * 2);
      p.fill();
    },
  },
  // Thin and grainy, like a pencil on paper
  pencil: {
    segment: function (p, x0, y0, x1, y1, w) {
      const thin = Math.max(1, w * 0.45);
      const length = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(length / 1.5));
      for (let i = 0; i <= steps; i++) {
        const x = x0 + ((x1 - x0) * i) / steps;
        const y = y0 + ((y1 - y0) * i) / steps;
        for (let n = 0; n < Math.ceil(thin * 1.5); n++) {
          p.globalAlpha = 0.35 + Math.random() * 0.5;
          p.fillRect(x + (Math.random() - 0.5) * thin, y + (Math.random() - 0.5) * thin, 1, 1);
        }
      }
      p.globalAlpha = 1;
    },
    dab: function (p, x, y, w) {
      brushes.pencil.segment(p, x, y, x, y, w);
    },
  },
  // A flat, square-ended marker
  marker: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.lineWidth = w * 1.3;
      p.lineCap = "square";
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
    },
    dab: function (p, x, y, w) {
      p.fillRect(x - w * 0.65, y - w * 0.65, w * 1.3, w * 1.3);
    },
  },
  // A soft spray of little dots
  airbrush: {
    segment: function (p, x0, y0, x1, y1, w) {
      const length = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(1, Math.ceil(length / Math.max(1, w / 4)));
      for (let i = 0; i <= steps; i++)
        brushes.airbrush.dab(p, x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, w);
    },
    dab: function (p, x, y, w) {
      const radius = w;
      for (let n = 0; n < 14; n++) {
        // more dots near the middle
        const angle = Math.random() * Math.PI * 2;
        const distance = Math.random() * Math.random() * radius;
        p.globalAlpha = 0.25;
        p.fillRect(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, 1.5, 1.5);
      }
      p.globalAlpha = 1;
    },
  },
  // A slanted nib: thick one way, thin the other
  calligraphy: {
    segment: function (p, x0, y0, x1, y1, w) {
      const nx = Math.cos(Math.PI / 4) * (w / 2);
      const ny = -Math.sin(Math.PI / 4) * (w / 2);
      p.beginPath();
      p.moveTo(x0 + nx, y0 + ny);
      p.lineTo(x1 + nx, y1 + ny);
      p.lineTo(x1 - nx, y1 - ny);
      p.lineTo(x0 - nx, y0 - ny);
      p.closePath();
      p.fill();
      p.lineWidth = 1;
      p.stroke();
    },
    dab: function (p, x, y, w) {
      brushes.calligraphy.segment(p, x, y, x, y, w);
    },
  },
  // Wide and see-through (see startGlass), like a highlighter pen
  highlighter: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.lineWidth = w * 2;
      p.lineCap = "square";
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
    },
    dab: function (p, x, y, w) {
      p.fillRect(x - w, y - w, w * 2, w * 2);
    },
  },

  // ----- Drawing -----
  // Ink pen: draw fast and the line gets thinner, slow and it gets thicker
  // (like a real brush pen). Great for outlines
  ink: {
    prepare: function (w) {
      const target = w * Math.max(0.3, Math.min(1.3, 1.3 - stroke.speed / 28));
      stroke.width += (target - stroke.width) * 0.3; // change smoothly
    },
    segment: function (p, x0, y0, x1, y1) {
      p.lineWidth = stroke.width;
      p.lineCap = "round";
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
    },
    dab: function (p, x, y, w) {
      p.beginPath();
      p.arc(x, y, (w * 0.65) / 2, 0, Math.PI * 2);
      p.fill();
    },
  },
  // Charcoal: wide, rough and dusty. Go over it again for darker
  charcoal: {
    segment: function (p, x0, y0, x1, y1, w) {
      const side = across(x0, y0, x1, y1);
      p.save();
      p.strokeStyle = grainPattern(p, p.fillStyle, "charcoal");
      p.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        const o = (Math.random() - 0.5) * w * 0.5;
        p.globalAlpha = 0.7;
        p.lineWidth = w * (0.7 + Math.random() * 0.6);
        p.beginPath();
        p.moveTo(x0 + side.x * o, y0 + side.y * o);
        p.lineTo(x1 + side.x * o, y1 + side.y * o);
        p.stroke();
      }
      p.restore();
    },
    dab: function (p, x, y, w) {
      brushes.charcoal.segment(p, x, y, x + 0.1, y, w);
    },
  },
  // Crayon: waxy, with little gaps where the paper shows through
  crayon: {
    segment: function (p, x0, y0, x1, y1, w) {
      const side = across(x0, y0, x1, y1);
      p.save();
      p.strokeStyle = grainPattern(p, p.fillStyle, "crayon");
      p.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        const o = (Math.random() - 0.5) * w * 0.15; // slightly bumpy edges
        p.lineWidth = w * (0.95 + Math.random() * 0.15);
        p.beginPath();
        p.moveTo(x0 + side.x * o, y0 + side.y * o);
        p.lineTo(x1 + side.x * o, y1 + side.y * o);
        p.stroke();
      }
      p.restore();
    },
    dab: function (p, x, y, w) {
      brushes.crayon.segment(p, x, y, x + 0.1, y, w);
    },
  },

  // ----- Painting -----
  // Paintbrush: lots of bristles, so you see streaks. The paint slowly runs
  // out on a long line, like a real brush
  paint: {
    glass: true, // drawn on its own sheet...
    whole: true, // ...and the line is drawn as one (see drawWhole)
    // Every bristle is one unbroken streak along the line
    drawRange: function (p, pts, from, to) {
      if (stroke.shadesFor !== p.fillStyle) {
        stroke.shadesFor = p.fillStyle;
        const rgb = colourRGB(p.fillStyle);
        for (const bristle of stroke.bristles) {
          const to = bristle.shade > 0 ? 255 : 0; // towards white or black
          const mix = rgb.map((c) => Math.round(c + (to - c) * Math.abs(bristle.shade)));
          bristle.colour = "rgb(" + mix.join(",") + ")";
        }
      }
      p.save();
      p.lineCap = "round";
      p.lineJoin = "round";
      for (const bristle of stroke.bristles) {
        p.strokeStyle = bristle.colour;
        p.lineWidth = Math.max(1, bristle.size * pts[0].w);
        p.beginPath();
        for (let k = from; k <= to; k++) {
          const pt = pts[k];
          if (pt.s > bristle.dryAt) break; // this bristle has run out of paint
          const o = bristle.offset * pt.w;
          const x = pt.x + pt.side.x * o;
          const y = pt.y + pt.side.y * o;
          if (k === from) p.moveTo(x, y);
          p.lineTo(x + (k === from ? 0.01 : 0), y); // (a tiny step, so a dot shows too)
        }
        p.stroke();
      }
      p.restore();
    },
    segment: function (p, x0, y0, x1, y1, w) {
      const side = across(x0, y0, x1, y1);
      // Each bristle has its own shade of the colour (solid, so the
      // pieces of line join without dark spots)
      if (stroke.shadesFor !== p.fillStyle) {
        stroke.shadesFor = p.fillStyle;
        const rgb = colourRGB(p.fillStyle);
        for (const bristle of stroke.bristles) {
          const to = bristle.shade > 0 ? 255 : 0; // towards white or black
          const mix = rgb.map((c) => Math.round(c + (to - c) * Math.abs(bristle.shade)));
          bristle.colour = "rgb(" + mix.join(",") + ")";
        }
      }
      // Start a little before this piece, so pieces join without seams
      // (flat ends: round ones would poke into the bristles next to them)
      const length = Math.hypot(x1 - x0, y1 - y0) || 1;
      const bx = x0 - ((x1 - x0) / length) * 1.5;
      const by = y0 - ((y1 - y0) / length) * 1.5;
      p.save();
      p.lineCap = "butt";
      for (const bristle of stroke.bristles) {
        if (stroke.length > bristle.dryAt) continue; // this bristle has run out of paint
        const o = bristle.offset * w;
        p.strokeStyle = bristle.colour;
        p.lineWidth = Math.max(1, bristle.size * w);
        p.beginPath();
        p.moveTo(bx + side.x * o, by + side.y * o);
        p.lineTo(x1 + side.x * o, y1 + side.y * o);
        p.stroke();
      }
      p.restore();
    },
    dab: function (p, x, y, w) {
      brushes.paint.segment(p, x, y, x + 0.1, y, w);
    },
  },
  // ----- Smudge and Blur (tools, see brushType) -----
  // Smudge: drags the paint along, like a finger in wet paint
  smudge: {
    segment: function (p, x0, y0, x1, y1, w) {
      everyFewPixels(x0, y0, x1, y1, Math.max(1, w / 6), (x, y) => smudgeDab(p, x, y, w));
    },
    dab: function (p, x, y, w) {
      stroke.smudgeAt[stroke.copyIndex] = { x, y };
    },
  },
  // Blur: softens what's under it (go over it again for more)
  blur: {
    segment: function (p, x0, y0, x1, y1, w) {
      everyFewPixels(x0, y0, x1, y1, Math.max(1, w / 4), (x, y) => blurDab(p, x, y, w));
    },
    dab: function (p, x, y, w) {
      (stroke.wetGaps || (stroke.wetGaps = []))[stroke.copyIndex] = 0;
      blurDab(p, x, y, w);
    },
  },
  // Wet paint: soft, see-through paint that blends with the colours
  // already on the layer and smears them along (see wetPaint)
  wet: {
    segment: function (p, x0, y0, x1, y1, w) {
      const length = Math.hypot(x1 - x0, y1 - y0);
      const gap = Math.max(1, w / 5); // a dab every fifth of the brush
      // (carry on from where the last dab was, so the spacing stays even)
      const gaps = stroke.wetGaps || (stroke.wetGaps = []); // (one for each mirror copy)
      const carry = gaps[stroke.copyIndex] || 0;
      let at = gap - carry;
      for (; at <= length; at += gap) wetPaint(p, x0 + ((x1 - x0) * at) / length, y0 + ((y1 - y0) * at) / length, w);
      gaps[stroke.copyIndex] = length - (at - gap);
    },
    dab: function (p, x, y, w) {
      (stroke.wetGaps || (stroke.wetGaps = []))[stroke.copyIndex] = 0;
      wetPaint(p, x, y, w);
    },
  },
  // Dry brush: a brush with not much ink left. Streaky, with broken edges
  // and pointy, uneven ends
  dry: {
    glass: true,
    whole: true,
    drawRange: function (p, pts, from, to, finished) {
      p.strokeStyle = p.fillStyle;
      roughLine(p, pts, from, to, finished, { count: 1.6, thick: 2.4, dry: 0.12, edges: 0.45, runOut: 0.4, splatter: 0 });
    },
    segment: function () {}, // (whole-line brushes don't use this)
    dab: function () {},
  },
  // Rough ink: a bold, inky brush stroke. Mostly solid, with rough edges
  // and a few streaks where it runs out
  roughInk: {
    glass: true,
    whole: true,
    drawRange: function (p, pts, from, to, finished) {
      p.strokeStyle = p.fillStyle;
      roughLine(p, pts, from, to, finished, { count: 1.6, thick: 3.6, dry: -0.25, edges: 0.6, runOut: 0.35, splatter: 0 });
    },
    segment: function () {},
    dab: function () {},
  },
  // Watercolour: a soft, see-through wash (see startGlass) with blurry
  // edges. Paint over it again and it gets darker, like real watercolour
  watercolour: {
    glow: (w) => w * 0.6, // the soft edges (added when you let go)
    segment: function (p, x0, y0, x1, y1, w) {
      p.save();
      p.lineCap = "round";
      p.lineJoin = "round";
      p.lineWidth = w * (1.25 + 0.25 * Math.sin(stroke.length / (w * 1.7))); // gently wobbly
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
      p.restore();
    },
    dab: function (p, x, y, w) {
      brushes.watercolour.segment(p, x, y, x + 0.1, y, w);
    },
  },

  // ----- Fun -----
  // Neon: a glowing tube of light, with a bright middle. It's drawn on its
  // own sheet (glass: true, see startGlass) so the glow can go underneath
  // the bright middle without going under the rest of your drawing
  neon: {
    glass: true,
    glow: (w) => w * 1.4, // the glow (added when you let go)
    segment: function (p, x0, y0, x1, y1, w) {
      p.save();
      p.globalCompositeOperation = "destination-over"; // the tube goes underneath
      p.lineCap = "round";
      p.lineWidth = w * 0.8;
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
      p.globalCompositeOperation = "source-over"; // the bright middle goes on top
      p.strokeStyle = "#ffffff";
      p.lineWidth = Math.max(1, w * 0.3);
      p.stroke();
      p.restore();
    },
    dab: function (p, x, y, w) {
      brushes.neon.segment(p, x, y, x + 0.1, y, w);
    },
  },
  // Rainbow: the colour changes as you draw (the colour box isn't used)
  rainbow: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.save();
      // Fade from the colour at the start of this piece to the one at its end
      const length = Math.hypot(x1 - x0, y1 - y0);
      const hue = (at) => "hsl(" + (Math.round(at * 0.5) % 360) + ", 90%, 55%)";
      const fade = p.createLinearGradient(x0, y0, x1, y1);
      fade.addColorStop(0, hue(stroke.length - length));
      fade.addColorStop(1, hue(stroke.length));
      p.strokeStyle = fade;
      p.lineWidth = w;
      p.lineCap = "round"; // (the ends match, because the colour fades smoothly)
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
      p.restore();
    },
    dab: function (p, x, y, w) {
      p.save();
      p.fillStyle = "hsl(0, 90%, 55%)";
      p.beginPath();
      p.arc(x, y, w / 2, 0, Math.PI * 2);
      p.fill();
      p.restore();
    },
  },
  // Sparkles: little stars scattered along the line, in your colour and gold
  sparkles: {
    segment: function (p, x0, y0, x1, y1, w) {
      const length = Math.hypot(x1 - x0, y1 - y0);
      let count = length / Math.max(3, w * 0.7);
      while (count > 0) {
        if (count >= 1 || Math.random() < count) {
          const t = Math.random();
          brushes.sparkles.dab(p, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w);
        }
        count--;
      }
    },
    dab: function (p, x, y, w) {
      const colour = p.fillStyle;
      const angle = Math.random() * Math.PI * 2;
      const distance = Math.random() * w * 1.2;
      p.save();
      p.fillStyle = Math.random() < 0.3 ? "#ffc83d" : colour;
      p.globalAlpha = 0.6 + Math.random() * 0.4;
      drawStar(p, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, w * (0.25 + Math.random() * 0.6));
      p.restore();
    },
  },
  // Dots: a dotted line, evenly spaced
  dots: {
    segment: function (p, x0, y0, x1, y1, w) {
      const gap = Math.max(4, w * 2.2);
      const length = Math.hypot(x1 - x0, y1 - y0);
      const end = stroke.length; // how far along the line this piece ends
      const start = end - length;
      // Every point along the line that's a multiple of the gap gets a dot
      let next = start === 0 ? 0 : Math.ceil(start / gap) * gap;
      for (; next <= end && length > 0; next += gap) {
        const t = (next - start) / length;
        p.beginPath();
        p.arc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, 0, Math.PI * 2);
        p.fill();
      }
    },
    dab: function (p, x, y, w) {
      p.beginPath();
      p.arc(x, y, w / 2, 0, Math.PI * 2);
      p.fill();
    },
  },
  // Gold (a reward: unlocks.js): shiny gold, darker at the edges with a
  // bright line along the middle
  gold: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.save();
      p.lineCap = "round";
      p.lineJoin = "round";
      for (const [colour, size] of [["#b8860b", 1], ["#e8b923", 0.75], ["#fff3b0", 0.28]]) {
        p.strokeStyle = colour;
        p.lineWidth = Math.max(1, w * size);
        p.beginPath();
        p.moveTo(x0, y0);
        p.lineTo(x1, y1);
        p.stroke();
      }
      p.restore();
    },
    dab: function (p, x, y, w) {
      p.save();
      for (const [colour, size] of [["#b8860b", 1], ["#e8b923", 0.75], ["#fff3b0", 0.28]]) {
        p.fillStyle = colour;
        p.beginPath();
        p.arc(x, y, Math.max(0.5, (w * size) / 2), 0, Math.PI * 2);
        p.fill();
      }
      p.restore();
    },
  },
  // Galaxy (a reward: unlocks.js): deep purples and blues, with little stars
  galaxy: {
    segment: function (p, x0, y0, x1, y1, w) {
      p.save();
      const length = Math.hypot(x1 - x0, y1 - y0);
      const hue = (at) => "hsl(" + (240 + Math.round(Math.sin(at / 60) * 40)) + ", 70%, 32%)";
      const fade = p.createLinearGradient(x0, y0, x1, y1);
      fade.addColorStop(0, hue(stroke.length - length));
      fade.addColorStop(1, hue(stroke.length));
      p.strokeStyle = fade;
      p.lineWidth = w;
      p.lineCap = "round";
      p.beginPath();
      p.moveTo(x0, y0);
      p.lineTo(x1, y1);
      p.stroke();
      // (a few stars inside the line)
      p.fillStyle = "white";
      const stars = Math.floor((length * w) / 220) + (Math.random() < 0.3 ? 1 : 0);
      for (let i = 0; i < stars; i++) {
        const t = Math.random();
        const off = (Math.random() - 0.5) * w * 0.7;
        const nx = length ? -(y1 - y0) / length : 0;
        const ny = length ? (x1 - x0) / length : 0;
        p.globalAlpha = 0.6 + Math.random() * 0.4;
        p.beginPath();
        p.arc(x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off, Math.max(0.6, w * 0.05), 0, Math.PI * 2);
        p.fill();
      }
      p.restore();
    },
    dab: function (p, x, y, w) {
      p.save();
      p.fillStyle = "hsl(250, 70%, 32%)";
      p.beginPath();
      p.arc(x, y, w / 2, 0, Math.PI * 2);
      p.fill();
      p.restore();
    },
  },
};

// ===== Mirror drawing =====
// Where else a point goes when Mirror is on: mirrored across the middle
// of the drawing (left-right, top-bottom, or both = 4 copies).
// Kaleidoscope ("k4", "k6", "k8"): turned round the middle that many
// times, and each one mirrored too, like a snowflake (8, 12 or 16 copies)
function mirroredPoints(x, y) {
  const mode = document.getElementById("mirrorMode").value;
  const area = areaSize();
  const mx = area.w - x;
  const my = area.h - y;
  if (mode === "x") return [[x, y], [mx, y]];
  if (mode === "y") return [[x, y], [x, my]];
  if (mode === "xy") return [[x, y], [mx, y], [x, my], [mx, my]];
  const slices = kaleidoscopeSlices(mode);
  if (slices) {
    const cx = area.w / 2;
    const cy = area.h / 2;
    const dx = x - cx;
    const dy = y - cy;
    const points = [];
    for (let i = 0; i < slices; i++) {
      const a = (i * 2 * Math.PI) / slices;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      points.push([cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]); // turned
      points.push([cx - dx * cos - dy * sin, cy - dx * sin + dy * cos]); // turned and mirrored
    }
    return points;
  }
  return [[x, y]];
}
// "k6" -> 6 (0 for the other mirror modes)
function kaleidoscopeSlices(mode) {
  const match = /^k(\d+)$/.exec(mode);
  return match ? Number(match[1]) : 0;
}
// Paint a piece of line with the picked brush (and its mirror copies)
function paintSegment(x0, y0, x1, y1, w) {
  const brush = brushes[brushType()] || brushes.pen;
  pen.fillStyle = pen.strokeStyle;
  const length = Math.hypot(x1 - x0, y1 - y0);
  stroke.length += length; // how far the line has gone
  stroke.speed = length; // (pieces come about 60 times a second)
  if (brush.prepare) brush.prepare(w);
  const from = mirroredPoints(x0, y0);
  const to = mirroredPoints(x1, y1);
  for (const [x, y] of from.concat(to)) growBox(x, y, w);
  if (brush.whole && glass) {
    // Add the new point, then draw the whole line again (on its own sheet)
    for (let i = 0; i < from.length; i++) {
      const points = (stroke.copies[i] = stroke.copies[i] || []);
      if (points.length === 0) points.push({ x: from[i][0], y: from[i][1], w });
      points.push({ x: to[i][0], y: to[i][1], w });
    }
    redrawSoon(brush); // (once per screen refresh, however fast the mouse is)
    return;
  }
  for (let i = 0; i < from.length; i++) {
    stroke.copyIndex = i;
    brush.segment(pen, from[i][0], from[i][1], to[i][0], to[i][1], w);
  }
}
// Make the box round this line big enough for a spot (and the brush size)
function growBox(x, y, w) {
  const b = stroke.box || (stroke.box = { left: x, top: y, right: x, bottom: y, w: 0 });
  b.left = Math.min(b.left, x);
  b.top = Math.min(b.top, y);
  b.right = Math.max(b.right, x);
  b.bottom = Math.max(b.bottom, y);
  b.w = Math.max(b.w, w);
}
// Draw a whole-line brush's line again.
// finished = you've let go (some brushes then taper the end of the line).
// Only the end of a line can still change (its tip, which way it's
// going), so everything before that is drawn once into a picture
// (stroke.frozen) and just copied after that. Without this, a long line
// would get slower and slower to draw
function drawWhole(brush, finished) {
  pen.fillStyle = pen.strokeStyle;
  const w = stroke.width;
  const keepTail = w * 6 + 20; // how much of the end can still change
  const lines = stroke.copies.map((points) => (points && points.length ? evenPoints(points) : null));
  lines.forEach(function (pts, i) {
    if (!pts || finished) return;
    const total = pts[pts.length - 1].s;
    if (total < w * 8 + keepTail) return; // (a short line's tips are still changing)
    let k = pts.length - 1;
    while (k > 0 && pts[k].s > total - keepTail) k--;
    const from = stroke.frozenAt[i] || 0;
    if (k - from < 30) return; // not much new yet
    if (!stroke.frozen) {
      stroke.frozen = document.createElement("canvas");
      stroke.frozen.width = canvas.width;
      stroke.frozen.height = canvas.height;
    }
    const frozenPen = stroke.frozen.getContext("2d");
    frozenPen.fillStyle = pen.fillStyle;
    frozenPen.strokeStyle = pen.strokeStyle;
    brush.drawRange(frozenPen, pts, Math.max(0, from - 1), k, false);
    stroke.frozenAt[i] = k;
  });
  pen.clearRect(0, 0, canvas.width, canvas.height);
  if (stroke.frozen) pen.drawImage(stroke.frozen, 0, 0);
  lines.forEach(function (pts, i) {
    if (pts) brush.drawRange(pen, pts, Math.max(0, (stroke.frozenAt[i] || 0) - 1), pts.length - 1, finished);
  });
}
// Redraw on the next screen refresh (the mouse can send hundreds of
// moves a second, but the screen only shows about 60 pictures a second)
let redrawFrame = null;
function redrawSoon(brush) {
  if (redrawFrame) return;
  redrawFrame = requestAnimationFrame(function () {
    redrawFrame = null;
    if (glass && stroke.copies.length) drawWhole(brush);
  });
}
function paintDab(x, y, w) {
  const brush = brushes[brushType()] || brushes.pen;
  startStroke(w); // a dab is where a new line starts
  for (const [px, py] of mirroredPoints(x, y)) growBox(px, py, w);
  if (brush.whole && glass) {
    stroke.copies = mirroredPoints(x, y).map(([px, py]) => [{ x: px, y: py, w }]);
    drawWhole(brush);
    return;
  }
  pen.fillStyle = pen.strokeStyle;
  mirroredPoints(x, y).forEach(function ([px, py], i) {
    stroke.copyIndex = i;
    brush.dab(pen, px, py, w);
  });
}
// Dashed lines showing where the mirror is
const mirrorLines = [document.createElement("div"), document.createElement("div")];
for (const line of mirrorLines) {
  line.style.cssText = "position: absolute; pointer-events: none; display: none; z-index: 5";
}
// (the kaleidoscope's lines: one through the middle for each slice)
const kaleidoscopeLines = [];
function showKaleidoscopeGuides(slices, area) {
  while (kaleidoscopeLines.length < slices) {
    const line = document.createElement("div");
    line.className = "kaleidoscopeLine";
    kaleidoscopeLines.push(line);
  }
  const reach = Math.hypot(area.w, area.h); // long enough to reach the corners
  kaleidoscopeLines.forEach(function (line, i) {
    if (i >= slices) {
      line.remove();
      return;
    }
    // (a line through the middle, turned to where each slice starts)
    line.style.cssText =
      "position: absolute; pointer-events: none; z-index: 5; height: 0; border-top: 2px dashed rgba(255, 126, 95, 0.5); width: " +
      reach + "px; left: " + (area.w / 2 - reach / 2) + "px; top: " + area.h / 2 + "px; transform: rotate(" + (i * 180) / slices + "deg)";
    stage.appendChild(line);
  });
}
function showMirrorGuides() {
  const mode = document.getElementById("mirrorMode").value;
  const area = areaSize();
  showKaleidoscopeGuides(kaleidoscopeSlices(mode), area);
  const [across, down] = mirrorLines;
  down.style.cssText =
    "position: absolute; pointer-events: none; z-index: 5; top: 0; height: " + area.h +
    "px; left: " + area.w / 2 + "px; width: 0; border-left: 2px dashed rgba(255, 126, 95, 0.7); display: " +
    (mode === "x" || mode === "xy" ? "block" : "none");
  across.style.cssText =
    "position: absolute; pointer-events: none; z-index: 5; left: 0; width: " + area.w +
    "px; top: " + area.h / 2 + "px; height: 0; border-top: 2px dashed rgba(255, 126, 95, 0.7); display: " +
    (mode === "y" || mode === "xy" ? "block" : "none");
  stage.appendChild(down);
  stage.appendChild(across);
}

// Set the pen's colour and size from the Home options
// ===== Brush size =====
// Thin/Medium/Thick buttons: move the slider to that size
const mostBrushSize = 100;
function setBrushSize(size) {
  document.getElementById("brushSize").value = size;
  showBrushSize();
}

// Show the size: the number, the preview dot, and which quick
// button (if any) matches. This only shows the size. It doesn't
// change any lines already drawn, or the colour
function showBrushSize() {
  const size = Number(document.getElementById("brushSize").value);
  const typed = document.getElementById("sizeNumber");
  if (document.activeElement !== typed) typed.value = size; // (not while you're typing in it)
  const dot = document.getElementById("sizePreview");
  const shown = Math.min(size, 40); // (the box is 44px: bigger sizes show as 40)
  dot.style.width = shown + "px";
  dot.style.height = shown + "px";
  for (const button of document.querySelectorAll(".sizePreset")) {
    button.style.fontWeight =
      Number(button.dataset.size) === size ? "bold" : "normal";
  }
}
showBrushSize(); // show the starting size (5)

// Type the size (1 to 100): it changes as you type, and a number that's
// too big or too small becomes the nearest one when you finish
function brushSizeTyped(finished) {
  const typed = document.getElementById("sizeNumber");
  const n = Math.round(Number(typed.value));
  if (typed.value === "" || !Number.isFinite(n)) {
    if (finished) typed.value = document.getElementById("brushSize").value; // (empty: back to what it was)
    return;
  }
  const size = Math.max(1, Math.min(mostBrushSize, n));
  document.getElementById("brushSize").value = size;
  if (finished) typed.value = size;
  showBrushSize();
}
document.getElementById("sizeNumber").addEventListener("input", () => brushSizeTyped(false));
document.getElementById("sizeNumber").addEventListener("change", () => brushSizeTyped(true));
document.getElementById("sizeNumber").addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    event.preventDefault();
    brushSizeTyped(true);
    this.blur(); // (back to drawing)
  }
});

// The Eraser really removes drawing. "destination-out" means
// "wherever the pen goes, cut the drawing away" so those pixels become
// see-through, instead of being painted over. The white you see behind
// is the canvas's background colour, which isn't part of the drawing.
// (The Eraser doesn't change the colour picker)
function setPen() {
  pen.globalCompositeOperation =
    tool === "eraser" ? "destination-out" : "source-over";
  pen.strokeStyle = document.getElementById("brushColour").value;
  pen.lineWidth = document.getElementById("brushSize").value;
  pen.lineCap = "round"; // makes the line ends smooth
  pen.lineJoin = "round"; // makes the corners smooth
}

// Menu buttons (Home, Insert): show that menu's options row.
// Only one row shows at a time. Clicking an open menu closes it.
// name is "home" or "insert" (matches the ids homeOptions, insertButton...)
function toggleMenu(name) {
  const menus = ["home", "insert", "tools"];
  const wasOpen =
    document.getElementById(name + "Options").style.display === "flex";

  // First close every menu
  for (const menu of menus) {
    document.getElementById(menu + "Options").style.display = "none";
    document.getElementById(menu + "Button").style.fontWeight = "normal";
  }

  // Then open the one you clicked (unless it was already open)
  if (!wasOpen) {
    document.getElementById(name + "Options").style.display = "flex";
    document.getElementById(name + "Button").style.fontWeight = "bold";
  }

  // The canvas area just got shorter or taller, so resize it
  fitCanvas();
}
