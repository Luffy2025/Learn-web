// Adjust colours: change the hue, saturation, brightness and contrast of a
// whole drawing layer (to recolour something you've already drawn)

// ===== Adjust colours (Layers → Adjust colours) =====
// It changes the layer you're drawing on. While you slide, the browser
// shows it with a CSS filter (instant). Apply changes the real dots with
// exactly the same sums CSS uses, so what you see is what you get.

let adjusting = null; // the layer being adjusted (while the window is open)

function openAdjust() {
  if (canvas.dataset.hidden === "yes") {
    document.getElementById("homeHint").textContent = "Show the layer first (the eye button in Layers).";
    return;
  }
  adjusting = canvas;
  for (const [id, value] of [["adjHue", 0], ["adjSat", 100], ["adjBright", 100], ["adjContrast", 100]])
    document.getElementById(id).value = value;
  document.getElementById("adjustLayerName").textContent = canvas.dataset.name; // (text, never HTML)
  showAdjust();
  document.getElementById("adjustDialog").showModal();
}
function adjustValues() {
  return {
    hue: Number(document.getElementById("adjHue").value),
    sat: Number(document.getElementById("adjSat").value) / 100,
    bright: Number(document.getElementById("adjBright").value) / 100,
    contrast: Number(document.getElementById("adjContrast").value) / 100,
  };
}
// The sliders moved: show it (on the layer itself)
function showAdjust() {
  const v = adjustValues();
  document.getElementById("adjHueShow").textContent = v.hue + "°";
  document.getElementById("adjSatShow").textContent = Math.round(v.sat * 100) + "%";
  document.getElementById("adjBrightShow").textContent = Math.round(v.bright * 100) + "%";
  document.getElementById("adjContrastShow").textContent = Math.round(v.contrast * 100) + "%";
  if (adjusting)
    adjusting.style.filter =
      "hue-rotate(" + v.hue + "deg) saturate(" + v.sat + ") brightness(" + v.bright + ") contrast(" + v.contrast + ")";
}
function resetAdjust() {
  for (const [id, value] of [["adjHue", 0], ["adjSat", 100], ["adjBright", 100], ["adjContrast", 100]])
    document.getElementById(id).value = value;
  showAdjust();
}
// Cancel: back to how it was, straight away
function cancelAdjust() {
  if (adjusting) adjusting.style.filter = "";
  adjusting = null;
  document.getElementById("adjustDialog").close();
}
// Closing the window any other way (like Esc): the same
document.getElementById("adjustDialog").addEventListener("close", function () {
  if (adjusting) adjusting.style.filter = "";
  adjusting = null;
});

// The colour sums, the same as CSS filters (W3C "Filter Effects")
function hueMatrix(degrees) {
  const a = (degrees * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [
    0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
    0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
    0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
  ];
}
function saturateMatrix(s) {
  return [
    0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s,
    0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s,
  ];
}
function times(m, r, g, b) {
  return [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b];
}
// Apply: change the layer's real dots (one Undo step)
function applyAdjust() {
  const layer = adjusting;
  if (!layer) return;
  const v = adjustValues();
  layer.style.filter = "";
  adjusting = null;
  document.getElementById("adjustDialog").close();
  if (v.hue === 0 && v.sat === 1 && v.bright === 1 && v.contrast === 1) return; // nothing to do
  const p = layer.getContext("2d");
  const image = p.getImageData(0, 0, layer.width, layer.height);
  const d = image.data;
  const hue = hueMatrix(v.hue);
  const sat = saturateMatrix(v.sat);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue; // (see-through: nothing drawn here)
    let c = times(hue, d[i] / 255, d[i + 1] / 255, d[i + 2] / 255);
    c = times(sat, c[0], c[1], c[2]);
    for (let k = 0; k < 3; k++) {
      let x = Math.min(1, Math.max(0, c[k])) * v.bright; // (CSS clamps after each step)
      x = Math.min(1, Math.max(0, x));
      x = (x - 0.5) * v.contrast + 0.5;
      d[i + k] = Math.round(Math.min(1, Math.max(0, x)) * 255);
    }
  }
  p.putImageData(image, 0, 0);
  layerChanged(layer);
  saveState();
}
