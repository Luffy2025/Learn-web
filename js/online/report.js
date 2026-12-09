// Report: tell the person who runs Sunrise (the admin) that someone was
// mean, rude, spammy… Reports go to the database (update 14), where only
// the admin can read them (Supabase -> Table Editor -> reports). Nobody
// else is told, not even the person reported.
//
// From: a message's menu (hold it down or right-click), a friend's ⋮ menu,
// or a friend request.

const reportReasons = [
  ["bullying", "Bullying or being mean"],
  ["inappropriate", "Rude or not OK for Sunrise"],
  ["spam", "Spam"],
  ["pretending", "Pretending to be someone else"],
  ["other", "Something else"],
];

// person: who; message: one of their messages (or null)
function openReport(person, message) {
  let dialog = document.getElementById("reportDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "reportDialog";
    dialog.innerHTML =
      '<form method="dialog">' +
      '<h3 id="reportTitle"></h3>' +
      '<p class="reportWords">Nobody is told who reported. If several people report the same person, Sunrise stops them sending messages and tells the person who runs Sunrise.</p>' +
      '<blockquote id="reportQuote"></blockquote>' +
      '<fieldset id="reportReasons"><legend>What\'s wrong?</legend></fieldset>' +
      '<label class="reportMore">Anything else? (optional)<textarea id="reportDetails" maxlength="500" rows="3"></textarea></label>' +
      '<label class="reportBlock"><input type="checkbox" id="reportAlsoBlock" /> Also block them</label>' +
      '<p id="reportMessage" role="alert"></p>' +
      '<div class="askButtons"><button type="button" id="reportCancel">Cancel</button>' +
      '<button type="submit" id="reportSend" class="reportSend"></button></div>' +
      "</form>";
    document.body.appendChild(dialog);
    const reasons = dialog.querySelector("#reportReasons");
    for (const [value, words] of reportReasons) {
      const label = document.createElement("label");
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "reportReason";
      radio.value = value;
      label.append(radio, document.createTextNode(" " + words));
      reasons.appendChild(label);
    }
    setIconLabel(dialog.querySelector("#reportSend"), "flag", "Send report");
    dialog.querySelector("#reportCancel").addEventListener("click", () => dialog.close());
    dialog.querySelector("form").addEventListener("submit", function (event) {
      event.preventDefault();
      sendReport();
    });
  }
  dialog.dataset.person = person;
  dialog.dataset.message = message ? String(message.id) : "";
  setIconLabel(dialog.querySelector("#reportTitle"), "flag", "Report " + nameOf(person));
  const quote = dialog.querySelector("#reportQuote");
  const words = message ? message.body || (message.file_kind ? "(a " + (message.file_kind === "video" ? "video" : "photo") + ")" : "") : "";
  quote.textContent = words.length > 200 ? words.slice(0, 200) + "…" : words;
  quote.style.display = message ? "" : "none";
  for (const radio of dialog.querySelectorAll('input[name="reportReason"]')) radio.checked = false;
  dialog.querySelector("#reportDetails").value = "";
  dialog.querySelector("#reportAlsoBlock").checked = false;
  dialog.querySelector("#reportMessage").textContent = "";
  dialog.querySelector("#reportSend").disabled = false;
  if (!dialog.open) dialog.showModal();
}

async function sendReport() {
  const dialog = document.getElementById("reportDialog");
  const picked = dialog.querySelector('input[name="reportReason"]:checked');
  const note = dialog.querySelector("#reportMessage");
  if (!picked) {
    note.textContent = "Pick what's wrong first.";
    return;
  }
  const person = dialog.dataset.person;
  const message = dialog.dataset.message ? Number(dialog.dataset.message) : null;
  const send = dialog.querySelector("#reportSend");
  send.disabled = true;
  note.textContent = "Sending…";
  try {
    await Server.report(person, message, picked.value, dialog.querySelector("#reportDetails").value.trim().slice(0, 500));
  } catch (problem) {
    note.textContent = friendlyError(problem); // (an old server: "run the newest update")
    send.disabled = false;
    return;
  }
  const alsoBlock = dialog.querySelector("#reportAlsoBlock").checked;
  dialog.close();
  if (alsoBlock)
    friendJob(function () {
      return Server.blockUser(person);
    });
  tellUser("Thanks for telling us", {
    words: "Your report was sent. " + (alsoBlock ? nameOf(person) + " is blocked, so they can't message you." : "If you don't want to hear from them, you can block them too."),
  });
}
