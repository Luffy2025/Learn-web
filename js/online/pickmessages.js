// Pick several of your messages and delete (unsend) them together.
// The chat's ⋮ menu → "Select messages" (or "Select" on one of your own
// messages). Tap your messages to tick them, then Delete. Only your own
// can be picked: other people's messages can't be deleted for everyone.

let pickedMessages = null; // a Set of message ids while picking (null = not picking)

function startPickingMessages(firstId) {
  if (openChatId === null) return;
  pickedMessages = new Set();
  if (firstId !== undefined) pickedMessages.add(Number(firstId));
  document.getElementById("messageList").classList.add("picking");
  showPickedMessages();
}
function stopPickingMessages() {
  if (pickedMessages === null) return;
  pickedMessages = null;
  document.getElementById("messageList").classList.remove("picking");
  for (const holder of document.querySelectorAll("#messageList .messageHolder.picked")) holder.classList.remove("picked");
  const bar = document.getElementById("pickBar");
  if (bar) bar.remove();
  document.getElementById("messageForm").classList.remove("hiddenWhilePicking");
}
// The ticks, and the bar at the bottom: "3 selected · Delete · Cancel"
function showPickedMessages() {
  if (pickedMessages === null) return;
  // (messages that were unsent meanwhile drop out)
  for (const id of Array.from(pickedMessages)) if (!shownMessageData[id]) pickedMessages.delete(id);
  for (const holder of document.querySelectorAll("#messageList .messageHolder"))
    holder.classList.toggle("picked", pickedMessages.has(Number(holder.dataset.messageId)));
  let bar = document.getElementById("pickBar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "pickBar";
    const count = document.createElement("span");
    count.className = "pickCount";
    const all = document.createElement("button");
    all.className = "pickAll";
    setIconLabel(all, "check", "All mine");
    all.addEventListener("click", function () {
      for (const holder of document.querySelectorAll('#messageList .messageHolder[data-mine="1"]')) pickedMessages.add(Number(holder.dataset.messageId));
      showPickedMessages();
    });
    const del = document.createElement("button");
    del.className = "pickDelete";
    del.id = "pickDeleteButton";
    const cancel = document.createElement("button");
    cancel.textContent = "Cancel";
    cancel.addEventListener("click", stopPickingMessages);
    del.addEventListener("click", deletePickedMessages);
    bar.append(count, all, cancel, del);
    const form = document.getElementById("messageForm");
    form.parentElement.insertBefore(bar, form);
  }
  const n = pickedMessages.size;
  bar.querySelector(".pickCount").textContent = n === 0 ? "Tap your messages to pick them" : n + (n === 1 ? " message picked" : " messages picked");
  const del = bar.querySelector(".pickDelete");
  setIconLabel(del, "trash-2", n ? "Delete " + n : "Delete");
  del.disabled = n === 0;
  // (the message box hides while picking: the bar takes its place)
  document.getElementById("messageForm").classList.add("hiddenWhilePicking");
}
// While picking, tapping one of your messages ticks it (and does nothing else)
document.getElementById("messageList").addEventListener(
  "click",
  function (event) {
    if (pickedMessages === null) return;
    const holder = event.target.closest(".messageHolder");
    if (!holder) return;
    event.preventDefault();
    event.stopPropagation();
    if (holder.dataset.mine !== "1") {
      setChatStatus("You can only delete your own messages.");
      return;
    }
    const id = Number(holder.dataset.messageId);
    if (pickedMessages.has(id)) pickedMessages.delete(id);
    else pickedMessages.add(id);
    showPickedMessages();
  },
  true, // (before the message's own buttons)
);
// (and no menus while picking)
document.getElementById("messageList").addEventListener(
  "contextmenu",
  function (event) {
    if (pickedMessages !== null) {
      event.preventDefault();
      event.stopPropagation();
    }
  },
  true,
);

async function deletePickedMessages() {
  if (!pickedMessages || pickedMessages.size === 0) return;
  const ids = Array.from(pickedMessages);
  const n = ids.length;
  if (!(await askYesNo("Delete " + n + (n === 1 ? " message?" : " messages?"), { words: "They disappear for everyone in the chat.", yes: "Delete", danger: true }))) return;
  let failed = 0;
  for (const id of ids) {
    const message = shownMessageData[id];
    if (!message || message.sender !== currentUser.id) continue;
    try {
      if (message.file_path) await Server.removeChatFiles([message.file_path]).catch(function () {});
      await Server.unsendMessage(id);
      onUnsentMessage({ id });
    } catch (problem) {
      failed++;
    }
  }
  stopPickingMessages();
  setChatStatus(failed ? "Couldn't delete " + failed + (failed === 1 ? " message." : " messages.") : (n === 1 ? "Message deleted." : n + " messages deleted."));
}
