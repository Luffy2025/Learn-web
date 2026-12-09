// The view (turn and flip it), grids and guides, recent colours and palettes

// ===== Turn and flip the view =====
// Only how you see the drawing changes, never the drawing itself (like
// turning a sheet of paper on your desk). Buttons by the zoom, or R /
// Shift+R to turn, F to flip. The angle shows; press it to put it back
function turnView(degrees) {
  viewAngle = (((viewAngle + degrees) % 360) + 540) % 360 - 180; // (-180 to 180)
  layoutStage();
}
function flipView() {
  viewFlip = !viewFlip;
  layoutStage();
}
function resetView() {
  viewAngle = 0;
  viewFlip = false;
  layoutStage();
}
function showViewLabel() {
  const label = document.getElementById("viewLabel");
  if (!label) return;
  const turned = viewAngle !== 0 || viewFlip;
  label.style.display = turned ? "" : "none";
  label.textContent = (viewAngle !== 0 ? Math.round(viewAngle) + "°" : "") + (viewFlip ? (viewAngle ? " flipped" : "Flipped") : "");
  document.getElementById("flipButton").style.background = viewFlip ? "var(--sr-soft)" : "";
}

// ===== Grids and guides =====
// Lines over the drawing to help you line things up. They're only on the
// screen: never in saved pictures
const guideLayer = document.createElementNS("http://www.w3.org/2000/svg", "svg");
guideLayer.style.cssText = "position: absolute; left: 0; top: 0; pointer-events: none; z-index: 4";
function showGuides() {
  const pick = document.getElementById("guideMode");
  const mode = pick ? pick.value : "off";
  if (mode === "off") {
    guideLayer.remove();
    return;
  }
  const w = canvas.width;
  const h = canvas.height;
  // The page (or the screen-sized drawing) is what the guides divide up
  const area = areaSize();
  guideLayer.setAttribute("width", w);
  guideLayer.setAttribute("height", h);
  guideLayer.setAttribute("viewBox", "0 0 " + w + " " + h);
  const lines = [];
  const thin = 1 / zoom; // (one screen pixel at any zoom)
  const line = (x1, y1, x2, y2, strong) =>
    lines.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (strong ? "rgba(120,96,216,0.75)" : "rgba(120,96,216,0.35)") + '" stroke-width="' + (strong ? thin * 1.5 : thin) + '"/>');
  if (mode.startsWith("grid")) {
    const step = Number(mode.slice(4));
    for (let x = step; x < area.w; x += step) line(x, 0, x, area.h, x % (step * 4) === 0);
    for (let y = step; y < area.h; y += step) line(0, y, area.w, y, y % (step * 4) === 0);
  } else if (mode === "thirds") {
    for (const k of [1, 2]) {
      line((area.w * k) / 3, 0, (area.w * k) / 3, area.h, true);
      line(0, (area.h * k) / 3, area.w, (area.h * k) / 3, true);
    }
  } else if (mode === "centre") {
    line(area.w / 2, 0, area.w / 2, area.h, true);
    line(0, area.h / 2, area.w, area.h / 2, true);
  }
  guideLayer.innerHTML = lines.join("");
  stage.appendChild(guideLayer);
}

// ===== Recent colours =====
// The last 10 colours you drew or filled with, as one-click swatches.
// Kept in this browser, for each account
function recentKey() {
  return "sunrise-recent-colours-" + (currentUser ? currentUser.id : "nobody");
}
function recentColours() {
  try {
    const list = JSON.parse(localStorage.getItem(recentKey()) || "[]");
    return Array.isArray(list) ? list.filter((c) => /^#[0-9a-f]{6}$/i.test(c)) : [];
  } catch (problem) {
    return [];
  }
}
// Put the colour you're using at the front of the list
function rememberColour() {
  const colour = document.getElementById("brushColour").value.toLowerCase();
  const list = recentColours().filter((c) => c !== colour);
  list.unshift(colour);
  try {
    localStorage.setItem(recentKey(), JSON.stringify(list.slice(0, 10)));
  } catch (problem) {
    // (private browsing: just don't remember)
  }
  showRecentColours();
}
// A round colour button
function swatch(colour, size) {
  const button = document.createElement("button");
  button.className = "swatch";
  button.title = colour;
  button.style.cssText =
    "width: " + size + "px; height: " + size + "px; min-height: 0; padding: 0; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 0 1px #d9d6e3; background: " + colour;
  button.addEventListener("click", function () {
    setColour(colour);
  });
  return button;
}
function showRecentColours() {
  const box = document.getElementById("recentColours");
  if (!box) return;
  box.textContent = "";
  const list = recentColours();
  box.style.display = list.length ? "inline-flex" : "none";
  for (const colour of list) box.appendChild(swatch(colour, 22));
}

// ===== Palettes =====
// Sets of colours. A few come with Sunrise; you can save your own (from
// your recent colours). Yours are kept with your account, so they're on
// every device (or in this browser, until the server is updated)
const readyPalettes = [
  { name: "Sunrise", colours: ["#ff7e5f", "#ff9f43", "#feb47b", "#ffd166", "#7860d8", "#26273d"] },
  { name: "Pastel", colours: ["#ffd1dc", "#ffe5b4", "#fffacd", "#c1f0c1", "#b5e3ff", "#d7c4ff"] },
  { name: "Bright", colours: ["#e03131", "#f76707", "#fcc419", "#2f9e44", "#1971c2", "#9c36b5"] },
  { name: "Skin tones", colours: ["#ffe0cc", "#f1c27d", "#e0ac69", "#c68642", "#8d5524", "#5c3a21"] },
  { name: "Nature", colours: ["#2b9348", "#80b918", "#d4a373", "#8d6e63", "#4dabf7", "#fefae0"] },
  { name: "Greys", colours: ["#000000", "#343a40", "#868e96", "#ced4da", "#f1f3f5", "#ffffff"] },
];
let myPalettes = [];
async function loadPalettes() {
  myPalettes = [];
  try {
    const saved = await Server.getPalettes();
    if (Array.isArray(saved)) myPalettes = saved;
    return;
  } catch (problem) {
    // (the server doesn't have palettes yet: use this browser's copy)
  }
  try {
    const local = JSON.parse(localStorage.getItem("sunrise-palettes-" + (currentUser ? currentUser.id : "")) || "[]");
    if (Array.isArray(local)) myPalettes = local;
  } catch (problem) {
    myPalettes = [];
  }
}
async function savePalettes() {
  try {
    localStorage.setItem("sunrise-palettes-" + (currentUser ? currentUser.id : ""), JSON.stringify(myPalettes));
  } catch (problem) {
    // (private browsing)
  }
  try {
    await Server.savePalettes(myPalettes);
  } catch (problem) {
    // (kept in this browser for now)
  }
}
async function openPalettes() {
  await loadPalettes();
  showPalettes();
  document.getElementById("paletteDialog").showModal();
}
function showPalettes() {
  const list = document.getElementById("paletteList");
  list.textContent = "";
  const row = function (palette, mine, index) {
    const line = document.createElement("div");
    line.style.cssText = "display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid var(--sr-line)";
    const name = document.createElement("span");
    name.textContent = palette.name; // (text, never HTML)
    name.style.cssText = "width: 110px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap";
    line.appendChild(name);
    const colours = document.createElement("span");
    colours.style.cssText = "display: flex; gap: 4px; flex-wrap: wrap; flex: 1";
    for (const colour of palette.colours) colours.appendChild(swatch(colour, 24));
    line.appendChild(colours);
    if (mine) {
      const remove = document.createElement("button");
      setIconLabel(remove, "trash-2");
      remove.title = "Delete this palette";
      remove.addEventListener("click", async function () {
        if (!(await askYesNo('Delete the palette "' + palette.name + '"?', { yes: "Delete", danger: true }))) return;
        myPalettes.splice(index, 1);
        await savePalettes();
        showPalettes();
      });
      line.appendChild(remove);
    }
    list.appendChild(line);
  };
  if (myPalettes.length) {
    const head = document.createElement("div");
    head.textContent = "Yours";
    head.style.cssText = "font-size: 12px; color: var(--sr-muted); margin-top: 4px";
    list.appendChild(head);
    myPalettes.forEach((palette, i) => row(palette, true, i));
  }
  const head = document.createElement("div");
  head.textContent = "Ready-made";
  head.style.cssText = "font-size: 12px; color: var(--sr-muted); margin-top: 10px";
  list.appendChild(head);
  for (const palette of readyPalettes) row(palette, false);
}
// Save your recent colours as a palette of your own
async function saveRecentAsPalette() {
  const colours = recentColours();
  if (colours.length < 2) {
    tellUser("Draw with a few colours first", { words: "Your recent colours become the palette." });
    return;
  }
  const name = await askText("Name your palette", { value: "My colours", most: 30, yes: "Save" });
  if (!name) return;
  myPalettes.unshift({ name: name.slice(0, 30), colours: colours.slice(0, 12) });
  myPalettes = myPalettes.slice(0, 20);
  await savePalettes();
  showPalettes();
}
