// Save Picture: PNG, JPG, PDF and SVG

// ===== Save Picture and the Export panel =====
let exportPicture = null; // the full-size picture, while the panel is open
let exportFile = null; // that picture as a file (a "Blob"), in the picked type
let exportUrl = null; // a short link to exportFile, for the preview and download

// Save Picture button (or Ctrl+S): make the picture and open the Export panel
async function savePicture() {
  if (document.getElementById("exportDialog").open) return; // already open
  await picturesReady();
  if (document.getElementById("exportDialog").open) return; // opened while we waited
  exportPicture = makePicture(exportSharpness(), null, true);
  updateExportPreview();
  document.getElementById("exportDialog").showModal();
  document.getElementById("exportButton").focus();
}

// Turn the picture into the picked type, and show it in the preview.
// The preview is the real file, so for JPG you see what JPG looks like.
function updateExportPreview() {
  const format = saveFormats[document.getElementById("saveFormat").value];
  exportFile = format.make(exportPicture);
  if (exportUrl) URL.revokeObjectURL(exportUrl); // forget the old one
  exportUrl = URL.createObjectURL(exportFile);
  // A PDF can't be shown in a picture box, so show the picture inside it
  document.getElementById("exportPreview").src = format.preview
    ? format.preview(exportPicture)
    : exportUrl;

  const bytes = exportFile.size;
  const size =
    bytes < 1024 * 1024
      ? Math.max(1, Math.round(bytes / 1024)) + " KB"
      : (bytes / 1024 / 1024).toFixed(1) + " MB";
  document.getElementById("exportInfo").textContent =
    saveFileName(format.ending) +
    " · " +
    exportPicture.width +
    " × " +
    exportPicture.height +
    " pixels · " +
    size;
}
// Picking a different type updates the preview straight away
document
  .getElementById("saveFormat")
  .addEventListener("change", updateExportPreview);
// Graphic: 1 = Normal, 2 = High, 3 = Best
function exportSharpness() {
  return Number(document.getElementById("saveQuality").value) || 1;
}
// Picking a different Graphic makes the picture again at that size
document.getElementById("saveQuality").addEventListener("change", function () {
  if (!document.getElementById("exportDialog").open) return;
  exportPicture = makePicture(exportSharpness(), null, true);
  updateExportPreview();
});

// Export (yes = true) or Discard (yes = false)
function closeExportDialog(yes) {
  if (yes) {
    const format =
      saveFormats[document.getElementById("saveFormat").value];
    downloadFile(exportFile, saveFileName(format.ending)); // like sunrise-2026-11-15-1430.png
    showSavedMessage();
  }
  document.getElementById("exportDialog").close();
}

// Download a file (a Blob) with this name
function downloadFile(file, name) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.download = name;
  link.href = url;
  link.click(); // pretend to click it
  // Forget the link a bit later (straight away can stop the download)
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 30000);
}

// However the panel closes (Export, Discard or Escape), forget the
// picture, because a big picture takes up a lot of memory
document
  .getElementById("exportDialog")
  .addEventListener("close", function () {
    exportPicture = null;
    exportFile = null;
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = null;
    document.getElementById("exportPreview").removeAttribute("src");
  });

// Turn a "data:" link (a picture written as text) into a file (a Blob)
function dataUrlToBlob(dataUrl) {
  const comma = dataUrl.indexOf(",");
  const type = dataUrl.slice(5, dataUrl.indexOf(";"));
  return new Blob([base64ToBytes(dataUrl.slice(comma + 1))], {
    type: type,
  });
}

// base64 is a way of writing bytes as letters. Turn it back into bytes
function base64ToBytes(base64) {
  const letters = atob(base64);
  const bytes = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++)
    bytes[i] = letters.charCodeAt(i);
  return bytes;
}

// Wait until every photo and sticker has finished loading.
// A picture that was only just added can take a moment, and drawing
// it before then would leave a blank space.
function picturesReady() {
  return Promise.all(
    Array.from(
      document.querySelectorAll(".imageItem img"),
      function (img) {
        return img.decode().catch(function () {}); // a broken picture: carry on anyway
      },
    ).concat([fontsReady()]), // (and any Google Fonts the text uses)
  );
}

// Make the full-size picture: the drawing, with a white background,
// and the text boxes and shapes painted on top.
// Text boxes and shapes aren't part of the canvas, so we make a copy
// of the drawing and paint them onto the copy.
//   sharp = how many times bigger to draw it (1 = Normal, 2 = High,
//           3 = Best). Everything is drawn again at that size, so text,
//           shapes and photos stay crisp
// (layerFor: for animation frames, what to draw for each layer instead)
//   seeThrough = keep a see-through background see-through (PNG, WebP,
//           SVG). Without it, a see-through drawing gets white behind
function makePicture(sharp, layerFor, seeThrough) {
  sharp = sharp || 1;
  // Only save the drawing's area: the page, or the part of the canvas
  // you can see (the canvas can be bigger than its box, see fitCanvas)
  const area = areaSize();
  const copy = document.createElement("canvas");
  copy.width = Math.round(area.w * sharp);
  copy.height = Math.round(area.h * sharp);
  copy.logicalWidth = area.w; // the size it is on screen
  copy.logicalHeight = area.h;
  const copyPen = copy.getContext("2d");
  copyPen.scale(sharp, sharp); // draw everything that many times bigger
  copyPen.imageSmoothingQuality = "high";
  // The drawing is see-through where nothing is drawn (or where it was
  // erased), so give the saved picture its background first (the paper's
  // colour; none for a see-through drawing, see paperColour)
  const paper = paperColour === "transparent" ? (seeThrough ? null : "white") : paperColour;
  if (paper) {
    copyPen.fillStyle = paper;
    copyPen.fillRect(0, 0, area.w, area.h);
  }
  copy.seeThrough = !paper;

  // Go through layers and items in order, so ones on top stay on top
  for (const item of stackItems()) {
    if (item.classList.contains("drawLayer")) {
      const source = layerFor ? layerFor(item) : item;
      if (item.dataset.hidden !== "yes" && source) drawLayerWithLook(copyPen, source, item);
      continue;
    }
    // If the item is rotated, rotate the pen the same way around the
    // item's middle. save() and restore() put the pen back after
    copyPen.save();
    copyPen.globalAlpha = itemOpacity(item) / 100; // (an item's own see-through-ness)
    const middleX = parseFloat(item.style.left) + item.offsetWidth / 2;
    const middleY = parseFloat(item.style.top) + item.offsetHeight / 2;
    copyPen.translate(middleX, middleY);
    copyPen.rotate((Number(item.dataset.angle || 0) * Math.PI) / 180);
    copyPen.translate(-middleX, -middleY);

    if (item.classList.contains("shapeItem")) {
      drawShapeOnto(copyPen, item);
    } else if (item.classList.contains("imageItem")) {
      drawImageOnto(copyPen, item);
    } else {
      drawTextOnto(copyPen, item);
    }
    copyPen.restore();
  }

  return copy;
}

// The picture types you can save as (picked in the Export panel):
//   PNG  keeps every pixel exactly, so lines and text stay sharp
//   JPG  makes a smaller file, but blurs sharp edges a little
//   WebP makes the smallest file, with very little blur
//   PDF  for printing. The picture goes on a page the same size as it
//   SVG  shapes and text are saved as shapes and text (not dots), so
//        they stay sharp however much you zoom in. Brush drawing,
//        photos and stickers go inside it as pictures.
// 0.92 is the quality for JPG, WebP and the picture in a PDF
// (1 = best, 0 = worst). The white background matters most for JPG,
// which can't be see-through, so empty spots would otherwise be black.
//
//   ending  = the end of the file name
//   make    = makes the file from the picture
//   preview = (PDF only) what to show in the preview box
const saveFormats = {
  png: {
    ending: ".png",
    make: function (p) {
      return dataUrlToBlob(p.toDataURL("image/png"));
    },
  },
  jpg: {
    ending: ".jpg",
    make: function (p) {
      return dataUrlToBlob(onWhite(p).toDataURL("image/jpeg", 0.92)); // (JPG can't be see-through)
    },
  },
  webp: {
    ending: ".webp",
    make: function (p) {
      return dataUrlToBlob(p.toDataURL("image/webp", 0.92));
    },
  },
  pdf: {
    ending: ".pdf",
    make: makePdf,
    preview: function (p) {
      return onWhite(p).toDataURL("image/jpeg", 0.92);
    },
  },
  svg: { ending: ".svg", make: makeSvg },
};

// ===== PDF =====
// A PDF is a list of numbered "objects" that point to each other:
//   1 = the document, 2 = the list of pages, 3 = our one page,
//   4 = the picture (as a JPG), 5 = the instruction "draw the picture"
// At the end there's a table saying where each object starts in the
// file (counted in bytes), so PDF readers can jump straight to it.
// The page is sized so it prints the same size it looks on screen:
// screens use 96 dots per inch, PDFs use 72 points per inch.
// A see-through picture with white behind it (for JPG and PDF)
function onWhite(picture) {
  if (!picture.seeThrough) return picture;
  const out = document.createElement("canvas");
  out.width = picture.width;
  out.height = picture.height;
  out.logicalWidth = picture.logicalWidth;
  out.logicalHeight = picture.logicalHeight;
  const p = out.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, out.width, out.height);
  p.drawImage(picture, 0, 0);
  return out;
}
function makePdf(picture) {
  picture = onWhite(picture);
  const jpg = base64ToBytes(
    picture.toDataURL("image/jpeg", 0.92).split(",")[1],
  );
  const w = picture.width,
    h = picture.height;
  // The page is the drawing's size (not the sharper picture's), so
  // High and Best print the same size, just sharper
  const pageW = (((picture.logicalWidth || w) * 72) / 96).toFixed(2),
    pageH = (((picture.logicalHeight || h) * 72) / 96).toFixed(2);
  const draw = "q " + pageW + " 0 0 " + pageH + " 0 0 cm /Picture Do Q";

  const parts = []; // the pieces of the file, in order
  const starts = []; // where each object starts
  let length = 0;
  function add(piece) {
    const bytes =
      typeof piece === "string" ? new TextEncoder().encode(piece) : piece;
    parts.push(bytes);
    length += bytes.length;
  }
  function object(number, text) {
    starts[number] = length;
    add(number + " 0 obj\n" + text + "\nendobj\n");
  }

  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    3,
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " +
      pageW +
      " " +
      pageH +
      "]" +
      " /Resources << /XObject << /Picture 4 0 R >> >> /Contents 5 0 R >>",
  );
  // The picture: the JPG's bytes go straight in (DCTDecode = "this is a JPG")
  starts[4] = length;
  add(
    "4 0 obj\n<< /Type /XObject /Subtype /Image /Width " +
      w +
      " /Height " +
      h +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " +
      jpg.length +
      " >>\nstream\n",
  );
  add(jpg);
  add("\nendstream\nendobj\n");
  object(
    5,
    "<< /Length " + draw.length + " >>\nstream\n" + draw + "\nendstream",
  );

  // The table of where everything starts (each line must be 20 bytes)
  const tableStart = length;
  let table = "xref\n0 6\n0000000000 65535 f \n";
  for (let n = 1; n <= 5; n++)
    table += String(starts[n]).padStart(10, "0") + " 00000 n \n";
  add(
    table +
      "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" +
      tableStart +
      "\n%%EOF\n",
  );

  return new Blob(parts, { type: "application/pdf" });
}

// ===== SVG =====
// SVG is a picture written as text, like HTML. Each shape and text box
// is written as an SVG shape or text, so it stays sharp at any size.
// The brush drawing, photos and stickers are made of dots, so they go
// in as pictures.
function makeSvg(picture) {
  const w = picture.logicalWidth || picture.width,
    h = picture.logicalHeight || picture.height;
  // A drawing layer on its own, cut to the drawing's size
  // (see-through where nothing is drawn)
  function layerAsPicture(layer) {
    const only = document.createElement("canvas");
    only.width = w;
    only.height = h;
    only.getContext("2d").drawImage(layer, 0, 0);
    return only.toDataURL("image/png");
  }

  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    w +
    '" height="' +
    h +
    '" viewBox="0 0 ' +
    w +
    " " +
    h +
    '">\n';
  if (!picture.seeThrough) svg += '<rect width="' + w + '" height="' + h + '" fill="' + (paperColour === "transparent" ? "white" : paperColour) + '"/>\n';

  // Layers and items in order, back first
  for (const item of stackItems()) {
    if (item.classList.contains("drawLayer")) {
      if (item.dataset.hidden !== "yes") {
        const look = layerLook(item);
        svg +=
          '<image href="' + layerAsPicture(item) + '" width="' + w + '" height="' + h + '"' +
          (look.opacity !== 100 ? ' opacity="' + look.opacity / 100 + '"' : "") +
          (look.blend !== "normal" ? ' style="mix-blend-mode: ' + look.blend + '"' : "") +
          "/>\n";
      }
      continue;
    }
    // Rotated items spin around their middle, like on screen
    const middleX = parseFloat(item.style.left) + item.offsetWidth / 2;
    const middleY = parseFloat(item.style.top) + item.offsetHeight / 2;
    svg +=
      '<g transform="rotate(' +
      Number(item.dataset.angle || 0) +
      " " +
      middleX +
      " " +
      middleY +
      ')"' +
      (itemOpacity(item) !== 100 ? ' opacity="' + itemOpacity(item) / 100 + '"' : "") +
      '>\n';
    if (item.classList.contains("shapeItem")) svg += shapeToSvg(item);
    else if (item.classList.contains("imageItem"))
      svg += imageToSvg(item);
    else svg += textToSvg(item);
    svg += "</g>\n";
  }
  svg += "</svg>\n";
  return new Blob([svg], { type: "image/svg+xml" });
}

// Make text safe to put inside SVG (<, > and & have special meanings)
function svgSafe(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// One shape, as SVG
// A gradient for SVG (or "" when there isn't one). shapeToSvg and
// textToSvg put it just before the shape
function svgGradient(item, fill) {
  if (!item.dataset.fill2 || fill === "none") return "";
  return (
    '<defs><linearGradient id="svggrad-' + item.dataset.id +
    '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + svgSafe(fill) +
    '"/><stop offset="1" stop-color="' + svgSafe(item.dataset.fill2) + '"/></linearGradient></defs>\n'
  );
}

function shapeToSvg(item) {
  return svgGradient(item, isLineShape(item) ? "none" : item.dataset.fill || "none") + shapeToSvgOnly(item);
}
function shapeToSvgOnly(item) {
  const x = parseFloat(item.style.left) + 1; // +1 skips the item's border
  const y = parseFloat(item.style.top) + 1;
  const w = parseFloat(item.style.width);
  const h = parseFloat(item.style.height);
  const isLine = isLineShape(item);
  const fill = isLine ? "none" : item.dataset.fill || "none";
  const stroke =
    isLine || item.dataset.outline !== "off"
      ? item.dataset.colour
      : "none";
  const gradient = svgGradient(item, fill);
  const look =
    ' fill="' +
    (gradient ? "url(#svggrad-" + item.dataset.id + ")" : svgSafe(fill)) +
    '" stroke="' +
    svgSafe(stroke) +
    '" stroke-width="' +
    item.dataset.thickness +
    '" stroke-linecap="round" stroke-linejoin="round"/>\n';
  const shape = item.dataset.shape;

  if (shape === "rectangle") {
    return (
      '<rect x="' +
      x +
      '" y="' +
      y +
      '" width="' +
      w +
      '" height="' +
      h +
      '"' +
      look
    );
  } else if (shape === "circle") {
    return (
      '<ellipse cx="' +
      (x + w / 2) +
      '" cy="' +
      (y + h / 2) +
      '" rx="' +
      w / 2 +
      '" ry="' +
      h / 2 +
      '"' +
      look
    );
  } else if (shapeSteps[shape]) {
    return (
      '<path d="' +
      stepsToPath(shapeStepsFor(item), w / 100, h / 100, x, y) +
      '"' +
      look
    );
  }
  // Line or arrow line
  let out =
    '<line x1="' +
    x +
    '" y1="' +
    (y + h) +
    '" x2="' +
    (x + w) +
    '" y2="' +
    y +
    '"' +
    look;
  if (shape === "arrowLine") {
    out +=
      '<polygon points="' +
      arrowHeadCorners(item, x, y, w, h)
        .map(function (c) {
          return c[0].toFixed(2) + "," + c[1].toFixed(2);
        })
        .join(" ") +
      '" fill="' +
      svgSafe(item.dataset.colour) +
      '"/>\n';
  }
  return out;
}

// One photo or sticker, as a picture inside the SVG (with its filters)
function imageToSvg(item) {
  const picture = filteredPicture(item);
  return (
    '<image href="' +
    picture.canvas.toDataURL("image/png") +
    '" x="' +
    (parseFloat(item.style.left) + 1 - picture.extra) +
    '" y="' +
    (parseFloat(item.style.top) + 1 - picture.extra) +
    '" width="' +
    picture.canvas.width +
    '" height="' +
    picture.canvas.height +
    '"/>\n'
  );
}

// One text box, as SVG: its fill and outline, then the text.
// Each bit of the text can have its own font, colour and thickness,
// so each bit gets its own <tspan>, placed where it is on screen.
function textToSvg(item) {
  const text = item.querySelector(".textInside");
  const size = Number(item.dataset.size);
  const box = getComputedStyle(text);
  const outline = parseFloat(box.borderLeftWidth) || 0;
  const boxX = parseFloat(item.style.left) + 1;
  const boxY = parseFloat(item.style.top) + 1;
  let out = "";

  const fill = item.dataset.fill || "none";
  if (fill !== "none" || outline > 0) {
    out += svgGradient(item, fill);
    out +=
      '<rect x="' +
      (boxX + outline / 2) +
      '" y="' +
      (boxY + outline / 2) +
      '" width="' +
      (text.offsetWidth - outline) +
      '" height="' +
      (text.offsetHeight - outline) +
      '" fill="' +
      (fill === "none" ? "none" : item.dataset.fill2 ? "url(#svggrad-" + item.dataset.id + ")" : svgSafe(fill)) +
      '" stroke="' +
      (outline > 0 ? svgSafe(box.borderLeftColor) : "none") +
      '" stroke-width="' +
      outline +
      '"/>\n';
  }

  // Outline, shadow or curve: letter by letter (see textfx.js)
  if (hasTextEffects(item)) return out + glyphsSvg(item, boxX, boxY) + "\n";
  // Measure the text with a canvas pen, the same way Save Picture does
  const measurer = document.createElement("canvas").getContext("2d");
  let x = boxX + outline + parseFloat(box.paddingLeft);
  const top = boxY + outline + parseFloat(box.paddingTop) + 0.1 * size;
  out += '<text xml:space="preserve" font-size="' + size + '">';
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const piece = walker.currentNode;
    const look = getComputedStyle(piece.parentElement);
    measurer.font =
      look.fontStyle + " " + look.fontWeight + " " + size + "px " + look.fontFamily;
    let underlined = false;
    for (let el = piece.parentElement; el && el !== text.parentElement; el = el.parentElement) {
      if (getComputedStyle(el).textDecorationLine.includes("underline")) underlined = true;
    }
    const sizes = measurer.measureText(piece.textContent);
    // SVG puts text on its "baseline" (the line letters sit on), so
    // move down from the top of the text by the font's height above it
    const ascent = sizes.fontBoundingBoxAscent || size * 0.8;
    const strokeWidth = parseFloat(look.webkitTextStrokeWidth) || 0;
    out +=
      '<tspan x="' +
      x.toFixed(2) +
      '" y="' +
      (top + ascent).toFixed(2) +
      '" font-family="' +
      svgSafe(look.fontFamily) +
      '" font-weight="' +
      svgSafe(look.fontWeight) +
      '" font-style="' +
      svgSafe(look.fontStyle) +
      (underlined ? '" text-decoration="underline' : "") +
      '" fill="' +
      svgSafe(look.color) +
      '"' +
      (strokeWidth > 0
        ? ' stroke="' +
          svgSafe(look.color) +
          '" stroke-width="' +
          strokeWidth +
          '" stroke-linejoin="round" paint-order="stroke fill"'
        : "") +
      ">" +
      svgSafe(piece.textContent) +
      "</tspan>";
    x += sizes.width; // move along
  }
  out += "</text>\n";
  return out;
}

// Some browsers (like older Safari) can't make WebP pictures. They
// quietly make a PNG instead, which would get the wrong file ending.
// So try a tiny one, and if it doesn't come out as WebP, remove WebP
// from the list.
(function () {
  const test = document.createElement("canvas");
  test.width = 1;
  test.height = 1;
  if (!test.toDataURL("image/webp").startsWith("data:image/webp")) {
    document.querySelector('#saveFormat option[value="webp"]').remove();
  }
})();

// The file name, made from the date and time right now:
// sunrise-YEAR-MONTH-DAY-HOURMINUTE.png (or .jpg or .webp)
// padStart(2, "0") turns 7 into "07", so the numbers always line up
function saveFileName(ending) {
  const now = new Date();
  const two = function (n) {
    return String(n).padStart(2, "0");
  };
  return (
    "sunrise-" +
    now.getFullYear() +
    "-" +
    two(now.getMonth() + 1) +
    "-" +
    two(now.getDate()) +
    "-" +
    two(now.getHours()) +
    two(now.getMinutes()) +
    ending
  );
  // (getMonth() counts from 0, so January is 0. That's why there's + 1)
}

// Show "Saved!" under the Save Picture button for 2 seconds
let savedTimer = null;
function showSavedMessage() {
  const message = document.getElementById("savedMessage");
  message.style.display = "block";
  clearTimeout(savedTimer); // saving twice quickly restarts the 2 seconds
  savedTimer = setTimeout(function () {
    message.style.display = "none";
  }, 2000);
}

// Paint a text box onto a canvas, for Save Picture
function drawTextOnto(copyPen, item) {
  const text = item.querySelector(".textInside");
  const size = Number(item.dataset.size);
  const box = getComputedStyle(text);
  const outline = parseFloat(box.borderLeftWidth) || 0; // box outline (0 = none)
  const padLeft = parseFloat(box.paddingLeft);
  const padTop = parseFloat(box.paddingTop);

  // The box: +1 skips the item's own 1px border
  const boxX = parseFloat(item.style.left) + 1;
  const boxY = parseFloat(item.style.top) + 1;
  const boxW = text.offsetWidth;
  const boxH = text.offsetHeight;
  // Fill first, so the text goes on top of it
  if ((item.dataset.fill || "none") !== "none") {
    copyPen.fillStyle = fillPaint(copyPen, item, boxY, boxH);
    copyPen.fillRect(boxX, boxY, boxW, boxH);
  }
  // The outline sits just inside the box's edge
  if (outline > 0) {
    copyPen.strokeStyle = box.borderLeftColor;
    copyPen.lineWidth = outline;
    copyPen.lineJoin = "miter";
    copyPen.strokeRect(
      boxX + outline / 2,
      boxY + outline / 2,
      boxW - outline,
      boxH - outline,
    );
  }

  // Outline, shadow or curve: drawn letter by letter (see textfx.js)
  if (hasTextEffects(item)) {
    drawTextEffectsOnto(copyPen, item, boxX, boxY);
    return;
  }
  copyPen.textBaseline = "top";
  // Skip the outline and padding. The 0.1 * size matches the line height.
  let x = boxX + outline + padLeft;
  const y = boxY + outline + padTop + 0.1 * size;

  // Different bits of the text can have different fonts and colours,
  // so paint each bit with its own font and colour, one after the other
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const piece = walker.currentNode;
    const look = getComputedStyle(piece.parentElement);
    copyPen.font =
      look.fontStyle + " " + look.fontWeight + " " + size + "px " + look.fontFamily;
    copyPen.fillStyle = look.color;
    // Underline: a line just under the letters
    let underlined = false;
    for (let el = piece.parentElement; el && el !== text.parentElement; el = el.parentElement) {
      if (getComputedStyle(el).textDecorationLine.includes("underline")) underlined = true;
    }
    if (underlined) {
      const width = copyPen.measureText(piece.textContent).width;
      copyPen.fillRect(x, y + size * 0.95, width, Math.max(1, size / 14));
    }
    // Thickness: draw the outline first, then the letters on top
    const letterOutline = parseFloat(look.webkitTextStrokeWidth) || 0;
    if (letterOutline > 0) {
      copyPen.strokeStyle = look.color;
      copyPen.lineWidth = letterOutline;
      copyPen.lineJoin = "round";
      copyPen.strokeText(piece.textContent, x, y);
    }
    copyPen.fillText(piece.textContent, x, y);
    x = x + copyPen.measureText(piece.textContent).width; // move along
  }
}

// Paint a photo or sticker onto a canvas, for Save Picture.
// filteredPicture adds the filters and gives back a little canvas,
// with some extra room round the edge for the blur to spread into
function drawImageOnto(p, item) {
  const picture = filteredPicture(item);
  // +1 skips the item's 1px border
  p.drawImage(
    picture.canvas,
    parseFloat(item.style.left) + 1 - picture.extra,
    parseFloat(item.style.top) + 1 - picture.extra,
  );
}

// The fill colour, or a top-to-bottom gradient, for a canvas pen
function fillPaint(p, item, top, height) {
  if (!item.dataset.fill2) return item.dataset.fill;
  const gradient = p.createLinearGradient(0, top, 0, top + height);
  gradient.addColorStop(0, item.dataset.fill);
  gradient.addColorStop(1, item.dataset.fill2);
  return gradient;
}

// Paint a shape item onto a canvas, for Save Picture
function drawShapeOnto(p, item) {
  // +1 skips the item's 1px border
  const x = parseFloat(item.style.left) + 1;
  const y = parseFloat(item.style.top) + 1;
  const w = parseFloat(item.style.width);
  const h = parseFloat(item.style.height);

  p.strokeStyle = item.dataset.colour;
  p.lineWidth = item.dataset.thickness;
  p.lineCap = "round";
  p.lineJoin = "round";
  p.beginPath();
  if (item.dataset.shape === "rectangle") {
    p.rect(x, y, w, h);
  } else if (item.dataset.shape === "circle") {
    // centre x, centre y, half width, half height, turn, start, end angle
    p.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else if (shapeSteps[item.dataset.shape]) {
    // Triangle, star, arrow, speech bubble, polygon: follow the steps,
    // stretched from the 100 x 100 grid to the shape's real size
    for (const step of shapeStepsFor(item)) {
      const at = function (i) {
        return [x + (step[i] * w) / 100, y + (step[i + 1] * h) / 100];
      };
      if (step[0] === "M") p.moveTo(...at(1));
      else if (step[0] === "L") p.lineTo(...at(1));
      else if (step[0] === "Q") p.quadraticCurveTo(...at(1), ...at(3));
      else p.closePath();
    }
  } else {
    p.moveTo(x, y + h); // line: bottom left...
    p.lineTo(x + w, y); // ...to top right
  }
  // Fill first, then the outline on top (like the screen does)
  const isLine = isLineShape(item);
  if (!isLine && (item.dataset.fill || "none") !== "none") {
    p.fillStyle = fillPaint(p, item, y, h);
    p.fill();
  }
  if (isLine || item.dataset.outline !== "off") p.stroke();

  // Arrow line: add the arrow head at the top-right end
  if (item.dataset.shape === "arrowLine") {
    p.fillStyle = item.dataset.colour;
    p.beginPath();
    for (const corner of arrowHeadCorners(item, x, y, w, h))
      p.lineTo(corner[0], corner[1]);
    p.closePath();
    p.fill();
  }
}

// The 3 corners of an arrow line's head, in pixels: the tip and the
// two back corners. It matches the on-screen arrow head (a 10 x 10
// triangle, joined to the line 2 steps from its back).
function arrowHeadCorners(item, x, y, w, h) {
  const length = Math.hypot(w, h) || 1;
  const dirX = w / length,
    dirY = -h / length; // which way the line points
  const sideX = -dirY,
    sideY = dirX; // at right angles to it
  const unit = arrowHeadSize(item) / 10;
  const endX = x + w,
    endY = y; // the top-right end
  const backX = endX - dirX * 2 * unit,
    backY = endY - dirY * 2 * unit;
  return [
    [endX + dirX * 8 * unit, endY + dirY * 8 * unit], // tip
    [backX + sideX * 5 * unit, backY + sideY * 5 * unit], // one back corner
    [backX - sideX * 5 * unit, backY - sideY * 5 * unit], // the other
  ];
}

// Wipe the whole drawing, so it's completely see-through (empty).
// The white you see is the canvas's background, behind the drawing
function clearCanvas() {
  pen.clearRect(0, 0, canvas.width, canvas.height);
  // Back to normal drawing, so putting a picture back (for Undo or
  // resizing) draws it, instead of erasing with it
  pen.globalCompositeOperation = "source-over";
}

// Clear button: ask first, because clearing wipes your work
function askToClear() {
  const dialog = document.getElementById("clearDialog");
  dialog.showModal();
  document.getElementById("keepDrawingButton").focus(); // the safe choice
}

// "Clear it" (yes = true) or "Keep drawing" (yes = false)
function closeClearDialog(yes) {
  document.getElementById("clearDialog").close();
  if (yes) clearDrawing();
}

// Wipe the drawing, and remove all text boxes and shapes.
// The colour, size and tool stay the same.
// (Escape closes the dialog by itself, which means "Keep drawing".)
function clearDrawing() {
  resetLayers(); // back to one empty drawing layer
  selectItem(null);
  lineEnds.length = 0; // forget all the line ends (empties the list)
  hideDot();
  for (const box of document.querySelectorAll(".canvasItem")) {
    box.remove();
  }
  saveState(); // so you can Undo a Clear too
}
