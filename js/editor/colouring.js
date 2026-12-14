// Colouring pages: pictures drawn as thick black outlines, ready to fill
// in with the paint bucket. The outlines are drawn ON the drawing (not as
// shapes on top), so the paint bucket stops at them. Each one is drawn in
// a 100 × 100 box in the middle of the page, so it fits any size.
// On the Home page they're under "Colouring pages" (with a little picture
// of each); they start like a template (templates.js).
// The last card, "From a photo", turns one of your photos into outlines.

const colouringPages = [
  {
    id: "fish",
    title: "Fish",
    draw(o) {
      o.ellipse(45, 50, 30, 20); // body
      o.shape([[74, 50], [95, 33], [95, 67]]); // tail
      o.line(50, 29, 50, 71); // stripes
      o.line(60, 32, 60, 68);
      o.circle(28, 45, 3.5); // eye
      o.curve([[38, 31], [48, 16], [60, 32]]); // fin
      o.circle(18, 22, 4); // bubbles
      o.circle(10, 12, 2.5);
    },
  },
  {
    id: "flower",
    title: "Flower",
    draw(o) {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        o.ellipse(50 + Math.cos(a) * 15, 36 + Math.sin(a) * 15, 8, 12, a + Math.PI / 2); // petals
      }
      o.circle(50, 36, 8); // middle
      o.line(50, 52, 50, 94); // stem
      o.shape([[50, 78], [36, 66], [30, 72]], true); // leaves
      o.shape([[50, 70], [64, 60], [70, 66]], true);
      o.line(8, 94, 92, 94); // ground
    },
  },
  {
    id: "house",
    title: "House",
    draw(o) {
      o.shape([[64, 26.4], [64, 16], [73, 16], [73, 34.4]]); // chimney (down to the roof)
      o.rect(20, 45, 60, 45); // walls
      o.shape([[14, 46], [50, 14], [86, 46]]); // roof
      o.rect(43, 65, 14, 25); // door
      o.rect(26, 54, 12, 12); // windows
      o.line(32, 54, 32, 66);
      o.line(26, 60, 38, 60);
      o.rect(62, 54, 12, 12);
      o.line(68, 54, 68, 66);
      o.line(62, 60, 74, 60);
      o.circle(12, 12, 6); // sun
    },
  },
  {
    id: "rocket",
    title: "Rocket",
    draw(o) {
      o.path((p, X, Y) => {
        p.moveTo(X(50), Y(6));
        p.quadraticCurveTo(X(63), Y(14), X(63), Y(30));
        p.lineTo(X(63), Y(70));
        p.lineTo(X(37), Y(70));
        p.lineTo(X(37), Y(30));
        p.quadraticCurveTo(X(37), Y(14), X(50), Y(6));
        p.closePath();
      }); // body
      o.circle(50, 36, 7); // window
      o.line(37, 52, 63, 52); // a stripe
      o.shape([[37, 54], [24, 76], [37, 70]]); // fins
      o.shape([[63, 54], [76, 76], [63, 70]]);
      o.shape([[42, 70], [50, 94], [58, 70]], true); // flame
      o.circle(16, 18, 3); // stars
      o.circle(84, 30, 2.5);
      o.circle(80, 86, 3);
    },
  },
  {
    id: "tree",
    title: "Tree",
    draw(o) {
      o.rect(44, 58, 12, 34); // trunk
      o.circle(35, 48, 15); // leaves
      o.circle(65, 48, 15);
      o.circle(50, 32, 20);
      o.circle(41, 38, 3.5); // apples
      o.circle(60, 30, 3.5);
      o.circle(57, 52, 3.5);
      o.line(8, 92, 92, 92); // ground
    },
  },
  {
    id: "snail",
    title: "Snail",
    draw(o) {
      o.path((p, X, Y) => {
        p.moveTo(X(12), Y(80));
        p.lineTo(X(80), Y(80));
        p.quadraticCurveTo(X(93), Y(80), X(91), Y(64));
        p.quadraticCurveTo(X(89), Y(52), X(80), Y(56));
        p.lineTo(X(74), Y(72));
        p.lineTo(X(18), Y(72));
        p.quadraticCurveTo(X(10), Y(74), X(12), Y(80));
        p.closePath();
      }); // body
      o.circle(44, 52, 22); // shell
      o.circle(44, 52, 14);
      o.circle(44, 52, 6);
      o.line(84, 56, 80, 42); // feelers
      o.line(88, 58, 92, 44);
      o.circle(80, 40, 2.5);
      o.circle(92, 42, 2.5);
    },
  },
];

// Draw a page's outlines on a canvas's drawing pen, in the middle.
// style (the drawing lessons, learn.js): { colour, width, dash }
function drawColouringPage(page, p, W, H, style) {
  // (one made from a photo: its outlines are a picture, as big as fits)
  if (page.picture) {
    const pic = page.picture;
    const k = Math.min((W * 0.94) / pic.width, (H * 0.94) / pic.height);
    p.save();
    p.globalCompositeOperation = "source-over";
    p.globalAlpha = 1;
    p.drawImage(pic, (W - pic.width * k) / 2, (H - pic.height * k) / 2, pic.width * k, pic.height * k);
    p.restore();
    return;
  }
  const side = Math.min(W, H) * 0.9;
  const left = (W - side) / 2;
  const top = (H - side) / 2;
  const k = side / 100;
  const X = (x) => left + x * k;
  const Y = (y) => top + y * k;
  p.save();
  p.globalCompositeOperation = "source-over";
  p.globalAlpha = 1;
  p.strokeStyle = (style && style.colour) || "#222222";
  p.lineWidth = Math.max(2, side * 0.009) * ((style && style.width) || 1);
  if (style && style.dash) p.setLineDash([side * 0.02, side * 0.015]);
  p.lineCap = "round";
  p.lineJoin = "round";
  const stroke = (make) => {
    p.beginPath();
    make();
    p.stroke();
  };
  const o = {
    line: (x1, y1, x2, y2) => stroke(() => { p.moveTo(X(x1), Y(y1)); p.lineTo(X(x2), Y(y2)); }),
    circle: (x, y, r) => stroke(() => p.arc(X(x), Y(y), r * k, 0, Math.PI * 2)),
    ellipse: (x, y, rx, ry, turn) => stroke(() => p.ellipse(X(x), Y(y), rx * k, ry * k, turn || 0, 0, Math.PI * 2)),
    rect: (x, y, w, h) => stroke(() => p.rect(X(x), Y(y), w * k, h * k)),
    // a closed shape through these points (round = a leaf-like curvy one)
    shape: (points, round) =>
      stroke(() => {
        p.moveTo(X(points[0][0]), Y(points[0][1]));
        if (round && points.length === 3) {
          p.quadraticCurveTo(X(points[1][0]), Y(points[1][1] - 8), X(points[2][0]), Y(points[2][1]));
          p.quadraticCurveTo(X(points[1][0]), Y(points[1][1] + 8), X(points[0][0]), Y(points[0][1]));
        } else for (const pt of points.slice(1)) p.lineTo(X(pt[0]), Y(pt[1]));
        p.closePath();
      }),
    curve: (points) =>
      stroke(() => {
        p.moveTo(X(points[0][0]), Y(points[0][1]));
        p.quadraticCurveTo(X(points[1][0]), Y(points[1][1]), X(points[2][0]), Y(points[2][1]));
      }),
    path: (make) => stroke(() => make(p, X, Y)),
  };
  page.draw(o);
  p.restore();
}

// The cards on the Home page (a little picture of each page)
for (const page of colouringPages) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "colouringCard";
  card.title = "Colour in a " + page.title.toLowerCase() + ": fill each part with the paint bucket";
  const preview = document.createElement("canvas");
  preview.width = 220;
  preview.height = 150;
  const p = preview.getContext("2d");
  p.fillStyle = "white";
  p.fillRect(0, 0, preview.width, preview.height);
  drawColouringPage(page, p, preview.width, preview.height);
  const name = document.createElement("span");
  name.textContent = page.title;
  card.append(preview, name);
  card.addEventListener("click", () => startColouringPage(page));
  document.getElementById("colouringList").appendChild(card);
}

// ----- From a photo -----
// Pick a photo and Sunrise finds its outlines (where the colours change a
// lot) and makes them a colouring page. The photo itself isn't kept or
// sent anywhere: only the outlines go in the drawing.
{
  const card = document.createElement("button");
  card.type = "button";
  card.id = "colouringFromPhoto";
  card.className = "colouringCard colouringPhoto";
  card.title = "Turn one of your photos into a colouring page";
  const picture = document.createElement("div");
  picture.className = "colouringPhotoIcon";
  picture.appendChild(iconElement("image"));
  const name = document.createElement("span");
  name.textContent = "From a photo";
  card.append(picture, name);
  const input = document.createElement("input");
  input.type = "file";
  input.accept = "image/*";
  input.id = "colouringPhotoInput";
  input.hidden = true;
  input.addEventListener("change", function () {
    const file = input.files && input.files[0];
    input.value = "";
    if (file) colouringFromPhoto(file);
  });
  card.addEventListener("click", () => input.click());
  document.getElementById("colouringList").append(card, input);
}
async function colouringFromPhoto(file) {
  const message = document.getElementById("homeMessage");
  let photo;
  try {
    photo = await createImageBitmap(file);
  } catch (problem) {
    message.textContent = "Sunrise couldn't open that photo. Try a JPG or PNG.";
    return;
  }
  const outlines = photoOutlines(photo);
  if (photo.close) photo.close();
  await startColouringPage({ title: "My photo", picture: outlines });
}
// The outlines of a picture: black lines on a see-through canvas
function photoOutlines(photo) {
  const most = 800; // (the longest side: enough detail, and quick)
  const k = Math.min(1, most / Math.max(photo.width, photo.height));
  const w = Math.max(8, Math.round(photo.width * k));
  const h = Math.max(8, Math.round(photo.height * k));
  const work = document.createElement("canvas");
  work.width = w;
  work.height = h;
  const p = work.getContext("2d", { willReadFrequently: true });
  p.fillStyle = "white"; // (see-through parts count as white)
  p.fillRect(0, 0, w, h);
  p.drawImage(photo, 0, 0, w, h);
  const pixels = p.getImageData(0, 0, w, h);
  const d = pixels.data;
  // 1. How light each spot is
  let grey = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) grey[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  // 2. Blur it a little, so tiny details (skin, grass) don't become lines
  const blur = (from, r) => {
    const across = new Float32Array(w * h);
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0, n = 0;
        for (let dx = -r; dx <= r; dx++) {
          const xx = x + dx;
          if (xx >= 0 && xx < w) { sum += from[y * w + xx]; n++; }
        }
        across[y * w + x] = sum / n;
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let sum = 0, n = 0;
        for (let dy = -r; dy <= r; dy++) {
          const yy = y + dy;
          if (yy >= 0 && yy < h) { sum += across[yy * w + x]; n++; }
        }
        out[y * w + x] = sum / n;
      }
    return out;
  };
  grey = blur(blur(grey, 2), 1);
  // 3. How fast the lightness changes at each spot (big = an edge)
  const edge = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const at = (xx, yy) => grey[yy * w + xx];
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      edge[y * w + x] = Math.hypot(gx, gy);
    }
  // 4. The strongest edges become lines (about the top 10%, and never
  // faint ones, so a plain photo doesn't turn into scribbles)
  const sorted = Array.from(edge).sort((a, b) => a - b);
  const cut = Math.max(60, sorted[Math.floor(sorted.length * 0.9)]);
  let line = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) line[i] = edge[i] >= cut ? 1 : 0;
  // 5. Tidy up: drop lonely specks, then make the lines a bit thicker
  const keep = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      if (!line[y * w + x]) continue;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += line[(y + dy) * w + x + dx];
      if (n >= 3) keep[y * w + x] = 1;
    }
  line = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (!keep[y * w + x]) continue;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          if (xx >= 0 && xx < w && yy >= 0 && yy < h) line[yy * w + xx] = 1;
        }
    }
  // 6. Black lines, see-through everywhere else
  const out = p.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    if (!line[i]) continue;
    out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = 34;
    out.data[i * 4 + 3] = 255;
  }
  const result = document.createElement("canvas");
  result.width = w;
  result.height = h;
  result.getContext("2d").putImageData(out, 0, 0);
  return result;
}

// Start one: a new drawing with the outlines on it, and the paint bucket
// ready (in a colour that isn't black)
async function startColouringPage(page) {
  await startFromTemplate({ title: "Colouring: " + page.title, colouring: page, parts: [] });
  if (currentScreen !== "editor") return; // (too many drawings: it said so)
  setTool("fill");
  if (document.getElementById("brushColour").value === "#000000") setColour("#ff6b6b");
}
