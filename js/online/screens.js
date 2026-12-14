// Screens, the home page, opening drawings and saving them to your account

// ===== Screens =====
// The log-in screen and home page cover the editor. The editor is
// always there underneath, so the canvas keeps its size.
function showScreen(name) {
  currentScreen = name;
  document.getElementById("splash").style.display = "none"; // loading is over
  document.getElementById("loginPage").style.display =
    name === "login" ? "grid" : "none"; // grid: picture and form side by side
  document.getElementById("homePage").style.display =
    name === "home" ? "flex" : "none";
  document.getElementById("chatApp").style.display =
    name === "chat" ? "flex" : "none";
  document.getElementById("gamesApp").style.display =
    name === "games" ? "flex" : "none";
  document.getElementById("makerApp").hidden = name !== "maker"; // (Maker's editor: maker.js)
  document.getElementById("worldApp").hidden = name !== "world"; // (Sunrise World: js/world/world.js)
  showNavFor(name); // the menu: Home, Chat, Games, Dashboard, Me (accounts.js)
  if (name !== "games") {
    leaveGame(); // (games stop when you go somewhere else)
    endGameFull(); // (and full screen ends: games.js)
  }
  // The chat panel: filling the Chat app, or in the editor's chat panel.
  // It's the same panel, so an open chat stays open
  const panel = document.getElementById("chatPanel");
  const place = document.getElementById(name === "chat" ? "chatAppBody" : "bottomPanel");
  if (panel.parentElement !== place) {
    place.appendChild(panel);
    if (currentUser) showChatTab(currentChatTab); // (the Chat app lays it out differently)
    showChatInfo();
    const list = document.getElementById("messageList");
    list.scrollTop = list.scrollHeight; // show the newest messages
  }
  // Back where the open chat shows: its new messages are read now
  const openOne = currentUser && openChatId && chats.find((c) => c.id === openChatId);
  if (openOne && Number(openOne.unread_count) > 0 && chatShowing(openChatId)) {
    markRead(openChatId);
    soon(refreshChats);
  }
  if (typeof maybeShowTour === "function") maybeShowTour(name); // (the welcome tour, tour.js)
}

// ===== Home page =====
// Two pages in one: Home (templates, lessons, colouring pages, your
// drawings) and the Dashboard (stories, today's challenge, your streak,
// badges, contests, comics, requests, Your month, the friends' feed).
// showHome("dashboard") or showHome("home") picks one; showHome() alone
// stays on the one you were on (coming back from a drawing, say)
let homeView = "home";
async function showHome(view) {
  if ((view === "home" || view === "dashboard") && view !== homeView) {
    homeView = view;
    document.getElementById("homeMain").scrollTop = 0; // (the other page: from its top)
  }
  setAppMode(homeView === "dashboard" ? "dashboard" : "draw");
  document.getElementById("homeContent").hidden = homeView === "dashboard";
  document.getElementById("dashboardPage").hidden = homeView !== "dashboard";
  document.getElementById("dashboardHi").textContent = "Hi, " + currentUser.displayName + "!";
  document.getElementById("homeUserName").textContent =
    currentUser.displayName;
  showMyAvatar();
  showScreen("home");
  showFunBar(); // today's challenge, your streak and badges
  checkBadges(true);
  refreshInbox();
  refreshFeed(); // the friends' feed (feed.js)
  loadStories(); // the stories row at the top (stories.js)
  loadFriendStreaks(); // challenge streaks with friends (fun.js)
  await refreshDrawingList();
  checkLocalDrawings();
}

// ⌂ Home page button: save, then go back to the home page
async function goHome() {
  if (document.activeElement.isContentEditable)
    document.activeElement.blur(); // finish typing
  if (learning) stopLearning(false); // (a drawing lesson's lines and steps go: learn.js)
  if (watchHost) stopWatchMe(); // (drawing live stops: watch.js)
  finishSelection(); // (a part lifted with Select is put down, so it's saved)
  await saveNow();
  if (currentDrawing && currentDrawing.changedSinceVersion) await saveVersion();
  stopLive();
  if (currentDrawing && currentDrawing.onServer) tidyDrawingFiles(currentDrawing.id); // (old pictures nothing uses)
  currentDrawing = null;
  await showHome();
}

// You can own up to 20 drawings (the server checks this too).
// Drawings friends shared with you don't count.
const mostDrawings = 20;
let myDrawingCount = 0;

// Show your drawings, newest first (the server sorts them)
let allDrawings = []; // every drawing you can open (yours and shared)
let myFolders = {}; // drawing id → the folder you put it in
let pickedFolder = "all"; // which folder tab is showing ("all", "shared", or a name)
async function refreshDrawingList() {
  const message = document.getElementById("homeMessage");
  let drawings;
  try {
    [drawings, myFolders] = await Promise.all([Server.listDrawings(), Server.listFolders()]);
  } catch (problem) {
    message.textContent = friendlyError(problem);
    return;
  }
  await thumbnailAddresses(null, drawings); // (the small pictures, see files.js)
  // In Recently deleted (update 19): not in the list, but in the bin
  binnedDrawings = drawings.filter((d) => d.deleted_at && d.owner === currentUser.id);
  drawings = drawings.filter((d) => !d.deleted_at);
  emptyOldBin();
  allDrawings = drawings;
  await learnPeople(
    drawings.map(function (d) {
      return d.owner;
    }),
  );
  myDrawingCount = drawings.filter(function (d) {
    return d.owner === currentUser.id;
  }).length;
  const count = document.getElementById("drawingCount");
  count.textContent = "(" + myDrawingCount + " of " + mostDrawings + ")";
  count.style.color = myDrawingCount >= mostDrawings ? "#cc0000" : "#777";
  message.style.color = "";
  showDrawingList();
  showDrawingSpace(); // "45 MB of 200 MB used" (files.js)
}

// ----- Folders and search -----
// The folder tabs (All, your folders, Shared with me), and the drawings
// that match the tab and what's typed in the search box
function showDrawingList() {
  const list = document.getElementById("drawingList");
  const message = document.getElementById("homeMessage");
  const folderNames = [...new Set(Object.values(myFolders))].sort((a, b) => a.localeCompare(b));
  const anyShared = allDrawings.some((d) => d.owner !== currentUser.id);
  if (pickedFolder !== "all" && pickedFolder !== "shared" && !folderNames.includes(pickedFolder)) pickedFolder = "all";
  // The tabs
  const tabs = document.getElementById("folderTabs");
  tabs.textContent = "";
  const tab = function (value, iconName, words) {
    const button = document.createElement("button");
    setIconLabel(button, iconName, words); // (folder names are text, never HTML)
    button.className = "folderTab";
    button.style.cssText = "border-radius: 999px; font-size: 13px" + (pickedFolder === value ? "; background: var(--sr-soft); color: var(--sr-deep); border-color: var(--sr-coral); font-weight: 600" : "");
    button.addEventListener("click", function () {
      pickedFolder = value;
      showDrawingList();
    });
    tabs.appendChild(button);
  };
  if (folderNames.length > 0 || anyShared) {
    tab("all", null, "All");
    for (const name of folderNames) tab(name, "folder", name);
    if (anyShared) tab("shared", "users", "Shared with me");
  }
  // The drawings
  const words = document.getElementById("drawingSearch").value.trim().toLowerCase();
  const shown = allDrawings.filter(function (d) {
    if (pickedFolder === "shared" && d.owner === currentUser.id) return false;
    if (pickedFolder !== "all" && pickedFolder !== "shared" && myFolders[d.id] !== pickedFolder) return false;
    return !words || String(d.title).toLowerCase().includes(words);
  });
  list.innerHTML = "";
  shownDrawings = shown;
  list.classList.toggle("picking", Boolean(pickingDrawings));
  showPickBar();
  message.textContent =
    allDrawings.length === 0
      ? "No drawings yet. Pick a template above to start one."
      : shown.length === 0
        ? words
          ? 'No drawings called "' + words + '" here.'
          : "Nothing in this folder yet."
        : "";
  for (const drawing of shown) list.appendChild(drawingCard(drawing));
}
// ----- Recently deleted (update 19) -----
// Deleting a drawing puts it in the bin for 7 days: friends you shared it
// with can't see it, and it doesn't count towards your 20. Bring it back
// (Restore), or delete it for good. After 7 days it goes by itself (the
// next time you're on the Home page). Before update 19: deleted for good.
let binnedDrawings = []; // your drawings in the bin: [{ id, title, picture, deleted_at }]
const binDays = 7; // (the product owner's choice)
// Delete one: into the bin (gives back true), or for good (old servers)
async function binOrDelete(id) {
  if (binWorks && Server.binDrawing) {
    try {
      await Server.binDrawing(id);
      return true;
    } catch (problem) {
      const words = String((problem && problem.message) || "") + " " + String((problem && problem.code) || "");
      if (!/bin_drawing|PGRST202/.test(words)) throw problem;
      binWorks = false; // (no update 19 yet)
    }
  }
  await deleteForGood(id);
  return false;
}
async function deleteForGood(id) {
  await deleteDrawingFiles(id); // (first: afterwards nobody is allowed to)
  await Server.deleteDrawing(id);
}
function binDaysLeft(drawing) {
  const gone = Date.parse(drawing.deleted_at) + binDays * 864e5;
  return Math.max(0, Math.ceil((gone - Date.now()) / 864e5));
}
// Older than 7 days: gone for good (quietly)
async function emptyOldBin() {
  for (const d of binnedDrawings.filter((x) => binDaysLeft(x) === 0)) {
    try {
      await deleteForGood(d.id);
    } catch (problem) {
      // (next time)
    }
  }
}
function showBinButton() {
  const button = document.getElementById("binButton");
  button.hidden = binnedDrawings.length === 0 || Boolean(pickingDrawings);
  document.getElementById("binCount").textContent = binnedDrawings.length ? "(" + binnedDrawings.length + ")" : "";
}
function openBin() {
  document.getElementById("binMessage").textContent = "";
  showBin();
  const dialog = document.getElementById("binDialog");
  if (!dialog.open) dialog.showModal();
}
function showBin() {
  const list = document.getElementById("binList");
  list.textContent = "";
  for (const d of binnedDrawings) {
    const row = document.createElement("div");
    row.className = "binRow";
    const picture = document.createElement("img");
    picture.alt = "";
    if (safePicture(d.picture)) picture.src = d.picture;
    const words = document.createElement("div");
    words.className = "binRowWords";
    const name = document.createElement("b");
    name.textContent = d.title;
    const when = document.createElement("small");
    const left = binDaysLeft(d);
    when.textContent = left <= 1 ? "Gone for good tomorrow" : "Gone for good in " + left + " days";
    words.append(name, when);
    const restore = document.createElement("button");
    restore.type = "button";
    setIconLabel(restore, "rotate-ccw", "Restore");
    restore.title = "Bring it back to your drawings";
    restore.addEventListener("click", () => restoreBinned(d));
    const gone = document.createElement("button");
    gone.type = "button";
    gone.className = "binDeleteButton";
    setIconLabel(gone, "trash-2", "Delete for good");
    gone.addEventListener("click", () => deleteBinned([d]));
    row.append(picture, words, restore, gone);
    list.appendChild(row);
  }
  if (!binnedDrawings.length) {
    const none = document.createElement("p");
    none.className = "binNone";
    none.textContent = "Nothing here. Drawings you delete stay here for 7 days.";
    list.appendChild(none);
  }
  document.getElementById("binEmptyButton").hidden = binnedDrawings.length < 2;
}
async function restoreBinned(drawing) {
  const message = document.getElementById("binMessage");
  try {
    await Server.restoreDrawing(drawing.id);
  } catch (problem) {
    message.textContent = friendlyError(problem);
    return;
  }
  await refreshDrawingList();
  showBin();
  message.textContent = "\u201c" + drawing.title + "\u201d is back in your drawings.";
}
async function deleteBinned(list) {
  const n = list.length;
  const sure = await askYesNo(n === 1 ? "Delete \u201c" + list[0].title + "\u201d for good?" : "Delete " + n + " drawings for good?", {
    words: "You can't bring " + (n === 1 ? "it" : "them") + " back after this.",
    yes: n === 1 ? "Delete for good" : "Delete " + n + " for good",
    no: n === 1 ? "Keep it" : "Keep them",
    danger: true,
  });
  if (!sure) return;
  const message = document.getElementById("binMessage");
  let gone = 0;
  for (const d of list) {
    message.textContent = n > 1 ? "Deleting " + (gone + 1) + " of " + n + "…" : "Deleting…";
    try {
      await deleteForGood(d.id);
      gone++;
    } catch (problem) {
      message.textContent = friendlyError(problem);
    }
  }
  await refreshDrawingList();
  showBin();
  if (gone === n) message.textContent = n === 1 ? "Deleted for good." : "Deleted " + n + " drawings for good.";
}
function emptyBin() {
  if (binnedDrawings.length) deleteBinned(binnedDrawings.slice());
}

// ----- Pick several drawings, to delete them at once -----
// Select (next to the search box), or hold a drawing down: tap your
// drawings to pick them, then Delete. (Drawings shared with you can't be
// picked: they're someone else's. Leave is on each one.)
let pickingDrawings = null; // the ids you've picked (a Set), while picking
let shownDrawings = []; // the drawings showing now (the folder and search)
let drawingHeldAt = 0; // (holding one down started picking: not a tap as well)
function startPickingDrawings(firstId) {
  pickingDrawings = new Set(firstId ? [firstId] : []);
  showDrawingList();
}
function stopPickingDrawings() {
  pickingDrawings = null;
  showDrawingList();
}
function togglePickedDrawing(id) {
  if (!pickingDrawings || Date.now() - drawingHeldAt < 700) return;
  if (pickingDrawings.has(id)) pickingDrawings.delete(id);
  else pickingDrawings.add(id);
  showDrawingList();
}
function pickableDrawings() {
  return shownDrawings.filter((d) => d.owner === currentUser.id);
}
// Select all (the ones showing), or none if they're all picked already
function pickAllDrawings() {
  if (!pickingDrawings) return;
  const mine = pickableDrawings();
  const all = mine.length > 0 && mine.every((d) => pickingDrawings.has(d.id));
  for (const d of mine) {
    if (all) pickingDrawings.delete(d.id);
    else pickingDrawings.add(d.id);
  }
  showDrawingList();
}
function showPickBar() {
  const bar = document.getElementById("drawingPickBar");
  const start = document.getElementById("pickDrawingsButton");
  start.hidden = Boolean(pickingDrawings) || !allDrawings.some((d) => d.owner === currentUser.id);
  document.getElementById("saveAllButton").hidden = start.hidden; // (saveall.js)
  document.getElementById("artBookButton").hidden = start.hidden; // (artbook.js)
  bar.hidden = !pickingDrawings;
  showBinButton();
  if (!pickingDrawings) return;
  // (forget any that have gone, like ones deleted on another device)
  for (const id of Array.from(pickingDrawings)) if (!allDrawings.some((d) => d.id === id)) pickingDrawings.delete(id);
  const n = pickingDrawings.size;
  document.getElementById("drawingPickCount").textContent = n ? n + " picked" : "Tap drawings to pick them";
  const mine = pickableDrawings();
  document.getElementById("drawingPickAll").textContent =
    mine.length && mine.every((d) => pickingDrawings.has(d.id)) ? "Select none" : "Select all";
  const del = document.getElementById("drawingPickDelete");
  del.disabled = n === 0;
  setIconLabel(del, "trash-2", n ? "Delete " + n : "Delete");
}
async function deletePickedDrawings() {
  if (!pickingDrawings) return;
  const ids = Array.from(pickingDrawings).filter((id) => allDrawings.some((d) => d.id === id && d.owner === currentUser.id));
  const n = ids.length;
  if (!n) return;
  const sure = await askYesNo(n === 1 ? "Delete 1 drawing?" : "Delete " + n + " drawings?", {
    words: binWorks
      ? (n === 1 ? "It goes" : "They go") + " to Recently deleted for 7 days, so you can still bring " + (n === 1 ? "it" : "them") + " back. Friends you shared " + (n === 1 ? "it" : "them") + " with can't see " + (n === 1 ? "it" : "them") + " there."
      : "This can't be undone. If you shared any of them, they're deleted for your friends too.",
    yes: n === 1 ? "Delete it" : "Delete " + n,
    no: n === 1 ? "Keep it" : "Keep them",
    danger: true,
  });
  if (!sure) return;
  const bar = document.getElementById("drawingPickBar");
  for (const b of bar.querySelectorAll("button")) b.disabled = true;
  const count = document.getElementById("drawingPickCount");
  let gone = 0;
  let binned = true;
  let problemWords = "";
  for (const id of ids) {
    count.textContent = "Deleting " + (gone + 1) + " of " + n + "…";
    try {
      if (!(await binOrDelete(id))) binned = false;
      gone++;
    } catch (problem) {
      problemWords = friendlyError(problem);
    }
  }
  for (const b of bar.querySelectorAll("button")) b.disabled = false;
  pickingDrawings = null;
  await refreshDrawingList();
  const message = document.getElementById("homeMessage");
  message.textContent =
    gone === n
      ? binned
        ? "Moved " + (n === 1 ? "1 drawing" : n + " drawings") + " to Recently deleted (for 7 days)."
        : "Deleted " + (n === 1 ? "1 drawing." : n + " drawings.")
      : "Deleted " + gone + " of " + n + ". The rest couldn't be deleted: " + problemWords;
}
// Escape stops picking
document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && pickingDrawings && currentScreen === "home" && !document.querySelector("dialog[open]")) stopPickingDrawings();
});

// Put a drawing in a folder: one you have, a new one, or none
function folderMenu(drawing, button) {
  const now = myFolders[drawing.id] || null;
  const names = [...new Set(Object.values(myFolders))].sort((a, b) => a.localeCompare(b));
  const items = names
    .filter((name) => name !== now)
    .map((name) => ({ icon: "folder", label: name, action: () => moveToFolder(drawing, name) }));
  items.push({
    icon: "folder-plus",
    label: "New folder…",
    action: async function () {
      const name = await askText("New folder", { placeholder: "Folder name", most: 40, yes: "Create" });
      if (!name) return;
      moveToFolder(drawing, name.slice(0, 40));
    },
  });
  if (now) items.push({ icon: "x", label: "Take out of " + now, action: () => moveToFolder(drawing, null) });
  showMenu(button, items);
}
async function moveToFolder(drawing, folder) {
  try {
    await Server.setFolder(drawing.id, folder);
  } catch (problem) {
    const message = document.getElementById("homeMessage");
    message.textContent = /drawing_folders|schema cache|does not exist/.test(String(problem && problem.message))
      ? "Folders need the newest server update (update 8, see docs/SETUP-ONLINE.md)."
      : friendlyError(problem);
    return;
  }
  if (folder === null) delete myFolders[drawing.id];
  else myFolders[drawing.id] = folder;
  showDrawingList();
}

// ----- Duplicate -----
// A copy of a drawing (with its photos), as a new drawing of your own
async function duplicateDrawing(drawing) {
  const message = document.getElementById("homeMessage");
  if (myDrawingCount >= mostDrawings) {
    message.textContent = "You can have up to " + mostDrawings + " drawings. Delete one to make a copy.";
    message.style.color = "#cc0000";
    return;
  }
  try {
    const original = await loadDrawingRecord(drawing.id);
    if (!original) return;
    const copy = {
      id: newDrawingId(),
      title: ("Copy of " + original.title).slice(0, 60),
      state: original.state,
      pictures: original.pictures || {},
      thumbnail: original.thumbnail,
    };
    await addDrawingPacked(copy);
    if (myFolders[drawing.id]) await Server.setFolder(copy.id, myFolders[drawing.id]).catch(() => {});
  } catch (problem) {
    message.textContent = friendlyError(problem);
    message.style.color = "#cc0000";
    return;
  }
  await refreshDrawingList();
}

// One drawing on the home page: its picture, name, when it was last
// changed, and buttons. (textContent is used for the name, so a name
// like "<b>" shows as it is, instead of being treated as HTML.)
function drawingCard(drawing) {
  const card = document.createElement("div");
  card.className = "drawingCard";
  card.style.cssText =
    "background: white; border: 1px solid #ccc; border-radius: 8px; overflow: hidden";

  const picture = document.createElement("img");
  picture.alt = "";
  // Only show pictures we made, or our own server's files (never any other web address)
  if (safePicture(drawing.picture)) picture.src = drawing.picture;
  picture.style.cssText =
    "display: block; width: 100%; height: 130px; object-fit: contain; background: #eee; cursor: pointer";
  picture.addEventListener("click", function () {
    if (pickingDrawings) return; // (picking: the card's tap picks it)
    if (Date.now() - drawingHeldAt < 700) return; // (it was held down)
    openSavedDrawing(drawing.id);
  });
  // Hold one of yours down: start picking, with it picked
  if (drawing.owner === currentUser.id) {
    let holdTimer = null;
    picture.addEventListener("pointerdown", function (event) {
      if (pickingDrawings || event.button !== 0) return;
      const x = event.clientX;
      const y = event.clientY;
      const stop = function (e) {
        if (e.type === "pointermove" && Math.hypot(e.clientX - x, e.clientY - y) < 10) return;
        clearTimeout(holdTimer);
        for (const t of ["pointerup", "pointercancel", "pointermove"]) picture.removeEventListener(t, stop);
      };
      for (const t of ["pointerup", "pointercancel", "pointermove"]) picture.addEventListener(t, stop);
      holdTimer = setTimeout(function () {
        stop({ type: "pointerup" });
        drawingHeldAt = Date.now();
        startPickingDrawings(drawing.id);
      }, 550);
    });
    // (holding a picture on a phone: not its "save image" menu)
    picture.addEventListener("contextmenu", function (event) {
      if (Date.now() - drawingHeldAt < 1500 || pickingDrawings) event.preventDefault();
    });
  }
  card.appendChild(picture);

  const name = document.createElement("div");
  name.textContent = drawing.title;
  name.style.cssText =
    "font-weight: bold; padding: 6px 8px 0 8px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap";
  card.appendChild(name);

  const when = document.createElement("div");
  when.textContent =
    "Edited " +
    new Date(drawing.updated_at).toLocaleString([], {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  when.style.cssText = "color: #777; font-size: 13px; padding: 0 8px";
  card.appendChild(when);

  // In a folder? Say which
  if (myFolders[drawing.id]) {
    const inFolder = document.createElement("div");
    setIconLabel(inFolder, "folder", myFolders[drawing.id]);
    inFolder.style.cssText = "color: var(--sr-deep); font-size: 13px; padding: 2px 8px 0 8px";
    card.appendChild(inFolder);
  }
  // Shared with you by a friend? Say who
  const mine = drawing.owner === currentUser.id;
  if (!mine) {
    const from = document.createElement("div");
    from.style.cssText =
      "display: flex; align-items: center; gap: 4px; color: #1a7f37; font-size: 13px; padding: 2px 8px 0 8px";
    from.appendChild(avatarElement(drawing.owner, 16));
    from.appendChild(
      document.createTextNode("Shared by " + nameOf(drawing.owner)),
    );
    card.appendChild(from);
  }

  const buttons = document.createElement("div");
  buttons.className = "drawingButtons";
  buttons.style.cssText =
    "display: flex; flex-wrap: wrap; gap: 4px; padding: 8px";
  const actions = [
    [
      "Open",
      function () {
        openSavedDrawing(drawing.id);
      },
    ],
    [
      "Rename",
      function () {
        renameDrawing(drawing);
      },
    ],
    [
      "Share",
      function () {
        openShareDialog(drawing.id);
      },
    ],
    [
      "Duplicate",
      function () {
        duplicateDrawing(drawing);
      },
    ],
    [
      "Folder",
      function (event) {
        folderMenu(drawing, event.currentTarget);
      },
    ],
    // Your own: post it to the friends' feed (feed.js)
    ...(mine && !document.getElementById("feedSection").hidden
      ? [
          [
            "Post",
            function () {
              postDrawingAsk(drawing);
            },
          ],
        ]
      : []),
    // Your own drawings: Delete (for everyone). Shared with you: Leave
    mine
      ? [
          "Delete",
          function () {
            deleteDrawing(drawing);
          },
        ]
      : [
          "Leave",
          function () {
            leaveDrawing(drawing.id);
          },
        ],
  ];
  const actionIcons = { Open: "folder-open", Rename: "pencil", Share: "share-2", Duplicate: "copy-plus", Folder: "folder", Post: "send", Delete: "trash-2", Leave: "log-out" };
  for (const [label, action] of actions) {
    const button = document.createElement("button");
    setIconLabel(button, actionIcons[label], label);
    button.addEventListener("click", action);
    if (label === "Delete" || label === "Leave")
      button.style.cssText =
        "border: 2px solid #cc0000; border-radius: 3px; color: #cc0000";
    buttons.appendChild(button);
  }
  if (!pickingDrawings) card.appendChild(buttons); // (picking: no buttons, a tap picks it)
  // Picking several: tap to pick (yours only), with a tick
  if (pickingDrawings) {
    if (!mine) {
      card.classList.add("notPickable");
      card.title = "Shared with you: only " + nameOf(drawing.owner) + " can delete it";
      return card;
    }
    const picked = pickingDrawings.has(drawing.id);
    card.classList.add("pickable");
    card.classList.toggle("picked", picked);
    card.setAttribute("role", "checkbox");
    card.setAttribute("aria-checked", picked ? "true" : "false");
    card.setAttribute("aria-label", drawing.title);
    card.tabIndex = 0;
    const tick = document.createElement("span");
    tick.className = "drawingPickMark";
    tick.appendChild(iconElement("check"));
    card.appendChild(tick);
    card.addEventListener("click", () => togglePickedDrawing(drawing.id));
    card.addEventListener("keydown", function (event) {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault();
      togglePickedDrawing(drawing.id);
    });
  }
  return card;
}

async function renameDrawing(drawing) {
  const name = await askText("Rename drawing", { value: drawing.title, most: 60, yes: "Rename" });
  if (!name) return; // pressed Cancel
  try {
    await Server.renameDrawing(drawing.id, name.slice(0, 60));
  } catch (problem) {
    document.getElementById("homeMessage").textContent =
      friendlyError(problem);
    return;
  }
  await refreshDrawingList();
}

// Delete: ask first, like Clear does
function deleteDrawing(drawing) {
  const dialog = document.getElementById("deleteDrawingDialog");
  document.getElementById("deleteDrawingText").textContent = binWorks
    ? 'Delete "' + drawing.title + "\"? It goes to Recently deleted for 7 days, so you can still bring it back."
    : 'Delete "' + drawing.title + "\"? This can't be undone. If you shared it, it's deleted for your friends too.";
  dialog.returnValue = "";
  dialog.addEventListener(
    "close",
    async function () {
      if (dialog.returnValue !== "delete") return; // Keep it, or Escape
      let binned;
      try {
        binned = await binOrDelete(drawing.id);
      } catch (problem) {
        document.getElementById("homeMessage").textContent =
          friendlyError(problem);
        return;
      }
      await refreshDrawingList();
      if (binned) document.getElementById("homeMessage").textContent = "\u201c" + drawing.title + "\u201d is in Recently deleted for 7 days.";
    },
    { once: true },
  ); // once = only for this time
  dialog.showModal();
  document.getElementById("keepDrawingFileButton").focus(); // the safe choice
}

// A new, unique name for a drawing: a "UUID", which looks like
// 3f2b8c1e-...  There are so many possible ones that two drawings
// will never get the same one by chance
function newDrawingId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64; // the rules for UUIDs say these
  bytes[8] = (bytes[8] & 63) | 128; // two bytes look like this
  const hex = Array.from(bytes, function (b) {
    return b.toString(16).padStart(2, "0");
  }).join("");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join("-");
}

// ===== Opening drawings =====
async function openSavedDrawing(id) {
  let record;
  try {
    record = await loadDrawingRecord(id); // (with its pictures, see files.js)
  } catch (problem) {
    document.getElementById("homeMessage").textContent =
      friendlyError(problem);
    return;
  }
  if (!record) return;
  record.fromServer = true; // it's saved, and so are its photos
  await openDrawing(record);
  startLive(record.id); // draw together with anyone else who has it open
}

// Show a drawing in the editor. record.state is the same kind of
// snapshot Undo uses (null for a brand new drawing).
async function openDrawing(record) {
  stopLive();
  cancelCurve(); // (a half-made curve belongs to the last drawing)
  dropSelection(); // (and so does a lifted part)
  showRecentColours();
  timelapseFrames.length = 0; // a new time-lapse for this drawing
  comments = [];
  showCommentPins();
  currentDrawing = {
    id: record.id,
    title: record.title,
    owner: record.owner || (currentUser && currentUser.id),
    openedAt: Date.now(),
    onServer: Boolean(record.fromServer), // false = not saved yet
    updatedAt: record.updated_at || null, // which saved version this is
    // Which photos and stickers the server already has. Photos are
    // big, so they're only sent again when this list changes.
    // (null = none sent yet, so send them next time)
    savedPictures: record.fromServer
      ? pictureList(record.pictures || {})
      : null,
  };
  document.getElementById("drawingTitle").value = record.title;
  showScreen("editor");
  resetEditor();
  // A vertical page (or none). New drawings get it from their template
  setPage(record.state ? record.state.page || null : record.page || null);
  Object.assign(pictureStore, record.pictures || {}); // its photos and stickers

  if (record.state) {
    // Make the canvas big enough for the saved drawing, then put it back
    const first = stateLayers(record.state)[0];
    if (first && first.image) {
      const img = await loadPicture(first.image);
      fitCanvas(img.width, img.height);
    }
    await restoreState(record.state);
    undoHistory.push(makeState()); // Undo starts from here
    updateUndoButton();
    recordFrame(); // the time-lapse starts from what was saved
  } else {
    saveState(); // a new drawing: the empty canvas is the first snapshot
  }
  setSaveStatus("Saved");
}

// The names of some pictures, as one piece of text, like "p1,p2"
function pictureList(pictures) {
  return Object.keys(pictures).sort().join(",");
}

// Empty the editor, ready for another drawing
function resetEditor() {
  placing = null;
  document.getElementById("insertHint").textContent = "";
  selectItem(null);
  for (const item of document.querySelectorAll(".canvasItem"))
    item.remove();
  resetLayers(); // one empty drawing layer
  setPaper("white"); // (a white background, until a saved drawing says otherwise)
  lineEnds.length = 0;
  hideDot();
  undoHistory.length = 0;
  redoHistory.length = 0;
  setTool("brush");
  updateUndoButton();
}

// Load a picture, and wait until it's ready
function loadPicture(src) {
  return new Promise(function (resolve, reject) {
    const img = new Image();
    img.onload = function () {
      resolve(img);
    };
    img.onerror = reject;
    img.src = src;
  });
}

// ===== Saving to your account =====
// Every change is saved automatically, a moment after you make it.
// (Undo's saveState calls scheduleAutosave.) Waiting a moment means
// lots of quick changes only save once.
let autosaveTimer = null;
function scheduleAutosave() {
  if (currentDrawing === null || currentUser === null) return;
  setSaveStatus("Saving…");
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(saveNow, 1500);
}

// Saves wait in a line ("saveLine"), so an older save can never
// finish after a newer one and undo it
let saveLine = Promise.resolve();
function saveNow() {
  clearTimeout(autosaveTimer);
  autosaveTimer = null;
  saveLine = saveLine.then(saveToServer, saveToServer);
  return saveLine;
}

async function saveToServer() {
  if (currentDrawing === null || currentUser === null) return;
  const state = undoHistory[undoHistory.length - 1];
  if (!state) return;
  const drawing = currentDrawing;
  await picturesReady(); // so the home page picture shows the stickers too
  // Went to a different drawing while waiting? It was already saved
  if (currentDrawing !== drawing) return;

  const pictures = picturesUsedBy(state);
  const changes = {
    title: drawing.title,
    state: state,
    thumbnail: makeThumbnail(),
  };
  const pictureNames = pictureList(pictures);
  if (pictureNames !== drawing.savedPictures) changes.pictures = pictures;
  try {
    if (!drawing.onServer) {
      // The first save adds it to your account
      await addDrawingPacked(Object.assign({ id: drawing.id, pictures: pictures }, changes));
      drawing.onServer = true;
      if (currentDrawing === drawing && !live) startLive(drawing.id);
    } else if (!(await Server.updateDrawing(drawing.id, await packDrawing(drawing.id, changes)))) {
      // Nothing there to change: deleted, or not shared with you any more
      if (currentDrawing === drawing)
        setSaveStatus("Not saved: this drawing was deleted, or isn't shared with you any more.", true);
      return;
    }
    drawing.savedPictures = pictureNames;
    dropDraft(drawing.id); // (saved: no need to keep it on the device, offline.js)
    if (currentDrawing === drawing) setSaveStatus("Saved");
    maybeSaveVersion(drawing); // every 50 changes, a version for the history
  } catch (problem) {
    // No internet: keep it on this device, and save it when you're back (offline.js)
    if (isOfflineProblem(problem)) {
      const kept = await keepDraft(drawing, changes, pictures);
      if (currentDrawing !== drawing) return;
      setSaveStatus(kept ? "Offline: kept on this device. It saves when you're back online." : "Not saved yet: no internet. Trying again soon…", true);
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(saveNow, 10000);
      return;
    }
    if (currentDrawing !== drawing) return;
    // Your drawing space is full: say so (and try again in a minute, in
    // case you've deleted something)
    if (problem && problem.spaceFull) {
      setSaveStatus("Not saved: your drawing space is full. Delete some drawings on the home page.", true);
      clearTimeout(autosaveTimer);
      autosaveTimer = setTimeout(saveNow, 60000);
      return;
    }
    // Already have 20 drawings? Trying again won't help
    if (/up to 20 drawings/.test(String(problem && problem.message))) {
      setSaveStatus("Not saved: you already have 20 drawings. Delete one on the home page.", true);
      return;
    }
    setSaveStatus("Not saved yet. Trying again soon…", true);
    setChatStatus(friendlyError(problem));
    clearTimeout(autosaveTimer);
    autosaveTimer = setTimeout(saveNow, 10000); // try again in 10 seconds
  }
}

// Only the photos and stickers a drawing uses (not ones you deleted)
function picturesUsedBy(state) {
  const pictures = {};
  for (const data of JSON.parse(state.items)) {
    if (data.kind === "image")
      pictures[data.picture] = pictureStore[data.picture];
  }
  return pictures;
}

// A small picture of the drawing, for the home page
function makeThumbnail() {
  const picture = makePicture();
  const small = document.createElement("canvas");
  const scale = Math.min(1, 320 / picture.width);
  small.width = Math.max(1, Math.round(picture.width * scale));
  small.height = Math.max(1, Math.round(picture.height * scale));
  small
    .getContext("2d")
    .drawImage(picture, 0, 0, small.width, small.height);
  // WebP if this browser can make it (smaller), otherwise JPG
  const webp = small.toDataURL("image/webp", 0.75);
  return webp.startsWith("data:image/webp") ? webp : small.toDataURL("image/jpeg", 0.8);
}

// warn = something's wrong (shown with a warning sign)
function setSaveStatus(text, warn) {
  const status = document.getElementById("saveStatus");
  setIconLabel(status, warn ? "triangle-alert" : null, text);
  status.style.color = warn ? "#b9424d" : "";
}

// Save straight away if you close or hide the page
window.addEventListener("pagehide", saveNow);
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden") saveNow();
});

// Typing a new name for the drawing
document
  .getElementById("drawingTitle")
  .addEventListener("input", function () {
    if (currentDrawing === null) return;
    currentDrawing.title = this.value.trim() || "Untitled drawing";
    scheduleAutosave();
    sendLiveTitle(); // so friends drawing with you see the new name
  });
document
  .getElementById("drawingTitle")
  .addEventListener("change", function () {
    if (this.value.trim() === "") this.value = "Untitled drawing";
    this.blur();
  });
