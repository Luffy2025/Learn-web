// Sunrise World's core: its own ⋮ menu items, the choices about this device
// (docs/WORLD-ARCHITECTURE.md → The core): the camera, picture quality, how
// far you see, the speed readout, and who made the models.

/** A window of choices (one picked: "on"), the way World's windows look */
function choose(id, title, about, choices, now, key, picked) {
  const old = document.getElementById(id);
  if (old) old.remove();
  const dialog = document.createElement("dialog");
  dialog.id = id;
  const h = document.createElement("h3");
  h.textContent = title;
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = about;
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset[key] = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      picked(value);
      dialog.close();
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
const keep = (fn) => {
  try {
    fn();
  } catch (problem) {
    // (private browsing)
  }
};

/** The core's choices, as functions (the old names call them too: world.js) and as ⋮ items */
export function createChoices(game) {
  const d = game.device;
  const app = () => game.app;
  const choices = {
    // The camera: swings round behind you, or stays where you put it
    toggleFollow() {
      const off = d.get("follow") === "off";
      keep(() => d.set("follow", off ? "on" : "off"));
      if (game.me) game.me.followCamera(off);
      app().say(off ? "The camera follows you now (it swings round behind you as you walk)." : "The camera stays where you put it now (drag to turn it).");
      setTimeout(() => app().say(""), 3500);
    },
    pickQuality() {
      const now = d.quality();
      choose("worldQualityDialog", "Picture quality", "Lower is faster on older phones. It looks the same style either way. (Kept on this device.)", [["low", "Low: fastest (no real shadows)"], ["medium", "Medium"], ["high", "High: the most detail"]], now, "quality", (value) => {
        keep(() => d.set("quality", value));
        if (value !== now && game.world) app().show();
      });
    },
    // How far you see (the big world): nearer is lighter for older phones
    pickDistance() {
      const now = d.get("distance") || "normal";
      choose("worldDistanceDialog", "How far you see", "The land near you is drawn properly, and further off more simply, out to the mist. (Kept on this device.)", [["near", "Near: the lightest"], ["normal", "Normal"], ["far", "Far: see more of the world (slower)"]], now, "distance", (value) => {
        keep(() => d.set("distance", value));
        if (game.shown && game.shown.setDistance) game.shown.setDistance(d.distance());
      });
    },
    toggleStats() {
      keep(() => d.set("stats", d.get("stats") === "on" ? "off" : "on"));
      app().showStats();
    },
    async credits() {
      let packs = [];
      try {
        const base = /** @type {HTMLScriptElement} */ (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
        const response = await fetch(new URL("../../assets/world/registry.json", base).href);
        packs = (await response.json()).packs || [];
      } catch (problem) {
        // (offline: still say the main thing)
      }
      const words = packs.length ? packs.map((p) => p.name + ": " + p.author + " (" + p.licence + ")").join(" · ") : "Models by Kay Lousberg (KayKit, CC0) and made in Sunrise.";
      app().tellUser("Who made the models", { words: words + ". The 3D is drawn with Three.js (MIT licence)." });
    },
  };
  const indoor = (g) => Boolean(g.map && g.map.indoor);
  const ui = game.ui;
  ui.menuItem({ order: 120, icon: "camera", label: () => "Camera: " + (d.get("follow") === "off" ? "stays where you put it" : "follows you") + " (change)", when: (g) => !indoor(g), run: choices.toggleFollow });
  ui.menuItem({ order: 130, icon: "sliders-horizontal", label: () => "Picture quality: " + /** @type {any} */ ({ low: "Low", medium: "Medium", high: "High" })[d.quality()] + " (change)", run: choices.pickQuality });
  ui.menuItem({ order: 150, icon: "eye", label: () => "How far you see: " + (/** @type {any} */ ({ near: "Near", far: "Far" })[d.get("distance") || ""] || "Normal") + " (change)", when: (g) => !indoor(g), run: choices.pickDistance });
  ui.menuItem({ order: 160, icon: "timer", label: () => (d.get("stats") === "on" ? "Hide" : "Show") + " speed (frames a second)", run: choices.toggleStats });
  ui.menuItem({ order: 170, icon: "info", label: "Who made the models", run: choices.credits });
  return choices;
}
