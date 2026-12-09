// The weekly challenge (update 14)
//
// Each week (Monday to Sunday) has a bigger theme. Post one of your
// drawings for it, and vote for your favourite of your friends' ones.
// Only you and your friends see your entry. Last week's results stay for
// a week: the one with the most votes wins (and gets the "Weekly winner"
// badge).
//
// Home page: the Weekly challenge card. Editor: Tools → Weekly challenge
// (there you can enter the drawing you're on).

const weeklyThemes = [
  "Under the sea", "Space adventure", "My dream pet", "A city in the future", "Monsters!",
  "Food with faces", "A day at the beach", "Robots", "A magical forest", "Superheroes",
  "Dinosaurs", "Winter wonderland", "A secret hideout", "Musical instruments", "Fairy tales",
  "Bugs and creepy-crawlies", "Vehicles that fly", "A party", "Castles", "Weather",
  "Inside a volcano", "Pirates", "Your favourite place", "Upside-down world", "Tiny worlds",
  "Sports", "Aliens", "Outer space food", "Haunted house", "Jungle animals",
];

// This week's Monday, as "YYYY-MM-DD" (in UTC, like the server)
function weekStart(date) {
  const d = new Date(date || Date.now());
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return monday.toISOString().slice(0, 10);
}
function lastWeekStart() {
  return weekStart(Date.now() - 7 * 86400000);
}
function weeklyTheme(week) {
  const weeks = Math.round(Date.parse(week + "T00:00:00Z") / (7 * 86400000));
  return weeklyThemes[((weeks % weeklyThemes.length) + weeklyThemes.length) % weeklyThemes.length];
}
function daysLeftThisWeek() {
  const end = Date.parse(weekStart() + "T00:00:00Z") + 7 * 86400000;
  return Math.max(1, Math.ceil((end - Date.now()) / 86400000));
}

// The card on the home page (next to today's challenge)
function weeklyCard() {
  const card = document.createElement("button");
  card.className = "funCard weeklyCard";
  card.id = "weeklyButton";
  const icon = document.createElement("span");
  icon.className = "bigEmoji weeklyIcon";
  icon.appendChild(iconElement("trophy"));
  const words = document.createElement("div");
  const label = document.createElement("small");
  label.textContent = "WEEKLY CHALLENGE";
  const theme = document.createElement("b");
  theme.textContent = weeklyTheme(weekStart());
  const more = document.createElement("small");
  const left = daysLeftThisWeek();
  more.textContent = (left === 1 ? "Last day!" : left + " days left") + " · Enter and vote";
  words.append(label, theme, more);
  card.append(icon, words);
  card.addEventListener("click", () => openWeekly("this"));
  return card;
}

// ----- The Weekly challenge window -----
let weeklyShowing = "this"; // "this" or "last" week
async function openWeekly(which) {
  weeklyShowing = which || "this";
  let dialog = document.getElementById("weeklyDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "weeklyDialog";
    dialog.innerHTML =
      '<div class="weeklyTop"><div><small>WEEKLY CHALLENGE</small><h3 id="weeklyTheme"></h3><p id="weeklyWhen"></p></div>' +
      '<button type="button" class="weeklyClose" title="Close"></button></div>' +
      '<div class="weeklyTabs" role="tablist"><button type="button" data-week="this">This week</button><button type="button" data-week="last">Last week\'s results</button></div>' +
      '<div id="weeklyMine"></div>' +
      '<p id="weeklyNote" role="status"></p>' +
      '<div id="weeklyEntries"></div>';
    setIconLabel(dialog.querySelector(".weeklyClose"), "x");
    dialog.querySelector(".weeklyClose").addEventListener("click", () => dialog.close());
    for (const tab of dialog.querySelectorAll(".weeklyTabs button"))
      tab.addEventListener("click", () => openWeekly(tab.dataset.week));
    document.body.appendChild(dialog);
  }
  if (!dialog.open) dialog.showModal();
  await showWeekly();
}

async function showWeekly() {
  const dialog = document.getElementById("weeklyDialog");
  if (!dialog) return;
  const thisWeek = weeklyShowing === "this";
  const week = thisWeek ? weekStart() : lastWeekStart();
  setIconLabel(dialog.querySelector("#weeklyTheme"), "trophy", weeklyTheme(week));
  const left = daysLeftThisWeek();
  dialog.querySelector("#weeklyWhen").textContent = thisWeek
    ? "Draw something for this theme, then post it. Vote for your favourite of your friends' drawings. " + (left === 1 ? "Ends tonight!" : left + " days left.")
    : "The results from last week. The drawing with the most votes wins!";
  for (const tab of dialog.querySelectorAll(".weeklyTabs button")) tab.classList.toggle("on", tab.dataset.week === weeklyShowing);
  const mine = dialog.querySelector("#weeklyMine");
  const list = dialog.querySelector("#weeklyEntries");
  const note = dialog.querySelector("#weeklyNote");
  note.textContent = "Loading…";
  mine.textContent = "";
  list.textContent = "";
  let entries;
  try {
    entries = await Server.challengeBoard(week);
  } catch (problem) {
    note.textContent = friendlyError(problem);
    return;
  }
  if (weeklyShowing !== (thisWeek ? "this" : "last")) return; // (switched tabs meanwhile)
  note.textContent = "";
  const myEntry = entries.find((e) => e.mine);
  // Your entry (this week): post one, change it, or take it out
  if (thisWeek) {
    const box = document.createElement("div");
    box.className = "weeklyEnter";
    const inEditor = currentScreen === "editor" && currentDrawing;
    const words = document.createElement("p");
    if (myEntry) words.textContent = 'You posted "' + (myEntry.title || "your drawing") + '". ' + (inEditor ? "Post this drawing instead?" : "");
    else words.textContent = inEditor ? "Post the drawing you're on?" : "Open the drawing you want to post, then press Tools → Weekly challenge → Post this drawing.";
    box.appendChild(words);
    if (inEditor) {
      const post = document.createElement("button");
      post.id = "weeklyPost";
      post.className = "weeklyGo";
      setIconLabel(post, "send", myEntry ? "Post this one instead" : "Post this drawing");
      post.addEventListener("click", postThisDrawing);
      box.appendChild(post);
    } else if (!myEntry) {
      const draw = document.createElement("button");
      draw.className = "weeklyGo";
      draw.id = "weeklyDraw";
      setIconLabel(draw, "pencil", "Start a drawing for it");
      draw.addEventListener("click", startWeeklyDrawing);
      box.appendChild(draw);
    }
    if (myEntry) {
      const out = document.createElement("button");
      setIconLabel(out, "trash-2", "Take it out");
      out.addEventListener("click", async function () {
        if (!(await askYesNo("Take your drawing out of this week's challenge?", { words: "Its votes go too.", yes: "Take it out", danger: true }))) return;
        try {
          await Server.takeOutEntry();
        } catch (problem) {
          note.textContent = friendlyError(problem);
          return;
        }
        showWeekly();
      });
      box.appendChild(out);
    }
    mine.appendChild(box);
  }
  // Everyone's (yours and your friends'). Last week: most votes first
  if (!thisWeek) entries.sort((a, b) => Number(b.votes) - Number(a.votes));
  const top = entries.length && Number(entries[0].votes) > 0 ? Number(entries[0].votes) : null;
  if (entries.length === 0) {
    note.textContent = thisWeek ? "No drawings yet. Be the first!" : "Nobody posted a drawing last week.";
  }
  for (const entry of entries) {
    const card = document.createElement("div");
    card.className = "weeklyEntry" + (entry.mine ? " mine" : "");
    const winner = !thisWeek && top !== null && Number(entry.votes) === top;
    if (winner) card.classList.add("winner");
    const img = document.createElement("img");
    img.src = entry.picture;
    img.alt = entry.title || "A drawing";
    img.loading = "lazy";
    const who = document.createElement("div");
    who.className = "weeklyWho";
    who.appendChild(avatarElement(entry.author, 24));
    const name = document.createElement("span");
    name.textContent = entry.mine ? "You" : nameOf(entry.author);
    who.appendChild(name);
    if (winner) {
      const crown = iconElement("crown");
      crown.classList.add("weeklyCrown");
      who.appendChild(crown);
    }
    const title = document.createElement("b");
    title.textContent = entry.title || "";
    const foot = document.createElement("div");
    foot.className = "weeklyFoot";
    const votes = document.createElement("span");
    votes.className = "weeklyVotes";
    const n = Number(entry.votes);
    setIconLabel(votes, "heart", n + (n === 1 ? " vote" : " votes"));
    foot.appendChild(votes);
    if (thisWeek && !entry.mine) {
      const vote = document.createElement("button");
      vote.className = "weeklyVote" + (entry.my_vote ? " on" : "");
      setIconLabel(vote, "heart", entry.my_vote ? "Your favourite" : "Vote");
      vote.title = entry.my_vote ? "Press again to take your vote back" : "Your favourite this week (one vote a week)";
      vote.addEventListener("click", async function () {
        vote.disabled = true;
        try {
          await Server.voteFor(entry.my_vote ? null : entry.id);
        } catch (problem) {
          note.textContent = friendlyError(problem);
          vote.disabled = false;
          return;
        }
        showWeekly();
      });
      foot.appendChild(vote);
    }
    card.append(img, who, title, foot);
    list.appendChild(card);
    // You won last week: a badge!
    if (winner && entry.mine) earnBadge("weekly-winner");
  }
}

// A small picture of the drawing you're on, small enough to post
function weeklyPicture() {
  const picture = makePicture();
  for (const [width, quality] of [[480, 0.75], [400, 0.6], [320, 0.5], [240, 0.5]]) {
    const scale = Math.min(1, width / picture.width);
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(picture.width * scale));
    small.height = Math.max(1, Math.round(picture.height * scale));
    small.getContext("2d").drawImage(picture, 0, 0, small.width, small.height);
    let data = small.toDataURL("image/webp", quality);
    if (!data.startsWith("data:image/webp")) data = small.toDataURL("image/jpeg", quality);
    if (data.length <= 78000) return data;
  }
  return null;
}
async function postThisDrawing() {
  const note = document.getElementById("weeklyNote");
  if (!currentDrawing) return;
  if (floating) finishSelection();
  const picture = weeklyPicture();
  if (!picture) {
    note.textContent = "Sorry, that drawing is too detailed to post.";
    return;
  }
  note.textContent = "Posting…";
  try {
    await Server.enterChallenge(currentDrawing.title || "My drawing", picture);
  } catch (problem) {
    note.textContent = friendlyError(problem);
    return;
  }
  await showWeekly();
  document.getElementById("weeklyNote").textContent = "Posted! Your friends can see it and vote.";
}
// From the home page: a new drawing called after the theme
async function startWeeklyDrawing() {
  const dialog = document.getElementById("weeklyDialog");
  if (dialog) dialog.close();
  const before = currentDrawing;
  await startFromTemplate(templates[0], null);
  if (!currentDrawing || currentDrawing === before) return; // (too many drawings: the home page says so)
  currentDrawing.title = ("Weekly: " + weeklyTheme(weekStart())).slice(0, 60);
  document.getElementById("drawingTitle").value = currentDrawing.title;
  scheduleAutosave();
}
