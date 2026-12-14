// A window to draw a quick picture in (comics.js and requests.js): the
// games' drawing board (makePad, games.js) with its colours and tools.
// drawInWindow({ title, words, before }) gives back the picture (small
// enough to send; raw: true = the whole 800 × 600 PNG, for Maker), or null
// if you cancel. before = a picture to show
// above the board (like the comic's last panel, to carry on the story).

function drawInWindow(options) {
  return new Promise(function (done) {
    let dialog = document.getElementById("padDialog");
    if (dialog) dialog.remove();
    dialog = document.createElement("dialog");
    dialog.id = "padDialog";
    dialog.setAttribute("aria-labelledby", "padTitle");
    const title = document.createElement("h3");
    title.id = "padTitle";
    setIconLabel(title, options.icon || "pencil", options.title || "Draw");
    const words = document.createElement("p");
    words.className = "padWords";
    words.textContent = options.words || "";
    dialog.append(title, words);
    if (options.before) {
      const before = document.createElement("div");
      before.className = "padBefore";
      const label = document.createElement("small");
      label.textContent = options.beforeWords || "Before yours:";
      const img = document.createElement("img");
      img.src = options.before;
      img.alt = options.beforeWords || "The picture before yours";
      before.append(label, img);
      dialog.appendChild(before);
    }
    const holder = document.createElement("div");
    holder.className = "padWindowBoard noSheetPull";
    dialog.appendChild(holder);
    const pad = makePad(holder); // (games.js)
    padTools(pad, holder, () => {}, () => {});
    const note = document.createElement("p");
    note.className = "padNote";
    note.setAttribute("role", "status");
    const buttons = document.createElement("div");
    buttons.className = "askButtons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = "Cancel";
    const send = document.createElement("button");
    send.type = "button";
    send.id = "padSend";
    send.className = "weeklyGo";
    setIconLabel(send, "send", options.send || "Send");
    buttons.append(cancel, send);
    dialog.append(note, buttons);
    document.body.appendChild(dialog);
    let answered = false;
    const finish = function (picture) {
      if (answered) return;
      answered = true;
      if (dialog.open) dialog.close();
      dialog.remove();
      done(picture);
    };
    cancel.addEventListener("click", () => finish(null));
    dialog.addEventListener("cancel", function (event) {
      // (pulling it down or Escape: ask first if there's a drawing)
      if (!pad.strokes.length) return finish(null);
      event.preventDefault();
      askYesNo("Throw this drawing away?", { yes: "Throw it away", no: "Keep drawing", danger: true }).then((sure) => sure && finish(null));
    });
    send.addEventListener("click", async function () {
      if (!pad.strokes.length) {
        note.textContent = "Draw something first!";
        return;
      }
      send.disabled = true;
      note.textContent = "Sending…";
      try {
        // (raw: the whole picture, for Maker to cut out; otherwise small enough to send)
        finish(options.raw ? pad.picture().toDataURL("image/png") : await smallPostPicture(pad.picture().toDataURL("image/png"))); // (contests.js)
      } catch (problem) {
        note.textContent = friendlyError(problem);
        send.disabled = false;
      }
    });
    dialog.showModal();
    dialog.pad = pad; // (for the tests)
  });
}
