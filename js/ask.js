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
