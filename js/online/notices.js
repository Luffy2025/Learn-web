// Notifications (the bell in every top bar): calls, game invites, drawings
// shared with you and friend requests, from the last 3 days. (Not normal
// chat messages: those are in Chat.)
//
// Nothing extra is kept on the server for this: calls and game invites
// are already chat messages ("📞 Missed voice call", "🎮 Come and play…"),
// so Sunrise looks at those from the last 3 days. Drawings shared with
// you and friend requests come from the server as they are now. So it's
// the same on every device you log in on. What you've already seen (for
// the red number) and what you've cleared are kept on this device.

const noticeDays = 3;
let noticeItems = []; // what the panel shows, newest first
let noticeMessages = []; // the call and invite messages (from the server)
let shareInvites = []; // drawings shared with you, waiting for a yes (my_inbox)
let shareInvitesKnown = null; // (which ones we've already popped up about)

function noticeKey(name) {
  return "sunrise-notices-" + name + "-" + (currentUser ? currentUser.id : "");
}
function noticeSeenAt() {
  try {
    return Number(localStorage.getItem(noticeKey("seen"))) || 0;
  } catch (problem) {
    return 0;
  }
}
function clearedNotices() {
  try {
    return new Set(JSON.parse(localStorage.getItem(noticeKey("cleared")) || "[]"));
  } catch (problem) {
    return new Set();
  }
}
// When this device first saw something (for ones the server has no time for)
function firstSeenNotice(id) {
  let times = {};
  try {
    times = JSON.parse(localStorage.getItem(noticeKey("first")) || "{}");
  } catch (problem) {
    times = {};
  }
  if (!times[id]) {
    times[id] = Date.now();
    try {
      localStorage.setItem(noticeKey("first"), JSON.stringify(times));
    } catch (problem) {
      // (fine)
    }
  }
  return times[id];
}
function clearNotice(id) {
  const cleared = clearedNotices();
  cleared.add(id);
  try {
    localStorage.setItem(noticeKey("cleared"), JSON.stringify([...cleared].slice(-300)));
  } catch (problem) {
    // (fine)
  }
  showNotices();
}

// Get the newest from the server, then show them
async function refreshNotices() {
  if (!currentUser) return;
  try {
    noticeMessages = await Server.recentNotices();
  } catch (problem) {
    // (offline: show what we had)
  }
  const ids = noticeMessages.map((m) => m.sender);
  for (const invite of shareInvites) ids.push(invite.from_id);
  await learnPeople(ids);
  showNotices();
}
// (a chat message that belongs here came in: chat.js)
function isNoticeMessage(body) {
  return /^(🎮|📞|🎥|🎨) /u.test(String(body || ""));
}

// What each one says, and its buttons
function buildNotices() {
  const items = [];
  const since = Date.now() - noticeDays * 86400000;
  // Drawings shared with you (until you answer)
  for (const invite of shareInvites) {
    items.push({
      id: "share-" + invite.drawing_id,
      kind: "share",
      icon: invite.kind === "maker" ? "gamepad-2" : "palette",
      from: invite.from_id,
      when: Date.parse(invite.sent_at) || Date.now(),
      title: nameOf(invite.from_id, invite.from_name || "Someone") + (invite.kind === "maker" ? " wants to build “" + invite.title + "” with you" : ' wants to draw "' + invite.title + '" with you'),
      words: invite.kind === "maker" ? "Make a game together, taking turns." : "Draw it together, live.",
      actions: [
        ["check", "Accept", () => answerShareInvite(invite, true), true],
        ["x", "Decline", () => answerShareInvite(invite, false)],
      ],
    });
  }
  // Friend requests
  for (const f of typeof friends !== "undefined" ? friends : []) {
    if (f.state !== "incoming") continue;
    items.push({
      id: "friend-" + f.id,
      kind: "friend",
      icon: "user-plus",
      from: f.id,
      when: Date.parse(f.created_at) || firstSeenNotice("friend-" + f.id),
      title: nameOf(f.id, f.display_name) + " wants to be your friend",
      words: "@" + (f.username || ""),
      actions: [["users", "See requests", () => openFriendRequests(), true]],
    });
  }
  // Calls and game invites (chat messages)
  for (const m of noticeMessages) {
    const when = Date.parse(m.created_at);
    if (!(when > since)) continue;
    const body = String(m.body || "");
    const mine = m.sender === currentUser.id;
    const who = nameOf(m.sender);
    const chat = chats.find((c) => c.id === m.chat_id);
    const other = chat && !chat.is_group ? otherPerson(chat) : null;
    const otherName = other ? nameOf(other.id, other.display_name) : chat ? chatTitle(chat) : "them";
    const call = /^(📞|🎥) (Missed (voice|video) call|(Voice|Video) call · (\d+) min)/u.exec(body);
    if (call) {
      const video = call[1] === "🎥";
      const missed = /^Missed/.test(call[2]);
      const minutes = call[5];
      const title = missed
        ? mine
          ? "You called " + otherName + ": no answer"
          : "Missed " + (video ? "video" : "voice") + " call from " + who + (callsMutedFrom(m.sender) ? " (muted)" : "")
        : (video ? "Video" : "Voice") + " call with " + (mine ? otherName : who) + " ended";
      const callBack = other && isFriend(other.id) ? other.id : mine ? null : m.sender;
      items.push({
        id: "msg-" + m.id,
        kind: missed ? "missed" : "call",
        icon: missed ? "phone-off" : video ? "video" : "phone",
        from: mine && other ? other.id : m.sender,
        when,
        title,
        words: missed ? "" : minutes + (minutes === "1" ? " minute" : " minutes"),
        actions: [
          callBack && isFriend(callBack) ? ["phone", "Call back", () => callBackFromNotice(m.chat_id, callBack, video), true] : null,
          ["message-circle", "Open chat", () => openChatFromNotice(m.chat_id)],
        ].filter(Boolean),
      });
      continue;
    }
    if (mine) continue; // (your own invites aren't news to you)
    const game = liveInviteGame(body);
    const ended = /^🎮 The (.+) game has ended/u.exec(body);
    if (game || ended) {
      items.push({
        id: "msg-" + m.id,
        kind: "invite",
        icon: "gamepad-2",
        from: m.sender,
        when,
        title: game ? who + " invited you to play " + game : who + "'s " + ended[1] + " game has ended",
        words: chat ? (chat.is_group ? "In " + chatTitle(chat) : "") : "",
        actions: game ? [["gamepad-2", "Join", () => joinFromNotice(game, m.chat_id), true]] : [],
      });
    }
  }
  const cleared = clearedNotices();
  return items.filter((i) => !cleared.has(i.id)).sort((a, b) => b.when - a.when);
}

// The red number on every bell, and the panel if it's open
function showNotices() {
  if (!currentUser) return;
  noticeItems = buildNotices();
  const seen = noticeSeenAt();
  // (waiting for your answer: always counted)
  const unread = noticeItems.filter((i) => i.when > seen || i.kind === "share" || i.kind === "friend").length;
  for (const badge of document.querySelectorAll(".noticeBadge")) {
    badge.textContent = unread > 99 ? "99+" : unread ? String(unread) : "";
    const bell = badge.closest(".noticeButton, .navBell"); // (.navBell: the menu's bell)
    if (bell) bell.title = unread ? "Notifications (" + unread + " new)" : "Notifications";
  }
  const panel = document.getElementById("noticePanel");
  if (panel) fillNoticePanel(panel);
}

// ----- The panel -----
function openNotices(button) {
  let panel = document.getElementById("noticePanel");
  if (panel) {
    closeNotices();
    return;
  }
  panel = document.createElement("div");
  panel.id = "noticePanel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Notifications");
  document.body.appendChild(panel);
  // Under the bell, lined up with its right side (on phones: across the screen)
  const r = button.getBoundingClientRect();
  const right = Math.max(8, Math.round(window.innerWidth - r.right));
  if (button.closest("#appNav")) {
    // The bell in the side menu (tablets and computers): beside it, going up
    panel.style.left = Math.round(r.right + 8) + "px";
    panel.style.bottom = Math.max(8, Math.round(window.innerHeight - r.bottom)) + "px";
  } else if (window.innerWidth < 600 || window.innerWidth - right < 400) {
    panel.style.top = Math.round(r.bottom + 8) + "px";
    // (a small screen: across it, with a little gap each side)
    panel.style.left = panel.style.right = "8px";
    panel.style.width = "auto";
  } else {
    panel.style.top = Math.round(r.bottom + 8) + "px";
    panel.style.right = right + "px";
  }
  fillNoticePanel(panel);
  refreshNotices();
  // Seen now (the red number goes)
  try {
    localStorage.setItem(noticeKey("seen"), String(Date.now()));
  } catch (problem) {
    // (fine)
  }
  setTimeout(showNotices, 50);
  setTimeout(() => document.addEventListener("pointerdown", closeNoticesOutside, true), 0);
}
function closeNotices() {
  const panel = document.getElementById("noticePanel");
  if (panel) panel.remove();
  document.removeEventListener("pointerdown", closeNoticesOutside, true);
}
function closeNoticesOutside(event) {
  const panel = document.getElementById("noticePanel");
  if (!panel || panel.contains(event.target) || (event.target.closest && event.target.closest(".noticeButton, .navBell"))) return;
  closeNotices();
}
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeNotices();
});
function fillNoticePanel(panel) {
  panel.textContent = "";
  const top = document.createElement("div");
  top.className = "noticeTop";
  const h = document.createElement("b");
  setIconLabel(h, "bell", "Notifications");
  const close = document.createElement("button");
  close.className = "roundButton";
  close.title = "Close";
  close.setAttribute("aria-label", "Close");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", closeNotices);
  top.append(h, close);
  panel.appendChild(top);
  const list = document.createElement("div");
  list.className = "noticeList";
  if (noticeItems.length === 0) {
    const none = document.createElement("div");
    none.className = "noticeNone";
    none.appendChild(iconElement("bell"));
    const words = document.createElement("p");
    words.textContent = "Nothing new. Calls, game invites, drawings shared with you and friend requests show here.";
    none.appendChild(words);
    list.appendChild(none);
  }
  const seen = Number(panel.dataset.seen || noticeSeenAt());
  panel.dataset.seen = String(seen);
  for (const item of noticeItems) {
    const row = document.createElement("div");
    row.className = "noticeItem " + item.kind + (item.when > seen ? " new" : "");
    row.dataset.notice = item.id;
    const face = document.createElement("span");
    face.className = "noticeFace";
    face.appendChild(avatarElement(item.from, 40));
    const badge = document.createElement("span");
    badge.className = "noticeKind";
    badge.appendChild(iconElement(item.icon));
    face.appendChild(badge);
    const words = document.createElement("div");
    words.className = "noticeWords";
    const title = document.createElement("b");
    title.textContent = item.title;
    const more = document.createElement("small");
    more.textContent = [item.words, noticeWhen(item.when)].filter(Boolean).join(" · ");
    words.append(title, more);
    if (item.actions.length) {
      const buttons = document.createElement("div");
      buttons.className = "noticeActions";
      for (const [iconName, label, action, main] of item.actions) {
        const b = document.createElement("button");
        if (main) b.className = "gameGo";
        setIconLabel(b, iconName, label);
        b.addEventListener("click", function () {
          action();
        });
        buttons.appendChild(b);
      }
      words.appendChild(buttons);
    }
    const clear = document.createElement("button");
    clear.className = "noticeClear";
    clear.title = "Clear";
    clear.setAttribute("aria-label", "Clear");
    clear.appendChild(iconElement("x"));
    clear.addEventListener("click", () => clearNotice(item.id));
    row.append(face, words);
    if (item.kind !== "share" && item.kind !== "friend") row.appendChild(clear);
    list.appendChild(row);
  }
  panel.appendChild(list);
  const foot = document.createElement("small");
  foot.className = "noticeFoot";
  foot.textContent = "These stay here for " + noticeDays + " days. Your messages are in Chat.";
  panel.appendChild(foot);
}
function noticeWhen(time) {
  const minutes = Math.round((Date.now() - time) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + " min ago";
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
  const days = Math.round(hours / 24);
  return days + (days === 1 ? " day ago" : " days ago");
}

// ----- What the buttons do -----
async function openChatFromNotice(chatId) {
  closeNotices();
  await openChatFromNotification(chatId); // (notify.js)
}
async function callBackFromNotice(chatId, friendId, video) {
  closeNotices();
  await openChatFromNotification(chatId);
  startCall(chatId, friendId, video); // (calls.js)
}
function joinFromNotice(game, chatId) {
  closeNotices();
  joinFromInvite(game, chatId); // (invites.js)
}
// The Friends list (requests are at the top). In a drawing: its chat
// panel, so the drawing stays open; anywhere else: the Chat app
async function openFriendRequests() {
  closeNotices();
  if (currentScreen === "editor") {
    if (window.matchMedia("(max-width: 1023px)").matches) toggleEditorChat(true);
    else showSideTab("chat");
  } else if (currentScreen !== "chat") await openApp("chat");
  // (phones: the Chat app shows a list or a chat, so go back to the list)
  if (currentScreen === "chat" && window.matchMedia("(max-width: 700px)").matches && openChatId) closeOpenChat();
  showChatTab("friends");
  const requests = document.getElementById("friendsView");
  if (requests) requests.scrollTop = 0;
}
// Yes or no to a drawing someone shared with you. Yes opens it
async function answerShareInvite(invite, yes) {
  closeNotices();
  hideNoticeToast();
  try {
    await Server.answerShare(invite.drawing_id, yes);
  } catch (problem) {
    tellUser(friendlyError(problem));
    return;
  }
  shareInvites = shareInvites.filter((i) => i.drawing_id !== invite.drawing_id);
  showNotices();
  refreshShareButtons();
  if (typeof refreshDrawingList === "function") refreshDrawingList();
  if (yes) {
    if (currentScreen === "editor") await saveNow();
    // (a game to build together: Maker, js/maker)
    if (invite.kind === "maker" && typeof openMakerGame === "function") {
      if (currentScreen === "maker" && typeof closeMaker === "function") await closeMaker();
      await openApp("games");
      await openMakerGame(invite.drawing_id);
      return;
    }
    await openSavedDrawing(invite.drawing_id); // (screens.js)
  }
}

// ----- Drawings shared with you: a pop-up, like a message -----
// (sharing.js gives the list each time it changes)
function gotShareInvites(list) {
  const fresh = list.filter((i) => !shareInvitesKnown || !shareInvitesKnown.has(i.drawing_id));
  const firstTime = shareInvitesKnown === null;
  shareInvitesKnown = new Set(list.map((i) => i.drawing_id));
  shareInvites = list;
  learnPeople(list.map((i) => i.from_id)).then(function () {
    showNotices();
    refreshShareButtons();
    if (!firstTime && fresh.length) showShareToast(fresh[0]);
  });
}
let noticeToastTimer = null;
function showShareToast(invite) {
  hideNoticeToast();
  const toast = document.createElement("div");
  toast.id = "noticeToast";
  toast.setAttribute("role", "alert");
  const face = avatarElement(invite.from_id, 40);
  const words = document.createElement("div");
  words.className = "toastWords";
  const who = document.createElement("b");
  who.textContent = nameOf(invite.from_id, invite.from_name || "Someone") + (invite.kind === "maker" ? " shared a game" : " shared a drawing");
  const what = document.createElement("span");
  what.textContent = '"' + invite.title + (invite.kind === "maker" ? '": build it together?' : '": draw it together?');
  words.append(who, what);
  const buttons = document.createElement("div");
  buttons.className = "noticeActions";
  const yes = document.createElement("button");
  yes.className = "gameGo";
  setIconLabel(yes, "check", "Accept");
  yes.addEventListener("click", () => answerShareInvite(invite, true));
  const no = document.createElement("button");
  setIconLabel(no, "x", "Decline");
  no.addEventListener("click", () => answerShareInvite(invite, false));
  buttons.append(yes, no);
  words.appendChild(buttons);
  const close = document.createElement("button");
  close.className = "toastClose";
  close.title = "Later";
  close.setAttribute("aria-label", "Later");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", hideNoticeToast);
  toast.append(face, words, close);
  document.body.appendChild(toast);
  if (lookNow().sounds) messageDing(); // (msgalert.js)
  noticeToastTimer = setTimeout(hideNoticeToast, 15000);
}
function hideNoticeToast() {
  clearTimeout(noticeToastTimer);
  const toast = document.getElementById("noticeToast");
  if (toast) toast.remove();
}

// ----- In the chat: the share message gets Accept and Decline -----
// ("🎨 Sam wants to draw "Bear" with you!", or a game: "🧩 Sam wants to
// build "Maze" with you!": while it's waiting for your yes)
function shareInviteFor(message) {
  if (!message || message.sender === currentUser.id) return null;
  const found = /^(?:🎨 .+ wants to draw|🧩 .+ wants to build) "(.+)" with you/u.exec(String(message.body || ""));
  if (!found) return null;
  return shareInvites.find((i) => i.from_id === message.sender && i.title === found[1]) || null;
}
function shareInviteButtons(message) {
  const invite = shareInviteFor(message);
  if (!invite) return null;
  const row = document.createElement("div");
  row.className = "shareInviteButtons";
  const yes = document.createElement("button");
  yes.className = "inviteJoin";
  setIconLabel(yes, "check", "Accept");
  yes.addEventListener("click", function (event) {
    event.stopPropagation();
    answerShareInvite(invite, true);
  });
  const no = document.createElement("button");
  no.className = "shareDecline";
  setIconLabel(no, "x", "Decline");
  no.addEventListener("click", function (event) {
    event.stopPropagation();
    answerShareInvite(invite, false);
  });
  row.append(yes, no);
  return row;
}
// (answered, or a new one came: the buttons in the open chat change)
function refreshShareButtons() {
  for (const holder of document.querySelectorAll("#messageList [data-message-id]")) {
    const message = typeof shownMessageData !== "undefined" ? shownMessageData[holder.dataset.messageId] : null;
    if (!message || !/^(?:🎨 .+ wants to draw|🧩 .+ wants to build)/u.test(message.body || "")) continue;
    const words = holder.querySelector(".words");
    if (words) showMessageWords(words, message.body, message);
  }
}
