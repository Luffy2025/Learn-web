// Templates

// ===== Templates =====
// Each template is a list of "parts". Places and sizes are shares of
// the canvas (0.5 = halfway), so a template fits any screen:
//   shape:   x, y = top-left corner, w, h = width and height
//            (or s = a square, as a share of the canvas's shorter side)
//   text:    x, y = the middle of the text, size = share of the shorter side
//   sticker: x, y = its middle, size = share of the shorter side
//   arrow:   from = [x, y], to = [x, y]
const templates = [
  // (chooseSize: asks how big, see openSizeDialog)
  { title: "Blank canvas", icon: "square", card: "#ffffff", parts: [], chooseSize: true },
  // Vertical pages: a fixed portrait page, saved at exactly this size
  {
    title: "Vertical (phone)",
    icon: "smartphone",
    card: "#fff1e6",
    page: { w: 1080, h: 1920 }, // a phone screen, like a story
    parts: [],
  },
  {
    title: "Vertical (A4)",
    icon: "file-text",
    card: "#fff8e1",
    page: { w: 1240, h: 1754 }, // A4 paper, standing up
    parts: [],
  },
  {
    title: "Birthday card",
    icon: "cake",
    card: "#ffe3ec",
    parts: [
      {
        shape: "rectangle",
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        fill: "#ffe3ec",
        outline: false,
      },
      {
        shape: "rectangle",
        x: 0.03,
        y: 0.04,
        w: 0.94,
        h: 0.92,
        colour: "#f783ac",
        thickness: 6,
      },
      {
        text: "Happy Birthday!",
        x: 0.5,
        y: 0.2,
        size: 0.11,
        colour: "#d6336c",
        font: "Comic Sans MS",
        thick: 3,
      },
      { sticker: "🎂", x: 0.5, y: 0.55, size: 0.3 },
      { sticker: "🎈", x: 0.15, y: 0.35, size: 0.2, angle: -12 },
      { sticker: "🎈", x: 0.85, y: 0.35, size: 0.2, angle: 12 },
      { sticker: "🎁", x: 0.17, y: 0.76, size: 0.16 },
      { sticker: "🎉", x: 0.83, y: 0.76, size: 0.16 },
      {
        text: "Love from ________",
        x: 0.5,
        y: 0.85,
        size: 0.05,
        colour: "#a61e4d",
        font: "Comic Sans MS",
      },
    ],
  },
  {
    title: "Poster",
    icon: "megaphone",
    card: "#1b2a4a",
    parts: [
      {
        shape: "rectangle",
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        fill: "#1b2a4a",
        outline: false,
      },
      {
        shape: "rectangle",
        x: 0.08,
        y: 0.08,
        w: 0.84,
        h: 0.24,
        fill: "#ffd43b",
        outline: false,
      },
      {
        text: "BIG EVENT",
        x: 0.5,
        y: 0.2,
        size: 0.14,
        colour: "#1b2a4a",
        font: "Impact",
      },
      {
        text: "Come and join us!",
        x: 0.5,
        y: 0.45,
        size: 0.075,
        colour: "#ffffff",
        font: "Georgia",
      },
      {
        text: "Saturday · 10 am · School Hall",
        x: 0.5,
        y: 0.6,
        size: 0.05,
        colour: "#ffd43b",
        font: "Arial",
      },
      {
        shape: "star",
        x: 0.05,
        y: 0.68,
        s: 0.16,
        fill: "#ffd43b",
        outline: false,
      },
      {
        shape: "star",
        x: 0.2,
        y: 0.8,
        s: 0.09,
        fill: "#ffd43b",
        outline: false,
      },
      { sticker: "📣", x: 0.84, y: 0.8, size: 0.2 },
    ],
  },
  {
    title: "Comic strip",
    icon: "message-square",
    card: "#fff9db",
    parts: [
      {
        shape: "rectangle",
        x: 0.02,
        y: 0.06,
        w: 0.3,
        h: 0.88,
        colour: "#000000",
        thickness: 4,
      },
      {
        shape: "rectangle",
        x: 0.35,
        y: 0.06,
        w: 0.3,
        h: 0.88,
        colour: "#000000",
        thickness: 4,
      },
      {
        shape: "rectangle",
        x: 0.68,
        y: 0.06,
        w: 0.3,
        h: 0.88,
        colour: "#000000",
        thickness: 4,
      },
      {
        shape: "bubble",
        x: 0.04,
        y: 0.1,
        w: 0.26,
        h: 0.3,
        colour: "#000000",
        thickness: 3,
        fill: "#ffffff",
      },
      {
        shape: "bubble",
        x: 0.37,
        y: 0.1,
        w: 0.26,
        h: 0.3,
        colour: "#000000",
        thickness: 3,
        fill: "#ffffff",
      },
      {
        shape: "bubble",
        x: 0.7,
        y: 0.1,
        w: 0.26,
        h: 0.3,
        colour: "#000000",
        thickness: 3,
        fill: "#ffffff",
      },
      {
        text: "Hi there!",
        x: 0.17,
        y: 0.2,
        size: 0.05,
        font: "Comic Sans MS",
      },
      {
        text: "A dragon?!",
        x: 0.5,
        y: 0.2,
        size: 0.05,
        font: "Comic Sans MS",
      },
      {
        text: "Let's draw it!",
        x: 0.83,
        y: 0.2,
        size: 0.045,
        font: "Comic Sans MS",
      },
      { sticker: "🙂", x: 0.17, y: 0.68, size: 0.24 },
      { sticker: "😮", x: 0.5, y: 0.68, size: 0.24 },
      { sticker: "😄", x: 0.83, y: 0.68, size: 0.24 },
    ],
  },
  {
    title: "Certificate",
    icon: "trophy",
    card: "#fffaf0",
    parts: [
      {
        shape: "rectangle",
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        fill: "#fffaf0",
        outline: false,
      },
      {
        shape: "rectangle",
        x: 0.03,
        y: 0.05,
        w: 0.94,
        h: 0.9,
        colour: "#c9a227",
        thickness: 10,
      },
      {
        shape: "rectangle",
        x: 0.06,
        y: 0.1,
        w: 0.88,
        h: 0.8,
        colour: "#c9a227",
        thickness: 2,
      },
      {
        text: "Certificate of Achievement",
        x: 0.5,
        y: 0.24,
        size: 0.075,
        colour: "#7a5c00",
        font: "Georgia",
        thick: 1,
      },
      {
        text: "This certificate is awarded to",
        x: 0.5,
        y: 0.39,
        size: 0.045,
        colour: "#555555",
        font: "Georgia",
      },
      {
        text: "Your Name Here",
        x: 0.5,
        y: 0.53,
        size: 0.09,
        colour: "#1b2a4a",
        font: "Georgia",
      },
      {
        shape: "line",
        x: 0.3,
        y: 0.63,
        w: 0.4,
        h: 0,
        colour: "#999999",
        thickness: 2,
      },
      {
        text: "for amazing work",
        x: 0.5,
        y: 0.71,
        size: 0.045,
        colour: "#555555",
        font: "Georgia",
      },
      { sticker: "🏆", x: 0.84, y: 0.77, size: 0.16 },
      { sticker: "🌟", x: 0.16, y: 0.77, size: 0.12 },
    ],
  },
  {
    title: "Thank-you note",
    icon: "flower-2",
    card: "#e7f5ff",
    parts: [
      {
        shape: "rectangle",
        x: 0,
        y: 0,
        w: 1,
        h: 1,
        fill: "#e7f5ff",
        outline: false,
      },
      {
        text: "Thank you!",
        x: 0.5,
        y: 0.33,
        size: 0.16,
        colour: "#1864ab",
        font: "Georgia",
        thick: 2,
      },
      {
        text: "for being awesome",
        x: 0.5,
        y: 0.53,
        size: 0.06,
        colour: "#1971c2",
        font: "Comic Sans MS",
      },
      { sticker: "❤️", x: 0.22, y: 0.76, size: 0.14 },
      { sticker: "😊", x: 0.5, y: 0.78, size: 0.14 },
      { sticker: "🌸", x: 0.78, y: 0.76, size: 0.14 },
    ],
  },
  {
    title: "Mind map",
    icon: "brain",
    card: "#ebfbee",
    parts: [
      {
        arrow: true,
        from: [0.4, 0.42],
        to: [0.25, 0.27],
        colour: "#495057",
        thickness: 3,
      },
      {
        arrow: true,
        from: [0.6, 0.42],
        to: [0.75, 0.27],
        colour: "#495057",
        thickness: 3,
      },
      {
        arrow: true,
        from: [0.4, 0.58],
        to: [0.25, 0.73],
        colour: "#495057",
        thickness: 3,
      },
      {
        arrow: true,
        from: [0.6, 0.58],
        to: [0.75, 0.73],
        colour: "#495057",
        thickness: 3,
      },
      {
        shape: "circle",
        x: 0.36,
        y: 0.36,
        w: 0.28,
        h: 0.28,
        colour: "#f08c00",
        thickness: 4,
        fill: "#ffec99",
      },
      {
        text: "Big idea",
        x: 0.5,
        y: 0.5,
        size: 0.065,
        font: "Comic Sans MS",
      },
      {
        shape: "circle",
        x: 0.06,
        y: 0.06,
        w: 0.2,
        h: 0.22,
        colour: "#2f9e44",
        thickness: 3,
        fill: "#d3f9d8",
      },
      {
        shape: "circle",
        x: 0.74,
        y: 0.06,
        w: 0.2,
        h: 0.22,
        colour: "#2f9e44",
        thickness: 3,
        fill: "#d3f9d8",
      },
      {
        shape: "circle",
        x: 0.06,
        y: 0.72,
        w: 0.2,
        h: 0.22,
        colour: "#2f9e44",
        thickness: 3,
        fill: "#d3f9d8",
      },
      {
        shape: "circle",
        x: 0.74,
        y: 0.72,
        w: 0.2,
        h: 0.22,
        colour: "#2f9e44",
        thickness: 3,
        fill: "#d3f9d8",
      },
      { text: "Idea 1", x: 0.16, y: 0.17, size: 0.045 },
      { text: "Idea 2", x: 0.84, y: 0.17, size: 0.045 },
      { text: "Idea 3", x: 0.16, y: 0.83, size: 0.045 },
      { text: "Idea 4", x: 0.84, y: 0.83, size: 0.045 },
    ],
  },
];

// Make a card on the home page for each template
for (const template of templates) {
  const card = document.createElement("button");
  card.style.cssText =
    "display: flex; flex-direction: column; align-items: stretch; padding: 0; " +
    "border: 1px solid #ccc; border-radius: 8px; overflow: hidden; background: white; cursor: pointer; font: inherit";
  const preview = document.createElement("div");
  preview.appendChild(iconElement(template.icon));
  preview.style.cssText =
    "height: 90px; display: flex; align-items: center; justify-content: center; " +
    "font-size: 44px; border-bottom: 1px solid #ddd; background: " +
    template.card;
  // A light icon on a dark card, a dark one on a light card
  const [r, g, b] = colourRGB(template.card);
  preview.style.color = r * 0.3 + g * 0.59 + b * 0.11 < 128 ? "#ffd166" : "#4b3f72";
  const name = document.createElement("div");
  name.textContent = template.title;
  name.style.cssText = "padding: 8px; font-weight: bold";
  card.appendChild(preview);
  card.appendChild(name);
  card.addEventListener("click", function () {
    if (template.chooseSize) openSizeDialog(template);
    else startFromTemplate(template);
  });
  document.getElementById("templateList").appendChild(card);
}

// Template card pressed: make a new drawing from it
// page (optional): the size picked in the New canvas window
async function startFromTemplate(template, page) {
  if (page === undefined) page = template.page || null;
  if (myDrawingCount >= mostDrawings) {
    const message = document.getElementById("homeMessage");
    message.textContent =
      "You can have up to " +
      mostDrawings +
      " drawings. Delete one to make a new one.";
    message.style.color = "#cc0000";
    message.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }
  myDrawingCount++;
  await openDrawing({
    id: newDrawingId(),
    title:
      template.parts.length === 0 && (!template.page || template.chooseSize) && !template.colouring && !template.picture
        ? "Untitled drawing"
        : template.title,
    state: null,
    page: page, // vertical templates (and sized blank ones) have a page
  });
  applyTemplate(template);
  // The template is where Undo starts, so you can't undo it away
  undoHistory.length = 0;
  saveState();
  await saveNow(); // add it to your account straight away
}

// Put a template's parts on the canvas
function applyTemplate(template) {
  const W = areaSize().w;
  const H = areaSize().h;
  const unit = Math.min(W, H); // the shorter side
  // A colouring page: its outlines, on the drawing itself (colouring.js)
  if (template.colouring) {
    drawColouringPage(template.colouring, pen, W, H);
    layerChanged(canvas);
  }
  // A picture to start from (a remix of a friend's post: feed.js)
  if (template.picture) {
    drawColouringPage({ picture: template.picture }, pen, W, H);
    layerChanged(canvas);
  }

  for (const part of template.parts) {
    if (part.shape) {
      // -1 because each item has a see-through 1px border round it,
      // so a background starting at 0 really starts at the edge
      const w = part.s ? part.s * unit : part.w * W;
      const h = part.s ? part.s * unit : part.h * H;
      const item = buildShape(
        part.shape,
        part.x * W - 1,
        part.y * H - 1,
        part.colour || "#000000",
        part.thickness || 3,
        w + "px",
        h + "px",
      );
      item.dataset.fill = part.fill || "none";
      item.dataset.outline = part.outline === false ? "off" : "on";
      applyShapeLook(item);
    } else if (part.text) {
      const item = buildTextBox(
        0,
        0,
        Math.round(part.size * unit),
        part.colour || "#000000",
      );
      const inside = item.querySelector(".textInside");
      inside.textContent = part.text;
      inside.style.fontFamily = part.font || "Arial";
      if (part.thick)
        inside.style.webkitTextStrokeWidth =
          part.thick * textThicknessStep + "em";
      // Put the middle of the text box at (x, y)
      item.style.left = part.x * W - item.offsetWidth / 2 + "px";
      item.style.top = part.y * H - item.offsetHeight / 2 + "px";
    } else if (part.sticker) {
      const size = part.size * unit;
      const item = buildImage(
        part.x * W - size / 2,
        part.y * H - size / 2,
        stickerPicture(part.sticker),
        "sticker",
        size + "px",
        size + "px",
      );
      if (part.angle) setAngle(item, part.angle);
    } else if (part.arrow) {
      // An arrow line from one point to another: a flat arrow line
      // as long as the gap, with its middle halfway, turned to point
      // the right way
      const x1 = part.from[0] * W,
        y1 = part.from[1] * H;
      const x2 = part.to[0] * W,
        y2 = part.to[1] * H;
      const length = Math.hypot(x2 - x1, y2 - y1);
      const item = buildShape(
        "arrowLine",
        (x1 + x2) / 2 - length / 2 - 1,
        (y1 + y2) / 2 - 1,
        part.colour || "#000000",
        part.thickness || 3,
        length + "px",
        "0px",
      );
      setAngle(item, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
    }
  }
  setTool(tool); // make the new items behave like the others
}

// ===== New canvas: how big? =====
// Blank canvas asks how big the drawing should be. "Fit my screen" is the
// old way (it fills the space); the others are a page of that exact size
const canvasSizes = [
  { name: "Fit my screen", icon: "frame", fit: true },
  { name: "Square", icon: "square", w: 1080, h: 1080 },
  { name: "Landscape (HD)", icon: "rectangle-horizontal", w: 1920, h: 1080 },
  { name: "Portrait (phone)", icon: "smartphone", w: 1080, h: 1920 },
  { name: "A4 portrait", icon: "file-text", w: 1240, h: 1754 },
  { name: "A4 landscape", icon: "rectangle-horizontal", w: 1754, h: 1240 },
];
let sizeTemplate = null; // the template it's for
let pickedSize = null; // the size picked (null = typed in)
function openSizeDialog(template) {
  sizeTemplate = template;
  const list = document.getElementById("sizePresets");
  list.innerHTML = "";
  for (const size of canvasSizes) {
    const button = document.createElement("button");
    button.className = "sizeChoice";
    button.style.cssText = "display: flex; align-items: center; gap: 8px; text-align: left; padding: 10px";
    button.appendChild(iconElement(size.icon));
    const words = document.createElement("span");
    const name = document.createElement("b");
    name.textContent = size.name;
    const dims = document.createElement("div");
    dims.style.cssText = "font-size: 12px; color: var(--sr-muted); font-weight: normal";
    dims.textContent = size.fit ? "Fills the space you have" : size.w + " × " + size.h;
    words.append(name, dims);
    button.appendChild(words);
    button.addEventListener("click", function () {
      pickCanvasSize(size);
    });
    size.button = button;
    list.appendChild(button);
  }
  document.getElementById("sizeMessage").textContent = "";
  pickCanvasSize(canvasSizes[0]);
  document.getElementById("sizeDialog").showModal();
}
// size = one of canvasSizes, or null when you type a size yourself
function pickCanvasSize(size) {
  pickedSize = size;
  if (size) {
    const screen = document.getElementById("canvasBox");
    // (Fit my screen: show roughly how big that is)
    document.getElementById("sizeW").value = size.fit ? screen.clientWidth || 1200 : size.w;
    document.getElementById("sizeH").value = size.fit ? screen.clientHeight || 700 : size.h;
  }
  for (const s of canvasSizes)
    if (s.button) {
      const on = s === size;
      s.button.style.borderColor = on ? "var(--sr-coral)" : "";
      s.button.style.background = on ? "var(--sr-soft)" : "";
      s.button.style.boxShadow = on ? "0 0 0 1px var(--sr-coral)" : "";
    }
}
function createSizedCanvas() {
  let page = null; // Fit my screen
  if (!(pickedSize && pickedSize.fit)) {
    const w = Math.round(Number(document.getElementById("sizeW").value));
    const h = Math.round(Number(document.getElementById("sizeH").value));
    if (!(w >= 50 && w <= 4000 && h >= 50 && h <= 4000)) {
      document.getElementById("sizeMessage").textContent =
        "The width and height must each be from 50 to 4000 pixels.";
      return;
    }
    page = { w, h };
  }
  document.getElementById("sizeDialog").close();
  startFromTemplate(sizeTemplate, page);
}
