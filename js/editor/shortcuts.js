// Keyboard shortcuts (and changing them: press ? and click a key)

// ===== The one-key shortcuts =====
// You can change these (they're kept on this device). Ctrl+Z, Ctrl+S
// and the others with Ctrl stay the same (see undo.js and below)
const hotkeyActions = [
  { id: "cursor", key: "v", label: "Cursor (select and move items)", run: () => setTool("cursor"), button: "[onclick=\"setTool('cursor')\"]" },
  { id: "brush", key: "b", label: "Brush", run: () => setTool("brush"), button: "#brushTool" },
  { id: "eraser", key: "e", label: "Eraser", run: () => setTool("eraser"), button: "[onclick=\"setTool('eraser')\"]" },
  { id: "select", key: "l", label: "Select part of the drawing (lasso)", run: () => setTool("select"), button: "#selectTool" },
  { id: "curve", key: "p", label: "Curve", run: () => setTool("curve"), button: "#curveTool" },
  { id: "smudge", key: "s", label: "Smudge", run: () => setTool("smudge"), button: "#smudgeTool" },
  { id: "blur", key: "u", label: "Blur", run: () => setTool("blur"), button: "#blurTool" },
  { id: "fill", key: "g", label: "Paint bucket", run: () => setTool("fill"), button: "#fillTool" },
  { id: "lassofill", key: "k", label: "Lasso fill", run: () => setTool("lassofill"), button: "#lassoFillTool" },
  { id: "clone", key: "c", label: "Clone", run: () => setTool("clone"), button: "#cloneTool" },
  { id: "lighten", key: "o", label: "Lighten", run: () => setTool("lighten"), button: "#lightenTool" },
  { id: "darken", key: "d", label: "Darken", run: () => setTool("darken"), button: "#darkenTool" },
  { id: "picker", key: "i", label: "Colour picker", run: () => setTool("picker"), button: "#pickerTool" },
  { id: "smaller", key: "[", label: "Smaller brush", run: () => changeBrushSize(-1) },
  { id: "bigger", key: "]", label: "Bigger brush", run: () => changeBrushSize(1) },
  { id: "turn", key: "r", label: "Turn the view right (with Shift: left)", run: (event) => turnView(event.shiftKey ? -15 : 15), button: "[onclick=\"turnView(15)\"]", shiftButton: "[onclick=\"turnView(-15)\"]" },
  { id: "flip", key: "f", label: "Flip the view", run: () => flipView(), button: "#flipButton" },
  { id: "straight", key: "0", label: "Straight again", run: () => resetView(), button: "#viewLabel" },
];
// Keys that already do something else, so they can't be used
const hotkeysTaken = ["?", "/", " ", "enter", "escape", "tab", "backspace", "delete", "arrowleft", "arrowright", "arrowup", "arrowdown", "shift", "control", "alt", "meta", "capslock", "contextmenu"];
const hotkeyStore = "sunrise-hotkeys";

// Your changes: id → key ("" = no key)
function savedHotkeys() {
  try {
    return JSON.parse(localStorage.getItem(hotkeyStore) || "{}");
  } catch (problem) {
    return {};
  }
}
function hotkeyOf(action) {
  const mine = savedHotkeys();
  return action.id in mine ? mine[action.id] : action.key;
}
// How a key is written: "B", "[", "0"
function keyName(key) {
  return key ? (key.length === 1 ? key.toUpperCase() : key) : "none";
}

// Brush size: [ and ] (a bit at a time when small, more when big)
function changeBrushSize(direction) {
  const box = document.getElementById("brushSize");
  const now = Number(box.value);
  const step = now < 10 ? 1 : now < 30 ? 2 : 5;
  setBrushSize(Math.max(Number(box.min) || 1, Math.min(Number(box.max) || 100, now + direction * step)));
}

// Change one: id → key. If another one had that key, it loses it.
// Gives back the name of the one that lost it (or "")
function setHotkey(id, key) {
  const mine = savedHotkeys();
  let lost = "";
  if (key)
    for (const other of hotkeyActions)
      if (other.id !== id && hotkeyOf(other) === key) {
        mine[other.id] = "";
        lost = other.label;
      }
  const action = hotkeyActions.find((a) => a.id === id);
  if (key === action.key) delete mine[id];
  else mine[id] = key;
  localStorage.setItem(hotkeyStore, JSON.stringify(mine));
  showHotkeysOnButtons();
  return lost;
}
function resetHotkeys() {
  localStorage.removeItem(hotkeyStore);
  showHotkeysOnButtons();
}

// The buttons' tips say their key, like "Brush (B)"
function showHotkeysOnButtons() {
  for (const action of hotkeyActions) {
    const key = hotkeyOf(action);
    for (const [selector, shift] of [
      [action.button, false],
      [action.shiftButton, true],
    ]) {
      if (!selector) continue;
      const button = document.querySelector(selector);
      if (!button) continue;
      if (button.dataset.tip === undefined) button.dataset.tip = button.title;
      const label = key ? (shift ? "Shift+" : "") + keyName(key) : "no key";
      button.title = button.dataset.tip.replace(/\((Shift\+)?[^()\s]{1,3}\)/, "(" + label + ")");
    }
  }
}
showHotkeysOnButtons();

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
  // They don't work while you're typing, so typing "b" in a text box
  // still types a "b"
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
  const action = hotkeyActions.find((a) => hotkeyOf(a) === key);
  if (action) action.run(event);
});

// ===== Changing a key (in the Keyboard shortcuts window) =====
// Click the key, then press the new one. Esc = don't change it,
// Backspace = no key
let hotkeyWaiting = null; // { id, button }
function waitForHotkey(id, button) {
  if (hotkeyWaiting) hotkeyWaiting.button.classList.remove("waiting");
  hotkeyWaiting = { id, button };
  button.classList.add("waiting");
  button.textContent = "Press a key…";
  document.getElementById("hotkeyNote").textContent = "Press the new key. (Esc: keep it. Backspace: no key.)";
}
document.addEventListener(
  "keydown",
  function (event) {
    if (!hotkeyWaiting) return;
    event.preventDefault();
    event.stopPropagation(); // (so Esc doesn't close the window)
    const { id, button } = hotkeyWaiting;
    hotkeyWaiting = null;
    button.classList.remove("waiting");
    const note = document.getElementById("hotkeyNote");
    const key = event.key.toLowerCase();
    const action = hotkeyActions.find((a) => a.id === id);
    if (key === "escape") {
      note.textContent = "";
    } else if (key === "backspace" || key === "delete") {
      setHotkey(id, "");
      note.textContent = action.label + " has no key now.";
    } else if (event.ctrlKey || event.metaKey || event.altKey || key.length !== 1 || hotkeysTaken.includes(key)) {
      note.textContent = "That key can't be used. Try a letter, a number, [ or ].";
    } else {
      const lost = setHotkey(id, key);
      note.textContent = action.label + " is " + keyName(key) + " now." + (lost ? " (" + lost + " has no key now.)" : "");
    }
    // (all of them: another one might have lost its key)
    for (const cap of document.querySelectorAll("#shortcutList .keycap"))
      cap.textContent = keyName(hotkeyOf(hotkeyActions.find((a) => a.id === cap.dataset.hotkey)));
  },
  true, // (before anything else hears it)
);
document.getElementById("shortcutDialog").addEventListener("close", function () {
  hotkeyWaiting = null;
});
