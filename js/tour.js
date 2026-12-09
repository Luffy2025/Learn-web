// The welcome tour and "What's new"
//
// Welcome tour: the first time you see the apps page (and the first time
// you open a drawing) a few bubbles point at the main things. Each
// account sees each tour once on each device. Account → "Show me around"
// plays it again.
//
// What's new: after an update, a small window lists what's new (once).
// People who are brand new get the tour instead.

// ===== Welcome tour =====
const tours = {
  apps: [
    { title: "Welcome to Sunrise!", words: "A quick look around. It takes 20 seconds (press Skip any time)." },
    { target: "#appsPage .app:nth-child(1)", title: "Draw", words: "Make drawings, start from a template, add photos and stickers, and draw together with friends." },
    { target: "#appsPage .app:nth-child(2)", title: "Chat", words: "Message your friends and groups. Send photos, voice messages, and call each other." },
    { target: "#gamesAppButton", title: "Games", words: "Quick drawing games: play Draw & Guess with friends, or practise on your own." },
    { target: "#appsAccountButton", title: "Your account", words: "Your profile picture, notifications, drawing space and badges are here." },
  ],
  editor: [
    { target: "#brushTool", around: "parent", title: "Your tools", words: "Brush, eraser, select, fill and more. Each has a key: press ? to see them all." },
    { target: "#brushColour", around: "parent", title: "Colour and size", words: "Pick a colour and how thick the brush is." },
    { target: "#toolsButton", title: "Menus", words: "Insert adds photos, stickers, shapes and text. Tools has brushes, the ruler, guides and animation." },
    { target: "#layerList", around: "parent", title: "Layers", words: "Drag rows to put things in front or behind. Change how see-through a layer is underneath." },
    { target: "#shareDrawingButton", title: "Draw together", words: "Share a drawing with friends and you can all draw on it at the same time." },
    { target: "#bottomPanel", title: "Chat while you draw", words: "Your chats are right here, so you don't have to leave your drawing." },
  ],
};
let tourNow = null; // { name, steps, at, box, bubble }

function tourKey(name) {
  return "sunrise-tour-" + name + "-" + (currentUser ? currentUser.id : "nobody");
}
function tourSeen(name) {
  try {
    return localStorage.getItem(tourKey(name)) === "done";
  } catch (problem) {
    return true; // (no storage: don't keep showing it)
  }
}
function markTourSeen(name) {
  try {
    localStorage.setItem(tourKey(name), "done");
  } catch (problem) {
    // (fine)
  }
}
// showScreen calls this: a tour the first time you see a screen
function maybeShowTour(screen) {
  if (window.sunriseNoTour || !currentUser || tourNow) return;
  if (!tours[screen] || tourSeen(screen)) {
    if (screen === "apps" || screen === "home") maybeShowNews();
    return;
  }
  // (a moment later, so the screen has finished drawing)
  setTimeout(function () {
    if (currentScreen === screen && !tourNow && !document.querySelector("dialog[open]")) startTour(screen);
  }, 400);
}
function startTour(name) {
  endTour(false);
  markNewsSeen(); // (the tour shows everything: no "What's new" as well)
  const steps = tours[name].filter(function (step) {
    return !step.target || visibleTarget(step);
  });
  if (steps.length === 0) return;
  const box = document.createElement("div");
  box.id = "tourSpot";
  const bubble = document.createElement("div");
  bubble.id = "tourBubble";
  bubble.setAttribute("role", "dialog");
  bubble.setAttribute("aria-live", "polite");
  document.body.append(box, bubble);
  tourNow = { name, steps, at: 0, box, bubble };
  showTourStep();
}
function visibleTarget(step) {
  let el = document.querySelector(step.target);
  if (el && step.around === "parent") el = el.parentElement;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  // (it must be on the screen: not hidden, or slid away like the phone side panel)
  const onScreen = r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth && getComputedStyle(el).visibility !== "hidden";
  return onScreen ? el : null;
}
function showTourStep() {
  const t = tourNow;
  if (!t) return;
  const step = t.steps[t.at];
  const el = step.target ? visibleTarget(step) : null;
  // The spotlight: a hole round the thing (the rest of the page goes dim)
  if (el) {
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = el.getBoundingClientRect();
    const pad = 6;
    Object.assign(t.box.style, {
      display: "",
      left: r.left - pad + "px",
      top: r.top - pad + "px",
      width: r.width + pad * 2 + "px",
      height: r.height + pad * 2 + "px",
    });
  } else Object.assign(t.box.style, { display: "", left: "50%", top: "40%", width: "0px", height: "0px" });
  // The bubble: words and buttons
  const b = t.bubble;
  b.textContent = "";
  const count = document.createElement("small");
  count.textContent = t.at + 1 + " of " + t.steps.length;
  const title = document.createElement("b");
  title.textContent = step.title;
  const words = document.createElement("p");
  words.textContent = step.words;
  const buttons = document.createElement("div");
  buttons.className = "tourButtons";
  const skip = document.createElement("button");
  skip.textContent = "Skip";
  skip.className = "tourSkip";
  skip.addEventListener("click", () => endTour(true));
  buttons.appendChild(skip);
  if (t.at > 0) {
    const back = document.createElement("button");
    setIconLabel(back, "chevron-left", "Back");
    back.addEventListener("click", function () {
      t.at--;
      showTourStep();
    });
    buttons.appendChild(back);
  }
  const last = t.at === t.steps.length - 1;
  const next = document.createElement("button");
  next.className = "tourNext";
  if (last) setIconLabel(next, "check", "Got it");
  else next.append(document.createTextNode("Next "), iconElement("chevron-right"));
  next.addEventListener("click", function () {
    if (last) endTour(true);
    else {
      t.at++;
      showTourStep();
    }
  });
  buttons.appendChild(next);
  b.append(count, title, words, buttons);
  placeTourBubble(el);
  next.focus();
}
// Put the bubble under the thing (or above it, or beside it), on screen
function placeTourBubble(el) {
  const b = tourNow.bubble;
  const w = Math.min(320, window.innerWidth - 24);
  b.style.width = w + "px";
  const h = b.offsetHeight;
  let left;
  let top;
  if (!el) {
    left = (window.innerWidth - w) / 2;
    top = (window.innerHeight - h) / 2;
  } else {
    const r = el.getBoundingClientRect();
    left = r.left + r.width / 2 - w / 2;
    if (r.bottom + 14 + h < window.innerHeight) top = r.bottom + 14;
    else if (r.top - 14 - h > 0) top = r.top - 14 - h;
    else {
      // No room above or below: beside it, or over the middle
      top = Math.max(12, Math.min(window.innerHeight - h - 12, r.top + r.height / 2 - h / 2));
      left = r.right + 14 + w < window.innerWidth ? r.right + 14 : r.left - 14 - w > 0 ? r.left - 14 - w : (window.innerWidth - w) / 2;
    }
  }
  b.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, left)) + "px";
  b.style.top = Math.max(12, top) + "px";
}
function endTour(finished) {
  if (!tourNow) return;
  if (finished) markTourSeen(tourNow.name);
  tourNow.box.remove();
  tourNow.bubble.remove();
  tourNow = null;
}
// Escape skips; the window changing size moves the spotlight
document.addEventListener("keydown", function (event) {
  if (tourNow && event.key === "Escape") endTour(true);
});
window.addEventListener("resize", function () {
  if (tourNow) showTourStep();
});
// Account → "Show me around": the tour for where you are
function replayTour() {
  const account = document.getElementById("accountDialog");
  if (account && account.open) account.close();
  const name = currentScreen === "editor" ? "editor" : "apps";
  if (name === "apps" && currentScreen !== "apps") showApps();
  setTimeout(() => startTour(name), 300);
}

// ===== What's new =====
// Add to the top of this list with each update (and change newsVersion)
const newsVersion = "2026-12-11";
const newsItems = [
  { icon: "maximize-2", words: "Smoother moving, resizing and turning (like Canva): round handles that stay the same size, side handles to stretch shapes, and a turn handle that clicks to 45° and 90°." },
  { icon: "trash-2", words: "Drag something right off the page and let go to delete it (Undo brings it back)." },
  { icon: "eye", words: "See-through: a see-through background (Home → Background), and Transparency for photos, stickers, shapes and text." },
  { icon: "stamp", words: "New tools: Lasso fill, Clone, Lighten and Darken." },
  { icon: "layers", words: "Layers: change how see-through a layer is, blend modes (like Multiply for shadows), alpha lock, Duplicate and Merge down. Drag rows to reorder them." },
  { icon: "ruler", words: "A ruler for straight lines, and a reference picture to look at while you draw (Tools)." },
  { icon: "gamepad-2", words: "Two new games: Finish the Drawing, and Pass the Picture with friends." },
  { icon: "flag", words: "Report a message or person if something isn't right. If 5 different people report someone, they can't send messages for a while." },
  { icon: "copy-check", words: "Pick several things on the canvas (or several of your messages) and delete them together." },
  { icon: "qr-code", words: "Share Sunrise with a QR code: friends just point their phone camera at it." },
  { icon: "gamepad-2", words: "Game invites: friends get a Join button (and a pop-up in 1-to-1 chats)." },
  { icon: "trophy", words: "The weekly challenge: post your drawing and vote for your friends' ones." },
  { icon: "wifi-off", words: "No internet? Your drawing is kept on this device and saved when you're back online." },
  { icon: "monitor-smartphone", words: "Everything fits better on phones and tablets." },
];
function newsKey() {
  return "sunrise-news-seen";
}
function markNewsSeen() {
  try {
    localStorage.setItem(newsKey(), newsVersion);
  } catch (problem) {
    // (fine)
  }
}
function maybeShowNews() {
  let seen = null;
  try {
    seen = localStorage.getItem(newsKey());
  } catch (problem) {
    return;
  }
  if (seen === newsVersion || window.sunriseNoTour) return;
  // Brand new here (never saw a tour)? They get the tour, not the news
  if (!tourSeen("apps")) return;
  setTimeout(function () {
    if (!document.querySelector("dialog[open]") && !tourNow) openNews();
  }, 600);
}
function openNews() {
  markNewsSeen();
  let dialog = document.getElementById("newsDialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "newsDialog";
    dialog.innerHTML = '<h3></h3><ul class="newsList"></ul><div class="newsButtons"><button class="newsOk">Great!</button></div>';
    setIconLabel(dialog.querySelector("h3"), "sparkles", "What's new in Sunrise");
    dialog.querySelector(".newsOk").addEventListener("click", () => dialog.close());
    document.body.appendChild(dialog);
  }
  const list = dialog.querySelector(".newsList");
  list.textContent = "";
  for (const item of newsItems) {
    const li = document.createElement("li");
    li.append(iconElement(item.icon), document.createTextNode(item.words));
    list.appendChild(li);
  }
  if (!dialog.open) dialog.showModal();
}
