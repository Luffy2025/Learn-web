// Your stickers and doodles (update 23)
//
// Stickers: small pictures made from your drawings (Save Picture → Make a
// sticker: the drawing without the empty space round it), or saved from a
// photo in a chat (hold it → Save as sticker). Up to 40, kept with your
// account. Send one in a chat (the ✏️ button → Send a sticker), or put it
// in a drawing (Insert → Stickers: yours are first).
// Doodles: the ✏️ button in a chat → Draw a doodle: a quick drawing,
// sent as a picture.

let myStickers = []; // [{ id, picture }]

async function loadStickers() {
  if (!currentUser || !Server.myStickers) return;
  try {
    myStickers = await Server.myStickers();
  } catch (problem) {
    myStickers = []; // (no update 23 yet)
  }
  showStickersInEditor();
}

// A picture made into a sticker: the empty (white or see-through) space
// round it cut off, at most 256 pixels, PNG (see-through stays see-through)
async function stickerFromPicture(source) {
  const big = document.createElement("canvas");
  big.width = source.width;
  big.height = source.height;
  const p = big.getContext("2d", { willReadFrequently: true });
  p.drawImage(source, 0, 0);
  const data = p.getImageData(0, 0, big.width, big.height).data;
  let left = big.width, top = big.height, right = -1, bottom = -1;
  for (let y = 0; y < big.height; y++)
    for (let x = 0; x < big.width; x++) {
      const i = (y * big.width + x) * 4;
      const empty = data[i + 3] < 20 || (data[i] > 245 && data[i + 1] > 245 && data[i + 2] > 245);
      if (empty) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  if (right < 0) throw new Error("There's nothing drawn to make a sticker from.");
  const w = right - left + 1;
  const h = bottom - top + 1;
  for (const most of [256, 200, 160, 120]) {
    const k = Math.min(1, most / Math.max(w, h));
    const small = document.createElement("canvas");
    small.width = Math.max(1, Math.round(w * k));
    small.height = Math.max(1, Math.round(h * k));
    small.getContext("2d").drawImage(big, left, top, w, h, 0, 0, small.width, small.height);
    const png = small.toDataURL("image/png");
    if (png.length <= 58000) return png;
    const webp = small.toDataURL("image/webp", 0.8);
    if (webp.startsWith("data:image/webp") && webp.length <= 58000) return webp;
  }
  throw new Error("That's too detailed for a sticker.");
}
async function saveSticker(picture) {
  try {
    await Server.addSticker(picture);
  } catch (problem) {
    throw new Error(/row-level|policy/.test(String(problem && problem.message)) ? "You have 40 stickers, the most you can keep. Delete one first." : /my_stickers/.test(String(problem && problem.message)) ? "Stickers need the server's update 23 first." : friendlyError(problem));
  }
  await loadStickers();
}

// Save Picture → Make a sticker (the drawing you're on)
async function makeStickerFromDrawing() {
  try {
    await picturesReady(); // (export.js)
    await saveSticker(await stickerFromPicture(makePicture(1, null, true)));
  } catch (problem) {
    tellUser("Couldn't make a sticker", { words: problem.message });
    return;
  }
  tellUser("Sticker made!", { words: "Send it in a chat (the pencil button next to the emoji), or find it in Insert → Stickers." });
}
// Hold a photo in a chat → Save as sticker
async function saveChatPhotoAsSticker(message) {
  try {
    const address = await getChatFile(message, message.sender === currentUser.id); // (chat.js)
    const img = new Image();
    img.src = address;
    await img.decode();
    await saveSticker(await stickerFromPicture(img));
  } catch (problem) {
    setChatStatus(problem.message || friendlyError(problem));
    return;
  }
  setChatStatus("Saved to your stickers.");
}

// ----- In a chat: the pencil button (Draw a doodle, Send a sticker) -----
function openDoodleMenu(anchor) {
  showMenu(anchor, [
    { icon: "pencil", label: "Draw a doodle", action: sendDoodle },
    { icon: "sticker", label: "Send a sticker", action: openStickerPicker },
    { icon: "clock", label: "Send later", action: openSendLater }, // (chatextras.js)
  ]);
}
async function sendDoodle() {
  const chatId = openChatId;
  if (chatId === null) return;
  const picture = await drawInWindow({ title: "Draw a doodle", icon: "pencil", words: "A quick drawing to send to " + chatTitle(chats.find((c) => c.id === chatId) || { name: "" }) + ".", send: "Send doodle" }); // (padwindow.js)
  if (!picture || openChatId !== chatId) return;
  await sendPictureToChat(picture, "doodle");
}
// Send a picture (a data: address) as a photo in the open chat
async function sendPictureToChat(address, name) {
  const blob = await (await fetch(address)).blob();
  const ending = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
  await sendChatFile(new File([blob], name + "." + ending, { type: blob.type })); // (chat.js)
}
function openStickerPicker() {
  let dialog = document.getElementById("stickerPickDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "stickerPickDialog";
    dialog.setAttribute("aria-labelledby", "stickerPickTitle");
    dialog.innerHTML =
      '<h3 id="stickerPickTitle"></h3>' +
      '<p class="binWords">Tap one to send it. Make more from your drawings (Save Picture → Make a sticker), or hold a photo in a chat → Save as sticker.</p>' +
      '<div id="stickerPickList" class="stickerGrid"></div>' +
      '<div class="binButtons"><button type="button" id="stickerPickClose">Close</button></div>';
    setIconLabel(dialog.querySelector("#stickerPickTitle"), "sticker", "Your stickers");
    dialog.querySelector("#stickerPickClose").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector("#stickerPickList");
  list.textContent = "";
  for (const s of myStickers) {
    const cell = document.createElement("div");
    cell.className = "stickerCell";
    const b = document.createElement("button");
    b.type = "button";
    b.className = "stickerChoice";
    b.title = "Send this sticker";
    const img = document.createElement("img");
    img.src = s.picture;
    img.alt = "A sticker";
    b.appendChild(img);
    b.addEventListener("click", async function () {
      dialog.close();
      await sendPictureToChat(s.picture, "sticker");
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "roundButton stickerRemove";
    remove.title = "Delete this sticker";
    remove.setAttribute("aria-label", "Delete this sticker");
    remove.appendChild(iconElement("x"));
    remove.addEventListener("click", async function () {
      try {
        await Server.removeSticker(s.id);
      } catch (problem) {
        setChatStatus(friendlyError(problem));
        return;
      }
      await loadStickers();
      openStickerPicker();
    });
    cell.append(b, remove);
    list.appendChild(cell);
  }
  if (!myStickers.length) {
    const none = document.createElement("p");
    none.className = "contestNone";
    none.textContent = "No stickers yet. Open a drawing, then Save Picture → Make a sticker.";
    list.appendChild(none);
  }
  if (!dialog.open) dialog.showModal();
}

// ----- In a drawing: Insert → Stickers (yours first) -----
function showStickersInEditor() {
  const list = document.getElementById("stickerList");
  if (!list) return;
  for (const old of list.querySelectorAll(".myStickerButton")) old.remove();
  for (const s of myStickers.slice().reverse()) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "myStickerButton";
    b.title = "One of your stickers";
    const img = document.createElement("img");
    img.src = s.picture;
    img.alt = "Your sticker";
    b.appendChild(img);
    b.addEventListener("click", () => addPhotoFromAddress(s.picture, "image/png")); // (photos.js)
    list.insertBefore(b, list.firstChild);
  }
}
