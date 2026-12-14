// Friend suggestions (update 21): "People you might know" in Chat →
// Friends, under your friends. They're friends of your friends (most
// friends in common first) who let friends of friends add them. Add sends
// a friend request, like typing their username.

let suggestionsLoadedAt = 0;
let suggestionsList = [];

// (refreshFriends calls this: at most once a minute, unless forced)
async function loadSuggestions(force) {
  if (!currentUser || !Server.friendSuggestions) return;
  if (!force && Date.now() - suggestionsLoadedAt < 60000) {
    showSuggestions();
    return;
  }
  suggestionsLoadedAt = Date.now();
  try {
    suggestionsList = await Server.friendSuggestions();
  } catch (problem) {
    suggestionsList = []; // (no update 21 on the server yet)
  }
  for (const s of suggestionsList)
    if (!people[s.id]) people[s.id] = { id: s.id, username: s.username, display_name: s.display_name, avatar: s.avatar };
  showSuggestions();
}

function showSuggestions() {
  let box = document.getElementById("friendSuggestions");
  const list = document.getElementById("friendList");
  if (!list) return;
  if (!box) {
    box = document.createElement("div");
    box.id = "friendSuggestions";
    list.after(box);
  }
  box.textContent = "";
  const shown = suggestionsList.filter((s) => !friends.some((f) => f.id === s.id));
  box.hidden = shown.length === 0;
  if (!shown.length) return;
  box.appendChild(sectionTitle("People you might know"));
  for (const s of shown) {
    const row = personLine(s.id, s.display_name, s.username); // (chat.js)
    row.classList.add("suggestionRow");
    const mutual = document.createElement("small");
    mutual.className = "suggestionMutual";
    const n = Number(s.mutual) || 0;
    mutual.textContent = n === 1 ? "1 friend in common" : n + " friends in common";
    row.querySelector(".personAt").after(mutual);
    const add = smallButton("Add", () => addSuggestion(s, add), false, "user-plus"); // (chat.js)
    add.classList.add("suggestionAdd");
    add.style.marginLeft = "auto"; // (to the right: smallButton puts its own gap there)
    add.title = "Send " + nameOf(s.id, s.display_name) + " a friend request";
    row.appendChild(add);
    box.appendChild(row);
  }
}

async function addSuggestion(s, button) {
  button.disabled = true;
  let result;
  try {
    result = await Server.sendFriendRequest(s.username);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    button.disabled = false;
    return;
  }
  setChatStatus(result === "accepted" ? "You're now friends with " + nameOf(s.id, s.display_name) + "!" : result === "sent" ? "Request sent to " + nameOf(s.id, s.display_name) + "." : result === "not-allowed" ? nameOf(s.id, s.display_name) + " isn't taking friend requests right now." : "Couldn't send it.");
  suggestionsList = suggestionsList.filter((x) => x.id !== s.id);
  await refreshFriends();
}
