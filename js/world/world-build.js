// Sunrise World: Play and Build, and saving your changes.
// One of World's parts (js/world/world.js and the world-*.js next to it):
// ordinary scripts that share their names, loaded in order by hello.html.

// ----- Play and Build -----
function worldModeShown(mode) {
  worldMode = mode;
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  const building = mode === "build";
  $id("worldBuildPanel").hidden = !building;
  // (the stick sits just above the build panel, however tall it is)
  if (building && !worldModeShown.watching && typeof ResizeObserver === "function") {
    worldModeShown.watching = new ResizeObserver(() => $id("worldApp").style.setProperty("--world-build-h", $id("worldBuildPanel").offsetHeight + "px"));
    worldModeShown.watching.observe($id("worldBuildPanel"));
  }
  $id("worldPlay").hidden = !worldWalk;
  $id("worldPlay").classList.toggle("building", building); // (Build: just the stick, above the build panel)
  $id("worldApp").classList.toggle("building", building);
  const visiting = Boolean(worldNow && worldNow.visiting);
  $id("worldLook").hidden = building || visiting;
  $id("worldBuildButton").hidden = visiting && !worldNow.canBuild;
  $id("worldMap").hidden = Boolean(worldNow && worldNow.inside);
  $id("worldName").readOnly = visiting;
  $id("worldWhose").hidden = !visiting;
  if (visiting) $id("worldWhose").textContent = worldNow.bench ? "Try things out: nothing here is saved" : worldNow.shared ? "Everyone's world: explore it" : nameOf(worldNow.owner) + "'s island";
  // (Explore: off to the big world; there: Home, back to your own land)
  const shared = Boolean(worldNow && worldNow.shared);
  const travel = $id("worldTravel");
  travel.hidden = building || Boolean(worldNow && worldNow.inside);
  travel.textContent = "";
  travel.append(iconElement(shared ? "house" : "mountain"));
  const travelWords = document.createElement("span");
  travelWords.textContent = shared ? "Home" : "Explore";
  travel.append(travelWords);
  travel.title = shared ? "Back to your own land" : "Explore the big world";
  travel.setAttribute("aria-label", travel.title);
  worldShowCoins();
  $id("worldShop").hidden = building || $id("worldCoins").hidden;
  $id("worldPhoto").hidden = building;
  worldRoomsShow();
  worldQuestCard();
  worldHotbarShow();
  worldMiniShow();
  if (building) $id("worldHint").hidden = true;
  const button = $id("worldBuildButton");
  button.textContent = "";
  button.append(iconElement(building ? "person-standing" : "hammer"));
  const words = document.createElement("span");
  words.textContent = building ? "Play" : "Build";
  button.append(words);
  button.title = building ? "Back to playing" : "Build";
  button.setAttribute("aria-label", button.title);
  button.classList.toggle("on", building);
}
async function worldEnterBuild() {
  if (!worldShown || worldMode === "build") return;
  if (worldNow.visiting && !worldNow.canBuild) return;
  const builder = worldPeopleNow.find((p) => p.building);
  if (builder) {
    worldSays((builder.name || "Someone") + " is building: you can build when they've finished.", false, true);
    setTimeout(() => worldSays(""), 4000);
    return;
  }
  if (worldChannel) worldChannel.setBuilding(true);
  let build;
  try {
    build = await worldModule("build.js");
  } catch (problem) {
    return worldSays("Couldn't open Build mode: " + friendlyError(problem), false, true);
  }
  if (!worldShown || worldMode === "build") return;
  if (worldWalk) worldWalk.pause(true, true); // (you can walk about while you build)
  worldStopAdventure();
  worldModeShown("build");
  worldBuildForPlace();
  worldBuilder = build.startBuilding(worldShown, { surface: document.getElementById("worldView"), onChange: worldBuildChanged, onEdit: worldSaveSoon, canUse: (id) => worldOwns(id) });
  worldShowTray(worldNow.inside ? (["nature", "outdoors"].includes(worldShowTray.now) || !worldShowTray.now ? "furniture" : worldShowTray.now) : worldShowTray.now || "nature");
  worldBuildChanged(worldBuilder.state());
}
// The example garden (js/world/garden.js), as a starting layout round your
// cottage: asked first, then put down in Build as one step Undo takes away
const worldCanGarden = () => Boolean(worldNow && worldShown && !worldNow.visiting && !worldNow.shared && !worldNow.bench && !worldNow.inside);
async function worldAddGarden() {
  if (!worldCanGarden()) return;
  // (your cottage: the one you come home to)
  const cottageNow = () => worldShown && worldShown.entries.find((e) => e.a === "sunrise.cottage");
  if (!cottageNow()) return tellUser("Put your cottage down first", { words: "The garden goes round your cottage. Put one down in Build → Build, then come back here." });
  const yes = await askYesNo("Add the example garden?", {
    words: "A garden round your cottage, like the Nature preview's: stone paths, a fountain courtyard, flower beds, a seating terrace, a dining pergola, lanterns and trees. Things you've built stay where they are, and the garden goes round them. Trees, rocks and flowers in the way (yours too) move aside, and the paths go over grass and sand only. Undo (in Build) takes it all away again and brings them back.",
    yes: "Add the garden",
  });
  const cottage = cottageNow(); // (looked for again: it may have moved while you were asked)
  if (!yes || !worldCanGarden() || !cottage) return;
  await worldEnterBuild();
  if (!worldBuilder) return;
  let garden;
  try {
    garden = await worldModule("garden.js");
  } catch (problem) {
    return worldSays("Couldn't add the garden: " + friendlyError(problem), false, true);
  }
  worldSays("Planting the garden…", true);
  const plan = garden.gardenPlan({ x: cottage.x, z: cottage.z, r: cottage.r }, (i, j) => {
    const t = worldShown.tileAt(i, j);
    return t ? t.kind : null;
  });
  let done;
  try {
    done = await worldBuilder.layout(plan, [cottage]);
  } catch (problem) {
    return worldSays("Couldn't finish the garden: " + friendlyError(problem) + " Undo takes away what went in.", false, true);
  }
  if (!done.added) return worldSays("There was no room for the garden round your cottage.", false, true);
  // (standing where something went, like the fountain: onto the path in front of your door)
  const you = worldWalk && worldWalk.spot();
  if (you) {
    const [ox, oz] = worldShown.toScene(0, 0);
    const blocked = worldShown.thingsNear(you.x - ox, you.z - oz, 0.2).some((e) => e.a !== "sunrise.cottage" && !/^nature\./.test(e.a));
    if (blocked) worldWalk.goTo(...worldShown.toScene(cottage.x + Math.sin(cottage.r) * 3.2, cottage.z + Math.cos(cottage.r) * 3.2), cottage.r);
  }
  worldSays("Your garden is in" + (done.skipped ? " (" + done.skipped + " pieces left out, where you'd built things)" : "") + ". Undo takes it away again.");
  setTimeout(() => /garden is in/.test((document.getElementById("worldNote") || {}).textContent || "") && worldSays(""), 8000);
}
function worldLeaveBuild() {
  if (worldMode !== "build") return;
  if (worldChannel) worldChannel.setBuilding(false);
  if (worldBuilder) worldBuilder.stop();
  worldBuilder = null;
  if (worldWalk) {
    worldWalk.pause(false);
    worldWalk.follow();
  }
  worldModeShown("play");
  worldSaveNow();
  worldStartAdventure();
}
// The kinds of things in the tray, and which registry kinds go in each
const worldCategories = [
  { id: "nature", name: "Nature", icon: "tree-pine", from: ["plants"] },
  { id: "build", name: "Build", icon: "house", from: ["buildings"] }, // (walls, roofs…, and whole buildings: the village houses)
  { id: "furniture", name: "Furniture", icon: "armchair", from: ["furniture", "lights"] },
  { id: "decorations", name: "Decorations", icon: "sparkles", from: ["decorations"] },
  { id: "outdoors", name: "Outdoors", icon: "flower-2", from: ["outdoors", "vehicles"] },
  { id: "mine", name: "Mine", icon: "heart", from: [] },
  { id: "models", name: "My models", icon: "wand-sparkles", from: [] },
  { id: "adventure", name: "Adventure", icon: "flag", from: [] },
  { id: "animals", name: "Animals", icon: "egg", from: [] },
];
async function worldTrayItems(cat) {
  const kind = worldCategories.find((c) => c.id === cat);
  if (cat === "adventure") {
    const made = worldParts.view.madeItems.filter((i) => i.category === "adventure");
    return [{ id: "example-treasure", name: "Treasure hunt (an example)", example: true }].concat(made);
  }
  if (cat === "models") {
    // Model Maker first, then the models you've made (their own pictures)
    const mine = await worldModels();
    // (grouped by their category: furniture, decorations, buildings…; then by name)
    const order = ["furniture", "decoration", "building", "nature", "lights", "toys", "other"];
    const catOf = (m) => (m.parts && order.includes(m.parts.cat) ? m.parts.cat : "other");
    const sorted = mine.slice().sort((a, b) => order.indexOf(catOf(a)) - order.indexOf(catOf(b)) || String(a.name).localeCompare(String(b.name)));
    return [{ id: "model-maker", name: "Model Maker", maker: true }].concat(
      sorted.map((m) => ({ id: "custom." + m.id, name: m.name, w: 1, picture: m.thumbnail, about: catOf(m) + ((m.parts && m.parts.tags) || []).map((t) => " #" + t).join("") })),
    );
  }
  const made = worldParts.view.madeItems.filter((i) => i.category === cat);
  let registry = { items: [] };
  try {
    registry = await (await worldModule("assets.js")).loadRegistry(worldParts.assetsBase);
  } catch (problem) {
    // (offline: the things made in code still show)
  }
  const seen = {};
  // (the old city bench: the cosy bench is in its place)
  return made.concat(registry.items.filter((i) => i.tray !== false && i.id !== "city.bench" && kind.from.includes(i.category)).map((i) => ({ id: i.id, name: worldNiceName(i.name, seen), w: i.w })));
}
// "Chair A wood" → "Wood chair"; "Bed double B" → "Double bed 2" (the models' names are for makers)
function worldNiceName(name, seen) {
  let words = name.replace(/\b[A-H]\b/g, "").replace(/pictureframe/i, "picture frame").replace(/\s+/g, " ").trim().toLowerCase().split(" ");
  const before = ["wood", "double", "single", "small", "medium", "large", "big", "low", "long", "standing", "oval", "rectangle", "stripes", "decorated"];
  if (words.includes("lamp")) before.push("table");
  const back = words.filter((w) => !before.includes(w));
  const front = words.filter((w) => before.includes(w));
  words = front.concat(back);
  let nice = words.join(" ");
  nice = nice.charAt(0).toUpperCase() + nice.slice(1);
  seen[nice] = (seen[nice] || 0) + 1;
  return seen[nice] > 1 ? nice + " " + seen[nice] : nice;
}
async function worldShowTray(cat) {
  worldShowTray.now = cat;
  document.querySelectorAll("#worldCats [data-cat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cat === cat)));
  const tray = document.getElementById("worldTray");
  const ticket = (worldShowTray.ticket = (worldShowTray.ticket || 0) + 1);
  const items = await worldTrayItems(cat);
  if (ticket !== worldShowTray.ticket) return;
  tray.textContent = "";
  tray.scrollLeft = 0;
  let pictures = Promise.resolve();
  for (const item of items) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "worldItem";
    b.dataset.item = item.id;
    b.title = item.name + (item.about ? " (" + item.about + ")" : "");
    b.setAttribute("aria-pressed", "false");
    const img = document.createElement("img");
    img.alt = "";
    img.width = 56;
    img.height = 56;
    const name = document.createElement("span");
    name.textContent = item.name;
    b.append(img, name);
    const sale = worldShopItem(item.id);
    if (sale && !worldOwns(item.id)) {
      // (from the shop: tap to see it there)
      b.classList.add("locked");
      b.title = item.name + ": " + sale.price + " coins in the shop";
      const price = document.createElement("em");
      price.className = "worldPrice";
      price.append(iconElement("coins"), document.createTextNode(" " + sale.price));
      b.append(price);
    }
    if (item.example) {
      b.classList.add("worldItemMaker");
      img.replaceWith(Object.assign(document.createElement("span"), { className: "worldItemIcon" }));
      b.querySelector(".worldItemIcon").appendChild(iconElement("flag"));
    }
    if (item.maker) {
      b.classList.add("worldItemMaker");
      img.replaceWith(Object.assign(document.createElement("span"), { className: "worldItemIcon" }));
      b.querySelector(".worldItemIcon").appendChild(iconElement("wand-sparkles"));
    }
    b.addEventListener("click", async function () {
      if (!worldBuilder) return;
      if (item.maker) return worldOpenModelMaker();
      if (item.example) return worldPlaceTreasureHunt();
      if (worldShopItem(item.id) && !worldOwns(item.id)) return worldOpenCoins("shop", item.id);
      // (your Sunrise things: which drawing, game… first; tapping it again stops placing)
      if (item.shows && worldBuilder.state().picked !== item.id) {
        const ref = await worldChooseLink(item.id);
        if (!ref || !worldBuilder) return;
        return worldBuilder.pickTray({ id: item.id, w: item.w, name: item.name, ref });
      }
      worldBuilder.pickTray({ id: item.id, w: item.w, name: item.name });
      worldHotbarRemember(item);
    });
    tray.appendChild(b);
    // (the little pictures: one after another, so the screen stays smooth)
    if (item.picture) {
      img.src = item.picture;
      continue;
    }
    if (item.maker || item.example) continue;
    pictures = pictures.then(async function () {
      if (ticket !== worldShowTray.ticket || !worldBuilder) return;
      const url = await worldBuilder.picture(item.id, item.w);
      if (url) img.src = url;
    });
  }
  if (worldBuilder) worldBuildChanged(worldBuilder.state());
}
function worldBuildPanelSetUp() {
  const panel = document.getElementById("worldBuildPanel");
  const icons = { things: "shapes", paint: "paint-roller", height: "mountain", change: "image", edit: "wand-sparkles", rules: "zap", turn: "rotate-cw", copy: "copy", delete: "trash-2", done: "check" };
  panel.querySelectorAll("[data-tool]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.tool]));
    b.addEventListener("click", () => worldBuilder && worldBuilder.tool(b.dataset.tool));
  });
  panel.querySelectorAll("[data-do]").forEach(function (b) {
    b.prepend(iconElement(icons[b.dataset.do]));
    b.addEventListener("click", function () {
      if (!worldBuilder) return;
      if (b.dataset.do === "change") worldChangeLink();
      if (b.dataset.do === "edit" && worldBuilder.selected()) worldOpenModelMaker(worldBuilder.selected().a.slice(7));
      if (b.dataset.do === "rules" && worldBuilder.selected()) worldOpenRules(worldBuilder.selected());
      if (b.dataset.do === "turn") worldBuilder.turn();
      if (b.dataset.do === "copy") worldBuilder.copy();
      if (b.dataset.do === "delete") worldBuilder.remove();
      if (b.dataset.do === "done") worldBuilder.select(null);
    });
  });
  setIconLabel(document.getElementById("worldUndo"), "undo-2");
  setIconLabel(document.getElementById("worldRedo"), "redo-2");
  document.getElementById("worldUndo").addEventListener("click", () => worldBuilder && worldBuilder.undo());
  document.getElementById("worldRedo").addEventListener("click", () => worldBuilder && worldBuilder.redo());
  const cats = document.getElementById("worldCats");
  for (const c of worldCategories) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.cat = c.id;
    b.setAttribute("aria-pressed", "false");
    b.append(iconElement(c.icon));
    const words = document.createElement("span");
    words.textContent = c.name;
    b.append(words);
    b.addEventListener("click", () => worldShowTray(c.id));
    cats.appendChild(b);
  }
  const grid = document.createElement("button");
  grid.type = "button";
  grid.id = "worldGrid";
  grid.className = "worldGrid";
  grid.title = "On the grid: things go in the middle of a tile and turn in quarter turns. Off: anywhere.";
  grid.append(iconElement("grid-3x3"));
  const gridWords = document.createElement("span");
  gridWords.textContent = "Grid";
  grid.append(gridWords);
  grid.addEventListener("click", () => worldBuilder && worldBuilder.grid(!worldBuilder.state().grid));
  cats.appendChild(grid);
  const paintsPart = document.getElementById("worldPaintPart");
  for (const p of [
    { id: "g", name: "Grass", colour: "#8ed46b" },
    { id: "s", name: "Sand", colour: "#f4dca6" },
    { id: "p", name: "Path", colour: "#e3c193" },
    { id: "d", name: "Soil", colour: "#9c6b45" },
    { id: "k", name: "Stone", colour: "#c4beb7" },
    { id: "f", name: "Wood floor", colour: "#d9a066" },
    { id: "c", name: "Carpet", colour: "#f3c4cf" },
    { id: ".", name: "Water", colour: "#4fc0e0" },
  ]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.paint = p.id;
    b.setAttribute("aria-pressed", "false");
    const dot = document.createElement("span");
    dot.className = "worldPaintDot";
    dot.style.setProperty("--swatch", p.colour);
    const words = document.createElement("span");
    words.textContent = p.name;
    b.append(dot, words);
    b.addEventListener("click", () => worldBuilder && worldBuilder.paint(p.id));
    paintsPart.appendChild(b);
  }
  // (each paint shows its painted look: the same pictures the ground uses)
  worldModule("paint.js")
    .then(function (m) {
      const g = m.groundPictures();
      const url = (t) => t.image.toDataURL("image/png");
      const looks = { g: url(g.grass), s: url(g.bare), p: url(g.bare), d: url(g.bare), k: url(g.rock) };
      paintsPart.querySelectorAll("[data-paint]").forEach(function (b) {
        const dot = b.querySelector(".worldPaintDot");
        if (looks[b.dataset.paint]) dot.style.setProperty("--texture", "url(" + looks[b.dataset.paint] + ")");
        if (b.dataset.paint === "k") dot.classList.add("worldPaintDotRock");
      });
    })
    .catch(() => {}); // (just the colours, then)
  // (home: wallpaper, with the floors)
  const papers = document.createElement("div");
  papers.id = "worldWallpapers";
  papers.className = "worldWallpapers";
  papers.hidden = true;
  for (const [id, name, colour] of [["cream", "Cream", "#fbe9cf"], ["mint", "Mint stripes", "#b2f2bb"], ["rose", "Rose", "#ffc9c9"], ["sky", "Sky with stars", "#d0ebff"], ["honey", "Honey", "#ffe066"], ["lilac", "Lilac dots", "#e5dbff"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.wallpaper = id;
    const dot = document.createElement("span");
    dot.className = "worldPaintDot";
    dot.style.setProperty("--swatch", colour);
    const words = document.createElement("span");
    words.textContent = name;
    b.append(dot, words);
    b.addEventListener("click", function () {
      if (!worldShown || !worldShown.home) return;
      worldShown.setWallpaper(id);
      papers.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      worldSaveSoon();
    });
    papers.appendChild(b);
  }
  paintsPart.after(papers);
  document.querySelector('#worldHeightPart [data-height="1"]').prepend(iconElement("arrow-up"));
  document.querySelector('#worldHeightPart [data-height="-1"]').prepend(iconElement("arrow-down"));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.addEventListener("click", () => worldBuilder && worldBuilder.height(Number(b.dataset.height))));
  // (the brush: how wide, and how strong; a soft, natural edge)
  document.querySelectorAll("#worldBrushPart [data-brush]").forEach((b) => b.addEventListener("click", () => worldBuilder && worldBuilder.brush(Number(b.dataset.brush), 0)));
  document.querySelectorAll("#worldBrushPart [data-strength]").forEach((b) => b.addEventListener("click", () => worldBuilder && worldBuilder.brush(0, Number(b.dataset.strength))));
  // Keys, on a computer
  document.addEventListener("keydown", function (e) {
    if (currentScreen !== "world" || worldMode !== "build" || !worldBuilder || document.getElementById("worldModelMaker")) return;
    const t = e.target;
    if ((t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) || document.querySelector("dialog[open]")) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (ctrl && key === "z" && !e.shiftKey) worldBuilder.undo();
    else if (ctrl && (key === "y" || (key === "z" && e.shiftKey))) worldBuilder.redo();
    else if (!ctrl && (e.key === "Delete" || e.key === "Backspace")) worldBuilder.remove();
    else if (!ctrl && key === "r") worldBuilder.turn();
    else if (e.key === "Escape") {
      if (worldBuilder.state().picked) worldBuilder.pickTray(null);
      else worldBuilder.select(null);
    } else return;
    e.preventDefault();
  });
}
// What Build mode is doing → the panel and the hint
function worldBuildChanged(s) {
  const $id = (id) => document.getElementById(id);
  if (!$id("worldBuildPanel")) return;
  document.querySelectorAll("#worldBuildPanel [data-tool]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tool === s.tool)));
  $id("worldThingsPart").hidden = s.tool !== "things";
  $id("worldPaintPart").hidden = s.tool !== "paint";
  $id("worldWallpapers").hidden = s.tool !== "paint" || !(worldShown && worldShown.home);
  $id("worldHeightPart").hidden = s.tool !== "height";
  $id("worldBrushPart").hidden = (s.tool !== "paint" && s.tool !== "height") || Boolean(worldShown && worldShown.home);
  document.querySelectorAll("#worldBrushPart [data-brush]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.brush) === s.brush)));
  document.querySelectorAll("#worldBrushPart [data-strength]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.strength) === s.strength)));
  document.querySelectorAll("#worldTray [data-item]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.item === s.picked)));
  document.querySelectorAll("#worldPaintPart [data-paint]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.paint === s.paint)));
  document.querySelectorAll("#worldHeightPart [data-height]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.height) === s.height)));
  $id("worldGrid").setAttribute("aria-pressed", String(s.grid));
  $id("worldThingBar").hidden = !s.selected || s.tool !== "things";
  $id("worldThingBar").querySelector('[data-do="change"]').hidden = !worldLinkedItem(s.selected);
  $id("worldThingBar").querySelector('[data-do="edit"]').hidden = !/^custom\./.test(s.selected || "");
  $id("worldUndo").disabled = !s.canUndo;
  $id("worldRedo").disabled = !s.canRedo;
  const nameOf = (id) => {
    const b = document.querySelector('#worldTray [data-item="' + id + '"]');
    return b ? b.title : "it";
  };
  const paintName = { g: "grass", s: "sand", p: "path", d: "soil", k: "stone", f: "wood floor", ".": "water" }[s.paint];
  let words = s.message;
  if (!words && s.tool === "things") words = s.picked ? "Tap the ground to put " + nameOf(s.picked) + " there. Tap it below again to stop." : s.selected ? "Drag it, or an arrow, to move it; drag round the ring to turn it. Or Turn, Copy, Delete." : "Pick something below, then tap the ground. Tap a thing on your island to change it.";
  if (!words && s.tool === "paint") words = "Drag over the ground to paint it " + paintName + (s.paint === "." ? " (a pond, or more sea)." : ". Paint on the sea to make more land.");
  if (!words && s.tool === "height") words = "Drag over the ground to " + (s.height > 0 ? "raise it a step. Jump up, or put Stairs." : "lower it a step.");
  $id("worldBuildHint").textContent = words;
}

// ----- Saving your changes (a moment after you make them) -----
function worldSaveSoon() {
  worldSavedSays("Not saved yet…");
  clearTimeout(worldSaveTimer);
  worldSaveTimer = setTimeout(worldSaveNow, 1200);
}
function worldSavedSays(words) {
  const s = document.getElementById("worldSaved");
  if (s) s.textContent = words;
}
// Save the pieces that changed (one at a time; careful: if another device
// changed a piece since, you get the newest island instead)
async function worldSaveNow() {
  clearTimeout(worldSaveTimer);
  if (worldSaving) await worldSaving;
  if (!worldShown || !worldNow || !worldShown.changed()) return;
  if (worldNow.bench) {
    // (the nature preview: changes stay while you're there, never saved)
    worldShown.takeChanges();
    worldSavedSays("Not saved (preview)");
    return;
  }
  const shown = worldShown;
  const id = worldNow.id;
  worldSaving = (async function () {
    worldSavedSays("Saving…");
    let clash = false;
    let failed = false;
    let refused = false;
    for (const c of shown.takeChanges()) {
      try {
        // (a piece of the open land you changed for the first time: added; the others: saved carefully)
        const done = c.fresh ? await Server.addChunk(id, c.cx, c.cz, c.data) : await Server.saveChunk(id, c.cx, c.cz, c.data, c.since);
        if (done && done.ok) shown.saved(c.cx, c.cz, done.updated_at);
        else clash = true;
      } catch (problem) {
        if (c.fresh && /row-level security|check constraint/.test(String(problem && problem.message))) {
          // (too many changed pieces, or a server from before the big world: trying again won't help)
          worldSays("This piece can't be saved: your world keeps changes in up to 400 pieces of land (or the server needs update 34, supabase/updates/update-34-big-world.sql). Undo it, or build nearer your other things.", false, true);
          shown.unsaved(c.cx, c.cz);
          refused = true;
          continue;
        }
        if (/buy it first/.test(String(problem && problem.message))) {
          // (a shop thing that isn't yours: trying again won't help)
          worldSays(friendlyError(problem) + " Undo it, or buy it (the coin button).", false, true);
          shown.unsaved(c.cx, c.cz);
          refused = true;
          continue;
        }
        failed = true;
        shown.unsaved(c.cx, c.cz);
      }
    }
    if (failed) {
      worldSavedSays("Not saved: trying again soon");
      clearTimeout(worldSaveTimer);
      worldSaveTimer = setTimeout(worldSaveNow, 5000);
    } else if (refused) worldSavedSays("Not saved");
    else {
      worldSavedSays("Saved");
      worldRefreshQuests(); // (building can finish a quest)
      if (worldChannel) worldChannel.changed(); // (anyone else here: the new island)
    }
    return clash;
  })();
  const clash = await worldSaving;
  worldSaving = null;
  if (clash && worldShown === shown) {
    // (another device changed it: show the newest)
    try {
      worldNow.chunks = await Server.worldChunks(id);
      // (inside your home, but it isn't on the server: back out on the island, never an empty screen)
      if (worldNow.inside && !worldNow.chunks.some((c) => c.cx === 16 && c.cz === 16)) worldNow.inside = false;
      if (worldNow.inside && !worldNow.chunks.some((c) => c.cx === worldNow.room && c.cz === 16)) worldNow.room = 16;
      const wasBuilding = worldMode === "build";
      if (worldShown) worldShown.changed = () => false;
      worldStopKeepChunks = true;
      await worldShow();
      if (wasBuilding) await worldEnterBuild();
      worldSays("Your island was changed somewhere else (another device?), so this is the newest. Your last change might need doing again.", false, true);
      setTimeout(() => worldSays(""), 6000);
    } catch (problem) {
      worldSays("Not saved: " + friendlyError(problem), false, true);
    }
  }
}
let worldStopKeepChunks = false; // (showing the newest from the server: don't keep this device's)
window.addEventListener("pagehide", () => worldSaveNow());
document.addEventListener("visibilitychange", () => document.hidden && worldSaveNow());
