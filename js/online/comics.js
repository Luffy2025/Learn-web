// Comics with friends (update 21)
//
// Start one: a title ("Space cats"), 3 to 6 panels, and 1 to 5 friends.
// You draw the first panel, then each friend draws the next one in turn
// (they see the panel before theirs, to carry on the story). When every
// panel is drawn, everyone in it sees the finished comic. Kept 30 days.
//
// Home page: the "Comics with friends" card. It opens the Comics window.

let comicList = []; // my_comics(): [{ id, creator, title, panels, drawn, people, turn, turn_artist }]
let comicOpen = null;

function myComicTurns() {
  return comicList.filter((c) => c.turn !== null && c.turn_artist === currentUser.id);
}

// The card on the Home page (fun.js showFunBar)
function comicCard() {
  const card = document.createElement("button");
  card.className = "funCard weeklyCard comicCard";
  card.id = "comicButton";
  const icon = document.createElement("span");
  icon.className = "bigEmoji weeklyIcon comicIcon";
  icon.appendChild(iconElement("frame"));
  const words = document.createElement("div");
  const label = document.createElement("small");
  label.textContent = "COMICS WITH FRIENDS";
  const what = document.createElement("b");
  const turns = myComicTurns().length;
  what.textContent = turns ? (turns === 1 ? "Your turn in 1 comic!" : "Your turn in " + turns + " comics!") : "Make a comic";
  const more = document.createElement("small");
  more.textContent = turns ? "Draw the next panel" : "Everyone draws a panel, in turn";
  words.append(label, what, more);
  card.append(icon, words);
  if (turns) card.classList.add("yourTurn");
  card.addEventListener("click", () => openComics());
  return card;
}

async function loadComics() {
  if (!currentUser || !Server.myComics) return;
  try {
    comicList = await Server.myComics();
  } catch (problem) {
    comicList = []; // (no update 21 on the server yet)
    return;
  }
  await learnPeople([...new Set(comicList.flatMap((c) => c.people || []))]).catch(function () {});
  const card = document.getElementById("comicButton");
  if (card) card.replaceWith(comicCard());
}

function comicDialog() {
  let dialog = document.getElementById("comicDialog");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "comicDialog";
  dialog.setAttribute("aria-labelledby", "comicTitle");
  dialog.innerHTML =
    '<div class="weeklyTop"><div><small>COMICS WITH FRIENDS</small><h3 id="comicTitle"></h3><p id="comicWhen"></p></div>' +
    '<button type="button" class="weeklyClose comicClose" title="Close" aria-label="Close"></button></div>' +
    '<p id="comicNote" role="status"></p>' +
    '<div id="comicBody"></div>';
  setIconLabel(dialog.querySelector(".comicClose"), "x");
  dialog.querySelector(".comicClose").addEventListener("click", () => dialog.close());
  document.body.appendChild(dialog);
  return dialog;
}
function comicSays(words) {
  const note = document.getElementById("comicNote");
  if (note) note.textContent = words || "";
}
function comicProgress(c) {
  if (c.turn === null) return "Finished!";
  const whose = c.turn_artist === currentUser.id ? "Your turn!" : nameOf(c.turn_artist) + "'s turn";
  return "Panel " + (c.turn + 1) + " of " + Number(c.panels) + " · " + whose;
}

// The list
async function openComics() {
  const dialog = comicDialog();
  comicOpen = null;
  if (!dialog.open) dialog.showModal();
  setIconLabel(dialog.querySelector("#comicTitle"), "frame", "Your comics");
  dialog.querySelector("#comicWhen").textContent = "Each of you draws a panel, in turn. Then you all see the whole comic.";
  const body = dialog.querySelector("#comicBody");
  body.textContent = "";
  comicSays("Loading…");
  await loadComics();
  if (comicOpen !== null || !dialog.open) return;
  comicSays("");
  const start = document.createElement("button");
  start.type = "button";
  start.id = "comicStart";
  start.className = "weeklyGo";
  setIconLabel(start, "plus", "Start a comic");
  start.addEventListener("click", openStartComic);
  body.appendChild(start);
  const list = document.createElement("div");
  list.className = "contestList";
  for (const c of comicList) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "contestRow comicRow" + (c.turn_artist === currentUser.id ? " yourTurn" : "");
    const faces = document.createElement("span");
    faces.className = "contestFaces";
    for (const id of (c.people || []).slice(0, 4)) faces.appendChild(avatarElement(id, 28));
    const words = document.createElement("span");
    words.className = "contestRowWords";
    const name = document.createElement("b");
    name.textContent = c.title;
    const more = document.createElement("small");
    more.textContent = comicProgress(c);
    words.append(name, more);
    row.append(faces, words, iconElement("chevron-right"));
    row.addEventListener("click", () => openComic(c.id));
    list.appendChild(row);
  }
  if (!comicList.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "No comics yet. Start one with your friends!";
    list.appendChild(none);
  }
  body.appendChild(list);
}

// Start one
const comicIdeas = ["Space cats", "The day the dog could talk", "Super snail saves the day", "Lost in the jungle", "The robot who wanted a friend", "A very strange holiday"];
function openStartComic() {
  const dialog = comicDialog();
  comicOpen = "new";
  setIconLabel(dialog.querySelector("#comicTitle"), "plus", "Start a comic");
  dialog.querySelector("#comicWhen").textContent = "You draw the first panel. Then each friend draws the next one, in turn.";
  comicSays("");
  const body = dialog.querySelector("#comicBody");
  body.textContent = "";
  const form = document.createElement("form");
  form.id = "comicForm";
  form.noValidate = true;
  const titleLabel = document.createElement("label");
  titleLabel.className = "pollLabel";
  titleLabel.htmlFor = "comicName";
  titleLabel.textContent = "What's it called?";
  const titleRow = document.createElement("div");
  titleRow.className = "contestThemeRow";
  const title = document.createElement("input");
  title.id = "comicName";
  title.className = "loginInput";
  title.maxLength = 60;
  title.autocomplete = "off";
  title.placeholder = "Space cats";
  const idea = document.createElement("button");
  idea.type = "button";
  idea.id = "comicIdea";
  setIconLabel(idea, "sparkles", "Give me an idea");
  idea.addEventListener("click", function () {
    const others = comicIdeas.filter((t) => t !== title.value);
    title.value = others[Math.floor(Math.random() * others.length)];
  });
  titleRow.append(title, idea);
  const panelsLabel = document.createElement("div");
  panelsLabel.className = "pollLabel";
  panelsLabel.textContent = "How many panels";
  const panels = document.createElement("div");
  panels.className = "choiceRow contestDays comicPanels";
  for (const n of [3, 4, 5, 6]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.panels = n;
    b.textContent = String(n);
    b.addEventListener("click", function () {
      for (const x of panels.children) x.classList.toggle("on", x === b);
    });
    panels.appendChild(b);
  }
  panels.children[1].click(); // (4 to start with)
  const whoLabel = document.createElement("div");
  whoLabel.className = "pollLabel";
  whoLabel.textContent = "Who's drawing with you (up to 5 friends)";
  const who = document.createElement("div");
  who.className = "contestFriends";
  const mine = friends.filter((f) => f.state === "friends");
  for (const f of mine) {
    const label = document.createElement("label");
    label.className = "contestFriend";
    const box = document.createElement("input");
    box.type = "checkbox";
    box.value = f.id;
    label.append(box, avatarElement(f.id, 28), document.createTextNode(" " + nameOf(f.id)));
    who.appendChild(label);
  }
  if (!mine.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "Add some friends first (in Chat → Friends).";
    who.appendChild(none);
  }
  const buttons = document.createElement("div");
  buttons.className = "askButtons";
  const back = document.createElement("button");
  back.type = "button";
  back.textContent = "Back";
  back.addEventListener("click", openComics);
  const go = document.createElement("button");
  go.type = "submit";
  go.id = "comicGo";
  go.className = "weeklyGo";
  setIconLabel(go, "play", "Start it");
  buttons.append(back, go);
  form.append(titleLabel, titleRow, panelsLabel, panels, whoLabel, who, buttons);
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const name = title.value.trim();
    const picked = [...who.querySelectorAll("input:checked")].map((b) => b.value);
    if (!name) return comicSays("Give it a title first (or press Give me an idea).");
    if (!picked.length) return comicSays("Pick at least one friend.");
    if (picked.length > 5) return comicSays("Up to 5 friends.");
    go.disabled = true;
    comicSays("Starting…");
    let id;
    try {
      id = await Server.startComic(name, Number(panels.querySelector(".on").dataset.panels), picked);
    } catch (problem) {
      go.disabled = false;
      comicSays(friendlyError(problem));
      return;
    }
    await loadComics();
    await openComic(id);
    comicSays("Started! Draw the first panel.");
  });
  body.appendChild(form);
  if (!touchScreen) title.focus();
}

// One comic: its panels
async function openComic(id) {
  const dialog = comicDialog();
  if (!dialog.open) dialog.showModal();
  comicOpen = id;
  const comic = comicList.find((c) => c.id === id);
  const body = dialog.querySelector("#comicBody");
  body.textContent = "";
  if (!comic) {
    comicSays("That comic has gone.");
    return;
  }
  setIconLabel(dialog.querySelector("#comicTitle"), "frame", comic.title);
  dialog.querySelector("#comicWhen").textContent =
    (comic.creator === currentUser.id ? "You started it" : nameOf(comic.creator) + " started it") + " · " + comicProgress(comic);
  comicSays("Loading…");
  let strip;
  try {
    strip = await Server.comicStrip(id);
  } catch (problem) {
    comicSays(friendlyError(problem));
    return;
  }
  if (comicOpen !== id) return;
  comicSays("");
  const top = document.createElement("div");
  top.className = "weeklyEnter";
  const back = document.createElement("button");
  back.type = "button";
  setIconLabel(back, "arrow-left", "All comics");
  back.addEventListener("click", openComics);
  top.appendChild(back);
  const myTurn = comic.turn !== null && comic.turn_artist === currentUser.id;
  if (myTurn) {
    const draw = document.createElement("button");
    draw.type = "button";
    draw.id = "comicDraw";
    draw.className = "weeklyGo";
    setIconLabel(draw, "pencil", "Draw panel " + (comic.turn + 1));
    draw.addEventListener("click", () => drawComicTurn(comic, strip));
    top.appendChild(draw);
  }
  if (comic.creator === currentUser.id) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.id = "comicDelete";
    setIconLabel(remove, "trash-2", "Delete it");
    remove.addEventListener("click", () => deleteComic(comic));
    top.appendChild(remove);
  }
  body.appendChild(top);
  // The panels: drawn ones, and empty ones saying whose they are
  const grid = document.createElement("div");
  grid.className = "comicStrip";
  grid.id = "comicStrip";
  for (const panel of strip) {
    const box = document.createElement("figure");
    box.className = "comicPanel" + (panel.picture ? "" : " empty") + (panel.n === comic.turn ? " next" : "");
    if (panel.picture) {
      const img = document.createElement("img");
      img.src = panel.picture;
      img.alt = "Panel " + (panel.n + 1) + ", by " + (panel.artist === currentUser.id ? "you" : nameOf(panel.artist));
      box.appendChild(img);
    } else {
      const wait = document.createElement("span");
      wait.className = "comicWaiting";
      wait.textContent = panel.n === comic.turn ? (panel.artist === currentUser.id ? "Your turn!" : "Waiting for " + nameOf(panel.artist)) : "To come";
      box.appendChild(wait);
    }
    const caption = document.createElement("figcaption");
    caption.textContent = panel.n + 1 + " · " + (panel.artist === currentUser.id ? "You" : nameOf(panel.artist));
    box.appendChild(caption);
    grid.appendChild(box);
  }
  body.appendChild(grid);
}

async function drawComicTurn(comic, strip) {
  const before = strip.filter((p) => p.picture && p.n < comic.turn).pop();
  const picture = await drawInWindow({
    title: comic.title + ": panel " + (comic.turn + 1) + " of " + Number(comic.panels),
    icon: "frame",
    words: comic.turn === 0 ? "Start the story! The next person carries it on from your panel." : "Carry on the story from the panel before yours.",
    before: before ? before.picture : null,
    beforeWords: "The panel before yours:",
    send: "Send my panel",
  });
  if (!picture) return;
  try {
    await Server.drawComicPanel(comic.id, comic.turn, picture);
  } catch (problem) {
    await openComic(comic.id);
    comicSays(friendlyError(problem));
    return;
  }
  await loadComics();
  await openComic(comic.id);
  const now = comicList.find((c) => c.id === comic.id);
  comicSays(now && now.turn === null ? "Finished! Here's the whole comic." : "Sent! " + (now ? nameOf(now.turn_artist) + " draws the next panel." : ""));
}

async function deleteComic(comic) {
  const sure = await askYesNo("Delete “" + comic.title + "”?", { words: "It goes for everyone in it, with all its panels.", yes: "Delete it", no: "Keep it", danger: true });
  if (!sure) return;
  try {
    await Server.deleteComic(comic.id);
  } catch (problem) {
    comicSays(friendlyError(problem));
    return;
  }
  await openComics();
  comicSays("Deleted.");
}
