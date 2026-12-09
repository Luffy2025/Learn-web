// The ruler (a straight edge to draw along) and the reference image
// (a picture to look at while you draw). Neither is ever in the drawing.

// ===== Ruler =====
// A bar across the drawing. Start a line on (or near) it and the line
// follows it perfectly straight. Drag the middle to move it, drag an end
// to turn it or make it longer (hold Shift for steps of 15°).
// Tools → Ruler shows and hides it.
let ruler = null; // { x1, y1, x2, y2 } in drawing pixels, or null = hidden
let onRuler = false; // is the line you're drawing following the ruler?

const rulerLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
rulerLayer.id = "rulerLayer";
rulerLayer.style.cssText = "position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; z-index: 5";

function toggleRuler() {
  if (ruler) ruler = null;
  else {
    // Across the middle of what you can see
    const w = canvas.width;
    const h = canvas.height;
    ruler = { x1: w * 0.2, y1: h * 0.5, x2: w * 0.8, y2: h * 0.5 };
  }
  showRuler();
}
// How far (in drawing pixels) counts as "on the ruler": about 30 screen pixels
function rulerReach() {
  return 30 / zoom;
}
// The nearest spot on the ruler's middle line, and how far away it is
function rulerNearest(spot) {
  const dx = ruler.x2 - ruler.x1;
  const dy = ruler.y2 - ruler.y1;
  const length2 = dx * dx + dy * dy || 1;
  // (along the whole line, past the ends too: a ruler's edge goes on)
  const t = ((spot.x - ruler.x1) * dx + (spot.y - ruler.y1) * dy) / length2;
  const x = ruler.x1 + t * dx;
  const y = ruler.y1 + t * dy;
  return { x, y, far: Math.hypot(spot.x - x, spot.y - y), t };
}
// The brush asks: where should this point go?
// starting = the first point of a line (decides if the line follows the ruler)
function rulerPoint(spot, starting) {
  if (!ruler) {
    onRuler = false;
    return spot;
  }
  if (starting) {
    const near = rulerNearest(spot);
    onRuler = near.far <= rulerReach() && near.t > -0.1 && near.t < 1.1;
  }
  if (!onRuler) return spot;
  const near = rulerNearest(spot);
  return { x: near.x, y: near.y };
}

function showRuler() {
  const button = document.getElementById("rulerButton");
  if (button) button.classList.toggle("on", !!ruler);
  if (!ruler) {
    rulerLayer.remove();
    return;
  }
  const w = canvas.width;
  const h = canvas.height;
  rulerLayer.setAttribute("width", w);
  rulerLayer.setAttribute("height", h);
  rulerLayer.setAttribute("viewBox", "0 0 " + w + " " + h);
  const { x1, y1, x2, y2 } = ruler;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  const s = 1 / zoom; // one screen pixel
  const band = 34 * s;
  // Tick marks every 10 pixels, longer every 50 and 100
  let ticks = "";
  for (let d = 0; d <= length; d += 10) {
    const long = d % 100 === 0 ? 0.5 : d % 50 === 0 ? 0.35 : 0.2;
    ticks += '<line x1="' + d + '" y1="' + -band / 2 + '" x2="' + d + '" y2="' + (-band / 2 + band * long) + '" />';
  }
  rulerLayer.innerHTML =
    '<g transform="translate(' + x1 + " " + y1 + ") rotate(" + angle + ')">' +
    '<rect class="rulerBody" x="0" y="' + -band / 2 + '" width="' + length + '" height="' + band + '" rx="' + 6 * s + '" />' +
    '<g class="rulerTicks" stroke-width="' + s + '">' + ticks + "</g>" +
    '<line class="rulerEdge" x1="0" y1="0" x2="' + length + '" y2="0" stroke-width="' + 1.5 * s + '" />' +
    '<text class="rulerAngle" x="' + length / 2 + '" y="' + band * 0.38 + '" font-size="' + 11 * s + '">' +
    Math.round(((-angle % 180) + 180) % 180) + "°  ·  " + Math.round(length) + " px</text>" +
    "</g>" +
    '<circle class="rulerEnd" data-end="1" cx="' + x1 + '" cy="' + y1 + '" r="' + 11 * s + '" stroke-width="' + 2 * s + '" />' +
    '<circle class="rulerEnd" data-end="2" cx="' + x2 + '" cy="' + y2 + '" r="' + 11 * s + '" stroke-width="' + 2 * s + '" />';
  if (rulerLayer.parentNode !== stage) stage.appendChild(rulerLayer);
}

// Dragging the ruler (its body moves it, its ends turn and stretch it)
rulerLayer.addEventListener("pointerdown", function (event) {
  const end = event.target.dataset && event.target.dataset.end;
  const onBody = event.target.classList && event.target.classList.contains("rulerBody");
  if (!end && !onBody) return;
  event.stopPropagation(); // (don't start drawing)
  event.preventDefault();
  const from = canvasPoint(event);
  const start = Object.assign({}, ruler);
  // (the ruler is drawn again as it moves, which throws away the piece you
  // pressed, so the moves are followed on the ruler's own layer, which stays)
  const pointer = event.pointerId;
  try {
    rulerLayer.setPointerCapture(pointer);
  } catch (problem) {
    // (fine: the window still hears the moves)
  }
  const move = function (e) {
    if (e.pointerId !== pointer) return;
    const now = canvasPoint(e);
    if (end) {
      let x = now.x;
      let y = now.y;
      // Shift: keep to steps of 15°
      if (e.shiftKey) {
        const ox = end === "1" ? start.x2 : start.x1;
        const oy = end === "1" ? start.y2 : start.y1;
        const a = Math.round(Math.atan2(y - oy, x - ox) / (Math.PI / 12)) * (Math.PI / 12);
        const r = Math.hypot(x - ox, y - oy);
        x = ox + r * Math.cos(a);
        y = oy + r * Math.sin(a);
      }
      ruler["x" + end] = x;
      ruler["y" + end] = y;
    } else {
      const dx = now.x - from.x;
      const dy = now.y - from.y;
      ruler = { x1: start.x1 + dx, y1: start.y1 + dy, x2: start.x2 + dx, y2: start.y2 + dy };
    }
    showRuler();
  };
  const up = function (e) {
    if (e.pointerId !== pointer) return;
    window.removeEventListener("pointermove", move, true);
    window.removeEventListener("pointerup", up, true);
    window.removeEventListener("pointercancel", up, true);
  };
  window.addEventListener("pointermove", move, true);
  window.addEventListener("pointerup", up, true);
  window.addEventListener("pointercancel", up, true);
});

// ===== Reference image =====
// A picture from your device, in a little window you can move, resize and
// make see-through. It's only on your screen: never saved or shared.
function openReference() {
  document.getElementById("referenceInput").click();
}
document.getElementById("referenceInput").addEventListener("change", function () {
  const file = this.files && this.files[0];
  this.value = "";
  if (!file || !file.type.startsWith("image/")) return;
  const reader = new FileReader();
  reader.onload = function () {
    showReference(reader.result);
  };
  reader.readAsDataURL(file);
});
function showReference(picture) {
  let box = document.getElementById("referenceBox");
  if (!box) {
    box = document.createElement("div");
    box.id = "referenceBox";
    box.innerHTML =
      '<div class="referenceTop">' +
      '<span class="referenceTitle"></span>' +
      '<input type="range" class="referenceSee" min="15" max="100" value="100" title="How see-through it is" />' +
      '<button type="button" class="referenceClose" title="Close the reference image"></button>' +
      "</div>" +
      '<img alt="Your reference picture" draggable="false" />';
    box.querySelector(".referenceTitle").appendChild(iconElement("image"));
    box.querySelector(".referenceTitle").appendChild(document.createTextNode(" Reference"));
    setIconLabel(box.querySelector(".referenceClose"), "x");
    box.querySelector(".referenceSee").addEventListener("input", function () {
      box.querySelector("img").style.opacity = this.value / 100;
    });
    box.querySelector(".referenceClose").addEventListener("click", closeReference);
    // Drag it by its top bar
    const top = box.querySelector(".referenceTop");
    top.addEventListener("pointerdown", function (event) {
      if (event.target.closest("button, input")) return;
      event.preventDefault();
      const start = { x: event.clientX, y: event.clientY, left: box.offsetLeft, top: box.offsetTop };
      top.setPointerCapture(event.pointerId);
      const move = function (e) {
        const left = Math.max(0, Math.min(window.innerWidth - 60, start.left + e.clientX - start.x));
        const topY = Math.max(0, Math.min(window.innerHeight - 40, start.top + e.clientY - start.y));
        box.style.left = left + "px";
        box.style.top = topY + "px";
        box.style.right = "auto";
      };
      const up = function () {
        top.removeEventListener("pointermove", move);
        top.removeEventListener("pointerup", up);
      };
      top.addEventListener("pointermove", move);
      top.addEventListener("pointerup", up);
    });
    document.body.appendChild(box);
  }
  box.querySelector("img").src = picture;
  box.style.display = "";
}
function closeReference() {
  const box = document.getElementById("referenceBox");
  if (box) box.remove();
}
