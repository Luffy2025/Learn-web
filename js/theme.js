// Dark mode, installing Sunrise as an app, and the keyboard shortcuts page

// ===== Dark mode =====
// "light", "dark", or nothing saved = the same as your device.
// (A tiny script at the top of hello.html sets it before anything shows,
// so the page never flashes light first)
function themeChoice() {
  try {
    return localStorage.getItem("sunrise-theme");
  } catch (problem) {
    return null;
  }
}
function themeNow() {
  const saved = themeChoice();
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function showTheme() {
  const dark = themeNow() === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  // The phone's top bar matches: both theme-color lines get your choice
  // (even if it's not the same as the phone's own light/dark setting)
  for (const meta of document.querySelectorAll('meta[name="theme-color"]'))
    meta.content = dark ? "#14131d" : "#7860d8";
  // The buttons say what pressing them does
  for (const button of document.querySelectorAll(".themeButton")) {
    setIconLabel(button, dark ? "sun" : "moon", button.dataset.words === "yes" ? (dark ? "Light mode" : "Dark mode") : null);
    button.title = dark ? "Light mode" : "Dark mode (for drawing at night)";
  }
}
function toggleTheme() {
  try {
    localStorage.setItem("sunrise-theme", themeNow() === "dark" ? "light" : "dark");
  } catch (problem) {
    // (private browsing: it just won't be remembered)
  }
  showTheme();
  if (typeof themeChanged === "function") themeChanged(); // (kept with your account: settings.js)
}
// The device changed (like at sunset), and you haven't picked: follow it
if (window.matchMedia)
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
    if (!themeChoice()) showTheme();
  });
showTheme();

// ===== Install as an app =====
// Sunrise can go on your home screen and open full screen, like an app.
// (sw.js keeps a copy of Sunrise's files, so it opens fast and even
// starts without the internet.) Chrome, Edge and Android ask with an
// Install button; on iPhone and iPad it's Share → Add to Home Screen
let installAsk = null; // the browser's "install?" question, saved for later
window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault(); // (we show our own button instead)
  installAsk = event;
  for (const button of document.querySelectorAll(".installButton")) button.style.display = "";
});
async function installApp() {
  if (!installAsk) {
    openShortcuts(); // (the help page says how to on iPhone and iPad)
    return;
  }
  installAsk.prompt();
  await installAsk.userChoice;
  installAsk = null;
  for (const button of document.querySelectorAll(".installButton")) button.style.display = "none";
}
window.addEventListener("appinstalled", function () {
  for (const button of document.querySelectorAll(".installButton")) button.style.display = "none";
});
function startOffline() {
  // (only on a real website: a file you double-clicked can't have one)
  if ("serviceWorker" in navigator && location.protocol.startsWith("http"))
    navigator.serviceWorker.register("sw.js").catch(function () {
      // no offline copy: Sunrise still works online
    });
  startUpdateCheck();
}

// ===== A new version of Sunrise =====
// An installed Sunrise can stay open for days, so it would never get a new
// version. Each time you come back to it (and every 30 minutes) it quietly
// checks the website's page: a different version (the ?v=… on the files)
// shows a note at the top with Reload. (Reload saves your drawing first.)
function runningVersion() {
  const file = document.querySelector('script[src*="?v="]');
  const found = file && file.getAttribute("src").match(/\?v=([\w-]+)/);
  return found ? found[1] : null;
}
async function checkForUpdate() {
  if (!location.protocol.startsWith("http") || !navigator.onLine || document.getElementById("updateNote")) return;
  const mine = runningVersion();
  if (!mine) return;
  try {
    const page = await fetch(location.pathname, { cache: "no-store" });
    if (!page.ok) return;
    const found = (await page.text()).match(/\?v=([\w-]+)/);
    if (found && found[1] !== mine) showUpdateNote();
  } catch (problem) {
    // (no internet just now: try again later)
  }
}
function startUpdateCheck() {
  if (!location.protocol.startsWith("http")) return;
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") checkForUpdate();
  });
  setInterval(checkForUpdate, 30 * 60 * 1000);
}
function showUpdateNote() {
  // The offline helper saves the new files now, so they're ready offline too
  if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage({ saveSunrise: true });
  const note = document.createElement("div");
  note.id = "updateNote";
  note.setAttribute("role", "status");
  const words = document.createElement("span");
  words.textContent = "A new version of Sunrise is ready.";
  const reload = document.createElement("button");
  reload.id = "updateButton";
  setIconLabel(reload, "rotate-cw", "Reload");
  reload.addEventListener("click", async function () {
    reload.disabled = true;
    try {
      if (typeof saveNow === "function") await saveNow(); // (your drawing first)
    } catch (problem) {
      // (it's kept on this device anyway: offline saving)
    }
    location.reload();
  });
  const later = document.createElement("button");
  later.className = "roundButton";
  later.title = "Later";
  later.setAttribute("aria-label", "Later");
  later.appendChild(iconElement("x"));
  later.addEventListener("click", () => note.remove());
  note.append(words, reload, later);
  document.body.appendChild(note);
}

// ===== Keyboard shortcuts =====
// The list on the help page (press ? to open it)
const shortcutList = [
  ["Drawing", [
    ["Hold still 2 seconds", "Straight line, or a perfect shape (Perfect shapes)"],
    ["Ctrl + Z", "Undo"], ["Ctrl + Y  or  Ctrl + Shift + Z", "Redo"],
    ["Ctrl + S", "Save Picture"],
  ]],
  ["Items (text, shapes, photos)", [
    ["Ctrl + C / X / V", "Copy, cut, paste (paste a picture from anywhere)"],
    ["Ctrl + D", "Duplicate"], ["Ctrl + A", "Select everything"],
    ["Delete  or  Backspace", "Delete what's selected"],
    ["Arrow keys", "Nudge 1 pixel (Shift + arrow: 10)"],
    ["Shift + click / Shift + drag", "Select several"],
    ["Shift while turning", "Turn in steps of 15°"], ["Alt while dragging", "No snapping"],
  ]],
  ["Select tool (a lifted part)", [
    ["Enter", "Put it down"], ["Esc  or  Ctrl + Z", "Put it back where it was"], ["Delete", "Delete it"],
    ["Arrow keys", "Nudge 1 pixel (Shift + arrow: 10)"], ["Shift while turning", "Turn in steps of 15°"],
  ]],
  ["Curve tool", [
    ["Enter  or  double-click", "Finish"], ["Esc", "Throw it away"], ["Backspace", "Take the last point away"],
  ]],
  ["View", [
    ["Ctrl + mouse wheel  or  pinch", "Zoom"],
  ]],
  ["Chat", [
    ["Hold down (or right-click) a message", "React, reply, edit or unsend"],
    ["Esc", "Stop editing"],
  ]],
];
function openShortcuts() {
  const list = document.getElementById("shortcutList");
  list.textContent = "";
  // The ones you can change (see shortcuts.js): click the key
  const head = document.createElement("h4");
  head.textContent = "Tools and view (click a key to change it)";
  head.style.cssText = "margin: 12px 0 4px 0; color: var(--sr-deep)";
  list.appendChild(head);
  for (const action of hotkeyActions) {
    const row = document.createElement("div");
    row.style.cssText = "display: flex; align-items: center; gap: 10px; padding: 3px 0; border-bottom: 1px solid var(--sr-line); font-size: 13px";
    const cell = document.createElement("span");
    cell.style.cssText = "flex: 0 0 210px";
    const key = document.createElement("button");
    key.className = "keycap";
    key.dataset.hotkey = action.id;
    key.textContent = keyName(hotkeyOf(action));
    key.title = "Change the key for " + action.label;
    key.addEventListener("click", function () {
      waitForHotkey(action.id, key);
    });
    cell.appendChild(key);
    const w = document.createElement("span");
    w.textContent = action.label;
    row.append(cell, w);
    list.appendChild(row);
  }
  for (const [group, rows] of shortcutList) {
    const head = document.createElement("h4");
    head.textContent = group;
    head.style.cssText = "margin: 12px 0 4px 0; color: var(--sr-deep)";
    list.appendChild(head);
    for (const [keys, what] of rows) {
      const row = document.createElement("div");
      row.style.cssText = "display: flex; gap: 10px; padding: 3px 0; border-bottom: 1px solid var(--sr-line); font-size: 13px";
      const k = document.createElement("span");
      k.style.cssText = "flex: 0 0 210px; font-family: ui-monospace, Consolas, monospace; font-weight: 600";
      k.textContent = keys;
      const w = document.createElement("span");
      w.textContent = what;
      row.append(k, w);
      list.appendChild(row);
    }
  }
  const dialog = document.getElementById("shortcutDialog");
  if (!dialog.open) dialog.showModal();
}
// ? (Shift + /) opens it, anywhere (but not while you're typing)
document.addEventListener("keydown", function (event) {
  if (event.key !== "?") return;
  const active = document.activeElement;
  if (active && (active.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(active.tagName))) return;
  if (document.querySelector("dialog[open]")) return;
  event.preventDefault();
  openShortcuts();
});
