// Drawing requests (update 21): "Draw for a friend"
//
// Ask a friend to draw something ("Draw me a dragon!"). They see it on
// their Home page (the "Drawing requests" card), draw it in a quick
// window and send it back. You see their drawing, and can keep it as one
// of your drawings. Up to 10 requests a day; kept for 14 days.

let requestList = []; // my_requests(): [{ id, asker, artist, prompt, picture, created_at, drawn_at }]

function requestsForMe() {
  return requestList.filter((r) => r.artist === currentUser.id && !r.picture);
}
function requestsDrawnForMe() {
  return requestList.filter((r) => r.asker === currentUser.id && r.picture);
}

// The card on the Home page (fun.js showFunBar)
function requestCard() {
  const card = document.createElement("button");
  card.className = "funCard weeklyCard requestCard";
  card.id = "requestButton";
  const icon = document.createElement("span");
  icon.className = "bigEmoji weeklyIcon requestIcon";
  icon.appendChild(iconElement("hand-heart"));
  const words = document.createElement("div");
  const label = document.createElement("small");
  label.textContent = "DRAWING REQUESTS";
  const what = document.createElement("b");
  const waiting = requestsForMe().length;
  const back = requestsDrawnForMe().length;
  what.textContent = waiting ? (waiting === 1 ? "1 drawing to do for a friend" : waiting + " drawings to do for friends") : back ? (back === 1 ? "A friend drew you something!" : back + " drawings for you!") : "Ask a friend to draw";
  const more = document.createElement("small");
  more.textContent = "“Draw me a dragon!”";
  words.append(label, what, more);
  card.append(icon, words);
  if (waiting || back) card.classList.add("yourTurn");
  card.addEventListener("click", () => openRequests());
  return card;
}

async function loadRequests() {
  if (!currentUser || !Server.myRequests) return;
  try {
    requestList = await Server.myRequests();
  } catch (problem) {
    requestList = []; // (no update 21 on the server yet)
    return;
  }
  await learnPeople([...new Set(requestList.flatMap((r) => [r.asker, r.artist]))]).catch(function () {});
  const card = document.getElementById("requestButton");
  if (card) card.replaceWith(requestCard());
}

function requestSays(words) {
  const note = document.getElementById("requestNote");
  if (note) note.textContent = words || "";
}

async function openRequests() {
  let dialog = document.getElementById("requestDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "requestDialog";
    dialog.setAttribute("aria-labelledby", "requestTitle");
    dialog.innerHTML =
      '<div class="weeklyTop"><div><small>DRAWING REQUESTS</small><h3 id="requestTitle"></h3></div>' +
      '<button type="button" class="weeklyClose requestClose" title="Close" aria-label="Close"></button></div>' +
      '<form id="requestForm" novalidate>' +
      '<label class="pollLabel" for="requestWhat">Ask a friend to draw something</label>' +
      '<div class="contestThemeRow"><select id="requestFriend" aria-label="Which friend"></select>' +
      '<input id="requestWhat" class="loginInput" maxlength="80" autocomplete="off" placeholder="Draw me a dragon!" /></div>' +
      '<div class="askButtons"><button type="submit" id="requestAsk" class="weeklyGo"></button></div>' +
      "</form>" +
      '<p id="requestNote" role="status"></p>' +
      '<div id="requestLists"></div>';
    setIconLabel(dialog.querySelector("#requestTitle"), "hand-heart", "Draw for a friend");
    setIconLabel(dialog.querySelector(".requestClose"), "x");
    setIconLabel(dialog.querySelector("#requestAsk"), "send", "Ask");
    dialog.querySelector(".requestClose").addEventListener("click", () => dialog.close());
    dialog.querySelector("#requestForm").addEventListener("submit", askForDrawing);
    document.body.appendChild(dialog);
  }
  // Your friends, to pick from
  const pick = dialog.querySelector("#requestFriend");
  const before = pick.value;
  pick.textContent = "";
  const mine = friends.filter((f) => f.state === "friends");
  for (const f of mine) {
    const option = document.createElement("option");
    option.value = f.id;
    option.textContent = nameOf(f.id);
    pick.appendChild(option);
  }
  if (before && mine.some((f) => f.id === before)) pick.value = before;
  dialog.querySelector("#requestForm").hidden = !mine.length;
  if (!dialog.open) dialog.showModal();
  requestSays(mine.length ? "Loading…" : "Add some friends first (in Chat → Friends), then you can ask them to draw something.");
  await loadRequests();
  if (mine.length) requestSays("");
  showRequests();
}

function showRequests() {
  const holder = document.getElementById("requestLists");
  if (!holder) return;
  holder.textContent = "";
  const section = (title, list, row) => {
    if (!list.length) return;
    const h = document.createElement("h4");
    h.className = "requestHeading";
    h.textContent = title;
    holder.appendChild(h);
    for (const r of list) holder.appendChild(row(r));
  };
  section("For you to draw", requestsForMe(), requestToDrawRow);
  section("Drawn for you", requestsDrawnForMe(), requestDrawnRow);
  section(
    "Waiting for your friends",
    requestList.filter((r) => r.asker === currentUser.id && !r.picture),
    (r) => requestRowBase(r, "You asked " + nameOf(r.artist), "Waiting for " + nameOf(r.artist) + " to draw it"),
  );
  section(
    "You drew",
    requestList.filter((r) => r.artist === currentUser.id && r.picture),
    (r) => {
      const row = requestRowBase(r, nameOf(r.asker) + " asked", "You sent it " + agoWords(r.drawn_at));
      row.prepend(requestPicture(r));
      return row;
    },
  );
  if (!requestList.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "No requests yet. Ask a friend to draw something!";
    holder.appendChild(none);
  }
}
function requestRowBase(r, who, more) {
  const row = document.createElement("div");
  row.className = "requestRow";
  row.dataset.request = r.id;
  const words = document.createElement("div");
  words.className = "requestWords";
  const name = document.createElement("small");
  name.textContent = who + " · " + agoWords(r.created_at);
  const what = document.createElement("b");
  what.textContent = "“" + r.prompt + "”";
  const status = document.createElement("small");
  status.textContent = more;
  words.append(name, what, status);
  row.appendChild(words);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "roundButton requestRemove";
  remove.title = "Take it away";
  remove.setAttribute("aria-label", "Take it away");
  remove.appendChild(iconElement("x"));
  remove.addEventListener("click", () => removeRequest(r));
  row.appendChild(remove);
  return row;
}
function requestPicture(r) {
  const img = document.createElement("img");
  img.className = "requestPicture";
  img.src = r.picture;
  img.alt = "“" + r.prompt + "”, drawn by " + (r.artist === currentUser.id ? "you" : nameOf(r.artist));
  return img;
}
function requestToDrawRow(r) {
  const row = requestRowBase(r, nameOf(r.asker) + " asked you", "");
  row.querySelector(".requestWords small:last-child").remove();
  const draw = document.createElement("button");
  draw.type = "button";
  draw.className = "weeklyGo requestDraw";
  setIconLabel(draw, "pencil", "Draw it");
  draw.addEventListener("click", () => drawRequest(r));
  row.insertBefore(draw, row.querySelector(".requestRemove"));
  return row;
}
function requestDrawnRow(r) {
  const row = requestRowBase(r, "You asked " + nameOf(r.artist), nameOf(r.artist) + " drew it " + agoWords(r.drawn_at));
  row.prepend(requestPicture(r));
  const keep = document.createElement("button");
  keep.type = "button";
  keep.className = "requestKeep";
  setIconLabel(keep, "save", "Keep it");
  keep.title = "Keep it as one of your drawings";
  keep.addEventListener("click", () => keepRequest(r));
  row.insertBefore(keep, row.querySelector(".requestRemove"));
  return row;
}

async function askForDrawing(event) {
  event.preventDefault();
  const friend = document.getElementById("requestFriend").value;
  const box = document.getElementById("requestWhat");
  const what = box.value.trim();
  if (!friend) return;
  if (!what) return requestSays("Say what you'd like them to draw.");
  const ask = document.getElementById("requestAsk");
  ask.disabled = true;
  try {
    await Server.askForDrawing(friend, what);
  } catch (problem) {
    ask.disabled = false;
    requestSays(friendlyError(problem));
    return;
  }
  ask.disabled = false;
  box.value = "";
  await loadRequests();
  showRequests();
  requestSays("Asked! " + nameOf(friend) + " will see it on their Home page.");
}

async function drawRequest(r) {
  const picture = await drawInWindow({
    title: nameOf(r.asker) + " asked: “" + r.prompt + "”",
    icon: "hand-heart",
    words: "Draw it, then send it to " + nameOf(r.asker) + ".",
    send: "Send to " + nameOf(r.asker),
  });
  if (!picture) return;
  try {
    await Server.answerRequest(r.id, picture);
  } catch (problem) {
    requestSays(friendlyError(problem));
    return;
  }
  await loadRequests();
  showRequests();
  requestSays("Sent to " + nameOf(r.asker) + "!");
}

// Keep it: a new drawing of yours with their picture on it
async function keepRequest(r) {
  const picture = new Image();
  try {
    picture.src = r.picture;
    await picture.decode();
  } catch (problem) {
    requestSays("Sunrise couldn't open that picture.");
    return;
  }
  document.getElementById("requestDialog").close();
  await startFromTemplate({ title: ("From " + nameOf(r.artist) + ": " + r.prompt).slice(0, 60), picture, parts: [] }); // (templates.js)
}

async function removeRequest(r) {
  try {
    await Server.removeRequest(r.id);
  } catch (problem) {
    requestSays(friendlyError(problem));
    return;
  }
  await loadRequests();
  showRequests();
}
