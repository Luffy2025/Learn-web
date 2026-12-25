// People (names, nicknames, pictures), friends and chat

// ===== People: names, nicknames and profile pictures =====
const people = {}; // everyone we know about: id → { username, display_name, avatar }
let peopleCheckedAt = 0; // when their pictures were last checked
let nicknames = {}; // your private names for people: id → "nickname"

// Get names and pictures for anyone we don't know yet.
// (Every 5 minutes, check everyone again, in case they changed)
async function learnPeople(ids) {
  const stale = Date.now() - peopleCheckedAt > 5 * 60 * 1000;
  const wanted = Array.from(new Set(ids)).filter(function (id) {
    return id && (stale || !people[id]);
  });
  if (wanted.length === 0) return;
  if (stale) peopleCheckedAt = Date.now();
  try {
    for (const person of await Server.profiles(wanted))
      people[person.id] = person;
  } catch (problem) {
    // Not important enough to show a message: names still show
  }
}

// Who's online: id → true (green) or false (grey). Only friends are
// in here; the server doesn't tell anyone else
const onlineNow = {};

// A profile picture with a green (online) or grey (offline) dot
function avatarWithDot(id, size) {
  const picture = avatarElement(id, size);
  if (onlineNow[id] === undefined) return picture; // not a friend: no dot
  const holder = document.createElement("span");
  holder.style.cssText =
    "position: relative; display: inline-flex; flex-shrink: 0; vertical-align: middle";
  holder.appendChild(picture);
  const dot = document.createElement("span");
  const dotSize = Math.max(8, Math.round(size * 0.38));
  dot.className = "onlineDot";
  dot.dataset.online = onlineNow[id] ? "yes" : "no";
  dot.title = onlineNow[id] ? "Online" : "Offline";
  dot.style.cssText =
    "position: absolute; right: -1px; bottom: -1px; width: " +
    dotSize +
    "px; height: " +
    dotSize +
    "px; border-radius: 50%; border: 2px solid white; box-sizing: border-box; background: " +
    (onlineNow[id] ? "#2ecc40" : "#9e9e9e");
  presenceDot(dot, id); // (Busy or Do not disturb: presence.js)
  holder.appendChild(dot);
  return holder;
}

// Tell the server "I'm here" now, and every minute while Sunrise is
// showing (so friends see a green dot)
let onlineTimer = null;
function startOnline() {
  stopOnline();
  imHere();
  onlineTimer = setInterval(imHere, 60000);
}
function stopOnline() {
  clearInterval(onlineTimer);
  onlineTimer = null;
}
function imHere() {
  if (currentUser === null || document.visibilityState !== "visible") return;
  Server.iAmOnline().catch(function () {});
}
document.addEventListener("visibilitychange", imHere);
// Closing Sunrise: say "I'm leaving" (if there's time before it closes)
window.addEventListener("pagehide", function () {
  if (currentUser !== null) Server.iAmOffline().catch(function () {});
});

// The name to show for someone: your nickname for them, or their name
function nameOf(id, fallback) {
  if (nicknames[id]) return nicknames[id];
  if (people[id]) return people[id].display_name;
  return fallback || "Someone";
}

// A round profile picture. No picture? Their first letter on a colour
// (the same colour every time for the same person)
// (frame: a picture frame to show instead of theirs, looks.js)
function avatarElement(id, size, frame) {
  const person = people[id];
  const picture = person && person.avatar;
  let element;
  if (picture && picture.startsWith("data:image/")) {
    element = document.createElement("img");
    element.src = picture;
    element.alt = "";
    element.style.objectFit = "cover";
  } else {
    element = document.createElement("span");
    const name = (person && person.display_name) || "?";
    element.textContent = name[0].toUpperCase();
    let number = 0;
    for (const letter of (person && person.username) || name)
      number = (number * 31 + letter.charCodeAt(0)) % 360;
    element.style.background = "hsl(" + number + ", 55%, 55%)";
    element.style.color = "white";
    element.style.display = "inline-flex";
    element.style.alignItems = "center";
    element.style.justifyContent = "center";
    element.style.fontWeight = "bold";
    element.style.fontSize = Math.round(size * 0.5) + "px";
    element.style.fontFamily = "Arial";
  }
  element.style.width = size + "px";
  element.style.height = size + "px";
  element.style.borderRadius = "50%";
  element.style.flexShrink = "0";
  element.style.verticalAlign = "middle";
  return applyFrame(element, id, size, frame); // (their picture frame, if they picked one: looks.js)
}

// ===== Friends and chat (the bottom panel) =====
let friends = []; // your friends and friend requests, from the server
let blocked = []; // people you blocked
let chats = []; // your chats, newest first
let openChatId = null; // the chat showing on the right
let shownMessages = new Set(); // ids of the messages showing, so none show twice
let stopListening = null; // stops the live updates
let checkTimer = null; // checks for news every 30 seconds, just in case
let chatHeaderKey = ""; // what the chat's top line shows, to only redraw it when it changes
const soonTimers = {};

// Phones: a thinner chat list, so there's room for the messages
if (window.innerWidth < 700)
  document.getElementById("chatListBox").style.width = "110px";

async function startChat() {
  stopChat();
  showChatTab("chats");
  try {
    nicknames = await Server.myNicknames();
  } catch (problem) {
    nicknames = {};
  }
  startOnline();
  refreshFriends();
  refreshChats().then(cleanOldChatFiles);
  stopListening = Server.listen({
    message: onNewMessage,
    unsent: onUnsentMessage,
    edited: applyEdit,
    friendship: function () {
      soon(refreshFriends);
    },
    chatMember: function () {
      soon(refreshChats);
    },
    share: function () {
      soon(refreshInbox);
    },
    status: function (status) {
      setChatStatus(
        status === "CHANNEL_ERROR" || status === "TIMED_OUT"
          ? "Live updates paused. Checking every 30 seconds."
          : "",
        true,
      );
    },
  });
  startCallListening(); // (calls.js)
  if (typeof startBigMessages === "function") startBigMessages(); // (bigmessage.js: big messages from Sunrise, on their own channel)
  // Live updates can stop (like when a phone sleeps), so also check
  // every 30 seconds while the page is showing
  checkTimer = setInterval(function () {
    if (document.visibilityState !== "visible") return;
    refreshFriends();
    refreshChats();
    refreshInbox(); // (drawings shared with you: Notifications)
  }, 30000);
}

function stopChat() {
  stopCallListening(); // (and hangs up any call)
  if (typeof stopBigMessages === "function") stopBigMessages(); // (bigmessage.js: closed, its queue forgotten)
  stopOnline();
  for (const id in onlineNow) delete onlineNow[id];
  if (stopListening) stopListening();
  stopListening = null;
  leaveChatChannel();
  closeMenu();
  stopEditing();
  clearInterval(checkTimer);
  friends = [];
  blocked = [];
  chats = [];
  nicknames = {};
  openChatId = null;
  chatHeaderKey = "";
  document.getElementById("chatList").innerHTML = "";
  document.getElementById("friendList").innerHTML = "";
  document.getElementById("messageList").innerHTML = "";
  document.getElementById("chatsBadge").textContent = "";
  document.getElementById("friendsBadge").textContent = "";
  document.getElementById("groupsBadge").textContent = "";
  document.getElementById("messageForm").style.display = "none";
  closeEmojiPicker();
  const header = document.getElementById("chatHeader");
  header.textContent = "Log in to chat with your friends.";
  header.style.color = "#777";
}

// Messages are deleted after 7 days (the server does that). Their
// photos and videos are deleted here, because the server isn't allowed
// to delete stored files. Once a day is enough. (The server only lets
// you delete your own files, or every file in a chat you could delete)
async function cleanOldChatFiles() {
  const last = Number(localStorage.getItem("drawlab.filesCleaned") || 0);
  if (Date.now() - last < 24 * 60 * 60 * 1000) return;
  localStorage.setItem("drawlab.filesCleaned", String(Date.now()));
  for (const chat of chats) {
    try {
      await Server.removeChatFiles(await Server.oldChatFiles(chat.id));
    } catch (problem) {
      // Try again tomorrow
    }
  }
  forgetOldSavedFiles(); // and the copies kept in this browser
}

// ----- Photos and videos kept in this browser -----
// The server deletes a chat photo or video once everyone in the chat
// has it. So each browser keeps its own copy, in its built-in
// database (IndexedDB), like the old accounts used to.
let savedFiles = null; // the database, once it's open
function openSavedFiles() {
  if (savedFiles) return savedFiles;
  savedFiles = new Promise(function (resolve, reject) {
    const request = indexedDB.open("drawlab-files", 1);
    request.onupgradeneeded = function () {
      request.result.createObjectStore("files", { keyPath: "path" });
    };
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error);
    };
  });
  return savedFiles;
}
// Do something with the store of saved files, and wait for the answer
async function savedFilesAsk(mode, ask) {
  const db = await openSavedFiles();
  return new Promise(function (resolve, reject) {
    const request = ask(db.transaction("files", mode).objectStore("files"));
    request.onsuccess = function () {
      resolve(request.result);
    };
    request.onerror = function () {
      reject(request.error);
    };
  });
}
// Each account keeps its own copies (two accounts in one browser
// shouldn't share them, or the server never hears you got the file)
function savedName(path) {
  return currentUser.id + "/" + path;
}
async function keepFile(path, file) {
  try {
    await savedFilesAsk("readwrite", function (store) {
      return store.put({ path: savedName(path), file, savedAt: Date.now() });
    });
  } catch (problem) {
    // No room, or a private window: it just won't be kept
  }
}
async function keptFile(path) {
  try {
    const saved = await savedFilesAsk("readonly", function (store) {
      return store.get(savedName(path));
    });
    return saved ? saved.file : null;
  } catch (problem) {
    return null;
  }
}
async function forgetFile(path) {
  try {
    await savedFilesAsk("readwrite", function (store) {
      return store.delete(savedName(path));
    });
  } catch (problem) {
    // nothing to do
  }
}
// Messages are deleted after 7 days, so their files aren't needed
async function forgetOldSavedFiles() {
  try {
    const all = await savedFilesAsk("readonly", function (store) {
      return store.getAll();
    });
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    for (const saved of all) {
      if (saved.savedAt < weekAgo)
        await savedFilesAsk("readwrite", function (store) {
          return store.delete(saved.path);
        });
    }
  } catch (problem) {
    // nothing to do
  }
}

// Do something in a moment, once (lots of news at once = one refresh)
function soon(what) {
  clearTimeout(soonTimers[what.name]);
  soonTimers[what.name] = setTimeout(what, 300);
}

// The grey note in the top right of the chat panel
let chatStatusTimer = null;
function setChatStatus(text, stay) {
  document.getElementById("chatStatus").textContent = text;
  clearTimeout(chatStatusTimer);
  if (text && !stay)
    chatStatusTimer = setTimeout(function () {
      document.getElementById("chatStatus").textContent = "";
    }, 6000);
}

// The tabs: "chats" (all your chats), "groups" (only groups), "friends"
// or "search". Chats and Groups show the same place, with a different list
let chatListMode = "chats";
let currentChatTab = "chats";
function showChatTab(name) {
  currentChatTab = name;
  const list = name === "chats" || name === "groups";
  // In the Chat app (not on a phone), the open chat stays in the middle,
  // and Friends and Search take the list's place on the left
  const panel = document.getElementById("chatPanel");
  const wide = panel.parentElement && panel.parentElement.id === "chatAppBody" && window.innerWidth > 700;
  document.getElementById("chatsView").style.display = list || wide ? "flex" : "none";
  document.getElementById("chatListBox").style.display = list ? "" : "none";
  document.getElementById("friendsView").style.display =
    name === "friends" ? "block" : "none";
  document.getElementById("searchView").style.display = name === "search" ? "block" : "none";
  if (name === "search") document.getElementById("messageSearch").focus();
  for (const tab of ["chats", "groups", "friends", "search"])
    document.getElementById(tab + "Tab").classList.toggle("on", tab === name);
  if (list && chatListMode !== name) {
    chatListMode = name;
    document.getElementById("chatListTitle").textContent = name === "groups" ? "Your groups" : "Recent conversations";
    renderChatList();
  }
}

// The "muted" bell (with a line through it)
function mutedIcon() {
  const bell = iconElement("bell-off");
  bell.setAttribute("aria-label", "Muted");
  bell.style.color = "var(--sr-muted)";
  return bell;
}

// A small button, for the friend and chat lists
function smallButton(label, action, red, iconName) {
  const button = document.createElement("button");
  setIconLabel(button, iconName, label);
  button.style.marginLeft = "6px";
  if (red) button.style.color = "#cc0000";
  button.addEventListener("click", action);
  return button;
}

// New friends get a private chat straight away (it shows in Chats for both
// of you), so you don't have to press Message first. Already 10 chats
// (you or them)? Then not: Message still starts one later
async function chatWithNewFriend(id) {
  if (directChatWith(id)) return;
  try {
    await Server.startDirectChat(id);
  } catch (problem) {
    // (too many chats: fine)
  }
}

// Do something on the server, show any problem, then refresh the lists
async function friendJob(job) {
  try {
    await job();
  } catch (problem) {
    setChatStatus(friendlyError(problem));
  }
  refreshFriends();
  refreshChats();
}

// ----- The ⋮ menu: a small panel of options next to a button -----
let openMenuBox = null;
function closeMenu() {
  if (openMenuBox) openMenuBox.remove();
  openMenuBox = null;
}
// items = [{ label, action, red }]
function showMenu(anchor, items) {
  closeMenu();
  const box = document.createElement("div");
  box.className = "popMenu";
  for (const item of items) {
    const button = document.createElement("button");
    setIconLabel(button, item.icon, item.label);
    if (item.red) button.style.color = "#cc0000";
    button.addEventListener("click", function () {
      closeMenu();
      item.action();
    });
    box.appendChild(button);
  }
  // (from inside a window, like a profile: in the window, so it can be
  // tapped (everything outside an open window is switched off), and in
  // front of it, the way the quick info bubble is)
  const inWindow = anchor.closest && anchor.closest("dialog[open]");
  if (inWindow && box.showPopover) box.popover = "manual";
  (inWindow || document.body).appendChild(box);
  if (box.popover) box.showPopover();
  openMenuBox = box;
  // Next to the button: on its right, or on its left if there's no room
  const spot = anchor.getBoundingClientRect();
  let left = spot.right + 4;
  if (left + box.offsetWidth > window.innerWidth - 4)
    left = Math.max(4, spot.left - box.offsetWidth - 4);
  let top = spot.top;
  if (top + box.offsetHeight > window.innerHeight - 4)
    top = Math.max(4, window.innerHeight - box.offsetHeight - 4);
  box.style.left = left + "px";
  box.style.top = top + "px";
}
// Clicking anywhere else, or Escape, closes it
document.addEventListener(
  "pointerdown",
  function (event) {
    if (openMenuBox && !openMenuBox.contains(event.target)) closeMenu();
  },
  true,
);
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeMenu();
});

// A ⋮ button. getItems() makes the list when it's pressed (so it's
// always up to date)
function dotsButton(getItems) {
  const button = document.createElement("button");
  button.className = "dotsButton";
  setIconLabel(button, "ellipsis-vertical");
  button.title = "More options";
  button.addEventListener("click", function (event) {
    event.stopPropagation(); // don't open the chat behind it
    if (openMenuBox) {
      closeMenu();
      return;
    }
    showMenu(button, getItems());
  });
  // (pressing it while a menu is open shouldn't close-then-reopen)
  button.addEventListener("pointerdown", function (event) {
    event.stopPropagation();
  });
  return button;
}

// The 1-to-1 chat with someone (if there is one yet)
function directChatWith(id) {
  return chats.find(function (c) {
    return (
      !c.is_group &&
      c.members.some(function (m) {
        return m.id === id;
      })
    );
  });
}

// Mute or unmute a chat (no red number when it's muted)
async function setChatMuted(chatId, mute) {
  try {
    await Server.setMuted(chatId, mute);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
  }
  await refreshChats();
}
// Mute a friend = mute your 1-to-1 chat with them (making it if needed)
async function toggleMuteFriend(id) {
  let chat = directChatWith(id);
  try {
    if (!chat) {
      await Server.startDirectChat(id);
      await refreshChats();
      chat = directChatWith(id);
    }
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  if (chat) setChatMuted(chat.id, !chat.muted);
}

// The options for a friend
function friendMenuItems(id) {
  const chat = directChatWith(id);
  return [
    { icon: "message-circle", label: "Message", action: function () { messageFriend(id); } },
    { icon: "pencil", label: "Nickname", action: function () { editNickname(id); } },
    {
      icon: chat && chat.muted ? "bell" : "bell-off",
      label: chat && chat.muted ? "Unmute" : "Mute",
      action: function () { toggleMuteFriend(id); },
    },
    {
      icon: callsMutedFrom(id) ? "phone" : "phone-off",
      label: callsMutedFrom(id) ? "Unmute calls" : "Mute calls",
      action: function () {
        const muting = !callsMutedFrom(id);
        setCallsMuted(id, muting); // (settings.js)
        setChatStatus(muting ? nameOf(id) + "'s calls won't ring for you (you'll see them in Notifications)." : nameOf(id) + "'s calls ring again.");
      },
    },
    closeFriendMenuItem(id), // (close friends: profilemore.js)
    { icon: "user-minus", label: "Unfriend", red: true, action: function () { unfriend(id); } },
    { icon: "flag", label: "Report", red: true, action: function () { openReport(id, null); } },
    { icon: "ban", label: "Block", red: true, action: function () { block(id); } },
  ];
}

// The options for a chat (in the chat list and at the top of the chat)
function chatMenuItems(chat) {
  const pick = { icon: "check", label: "Select messages", action: function () { startPickingMessages(); } };
  const places = chatPlaceItems(chat); // Pin to top, Archive (chatplaces.js)
  const mute = {
    icon: chat.muted ? "bell" : "bell-off",
    label: chat.muted ? "Unmute" : "Mute",
    action: function () { setChatMuted(chat.id, !chat.muted); },
  };
  if (chat.is_group) {
    const items = [
      ...places,
      pick,
      { icon: "bar-chart-3", label: "Start a poll", action: openPollDialog }, // (chatextras.js)
      mute,
      { icon: "log-out", label: "Leave group", red: true, action: function () { leaveGroup(chat); } },
    ];
    // Only the person who made the group can delete it
    if (chat.created_by === currentUser.id)
      items.push({
        icon: "trash-2",
        label: "Delete group",
        red: true,
        action: function () { deleteWholeChat(chat); },
      });
    return items;
  }
  const other = otherPerson(chat);
  let items = [mute];
  if (other && isFriend(other.id))
    items = friendMenuItems(other.id).filter(function (item) {
      return item.icon !== "message-circle"; // you're already in the chat
    });
  items.unshift(...places, pick);
  items.push({
    icon: "trash-2",
    label: "Delete chat",
    red: true,
    action: function () { deleteWholeChat(chat); },
  });
  return items;
}

// ----- Things you can do to a person -----
function isFriend(id) {
  return friends.some(function (f) {
    return f.id === id && f.state === "friends";
  });
}
async function editNickname(id) {
  const typed = await askText("Nickname for " + nameOf(id), {
    words: "Only you see it. Leave it empty to use their real name.",
    value: nicknames[id] || "",
    most: 30,
    yes: "Save",
    allowEmpty: true,
  });
  if (typed === null) return; // Cancel
  const nickname = typed.trim().slice(0, 30);
  try {
    await Server.setNickname(id, nickname === "" ? null : nickname);
    if (nickname === "") delete nicknames[id];
    else nicknames[id] = nickname;
  } catch (problem) {
    setChatStatus(friendlyError(problem));
  }
  chatHeaderKey = ""; // redraw the chat's top line too
  refreshFriends();
  renderChatList();
  renderChatHeader();
}
async function unfriend(id) {
  if (
    await askYesNo("Unfriend " + nameOf(id) + "?", {
      words: "You won't be able to message each other any more.",
      yes: "Unfriend",
      danger: true,
    })
  )
    friendJob(function () {
      return Server.removeFriend(id);
    });
}
async function block(id) {
  if (
    await askYesNo("Block " + nameOf(id) + "?", {
      words: "You stop being friends, and they can't message you or send you friend requests. They won't be told.",
      yes: "Block",
      danger: true,
    })
  )
    friendJob(function () {
      return Server.blockUser(id);
    });
}

// ----- Friends tab -----
async function refreshFriends() {
  if (currentUser === null) return;
  try {
    friends = await Server.myFriends();
    blocked = await Server.myBlocked();
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  await learnPeople(
    friends.map(function (f) {
      return f.id;
    }),
  );
  // Friends' status lines ("Drawing dragons": update 18; none before it).
  // (Loaded before anything changes on screen, so the red number and the
  // list always change together)
  let statuses = [];
  try {
    statuses = await Server.friendStatuses();
  } catch (problem) {
    // (fine: no status lines)
  }
  for (const id in friendStatus) delete friendStatus[id];
  for (const row of statuses) friendStatus[row.id] = row.status;
  for (const f of friends) {
    if (f.state === "friends") onlineNow[f.id] = Boolean(f.online);
    else delete onlineNow[f.id];
  }
  const incoming = friends.filter(function (f) {
    return f.state === "incoming";
  });
  document.getElementById("friendsBadge").textContent =
    incoming.length || "";
  renderFriends();
  renderChatHeader(); // the "Add a friend" list there might change
  showNotices(); // (friend requests are in Notifications: notices.js)
  if (typeof profileFriendsChanged === "function") profileFriendsChanged(); // (an open profile: profile.js)
  loadSuggestions(); // People you might know (suggest.js)
  loadFriendBanners(); // friends' banners behind their chats (profilemore.js)
  loadFriendPresence().then(() => renderFriends()); // Busy, Do not disturb (presence.js)
}
// Friends' status lines: id → "Drawing dragons"
const friendStatus = {};

// The Friends tab's list (the search box above it finds people by name)
function renderFriends() {
  const find = document.getElementById("friendFilter").value.trim().toLowerCase();
  const matches = function (person) {
    return !find || nameOf(person.id, person.display_name).toLowerCase().includes(find) || String(person.username).toLowerCase().includes(find);
  };
  const list = document.getElementById("friendList");
  list.innerHTML = "";
  const groups = [
    ["incoming", "Friend requests"],
    ["friends", "Your friends"],
    ["outgoing", "Waiting for them to accept"],
  ];
  for (const [state, heading] of groups) {
    const group = friends.filter(function (f) {
      return f.state === state && matches(f);
    });
    if (group.length === 0) continue;
    list.appendChild(sectionTitle(heading));
    for (const person of group) list.appendChild(friendRow(person));
  }
  if (blocked.some(matches)) {
    list.appendChild(sectionTitle("Blocked"));
    for (const person of blocked.filter(matches)) {
      const row = personLine(person.id, person.display_name, person.username);
      row.appendChild(
        smallButton("Unblock", function () {
          friendJob(function () {
            return Server.unblockUser(person.id);
          });
        }),
      );
      list.appendChild(row);
    }
  }
  if (friends.length === 0 && blocked.length === 0)
    list.textContent =
      "No friends yet. Type a friend's username above to send them a friend request.";
  else if (list.childElementCount === 0) list.textContent = 'Nobody called "' + find + '".';
}

function sectionTitle(text) {
  const title = document.createElement("div");
  title.textContent = text;
  title.className = "sectionTitle";
  return title;
}

// A person's picture, name (or nickname) and @username
function personLine(id, displayName, username) {
  const row = document.createElement("div");
  row.className = "personRow";
  rowBanner(row, id); // (their banner behind the row: profilemore.js)
  row.appendChild(profileLink(avatarWithDot(id, 34), id)); // (tap: their profile, profile.js)
  const name = document.createElement("span");
  name.textContent = nameOf(id, displayName);
  row.appendChild(profileLink(name, id));
  name.className = "personName profileLink";
  styleName(name, id); // (their name colour: looks.js)
  if (people[id] && Number(people[id].level) > 1) name.after(levelChip(people[id].level)); // (their level: profilemore.js)
  const at = document.createElement("span");
  at.textContent = "@" + username + (friendStatus[id] ? " · " + friendStatus[id] : ""); // (and a friend's status line)
  at.className = "personAt";
  row.appendChild(at);
  return row;
}

// One person in the Friends tab, with their buttons
function friendRow(person) {
  const row = personLine(person.id, person.display_name, person.username);
  if (person.state === "incoming") {
    row.appendChild(
      smallButton(
        "Accept",
        function () {
          friendJob(async function () {
            await Server.acceptFriend(person.id);
            await chatWithNewFriend(person.id);
          });
        },
        false,
        "check",
      ),
    );
    row.appendChild(
      smallButton("Decline", function () {
        friendJob(function () {
          return Server.removeFriend(person.id);
        });
      }),
    );
    row.appendChild(
      smallButton(
        "Block",
        function () {
          block(person.id);
        },
        true,
        "ban",
      ),
    );
    row.appendChild(
      smallButton(
        "Report",
        function () {
          openReport(person.id, null);
        },
        true,
        "flag",
      ),
    );
  } else if (person.state === "friends") {
    const chat = directChatWith(person.id);
    if (chat && chat.muted) row.appendChild(mutedIcon());
    row.appendChild(
      dotsButton(function () {
        return friendMenuItems(person.id);
      }),
    );
  } else {
    row.appendChild(
      smallButton("Cancel request", function () {
        friendJob(function () {
          return Server.removeFriend(person.id);
        });
      }),
    );
  }
  return row;
}

async function messageFriend(id) {
  // No chat with them yet, and you already have 10? Say so
  if (!directChatWith(id) && tooManyChats()) return;
  try {
    const chatId = await Server.startDirectChat(id);
    await refreshChats();
    showChatTab("chats");
    openChat(chatId);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
  }
}

// Add a friend: send a request by username
document
  .getElementById("addFriendForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const box = document.getElementById("friendName");
    const message = document.getElementById("friendMessage");
    const name = box.value.trim();
    if (name === "") return;
    let result;
    try {
      result = await Server.sendFriendRequest(name);
    } catch (problem) {
      message.textContent = friendlyError(problem);
      return;
    }
    message.textContent = {
      sent: "Request sent! " + name + " will see it in their Friends tab.",
      accepted: "You're now friends with " + name + "!",
      already:
        "You've already asked " + name + ", or you're already friends.",
      "not-found": "Nobody has the username " + name + ".",
      "not-allowed": name + " isn't taking friend requests from you right now.",
      yourself: "That's you!",
      blocked: "You blocked " + name + ". Unblock them first (below).",
      "too-many": "You've sent lots of requests. Try again later.",
    }[result];
    if (result === "sent" || result === "accepted") box.value = "";
    refreshFriends();
  });

// ----- Chats tab -----
// The other person in a 1-to-1 chat
function otherPerson(chat) {
  return (chat.members || []).find(function (m) {
    return m.id !== currentUser.id;
  });
}
function chatTitle(chat) {
  if (chat.is_group) return chat.name;
  const other = otherPerson(chat);
  return other ? nameOf(other.id, other.display_name) : "(nobody)";
}

// How many messages you haven't read (none for the open chat, while
// it's on the screen)
function unreadCount(chat) {
  if (chat.id === openChatId && chatShowing(chat.id)) return 0;
  return Number(chat.unread_count) || 0;
}

// What the last message was, in a few words
function lastMessageText(chat) {
  if (chat.last_at === null) return "No messages yet";
  const what =
    (chat.last_body && messageWithoutIcon(chat.last_body)) ||
    kindName(chat.last_kind);
  return (chat.last_sender === currentUser.id ? "You: " : "") + what;
}

async function refreshChats() {
  if (currentUser === null) return;
  try {
    chats = await Server.myChats();
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  const ids = [];
  for (const chat of chats)
    for (const member of chat.members || []) {
      ids.push(member.id);
      if (member.id !== currentUser.id && typeof member.online === "boolean")
        onlineNow[member.id] = member.online;
      // (someone changed their display name: use the new one straight away)
      const known = people[member.id];
      if (known && typeof member.display_name === "string" && member.display_name && known.display_name !== member.display_name)
        people[member.id] = Object.assign({}, known, { display_name: member.display_name });
    }
  await learnPeople(ids);
  // Left the open chat, or it was deleted? Close it
  if (
    openChatId !== null &&
    !chats.some(function (c) {
      return c.id === openChatId;
    })
  ) {
    openChatId = null;
    document.getElementById("messageList").innerHTML = "";
  }
  // New messages this device hasn't said it got yet? Say so now
  // (that's what makes "Delivered" show for the sender)
  for (const chat of chats) {
    if (
      chat.last_at !== null &&
      chat.last_sender !== currentUser.id &&
      new Date(chat.last_at) > new Date(chat.last_delivered_at)
    ) {
      chat.last_delivered_at = new Date().toISOString();
      Server.markDelivered(chat.id).catch(function () {});
    }
  }
  renderChatList();
  renderChatHeader();
  updateMessageMeta();
}

// You can be in up to 10 chats (the server checks this too)
const mostChats = 10;
function tooManyChats() {
  if (chats.length < mostChats) return false;
  setChatStatus(
    "You can have up to " + mostChats + " chats. Delete or leave one first.",
  );
  return true;
}

// When something happened, in a few characters: "10:24 AM" today,
// "Yesterday", "Mon" this week, or "3 Dec"
function shortWhen(time) {
  if (!time) return "";
  const when = new Date(time);
  const days = Math.round((startOfDay(new Date()) - startOfDay(when)) / 86400000);
  if (days <= 0) return when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  if (days < 7) return when.toLocaleDateString([], { weekday: "short" });
  return when.toLocaleDateString([], { day: "numeric", month: "short" });
}
function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// A group's round picture: its first emoji (if its name starts with one)
// or its first letter, on a soft colour (the same colour every time)
function chatAvatar(chat, size) {
  if (!chat.is_group) {
    const other = otherPerson(chat);
    if (other) return avatarWithDot(other.id, size);
  }
  const name = chat.name || "?";
  const first = Array.from(name)[0];
  const circle = document.createElement("span");
  circle.className = "groupAvatar";
  circle.textContent = /\p{Extended_Pictographic}/u.test(first) ? first : first.toUpperCase();
  let number = 0;
  for (const letter of name) number = (number * 31 + letter.charCodeAt(0)) % 360;
  circle.style.cssText =
    "width: " + size + "px; height: " + size + "px; font-size: " + Math.round(size * 0.45) + "px; background: hsl(" + number + ", 80%, 90%); color: hsl(" + number + ", 45%, 35%)";
  return circle;
}

function renderChatList() {
  const count = document.getElementById("chatCount");
  // (plain words: "1 of 10 chats" read like some were missing)
  count.textContent =
    chats.length >= mostChats
      ? "You have " + mostChats + " chats, the most you can have. Delete or leave one to start a new one."
      : "You can have up to " + mostChats + " chats (you have " + chats.length + ").";
  count.style.color = chats.length >= mostChats ? "#cc0000" : "";
  const list = document.getElementById("chatList");
  list.innerHTML = "";
  // The Groups tab only shows groups. The search box finds chats by name
  const find = document.getElementById("chatFilter").value.trim().toLowerCase();
  let unread = 0;
  let groupUnread = 0;
  let shown = 0;
  let archivedCount = 0;
  // (pinned chats first; archived ones only in Archived chats, or when you search: chatplaces.js)
  for (const chat of orderedChats()) {
    const count = unreadCount(chat);
    if (count > 0 && !chat.muted) {
      unread += count;
      if (chat.is_group) groupUnread += count;
    }
    if (chatListMode === "groups" && !chat.is_group) continue;
    if (find && !chatTitle(chat).toLowerCase().includes(find)) continue;
    const archived = chatArchived(chat.id);
    if (archived) archivedCount++;
    if (!find && archived !== archivedOpen) continue;
    shown++;
    const row = document.createElement("div");
    row.className = "chatRow";
    if (chat.id === openChatId) row.classList.add("open");
    if (!chat.is_group) { const them = otherPerson(chat); if (them) rowBanner(row, them.id); } // (their banner behind it: profilemore.js)
    row.appendChild(chatAvatar(chat, 40));
    const words = document.createElement("div");
    words.className = "chatRowWords";
    // Top line: the name, and when the last message was
    const top = document.createElement("div");
    top.className = "chatRowTop";
    const title = document.createElement("span");
    title.className = "chatRowName";
    title.textContent = chatTitle(chat);
    if (count > 0 && !chat.muted) title.style.fontWeight = "bold";
    top.appendChild(title);
    if (chat.muted) top.appendChild(mutedIcon());
    const when = document.createElement("span");
    when.className = "chatRowWhen";
    when.textContent = shortWhen(chat.last_at);
    top.appendChild(when);
    words.appendChild(top);
    // Bottom line: the last message, and the number you haven't read
    const bottom = document.createElement("div");
    bottom.className = "chatRowBottom";
    const last = document.createElement("span");
    last.className = "chatRowLast";
    last.textContent = lastMessageText(chat);
    bottom.appendChild(last);
    // The number in a circle (muted chats never get one)
    if (count > 0 && !chat.muted) {
      const circle = document.createElement("span");
      circle.className = "unreadCount";
      circle.textContent = count > 99 ? "99+" : String(count);
      bottom.appendChild(circle);
    }
    words.appendChild(bottom);
    row.appendChild(words);
    row.appendChild(
      dotsButton(function () {
        return chatMenuItems(chat);
      }),
    );
    if (chatPinned(chat.id)) {
      row.classList.add("pinnedChat");
      const pin = iconElement("bookmark");
      pin.classList.add("chatPinIcon");
      pin.setAttribute("aria-label", "Pinned");
      title.after(pin);
    }
    row.addEventListener("click", function () {
      openChat(chat.id);
    });
    list.appendChild(row);
  }
  if (archivedOpen && !archivedCount) archivedOpen = false;
  if (!find && (archivedCount || archivedOpen)) list.appendChild(archivedRow(archivedCount)); // (chatplaces.js)
  if (shown === 0 && !archivedOpen) {
    const empty = document.createElement("div");
    empty.className = "emptyNote";
    empty.textContent = find
      ? 'No chats called "' + find + '".'
      : chatListMode === "groups"
        ? "No groups yet. Press ＋ to make one."
        : "No chats yet.";
    list.appendChild(empty);
  }
  document.getElementById("chatsBadge").textContent =
    unread > 99 ? "99+" : unread || "";
  document.getElementById("groupsBadge").textContent =
    groupUnread > 99 ? "99+" : groupUnread || "";
  showAppUnread(unread); // (the Apps and Home page buttons, msgalert.js)
}

// The open chat's top line: its name, who's in it, and buttons
function renderChatHeader() {
  if (currentUser === null) return;
  const header = document.getElementById("chatHeader");
  const form = document.getElementById("messageForm");
  const chat = chats.find(function (c) {
    return c.id === openChatId;
  });
  const other = chat && !chat.is_group ? otherPerson(chat) : null;
  rowBanner(header, other ? other.id : null); // (their banner behind the top: profilemore.js)
  // (on phones, the Chat app shows the list or the open chat, not both)
  document.getElementById("chatPanel").classList.toggle("chatIsOpen", !!chat);
  const isBlocked =
    other &&
    blocked.some(function (b) {
      return b.id === other.id;
    });
  // 1-to-1 chats only work while you're friends
  const canSend = chat && (chat.is_group || (other && isFriend(other.id)));
  form.style.display = canSend ? "flex" : "none";
  // Friends who could be added to this group
  const canAdd =
    !chat || !chat.is_group
      ? []
      : friends.filter(function (f) {
          return (
            f.state === "friends" &&
            !chat.members.some(function (m) {
              return m.id === f.id;
            })
          );
        });
  // Nothing changed? Leave it alone (so an open list doesn't snap shut)
  const key = JSON.stringify([
    chat && chat.id,
    chat && chat.muted,
    chat && chat.description,
    other && onlineNow[other.id],
    chat &&
      chat.members.map(function (m) {
        return m.id;
      }),
    canAdd,
    canSend,
    isBlocked,
    nicknames,
  ]);
  if (key === chatHeaderKey) return;
  chatHeaderKey = key;
  header.innerHTML = "";

  // (phones and the small chat panels: a short hint, so it isn't cut off)
  const roomy = document.getElementById("messageInput").offsetWidth > 260;
  document.getElementById("messageInput").placeholder = chat && roomy
    ? "Type a message to " + chatTitle(chat) + "…"
    : "Message…";
  if (!chat) {
    header.textContent =
      "Pick a chat on the left, or go to Friends and press Message.";
    header.style.color = "#777";
    showChatInfo();
    return;
  }
  header.style.color = "";
  // Back to the list (only shows on phones, in the Chat app)
  const back = document.createElement("button");
  back.className = "roundButton chatBack";
  back.title = "Back to your chats";
  back.setAttribute("aria-label", "Back to your chats");
  back.appendChild(iconElement("chevron-left"));
  back.addEventListener("click", closeOpenChat);
  header.appendChild(back);
  // (1-to-1: tap their picture or name for their profile, profile.js)
  header.appendChild(other ? profileLink(chatAvatar(chat, 44), other.id) : chatAvatar(chat, 44));
  // The name, and a line under it: "Group chat · 5 members" or "Online"
  const words = document.createElement("div");
  words.className = "chatHeaderWords";
  const title = document.createElement("b");
  title.className = "chatHeaderName";
  title.textContent = chatTitle(chat);
  if (chat.muted) title.append(" ", mutedIcon());
  if (other) {
    profileLink(title, other.id);
    styleName(title, other.id); // (their name colour: looks.js)
  }
  const under = document.createElement("div");
  under.className = "chatHeaderSub";
  if (chat.is_group) {
    // (who's in it shows when you point at it, and in the details panel)
    under.textContent = "Group chat · " + chat.members.length + (chat.members.length === 1 ? " member" : " members");
    under.title = chat.members
      .map(function (m) {
        return m.id === currentUser.id ? "you" : nameOf(m.id, m.display_name);
      })
      .join(", ");
  } else if (!(other && isFriend(other.id))) {
    under.textContent = isBlocked
      ? "You blocked them, so you can't send messages here."
      : "You're not friends any more, so you can't send messages here.";
  } else {
    under.textContent = (onlineNow[other.id] ? "Online" : "Offline") + (friendStatus[other.id] ? " · " + friendStatus[other.id] : "");
    if (onlineNow[other.id]) under.classList.add("online");
  }
  words.append(title, under);
  header.appendChild(words);

  // Round buttons on the right: (calls,) details, ⋮
  const actions = document.createElement("div");
  actions.className = "chatHeaderActions";
  if (typeof callButtons === "function") for (const button of callButtons(chat, other)) actions.appendChild(button);
  const info = document.createElement("button");
  info.id = "chatInfoButton";
  info.className = "roundButton";
  info.title = "Details";
  info.setAttribute("aria-label", "Details");
  info.appendChild(iconElement("info"));
  info.classList.toggle("on", chatInfoShowing());
  info.addEventListener("click", function () {
    setChatInfoShowing(!chatInfoShowing());
  });
  actions.appendChild(info);
  const dots = dotsButton(function () {
    return chatMenuItems(chat);
  });
  dots.classList.add("roundButton");
  actions.appendChild(dots);
  header.appendChild(actions);
  showChatInfo();
  if (!chat.is_group) return;

  // Groups: add a friend
  if (canAdd.length > 0) {
    const add = document.createElement("select");
    const first = document.createElement("option");
    first.textContent = "Add a friend…";
    first.value = "";
    add.appendChild(first);
    for (const f of canAdd) {
      const option = document.createElement("option");
      option.value = f.id;
      option.textContent = nameOf(f.id, f.display_name);
      add.appendChild(option);
    }
    add.addEventListener("change", async function () {
      if (add.value === "") return;
      try {
        await Server.addToGroup(chat.id, add.value);
      } catch (problem) {
        setChatStatus(friendlyError(problem));
      }
      refreshChats();
    });
    add.className = "addMemberPick";
    header.insertBefore(add, actions);
  }
}

// Close the open chat (it was left or deleted)
function closeOpenChat() {
  stopPickingMessages();
  openChatId = null;
  pinnedMessageId = null;
  showPin();
  leaveChatChannel();
  stopEditing();
  document.getElementById("messageList").innerHTML = "";
  refreshChats();
}

// Delete a chat with everything in it: its photos and videos first,
// then the chat (the database deletes its messages with it)
async function deleteWholeChat(chat) {
  const what = chat.is_group ? "group" : "chat";
  if (
    !(await askYesNo("Delete this " + what + "?", {
      words: "All its messages, photos and videos go, for everyone in it. This can't be undone.",
      yes: "Delete",
      danger: true,
    }))
  )
    return;
  try {
    await Server.removeChatFiles(await Server.chatFiles(chat.id));
    await Server.deleteChat(chat.id);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  closeOpenChat();
}

// Leave a group. The last one out deletes it (and everything in it)
async function leaveGroup(chat) {
  const last = chat.members.length === 1;
  if (
    !(await askYesNo('Leave "' + chat.name + '"?', {
      words: last ? "You're the last one in it, so leaving deletes the group and all its messages." : "",
      yes: "Leave",
      danger: true,
    }))
  )
    return;
  try {
    if (last) await Server.removeChatFiles(await Server.chatFiles(chat.id));
    await Server.leaveGroup(chat.id);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  closeOpenChat();
}

async function openChat(chatId) {
  if (openChatId !== chatId) {
    stopEditing();
    stopReplying();
    stopPickingMessages(); // (picking messages to delete: pickmessages.js)
  }
  if (openChatId !== chatId) chatInfoOver = false; // (a different chat: its details start closed on small screens)
  openChatId = chatId;
  shownMessages = new Set();
  lastShownMessage = null;
  pinnedMessageId = null; // (its pin loads below: chatextras.js)
  showPin();
  joinChatChannel(chatId);
  const list = document.getElementById("messageList");
  list.innerHTML = "";
  // A reminder at the top of every chat
  const note = document.createElement("div");
  setIconLabel(note, "clock", "Messages are deleted after 7 days.");
  note.className = "keptNote";
  list.appendChild(note);
  renderChatList();
  renderChatHeader();
  let messages;
  try {
    messages = await Server.messages(chatId);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  if (openChatId !== chatId) return; // picked another chat while waiting
  for (const message of messages) showMessage(message);
  list.scrollTop = list.scrollHeight; // show the newest
  showChatInfo(); // (its list of shared files)
  loadReactions();
  loadPin(); // the pinned message, polls, and messages waiting for the internet (chatextras.js)
  loadPolls();
  showWaitingMessages(chatId);
  loadLater(); // messages to send later (chatextras.js)
  markRead(chatId);
  if (!touchScreen) document.getElementById("messageInput").focus();
}

async function markRead(chatId) {
  try {
    await Server.markRead(chatId);
  } catch (problem) {
    return; // not important enough to show a message
  }
  const chat = chats.find(function (c) {
    return c.id === chatId;
  });
  if (chat) chat.last_read_at = new Date().toISOString();
}

// A photo or video in a message
function mediaElement(message) {
  const holder = document.createElement("div");
  holder.textContent = "Loading " + kindName(message.file_kind).toLowerCase() + "…";
  holder.style.cssText =
    "font-size: 12px; color: #777; padding: 4px 0; max-width: 260px";
  const mine = message.sender === currentUser.id;
  getChatFile(message, mine).then(
    function (address) {
      let media;
      if (message.file_kind === "video") {
        media = document.createElement("video");
        media.controls = true;
        media.preload = "metadata";
        media.playsInline = true;
      } else if (message.file_kind === "audio") {
        // A voice message: a little player
        media = document.createElement("audio");
        media.controls = true;
        media.preload = "metadata";
        media.style.width = "240px";
        media.style.height = "40px";
        // (it plays as a plain sound file once that's ready: see playableVoice)
        playableVoice(address).then(function (plain) {
          if (!plain) return;
          if (media.paused && media.currentTime === 0) {
            media.src = plain;
            URL.revokeObjectURL(address);
          } else {
            URL.revokeObjectURL(plain); // (already playing: it stays as it is)
          }
        });
      } else {
        media = document.createElement("img");
        media.alt = "Photo";
        media.style.cursor = "zoom-in";
        media.title = "See it bigger";
        media.addEventListener("click", function () {
          openChatPhoto(address, message);
        });
      }
      media.src = address;
      media.style.display = "block";
      media.style.maxWidth = "100%";
      media.style.maxHeight = "220px";
      media.style.borderRadius = "8px";
      holder.textContent = "";
      holder.appendChild(media);
    },
    function () {
      holder.textContent =
        kindName(message.file_kind) +
        " no longer available (it was only kept on the device that received it).";
    },
  );
  return holder;
}

// A photo, big, in a window in the middle (on phones: a sheet), with who
// sent it, when, and Save
function openChatPhoto(address, message) {
  const dialog = document.getElementById("chatPhotoDialog");
  document.getElementById("chatPhotoBig").src = address;
  document.getElementById("chatPhotoFrom").textContent = message.sender === currentUser.id ? "You" : nameOf(message.sender);
  const when = message.created_at ? new Date(message.created_at) : null;
  document.getElementById("chatPhotoWhen").textContent = when
    ? when.toLocaleDateString([], { day: "numeric", month: "short" }) + ", " + when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : "";
  document.getElementById("chatPhotoSave").href = address;
  if (!dialog.open) dialog.showModal();
}
document.getElementById("chatPhotoClose").addEventListener("click", function () {
  document.getElementById("chatPhotoDialog").close();
});
document.getElementById("chatPhotoDialog").addEventListener("close", function () {
  document.getElementById("chatPhotoBig").removeAttribute("src");
});

// A voice message as a plain sound file (WAV: one channel, 24,000 samples
// a second), as an address the page can play. iPhones record voice
// messages in a file that says it's 0 seconds long, so an iPhone played
// each one silently the first time (the time ran, no sound); Chrome's and
// Edge's recordings don't say how long they are. A plain sound file always
// says its length and plays straight away. Null if this browser can't
// (the original file plays, as before).
async function playableVoice(address) {
  try {
    if (typeof OfflineAudioContext === "undefined") return null;
    const data = await (await fetch(address)).arrayBuffer();
    const sound = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(data);
    const rate = sound.sampleRate;
    const n = sound.length;
    if (n < rate * 0.3) return null; // (nothing in it: keep the original)
    const channels = [];
    for (let c = 0; c < sound.numberOfChannels; c++) channels.push(sound.getChannelData(c));
    const wav = new DataView(new ArrayBuffer(44 + n * 2));
    const word = (at, text) => {
      for (let i = 0; i < 4; i++) wav.setUint8(at + i, text.charCodeAt(i));
    };
    word(0, "RIFF");
    wav.setUint32(4, 36 + n * 2, true);
    word(8, "WAVE");
    word(12, "fmt ");
    wav.setUint32(16, 16, true); // (the format part's size)
    wav.setUint16(20, 1, true); // (plain samples)
    wav.setUint16(22, 1, true); // (one channel)
    wav.setUint32(24, rate, true);
    wav.setUint32(28, rate * 2, true); // (bytes a second)
    wav.setUint16(32, 2, true); // (bytes a sample)
    wav.setUint16(34, 16, true); // (bits a sample)
    word(36, "data");
    wav.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) {
      let v = 0;
      for (const channel of channels) v += channel[i];
      v = Math.max(-1, Math.min(1, v / channels.length));
      wav.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
    }
    return URL.createObjectURL(new Blob([wav.buffer], { type: "audio/wav" }));
  } catch (problem) {
    return null;
  }
}

// The photo or video for a message, as an address the page can show.
// Uses the copy saved in this browser if there is one. Otherwise it
// downloads it, saves a copy, and tells the server you've got it.
// When everyone has it, it's deleted from the server.
async function getChatFile(message, mine) {
  const path = message.file_path;
  let file = await keptFile(path);
  if (!file) {
    file = await Server.downloadChatFile(path);
    await keepFile(path, file);
    if (!mine) {
      try {
        if (await Server.fileReceived(message.id))
          await Server.removeChatFiles([path]);
      } catch (problem) {
        // It'll be deleted after 7 days anyway
      }
    }
  }
  return URL.createObjectURL(file);
}

// Add one message to the open chat.
// textContent (not innerHTML) means a message is only ever shown as
// text, so nobody can send a message that runs code on your computer
function showMessage(message) {
  if (shownMessages.has(message.id)) return;
  shownMessages.add(message.id);
  const list = document.getElementById("messageList");
  // Were you looking at the newest messages? Then keep showing them
  const atBottom =
    list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  const mine = message.sender === currentUser.id;
  const chat = chats.find(function (c) {
    return c.id === message.chat_id;
  });

  // A new day? A divider first: "Today", "Yesterday" or the date
  const sent = new Date(message.created_at);
  const day = startOfDay(sent).getTime();
  const before = lastShownMessage;
  if (!before || startOfDay(new Date(before.created_at)).getTime() !== day) {
    const divider = document.createElement("div");
    divider.className = "dayDivider";
    const days = Math.round((startOfDay(new Date()) - day) / 86400000);
    divider.textContent =
      days <= 0 ? "Today" : days === 1 ? "Yesterday" : sent.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
    list.appendChild(divider);
  }
  // Several messages from the same person, close together: only the first
  // shows their picture, name and the time
  const sameRun =
    before &&
    before.sender === message.sender &&
    sent - new Date(before.created_at) < 5 * 60 * 1000 &&
    startOfDay(new Date(before.created_at)).getTime() === day;
  lastShownMessage = message;

  const holder = document.createElement("div");
  holder.dataset.messageId = message.id;
  holder.className = "messageHolder " + (mine ? "mine" : "theirs") + (sameRun ? " sameRun" : "");
  // Their picture on the left (in a group, so you know who it is)
  const showFace = !mine && chat && chat.is_group;
  if (showFace) {
    const face = document.createElement("div");
    face.className = "messageFace";
    if (!sameRun) face.appendChild(profileLink(avatarElement(message.sender, 34), message.sender));
    holder.appendChild(face);
  }
  const column = document.createElement("div");
  column.className = "messageColumn";
  holder.appendChild(column);
  // "Alex 9:30 AM" (or just the time, for yours)
  if (!sameRun) {
    const from = document.createElement("div");
    from.className = "messageFrom";
    if (showFace) {
      const who = document.createElement("b");
      who.textContent = nameOf(message.sender);
      styleName(who, message.sender); // (their name colour: looks.js)
      from.appendChild(profileLink(who, message.sender));
    }
    const when = document.createElement("span");
    when.textContent = sent.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    from.appendChild(when);
    column.appendChild(from);
  }
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.title = sent.toLocaleString();
  // Passed on from another chat: "Forwarded" (chatextras.js)
  if (message.forwarded) bubble.appendChild(forwardedLabel());
  // A reply: a small quote of the message it answers (click to go there)
  if (message.reply_to) bubble.appendChild(replyQuote(message.reply_to, mine));
  if (message.file_path) {
    filesOfMessages[message.id] = message.file_path;
    bubble.appendChild(mediaElement(message));
  }
  if (message.body) {
    const words = document.createElement("div");
    words.className = "words";
    showMessageWords(words, message.body, message);
    bubble.appendChild(words);
  }
  column.appendChild(bubble);
  // Reactions (👍 2, ❤️ 1…) under it
  const reactionRow = document.createElement("div");
  reactionRow.className = "reactionRow";
  column.appendChild(reactionRow);
  // Small grey words under it: "Delivered", "Read", "Edited"
  const meta = document.createElement("div");
  meta.className = "metaLine";
  column.appendChild(meta);
  holder.dataset.mine = mine ? "1" : "";
  if (!mine && mentionsMe(message.body)) holder.classList.add("mentionedMe"); // (@you: chatextras.js)
  holder.dataset.time = message.created_at;
  holder.dataset.edited = message.edited_at ? "1" : "";
  shownMessageData[message.id] = message;
  // Hold down (or right-click) any message: react or reply
  // (and Edit and Unsend, on your own)
  addHoldMenu(bubble, message.id);
  list.appendChild(holder);
  showReactions(message.id);
  delete typingPeople[message.sender]; // they've sent it
  showTyping();
  updateMessageMeta();
  if (atBottom || mine) list.scrollTop = list.scrollHeight;
}

const shownMessageData = {}; // message id → the message (kept up to date)
let lastShownMessage = null; // the newest message showing (for dividers and runs)

// The grey words under messages. Your newest message says Sent,
// Delivered or Read (and "Edited" if you changed it). Any other
// message that was changed says "Edited"
function updateMessageMeta() {
  const chat = chats.find(function (c) {
    return c.id === openChatId;
  });
  const holders = Array.from(
    document.querySelectorAll("#messageList [data-message-id]"),
  );
  const mine = holders.filter(function (h) {
    return h.dataset.mine === "1";
  });
  const lastMine = mine[mine.length - 1];
  for (const holder of holders) {
    const parts = [];
    if (holder === lastMine && chat) parts.push(deliveryStatus(chat, holder.dataset.time));
    if (holder.dataset.edited === "1") parts.push("Edited");
    holder.querySelector(".metaLine").textContent = parts.join(" · ");
  }
}

// Has everyone else got / read a message sent at this time?
function deliveryStatus(chat, time) {
  const sent = new Date(time);
  const others = chat.members.filter(function (m) {
    return m.id !== currentUser.id;
  });
  if (others.length === 0) return "Sent";
  const readBy = others.filter(function (m) {
    return new Date(m.last_read_at) >= sent;
  }).length;
  if (readBy === others.length) return "Read";
  if (chat.is_group && readBy > 0) return "Read by " + readBy;
  const gotIt = others.every(function (m) {
    return new Date(m.last_delivered_at) >= sent;
  });
  return gotIt ? "Delivered" : "Sent";
}

// Hold down on your message (or right-click it) to get Edit and Unsend
function addHoldMenu(bubble, messageId) {
  // Stop phones selecting the words or showing their own menu
  bubble.style.userSelect = "none";
  bubble.style.webkitUserSelect = "none";
  bubble.style.webkitTouchCallout = "none";
  bubble.style.cursor = "pointer";
  let timer = null;
  let startX = 0;
  let startY = 0;
  function open() {
    const message = shownMessageData[messageId];
    if (!message) return;
    bubble.dataset.heldAt = Date.now(); // (so letting go isn't a tap: calls.js callAgainFromMessage)
    const mine = message.sender === currentUser.id;
    const items = [{ icon: "reply", label: "Reply", action: function () { startReplying(message); } }];
    if (mine && message.body && !isPollMessage(message.body))
      items.push({ icon: "pencil", label: "Edit", action: function () { startEditing(message); } });
    items.push(pinMenuItem(message)); // (Pin or Unpin: chatextras.js)
    if (message.file_kind === "image") items.push({ icon: "sticker", label: "Save as sticker", action: () => saveChatPhotoAsSticker(message) }); // (stickers.js)
    if (message.body || message.file_path) items.push({ icon: "share-2", label: "Forward", action: () => openForward(message) }); // (chatextras.js)
    if (message.body && canReadAloud()) items.push({ icon: "volume-2", label: "Read aloud", action: () => readAloud((message.sender === currentUser.id ? "You" : nameOf(message.sender)) + " said: " + messageWithoutIcon(message.body)) }); // (readaloud.js)
    if (mine) items.push({ icon: "undo-2", label: "Unsend", red: true, action: function () { unsendMessage(message); } });
    if (mine) items.push({ icon: "check", label: "Select (to delete several)", action: function () { startPickingMessages(message.id); } });
    else items.push({ icon: "flag", label: "Report", red: true, action: function () { openReport(message.sender, message); } });
    showMenu(bubble, items);
    // A row of reactions at the top of the menu
    const row = document.createElement("div");
    row.className = "reactionPicks";
    for (const emoji of reactionChoices) {
      const pick = document.createElement("button");
      pick.textContent = emoji;
      pick.title = "React with " + emoji;
      pick.className = "reactionPick";
      pick.addEventListener("click", function () {
        closeMenu();
        toggleReaction(message.id, emoji);
      });
      row.appendChild(pick);
    }
    openMenuBox.insertBefore(row, openMenuBox.firstChild);
  }
  // (while you hold it, it shrinks a little, so you know it's working)
  const letGo = function () {
    clearTimeout(timer);
    bubble.classList.remove("holding");
  };
  bubble.addEventListener("pointerdown", function (event) {
    if (event.button > 0) return; // (right-click: the contextmenu below)
    startX = event.clientX;
    startY = event.clientY;
    clearTimeout(timer);
    bubble.classList.add("holding");
    timer = setTimeout(function () {
      bubble.classList.remove("holding");
      open();
    }, 500); // held for half a second
  });
  bubble.addEventListener("pointermove", function (event) {
    if (Math.hypot(event.clientX - startX, event.clientY - startY) > 8) letGo(); // it's a scroll, not a hold
  });
  for (const what of ["pointerup", "pointerleave", "pointercancel"]) bubble.addEventListener(what, letGo);
  bubble.addEventListener("contextmenu", function (event) {
    event.preventDefault(); // our menu instead of the browser's
    open();
  });
}

// ----- Editing a message -----
let editingMessage = null; // the message being edited (or null)
function startEditing(message) {
  editingMessage = message;
  const box = document.getElementById("messageInput");
  box.value = message.body;
  document.getElementById("editBar").style.display = "flex";
  box.focus();
  sendTyping();
}
function stopEditing() {
  if (editingMessage === null) return;
  editingMessage = null;
  document.getElementById("editBar").style.display = "none";
  document.getElementById("messageInput").value = "";
  sendTyping();
}
// A message was edited (by you, or the server told us)
// A message's words. The messages Sunrise sends for you (calls, drawing
// together, game invites) start with an emoji (so they read well in
// notifications too); in the chat that emoji is shown as an icon
const messageIcons = [
  [/^📞 (?=(Voice call|Missed voice call)\b)/u, "phone"],
  [/^🎥 (?=(Video call|Missed video call)\b)/u, "video"],
  [/^🎨 (?=I started a drawing for us)/u, "palette"],
  [/^🎨 (?=.+ wants to draw ".+" with you)/u, "palette"],
  [/^🧩 (?=.+ wants to build ".+" with you)/u, "gamepad-2"], // (a Maker game to build together)
  [/^🎮 (?=Come and play (Draw & Guess|Pass the Picture|Stick Brawl|Draw Battle|Spot the Difference))/u, "gamepad-2"],
  [/^🎮 (?=The (Draw & Guess|Pass the Picture|Stick Brawl|Draw Battle|Spot the Difference) game has ended)/u, "gamepad-2"],
  [/^📊 (?=Poll: )/u, "bar-chart-3"], // (a poll: chatextras.js)
  [/^👀 (?=Come and watch me draw|The live drawing has ended)/u, "eye"], // (watch.js)
];
// The words without that emoji (for the chat list and replies)
function messageWithoutIcon(body) {
  for (const [pattern] of messageIcons) if (pattern.test(body)) return body.replace(pattern, "");
  return body;
}
// (message: for a game invite's Join button, invites.js)
function showMessageWords(el, body, message) {
  // (a Maker game sent to the chat: a Play button, js/maker/share.js)
  if (typeof makerShareWords === "string" && body.startsWith(makerShareWords)) return makerShareMessage(el, body, message);
  for (const [pattern, iconName] of messageIcons)
    if (pattern.test(body)) {
      el.classList.add("autoMessage");
      setIconLabel(el, iconName, body.replace(pattern, ""));
      // (a call message: tap it to call them again, calls.js)
      if (message && (iconName === "phone" || iconName === "video")) callAgainFromMessage(el, message, iconName === "video");
      const game = liveInviteGame(body);
      if (game && message) el.appendChild(inviteJoinButton(game, message.chat_id, message.sender === currentUser.id));
      const share = message ? shareInviteButtons(message) : null; // (a drawing shared with you: notices.js)
      if (share) el.appendChild(share);
      if (message && iconName === "bar-chart-3") el.appendChild(pollBox(message)); // (its choices: chatextras.js)
      if (message && iconName === "eye" && body.startsWith(watchWords) && message.sender !== currentUser.id) el.appendChild(watchButton(message)); // (watch.js)
      return;
    }
  el.classList.remove("autoMessage");
  wordsWithMentions(el, body, message); // (@names picked out: chatextras.js)
}
function applyEdit(message) {
  const known = shownMessageData[message.id];
  if (known) {
    known.body = message.body;
    known.edited_at = message.edited_at;
    const holder = document.querySelector(
      '#messageList [data-message-id="' + Number(message.id) + '"]',
    );
    if (holder) {
      const words = holder.querySelector(".words");
      if (words) showMessageWords(words, message.body, known);
      holder.dataset.edited = "1";
    }
    updateMessageMeta();
  }
  soon(refreshChats); // the chat list shows the newest words
}

// ----- "Alex is typing…" -----
let chatLink = null; // the open chat's typing channel
const typingPeople = {}; // who's typing: id → { mode, until }
let lastTypingSent = 0;
let typingSentMode = "stopped";

function joinChatChannel(chatId) {
  leaveChatChannel();
  try {
    chatLink = Server.joinChat(chatId, {
      reactions: function () {
        loadReactions();
      },
      // Someone pinned a message or voted in a poll: load it again (chatextras.js)
      changed: function (payload) {
        if (payload && payload.what === "pin") loadPin();
        else if (payload && payload.what === "polls") loadPolls();
      },
      typing: function (payload) {
        if (!payload || typeof payload.id !== "string") return;
        if (payload.mode === "typing" || payload.mode === "editing")
          typingPeople[payload.id] = { mode: payload.mode, until: Date.now() + 5000 };
        else delete typingPeople[payload.id];
        showTyping();
      },
    });
  } catch (problem) {
    chatLink = null; // no typing signs, but chat still works
  }
}
function leaveChatChannel() {
  if (chatLink) chatLink.stop();
  chatLink = null;
  for (const id in typingPeople) delete typingPeople[id];
  lastTypingSent = 0;
  typingSentMode = "stopped";
  showTyping();
}

// Tell the others what you're doing: "typing", "editing" or "stopped".
// While you type, it's sent every 2 seconds at most
function sendTyping() {
  if (!chatLink || currentUser === null) return;
  const box = document.getElementById("messageInput");
  const mode =
    box.value.trim() === "" ? "stopped" : editingMessage ? "editing" : "typing";
  const now = Date.now();
  if (mode === typingSentMode && (mode === "stopped" || now - lastTypingSent < 2000))
    return;
  typingSentMode = mode;
  lastTypingSent = now;
  chatLink.send({ id: currentUser.id, mode });
}
document.getElementById("messageInput").addEventListener("input", sendTyping);
document.getElementById("messageInput").addEventListener("keydown", function (event) {
  if (event.key === "Escape" && editingMessage) stopEditing();
});

// Show who's typing, right above the message box
function showTyping() {
  const now = Date.now();
  const typing = [];
  const editing = [];
  for (const id in typingPeople) {
    if (typingPeople[id].until < now) {
      delete typingPeople[id];
      continue;
    }
    (typingPeople[id].mode === "editing" ? editing : typing).push(nameOf(id));
  }
  function say(names, doing) {
    if (names.length === 0) return "";
    if (names.length === 1) return names[0] + " is " + doing + "…";
    return names.slice(0, -1).join(", ") + " and " + names[names.length - 1] + " are " + doing + "…";
  }
  document.getElementById("typingNote").textContent = [say(typing, "typing"), say(editing, "editing")]
    .filter(Boolean)
    .join(" · ");
}
setInterval(showTyping, 1000); // so it goes away when they stop

const filesOfMessages = {}; // message id → its file's path (for unsending)

// Unsend: delete your message (and its photo or video) for everyone
async function unsendMessage(message) {
  if (!(await askYesNo("Unsend this message?", { words: "It disappears for everyone.", yes: "Unsend", danger: true }))) return;
  try {
    if (message.file_path) {
      // (It might already be gone from the server, if everyone has it)
      await Server.removeChatFiles([message.file_path]).catch(function () {});
    }
    await Server.unsendMessage(message.id);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  onUnsentMessage({ id: message.id });
}

// A message was unsent (by you, or someone else)
function onUnsentMessage(old) {
  const shown = document.querySelector(
    '#messageList [data-message-id="' + Number(old.id) + '"]',
  );
  if (shown) shown.remove();
  delete shownMessageData[Number(old.id)];
  if (editingMessage && editingMessage.id === Number(old.id)) stopEditing();
  pinnedMessageGone(old.id); // (chatextras.js)
  updateMessageMeta();
  const path = filesOfMessages[Number(old.id)];
  if (path) forgetFile(path); // and the copy saved in this browser
  soon(refreshChats);
}

// The server told us about a new message
function onNewMessage(message) {
  maybeShowInvitePopup(message); // (a game invite from a friend: invites.js)
  if (message.chat_id === openChatId) {
    showMessage(message);
    // (read only if you can see it: not while you're in Games, say)
    if (chatShowing(message.chat_id)) markRead(message.chat_id);
    if (message.file_path) showChatInfo();
  }
  soon(refreshChats); // update the list (and the unread dots)
  if (isNoticeMessage(message.body)) soon(refreshNotices); // (a call or an invite: notices.js)
  if (/^🎨 /u.test(message.body || "")) refreshInbox(); // (a drawing shared with you)
  alertNewMessage(message); // (a note at the top when you're elsewhere in Sunrise: msgalert.js)
}

// Send a message (Send button or Enter)
document
  .getElementById("messageForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const box = document.getElementById("messageInput");
    const body = box.value.trim();
    if (body === "" || openChatId === null) return;
    // Editing a message? Save the new words instead of sending
    if (editingMessage) {
      const message = editingMessage;
      if (body !== message.body) {
        try {
          await Server.editMessage(message.id, body);
        } catch (problem) {
          setChatStatus(friendlyError(problem));
          return;
        }
        applyEdit({ id: message.id, body, edited_at: new Date().toISOString() });
      }
      stopEditing();
      return;
    }
    box.value = "";
    sendTyping(); // "stopped"
    const answering = replyingTo; // (the message this replies to, if any)
    stopReplying();
    const chatId = openChatId;
    try {
      showMessage(await Server.sendMessage(chatId, body, null, answering ? answering.id : null));
      soon(refreshChats);
    } catch (problem) {
      // No internet? It waits, and sends itself when you're back (chatextras.js)
      if (noInternet(problem)) {
        keepWaiting(chatId, body, answering ? answering.id : null);
        return;
      }
      box.value = body; // put it back, so it isn't lost
      if (answering) startReplying(answering);
      setChatStatus(friendlyError(problem));
    }
  });

// ----- Sending photos and videos -----
const videoEndings = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
const biggestVideo = 5 * 1024 * 1024; // 5 MB
// Voice messages (up to 2 MB, about 2 minutes)
const audioEndings = {
  "audio/webm": "webm",
  "audio/ogg": "ogg",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/aac": "aac",
  "audio/x-m4a": "m4a",
};
const biggestVoice = 2 * 1024 * 1024;
const biggestPhoto = 1024 * 1024; // 1 MB

// Shrink a photo so it's at most 1 MB: at most 1280 pixels across,
// saved as JPG (see-through parts become white). If it's still too
// big, try lower quality, then smaller. Gives back { file, ending }
function shrinkPhoto(file) {
  return new Promise(function (resolve, reject) {
    const address = URL.createObjectURL(file);
    const img = new Image();
    img.onload = async function () {
      URL.revokeObjectURL(address);
      const tries = [
        [1280, 0.85],
        [1280, 0.7],
        [1024, 0.7],
        [800, 0.65],
        [600, 0.6],
      ];
      for (const [longest, quality] of tries) {
        const scale = Math.min(1, longest / Math.max(img.width, img.height));
        const small = document.createElement("canvas");
        small.width = Math.max(1, Math.round(img.width * scale));
        small.height = Math.max(1, Math.round(img.height * scale));
        const p = small.getContext("2d");
        p.fillStyle = "white"; // JPG can't be see-through
        p.fillRect(0, 0, small.width, small.height);
        p.drawImage(img, 0, 0, small.width, small.height);
        const blob = await new Promise(function (done) {
          small.toBlob(done, "image/jpeg", quality);
        });
        if (blob && blob.size <= biggestPhoto) {
          resolve({ file: blob, ending: "jpg" });
          return;
        }
      }
      reject(new Error("Sorry, that photo is too big to send, even after shrinking it."));
    };
    img.onerror = function () {
      URL.revokeObjectURL(address);
      reject(new Error("Sorry, that photo can't be opened. Try a JPG or PNG."));
    };
    img.src = address;
  });
}

// (toChat: another chat than the open one; forwarded: passed on from
// another chat, chatextras.js. Gives back true if it was sent)
async function sendChatFile(file, toChat, forwarded) {
  if (openChatId === null && !toChat) {
    setChatStatus("Open a chat first, then send the photo or video.");
    return false;
  }
  const chatId = toChat || openChatId;
  let upload = file;
  let ending;
  let kind;
  if (file.type.startsWith("image/")) {
    kind = "image";
  } else if (audioEndings[file.type.split(";")[0]]) {
    // A voice message
    kind = "audio";
    ending = audioEndings[file.type.split(";")[0]];
    if (file.size > biggestVoice) {
      setChatStatus("Voice messages can be up to 2 MB (about 2 minutes).");
      return;
    }
  } else if (videoEndings[file.type]) {
    kind = "video";
    ending = videoEndings[file.type];
    if (file.size > biggestVideo) {
      setChatStatus("Videos can be up to 5 MB. That one is too big.");
      return;
    }
  } else {
    setChatStatus("You can send photos, and videos that are MP4, WebM or MOV.");
    return;
  }
  setChatStatus("Sending " + kindName(kind).toLowerCase() + "…", true);
  try {
    if (kind === "image") {
      const shrunk = await shrinkPhoto(file);
      upload = shrunk.file;
      ending = shrunk.ending;
    }
    const path = await Server.uploadChatFile(chatId, upload, ending);
    await keepFile(path, upload); // your own copy, in this browser
    try {
      const sent = await Server.sendMessage(chatId, "", { path, kind }, null, forwarded);
      if (chatId === openChatId) showMessage(sent);
    } catch (problem) {
      Server.removeChatFiles([path]).catch(function () {}); // don't leave it lying around
      throw problem;
    }
    setChatStatus("");
    soon(refreshChats);
    return true;
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return false;
  }
}

// 📎 button
document
  .getElementById("chatFileInput")
  .addEventListener("change", function () {
    const file = this.files[0];
    this.value = ""; // so picking the same file again still works
    if (file) sendChatFile(file);
  });

// 🖼 button (photos only)
document.getElementById("chatPhotoInput").addEventListener("change", function () {
  const file = this.files[0];
  this.value = "";
  if (file) sendChatFile(file);
});

// A picture from a website, as a file we can send
function webPictureToFile(address) {
  return new Promise(function (resolve, reject) {
    const img = new Image();
    if (!address.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = function () {
      const copy = document.createElement("canvas");
      copy.width = img.naturalWidth;
      copy.height = img.naturalHeight;
      copy.getContext("2d").drawImage(img, 0, 0);
      copy.toBlob(function (blob) {
        if (blob) resolve(new File([blob], "picture.png", { type: "image/png" }));
        else reject(new Error("web-picture"));
      }, "image/png");
    };
    img.onerror = function () {
      reject(new Error("web-picture"));
    };
    img.src = address;
  });
}

// Drag a photo or video into the chat (from your computer or a website)
const chatDropBox = document.getElementById("chatsView");
chatDropBox.addEventListener("dragover", function (event) {
  if (!isDraggingPicture(event)) return;
  event.preventDefault(); // = "yes, you can drop here"
  event.dataTransfer.dropEffect = "copy";
  chatDropBox.style.outline = "3px dashed #ff7e5f";
  chatDropBox.style.outlineOffset = "-4px";
});
chatDropBox.addEventListener("dragleave", function (event) {
  if (!chatDropBox.contains(event.relatedTarget))
    chatDropBox.style.outline = "";
});
chatDropBox.addEventListener("drop", async function (event) {
  if (!isDraggingPicture(event)) return;
  event.preventDefault();
  chatDropBox.style.outline = "";
  const file = Array.from(event.dataTransfer.files).find(function (f) {
    return f.type.startsWith("image/") || f.type.startsWith("video/");
  });
  if (file) {
    sendChatFile(file);
    return;
  }
  const address = droppedPictureAddress(event.dataTransfer);
  if (!address) {
    setChatStatus("That isn't a photo or video.");
    return;
  }
  try {
    sendChatFile(await webPictureToFile(address));
  } catch (problem) {
    setChatStatus(
      "That website won't let Sunrise copy its picture. Save it first, then drag the saved file in.",
    );
  }
});

// ＋ New group
function openGroupDialog() {
  if (tooManyChats()) return;
  const list = document.getElementById("groupFriends");
  list.innerHTML = "";
  const myFriends = friends.filter(function (f) {
    return f.state === "friends";
  });
  if (myFriends.length === 0)
    list.textContent = "Add some friends first (in the Friends tab).";
  for (const f of myFriends) {
    const label = document.createElement("label");
    label.style.cssText =
      "display: flex; align-items: center; gap: 6px; padding: 3px 0";
    const tick = document.createElement("input");
    tick.type = "checkbox";
    tick.value = f.id;
    label.appendChild(tick);
    label.appendChild(avatarElement(f.id, 20));
    label.appendChild(document.createTextNode(nameOf(f.id, f.display_name)));
    list.appendChild(label);
  }
  document.getElementById("groupName").value = "";
  document.getElementById("groupMessage").textContent = "";
  document.getElementById("groupDialog").showModal();
}

document
  .getElementById("groupForm")
  .addEventListener("submit", async function (event) {
    event.preventDefault();
    const message = document.getElementById("groupMessage");
    const name = document.getElementById("groupName").value.trim();
    const ids = Array.from(
      document.querySelectorAll("#groupFriends input:checked"),
      function (tick) {
        return tick.value;
      },
    );
    if (name === "") {
      message.textContent = "Give the group a name.";
      return;
    }
    if (ids.length === 0) {
      message.textContent = "Tick at least one friend.";
      return;
    }
    let chatId;
    try {
      chatId = await Server.createGroup(name, ids);
    } catch (problem) {
      message.textContent = friendlyError(problem);
      return;
    }
    document.getElementById("groupDialog").close();
    await refreshChats();
    showChatTab("chats");
    openChat(chatId);
  });

// ===== Replies =====
let replyingTo = null; // the message you're answering (or null)
function startReplying(message) {
  stopEditing();
  replyingTo = message;
  document.getElementById("replyBar").style.display = "flex";
  document.getElementById("replyBarText").textContent =
    "Replying to " + (message.sender === currentUser.id ? "yourself" : nameOf(message.sender)) + ": " + messageSnippet(message);
  document.getElementById("messageInput").focus();
}
function stopReplying() {
  replyingTo = null;
  const bar = document.getElementById("replyBar");
  if (bar) bar.style.display = "none";
}
// A few words of a message (for quotes)
function messageSnippet(message) {
  if (message.body) {
    const body = messageWithoutIcon(message.body);
    return body.length > 60 ? body.slice(0, 60) + "…" : body;
  }
  return kindName(message.file_kind);
}
// The quote at the top of a reply. Click it to go to the message it answers
function replyQuote(messageId, mine) {
  const quote = document.createElement("div");
  quote.className = "replyQuote";
  // (the same for yours and theirs: every bubble is light)
  const original = shownMessageData[messageId];
  const who = document.createElement("b");
  who.textContent = original ? (original.sender === currentUser.id ? "You" : nameOf(original.sender)) : "";
  const words = document.createElement("div");
  words.style.cssText = "overflow: hidden; text-overflow: ellipsis; white-space: nowrap; opacity: 0.85";
  words.textContent = original ? messageSnippet(original) : "An earlier message";
  quote.append(who, words);
  quote.addEventListener("click", function (event) {
    event.stopPropagation();
    const target = document.querySelector('#messageList [data-message-id="' + Number(messageId) + '"]');
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.animate([{ background: "var(--sr-soft)" }, { background: "transparent" }], 1200);
  });
  return quote;
}

// ===== Reactions =====
const reactionChoices = ["👍", "❤️", "😂", "😮", "😢", "🎉"];
const reactionsOf = {}; // message id → [{ user_id, emoji }]
// Load the reactions for the messages in the open chat
async function loadReactions() {
  const chatId = openChatId;
  if (chatId === null) return;
  const ids = [...document.querySelectorAll("#messageList [data-message-id]")].map((el) => Number(el.dataset.messageId));
  let rows;
  try {
    rows = await Server.listReactions(ids);
  } catch (problem) {
    return; // (the server doesn't have reactions yet: just none showing)
  }
  if (openChatId !== chatId) return;
  for (const id of ids) reactionsOf[id] = [];
  for (const row of rows) (reactionsOf[row.message_id] = reactionsOf[row.message_id] || []).push(row);
  for (const id of ids) showReactions(id);
}
// The little chips under a message: "👍 2". Yours are highlighted;
// click one to add or take back yours
function showReactions(messageId) {
  const holder = document.querySelector('#messageList [data-message-id="' + Number(messageId) + '"]');
  if (!holder) return;
  const row = holder.querySelector(".reactionRow");
  if (!row) return;
  row.textContent = "";
  const list = reactionsOf[messageId] || [];
  for (const emoji of reactionChoices) {
    const people = list.filter((r) => r.emoji === emoji);
    if (people.length === 0) continue;
    const mineToo = people.some((r) => r.user_id === currentUser.id);
    const chip = document.createElement("button");
    chip.className = "reactionChip";
    chip.textContent = emoji + " " + people.length;
    chip.title = people.map((r) => (r.user_id === currentUser.id ? "You" : nameOf(r.user_id))).join(", ");
    chip.classList.toggle("mineToo", mineToo);
    chip.addEventListener("click", function () {
      toggleReaction(messageId, emoji);
    });
    row.appendChild(chip);
  }
  // (to add a reaction: hold the message down, addHoldMenu)
  row.classList.toggle("has", list.length > 0);
}
// Add your reaction, or take it back if it's already there
async function toggleReaction(messageId, emoji) {
  const list = (reactionsOf[messageId] = reactionsOf[messageId] || []);
  const already = list.some((r) => r.user_id === currentUser.id && r.emoji === emoji);
  try {
    if (already) await Server.removeReaction(messageId, emoji);
    else await Server.addReaction(messageId, emoji);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  // Show it straight away, then tell the others
  if (already) reactionsOf[messageId] = list.filter((r) => !(r.user_id === currentUser.id && r.emoji === emoji));
  else list.push({ message_id: messageId, user_id: currentUser.id, emoji });
  showReactions(messageId);
  if (chatLink && chatLink.sendReactionsChanged) chatLink.sendReactionsChanged();
}

// ===== Send a drawing to a chat =====
// A picture of the drawing (like Save Picture makes), sent as a photo
function openSendToChat() {
  if (document.getElementById("exportDialog").open) closeExportDialog(false);
  if (document.getElementById("shareDialog").open) document.getElementById("shareDialog").close();
  const list = document.getElementById("sendChatList");
  list.textContent = "";
  if (chats.length === 0) list.textContent = "You don't have any chats yet. Add a friend in the Friends tab and message them first.";
  for (const chat of chats) {
    const button = document.createElement("button");
    button.style.cssText = "display: flex; align-items: center; gap: 8px; text-align: left; padding: 8px";
    const other = otherPerson(chat);
    if (!chat.is_group && other) button.appendChild(avatarElement(other.id, 26));
    else button.appendChild(iconElement("users"));
    const name = document.createElement("span");
    name.textContent = chatTitle(chat); // (text, never HTML)
    button.appendChild(name);
    button.addEventListener("click", function () {
      document.getElementById("sendChatDialog").close();
      sendDrawingToChat(chat);
    });
    list.appendChild(button);
  }
  document.getElementById("sendChatDialog").showModal();
}
async function sendDrawingToChat(chat) {
  setChatStatus("Sending your drawing…", true);
  await picturesReady();
  const picture = makePicture(1);
  const blob = await new Promise((done) => picture.toBlob(done, "image/png"));
  const name = ((currentDrawing && currentDrawing.title) || "drawing").replace(/[^\w -]/g, "") + ".png";
  const file = new File([blob], name, { type: "image/png" });
  await openChat(chat.id); // show it arriving in the chat panel
  await sendChatFile(file); // (it's shrunk to fit the 1 MB photo limit)
}

// What a kind of chat file is called
function kindName(kind) {
  return kind === "video" ? "Video" : kind === "audio" ? "Voice message" : "Photo";
}

// ===== Search your messages =====
// (Messages are kept for 7 days, so it searches the last week)
let searchTimer = null;
function searchMessagesSoon() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(searchMessages, 300); // (wait until you stop typing)
}
async function searchMessages() {
  const words = document.getElementById("messageSearch").value.trim();
  const list = document.getElementById("searchResults");
  list.textContent = "";
  if (words.length < 2) {
    list.textContent = words ? "Type a bit more…" : "";
    return;
  }
  let rows;
  try {
    rows = await Server.searchMessages(words);
  } catch (problem) {
    list.textContent = friendlyError(problem);
    return;
  }
  if (document.getElementById("messageSearch").value.trim() !== words) return; // (you typed more)
  await learnPeople(rows.map((r) => r.sender));
  if (rows.length === 0) list.textContent = 'No messages with "' + words + '" (messages are kept for 7 days).';
  for (const row of rows) {
    const chat = chats.find((c) => c.id === row.chat_id);
    const result = document.createElement("button");
    result.className = "searchResult";
    result.style.cssText = "display: block; width: 100%; text-align: left; padding: 6px 8px; margin-bottom: 4px; min-height: 0";
    const top = document.createElement("div");
    top.style.cssText = "display: flex; gap: 6px; font-size: 12px; color: var(--sr-muted)";
    const where = document.createElement("b");
    where.textContent = chat ? chatTitle(chat) : "A chat";
    const who = document.createElement("span");
    who.textContent = (row.sender === currentUser.id ? "You" : nameOf(row.sender)) + " · " + new Date(row.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    top.append(where, who);
    // The words, with what you searched for highlighted (all as text, never HTML)
    const body = document.createElement("div");
    body.style.cssText = "overflow: hidden; text-overflow: ellipsis; white-space: nowrap";
    const lower = row.body.toLowerCase();
    let from = 0;
    for (let at = lower.indexOf(words.toLowerCase()); at !== -1; at = lower.indexOf(words.toLowerCase(), from)) {
      body.append(row.body.slice(from, at));
      const mark = document.createElement("mark");
      mark.textContent = row.body.slice(at, at + words.length);
      body.append(mark);
      from = at + words.length;
    }
    body.append(row.body.slice(from));
    result.append(top, body);
    result.addEventListener("click", () => goToMessage(row.chat_id, row.id));
    list.appendChild(result);
  }
}
// Open the chat, and show the message (flashing it so you can see it)
async function goToMessage(chatId, messageId) {
  showChatTab("chats");
  if (openChatId !== chatId) await openChat(chatId);
  const target = document.querySelector('#messageList [data-message-id="' + Number(messageId) + '"]');
  if (!target) return;
  target.scrollIntoView({ block: "center" });
  target.animate([{ background: "#ffd166" }, { background: "transparent" }], 1600);
}

// ===== Voice messages =====
// Tap the microphone to record, tap again (the red stop) to send. The bin
// throws it away. It stops by itself after 2 minutes
let voice = null; // the recording: { recorder, stream, chunks, started, timer, cancelled, chatId }
function toggleVoice() {
  if (voice) stopVoice(false);
  else startVoice();
}
async function startVoice() {
  if (openChatId === null) {
    setChatStatus("Open a chat first, then record.");
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    setChatStatus("This browser can't record sound.");
    return;
  }
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (problem) {
    setChatStatus("Sunrise needs your microphone for that. Allow it in your browser, then try again.");
    return;
  }
  // The best kind of recording this browser can make (Safari: audio/mp4)
  const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t)) || "";
  const recorder = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : {});
  const recording = { recorder, stream, chunks: [], started: Date.now(), cancelled: false, chatId: openChatId };
  voice = recording;
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) recording.chunks.push(event.data);
  };
  recorder.onstop = () => finishVoice(recording);
  recorder.start(250);
  // The button turns into a red stop button with the time
  const button = document.getElementById("voiceButton");
  button.style.color = "#e03131";
  document.getElementById("voiceCancel").style.display = "";
  document.getElementById("voiceEffect").hidden = false; // (Robot, Chipmunk, Giant: voicefx.js)
  showVoiceEffect();
  const tick = () => {
    const seconds = Math.floor((Date.now() - recording.started) / 1000);
    setIconLabel(button, "circle-stop", Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"));
    button.title = "Stop and send";
    if (seconds >= 120) stopVoice(false); // (2 minutes at most)
  };
  tick();
  recording.timer = setInterval(tick, 250);
}
// cancel = throw it away (not send it)
function stopVoice(cancel) {
  if (!voice) return;
  const recording = voice;
  voice = null;
  recording.cancelled = cancel;
  clearInterval(recording.timer);
  if (recording.recorder.state !== "inactive") recording.recorder.stop();
  const button = document.getElementById("voiceButton");
  setIconLabel(button, "mic");
  button.title = "Record a voice message";
  button.style.color = "";
  document.getElementById("voiceCancel").style.display = "none";
  document.getElementById("voiceEffect").hidden = true;
}
async function finishVoice(recording) {
  for (const track of recording.stream.getTracks()) track.stop(); // (the microphone light goes off)
  if (recording.cancelled || Date.now() - recording.started < 600 || recording.chunks.length === 0) return;
  const type = (recording.recorder.mimeType || "audio/webm").split(";")[0];
  let file = new File(recording.chunks, "voice." + (audioEndings[type] || "webm"), { type });
  // A voice effect (Robot, Chipmunk, Giant: voicefx.js)
  if (voiceEffectNow !== "normal") {
    setChatStatus("Adding the " + voiceEffects.find((e) => e[0] === voiceEffectNow)[1].toLowerCase() + " voice…", true);
    file = await applyVoiceEffect(file, voiceEffectNow);
  }
  if (openChatId !== recording.chatId) await openChat(recording.chatId);
  await sendChatFile(file);
}
