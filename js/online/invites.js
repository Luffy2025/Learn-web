// Game invites (Draw & Guess, Pass the Picture, Stick Brawl and Draw Battle)
//
// "Invite the chat" sends a message to the chat. In the chat it has a
// Join button: press it and you go straight into the game. It works
// until the game ends (or the person who invited leaves): then the
// message changes to "The … game has ended" and the button goes.
// In a 1-to-1 chat, your friend also gets a pop-up straight away (on any
// Sunrise screen): Join or Not now.
//
// The message starts with 🎮 (so it reads well in notifications and
// older versions of Sunrise); the chat shows it with an icon (chat.js).

const gameNames = ["Draw & Guess", "Pass the Picture", "Stick Brawl", "Draw Battle", "Spot the Difference"];
const myInvites = {}; // "chat id|game" → the invite message's id (to end it later)

function inviteText(game, chat) {
  return "🎮 Come and play " + game + " with me! Open Games → " + game + " → " + chatTitle(chat) + ".";
}
function endedText(game) {
  return "🎮 The " + game + " game has ended.";
}
// Is this message a game invite that's still on? Gives back the game's name
function liveInviteGame(body) {
  const found = /^🎮 Come and play (Draw & Guess|Pass the Picture|Stick Brawl|Draw Battle|Spot the Difference) with me!/u.exec(body || "");
  return found ? found[1] : null;
}

// Send an invite (from a game's "Invite the chat" button)
async function sendGameInvite(chatId, game) {
  const chat = chats.find((c) => c.id === chatId);
  const message = await Server.sendMessage(chatId, inviteText(game, chat || { name: "" }));
  if (message && message.id) myInvites[chatId + "|" + game] = message.id;
  return message;
}
// The game ended (or you left): the invite stops working
function endGameInvite(chatId, game) {
  const key = chatId + "|" + game;
  const id = myInvites[key];
  if (!id) return;
  delete myInvites[key];
  Server.editMessage(id, endedText(game)).catch(function () {
    // (deleted meanwhile, or offline: never mind)
  });
}

// Join: straight into the game (saving any drawing you're on first)
async function joinFromInvite(game, chatId) {
  closeInvitePopup();
  if (!chats.some((c) => c.id === chatId)) await refreshChats();
  if (!chats.some((c) => c.id === chatId)) return;
  if (currentScreen === "editor") await goHome();
  leaveGame();
  await openApp("games");
  if (game === "Pass the Picture") joinPassRoom(chatId);
  else if (game === "Stick Brawl") joinStickRoom(chatId);
  else if (game === "Draw Battle") joinBattleRoom(chatId);
  else if (game === "Spot the Difference") joinSpotRoom(chatId);
  else joinGuessRoom(chatId);
}
// The Join button in a chat message
function inviteJoinButton(game, chatId, mine) {
  const button = document.createElement("button");
  button.className = "inviteJoin";
  setIconLabel(button, "gamepad-2", mine ? "Open the game" : "Join " + game);
  button.addEventListener("click", function (event) {
    event.stopPropagation();
    joinFromInvite(game, chatId);
  });
  return button;
}

// ----- The pop-up (1-to-1 chats) -----
let invitePopupTimer = null;
function maybeShowInvitePopup(message) {
  if (!currentUser || message.sender === currentUser.id) return;
  const game = liveInviteGame(message.body);
  if (!game) return;
  const chat = chats.find((c) => c.id === message.chat_id);
  if (chat && chat.is_group) return; // (groups: the Join button in the chat)
  // Only fresh ones (not old messages loading)
  if (message.created_at && Date.now() - new Date(message.created_at).getTime() > 3 * 60 * 1000) return;
  // Already in that game?
  if (gameNow && ((guess && guess.chatId === message.chat_id) || (pass && pass.chatId === message.chat_id) || (stick && stick.chatId === message.chat_id))) return;
  showInvitePopup(message.sender, game, message.chat_id);
}
function showInvitePopup(from, game, chatId) {
  closeInvitePopup();
  const box = document.createElement("div");
  box.id = "invitePopup";
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-label", "Game invite");
  const top = document.createElement("div");
  top.className = "invitePopupTop";
  top.appendChild(avatarElement(from, 40));
  const words = document.createElement("div");
  const who = document.createElement("b");
  who.textContent = nameOf(from) + " wants to play";
  const what = document.createElement("span");
  setIconLabel(what, "gamepad-2", game);
  words.append(who, what);
  top.appendChild(words);
  const buttons = document.createElement("div");
  buttons.className = "invitePopupButtons";
  const no = document.createElement("button");
  no.textContent = "Not now";
  no.addEventListener("click", closeInvitePopup);
  const yes = document.createElement("button");
  yes.className = "inviteYes";
  yes.id = "inviteJoinButton";
  setIconLabel(yes, "play", "Join");
  yes.addEventListener("click", () => joinFromInvite(game, chatId));
  buttons.append(no, yes);
  box.append(top, buttons);
  document.body.appendChild(box);
  // It goes away by itself after a minute (the Join button stays in the chat)
  invitePopupTimer = setTimeout(closeInvitePopup, 60 * 1000);
}
function closeInvitePopup() {
  clearTimeout(invitePopupTimer);
  const box = document.getElementById("invitePopup");
  if (box) box.remove();
}
