// Sunrise World: the World screen (docs/WORLD-PLAN.md, phase 1)
//
// Dashboard → My World: your own island, in 3D. The first time, Sunrise
// makes you a starter island (sand, grass, a path, a cottage, trees, a
// dock) and saves it (update 30: worlds, world_chunks), so it's the same
// on every device. Drag to look around, pinch or scroll to zoom.
// ⋮: rename it, the picture quality (Low, Medium, High: kept on this
// device), and who made the models.
//
// The 3D part (Three.js) is only loaded when World opens (import()), so
// nothing gets slower for anyone else. If a device can't show 3D (no
// WebGL), it says so instead.

let worldNow = null; // { id, name, settings, chunks }
let worldShown = null; // the 3D view (js/world/view.js showWorld)
let worldOpening = false;

// ----- Dashboard: the My World card -----
function worldCard() {
  const card = document.createElement("button");
  card.type = "button";
  card.id = "worldCard";
  card.className = "worldCard";
  const picture = document.createElement("span");
  picture.className = "worldCardPicture";
  picture.setAttribute("aria-hidden", "true");
  const words = document.createElement("span");
  words.className = "worldCardWords";
  const title = document.createElement("b");
  title.textContent = "My World";
  const about = document.createElement("small");
  about.textContent = "Your own island in 3D. Look around it now; building, your avatar and more are on the way.";
  words.append(title, about);
  const go = document.createElement("span");
  go.className = "gamePlay";
  go.append(document.createTextNode("Open "), iconElement("chevron-right"));
  card.append(picture, words, go);
  card.addEventListener("click", openWorld);
  return card;
}
function showWorldCard() {
  const page = document.getElementById("dashboardPage");
  if (!page || document.getElementById("worldCard")) return;
  const hero = page.querySelector(".dashboardHero");
  if (hero) hero.after(worldCard());
  else page.prepend(worldCard());
}
showWorldCard();

// ----- The starter island (made once, then saved) -----
function worldStarter() {
  const N = 32; // (2 × 2 chunks)
  const tiles = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const d = Math.hypot(i + 0.5 - 16, (j + 0.5 - 16) * 1.12);
      let t = ".";
      if (d < 12.6) t = "s";
      if (d < 10.4) t = "g";
      // a path from the cottage's door down to the dock
      if (t !== "." && (i === 15 || i === 16) && j >= 13 && j <= 27) t = d < 10.4 ? "p" : "s";
      tiles.push(t);
    }
  const objects = [];
  const thing = (a, x, z, r, w) => objects.push({ a, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, r: Math.round((r || 0) * 100) / 100, w: w || 1 });
  thing("sunrise.cottage", 16, 10.4, 0, 1);
  thing("sunrise.dock", 16, 29.6, 0, 6);
  thing("city.bench", 19.4, 16.2, -Math.PI / 2, 1.6);
  thing("city.streetlight", 14, 18, 0, 0.5);
  thing("city.streetlight", 14, 24, 0, 0.5);
  thing("furniture.table_small", 11.2, 15.6, 0, 0.9);
  thing("furniture.chair_A_wood", 10.2, 15.4, Math.PI / 2, 0.7);
  thing("furniture.chair_A_wood", 12.2, 15.8, -Math.PI / 2, 0.7);
  thing("city.bush", 12.4, 11.6, 0, 1.1);
  thing("city.bush", 19.6, 11.4, 0.5, 1.0);
  thing("city.bush", 21.2, 20.2, 1, 1.1);
  // trees, pines and rocks, kept off the cottage, the path and the dock
  let seed = 20261227;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const free = (x, z, gap) => {
    if (x > 12.5 && x < 19.5 && z > 7.5 && z < 13.8) return false; // (the cottage)
    if (x > 14 && x < 18 && z > 12.5) return false; // (the path)
    if (x > 9 && x < 13.5 && z > 14 && z < 17.5) return false; // (the table)
    return !objects.some((o) => Math.hypot(o.x - x, o.z - z) < gap);
  };
  const scatter = (a, n, onSand, gap, sizes) => {
    for (let tries = 0, made = 0; made < n && tries < 400; tries++) {
      const x = 4 + rand() * 24;
      const z = 4 + rand() * 24;
      const t = tiles[Math.floor(z) * N + Math.floor(x)];
      if (!(onSand ? t === "s" || t === "g" : t === "g") || !free(x, z, gap)) continue;
      thing(a, x, z, rand() * 6.28, sizes[0] + rand() * (sizes[1] - sizes[0]));
      made++;
    }
  };
  scatter("nature.tree", 13, false, 1.8, [0.85, 1.25]);
  scatter("nature.pine", 8, false, 1.6, [0.9, 1.3]);
  scatter("nature.rock", 9, true, 1.2, [0.6, 1.3]);
  // Into 4 chunks of 16 × 16
  const chunks = [];
  for (let cz = 0; cz < 2; cz++)
    for (let cx = 0; cx < 2; cx++) {
      let t = "";
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) t += tiles[(cz * 16 + j) * N + cx * 16 + i];
      const mine = objects
        .filter((o) => Math.floor(o.x / 16) === cx && Math.floor(o.z / 16) === cz)
        .map((o) => Object.assign({}, o, { x: Math.round((o.x - cx * 16) * 100) / 100, z: Math.round((o.z - cz * 16) * 100) / 100 }));
      chunks.push({ cx, cz, data: { v: 1, tiles: t, objects: mine } });
    }
  return chunks;
}

// ----- Opening World -----
function worldQuality() {
  const saved = localStorage.getItem("sunrise-world-quality");
  if (["low", "medium", "high"].includes(saved)) return saved;
  return window.matchMedia("(pointer: coarse)").matches ? "medium" : "high"; // (phones and tablets: a little lighter)
}
function worldHas3D() {
  try {
    const c = document.createElement("canvas");
    return Boolean(window.WebGL2RenderingContext && c.getContext("webgl2"));
  } catch (problem) {
    return false;
  }
}
async function openWorld() {
  if (worldOpening || !currentUser) return;
  worldOpening = true;
  worldBuild();
  showScreen("world");
  worldSays("Getting your island ready…", true);
  try {
    let worlds = await Server.myWorlds();
    if (!worlds.length) {
      // The first time: a starter island, saved straight away
      worldSays("Making your island…", true);
      await Server.createWorld("My island", worldStarter());
      worlds = await Server.myWorlds();
    }
    const w = worlds[0];
    const chunks = await Server.worldChunks(w.id);
    worldNow = { id: w.id, name: w.name, settings: w.settings || {}, chunks };
    document.getElementById("worldName").value = w.name;
    await worldShow();
  } catch (problem) {
    const words = /worlds|relation|schema cache/.test(String(problem && problem.message)) ? "World needs the server's update 30 first (supabase/updates/update-30-world.sql)." : friendlyError(problem);
    worldSays(words, false, true);
  }
  worldOpening = false;
}
// Show it in 3D (again, after the quality changes)
async function worldShow() {
  if (worldShown) {
    worldShown.stop();
    worldShown = null;
  }
  const holder = document.getElementById("worldView");
  holder.textContent = "";
  if (!worldHas3D()) {
    worldSays("This device can't show 3D worlds (its browser has 3D graphics, called WebGL, turned off or missing). Try another device, or a newer browser.", false, true);
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.id = "worldCanvas";
  canvas.setAttribute("aria-label", "Your island, in 3D. Drag to look around, pinch or scroll to zoom.");
  holder.appendChild(canvas);
  const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
  const version = (base.split("?")[1] || "").replace(/^v=/, "");
  try {
    const module = await import(new URL("view.js" + (version ? "?v=" + version : ""), base).href);
    const camera = (JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {})[worldNow.id];
    worldShown = await module.showWorld(canvas, { chunks: worldNow.chunks, quality: worldQuality(), camera, assetsBase: new URL("../../assets/world/", base).href });
    worldSays("");
    document.getElementById("worldHint").hidden = false;
  } catch (problem) {
    worldSays("Couldn't show your island: " + (problem && problem.message ? problem.message : "something went wrong") + ".", false, true);
  }
}
function closeWorld() {
  if (worldShown) {
    // (where you were looking, for next time, on this device)
    try {
      const all = JSON.parse(localStorage.getItem("sunrise-world-camera") || "{}") || {};
      all[worldNow.id] = worldShown.camera();
      localStorage.setItem("sunrise-world-camera", JSON.stringify(all));
    } catch (problem) {
      // (private browsing)
    }
    worldShown.stop();
    worldShown = null;
  }
  const holder = document.getElementById("worldView");
  if (holder) holder.textContent = "";
  openApp("dashboard");
}
function worldSays(words, busy, problem) {
  const note = document.getElementById("worldNote");
  if (!note) return;
  note.hidden = !words;
  note.textContent = words || "";
  note.classList.toggle("busy", Boolean(busy));
  note.classList.toggle("problem", Boolean(problem));
}

// ----- The screen -----
function worldBuild() {
  const app = document.getElementById("worldApp");
  if (app.dataset.built) return;
  app.dataset.built = "yes";
  app.innerHTML =
    '<div class="worldTop">' +
    '<button type="button" id="worldBack" class="worldRound" title="Back to the Dashboard" aria-label="Back to the Dashboard"></button>' +
    '<span class="worldNameCard"><span class="worldLogo" aria-hidden="true"></span><input id="worldName" class="worldName" maxlength="40" aria-label="Your world\'s name" autocomplete="off" /></span>' +
    '<span class="worldSpacer"></span>' +
    '<button type="button" id="worldMore" class="worldRound" title="More" aria-label="More"></button>' +
    "</div>" +
    '<div id="worldView" class="worldView"></div>' +
    '<p id="worldNote" class="worldNote" role="status" hidden></p>' +
    '<p id="worldHint" class="worldHint" hidden>Drag to look around · pinch or scroll to zoom</p>';
  setIconLabel(document.getElementById("worldBack"), "arrow-left");
  setIconLabel(document.getElementById("worldMore"), "ellipsis-vertical");
  app.querySelector(".worldLogo").appendChild(iconElement("sun"));
  document.getElementById("worldBack").addEventListener("click", closeWorld);
  document.getElementById("worldMore").addEventListener("click", function (event) {
    const q = worldQuality();
    const label = { low: "Low", medium: "Medium", high: "High" };
    showMenu(event.currentTarget, [
      { icon: "sliders-horizontal", label: "Picture quality: " + label[q] + " (change)", action: worldPickQuality },
      { icon: "info", label: "Who made the models", action: worldCredits },
    ]);
  });
  const name = document.getElementById("worldName");
  name.addEventListener("change", async function () {
    const value = name.value.trim().slice(0, 40) || "My island";
    name.value = value;
    if (!worldNow || value === worldNow.name) return;
    worldNow.name = value;
    try {
      await Server.saveWorld(worldNow.id, { name: value });
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  });
  // (the hint goes once you've moved the camera)
  document.getElementById("worldView").addEventListener("pointerdown", () => (document.getElementById("worldHint").hidden = true));
}
async function worldPickQuality() {
  const now = worldQuality();
  const choices = [["low", "Low: fastest (no real shadows)"], ["medium", "Medium"], ["high", "High: the most detail"]];
  let dialog = document.getElementById("worldQualityDialog");
  if (dialog) dialog.remove();
  dialog = document.createElement("dialog");
  dialog.id = "worldQualityDialog";
  const h = document.createElement("h3");
  h.textContent = "Picture quality";
  const p = document.createElement("p");
  p.className = "makerAddAbout";
  p.textContent = "Lower is faster on older phones. It looks the same style either way. (Kept on this device.)";
  const list = document.createElement("div");
  list.className = "worldChoices";
  for (const [value, words] of choices) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.quality = value;
    b.className = value === now ? "on" : "";
    b.setAttribute("aria-pressed", String(value === now));
    b.textContent = words;
    b.addEventListener("click", function () {
      try {
        localStorage.setItem("sunrise-world-quality", value);
      } catch (problem) {
        // (private browsing)
      }
      dialog.close();
      if (value !== now && worldNow) worldShow();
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
async function worldCredits() {
  let packs = [];
  try {
    const base = (document.querySelector('script[src*="js/world/world.js"]') || {}).src || location.href;
    const response = await fetch(new URL("../../assets/world/registry.json", base).href);
    packs = (await response.json()).packs || [];
  } catch (problem) {
    // (offline: still say the main thing)
  }
  const words = packs.length ? packs.map((p) => p.name + ": " + p.author + " (" + p.licence + ")").join(" · ") : "Models by Kay Lousberg (KayKit, CC0) and made in Sunrise.";
  tellUser("Who made the models", { words: words + ". The 3D is drawn with Three.js (MIT licence)." });
}
