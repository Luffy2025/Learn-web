// Offline saving
//
// If the internet goes while you draw, saving can't reach the server.
// Then the drawing is kept on this device (in the browser's own database,
// IndexedDB) as a "draft". When you're back online, drafts are saved to
// your account (and taken off the device). That also works if you closed
// Sunrise while offline: the next time you log in, they're saved.
//
// (If a friend changed the same drawing meanwhile, the draft wins: the
// newest change is yours.)

let draftsDb = null;
const draftIds = new Set(); // drawings with a draft on this device (for this account)
function openDrafts() {
  if (draftsDb) return draftsDb;
  draftsDb = new Promise(function (resolve, reject) {
    const request = indexedDB.open("sunrise-drafts", 1);
    request.onupgradeneeded = function () {
      request.result.createObjectStore("drafts", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return draftsDb;
}
async function draftsAsk(mode, ask) {
  const db = await openDrafts();
  return new Promise(function (resolve, reject) {
    const request = ask(db.transaction("drafts", mode).objectStore("drafts"));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function draftKey(drawingId) {
  return (currentUser ? currentUser.id : "nobody") + "/" + drawingId;
}

// Is this problem "no internet"? (not "not allowed" or "space full")
function isOfflineProblem(problem) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return /fetch|network|Load failed|NetworkError|ERR_INTERNET/i.test(String((problem && problem.message) || problem));
}

// Keep a drawing on this device (the newest version of it)
async function keepDraft(drawing, changes, pictures) {
  if (!currentUser) return false;
  try {
    await draftsAsk("readwrite", (store) =>
      store.put({
        key: draftKey(drawing.id),
        userId: currentUser.id,
        drawingId: drawing.id,
        onServer: !!drawing.onServer,
        title: changes.title,
        state: changes.state,
        thumbnail: changes.thumbnail,
        pictures: pictures || {},
        at: Date.now(),
      }),
    );
    draftIds.add(drawing.id);
    showOfflineNote();
    return true;
  } catch (problem) {
    return false; // (no room on the device, or private browsing)
  }
}
async function dropDraft(drawingId) {
  if (!draftIds.has(drawingId)) return;
  draftIds.delete(drawingId);
  try {
    await draftsAsk("readwrite", (store) => store.delete(draftKey(drawingId)));
  } catch (problem) {
    // (fine)
  }
}
async function myDrafts() {
  if (!currentUser) return [];
  try {
    const all = await draftsAsk("readonly", (store) => store.getAll());
    return all.filter((d) => d.userId === currentUser.id);
  } catch (problem) {
    return [];
  }
}

// Save every draft to your account (the open drawing saves itself)
let uploadingDrafts = false;
async function uploadDrafts() {
  if (uploadingDrafts || !currentUser || navigator.onLine === false) return;
  uploadingDrafts = true;
  let saved = 0;
  try {
    for (const draft of await myDrafts()) {
      draftIds.add(draft.drawingId);
      if (currentDrawing && currentDrawing.id === draft.drawingId) {
        await saveNow(); // (it has the newest: saving it drops the draft)
        continue;
      }
      const changes = { title: draft.title, state: draft.state, thumbnail: draft.thumbnail };
      try {
        if (!draft.onServer) {
          await addDrawingPacked(Object.assign({ id: draft.drawingId, pictures: draft.pictures }, changes));
        } else {
          changes.pictures = draft.pictures;
          await Server.updateDrawing(draft.drawingId, await packDrawing(draft.drawingId, changes));
        }
        await dropDraft(draft.drawingId);
        saved++;
      } catch (problem) {
        if (isOfflineProblem(problem)) break; // (still offline: try again later)
        // Can't ever be saved (deleted, space full…): keep it, but say so
        if (currentScreen === "home")
          document.getElementById("homeMessage").textContent = '"' + draft.title + '" is kept on this device but couldn\'t be saved: ' + friendlyError(problem);
      }
    }
  } finally {
    uploadingDrafts = false;
  }
  if (saved && currentScreen === "home") refreshDrawingList();
  showOfflineNote();
}

// A small note at the bottom of the screen while you're offline
function showOfflineNote() {
  let note = document.getElementById("offlineNote");
  const offline = navigator.onLine === false;
  if (!offline && draftIds.size === 0) {
    if (note) note.remove();
    return;
  }
  if (!note) {
    note = document.createElement("div");
    note.id = "offlineNote";
    note.setAttribute("role", "status");
    document.body.appendChild(note);
  }
  setIconLabel(
    note,
    offline ? "wifi-off" : "save",
    offline
      ? "You're offline. Your drawing is kept on this device until you're back."
      : "Saving what you drew while offline…",
  );
}
window.addEventListener("offline", showOfflineNote);
window.addEventListener("online", function () {
  showOfflineNote();
  if (!currentUser) return;
  if (currentDrawing) saveNow();
  uploadDrafts();
});
