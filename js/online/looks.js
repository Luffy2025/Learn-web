// Picture frames and name colours (update 22)
//
// A frame is a coloured ring round your profile picture; a name colour is
// a gradient on your name. Everyone sees them wherever your picture and
// name show (chats, friends, profiles, the feed…). Pick them in Settings →
// Your profile. Gold and Galaxy are rewards (unlocks.js).
// They come with everyone's name and picture (people[id].frame and
// .name_style: chat.js learnPeople).

const pictureFrames = [
  ["", "None"],
  ["sunrise", "Sunrise"],
  ["rainbow", "Rainbow"],
  ["ocean", "Ocean"],
  ["forest", "Forest"],
  ["candy", "Candy"],
  ["fire", "Fire"],
  ["gold", "Gold"],
  ["galaxy", "Galaxy"],
  ["sparkle", "Sparkle"], // (these three move: rewards for levels, unlocks.js)
  ["shimmer", "Shimmer"],
  ["spin", "Spin"],
  ["christmas", "Christmas"], // (seasonal: a seasonal theme puts its own on, seasontheme.js)
  ["halloween", "Halloween"],
  ["easter", "Easter"],
  ["valentines", "Valentine's"],
  ["newyear", "New Year"],
];
const nameColours = pictureFrames.slice(0, 9).map(([value, name]) => [value, value ? name : "Plain"]);
// The rings
const frameGradients = {
  sunrise: "linear-gradient(135deg, #ffb199, #ff6f91, #7860d8)",
  rainbow: "conic-gradient(#ff6b6b, #ffd43b, #51cf66, #339af0, #845ef7, #ff6b6b)",
  ocean: "linear-gradient(135deg, #66d9e8, #1c7ed6, #364fc7)",
  forest: "linear-gradient(135deg, #c0eb75, #2f9e44, #087f5b)",
  candy: "linear-gradient(135deg, #faa2c1, #da77f2, #74c0fc)",
  fire: "linear-gradient(135deg, #ffe066, #ff922b, #e03131)",
  gold: "linear-gradient(135deg, #fff3b0, #e8b923 35%, #b8860b 60%, #ffe066)",
  galaxy: "linear-gradient(135deg, #0f0c29, #7b2ff7, #f107a3, #302b63)",
  // (moving ones: css/chat.css makes them move, except with calm animations)
  sparkle: "linear-gradient(135deg, #fff3b0, #f59f00, #fff3b0, #e8b923)",
  shimmer: "linear-gradient(90deg, #ff6b6b, #ffd43b, #51cf66, #339af0, #845ef7, #ff6b6b, #ffd43b)",
  spin: "conic-gradient(from var(--frame-turn, 0deg), #7860d8, #ff6f91, #ffb199, #7860d8)",
  // (seasonal)
  christmas: "repeating-conic-gradient(#e03131 0 15deg, #ffffff 15deg 30deg, #2f9e44 30deg 45deg, #ffffff 45deg 60deg)",
  halloween: "repeating-conic-gradient(#ff7518 0 20deg, #212121 20deg 40deg)",
  easter: "conic-gradient(#ffc9de, #fff3bf, #c3fae8, #d0bfff, #a5d8ff, #ffc9de)",
  valentines: "repeating-conic-gradient(#ff8fab 0 18deg, #e64980 18deg 36deg, #fff0f6 36deg 54deg)",
  newyear: "conic-gradient(#ffd43b, #ffffff, #adb5bd, #ffd43b, #1c1c3c, #ffd43b)",
};
// The names: dark enough to read on white, and lighter ones for dark mode
const nameGradients = {
  sunrise: ["linear-gradient(90deg, #f76707, #e64980, #7048e8)", "linear-gradient(90deg, #ffa94d, #f783ac, #b197fc)"],
  rainbow: ["linear-gradient(90deg, #e03131, #f08c00, #2f9e44, #1c7ed6, #7048e8)", "linear-gradient(90deg, #ff8787, #ffc078, #8ce99a, #74c0fc, #b197fc)"],
  ocean: ["linear-gradient(90deg, #0c8599, #1c7ed6, #3b5bdb)", "linear-gradient(90deg, #66d9e8, #74c0fc, #91a7ff)"],
  forest: ["linear-gradient(90deg, #5c940d, #2f9e44, #087f5b)", "linear-gradient(90deg, #c0eb75, #8ce99a, #63e6be)"],
  candy: ["linear-gradient(90deg, #d6336c, #ae3ec9, #4263eb)", "linear-gradient(90deg, #faa2c1, #e599f7, #91a7ff)"],
  fire: ["linear-gradient(90deg, #e8590c, #e03131, #c2255c)", "linear-gradient(90deg, #ffc078, #ff8787, #f783ac)"],
  gold: ["linear-gradient(90deg, #9c6b00, #d49b00, #9c6b00)", "linear-gradient(90deg, #ffe066, #fab005, #ffe066)"],
  galaxy: ["linear-gradient(90deg, #5f3dc4, #ae3ec9, #1971c2)", "linear-gradient(90deg, #b197fc, #e599f7, #74c0fc)"],
};

function frameOf(id) {
  const person = people[id];
  return person && frameGradients[person.frame] ? person.frame : "";
}
function nameStyleOf(id) {
  const person = people[id];
  return person && nameGradients[person.name_style] ? person.name_style : "";
}

// Put a frame on a picture (avatarElement, chat.js). frame: which one
// (left out = that person's own)
function applyFrame(element, id, size, frame) {
  const which = frame === undefined ? frameOf(id) : frame;
  if (!which) return element;
  const ring = Math.max(2, Math.round(size * 0.08));
  const inside = element.tagName === "IMG" ? "" : "linear-gradient(" + element.style.background + ", " + element.style.background + ") padding-box, ";
  element.style.boxSizing = "border-box";
  element.style.border = ring + "px solid transparent";
  element.style.background = inside + frameGradients[which] + " border-box";
  if (which === "shimmer") element.style.backgroundSize = "100% 100%, 300% 100%"; // (room for the colours to slide)
  element.classList.add("framed");
  element.dataset.frame = which;
  return element;
}

// Colour a name (a span or b with the name in it). style: which one (left
// out = that person's own)
function styleName(element, id, style) {
  const which = style === undefined ? nameStyleOf(id) : style;
  element.classList.toggle("nameGradient", Boolean(which));
  if (!which) {
    element.style.removeProperty("--name-grad");
    element.style.removeProperty("--name-grad-dark");
    delete element.dataset.nameStyle;
    return element;
  }
  element.style.setProperty("--name-grad", nameGradients[which][0]);
  element.style.setProperty("--name-grad-dark", nameGradients[which][1]);
  element.dataset.nameStyle = which;
  return element;
}

// ----- Settings → Your profile: Picture frame and Name colour -----
// (profile.js showProfileChoices adds these rows)
function frameChoiceRows(addRow) {
  const me = people[currentUser.id] || {};
  let row = addRow(settingRow("Picture frame", "A ring round your profile picture. Everyone sees it."));
  const frames = document.createElement("div");
  frames.className = "settingChoices frameChoices";
  frames.id = "frameChoices";
  for (const [value, name] of pictureFrames) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = value;
    b.title = name;
    b.setAttribute("aria-label", "Frame: " + name);
    b.setAttribute("aria-pressed", String((me.frame || "") === value));
    b.classList.toggle("picked", (me.frame || "") === value); // (not "on": that fills it in, and hides the frame)
    const face = avatarElement(currentUser.id, 40, value); // (with this frame, not the one you have now)
    const words = document.createElement("small");
    words.textContent = name;
    b.append(face, words);
    b.addEventListener("click", () => saveProfileChoice("frame", value, value ? "Saved: your picture has the " + name + " frame now." : "Saved: no frame."));
    frames.appendChild(b);
  }
  lockChoices(frames, "frame"); // (rewards you haven't unlocked yet: unlocks.js)
  row.appendChild(frames);
  row = addRow(settingRow("Name colour", "A colour for your name, wherever it shows."));
  const names = document.createElement("div");
  names.className = "settingChoices nameChoices";
  names.id = "nameChoices";
  for (const [value, name] of nameColours) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.value = value;
    b.title = name;
    b.setAttribute("aria-pressed", String((me.name_style || "") === value));
    b.classList.toggle("picked", (me.name_style || "") === value);
    const sample = document.createElement("b");
    sample.textContent = currentUser.displayName;
    styleName(sample, currentUser.id, value);
    const words = document.createElement("small");
    words.textContent = name;
    b.append(sample, words);
    b.addEventListener("click", () => saveProfileChoice("name_style", value, value ? "Saved: your name is " + name + " now." : "Saved: your name is plain."));
    names.appendChild(b);
  }
  lockChoices(names, "name");
  row.appendChild(names);
}
