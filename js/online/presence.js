// Your status (update 25), like Discord's: Online, Busy or Do not disturb.
// Me → Account → Your status. Friends see it as the colour of the dot on
// your picture (green, amber, red). Do not disturb: no pop-ups, sounds or
// ringing for you (and the alerts helper doesn't buzz your phone).
// Only friends who see when you're online see it (Settings → Your profile).

const presenceChoices = [
  ["online", "Online", "#2ecc40"],
  ["busy", "Busy", "#f59f00"],
  ["dnd", "Do not disturb", "#e03131"],
];
let myPresence = "online";
const presenceOf = {}; // friends who are Busy or on Do not disturb: id → "busy" / "dnd"

async function loadPresence() {
  if (!currentUser || !Server.myPresence) return;
  try {
    myPresence = await Server.myPresence();
  } catch (problem) {
    myPresence = "online";
    return; // (no update 25 yet)
  }
  showPresenceChoice();
}
async function loadFriendPresence() {
  if (!Server.friendPresence) return;
  let rows;
  try {
    rows = await Server.friendPresence();
  } catch (problem) {
    return;
  }
  for (const id in presenceOf) delete presenceOf[id];
  for (const r of rows) presenceOf[r.id] = r.presence;
}
function quietForMe() {
  return myPresence === "dnd";
}
// The dot's colour and words (chat.js avatarWithDot)
function presenceDot(dot, id) {
  const p = presenceOf[id];
  if (!p || dot.dataset.online !== "yes") return;
  const choice = presenceChoices.find((c) => c[0] === p);
  dot.dataset.presence = p;
  dot.title = choice[1];
  dot.style.background = choice[2];
}
// Me → Account: Your status
function showPresenceChoice() {
  const pane = document.getElementById("accountPaneAccount");
  if (!pane || !currentUser) return;
  let row = document.getElementById("presenceRow");
  if (!row) {
    row = document.createElement("div");
    row.id = "presenceRow";
    row.className = "presenceRow";
    pane.insertBefore(row, pane.firstChild);
  }
  row.textContent = "";
  const label = document.createElement("b");
  label.textContent = "Your status";
  const choices = document.createElement("div");
  choices.className = "settingChoices presenceChoices";
  choices.setAttribute("role", "radiogroup");
  choices.setAttribute("aria-label", "Your status");
  for (const [value, words, colour] of presenceChoices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = value;
    b.className = myPresence === value ? "picked" : "";
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(myPresence === value));
    const dot = document.createElement("span");
    dot.className = "presenceSwatch";
    dot.style.background = colour; // (the dot friends see)
    b.append(dot, document.createTextNode(words));
    b.addEventListener("click", () => setPresence(value));
    choices.appendChild(b);
  }
  const note = document.createElement("small");
  note.className = "presenceNote";
  note.textContent = myPresence === "dnd" ? "No pop-ups, sounds or ringing until you change it." : "Friends see it as the colour of your dot.";
  row.append(label, choices, note);
}
async function setPresence(value) {
  try {
    await Server.setPresence(value);
  } catch (problem) {
    tellUser("Couldn't change it", { words: /presence/.test(String(problem && problem.message)) ? "Your status needs the server's update 25 first." : friendlyError(problem) });
    return;
  }
  myPresence = value;
  showPresenceChoice();
}
