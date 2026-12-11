// Colouring pages: pictures drawn as thick black outlines, ready to fill
// in with the paint bucket. The outlines are drawn ON the drawing (not as
// shapes on top), so the paint bucket stops at them. Each one is drawn in
// a 100 × 100 box in the middle of the page, so it fits any size.
// On the Home page they're under "Colouring pages" (with a little picture
// of each); they start like a template (templates.js).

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

// Draw a page's outlines on a canvas's drawing pen, in the middle
function drawColouringPage(page, p, W, H) {
  const side = Math.min(W, H) * 0.9;
  const left = (W - side) / 2;
  const top = (H - side) / 2;
  const k = side / 100;
  const X = (x) => left + x * k;
  const Y = (y) => top + y * k;
  p.save();
  p.globalCompositeOperation = "source-over";
  p.globalAlpha = 1;
  p.strokeStyle = "#222222";
  p.lineWidth = Math.max(2, side * 0.009);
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

// Start one: a new drawing with the outlines on it, and the paint bucket
// ready (in a colour that isn't black)
async function startColouringPage(page) {
  await startFromTemplate({ title: "Colouring: " + page.title, colouring: page, parts: [] });
  if (currentScreen !== "editor") return; // (too many drawings: it said so)
  setTool("fill");
  if (document.getElementById("brushColour").value === "#000000") setColour("#ff6b6b");
}
