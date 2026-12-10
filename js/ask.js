// Ask: Sunrise's own little panels, instead of the browser's plain
// prompt(), confirm() and alert() boxes (which look out of place).
//
//   const name = await askText("Rename layer", { value: "Layer 1" });   → text, or null for Cancel
//   if (!(await askYesNo("Delete this?", { yes: "Delete", danger: true }))) return;
//   await tellUser("Something happened.");
//
// One panel (#askDialog) does all three. Enter = OK, Escape = Cancel.

let askDone = null; // finishes the question that's open

function askPanel() {
  let dialog = document.getElementById("askDialog");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "askDialog";
  dialog.innerHTML =
    '<form method="dialog">' +
    '<h3 id="askTitle"></h3>' +
    '<p id="askWords"></p>' +
    '<input id="askInput" class="loginInput" autocomplete="off" />' +
    '<textarea id="askArea" class="loginInput" rows="3"></textarea>' +
    '<div id="askCount"></div>' +
    '<div class="askButtons">' +
    '<button type="button" id="askNo">Cancel</button>' +
    '<button type="submit" id="askYes" value="yes">OK</button>' +
    "</div>" +
    "</form>";
  document.body.appendChild(dialog);
  dialog.querySelector("form").addEventListener("submit", function (event) {
    event.preventDefault();
    finishAsk(true);
  });
  document.getElementById("askNo").addEventListener("click", function () {
    finishAsk(false);
  });
  dialog.addEventListener("cancel", function (event) {
    event.preventDefault(); // Escape
    finishAsk(false);
  });
  // Clicking the grey part outside the panel = Cancel
  dialog.addEventListener("pointerdown", function (event) {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      const outside =
        event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
      if (outside) finishAsk(false);
    }
  });
  // Enter in the big box makes a new line; Ctrl+Enter = OK
  document.getElementById("askArea").addEventListener("keydown", function (event) {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      finishAsk(true);
    }
  });
  for (const id of ["askInput", "askArea"])
    document.getElementById(id).addEventListener("input", showAskCount);
  return dialog;
}

function showAskCount() {
  const box = askBox();
  const count = document.getElementById("askCount");
  const most = Number(box.maxLength);
  count.textContent = box.style.display !== "none" && most > 0 && box.value.length > most * 0.7 ? box.value.length + " / " + most : "";
  // OK is greyed out while a "must type something" box is empty
  const yes = document.getElementById("askYes");
  if (askBox().dataset.needed === "yes") yes.disabled = box.value.trim() === "";
}
function askBox() {
  const area = document.getElementById("askArea");
  return area.style.display === "none" ? document.getElementById("askInput") : area;
}

function finishAsk(yes) {
  const dialog = document.getElementById("askDialog");
  if (!dialog || !askDone) return;
  if (yes && document.getElementById("askYes").disabled) return;
  const done = askDone;
  askDone = null;
  const box = askBox();
  const typed = box.style.display === "none" ? null : box.value;
  dialog.close();
  done(yes, typed);
}

// Open the panel. options:
//   words     smaller text under the title
//   yes, no   the button names ("OK", "Cancel")
//   danger    the yes button is red (for deleting things)
//   noCancel  just one button (for messages)
//   input     show a box to type in: { value, placeholder, most, lines, needed }
function openAsk(title, options) {
  const dialog = askPanel();
  if (askDone) finishAsk(false); // only one question at a time
  options = options || {};
  document.getElementById("askTitle").textContent = title;
  const words = document.getElementById("askWords");
  words.textContent = options.words || "";
  words.style.display = options.words ? "" : "none";
  const input = document.getElementById("askInput");
  const area = document.getElementById("askArea");
  const want = options.input;
  input.style.display = want && !want.lines ? "" : "none";
  area.style.display = want && want.lines ? "" : "none";
  document.getElementById("askCount").style.display = want ? "" : "none";
  const box = want && want.lines ? area : input;
  if (want) {
    box.value = want.value || "";
    box.placeholder = want.placeholder || "";
    if (want.most) box.maxLength = want.most;
    else box.removeAttribute("maxlength");
    if (want.lines) box.rows = want.lines;
    box.dataset.needed = want.needed ? "yes" : "";
  } else input.dataset.needed = area.dataset.needed = "";
  const yes = document.getElementById("askYes");
  const no = document.getElementById("askNo");
  yes.textContent = options.yes || "OK";
  yes.disabled = false;
  yes.classList.toggle("askDanger", !!options.danger);
  no.textContent = options.no || "Cancel";
  no.style.display = options.noCancel ? "none" : "";
  showAskCount();
  return new Promise(function (resolve) {
    askDone = function (ok, typed) {
      resolve({ ok, typed });
    };
    dialog.showModal();
    // Typing boxes: ready to type, with the old text selected.
    // Danger questions: the safe button (Cancel) is picked first
    if (want) {
      box.focus();
      box.select();
    } else if (options.danger) no.focus();
    else yes.focus();
  });
}

// A box to type in. Gives back the text (trimmed), or null for Cancel.
// options: words, value, placeholder, most (letters), lines (a bigger box),
// yes (button name), allowEmpty (OK with nothing typed gives "")
async function askText(title, options) {
  options = options || {};
  const answer = await openAsk(title, {
    words: options.words,
    yes: options.yes || "OK",
    input: {
      value: options.value,
      placeholder: options.placeholder,
      most: options.most,
      lines: options.lines,
      needed: !options.allowEmpty,
    },
  });
  if (!answer.ok) return null;
  return answer.typed.trim();
}

// Yes or no. Gives back true or false.
// options: words, yes, no (button names), danger (a red yes button)
async function askYesNo(title, options) {
  const answer = await openAsk(title, options);
  return answer.ok;
}

// Just a message, with an OK button
async function tellUser(title, options) {
  await openAsk(title, Object.assign({ noCancel: true }, options || {}));
}

// ===== Every window on phones: tap the grey part above it to close it =====
// On phones windows are sheets at the bottom (css/dialogs.css), and a long
// one's Close button can be far down. Tapping outside the sheet works like
// Escape: the window's own "cancel" runs first, and can say no.
// (Sunrise's own question box above does this itself, on every screen)
let sheetPressOutside = null;
function outsideDialog(event) {
  const d = event.target;
  if (!(d instanceof HTMLDialogElement) || !d.open || d.id === "askDialog") return null;
  if (!window.matchMedia("(max-width: 599px)").matches) return null;
  const box = d.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  return outside ? d : null;
}
document.addEventListener("pointerdown", function (event) {
  sheetPressOutside = outsideDialog(event); // (pressed outside: wait for the finger to lift)
});
document.addEventListener("pointerup", function (event) {
  const d = outsideDialog(event);
  const started = sheetPressOutside;
  sheetPressOutside = null;
  if (!d || d !== started) return; // (a drag that started inside the window doesn't count)
  if (d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
});

// ===== Long windows: a ✕ that stays at the top =====
// These windows are long (on phones you'd scroll all the way down to find
// Close), so they get a ✕ in the top corner that stays there as you
// scroll. It closes the window like Escape does
for (const id of ["accountDialog", "shortcutDialog", "badgeDialog", "historyDialog", "timelapseDialog", "paletteDialog", "profileDialog"]) {
  const d = document.getElementById(id);
  if (!d) continue;
  const x = document.createElement("button");
  x.type = "button";
  x.className = "dialogX";
  x.title = "Close";
  x.setAttribute("aria-label", "Close");
  x.appendChild(iconElement("x"));
  x.addEventListener("click", function () {
    if (d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
  });
  d.prepend(x);
}

// ===== Phones: pull a window down to close it =====
// On phones windows are sheets at the bottom (css/dialogs.css). Pulling one
// down from its top (when it's scrolled to the top) moves it with your
// finger; let go far enough down (or flick it) and it closes, like Escape.
// Not when you start on something you drag or type in
let sheetPull = null;
function scrolledInside(el, d) {
  for (let node = el; node && node !== d; node = node.parentElement) if (node.scrollTop > 0) return true;
  return d.scrollTop > 0;
}
document.addEventListener(
  "touchstart",
  function (event) {
    sheetPull = null;
    if (event.touches.length !== 1 || !window.matchMedia("(max-width: 599px)").matches) return;
    const d = event.target.closest && event.target.closest("dialog[open]");
    if (!d || event.target.closest('input, textarea, select, canvas, [contenteditable="true"], .noSheetPull')) return;
    if (scrolledInside(event.target, d)) return;
    sheetPull = { d, y0: event.touches[0].clientY, x0: event.touches[0].clientX, dy: 0, t0: Date.now(), moving: false };
  },
  { passive: true },
);
document.addEventListener(
  "touchmove",
  function (event) {
    const p = sheetPull;
    if (!p) return;
    const dy = event.touches[0].clientY - p.y0;
    const dx = event.touches[0].clientX - p.x0;
    if (!p.moving) {
      // (it must start as a pull downwards; anything else is scrolling)
      if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
      if (dy <= 0 || Math.abs(dx) > dy) {
        sheetPull = null;
        return;
      }
      p.moving = true;
      p.d.style.transition = "none";
    }
    event.preventDefault(); // (the window moves, the page doesn't scroll)
    p.dy = Math.max(0, dy);
    p.d.style.transform = "translateY(" + p.dy + "px)";
  },
  { passive: false },
);
function letGoOfSheet() {
  const p = sheetPull;
  sheetPull = null;
  if (!p || !p.moving) return;
  const d = p.d;
  const flick = p.dy > 50 && Date.now() - p.t0 < 300;
  d.style.transition = "transform 0.2s ease";
  if (p.dy > Math.min(160, d.offsetHeight * 0.3) || flick) {
    d.style.transform = "translateY(100%)";
    setTimeout(function () {
      d.style.transition = d.style.transform = "";
      if (d.dispatchEvent(new Event("cancel", { cancelable: true }))) d.close();
    }, 190);
  } else {
    d.style.transform = "";
    setTimeout(() => (d.style.transition = ""), 220);
  }
}
document.addEventListener("touchend", letGoOfSheet);
document.addEventListener("touchcancel", letGoOfSheet);
