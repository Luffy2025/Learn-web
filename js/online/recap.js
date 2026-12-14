// Your month (update 20): a card on the Home page, "Your month". It opens
// a picture of your month on Sunrise: days you drew, your best streak,
// drawings, games and wins, posts and hearts, badges, and the colour you
// used most. Save it, or share it.
//
// Where the numbers come from:
//   * days drawn, the streak, challenges and badges: fun.js (funStats)
//   * drawings made, games, wins, posts and hearts: the server (my_month)
//   * your colour: the pictures of the drawings you worked on that month

let recapShowing = "this"; // "this" or "last" month
let recapPicture = null; // the picture (a canvas) for Save and Share

// The first day of a month, as "YYYY-MM-DD" (here, not in UTC)
function monthStart(year, month) {
  const d = new Date(year, month, 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01";
}
// The month showing: { from, to, name, year }
function recapMonth(which) {
  const now = new Date();
  const back = which === "last" ? 1 : 0;
  const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
  return {
    from: monthStart(first.getFullYear(), first.getMonth()),
    to: monthStart(first.getFullYear(), first.getMonth() + 1),
    name: first.toLocaleDateString([], { month: "long" }),
    year: first.getFullYear(),
    soFar: back === 0,
  };
}

// The card on the Home page (fun.js showFunBar)
function recapCard() {
  const card = document.createElement("button");
  card.className = "funCard weeklyCard recapCard";
  card.id = "recapButton";
  const icon = document.createElement("span");
  icon.className = "bigEmoji weeklyIcon recapIcon";
  icon.appendChild(iconElement("calendar"));
  const words = document.createElement("div");
  const label = document.createElement("small");
  label.textContent = "YOUR MONTH";
  const what = document.createElement("b");
  // (the first week of a month: last month's is ready to see)
  const which = new Date().getDate() <= 7 ? "last" : "this";
  const month = recapMonth(which);
  what.textContent = month.name + (which === "last" ? " is done!" : " so far");
  const more = document.createElement("small");
  more.textContent = "See your month, and share it";
  words.append(label, what, more);
  card.append(icon, words);
  card.addEventListener("click", () => openRecap(which));
  return card;
}

// ----- The numbers -----
// Days drawn, the best run of days in a row, and challenges (from fun.js)
function recapDays(month) {
  const days = ((funStats && funStats.days) || []).filter((d) => d.day >= month.from && d.day < month.to);
  const set = new Set(days.map((d) => d.day));
  let best = 0;
  let run = 0;
  const d = new Date(month.from + "T12:00:00");
  while (true) {
    const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    if (key >= month.to) break;
    run = set.has(key) ? run + 1 : 0;
    best = Math.max(best, run);
    d.setDate(d.getDate() + 1);
  }
  return { drawn: set.size, best, challenges: days.filter((x) => x.challenge).length };
}
function recapBadges(month) {
  const earned = (funStats && funStats.earned) || {};
  const from = new Date(month.from + "T00:00:00");
  const to = new Date(month.to + "T00:00:00");
  return badgeList.filter((b) => earned[b.id] && new Date(earned[b.id]) >= from && new Date(earned[b.id]) < to);
}
// The colour you used most: from the pictures of that month's drawings.
// Each spot that isn't white, black or grey counts towards a colour name
const recapColours = [
  ["Red", "#e03131", 0], ["Orange", "#f76707", 25], ["Yellow", "#fcc419", 50], ["Green", "#2f9e44", 110],
  ["Blue", "#1c7ed6", 210], ["Purple", "#7048e8", 265], ["Pink", "#e64980", 320], ["Red", "#e03131", 360],
];
async function recapColour(month) {
  const from = new Date(month.from + "T00:00:00");
  const to = new Date(month.to + "T00:00:00");
  const drawings = (typeof allDrawings !== "undefined" ? allDrawings : []).filter(
    (d) => d.owner === currentUser.id && d.picture && new Date(d.updated_at) >= from && new Date(d.updated_at) < to,
  );
  const counts = {};
  const look = document.createElement("canvas");
  look.width = 48;
  look.height = 48;
  const p = look.getContext("2d", { willReadFrequently: true });
  for (const d of drawings.slice(0, 20)) {
    try {
      const bitmap = await createImageBitmap(await (await fetch(d.picture)).blob());
      p.clearRect(0, 0, 48, 48);
      p.drawImage(bitmap, 0, 0, 48, 48);
    } catch (problem) {
      continue;
    }
    const data = p.getImageData(0, 0, 48, 48).data;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
      const most = Math.max(r, g, b), least = Math.min(r, g, b);
      if (most - least < 0.25 || most < 0.2) continue; // (white, black or grey)
      let hue;
      if (most === r) hue = 60 * (((g - b) / (most - least) + 6) % 6);
      else if (most === g) hue = 60 * ((b - r) / (most - least) + 2);
      else hue = 60 * ((r - g) / (most - least) + 4);
      // A dark orange is brown
      if (hue >= 15 && hue < 45 && most < 0.55) {
        counts.Brown = (counts.Brown || 0) + 1;
        continue;
      }
      let near = recapColours[0];
      for (const c of recapColours) if (Math.abs(c[2] - hue) < Math.abs(near[2] - hue)) near = c;
      counts[near[0]] = (counts[near[0]] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top) return null;
  const swatch = top[0] === "Brown" ? "#8d5a3b" : recapColours.find((c) => c[0] === top[0])[1];
  return { name: top[0], swatch };
}

// ----- The window -----
async function openRecap(which) {
  recapShowing = which || "this";
  let dialog = document.getElementById("recapDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "recapDialog";
    dialog.setAttribute("aria-labelledby", "recapTitle");
    dialog.innerHTML =
      '<div class="weeklyTop"><div><small>YOUR MONTH</small><h3 id="recapTitle"></h3></div>' +
      '<button type="button" class="weeklyClose recapClose" title="Close" aria-label="Close"></button></div>' +
      '<div class="weeklyTabs recapTabs" role="tablist"><button type="button" data-month="this" role="tab">This month</button><button type="button" data-month="last" role="tab">Last month</button></div>' +
      '<p id="recapNote" role="status"></p>' +
      '<img id="recapImage" alt="" />' +
      '<ul id="recapList"></ul>' +
      '<div class="askButtons recapButtons"><button type="button" id="recapShare"></button><button type="button" id="recapSave" class="weeklyGo"></button></div>';
    setIconLabel(dialog.querySelector(".recapClose"), "x");
    setIconLabel(dialog.querySelector("#recapSave"), "download", "Save picture");
    setIconLabel(dialog.querySelector("#recapShare"), "share-2", "Share");
    dialog.querySelector(".recapClose").addEventListener("click", () => dialog.close());
    for (const tab of dialog.querySelectorAll(".recapTabs button")) tab.addEventListener("click", () => openRecap(tab.dataset.month));
    dialog.querySelector("#recapSave").addEventListener("click", saveRecap);
    dialog.querySelector("#recapShare").addEventListener("click", shareRecap);
    document.body.appendChild(dialog);
  }
  if (!dialog.open) dialog.showModal();
  await showRecap();
}

async function showRecap() {
  const dialog = document.getElementById("recapDialog");
  const showing = recapShowing;
  const month = recapMonth(showing);
  for (const tab of dialog.querySelectorAll(".recapTabs button")) {
    tab.classList.toggle("on", tab.dataset.month === showing);
    tab.setAttribute("aria-selected", String(tab.dataset.month === showing));
  }
  setIconLabel(dialog.querySelector("#recapTitle"), "calendar", month.name + " " + month.year + (month.soFar ? " (so far)" : ""));
  const note = dialog.querySelector("#recapNote");
  note.textContent = "Loading…";
  const image = dialog.querySelector("#recapImage");
  const list = dialog.querySelector("#recapList");
  list.textContent = "";
  image.removeAttribute("src");
  let server = null;
  try {
    server = Server.myMonth ? await Server.myMonth(month.from, month.to) : null;
  } catch (problem) {
    server = null; // (no update 20 yet: just the numbers this device knows)
  }
  const days = recapDays(month);
  const badges = recapBadges(month);
  const colour = await recapColour(month);
  if (recapShowing !== showing) return; // (switched months meanwhile)
  const n = (x) => Number(x) || 0;
  const numbers = [
    ["calendar", days.drawn === 1 ? "1 day you drew" : days.drawn + " days you drew"],
    ["flame", days.best === 1 ? "Best streak: 1 day" : "Best streak: " + days.best + " days in a row"],
    ["target", days.challenges === 1 ? "1 daily challenge" : days.challenges + " daily challenges"],
  ];
  if (server) {
    numbers.push(
      ["brush", n(server.drawings) === 1 ? "1 new drawing" : n(server.drawings) + " new drawings"],
      ["gamepad-2", n(server.games) === 1 ? "1 game" : n(server.games) + " games" + (n(server.wins) ? ", " + n(server.wins) + (n(server.wins) === 1 ? " win" : " wins") : "")],
      ["heart", n(server.hearts) === 1 ? "1 heart on your posts" : n(server.hearts) + " hearts on your posts"],
    );
  }
  numbers.push(["award", badges.length === 1 ? "1 new badge: " + badges[0].name : badges.length + " new badges"]);
  if (colour) numbers.push(["palette", "Your colour: " + colour.name]);
  for (const [icon, words] of numbers) {
    const li = document.createElement("li");
    setIconLabel(li, icon, words);
    list.appendChild(li);
  }
  recapPicture = drawRecap(month, days, server, badges, colour);
  image.src = recapPicture.toDataURL("image/png");
  image.alt = "Your " + month.name + " on Sunrise: " + numbers.map((x) => x[1]).join(", ");
  note.textContent = days.drawn === 0 && !(server && (n(server.drawings) || n(server.games)))
    ? month.soFar ? "Nothing yet this month. Draw something today!" : "You didn't use Sunrise much that month."
    : "";
  dialog.querySelector("#recapShare").hidden = !(navigator.share && navigator.canShare);
}

// The picture: 1080 × 1350 (a good size for phones and posts)
function drawRecap(month, days, server, badges, colour) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const p = canvas.getContext("2d");
  const sky = p.createLinearGradient(0, 0, W, H);
  sky.addColorStop(0, "#ff9a76");
  sky.addColorStop(0.5, "#ff6f91");
  sky.addColorStop(1, "#7860d8");
  p.fillStyle = sky;
  p.fillRect(0, 0, W, H);
  // The sun
  p.fillStyle = "rgba(255, 255, 255, 0.18)";
  p.beginPath();
  p.arc(W - 150, 170, 220, 0, Math.PI * 2);
  p.fill();
  p.fillStyle = "white";
  p.textBaseline = "alphabetic";
  p.font = "700 44px Inter, Arial, sans-serif";
  p.fillText("My " + month.name + " on Sunrise", 80, 140);
  p.font = "800 120px Inter, Arial, sans-serif";
  p.fillText(currentUser.displayName.slice(0, 14), 80, 280);
  // The numbers: big tiles
  const n = (x) => Number(x) || 0;
  const tiles = [
    [String(days.drawn), days.drawn === 1 ? "day drawing" : "days drawing"],
    [String(days.best), "best streak"],
    [server ? String(n(server.drawings)) : String(days.challenges), server ? "new drawings" : "challenges"],
    [server ? String(n(server.wins)) : String(badges.length), server ? (n(server.wins) === 1 ? "game won" : "games won") : "new badges"],
    [server ? String(n(server.hearts)) : "", server ? "hearts" : ""],
    [String(badges.length), badges.length === 1 ? "new badge" : "new badges"],
  ].filter((t) => t[1]);
  const tileW = (W - 80 * 2 - 30) / 2;
  const tileH = 200;
  tiles.slice(0, 6).forEach(function ([big, small], i) {
    const x = 80 + (i % 2) * (tileW + 30);
    const y = 360 + Math.floor(i / 2) * (tileH + 30);
    p.fillStyle = "rgba(255, 255, 255, 0.92)";
    p.beginPath();
    if (p.roundRect) p.roundRect(x, y, tileW, tileH, 36);
    else p.rect(x, y, tileW, tileH); // (older browsers: square corners)
    p.fill();
    p.fillStyle = "#3b2a6b";
    p.font = "800 96px Inter, Arial, sans-serif";
    p.fillText(big, x + 40, y + 115);
    p.fillStyle = "#6b5a92";
    p.font = "600 38px Inter, Arial, sans-serif";
    p.fillText(small, x + 40, y + 170);
  });
  // Your colour
  if (colour) {
    const y = 360 + 3 * (tileH + 30) + 20;
    p.fillStyle = colour.swatch;
    p.beginPath();
    p.arc(120, y + 40, 40, 0, Math.PI * 2);
    p.fill();
    p.strokeStyle = "white";
    p.lineWidth = 8;
    p.stroke();
    p.fillStyle = "white";
    p.font = "700 46px Inter, Arial, sans-serif";
    p.fillText("Your colour: " + colour.name, 190, y + 56);
  }
  p.font = "800 54px Inter, Arial, sans-serif";
  p.fillText("sunrise.", 80, H - 80);
  return canvas;
}

function saveRecap() {
  if (!recapPicture) return;
  const month = recapMonth(recapShowing);
  recapPicture.toBlob((blob) => downloadFile(blob, "sunrise-" + month.from.slice(0, 7) + ".png"), "image/png");
}
async function shareRecap() {
  if (!recapPicture) return;
  const month = recapMonth(recapShowing);
  const blob = await new Promise((done) => recapPicture.toBlob(done, "image/png"));
  const file = new File([blob], "sunrise-" + month.from.slice(0, 7) + ".png", { type: "image/png" });
  if (!navigator.canShare || !navigator.canShare({ files: [file] })) {
    saveRecap();
    return;
  }
  try {
    await navigator.share({ files: [file], title: "My " + month.name + " on Sunrise" });
  } catch (problem) {
    // (closed the share sheet: fine)
  }
}
