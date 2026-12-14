// Pin and archive chats (like WhatsApp). A chat's ⋮ menu:
//   * Pin to top: it stays at the top of your chat list (up to 5)
//   * Archive: it goes in "Archived chats" at the bottom of the list (out
//     of the way, not deleted; new messages still come)
// Kept with your settings (settings.js: look.pinnedChats and
// look.archivedChats), so they're the same on every device.

let archivedOpen = false; // showing the archived chats?
const mostPinnedChats = 5;

function chatPinned(id) {
  return lookNow().pinnedChats.includes(id);
}
function chatArchived(id) {
  return lookNow().archivedChats.includes(id);
}
// The chats in list order: pinned ones first (in the order you pinned them)
function orderedChats() {
  const pins = lookNow().pinnedChats;
  const pinned = pins.map((id) => chats.find((c) => c.id === id)).filter(Boolean);
  return pinned.concat(chats.filter((c) => !pins.includes(c.id)));
}
function setChatPinned(id, on) {
  const look = lookNow();
  let pins = look.pinnedChats.filter((x) => x !== id);
  if (on) {
    if (pins.length >= mostPinnedChats) {
      setChatStatus("You can pin up to " + mostPinnedChats + " chats. Unpin one first.");
      return;
    }
    pins = pins.concat(id);
    look.archivedChats = look.archivedChats.filter((x) => x !== id); // (a pinned chat isn't archived)
  }
  look.pinnedChats = pins;
  saveLook(look);
  renderChatList();
  setChatStatus(on ? "Pinned to the top of your chats." : "Unpinned.");
}
function setChatArchived(id, on) {
  const look = lookNow();
  look.archivedChats = look.archivedChats.filter((x) => x !== id).concat(on ? [id] : []);
  if (on) look.pinnedChats = look.pinnedChats.filter((x) => x !== id);
  if (!look.archivedChats.length) archivedOpen = false; // (the last one out: back to your chats)
  saveLook(look);
  renderChatList();
  setChatStatus(on ? "Archived. It's in Archived chats, at the bottom of the list." : "Back in your chats.");
}
// For a chat's ⋮ menu (chat.js chatMenuItems)
function chatPlaceItems(chat) {
  const pinned = chatPinned(chat.id);
  const archived = chatArchived(chat.id);
  return [
    { icon: "bookmark", label: pinned ? "Unpin" : "Pin to top", action: () => setChatPinned(chat.id, !pinned) },
    { icon: "folder", label: archived ? "Unarchive" : "Archive", action: () => setChatArchived(chat.id, !archived) },
  ];
}
// The row at the bottom of the list: "Archived chats (2)", or "Back to your chats"
function archivedRow(count) {
  const row = document.createElement("button");
  row.type = "button";
  row.id = "archivedRow";
  row.className = "archivedRow";
  setIconLabel(row, archivedOpen ? "arrow-left" : "folder", archivedOpen ? "Back to your chats" : "Archived chats (" + count + ")");
  row.addEventListener("click", function () {
    archivedOpen = !archivedOpen;
    renderChatList();
  });
  return row;
}
