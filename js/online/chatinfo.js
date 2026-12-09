// The chat's details panel (on the right of the Chat app) and the emoji
// picker in the message box

// ===== Details panel =====
// Shows the open chat's picture and name, a group's description, who's
// in it, the photos, videos and voice messages sent in it, and buttons.
// Only in the Chat app. The ⓘ button shows or hides it. On a wide screen
// it sits beside the chat (and stays open, if you like it open); on
// smaller screens it slides over the chat until you close it
let chatInfoOpen = localStorage.getItem("sunrise-chat-info") !== "closed";
let chatInfoOver = false; // (smaller screens: open over the chat)

function chatInfoFits() {
  const panel = document.getElementById("chatPanel");
  return panel.parentElement && panel.parentElement.id === "chatAppBody";
}
function chatInfoWide() {
  return window.innerWidth >= 1100;
}
// Is it showing (on this size of screen)?
function chatInfoShowing() {
  return chatInfoWide() ? chatInfoOpen : chatInfoOver;
}
// The ⓘ button and ×
function setChatInfoShowing(show) {
  if (chatInfoWide()) {
    chatInfoOpen = show;
    localStorage.setItem("sunrise-chat-info", show ? "open" : "closed");
  } else chatInfoOver = show;
  const button = document.getElementById("chatInfoButton");
  if (button) button.classList.toggle("on", show);
  showChatInfo();
}
window.addEventListener("resize", function () {
  showChatInfo();
});

function showChatInfo() {
  const box = document.getElementById("chatInfo");
  const chat = chats.find(function (c) {
    return c.id === openChatId;
  });
  const show = Boolean(chat && chatInfoShowing() && chatInfoFits() && currentUser);
  box.style.display = show ? "flex" : "none";
  if (!show) return;
  box.textContent = "";

  // Close (×)
  const close = document.createElement("button");
  close.className = "roundButton infoClose";
  close.title = "Hide the details";
  close.setAttribute("aria-label", "Hide the details");
  close.appendChild(iconElement("x"));
  close.addEventListener("click", function () {
    setChatInfoShowing(false);
  });
  box.appendChild(close);

  // Picture, name, and a description (groups) or @username (1-to-1)
  const top = document.createElement("div");
  top.className = "infoTop";
  top.appendChild(chatAvatar(chat, 84));
  const name = document.createElement("div");
  name.className = "infoName";
  name.textContent = chatTitle(chat);
  top.appendChild(name);
  const other = chat.is_group ? null : otherPerson(chat);
  const about = document.createElement("div");
  about.className = "infoAbout";
  if (chat.is_group) {
    about.textContent = chat.description || "No description yet.";
    if (!chat.description) about.classList.add("empty");
  } else if (other) {
    about.textContent = "@" + ((people[other.id] && people[other.id].username) || other.username || "") + (onlineNow[other.id] ? " · Online" : "");
  }
  top.appendChild(about);
  if (chat.is_group && typeof editGroupDescription === "function") {
    const edit = document.createElement("button");
    edit.className = "linkButton";
    setIconLabel(edit, "pencil", chat.description ? "Edit description" : "Add a description");
    edit.addEventListener("click", function () {
      editGroupDescription(chat);
    });
    top.appendChild(edit);
  }
  box.appendChild(top);

  // Members (groups)
  if (chat.is_group) {
    box.appendChild(infoHeading("Members (" + chat.members.length + ")"));
    const faces = document.createElement("div");
    faces.className = "infoMembers";
    // You first, then everyone else
    const members = chat.members.slice().sort(function (a, b) {
      return (b.id === currentUser.id) - (a.id === currentUser.id);
    });
    for (const member of members) {
      const me = member.id === currentUser.id;
      const face = document.createElement("button");
      face.className = "infoMember";
      face.title = me ? "You" : isFriend(member.id) ? "Message " + nameOf(member.id, member.display_name) : nameOf(member.id, member.display_name);
      face.appendChild(avatarWithDot(member.id, 44));
      const label = document.createElement("span");
      label.textContent = me ? "You" : nameOf(member.id, member.display_name);
      face.appendChild(label);
      if (!me && isFriend(member.id))
        face.addEventListener("click", function () {
          messageFriend(member.id);
        });
      faces.appendChild(face);
    }
    box.appendChild(faces);
  }

  // Shared files: the photos, videos and voice messages in this chat
  const files = Object.values(shownMessageData).filter(function (m) {
    return m.chat_id === chat.id && m.file_path;
  });
  box.appendChild(infoHeading("Shared files" + (files.length ? " (" + files.length + ")" : "")));
  const fileList = document.createElement("div");
  fileList.className = "infoFiles";
  if (files.length === 0) fileList.textContent = "Photos, videos and voice messages sent here show up here.";
  for (const message of files.slice(-6).reverse()) fileList.appendChild(sharedFileRow(message));
  box.appendChild(fileList);

  // Quick actions
  box.appendChild(infoHeading("Quick actions"));
  const actions = document.createElement("div");
  actions.className = "infoActions";
  if (chat.is_group) {
    const canAdd = friends.filter(function (f) {
      return (
        f.state === "friends" &&
        !chat.members.some(function (m) {
          return m.id === f.id;
        })
      );
    });
    actions.appendChild(
      infoAction("user-plus", "Add members", function (button) {
        if (canAdd.length === 0) {
          setChatStatus("All your friends are already in this group.");
          return;
        }
        showMenu(
          button,
          canAdd.map(function (f) {
            return {
              icon: "user-plus",
              label: nameOf(f.id, f.display_name),
              action: async function () {
                try {
                  await Server.addToGroup(chat.id, f.id);
                } catch (problem) {
                  setChatStatus(friendlyError(problem));
                }
                refreshChats();
              },
            };
          }),
        );
      }),
    );
  } else if (other && isFriend(other.id)) {
    actions.appendChild(
      infoAction("pencil", "Nickname", function () {
        editNickname(other.id);
      }),
    );
  }
  actions.appendChild(
    infoAction(chat.muted ? "bell" : "bell-off", chat.muted ? "Unmute this chat" : "Mute this chat", function () {
      setChatMuted(chat.id, !chat.muted);
    }),
  );
  actions.appendChild(
    infoAction("bell-ring", "Notification settings", function () {
      openAccountDialog();
    }),
  );
  if (typeof startChatDrawing === "function")
    actions.appendChild(
      infoAction("palette", chat.is_group ? "Group drawing" : "Draw together", function () {
        startChatDrawing(chat);
      }),
    );
  box.appendChild(actions);
}

function infoHeading(text) {
  const heading = document.createElement("div");
  heading.className = "infoHeading";
  heading.textContent = text;
  return heading;
}
function infoAction(iconName, label, action) {
  const button = document.createElement("button");
  button.className = "infoAction";
  setIconLabel(button, iconName, label);
  button.addEventListener("click", function () {
    action(button);
  });
  return button;
}

// One shared file: a little picture (or icon), what it is, and Download
function sharedFileRow(message) {
  const row = document.createElement("div");
  row.className = "infoFile";
  const thumb = document.createElement("span");
  thumb.className = "infoThumb";
  thumb.appendChild(iconElement(message.file_kind === "video" ? "film" : message.file_kind === "audio" ? "audio-lines" : "image"));
  row.appendChild(thumb);
  if (message.file_kind === "image")
    keptFile(message.file_path).then(function (file) {
      if (!file) return;
      const picture = document.createElement("img");
      picture.alt = "";
      picture.src = URL.createObjectURL(file);
      thumb.textContent = "";
      thumb.appendChild(picture);
    });
  const words = document.createElement("div");
  words.className = "infoFileWords";
  const what = document.createElement("b");
  what.textContent = kindName(message.file_kind);
  const who = document.createElement("span");
  who.textContent =
    (message.sender === currentUser.id ? "You" : nameOf(message.sender)) + " · " + shortWhen(message.created_at);
  words.append(what, who);
  row.appendChild(words);
  const save = document.createElement("button");
  save.className = "roundButton";
  save.title = "Download";
  save.setAttribute("aria-label", "Download");
  save.appendChild(iconElement("download"));
  save.addEventListener("click", async function () {
    try {
      const address = await getChatFile(message, message.sender === currentUser.id);
      const file = await (await fetch(address)).blob();
      const ending = (message.file_path.match(/\.(\w+)$/) || [, "bin"])[1];
      downloadFile(file, "sunrise-" + kindName(message.file_kind).toLowerCase().replace(/ /g, "-") + "-" + message.id + "." + ending);
    } catch (problem) {
      setChatStatus(kindName(message.file_kind) + " no longer available (it was only kept on the device that received it).");
    }
  });
  row.appendChild(save);
  return row;
}

// ===== Emoji picker =====
// The 🙂 button in the message box. Click an emoji to add it where you're
// typing. The ones you use most often come first
const emojiChoices =
  "😀 😃 😄 😁 😆 😅 😂 🤣 😊 😇 🙂 😉 😍 🥰 😘 😋 😛 😜 🤪 😎 🤩 🥳 😏 😮 😲 🥺 😢 😭 😤 😡 😱 🤔 🤗 🤫 😴 🙄 😬 🤯 " +
  "👍 👎 👏 🙌 👋 🤝 🙏 💪 ✌️ 🤞 👌 👀 " +
  "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💖 💯 ✨ ⭐ 🌟 🔥 🎉 🎊 🎈 🎁 " +
  "🎨 🖌️ 🖍️ ✏️ 🖼️ 📷 🎬 🎵 🎮 ⚽ 🏆 📚 " +
  "🐶 🐱 🐻 🐼 🦊 🐸 🦄 🐉 🦋 🌈 ☀️ 🌙 🌸 🌻 🍕 🍔 🍦 🍩 🎂 🍓 🚀 🌍 🏠 🌳";
let emojiBox = null;
function closeEmojiPicker() {
  if (emojiBox) emojiBox.remove();
  emojiBox = null;
}
function toggleEmojiPicker() {
  if (emojiBox) {
    closeEmojiPicker();
    return;
  }
  const used = JSON.parse(localStorage.getItem("sunrise-emoji-used") || "{}");
  const all = emojiChoices.split(" ");
  const favourites = Object.keys(used)
    .filter(function (e) {
      return all.includes(e);
    })
    .sort(function (a, b) {
      return used[b] - used[a];
    })
    .slice(0, 8);
  emojiBox = document.createElement("div");
  emojiBox.className = "emojiPicker";
  emojiBox.setAttribute("role", "dialog");
  emojiBox.setAttribute("aria-label", "Emoji");
  for (const [title, list] of [
    ["Used most", favourites],
    ["Emoji", all],
  ]) {
    if (list.length === 0) continue;
    const heading = document.createElement("div");
    heading.className = "emojiHeading";
    heading.textContent = title;
    emojiBox.appendChild(heading);
    const grid = document.createElement("div");
    grid.className = "emojiGrid";
    for (const emoji of list) {
      const pick = document.createElement("button");
      pick.type = "button";
      pick.textContent = emoji;
      pick.addEventListener("click", function () {
        addEmoji(emoji);
      });
      grid.appendChild(pick);
    }
    emojiBox.appendChild(grid);
  }
  document.body.appendChild(emojiBox);
  // Above the 🙂 button (or below it, if there's no room above)
  const spot = document.getElementById("emojiButton").getBoundingClientRect();
  const left = Math.max(6, Math.min(spot.left, window.innerWidth - emojiBox.offsetWidth - 6));
  let top = spot.top - emojiBox.offsetHeight - 6;
  if (top < 6) top = Math.min(spot.bottom + 6, window.innerHeight - emojiBox.offsetHeight - 6);
  emojiBox.style.left = left + "px";
  emojiBox.style.top = Math.max(6, top) + "px";
}
// Put an emoji where you're typing (keeps the picker open for more)
function addEmoji(emoji) {
  const box = document.getElementById("messageInput");
  const start = box.selectionStart === null ? box.value.length : box.selectionStart;
  const end = box.selectionEnd === null ? box.value.length : box.selectionEnd;
  if (box.value.length - (end - start) + emoji.length > box.maxLength) return;
  box.value = box.value.slice(0, start) + emoji + box.value.slice(end);
  box.selectionStart = box.selectionEnd = start + emoji.length;
  if (!touchScreen) box.focus();
  sendTyping();
  const used = JSON.parse(localStorage.getItem("sunrise-emoji-used") || "{}");
  used[emoji] = (used[emoji] || 0) + 1;
  localStorage.setItem("sunrise-emoji-used", JSON.stringify(used));
}
// Clicking somewhere else, Escape, or sending closes it
document.addEventListener(
  "pointerdown",
  function (event) {
    if (emojiBox && !emojiBox.contains(event.target) && !document.getElementById("emojiButton").contains(event.target))
      closeEmojiPicker();
  },
  true,
);
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") closeEmojiPicker();
});
document.getElementById("messageForm").addEventListener("submit", closeEmojiPicker);

// ===== Group description =====
async function editGroupDescription(chat) {
  const typed = await askText("About " + chat.name, {
    words: "Everyone in the group sees this, and can change it. Leave it empty for none.",
    value: chat.description || "",
    placeholder: "What's this group for?",
    most: 300,
    lines: 3,
    yes: "Save",
    allowEmpty: true,
  });
  if (typed === null) return; // Cancel
  try {
    await Server.setChatDescription(chat.id, typed.trim().slice(0, 300));
  } catch (problem) {
    setChatStatus(friendlyError(problem));
    return;
  }
  await refreshChats();
}

// ===== Draw together from a chat =====
// Starts a new drawing, shares it with your friends in the chat, and
// tells the chat. (They accept it from their inbox on the Draw home page)
async function startChatDrawing(chat) {
  const friendIds = chat.members
    .filter(function (m) {
      return m.id !== currentUser.id && isFriend(m.id);
    })
    .map(function (m) {
      return m.id;
    });
  if (friendIds.length === 0) {
    setChatStatus("You can only draw together with friends.");
    return;
  }
  const others = chat.members.length - 1 - friendIds.length;
  if (
    !(await askYesNo(
      "Draw together with " + (chat.is_group ? "your friends in " + chat.name : nameOf(friendIds[0])) + "?",
      {
        words:
          "This starts a new drawing and shares it with them." +
          (others > 0 ? " (" + others + " " + (others === 1 ? "person isn't" : "people aren't") + " your friend, so they won't get it.)" : ""),
        yes: "Start drawing",
      },
    ))
  )
    return;
  const title = (chatTitle(chat) + " drawing").slice(0, 60);
  const before = currentDrawing;
  setAppMode("draw");
  await startFromTemplate(templates[0], null);
  if (!currentDrawing || currentDrawing === before) {
    // (you already have the most drawings: the home page says so)
    if (currentScreen !== "editor") await showHome();
    return;
  }
  currentDrawing.title = title;
  document.getElementById("drawingTitle").value = title;
  try {
    await saveNow();
    await Server.shareDrawing(currentDrawing.id, friendIds);
    const sent = await Server.sendMessage(
      chat.id,
      '🎨 I started a drawing for us: "' + title + '". Open your inbox on the Draw home page to join in!',
    );
    if (chat.id === openChatId) showMessage(sent);
    soon(refreshChats);
  } catch (problem) {
    setChatStatus(friendlyError(problem));
  }
}
