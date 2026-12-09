// Photos and stickers, Edit photo (crop, remove background) and filters

// ===== Photos and stickers =====
// Both are "image items": a picture inside an item box.
// The pictures themselves are kept in pictureStore, by a name like
// "p1x2y-3". Undo snapshots only need that name, not the picture,
// because pictures are big and there can be lots of snapshots.
const pictureStore = {};
let pictureNumber = 0;

// Keep a picture and give back its name
function storePicture(dataUrl) {
  const id = "p" + Date.now().toString(36) + "-" + ++pictureNumber;
  pictureStore[id] = dataUrl;
  return id;
}

// Build a photo or sticker item and give it back. (Undo uses this too.)
//   imageKind = "photo" or "sticker"
function buildImage(x, y, pictureId, imageKind, width, height) {
  const item = makeItem(x, y);
  item.classList.add("imageItem");
  item.dataset.picture = pictureId;
  item.dataset.imageKind = imageKind;
  // Filters: 100% brightness and contrast, and no blur, = unchanged
  item.dataset.brightness = 100;
  item.dataset.contrast = 100;
  item.dataset.blur = 0;
  item.style.width = width;
  item.style.height = height;

  const img = document.createElement("img");
  img.src = pictureStore[pictureId] || "";
  img.alt = imageKind;
  img.draggable = false; // stop the browser's own picture dragging
  img.style.display = "block";
  img.style.width = "100%";
  img.style.height = "100%";
  img.style.pointerEvents = "none"; // presses go to the item, so you can drag it
  item.insertBefore(img, item.firstChild);
  applyImageLook(item);
  return item;
}

// ===== Edit photo: crop, remove background =====
let photoEdit = null; // { item, original, work, crop: {x,y,w,h}, mode, scale }
// mode: "crop" (the start), "bg" (remove background) or "enhance"
function openPhotoEditor(mode) {
  if (!selectedItem || !selectedItem.classList.contains("imageItem")) return;
  const item = selectedItem;
  loadPicture(pictureStore[item.dataset.picture]).then(function (img) {
    const work = document.createElement("canvas");
    work.width = img.naturalWidth;
    work.height = img.naturalHeight;
    work.getContext("2d").drawImage(img, 0, 0);
    photoEdit = {
      item,
      original: work.getContext("2d").getImageData(0, 0, work.width, work.height),
      work,
      crop: { x: 0, y: 0, w: work.width, h: work.height },
      mode: "crop",
      changedBg: false,
      enhance: { amount: 0, sharp: 0 }, // (see enhance.js)
      enhanceStats: null,
    };
    setPhotoMode(mode || "crop");
    document.getElementById("photoDialog").showModal();
  });
}
function setPhotoMode(mode) {
  photoEdit.mode = mode;
  document.getElementById("cropModeButton").style.fontWeight = mode === "crop" ? "bold" : "normal";
  document.getElementById("bgModeButton").style.fontWeight = mode === "bg" ? "bold" : "normal";
  document.getElementById("bgOptions").style.display = mode === "bg" ? "" : "none";
  document.getElementById("enhanceModeButton").style.fontWeight = mode === "enhance" ? "bold" : "normal";
  document.getElementById("enhanceOptions").style.display = mode === "enhance" ? "" : "none";
  // Enhance: start with a good amount, so one click does it
  if (mode === "enhance" && !enhancing()) {
    document.getElementById("enhanceAmount").value = 80;
    document.getElementById("enhanceSharp").value = 50;
    photoEdit.enhance = { amount: 0.8, sharp: 0.5 };
    document.getElementById("enhanceAmountShow").textContent = 80;
    document.getElementById("enhanceSharpShow").textContent = 50;
  }
  document.getElementById("photoHelp").textContent =
    mode === "crop"
      ? "Drag the box to move it, or drag its corners to change what's kept."
      : mode === "enhance"
        ? "Clearer light, livelier colours and sharper edges. Change how much with the sliders; hold Compare to see the original."
        : "Click the background. Similar colours joined to where you click disappear. Click more spots to remove more. (Works best on plain backgrounds.)";
  drawPhotoEdit();
}
// Show the photo (shrunk to fit), with the crop box over it
function drawPhotoEdit() {
  const view = document.getElementById("photoCanvas");
  const work = photoEdit.work;
  const scale = Math.min(1, 520 / work.width, 360 / work.height);
  photoEdit.scale = scale;
  view.width = Math.round(work.width * scale);
  view.height = Math.round(work.height * scale);
  const p = view.getContext("2d");
  p.clearRect(0, 0, view.width, view.height);
  p.drawImage(work, 0, 0, view.width, view.height);
  if (enhancing() && !photoEdit.showOriginal) enhancePreview(view); // (enhance.js)
  const c = photoEdit.crop;
  // Darken what will be cut off
  p.fillStyle = "rgba(0, 0, 0, 0.45)";
  p.fillRect(0, 0, view.width, c.y * scale);
  p.fillRect(0, (c.y + c.h) * scale, view.width, view.height);
  p.fillRect(0, c.y * scale, c.x * scale, c.h * scale);
  p.fillRect((c.x + c.w) * scale, c.y * scale, view.width, c.h * scale);
  if (photoEdit.mode === "crop") {
    p.strokeStyle = "white";
    p.lineWidth = 2;
    p.strokeRect(c.x * scale, c.y * scale, c.w * scale, c.h * scale);
    p.fillStyle = "white";
    for (const [cx, cy] of [[c.x, c.y], [c.x + c.w, c.y], [c.x, c.y + c.h], [c.x + c.w, c.y + c.h]])
      p.fillRect(cx * scale - 5, cy * scale - 5, 10, 10);
  }
}
function resetPhotoEdit() {
  const work = photoEdit.work;
  work.getContext("2d").putImageData(photoEdit.original, 0, 0);
  photoEdit.crop = { x: 0, y: 0, w: work.width, h: work.height };
  photoEdit.changedBg = false;
  photoEdit.enhance = { amount: 0, sharp: 0 };
  photoEdit.enhanceStats = null;
  document.getElementById("enhanceAmount").value = 0;
  document.getElementById("enhanceSharp").value = 0;
  document.getElementById("enhanceAmountShow").textContent = 0;
  document.getElementById("enhanceSharpShow").textContent = 0;
  drawPhotoEdit();
}
document.getElementById("bgTolerance").addEventListener("input", function () {
  document.getElementById("bgToleranceShow").textContent = this.value;
});
// Pressing on the photo: crop (move the box or a corner), or remove background
(function () {
  const view = document.getElementById("photoCanvas");
  let dragging = null;
  function photoSpot(event) {
    const r = view.getBoundingClientRect();
    return {
      x: ((event.clientX - r.left) * (view.width / r.width)) / photoEdit.scale,
      y: ((event.clientY - r.top) * (view.height / r.height)) / photoEdit.scale,
    };
  }
  view.addEventListener("pointerdown", function (event) {
    if (!photoEdit) return;
    const s = photoSpot(event);
    if (photoEdit.mode === "bg") {
      removeBackgroundAt(Math.floor(s.x), Math.floor(s.y));
      return;
    }
    const c = photoEdit.crop;
    const near = 14 / photoEdit.scale;
    let corner = null;
    for (const [name, cx, cy] of [["tl", c.x, c.y], ["tr", c.x + c.w, c.y], ["bl", c.x, c.y + c.h], ["br", c.x + c.w, c.y + c.h]])
      if (Math.abs(s.x - cx) < near && Math.abs(s.y - cy) < near) corner = name;
    const inside = s.x > c.x && s.x < c.x + c.w && s.y > c.y && s.y < c.y + c.h;
    if (!corner && !inside) return;
    dragging = { corner, start: s, crop: Object.assign({}, c) };
    view.setPointerCapture(event.pointerId);
  });
  view.addEventListener("pointermove", function (event) {
    if (!dragging) return;
    const s = photoSpot(event);
    const dx = s.x - dragging.start.x;
    const dy = s.y - dragging.start.y;
    const W = photoEdit.work.width;
    const H = photoEdit.work.height;
    const o = dragging.crop;
    let { x, y, w, h } = o;
    const smallest = 10;
    if (!dragging.corner) {
      x = Math.max(0, Math.min(W - w, o.x + dx));
      y = Math.max(0, Math.min(H - h, o.y + dy));
    } else {
      if (dragging.corner.includes("l")) {
        x = Math.max(0, Math.min(o.x + o.w - smallest, o.x + dx));
        w = o.x + o.w - x;
      } else {
        w = Math.max(smallest, Math.min(W - o.x, o.w + dx));
      }
      if (dragging.corner.includes("t")) {
        y = Math.max(0, Math.min(o.y + o.h - smallest, o.y + dy));
        h = o.y + o.h - y;
      } else {
        h = Math.max(smallest, Math.min(H - o.y, o.h + dy));
      }
    }
    photoEdit.crop = { x, y, w, h };
    drawPhotoEdit();
  });
  view.addEventListener("pointerup", function () {
    dragging = null;
  });
})();
// Remove background: make the area joined to (x, y), with colours like
// the one there, see-through
function removeBackgroundAt(x, y) {
  const work = photoEdit.work;
  const w = work.width;
  const h = work.height;
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const p = work.getContext("2d");
  const image = p.getImageData(0, 0, w, h);
  const dots = image.data;
  const s = (y * w + x) * 4;
  const from = [dots[s], dots[s + 1], dots[s + 2]];
  const tolerance = Number(document.getElementById("bgTolerance").value);
  function alike(i) {
    return (
      dots[i + 3] > 0 &&
      Math.abs(dots[i] - from[0]) + Math.abs(dots[i + 1] - from[1]) + Math.abs(dots[i + 2] - from[2]) <=
        tolerance * 2
    );
  }
  const done = new Uint8Array(w * h);
  const todo = [y * w + x];
  while (todo.length > 0) {
    const n = todo.pop();
    if (done[n]) continue;
    done[n] = 1;
    if (!alike(n * 4)) continue;
    dots[n * 4 + 3] = 0; // see-through
    const nx = n % w;
    if (nx > 0) todo.push(n - 1);
    if (nx < w - 1) todo.push(n + 1);
    if (n >= w) todo.push(n - w);
    if (n < w * (h - 1)) todo.push(n + w);
  }
  p.putImageData(image, 0, 0);
  photoEdit.changedBg = true;
  photoEdit.enhanceStats = null; // (the photo changed: look at it again)
  drawPhotoEdit();
}
// Apply: the photo becomes the cropped (and cut-out) picture
function applyPhotoEdit() {
  if (enhancing()) enhanceFullPhoto(); // (enhance.js)
  const { item, work, crop } = photoEdit;
  const out = document.createElement("canvas");
  out.width = Math.max(1, Math.round(crop.w));
  out.height = Math.max(1, Math.round(crop.h));
  out.getContext("2d").drawImage(work, crop.x, crop.y, crop.w, crop.h, 0, 0, out.width, out.height);
  // See-through parts need PNG; otherwise WebP (or JPG) is smaller
  const picture = photoPicture(out, photoEdit.changedBg || pictureStore[item.dataset.picture].startsWith("data:image/png"));
  const name = storePicture(picture);
  item.dataset.picture = name;
  item.querySelector("img").src = picture;
  // Keep its width; the height follows the new shape
  const width = parseFloat(item.style.width);
  item.style.height = (width * out.height) / out.width + "px";
  document.getElementById("photoDialog").close();
  photoEdit = null;
  updateAllBorders();
  saveState();
}

// Show a photo or sticker with its filters. CSS has filters built in
function applyImageLook(item) {
  item.querySelector("img").style.filter =
    "brightness(" +
    item.dataset.brightness +
    "%) contrast(" +
    item.dataset.contrast +
    "%) blur(" +
    item.dataset.blur +
    "px)";
}

// Insert → Photo: you picked a picture file
document
  .getElementById("photoInput")
  .addEventListener("change", function () {
    const file = this.files[0];
    this.value = ""; // so picking the same photo again still works
    if (file) addPhotoFile(file);
  });

// Read a picture file (from the Photo button, or dropped on the canvas)
//   dropX, dropY = where it was dropped (leave out = middle of the canvas)
function addPhotoFile(file, dropX, dropY) {
  const reader = new FileReader();
  reader.onload = function () {
    addPhotoFromAddress(reader.result, file.type, dropX, dropY);
  };
  reader.readAsDataURL(file);
}

// Load a picture from an address (a file we read, or a picture
// from a website), make it a photo item, and put it on the canvas.
//   fromWeb = true when it's on another website
// A photo as a picture: PNG if it has see-through parts, otherwise WebP
// (a third smaller than JPG, and it looks the same), or JPG if this
// browser can't make WebP
function photoPicture(canvas, seeThrough) {
  if (seeThrough) return canvas.toDataURL("image/png");
  const webp = canvas.toDataURL("image/webp", 0.85);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.9);
}

function addPhotoFromAddress(address, fileType, dropX, dropY, fromWeb) {
  const img = new Image();
  // Ask the website for permission to copy the picture's pixels.
  // Without it the browser lets us show the picture but not save it,
  // so Save Picture and autosave would stop working
  if (fromWeb) img.crossOrigin = "anonymous";
  img.onload = function () {
    // Big photos (like 4000 pixels across from a phone camera) are
    // shrunk to at most 1280 pixels, so they don't fill up your storage
    const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(img.width * scale));
    small.height = Math.max(1, Math.round(img.height * scale));
    const pen = small.getContext("2d");
    pen.drawImage(img, 0, 0, small.width, small.height);
    // PNG and GIF can have see-through parts, so keep them as PNG.
    // Other photos become JPG, which is much smaller.
    // (Pictures from websites often don't say what they are, so for
    // those we look for see-through pixels instead)
    let keepSeeThrough =
      fileType === "image/png" || fileType === "image/gif";
    if (!fileType) {
      const dots = pen.getImageData(0, 0, small.width, small.height).data;
      for (let i = 3; i < dots.length; i += 4) {
        if (dots[i] < 255) {
          keepSeeThrough = true;
          break;
        }
      }
    }
    const dataUrl = photoPicture(small, keepSeeThrough);
    document.getElementById("insertHint").textContent = "";
    addPhoto(storePicture(dataUrl), small.width, small.height, dropX, dropY);
  };
  img.onerror = function () {
    document.getElementById("insertHint").textContent = fromWeb
      ? "That website won't let Sunrise copy its picture. Right-click the picture, choose \"Save image as\", then drag the saved file onto the canvas."
      : "Sorry, Sunrise can't open that kind of file. Try a JPG or PNG photo.";
  };
  img.src = address;
}

// ----- Drag a picture onto the canvas -----
// Works with picture files from your computer and pictures dragged
// from another website (in another browser tab or window).
// When you drag something, the browser tells us what kinds of things
// it's carrying ("Files", a web address, ...) but not the things
// themselves until you let go
function isDraggingPicture(event) {
  const kinds = Array.from(event.dataTransfer.types);
  return kinds.includes("Files") || kinds.includes("text/uri-list");
}

// Stop the browser from opening a dropped picture in place of
// Sunrise (you'd lose your place) when you miss the canvas
for (const what of ["dragover", "drop"]) {
  document.addEventListener(what, function (event) {
    if (isDraggingPicture(event)) event.preventDefault();
  });
}

const dropBox = document.getElementById("canvasBox");
dropBox.addEventListener("dragover", function (event) {
  if (currentScreen !== "editor" || !isDraggingPicture(event)) return;
  event.preventDefault(); // = "yes, you can drop here"
  event.dataTransfer.dropEffect = "copy";
  dropBox.style.outline = "4px dashed #ff7e5f";
  dropBox.style.outlineOffset = "-6px";
  document.getElementById("insertHint").textContent =
    "Let go to put the picture here.";
});

function endDropLook() {
  dropBox.style.outline = "";
  document.getElementById("insertHint").textContent = "";
}
dropBox.addEventListener("dragleave", function (event) {
  // dragleave also happens when moving over an item on the canvas,
  // so only end it when the mouse really left the canvas
  if (!dropBox.contains(event.relatedTarget)) endDropLook();
});

dropBox.addEventListener("drop", function (event) {
  if (currentScreen !== "editor" || !isDraggingPicture(event)) return;
  event.preventDefault(); // don't let the browser open the picture
  endDropLook();
  // Where it was dropped, measured from the canvas's top-left corner
  const { x: dropX, y: dropY } = canvasPoint(event); // (right even if the view is turned)
  const data = event.dataTransfer;

  // 1. A picture file (from your computer. Some browsers also send
  //    pictures from websites as files)
  const file = Array.from(data.files).find(function (f) {
    return f.type.startsWith("image/");
  });
  if (file) {
    addPhotoFile(file, dropX, dropY);
    return;
  }

  // 2. A picture from a website
  const address = droppedPictureAddress(data);
  if (!address) {
    document.getElementById("insertHint").textContent =
      "That isn't a picture. Try dragging a photo or a picture file.";
    return;
  }
  document.getElementById("insertHint").textContent =
    "Getting the picture...";
  addPhotoFromAddress(
    address,
    "",
    dropX,
    dropY,
    !address.startsWith("data:"),
  );
});

// The web address of a picture dragged from a website (or "").
// The dragged HTML has the <img> itself, which is best, because
// dragging a picture that's also a link sends the link's address as
// the "uri"
function droppedPictureAddress(data) {
  let address = "";
  const html = data.getData("text/html");
  if (html) {
    const found = new DOMParser()
      .parseFromString(html, "text/html")
      .querySelector("img[src]");
    if (found) address = found.getAttribute("src");
  }
  if (!address) {
    // A list of addresses, one per line. Lines starting with # are notes
    address =
      data
        .getData("text/uri-list")
        .split(/\r?\n/)
        .find(function (line) {
          return line && !line.startsWith("#");
        }) || "";
  }
  return /^(https?:|data:image\/)/i.test(address) ? address : "";
}

// Put a photo on the canvas, shrunk to fit inside 60% of the canvas
// you can see. It goes in the middle, or with its middle where it was
// dropped (dropX, dropY)
function addPhoto(pictureId, width, height, dropX, dropY) {
  const area = areaSize();
  const scale = Math.min(1, (area.w * 0.6) / width, (area.h * 0.6) / height);
  const w = width * scale;
  const h = height * scale;
  const middleX = dropX === undefined ? area.w / 2 : dropX;
  const middleY = dropY === undefined ? area.h / 2 : dropY;
  const item = buildImage(
    middleX - w / 2,
    middleY - h / 2,
    pictureId,
    "photo",
    w + "px",
    h + "px",
  );
  setTool("cursor");
  selectItem(item);
  saveState(); // remember it for Undo
}

// The stickers you can pick from (they're emoji, the little pictures
// your phone or computer already has)
const stickers = [
  "😀",
  "😂",
  "😍",
  "😎",
  "🥳",
  "🤔",
  "😢",
  "😡",
  "👍",
  "👏",
  "🙌",
  "❤️",
  "⭐",
  "🌟",
  "🔥",
  "🎉",
  "🎈",
  "🎂",
  "🎁",
  "🏆",
  "🌈",
  "☀️",
  "🌙",
  "⛅",
  "🌸",
  "🌻",
  "🌳",
  "🐶",
  "🐱",
  "🦄",
  "🐼",
  "🍕",
  "🍦",
  "⚽",
  "🎨",
  "✏️",
  "📚",
  "🚀",
  "💡",
  "✅",
  "❌",
  "❓",
];
for (const emoji of stickers) {
  const button = document.createElement("button");
  button.textContent = emoji;
  button.title = "Sticker";
  button.style.fontSize = "22px";
  button.style.padding = "0 4px";
  button.addEventListener("click", function () {
    startPlacing("sticker:" + emoji);
  });
  document.getElementById("stickerList").appendChild(button);
}

// Stickers button: show or hide the sticker list
function toggleStickers() {
  const list = document.getElementById("stickerList");
  const showing = list.style.display === "flex";
  list.style.display = showing ? "none" : "flex";
  document.getElementById("stickerButton").style.fontWeight = showing
    ? "normal"
    : "bold";
}

// Turn an emoji into a picture. Each device draws emoji a bit
// differently, so making a picture keeps it looking the same
// everywhere (and in saved pictures)
const stickerPictureIds = {}; // emoji → picture name, so each is only made once
function stickerPicture(emoji) {
  if (
    stickerPictureIds[emoji] &&
    pictureStore[stickerPictureIds[emoji]]
  ) {
    return stickerPictureIds[emoji];
  }
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 160;
  const p = c.getContext("2d");
  p.font =
    "128px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif";
  p.textAlign = "center";
  p.textBaseline = "middle";
  p.fillText(emoji, 80, 88);
  stickerPictureIds[emoji] = storePicture(c.toDataURL("image/png"));
  return stickerPictureIds[emoji];
}

// Sticker + click on the canvas: put the sticker there (80 x 80)
function makeSticker(emoji, x, y) {
  const item = buildImage(
    x - 40,
    y - 40,
    stickerPicture(emoji),
    "sticker",
    "80px",
    "80px",
  );
  setTool("cursor");
  selectItem(item);
  saveState(); // remember it for Undo
}

// ===== Filters (Properties panel, photos and stickers) =====
// Each slider changes one filter on the selected photo or sticker
const filterSliders = {
  brightness: document.getElementById("filterBrightness"),
  contrast: document.getElementById("filterContrast"),
  blur: document.getElementById("filterBlur"),
};
for (const name in filterSliders) {
  const slider = filterSliders[name];
  slider.addEventListener("input", function () {
    document.getElementById(slider.id + "Show").textContent =
      slider.value;
    if (
      selectedItem === null ||
      !selectedItem.classList.contains("imageItem")
    )
      return;
    selectedItem.dataset[name] = slider.value;
    applyImageLook(selectedItem);
  });
  slider.addEventListener("change", saveState); // let go = one Undo step
}

// Reset filters: back to how the photo or sticker was
document
  .getElementById("filterReset")
  .addEventListener("click", function () {
    if (
      selectedItem === null ||
      !selectedItem.classList.contains("imageItem")
    )
      return;
    selectedItem.dataset.brightness = 100;
    selectedItem.dataset.contrast = 100;
    selectedItem.dataset.blur = 0;
    applyImageLook(selectedItem);
    showItemFilters();
    saveState();
  });

// Show the selected photo's or sticker's filters on the sliders
function showItemFilters() {
  for (const name in filterSliders) {
    filterSliders[name].value = selectedItem.dataset[name];
    document.getElementById(filterSliders[name].id + "Show").textContent =
      selectedItem.dataset[name];
  }
}

// Save Picture can't use the CSS filters, so it does the same maths
// itself, dot by dot. Gives back { canvas, extra }: the filtered
// picture at its size on screen, with "extra" pixels of room round
// the edge, because blur spreads out past the picture's edge.
function filteredPicture(item) {
  const w = Math.max(1, Math.round(parseFloat(item.style.width)));
  const h = Math.max(1, Math.round(parseFloat(item.style.height)));
  const blur = Number(item.dataset.blur || 0);
  const extra = Math.ceil(blur * 2);
  const c = document.createElement("canvas");
  c.width = w + extra * 2;
  c.height = h + extra * 2;
  const p = c.getContext("2d");
  p.drawImage(item.querySelector("img"), extra, extra, w, h);

  const brightness = Number(item.dataset.brightness || 100) / 100;
  const contrast = Number(item.dataset.contrast || 100) / 100;
  if (brightness === 1 && contrast === 1 && blur === 0)
    return { canvas: c, extra: extra };

  const data = p.getImageData(0, 0, c.width, c.height);
  const dots = data.data; // red, green, blue, see-through-ness, red, green...
  for (let i = 0; i < dots.length; i += 4) {
    for (let k = 0; k < 3; k++) {
      // red, green and blue (not see-through-ness)
      // Brightness: multiply (200% = twice as bright). 255 is the most
      let value = Math.min(255, dots[i + k] * brightness);
      // Contrast: push colours away from middle grey (or towards it)
      value = (value - 127.5) * contrast + 127.5;
      dots[i + k] = value; // this kind of list keeps it between 0 and 255 itself
    }
  }
  if (blur > 0)
    blurDots(dots, c.width, c.height, Math.max(1, Math.round(blur)));
  p.putImageData(data, 0, 0);
  return { canvas: c, extra: extra };
}

// Blur: each dot becomes the average of the dots around it.
// Doing a "box average" 3 times, across then down, looks like a
// smooth (Gaussian) blur, like the CSS one.
// First, colours are multiplied by how solid the dot is, so
// see-through dots don't add a dark edge.
function blurDots(dots, w, h, radius) {
  let a = new Float32Array(dots.length);
  let b = new Float32Array(dots.length);
  for (let i = 0; i < dots.length; i += 4) {
    const solid = dots[i + 3] / 255;
    a[i] = dots[i] * solid;
    a[i + 1] = dots[i + 1] * solid;
    a[i + 2] = dots[i + 2] * solid;
    a[i + 3] = dots[i + 3];
  }
  for (let pass = 0; pass < 3; pass++) {
    boxAverage(a, b, w, h, radius, true); // across
    boxAverage(b, a, w, h, radius, false); // down
  }
  for (let i = 0; i < dots.length; i += 4) {
    const solid = a[i + 3] / 255;
    dots[i] = solid > 0 ? a[i] / solid : 0;
    dots[i + 1] = solid > 0 ? a[i + 1] / solid : 0;
    dots[i + 2] = solid > 0 ? a[i + 2] / solid : 0;
    dots[i + 3] = a[i + 3];
  }
}

// One box average, along every row (across = true) or column.
// A running total slides along, so it's quick even for big pictures
function boxAverage(from, to, w, h, radius, across) {
  const size = radius * 2 + 1;
  const lines = across ? h : w;
  const length = across ? w : h;
  const step = across ? 4 : w * 4; // how far to the next dot along the line
  for (let line = 0; line < lines; line++) {
    const start = across ? line * w * 4 : line * 4;
    for (let k = 0; k < 4; k++) {
      let total = 0;
      for (let i = 0; i <= radius && i < length; i++)
        total += from[start + i * step + k];
      for (let i = 0; i < length; i++) {
        to[start + i * step + k] = total / size;
        if (i + radius + 1 < length)
          total += from[start + (i + radius + 1) * step + k];
        if (i - radius >= 0)
          total -= from[start + (i - radius) * step + k];
      }
    }
  }
}
