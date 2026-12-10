// New messages while you're somewhere else in Sunrise (drawing, games,
// the apps page...): a small note pops up at the top with who sent what
// (tap it to read the chat), and the Apps / Home page buttons and the
// Chat app's tile show how many messages you haven't read.
// (Outside Sunrise, notifications do this: notify.js)

let messageToastTimer = null;

// The red number on the buttons that lead to the chat
function showAppUnread(count) {
  const words = count > 99 ? "99+" : count ? String(count) : "";
  for (const spot of document.querySelectorAll(".appUnread")) {
    spot.textContent = words;
    spot.title = count ? count + " unread message" + (count === 1 ? "" : "s") : "";
  }
}

// Is this chat on the screen right now? (then there's no need to say)
function chatShowing(chatId) {
  if (currentScreen === "chat") return true; // (the Chat app has its own list and dots)
  if (chatId !== openChatId) return false;
  // (the chat panel is only shown in a drawing and on the Draw home page.
  // The drawing stays underneath the other screens, so check which one's showing)
  if (currentScreen !== "editor" && currentScreen !== "home") return false;
  const list = document.getElementById("messageList");
  return Boolean(list && list.offsetParent !== null && list.offsetHeight >= 24); // (a squashed chat panel doesn't count)
}

// A message came in (chat.js onNewMessage)
function alertNewMessage(message) {
  if (!currentUser || !message || message.sender === currentUser.id) return;
  if (currentScreen === "login" || chatShowing(message.chat_id)) return;
  const chat = chats.find((c) => c.id === message.chat_id);
  if (chat && chat.muted) return;
  const look = lookNow(); // (Account → Settings: pop-ups and sound can be turned off)
  if (look.popups) showMessageToast(message, chat);
  if (look.sounds) setTimeout(messageDing, 0); // (the sound after everything else)
}

function messageToastText(message) {
  if (message.body) return String(message.body);
  return { image: "Photo", video: "Video", audio: "Voice message" }[message.file_kind] || "New message";
}

function showMessageToast(message, chat) {
  let toast = document.getElementById("messageToast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "messageToast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.textContent = "";
  const open = document.createElement("button");
  open.className = "toastOpen";
  open.appendChild(avatarElement(message.sender, 36));
  const words = document.createElement("span");
  words.className = "toastWords";
  const who = document.createElement("b");
  who.textContent = nameOf(message.sender) + (chat && chat.is_group ? " in " + chatTitle(chat) : "");
  const text = document.createElement("span");
  let body = messageToastText(message);
  if (body.length > 90) body = body.slice(0, 87) + "…";
  text.textContent = body;
  words.append(who, text);
  open.appendChild(words);
  open.title = "Open the chat";
  open.addEventListener("click", function () {
    hideMessageToast();
    openChatFromAlert(message.chat_id);
  });
  const close = document.createElement("button");
  close.className = "toastClose";
  close.title = "Close";
  close.setAttribute("aria-label", "Close");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", hideMessageToast);
  toast.append(open, close);
  toast.classList.remove("show");
  void toast.offsetWidth; // (so the slide-in plays again)
  toast.classList.add("show");
  clearTimeout(messageToastTimer);
  messageToastTimer = setTimeout(hideMessageToast, 7000);
}
function hideMessageToast() {
  clearTimeout(messageToastTimer);
  const toast = document.getElementById("messageToast");
  if (toast) toast.classList.remove("show");
}

// Tapped the note: show that chat. In the editor and on the home page the
// chat panel is right there (so your drawing stays open); anywhere else,
// the Chat app opens
async function openChatFromAlert(chatId) {
  if (currentScreen === "editor" || currentScreen === "home") {
    showChatTab("chats");
    await openChat(chatId);
    const bottom = document.getElementById("bottomPanel");
    if (currentScreen === "editor" && bottom.offsetHeight < 240) bottom.style.height = Math.min(360, window.innerHeight * 0.45) + "px";
    return;
  }
  await openChatFromNotification(chatId); // (notify.js)
}

// A soft "ding" (made here, so there's no sound file). Quiet, and only
// once every few seconds
let lastDing = 0;
function messageDing() {
  if (Date.now() - lastDing < 4000) return;
  lastDing = Date.now();
  try {
    const sound = new (window.AudioContext || window.webkitAudioContext)();
    const now = sound.currentTime;
    for (const [start, pitch] of [
      [0, 988],
      [0.12, 1319],
    ]) {
      const tone = sound.createOscillator();
      const volume = sound.createGain();
      tone.type = "sine";
      tone.frequency.value = pitch;
      volume.gain.setValueAtTime(0.0001, now + start);
      volume.gain.exponentialRampToValueAtTime(0.06, now + start + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, now + start + 0.35);
      tone.connect(volume).connect(sound.destination);
      tone.start(now + start);
      tone.stop(now + start + 0.4);
    }
    setTimeout(() => sound.close().catch(function () {}), 900);
  } catch (problem) {
    // (no sound: the note still shows)
  }
}
