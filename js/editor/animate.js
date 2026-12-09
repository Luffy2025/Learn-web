// Animation: a flip-book. A drawing can have frames; each frame has its
// own drawing on every layer. Text, shapes, photos and stickers stay the
// same in every frame (like a background). Play shows the frames one
// after another; you can save it as a GIF or a video.

// ===== The frames =====
// animFrames is null for a normal drawing (one frame). Otherwise it's a
// list of frames: { pictures: { layer id: its picture } }. The frame
// you're on is the layers themselves (its entry is updated when you
// leave it).
let animFrames = null;
let animAt = 0; // the frame you're on (0 = the first)
let animFps = 8; // frames a second
let animOnion = true; // see the frames before and after, faintly
let animBarOpen = false;
const maxFrames = 24; // (more frames = a lot more space on the server)

function frameCount() {
  return animFrames ? animFrames.length : 1;
}
// The frame you're on, as pictures
function currentFramePictures() {
  const pictures = {};
  for (const layer of drawLayers()) pictures[layer.dataset.id] = layerPicture(layer);
  return pictures;
}
// For undo snapshots: the other frames (the one you're on is the layers)
function framesForState() {
  if (!animFrames) return null;
  return animFrames.map(function (frame, i) {
    return i === animAt ? null : frame.pictures;
  });
}
function sameFrames(a, b) {
  const x = a.frames || null;
  const y = b.frames || null;
  if (!x || !y) return x === y;
  if (x.length !== y.length || a.frameAt !== b.frameAt || a.fps !== b.fps) return false;
  return x.every(function (pictures, i) {
    return pictures === y[i];
  });
}
// After Undo, opening a drawing, etc.: the frames from that snapshot
function framesFromState(state) {
  animFrames = state.frames
    ? state.frames.map(function (pictures) {
        return { pictures: pictures || {} };
      })
    : null;
  animAt = animFrames ? Math.min(state.frameAt || 0, animFrames.length - 1) : 0;
  animFps = state.fps || 8;
  stopPlaying();
  showAnimation();
}
// Back to a normal drawing (a new drawing, or Clear)
function forgetFrames() {
  animFrames = null;
  animAt = 0;
  stopPlaying();
  showAnimation();
}

// Pictures (text) → images the browser has already read, so frames
// change straight away. Kept while they're used.
const frameImages = new Map();
function frameImage(picture) {
  let image = frameImages.get(picture);
  if (!image) {
    image = new Image();
    image.src = picture;
    frameImages.set(picture, image);
  }
  return image;
}
function framePicturesReady(pictures) {
  return Promise.all(
    Object.values(pictures).map(function (picture) {
      const image = frameImage(picture);
      return image.complete ? null : image.decode().catch(function () {});
    }),
  );
}
// Forget images no frame uses any more
function tidyFrameImages() {
  const used = new Set();
  for (const frame of animFrames || []) for (const id in frame.pictures) used.add(frame.pictures[id]);
  for (const picture of frameImages.keys()) if (!used.has(picture)) frameImages.delete(picture);
}

// Drawing with friends? Everyone stays on the same frame (changing
// frames is only for when you're on your own)
function drawingTogether() {
  return typeof live !== "undefined" && live && live.people && live.people.length > 0;
}
function framesLocked() {
  if (!drawingTogether()) return false;
  document.getElementById("homeHint").textContent = "Frames can only be changed when you're drawing on your own.";
  return true;
}

// ===== Changing frames =====
let frameJob = 0;
async function goToFrame(i, keepCurrent, beforeSave) {
  if (!animFrames || i < 0 || i >= animFrames.length || framesLocked()) return;
  if (i === animAt && !keepCurrent) return;
  if (floating) finishSelection();
  stopPlaying();
  if (!keepCurrent) animFrames[animAt] = { pictures: currentFramePictures() };
  animAt = i;
  const job = ++frameJob;
  const pictures = animFrames[i].pictures;
  await framePicturesReady(pictures);
  if (job !== frameJob) return; // (went to another frame while waiting)
  for (const layer of drawLayers()) {
    const p = layer.getContext("2d");
    p.clearRect(0, 0, layer.width, layer.height);
    const picture = pictures[layer.dataset.id];
    if (picture) {
      p.drawImage(frameImage(picture), 0, 0);
      layerPictures.set(layer.dataset.id, picture); // (it's that picture)
    } else layerChanged(layer);
  }
  if (beforeSave) beforeSave();
  saveState();
  showAnimation();
}
function nextFrame(step) {
  if (!animFrames) return;
  goToFrame((animAt + step + animFrames.length) % animFrames.length);
}

// ＋ New frame (empty), or a copy of this one (to change a little)
function addFrame(copy) {
  if (framesLocked()) return;
  if (frameCount() >= maxFrames) {
    document.getElementById("homeHint").textContent = "An animation can have up to " + maxFrames + " frames.";
    return;
  }
  if (floating) finishSelection();
  const now = currentFramePictures();
  if (!animFrames) {
    animFrames = [{ pictures: now }];
    animAt = 0;
  } else animFrames[animAt] = { pictures: now };
  animFrames.splice(animAt + 1, 0, { pictures: copy ? Object.assign({}, now) : {} });
  goToFrame(animAt + 1, true);
}

// Delete the frame you're on
function deleteFrame() {
  if (!animFrames || framesLocked()) return;
  if (floating) finishSelection();
  animFrames.splice(animAt, 1);
  const goTo = Math.min(animAt, animFrames.length - 1);
  if (animFrames.length === 1) {
    // One frame left: a normal drawing again
    animAt = 0;
    goToFrame(0, true, function () {
      animFrames = null;
    });
    return;
  }
  animAt = goTo;
  goToFrame(goTo, true);
}

// Move the frame you're on earlier or later
function moveFrame(step) {
  if (!animFrames || framesLocked()) return;
  const to = animAt + step;
  if (to < 0 || to >= animFrames.length) return;
  animFrames[animAt] = { pictures: currentFramePictures() };
  const frame = animFrames.splice(animAt, 1)[0];
  animFrames.splice(to, 0, frame);
  animAt = to;
  saveState();
  showAnimation();
}

function setFps(fps) {
  animFps = Math.max(1, Math.min(24, Number(fps) || 8));
  if (playing) playAnimation(); // (start again at the new speed)
  saveState();
}
function setOnion(on) {
  animOnion = on;
  showOnion();
}

// ===== The frames bar (under the drawing) =====
function toggleAnimBar() {
  animBarOpen = !animBarOpen;
  if (!animBarOpen) stopPlaying();
  showAnimation();
}
function showAnimation() {
  const bar = document.getElementById("animBar");
  if (!bar) return;
  bar.style.display = animBarOpen ? "flex" : "none";
  document.getElementById("animButton").classList.toggle("on", animBarOpen);
  showOnion();
  if (!animBarOpen) return;
  document.getElementById("animFps").value = String(animFps);
  document.getElementById("animOnionOn").checked = animOnion;
  document.getElementById("animDelete").disabled = !animFrames;
  document.getElementById("animPlay").replaceChildren(iconElement(playing ? "pause" : "play"));
  document.getElementById("animPlay").title = playing ? "Stop" : "Play";
  // A little picture of each frame
  const list = document.getElementById("animFrames");
  const n = frameCount();
  while (list.children.length > n) list.lastChild.remove();
  while (list.children.length < n) {
    const chip = document.createElement("button");
    chip.className = "animChip";
    const preview = document.createElement("canvas");
    const number = document.createElement("span");
    chip.append(preview, number);
    chip.onclick = function () {
      goToFrame(Array.from(list.children).indexOf(chip));
    };
    list.appendChild(chip);
  }
  for (let i = 0; i < n; i++) {
    const chip = list.children[i];
    chip.classList.toggle("on", i === animAt);
    chip.lastChild.textContent = i + 1;
    drawChip(chip.firstChild, i);
  }
  const on = list.children[animAt];
  if (on) on.scrollIntoView({ block: "nearest", inline: "nearest" });
  tidyFrameImages();
}
// After each change: the little picture of the frame you're on
function refreshFrameChip() {
  if (!animBarOpen) return;
  const chip = document.getElementById("animFrames").children[animAt];
  if (chip) drawChip(chip.firstChild, animAt);
}
// A frame's little picture (the frame you're on: straight from the layers)
function drawChip(preview, i) {
  const w = canvas.width;
  const h = canvas.height;
  const scale = Math.min(56 / w, 40 / h);
  preview.width = Math.max(1, Math.round(w * scale));
  preview.height = Math.max(1, Math.round(h * scale));
  const p = preview.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, preview.width, preview.height);
  if (i === animAt) {
    for (const layer of drawLayers()) if (layer.dataset.hidden !== "yes") drawLayerWithLook(p, layer, layer, 0, 0, preview.width, preview.height);
    return;
  }
  const pictures = animFrames[i].pictures;
  framePicturesReady(pictures).then(function () {
    for (const layer of drawLayers()) {
      const picture = pictures[layer.dataset.id];
      if (picture && layer.dataset.hidden !== "yes") drawLayerWithLook(p, frameImage(picture), layer, 0, 0, preview.width, preview.height);
    }
  });
}

// ===== Onion skin: the frame before (red) and after (green), faintly =====
async function showOnion() {
  let onion = document.getElementById("onionSkin");
  const show = animBarOpen && animOnion && animFrames && !playing;
  if (!show) {
    if (onion) onion.style.display = "none";
    return;
  }
  if (!onion) {
    onion = document.createElement("canvas");
    onion.id = "onionSkin";
    onion.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; opacity: 0.35";
  }
  if (stage.firstChild !== onion) stage.insertBefore(onion, stage.firstChild); // behind every layer
  onion.width = canvas.width;
  onion.height = canvas.height;
  onion.style.width = canvas.width + "px";
  onion.style.height = canvas.height + "px";
  onion.style.display = "";
  const at = animAt;
  const p = onion.getContext("2d");
  p.clearRect(0, 0, onion.width, onion.height);
  for (const [i, colour] of [[at - 1, "#e8364b"], [at + 1, "#1fa35b"]]) {
    if (i < 0 || i >= animFrames.length) continue;
    const pictures = animFrames[i].pictures;
    await framePicturesReady(pictures);
    if (at !== animAt || !animFrames) return; // (moved on meanwhile)
    // That frame's layers, all in one colour
    const tint = document.createElement("canvas");
    tint.width = onion.width;
    tint.height = onion.height;
    const t = tint.getContext("2d");
    for (const layer of drawLayers()) {
      const picture = pictures[layer.dataset.id];
      if (picture && layer.dataset.hidden !== "yes") t.drawImage(frameImage(picture), 0, 0);
    }
    t.globalCompositeOperation = "source-in";
    t.fillStyle = colour;
    t.fillRect(0, 0, tint.width, tint.height);
    p.drawImage(tint, 0, 0);
  }
}

// ===== Play =====
let playing = null; // { timer, pictures, at }
// Every frame as a whole picture (with the text, shapes and photos too)
async function animationPictures(sharp) {
  await picturesReady();
  const frames = animFrames || [{ pictures: null }];
  const out = [];
  for (let i = 0; i < frames.length; i++) {
    if (i === animAt || !frames[i].pictures) {
      out.push(makePicture(sharp));
      continue;
    }
    const pictures = frames[i].pictures;
    await framePicturesReady(pictures);
    out.push(
      makePicture(sharp, function (layer) {
        const picture = pictures[layer.dataset.id];
        return picture ? frameImage(picture) : null;
      }),
    );
  }
  return out;
}
async function playAnimation() {
  if (floating) finishSelection();
  stopPlaying();
  if (frameCount() < 2) {
    document.getElementById("homeHint").textContent = "Add a frame (＋) to make it move.";
    return;
  }
  animFrames[animAt] = { pictures: currentFramePictures() };
  const token = {};
  playing = token;
  showAnimation();
  const pictures = await animationPictures(1);
  if (playing !== token) return;
  // Show them on top of the drawing, one after another
  const screen = document.createElement("canvas");
  screen.id = "animScreen";
  screen.width = pictures[0].width;
  screen.height = pictures[0].height;
  screen.style.cssText =
    "position: absolute; left: 0; top: 0; z-index: 60; pointer-events: none; width: " +
    pictures[0].width + "px; height: " + pictures[0].height + "px";
  stage.appendChild(screen);
  let i = 0;
  const show = function () {
    screen.getContext("2d").drawImage(pictures[i], 0, 0);
    i = (i + 1) % pictures.length;
  };
  show();
  token.screen = screen;
  token.timer = setInterval(show, 1000 / animFps);
}
function stopPlaying() {
  if (!playing) return;
  clearInterval(playing.timer);
  if (playing.screen) playing.screen.remove();
  playing = null;
  showAnimation();
}
function togglePlay() {
  if (playing) stopPlaying();
  else playAnimation();
}
// Touching the drawing (or a tool) while it plays: stop
document.addEventListener(
  "pointerdown",
  function (event) {
    if (playing && !event.target.closest("#animBar")) stopPlaying();
  },
  true,
);

// ===== Save as a GIF or a video =====
async function saveAnimation(kind) {
  if (frameCount() < 2) {
    document.getElementById("homeHint").textContent = "Add a frame (＋) first: an animation needs at least 2.";
    return;
  }
  if (floating) finishSelection();
  stopPlaying();
  animFrames[animAt] = { pictures: currentFramePictures() };
  const hint = document.getElementById("homeHint");
  hint.textContent = "Making the " + (kind === "gif" ? "GIF" : "video") + "…";
  let pictures = await animationPictures(1);
  // Not too big (GIFs of big pictures are huge files)
  const biggest = kind === "gif" ? 640 : 1280;
  const scale = Math.min(1, biggest / Math.max(pictures[0].width, pictures[0].height));
  if (scale < 1) pictures = pictures.map((picture) => resizedCopy(picture, scale));
  try {
    if (kind === "gif") {
      await new Promise((r) => setTimeout(r, 30)); // (let the hint show first)
      downloadFile(makeGif(pictures, 1000 / animFps), saveFileName(".gif"));
    } else {
      const video = await makeVideo(pictures, animFps);
      downloadFile(video, saveFileName(video.type.includes("mp4") ? ".mp4" : ".webm"));
    }
    hint.textContent = "Saved!";
  } catch (problem) {
    hint.textContent = "Couldn't make it: " + (problem && problem.message ? problem.message : problem);
  }
}
function resizedCopy(picture, scale) {
  const copy = document.createElement("canvas");
  copy.width = Math.max(1, Math.round(picture.width * scale));
  copy.height = Math.max(1, Math.round(picture.height * scale));
  const p = copy.getContext("2d");
  p.imageSmoothingQuality = "high";
  p.drawImage(picture, 0, 0, copy.width, copy.height);
  return copy;
}
// A video: the browser records a canvas while the frames play (at least
// 3 seconds: short animations play a few times)
function makeVideo(pictures, fps) {
  if (typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream)
    return Promise.reject(new Error("this browser can't make videos. Try GIF."));
  const screen = document.createElement("canvas");
  // (videos need even sizes)
  screen.width = pictures[0].width + (pictures[0].width % 2);
  screen.height = pictures[0].height + (pictures[0].height % 2);
  const p = screen.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, screen.width, screen.height);
  p.drawImage(pictures[0], 0, 0);
  const type = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"].find(function (t) {
    return MediaRecorder.isTypeSupported(t);
  });
  if (!type) return Promise.reject(new Error("this browser can't make videos. Try GIF."));
  const stream = screen.captureStream(fps);
  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4000000 });
  const chunks = [];
  recorder.ondataavailable = function (event) {
    if (event.data.size) chunks.push(event.data);
  };
  const total = pictures.length * Math.max(1, Math.ceil((3 * fps) / pictures.length));
  return new Promise(function (resolve, reject) {
    recorder.onstop = function () {
      stream.getTracks().forEach((track) => track.stop());
      if (!chunks.length) reject(new Error("the video came out empty. Try GIF."));
      else resolve(new Blob(chunks, { type: type.split(";")[0] }));
    };
    recorder.onerror = function (event) {
      reject(event.error || new Error("the video recording stopped"));
    };
    recorder.start();
    let shown = 0;
    const timer = setInterval(function () {
      shown++;
      if (shown >= total) {
        clearInterval(timer);
        recorder.stop();
        return;
      }
      p.drawImage(pictures[shown % pictures.length], 0, 0);
    }, 1000 / fps);
  });
}
