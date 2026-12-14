// Drawing stories (update 25), like Instagram's
//
// Post one of your drawings as a story: your friends see it for 24 hours.
// At the top of the Home page, a row of circles: yours first (+ to add
// one), then each friend with a story (a coloured ring if there's one you
// haven't seen). Tap one to watch: each drawing shows for 6 seconds
// (tap the right side for the next, the left for the one before). Reply
// or react: it goes to your chat with them. On yours: who saw it, Delete.

let storyList = []; // friend_stories(): [{ id, author, picture, created_at, seen }]
let storyShowing = null; // { authors: [ids], a: which author, i: which story, timer }
const storyTime = 6000;

async function loadStories() {
  if (!currentUser || !Server.friendStories) return;
  try {
    storyList = await Server.friendStories();
  } catch (problem) {
    storyList = []; // (no update 25 yet)
    const row = document.getElementById("storyRow");
    if (row) row.hidden = true;
    return;
  }
  await learnPeople([...new Set(storyList.map((s) => s.author))]).catch(function () {});
  showStoryRow();
}
function storiesOf(id) {
  return storyList.filter((s) => s.author === id);
}
// Friends with stories: unseen ones first, then the newest
function storyAuthors() {
  const others = [...new Set(storyList.map((s) => s.author))].filter((id) => id !== currentUser.id);
  const unseen = (id) => storiesOf(id).some((s) => !s.seen);
  const newest = (id) => Math.max(...storiesOf(id).map((s) => Date.parse(s.created_at)));
  return others.sort((a, b) => Number(unseen(b)) - Number(unseen(a)) || newest(b) - newest(a));
}

// ----- The row of circles on the Home page -----
function showStoryRow() {
  let row = document.getElementById("storyRow");
  const home = document.getElementById("homeMain") || document.getElementById("homePage");
  if (!home) return;
  if (!row) {
    row = document.createElement("div");
    row.id = "storyRow";
    row.setAttribute("aria-label", "Stories");
    const bar = document.getElementById("seasonBanner") || document.getElementById("funBar");
    bar.parentElement.insertBefore(row, bar);
  }
  row.hidden = false;
  row.textContent = "";
  const mine = storiesOf(currentUser.id);
  row.appendChild(storyCircle(currentUser.id, mine.length ? "Your story" : "Add a story", mine.length > 0, false, true));
  for (const id of storyAuthors()) row.appendChild(storyCircle(id, nameOf(id), true, storiesOf(id).some((s) => !s.seen), false));
}
function storyCircle(id, words, has, unseen, mine) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "storyCircle" + (unseen ? " unseen" : "") + (has ? " has" : "");
  b.dataset.author = id;
  b.title = mine ? (has ? "See your story (or add another)" : "Post one of your drawings as a story (for 24 hours)") : words + "'s story";
  const ring = document.createElement("span");
  ring.className = "storyRing";
  ring.appendChild(avatarElement(id, 56));
  if (mine) {
    const plus = document.createElement("span");
    plus.className = "storyPlus";
    plus.appendChild(iconElement("plus"));
    plus.title = "Add a story";
    plus.addEventListener("click", function (event) {
      event.stopPropagation();
      pickStoryDrawing();
    });
    ring.appendChild(plus);
  }
  const name = document.createElement("small");
  name.textContent = words;
  b.append(ring, name);
  b.addEventListener("click", () => (has ? openStories(id) : pickStoryDrawing()));
  return b;
}

// ----- Post a story: pick one of your drawings -----
function pickStoryDrawing() {
  let dialog = document.getElementById("storyPickDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "storyPickDialog";
    dialog.setAttribute("aria-labelledby", "storyPickTitle");
    dialog.innerHTML =
      '<h3 id="storyPickTitle"></h3><p class="binWords">Your friends see it for 24 hours, at the top of their Home page.</p>' +
      '<div id="storyPickList" class="profileArtChoices"></div><p id="storyPickNote" class="profileMessage" role="status"></p>' +
      '<div class="binButtons"><button type="button" id="storyPickClose">Cancel</button></div>';
    setIconLabel(dialog.querySelector("#storyPickTitle"), "circle-dot", "Add to your story");
    dialog.querySelector("#storyPickClose").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector("#storyPickList");
  list.textContent = "";
  dialog.querySelector("#storyPickNote").textContent = "";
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
    choice.addEventListener("click", () => postStory(d));
    list.appendChild(choice);
  }
  if (!mine.length) list.textContent = "No drawings of your own yet. Draw something, then come back!";
  if (!dialog.open) dialog.showModal();
}
async function postStory(drawing) {
  const dialog = document.getElementById("storyPickDialog");
  const note = dialog.querySelector("#storyPickNote");
  note.textContent = "Posting…";
  try {
    await Server.postStory(await profileArtPicture(drawing.picture)); // (profile.js: a small copy)
  } catch (problem) {
    note.textContent = /row-level|policy/.test(String(problem && problem.message)) ? "You can post up to 10 stories a day." : friendlyError(problem);
    return;
  }
  dialog.close();
  await loadStories();
  document.getElementById("homeMessage").textContent = "Added to your story! Your friends can see it for 24 hours.";
}

// ----- Watching stories -----
function storyDialog() {
  let dialog = document.getElementById("storyDialog");
  if (dialog) return dialog;
  dialog = document.createElement("dialog");
  dialog.id = "storyDialog";
  dialog.setAttribute("aria-label", "Stories");
  dialog.innerHTML =
    '<div class="storyBars" id="storyBars"></div>' +
    '<div class="storyTop"><span id="storyFace"></span><b id="storyName"></b><small id="storyWhen"></small><button type="button" id="storyClose" class="roundButton" title="Close" aria-label="Close"></button></div>' +
    '<div class="storyStage"><img id="storyPicture" alt="" /><button type="button" class="storyBack" aria-label="The one before"></button><button type="button" class="storyNext" aria-label="The next one"></button></div>' +
    '<div class="storyFoot" id="storyFoot"></div>';
  dialog.querySelector("#storyClose").appendChild(iconElement("x"));
  dialog.querySelector("#storyClose").addEventListener("click", () => dialog.close());
  dialog.querySelector(".storyBack").addEventListener("click", () => stepStory(-1));
  dialog.querySelector(".storyNext").addEventListener("click", () => stepStory(1));
  dialog.addEventListener("close", function () {
    if (storyShowing) clearTimeout(storyShowing.timer);
    storyShowing = null;
    showStoryRow();
  });
  document.body.appendChild(dialog);
  return dialog;
}
function openStories(author) {
  const authors = author === currentUser.id ? [currentUser.id] : storyAuthors();
  const a = Math.max(0, authors.indexOf(author));
  // (start at the first one you haven't seen)
  const list = storiesOf(authors[a]);
  const i = Math.max(0, list.findIndex((s) => !s.seen));
  storyShowing = { authors, a, i, timer: null };
  const dialog = storyDialog();
  if (!dialog.open) dialog.showModal();
  showStory();
}
function showStory() {
  const sh = storyShowing;
  if (!sh) return;
  const dialog = storyDialog();
  const author = sh.authors[sh.a];
  const list = storiesOf(author);
  const story = list[sh.i];
  if (!story) return dialog.close();
  clearTimeout(sh.timer);
  const bars = dialog.querySelector("#storyBars");
  bars.textContent = "";
  list.forEach(function (s, n) {
    const bar = document.createElement("span");
    bar.className = n < sh.i ? "done" : n === sh.i ? "now" : "";
    bar.appendChild(document.createElement("i"));
    bars.appendChild(bar);
  });
  const face = dialog.querySelector("#storyFace");
  face.textContent = "";
  face.appendChild(avatarElement(author, 32));
  const name = dialog.querySelector("#storyName");
  name.textContent = author === currentUser.id ? "Your story" : nameOf(author);
  styleName(name, author); // (looks.js)
  dialog.querySelector("#storyWhen").textContent = agoWords(story.created_at);
  dialog.querySelector("#storyPicture").src = story.picture;
  dialog.querySelector("#storyPicture").alt = (author === currentUser.id ? "Your" : nameOf(author) + "'s") + " story";
  if (!story.seen && author !== currentUser.id) {
    story.seen = true;
    Server.storySeen(story.id).catch(function () {});
  }
  showStoryFoot(story, author);
  sh.timer = setTimeout(() => stepStory(1), storyTime);
}
function stepStory(by) {
  const sh = storyShowing;
  if (!sh) return;
  const list = storiesOf(sh.authors[sh.a]);
  sh.i += by;
  if (sh.i >= list.length) {
    sh.a++;
    sh.i = 0;
    if (sh.a >= sh.authors.length) return storyDialog().close();
  } else if (sh.i < 0) {
    if (sh.a === 0) sh.i = 0;
    else {
      sh.a--;
      sh.i = storiesOf(sh.authors[sh.a]).length - 1;
    }
  }
  showStory();
}
// Under it: reply or react (theirs), or who saw it and Delete (yours)
function showStoryFoot(story, author) {
  const foot = storyDialog().querySelector("#storyFoot");
  foot.textContent = "";
  if (author === currentUser.id) {
    const seen = document.createElement("button");
    seen.type = "button";
    seen.id = "storySeenBy";
    setIconLabel(seen, "eye", "Who saw it");
    seen.addEventListener("click", async function () {
      clearTimeout(storyShowing.timer);
      let viewers = [];
      try {
        viewers = await Server.storyViewers(story.id);
      } catch (problem) {
        // (fine)
      }
      await learnPeople(viewers.map((v) => v.viewer)).catch(function () {});
      seen.textContent = viewers.length ? "Seen by " + viewers.map((v) => nameOf(v.viewer)).join(", ") : "Nobody has seen it yet";
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.id = "storyDelete";
    setIconLabel(remove, "trash-2", "Delete");
    remove.addEventListener("click", async function () {
      try {
        await Server.deleteStory(story.id);
      } catch (problem) {
        return;
      }
      storyList = storyList.filter((s) => s.id !== story.id);
      if (!storiesOf(currentUser.id).length) storyDialog().close();
      else {
        storyShowing.i = Math.min(storyShowing.i, storiesOf(currentUser.id).length - 1);
        showStory();
      }
    });
    foot.append(seen, remove);
    return;
  }
  const form = document.createElement("form");
  form.className = "storyReply";
  form.noValidate = true;
  const box = document.createElement("input");
  box.id = "storyReplyInput";
  box.className = "loginInput";
  box.maxLength = 300;
  box.autocomplete = "off";
  box.placeholder = "Reply to " + nameOf(author) + "…";
  box.addEventListener("focus", () => clearTimeout(storyShowing.timer)); // (it waits while you type)
  const send = document.createElement("button");
  send.type = "submit";
  send.className = "roundButton";
  send.title = "Send";
  send.setAttribute("aria-label", "Send");
  send.appendChild(iconElement("send"));
  form.append(box, send);
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const words = box.value.trim();
    if (words) replyToStory(author, "Replied to your story: " + words);
  });
  const reactions = document.createElement("div");
  reactions.className = "storyReacts";
  for (const emoji of ["❤️", "😂", "😮", "🔥"]) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = emoji;
    b.title = "React with " + emoji;
    b.addEventListener("click", () => replyToStory(author, emoji + " Reacted to your story"));
    reactions.appendChild(b);
  }
  foot.append(reactions, form);
}
// A reply or reaction: a message in your chat with them
async function replyToStory(author, words) {
  clearTimeout(storyShowing && storyShowing.timer);
  try {
    const chatId = await Server.startDirectChat(author);
    await Server.sendMessage(chatId, words, null, null);
  } catch (problem) {
    const foot = storyDialog().querySelector("#storyFoot");
    foot.textContent = friendlyError(problem);
    return;
  }
  const foot = storyDialog().querySelector("#storyFoot");
  foot.textContent = "Sent to " + nameOf(author) + ".";
  setTimeout(() => storyShowing && stepStory(1), 1200);
}
