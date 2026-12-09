// Version history and the time-lapse

// ===== Version history =====
// A version is saved after every 50 changes (strokes, shapes, fills…),
// and when you leave the drawing (if it changed). The server keeps the
// newest 5 and the last one of each of the 3 days before (update 13),
// and only takes one a minute.
const versionActions = 50;
const versionGap = 60 * 1000; // (the server's "one a minute")
async function saveVersion() {
  const drawing = currentDrawing;
  if (!drawing || !drawing.onServer) return;
  let state = undoHistory[undoHistory.length - 1];
  if (!state) return;
  // An animation: only the frame you're on is kept in the version (all
  // the frames, in every version, would take up a lot of space)
  if (state.frames) state = Object.assign({}, state, { frames: null, framesLeftOut: true });
  drawing.versionedAt = Date.now();
  drawing.changedSinceVersion = false;
  drawing.actionsSinceVersion = 0;
  try {
    // (its pictures as files: a picture that's the same as in the
    // drawing or another version is only kept once, see files.js)
    const packed = await packDrawing(drawing.id, {
      state: state,
      pictures: picturesUsedBy(state),
      thumbnail: makeThumbnail(),
    });
    await Server.addVersion(Object.assign({ drawing_id: drawing.id }, packed));
  } catch (problem) {
    // not important enough to bother you about
  }
}
// Each change you make (see saveState) counts towards the next version
function countVersionAction() {
  if (currentDrawing) currentDrawing.actionsSinceVersion = (currentDrawing.actionsSinceVersion || 0) + 1;
}
// After each save: time for a version? (50 changes, and a minute since
// the last one: a quicker one would be skipped by the server, so it waits
// and is saved with the next save after that)
function maybeSaveVersion(drawing) {
  drawing.changedSinceVersion = true;
  if ((drawing.actionsSinceVersion || 0) >= versionActions && Date.now() - (drawing.versionedAt || 0) > versionGap)
    saveVersion();
}
async function saveVersionNow() {
  await saveNow();
  await saveVersion();
  await openHistory();
}
async function openHistory() {
  if (!currentDrawing) return;
  const dialog = document.getElementById("historyDialog");
  const list = document.getElementById("historyList");
  list.textContent = "Loading…";
  if (!dialog.open) dialog.showModal();
  let versions;
  try {
    versions = currentDrawing.onServer ? await Server.listVersions(currentDrawing.id) : [];
  } catch (problem) {
    list.textContent = friendlyError(problem);
    return;
  }
  await learnPeople(versions.map((v) => v.saved_by));
  await thumbnailAddresses(currentDrawing.id, versions);
  list.innerHTML = "";
  if (versions.length === 0) list.textContent = "No versions yet. One is saved after every 50 changes you make.";
  for (const version of versions) {
    const row = document.createElement("div");
    row.style.cssText = "display: flex; align-items: center; gap: 10px; padding: 6px; border: 1px solid var(--sr-line); border-radius: 10px";
    const picture = document.createElement("img");
    picture.alt = "";
    if (safePicture(version.picture)) picture.src = version.picture;
    picture.style.cssText = "width: 90px; height: 60px; object-fit: contain; background: #eee; border-radius: 6px";
    row.appendChild(picture);
    const words = document.createElement("div");
    words.style.flex = "1";
    words.textContent =
      new Date(version.created_at).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) +
      " · " + nameOf(version.saved_by, "Someone");
    row.appendChild(words);
    const restore = document.createElement("button");
    setIconLabel(restore, "rotate-ccw", "Restore");
    restore.addEventListener("click", function () {
      restoreVersion(version.id);
    });
    row.appendChild(restore);
    list.appendChild(row);
  }
}
// Go back to a version. (It's a normal change: Undo takes it back)
async function restoreVersion(id) {
  if (!(await askYesNo("Go back to this version?", { words: "You can Undo it.", yes: "Go back" }))) return;
  let version;
  try {
    version = await unpackDrawing(currentDrawing.id, await Server.getVersion(id));
  } catch (problem) {
    tellUser("Couldn't open that version", { words: friendlyError(problem) });
    return;
  }
  if (!version) return;
  Object.assign(pictureStore, version.pictures || {});
  // A version of an animation (it only kept one frame): it goes back into
  // the frame you're on, and the other frames stay as they are
  if (version.state.framesLeftOut && animFrames)
    version.state = Object.assign({}, version.state, { frames: framesForState(), frameAt: animAt, fps: animFps });
  const first = stateLayers(version.state)[0];
  if (first && first.image) {
    const img = await loadPicture(first.image);
    fitCanvas(img.width, img.height);
  }
  await restoreState(version.state);
  saveState(); // saved, shown to friends, and Undo can take it back
  document.getElementById("historyDialog").close();
}

// ===== Time-lapse =====
// A small picture of the drawing after each change, since you opened
// it. Played back like a flip book (or saved as a video).
const timelapseFrames = [];
let lastFrameAt = 0;
let frameTimer = null;
function recordFrame() {
  if (currentScreen !== "editor") return;
  const wait = 250 - (Date.now() - lastFrameAt);
  clearTimeout(frameTimer);
  if (wait > 0) {
    frameTimer = setTimeout(recordFrame, wait); // not too often
    return;
  }
  lastFrameAt = Date.now();
  try {
    const picture = makePicture(1);
    const scale = Math.min(1, 480 / picture.width, 360 / picture.height);
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(picture.width * scale));
    small.height = Math.max(1, Math.round(picture.height * scale));
    small.getContext("2d").drawImage(picture, 0, 0, small.width, small.height);
    timelapseFrames.push(small.toDataURL("image/jpeg", 0.75));
    // Very long sessions: keep every other frame (still the whole story)
    if (timelapseFrames.length > 800)
      for (let i = timelapseFrames.length - 1; i > 0; i -= 2) timelapseFrames.splice(i, 1);
  } catch (problem) {
    // a frame can be skipped
  }
}
let timelapseTimer = null;
let timelapseAt = 0;
function openTimelapse() {
  recordFrame();
  document.getElementById("timelapseDialog").showModal();
  timelapseAt = 0;
  showTimelapseFrame();
  document.getElementById("timelapseVideo").style.display =
    window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? "" : "none";
}
function showTimelapseFrame() {
  const image = document.getElementById("timelapseImage");
  if (timelapseFrames.length === 0) {
    document.getElementById("timelapseCount").textContent = "Draw something first.";
    return;
  }
  image.src = timelapseFrames[Math.min(timelapseAt, timelapseFrames.length - 1)];
  document.getElementById("timelapseCount").textContent =
    Math.min(timelapseAt + 1, timelapseFrames.length) + " / " + timelapseFrames.length;
}
function toggleTimelapse() {
  const button = document.getElementById("timelapsePlay");
  if (timelapseTimer) {
    clearInterval(timelapseTimer);
    timelapseTimer = null;
    setIconLabel(button, "play", "Play");
    return;
  }
  if (timelapseAt >= timelapseFrames.length - 1) timelapseAt = 0;
  setIconLabel(button, "pause", "Pause");
  timelapseTimer = setInterval(function () {
    timelapseAt++;
    showTimelapseFrame();
    if (timelapseAt >= timelapseFrames.length - 1) toggleTimelapse();
  }, 1000 / Number(document.getElementById("timelapseSpeed").value));
}
document.getElementById("timelapseDialog").addEventListener("close", function () {
  if (timelapseTimer) toggleTimelapse();
});
// Save the time-lapse as a video file (.webm)
async function saveTimelapseVideo() {
  if (timelapseFrames.length === 0) return;
  const first = await loadPicture(timelapseFrames[0]);
  const screen = document.createElement("canvas");
  screen.width = first.width;
  screen.height = first.height;
  const p = screen.getContext("2d");
  const recorder = new MediaRecorder(screen.captureStream(30), { mimeType: "video/webm" });
  const pieces = [];
  recorder.ondataavailable = function (event) {
    if (event.data.size > 0) pieces.push(event.data);
  };
  const finished = new Promise(function (resolve) {
    recorder.onstop = resolve;
  });
  const button = document.getElementById("timelapseVideo");
  button.disabled = true;
  button.textContent = "Making the video…";
  recorder.start();
  const frameTime = 1000 / Number(document.getElementById("timelapseSpeed").value);
  for (const frame of timelapseFrames) {
    p.fillStyle = "white";
    p.fillRect(0, 0, screen.width, screen.height);
    p.drawImage(await loadPicture(frame), 0, 0, screen.width, screen.height);
    await new Promise((r) => setTimeout(r, frameTime));
  }
  await new Promise((r) => setTimeout(r, 400)); // hold the last picture a moment
  recorder.stop();
  await finished;
  downloadFile(new Blob(pieces, { type: "video/webm" }), saveFileName("-timelapse.webm"));
  button.disabled = false;
  setIconLabel(button, "download", "Save video");
}
