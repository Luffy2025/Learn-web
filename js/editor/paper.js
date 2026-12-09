// See-through things: the drawing's background ("paper"), and how
// see-through each photo, sticker, shape or text box is.

// ===== The background =====
// White (the usual), see-through ("transparent": a checkerboard shows
// where nothing is drawn, and PNG, WebP and SVG pictures stay see-through
// there), or any colour. Home row → Background. Undo, saving and drawing
// together keep it.
let paperColour = "white";

function cleanPaper(colour) {
  if (colour === "transparent") return colour;
  if (typeof colour === "string" && /^#[0-9a-f]{6}$/i.test(colour)) return colour.toLowerCase();
  return "white";
}
// Show the background (and the Background box)
function setPaper(colour) {
  paperColour = cleanPaper(colour);
  const seeThrough = paperColour === "transparent";
  stage.classList.toggle("seeThroughPaper", seeThrough);
  stage.style.background = seeThrough ? "" : paperColour === "white" ? "white" : paperColour;
  const pick = document.getElementById("paperPick");
  const colourBox = document.getElementById("paperColour");
  if (pick) pick.value = seeThrough ? "transparent" : paperColour === "white" ? "white" : "colour";
  if (colourBox) {
    colourBox.style.display = pick && pick.value === "colour" ? "" : "none";
    if (!seeThrough && paperColour !== "white") colourBox.value = paperColour;
  }
}
document.getElementById("paperPick").addEventListener("change", function () {
  const colourBox = document.getElementById("paperColour");
  if (this.value === "colour") setPaper(colourBox.value === "#ffffff" ? "#fff3e0" : colourBox.value);
  else setPaper(this.value);
  saveState(); // for Undo (and friends drawing with you)
});
document.getElementById("paperColour").addEventListener("input", function () {
  setPaper(this.value);
});
document.getElementById("paperColour").addEventListener("change", function () {
  setPaper(this.value);
  saveState();
});

// ===== How see-through an item is =====
// 100 = solid (the usual), down to 0 = invisible. Only the item fades,
// not its selection box. Kept in data-opacity
function itemOpacity(item) {
  const value = Number(item.dataset.opacity);
  return item.dataset.opacity !== undefined && item.dataset.opacity !== "" && value >= 0 && value <= 100 ? value : 100;
}
function setItemOpacity(item, value) {
  value = Math.max(0, Math.min(100, Math.round(Number(value))));
  if (!(value >= 0)) value = 100;
  item.dataset.opacity = value === 100 ? "" : String(value);
  item.style.setProperty("--item-opacity", String(value / 100));
}
// The Opacity slider in the Properties panel (for everything selected)
document.getElementById("itemOpacity").addEventListener("input", function () {
  for (const item of selectedItems()) setItemOpacity(item, this.value);
  document.getElementById("itemOpacityShow").textContent = this.value + "%";
});
document.getElementById("itemOpacity").addEventListener("change", function () {
  saveState();
});
function showItemOpacity() {
  const row = document.getElementById("itemOpacityRow");
  if (!row) return;
  const items = selectedItems();
  row.style.display = items.length ? "" : "none";
  if (!items.length) return;
  const value = itemOpacity(selectedItem || items[0]);
  document.getElementById("itemOpacity").value = value;
  document.getElementById("itemOpacityShow").textContent = value + "%";
}
