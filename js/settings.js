// Settings: how Sunrise looks and feels for you (Account → Settings).
// Only the look and small comforts: colours, text size, the chat's
// background, animations, pop-ups and sounds. Nothing here changes how
// anything works. Kept on this device (like dark mode).

const lookKey = "sunrise-look";
const lookDefaults = {
  accent: "#7860d8", // Sunrise's purple
  bubble: "accent", // your messages' colour: "accent" (the same) or a colour
  chatText: "normal", // small, normal, large, huge
  chatBack: "plain", // the chat's background
  motion: "on", // "calm": no animations
  popups: true, // a note at the top for new messages (msgalert.js)
  sounds: true, // the soft ding for new messages (msgalert.js)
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
const chatTextSizes = { small: 13, normal: 0, large: 17, huge: 20 };
const chatBacks = {
  plain: { name: "Plain" },
  dots: { name: "Dots" },
  soft: { name: "Soft colour" },
  sunset: { name: "Sunset" },
  night: { name: "Night sky" },
  grid: { name: "Paper" },
};

function lookNow() {
  try {
    const saved = JSON.parse(localStorage.getItem(lookKey) || "{}");
    return Object.assign({}, lookDefaults, saved && typeof saved === "object" ? saved : {});
  } catch (problem) {
    return Object.assign({}, lookDefaults);
  }
}
function saveLook(look) {
  try {
    localStorage.setItem(lookKey, JSON.stringify(look));
  } catch (problem) {
    // (private browsing: it works until Sunrise is closed)
  }
  applySettingsLook(look);
}
function changeLook(name, value) {
  const look = lookNow();
  look[name] = value;
  saveLook(look);
  showSettings();
}
function resetLook() {
  try {
    localStorage.removeItem(lookKey);
  } catch (problem) {
    // (fine)
  }
  applySettingsLook(lookNow());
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
  style.textContent = css;
  // Animations
  document.documentElement.classList.toggle("calmMotion", look.motion === "calm");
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
function colourSwatches(now, pick, withSame) {
  const box = document.createElement("div");
  box.className = "settingSwatches";
  const list = withSame ? [["accent", "The same as the main colour"]].concat(accentChoices) : accentChoices;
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
  try {
    if (choice === "device") localStorage.removeItem("sunrise-theme");
    else localStorage.setItem("sunrise-theme", choice);
  } catch (problem) {
    // (fine)
  }
  showTheme(); // (theme.js)
  showSettings();
}

function showSettings() {
  const pane = document.getElementById("accountPaneSettings");
  if (!pane) return;
  const look = lookNow();
  pane.textContent = "";
  const intro = document.createElement("p");
  intro.className = "settingIntro";
  intro.textContent = "Make Sunrise look and feel the way you like. Changes show straight away and are kept on this device.";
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
      themeChoice() === "light" || themeChoice() === "dark" ? themeChoice() : "device",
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
  row = settingRow("Background", "Behind your messages.");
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
  if (name === "Settings") showSettings();
  if (name === "Help" && typeof buildHelp === "function") {
    const body = document.getElementById("accountHelpBody");
    buildHelp(body, () => document.getElementById("accountDialog").close());
  }
}

// Straight away, so the page shows your colours from the start
applySettingsLook(lookNow());
