// Keyboard shortcuts

// ===== Keyboard shortcuts =====
//   B = Brush, E = Eraser, V = Cursor, Ctrl+S = Save Picture
// (Ctrl+Z = Undo and Delete are further up.)
// They don't work while you're typing, so typing "b" in a text box
// still types a "b".
function anyDialogOpen() {
  return document.querySelector("dialog[open]") !== null;
}
document.addEventListener("keydown", function (event) {
  if (currentScreen !== "editor") return;
  const active = document.activeElement;
  // Ctrl+S (Cmd+S on a Mac): our Save Picture, not the browser's "Save page"
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key.toLowerCase() === "s"
  ) {
    event.preventDefault();
    if (anyDialogOpen()) return;
    if (active.isContentEditable) active.blur(); // finish typing first
    savePicture();
    return;
  }
  const typing =
    active.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName);
  if (
    typing ||
    anyDialogOpen() ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  )
    return;
  const key = event.key.toLowerCase();
  if (key === "b") setTool("brush");
  else if (key === "e") setTool("eraser");
  else if (key === "v") setTool("cursor");
  else if (key === "g") setTool("fill");
  else if (key === "i") setTool("picker");
  else if (key === "p") setTool("curve"); // (P for pen, like Photoshop)
  else if (key === "s") setTool("smudge");
  else if (key === "l") setTool("select"); // (L for lasso, like Photoshop)
  else if (key === "u") setTool("blur");
  else if (key === "r") turnView(event.shiftKey ? -15 : 15); // turn the view
  else if (key === "f") flipView(); // flip the view
  else if (key === "0") resetView(); // straight again
});
