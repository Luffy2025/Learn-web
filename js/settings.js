// Settings: how Sunrise looks and feels for you (Account → Settings).
// Only the look and small comforts: colours, light or dark, the
// background, the font, the chat's text size and background, animations,
// pop-ups and sounds. Nothing here changes how anything works.
// Kept with your account (update 16), so they're the same on every
// device you log in on. A copy is kept on the device too, so Sunrise
// shows your colours straight away, even before you've logged in.

const lookKey = "sunrise-look";
const lookDefaults = {
  accent: "#7860d8", // Sunrise's purple
  bubble: "accent", // your messages' colour: "accent" (the same) or a colour
  chatText: "normal", // small, normal, large, huge
  chatBack: "plain", // the chat's background
  motion: "on", // "calm": no animations
  popups: true, // a note at the top for new messages (msgalert.js)
  sounds: true, // the soft ding for new messages (msgalert.js)
  theme: "device", // light, dark, or device (like the device)
  page: "default", // the background behind everything: "default" or a colour
  font: "sunrise", // the font for Sunrise's words (not your drawings')
  mutedCalls: [], // people whose calls don't ring for you (their ids)
  tours: [], // the tours you've seen (tour.js), so each shows once on your account
};
const accentChoices = [
  ["#7860d8", "Purple (Sunrise)"],
  ["#ff7e5f", "Sunrise orange"],
  ["#e64980", "Pink"],
  ["#e03131", "Red"],
  ["#f08c00", "Amber"],
  ["#2f9e44", "Green"],
  ["#0c8599", "Teal"],
  ["#1c7ed6", "Blue"],
  ["#495057", "Grey"],
];
const pageChoices = [
  ["default", "Sunrise (the normal one)"],
  ["#fff4e6", "Cream"],
  ["#ffe8cc", "Peach"],
  ["#ffdeeb", "Pink"],
  ["#e5dbff", "Lavender"],
  ["#d0ebff", "Sky"],
  ["#c3fae8", "Mint"],
  ["#d3f9d8", "Green"],
  ["#e9ecef", "Grey"],
];
const fontChoices = {
  sunrise: { name: "Sunrise", family: null },
  rounded: { name: "Rounded", family: '"Fredoka", ui-rounded, system-ui, sans-serif' },
  modern: { name: "Modern", family: '"Poppins", system-ui, sans-serif' },
  classic: { name: "Classic", family: '"Playfair Display", Georgia, serif' },
  device: { name: "My device's", family: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
};
const chatTextSizes = { small: 13, normal: 0, large: 17, huge: 20 };
const chatBacks = {
  plain: { name: "Plain" },
  dots: { name: "Dots" },
  soft: { name: "Soft colour" },
  sunset: { name: "Sunset" },
  night: { name: "Night sky" },
  grid: { name: "Paper" },
};

// Only settings that make sense (they come from the device or the server)
function cleanLook(raw) {
  const look = Object.assign({}, lookDefaults);
  if (!raw || typeof raw !== "object") return look;
  const hex = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  if (hex(raw.accent)) look.accent = raw.accent.toLowerCase();
  if (raw.bubble === "accent" || hex(raw.bubble)) look.bubble = String(raw.bubble).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(chatTextSizes, raw.chatText)) look.chatText = raw.chatText;
  if (Object.prototype.hasOwnProperty.call(chatBacks, raw.chatBack)) look.chatBack = raw.chatBack;
  if (raw.motion === "calm" || raw.motion === "on") look.motion = raw.motion;
  if (typeof raw.popups === "boolean") look.popups = raw.popups;
  if (typeof raw.sounds === "boolean") look.sounds = raw.sounds;
  if (["light", "dark", "device"].includes(raw.theme)) look.theme = raw.theme;
  if (raw.page === "default" || hex(raw.page)) look.page = String(raw.page).toLowerCase();
  if (Object.prototype.hasOwnProperty.call(fontChoices, raw.font)) look.font = raw.font;
  if (Array.isArray(raw.mutedCalls))
    look.mutedCalls = raw.mutedCalls.filter((id) => typeof id === "string" && /^[0-9a-f-]{8,40}$/i.test(id)).slice(0, 100);
  if (Array.isArray(raw.tours)) look.tours = [...new Set(raw.tours.filter((n) => typeof n === "string" && /^[a-z]{2,20}$/.test(n)))].slice(0, 30);
  return look;
}
function lookNow() {
  let look;
  try {
    look = cleanLook(JSON.parse(localStorage.getItem(lookKey) || "{}"));
  } catch (problem) {
    look = cleanLook({});
  }
  // (light or dark is also kept on its own, for the tiny script that sets
  // it before the page shows: theme.js)
  const theme = typeof themeChoice === "function" ? themeChoice() : null;
  look.theme = theme === "light" || theme === "dark" ? theme : "device";
  return look;
}
// Keep the settings on this device (and show them). fromAccount = they
// came from your account, so there's no need to send them back
function saveLook(look, fromAccount) {
  try {
    localStorage.setItem(lookKey, JSON.stringify(look));
    if (look.theme === "device") localStorage.removeItem("sunrise-theme");
    else localStorage.setItem("sunrise-theme", look.theme);
  } catch (problem) {
    // (private browsing: it works until Sunrise is closed)
  }
  if (typeof showTheme === "function") showTheme();
  applySettingsLook(look);
  if (!fromAccount) sendLookSoon();
}

// ----- With your account -----
let lookSendTimer = null;
let lookLoadedAt = 0;
// Changed something: send it to your account (a moment later, so dragging
// through colours sends just the last one)
function sendLookSoon() {
  if (!currentUser) return;
  clearTimeout(lookSendTimer);
  lookSendTimer = setTimeout(function () {
    if (!currentUser) return;
    Server.saveSettings(lookNow()).catch(function () {
      // (offline, or no update 16 yet: it's still kept on this device)
    });
  }, 700);
}
// Logged in (or came back to Sunrise): your settings from your account.
// None there yet? This device's ones become your account's (but not the
// tours someone else saw here). accountLookReady: done (tour.js waits for
// it, so a tour you saw on another device doesn't show again here)
let accountLookReady = Promise.resolve();
let lookLoadedFor = null; // whose settings from their account are on this device now
// The tours you've seen, from your account (none until they've arrived:
// this device's copy might be someone else's)
function accountToursSeen() {
  return currentUser && lookLoadedFor === currentUser.id ? lookNow().tours : [];
}
function addAccountTourSeen(name) {
  if (!currentUser || lookLoadedFor !== currentUser.id) return;
  const look = lookNow();
  if (look.tours.includes(name)) return;
  look.tours.push(name);
  saveLook(look); // (and to your account)
}
function loadAccountLook() {
  accountLookReady = loadAccountLookNow();
  return accountLookReady;
}
async function loadAccountLookNow() {
  if (!currentUser) return;
  let saved;
  try {
    saved = await Server.mySettings();
  } catch (problem) {
    return; // (offline, or no update 16 yet: this device's settings)
  }
  lookLoadedAt = Date.now();
  lookLoadedFor = currentUser.id;
  // (tours you saw on this device before they were kept with your account)
  const seenHere = typeof toursSeenOnDevice === "function" ? toursSeenOnDevice() : [];
  if (saved && typeof saved === "object" && Object.keys(saved).length) {
    const look = cleanLook(saved);
    const known = look.tours.length;
    look.tours = [...new Set(look.tours.concat(seenHere))].slice(0, 30);
    if (JSON.stringify(look) !== JSON.stringify(lookNow())) {
      saveLook(look, look.tours.length === known); // (new ones from this device: tell your account)
      const pane = document.getElementById("accountPaneSettings");
      if (pane && !pane.hidden) showSettings();
    }
  } else {
    // Nothing on your account yet: this device's settings become yours,
    // with only the tours YOU saw (someone else may have used this device)
    const look = lookNow();
    look.tours = seenHere;
    saveLook(look, true);
    if (JSON.stringify(look) !== JSON.stringify(cleanLook({ theme: look.theme }))) sendLookSoon();
  }
}
// Back to Sunrise after a while: maybe you changed them on another device
document.addEventListener("visibilitychange", function () {
  if (!document.hidden && currentUser && Date.now() - lookLoadedAt > 60000) loadAccountLook();
});
// The sun/moon button in the top bars changed light or dark (theme.js)
function themeChanged() {
  if (!currentUser) return;
  saveLook(lookNow());
  const pane = document.getElementById("accountPaneSettings");
  if (pane && !pane.hidden) showSettings();
}
function changeLook(name, value) {
  const look = lookNow();
  look[name] = value;
  saveLook(look);
  showSettings();
}
function resetLook() {
  // (only how it looks: the tours you've seen and muted calls stay)
  const now = lookNow();
  saveLook(cleanLook({ tours: now.tours, mutedCalls: now.mutedCalls }));
  showSettings();
}

// A colour's hue, saturation and lightness (from "#rrggbb")
function colourHsl(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex));
  if (!m) return { h: 253, s: 60 };
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100) };
}

// Put the settings on the page (a <style> of their own, after the others)
function applySettingsLook(look) {
  let style = document.getElementById("userLook");
  if (!style) {
    style = document.createElement("style");
    style.id = "userLook";
    document.head.appendChild(style);
  }
  let css = "";
  const { h, s } = colourHsl(look.accent);
  const sat = Math.min(85, Math.max(s, 12)); // (grey stays greyish)
  // The main colour: buttons, highlights, links (light and dark mode)
  if (look.accent.toLowerCase() !== lookDefaults.accent) {
    css +=
      ":root{--sr-coral:hsl(" + h + "," + sat + "%,60%);--sr-orange:hsl(" + h + "," + sat + "%,72%);--sr-deep:hsl(" + h + "," + Math.round(sat * 0.9) + "%,45%);" +
      "--sr-soft:hsl(" + h + ",90%,95%);--sr-grad:linear-gradient(110deg,hsl(" + h + "," + sat + "%,52%),hsl(" + h + "," + sat + "%,64%));}" +
      'html[data-theme="dark"]{--sr-coral:hsl(' + h + "," + sat + "%,66%);--sr-deep:hsl(" + h + ",100%,82%);--sr-soft:hsl(" + h + "," + Math.round(sat * 0.4) + "%,24%);}";
  }
  // Your messages' colour (it follows the main colour unless you pick one)
  const bubble = look.bubble === "accent" ? (look.accent.toLowerCase() !== lookDefaults.accent ? look.accent : null) : look.bubble;
  if (bubble) {
    const b = colourHsl(bubble);
    css += ".mine .bubble{background:hsl(" + b.h + "," + Math.min(90, Math.max(b.s, 15)) + "%,92%) !important}";
    css += 'html[data-theme="dark"] .mine .bubble{background:hsl(' + b.h + "," + Math.round(Math.min(90, Math.max(b.s, 15)) * 0.45) + "%,28%) !important}";
  }
  // The chat's text size
  const size = chatTextSizes[look.chatText];
  if (size) css += ".bubble,#chatAppBody .bubble,#bottomPanel .bubble{font-size:" + size + "px !important}";
  // The chat's background
  const backs = {
    dots: "radial-gradient(circle,hsl(" + h + ",40%,80%) 1.2px,transparent 1.6px) 0 0/18px 18px",
    soft: "linear-gradient(180deg,hsl(" + h + ",70%,97%),hsl(" + h + ",60%,92%))",
    sunset: "linear-gradient(170deg,#fff4e6,#ffe3e3 50%,#f3d9fa)",
    night: "linear-gradient(170deg,#1b1840,#2b2160 60%,#3d2a6d)",
    grid: "linear-gradient(#0000000a 1px,transparent 1px) 0 0/100% 24px,#fffdf6",
  };
  const darkBacks = {
    dots: "radial-gradient(circle,hsl(" + h + ",25%,35%) 1.2px,transparent 1.6px) 0 0/18px 18px",
    soft: "linear-gradient(180deg,hsl(" + h + ",25%,13%),hsl(" + h + ",30%,18%))",
    sunset: "linear-gradient(170deg,#2a1d24,#2b1a2e 50%,#1f1a33)",
    night: "linear-gradient(170deg,#0e0c22,#18133a 60%,#231a45)",
    grid: "linear-gradient(#ffffff0d 1px,transparent 1px) 0 0/100% 24px,#16151f",
  };
  if (backs[look.chatBack]) {
    css += "#messageList{background:" + backs[look.chatBack] + " !important}";
    css += 'html[data-theme="dark"] #messageList{background:' + darkBacks[look.chatBack] + " !important}";
    if (look.chatBack === "night") css += "#messageList .metaLine,#messageList .dayLine{color:#d0c8ff !important}";
  }
  // The background behind everything (soft, so words stay easy to read)
  if (look.page !== "default") {
    const p = colourHsl(look.page);
    const ps = Math.min(90, p.s);
    css +=
      ":root{--sr-bg:hsl(" + p.h + "," + ps + "%,95%)}" +
      'html[data-theme="dark"]{--sr-bg:hsl(' + p.h + "," + Math.round(Math.max(ps, 20) * 0.35) + "%,9%)}";
  }
  // The font (for Sunrise's words: text in your drawings keeps its own)
  const font = fontChoices[look.font] && fontChoices[look.font].family;
  if (font) css += "html body,html body button,html body input,html body select,html body textarea,html body dialog{font-family:" + font + "!important}";
  style.textContent = css;
  // Animations
  document.documentElement.classList.toggle("calmMotion", look.motion === "calm");
}

// ----- Muting someone's calls -----
// (kept with your account like the other settings, so their calls don't
// ring on any of your devices: the server checks it before ringing them)
function callsMutedFrom(id) {
  return lookNow().mutedCalls.includes(id);
}
function setCallsMuted(id, muted) {
  const look = lookNow();
  look.mutedCalls = look.mutedCalls.filter((x) => x !== id);
  if (muted) look.mutedCalls.push(id);
  saveLook(look);
}

// ----- The Settings tab -----
function settingRow(title, about) {
  const row = document.createElement("div");
  row.className = "settingRow";
  const words = document.createElement("div");
  const b = document.createElement("b");
  b.textContent = title;
  words.appendChild(b);
  if (about) {
    const p = document.createElement("small");
    p.textContent = about;
    words.appendChild(p);
  }
  row.appendChild(words);
  return row;
}
function choiceButtons(options, now, pick) {
  const box = document.createElement("div");
  box.className = "settingChoices";
  for (const [value, label, iconName] of options) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = value;
    setIconLabel(b, iconName || null, label);
    b.classList.toggle("on", value === now);
    b.setAttribute("aria-pressed", value === now ? "true" : "false");
    b.addEventListener("click", () => pick(value));
    box.appendChild(b);
  }
  return box;
}
function colourSwatches(now, pick, withSame, choices) {
  const box = document.createElement("div");
  box.className = "settingSwatches";
  const base = choices || accentChoices;
  const list = withSame ? [["accent", "The same as the main colour"]].concat(base) : base;
  let found = false;
  for (const [value, label] of list) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.dataset.value = value;
    b.title = label;
    b.setAttribute("aria-label", label);
    if (value === "accent") {
      b.classList.add("sameSwatch");
      b.appendChild(iconElement("link"));
    } else if (value === "default") {
      b.classList.add("sameSwatch");
      b.appendChild(iconElement("sun"));
    } else b.style.background = value;
    const on = String(now).toLowerCase() === value;
    if (on) found = true;
    b.classList.toggle("on", on);
    b.addEventListener("click", () => pick(value));
    box.appendChild(b);
  }
  // Any colour you like
  const own = document.createElement("label");
  own.className = "swatch ownSwatch" + (!found ? " on" : "");
  own.title = "Pick any colour";
  const input = document.createElement("input");
  input.type = "color";
  input.value = !found && /^#[0-9a-f]{6}$/i.test(now) ? now : "#7860d8";
  input.setAttribute("aria-label", "Pick any colour");
  input.addEventListener("change", () => pick(input.value.toLowerCase()));
  own.append(iconElement("plus"), input);
  box.appendChild(own);
  return box;
}
function toggleSwitch(on, flip, label) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "settingSwitch" + (on ? " on" : "");
  b.setAttribute("role", "switch");
  b.setAttribute("aria-checked", on ? "true" : "false");
  b.setAttribute("aria-label", label);
  b.appendChild(document.createElement("span"));
  b.addEventListener("click", flip);
  return b;
}
function setThemeChoice(choice) {
  changeLook("theme", choice);
}

function showSettings() {
  // (only the look and feel part: Your profile above it stays put, profile.js)
  const pane = document.getElementById("settingsLook");
  if (!pane) return;
  const look = lookNow();
  pane.textContent = "";
  const intro = document.createElement("p");
  intro.className = "settingIntro";
  intro.textContent = "Make Sunrise look and feel the way you like. Changes show straight away, and they're kept with your account, so they're the same on every device you log in on.";
  pane.appendChild(intro);

  const looks = document.createElement("h4");
  looks.textContent = "Colours";
  pane.appendChild(looks);
  let row = settingRow("Light or dark");
  row.appendChild(
    choiceButtons(
      [
        ["light", "Light", "sun"],
        ["dark", "Dark", "moon"],
        ["device", "Like my device", "monitor-smartphone"],
      ],
      look.theme,
      setThemeChoice,
    ),
  );
  pane.appendChild(row);
  row = settingRow("Main colour", "Buttons, highlights and links.");
  row.appendChild(colourSwatches(look.accent, (v) => changeLook("accent", v), false));
  pane.appendChild(row);
  row = settingRow("Your messages", "The colour of the messages you send.");
  row.appendChild(colourSwatches(look.bubble, (v) => changeLook("bubble", v), true));
  pane.appendChild(row);
  row = settingRow("Background", "Behind everything (a soft version of the colour, so words stay easy to read).");
  row.appendChild(colourSwatches(look.page, (v) => changeLook("page", v), false, pageChoices));
  row.querySelector(".settingSwatches").id = "pageSwatches";
  pane.appendChild(row);
  row = settingRow("Font", "For Sunrise's words (your drawings' text keeps its own).");
  const fonts = choiceButtons(
    Object.entries(fontChoices).map(([value, f]) => [value, f.name]),
    look.font,
    (v) => changeLook("font", v),
  );
  fonts.id = "fontChoices";
  for (const b of fonts.children) if (fontChoices[b.dataset.value].family) b.style.fontFamily = fontChoices[b.dataset.value].family;
  row.appendChild(fonts);
  pane.appendChild(row);

  const chat = document.createElement("h4");
  chat.textContent = "Chat";
  pane.appendChild(chat);
  row = settingRow("Text size", "How big messages are.");
  row.appendChild(
    choiceButtons(
      [
        ["small", "Small"],
        ["normal", "Normal"],
        ["large", "Large"],
        ["huge", "Extra large"],
      ],
      look.chatText,
      (v) => changeLook("chatText", v),
    ),
  );
  pane.appendChild(row);
  row = settingRow("Chat background", "Behind your messages.");
  const backs = document.createElement("div");
  backs.className = "settingBacks";
  for (const [value, info] of Object.entries(chatBacks)) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "backChoice back-" + value + (look.chatBack === value ? " on" : "");
    b.dataset.value = value;
    const sample = document.createElement("span");
    sample.className = "backSample";
    const name = document.createElement("small");
    name.textContent = info.name;
    b.append(sample, name);
    b.addEventListener("click", () => changeLook("chatBack", value));
    backs.appendChild(b);
  }
  row.appendChild(backs);
  pane.appendChild(row);

  const feel = document.createElement("h4");
  feel.textContent = "Feel";
  pane.appendChild(feel);
  for (const [name, title, about, on, flip] of [
    ["popups", "Message pop-ups", "A note at the top when a message comes in while you're somewhere else in Sunrise.", look.popups, () => changeLook("popups", !look.popups)],
    ["sounds", "Message sound", "A soft ding with the note. (Calls always ring.)", look.sounds, () => changeLook("sounds", !look.sounds)],
    ["motion", "Animations", "Things sliding and popping. Off is calmer, and easier on some eyes.", look.motion !== "calm", () => changeLook("motion", look.motion === "calm" ? "on" : "calm")],
  ]) {
    row = settingRow(title, about);
    row.classList.add("switchRow");
    const sw = toggleSwitch(on, flip, title);
    sw.id = "setting-" + name;
    row.appendChild(sw);
    pane.appendChild(row);
  }

  const reset = document.createElement("button");
  reset.type = "button";
  reset.id = "resetLookButton";
  setIconLabel(reset, "rotate-ccw", "Back to how Sunrise started");
  reset.addEventListener("click", resetLook);
  pane.appendChild(reset);
}

// ----- The Account window's tabs -----
function showAccountTab(name) {
  for (const tab of ["Account", "Settings", "Help"]) {
    const pane = document.getElementById("accountPane" + tab);
    const button = document.getElementById("accountTab" + tab);
    if (!pane || !button) continue;
    pane.hidden = tab !== name;
    button.classList.toggle("on", tab === name);
    button.setAttribute("aria-selected", tab === name ? "true" : "false");
  }
  if (name === "Settings") {
    showSettings();
    if (typeof showProfileSettings === "function") showProfileSettings(); // (Your profile, profile.js)
  }
  if (name === "Help" && typeof buildHelp === "function") {
    const body = document.getElementById("accountHelpBody");
    buildHelp(body, () => document.getElementById("accountDialog").close());
  }
}

// Straight away, so the page shows your colours from the start
applySettingsLook(lookNow());
