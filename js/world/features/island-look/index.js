// Sunrise World's feature: the island's look. Its theme, time of day and
// weather (saved with the world: ⋮ → Island look), and My Land's colour and
// light (A, B, C or Classic, kept on this device: ⋮ → Colour and light).
// The real time and changing weather are looked at again every minute.
import { times, timeNow } from "../../render/engine3d.js";

const PRESETS = [
  ["classic", "Classic (as it was)"],
  ["a", "A. Soft natural daylight"],
  ["b", "B. Warm storybook sunlight"],
  ["c", "C. Muted painterly afternoon"],
];
const CHANGING = ["sunny", "sunny", "cloudy", "rainy", "sunny", "cloudy"]; // (changing weather: a new one every ten minutes, the same for everyone there)
let timer = null; // (looking again every minute, while it's the real time or changing weather)

const settingsOf = (game) => (game.world && game.world.settings) || {};
const visiting = (game) => Boolean(game.map && game.session !== "own");
const map = (game) => game.map || {};
const presetNow = (game) => {
  const raw = game.device.get("preset");
  return PRESETS.some(([v]) => v === raw) ? raw : "b"; // (B: the look chosen for My Land; anything else counts as B too)
};
const presetName = (game) => PRESETS.find(([v]) => v === presetNow(game))[1];

// The island's theme, time of day and weather, as it should look right now
function lookNow(game) {
  const s = settingsOf(game);
  const time = s.time === "real" ? timeNow() : times[s.time] ? s.time : "day";
  const weather = s.weather === "changing" ? CHANGING[Math.floor(Date.now() / 600000) % CHANGING.length] : ["sunny", "cloudy", "rainy", "snowy"].includes(s.weather) ? s.weather : "sunny";
  // (My Land's colour and light: B, warm storybook sunlight, chosen by the
  // product owner (docs/design/MY_LAND_PART2_PRD.md), in place of the Meadow
  // look; this device can pick A, C or Classic instead. Other themes (autumn,
  // snow, tropical, the seasons) stay as they are)
  const stored = game.device.get("preset");
  const preset = ["a", "b", "c", "classic"].includes(stored || "") ? stored : "b";
  const myLand = game.world && !map(game).big && !map(game).preview && !map(game).indoor && !visiting(game); // (your own land: a friend's island in their own look)
  const meadow = !s.theme || s.theme === "meadow";
  if (myLand && meadow && ["a", "b", "c"].includes(preset)) return { theme: "preset_" + preset, time, weather };
  return { theme: s.theme || "meadow", time, weather };
}
// The look on the island shown now (and the minute timer, if it's needed)
function apply(game) {
  if (!game.shown) return;
  game.shown.setLook(lookNow(game));
  clearInterval(timer);
  timer = null;
  const s = settingsOf(game);
  if (s.time === "real" || s.weather === "changing") timer = setInterval(() => apply(game), 60000);
}

// ⋮ → Island look: theme, weather, time (your own island)
function openIslandLook(game) {
  if (!game.world || visiting(game)) return;
  const app = game.app;
  const mine = game.settings.of("island-look");
  const dialog = document.createElement("dialog");
  dialog.id = "worldIslandLookDialog";
  const h = document.createElement("h3");
  h.textContent = "Island look";
  dialog.append(h);
  const group = function (title, key, choices, now) {
    const b = document.createElement("b");
    b.className = "worldIslandLookTitle";
    b.textContent = title;
    const list = document.createElement("div");
    list.className = "worldChoices worldLookChoices";
    for (const [value, words] of choices) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset[key] = value;
      button.textContent = words;
      button.setAttribute("aria-pressed", String(value === now));
      button.addEventListener("click", async function () {
        list.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === button)));
        try {
          await mine.set(key, value);
        } catch (problem) {
          app.say("Not saved: " + app.friendlyError(problem), false, true);
        }
        // (a new theme: the whole island is drawn again; time and weather: straight away)
        if (key === "theme") {
          game.showingNewest = false;
          await app.show();
        } else apply(game);
      });
      list.appendChild(button);
    }
    dialog.append(b, list);
  };
  const s = settingsOf(game);
  group("Theme", "theme", [["meadow", "Meadow"], ["autumn", "Autumn"], ["snow", "Snow"], ["tropical", "Tropical"], ["seasons", "Follow the seasons"]], s.theme || "meadow");
  group("Time of day", "time", [["day", "Day"], ["sunset", "Sunset"], ["night", "Night"], ["real", "The real time"]], s.time || "day");
  group("Weather", "weather", [["sunny", "Sunny"], ["cloudy", "Cloudy"], ["rainy", "Rain"], ["snowy", "Snow"], ["changing", "It changes"]], s.weather || "sunny");
  const close = document.createElement("div");
  close.className = "askButtons";
  const done = document.createElement("button");
  done.type = "button";
  done.className = "primary";
  done.textContent = "Done";
  done.addEventListener("click", () => dialog.close());
  close.appendChild(done);
  dialog.append(close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}

// ⋮ → Colour and light: My Land's look (being tried out: kept on this device; docs/design/MY_LAND_PART2_PRD.md)
function pickPreset(game) {
  const app = game.app;
  const now = presetNow(game);
  const old = document.getElementById("worldPresetDialog");
  if (old) old.remove();
  const dialog = document.createElement("dialog");
  dialog.id = "worldPresetDialog";
  const h = document.createElement("h3");
  h.textContent = "Colour and light";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Try the new looks for your land: softer, natural colours and warmer light. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of PRESETS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.preset = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", async function () {
      try {
        if (value === "b") game.device.remove("preset");
        else game.device.set("preset", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value === now || !game.world || map(game).big || map(game).preview || map(game).indoor) return;
      // (the land is drawn again in its new colours, with your changes)
      game.showingNewest = false;
      try {
        await app.show();
      } catch (problem) {
        app.say("Couldn't change the colour and light: " + app.friendlyError(problem), false, true);
      }
    });
    list.appendChild(b);
  }
  const close = document.createElement("div");
  close.className = "askButtons";
  const cancel = document.createElement("button");
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => dialog.close());
  close.appendChild(cancel);
  dialog.append(h, p, list, close);
  dialog.addEventListener("close", () => dialog.remove());
  document.body.appendChild(dialog);
  dialog.showModal();
}

let theGame = null; // (for the old names the tests use: worldApplyLook)

export default {
  name: "island-look",
  owns: ["theme", "time", "weather"], // (its part of the world's saved settings)
  setup(game) {
    theGame = game;
    game.ui.menuItem({ order: 100, icon: "sun-moon", label: "Island look: theme, weather, time", when: (g) => !(visiting(g) || map(g).indoor), run: () => openIslandLook(game) });
    game.ui.menuItem({
      order: 140,
      icon: "sun-moon",
      label: (g) => "Colour and light: " + presetName(g) + " (change)",
      when: (g) => !(map(g).indoor || map(g).big || map(g).preview || visiting(g) || (settingsOf(g).theme && settingsOf(g).theme !== "meadow")),
      run: () => pickPreset(game),
    });
  },
  open(game) {
    apply(game);
  },
  close() {
    clearInterval(timer);
    timer = null;
  },
  // (asked by world.js's worldShow before the island is drawn, until stage 5)
  lookNow,
  // (the old names the tests use, through core/compat.js)
  get timer() {
    return timer;
  },
  apply: () => theGame && apply(theGame),
};
