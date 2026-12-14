// Your art book: pick some of your drawings and get a PDF "book": a cover
// (its name, "by" you, the date), then one drawing on each page with its
// name, ready to print or give someone. ("Make a book" next to Save all
// on the Home page.)
// Each drawing is opened in turn to make its picture (like Save all,
// saveall.js), then you're back on the Home page. The pages are A4.

const bookPageW = 1240; // the page pictures (A4 at 150 dots an inch)
const bookPageH = 1754;

function openArtBook() {
  const mine = allDrawings.filter((d) => d.owner === currentUser.id);
  const dialog = document.getElementById("artBookDialog");
  const list = document.getElementById("artBookList");
  list.textContent = "";
  document.getElementById("artBookMessage").textContent = "";
  document.getElementById("artBookName").value = document.getElementById("artBookName").value || (currentUser.displayName + "'s art book").slice(0, 40);
  for (const d of mine) {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "profileArtChoice artBookChoice picked";
    choice.dataset.id = d.id;
    choice.setAttribute("aria-pressed", "true");
    const picture = document.createElement("img");
    picture.src = d.picture || "";
    picture.alt = "";
    const name = document.createElement("span");
    name.textContent = d.title || "Untitled";
    const tick = iconElement("check");
    tick.classList.add("artBookTick");
    choice.append(picture, name, tick);
    choice.addEventListener("click", function () {
      const on = !choice.classList.contains("picked");
      choice.classList.toggle("picked", on);
      choice.setAttribute("aria-pressed", String(on));
      showArtBookCount();
    });
    list.appendChild(choice);
  }
  showArtBookCount();
  if (!dialog.open) dialog.showModal();
}
function showArtBookCount() {
  const n = document.querySelectorAll("#artBookList .artBookChoice.picked").length;
  const make = document.getElementById("artBookMake");
  make.disabled = n === 0;
  setIconLabel(make, "file-text", n ? "Make the book (" + n + (n === 1 ? " page)" : " pages)") : "Pick some drawings");
}

async function makeArtBook() {
  const ids = [...document.querySelectorAll("#artBookList .artBookChoice.picked")].map((b) => b.dataset.id);
  if (!ids.length) return;
  const name = document.getElementById("artBookName").value.trim().slice(0, 40) || "My art book";
  document.getElementById("artBookDialog").close();
  const progress = document.getElementById("saveAllProgress");
  const dialog = document.getElementById("saveAllDialog");
  document.getElementById("saveAllTitle").textContent = "Making your book";
  saveAllStop = false; // (saveall.js: its Stop button works here too)
  dialog.showModal();
  const pages = [bookCover(name)];
  for (const [i, id] of ids.entries()) {
    if (saveAllStop) break;
    const d = allDrawings.find((x) => x.id === id);
    if (!d) continue;
    progress.textContent = "Page " + (i + 1) + " of " + ids.length + ": " + d.title;
    try {
      const record = await loadDrawingRecord(d.id); // (files.js)
      if (!record) throw new Error("missing");
      record.fromServer = true;
      await openDrawing(record); // (screens.js: nothing is changed or saved)
      await picturesReady(); // (export.js)
      pages.push(bookPage(makePicture(1, null, true), d.title, i + 1));
    } catch (problem) {
      // (that one's left out)
    }
  }
  clearTimeout(autosaveTimer);
  currentDrawing = null;
  await showHome();
  if (dialog.open) dialog.close();
  document.getElementById("saveAllTitle").textContent = "Saving your drawings";
  const message = document.getElementById("homeMessage");
  if (pages.length < 2) {
    message.textContent = saveAllStop ? "Stopped: no book was made." : "Sorry, the book couldn't be made.";
    return;
  }
  const fileName = (name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "").trim() || "My art book") + ".pdf";
  downloadFile(makeBookPdf(pages), fileName); // (export.js)
  message.textContent = "Your book is ready: " + fileName + " (" + (pages.length - 1) + (pages.length === 2 ? " drawing)." : " drawings).");
}

// The cover: the sunrise colours, the book's name, by you, and the date
function bookCover(name) {
  const page = document.createElement("canvas");
  page.width = bookPageW;
  page.height = bookPageH;
  const p = page.getContext("2d");
  const sky = p.createLinearGradient(0, 0, 0, bookPageH);
  sky.addColorStop(0, "#ff9a76");
  sky.addColorStop(0.55, "#ff6f91");
  sky.addColorStop(1, "#7860d8");
  p.fillStyle = sky;
  p.fillRect(0, 0, bookPageW, bookPageH);
  p.fillStyle = "rgba(255, 255, 255, 0.22)";
  p.beginPath();
  p.arc(bookPageW / 2, bookPageH * 0.36, 300, 0, Math.PI * 2);
  p.fill();
  p.fillStyle = "white";
  p.textAlign = "center";
  p.font = "800 110px Inter, Arial, sans-serif";
  bookLines(p, name, bookPageW - 200, 3).forEach((line, i, all) => p.fillText(line, bookPageW / 2, bookPageH * 0.36 - ((all.length - 1) * 120) / 2 + i * 120 + 40));
  p.font = "600 56px Inter, Arial, sans-serif";
  p.fillText("by " + currentUser.displayName, bookPageW / 2, bookPageH * 0.62);
  p.font = "500 40px Inter, Arial, sans-serif";
  p.fillText(new Date().toLocaleDateString([], { day: "numeric", month: "long", year: "numeric" }), bookPageW / 2, bookPageH * 0.62 + 80);
  p.font = "800 64px Inter, Arial, sans-serif";
  p.fillText("sunrise.", bookPageW / 2, bookPageH - 120);
  return page;
}
// One drawing on a page: its name at the top, the page number at the bottom
function bookPage(picture, title, number) {
  const page = document.createElement("canvas");
  page.width = bookPageW;
  page.height = bookPageH;
  const p = page.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, bookPageW, bookPageH);
  p.fillStyle = "#26273d";
  p.textAlign = "center";
  p.font = "700 64px Inter, Arial, sans-serif";
  p.fillText(String(title || "Untitled").slice(0, 40), bookPageW / 2, 170);
  const room = { x: 100, y: 240, w: bookPageW - 200, h: bookPageH - 420 };
  const k = Math.min(room.w / picture.width, room.h / picture.height);
  const w = picture.width * k;
  const h = picture.height * k;
  const x = room.x + (room.w - w) / 2;
  const y = room.y + (room.h - h) / 2;
  p.drawImage(picture, x, y, w, h);
  p.strokeStyle = "#d9d5ea";
  p.lineWidth = 4;
  p.strokeRect(x, y, w, h);
  p.fillStyle = "#8a87a3";
  p.font = "500 36px Inter, Arial, sans-serif";
  p.fillText(String(number), bookPageW / 2, bookPageH - 90);
  return page;
}
// Split words into lines that fit (at most "most" lines)
function bookLines(p, words, width, most) {
  const lines = [];
  let line = "";
  for (const word of String(words).split(/\s+/)) {
    const next = line ? line + " " + word : word;
    if (p.measureText(next).width > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines.slice(0, most);
}

// A PDF with one picture on each page (A4). The same kind of file as Save
// Picture's PDF (export.js makePdf), with more pages:
//   1 = the document, 2 = the list of pages, then 3 objects for each page
//   (the page, its picture as a JPG, and "draw the picture")
function makeBookPdf(pages) {
  const pageW = "595.28";
  const pageH = "841.89"; // (A4, in points)
  const parts = [];
  const starts = [];
  let length = 0;
  const add = function (piece) {
    const bytes = typeof piece === "string" ? new TextEncoder().encode(piece) : piece;
    parts.push(bytes);
    length += bytes.length;
  };
  const object = function (number, text) {
    starts[number] = length;
    add(number + " 0 obj\n" + text + "\nendobj\n");
  };
  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  const kids = pages.map((_, i) => 3 + i * 3 + " 0 R").join(" ");
  object(2, "<< /Type /Pages /Kids [" + kids + "] /Count " + pages.length + " >>");
  pages.forEach(function (page, i) {
    const n = 3 + i * 3;
    object(n, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + pageW + " " + pageH + "] /Resources << /XObject << /Picture " + (n + 1) + " 0 R >> >> /Contents " + (n + 2) + " 0 R >>");
    const jpg = base64ToBytes(page.toDataURL("image/jpeg", 0.88).split(",")[1]); // (export.js)
    starts[n + 1] = length;
    add((n + 1) + " 0 obj\n<< /Type /XObject /Subtype /Image /Width " + page.width + " /Height " + page.height + " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + jpg.length + " >>\nstream\n");
    add(jpg);
    add("\nendstream\nendobj\n");
    const draw = "q " + pageW + " 0 0 " + pageH + " 0 0 cm /Picture Do Q";
    object(n + 2, "<< /Length " + draw.length + " >>\nstream\n" + draw + "\nendstream");
  });
  const count = 3 + pages.length * 3;
  const tableStart = length;
  let table = "xref\n0 " + count + "\n0000000000 65535 f \n";
  for (let n = 1; n < count; n++) table += String(starts[n]).padStart(10, "0") + " 00000 n \n";
  add(table + "trailer\n<< /Size " + count + " /Root 1 0 R >>\nstartxref\n" + tableStart + "\n%%EOF\n");
  return new Blob(parts, { type: "application/pdf" });
}

document.getElementById("artBookMake").addEventListener("click", makeArtBook);
document.getElementById("artBookCancel").addEventListener("click", () => document.getElementById("artBookDialog").close());
document.getElementById("artBookAll").addEventListener("click", function () {
  const choices = [...document.querySelectorAll("#artBookList .artBookChoice")];
  const allOn = choices.every((c) => c.classList.contains("picked"));
  for (const c of choices) {
    c.classList.toggle("picked", !allOn);
    c.setAttribute("aria-pressed", String(!allOn));
  }
  showArtBookCount();
});
