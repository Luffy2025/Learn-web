// Contests with friends (update 20)
//
// Start one: pick a theme ("Dragons"), how long it lasts (1, 2 or 3 days)
// and some of your friends. Everyone in it posts one drawing for the theme
// and votes for their favourite (not their own). When it ends, the
// drawing with the most votes wins, and its artist gets the "Contest
// winner" badge. Only the people in a contest see it. Contests are kept
// for 7 days after they end.
//
// Home page: the "Contests with friends" card (next to the weekly
// challenge). It opens the Contests window: your contests, one contest's
// drawings, and Start a contest.

let contestList = []; // my_contests(): [{ id, creator, prompt, ends_at, people, entries, entered, winners }]
let contestOpen = null; // the contest showing in the window (or null: the list)

// The card on the Home page (fun.js showFunBar)
function contestCard() {
  const card = document.createElement("button");
  card.className = "funCard weeklyCard contestCard";
  card.id = "contestButton";
  const icon = document.createElement("span");
  icon.className = "bigEmoji weeklyIcon contestIcon";
  icon.appendChild(iconElement("medal"));
  const words = document.createElement("div");
  const label = document.createElement("small");
  label.textContent = "CONTESTS WITH FRIENDS";
  const what = document.createElement("b");
  const going = contestList.filter((c) => new Date(c.ends_at) > new Date());
  what.textContent = going.length ? (going.length === 1 ? "1 contest going" : going.length + " contests going") : "Start a contest";
  const more = document.createElement("small");
  more.textContent = going.length ? "Draw, then vote for your favourite" : "Pick a theme and some friends";
  words.append(label, what, more);
  card.append(icon, words);
  card.addEventListener("click", () => openContests());
  return card;
}

// Load your contests (after logging in, and when the window opens)
async function loadContests() {
  if (!currentUser || !Server.myContests) return;
  try {
    contestList = await Server.myContests();
  } catch (problem) {
    contestList = []; // (no update 20 on the server yet)
    return;
  }
  await learnPeople([...new Set(contestList.flatMap((c) => c.people || []))]).catch(function () {});
  // You won one: a badge!
  if (contestList.some((c) => new Date(c.ends_at) <= new Date() && (c.winners || []).includes(currentUser.id))) earnBadge("contest-winner");
  const card = document.getElementById("contestButton");
  if (card) card.replaceWith(contestCard());
}

// "2 days left", "5 hours left", "Ended"
function contestTimeWords(contest) {
  const left = new Date(contest.ends_at) - Date.now();
  if (left <= 0) return "Ended";
  const hours = Math.ceil(left / 3600000);
  if (hours < 24) return hours === 1 ? "Less than an hour left" : hours + " hours left";
  const days = Math.ceil(hours / 24);
  return days === 1 ? "1 day left" : days + " days left";
}

// ----- The Contests window -----
function contestDialog() {
  let dialog = document.getElementById("contestDialog");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "contestDialog";
  dialog.setAttribute("aria-labelledby", "contestTitle");
  dialog.innerHTML =
    '<div class="weeklyTop"><div><small>CONTESTS WITH FRIENDS</small><h3 id="contestTitle"></h3><p id="contestWhen"></p></div>' +
    '<button type="button" class="weeklyClose contestClose" title="Close" aria-label="Close"></button></div>' +
    '<p id="contestNote" role="status"></p>' +
    '<div id="contestBody"></div>';
  setIconLabel(dialog.querySelector(".contestClose"), "x");
  dialog.querySelector(".contestClose").addEventListener("click", () => dialog.close());
  document.body.appendChild(dialog);
  return dialog;
}
function contestSays(words) {
  const note = document.getElementById("contestNote");
  if (note) note.textContent = words || "";
}

// The list: your contests, newest first, and Start a contest
async function openContests() {
  const dialog = contestDialog();
  contestOpen = null;
  if (!dialog.open) dialog.showModal();
  setIconLabel(dialog.querySelector("#contestTitle"), "medal", "Your contests");
  dialog.querySelector("#contestWhen").textContent = "Pick a theme and some friends. Everyone draws it, then votes for their favourite.";
  const body = dialog.querySelector("#contestBody");
  body.textContent = "";
  contestSays("Loading…");
  await loadContests();
  if (contestOpen !== null || !dialog.open) return;
  contestSays("");
  const start = document.createElement("button");
  start.type = "button";
  start.id = "contestStart";
  start.className = "weeklyGo";
  setIconLabel(start, "plus", "Start a contest");
  start.addEventListener("click", openStartContest);
  body.appendChild(start);
  const list = document.createElement("div");
  list.className = "contestList";
  for (const c of contestList) {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "contestRow";
    const ended = new Date(c.ends_at) <= new Date();
    const faces = document.createElement("span");
    faces.className = "contestFaces";
    for (const id of (c.people || []).slice(0, 4)) faces.appendChild(avatarElement(id, 28));
    const words = document.createElement("span");
    words.className = "contestRowWords";
    const theme = document.createElement("b");
    theme.textContent = c.prompt;
    const more = document.createElement("small");
    const winners = c.winners || [];
    more.textContent =
      (c.creator === currentUser.id ? "You started it" : nameOf(c.creator) + " started it") +
      " · " +
      (ended
        ? winners.length
          ? (winners.includes(currentUser.id) ? "You won!" : winners.map(nameOf).join(" & ") + " won")
          : "Ended"
        : contestTimeWords(c)) +
      " · " + (Number(c.entries) === 1 ? "1 drawing" : Number(c.entries) + " drawings") +
      (c.entered ? " (yours too)" : "");
    words.append(theme, more);
    row.append(faces, words, iconElement("chevron-right"));
    row.addEventListener("click", () => openContest(c.id));
    list.appendChild(row);
  }
  if (!contestList.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "No contests yet. Start one with your friends!";
    list.appendChild(none);
  }
  body.appendChild(list);
}

// ----- Start a contest -----
const contestThemeIdeas = ["Dragons", "My dream house", "A funny animal", "Under the sea", "Robots", "A monster's birthday", "Space", "Food with faces", "A magic forest", "My superpower"];
function openStartContest() {
  const dialog = contestDialog();
  contestOpen = "new";
  setIconLabel(dialog.querySelector("#contestTitle"), "plus", "Start a contest");
  dialog.querySelector("#contestWhen").textContent = "Everyone you pick draws the theme. You can all vote until it ends.";
  contestSays("");
  const body = dialog.querySelector("#contestBody");
  body.textContent = "";
  const form = document.createElement("form");
  form.id = "contestForm";
  form.noValidate = true;
  // The theme (or an idea)
  const themeLabel = document.createElement("label");
  themeLabel.className = "pollLabel";
  themeLabel.htmlFor = "contestTheme";
  themeLabel.textContent = "The theme";
  const themeRow = document.createElement("div");
  themeRow.className = "contestThemeRow";
  const theme = document.createElement("input");
  theme.id = "contestTheme";
  theme.className = "loginInput";
  theme.maxLength = 60;
  theme.autocomplete = "off";
  theme.placeholder = "Dragons";
  const idea = document.createElement("button");
  idea.type = "button";
  idea.id = "contestIdea";
  setIconLabel(idea, "sparkles", "Give me an idea");
  idea.addEventListener("click", function () {
    const others = contestThemeIdeas.filter((t) => t !== theme.value);
    theme.value = others[Math.floor(Math.random() * others.length)];
  });
  themeRow.append(theme, idea);
  // How long
  const daysLabel = document.createElement("div");
  daysLabel.className = "pollLabel";
  daysLabel.textContent = "How long";
  const days = document.createElement("div");
  days.className = "choiceRow contestDays";
  days.setAttribute("role", "radiogroup");
  for (const n of [1, 2, 3]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.days = n;
    b.textContent = n === 1 ? "1 day" : n + " days";
    b.setAttribute("role", "radio");
    b.addEventListener("click", function () {
      for (const x of days.children) {
        x.classList.toggle("on", x === b);
        x.setAttribute("aria-checked", String(x === b));
      }
    });
    days.appendChild(b);
  }
  days.children[1].click(); // (2 days to start with)
  // Which friends
  const whoLabel = document.createElement("div");
  whoLabel.className = "pollLabel";
  whoLabel.textContent = "Who's in it (up to 10 friends)";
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
  back.addEventListener("click", openContests);
  const go = document.createElement("button");
  go.type = "submit";
  go.id = "contestGo";
  go.className = "weeklyGo";
  setIconLabel(go, "play", "Start it");
  buttons.append(back, go);
  form.append(themeLabel, themeRow, daysLabel, days, whoLabel, who, buttons);
  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const words = theme.value.trim();
    const picked = [...who.querySelectorAll("input:checked")].map((b) => b.value);
    if (!words) return contestSays("Type a theme first (or press Give me an idea).");
    if (!picked.length) return contestSays("Pick at least one friend.");
    if (picked.length > 10) return contestSays("Up to 10 friends.");
    const length = Number(days.querySelector(".on").dataset.days);
    go.disabled = true;
    contestSays("Starting…");
    let id;
    try {
      id = await Server.startContest(words, length, picked);
    } catch (problem) {
      go.disabled = false;
      contestSays(friendlyError(problem));
      return;
    }
    await loadContests();
    await openContest(id);
    contestSays("Started! Your friends will see it on their Home page.");
  });
  body.appendChild(form);
  if (!touchScreen) theme.focus();
}

// ----- One contest: its drawings, and your entry -----
async function openContest(id) {
  const dialog = contestDialog();
  if (!dialog.open) dialog.showModal();
  contestOpen = id;
  const contest = contestList.find((c) => c.id === id);
  const body = dialog.querySelector("#contestBody");
  body.textContent = "";
  if (!contest) {
    contestSays("That contest has gone.");
    return;
  }
  const ended = new Date(contest.ends_at) <= new Date();
  setIconLabel(dialog.querySelector("#contestTitle"), "medal", contest.prompt);
  dialog.querySelector("#contestWhen").textContent =
    (contest.creator === currentUser.id ? "You started it" : nameOf(contest.creator) + " started it") +
    " · " + contestTimeWords(contest) + " · With " +
    (contest.people || []).filter((p) => p !== currentUser.id).map(nameOf).join(", ");
  contestSays("Loading…");
  let entries;
  try {
    entries = await Server.contestBoard(id);
  } catch (problem) {
    contestSays(friendlyError(problem));
    return;
  }
  if (contestOpen !== id) return;
  await learnPeople(entries.map((e) => e.author)).catch(function () {});
  contestSays("");
  // Back to the list, and your entry
  const top = document.createElement("div");
  top.className = "weeklyEnter";
  const back = document.createElement("button");
  back.type = "button";
  setIconLabel(back, "arrow-left", "All contests");
  back.addEventListener("click", openContests);
  top.appendChild(back);
  const myEntry = entries.find((e) => e.mine);
  if (!ended) {
    const words = document.createElement("p");
    words.textContent = myEntry ? "You posted “" + (myEntry.title || "your drawing") + "”. You can post a different one until it ends." : "Draw the theme, then post it here.";
    const post = document.createElement("button");
    post.type = "button";
    post.id = "contestPost";
    post.className = "weeklyGo";
    setIconLabel(post, "send", myEntry ? "Post a different one" : "Post a drawing");
    post.addEventListener("click", () => pickContestDrawing(contest));
    const draw = document.createElement("button");
    draw.type = "button";
    draw.id = "contestDraw";
    setIconLabel(draw, "pencil", "Start a drawing for it");
    draw.addEventListener("click", () => startContestDrawing(contest));
    top.append(words, draw, post);
  } else {
    const words = document.createElement("p");
    words.textContent = (contest.winners || []).length ? "It's ended. The drawing with the most votes won!" : "It's ended.";
    top.appendChild(words);
  }
  if (contest.creator === currentUser.id) {
    const remove = document.createElement("button");
    remove.type = "button";
    remove.id = "contestDelete";
    setIconLabel(remove, "trash-2", "Delete it");
    remove.addEventListener("click", () => deleteContest(contest));
    top.appendChild(remove);
  }
  body.appendChild(top);
  // The drawings (most votes first, once it's ended)
  const list = document.createElement("div");
  list.id = "contestEntries";
  if (ended) entries.sort((a, b) => Number(b.votes) - Number(a.votes));
  const winners = contest.winners || [];
  for (const entry of entries) {
    const card = document.createElement("div");
    card.className = "weeklyEntry contestEntry" + (entry.mine ? " mine" : "");
    const winner = ended && winners.includes(entry.author);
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
    if (!ended && !entry.mine) {
      const vote = document.createElement("button");
      vote.type = "button";
      vote.className = "weeklyVote contestVote" + (entry.my_vote ? " on" : "");
      setIconLabel(vote, "heart", entry.my_vote ? "Your favourite" : "Vote");
      vote.title = entry.my_vote ? "Press again to take your vote back" : "Your favourite (one vote each)";
      vote.addEventListener("click", async function () {
        vote.disabled = true;
        try {
          await Server.voteContest(id, entry.my_vote ? null : entry.id);
        } catch (problem) {
          contestSays(friendlyError(problem));
          vote.disabled = false;
          return;
        }
        openContest(id);
      });
      foot.appendChild(vote);
    }
    card.append(img, who, title, foot);
    list.appendChild(card);
  }
  if (!entries.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = ended ? "Nobody posted a drawing." : "No drawings yet. Be the first!";
    list.appendChild(none);
  }
  body.appendChild(list);
}

// Post one of your drawings (pick it, like posting to the feed)
function pickContestDrawing(contest) {
  const dialog = contestDialog();
  const body = dialog.querySelector("#contestBody");
  body.textContent = "";
  contestSays("Pick one of your drawings:");
  const back = document.createElement("button");
  back.type = "button";
  setIconLabel(back, "arrow-left", "Back");
  back.addEventListener("click", () => openContest(contest.id));
  const grid = document.createElement("div");
  grid.className = "profileArtChoices";
  grid.id = "contestPick";
  const mine = allDrawings.filter((d) => d.owner === currentUser.id && d.picture);
  for (const d of mine) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "profileArtChoice";
    const picture = document.createElement("img");
    picture.src = d.picture;
    picture.alt = "";
    const name = document.createElement("span");
    name.textContent = d.title || "Untitled";
    choice.append(picture, name);
    choice.addEventListener("click", async function () {
      for (const b of grid.querySelectorAll("button")) b.disabled = true;
      contestSays("Posting…");
      try {
        await Server.enterContest(contest.id, String(d.title || "").slice(0, 60), await smallPostPicture(d.picture));
      } catch (problem) {
        contestSays(friendlyError(problem));
        for (const b of grid.querySelectorAll("button")) b.disabled = false;
        return;
      }
      await loadContests();
      await openContest(contest.id);
      contestSays("Posted! Everyone in the contest can see it and vote.");
    });
    grid.appendChild(choice);
  }
  if (!mine.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "No drawings of your own yet. Press Start a drawing for it!";
    grid.appendChild(none);
  }
  body.append(back, grid);
}
// A small copy of a drawing's picture (small enough for a contest: 80 kB)
async function smallPostPicture(address) {
  const bitmap = await createImageBitmap(await (await fetch(address)).blob());
  for (const [width, quality] of [[480, 0.75], [400, 0.6], [320, 0.5], [240, 0.5]]) {
    const scale = Math.min(1, width / Math.max(bitmap.width, bitmap.height));
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(bitmap.width * scale));
    small.height = Math.max(1, Math.round(bitmap.height * scale));
    const p = small.getContext("2d");
    p.fillStyle = "white"; // (see-through drawings on white)
    p.fillRect(0, 0, small.width, small.height);
    p.drawImage(bitmap, 0, 0, small.width, small.height);
    let data = small.toDataURL("image/webp", quality);
    if (!data.startsWith("data:image/webp")) data = small.toDataURL("image/jpeg", quality);
    if (data.length <= 78000) return data;
  }
  throw new Error("Sorry, that drawing is too detailed to post.");
}

// A new drawing called after the theme (post it from here when it's done)
async function startContestDrawing(contest) {
  const dialog = document.getElementById("contestDialog");
  if (dialog) dialog.close();
  const before = currentDrawing;
  await startFromTemplate(templates[0], null);
  if (!currentDrawing || currentDrawing === before) return; // (too many drawings: the Home page says so)
  currentDrawing.title = ("Contest: " + contest.prompt).slice(0, 60);
  document.getElementById("drawingTitle").value = currentDrawing.title;
  scheduleAutosave();
}

async function deleteContest(contest) {
  const sure = await askYesNo("Delete “" + contest.prompt + "”?", {
    words: "It goes for everyone in it, with its drawings and votes. (Your drawings stay in My drawings.)",
    yes: "Delete it",
    no: "Keep it",
    danger: true,
  });
  if (!sure) return;
  try {
    await Server.deleteContest(contest.id);
  } catch (problem) {
    contestSays(friendlyError(problem));
    return;
  }
  await openContests();
  contestSays("Deleted.");
}
