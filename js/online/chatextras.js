// More for chats (update 20). chat.js shows the messages; this adds:
//
//  * Pinned messages: hold a message → Pin. It shows in a bar at the top
//    of the chat: tap it to go to the message, ✕ to unpin. Anyone in the
//    chat can pin or unpin (one at a time). It goes when the message goes.
//  * Polls (group chats): the chat's ⋮ → Start a poll. A question with 2
//    to 4 choices; everyone taps one and sees how many picked each. A poll
//    is a message ("📊 Poll: …"), so it shows in the chat list and
//    notifications like any other.
//  * Waiting messages: send with no internet and the message waits on
//    this device, then sends itself when you're back online. (Words only:
//    photos and videos are too big to keep waiting.)
//
// When someone pins or votes, the chat's live channel tells the others
// to load it again (Server.joinChat's "changed").

// ===== Pinned messages =====
let pinnedMessageId = null; // the open chat's pinned message (or null)

async function loadPin() {
  const chatId = openChatId;
  if (chatId === null) return;
  let id = null;
  try {
    id = await Server.pinnedMessage(chatId);
  } catch (problem) {
    id = null; // (no update 20 on the server yet: no pins)
  }
  if (openChatId !== chatId) return;
  pinnedMessageId = id === null || id === undefined ? null : Number(id);
  showPin();
}

// The bar at the top of the chat
function showPin() {
  let bar = document.getElementById("pinnedBar");
  if (pinnedMessageId === null || openChatId === null) {
    if (bar) bar.hidden = true;
    return;
  }
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "pinnedBar";
    const go = document.createElement("button");
    go.type = "button";
    go.id = "pinnedGo";
    go.title = "Go to the pinned message";
    go.addEventListener("click", function () {
      if (pinnedMessageId !== null) goToMessage(openChatId, pinnedMessageId);
    });
    const off = document.createElement("button");
    off.type = "button";
    off.id = "pinnedOff";
    off.className = "roundButton";
    off.title = "Unpin it";
    off.setAttribute("aria-label", "Unpin it");
    off.appendChild(iconElement("x"));
    off.addEventListener("click", () => setPin(null));
    bar.append(go, off);
    const list = document.getElementById("messageList");
    list.parentElement.insertBefore(bar, list);
  }
  const message = shownMessageData[pinnedMessageId];
  const who = message ? (message.sender === currentUser.id ? "You" : nameOf(message.sender)) : "";
  const go = bar.querySelector("#pinnedGo");
  go.textContent = "";
  const words = document.createElement("span");
  const label = document.createElement("b");
  label.textContent = "Pinned";
  const what = document.createElement("span");
  what.textContent = message ? who + ": " + messageSnippet(message) : "An earlier message";
  words.append(label, what);
  go.append(iconElement("bookmark"), words);
  bar.hidden = false;
}

// Pin a message (or unpin: null), and tell the others
async function setPin(messageId) {
  const chatId = openChatId;
  if (chatId === null) return;
  try {
    await Server.pinMessage(chatId, messageId);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  if (openChatId !== chatId) return;
  pinnedMessageId = messageId === null ? null : Number(messageId);
  showPin();
  setChatStatus(messageId === null ? "Unpinned." : "Pinned at the top of the chat.");
  if (chatLink && chatLink.sendChanged) chatLink.sendChanged("pin");
}

// For a message's hold menu (chat.js): Pin, or Unpin if it's the pinned one
function pinMenuItem(message) {
  if (pinnedMessageId === Number(message.id))
    return { icon: "bookmark", label: "Unpin", action: () => setPin(null) };
  return { icon: "bookmark", label: "Pin", action: () => setPin(message.id) };
}

// A message went (unsent, or deleted): if it was pinned, the bar goes too
function pinnedMessageGone(id) {
  if (pinnedMessageId === Number(id)) {
    pinnedMessageId = null;
    showPin();
  }
}

// ===== Polls =====
const pollsOf = {}; // message id → { question, choices, votes: [{ user_id, choice }] }

function isPollMessage(body) {
  return /^📊 Poll: /u.test(body || "");
}

// The choices inside a poll message (chat.js showMessageWords adds the box)
function pollBox(message) {
  const box = document.createElement("div");
  box.className = "pollBox";
  box.dataset.poll = message.id;
  fillPollBox(box, Number(message.id));
  return box;
}
function fillPollBox(box, id) {
  box.textContent = "";
  const poll = pollsOf[id];
  if (!poll) {
    const wait = document.createElement("small");
    wait.className = "pollCount";
    wait.textContent = "Loading the poll…";
    box.appendChild(wait);
    loadPollsSoon();
    return;
  }
  const votes = poll.votes || [];
  const mine = votes.find((v) => v.user_id === currentUser.id);
  poll.choices.forEach(function (choice, i) {
    const people = votes.filter((v) => v.choice === i);
    const share = votes.length ? Math.round((people.length * 100) / votes.length) : 0;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "pollChoice" + (mine && mine.choice === i ? " picked" : "");
    button.setAttribute("aria-pressed", mine && mine.choice === i ? "true" : "false");
    button.style.setProperty("--share", share + "%"); // (the bar behind it)
    button.title = people.length
      ? people.map((v) => (v.user_id === currentUser.id ? "You" : nameOf(v.user_id))).join(", ")
      : "Nobody yet";
    const name = document.createElement("span");
    name.className = "pollChoiceName";
    if (mine && mine.choice === i) name.appendChild(iconElement("check"));
    name.appendChild(document.createTextNode(choice));
    const count = document.createElement("b");
    count.textContent = String(people.length);
    button.append(name, count);
    button.addEventListener("click", function (event) {
      event.stopPropagation();
      votePoll(id, mine && mine.choice === i ? null : i);
    });
    box.appendChild(button);
  });
  const count = document.createElement("small");
  count.className = "pollCount";
  count.textContent =
    (votes.length === 1 ? "1 vote" : votes.length + " votes") + (mine ? " · tap yours again to take it back" : " · tap one to vote");
  box.appendChild(count);
}
function showPoll(id) {
  for (const box of document.querySelectorAll('#messageList .pollBox[data-poll="' + Number(id) + '"]')) fillPollBox(box, Number(id));
}

// Load the open chat's polls and their votes
async function loadPolls() {
  const chatId = openChatId;
  if (chatId === null) return;
  const ids = Object.values(shownMessageData)
    .filter((m) => m.chat_id === chatId && isPollMessage(m.body))
    .map((m) => Number(m.id));
  if (!ids.length) return;
  let rows;
  try {
    rows = await Server.listPolls(ids);
  } catch (problem) {
    return; // (no update 20 yet: the poll stays as words)
  }
  if (openChatId !== chatId) return;
  for (const poll of rows) pollsOf[poll.message_id] = poll;
  for (const id of ids) showPoll(id);
}
let pollsTimer = null;
function loadPollsSoon() {
  clearTimeout(pollsTimer);
  pollsTimer = setTimeout(loadPolls, 150);
}

async function votePoll(id, choice) {
  const poll = pollsOf[id];
  if (!poll) return;
  const before = poll.votes.slice();
  // (show it straight away; the server's comes after)
  poll.votes = poll.votes.filter((v) => v.user_id !== currentUser.id);
  if (choice !== null) poll.votes.push({ user_id: currentUser.id, choice });
  showPoll(id);
  try {
    await Server.votePoll(id, choice);
  } catch (problem) {
    poll.votes = before;
    showPoll(id);
    setChatStatus(friendlyError(problem));
    return;
  }
  if (chatLink && chatLink.sendChanged) chatLink.sendChanged("polls");
}

// ----- Start a poll (the chat's ⋮ menu, in groups) -----
function openPollDialog() {
  let dialog = document.getElementById("pollDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "pollDialog";
    dialog.setAttribute("aria-labelledby", "pollTitle");
    dialog.innerHTML =
      '<form method="dialog" id="pollForm" novalidate>' +
      '<h3 id="pollTitle"></h3>' +
      '<label class="pollLabel" for="pollQuestion">Your question</label>' +
      '<input id="pollQuestion" class="loginInput" maxlength="120" autocomplete="off" placeholder="Which game next?" />' +
      '<div class="pollLabel">Choices</div>' +
      '<div id="pollChoices"></div>' +
      '<button type="button" id="pollAddChoice" class="linkButton"></button>' +
      '<p id="pollMessage" class="profileMessage" role="status"></p>' +
      '<div class="askButtons"><button type="button" id="pollCancel">Cancel</button>' +
      '<button type="submit" id="pollSend" class="reportSend"></button></div>' +
      "</form>";
    document.body.appendChild(dialog);
    setIconLabel(dialog.querySelector("#pollTitle"), "bar-chart-3", "Start a poll");
    setIconLabel(dialog.querySelector("#pollAddChoice"), "plus", "Add a choice");
    setIconLabel(dialog.querySelector("#pollSend"), "send", "Send poll");
    dialog.querySelector("#pollAddChoice").addEventListener("click", () => addPollChoice(""));
    dialog.querySelector("#pollCancel").addEventListener("click", () => dialog.close());
    dialog.querySelector("#pollForm").addEventListener("submit", function (event) {
      event.preventDefault();
      sendPoll();
    });
  }
  dialog.querySelector("#pollQuestion").value = "";
  dialog.querySelector("#pollChoices").textContent = "";
  dialog.querySelector("#pollMessage").textContent = "";
  dialog.querySelector("#pollSend").disabled = false;
  addPollChoice("");
  addPollChoice("");
  if (!dialog.open) dialog.showModal();
  if (!touchScreen) dialog.querySelector("#pollQuestion").focus();
}
const mostPollChoices = 4;
function addPollChoice(words) {
  const list = document.getElementById("pollChoices");
  if (list.children.length >= mostPollChoices) return;
  const input = document.createElement("input");
  input.className = "loginInput pollChoiceInput";
  input.maxLength = 60;
  input.autocomplete = "off";
  input.value = words;
  input.placeholder = "Choice " + (list.children.length + 1);
  input.setAttribute("aria-label", "Choice " + (list.children.length + 1));
  list.appendChild(input);
  document.getElementById("pollAddChoice").hidden = list.children.length >= mostPollChoices;
  return input;
}
async function sendPoll() {
  const dialog = document.getElementById("pollDialog");
  const note = dialog.querySelector("#pollMessage");
  const question = dialog.querySelector("#pollQuestion").value.trim();
  const choices = [...dialog.querySelectorAll(".pollChoiceInput")].map((i) => i.value.trim()).filter(Boolean);
  if (!question) {
    note.textContent = "Type your question first.";
    return;
  }
  if (choices.length < 2) {
    note.textContent = "Give it at least 2 choices.";
    return;
  }
  const chatId = openChatId;
  if (chatId === null) return;
  const send = dialog.querySelector("#pollSend");
  send.disabled = true;
  note.textContent = "Sending…";
  let message;
  try {
    message = await Server.newPoll(chatId, question, choices);
  } catch (problem) {
    note.textContent = friendlyError(problem);
    send.disabled = false;
    return;
  }
  dialog.close();
  pollsOf[message.id] = { message_id: message.id, question, choices, votes: [] };
  if (openChatId === chatId) showMessage(message);
  soon(refreshChats);
}

// ===== Waiting messages (no internet) =====
// Kept on this device: [{ key, chatId, body, replyTo, at }]
function waitingKey() {
  return "sunrise-waiting-" + (currentUser ? currentUser.id : "");
}
function waitingMessages() {
  try {
    const list = JSON.parse(localStorage.getItem(waitingKey()) || "[]");
    return Array.isArray(list) ? list : [];
  } catch (problem) {
    return [];
  }
}
function saveWaiting(list) {
  try {
    localStorage.setItem(waitingKey(), JSON.stringify(list));
  } catch (problem) {
    // (storage full: it stays in the list on screen until you leave)
  }
}
// Did it fail because there's no internet (not because the server said no)?
function noInternet(problem) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return /Failed to fetch|NetworkError|Load failed|network ?error|ERR_INTERNET|fetch failed/i.test(String((problem && problem.message) || problem));
}
// Keep it, and show it in the chat as waiting
function keepWaiting(chatId, body, replyTo) {
  const item = { key: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), chatId, body, replyTo: replyTo || null, at: new Date().toISOString() };
  const list = waitingMessages();
  list.push(item);
  saveWaiting(list);
  if (openChatId === chatId) showWaitingMessage(item);
  setChatStatus("No internet. Your message will send when you're back online.");
  retryWaitingSoon();
}
// Its bubble, at the bottom of the chat: greyed, "Waiting for internet…"
function showWaitingMessage(item) {
  const list = document.getElementById("messageList");
  if (list.querySelector('[data-waiting="' + item.key + '"]')) return;
  const holder = document.createElement("div");
  holder.className = "messageHolder mine waitingHolder";
  holder.dataset.waiting = item.key;
  const column = document.createElement("div");
  column.className = "messageColumn";
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  const words = document.createElement("div");
  words.className = "words";
  words.textContent = item.body;
  bubble.appendChild(words);
  const meta = document.createElement("div");
  meta.className = "waitingMeta";
  const note = document.createElement("span");
  setIconLabel(note, "clock", "Waiting for internet…");
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.className = "linkButton waitingCancel";
  cancel.textContent = "Don't send";
  cancel.addEventListener("click", function () {
    saveWaiting(waitingMessages().filter((w) => w.key !== item.key));
    holder.remove();
  });
  meta.append(note, cancel);
  column.append(bubble, meta);
  holder.appendChild(column);
  list.appendChild(holder);
  list.scrollTop = list.scrollHeight;
}
// The open chat's waiting messages (after its messages load)
function showWaitingMessages(chatId) {
  for (const item of waitingMessages()) if (item.chatId === chatId) showWaitingMessage(item);
}
// Try to send them, oldest first. Stops at the first one that still
// can't go (no internet); one the server says no to is dropped (and says why)
let sendingWaiting = false;
async function sendWaitingMessages() {
  if (sendingWaiting || !currentUser) return;
  sendingWaiting = true;
  try {
    for (const item of waitingMessages()) {
      let message;
      try {
        message = await Server.sendMessage(item.chatId, item.body, null, item.replyTo);
      } catch (problem) {
        if (noInternet(problem)) break; // (still offline: try later)
        setChatStatus("Couldn't send a waiting message: " + friendlyError(problem));
      }
      saveWaiting(waitingMessages().filter((w) => w.key !== item.key));
      const shown = document.querySelector('#messageList [data-waiting="' + item.key + '"]');
      if (shown) shown.remove();
      if (message && openChatId === item.chatId) showMessage(message);
    }
  } finally {
    sendingWaiting = false;
  }
  soon(refreshChats);
  if (waitingMessages().length) retryWaitingSoon();
}
// (also every 20 seconds while any are waiting: "online" isn't always told)
let waitingTimer = null;
function retryWaitingSoon() {
  clearTimeout(waitingTimer);
  waitingTimer = setTimeout(sendWaitingMessages, 20000);
}
window.addEventListener("online", sendWaitingMessages);
