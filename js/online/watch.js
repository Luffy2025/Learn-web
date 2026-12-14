// Watch me draw (like a live stream on Twitch)
//
// In a drawing, "Watch me" → pick a chat. Your friends in it get a
// message with a Watch button: they see your drawing as you draw it (a
// fresh picture every second or so), but can't draw on it. They can send
// emoji, which float up over your page. "Stop" (or leaving the drawing)
// ends it, and the message says so.
// It uses the chat's live channel, like the games (k: "watch").

let watchHost = null; // you're drawing live: { chatId, link, timer, last, viewers, inviteId }
let watchView = null; // you're watching: { chatId, link, host }
const watchWords = "👀 Come and watch me draw!";
const watchEndedWords = "👀 The live drawing has ended.";

// ----- You draw -----
function startWatchMe() {
  if (watchHost) return stopWatchMe();
  if (!currentDrawing) return;
  let dialog = document.getElementById("watchPickDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "watchPickDialog";
    dialog.setAttribute("aria-labelledby", "watchPickTitle");
    dialog.innerHTML = '<h3 id="watchPickTitle"></h3><p class="binWords">Everyone in the chat can watch you draw, live. They can\'t draw on it, but they can send emoji.</p><div id="watchPickList" class="forwardList"></div><div class="binButtons"><button type="button" id="watchPickClose">Cancel</button></div>';
    setIconLabel(dialog.querySelector("#watchPickTitle"), "eye", "Who can watch?");
    dialog.querySelector("#watchPickClose").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector("#watchPickList");
  list.textContent = "";
  for (const chat of chats) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "guessChat forwardChoice";
    b.appendChild(chatAvatar(chat, 36));
    const name = document.createElement("b");
    name.textContent = chatTitle(chat);
    b.appendChild(name);
    b.addEventListener("click", function () {
      dialog.close();
      goLive(chat.id);
    });
    list.appendChild(b);
  }
  if (!chats.length) list.textContent = "You don't have any chats yet. Add a friend first.";
  if (!dialog.open) dialog.showModal();
}
async function goLive(chatId) {
  const host = { chatId, link: null, timer: null, last: "", viewers: [], inviteId: null };
  watchHost = host;
  try {
    host.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "watch" }, {
      news: onWatchNews,
      people: function (list) {
        if (watchHost !== host) return;
        host.viewers = list.filter((p) => p.kind === "watch-view");
        showWatchPill();
        host.last = ""; // (someone new: send the picture again)
      },
      status: function () {},
    });
    const sent = await Server.sendMessage(chatId, watchWords + " (" + String(currentDrawing.title || "my drawing").slice(0, 40) + ")", null, null);
    host.inviteId = sent && sent.id;
  } catch (problem) {
    tellUser("Couldn't start", { words: friendlyError(problem) });
    stopWatchMe();
    return;
  }
  showWatchPill();
  host.timer = setInterval(sendWatchFrame, 1200);
  sendWatchFrame();
}
// A small picture of the drawing, when it's changed
function sendWatchFrame() {
  const host = watchHost;
  if (!host || !host.link || currentScreen !== "editor") return;
  const big = makePicture(1, null, true); // (export.js)
  const scale = Math.min(1, 640 / Math.max(big.width, big.height));
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(big.width * scale));
  small.height = Math.max(1, Math.round(big.height * scale));
  const p = small.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, small.width, small.height);
  p.drawImage(big, 0, 0, small.width, small.height);
  let picture = small.toDataURL("image/jpeg", 0.6);
  if (picture.length > 70000) picture = small.toDataURL("image/jpeg", 0.35);
  if (picture === host.last) return;
  host.last = picture;
  host.link.send({ k: "watch", t: "frame", from: currentUser.id, pic: picture, title: String(currentDrawing ? currentDrawing.title : "").slice(0, 60) });
}
// The pill in the editor: "Live · 2 watching" and Stop
function showWatchPill() {
  let pill = document.getElementById("watchPill");
  if (!watchHost) {
    if (pill) pill.remove();
    return;
  }
  if (!pill) {
    pill = document.createElement("div");
    pill.id = "watchPill";
    pill.setAttribute("role", "status");
    document.body.appendChild(pill);
  }
  pill.textContent = "";
  const live = document.createElement("span");
  live.className = "watchLive";
  live.textContent = "LIVE";
  const n = watchHost.viewers.length;
  const words = document.createElement("span");
  words.id = "watchCount";
  words.textContent = n === 1 ? "1 watching" : n + " watching";
  const stop = document.createElement("button");
  stop.type = "button";
  stop.id = "watchStop";
  setIconLabel(stop, "circle-stop", "Stop");
  stop.addEventListener("click", stopWatchMe);
  pill.append(live, words, stop);
}
function stopWatchMe() {
  const host = watchHost;
  watchHost = null;
  showWatchPill();
  if (!host) return;
  clearInterval(host.timer);
  if (host.link) {
    host.link.send({ k: "watch", t: "end", from: currentUser.id });
    host.link.stop();
  }
  if (host.inviteId) Server.editMessage(host.inviteId, watchEndedWords).catch(function () {});
}
// Emoji from someone watching: they float up over your page
function floatReaction(emoji) {
  const bubble = document.createElement("span");
  bubble.className = "watchFloat";
  bubble.textContent = emoji;
  bubble.style.left = 30 + Math.random() * 40 + "%"; // (somewhere across the middle)
  document.body.appendChild(bubble);
  setTimeout(() => bubble.remove(), 2600);
}

// ----- You watch -----
// The Watch button on the message (chat.js showMessageWords)
function watchButton(message) {
  const b = document.createElement("button");
  b.className = "inviteJoin";
  setIconLabel(b, "eye", "Watch");
  b.addEventListener("click", function (event) {
    event.stopPropagation();
    watchFriend(message.chat_id, message.sender);
  });
  return b;
}
function watchFriend(chatId, hostId) {
  stopWatching();
  let dialog = document.getElementById("watchDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "watchDialog";
    dialog.setAttribute("aria-labelledby", "watchTitle");
    dialog.innerHTML =
      '<div class="watchTop"><span class="watchLive">LIVE</span><b id="watchTitle"></b><button type="button" id="watchClose" class="roundButton" title="Close" aria-label="Close"></button></div>' +
      '<p id="watchNote" class="watchNote" role="status"></p><img id="watchPicture" class="watchPicture" alt="" />' +
      '<div class="storyReacts watchReacts" id="watchReacts"></div>';
    dialog.querySelector("#watchClose").appendChild(iconElement("x"));
    dialog.querySelector("#watchClose").addEventListener("click", () => dialog.close());
    for (const emoji of ["❤️", "😂", "😮", "🔥", "👏"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = emoji;
      b.title = "Send " + emoji;
      b.addEventListener("click", function () {
        if (watchView && watchView.link) watchView.link.send({ k: "watch", t: "react", from: currentUser.id, emoji });
      });
      dialog.querySelector("#watchReacts").appendChild(b);
    }
    dialog.addEventListener("close", stopWatching);
    document.body.appendChild(dialog);
  }
  dialog.querySelector("#watchTitle").textContent = "Watching " + nameOf(hostId) + " draw";
  dialog.querySelector("#watchNote").textContent = "Waiting for " + nameOf(hostId) + "…";
  dialog.querySelector("#watchPicture").removeAttribute("src");
  const view = { chatId, host: hostId, link: null };
  watchView = view;
  try {
    view.link = Server.joinGame(chatId, { id: currentUser.id, name: currentUser.displayName, at: Date.now(), kind: "watch-view" }, { news: onWatchNews, people() {}, status() {} });
  } catch (problem) {
    dialog.querySelector("#watchNote").textContent = friendlyError(problem);
  }
  if (!dialog.open) dialog.showModal();
}
function stopWatching() {
  const view = watchView;
  watchView = null;
  if (view && view.link) view.link.stop();
}

// News on the channel
function onWatchNews(news) {
  if (!news || typeof news !== "object" || news.k !== "watch") return;
  if (watchHost && news.t === "react" && typeof news.emoji === "string" && ["❤️", "😂", "😮", "🔥", "👏"].includes(news.emoji)) {
    floatReaction(news.emoji);
    return;
  }
  const view = watchView;
  if (!view || news.from !== view.host) return;
  const dialog = document.getElementById("watchDialog");
  if (news.t === "frame" && typeof news.pic === "string" && /^data:image\/jpeg;base64,/.test(news.pic) && news.pic.length < 90000) {
    dialog.querySelector("#watchPicture").src = news.pic;
    dialog.querySelector("#watchNote").textContent = news.title ? "“" + String(news.title).slice(0, 60) + "”" : "";
  } else if (news.t === "end") {
    dialog.querySelector("#watchNote").textContent = nameOf(view.host) + " stopped drawing live.";
  }
}
