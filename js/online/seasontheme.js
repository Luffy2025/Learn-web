// Seasonal themes (Account → Settings → Seasonal theme)
//
// Pick Christmas, Halloween, Easter, Valentine's Day or New Year (or
// "Match the time of year", which picks the one that's on now) and Sunrise
// dresses up for it:
//   * the main colour, your messages' colour and the background
//   * a pattern behind the pages, and things gently falling (snow, bats,
//     petals, hearts, confetti). Not in a drawing, or with calm animations
//   * the chat's background
//   * the Sunrise logo (a tree, a ghost, an egg, a heart, a party popper)
//   * the banner at the top of Home and the Dashboard
//   * a frame on your profile picture, which everyone sees (it can be
//     turned off; your old frame comes back when the theme goes)
// It's kept with your settings, so it's the same on every device.
// settings.js applySettingsLook asks seasonThemeOf and seasonThemeCss.

const seasonThemes = {
  christmas: {
    name: "Christmas",
    icon: "tree-pine",
    frame: "christmas",
    accent: "#c92a2a",
    bubble: "#2f9e44",
    page: "#ebfbee",
    logo: "linear-gradient(135deg, #e03131, #2f9e44)",
    hero: ["linear-gradient(110deg, #ffe3e3, #ebfbee)", "linear-gradient(110deg, #3b1517, #12301c)"],
    chat: ["linear-gradient(180deg, #f4fbf5, #fff5f5)", "linear-gradient(180deg, #10241a, #2a1316)"],
    pattern: ["❄", "✦"],
    falling: ["❄", "❅", "❆"],
  },
  halloween: {
    name: "Halloween",
    icon: "ghost",
    frame: "halloween",
    accent: "#e8590c",
    bubble: "#7048e8",
    page: "#fff4e6",
    logo: "linear-gradient(135deg, #ff922b, #5f3dc4)",
    hero: ["linear-gradient(110deg, #ffe8cc, #e5dbff)", "linear-gradient(110deg, #3a1e08, #24164a)"],
    chat: ["linear-gradient(180deg, #fff4e6, #f3f0ff)", "linear-gradient(180deg, #1d1208, #17102e)"],
    pattern: ["🦇", "🕸"],
    falling: ["🍂", "🦇", "🍁"],
  },
  easter: {
    name: "Easter",
    icon: "egg",
    frame: "easter",
    accent: "#ae3ec9",
    bubble: "#66d9e8",
    page: "#fff9db",
    logo: "linear-gradient(135deg, #ffc9de, #da77f2, #66d9e8)",
    hero: ["linear-gradient(110deg, #fff3bf, #f3d9fa, #c5f6fa)", "linear-gradient(110deg, #33300f, #2d1736, #0f2d30)"],
    chat: ["linear-gradient(180deg, #fffbe6, #f8f0fc)", "linear-gradient(180deg, #1f1d0c, #221327)"],
    pattern: ["🌷", "🥚"],
    falling: ["🌸", "🌼", "🐣"],
  },
  valentines: {
    name: "Valentine's Day",
    icon: "heart",
    frame: "valentines",
    accent: "#e64980",
    bubble: "#f06595",
    page: "#fff0f6",
    logo: "linear-gradient(135deg, #ff8fab, #e64980)",
    hero: ["linear-gradient(110deg, #ffdeeb, #fff0f6)", "linear-gradient(110deg, #3a1225, #2a1020)"],
    chat: ["linear-gradient(180deg, #fff0f6, #ffe3ec)", "linear-gradient(180deg, #24101a, #2e1220)"],
    pattern: ["♥", "♡"],
    falling: ["💗", "💕", "♥"],
  },
  newyear: {
    name: "New Year",
    icon: "party-popper",
    frame: "newyear",
    accent: "#e8a400",
    bubble: "#4c6ef5",
    page: "#f8f9fa",
    logo: "linear-gradient(135deg, #ffd43b, #4c6ef5, #1c1c3c)",
    hero: ["linear-gradient(110deg, #fff3bf, #dbe4ff)", "linear-gradient(110deg, #2e2608, #141a3a)"],
    chat: ["linear-gradient(180deg, #fffbea, #edf2ff)", "linear-gradient(180deg, #1c1a0c, #10142c)"],
    pattern: ["✦", "✧"],
    falling: ["🎉", "✨", "🎊"],
  },
};
const seasonFrameIds = Object.values(seasonThemes).map((t) => t.frame);

// Easter Sunday in a year (the usual way of working it out)
function easterDay(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
// "Match the time of year": the theme that's on now (or none)
function seasonThemeForDate(date) {
  const d = date || new Date();
  const easter = easterDay(d.getFullYear());
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - easter) / 86400000);
  if (days >= -7 && days <= 1) return "easter"; // (the week before, to Easter Monday)
  const season = typeof seasonNow === "function" ? seasonNow(d) : null; // (seasons.js)
  return season && seasonThemes[season.id] ? season.id : "";
}
// The theme your settings pick now (or null)
function seasonThemeOf(look) {
  const id = look.seasonTheme === "auto" ? seasonThemeForDate() : look.seasonTheme;
  return seasonThemes[id] ? Object.assign({ id }, seasonThemes[id]) : null;
}

// The extra look (settings.js puts it after the other settings)
function seasonThemeCss(theme) {
  const tile = (light) =>
    'url("data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140"><g font-size="20" font-family="sans-serif" opacity="' +
        (light ? 0.13 : 0.1) +
        '" fill="' +
        (light ? theme.accent : "#ffffff") +
        '"><text x="14" y="34">' +
        theme.pattern[0] +
        '</text><text x="84" y="104">' +
        theme.pattern[1] +
        "</text></g></svg>",
    ) +
    '")';
  return (
    // the pattern behind Home, the Dashboard, Chat and Games
    "body.navOn #homeMain,body.navOn #chatAppBody,body.navOn #gamesBody{background-image:" + tile(true) + "}" +
    'html[data-theme="dark"] body.navOn #homeMain,html[data-theme="dark"] body.navOn #chatAppBody,html[data-theme="dark"] body.navOn #gamesBody{background-image:' + tile(false) + "}" +
    // the logo
    "html body .studio-logo{background:" + theme.logo + "}" +
    // the banner at the top of Home and the Dashboard
    "html .studio-hero{background:" + theme.hero[0] + "}" +
    'html[data-theme="dark"] .studio-hero{background:' + theme.hero[1] + "}" +
    // the chat's background (instead of the one you picked, while the theme's on)
    "#messageList{background:" + tile(true) + "," + theme.chat[0] + " !important}" +
    'html[data-theme="dark"] #messageList{background:' + tile(false) + "," + theme.chat[1] + " !important}"
  );
}

// The logo, and things falling (applySettingsLook calls this each time)
function showSeasonDecor(theme) {
  for (const logo of document.querySelectorAll(".studio-logo")) {
    if (logo.dataset.sun === undefined) logo.dataset.sun = logo.innerHTML; // (the sun, for later)
    if (theme) {
      if (logo.dataset.season === theme.id) continue;
      logo.textContent = "";
      logo.appendChild(iconElement(theme.icon));
      logo.dataset.season = theme.id;
    } else if (logo.dataset.season) {
      logo.innerHTML = logo.dataset.sun;
      delete logo.dataset.season;
    }
  }
  let fall = document.getElementById("seasonFall");
  if (!theme) {
    if (fall) fall.remove();
    return;
  }
  if (fall && fall.dataset.season === theme.id) return;
  if (!fall) {
    fall = document.createElement("div");
    fall.id = "seasonFall";
    fall.setAttribute("aria-hidden", "true");
    document.body.appendChild(fall);
  }
  fall.dataset.season = theme.id;
  fall.textContent = "";
  for (let i = 0; i < 14; i++) {
    const bit = document.createElement("span");
    bit.textContent = theme.falling[i % theme.falling.length];
    bit.style.left = ((i * 37 + 11) % 100) + "%";
    bit.style.animationDuration = 11 + ((i * 7) % 9) + "s";
    bit.style.animationDelay = -((i * 13) % 20) + "s";
    bit.style.fontSize = 12 + ((i * 5) % 10) + "px";
    fall.appendChild(bit);
  }
}

// ----- The frame on your picture -----
// With a theme on (and "Put the frame on my picture"), your picture gets
// the theme's frame; the one you had is kept (frameBefore) and comes back
// when the theme goes. Done when the theme changes, and after logging in
let seasonFrameBusy = false;
async function syncSeasonFrame() {
  const me = currentUser && people[currentUser.id];
  if (!me || seasonFrameBusy || !Server.setProfileChoices) return;
  const look = lookNow();
  const theme = seasonThemeOf(look);
  const mine = me.frame || "";
  let want = null;
  if (theme && look.seasonFrame) {
    if (mine !== theme.frame) {
      if (look.frameBefore === null || !seasonFrameIds.includes(mine)) look.frameBefore = mine;
      want = theme.frame;
    }
  } else if (look.frameBefore !== null) {
    if (seasonFrameIds.includes(mine)) want = look.frameBefore;
    look.frameBefore = null;
  }
  if (want === null) {
    if (JSON.stringify(look) !== JSON.stringify(lookNow())) saveLook(look);
    return;
  }
  seasonFrameBusy = true;
  try {
    await Server.setProfileChoices({ frame: want });
    me.frame = want;
    if (typeof myProfileInfo !== "undefined" && myProfileInfo) myProfileInfo.frame = want;
    saveLook(look);
    showMyAvatar();
  } catch (problem) {
    // (the server doesn't know the seasonal frames yet: update 26. The
    // rest of the theme still works)
  }
  seasonFrameBusy = false;
}

// ----- Account → Settings: the choices -----
function seasonThemeRow(look) {
  const row = settingRow("Seasonal theme", "Dress Sunrise up: colours, the background, the logo, your messages and a frame for your picture.");
  const choices = document.createElement("div");
  choices.className = "seasonChoices";
  choices.id = "seasonChoices";
  const options = [["", "Off", "circle-x", "linear-gradient(135deg, #ffd681, #ff8e83 55%, #9178e5)"], ["auto", "Match the time of year", "calendar", "linear-gradient(135deg, #c92a2a, #e8590c, #ae3ec9, #e64980, #e8a400)"]].concat(
    Object.entries(seasonThemes).map(([id, t]) => [id, t.name, t.icon, t.logo]),
  );
  for (const [value, name, icon, colours] of options) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "seasonChoice";
    b.dataset.value = value;
    b.setAttribute("aria-pressed", String(look.seasonTheme === value));
    b.classList.toggle("picked", look.seasonTheme === value);
    const badge = document.createElement("span");
    badge.className = "seasonBadge";
    badge.style.background = colours;
    badge.appendChild(iconElement(icon));
    const words = document.createElement("small");
    words.textContent = name;
    b.append(badge, words);
    b.addEventListener("click", () => setSeasonTheme(value));
    choices.appendChild(b);
  }
  row.appendChild(choices);
  const theme = seasonThemeOf(look);
  const note = document.createElement("p");
  note.className = "seasonNote";
  note.id = "seasonNote";
  if (look.seasonTheme === "auto") note.textContent = theme ? "It's " + theme.name + " now, so that's the theme. Afterwards Sunrise goes back to normal by itself." : "Nothing on right now: Sunrise looks normal until the next one (Valentine's Day, Easter, Halloween, Christmas, New Year).";
  else if (theme) note.textContent = "While it's on, it picks the main colour, your messages' colour, the background and the chat's background. Turn it Off to have your own again.";
  if (note.textContent) row.appendChild(note);
  if (look.seasonTheme) {
    const line = document.createElement("div");
    line.className = "seasonFrameLine";
    const words = document.createElement("span");
    words.textContent = "Put the theme's frame on my picture (everyone sees it)";
    const frame = toggleSwitch(look.seasonFrame, () => setSeasonFrame(!look.seasonFrame), words.textContent);
    frame.id = "seasonFrameSwitch";
    line.append(words, frame);
    row.appendChild(line);
  }
  return row;
}
function setSeasonTheme(value) {
  const look = lookNow();
  look.seasonTheme = value;
  saveLook(look);
  showSettings();
  syncSeasonFrame();
}
function setSeasonFrame(on) {
  const look = lookNow();
  look.seasonFrame = on;
  saveLook(look);
  showSettings();
  syncSeasonFrame();
}
// You picked a frame yourself (Settings → Your profile) while a theme's on:
// that's the one you want, so the theme leaves your picture alone
function frameChosenByHand() {
  const look = lookNow();
  if (!seasonThemeOf(look) || !look.seasonFrame) return;
  look.seasonFrame = false;
  look.frameBefore = null;
  saveLook(look);
}

applySettingsLook(lookNow()); // (now the theme can show: this file loads after settings.js)
